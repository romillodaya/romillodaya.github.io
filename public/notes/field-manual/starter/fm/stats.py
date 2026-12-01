"""The three statistics you need most often. NumPy only."""
import math
import numpy as np


def bootstrap_ci(x, n_boot=10_000, seed=0):
    """Mean of per-item scores with a 95% interval, by resampling items."""
    x = np.asarray(x, float)
    idx = np.random.default_rng(seed).integers(0, len(x), size=(n_boot, len(x)))
    lo, hi = np.percentile(x[idx].mean(axis=1), [2.5, 97.5])
    return float(x.mean()), (float(lo), float(hi))


def paired_bootstrap(a, b, n_boot=10_000, seed=0):
    """Difference (b - a) of two systems scored on the SAME items, with a 95% interval.
    If the interval excludes 0, the difference is unlikely to be noise."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    if a.shape != b.shape:
        raise ValueError("both systems must be scored on the same items, in the same order")
    idx = np.random.default_rng(seed).integers(0, len(a), size=(n_boot, len(a)))
    diff = b[idx].mean(axis=1) - a[idx].mean(axis=1)
    lo, hi = np.percentile(diff, [2.5, 97.5])
    return float((b - a).mean()), (float(lo), float(hi))


def wilson(successes, n, z=1.96):
    """95% interval for a proportion, e.g. 'B preferred in 13 of 20 blind trials'."""
    if n == 0:
        return 0.0, (0.0, 1.0)
    p = successes / n
    den = 1 + z * z / n
    centre = (p + z * z / (2 * n)) / den
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / den
    return p, (centre - half, centre + half)
