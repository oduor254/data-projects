-- Q6: What was the wettest 30-day period in each city? (rolling 30-day rainfall)

WITH rolling AS (
    SELECT
        city,
        date,
        SUM(precipitation_mm) OVER w30 AS rain_30d_mm,
        COUNT(*)              OVER w30 AS days_in_window
    FROM daily_weather
    WHERE city IN ('Nairobi', 'Mombasa')
    WINDOW w30 AS (
        PARTITION BY city
        ORDER BY date
        RANGE BETWEEN INTERVAL '29 days' PRECEDING AND CURRENT ROW
    )
),
ranked AS (
    SELECT *, RANK() OVER (PARTITION BY city ORDER BY rain_30d_mm DESC) AS wet_rank
    FROM rolling
    WHERE days_in_window = 30   -- skip the first 29 days, whose windows are incomplete
)
SELECT
    city,
    date - 29   AS window_start,
    date        AS window_end,
    rain_30d_mm
FROM ranked
WHERE wet_rank = 1
ORDER BY city;
