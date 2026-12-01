"""Fast checks to run before every launch:  python -m pytest -q   (or: python tests/test_smoke.py)

They take a few seconds on a laptop CPU and catch most of the mistakes that would otherwise
show up forty minutes into a paid run.
"""
import json, math, os, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

import torch
from fm.data import VOCAB, SEQ_LEN, manifest, tensors
from fm.model import TinyLM, answer_loss


def run(*args):
    p = subprocess.run([sys.executable, *args], cwd=ROOT, capture_output=True, text=True)
    assert p.returncode == 0, p.stdout + p.stderr
    return p.stdout


def test_splits_are_fixed_and_do_not_overlap():
    m = manifest()
    by = {s: {r["id"] for r in m if r["split"] == s} for s in ("train", "val", "test")}
    assert not (by["train"] & by["val"]) and not (by["train"] & by["test"]) and not (by["val"] & by["test"])
    assert sum(len(v) for v in by.values()) == 10_000
    assert by == {s: {r["id"] for r in manifest() if r["split"] == s} for s in by}      # same every time
    small, _ = tensors("train", 0.125); big, _ = tensors("train", 0.25)
    assert {tuple(r) for r in small.tolist()} <= {tuple(r) for r in big.tolist()}        # nested subsets


def test_untrained_loss_is_ln_vocab():
    torch.manual_seed(0)
    model = TinyLM(len(VOCAB), SEQ_LEN)
    toks, _ = tensors("val")
    loss = answer_loss(model(toks[:, :-1]), toks).item()
    assert abs(loss - math.log(len(VOCAB))) < 0.1, loss


def test_model_cannot_see_the_future():
    """Changing a later token must not change earlier predictions (causal mask works)."""
    torch.manual_seed(0)
    model = TinyLM(len(VOCAB), SEQ_LEN).eval()
    x = torch.randint(0, len(VOCAB), (4, 8)); y = x.clone(); y[:, -1] = (y[:, -1] + 1) % len(VOCAB)
    assert torch.allclose(model(x)[:, :-1], model(y)[:, :-1], atol=1e-6)


def test_overfit_one_batch():
    assert "PASS" in run("train.py", "--overfit-one-batch")


def test_train_eval_compare_end_to_end():
    with tempfile.TemporaryDirectory() as d:
        run("train.py", "--runs-dir", d, "run_name=a", "steps=6", "eval_every=3", "ckpt_every=3", "log_every=3")
        for f in ("config.json", "metrics.jsonl", "last.pt", "best.pt", "summary.json"):
            assert os.path.exists(os.path.join(d, "a", f)), f
        cfg = json.load(open(os.path.join(d, "a", "config.json")))
        assert "git" in cfg and "seed" in cfg and "n_params" in cfg
        run("evaluate.py", "--run", os.path.join(d, "a"))
        rows = [json.loads(l) for l in open(os.path.join(d, "a", "eval_test.jsonl"))]
        assert len(rows) == sum(r["split"] == "test" for r in manifest()) and {"item", "correct", "nll", "slice"} <= rows[0].keys()
        assert "diff +0.0000" in run("compare.py", os.path.join(d, "a"), os.path.join(d, "a"))


def test_resume_continues_exactly():
    """Train 40 steps in one go, and 20 + resume to 40. The final checkpoints must be identical."""
    with tempfile.TemporaryDirectory() as d:
        common = ["steps=40", "eval_every=20", "ckpt_every=20", "log_every=20", "dropout=0.1"]
        run("train.py", "--runs-dir", d, "run_name=straight", *common)
        run("train.py", "--runs-dir", d, "run_name=resumed", *common, "--stop-after", "20")
        run("train.py", "--runs-dir", d, "run_name=resumed", *common, "--resume")
        a = torch.load(os.path.join(d, "straight", "last.pt"), weights_only=False)
        b = torch.load(os.path.join(d, "resumed", "last.pt"), weights_only=False)
        assert a["step"] == b["step"] == 40
        assert all(torch.equal(a["model"][k], b["model"][k]) for k in a["model"]), "weights differ after resume"


def test_rl_and_analysis_scripts_run():
    """The exercise scripts run end to end on a briefly trained model."""
    with tempfile.TemporaryDirectory() as d:
        run("train.py", "--runs-dir", d, "run_name=w", "steps=300", "data_fraction=0.1", "eval_every=150", "ckpt_every=150", "log_every=150")
        w = os.path.join(d, "w")
        assert "after RL" in run("rl_finetune.py", "--run", w, "--steps", "3", "--prompts", "8")
        assert "after rft" in run("pref_finetune.py", "--run", w, "--method", "rft", "--prompts", "200", "--epochs", "1")
        assert "after dpo" in run("pref_finetune.py", "--run", w, "--method", "dpo", "--prompts", "200", "--epochs", "1")
        assert "untrained (control)" in run("probe.py", "--run", w)
    assert "greedy path from start" in run("rl_gridworld.py")


if __name__ == "__main__":
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            fn(); print("ok ", name)
