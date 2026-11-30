-- 1. Додаємо ім'я (нікнейм) користувача для розділу «Налаштування профілю»
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS name VARCHAR(100);

UPDATE users
SET name = COALESCE(NULLIF(TRIM(split_part(email, '@', 1)), ''), 'Користувач')
WHERE name IS NULL OR TRIM(name) = '';

-- 2. Уніфікуємо форм-фактор ('Micro-ATX' -> 'mATX') для коректного зіставлення плат і корпусів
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

-- 3. Гарантуємо заповнення tdp_watts (TDP у Вт для CPU/GPU та потужність у Вт для PSU)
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

-- 4. Гарантуємо заповнення length_mm для відеокарт і корпусів
UPDATE components
SET length_mm = CASE category
                    WHEN 'GPU' THEN 260
                    WHEN 'CASE' THEN 340
                    ELSE length_mm
    END
WHERE length_mm IS NULL
  AND category IN ('GPU', 'CASE');

-- 5. Автоматична перевірка цілісності атрибутів сумісності та енергоспоживання
DO $$
DECLARE
missing_socket BIGINT;
    missing_memory BIGINT;
    missing_form_factor BIGINT;
    invalid_power BIGINT;
    missing_length BIGINT;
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

SELECT COUNT(*) INTO missing_length
FROM components
WHERE category IN ('GPU', 'CASE')
  AND (length_mm IS NULL OR length_mm <= 0);

IF missing_socket > 0 OR missing_memory > 0 OR missing_form_factor > 0 OR invalid_power > 0 OR missing_length > 0 THEN
        RAISE EXCEPTION 'Порушення цілісності даних components: socket=%, memory_type=%, form_factor=%, power=%, length=%',
            missing_socket, missing_memory, missing_form_factor, invalid_power, missing_length;
END IF;
END $$;

ANALYZE users;
ANALYZE components;