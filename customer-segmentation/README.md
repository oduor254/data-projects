# Customer Segmentation (RFM)

**Live findings: https://data-projects-eight.vercel.app/customers**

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

## Limits

- **Data:** the data is public and anonymised, and it covers one retailer. The segment thresholds are the common defaults; a real business would tune them to its own buying cycle. For a wholesaler, "recent" might reasonably mean 60 days.
- **The two years are treated as one period.** A customer's frequency and spend cover the whole period, so long-standing customers score higher than equally good newer ones.

## Files

```
customer-segmentation/
├── load_data.py       download and combine the Excel sheets
├── clean.py           cleaning rules, each logged
├── rfm.py             recency, frequency, monetary and 1-5 scores
├── segments.py        segment map, recommended actions, segment summary
├── report.py          JSON summary for the website
├── test_*.py          unit tests for each step
└── requirements.txt
```

Data: [Online Retail II](https://archive.ics.uci.edu/dataset/502/online+retail+ii), UCI Machine Learning Repository (CC BY 4.0).
