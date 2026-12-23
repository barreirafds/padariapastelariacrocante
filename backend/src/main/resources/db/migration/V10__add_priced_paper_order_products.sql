-- Products written on paper slips that were missing from the catalog.
-- Prices confirmed by the bakery on 2026-12-23.

INSERT INTO products (
    name, category, pricing_type, unit_price, price_per_kg, hybrid_threshold,
    active, description, created_at, updated_at
)
SELECT
    incoming.name,
    incoming.category,
    incoming.pricing_type,
    incoming.unit_price,
    incoming.price_per_kg,
    NULL,
    TRUE,
    incoming.description,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM (
    SELECT 'Golfiados' AS name, 'Doces Tradicionais' AS category, 'UNIT' AS pricing_type,
           CAST(2.00 AS NUMERIC(12, 2)) AS unit_price, CAST(NULL AS NUMERIC(12, 2)) AS price_per_kg,
           'Preço à unidade' AS description
    UNION ALL
    SELECT 'Cachitos', 'Doces Tradicionais', 'UNIT', CAST(1.70 AS NUMERIC(12, 2)), CAST(NULL AS NUMERIC(12, 2)), 'Preço à unidade'
    UNION ALL
    SELECT 'Ponche Crema', 'Especialidades', 'UNIT', CAST(27.95 AS NUMERIC(12, 2)), CAST(NULL AS NUMERIC(12, 2)), 'Preço à unidade'
    UNION ALL
    SELECT 'Mil-folhas Grande', 'Bolos, Tortas e Tartes', 'UNIT', CAST(12.00 AS NUMERIC(12, 2)), CAST(NULL AS NUMERIC(12, 2)), 'Preço à unidade'
    UNION ALL
    SELECT 'Torta de Chocolate Pequena', 'Bolos, Tortas e Tartes', 'UNIT', CAST(12.00 AS NUMERIC(12, 2)), CAST(NULL AS NUMERIC(12, 2)), 'Preço à unidade'
    UNION ALL
    SELECT 'Bolo Brigadeiro com Nozes', 'Bolos, Tortas e Tartes', 'UNIT', CAST(12.00 AS NUMERIC(12, 2)), CAST(NULL AS NUMERIC(12, 2)), 'Preço à unidade'
    UNION ALL
    SELECT 'Castanhas de Nozes', 'Especialidades', 'WEIGHT', CAST(NULL AS NUMERIC(12, 2)), CAST(21.50 AS NUMERIC(12, 2)), 'Preço ao kg'
) incoming
WHERE NOT EXISTS (
    SELECT 1 FROM products existing WHERE lower(existing.name) = lower(incoming.name)
);
