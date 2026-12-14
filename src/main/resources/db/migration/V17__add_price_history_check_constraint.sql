DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'chk_component_price_history_price_positive'
          AND conrelid = 'component_price_history'::regclass
    ) THEN
ALTER TABLE component_price_history
    ADD CONSTRAINT chk_component_price_history_price_positive
        CHECK (price_uah > 0);
END IF;
END $$;