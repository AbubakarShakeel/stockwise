import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { mapProduct } from '../utils/mappers.js';

const router = Router();

router.get('/reports/sales', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const summaryRes = await pool.query(`
      SELECT
        COUNT(*)::int AS total_orders,
        COUNT(*) FILTER (WHERE payment_status = 'Paid')::int AS paid_orders_count,
        COUNT(*) FILTER (WHERE order_status = 'Cancelled')::int AS cancelled_orders_count,
        COALESCE(SUM(total_amount) FILTER (WHERE payment_status = 'Paid'), 0)::float AS total_revenue,
        COALESCE(AVG(total_amount) FILTER (WHERE payment_status = 'Paid'), 0)::float AS avg_order_value
      FROM orders
    `);

    const dailyRes = await pool.query(`
      SELECT
        TO_CHAR(created_at, 'Mon DD') AS date,
        DATE_TRUNC('day', created_at) AS day_sort,
        COUNT(*)::int AS orders,
        COALESCE(SUM(total_amount) FILTER (WHERE payment_status = 'Paid'), 0)::float AS revenue
      FROM orders
      GROUP BY day_sort, date
      ORDER BY day_sort ASC
      LIMIT 14
    `);

    const monthlyRes = await pool.query(`
      SELECT
        TO_CHAR(created_at, 'Mon') AS month,
        DATE_TRUNC('month', created_at) AS month_sort,
        COUNT(*)::int AS orders,
        COALESCE(SUM(total_amount) FILTER (WHERE payment_status = 'Paid'), 0)::float AS revenue
      FROM orders
      GROUP BY month_sort, month
      ORDER BY month_sort ASC
      LIMIT 12
    `);

    const bestRes = await pool.query(
      'SELECT * FROM products ORDER BY sold_count DESC, id ASC LIMIT 6'
    );

    const s = summaryRes.rows[0];
    const todayLabel = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const monthLabel = new Date().toLocaleDateString('en-US', { month: 'short' });

    return res.json({
      dailySales: dailyRes.rowCount
        ? dailyRes.rows.map(({ date, revenue, orders }) => ({ date, revenue, orders }))
        : [{ date: todayLabel, revenue: 0, orders: 0 }],
      monthlySales: monthlyRes.rowCount
        ? monthlyRes.rows.map(({ month, revenue, orders }) => ({ month, revenue, orders }))
        : [{ month: monthLabel, revenue: 0, orders: 0 }],
      bestSellers: bestRes.rows.map(mapProduct),
      summary: {
        totalRevenue: s.total_revenue,
        totalOrders: s.total_orders,
        paidOrdersCount: s.paid_orders_count,
        cancelledOrdersCount: s.cancelled_orders_count,
        avgOrderValue: s.avg_order_value,
      },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
