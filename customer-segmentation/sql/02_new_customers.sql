-- Q2: How many new customers did the business win each month, compared with the same month a year earlier?
-- No comparison is made against the existing-customers month or for the partial final month:
-- both would be unfair comparisons.

WITH monthly AS (
    SELECT cohort_month AS month, COUNT(DISTINCT customer_id) AS new_customers
    FROM cohort_orders
    GROUP BY cohort_month
),
with_last_year AS (
    SELECT
        month,
        new_customers,
        LAG(month, 12)         OVER (ORDER BY month) AS last_year_month,
        LAG(new_customers, 12) OVER (ORDER BY month) AS last_year_customers
    FROM monthly
)
SELECT
    w.month,
    w.new_customers,
    CASE WHEN fair THEN w.last_year_customers END                                         AS same_month_last_year,
    CASE WHEN fair THEN ROUND(100.0 * (w.new_customers - w.last_year_customers) / w.last_year_customers, 1) END
                                                                                          AS change_pct,
    CASE
        WHEN w.month = l.existing_customers_cohort THEN 'existing customers, not new'
        WHEN w.month = l.partial_month             THEN 'partial month'
    END                                                                                   AS note
FROM with_last_year w
CROSS JOIN data_limits l
CROSS JOIN LATERAL (
    SELECT w.last_year_month IS NOT NULL
       AND w.last_year_month <> l.existing_customers_cohort
       AND w.month <> l.partial_month AS fair
) f
ORDER BY w.month;
