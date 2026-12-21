-- Products referenced on paper slips but missing from the seed catalog.

INSERT INTO products (
    name, category, pricing_type, unit_price, price_per_kg, hybrid_threshold,
    active, description, created_at, updated_at
)
SELECT
    'Bolo Crocante', 'Bolos, Tortas e Tartes', 'WEIGHT', NULL, 15.00, NULL, TRUE,
    'Especialidade da casa; preço ao kg (confirmar se necessário)',
    CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM products WHERE lower(name) = lower('Bolo Crocante'));

INSERT INTO products (
    name, category, pricing_type, unit_price, price_per_kg, hybrid_threshold,
    active, description, created_at, updated_at
)
SELECT
    'Pão de Forma', 'Pão', 'UNIT', 2.50, NULL, NULL, TRUE,
    'Preço unitário provisório — confirmar no balcão',
    CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM products WHERE lower(name) = lower('Pão de Forma'));
