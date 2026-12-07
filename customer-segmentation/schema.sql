-- One row per order (invoice), built from the cleaned Online Retail II transactions.
CREATE TABLE IF NOT EXISTS retail_orders (
    invoice          TEXT           PRIMARY KEY,
    customer_id      INTEGER        NOT NULL,
    ordered_at       TIMESTAMP      NOT NULL,
    country          TEXT           NOT NULL,
    items            INTEGER        NOT NULL,   -- product lines on the order
    revenue          NUMERIC(12,2)  NOT NULL,   -- negative for cancellations
    is_cancellation  BOOLEAN        NOT NULL
);

CREATE INDEX IF NOT EXISTS retail_orders_customer_idx ON retail_orders (customer_id, ordered_at);

-- Every order labelled with its customer's cohort (month of first real order) and how many
-- months after that it was placed (0 = the first month). The retention queries all build on this.
CREATE OR REPLACE VIEW cohort_orders AS
WITH first_orders AS (
    SELECT customer_id, DATE_TRUNC('month', MIN(ordered_at))::date AS cohort_month
    FROM retail_orders
    WHERE NOT is_cancellation
    GROUP BY customer_id
)
SELECT
    o.invoice,
    o.customer_id,
    f.cohort_month,
    DATE_TRUNC('month', o.ordered_at)::date AS order_month,
    (EXTRACT(YEAR FROM AGE(DATE_TRUNC('month', o.ordered_at), f.cohort_month)) * 12
     + EXTRACT(MONTH FROM AGE(DATE_TRUNC('month', o.ordered_at), f.cohort_month)))::int AS month_number,
    o.revenue,
    o.is_cancellation
FROM retail_orders o
JOIN first_orders f USING (customer_id);

-- The two data traps, computed instead of typed in:
-- the first cohort is everyone already buying when the data starts (not new customers),
-- and the last month is incomplete (the data stops part-way through it).
CREATE OR REPLACE VIEW data_limits AS
SELECT
    (SELECT MIN(cohort_month) FROM cohort_orders)                 AS existing_customers_cohort,
    (SELECT DATE_TRUNC('month', MAX(ordered_at))::date FROM retail_orders) AS partial_month;
