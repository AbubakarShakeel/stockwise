-- ============================================================================
-- STEP 1: Safe Database Audit & Constraint Migration (Run in pgAdmin 4)
-- Adds missing Foreign Keys and CHECK constraints to an EXISTING database
-- without deleting your users, products, or orders.
-- ============================================================================

DO $$
BEGIN
  -- 1. Link products.category -> categories(name)
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_products_category'
  ) THEN
    ALTER TABLE products
      ADD CONSTRAINT fk_products_category
      FOREIGN KEY (category) REFERENCES categories(name)
      ON UPDATE CASCADE ON DELETE RESTRICT;
  END IF;

  -- 2. Link inventory_audit_log.product_id -> products(id)
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_audit_product'
  ) THEN
    ALTER TABLE inventory_audit_log
      ADD CONSTRAINT fk_audit_product
      FOREIGN KEY (product_id) REFERENCES products(id)
      ON DELETE CASCADE;
  END IF;

  -- 3. Restrict products.status and sold_count
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_products_status'
  ) THEN
    ALTER TABLE products
      ADD CONSTRAINT chk_products_status
      CHECK (status IN ('Active', 'Draft', 'Archived'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_products_sold_count'
  ) THEN
    ALTER TABLE products
      ADD CONSTRAINT chk_products_sold_count
      CHECK (sold_count >= 0);
  END IF;

  -- 4. Restrict orders statuses
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_orders_order_status'
  ) THEN
    ALTER TABLE orders
      ADD CONSTRAINT chk_orders_order_status
      CHECK (order_status IN ('Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_orders_payment_status'
  ) THEN
    ALTER TABLE orders
      ADD CONSTRAINT chk_orders_payment_status
      CHECK (payment_status IN ('Paid', 'Failed', 'Pending', 'Refunded'));
  END IF;

  -- 5. Restrict payments status & non-negative amount
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_payments_status'
  ) THEN
    ALTER TABLE payments
      ADD CONSTRAINT chk_payments_status
      CHECK (status IN ('Succeeded', 'Failed', 'Pending', 'Refunded'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_payments_amount'
  ) THEN
    ALTER TABLE payments
      ADD CONSTRAINT chk_payments_amount
      CHECK (amount >= 0);
  END IF;

  -- 6. Restrict order_items.unit_price
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_order_items_unit_price'
  ) THEN
    ALTER TABLE order_items
      ADD CONSTRAINT chk_order_items_unit_price
      CHECK (unit_price >= 0);
  END IF;

  -- 7. Restrict inventory_audit_log stock quantities >= 0
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_audit_stock_non_negative'
  ) THEN
    ALTER TABLE inventory_audit_log
      ADD CONSTRAINT chk_audit_stock_non_negative
      CHECK (previous_stock >= 0 AND new_stock >= 0);
  END IF;
END $$;

-- Audit Inspection Query: Verify all constraints in your stockwise database
SELECT
  tc.table_name,
  tc.constraint_name,
  tc.constraint_type
FROM information_schema.table_constraints tc
WHERE tc.table_schema = 'public'
ORDER BY tc.table_name, tc.constraint_type, tc.constraint_name;
