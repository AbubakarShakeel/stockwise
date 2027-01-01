import { performance } from 'node:perf_hooks';
import { pool } from '../config/db.js';

export const STRATEGY_META = {
  pessimistic: {
    label: 'Pessimistic (FOR UPDATE)',
    isolationLevel: 'READ COMMITTED',
  },
  optimistic: {
    label: 'Optimistic (Version CAS)',
    isolationLevel: 'READ COMMITTED',
  },
  read_committed: {
    label: 'Read Committed (Atomic Guard)',
    isolationLevel: 'READ COMMITTED',
  },
  serializable: {
    label: 'Serializable (SSI)',
    isolationLevel: 'SERIALIZABLE',
  },
};

/**
 * Executes a single concurrent checkout transaction against PostgreSQL using
 * the specified concurrency strategy and isolation level.
 */
export async function executeConcurrentCheckoutTx({
  customerLabel,
  productId,
  qty,
  strategy,
  maxOptimisticRetries = 0,
}) {
  const startedAt = performance.now();
  let retries = 0;
  let conflicts = 0;

  const attemptOnce = async () => {
    const client = await pool.connect();
    try {
      if (strategy === 'serializable') {
        await client.query('BEGIN ISOLATION LEVEL SERIALIZABLE');
      } else {
        await client.query('BEGIN ISOLATION LEVEL READ COMMITTED');
      }

      if (strategy === 'pessimistic') {
        const sel = await client.query('SELECT stock FROM products WHERE id = $1 FOR UPDATE', [
          productId,
        ]);
        const available = Number(sel.rows[0]?.stock ?? 0);
        if (available < qty) {
          await client.query('ROLLBACK');
          return {
            status: 'Rejected',
            outcomeType: 'out_of_stock',
            reason: `PostgreSQL FOR UPDATE lock acquired after peer commit; remaining stock = ${available} < ${qty}. Rolled back safely.`,
            stockAfter: available,
          };
        }
        const upd = await client.query(
          'UPDATE products SET stock = stock - $1, version = version + 1 WHERE id = $2 RETURNING stock',
          [qty, productId]
        );
        await client.query('COMMIT');
        return {
          status: 'Successful',
          outcomeType: 'committed',
          reason: 'PostgreSQL SELECT ... FOR UPDATE acquired row lock, deducted stock, and committed.',
          stockAfter: Number(upd.rows[0].stock),
        };
      }

      if (strategy === 'optimistic') {
        const sel = await client.query('SELECT stock, version FROM products WHERE id = $1', [
          productId,
        ]);
        const row = sel.rows[0];
        if (!row || Number(row.stock) < qty) {
          await client.query('ROLLBACK');
          return {
            status: 'Rejected',
            outcomeType: 'out_of_stock',
            reason: `Insufficient stock (${row?.stock ?? 0} available). Transaction rolled back.`,
            stockAfter: Number(row?.stock ?? 0),
          };
        }

        const upd = await client.query(
          `UPDATE products
           SET stock = stock - $1, version = version + 1
           WHERE id = $2 AND version = $3 AND stock >= $1
           RETURNING stock`,
          [qty, productId, row.version]
        );

        if (upd.rowCount === 0) {
          await client.query('ROLLBACK');
          const fresh = await pool.query('SELECT stock FROM products WHERE id = $1', [productId]);
          return {
            status: 'Rejected',
            outcomeType: 'conflict',
            reason: `Optimistic version conflict detected (stale version ${row.version}). Update affected 0 rows and rolled back.`,
            stockAfter: Number(fresh.rows[0]?.stock ?? 0),
          };
        }

        await client.query('COMMIT');
        return {
          status: 'Successful',
          outcomeType: 'committed',
          reason: `Optimistic CAS check (version = ${row.version}) succeeded and committed.`,
          stockAfter: Number(upd.rows[0].stock),
        };
      }

      // Read Committed (atomic WHERE guard) or Serializable (SSI)
      const sel = await client.query('SELECT stock FROM products WHERE id = $1', [productId]);
      const available = Number(sel.rows[0]?.stock ?? 0);
      if (available < qty) {
        await client.query('ROLLBACK');
        return {
          status: 'Rejected',
          outcomeType: 'out_of_stock',
          reason: `Stock check failed (${available} < ${qty}). Transaction rolled back.`,
          stockAfter: available,
        };
      }

      const upd = await client.query(
        'UPDATE products SET stock = stock - $1, version = version + 1 WHERE id = $2 AND stock >= $1 RETURNING stock',
        [qty, productId]
      );

      if (upd.rowCount === 0) {
        await client.query('ROLLBACK');
        const fresh = await pool.query('SELECT stock FROM products WHERE id = $1', [productId]);
        return {
          status: 'Rejected',
          outcomeType: 'conflict',
          reason: `Atomic guard (WHERE stock >= ${qty}) prevented overselling after concurrent commit. Rolled back.`,
          stockAfter: Number(fresh.rows[0]?.stock ?? 0),
        };
      }

      await client.query('COMMIT');
      return {
        status: 'Successful',
        outcomeType: 'committed',
        reason: `PostgreSQL ${strategy.toUpperCase()} transaction validated stock and committed.`,
        stockAfter: Number(upd.rows[0].stock),
      };
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      const fresh = await pool.query('SELECT stock FROM products WHERE id = $1', [productId]);
      return {
        status: 'Rejected',
        outcomeType: err.code === '40001' ? 'serialization_failure' : 'error',
        reason:
          err.code === '40001'
            ? 'PostgreSQL Serializable Snapshot Isolation aborted transaction (SQLSTATE 40001) to prevent write skew.'
            : err.message,
        stockAfter: Number(fresh.rows[0]?.stock ?? 0),
      };
    } finally {
      client.release();
    }
  };

  let lastResult = await attemptOnce();
  if (lastResult.outcomeType === 'conflict') conflicts += 1;

  while (
    strategy === 'optimistic' &&
    lastResult.outcomeType === 'conflict' &&
    retries < maxOptimisticRetries
  ) {
    retries += 1;
    lastResult = await attemptOnce();
    if (lastResult.outcomeType === 'conflict') conflicts += 1;
  }

  const latencyMs = Number((performance.now() - startedAt).toFixed(2));
  return {
    customer: customerLabel,
    requestedQty: qty,
    status: lastResult.status,
    outcomeType: lastResult.outcomeType,
    reason:
      retries > 0
        ? `${lastResult.reason} (after ${retries} optimistic retry)`
        : lastResult.reason,
    stockAfter: lastResult.stockAfter,
    retries,
    conflicts,
    latencyMs,
  };
}

