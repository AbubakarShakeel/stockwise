import { pool } from '../config/db.js';

function assert(condition, label) {
  if (!condition) {
    throw new Error(`FAILED: ${label}`);
  }
  console.log(`  [PASS] ${label}`);
}

async function testAtomicity() {
  console.log('\n1. Testing ATOMICITY (All-or-Nothing Rollback)...');
  const prodRes = await pool.query(
    'SELECT id, stock FROM products WHERE stock >= 1 ORDER BY id ASC LIMIT 2'
  );
  if (prodRes.rowCount < 2) {
    throw new Error('Need at least 2 products with stock >= 1 to run atomicity test.');
  }

  const itemA = prodRes.rows[0];
  const itemB = prodRes.rows[1];
  const initialStockA = Number(itemA.stock);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Step 1 succeeds: deduct 1 unit from itemA
    await client.query('UPDATE products SET stock = stock - 1 WHERE id = $1', [itemA.id]);

    // Step 2 fails: itemB does not have 999999 units
    const resB = await client.query('SELECT stock FROM products WHERE id = $1 FOR UPDATE', [
      itemB.id,
    ]);
    if (Number(resB.rows[0].stock) < 999999) {
      await client.query('ROLLBACK');
    } else {
      await client.query('COMMIT');
    }
  } finally {
    client.release();
  }

  const afterA = await pool.query('SELECT stock FROM products WHERE id = $1', [itemA.id]);
  assert(
    Number(afterA.rows[0].stock) === initialStockA,
    `Item ${itemA.id} stock restored to ${initialStockA} after mid-transaction ROLLBACK`
  );
}

async function testConsistency() {
  console.log('\n2. Testing CONSISTENCY (PostgreSQL CHECK & Foreign Key Constraints)...');

  const sampleProd = await pool.query('SELECT id FROM products LIMIT 1');
  const productId = sampleProd.rows[0].id;

  // Negative stock must be rejected (23514 = check_violation)
  let negRejected = false;
  try {
    await pool.query('UPDATE products SET stock = -5 WHERE id = $1', [productId]);
  } catch (err) {
    negRejected = err.code === '23514';
  }
  assert(negRejected, 'Negative stock (stock = -5) rejected by CHECK constraint');

  // Invalid order status must be rejected (23514 = check_violation)
  let statusRejected = false;
  try {
    await pool.query(
      `INSERT INTO orders (id, customer_code, customer_name, customer_email, shipping_address, total_amount, order_status, payment_status, payment_method)
       VALUES ('ORD-TEST-CHK', 'CUST-000', 'Test', 'test@example.com', 'Addr', 10, 'InvalidStatus', 'Paid', 'Card')`
    );
  } catch (err) {
    statusRejected = err.code === '23514';
  }
  assert(statusRejected, 'Invalid order_status rejected by chk_orders_order_status');

  // Invalid category FK must be rejected (23503 = foreign_key_violation)
  let fkRejected = false;
  try {
    await pool.query(
      `INSERT INTO products (id, sku, name, category, price, original_price, stock)
       VALUES ('PROD-FK-TEST', 'SKU-FK-TEST', 'Test FK', 'NonExistentCategory', 10, 10, 1)`
    );
  } catch (err) {
    fkRejected = err.code === '23503';
  }
  assert(fkRejected, 'Invalid product category rejected by fk_products_category');
}

async function testIsolation() {
  console.log('\n3. Testing ISOLATION (Concurrent Row Locking on Last 1 Unit)...');
  const prodRes = await pool.query('SELECT id, stock, version FROM products ORDER BY id ASC LIMIT 1');
  const target = prodRes.rows[0];
  const originalStock = Number(target.stock);
  const originalVersion = Number(target.version);

  try {
    await pool.query('UPDATE products SET stock = 1 WHERE id = $1', [target.id]);

    const attemptBuy = async () => {
      const client = await pool.connect();
      try {
        await client.query('BEGIN ISOLATION LEVEL READ COMMITTED');
        const sel = await client.query('SELECT stock FROM products WHERE id = $1 FOR UPDATE', [
          target.id,
        ]);
        const available = Number(sel.rows[0].stock);
        if (available < 1) {
          await client.query('ROLLBACK');
          return 'rejected';
        }
        await client.query('UPDATE products SET stock = stock - 1 WHERE id = $1', [target.id]);
        await client.query('COMMIT');
        return 'committed';
      } finally {
        client.release();
      }
    };

    const results = await Promise.all([attemptBuy(), attemptBuy()]);
    const commits = results.filter((r) => r === 'committed').length;
    const rejects = results.filter((r) => r === 'rejected').length;
    const afterRes = await pool.query('SELECT stock FROM products WHERE id = $1', [target.id]);

    assert(commits === 1 && rejects === 1, 'Exactly 1 concurrent checkout committed and 1 rejected');
    assert(Number(afterRes.rows[0].stock) === 0, 'Final stock is 0 (no negative stock / overselling)');
  } finally {
    await pool.query('UPDATE products SET stock = $1, version = $2 WHERE id = $3', [
      originalStock,
      originalVersion,
      target.id,
    ]);
  }
}

async function testDurability() {
  console.log('\n4. Testing DURABILITY (Committed Data Persists Across Queries)...');
  const testId = 'ORD-DURABILITY-9999';
  try {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO orders (id, customer_code, customer_name, customer_email, shipping_address, total_amount, order_status, payment_status, payment_method)
         VALUES ($1, 'CUST-TEST', 'Durability Test', 'durability@example.com', 'Sector I-8, Islamabad', 99.00, 'Confirmed', 'Paid', 'Card')`,
        [testId]
      );
      await client.query('COMMIT');
    } finally {
      client.release();
    }

    const verifyRes = await pool.query('SELECT id, total_amount FROM orders WHERE id = $1', [testId]);
    assert(
      verifyRes.rowCount === 1 && Number(verifyRes.rows[0].total_amount) === 99,
      'Committed order persisted and readable from fresh PostgreSQL pool query'
    );
  } finally {
    await pool.query('DELETE FROM orders WHERE id = $1', [testId]);
  }
}

async function main() {
  console.log('=== STOCKWISE PostgreSQL ACID Verification ===');
  await testAtomicity();
  await testConsistency();
  await testIsolation();
  await testDurability();
  console.log('\nALL ACID CHECKS PASSED SUCCESSFULLY.\n');
  await pool.end();
}

main().catch(async (err) => {
  console.error('\nACID Verification Failed:', err.message);
  await pool.end();
  process.exit(1);
});
