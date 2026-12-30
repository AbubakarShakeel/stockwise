import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/settings', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM app_settings WHERE id = 1');
    if (result.rowCount === 0) {
      return res.json({
        storeName: 'STOCKWISE',
        defaultLowStockThreshold: 5,
        concurrencyStrategy: 'pessimistic',
      });
    }
    const row = result.rows[0];
    return res.json({
      storeName: row.store_name,
      defaultLowStockThreshold: Number(row.default_low_stock_threshold),
      concurrencyStrategy: row.concurrency_strategy,
    });
  } catch (err) {
    return next(err);
  }
});

router.put('/settings', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const {
      storeName = 'STOCKWISE',
      defaultLowStockThreshold = 5,
      concurrencyStrategy = 'pessimistic',
    } = req.body;

    const result = await pool.query(
      `INSERT INTO app_settings (id, store_name, default_low_stock_threshold, concurrency_strategy, updated_at)
       VALUES (1, $1, $2, $3, NOW())
       ON CONFLICT (id) DO UPDATE
       SET store_name = EXCLUDED.store_name,
           default_low_stock_threshold = EXCLUDED.default_low_stock_threshold,
           concurrency_strategy = EXCLUDED.concurrency_strategy,
           updated_at = NOW()
       RETURNING *`,
      [storeName.trim(), Number(defaultLowStockThreshold), concurrencyStrategy]
    );

    const row = result.rows[0];
    return res.json({
      storeName: row.store_name,
      defaultLowStockThreshold: Number(row.default_low_stock_threshold),
      concurrencyStrategy: row.concurrency_strategy,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
