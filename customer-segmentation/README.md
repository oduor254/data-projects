# Customer Segmentation (RFM), Retention, Churn and A/B Testing

**Live findings: [Segmentation](https://data-projects-eight.vercel.app/customers) · [Retention](https://data-projects-eight.vercel.app/customers/retention) · [Churn](https://data-projects-eight.vercel.app/customers/churn) · [A/B test](https://data-projects-eight.vercel.app/customers/abtest)**

Customer analytics on real data, in four parts (parts 1–3 share one retailer's data; part 4 uses a real website experiment):

1. **Segmentation (RFM)** in Python and pandas: who the best customers are, who is slipping away, and what to do about each group.
2. **Retention (cohort analysis)** in PostgreSQL: do new customers come back, and is the business getting better or worse at winning and keeping them?
3. **Churn prediction** with scikit-learn: which customers are likely to stop buying, why, and a recovery plan to keep as many as possible.
4. **A/B testing** with SciPy: did a new landing page get more visitors to buy, and should it launch?

# Part 1: Segmentation (RFM)

Which customers drive the business, who is slipping away, and what should marketing do about each group? This project answers that with **RFM segmentation** in Python and pandas, on **real transactions** from a UK online gift retailer (Online Retail II, about 1 million rows, Dec 2009 to Dec 2011). Most of the retailer's customers are wholesalers.

RFM scores each customer on three things:

- **Recency:** days since their last order (recent customers are more likely to buy again)
- **Frequency:** how many separate orders they placed
- **Monetary:** how much they spent, net of returns

## Key findings

- **A small group carries the business.** *Champions* are **13.6% of customers but 52% of revenue**. Together with *Loyal* customers, 31.7% of customers bring in 79%. The top 20% of spenders bring in 76.7%, close to the 80/20 rule.
- **Start the win-back with 66 customers.** *Can't lose them* used to order 12 times each and spent £464K in total, but their typical last order was 316 days ago. They're few enough to call personally.
- **A bigger leak sits in *At risk*.** 647 former regulars worth £908K haven't ordered in about a year. They suit an automated win-back campaign.
- **27.8% of customers are *Hibernating*:** one order, over a year ago, £287 typical spend. Keep marketing spend on them minimal.
- **Few new customers.** Only 71 placed a first order in the last ~3 weeks. Whether acquisition is slowing is a question for a cohort analysis.

## Segments

| Segment | Customers | % of customers | Revenue | % of revenue | Recommended action |
|---|---:|---:|---:|---:|---|
| Champions | 796 | 13.6 | £8.51M | 52.0 | Reward them, ask for reviews, offer early access |
| Loyal | 1,056 | 18.1 | £4.45M | 27.2 | Upsell higher-value products, loyalty perks |
| Potential loyalists | 707 | 12.1 | £677K | 4.1 | Offer membership or a loyalty programme |
| New | 71 | 1.2 | £24K | 0.1 | Welcome series, make the second order easy |
| Promising | 162 | 2.8 | £54K | 0.3 | Product recommendations |
| Need attention | 287 | 4.9 | £372K | 2.3 | Limited-time offers based on past purchases |
| About to sleep | 420 | 7.2 | £225K | 1.4 | Bestsellers and discounts before they're gone |
| At risk | 647 | 11.1 | £908K | 5.6 | Personalised win-back emails, urgently |
| Can't lose them | 66 | 1.1 | £464K | 2.8 | Personal outreach |
| Hibernating | 1,620 | 27.8 | £675K | 4.1 | Cheap reactivation only |

## Method

1. **Load** ([`load_data.py`](load_data.py)): download the dataset and combine its two yearly Excel sheets into one CSV (Excel takes about a minute to read; CSV takes seconds).
2. **Clean** ([`clean.py`](clean.py)): each rule logs how many rows it removed.

   | Rule | Rows removed | Rows left |
   |---|---:|---:|
   | Raw rows | | 1,067,371 |
   | Exact duplicate rows | 34,335 | 1,033,036 |
   | No customer ID (can't be tied to a customer) | 235,151 | 797,885 |
   | Fees, postage and adjustments, not products | 3,641 | 794,244 |
   | Price of zero or less | 61 | 794,183 |

   **Cancellations are kept and netted off:** 17,587 cancellation rows (£710K) are subtracted from the customer's spend, so a customer who ordered £1,000 and returned £900 counts as a £100 customer. 22% of rows have no customer ID, probably guest checkouts, and are worth raising with the business.
3. **Score** ([`rfm.py`](rfm.py)): Recency, Frequency and Monetary per customer, measured from 10 Dec 2011 (the day after the data ends). Each is scored 1–5 by percentile rank (5 = best). Tied customers share their average rank, so **identical customers always get the same score**. The common `rank(method="first")` approach splits them arbitrarily. 43 customers with no net purchases (only returns) are excluded.

   | Score | Recency (days) | Frequency (orders) | Monetary (net £) |
   |---|---|---|---|
   | 5 | 1–19 | 9+ | 2,846+ |
   | 4 | 20–58 | 5–8 | 1,180–2,840 |
   | 3 | 59–186 | 3–4 | 594–1,180 |
   | 2 | 187–408 | 2 | 278–594 |
   | 1 | 409–739 | 1 | 3–278 |

4. **Segment** ([`segments.py`](segments.py)): the standard RFM segment map, a 5×5 grid of Recency score against Frequency score. Monetary value measures each segment's worth.
5. **Report** ([`report.py`](report.py)): writes a 5 KB JSON summary that the [website page](https://data-projects-eight.vercel.app/customers) reads, so the raw data never leaves this machine.

Every step has a unit test on a small hand-made table with known answers, for example that the netting of returns works and that every score combination maps to a segment.

## Run it

```powershell
cd customer-segmentation
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt

python test_clean.py; python test_rfm.py; python test_segments.py
python load_data.py      # downloads the data the first time (about 2 minutes)
python clean.py
python rfm.py
python segments.py
python report.py         # updates the website's summary file
```

# Part 2: Retention (cohort analysis in SQL)

A **cohort** is everyone whose first order fell in the same month. **Retention** is the share of a cohort that orders again 1, 2, 3… months later.

**Conclusion: an acquisition problem, not a retention problem.** New customer numbers fell 54% (1,509 in Jan–Nov 2011 vs 3,288 a year earlier), but the customers who were won came back at least as often (23.6% ordered again the next month, vs 19.9%) and spent about the same (£913 vs £985 in their first 6 months). The fix is in marketing, not customer service.

- **About 1 in 5 new customers keeps ordering**, and that share fades only slowly over the year.
- **Christmas shapes the year.** Every cohort is most active in October–November (24–27%) and least in January–February (about 11%), as wholesale buyers restock. Customers won in December rarely return.
- A new customer spends about **£450 in their first month** and **£1,507 in their first year** (2010 cohorts).

### Two data traps, handled in SQL

1. **The first month isn't new customers.** The data starts in December 2009, so everyone buying that month looks new, including long-standing customers. That cohort is 2–3 times larger and retains 38% vs about 20%. It is excluded from comparisons (*left-censoring*).
2. **The last month is incomplete.** The data stops on 9 December 2011, so every cohort's last cell reads low. Those cells are excluded.

Neither date is typed in: a `data_limits` view computes both from the data.

### How it's built

- [`load_orders.py`](load_orders.py) collapses the cleaned item lines into **43,877 orders** (one row per invoice) and bulk-loads them into Neon Postgres with `COPY`, as a full refresh in one transaction. Tested in [`test_load_orders.py`](test_load_orders.py).
- [`schema.sql`](schema.sql) defines the `retail_orders` table and two views: `cohort_orders` (each order labelled with its cohort and month number) and `data_limits`.
- [`sql/`](sql/) holds the four queries; [`run_sql.py`](run_sql.py) runs any of them:

| # | Question | SQL techniques |
|---|---|---|
| 1 | [Retention triangle](sql/01_cohort_retention.sql) | CTEs, `DISTINCT`, joins |
| 2 | [New customers vs same month last year](sql/02_new_customers.sql) | `LAG(…, 12)`, `CASE`, `LATERAL` |
| 3 | [Average retention curve, 2010 vs 2011](sql/03_retention_curve.sql) | `generate_series`, `LEFT JOIN`, `FILTER` |
| 4 | [Cumulative spend per new customer](sql/04_cohort_revenue.sql) | running total with `SUM() OVER` |

The [retention page](https://data-projects-eight.vercel.app/customers/retention) runs these files against the database when the site is built and shows a heatmap of the triangle.

```powershell
# after the Part 1 steps load_data.py and clean.py, with DATABASE_URL in .env
python test_load_orders.py
python load_orders.py
python run_sql.py sql/03_retention_curve.sql
```

# Part 3: Churn prediction and recovery plan

**Churned** = no order for 6 months (about 3x the typical 56-day gap between orders). A logistic regression learned from every customer active in the year before **2011-06-10** and whether they then went quiet for 6 months (42.6% did), then scored all **4,261 customers active as of 2011-12-10**.

**Results**

- **The model beats common sense:** AUC **0.794** on 1,081 customers it never saw, vs 0.735 for a "no order in 90 days" rule; 5-fold cross-validated AUC 0.781 (0.767–0.79). 77% of the customers it ranks riskiest really churned. Average predicted risk 43% vs 43% actual, so its probabilities can be read at face value.
- **Engaged customers stay:** more orders, more spend and a wider product range lower churn odds the most; days since the last order raises them the most.
- **About 1,417 customers are expected to churn in the next 6 months, with £689K of £5.1M normal 6-month revenue at risk.**
- **The money at risk is not where the risk is:** high-risk customers are mostly small, often one-order buyers, while over half the revenue at risk sits with low-risk big spenders. So the call list is ranked by **expected loss** (risk × normal spend).

**Recovery plan.** Success rates are planning assumptions, to be replaced by results measured against a control group.

| Action | Who | Customers | Revenue at risk | What to do | Assumed success |
|---|---|---:|---:|---|---:|
| Account manager call | The 100 customers with the most revenue at risk (risk × normal spend) | 100 | £91K | Account manager phones within 2 weeks: ask how things are going and whether anything changed, fix any problem, offer a volume discount on their usual products. Follow up after 30 days. | 20% |
| Proactive check-in | Medium or high risk, high value (top 25% by normal spend) | 9 | £4K | Account manager email timed to their usual reorder gap, with early access to the new season’s range. | 15% |
| Second-order offer | High risk, only one order so far | 395 | £54K | Welcome-back email with a time-limited discount on a second order and recommendations based on their first. | 10% |
| Automated win-back | High risk, lower value | 241 | £27K | Three-email ‘we miss you’ series over 3 weeks: bestsellers, then a 10% voucher, then a last reminder. | 10% |
| Reorder nudges | Medium risk, lower value | 1,172 | £191K | Reminder emails timed to their usual gap between orders, featuring products they bought before. | 8% |
| Keep warm | Low risk | 2,344 | £322K | No special spend: regular newsletter; loyalty perks for high-value customers. | – |

If the assumptions hold, the campaigns keep about **97 customers and £42K**. Rescue alone isn't enough, so the plan adds **prevention**: a second-order programme for every new customer (27% never order twice), reorder reminders at each customer's usual gap, cross-selling to widen the basket, re-scoring monthly, and fixing acquisition.

**How it's built**

- [`churn_features.py`](churn_features.py): features and labels as of a cut-off date, using only earlier data (no leakage); tested in [`test_churn_features.py`](test_churn_features.py).
- [`churn_model.py`](churn_model.py): log-scaled, standardised logistic regression; test split, 5-fold cross-validation, comparison with the rule.
- [`churn_plan.py`](churn_plan.py): scores today's customers, values them by their normal spending rate over their whole history, assigns each a recovery action, and writes the website summary; rules tested in [`test_churn_plan.py`](test_churn_plan.py).

```powershell
python test_churn_features.py; python test_churn_plan.py
python churn_features.py
python churn_model.py
python churn_plan.py
```

**Limits:** the model learned from a June–December window and is applied to December–June, the quietest season, so risk may read high for customers who simply pause after Christmas. Savings ignore discount costs.

# Part 4: A/B test of a new landing page

An online shop split visitors at random: **control** saw the old landing page, **treatment** a new one. Did the new page get a higher share to buy (the **conversion rate**)? Data: 294,478 rows from a real January 2017 experiment (Udacity's public A/B test dataset), 22 days, three countries.

**Results**

- **Data problems found and fixed:** 3,893 rows had a group/page mismatch (e.g. a control user shown the new page), so we can't tell what they saw, and they were dropped. One user appeared twice; their first visit was kept. That leaves 290,584 users.
- **The split is healthy:** 145,274 vs 145,310 users, as even as chance predicts (sample-ratio check p = 0.95).
- **No winner:** old page 12.04%, new page 11.88%: a difference of −0.16 percentage points (pp), 95% range −0.39 to +0.08 pp, p = 0.19.
- **The test was big enough:** it would catch a true lift of 0.34 pp (2.8% relative) 80% of the time. Proving a 0.1 pp lift would need about 1.66 million users per group.
- **No country differs:** Canada, the UK and the US are all within chance (none near the Bonferroni threshold of p < 0.0167 for three tests).
- **Decision: keep the old page.** Test bolder changes next, fix the assignment bug, and fix the sample size before starting rather than stopping when a result looks good.

**How it's built**

- [`abtest.py`](abtest.py): downloads the data if missing, cleans it with a log, checks the split, runs a two-proportion z-test with a 95% confidence interval, computes the minimum detectable effect, splits by country and by day, and writes the website summary. Tested in [`test_abtest.py`](test_abtest.py) against textbook values.

```powershell
python test_abtest.py
python abtest.py
```

**Limits:** one metric (conversion on the visit, no revenue), three weeks only, and the company isn't named.

## Limits

- **Data:** the data is public and anonymised, and it covers one retailer. The segment thresholds are the common defaults; a real business would tune them to its own buying cycle. For a wholesaler, "recent" might reasonably mean 60 days.
- **Retention:** later months of the 2011 curves rest on only 1–3 cohorts and are noisy. Some 2010 "new" customers may be returning customers from before the data starts, which slightly overstates the 2010 figure.
- **The two years are treated as one period.** A customer's frequency and spend cover the whole period, so long-standing customers score higher than equally good newer ones.

## Files

```
customer-segmentation/
├── load_data.py       download and combine the Excel sheets
├── clean.py           cleaning rules, each logged
├── rfm.py             recency, frequency, monetary and 1-5 scores
├── segments.py        segment map, recommended actions, segment summary
├── report.py          JSON summary for the website
├── load_orders.py     one row per order into Postgres (retention)
├── schema.sql         retail_orders table and the cohort views
├── sql/               the four retention queries
├── run_sql.py         run a query file and print the result
├── journey.py         order-by-order customer journey (segmentation page)
├── churn_features.py  churn features and labels as of a cut-off
├── churn_model.py     train and evaluate the churn model
├── churn_plan.py      score customers, recovery plan, website summary
├── abtest.py          A/B test: cleaning, checks, z-test, power, website summary
├── test_*.py          unit tests for each step
└── requirements.txt
```

Data: [Online Retail II](https://archive.ics.uci.edu/dataset/502/online+retail+ii), UCI Machine Learning Repository (CC BY 4.0). A/B test: Udacity Data Analyst course dataset, via [ozlerhakan/ab-test](https://github.com/ozlerhakan/ab-test).
