"""Train one run.

  python train.py run_name=241118-baseline-s0                 # defaults plus overrides
  python train.py --config configs/pilot.json seed=1          # a config file plus overrides
  python train.py run_name=241118-baseline-s0 --resume        # continue after a crash
  python train.py --overfit-one-batch                         # the first test of any new code

Everything a run needs to be reproduced is written to runs/<run_name>/ at launch.
"""
import argparse, json, math, os, random, subprocess, sys, time

import numpy as np
import torch

from fm.config import load_config, save_config
from fm.data import VOCAB, SEQ_LEN, ANSWER_START, tensors
from fm.model import TinyLM, answer_loss, expected_initial_loss


def seed_all(s):
    random.seed(s); np.random.seed(s); torch.manual_seed(s); torch.cuda.manual_seed_all(s)


def git_state():
    try:
        h = subprocess.check_output(["git", "rev-parse", "HEAD"], stderr=subprocess.DEVNULL).decode().strip()
        dirty = subprocess.check_output(["git", "status", "--porcelain"], stderr=subprocess.DEVNULL).decode().strip() != ""
        return h, dirty
    except Exception:
        return "not-a-git-repo", False


def lr_factor(step, cfg):
    """Linear warmup, then cosine decay to final_lr_frac of the peak."""
    if step < cfg.warmup_steps:
        return (step + 1) / cfg.warmup_steps
    p = min(1.0, (step - cfg.warmup_steps) / max(1, cfg.steps - cfg.warmup_steps))
    return cfg.final_lr_frac + (1 - cfg.final_lr_frac) * 0.5 * (1 + math.cos(math.pi * p))


def save_ckpt(path, **state):
    tmp = path + ".tmp"
    torch.save(state, tmp)
    os.replace(tmp, path)            # atomic: a crash never leaves a half-written checkpoint


@torch.no_grad()
def mini_eval(model, toks):
    """Loss and exact-match accuracy on a small fixed subset. Accuracy uses real generation."""
    model.eval()
    loss = answer_loss(model(toks[:, :-1]), toks).item()
    out = model.generate(toks[:, :ANSWER_START], SEQ_LEN - ANSWER_START)
    acc = (out[:, ANSWER_START:] == toks[:, ANSWER_START:]).all(dim=1).float().mean().item()
    model.train()
    return loss, acc


