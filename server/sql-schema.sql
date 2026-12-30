-- ============================================================
-- GrocerMind AI — Neon Postgres Complete Schema & SQL Guide
-- Run queries in Neon Console → Postgres database → SQL Editor
-- ============================================================

-- 1. List all tables in your database
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;

-- 2. View all products & prices (1,000+ supermarket items)
SELECT id, name, category, price, original_price, unit, stock, is_available
FROM products
ORDER BY category, id;

-- 3. View active promo coupons
SELECT id, code, description, discount_type, discount_value, min_order, max_discount, usage_count, is_active
FROM coupons
ORDER BY id;

-- 4. View all customer orders with coupon discount breakdown (no Preparing/Ready/Completed/Cancelled workflow)
SELECT order_code, invoice_number, customer_name, order_type, payment_method,
       subtotal, coupon_code, discount_amount, total, created_at
FROM orders
ORDER BY created_at DESC;

-- 5. View generated bills / invoices JOINed with orders
SELECT i.invoice_number, o.order_code, i.customer_name, i.payment_method,
       i.subtotal, i.discount_amount, i.grand_total, i.issued_at
FROM invoices i
JOIN orders o ON o.id = i.order_id
ORDER BY i.issued_at DESC;

-- 6. Category-wise inventory & revenue summary
SELECT category, COUNT(*) AS items, SUM(stock) AS total_units, ROUND(AVG(price), 2) AS avg_price
FROM products
GROUP BY category
ORDER BY items DESC;

-- 7. View admin account (password is salted scrypt hash — never plain text!)
SELECT id, username, role, created_at, updated_at
FROM admin_users;

-- 8. View AI chat history & Grovia memory
SELECT id, title, jsonb_array_length(messages) AS msg_count, updated_at
FROM ai_history
ORDER BY updated_at DESC;

SELECT id, data, updated_at
FROM grovia_memory
WHERE id = 'default';

-- 9. View registered customer accounts (passwords stored as salted scrypt hashes)
SELECT id, full_name, username, email, phone, created_at, last_login_at
FROM customer_users
ORDER BY created_at DESC;
