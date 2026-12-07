-- Q1: Of the customers who first ordered in a given month, what % ordered again 1, 2, 3... months later?
-- One row per cohort (first-order month) and month since their first order. Built on the cohort_orders view.

WITH activity AS (
    -- which months each customer placed a real order in (several orders in a month count once)
    SELECT DISTINCT customer_id, cohort_month, month_number
    FROM cohort_orders
    WHERE NOT is_cancellation
),
cohort_size AS (
    SELECT cohort_month, COUNT(*) AS customers
    FROM activity
    WHERE month_number = 0
    GROUP BY cohort_month
)
SELECT
    a.cohort_month,
    s.customers                                     AS cohort_size,
    a.month_number,
    COUNT(*)                                        AS active_customers,
    ROUND(100.0 * COUNT(*) / s.customers, 1)        AS retention_pct
FROM activity a
JOIN cohort_size s USING (cohort_month)
GROUP BY a.cohort_month, s.customers, a.month_number
ORDER BY a.cohort_month, a.month_number;
