-- Q4: How much is a new customer worth over time? Average cumulative net spend per customer,
-- N months after their first order. 2010 cohorts vs 2011 cohorts, same exclusions as Q3.

WITH cohort_size AS (
    SELECT cohort_month, COUNT(DISTINCT customer_id) AS customers
    FROM cohort_orders
    GROUP BY cohort_month
),
monthly_revenue AS (
    -- net revenue each cohort brought in, per month since first order (returns subtract)
    SELECT cohort_month, month_number, SUM(revenue) AS revenue
    FROM cohort_orders
    WHERE month_number BETWEEN 0 AND 12
    GROUP BY cohort_month, month_number
),
eligible AS (
    SELECT s.cohort_month, n.month_number, s.customers
    FROM cohort_size s
    CROSS JOIN generate_series(0, 12) AS n(month_number)
    CROSS JOIN data_limits l
    WHERE s.cohort_month <> l.existing_customers_cohort
      AND s.cohort_month + n.month_number * INTERVAL '1 month' < l.partial_month
),
cumulative AS (
    -- running total per cohort: spend so far by month N
    SELECT
        e.cohort_month, e.month_number, e.customers,
        SUM(COALESCE(r.revenue, 0)) OVER (PARTITION BY e.cohort_month ORDER BY e.month_number) AS revenue_to_date
    FROM eligible e
    LEFT JOIN monthly_revenue r USING (cohort_month, month_number)
)
SELECT
    month_number,
    ROUND(SUM(revenue_to_date) FILTER (WHERE EXTRACT(YEAR FROM cohort_month) = 2010)
        / SUM(customers)       FILTER (WHERE EXTRACT(YEAR FROM cohort_month) = 2010)) AS spend_per_customer_2010,
    ROUND(SUM(revenue_to_date) FILTER (WHERE EXTRACT(YEAR FROM cohort_month) = 2011)
        / SUM(customers)       FILTER (WHERE EXTRACT(YEAR FROM cohort_month) = 2011)) AS spend_per_customer_2011
FROM cumulative
GROUP BY month_number
ORDER BY month_number;
