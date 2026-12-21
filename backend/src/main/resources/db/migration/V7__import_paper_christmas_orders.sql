-- Import handwritten Christmas paper orders into the live catalog.
-- Weights marked in notes as estimated should be confirmed at the counter.
-- Extends the seasonal order window through Boxing Day so 24/12 pickups are in-season.

UPDATE business_settings
SET seasonal_end_day = 26
WHERE id = 1;

INSERT INTO customers (name, phone, phone_normalized, active, created_at, updated_at)
SELECT 'Aurora Da Silva', '939606415', '939606415', TRUE, TIMESTAMP '2026-12-21 12:00:00', TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM customers WHERE phone_normalized = '939606415');

INSERT INTO customers (name, phone, phone_normalized, active, created_at, updated_at)
SELECT 'Filipe Vizinho', '968043744', '968043744', TRUE, TIMESTAMP '2026-12-21 12:00:00', TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM customers WHERE phone_normalized = '968043744');

INSERT INTO customers (name, phone, phone_normalized, active, created_at, updated_at)
SELECT 'António', '962871885', '962871885', TRUE, TIMESTAMP '2026-12-21 12:00:00', TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM customers WHERE phone_normalized = '962871885');

INSERT INTO customers (name, phone, phone_normalized, active, created_at, updated_at)
SELECT 'Susan Macedo', '964139674', '964139674', TRUE, TIMESTAMP '2026-12-21 12:00:00', TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM customers WHERE phone_normalized = '964139674');

INSERT INTO customers (name, phone, phone_normalized, active, created_at, updated_at)
SELECT 'José Lourenço', '966781227', '966781227', TRUE, TIMESTAMP '2026-12-21 12:00:00', TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM customers WHERE phone_normalized = '966781227');

INSERT INTO customers (name, phone, phone_normalized, active, created_at, updated_at)
SELECT 'Pedro', '966700897', '966700897', TRUE, TIMESTAMP '2026-12-21 12:00:00', TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM customers WHERE phone_normalized = '966700897');

INSERT INTO customers (name, phone, phone_normalized, active, created_at, updated_at)
SELECT 'Bruno Lopes', '913431290', '913431290', TRUE, TIMESTAMP '2026-12-21 12:00:00', TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM customers WHERE phone_normalized = '913431290');

INSERT INTO customers (name, phone, phone_normalized, active, created_at, updated_at)
SELECT 'Maria Leite', '937790050', '937790050', TRUE, TIMESTAMP '2026-12-21 12:00:00', TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM customers WHERE phone_normalized = '937790050');

INSERT INTO customers (name, phone, phone_normalized, active, created_at, updated_at)
SELECT 'Graça', '968809479', '968809479', TRUE, TIMESTAMP '2026-12-21 12:00:00', TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM customers WHERE phone_normalized = '968809479');

INSERT INTO customers (name, phone, phone_normalized, active, created_at, updated_at)
SELECT 'José Inácio', '961803675', '961803675', TRUE, TIMESTAMP '2026-12-21 12:00:00', TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM customers WHERE phone_normalized = '961803675');

INSERT INTO customers (name, phone, phone_normalized, active, created_at, updated_at)
SELECT 'Diana (Salão)', '913091648', '913091648', TRUE, TIMESTAMP '2026-12-21 12:00:00', TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM customers WHERE phone_normalized = '913091648');

INSERT INTO customers (name, phone, phone_normalized, active, created_at, updated_at)
SELECT 'Cristina Peixoto', '919876610', '919876610', TRUE, TIMESTAMP '2026-12-21 12:00:00', TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM customers WHERE phone_normalized = '919876610');

INSERT INTO customers (name, phone, phone_normalized, active, created_at, updated_at)
SELECT 'Carlos Simões', '913078913', '913078913', TRUE, TIMESTAMP '2026-12-21 12:00:00', TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM customers WHERE phone_normalized = '913078913');

INSERT INTO customers (name, phone, phone_normalized, active, created_at, updated_at)
SELECT 'Maria José', '927728073', '927728073', TRUE, TIMESTAMP '2026-12-21 12:00:00', TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM customers WHERE phone_normalized = '927728073');

INSERT INTO customers (name, phone, phone_normalized, active, created_at, updated_at)
SELECT 'António', '965441827', '965441827', TRUE, TIMESTAMP '2026-12-21 12:00:00', TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM customers WHERE phone_normalized = '965441827');

INSERT INTO customers (name, phone, phone_normalized, active, created_at, updated_at)
SELECT 'Maria Viana', '925228252', '925228252', TRUE, TIMESTAMP '2026-12-21 12:00:00', TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM customers WHERE phone_normalized = '925228252');

INSERT INTO customers (name, phone, phone_normalized, active, created_at, updated_at)
SELECT 'Natacha', '939338760', '939338760', TRUE, TIMESTAMP '2026-12-21 12:00:00', TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM customers WHERE phone_normalized = '939338760');

