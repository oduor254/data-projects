"""Checks the A/B test cleaning and statistics.
Run: python test_abtest.py
"""
import pandas as pd

from abtest import clean, compare, mde, srm_p, users_needed

raw = pd.DataFrame({
    "user_id":      [1, 2, 3, 3, 4, 5],
    "group":        ["control", "control", "treatment", "treatment", "treatment", "control"],
    "landing_page": ["old_page", "new_page", "new_page", "new_page", "old_page", "old_page"],
    "converted":    [0, 1, 1, 0, 1, 0],
})
df, log = clean(raw)
assert list(df["user_id"]) == [1, 3, 5], df            # 2 and 4 saw the wrong page; 3's repeat dropped
assert df.loc[df["user_id"] == 3, "converted"].item() == 1  # first visit kept
assert dict(log)["Users analysed"] == 3

# textbook example: 200/1000 vs 250/1000 -> z about 2.68, p about 0.007
r = compare(200, 1000, 250, 1000)
assert abs(r["z"] - 2.68) < 0.01 and abs(r["p"] - 0.0073) < 0.0005, r
assert r["low"] < r["diff"] < r["high"] and r["low"] > 0
assert abs(r["relative"] - 0.25) < 1e-9
# no difference -> p = 1, interval centred on zero
r = compare(100, 1000, 100, 1000)
assert r["p"] == 1.0 and abs(r["low"] + r["high"]) < 1e-12

assert srm_p(5000, 5000) == 1.0 and srm_p(5000, 5400) < 0.001
# more users -> smaller detectable effect; users_needed is mde solved for n
assert mde(0.12, 100_000) < mde(0.12, 10_000)
n = users_needed(0.12, 0.01)
assert mde(0.12, n) <= 0.01 < mde(0.12, n - 50)
print("abtest tests passed")
