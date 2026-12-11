"Quantum-inspired" shows up in paper titles, startup decks and job posts, and it rarely means the same thing twice. Before writing more on this blog, I want to pin down what I mean when I use the term.

My working definition: **a quantum-inspired algorithm is a classical algorithm whose design comes from thinking about quantum systems or quantum algorithms.** It runs on CPUs and GPUs today. No qubits are involved.

In practice, three families hide under that label.

## 1. Dequantized linear algebra

In 2018, Ewin Tang showed that a celebrated quantum algorithm for recommendation systems (Kerenidis and Prakash) did not need a quantum computer to get an exponential speedup. The quantum algorithm assumed it could cheaply *sample* entries of the data with probability proportional to their squared magnitude, a model called $\ell_2$-norm sampling. Tang showed that a classical computer given the same sampling access can also find a good low-rank approximation in time polylogarithmic in the matrix dimensions.

That result started a line of "dequantization" work covering low-rank regression, PCA and some quantum machine learning proposals. Two lessons stick with me:

- **Many claimed quantum speedups came from the input model, not the quantum computer.** If the classical baseline gets the same data access, the gap can shrink to a polynomial one.
- **The classical algorithms are usually slow in practice.** The polynomial exponents are large. Dequantization is an important theoretical check, not yet a tool I would reach for in production.

## 2. Tensor networks

To simulate a quantum system with $n$ qubits you need, in the worst case, $2^n$ complex amplitudes. Physicists avoid that cost by writing the state as a network of small tensors, such as a *matrix product state* (MPS):

$$
\psi_{s_1 s_2 \dots s_n} \approx A^{(1)}_{s_1} A^{(2)}_{s_2} \cdots A^{(n)}_{s_n}
$$

Each $A^{(k)}_{s_k}$ is a matrix of size at most $\chi \times \chi$. The *bond dimension* $\chi$ controls how much entanglement, or correlation, the representation can hold. Storage drops from exponential to $O(n \chi^2)$.

The same trick works on data that has nothing to do with physics. Large weight matrices in neural networks can be stored as tensor trains, generative models can be built from MPS, and tensor network methods are a strong classical baseline whenever someone claims a quantum advantage for simulating circuits. This family interests me most for Edge AI, where memory is the hard constraint.

## 3. Physics-inspired optimisers

Many combinatorial problems (Max-Cut, scheduling, portfolio selection) can be written as finding the ground state of an Ising model:

$$
\min_{s \in \{-1,+1\}^N} \; E(s) = -\tfrac{1}{2} \sum_{i,j} J_{ij} s_i s_j
$$

Quantum annealers attack this by slowly changing a Hamiltonian. Quantum-inspired optimisers mimic the dynamics of such machines classically. The best-known example is **simulated bifurcation** (Goto et al., Toshiba), which models a network of nonlinear oscillators that each "bifurcate" into $+1$ or $-1$. Because every oscillator updates in parallel, it maps well onto GPUs and FPGAs. I walk through an implementation in [the next post](post.html?p=simulated-bifurcation-maxcut-numpy).

Older work also falls here: *quantum-inspired evolutionary algorithms* (Han and Kim, 2002) represent each individual as a set of qubit-like probability amplitudes and "rotate" them toward good solutions. They borrow the notation more than the physics, which is a reminder to read the method and not the label.

## How I read a quantum-inspired paper

Whenever I see the term now, I ask three questions:

1. **Which family is it?** Sampling-based linear algebra, tensor networks, or physics-based dynamics have very different strengths.
2. **What is the classical baseline?** A fair comparison uses a tuned state-of-the-art solver on the same hardware budget, not a naive one.
3. **Where does the speedup come from?** The input model, the parallel hardware, or the algorithm itself?

## Why I care

My day job is fitting ML models into small, real-time embedded devices, and my research background is in reinforcement learning and HPC. Quantum-inspired methods sit right between those worlds: they are about compressing structure and exploiting parallelism, the same problems I deal with every day. They are also the most honest way I know to learn quantum computing: you understand an algorithm much better once you have tried to take the quantum part away.

In upcoming posts I want to look at tensor-network compression for on-device models, and at whether quantum-inspired optimisers can help with combinatorial problems in reinforcement learning.

### Further reading

- E. Tang, *A quantum-inspired classical algorithm for recommendation systems*, STOC 2019.
- H. Goto, K. Tatsumura, A. R. Dixon, *Combinatorial optimization by simulating adiabatic bifurcations in nonlinear Hamiltonian systems*, Science Advances, 2019.
- R. Orús, *A practical introduction to tensor networks*, Annals of Physics, 2014.
