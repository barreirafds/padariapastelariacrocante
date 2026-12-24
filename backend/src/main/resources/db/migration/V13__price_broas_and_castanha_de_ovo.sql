-- Bakery prices confirmed on 2026-12-24.
-- Broa Espécie, Castanha de Ovo and Broa Castelar are sold at 21.50 EUR/kg.

INSERT INTO product_price_history (
    product_id,
    previous_price_per_kg,
    new_price_per_kg,
    previous_pricing_type,
    new_pricing_type,
    changed_at
)
SELECT
    id,
    price_per_kg,
    CAST(21.50 AS NUMERIC(12, 2)),
    pricing_type,
    pricing_type,
    CURRENT_TIMESTAMP
FROM products
WHERE name IN ('Broa Espécie', 'Castanha de Ovo', 'Broa Castelar')
  AND pricing_type = 'WEIGHT'
  AND price_per_kg <> CAST(21.50 AS NUMERIC(12, 2));

UPDATE products
SET price_per_kg = CAST(21.50 AS NUMERIC(12, 2)),
    updated_at = CURRENT_TIMESTAMP
WHERE name IN ('Broa Espécie', 'Castanha de Ovo', 'Broa Castelar')
  AND pricing_type = 'WEIGHT'
  AND price_per_kg <> CAST(21.50 AS NUMERIC(12, 2));

-- Unpaid orders keep the price stored on each line, so those lines are recalculated too.
UPDATE order_items
SET price_per_kg = CAST(21.50 AS NUMERIC(12, 2)),
    line_total = ROUND(COALESCE(final_weight_kg, estimated_weight_kg, weight_kg) * CAST(21.50 AS NUMERIC(12, 2)), 2),
    estimated_subtotal = CASE
        WHEN estimated_weight_kg IS NULL THEN estimated_subtotal
        ELSE ROUND(estimated_weight_kg * CAST(21.50 AS NUMERIC(12, 2)), 2)
    END,
    final_subtotal = CASE
        WHEN final_weight_kg IS NULL THEN final_subtotal
        ELSE ROUND(final_weight_kg * CAST(21.50 AS NUMERIC(12, 2)), 2)
    END
WHERE product_name IN ('Broa Espécie', 'Castanha de Ovo', 'Broa Castelar')
  AND pricing_type = 'WEIGHT'
  AND order_id IN (
      SELECT id
      FROM orders
      WHERE status <> 'CANCELLED'
        AND payment_status = 'UNPAID'
  );

UPDATE orders
SET subtotal = (
        SELECT COALESCE(SUM(line_total), 0)
        FROM order_items
        WHERE order_id = orders.id
    ),
    total = (
        SELECT COALESCE(SUM(line_total), 0)
        FROM order_items
        WHERE order_id = orders.id
    ),
    deposit_required = (
        SELECT COALESCE(SUM(line_total), 0)
        FROM order_items
        WHERE order_id = orders.id
    ) > (
        SELECT deposit_threshold
        FROM business_settings
        ORDER BY id
        LIMIT 1
    )
    AND (
        SELECT deposit_percentage
        FROM business_settings
        ORDER BY id
        LIMIT 1
    ) > 0,
    deposit_amount = CASE
        WHEN (
            SELECT COALESCE(SUM(line_total), 0)
            FROM order_items
            WHERE order_id = orders.id
        ) > (
            SELECT deposit_threshold
            FROM business_settings
            ORDER BY id
            LIMIT 1
        )
        AND (
            SELECT deposit_percentage
            FROM business_settings
            ORDER BY id
            LIMIT 1
        ) > 0
        THEN ROUND(
            (
                SELECT COALESCE(SUM(line_total), 0)
                FROM order_items
                WHERE order_id = orders.id
            ) * (
                SELECT deposit_percentage
                FROM business_settings
                ORDER BY id
                LIMIT 1
            ) / 100,
            2
        )
        ELSE CAST(0 AS NUMERIC(12, 2))
    END,
    updated_at = CURRENT_TIMESTAMP,
    version = version + 1
WHERE status <> 'CANCELLED'
  AND payment_status = 'UNPAID'
  AND id IN (
      SELECT order_id
      FROM order_items
      WHERE product_name IN ('Broa Espécie', 'Castanha de Ovo', 'Broa Castelar')
  );
