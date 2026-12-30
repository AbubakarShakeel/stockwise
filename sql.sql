-- Run this SQL in pgAdmin's Query Tool after creating the mini_inventory database.
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  stock INTEGER NOT NULL CHECK (stock >= 0),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Optional sample row so the website is not empty when you first open it.
INSERT INTO products (name, price, stock)
SELECT 'Demo Keyboard', 2500.00, 10
WHERE NOT EXISTS (
  SELECT 1 FROM products WHERE name = 'Demo Keyboard'
);
