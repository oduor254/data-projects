-- Q3: On average, what % of new customers are still ordering N months after their first order?
-- 2010 cohorts vs 2011 cohorts. Excludes the existing-customers cohort, and only counts a cohort for
-- month N if that month is complete, so the short final month doesn't look like customers leaving.

WITH activity AS (
    SELECT DISTINCT customer_id, cohort_month, month_number
    FROM cohort_orders
    WHERE NOT is_cancellation
),
cohort_size AS (
    SELECT cohort_month, COUNT(*) AS customers
    FROM activity
    WHERE month_number = 0
    GROUP BY cohort_month
),
eligible AS (
    -- every (cohort, month N) pair where month N has fully happened
    SELECT s.cohort_month, n.month_number, s.customers
    FROM cohort_size s
    CROSS JOIN generate_series(1, 12) AS n(month_number)
    CROSS JOIN data_limits l
    WHERE s.cohort_month <> l.existing_customers_cohort
      AND s.cohort_month + n.month_number * INTERVAL '1 month' < l.partial_month
),
retained AS (
    SELECT e.cohort_month, e.month_number, e.customers, COUNT(a.customer_id) AS active
    FROM eligible e
    LEFT JOIN activity a USING (cohort_month, month_number)
    GROUP BY e.cohort_month, e.month_number, e.customers
)
SELECT
    month_number,
    ROUND(100.0 * SUM(active) FILTER (WHERE EXTRACT(YEAR FROM cohort_month) = 2010)
               / SUM(customers) FILTER (WHERE EXTRACT(YEAR FROM cohort_month) = 2010), 1) AS cohorts_2010_pct,
    ROUND(100.0 * SUM(active) FILTER (WHERE EXTRACT(YEAR FROM cohort_month) = 2011)
               / SUM(customers) FILTER (WHERE EXTRACT(YEAR FROM cohort_month) = 2011), 1) AS cohorts_2011_pct,
    COUNT(*) FILTER (WHERE EXTRACT(YEAR FROM cohort_month) = 2011)                         AS cohorts_2011_counted
FROM retained
GROUP BY month_number
ORDER BY month_number;