function percentile(sortedNumbers, p) {
  if (!sortedNumbers.length) return 0;
  const idx = Math.min(
    sortedNumbers.length - 1,
    Math.ceil((p / 100) * sortedNumbers.length) - 1
  );
  return sortedNumbers[idx];
}

/**
 * Benchmarks all 4 concurrency & isolation strategies against identical test stock,
 * then restores the product's original stock and version cleanly.
 */
export async function runConcurrencyBenchmark({
  productId,
  concurrentUsers = 20,
  qtyPerUser = 1,
  testStock = 5,
  maxOptimisticRetries = 2,
}) {
  const prodRes = await pool.query('SELECT id, name, stock, version FROM products WHERE id = $1', [
    productId,
  ]);
  if (prodRes.rowCount === 0) {
    throw new Error(`Product "${productId}" not found.`);
  }

  const product = prodRes.rows[0];
  const originalStock = Number(product.stock);
  const originalVersion = Number(product.version);
  const workers = Math.max(2, Math.min(100, Number(concurrentUsers)));
  const qty = Math.max(1, Number(qtyPerUser));
  const initialTestStock = Math.max(1, Number(testStock));

  const strategies = ['pessimistic', 'optimistic', 'read_committed', 'serializable'];
  const comparison = [];

  try {
    for (const strategy of strategies) {
      await pool.query('UPDATE products SET stock = $1, version = 1 WHERE id = $2', [
        initialTestStock,
        productId,
      ]);

      const suiteStart = performance.now();
      const results = await Promise.all(
        Array.from({ length: workers }, (_, i) =>
          executeConcurrentCheckoutTx({
            customerLabel: `Worker-${i + 1}`,
            productId,
            qty,
            strategy,
            maxOptimisticRetries: strategy === 'optimistic' ? Number(maxOptimisticRetries) : 0,
          })
        )
      );
      const totalDurationMs = Number((performance.now() - suiteStart).toFixed(2));

      const afterRes = await pool.query('SELECT stock FROM products WHERE id = $1', [productId]);
      const finalStock = Number(afterRes.rows[0].stock);

      const committedOrders = results.filter((r) => r.status === 'Successful').length;
      const rejectedOutOfStock = results.filter((r) => r.outcomeType === 'out_of_stock').length;
      const serializationFailures = results.filter(
        (r) => r.outcomeType === 'serialization_failure'
      ).length;
      const versionConflicts = results.reduce((sum, r) => sum + r.conflicts, 0);
      const totalRetries = results.reduce((sum, r) => sum + r.retries, 0);

      const latencies = results.map((r) => r.latencyMs).sort((a, b) => a - b);
      const avgLatencyMs = Number(
        (latencies.reduce((s, v) => s + v, 0) / latencies.length).toFixed(2)
      );
      const p95LatencyMs = Number(percentile(latencies, 95).toFixed(2));
      const throughputPerSec = Number(
        ((workers / Math.max(totalDurationMs, 1)) * 1000).toFixed(1)
      );

      comparison.push({
        strategy,
        label: STRATEGY_META[strategy].label,
        isolationLevel: STRATEGY_META[strategy].isolationLevel,
        initialStock: initialTestStock,
        finalStock,
        oversold: finalStock < 0,
        concurrentUsers: workers,
        committedOrders,
        rejectedOutOfStock,
        conflicts: versionConflicts + serializationFailures,
        serializationFailures,
        retries: totalRetries,
        totalDurationMs,
        throughputPerSec,
        avgLatencyMs,
        p95LatencyMs,
      });
    }
  } finally {
    await pool.query('UPDATE products SET stock = $1, version = $2 WHERE id = $3', [
      originalStock,
      originalVersion,
      productId,
    ]);
  }

  return {
    productId: product.id,
    productName: product.name,
    concurrentUsers: workers,
    qtyPerUser: qty,
    testStock: initialTestStock,
    maxOptimisticRetries: Number(maxOptimisticRetries),
    executedAt: new Date().toISOString(),
    results: comparison,
  };
}
