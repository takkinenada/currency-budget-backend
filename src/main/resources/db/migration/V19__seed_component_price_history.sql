WITH target_components AS (
    SELECT
        c.id,
        c.category,
        c.price_uah,
        COALESCE(NULLIF(TRIM(c.store_name), ''), 'ROZETKA') AS store_name,
        ROW_NUMBER() OVER (
            PARTITION BY c.category
            ORDER BY
                c.in_stock DESC,
                CASE
                    WHEN c.category = 'CPU' AND c.price_uah BETWEEN 4000 AND 15000 THEN 0
                    WHEN c.category = 'GPU' AND c.price_uah BETWEEN 9000 AND 28000 THEN 0
                    WHEN c.category = 'RAM' AND c.price_uah BETWEEN 1500 AND 5500 THEN 0
                    ELSE 1
                END,
                c.gaming_score DESC,
                c.id ASC
        ) AS rn
    FROM components c
    WHERE c.category IN ('CPU', 'GPU', 'RAM')
      AND c.price_uah > 0
),
     selected_components AS (
         SELECT id, price_uah, store_name, rn
         FROM target_components
         WHERE (category IN ('CPU', 'GPU') AND rn <= 8)
            OR (category = 'RAM' AND rn <= 4)
     ),
     days AS (
         SELECT generate_series(0, 29) AS day_offset
     ),
     base_date AS (
         SELECT (NOW() AT TIME ZONE 'Europe/Kyiv')::date AS today_kyiv
     )
INSERT INTO component_price_history (component_id, price_uah, store_name, recorded_date, recorded_at)
SELECT
    sc.id,
    CASE
        WHEN d.day_offset = 0 THEN sc.price_uah
        WHEN MOD(sc.rn, 3) = 1 THEN
            GREATEST(
                    sc.price_uah + 1.00,
                    ROUND((sc.price_uah * (1.03 + (d.day_offset::numeric / 29.0) * 0.08 + 0.015 * SIN(d.day_offset * 0.7)))::numeric, 2)
            )
        WHEN MOD(sc.rn, 3) = 2 THEN
            GREATEST(
                    1.00,
                    ROUND((sc.price_uah * (0.97 - (d.day_offset::numeric / 29.0) * 0.09 + 0.012 * COS(d.day_offset * 0.8)))::numeric, 2)
            )
        ELSE
            GREATEST(
                    1.00,
                    ROUND((sc.price_uah * (1.00 + 0.055 * SIN(d.day_offset * 0.45) + 0.02 * COS(d.day_offset * 0.9)))::numeric, 2)
            )
        END AS price_uah,
    sc.store_name,
    (bd.today_kyiv - d.day_offset) AS recorded_date,
    LEAST(
            NOW(),
            (((bd.today_kyiv - d.day_offset) + TIME '12:00:00') AT TIME ZONE 'Europe/Kyiv')
    ) AS recorded_at
FROM selected_components sc
         CROSS JOIN days d
         CROSS JOIN base_date bd
    ON CONFLICT (component_id, recorded_date, price_uah) DO NOTHING;