"""One dataclass holds every setting. Nothing that affects a result is hard-coded elsewhere."""
import json
from dataclasses import dataclass, asdict, fields


@dataclass
class Config:
    # identity
    run_name: str = "debug"          # convention: YYMMDD-experiment-change-sSEED
    experiment: str = "baseline"     # groups the runs that answer one question
    seed: int = 0
    # data
    data_fraction: float = 1.0       # fraction of the training set to use (for learning curves)
    # model
    d_model: int = 64
    n_layers: int = 2
    n_heads: int = 4
    dropout: float = 0.0
    # optimization
    steps: int = 2000
    batch_size: int = 256
    lr: float = 2e-3                 # peak learning rate
    warmup_steps: int = 100
    final_lr_frac: float = 0.1       # cosine decays to this fraction of the peak
    weight_decay: float = 0.01
    grad_clip: float = 1.0
    # logging, evaluation, checkpoints
    log_every: int = 50
    eval_every: int = 250
    eval_items: int = 200            # size of the fixed mini-evaluation subset
    ckpt_every: int = 250
    # kill criterion, written before launch: stop if val loss is above this at this step (0 = off)
    kill_at_step: int = 0
    kill_if_val_loss_above: float = 0.0


def load_config(path=None, overrides=()):
    """Defaults, then a JSON file, then key=value overrides from the command line."""
    cfg = Config()
    types = {f.name: f.type for f in fields(Config)}
    if path:
        with open(path) as f:
            for k, v in json.load(f).items():
                if k not in types:
                    raise KeyError(f"unknown config key in {path}: {k}")
                setattr(cfg, k, v)
    for ov in overrides:
        k, _, v = ov.partition("=")
        if k not in types:
            raise KeyError(f"unknown config key: {k}")
        setattr(cfg, k, type(getattr(cfg, k))(v))
    return cfg


def load_run_config(run_dir):
    """Read back the config a run was launched with (extra keys such as the git hash are ignored)."""
    names = {f.name for f in fields(Config)}
    with open(f"{run_dir}/config.json") as f:
        saved = json.load(f)
    return Config(**{k: v for k, v in saved.items() if k in names}), saved


def save_config(cfg, path, extra=None):
    with open(path, "w") as f:
        json.dump({**asdict(cfg), **(extra or {})}, f, indent=2)
