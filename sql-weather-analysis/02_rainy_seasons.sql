-- Q2: Which months are wettest? Do Kenya's long rains (Mar-May) and short rains (Oct-Dec) show up?

WITH monthly AS (
    -- step 1: total rain for every city, year and month
    SELECT
        city,
        EXTRACT(YEAR FROM date)  AS year,
        EXTRACT(MONTH FROM date) AS month,
        SUM(precipitation_mm)    AS rain_mm
    FROM daily_weather
    WHERE date < '2026-12-01'   -- complete months only
    GROUP BY city, year, month
)
-- step 2: average those monthly totals across the years
SELECT
    month,
    CASE
        WHEN month IN (3, 4, 5)    THEN 'Long rains'
        WHEN month IN (10, 11, 12) THEN 'Short rains'
        ELSE 'Dry season'
    END                                                 AS season,
    ROUND(AVG(rain_mm) FILTER (WHERE city = 'Nairobi')) AS nairobi_mm,
    ROUND(AVG(rain_mm) FILTER (WHERE city = 'Mombasa')) AS mombasa_mm
FROM monthly
GROUP BY month
ORDER BY month;
