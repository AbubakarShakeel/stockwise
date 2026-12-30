import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { mapPayment } from '../utils/mappers.js';

const router = Router();

router.get('/payments', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM payments ORDER BY paid_at DESC');
    return res.json(result.rows.map(mapPayment));
  } catch (err) {
    return next(err);
  }
});

export default router;
