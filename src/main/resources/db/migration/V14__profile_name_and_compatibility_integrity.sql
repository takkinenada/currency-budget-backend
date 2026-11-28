-- 1. Додаємо ім'я (нікнейм) користувача для розділу «Налаштування профілю»
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS name VARCHAR(100);

UPDATE users
SET name = COALESCE(NULLIF(TRIM(split_part(email, '@', 1)), ''), 'Користувач')
WHERE name IS NULL OR TRIM(name) = '';

-- 2. Уніфікуємо форм-фактор ('Micro-ATX' -> 'mATX') для коректної перевірки сумісності
UPDATE components
SET form_factor = 'mATX'
WHERE form_factor ILIKE 'Micro-ATX';

UPDATE components
SET form_factor = CASE
                      WHEN name ILIKE '%Mini-ITX%' OR short_spec ILIKE '%Mini-ITX%' OR name ILIKE '%ITX%' THEN 'Mini-ITX'
    WHEN name ILIKE '%Micro-ATX%' OR short_spec ILIKE '%mATX%' OR name ~* '[BHA]\d{3}M' THEN 'mATX'
    WHEN name ILIKE '%SFX%' OR short_spec ILIKE '%SFX%' THEN 'SFX'
    ELSE 'ATX'
END
WHERE form_factor IS NULL
  AND category IN ('MOTHERBOARD', 'CASE', 'PSU');

-- 3. Гарантуємо відсутність NULL у tdp_watts для всіх категорій комплектуючих
UPDATE components
SET tdp_watts = CASE category
                    WHEN 'CPU' THEN 65
                    WHEN 'GPU' THEN 180
                    WHEN 'PSU' THEN 650
                    WHEN 'MOTHERBOARD' THEN 25
                    WHEN 'RAM' THEN 8
                    WHEN 'SSD' THEN 5
                    WHEN 'CASE' THEN 0
                    ELSE 0
    END
WHERE tdp_watts IS NULL;

-- 4. Перевірка цілісності даних після застосування міграції
DO $$
DECLARE
missing_socket BIGINT;
    missing_memory BIGINT;
    missing_form_factor BIGINT;
    invalid_power BIGINT;
BEGIN
SELECT COUNT(*) INTO missing_socket
FROM components
WHERE category IN ('CPU', 'MOTHERBOARD')
  AND (socket IS NULL OR TRIM(socket) = '');

SELECT COUNT(*) INTO missing_memory
FROM components
WHERE category IN ('CPU', 'MOTHERBOARD', 'RAM')
  AND (memory_type IS NULL OR TRIM(memory_type) = '');

SELECT COUNT(*) INTO missing_form_factor
FROM components
WHERE category IN ('MOTHERBOARD', 'CASE', 'PSU')
  AND (form_factor IS NULL OR TRIM(form_factor) = '');

SELECT COUNT(*) INTO invalid_power
FROM components
WHERE tdp_watts IS NULL
   OR (category IN ('CPU', 'GPU', 'PSU') AND tdp_watts <= 0);

IF missing_socket > 0 OR missing_memory > 0 OR missing_form_factor > 0 OR invalid_power > 0 THEN
        RAISE EXCEPTION 'Порушення цілісності атрибутів сумісності/TDP: socket=%, memory_type=%, form_factor=%, power=%',
            missing_socket, missing_memory, missing_form_factor, invalid_power;
END IF;
END $$;

ANALYZE users;
ANALYZE components;