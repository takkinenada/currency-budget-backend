CREATE TABLE IF NOT EXISTS component_price_history (
    id            BIGSERIAL PRIMARY KEY,
    component_id  BIGINT NOT NULL REFERENCES components(id) ON DELETE CASCADE,
    price_uah     NUMERIC(19, 2) NOT NULL,
    store_name    VARCHAR(32),
    recorded_date DATE NOT NULL,
    recorded_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_component_price_history_day UNIQUE (component_id, recorded_date, price_uah)
);

CREATE INDEX IF NOT EXISTS idx_price_history_component_date
    ON component_price_history(component_id, recorded_date);

CREATE INDEX IF NOT EXISTS idx_price_history_component_at
    ON component_price_history(component_id, recorded_at);