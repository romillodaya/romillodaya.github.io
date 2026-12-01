"""Reinforcement learning with a verifiable reward, on the starter model.

  python train.py run_name=weak steps=300 data_fraction=0.125      # a deliberately weak model
  python rl_finetune.py --run runs/weak                            # improve it with RL only

No target answers are shown to the model here. For each prompt it SAMPLES several answers, a
checker says which are correct (reward 1 or 0), and the policy gradient makes rewarded samples
more likely. This is the idea behind "RL with verifiable rewards" for language models, at toy
scale. The advantage is the reward minus the average reward of the group of samples for the
same prompt, which is the baseline used by GRPO-style methods.
"""
import argparse, json, os

import torch
import torch.nn.functional as F

from fm.config import load_run_config
from fm.data import VOCAB, SEQ_LEN, ANSWER_START, tensors
from fm.model import TinyLM

N_ANS = SEQ_LEN - ANSWER_START


def sample_answers(model, prompts, temperature):
    """Sample an answer for every prompt. Returns tokens (B, 9) and the log-prob of each sampled answer."""
    out, logp = prompts, torch.zeros(prompts.size(0), device=prompts.device)
    for _ in range(N_ANS):
        dist = torch.distributions.Categorical(logits=model(out)[:, -1] / temperature)
        tok = dist.sample()
        logp = logp + dist.log_prob(tok)
        out = torch.cat([out, tok[:, None]], dim=1)
    return out, logp


@torch.no_grad()
def accuracy(model, toks):
    model.eval()
    out = model.generate(toks[:, :ANSWER_START], N_ANS)
    model.train()
    return (out[:, ANSWER_START:] == toks[:, ANSWER_START:]).all(dim=1).float().mean().item()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--run", required=True, help="a trained run directory to start from")
    ap.add_argument("--steps", type=int, default=300)
    ap.add_argument("--prompts", type=int, default=64, help="prompts per step")
    ap.add_argument("--group", type=int, default=8, help="sampled answers per prompt")
    ap.add_argument("--lr", type=float, default=3e-4)
    ap.add_argument("--temperature", type=float, default=1.0)
    ap.add_argument("--kl", type=float, default=0.0, help="weight of a penalty for drifting from the starting model")
    ap.add_argument("--no-baseline", action="store_true", help="use the raw reward instead of reward minus group mean")
    ap.add_argument("--reward-offset", type=float, default=0.0, help="add a constant to every reward (shows why a baseline matters)")
    ap.add_argument("--seed", type=int, default=0)
    args = ap.parse_args()
    torch.manual_seed(args.seed)

    cfg, _ = load_run_config(args.run)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    def build():
        m = TinyLM(len(VOCAB), SEQ_LEN, cfg.d_model, cfg.n_layers, cfg.n_heads, 0.0).to(device)
        m.load_state_dict(torch.load(os.path.join(args.run, "last.pt"), map_location=device, weights_only=False)["model"])
        return m
    model, ref = build(), build().eval()                    # ref: frozen copy of the starting policy
    opt = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=0.0)

    train, _ = tensors("train"); test, _ = tensors("test")
    train, test = train.to(device), test.to(device)
    acc0 = accuracy(model, test)
    print(f"before RL: test accuracy {acc0:.3f}")
    log = []
    for step in range(1, args.steps + 1):
        seq = train[torch.randint(0, len(train), (args.prompts,), device=device)]
        prompts = seq[:, :ANSWER_START].repeat_interleave(args.group, dim=0)          # (P*G, 6)
        truth = seq[:, ANSWER_START:].repeat_interleave(args.group, dim=0)
        out, logp = sample_answers(model, prompts, args.temperature)
        reward = (out[:, ANSWER_START:] == truth).all(dim=1).float()                  # the verifier
        r = (reward + args.reward_offset).view(args.prompts, args.group)
        adv = r.view(-1) if args.no_baseline else (r - r.mean(dim=1, keepdim=True)).view(-1)   # group baseline
        loss = -(adv.detach() * logp).mean()                                          # REINFORCE
        if args.kl > 0:                                                               # stay near the start
            with torch.no_grad():
                ref_lp = F.log_softmax(ref(out[:, :-1])[:, ANSWER_START - 1:], -1)
            lp = F.log_softmax(model(out[:, :-1])[:, ANSWER_START - 1:], -1)
            loss = loss + args.kl * (lp.exp() * (lp - ref_lp)).sum(-1).mean()
        opt.zero_grad(set_to_none=True); loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step()
        if step % 50 == 0 or step == args.steps:
            acc = accuracy(model, test)
            print(f"step {step:4d}  mean sampled reward {reward.mean().item():.3f}  test accuracy {acc:.3f}")
            log.append({"step": step, "mean_reward": reward.mean().item(), "test_acc": acc})

    with open(os.path.join(args.run, "rl_log.json"), "w") as f:
        json.dump({"args": vars(args), "test_acc_before": acc0, "log": log}, f, indent=2)
    torch.save({"model": model.state_dict(), "step": args.steps}, os.path.join(args.run, "rl.pt"))
    print(f"after RL:  test accuracy {log[-1]['test_acc']:.3f}   (was {acc0:.3f})  -> {args.run}/rl.pt")


if __name__ == "__main__":
    main()
