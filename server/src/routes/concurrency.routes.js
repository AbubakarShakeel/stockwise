import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();

async function runSingleConcurrentTx({ customerLabel, productId, qty, strategy }) {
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
          customer: customerLabel,
          requestedQty: qty,
          status: 'Rejected',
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
        customer: customerLabel,
        requestedQty: qty,
        status: 'Successful',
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
          customer: customerLabel,
          requestedQty: qty,
          status: 'Rejected',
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
          customer: customerLabel,
          requestedQty: qty,
          status: 'Rejected',
          reason: `Optimistic version conflict detected (stale version ${row.version}). Update affected 0 rows and rolled back.`,
          stockAfter: Number(fresh.rows[0]?.stock ?? 0),
        };
      }

      await client.query('COMMIT');
      return {
        customer: customerLabel,
        requestedQty: qty,
        status: 'Successful',
        reason: `Optimistic CAS check (version = ${row.version}) succeeded and committed.`,
        stockAfter: Number(upd.rows[0].stock),
      };
    }

    // Read Committed or Serializable
    const sel = await client.query('SELECT stock FROM products WHERE id = $1', [productId]);
    const available = Number(sel.rows[0]?.stock ?? 0);
    if (available < qty) {
      await client.query('ROLLBACK');
      return {
        customer: customerLabel,
        requestedQty: qty,
        status: 'Rejected',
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
        customer: customerLabel,
        requestedQty: qty,
        status: 'Rejected',
        reason: `Atomic guard (WHERE stock >= ${qty}) prevented overselling. Rolled back.`,
        stockAfter: Number(fresh.rows[0]?.stock ?? 0),
      };
    }

    await client.query('COMMIT');
    return {
      customer: customerLabel,
      requestedQty: qty,
      status: 'Successful',
      reason: `PostgreSQL ${strategy.toUpperCase()} transaction validated stock and committed.`,
      stockAfter: Number(upd.rows[0].stock),
    };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    const fresh = await pool.query('SELECT stock FROM products WHERE id = $1', [productId]);
    return {
      customer: customerLabel,
      requestedQty: qty,
      status: 'Rejected',
      reason:
        err.code === '40001'
          ? 'PostgreSQL Serializable Snapshot Isolation aborted transaction (SQLSTATE 40001) to prevent write skew.'
          : err.message,
      stockAfter: Number(fresh.rows[0]?.stock ?? 0),
    };
  } finally {
    client.release();
  }
}

router.post('/concurrency/simulate', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const {
      productId,
      qtyA = 1,
      qtyB = 1,
      strategy = 'pessimistic',
      persistToDatabase = false,
    } = req.body;

    const prodRes = await pool.query('SELECT * FROM products WHERE id = $1', [productId]);
    if (prodRes.rowCount === 0) {
      return res.status(404).json({ message: 'Selected product not found in PostgreSQL.' });
    }

    const product = prodRes.rows[0];
    const initialStock = Number(product.stock);
    const initialVersion = Number(product.version);

    const [txA, txB] = await Promise.all([
      runSingleConcurrentTx({
        customerLabel: 'Customer A',
        productId,
        qty: Math.max(1, Number(qtyA)),
        strategy,
      }),
      runSingleConcurrentTx({
        customerLabel: 'Customer B',
        productId,
        qty: Math.max(1, Number(qtyB)),
        strategy,
      }),
    ]);

    const afterRes = await pool.query('SELECT stock FROM products WHERE id = $1', [productId]);
    const finalStock = Number(afterRes.rows[0].stock);

    if (persistToDatabase && finalStock !== initialStock) {
      const auditRes = await pool.query(
        "SELECT id FROM inventory_audit_log WHERE id ~ '^AUD-[0-9]+$'"
      );
      const max = auditRes.rows.reduce((acc, r) => {
        const n = Number(r.id.replace('AUD-', ''));
        return n > acc ? n : acc;
      }, 9000);
      await pool.query(
        `INSERT INTO inventory_audit_log (id, product_id, product_name, previous_stock, new_stock, reason, actor)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          `AUD-${max + 1}`,
          product.id,
          product.name,
          initialStock,
          finalStock,
          `PostgreSQL concurrency test (${strategy})`,
          req.user.email,
        ]
      );
    } else if (!persistToDatabase && finalStock !== initialStock) {
      // Restore stock so repeated concurrency tests can be run with the same initial stock
      await pool.query('UPDATE products SET stock = $1, version = $2 WHERE id = $3', [
        initialStock,
        initialVersion,
        productId,
      ]);
    }

    const successfulOrders = [txA, txB].filter((t) => t.status === 'Successful').length;
    const rejectedOrders = [txA, txB].filter((t) => t.status === 'Rejected').length;

    return res.json({
      isSimulation: false,
      persisted: Boolean(persistToDatabase),
      productId: product.id,
      productName: product.name,
      strategy,
      initialStock,
      finalStock,
      successfulOrders,
      rejectedOrders,
      transactionA: txA,
      transactionB: txB,
      executedAt: new Date().toISOString(),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
