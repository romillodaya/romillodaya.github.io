"""A small decoder-only transformer: pre-norm blocks, causal attention, tied output embedding."""
import math
import torch
import torch.nn as nn
import torch.nn.functional as F

from .data import ANSWER_START


class Block(nn.Module):
    def __init__(self, d, heads, dropout):
        super().__init__()
        self.heads = heads
        self.ln1, self.ln2 = nn.LayerNorm(d), nn.LayerNorm(d)
        self.qkv = nn.Linear(d, 3 * d, bias=False)
        self.proj = nn.Linear(d, d, bias=False)
        self.mlp = nn.Sequential(nn.Linear(d, 4 * d), nn.GELU(), nn.Linear(4 * d, d))
        self.drop = nn.Dropout(dropout)

    def forward(self, x):                                   # x: (B, T, d)
        B, T, d = x.shape
        q, k, v = self.qkv(self.ln1(x)).view(B, T, 3, self.heads, d // self.heads).permute(2, 0, 3, 1, 4)
        a = F.scaled_dot_product_attention(q, k, v, is_causal=True)      # (B, heads, T, d/heads)
        x = x + self.drop(self.proj(a.transpose(1, 2).reshape(B, T, d)))  # residual stream
        return x + self.drop(self.mlp(self.ln2(x)))


class TinyLM(nn.Module):
    def __init__(self, vocab, max_len, d_model=64, n_layers=2, n_heads=4, dropout=0.0):
        super().__init__()
        self.tok = nn.Embedding(vocab, d_model)
        self.pos = nn.Embedding(max_len, d_model)
        self.blocks = nn.ModuleList([Block(d_model, n_heads, dropout) for _ in range(n_layers)])
        self.ln = nn.LayerNorm(d_model)
        self.head = nn.Linear(d_model, vocab, bias=False)
        self.head.weight = self.tok.weight                  # weight tying
        self.apply(self._init)

    @staticmethod
    def _init(m):
        if isinstance(m, (nn.Linear, nn.Embedding)):
            nn.init.normal_(m.weight, std=0.02)
            if getattr(m, "bias", None) is not None:
                nn.init.zeros_(m.bias)

    def forward(self, idx):                                 # idx: (B, T) -> logits (B, T, V)
        x = self.tok(idx) + self.pos(torch.arange(idx.size(1), device=idx.device))
        for blk in self.blocks:
            x = blk(x)
        return self.head(self.ln(x))

    @torch.no_grad()
    def generate(self, prefix, n):
        """Greedy decoding of n tokens after the prefix. This, not teacher forcing, is what we score."""
        out = prefix
        for _ in range(n):
            out = torch.cat([out, self(out)[:, -1].argmax(-1, keepdim=True)], dim=1)
        return out


def answer_loss(logits, seq, per_item=False):
    """Cross-entropy on the answer digits only. The operand digits are random, so a loss on them
    would be irreducible noise; the same idea as excluding padding or prompt tokens from a loss."""
    tgt = seq[:, ANSWER_START:]                             # (B, 3)
    lg = logits[:, ANSWER_START - 1:]                       # predictions for those positions
    nll = F.cross_entropy(lg.reshape(-1, lg.size(-1)), tgt.reshape(-1), reduction="none").view(tgt.shape)
    return nll.mean(1) if per_item else nll.mean()


def expected_initial_loss(vocab):
    return math.log(vocab)