INSERT INTO customers (name, phone, phone_normalized, active, created_at, updated_at)
SELECT 'Miguel Faustino', '966504377', '966504377', TRUE, TIMESTAMP '2026-12-21 12:00:00', TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM customers WHERE phone_normalized = '966504377');

INSERT INTO order_sequences (sequence_year, last_number)
SELECT 2026, 0 WHERE NOT EXISTS (SELECT 1 FROM order_sequences WHERE sequence_year = 2026);

-- ENC-2026-000001 / Aurora Da Silva / papel 3073
INSERT INTO orders (order_number, customer_id, customer_name, customer_phone, status, payment_status, pickup_at, notes, subtotal, total, deposit_required, deposit_amount, amount_paid, version, created_at, updated_at)
SELECT
    'ENC-2026-000001',
    (SELECT MIN(id) FROM customers WHERE phone_normalized = '939606415'),
    'Aurora Da Silva',
    '939606415',
    'PENDING',
    'UNPAID',
    TIMESTAMP '2026-12-24 14:00:00',
    'Nota papel N.º 3073. Pudim de Ovo e Fatias Douradas riscados na nota (não importados).',
    51.90,
    51.90,
    TRUE,
    25.95,
    0.00,
    0,
    TIMESTAMP '2026-12-21 12:00:00',
    TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE order_number = 'ENC-2026-000001');

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    1,
    p.name,
    p.category,
    'WEIGHT',
    1.000,
    1.000,
    NULL,
    21.90,
    21.90,
    NULL,
    1.000,
    NULL,
    21.90,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Bolo Rei Tradicional')
WHERE o.order_number = 'ENC-2026-000001'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 1)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000001' AND oi.line_position = 1
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    2,
    p.name,
    p.category,
    'WEIGHT',
    1.000,
    1.000,
    NULL,
    12.00,
    12.00,
    'Ananás e chantilly (morango) — como na nota',
    1.000,
    NULL,
    12.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Pão de Ló Simples')
WHERE o.order_number = 'ENC-2026-000001'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 2)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000001' AND oi.line_position = 2
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    3,
    p.name,
    p.category,
    'HYBRID',
    12.000,
    0.900,
    1.30,
    20.00,
    18.00,
    'Peso estimado na importação (a confirmar)',
    0.900,
    NULL,
    18.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Sonhos')
WHERE o.order_number = 'ENC-2026-000001'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 3)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000001' AND oi.line_position = 3
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

-- ENC-2026-000002 / Filipe Vizinho / papel 3075
INSERT INTO orders (order_number, customer_id, customer_name, customer_phone, status, payment_status, pickup_at, notes, subtotal, total, deposit_required, deposit_amount, amount_paid, version, created_at, updated_at)
SELECT
    'ENC-2026-000002',
    (SELECT MIN(id) FROM customers WHERE phone_normalized = '968043744'),
    'Filipe Vizinho',
    '968043744',
    'PENDING',
    'UNPAID',
    TIMESTAMP '2026-12-24 09:00:00',
    'Nota papel N.º 3075',
    62.00,
    62.00,
    TRUE,
    31.00,
    0.00,
    0,
    TIMESTAMP '2026-12-21 12:00:00',
    TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE order_number = 'ENC-2026-000002');

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    1,
    p.name,
    p.category,
    'WEIGHT',
    1.000,
    1.000,
    NULL,
    19.00,
    19.00,
    NULL,
    1.000,
    NULL,
    19.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Pão de Jamón')
WHERE o.order_number = 'ENC-2026-000002'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 1)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000002' AND oi.line_position = 1
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    2,
    p.name,
    p.category,
    'UNIT',
    6.000,
    NULL,
    1.50,
    NULL,
    9.00,
    NULL,
    NULL,
    NULL,
    9.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Azevias de Grão')
WHERE o.order_number = 'ENC-2026-000002'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 2)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000002' AND oi.line_position = 2
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    3,
    p.name,
    p.category,
    'UNIT',
    6.000,
    NULL,
    1.50,
    NULL,
    9.00,
    NULL,
    NULL,
    NULL,
    9.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Coscorões')
WHERE o.order_number = 'ENC-2026-000002'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 3)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000002' AND oi.line_position = 3
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    4,
    p.name,
    p.category,
    'WEIGHT',
    10.000,
    1.000,
    NULL,
    25.00,
    25.00,
    'Qtd 10; peso estimado 1 kg (a confirmar)',
    1.000,
    NULL,
    25.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Castanha de Ovo')
WHERE o.order_number = 'ENC-2026-000002'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 4)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000002' AND oi.line_position = 4
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

-- ENC-2026-000003 / António / papel None
INSERT INTO orders (order_number, customer_id, customer_name, customer_phone, status, payment_status, pickup_at, notes, subtotal, total, deposit_required, deposit_amount, amount_paid, version, created_at, updated_at)
SELECT
    'ENC-2026-000003',
    (SELECT MIN(id) FROM customers WHERE phone_normalized = '962871885'),
    'António',
    '962871885',
    'PENDING',
    'UNPAID',
    TIMESTAMP '2026-12-24 12:00:00',
    NULL,
    12.00,
    12.00,
    FALSE,
    0.00,
    0.00,
    0,
    TIMESTAMP '2026-12-21 12:00:00',
    TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE order_number = 'ENC-2026-000003');

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    1,
    p.name,
    p.category,
    'WEIGHT',
    1.000,
    1.000,
    NULL,
    12.00,
    12.00,
    NULL,
    1.000,
    NULL,
    12.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Tronco de Natal de Chocolate')
