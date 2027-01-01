import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import {
  executeConcurrentCheckoutTx,
  runConcurrencyBenchmark,
} from '../services/concurrencyRunner.js';

const router = Router();

router.post('/concurrency/simulate', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const {
      productId,
      qtyA = 1,
      qtyB = 1,
      strategy = 'pessimistic',
      persistToDatabase = false,
      maxOptimisticRetries = 0,
    } = req.body;

    const prodRes = await pool.query('SELECT * FROM products WHERE id = $1', [productId]);
    if (prodRes.rowCount === 0) {
      return res.status(404).json({ message: 'Selected product not found in PostgreSQL.' });
    }

    const product = prodRes.rows[0];
    const initialStock = Number(product.stock);
    const initialVersion = Number(product.version);

    const [txA, txB] = await Promise.all([
      executeConcurrentCheckoutTx({
        customerLabel: 'Customer A',
        productId,
        qty: Math.max(1, Number(qtyA)),
        strategy,
        maxOptimisticRetries: strategy === 'optimistic' ? Number(maxOptimisticRetries) : 0,
      }),
      executeConcurrentCheckoutTx({
        customerLabel: 'Customer B',
        productId,
        qty: Math.max(1, Number(qtyB)),
        strategy,
        maxOptimisticRetries: strategy === 'optimistic' ? Number(maxOptimisticRetries) : 0,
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

router.post('/concurrency/benchmark', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const {
      productId = 'PROD-101',
      concurrentUsers = 20,
      qtyPerUser = 1,
      testStock = 5,
      maxOptimisticRetries = 2,
    } = req.body;

    const report = await runConcurrencyBenchmark({
      productId,
      concurrentUsers,
      qtyPerUser,
      testStock,
      maxOptimisticRetries,
    });

    return res.json(report);
  } catch (err) {
    return next(err);
  }
});

export default router;
