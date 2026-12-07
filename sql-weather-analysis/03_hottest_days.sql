-- Q3a: What were the 5 hottest days in each city?

WITH ranked AS (
    SELECT
        city,
        date,
        temp_max_c,
        RANK() OVER (PARTITION BY city ORDER BY temp_max_c DESC) AS heat_rank
    FROM daily_weather
    WHERE city IN ('Nairobi', 'Mombasa')
)
SELECT city, heat_rank, date, temp_max_c
FROM ranked
WHERE heat_rank <= 5
ORDER BY city, heat_rank, date;


-- Q3b: And the 5 coldest nights?

WITH ranked AS (
    SELECT
        city,
        date,
        temp_min_c,
        RANK() OVER (PARTITION BY city ORDER BY temp_min_c ASC) AS cold_rank
    FROM daily_weather
    WHERE city IN ('Nairobi', 'Mombasa')
)
SELECT city, cold_rank, date, temp_min_c
FROM ranked
WHERE cold_rank <= 5
ORDER BY city, cold_rank, date;
