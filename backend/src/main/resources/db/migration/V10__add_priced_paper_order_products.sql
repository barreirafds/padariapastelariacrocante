-- Products written on paper slips that were missing from the catalog.
-- Prices confirmed by the bakery on 2026-12-23.

INSERT INTO products (
    name, category, pricing_type, unit_price, price_per_kg, hybrid_threshold,
    active, description, created_at, updated_at
)
SELECT
    'Golfiados', 'Doces Tradicionais', 'UNIT', 2.00, NULL, NULL, TRUE,
    'Preço à unidade',
    CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM products WHERE lower(name) = lower('Golfiados'));

INSERT INTO products (
    name, category, pricing_type, unit_price, price_per_kg, hybrid_threshold,
    active, description, created_at, updated_at
)
SELECT
    'Cachitos', 'Doces Tradicionais', 'UNIT', 1.70, NULL, NULL, TRUE,
    'Preço à unidade',
    CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM products WHERE lower(name) = lower('Cachitos'));

INSERT INTO products (
    name, category, pricing_type, unit_price, price_per_kg, hybrid_threshold,
    active, description, created_at, updated_at
)
SELECT
    'Ponche Crema', 'Especialidades', 'UNIT', 27.95, NULL, NULL, TRUE,
    'Preço à unidade',
    CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM products WHERE lower(name) = lower('Ponche Crema'));

INSERT INTO products (
    name, category, pricing_type, unit_price, price_per_kg, hybrid_threshold,
    active, description, created_at, updated_at
)
SELECT
    'Mil-folhas Grande', 'Bolos, Tortas e Tartes', 'UNIT', 12.00, NULL, NULL, TRUE,
    'Preço à unidade',
    CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM products WHERE lower(name) = lower('Mil-folhas Grande'));

INSERT INTO products (
    name, category, pricing_type, unit_price, price_per_kg, hybrid_threshold,
    active, description, created_at, updated_at
)
SELECT
    'Torta de Chocolate Pequena', 'Bolos, Tortas e Tartes', 'UNIT', 12.00, NULL, NULL, TRUE,
    'Preço à unidade',
    CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM products WHERE lower(name) = lower('Torta de Chocolate Pequena'));

INSERT INTO products (
    name, category, pricing_type, unit_price, price_per_kg, hybrid_threshold,
    active, description, created_at, updated_at
)
SELECT
    'Bolo Brigadeiro com Nozes', 'Bolos, Tortas e Tartes', 'UNIT', 12.00, NULL, NULL, TRUE,
    'Preço à unidade',
    CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM products WHERE lower(name) = lower('Bolo Brigadeiro com Nozes'));

INSERT INTO products (
    name, category, pricing_type, unit_price, price_per_kg, hybrid_threshold,
    active, description, created_at, updated_at
)
SELECT
    'Castanhas de Nozes', 'Especialidades', 'WEIGHT', NULL, 21.50, NULL, TRUE,
    'Preço ao kg',
    CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM products WHERE lower(name) = lower('Castanhas de Nozes'));
