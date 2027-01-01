import { pool } from '../config/db.js';
import { runConcurrencyBenchmark } from '../services/concurrencyRunner.js';

async function main() {
  const prodRes = await pool.query('SELECT id, name FROM products ORDER BY id ASC LIMIT 1');
  if (prodRes.rowCount === 0) {
    throw new Error('No products found in PostgreSQL. Run seed.sql or npm run db:init first.');
  }

  const product = prodRes.rows[0];
  console.log(`\n=== STOCKWISE Concurrency & Isolation Benchmark (${product.id}: ${product.name}) ===`);

  for (const users of [10, 25]) {
    const report = await runConcurrencyBenchmark({
      productId: product.id,
      concurrentUsers: users,
      qtyPerUser: 1,
      testStock: 5,
      maxOptimisticRetries: 2,
    });

    console.log(`\nWorkload: ${report.concurrentUsers} concurrent users competing for ${report.testStock} units`);
    console.table(
      report.results.map((r) => ({
        Strategy: r.label,
        Isolation: r.isolationLevel,
        Committed: r.committedOrders,
        RejectedStock: r.rejectedOutOfStock,
        Conflicts: r.conflicts,
        Retries: r.retries,
        FinalStock: r.finalStock,
        Oversold: r.oversold ? 'YES' : 'NO',
        'Total(ms)': r.totalDurationMs,
        'Throughput(tx/s)': r.throughputPerSec,
        'Avg(ms)': r.avgLatencyMs,
        'P95(ms)': r.p95LatencyMs,
      }))
    );
  }

  await pool.end();
}

main().catch(async (err) => {
  console.error('Benchmark failed:', err.message);
  await pool.end();
  process.exit(1);
});