WHERE o.order_number = 'ENC-2026-000003'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 1)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000003' AND oi.line_position = 1
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

-- ENC-2026-000004 / Susan Macedo / papel 3077
INSERT INTO orders (order_number, customer_id, customer_name, customer_phone, status, payment_status, pickup_at, notes, subtotal, total, deposit_required, deposit_amount, amount_paid, version, created_at, updated_at)
SELECT
    'ENC-2026-000004',
    (SELECT MIN(id) FROM customers WHERE phone_normalized = '964139674'),
    'Susan Macedo',
    '964139674',
    'PENDING',
    'UNPAID',
    TIMESTAMP '2026-12-24 10:00:00',
    'Nota papel N.º 3077',
    54.00,
    54.00,
    TRUE,
    27.00,
    0.00,
    0,
    TIMESTAMP '2026-12-21 12:00:00',
    TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE order_number = 'ENC-2026-000004');

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    1,
    p.name,
    p.category,
    'UNIT',
    12.000,
    NULL,
    1.50,
    NULL,
    18.00,
    NULL,
    NULL,
    NULL,
    18.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Azevias de Grão')
WHERE o.order_number = 'ENC-2026-000004'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 1)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000004' AND oi.line_position = 1
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    2,
    p.name,
    p.category,
    'WEIGHT',
    1.000,
    1.000,
    NULL,
    12.00,
    12.00,
    '1 kg +/-',
    1.000,
    NULL,
    12.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Torta Brigadeiro')
WHERE o.order_number = 'ENC-2026-000004'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 2)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000004' AND oi.line_position = 2
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    3,
    p.name,
    p.category,
    'WEIGHT',
    1.000,
    1.000,
    NULL,
    12.00,
    12.00,
    '1 kg +/-',
    1.000,
    NULL,
    12.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Torta de Laranja')
WHERE o.order_number = 'ENC-2026-000004'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 3)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000004' AND oi.line_position = 3
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    4,
    p.name,
    p.category,
    'WEIGHT',
    1.000,
    1.000,
    NULL,
    12.00,
    12.00,
    NULL,
    1.000,
    NULL,
    12.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Pão de Ló Simples')
WHERE o.order_number = 'ENC-2026-000004'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 4)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000004' AND oi.line_position = 4
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

-- ENC-2026-000005 / José Lourenço / papel 3078
INSERT INTO orders (order_number, customer_id, customer_name, customer_phone, status, payment_status, pickup_at, notes, subtotal, total, deposit_required, deposit_amount, amount_paid, version, created_at, updated_at)
SELECT
    'ENC-2026-000005',
    (SELECT MIN(id) FROM customers WHERE phone_normalized = '966781227'),
    'José Lourenço',
    '966781227',
    'PENDING',
    'UNPAID',
    TIMESTAMP '2026-12-24 11:30:00',
    'Nota papel N.º 3078. Azevias: 1 cx 10 + outra 6 (qtd 16 na nota).',
    78.90,
    78.90,
    TRUE,
    39.45,
    0.00,
    0,
    TIMESTAMP '2026-12-21 12:00:00',
    TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE order_number = 'ENC-2026-000005');

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    1,
    p.name,
    p.category,
    'WEIGHT',
    1.000,
    1.000,
    NULL,
    21.90,
    21.90,
    '1 kg',
    1.000,
    NULL,
    21.90,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Bolo Rei Tradicional')
WHERE o.order_number = 'ENC-2026-000005'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 1)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000005' AND oi.line_position = 1
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    2,
    p.name,
    p.category,
    'UNIT',
    16.000,
    NULL,
    1.50,
    NULL,
    24.00,
    '1 cx 10 + 6',
    NULL,
    NULL,
    24.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Azevias de Grão')
WHERE o.order_number = 'ENC-2026-000005'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 2)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000005' AND oi.line_position = 2
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    3,
    p.name,
    p.category,
    'UNIT',
    6.000,
    NULL,
    1.50,
    NULL,
    9.00,
    NULL,
    NULL,
    NULL,
    9.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Coscorões')
WHERE o.order_number = 'ENC-2026-000005'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 3)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000005' AND oi.line_position = 3
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    4,
    p.name,
    p.category,
    'WEIGHT',
    12.000,
    1.200,
    NULL,
    20.00,
    24.00,
    'Peso estimado na importação (a confirmar)',
    1.200,
    NULL,
    24.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Broa Castelar')
WHERE o.order_number = 'ENC-2026-000005'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 4)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000005' AND oi.line_position = 4
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

