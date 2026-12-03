-- One row per city per day.
CREATE TABLE IF NOT EXISTS daily_weather (
    city              TEXT          NOT NULL,
    date              DATE          NOT NULL,
    temp_max_c        NUMERIC(4,1),
    temp_min_c        NUMERIC(4,1),
    precipitation_mm  NUMERIC(5,1),
    loaded_at         TIMESTAMPTZ   NOT NULL DEFAULT now(),
    PRIMARY KEY (city, date)
);
