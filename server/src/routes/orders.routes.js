import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { mapOrder, mapPayment } from '../utils/mappers.js';

const router = Router();

async function nextCode(client, table, prefix, start) {
  const res = await client.query(`SELECT id FROM ${table} WHERE id ~ '^${prefix}-[0-9]+$'`);
  const max = res.rows.reduce((acc, row) => {
    const num = Number(row.id.replace(`${prefix}-`, ''));
    return num > acc ? num : acc;
  }, start);
  return `${prefix}-${max + 1}`;
}

function computeAuthoritativeTotal(pricedItems) {
  const subtotal = pricedItems.reduce(
    (sum, entry) => sum + Number(entry.unitPrice) * Number(entry.quantity),
    0
  );
  const shipping = subtotal > 0 && subtotal < 500 ? 15 : 0;
  const tax = subtotal * 0.05;
  return Number((subtotal + shipping + tax).toFixed(2));
}

router.get('/orders', requireAuth, async (req, res, next) => {
  try {
    const { status } = req.query;
    const conditions = [];
    const params = [];

    if (req.user.role !== 'admin') {
      params.push(req.user.id);
      conditions.push(`o.user_id = $${params.length}`);
    }

    if (status && status !== 'All') {
      params.push(status);
      conditions.push(`o.order_status = $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const ordersRes = await pool.query(
      `SELECT o.* FROM orders o ${where} ORDER BY o.created_at DESC`,
      params
    );

    if (ordersRes.rowCount === 0) {
      return res.json([]);
    }

    const orderIds = ordersRes.rows.map((o) => o.id);
    const itemsRes = await pool.query(
      'SELECT * FROM order_items WHERE order_id = ANY($1::varchar[])',
      [orderIds]
    );

    const itemsByOrder = new Map();
    for (const item of itemsRes.rows) {
      const list = itemsByOrder.get(item.order_id) || [];
      list.push(item);
      itemsByOrder.set(item.order_id, list);
    }

    return res.json(
      ordersRes.rows.map((o) => mapOrder(o, itemsByOrder.get(o.id) || []))
    );
  } catch (err) {
    return next(err);
  }
});

router.post('/orders', requireAuth, async (req, res, next) => {
  const client = await pool.connect();
  try {
    const {
      customerName,
      customerEmail,
      shippingAddress,
      paymentMethod = 'Credit / Debit Card',
      simulatedPaymentOutcome = 'success',
      items = [],
    } = req.body;

    if (!Array.isArray(items) || !items.length) {
      return res.status(400).json({ message: 'Cannot place an order with zero items.' });
    }
    if (!customerName?.trim() || !customerEmail?.trim() || !shippingAddress?.trim()) {
      return res.status(400).json({ message: 'Customer and delivery fields are required.' });
    }

    for (const item of items) {
      const qty = Number(item.quantity);
      if (!item.productId || !Number.isInteger(qty) || qty <= 0) {
        return res.status(400).json({ message: 'Each item must have a valid productId and positive quantity.' });
      }
    }

    // Merge duplicate productIds and sort deterministically to prevent deadlocks
    const mergedMap = new Map();
    for (const item of items) {
      const prev = mergedMap.get(item.productId) || 0;
      mergedMap.set(item.productId, prev + Number(item.quantity));
    }
    const sortedItems = Array.from(mergedMap.entries())
      .map(([productId, quantity]) => ({ productId, quantity }))
      .sort((a, b) => a.productId.localeCompare(b.productId));

    await client.query('BEGIN');

    const orderId = await nextCode(client, 'orders', 'ORD', 1000);
    const paymentId = await nextCode(client, 'payments', 'PAY', 5000);
    const ref = `TXN-${Math.floor(100000 + Math.random() * 899999)}`;

    if (simulatedPaymentOutcome === 'failed') {
      const pricedItems = [];
      for (const item of sortedItems) {
        const prodRes = await client.query('SELECT id, name, price FROM products WHERE id = $1', [
          item.productId,
        ]);
        if (prodRes.rowCount === 0) {
          await client.query('ROLLBACK');
          return res.status(404).json({ message: `Product "${item.productId}" no longer exists.` });
        }
        const product = prodRes.rows[0];
        pricedItems.push({
          productId: product.id,
          name: product.name,
          unitPrice: Number(product.price),
          quantity: item.quantity,
        });
      }

      const serverTotal = computeAuthoritativeTotal(pricedItems);

      const failedOrderRes = await client.query(
        `INSERT INTO orders (
          id, user_id, customer_code, customer_name, customer_email, shipping_address,
          total_amount, order_status, payment_status, payment_method
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'Cancelled', 'Failed', $8)
        RETURNING *`,
        [
          orderId,
          req.user.id,
          req.user.userCode || `USER-${req.user.id}`,
          customerName.trim(),
          customerEmail.trim(),
          shippingAddress.trim(),
          serverTotal,
          paymentMethod,
        ]
      );

      const insertedFailedItems = [];
      for (const item of pricedItems) {
        const itemRes = await client.query(
          `INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING *`,
          [orderId, item.productId, item.name, item.unitPrice, item.quantity]
        );
        insertedFailedItems.push(itemRes.rows[0]);
      }

      const failedPayRes = await client.query(
        `INSERT INTO payments (id, order_id, customer_name, amount, status, method, transaction_reference)
         VALUES ($1, $2, $3, $4, 'Failed', $5, $6)
         RETURNING *`,
        [paymentId, orderId, customerName.trim(), serverTotal, paymentMethod, ref]
      );

      await client.query('COMMIT');
      return res.json({
        success: false,
        order: mapOrder(failedOrderRes.rows[0], insertedFailedItems),
        payment: mapPayment(failedPayRes.rows[0]),
        message: 'Payment declined. Order recorded as Cancelled and stock remained untouched.',
      });
    }

    // Lock all requested product rows in deterministic order (SELECT ... FOR UPDATE)
    const lockedProducts = new Map();
    const pricedItems = [];

    for (const item of sortedItems) {
      const prodRes = await client.query('SELECT * FROM products WHERE id = $1 FOR UPDATE', [
        item.productId,
      ]);
      if (prodRes.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ message: `Product "${item.productId}" no longer exists.` });
      }
      const product = prodRes.rows[0];
      if (Number(product.stock) < item.quantity) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          message: `Insufficient stock for "${product.name}". Available: ${product.stock}, Requested: ${item.quantity}.`,
        });
      }
      lockedProducts.set(item.productId, product);
      pricedItems.push({
        productId: product.id,
        name: product.name,
        unitPrice: Number(product.price),
        quantity: item.quantity,
      });
    }

    // Authoritative server-side total computed from locked DB product prices
    const serverTotal = computeAuthoritativeTotal(pricedItems);

    const orderRes = await client.query(
      `INSERT INTO orders (
        id, user_id, customer_code, customer_name, customer_email, shipping_address,
        total_amount, order_status, payment_status, payment_method
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'Confirmed', 'Paid', $8)
      RETURNING *`,
      [
        orderId,
        req.user.id,
        req.user.userCode || `USER-${req.user.id}`,
        customerName.trim(),
        customerEmail.trim(),
        shippingAddress.trim(),
        serverTotal,
        paymentMethod,
      ]
    );

    const insertedItems = [];
    for (const item of sortedItems) {
      const product = lockedProducts.get(item.productId);
      const oldStock = Number(product.stock);
      const newStock = oldStock - item.quantity;

      await client.query(
        `UPDATE products
         SET stock = $1, sold_count = sold_count + $2, version = version + 1, updated_at = NOW()
         WHERE id = $3`,
        [newStock, item.quantity, product.id]
      );

      const itemRes = await client.query(
        `INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [orderId, product.id, product.name, Number(product.price), item.quantity]
      );
      insertedItems.push(itemRes.rows[0]);

      const auditId = await nextCode(client, 'inventory_audit_log', 'AUD', 9000);
      await client.query(
        `INSERT INTO inventory_audit_log (id, product_id, product_name, previous_stock, new_stock, reason, actor)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          auditId,
          product.id,
          product.name,
          oldStock,
          newStock,
          `Customer order (${orderId})`,
          customerEmail.trim(),
        ]
      );
    }

    const payRes = await client.query(
      `INSERT INTO payments (id, order_id, customer_name, amount, status, method, transaction_reference)
       VALUES ($1, $2, $3, $4, 'Succeeded', $5, $6)
       RETURNING *`,
      [paymentId, orderId, customerName.trim(), serverTotal, paymentMethod, ref]
    );

    await client.query('COMMIT');
    return res.status(201).json({
      success: true,
      order: mapOrder(orderRes.rows[0], insertedItems),
      payment: mapPayment(payRes.rows[0]),
      message: 'Order confirmed and saved atomically in PostgreSQL.',
    });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    return next(err);
  } finally {
    client.release();
  }
});

router.patch('/orders/:id/status', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowed = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: 'Invalid order status.' });
    }

    const updated = await pool.query(
      'UPDATE orders SET order_status = $1 WHERE id = $2 RETURNING *',
      [status, req.params.id]
    );
    if (updated.rowCount === 0) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    const itemsRes = await pool.query('SELECT * FROM order_items WHERE order_id = $1', [
      req.params.id,
    ]);
    return res.json(mapOrder(updated.rows[0], itemsRes.rows));
  } catch (err) {
    return next(err);
  }
});

export default router;