-- ENC-2026-000006 / Pedro / papel 3080
INSERT INTO orders (order_number, customer_id, customer_name, customer_phone, status, payment_status, pickup_at, notes, subtotal, total, deposit_required, deposit_amount, amount_paid, version, created_at, updated_at)
SELECT
    'ENC-2026-000006',
    (SELECT MIN(id) FROM customers WHERE phone_normalized = '966700897'),
    'Pedro',
    '966700897',
    'PENDING',
    'UNPAID',
    TIMESTAMP '2026-12-24 11:30:00',
    'Nota papel N.º 3080',
    12.00,
    12.00,
    FALSE,
    0.00,
    0.00,
    0,
    TIMESTAMP '2026-12-21 12:00:00',
    TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE order_number = 'ENC-2026-000006');

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    1,
    p.name,
    p.category,
    'WEIGHT',
    1.000,
    1.000,
    NULL,
    12.00,
    12.00,
    NULL,
    1.000,
    NULL,
    12.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Torta de Laranja')
WHERE o.order_number = 'ENC-2026-000006'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 1)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000006' AND oi.line_position = 1
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

-- ENC-2026-000007 / Bruno Lopes / papel 3013
INSERT INTO orders (order_number, customer_id, customer_name, customer_phone, status, payment_status, pickup_at, notes, subtotal, total, deposit_required, deposit_amount, amount_paid, version, created_at, updated_at)
SELECT
    'ENC-2026-000007',
    (SELECT MIN(id) FROM customers WHERE phone_normalized = '913431290'),
    'Bruno Lopes',
    '913431290',
    'PENDING',
    'UNPAID',
    TIMESTAMP '2026-12-24 09:00:00',
    'Nota papel N.º 3013. Extra na nota: 2 Gêmeos (pão) — produto não no catálogo.',
    103.70,
    103.70,
    TRUE,
    51.85,
    0.00,
    0,
    TIMESTAMP '2026-12-21 12:00:00',
    TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE order_number = 'ENC-2026-000007');

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    1,
    p.name,
    p.category,
    'WEIGHT',
    1.000,
    1.000,
    NULL,
    21.90,
    21.90,
    NULL,
    1.000,
    NULL,
    21.90,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Bolo Rei Tradicional')
WHERE o.order_number = 'ENC-2026-000007'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 1)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000007' AND oi.line_position = 1
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    2,
    p.name,
    p.category,
    'UNIT',
    6.000,
    NULL,
    1.50,
    NULL,
    9.00,
    NULL,
    NULL,
    NULL,
    9.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Coscorões')
WHERE o.order_number = 'ENC-2026-000007'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 2)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000007' AND oi.line_position = 2
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    3,
    p.name,
    p.category,
    'UNIT',
    10.000,
    NULL,
    1.50,
    NULL,
    15.00,
    NULL,
    NULL,
    NULL,
    15.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Fatias Douradas')
WHERE o.order_number = 'ENC-2026-000007'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 3)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000007' AND oi.line_position = 3
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    4,
    p.name,
    p.category,
    'UNIT',
    10.000,
    NULL,
    1.50,
    NULL,
    15.00,
    NULL,
    NULL,
    NULL,
    15.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Filhoses')
WHERE o.order_number = 'ENC-2026-000007'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 4)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000007' AND oi.line_position = 4
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    5,
    p.name,
    p.category,
    'HYBRID',
    10.000,
    0.750,
    1.30,
    20.00,
    15.00,
    'Peso estimado na importação (a confirmar)',
    0.750,
    NULL,
    15.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Sonhos')
WHERE o.order_number = 'ENC-2026-000007'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 5)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000007' AND oi.line_position = 5
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    6,
    p.name,
    p.category,
    'UNIT',
    1.000,
    NULL,
    10.00,
    NULL,
    10.00,
    NULL,
    NULL,
    NULL,
    10.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Pudim de Ovos')
WHERE o.order_number = 'ENC-2026-000007'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 6)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000007' AND oi.line_position = 6
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    7,
    p.name,
    p.category,
    'UNIT',
    1.000,
    NULL,
    15.00,
    NULL,
    15.00,
    NULL,
    NULL,
    NULL,
    15.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Molotof de Doce de Ovos')
WHERE o.order_number = 'ENC-2026-000007'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 7)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000007' AND oi.line_position = 7
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    8,
    p.name,
    p.category,
    'WEIGHT',
    2.000,
    0.800,
    NULL,
    3.50,
    2.80,
    'Fatiado; peso estimado (a confirmar)',
    0.800,
    NULL,
    2.80,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Fogaça')
WHERE o.order_number = 'ENC-2026-000007'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 8)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000007' AND oi.line_position = 8
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

