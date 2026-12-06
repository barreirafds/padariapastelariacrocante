-- One-time cleanup of test/demo transactional data.
-- Keeps products, users, settings and catalog intact.
-- WHERE TRUE is intentional: purge every row in these tables.

DELETE FROM payments WHERE TRUE;
DELETE FROM orders WHERE TRUE;
DELETE FROM customers WHERE TRUE;
UPDATE order_sequences SET last_number = 0 WHERE TRUE;
