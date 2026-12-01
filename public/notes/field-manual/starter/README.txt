Starter project for the Field Manual
===================================
A complete, small research setup: config, seeded training, checkpoints with exact resume,
per-item evaluation, paired comparison, tests, and two reinforcement-learning exercises.
The task is a toy (two-digit addition as text) so that everything runs on a laptop CPU in
seconds. The full guide is the "Starter kit" page of the manual: ../start/starter-kit.html

Set up once (from this folder):
    python3 -m venv .venv
    source .venv/bin/activate
    pip install -r requirements.txt

Then:
    python -m pytest -q                               # 7 checks, about 20 seconds
    python train.py --overfit-one-batch               # first test of any training code
    python train.py run_name=base-s0                  # about 20 seconds on a laptop CPU
    python evaluate.py --run runs/base-s0             # per-item results + accuracy with interval
    python train.py run_name=small-s0 data_fraction=0.08
    python evaluate.py --run runs/small-s0
    python compare.py runs/small-s0 runs/base-s0      # paired bootstrap, slices, changed items
    python train.py run_name=x --stop-after 500       # rehearse a crash ...
    python train.py run_name=x --resume               # ... and resume exactly
    python rl_gridworld.py                            # tabular Q-learning
    python rl_finetune.py --run runs/small-s0         # RL with a verifiable reward
    python pref_finetune.py --run runs/small-s0 --method dpo   # or --method rft
    python probe.py --run runs/base-s0                # linear probes with an untrained control
    python drills/find_the_bugs.py                    # eight planted problems to find