-- ENC-2026-000008 / Maria Leite / papel 3083
INSERT INTO orders (order_number, customer_id, customer_name, customer_phone, status, payment_status, pickup_at, notes, subtotal, total, deposit_required, deposit_amount, amount_paid, version, created_at, updated_at)
SELECT
    'ENC-2026-000008',
    (SELECT MIN(id) FROM customers WHERE phone_normalized = '937790050'),
    'Maria Leite',
    '937790050',
    'PENDING',
    'UNPAID',
    TIMESTAMP '2026-12-24 10:00:00',
    'Nota papel N.º 3083',
    9.00,
    9.00,
    FALSE,
    0.00,
    0.00,
    0,
    TIMESTAMP '2026-12-21 12:00:00',
    TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE order_number = 'ENC-2026-000008');

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    1,
    p.name,
    p.category,
    'UNIT',
    6.000,
    NULL,
    1.50,
    NULL,
    9.00,
    'c/ calda',
    NULL,
    NULL,
    9.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Fatias Douradas')
WHERE o.order_number = 'ENC-2026-000008'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 1)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000008' AND oi.line_position = 1
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

-- ENC-2026-000009 / Graça / papel 3084
INSERT INTO orders (order_number, customer_id, customer_name, customer_phone, status, payment_status, pickup_at, notes, subtotal, total, deposit_required, deposit_amount, amount_paid, version, created_at, updated_at)
SELECT
    'ENC-2026-000009',
    (SELECT MIN(id) FROM customers WHERE phone_normalized = '968809479'),
    'Graça',
    '968809479',
    'PENDING',
    'UNPAID',
    TIMESTAMP '2026-12-24 09:00:00',
    'Nota papel N.º 3084. Miniaturas: tipo não especificado — mapeado para fiambre (confirmar).',
    89.95,
    89.95,
    TRUE,
    44.98,
    0.00,
    0,
    TIMESTAMP '2026-12-21 12:00:00',
    TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE order_number = 'ENC-2026-000009');

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    1,
    p.name,
    p.category,
    'UNIT',
    6.000,
    NULL,
    1.50,
    NULL,
    9.00,
    NULL,
    NULL,
    NULL,
    9.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Azevias de Grão')
WHERE o.order_number = 'ENC-2026-000009'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 1)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000009' AND oi.line_position = 1
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    2,
    p.name,
    p.category,
    'UNIT',
    6.000,
    NULL,
    1.50,
    NULL,
    9.00,
    NULL,
    NULL,
    NULL,
    9.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Azevias de Batata-Doce')
WHERE o.order_number = 'ENC-2026-000009'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 2)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000009' AND oi.line_position = 2
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    3,
    p.name,
    p.category,
    'UNIT',
    6.000,
    NULL,
    1.50,
    NULL,
    9.00,
    NULL,
    NULL,
    NULL,
    9.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Coscorões')
WHERE o.order_number = 'ENC-2026-000009'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 3)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000009' AND oi.line_position = 3
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    4,
    p.name,
    p.category,
    'WEIGHT',
    12.000,
    1.200,
    NULL,
    20.00,
    24.00,
    'Peso estimado (a confirmar)',
    1.200,
    NULL,
    24.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Broa Castelar')
WHERE o.order_number = 'ENC-2026-000009'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 4)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000009' AND oi.line_position = 4
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    5,
    p.name,
    p.category,
    'WEIGHT',
    1.000,
    0.500,
    NULL,
    21.90,
    10.95,
    'pequeno; peso estimado 0,5 kg',
    0.500,
    NULL,
    10.95,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Bolo Rei Tradicional')
WHERE o.order_number = 'ENC-2026-000009'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 5)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000009' AND oi.line_position = 5
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    6,
    p.name,
    p.category,
    'UNIT',
    1.000,
    NULL,
    10.00,
    NULL,
    10.00,
    NULL,
    NULL,
    NULL,
    10.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Pudim de Ovos')
WHERE o.order_number = 'ENC-2026-000009'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 6)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000009' AND oi.line_position = 6
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    7,
    p.name,
    p.category,
    'WEIGHT',
    20.000,
    1.000,
    NULL,
    18.00,
    18.00,
    'Tipo genérico na nota; confirmar recheio',
    1.000,
    NULL,
    18.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Miniaturas Salgadas de Fiambre')
WHERE o.order_number = 'ENC-2026-000009'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 7)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000009' AND oi.line_position = 7
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

-- ENC-2026-000010 / José Inácio / papel 3085
INSERT INTO orders (order_number, customer_id, customer_name, customer_phone, status, payment_status, pickup_at, notes, subtotal, total, deposit_required, deposit_amount, amount_paid, version, created_at, updated_at)
SELECT
    'ENC-2026-000010',
    (SELECT MIN(id) FROM customers WHERE phone_normalized = '961803675'),
    'José Inácio',
    '961803675',
    'PENDING',
    'UNPAID',
    TIMESTAMP '2026-12-23 16:00:00',
    'Nota papel N.º 3085',
    17.20,
    17.20,
    FALSE,
    0.00,
    0.00,
    0,
    TIMESTAMP '2026-12-21 12:00:00',
    TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE order_number = 'ENC-2026-000010');

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    1,
    p.name,
    p.category,
    'WEIGHT',
    1.000,
    0.500,
    NULL,
    12.00,
    6.00,
    'Pequeno; peso estimado',
    0.500,
    NULL,
    6.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Tronco de Natal de Doce de Ovos')
