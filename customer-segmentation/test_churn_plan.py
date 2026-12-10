"""Checks the recovery-plan rules.
Run: python test_churn_plan.py
"""
from churn_plan import PLAYBOOK, plan_for

# the biggest expected losses get a call whatever their risk
assert plan_for(0.15, high_value=True, orders=40, top_loss=True) == "Account manager call"
assert plan_for(0.50, high_value=True, orders=3, top_loss=False) == "Proactive check-in"
assert plan_for(0.90, high_value=True, orders=3, top_loss=False) == "Proactive check-in"
assert plan_for(0.80, high_value=False, orders=1, top_loss=False) == "Second-order offer"
assert plan_for(0.60, high_value=False, orders=4, top_loss=False) == "Automated win-back"  # 60% starts high risk
assert plan_for(0.35, high_value=False, orders=3, top_loss=False) == "Reorder nudges"      # 35% starts medium
assert plan_for(0.34, high_value=True, orders=30, top_loss=False) == "Keep warm"
# every outcome has a playbook entry, and success rates are sane shares
names = {plan_for(r, hv, o, t) for r in (0.1, 0.5, 0.9) for hv in (True, False) for o in (1, 5) for t in (True, False)}
assert names == set(PLAYBOOK), names ^ set(PLAYBOOK)
assert all(0 <= p["success"] < 1 for p in PLAYBOOK.values())
print("churn plan tests passed")
