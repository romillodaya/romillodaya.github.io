"""Tabular Q-learning on a small gridworld. Pure Python, runs in under a second.

  python rl_gridworld.py

The agent starts bottom-left and must reach the goal top-right. Each step costs -1, the pit
costs -20 and ends the episode, the goal gives +10 and ends the episode. Read the code with the
"Reinforcement learning foundations" page open: every line of the update is the Bellman equation.
"""
import random

W, H = 5, 4
START, GOAL, PIT = (0, 0), (4, 3), (2, 1)
WALLS = {(1, 1), (3, 2)}
ACTIONS = {"up": (0, 1), "down": (0, -1), "left": (-1, 0), "right": (1, 0)}


def step(state, action):
    """The environment: returns (next_state, reward, done). The agent never sees this code."""
    dx, dy = ACTIONS[action]
    nxt = (min(W - 1, max(0, state[0] + dx)), min(H - 1, max(0, state[1] + dy)))
    if nxt in WALLS:
        nxt = state
    if nxt == GOAL:
        return nxt, 10.0, True
    if nxt == PIT:
        return nxt, -20.0, True
    return nxt, -1.0, False


def train(episodes=2000, alpha=0.2, gamma=0.95, eps_start=1.0, eps_end=0.05, seed=0):
    rng = random.Random(seed)
    Q = {(x, y): {a: 0.0 for a in ACTIONS} for x in range(W) for y in range(H)}
    returns = []
    for ep in range(episodes):
        eps = eps_start + (eps_end - eps_start) * ep / episodes      # explore a lot early, little late
        s, done, total = START, False, 0.0
        for _ in range(100):
            a = rng.choice(list(ACTIONS)) if rng.random() < eps else max(Q[s], key=Q[s].get)
            s2, r, done = step(s, a)
            # Q-learning: move Q(s,a) toward  r + gamma * max_a' Q(s',a')   (0 after a terminal state)
            target = r + (0.0 if done else gamma * max(Q[s2].values()))
            Q[s][a] += alpha * (target - Q[s][a])
            s, total = s2, total + r
            if done:
                break
        returns.append(total)
    return Q, returns


def greedy_path(Q):
    s, path = START, [START]
    for _ in range(30):
        s, _, done = step(s, max(Q[s], key=Q[s].get))
        path.append(s)
        if done:
            break
    return path


if __name__ == "__main__":
    Q, returns = train()
    avg = lambda xs: sum(xs) / len(xs)
    print(f"average return, first 100 episodes: {avg(returns[:100]):7.2f}")
    print(f"average return, last 100 episodes:  {avg(returns[-100:]):7.2f}")
    arrows = {"up": "^", "down": "v", "left": "<", "right": ">"}
    print("\nlearned greedy policy (G goal, X pit, # wall):")
    for y in reversed(range(H)):
        print("  " + " ".join("G" if (x, y) == GOAL else "X" if (x, y) == PIT else "#" if (x, y) in WALLS
                              else arrows[max(Q[(x, y)], key=Q[(x, y)].get)] for x in range(W)))
    path = greedy_path(Q)
    print(f"\ngreedy path from start: {len(path) - 1} steps, ends at {'the goal' if path[-1] == GOAL else path[-1]}")
    print(f"value of the start state: {max(Q[START].values()):.2f}")