WHERE o.order_number = 'ENC-2026-000010'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 1)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000010' AND oi.line_position = 1
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    2,
    p.name,
    p.category,
    'HYBRID',
    4.000,
    NULL,
    1.30,
    20.00,
    5.20,
    NULL,
    NULL,
    NULL,
    5.20,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Sonhos')
WHERE o.order_number = 'ENC-2026-000010'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 2)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000010' AND oi.line_position = 2
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    3,
    p.name,
    p.category,
    'UNIT',
    4.000,
    NULL,
    1.50,
    NULL,
    6.00,
    NULL,
    NULL,
    NULL,
    6.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Fatias Douradas')
WHERE o.order_number = 'ENC-2026-000010'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 3)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000010' AND oi.line_position = 3
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

-- ENC-2026-000011 / Diana (Salão) / papel 3086
INSERT INTO orders (order_number, customer_id, customer_name, customer_phone, status, payment_status, pickup_at, notes, subtotal, total, deposit_required, deposit_amount, amount_paid, version, created_at, updated_at)
SELECT
    'ENC-2026-000011',
    (SELECT MIN(id) FROM customers WHERE phone_normalized = '913091648'),
    'Diana (Salão)',
    '913091648',
    'PENDING',
    'UNPAID',
    TIMESTAMP '2026-12-24 10:00:00',
    'Nota papel N.º 3086. Extra: 1 pão de forma — produto não no catálogo.',
    18.00,
    18.00,
    FALSE,
    0.00,
    0.00,
    0,
    TIMESTAMP '2026-12-21 12:00:00',
    TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE order_number = 'ENC-2026-000011');

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    1,
    p.name,
    p.category,
    'HYBRID',
    12.000,
    0.900,
    1.30,
    20.00,
    18.00,
    'Peso estimado na importação (a confirmar)',
    0.900,
    NULL,
    18.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Sonhos')
WHERE o.order_number = 'ENC-2026-000011'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 1)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000011' AND oi.line_position = 1
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

-- ENC-2026-000012 / Cristina Peixoto / papel 3037
INSERT INTO orders (order_number, customer_id, customer_name, customer_phone, status, payment_status, pickup_at, notes, subtotal, total, deposit_required, deposit_amount, amount_paid, version, created_at, updated_at)
SELECT
    'ENC-2026-000012',
    (SELECT MIN(id) FROM customers WHERE phone_normalized = '919876610'),
    'Cristina Peixoto',
    '919876610',
    'PENDING',
    'UNPAID',
    TIMESTAMP '2026-12-24 10:00:00',
    'Nota papel N.º 3037',
    27.00,
    27.00,
    FALSE,
    0.00,
    0.00,
    0,
    TIMESTAMP '2026-12-21 12:00:00',
    TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE order_number = 'ENC-2026-000012');

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    1,
    p.name,
    p.category,
    'WEIGHT',
    1.000,
    1.000,
    NULL,
    15.00,
    15.00,
    NULL,
    1.000,
    NULL,
    15.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Semifrio de Frutos Vermelhos')
WHERE o.order_number = 'ENC-2026-000012'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 1)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000012' AND oi.line_position = 1
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    2,
    p.name,
    p.category,
    'UNIT',
    8.000,
    NULL,
    1.50,
    NULL,
    12.00,
    NULL,
    NULL,
    NULL,
    12.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Fatias Douradas')
WHERE o.order_number = 'ENC-2026-000012'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 2)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000012' AND oi.line_position = 2
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

-- ENC-2026-000013 / Carlos Simões / papel 3035
INSERT INTO orders (order_number, customer_id, customer_name, customer_phone, status, payment_status, pickup_at, notes, subtotal, total, deposit_required, deposit_amount, amount_paid, version, created_at, updated_at)
SELECT
    'ENC-2026-000013',
    (SELECT MIN(id) FROM customers WHERE phone_normalized = '913078913'),
    'Carlos Simões',
    '913078913',
    'PENDING',
    'UNPAID',
    TIMESTAMP '2026-12-24 09:00:00',
    'Nota papel N.º 3035',
    76.00,
    76.00,
    TRUE,
    38.00,
    0.00,
    0,
    TIMESTAMP '2026-12-21 12:00:00',
    TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE order_number = 'ENC-2026-000013');

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    1,
    p.name,
    p.category,
    'WEIGHT',
    4.000,
    4.000,
    NULL,
    19.00,
    76.00,
    'Qtd 4; peso estimado 1 kg/un (a confirmar)',
    4.000,
    NULL,
    76.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Pão de Jamón')
WHERE o.order_number = 'ENC-2026-000013'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 1)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000013' AND oi.line_position = 1
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

