-- One-time removal of the test customer Maria (934345090) and her orders.
-- Payments first: orders.customer_id and payments.order_id do not cascade.

DELETE FROM payments
WHERE order_id IN (
    SELECT o.id
    FROM orders o
    LEFT JOIN customers c ON c.id = o.customer_id
    WHERE c.phone_normalized LIKE '%934345090'
       OR replace(replace(replace(coalesce(o.customer_phone, ''), ' ', ''), '-', ''), '+', '') LIKE '%934345090'
       OR replace(replace(replace(coalesce(c.phone, ''), ' ', ''), '-', ''), '+', '') LIKE '%934345090'
);

DELETE FROM orders
WHERE id IN (
    SELECT o.id
    FROM orders o
    LEFT JOIN customers c ON c.id = o.customer_id
    WHERE c.phone_normalized LIKE '%934345090'
       OR replace(replace(replace(coalesce(o.customer_phone, ''), ' ', ''), '-', ''), '+', '') LIKE '%934345090'
       OR replace(replace(replace(coalesce(c.phone, ''), ' ', ''), '-', ''), '+', '') LIKE '%934345090'
);

DELETE FROM customers
WHERE phone_normalized LIKE '%934345090'
   OR replace(replace(replace(coalesce(phone, ''), ' ', ''), '-', ''), '+', '') LIKE '%934345090';
