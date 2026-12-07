-- Q4: Is each year hotter than the last?

WITH yearly AS (
    SELECT
        city,
        EXTRACT(YEAR FROM date)    AS year,
        ROUND(AVG(temp_max_c), 2)  AS avg_high_c
    FROM daily_weather
    WHERE date < '2026-01-01'   -- complete years only
      AND city IN ('Nairobi', 'Mombasa')
    GROUP BY city, year
)
SELECT
    city,
    year,
    avg_high_c,
    LAG(avg_high_c) OVER (PARTITION BY city ORDER BY year)              AS prev_year_c,
    avg_high_c - LAG(avg_high_c) OVER (PARTITION BY city ORDER BY year) AS change_c
FROM yearly
ORDER BY city, year;
