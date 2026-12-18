-- Second cleanup of transactional demo/test data after continued shop testing.
-- WHERE TRUE is intentional: purge every row in these tables.

DELETE FROM payments WHERE TRUE;
DELETE FROM orders WHERE TRUE;
DELETE FROM customers WHERE TRUE;
UPDATE order_sequences SET last_number = 0 WHERE TRUE;
