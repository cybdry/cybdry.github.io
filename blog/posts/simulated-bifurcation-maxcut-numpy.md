In [the previous post](post.html?p=what-makes-an-algorithm-quantum-inspired) I described physics-inspired optimisers as one of the three families of quantum-inspired algorithms. This post makes that concrete: we will solve a Max-Cut problem with **simulated bifurcation (SB)** in plain NumPy.

## The problem

Given a graph with adjacency matrix $W$, Max-Cut asks for a split of the nodes into two groups that cuts as many edges as possible. Encode the group of node $i$ as a spin $s_i \in \{-1, +1\}$. An edge is cut when its endpoints disagree, so

$$
\text{cut}(s) = \tfrac{1}{4} \sum_{i,j} W_{ij} (1 - s_i s_j).
$$

Maximising the cut is the same as minimising the Ising energy $E(s) = -\tfrac{1}{2} s^\top J s$ with $J = -W$. Max-Cut is NP-hard, so we look for good solutions, not guaranteed optimal ones.

## Where the idea comes from

Toshiba's researchers started from a quantum device: a network of *Kerr parametric oscillators*. When you slowly increase the pump on such an oscillator, it goes through a bifurcation and settles in one of two stable states, which you can read as a spin. Couple many of them through $J$ and the network tends to settle in a low-energy configuration.

Their insight was that the *classical* equations of motion of this system already solve the problem well. Simulated bifurcation integrates those equations on ordinary hardware. Each oscillator $i$ has a position $x_i$ and a momentum $y_i$:

$$
\dot y_i = -\big(a_0 - a(t)\big)\, x_i + c_0 \sum_j J_{ij} x_j, \qquad \dot x_i = a_0\, y_i
$$

The pump $a(t)$ ramps from $0$ to $a_0$. Early on, every oscillator sits in a single well around $x_i = 0$. As $a(t)$ grows, that well splits into two, and the coupling term pushes each oscillator toward the side that lowers the energy. At the end, $s_i = \operatorname{sign}(x_i)$.

The *ballistic* variant (bSB, Goto et al. 2021) drops the nonlinear terms of the original model and adds inelastic walls at $|x_i| = 1$: if an oscillator hits a wall, it stops there. This reduces errors from integrating continuous dynamics and works better in practice.

## The code

```python
import numpy as np

def ballistic_sb(J, steps=2000, dt=0.5, a0=1.0, seed=0):
    """Ballistic simulated bifurcation (Goto et al., 2021).
    Minimises the Ising energy E(s) = -1/2 * s^T J s,  s in {-1,+1}^N."""
    rng = np.random.default_rng(seed)
    N = J.shape[0]
    c0 = 0.5 / (np.sqrt(N) * np.sqrt((J**2).sum() / (N * (N - 1))))
    x = rng.uniform(-0.1, 0.1, N)   # oscillator positions
    y = rng.uniform(-0.1, 0.1, N)   # oscillator momenta
    for t in range(steps):
        a = a0 * t / steps          # pump amplitude ramps 0 -> a0
        y += dt * (-(a0 - a) * x + c0 * J @ x)
        x += dt * a0 * y
        wall = np.abs(x) > 1        # inelastic walls at |x| = 1
        x[wall] = np.sign(x[wall])
        y[wall] = 0.0
    return np.sign(x)

def cut_value(W, s):
    return 0.25 * np.sum(W * (1 - np.outer(s, s)))

rng = np.random.default_rng(42)
N = 100
W = np.triu((rng.random((N, N)) < 0.1).astype(float), 1)
W = W + W.T
s = ballistic_sb(-W)                # Max-Cut  <=>  Ising with J = -W
rand = max(cut_value(W, rng.choice([-1, 1], N)) for _ in range(1000))
print(f"edges: {int(W.sum() / 2)}  SB cut: {cut_value(W, s):.0f}  best of 1000 random: {rand:.0f}")
```

On a random graph with 100 nodes and 492 edges, this prints:

```
edges: 492  SB cut: 358  best of 1000 random: 288
```

One SB run cuts 70 more edges than the best of a thousand random partitions. That is not a benchmark, just a sanity check that the dynamics do something useful.

## Why it is fast

The inner loop is a single matrix–vector product plus element-wise operations. All $N$ oscillators update at the same time, so the method parallelises almost perfectly. You can go further by running many independent trajectories as a batch: replace the vector `x` with a matrix of shape `(N, batch)` and `J @ x` becomes a matrix–matrix product, which is exactly what GPUs are built for. Porting the function to JAX or CuPy is mostly a matter of changing the import.

The constant $c_0$ scales the coupling so that it is comparable to the pump. The value above is the heuristic from the paper. In practice `dt`, `steps` and `c0` are worth tuning per problem class, and keeping the best of several runs helps a lot.

## What I want to try next

- **Benchmarks against a real baseline.** Compare to a tuned simulated annealing or a Goemans–Williamson SDP solution on the G-set graphs, under the same time budget.
- **Batched GPU version** in JAX, to see how far one consumer GPU can go.
- **Learning the schedule.** The pump schedule $a(t)$ and step size are hand-picked. Treating them as a control problem is a natural fit for reinforcement learning.

If you have tried SB on your own problems, I would love to hear how it went.

### References

- H. Goto, K. Tatsumura, A. R. Dixon, *Combinatorial optimization by simulating adiabatic bifurcations in nonlinear Hamiltonian systems*, Science Advances 5, eaav2372 (2019).
- H. Goto et al., *High-performance combinatorial optimization based on classical mechanics*, Science Advances 7, eabe7953 (2021).
