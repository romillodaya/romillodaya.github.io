"""Linear probes: which layer of the model "knows" a fact, and how much is just the probe?

  python probe.py --run runs/base-s0

For every item, record the model's hidden state at the "=" position (where it must start writing
the answer) after the embedding and after each block. Then train a linear classifier (a probe)
on those vectors to predict a property the model was never told about:
  big_sum   : is a + b at least 100?       (needed for the first answer digit, predicted here)
  ones_carry: do the ones digits carry?     (needed for the second answer digit, predicted later)
The same probes on an UNTRAINED model of the same shape are the control: high accuracy there
means the probe, not the model, did the work.
"""
import argparse, os

import torch
import torch.nn.functional as F

from fm.config import load_run_config
from fm.data import VOCAB, SEQ_LEN, ANSWER_START, tensors
from fm.model import TinyLM

LABELS = {"big_sum": lambda r: int(r["a"] + r["b"] >= 100),
          "ones_carry": lambda r: int(r["a"] % 10 + r["b"] % 10 >= 10)}


@torch.no_grad()
def hidden_states(model, toks):
    """List of (name, (N, d) tensor) at the '=' position, one per layer."""
    pos = ANSWER_START - 1
    acts = []
    hooks = [blk.register_forward_hook(lambda m, i, o: acts.append(o[:, pos])) for blk in model.blocks]
    x = toks[:, :-1]
    emb = (model.tok(x) + model.pos(torch.arange(x.size(1))))[:, pos]
    model(x)
    for h in hooks:
        h.remove()
    return [("embedding", emb)] + [(f"after block {i + 1}", a) for i, a in enumerate(acts)]


def probe_accuracy(xtr, ytr, xte, yte, steps=500):
    mu, sd = xtr.mean(0), xtr.std(0) + 1e-6                     # standardize with TRAIN statistics only
    xtr, xte = (xtr - mu) / sd, (xte - mu) / sd
    lin = torch.nn.Linear(xtr.size(1), 2)
    opt = torch.optim.Adam(lin.parameters(), lr=1e-2, weight_decay=1e-3)
    for _ in range(steps):
        loss = F.cross_entropy(lin(xtr), ytr)
        opt.zero_grad(); loss.backward(); opt.step()
    return (lin(xte).argmax(1) == yte).float().mean().item()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--run", required=True)
    args = ap.parse_args()
    torch.manual_seed(0)
    cfg, _ = load_run_config(args.run)
    trained = TinyLM(len(VOCAB), SEQ_LEN, cfg.d_model, cfg.n_layers, cfg.n_heads, 0.0)
    trained.load_state_dict(torch.load(os.path.join(args.run, "best.pt"), map_location="cpu", weights_only=False)["model"])
    untrained = TinyLM(len(VOCAB), SEQ_LEN, cfg.d_model, cfg.n_layers, cfg.n_heads, 0.0)
    models = {"trained": trained.eval(), "untrained (control)": untrained.eval()}

    tr, tr_rows = tensors("train"); te, te_rows = tensors("test")
    for label, f in LABELS.items():
        ytr = torch.tensor([f(r) for r in tr_rows]); yte = torch.tensor([f(r) for r in te_rows])
        majority = max(yte.float().mean().item(), 1 - yte.float().mean().item())
        print(f"\nprobe target: {label}   (always guessing the majority class scores {majority:.3f})")
        print(f"  {'layer':16s}" + "".join(f"{k:>22s}" for k in models))
        rows = {k: hidden_states(m, tr) for k, m in models.items()}
        rows_te = {k: hidden_states(m, te) for k, m in models.items()}
        for li in range(len(rows["trained"])):
            name = rows["trained"][li][0]
            accs = [probe_accuracy(rows[k][li][1], ytr, rows_te[k][li][1], yte) for k in models]
            print(f"  {name:16s}" + "".join(f"{a:>22.3f}" for a in accs))


if __name__ == "__main__":
    main()
