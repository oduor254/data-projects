"""Part 4: A/B test. Did a new landing page get more visitors to buy than the old one?

Data: an e-commerce landing-page experiment (about 290,000 users, January 2017). It is the public teaching
dataset from Udacity's Data Analyst course, mirrored on GitHub. Control saw the old page, treatment the new one.
Writes the website summary to weather-dashboard/app/customers/abtest/abtest-summary.json.
Run: python abtest.py
"""
import json
import urllib.request
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.stats import chisquare, norm

HERE = Path(__file__).resolve().parent
DATA = HERE / "data" / "abtest"
OUT = HERE.parent / "weather-dashboard" / "app" / "customers" / "abtest" / "abtest-summary.json"
SOURCE = "https://raw.githubusercontent.com/ozlerhakan/ab-test/HEAD/"
ALPHA, POWER = 0.05, 0.80  # 5% false-alarm risk; 80% chance to catch a real effect of the target size


def download():
    DATA.mkdir(parents=True, exist_ok=True)
    for name in ("ab_data.csv", "countries.csv"):
        if not (DATA / name).exists():
            urllib.request.urlretrieve(SOURCE + name, DATA / name)


def clean(df):
    """Drop rows whose group and page disagree (we can't tell what they really saw), then keep each user once.
    Returns (clean df, log of what was removed)."""
    log = [("Raw rows", len(df))]
    aligned = (df["group"] == "control") == (df["landing_page"] == "old_page")
    df = df[aligned]
    log.append(("Group and page disagree (e.g. control user shown the new page)", int((~aligned).sum())))
    dup = df["user_id"].duplicated()  # keep a user's first visit so each person counts once
    df = df[~dup]
    log.append(("Same user twice: kept the first visit", int(dup.sum())))
    log.append(("Users analysed", len(df)))
    return df, log


def srm_p(n_control, n_treatment):
    """Sample ratio mismatch: p-value that a planned 50/50 split came out this uneven by chance.
    A tiny p (under 0.001) means the split itself is broken and the test can't be trusted."""
    return float(chisquare([n_control, n_treatment]).pvalue)


def compare(conv_a, n_a, conv_b, n_b, alpha=ALPHA):
    """Two-proportion z-test of B against A. Returns rates, difference with confidence interval and p-value."""
    p_a, p_b = conv_a / n_a, conv_b / n_b
    pooled = (conv_a + conv_b) / (n_a + n_b)  # if there were no difference, both share this rate
    z = (p_b - p_a) / np.sqrt(pooled * (1 - pooled) * (1 / n_a + 1 / n_b))
    se = np.sqrt(p_a * (1 - p_a) / n_a + p_b * (1 - p_b) / n_b)
    margin = norm.ppf(1 - alpha / 2) * se
    return {
        "rate_a": p_a, "rate_b": p_b, "diff": p_b - p_a, "low": p_b - p_a - margin, "high": p_b - p_a + margin,
        "relative": (p_b - p_a) / p_a, "z": float(z), "p": float(2 * norm.sf(abs(z))),
    }


def mde(rate, n_per_group, alpha=ALPHA, power=POWER):
    """Minimum detectable effect: the smallest true difference this many users per group catches 80% of the time."""
    return (norm.ppf(1 - alpha / 2) + norm.ppf(power)) * np.sqrt(2 * rate * (1 - rate) / n_per_group)


def users_needed(rate, effect, alpha=ALPHA, power=POWER):
    """Users per group needed to detect `effect` (absolute difference): mde() solved for n."""
    return int(np.ceil(2 * rate * (1 - rate) * ((norm.ppf(1 - alpha / 2) + norm.ppf(power)) / effect) ** 2))


def pct(x, digits=2):
    return round(100 * float(x), digits)


def result_row(label, g):
    """Compare treatment with control inside one slice of users."""
    a, b = g[g["group"] == "control"]["converted"], g[g["group"] == "treatment"]["converted"]
    r = compare(a.sum(), len(a), b.sum(), len(b))
    return {
        "label": label, "users_control": len(a), "users_treatment": len(b),
        "rate_control": pct(r["rate_a"]), "rate_treatment": pct(r["rate_b"]),
        "diff_pp": pct(r["diff"]), "low_pp": pct(r["low"]), "high_pp": pct(r["high"]),
        "relative_pct": pct(r["relative"], 1), "p": round(r["p"], 3),
    }


if __name__ == "__main__":
    download()
    raw = pd.read_csv(DATA / "ab_data.csv", parse_dates=["timestamp"])
    df, log = clean(raw)
    df = df.merge(pd.read_csv(DATA / "countries.csv"), on="user_id", how="left")

    n = df["group"].value_counts()
    overall = result_row("All users", df)
    base = df.loc[df["group"] == "control", "converted"].mean()
    detectable = mde(base, n.min())

    # 3 countries = 3 tests, so each needs p < 0.05 / 3 before we believe a country differs (Bonferroni)
    countries = [result_row(c, g) for c, g in df.groupby("country")]

    # The running result day by day: what someone peeking at the dashboard would have seen
    df["day"] = df["timestamp"].dt.normalize()
    running = []
    for day in sorted(df["day"].unique())[1:]:  # day 1 is a partial day
        r = result_row(f"{day:%Y-%m-%d}", df[df["day"] <= day])
        running.append({"day": r["label"], "diff_pp": r["diff_pp"], "low_pp": r["low_pp"], "high_pp": r["high_pp"], "p": r["p"]})

    summary = {
        "period": {"start": f"{df['timestamp'].min():%Y-%m-%d}", "end": f"{df['timestamp'].max():%Y-%m-%d}",
                   "days": int((df["timestamp"].max() - df["timestamp"].min()).days) + 1},
        "cleaning": [{"step": s, "rows": r} for s, r in log],
        "users": {"control": int(n["control"]), "treatment": int(n["treatment"])},
        "srm_p": round(srm_p(n["control"], n["treatment"]), 3),
        "alpha": ALPHA, "power": POWER,
        "overall": overall,
        "mde_pp": pct(detectable),
        "mde_relative_pct": pct(detectable / base, 1),
        "users_for_0_1pp": users_needed(base, 0.001),
        "countries": countries,
        "bonferroni_alpha": round(ALPHA / len(countries), 4),
        "running": running,
    }
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps(summary, indent=2), encoding="utf-8")

    pd.set_option("display.width", 200)
    print(pd.DataFrame(log, columns=["step", "rows"]).to_string(index=False), "\n")
    print(f"Split: {n['control']:,} control vs {n['treatment']:,} treatment, SRM p = {summary['srm_p']}")
    print(pd.DataFrame([overall, *countries]).to_string(index=False))
    print(f"\nDetectable with 80% power: {summary['mde_pp']} pp ({summary['mde_relative_pct']}% relative)")
    print(f"Users per group to detect 0.1 pp: {summary['users_for_0_1pp']:,}")
    print("Running result, first and last days:\n", pd.DataFrame(running).iloc[[0, 1, 2, 3, -1]].to_string(index=False))