-- ENC-2026-000014 / Maria José / papel 3031
INSERT INTO orders (order_number, customer_id, customer_name, customer_phone, status, payment_status, pickup_at, notes, subtotal, total, deposit_required, deposit_amount, amount_paid, version, created_at, updated_at)
SELECT
    'ENC-2026-000014',
    (SELECT MIN(id) FROM customers WHERE phone_normalized = '927728073'),
    'Maria José',
    '927728073',
    'PENDING',
    'UNPAID',
    TIMESTAMP '2026-12-24 11:00:00',
    'Nota papel N.º 3031',
    45.00,
    45.00,
    FALSE,
    0.00,
    0.00,
    0,
    TIMESTAMP '2026-12-21 12:00:00',
    TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE order_number = 'ENC-2026-000014');

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    1,
    p.name,
    p.category,
    'WEIGHT',
    1.000,
    1.000,
    NULL,
    12.00,
    12.00,
    NULL,
    1.000,
    NULL,
    12.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Tronco de Natal de Chocolate')
WHERE o.order_number = 'ENC-2026-000014'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 1)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000014' AND oi.line_position = 1
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    2,
    p.name,
    p.category,
    'WEIGHT',
    1.000,
    1.000,
    NULL,
    15.00,
    15.00,
    NULL,
    1.000,
    NULL,
    15.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Tarte de Limão Merengada')
WHERE o.order_number = 'ENC-2026-000014'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 2)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000014' AND oi.line_position = 2
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    3,
    p.name,
    p.category,
    'UNIT',
    12.000,
    NULL,
    1.50,
    NULL,
    18.00,
    NULL,
    NULL,
    NULL,
    18.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Coscorões')
WHERE o.order_number = 'ENC-2026-000014'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 3)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000014' AND oi.line_position = 3
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

-- ENC-2026-000015 / António / papel 3046
INSERT INTO orders (order_number, customer_id, customer_name, customer_phone, status, payment_status, pickup_at, notes, subtotal, total, deposit_required, deposit_amount, amount_paid, version, created_at, updated_at)
SELECT
    'ENC-2026-000015',
    (SELECT MIN(id) FROM customers WHERE phone_normalized = '965441827'),
    'António',
    '965441827',
    'PENDING',
    'UNPAID',
    TIMESTAMP '2026-12-24 11:00:00',
    'Nota papel N.º 3046',
    51.00,
    51.00,
    TRUE,
    25.50,
    0.00,
    0,
    TIMESTAMP '2026-12-21 12:00:00',
    TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE order_number = 'ENC-2026-000015');

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    1,
    p.name,
    p.category,
    'HYBRID',
    8.000,
    0.600,
    1.30,
    20.00,
    12.00,
    'Peso estimado na importação (a confirmar)',
    0.600,
    NULL,
    12.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Sonhos')
WHERE o.order_number = 'ENC-2026-000015'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 1)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000015' AND oi.line_position = 1
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    2,
    p.name,
    p.category,
    'UNIT',
    4.000,
    NULL,
    1.50,
    NULL,
    6.00,
    NULL,
    NULL,
    NULL,
    6.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Azevias de Grão')
WHERE o.order_number = 'ENC-2026-000015'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 2)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000015' AND oi.line_position = 2
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    3,
    p.name,
    p.category,
    'UNIT',
    4.000,
    NULL,
    1.50,
    NULL,
    6.00,
    NULL,
    NULL,
    NULL,
    6.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Azevias de Batata-Doce')
WHERE o.order_number = 'ENC-2026-000015'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 3)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000015' AND oi.line_position = 3
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    4,
    p.name,
    p.category,
    'UNIT',
    8.000,
    NULL,
    1.50,
    NULL,
    12.00,
    NULL,
    NULL,
    NULL,
    12.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Filhoses')
WHERE o.order_number = 'ENC-2026-000015'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 4)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000015' AND oi.line_position = 4
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    5,
    p.name,
    p.category,
    'UNIT',
    1.000,
    NULL,
    15.00,
    NULL,
    15.00,
    NULL,
    NULL,
    NULL,
    15.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Molotof de Caramelo')
WHERE o.order_number = 'ENC-2026-000015'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 5)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000015' AND oi.line_position = 5
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

-- ENC-2026-000016 / Maria Viana / papel 3047
INSERT INTO orders (order_number, customer_id, customer_name, customer_phone, status, payment_status, pickup_at, notes, subtotal, total, deposit_required, deposit_amount, amount_paid, version, created_at, updated_at)
SELECT
    'ENC-2026-000016',
    (SELECT MIN(id) FROM customers WHERE phone_normalized = '925228252'),
    'Maria Viana',
    '925228252',
    'PENDING',
    'UNPAID',
    TIMESTAMP '2026-12-24 10:00:00',
    'Nota papel N.º 3047 (ano na nota ilegível/2025; usado 2026).',
    25.00,
    25.00,
    FALSE,
    0.00,
    0.00,
    0,
    TIMESTAMP '2026-12-21 12:00:00',
    TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE order_number = 'ENC-2026-000016');

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    1,
    p.name,
    p.category,
    'WEIGHT',
    1.000,
    1.000,
    NULL,
    25.00,
    25.00,
    '1 kg',
    1.000,
    NULL,
    25.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Bolo Rei de Maçã')
