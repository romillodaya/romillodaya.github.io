"""A toy task with a real evaluation: two-digit addition written as text, e.g. "12+07=019".

It is small enough to train on a laptop CPU in about a minute, and it has what a real task has:
a fixed train/val/test split, slices (how many carries the sum needs), and a per-item metric.
Swap this file for your audio dataset; the rest of the project keeps its shape.
"""
import hashlib
import torch

VOCAB = "0123456789+="
STOI = {c: i for i, c in enumerate(VOCAB)}
SEQ_LEN = 9          # "12+07=019"
ANSWER_START = 6     # index of the first answer character


def text(a, b):
    return f"{a:02d}+{b:02d}={a + b:03d}"


def carries(a, b):
    c1 = (a % 10 + b % 10) >= 10
    c2 = (a // 10 + b // 10 + c1) >= 10
    return int(c1) + int(c2)


def split_of(a, b):
    """Deterministic split from a hash of the item, so it never changes between runs."""
    h = hashlib.md5(f"{a},{b}".encode()).digest()[0] % 10
    return "test" if h == 0 else "val" if h == 1 else "train"


def manifest():
    """One record per example: the single source of truth for what is in which split."""
    return [{"id": f"{a:02d}+{b:02d}", "a": a, "b": b, "split": split_of(a, b),
             "carries": carries(a, b), "text": text(a, b)}
            for a in range(100) for b in range(100)]


def tensors(split, fraction=1.0):
    """(N, 9) token tensor and the matching manifest rows.

    Training subsets are nested: the 25% subset contains the 12.5% subset, so a learning
    curve measures the effect of more data and not of different data.
    """
    rows = [r for r in manifest() if r["split"] == split]
    if split == "train" and fraction < 1.0:
        order = torch.randperm(len(rows), generator=torch.Generator().manual_seed(1234)).tolist()
        rows = [rows[i] for i in order[:max(1, int(len(rows) * fraction))]]
    toks = torch.tensor([[STOI[c] for c in r["text"]] for r in rows], dtype=torch.long)
    return toks, rows
