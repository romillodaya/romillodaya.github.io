"""A training script with eight planted problems.

  python drills/find_the_bugs.py

It runs without a single error and prints numbers that look like slow progress. That is the point:
this is what real bugs in training code look like. Find all eight. Fix one at a time and rerun
to see what each was costing. Give yourself 45 minutes before opening drills/answers.txt.

Hints, if you want them: three are in the training step, two are in how the model is measured,
one is in the data, one is in the model, one is in the schedule.
"""
import os, random, resource, sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import torch
import torch.nn as nn
import torch.nn.functional as F

from fm.data import VOCAB, SEQ_LEN, ANSWER_START, manifest

torch.manual_seed(0); random.seed(0)
rows = manifest()
random.shuffle(rows)
train_rows, val_rows = rows[:8000], rows[7000:9000]
encode = lambda rs: torch.tensor([[VOCAB.index(c) for c in r["text"]] for r in rs])
train, val = encode(train_rows), encode(val_rows)


class Model(nn.Module):
    def __init__(self, d=64):
        super().__init__()
        self.tok, self.pos = nn.Embedding(len(VOCAB), d), nn.Embedding(SEQ_LEN, d)
        layer = nn.TransformerEncoderLayer(d, 4, 4 * d, dropout=0.2, batch_first=True, norm_first=True)
        self.body = nn.TransformerEncoder(layer, 2, enable_nested_tensor=False)
        self.head = nn.Linear(d, len(VOCAB))

    def forward(self, x):
        h = self.tok(x) + self.pos(torch.arange(x.size(1)))
        return self.head(self.body(h))


model = Model()
opt = torch.optim.AdamW(model.parameters(), lr=2e-3)
sched = torch.optim.lr_scheduler.LambdaLR(opt, lambda s: min(1.0, (s + 1) / 200))     # 200 warmup steps
total = 0

for step in range(1, 401):
    seq = train[torch.randint(0, len(train), (64,))]
    logits = model(seq[:, :-1])
    probs = F.softmax(logits, dim=-1)
    loss = F.cross_entropy(probs[:, ANSWER_START - 1:].reshape(-1, len(VOCAB)), seq[:, ANSWER_START:].reshape(-1))
    loss.backward()
    opt.step()
    total += loss

    if step % 100 == 0:
        out = model(val[:, :-1])
        pred = out[:, ANSWER_START - 1:].argmax(-1)
        acc = (pred == val[:, ANSWER_START:]).all(dim=1).float().mean().item()
        print(f"step {step:4d}  mean train loss {total.item() / step:.4f}  val accuracy {acc:.3f}  lr {sched.get_last_lr()[0]:.1e}")

peak = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / (1024 * 1024 if sys.platform == "darwin" else 1024)
print(f"peak memory {peak:.0f} MB")
