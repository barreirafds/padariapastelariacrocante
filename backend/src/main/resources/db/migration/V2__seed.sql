-- Catalog of 40 products and the singleton business settings row.

INSERT INTO business_settings (
    id, business_name, nif, phone, mobile, slogan, timezone,
    deposit_threshold, deposit_percentage, overdue_minutes, address, updated_at
) VALUES (
    1,
    'Pastelaria Crocante',
    '507184122',
    '214 445 900',
    '960 097 264',
    'A diferença da Qualidade',
    'Europe/Lisbon',
    50.00,
    50.00,
    30,
    NULL,
    TIMESTAMP '2026-01-01 00:00:00'
);

INSERT INTO products (
    name, category, pricing_type, unit_price, price_per_kg, hybrid_threshold, active, created_at, updated_at
) VALUES
    ('Bolo Rei Tradicional', 'Bolos de Natal', 'WEIGHT', NULL, 21.90, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Bolo Estartalado', 'Bolos de Natal', 'WEIGHT', NULL, 25.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Bolo Rei de Chocolate', 'Bolos de Natal', 'WEIGHT', NULL, 25.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Bolo Rei de Maçã', 'Bolos de Natal', 'WEIGHT', NULL, 25.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Bolo Rei de Gila', 'Bolos de Natal', 'WEIGHT', NULL, 25.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Tronco de Natal de Chocolate', 'Bolos de Natal', 'WEIGHT', NULL, 12.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Tronco de Natal de Doce de Ovos', 'Bolos de Natal', 'WEIGHT', NULL, 12.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Tarte de Nata', 'Bolos, Tortas e Tartes', 'WEIGHT', NULL, 15.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Tarte de Limão Merengada', 'Bolos, Tortas e Tartes', 'WEIGHT', NULL, 15.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Tarte de Amêndoa', 'Bolos, Tortas e Tartes', 'WEIGHT', NULL, 15.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Tarte de Maçã', 'Bolos, Tortas e Tartes', 'WEIGHT', NULL, 15.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Torta de Laranja', 'Bolos, Tortas e Tartes', 'WEIGHT', NULL, 12.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Torta Red Velvet', 'Bolos, Tortas e Tartes', 'WEIGHT', NULL, 12.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Torta Brigadeiro', 'Bolos, Tortas e Tartes', 'WEIGHT', NULL, 12.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Pão de Ló Simples', 'Bolos, Tortas e Tartes', 'WEIGHT', NULL, 12.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Broa Castelar', 'Especialidades', 'WEIGHT', NULL, 20.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Broa Espécie', 'Especialidades', 'WEIGHT', NULL, 20.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Castanha de Ovo', 'Especialidades', 'WEIGHT', NULL, 25.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Lampreia', 'Especialidades', 'WEIGHT', NULL, 25.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Fios de Ovos', 'Especialidades', 'WEIGHT', NULL, 25.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Semifrio de Morango', 'Especialidades', 'WEIGHT', NULL, 15.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Semifrio de Frutos Vermelhos', 'Especialidades', 'WEIGHT', NULL, 15.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Bola de Carne', 'Salgados Especiais', 'WEIGHT', NULL, 18.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Pão de Jamón', 'Salgados Especiais', 'WEIGHT', NULL, 19.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Miniaturas Salgadas de Fiambre', 'Miniaturas Salgadas', 'WEIGHT', NULL, 18.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Miniaturas Salgadas de Salsicha', 'Miniaturas Salgadas', 'WEIGHT', NULL, 18.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Miniaturas Salgadas de Chourição', 'Miniaturas Salgadas', 'WEIGHT', NULL, 18.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Miniaturas Salgadas de Queijo', 'Miniaturas Salgadas', 'WEIGHT', NULL, 18.00, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Azevias de Grão', 'Doces Tradicionais', 'UNIT', 1.50, NULL, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Azevias de Batata-Doce', 'Doces Tradicionais', 'UNIT', 1.50, NULL, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Coscorões', 'Doces Tradicionais', 'UNIT', 1.50, NULL, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Fatias Douradas', 'Doces Tradicionais', 'UNIT', 1.50, NULL, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Filhoses', 'Doces Tradicionais', 'UNIT', 1.50, NULL, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Trouxas de Ovos', 'Doces Tradicionais', 'UNIT', 2.00, NULL, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Molotof Simples', 'Bolos, Tortas e Tartes', 'UNIT', 10.00, NULL, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Molotof de Caramelo', 'Bolos, Tortas e Tartes', 'UNIT', 15.00, NULL, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Molotof de Doce de Ovos', 'Bolos, Tortas e Tartes', 'UNIT', 15.00, NULL, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Pudim de Ovos', 'Bolos, Tortas e Tartes', 'UNIT', 10.00, NULL, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Hallaca', 'Salgados Especiais', 'UNIT', 9.90, NULL, NULL, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00'),
    ('Sonhos', 'Doces Tradicionais', 'HYBRID', 1.30, 20.00, 5, TRUE, TIMESTAMP '2026-01-01 00:00:00', TIMESTAMP '2026-01-01 00:00:00');
