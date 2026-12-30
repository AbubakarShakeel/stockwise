import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { mapAudit, mapProduct } from '../utils/mappers.js';

const router = Router();

async function generateNextAuditId(client) {
  const res = await client.query("SELECT id FROM inventory_audit_log WHERE id ~ '^AUD-[0-9]+$'");
  const max = res.rows.reduce((acc, row) => {
    const num = Number(row.id.replace('AUD-', ''));
    return num > acc ? num : acc;
  }, 9000);
  return `AUD-${max + 1}`;
}

router.get('/inventory', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM products ORDER BY id ASC');
    return res.json(
      result.rows.map((p) => ({
        productId: p.id,
        sku: p.sku,
        name: p.name,
        category: p.category,
        stock: Number(p.stock),
        minStockThreshold: Number(p.min_stock_threshold),
        updatedAt: p.updated_at,
        price: Number(p.price),
      }))
    );
  } catch (err) {
    return next(err);
  }
});

router.patch('/inventory/:productId', requireAuth, requireAdmin, async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { newStock, reason } = req.body;
    const parsedStock = Math.max(0, Number(newStock));
    if (Number.isNaN(parsedStock)) {
      return res.status(400).json({ message: 'Valid newStock value is required.' });
    }

    await client.query('BEGIN');
    const prodRes = await client.query('SELECT * FROM products WHERE id = $1 FOR UPDATE', [
      req.params.productId,
    ]);
    if (prodRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Product not found.' });
    }

    const product = prodRes.rows[0];
    const previousStock = Number(product.stock);

    const updatedRes = await client.query(
      `UPDATE products
       SET stock = $1, version = version + 1, updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [parsedStock, product.id]
    );

    const auditId = await generateNextAuditId(client);
    const auditReason =
      reason?.trim() || (parsedStock > previousStock ? 'Manual restock' : 'Inventory adjustment');

    const auditRes = await client.query(
      `INSERT INTO inventory_audit_log (id, product_id, product_name, previous_stock, new_stock, reason, actor)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [auditId, product.id, product.name, previousStock, parsedStock, auditReason, req.user.email]
    );

    await client.query('COMMIT');
    return res.json({
      product: mapProduct(updatedRes.rows[0]),
      auditEntry: mapAudit(auditRes.rows[0]),
    });
  } catch (err) {
    await client.query('ROLLBACK');
    return next(err);
  } finally {
    client.release();
  }
});

router.get('/inventory-audit', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT * FROM inventory_audit_log ORDER BY created_at DESC, id DESC'
    );
    return res.json(result.rows.map(mapAudit));
  } catch (err) {
    return next(err);
  }
});

export default router;