WHERE o.order_number = 'ENC-2026-000016'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 1)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000016' AND oi.line_position = 1
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

-- ENC-2026-000017 / Natacha / papel 3033
INSERT INTO orders (order_number, customer_id, customer_name, customer_phone, status, payment_status, pickup_at, notes, subtotal, total, deposit_required, deposit_amount, amount_paid, version, created_at, updated_at)
SELECT
    'ENC-2026-000017',
    (SELECT MIN(id) FROM customers WHERE phone_normalized = '939338760'),
    'Natacha',
    '939338760',
    'PENDING',
    'UNPAID',
    TIMESTAMP '2026-12-24 07:00:00',
    'Nota papel N.º 3033',
    43.70,
    43.70,
    FALSE,
    0.00,
    0.00,
    0,
    TIMESTAMP '2026-12-21 12:00:00',
    TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE order_number = 'ENC-2026-000017');

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    1,
    p.name,
    p.category,
    'WEIGHT',
    1.000,
    1.000,
    NULL,
    21.90,
    21.90,
    NULL,
    1.000,
    NULL,
    21.90,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Bolo Rei Tradicional')
WHERE o.order_number = 'ENC-2026-000017'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 1)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000017' AND oi.line_position = 1
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    2,
    p.name,
    p.category,
    'WEIGHT',
    7.000,
    2.800,
    NULL,
    3.50,
    9.80,
    'Peso estimado (a confirmar)',
    2.800,
    NULL,
    9.80,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Fogaça')
WHERE o.order_number = 'ENC-2026-000017'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 2)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000017' AND oi.line_position = 2
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    3,
    p.name,
    p.category,
    'UNIT',
    5.000,
    NULL,
    1.50,
    NULL,
    7.50,
    NULL,
    NULL,
    NULL,
    7.50,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Filhoses')
WHERE o.order_number = 'ENC-2026-000017'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 3)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000017' AND oi.line_position = 3
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    4,
    p.name,
    p.category,
    'UNIT',
    3.000,
    NULL,
    1.50,
    NULL,
    4.50,
    NULL,
    NULL,
    NULL,
    4.50,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Azevias de Grão')
WHERE o.order_number = 'ENC-2026-000017'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 4)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000017' AND oi.line_position = 4
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

-- ENC-2026-000018 / Miguel Faustino / papel 3056
INSERT INTO orders (order_number, customer_id, customer_name, customer_phone, status, payment_status, pickup_at, notes, subtotal, total, deposit_required, deposit_amount, amount_paid, version, created_at, updated_at)
SELECT
    'ENC-2026-000018',
    (SELECT MIN(id) FROM customers WHERE phone_normalized = '966504377'),
    'Miguel Faustino',
    '966504377',
    'PENDING',
    'UNPAID',
    TIMESTAMP '2026-12-24 13:00:00',
    'Nota papel N.º 3056. «Fatias» interpretadas como Fatias Douradas.',
    27.00,
    27.00,
    FALSE,
    0.00,
    0.00,
    0,
    TIMESTAMP '2026-12-21 12:00:00',
    TIMESTAMP '2026-12-21 12:00:00'
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE order_number = 'ENC-2026-000018');

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    1,
    p.name,
    p.category,
    'UNIT',
    6.000,
    NULL,
    1.50,
    NULL,
    9.00,
    NULL,
    NULL,
    NULL,
    9.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Fatias Douradas')
WHERE o.order_number = 'ENC-2026-000018'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 1)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000018' AND oi.line_position = 1
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    2,
    p.name,
    p.category,
    'UNIT',
    6.000,
    NULL,
    1.50,
    NULL,
    9.00,
    NULL,
    NULL,
    NULL,
    9.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Filhoses')
WHERE o.order_number = 'ENC-2026-000018'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 2)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000018' AND oi.line_position = 2
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

INSERT INTO order_items (
    order_id, product_id, line_position, product_name, category, pricing_type, quantity, weight_kg, unit_price, price_per_kg, line_total, notes, estimated_weight_kg, final_weight_kg, estimated_subtotal, final_subtotal
)
SELECT
    o.id,
    p.id,
    3,
    p.name,
    p.category,
    'HYBRID',
    6.000,
    0.450,
    1.30,
    20.00,
    9.00,
    'Peso estimado na importação (a confirmar)',
    0.450,
    NULL,
    9.00,
    NULL
FROM orders o
JOIN products p ON lower(p.name) = lower('Sonhos')
WHERE o.order_number = 'ENC-2026-000018'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.line_position = 3)
;

INSERT INTO production_items (order_item_id, prepared_quantity, status)
SELECT oi.id, 0, 'PENDING'
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.order_number = 'ENC-2026-000018' AND oi.line_position = 3
  AND NOT EXISTS (SELECT 1 FROM production_items pi WHERE pi.order_item_id = oi.id);

UPDATE order_sequences
SET last_number = GREATEST(last_number, 18)
WHERE sequence_year = 2026;

