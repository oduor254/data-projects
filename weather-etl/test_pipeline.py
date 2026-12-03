"""Checks transform() with a fake API reply, so no internet or database is needed.
Run: python test_pipeline.py
"""
from datetime import date

from pipeline import transform

fake_reply = {
    "daily": {
        "time": ["2026-12-01", "2026-12-02"],
        "temperature_2m_max": [28.4, None],
        "temperature_2m_min": [16.8, None],
        "precipitation_sum": [0.8, None],
    }
}

rows = transform("Nairobi", fake_reply)

assert rows == [("Nairobi", date(2026, 12, 1), 28.4, 16.8, 0.8)], rows
print("transform test passed")
