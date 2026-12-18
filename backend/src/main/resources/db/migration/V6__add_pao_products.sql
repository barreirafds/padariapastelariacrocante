-- Bread products for counter sales.
-- Vianinha is sold by the unit; Pão da Avó and Fogaça are ordered by unit count
-- but billed by weight (WEIGHT pricing stores quantity for production).

INSERT INTO products (
    name, category, pricing_type, unit_price, price_per_kg, hybrid_threshold,
    active, description, created_at, updated_at
)
SELECT
    'Vianinha', 'Pão', 'UNIT', 0.24, NULL, NULL, TRUE,
    'Pão à unidade',
    CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM products WHERE lower(name) = lower('Vianinha'));

INSERT INTO products (
    name, category, pricing_type, unit_price, price_per_kg, hybrid_threshold,
    active, description, created_at, updated_at
)
SELECT
    'Pão da Avó', 'Pão', 'WEIGHT', NULL, 3.50, NULL, TRUE,
    'Pedido à unidade, cobrado ao quilo',
    CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM products WHERE lower(name) = lower('Pão da Avó'));

INSERT INTO products (
    name, category, pricing_type, unit_price, price_per_kg, hybrid_threshold,
    active, description, created_at, updated_at
)
SELECT
    'Fogaça', 'Pão', 'WEIGHT', NULL, 3.50, NULL, TRUE,
    'Pedido à unidade, cobrado ao quilo',
    CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM products WHERE lower(name) = lower('Fogaça'));