def overfit_one_batch(model, opt, batch):
    """A correct model and training step can memorize one batch. If this fails, nothing else matters."""
    for step in range(1, 501):
        loss = answer_loss(model(batch[:, :-1]), batch)
        opt.zero_grad(set_to_none=True); loss.backward(); opt.step()
        if step % 50 == 0:
            print(f"  step {step:4d}  loss {loss.item():.4f}")
        if loss.item() < 0.01:
            print(f"PASS: memorized one batch in {step} steps (loss {loss.item():.4f})")
            return 0
    print(f"FAIL: loss still {loss.item():.4f} after 500 steps. Look for a bug before training further.")
    return 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config")
    ap.add_argument("--resume", action="store_true")
    ap.add_argument("--overfit-one-batch", action="store_true")
    ap.add_argument("--runs-dir", default="runs")
    ap.add_argument("--stop-after", type=int, default=0, help="exit abruptly after this step, to rehearse a crash")
    ap.add_argument("overrides", nargs="*", help="key=value pairs, e.g. lr=1e-3 seed=1")
    args = ap.parse_args()
    cfg = load_config(args.config, args.overrides)

    device = "cuda" if torch.cuda.is_available() else "cpu"
    seed_all(cfg.seed)
    train, _ = tensors("train", cfg.data_fraction)
    val, _ = tensors("val")
    train, val = train.to(device), val[:cfg.eval_items].to(device)

    model = TinyLM(len(VOCAB), SEQ_LEN, cfg.d_model, cfg.n_layers, cfg.n_heads, cfg.dropout).to(device)
    decay = [p for p in model.parameters() if p.dim() >= 2]       # weight matrices
    no_decay = [p for p in model.parameters() if p.dim() < 2]     # biases and norm gains
    opt = torch.optim.AdamW([{"params": decay, "weight_decay": cfg.weight_decay},
                             {"params": no_decay, "weight_decay": 0.0}], lr=cfg.lr, betas=(0.9, 0.95))

    if args.overfit_one_batch:
        sys.exit(overfit_one_batch(model, opt, train[:64]))

    run_dir = os.path.join(args.runs_dir, cfg.run_name)
    os.makedirs(run_dir, exist_ok=True)
    sched = torch.optim.lr_scheduler.LambdaLR(opt, lambda s: lr_factor(s, cfg))
    sampler = torch.Generator().manual_seed(cfg.seed)             # data order; saved in checkpoints
    step, best_acc = 0, -1.0
    last = os.path.join(run_dir, "last.pt")

    if args.resume and os.path.exists(last):
        ck = torch.load(last, map_location=device, weights_only=False)
        model.load_state_dict(ck["model"]); opt.load_state_dict(ck["opt"]); sched.load_state_dict(ck["sched"])
        sampler.set_state(ck["sampler"]); torch.set_rng_state(ck["torch_rng"])
        step, best_acc = ck["step"], ck["best_acc"]
        print(f"resumed {cfg.run_name} at step {step}")
    else:
        git, dirty = git_state()
        save_config(cfg, os.path.join(run_dir, "config.json"),
                    {"git": git, "git_dirty": dirty, "torch": torch.__version__, "device": device,
                     "n_params": sum(p.numel() for p in model.parameters()), "n_train": len(train), "argv": sys.argv})

    log = open(os.path.join(run_dir, "metrics.jsonl"), "a")
    def emit(**kw):
        log.write(json.dumps(kw) + "\n"); log.flush()

    if step == 0:
        l0, _ = mini_eval(model, val)
        print(f"step 0  val loss {l0:.3f}   expected for an untrained model: ln({len(VOCAB)}) = {expected_initial_loss(len(VOCAB)):.3f}")
        emit(step=0, val_loss=l0)

    model.train()
    t0, tokens, killed = time.time(), 0, False
    while step < cfg.steps:
        idx = torch.randint(0, len(train), (cfg.batch_size,), generator=sampler).to(device)
        seq = train[idx]
        with torch.autocast(device_type=device, dtype=torch.bfloat16, enabled=(device == "cuda")):
            loss = answer_loss(model(seq[:, :-1]), seq)
        opt.zero_grad(set_to_none=True)
        loss.backward()
        gnorm = torch.nn.utils.clip_grad_norm_(model.parameters(), cfg.grad_clip)
        opt.step(); sched.step()
        step += 1; tokens += seq.numel()

        if step % cfg.log_every == 0:
            tps = tokens / (time.time() - t0)
            print(f"step {step:5d}  loss {loss.item():.4f}  lr {sched.get_last_lr()[0]:.2e}  gnorm {gnorm.item():.2f}  {tps:,.0f} tok/s")
            emit(step=step, train_loss=loss.item(), lr=sched.get_last_lr()[0], grad_norm=gnorm.item(), tokens_per_s=tps)

        if step % cfg.eval_every == 0 or step == cfg.steps:
            vl, va = mini_eval(model, val)
            print(f"step {step:5d}  val loss {vl:.4f}  val accuracy {va:.3f}")
            emit(step=step, val_loss=vl, val_acc=va)
            if va > best_acc:
                best_acc = va
                save_ckpt(os.path.join(run_dir, "best.pt"), model=model.state_dict(), step=step, val_acc=va)
            if cfg.kill_at_step and step >= cfg.kill_at_step and vl > cfg.kill_if_val_loss_above:
                print(f"KILLED at step {step}: val loss {vl:.3f} is above the criterion {cfg.kill_if_val_loss_above}")
                killed = True

        if step % cfg.ckpt_every == 0 or step == cfg.steps or killed:
            save_ckpt(last, model=model.state_dict(), opt=opt.state_dict(), sched=sched.state_dict(),
                      sampler=sampler.get_state(), torch_rng=torch.get_rng_state(), step=step, best_acc=best_acc)
        if killed:
            break
        if args.stop_after and step >= args.stop_after:
            print(f"stopped abruptly at step {step} (rehearsing a crash); continue with --resume")
            sys.exit(0)

    with open(os.path.join(run_dir, "summary.json"), "w") as f:
        json.dump({"run": cfg.run_name, "steps": step, "best_val_acc": best_acc, "killed": killed,
                   "seconds": round(time.time() - t0, 1)}, f, indent=2)
    print(f"done: {cfg.run_name}  best val accuracy {best_acc:.3f}  -> {run_dir}")


if __name__ == "__main__":
    main()
