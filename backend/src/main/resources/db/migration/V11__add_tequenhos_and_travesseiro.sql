-- Pack and unit prices confirmed by the bakery on 2026-12-23.
-- Tequenhos are sold as 6, 10 or 12 piece doses; each dose is one catalog unit.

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
    SELECT 'Tequenhos (6)' AS name, 'Salgados Especiais' AS category, 'UNIT' AS pricing_type,
           CAST(6.40 AS NUMERIC(12, 2)) AS unit_price, CAST(NULL AS NUMERIC(12, 2)) AS price_per_kg,
           'Dose de 6 tequenhos' AS description
    UNION ALL
    SELECT 'Tequenhos (10)', 'Salgados Especiais', 'UNIT', CAST(8.20 AS NUMERIC(12, 2)), CAST(NULL AS NUMERIC(12, 2)), 'Dose de 10 tequenhos'
    UNION ALL
    SELECT 'Tequenhos (12)', 'Salgados Especiais', 'UNIT', CAST(9.45 AS NUMERIC(12, 2)), CAST(NULL AS NUMERIC(12, 2)), 'Dose de 12 tequenhos'
    UNION ALL
    SELECT 'Travesseiro de Noiva', 'Bolos, Tortas e Tartes', 'UNIT', CAST(15.00 AS NUMERIC(12, 2)), CAST(NULL AS NUMERIC(12, 2)), 'Preço à unidade'
) incoming
WHERE NOT EXISTS (
    SELECT 1 FROM products existing WHERE lower(existing.name) = lower(incoming.name)
);
