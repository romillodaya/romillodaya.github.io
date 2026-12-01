"""Two cheaper relatives of RL, on the same weak model and the same checker as rl_finetune.py.

  python pref_finetune.py --run runs/weak --method dpo     # Direct Preference Optimization
  python pref_finetune.py --run runs/weak --method rft     # rejection-sampling fine-tuning

Both start by sampling several answers per prompt from the starting model and checking them.
  dpo: build pairs (one correct, one incorrect answer to the same prompt) and train the model to
       prefer the correct one more than the frozen starting model does. No reward model, no
       sampling during training.
  rft: keep only the correct samples and fine-tune on them with ordinary cross-entropy
       (also called best-of-N or expert iteration). The simplest baseline for any RL method.
"""
import argparse, json, os

import torch
import torch.nn.functional as F

from fm.config import load_run_config
from fm.data import VOCAB, SEQ_LEN, ANSWER_START, tensors
from fm.model import TinyLM, answer_loss
from rl_finetune import sample_answers, accuracy


def answer_logp(model, seqs):
    """Log-probability the model assigns to the answer part of each full sequence."""
    lp = F.log_softmax(model(seqs[:, :-1])[:, ANSWER_START - 1:], dim=-1)
    return lp.gather(-1, seqs[:, ANSWER_START:, None]).squeeze(-1).sum(-1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--run", required=True)
    ap.add_argument("--method", choices=["dpo", "rft"], required=True)
    ap.add_argument("--prompts", type=int, default=2000, help="prompts to sample from")
    ap.add_argument("--group", type=int, default=8, help="samples per prompt")
    ap.add_argument("--epochs", type=int, default=3)
    ap.add_argument("--batch", type=int, default=64)
    ap.add_argument("--lr", type=float, default=3e-4)
    ap.add_argument("--beta", type=float, default=0.1, help="DPO: strength of the pull toward the starting model")
    ap.add_argument("--seed", type=int, default=0)
    args = ap.parse_args()
    torch.manual_seed(args.seed)

    cfg, _ = load_run_config(args.run)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    def build():
        m = TinyLM(len(VOCAB), SEQ_LEN, cfg.d_model, cfg.n_layers, cfg.n_heads, 0.0).to(device)
        m.load_state_dict(torch.load(os.path.join(args.run, "last.pt"), map_location=device, weights_only=False)["model"])
        return m
    model, ref = build(), build().eval()
    train, _ = tensors("train"); test, _ = tensors("test")
    train, test = train.to(device), test.to(device)
    acc0 = accuracy(model, test)

    # 1) sample from the starting model and check every answer (the "verifier")
    seq = train[torch.randperm(len(train), device=device)[:args.prompts]]
    prompts = seq[:, :ANSWER_START].repeat_interleave(args.group, 0)
    truth = seq[:, ANSWER_START:].repeat_interleave(args.group, 0)
    model.eval()
    with torch.no_grad():
        out, _ = sample_answers(model, prompts, 1.0)
    model.train()
    ok = (out[:, ANSWER_START:] == truth).all(1).view(args.prompts, args.group)
    out = out.view(args.prompts, args.group, SEQ_LEN)
    has_any = ok.any(1)
    print(f"before: test accuracy {acc0:.3f}")
    print(f"sampled {args.prompts}x{args.group} answers: {ok.float().mean().item():.3f} correct; "
          f"{has_any.float().mean().item():.3f} of prompts have at least one correct sample")

    # 2) build the training data
    if args.method == "rft":
        data = out[ok]                                                  # every correct sample
        if len(data) == 0:
            raise SystemExit("no correct samples to fine-tune on. Start from a stronger model or sample more prompts.")
        print(f"rft: {len(data)} correct samples to fine-tune on")
    else:
        mixed = ok.any(1) & (~ok).any(1)                                # prompts with a winner and a loser
        idx = mixed.nonzero().squeeze(1)
        if len(idx) == 0:
            raise SystemExit("no prompt had both a correct and an incorrect sample: nothing to build pairs from. "
                             "Start from a stronger model or sample more prompts.")
        g = torch.Generator(device="cpu").manual_seed(args.seed)
        win = torch.stack([out[i, ok[i].nonzero()[torch.randint(0, int(ok[i].sum()), (1,), generator=g)].item()] for i in idx.tolist()])
        lose = torch.stack([out[i, (~ok[i]).nonzero()[torch.randint(0, int((~ok[i]).sum()), (1,), generator=g)].item()] for i in idx.tolist()])
        with torch.no_grad():
            ref_w, ref_l = answer_logp(ref, win), answer_logp(ref, lose)
        print(f"dpo: {len(win)} preference pairs (correct vs incorrect answer to the same prompt)")

    # 3) train
    opt = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=0.0)
    n = len(data) if args.method == "rft" else len(win)
    log = []
    for ep in range(1, args.epochs + 1):
        perm = torch.randperm(n, device=device)
        for k in range(0, n, args.batch):
            b = perm[k:k + args.batch]
            if args.method == "rft":
                loss = answer_loss(model(data[b][:, :-1]), data[b])
            else:
                margin = (answer_logp(model, win[b]) - ref_w[b]) - (answer_logp(model, lose[b]) - ref_l[b])
                loss = -F.logsigmoid(args.beta * margin).mean()
            opt.zero_grad(set_to_none=True); loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0); opt.step()
        acc = accuracy(model, test)
        extra = ""
        if args.method == "dpo":                     # how did the two sides of each pair move?
            with torch.no_grad():
                dw = (answer_logp(model, win) - ref_w).mean().item()
                dl = (answer_logp(model, lose) - ref_l).mean().item()
            extra = f"  change in log-prob: chosen {dw:+.2f}, rejected {dl:+.2f}"
        print(f"epoch {ep}  last batch loss {loss.item():.4f}  test accuracy {acc:.3f}{extra}")
        log.append({"epoch": ep, "test_acc": acc})

    with open(os.path.join(args.run, f"{args.method}_log.json"), "w") as f:
        json.dump({"args": vars(args), "test_acc_before": acc0, "log": log}, f, indent=2)
    print(f"after {args.method}: test accuracy {log[-1]['test_acc']:.3f}   (was {acc0:.3f})")


if __name__ == "__main__":
    main()
