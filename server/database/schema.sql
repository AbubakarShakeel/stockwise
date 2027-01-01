-- ============================================================================
-- STOCKWISE PostgreSQL Database Schema (Run in pgAdmin 4 Query Tool)
-- ============================================================================

-- 1. Users / Customers & Admins
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  user_code VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  phone VARCHAR(40) DEFAULT '',
  address TEXT DEFAULT '',
  role VARCHAR(20) NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Product Categories
CREATE TABLE IF NOT EXISTS categories (
  id VARCHAR(40) PRIMARY KEY,
  name VARCHAR(120) UNIQUE NOT NULL,
  slug VARCHAR(120) UNIQUE NOT NULL,
  description TEXT DEFAULT '',
  icon VARCHAR(40) DEFAULT 'Cpu'
);

-- 3. Products & Inventory Stock (with version column for Optimistic Concurrency Control)
CREATE TABLE IF NOT EXISTS products (
  id VARCHAR(20) PRIMARY KEY,
  sku VARCHAR(40) UNIQUE NOT NULL,
  name VARCHAR(200) NOT NULL,
  category VARCHAR(120) NOT NULL REFERENCES categories(name) ON UPDATE CASCADE ON DELETE RESTRICT,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  original_price NUMERIC(10, 2) NOT NULL CHECK (original_price >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  min_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (min_stock_threshold >= 0),
  status VARCHAR(20) NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Draft', 'Archived')),
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  best_seller BOOLEAN NOT NULL DEFAULT FALSE,
  rating NUMERIC(2, 1) NOT NULL DEFAULT 4.7,
  sold_count INTEGER NOT NULL DEFAULT 0 CHECK (sold_count >= 0),
  image TEXT DEFAULT '',
  description TEXT DEFAULT '',
  specs JSONB NOT NULL DEFAULT '[]'::jsonb,
  version INTEGER NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Orders
CREATE TABLE IF NOT EXISTS orders (
  id VARCHAR(20) PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  customer_code VARCHAR(20) NOT NULL,
  customer_name VARCHAR(120) NOT NULL,
  customer_email VARCHAR(160) NOT NULL,
  shipping_address TEXT NOT NULL,
  total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
  order_status VARCHAR(30) NOT NULL DEFAULT 'Confirmed'
    CHECK (order_status IN ('Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled')),
  payment_status VARCHAR(30) NOT NULL DEFAULT 'Paid'
    CHECK (payment_status IN ('Paid', 'Failed', 'Pending', 'Refunded')),
  payment_method VARCHAR(80) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Order Line Items
CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id VARCHAR(20) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id VARCHAR(20) NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  product_name VARCHAR(200) NOT NULL,
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0)
);

-- 6. Payments
CREATE TABLE IF NOT EXISTS payments (
  id VARCHAR(20) PRIMARY KEY,
  order_id VARCHAR(20) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  customer_name VARCHAR(120) NOT NULL,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
  status VARCHAR(30) NOT NULL CHECK (status IN ('Succeeded', 'Failed', 'Pending', 'Refunded')),
  method VARCHAR(80) NOT NULL,
  transaction_reference VARCHAR(80) NOT NULL,
  paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Inventory Audit Log
CREATE TABLE IF NOT EXISTS inventory_audit_log (
  id VARCHAR(20) PRIMARY KEY,
  product_id VARCHAR(20) NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  product_name VARCHAR(200) NOT NULL,
  previous_stock INTEGER NOT NULL CHECK (previous_stock >= 0),
  new_stock INTEGER NOT NULL CHECK (new_stock >= 0),
  reason TEXT NOT NULL,
  actor VARCHAR(120) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Platform Settings
CREATE TABLE IF NOT EXISTS app_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  store_name VARCHAR(100) NOT NULL DEFAULT 'STOCKWISE',
  default_low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (default_low_stock_threshold >= 0),
  concurrency_strategy VARCHAR(30) NOT NULL DEFAULT 'pessimistic',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
