"""Evaluate a checkpoint and store PER-ITEM results.

  python evaluate.py --run runs/241118-baseline-s0
  python evaluate.py --run runs/241118-baseline-s0 --ckpt last.pt --split val

Writes runs/<run>/eval_<split>.jsonl with one row per item. Averages are computed from that
file, never stored instead of it: per-item rows are what make paired tests and slices possible.
"""
import argparse, json, os
from collections import defaultdict

import torch

from fm.config import load_run_config
from fm.data import VOCAB, SEQ_LEN, ANSWER_START, tensors
from fm.model import TinyLM, answer_loss
from fm.stats import bootstrap_ci

SET_VERSION = "addition_v1"      # bump when the evaluation set changes; never compare across versions


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--run", required=True)
    ap.add_argument("--ckpt", default="best.pt")
    ap.add_argument("--split", default="test", choices=["val", "test"])
    args = ap.parse_args()

    cfg, saved = load_run_config(args.run)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    model = TinyLM(len(VOCAB), SEQ_LEN, cfg.d_model, cfg.n_layers, cfg.n_heads, cfg.dropout).to(device)
    ck = torch.load(os.path.join(args.run, args.ckpt), map_location=device, weights_only=False)
    model.load_state_dict(ck["model"])
    model.eval()                                             # evaluation mode: no dropout

    toks, rows = tensors(args.split)
    toks = toks.to(device)
    with torch.inference_mode():
        nll = answer_loss(model(toks[:, :-1]), toks, per_item=True).cpu()
        out = model.generate(toks[:, :ANSWER_START], SEQ_LEN - ANSWER_START).cpu()
    correct = (out[:, ANSWER_START:] == toks.cpu()[:, ANSWER_START:]).all(dim=1)

    path = os.path.join(args.run, f"eval_{args.split}.jsonl")
    with open(path, "w") as f:
        for r, c, l, o in zip(rows, correct.tolist(), nll.tolist(), out.tolist()):
            f.write(json.dumps({"run": cfg.run_name, "ckpt_step": ck["step"], "set": f"{SET_VERSION}:{args.split}",
                                "item": r["id"], "slice": {"carries": r["carries"]}, "correct": int(c), "nll": l,
                                "pred": "".join(VOCAB[i] for i in o[ANSWER_START:]), "git": saved.get("git")}) + "\n")

    acc, (lo, hi) = bootstrap_ci(correct.float().numpy())
    print(f"{cfg.run_name}  step {ck['step']}  {SET_VERSION}:{args.split}  n={len(rows)}")
    print(f"  exact-match accuracy {acc:.3f}  95% interval [{lo:.3f}, {hi:.3f}]")
    by = defaultdict(list)
    for r, c in zip(rows, correct.tolist()):
        by[r["carries"]].append(c)
    for k in sorted(by):
        print(f"  slice carries={k}:  accuracy {sum(by[k]) / len(by[k]):.3f}  (n={len(by[k])})")
    print(f"  per-item results -> {path}")


if __name__ == "__main__":
    main()
