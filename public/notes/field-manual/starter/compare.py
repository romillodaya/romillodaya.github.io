"""Compare two evaluated runs on the same items, with a paired bootstrap.

  python compare.py runs/241118-baseline-s0 runs/241118-wider-s0

Refuses to compare results from different evaluation-set versions or different item sets.
"""
import argparse, json, os
from collections import defaultdict

import numpy as np

from fm.stats import paired_bootstrap


def load(run, split):
    with open(os.path.join(run, f"eval_{split}.jsonl")) as f:
        rows = [json.loads(line) for line in f]
    return {r["item"]: r for r in rows}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("base"); ap.add_argument("new")
    ap.add_argument("--split", default="test")
    args = ap.parse_args()
    a, b = load(args.base, args.split), load(args.new, args.split)

    sets = {r["set"] for r in a.values()} | {r["set"] for r in b.values()}
    if len(sets) != 1:
        raise SystemExit(f"refusing to compare: different evaluation sets {sorted(sets)}")
    if a.keys() != b.keys():
        raise SystemExit("refusing to compare: the two runs were not scored on the same items")
    items = sorted(a)
    print(f"base: {args.base}\nnew:  {args.new}\nset:  {sets.pop()}  n={len(items)}\n")

    for metric, better in [("correct", "higher is better"), ("nll", "lower is better")]:
        x = np.array([a[i][metric] for i in items], float)
        y = np.array([b[i][metric] for i in items], float)
        d, (lo, hi) = paired_bootstrap(x, y)
        verdict = "difference is larger than the noise" if lo > 0 or hi < 0 else "cannot be separated from noise"
        print(f"{metric:8s} base {x.mean():.4f}   new {y.mean():.4f}   diff {d:+.4f}   95% [{lo:+.4f}, {hi:+.4f}]   {verdict} ({better})")

    by = defaultdict(list)
    for i in items:
        by[a[i]["slice"]["carries"]].append(b[i]["correct"] - a[i]["correct"])
    print("\naccuracy change by slice")
    for k in sorted(by):
        print(f"  carries={k}: {np.mean(by[k]):+.4f}  (n={len(by[k])})")
    flips = [i for i in items if a[i]["correct"] != b[i]["correct"]]
    print(f"\n{len(flips)} items changed outcome. Look at them: {', '.join(flips[:12])}{' ...' if len(flips) > 12 else ''}")


if __name__ == "__main__":
    main()
