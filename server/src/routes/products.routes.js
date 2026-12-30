import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { mapProduct } from '../utils/mappers.js';

const router = Router();

async function generateNextProductId(client) {
  const res = await client.query("SELECT id FROM products WHERE id ~ '^PROD-[0-9]+$'");
  const max = res.rows.reduce((acc, row) => {
    const num = Number(row.id.replace('PROD-', ''));
    return num > acc ? num : acc;
  }, 100);
  return `PROD-${max + 1}`;
}

async function generateNextAuditId(client) {
  const res = await client.query("SELECT id FROM inventory_audit_log WHERE id ~ '^AUD-[0-9]+$'");
  const max = res.rows.reduce((acc, row) => {
    const num = Number(row.id.replace('AUD-', ''));
    return num > acc ? num : acc;
  }, 9000);
  return `AUD-${max + 1}`;
}

router.get('/categories', async (_req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT c.*, COUNT(p.id)::int AS product_count
      FROM categories c
      LEFT JOIN products p ON p.category = c.name
      GROUP BY c.id
      ORDER BY c.name ASC
    `);
    return res.json(
      result.rows.map((r) => ({
        id: r.id,
        name: r.name,
        slug: r.slug,
        description: r.description,
        icon: r.icon,
        productCount: r.product_count,
      }))
    );
  } catch (err) {
    return next(err);
  }
});

router.get('/products', async (req, res, next) => {
  try {
    const { search, category, availability, sortBy } = req.query;
    const conditions = [];
    const params = [];

    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(
        `(name ILIKE $${params.length} OR category ILIKE $${params.length} OR sku ILIKE $${params.length} OR id ILIKE $${params.length})`
      );
    }

    if (category && category !== 'All') {
      params.push(category);
      conditions.push(`category = $${params.length}`);
    }

    if (availability === 'in_stock') {
      conditions.push('stock > min_stock_threshold');
    } else if (availability === 'low_stock') {
      conditions.push('stock > 0 AND stock <= min_stock_threshold');
    } else if (availability === 'out_of_stock') {
      conditions.push('stock <= 0');
    } else if (availability === 'available') {
      conditions.push('stock > 0');
    }

    let orderClause = 'ORDER BY id ASC';
    switch (sortBy) {
      case 'price_asc':
        orderClause = 'ORDER BY price ASC';
        break;
      case 'price_desc':
        orderClause = 'ORDER BY price DESC';
        break;
      case 'name_asc':
        orderClause = 'ORDER BY name ASC';
        break;
      case 'name_desc':
        orderClause = 'ORDER BY name DESC';
        break;
      case 'best_selling':
        orderClause = 'ORDER BY sold_count DESC';
        break;
      default:
        orderClause = 'ORDER BY featured DESC, id ASC';
        break;
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await pool.query(`SELECT * FROM products ${whereClause} ${orderClause}`, params);
    return res.json(result.rows.map(mapProduct));
  } catch (err) {
    return next(err);
  }
});

router.get('/products/:id', async (req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM products WHERE id = $1', [req.params.id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ message: `Product "${req.params.id}" not found.` });
    }
    return res.json(mapProduct(result.rows[0]));
  } catch (err) {
    return next(err);
  }
});

router.post('/products', requireAuth, requireAdmin, async (req, res, next) => {
  const client = await pool.connect();
  try {
    const {
      name,
      sku,
      category,
      price,
      originalPrice,
      stock = 0,
      minStockThreshold = 5,
      status = 'Active',
      featured = false,
      bestSeller = false,
      image = '',
      description = '',
      specs = ['1-Year Manufacturer Warranty', 'Quality Inspected Stock'],
    } = req.body;

    if (!name?.trim() || Number(price) <= 0 || Number(stock) < 0) {
      return res.status(400).json({ message: 'Valid product name, price, and stock are required.' });
    }

    await client.query('BEGIN');
    const id = await generateNextProductId(client);
    const productSku = sku?.trim() || `SW-${Math.floor(100 + Math.random() * 900)}`;
    const productImage =
      image?.trim() ||
      'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80';

    const insertRes = await client.query(
      `INSERT INTO products (
        id, sku, name, category, price, original_price, stock, min_stock_threshold,
        status, featured, best_seller, image, description, specs
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14::jsonb)
      RETURNING *`,
      [
        id,
        productSku,
        name.trim(),
        category,
        Number(price),
        Number(originalPrice || price),
        Number(stock),
        Number(minStockThreshold),
        status,
        Boolean(featured),
        Boolean(bestSeller),
        productImage,
        description || 'Enterprise-ready hardware engineered for reliability.',
        JSON.stringify(specs),
      ]
    );

    if (Number(stock) > 0) {
      const auditId = await generateNextAuditId(client);
      await client.query(
        `INSERT INTO inventory_audit_log (id, product_id, product_name, previous_stock, new_stock, reason, actor)
         VALUES ($1, $2, $3, 0, $4, 'Initial product creation', $5)`,
        [auditId, id, name.trim(), Number(stock), req.user.email]
      );
    }

    await client.query('COMMIT');
    return res.status(201).json(mapProduct(insertRes.rows[0]));
  } catch (err) {
    await client.query('ROLLBACK');
    return next(err);
  } finally {
    client.release();
  }
});

router.put('/products/:id', requireAuth, requireAdmin, async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const existingRes = await client.query('SELECT * FROM products WHERE id = $1 FOR UPDATE', [
      req.params.id,
    ]);
    if (existingRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Product not found.' });
    }

    const existing = existingRes.rows[0];
    const nextStock =
      req.body.stock !== undefined ? Math.max(0, Number(req.body.stock)) : existing.stock;
    const nextName = req.body.name?.trim() || existing.name;

    if (nextStock !== existing.stock) {
      const auditId = await generateNextAuditId(client);
      await client.query(
        `INSERT INTO inventory_audit_log (id, product_id, product_name, previous_stock, new_stock, reason, actor)
         VALUES ($1, $2, $3, $4, $5, 'Product edit stock update', $6)`,
        [auditId, existing.id, nextName, existing.stock, nextStock, req.user.email]
      );
    }

    const updatedRes = await client.query(
      `UPDATE products
       SET name = $1,
           sku = $2,
           category = $3,
           price = $4,
           stock = $5,
           min_stock_threshold = $6,
           status = $7,
           image = $8,
           description = $9,
           version = version + 1,
           updated_at = NOW()
       WHERE id = $10
       RETURNING *`,
      [
        nextName,
        req.body.sku?.trim() || existing.sku,
        req.body.category || existing.category,
        req.body.price !== undefined ? Number(req.body.price) : existing.price,
        nextStock,
        req.body.minStockThreshold !== undefined
          ? Number(req.body.minStockThreshold)
          : existing.min_stock_threshold,
        req.body.status || existing.status,
        req.body.image !== undefined ? req.body.image : existing.image,
        req.body.description !== undefined ? req.body.description : existing.description,
        existing.id,
      ]
    );

    await client.query('COMMIT');
    return res.json(mapProduct(updatedRes.rows[0]));
  } catch (err) {
    await client.query('ROLLBACK');
    return next(err);
  } finally {
    client.release();
  }
});

router.delete('/products/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const del = await pool.query('DELETE FROM products WHERE id = $1 RETURNING id', [req.params.id]);
    if (del.rowCount === 0) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    return res.json({ deletedId: req.params.id });
  } catch (err) {
    return next(err);
  }
});

export default router;
