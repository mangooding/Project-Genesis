(() => {
  'use strict';

  const radii = [0.5, 1, 2];
  const limit = 200;

  function checkRound(value, name) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(name + ' must be a non-negative integer');
    }
  }

  function measure(history, law, fork, truth) {
    const accelerate = GenesisEngine.acceleration;
    const curve = [];
    let first = null, hit = null, streak = 0;
    for (let t = fork; t < history.length; t++) {
      const h = history[t];
      const error = Math.max(...radii.map((r, i) => Math.abs(accelerate(h, r) / truth[i] - 1)));
      curve.push(100 * error);
      // The fork is a baseline evaluated against this branch's new law.
      // Only new, paid measurements can contribute to confirmation.
      if (t === fork) continue;
      const ok = h.cost > 0 && (h.kind ?? 'power') === law.kind &&
        Math.abs(h.n - law.n) <= 0.08 + 1e-12 && Math.abs(h.g / law.g - 1) <= 0.06 + 1e-12;
      streak = ok ? streak + 1 : 0;
      if (ok && first === null) first = t - fork;
      if (streak === 3 && hit === null) hit = t - fork;
    }
    const paid = history[fork].budget - history.at(-1).budget;
    return { first, hit, paid, error: curve.at(-1), curve };
  }

  // Changes at t apply after sample t. Replay complete engine instances so
  // the two arms share the same past but never share mutable PRNG state.
  function run({ seed = 42, discovery = true, changes = [], fork = 12,
                 horizon = 24, intervention = {} } = {}) {
    checkRound(fork, 'fork');
    checkRound(horizon, 'horizon');
    if (fork > limit) throw new RangeError('fork exceeds 200 rounds');
    if (!Number.isSafeInteger(seed)) throw new TypeError('seed must be an integer');
    if (!Array.isArray(changes)) throw new TypeError('changes must be an array');
    if (!intervention || typeof intervention !== 'object') throw new TypeError('Missing intervention');
    horizon = Math.min(horizon, limit - fork);
    const prefix = changes.filter(e => {
      checkRound(e.t, 'change.t');
      if (e.t > fork) return false;
      if (!e.after || typeof e.after !== 'object') throw new TypeError('Missing change.after');
      return true;
    }).sort((a, b) => a.t - b.t);

    function branch(extra) {
      const lab = new GenesisEngine(seed, { discovery });
      for (const event of prefix) {
        while (lab.t < event.t) lab.step();
        lab.change(event.after);
      }
      while (lab.t < fork) lab.step();
      if (extra) lab.change(extra);
      const law = { kind: 'power', ...lab.law };
      const truth = radii.map(r => GenesisEngine.acceleration(law, r));
      while (lab.t < fork + horizon) lab.step();
      return { law, stats: lab.agents.map(a => measure(a.history, law, fork, truth)) };
    }
    const base = branch(), changed = branch(intervention);
    const agents = base.stats.map((a, i) => ({ a, b: changed.stats[i] }));
    return { seed, fork, horizon, lawA: base.law, lawB: changed.law, agents };
  }

  function aggregate(rows) {
    const confirmed = rows.map(x => x.hit).filter(t => t != null).sort((a, b) => a - b);
    const n = confirmed.length, mid = Math.floor(n / 2);
    const hit = n === 0 ? null : (confirmed[mid] + confirmed[Math.floor((n - 1) / 2)]) / 2;
    const mean = read => rows.reduce((sum, row) => sum + read(row), 0) / rows.length;
    const curve = rows[0].curve.map((_, k) => mean(x => x.curve[k]));
    return { rate: n / rows.length, hit, paid: mean(x => x.paid), error: mean(x => x.error), curve };
  }

  // Rates are fractions. Errors are percentages. Median time is conditional
  // on confirmation, while spend and error include every pair in the batch.
  function summarize(runs) {
    if (!runs.length) return [];
    const { agents, fork, horizon } = runs[0];
    if (runs.some(r => r.fork !== fork || r.horizon !== horizon || r.agents.length !== agents.length)) {
      throw new RangeError('Paired trials need matching forks, horizons and agent counts');
    }
    return agents.map((_, i) => {
      const a = aggregate(runs.map(r => r.agents[i].a));
      const b = aggregate(runs.map(r => r.agents[i].b));
      const delta = { rate: b.rate - a.rate, paid: b.paid - a.paid, error: b.error - a.error };
      return { a, b, delta };
    });
  }

  globalThis.GenesisPairs = { run, summarize };
})();
