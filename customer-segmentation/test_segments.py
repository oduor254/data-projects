"""Checks the segment map.
Run: python test_segments.py
"""
from segments import SEGMENTS, segment

# every one of the 25 score combinations gets a known segment, and every segment is reachable
names = {segment(r, f) for r in range(1, 6) for f in range(1, 6)}
assert names == set(SEGMENTS), names ^ set(SEGMENTS)

assert segment(5, 5) == "Champions"
assert segment(5, 1) == "New"
assert segment(4, 1) == "Promising"
assert segment(1, 5) == "Can't lose them"   # were top buyers, gone quiet
assert segment(2, 3) == "At risk"
assert segment(1, 1) == "Hibernating"
assert segment(3, 3) == "Need attention"
assert segment(3, 5) == "Loyal"
print("segment tests passed")
