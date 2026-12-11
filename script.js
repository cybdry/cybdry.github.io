// The qubit strip on the home page: sixteen Q-bits start in equal superposition
// (theta = pi/4), a rotation gate turns each one towards a target bit, then the
// string is observed: bit i reads 1 with probability sin^2(theta_i).
(function () {
  const svg = document.getElementById("qubit-strip");
  if (!svg) return;

  const NS = "http://www.w3.org/2000/svg";
  const N = 16, GAP = 40, CY = 40, R = 15;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = (tag, attrs) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  };

  const qubits = [];
  for (let i = 0; i < N; i++) {
    const cx = GAP / 2 + i * GAP;
    svg.appendChild(el("circle", { cx, cy: CY, r: R, fill: "none", class: "axis" }));
    const g = el("g", {});
    const needle = el("line", { x1: cx - R, y1: CY, x2: cx + R, y2: CY, class: "needle" });
    g.appendChild(needle);
    svg.appendChild(g);
    svg.appendChild(el("circle", { cx, cy: CY, r: 2.5, class: "hub" }));
    const bit = el("text", { x: cx, y: CY + R + 26, class: "bit" });
    svg.appendChild(bit);
    qubits.push({ cx, g, needle, bit, theta: Math.PI / 4 });
  }

  const draw = (q) => q.g.setAttribute("transform", `rotate(${(-q.theta * 180) / Math.PI} ${q.cx} ${CY})`);

  function run() {
    // Rotation target: close to |0> or |1>, but not exactly, so observation can still surprise.
    const target = qubits.map(() => (Math.random() < 0.5 ? 0.08 : 0.42) * Math.PI);
    qubits.forEach((q) => {
      q.theta = Math.PI / 4;
      q.needle.classList.remove("one", "zero");
      q.bit.classList.remove("shown");
      draw(q);
    });

    const observe = () =>
      qubits.forEach((q) => {
        const b = Math.random() < Math.sin(q.theta) ** 2 ? 1 : 0;
        q.bit.textContent = b;
        q.bit.classList.add("shown");
        q.needle.classList.add(b ? "one" : "zero");
      });

    if (reduced) {
      qubits.forEach((q, i) => { q.theta = target[i]; draw(q); });
      observe();
      return;
    }

    const start = performance.now(), DUR = 900, STAGGER = 45;
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    function frame(now) {
      let done = true;
      qubits.forEach((q, i) => {
        const t = Math.min(1, Math.max(0, (now - start - i * STAGGER) / DUR));
        if (t < 1) done = false;
        q.theta = Math.PI / 4 + (target[i] - Math.PI / 4) * ease(t);
        draw(q);
      });
      if (done) setTimeout(observe, 250);
      else requestAnimationFrame(frame);
    }
    setTimeout(() => requestAnimationFrame(frame), 500);
  }

  document.getElementById("observe")?.addEventListener("click", run);
  run();
})();
