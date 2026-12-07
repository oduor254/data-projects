-- Q5: What were the longest dry spells (consecutive days with under 1 mm of rain)?
-- Technique: "gaps and islands". Each run of consecutive dry days is an island.

WITH dry_days AS (
    -- Consecutive dates minus a counter give the same value, so each island gets its own id.
    SELECT
        city,
        date,
        date - CAST(ROW_NUMBER() OVER (PARTITION BY city ORDER BY date) AS INT) AS spell_id
    FROM daily_weather
    WHERE precipitation_mm < 1
      AND city IN ('Nairobi', 'Mombasa')
),
spells AS (
    SELECT
        city,
        MIN(date) AS start_date,
        MAX(date) AS end_date,
        COUNT(*)  AS days
    FROM dry_days
    GROUP BY city, spell_id
),
ranked AS (
    SELECT *, RANK() OVER (PARTITION BY city ORDER BY days DESC) AS spell_rank
    FROM spells
)
SELECT city, spell_rank, start_date, end_date, days
FROM ranked
WHERE spell_rank <= 3
ORDER BY city, spell_rank, start_date;
