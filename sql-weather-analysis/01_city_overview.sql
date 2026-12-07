-- Q1: How do Nairobi and Mombasa compare overall?

SELECT
    city,
    COUNT(*)                                   AS days,
    ROUND(AVG(temp_max_c), 1)                  AS avg_high_c,
    ROUND(AVG(temp_min_c), 1)                  AS avg_low_c,
    MAX(temp_max_c)                            AS record_high_c,
    MIN(temp_min_c)                            AS record_low_c,
    ROUND(AVG(precipitation_mm) * 365.25)      AS avg_rain_per_year_mm,
    ROUND(100.0 * COUNT(*) FILTER (WHERE precipitation_mm >= 1) / COUNT(*), 1)
                                               AS pct_rainy_days
FROM daily_weather
WHERE city IN ('Nairobi', 'Mombasa')
GROUP BY city
ORDER BY city;
