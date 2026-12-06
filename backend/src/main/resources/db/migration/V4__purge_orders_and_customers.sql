-- One-time cleanup of test/demo transactional data.
-- Keeps products, users, settings and catalog intact.

DELETE FROM payments;
DELETE FROM orders;
DELETE FROM customers;
UPDATE order_sequences SET last_number = 0;
