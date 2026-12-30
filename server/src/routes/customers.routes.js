import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/customers', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT
        u.user_code AS id,
        u.name,
        u.email,
        u.phone,
        u.address,
        u.created_at AS "registeredAt",
        COUNT(o.id)::int AS "totalOrders",
        COALESCE(SUM(CASE WHEN o.payment_status = 'Paid' THEN o.total_amount ELSE 0 END), 0)::float AS "totalSpent"
      FROM users u
      LEFT JOIN orders o ON o.user_id = u.id
      WHERE u.role = 'customer'
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `);

    return res.json(result.rows);
  } catch (err) {
    return next(err);
  }
});

export default router;
