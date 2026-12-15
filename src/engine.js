(() => {
  'use strict';

  // All policies assume the same nominal instrument precision. The actual
  // noise and physics are available only inside the virtual laboratory.
  const sigma = .06;
  const sq = x => x * x;
  const fmt = x => x.toFixed(2);
  const families = ['power', 'exp', 'soft'];
  const label = { power:'幂律', exp:'指数衰减', soft:'软化幂律' };
  // All three families share log a = log G - n * X(r), with X(1) = 0.
  function basis(kind, r) {
    if (kind === 'exp') return r - 1;
    if (kind === 'soft') return Math.log((1 + r * r) / 2) / 2;
    return Math.log(r);
  }
  function acceleration({ kind, n, g }, r) {
    if (kind === 'exp') return g * Math.exp(-n * (r - 1));
    if (kind === 'soft') return g * (2 / (1 + r * r)) ** (n / 2);
    return g * r ** (-n);
  }
  function gaussian(seed) {
    let s = seed >>> 0;
    function uniform() {
      s = (s + 0x6D2B79F5) >>> 0;
      let x = Math.imul(s ^ (s >>> 15), 1 | s);
      x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    }
    return () => Math.sqrt(-2 * Math.log(1 - uniform())) * Math.cos(2 * Math.PI * uniform());
  }

  // Symmetric log-radii separate the slope n and intercept log G. One credit
  // buys one independent pair. Repeats are combined by geometric averaging.
  function probe(law, d, cost, rand, discovery) {
    const r1 = Math.exp(-d), r2 = Math.exp(d);
    function read(r) {
      let error = 0;
      for (let j = 0; j < cost; ++j) error += rand();
      return acceleration(law, r) * Math.exp(law.noise * error / cost);
    }
    const a1 = read(r1), a2 = read(r2);
    if (discovery) return { r1, r2, a1, a2, cost, a0:read(1) };
    return { r1, r2, a1, a2, cost, a0:null, obsN: Math.log(a1 / a2) / (2 * d), obsG: Math.sqrt(a1 * a2) };
  }
  const idle = { r1:null, r2:null, a1:null, a2:null, a0:null, cost:0, obsN:null, obsG:null };
  function record(a, t, result = idle) {
    const { kind, n, g, state, note, budget } = a;
    a.history.push({ t, kind, n, g, budget, state, note, ...result });
  }
  function status(a, state, note) {
    a.state = state;
    a.note = note;
  }
  function fit(a, rows, decay = 1) {
    let sn = 0, wn = 0, sg = 0, wg = 0;
    for (const row of rows) {
      const w = row.cost;
      const v = w * sq(Math.log(row.r2));
      sn = decay * sn + v * row.obsN;
      wn = decay * wn + v;
      sg = decay * sg + w * Math.log(row.obsG);
      wg = decay * wg + w;
    }
    a.n = sn / wn;
    a.g = Math.exp(sg / wg);
    return a;
  }
  function residual(a, z) {
    const s = Math.sqrt(2 * z.cost) / sigma;
    const x = (z.obsN - a.n) * Math.log(z.r2) * s;
    const y = Math.log(z.obsG / a.g) * s;
    return { x, y, size: Math.hypot(x, y) };
  }
  const agree = (p, q) => p.x * q.x + p.y * q.y > .5 * p.size * q.size;

  // Plans: [absolute log-radius, requested repetitions]. No policy receives
  // a simulator reference, the intervention times or measurements of others.
  function plan(i, a) {
    const t = a.history.length;
    switch (i) {
      case 0: return [[.22, .31, .49, .65, .88][(t - 1) % 5], 1];
      case 1: return a.test ? [.96, 3] : [t % 2 ? .81 : .7, 2];
      case 2: return [[.25, .37, .52][(t - 1) % 3], a.vn > .003 ? 2 : 1];
      case 3: return [.36, 2];
      case 4: return a.test ? [.89, 3] : [.57, 1];
    }
  }

  function newton(a, z) {
    fit(a, [...a.history.slice(1), z]);
    status(a, '拟合中', '合并 ' + a.history.length + ' 轮观测，全局拟合指数为 ' + fmt(a.n) + '。');
  }
  function popper(a, z) {
    const e = residual(a, z);
    if (e.size < 2.6) {
      a.test = null;
      status(a, '未推翻', '本轮偏差未达反驳阈值，保留指数 ' + fmt(a.n) + '。');
    } else if (a.test && agree(residual(a, a.test), e)) {
      fit(a, [a.test, z]);
      a.test = null;
      status(a, '重拟合', '两轮同向偏差推翻旧假设，改估为 ' + fmt(a.n) + '。');
    } else {
      a.test = z;
      status(a, '反驳中', '发现异常偏差，需拉大两个测点的半径间距复验。');
    }
  }
  // Scalar Kalman updates on n and log G with a drifting Gaussian prior.
  function bayes(a, z) {
    const v = sq(sigma) / (2 * z.cost);
    a.vn += sq(.016);
    a.vg += sq(.012);
    const kn = a.vn / (a.vn + v / sq(Math.log(z.r2)));
    const kg = a.vg / (a.vg + v);
    a.n += kn * (z.obsN - a.n);
    a.g *= Math.exp(kg * Math.log(z.obsG / a.g));
    a.vn *= 1 - kn;
    a.vg *= 1 - kg;
    status(a, '更新中', '本轮指数观测权重 ' + Math.round(kn * 100) + '%，后验均值 ' + fmt(a.n) + '。');
  }
  function engineer(a, z) {
    const error = Math.hypot(Math.log(z.obsG / a.g), (z.obsN - a.n) * Math.log(z.r2));
    const rows = [...a.history.slice(Math.max(1, a.history.length - 3)), z];
    fit(a, rows, .7);
    status(a, '预测中', '对数预测误差 ' + error.toFixed(3) + '，已按近 ' + rows.length + ' 轮重新校准。');
  }
  // A demonstration of separate support/refutation and action gates.
  // Evidence is reassessed against the same frozen hypothesis over 3 rounds.
  function audit(a, z) {
    const h = a.pool;
    h.push(z);
    const evidence = h.slice(-3).map(m => residual(a, m));
    const S = evidence.some(e => e.size < 1.7);
    const R = evidence.some(e => e.size > 2.8);
    const now = evidence.at(-1);
    const previous = a.test;
    a.test = null;
    if (R && now.size > 2.8) {
      if (previous && agree(residual(a, previous), now)) {
        const pair = [previous, z];
        const next = fit({}, pair);
        const loss = model => pair.reduce((sum, m) => sum + sq(residual(model, m).size), 0);
        // Switching costs an extra verification if evidence conflicts.
        // Require predicted loss savings to justify that cost even late in a run.
        const horizon = Math.min(3, a.budget);
        const gain = horizon * (loss(a) - loss(next)) / (2 * (z.cost + previous.cost));
        const penalty = (S ? 3 : 1) * (1 + 10 / (a.budget + 1));
        if (gain > penalty) {
          a.archive.push({ n:a.n, g:a.g });
          Object.assign(a, next);
          a.pool = pair;
          status(a, '切换假设', '复验收益超过切换成本，归档旧解并改估 ' + fmt(a.n) + '。');
          return;
        }
        status(a, '暂缓切换', '双轮反证成立，剩余预算下切换收益仍偏低。');
        return;
      }
      a.test = z;
      status(a, S ? '证据冲突' : '复验中', S ? '支持与反证并存，保留现有假设并加测两次。' : '出现反证但尚未复现，扩大半径间距再验证。');
    } else if (R) {
      status(a, S ? '证据冲突' : '保留假设', '近期反证未获连续支持，暂不舍弃当前假设。');
    } else {
      fit(a, h);
      status(a, S ? '支持假设' : '证据不足', S ? '支持成立且未见反证，维持低成本常规观测。' : '两类证据均未达阈值，保留候选并继续观测。');
    }
  }
  const update = [newton, popper, bayes, engineer, audit];

  // Discovery uses the same log-linear regression in each candidate's own
  // radial coordinate. Only measurement triples reach this part of the code.
  // Sufficient statistics keep batch experiments linear in the number of rounds.
  function accumulate(stats = {}, z, decay = 1) {
    const w = z.cost, u = Math.log(z.a1), v = Math.log(z.a0), b = Math.log(z.a2);
    for (const kind of families) {
      const s = stats[kind] ??= { w:0, x:0, y:0, xx:0, xy:0, yy:0 };
      const x = basis(kind, z.r1), y = basis(kind, z.r2);
      s.w = decay * s.w + 3 * w;
      s.x = decay * s.x + w * (x + y);
      s.y = decay * s.y + w * (u + v + b);
      s.xx = decay * s.xx + w * (x*x + y*y);
      s.xy = decay * s.xy + w * (x*u + y*b);
      s.yy = decay * s.yy + w * (u*u + v*v + b*b);
    }
    return stats;
  }
  function solve(stats, kind) {
    const s = stats[kind], spread = s.xx - sq(s.x) / s.w;
    const n = (s.x * s.y / s.w - s.xy) / spread;
    const g = Math.exp((s.y + n * s.x) / s.w);
    const loss = Math.max(0, s.yy - sq(s.y) / s.w - sq(n) * spread);
    return { kind, n, g, loss, variance:sq(sigma) / spread };
  }
  function estimate(stats) {
    return families.map(k => solve(stats, k)).sort((a, b) => a.loss - b.loss);
  }
  function adopt(a, { kind, n, g }) {
    Object.assign(a, { kind, n, g });
  }
  function discrepancy(model, z) {
    const w = Math.sqrt(z.cost) / sigma;
    const residuals = [z.a1, z.a0, z.a2].map((a, i) =>
      w * Math.log(a / acceleration(model, [z.r1, 1, z.r2][i])));
    return { residuals, size:Math.hypot(...residuals) };
  }
  function challenge(i, a, z) {
    const audit = i === 4;
    const previous = a.test;
    a.test = null;
    const recent = [...a.history.slice(-2).filter(row => row.cost), z];
    const evidence = recent.map(row => discrepancy(a, row));
    const support = evidence.some(e => e.size < 1.7);
    const against = evidence.some(e => e.size > 2.8);
    const now = evidence.at(-1);
    if (now.size <= (audit ? 2.8 : 2.6)) {
      if (!audit) return status(a, '未推翻', label[a.kind] + '通过三点复核，继续保留当前参数。');
      if (against) return status(a, support ? '证据冲突' : '保留假设', '近期反证未复现，保留' + label[a.kind] + '。');
      a.stats = accumulate(a.stats, z);
      adopt(a, solve(a.stats, a.kind));
      return status(a, support ? '支持假设' : '证据不足', '按已有' + label[a.kind] + '更新参数，继续低成本探测。');
    }
    const old = previous && discrepancy(a, previous);
    const aligned = old && old.residuals.reduce((s, v, j) => s + v * now.residuals[j], 0) > .5 * old.size * now.size;
    if (!aligned) {
      a.test = z;
      return status(a, audit ? (support ? '证据冲突' : '复验中') : '反驳中',
        label[a.kind] + '出现三点偏差，下轮扩大间距复验。');
    }
    const pair = accumulate(accumulate({}, previous), z);
    const [next] = estimate(pair);
    if (audit) {
      const gain = Math.min(3, a.budget) * (sq(old.size) + sq(now.size) - next.loss / sq(sigma))
        / (2 * (z.cost + previous.cost));
      const penalty = (support ? 3 : 1) * (1 + 10 / (a.budget + 1));
      if (gain <= penalty) return status(a, '暂缓切换', '复验后切换收益不足，暂时保留' + label[a.kind] + '。');
      a.archive.push({kind:a.kind, n:a.n, g:a.g});
      a.stats = pair;
    }
    adopt(a, next);
    status(a, audit ? '切换假设' : '重拟合', '连续同向偏差，重新选出' + label[a.kind] + '，n = ' + fmt(a.n) + '。');
  }
  function discover(i, a, z) {
    const single = accumulate({}, z);
    const round = a.history.length;
    if (round > 1 && (i === 1 || i === 4)) {
      challenge(i, a, z);
    } else {
      let stats = single;
      if (i === 3) {
        const rows = [...a.history.slice(-3).filter(row => row.cost), z];
        stats = rows.reduce((s, row) => accumulate(s, row, .7), {});
      } else if (i === 0 || i === 2 || i === 4) {
        stats = a.stats = accumulate(a.stats, z, i === 2 ? .80 : 1);
      }
      const fits = estimate(stats), best = fits[0];
      adopt(a, best);
      const guess = label[a.kind] + '，n = ' + fmt(a.n) + '。';
      if (i === 2) {
        // Discounted Gaussian profile likelihoods, with equal model priors.
        const weights = fits.map(f => Math.exp((best.loss - f.loss) / (2 * sq(sigma))));
        a.vn = best.variance;
        const pct = Math.round(100 / weights.reduce((x, y) => x + y));
        status(a, '更新中', label[a.kind] + '相对似然权重 ' + pct + '%，n = ' + fmt(a.n) + '。');
      } else if (i === 0) status(a, '拟合中', '合并 ' + round + ' 轮，选出' + guess);
      else if (i === 3) status(a, '预测中', '近 ' + Math.min(round, 4) + ' 轮偏向' + guess);
      else status(a, '初步拟合', '首组三点读数偏向' + guess);
    }
    // A one-round estimate under the currently chosen family, not necessarily
    // the best family of this single measurement.
    const raw = solve(single, a.kind);
    z.obsN = raw.n;
    z.obsG = raw.g;
  }

  globalThis.GenesisEngine = class GenesisEngine {
    static acceleration(law, r) { return acceleration(law, r); }
    constructor(seed = 42, { discovery = false } = {}) {
      this.t = 0;
      this.discovery = !!discovery;
      this.law = { kind:'power', n:2, g:1, noise:.035 };
      this.changes = [];
      this.agents = [[2.9,.95], [1.3,1.22], [2.63,1.15], [1.57,.8], [2.31,.9]].map(([n,g],i) => {
        const kind = this.discovery ? families[i % 3] : 'power';
        const a = { kind, n, g, budget:200, history:[] };
        if (i === 2) Object.assign(a, { vn:sq(.075), vg:sq(.06) });
        if (i === 4) Object.assign(a, { pool:[], archive:[] });
        status(a, '待观测', this.discovery ? '初始公式尚未检验，等待首轮三点观测。' : '初始猜想尚未检验，等待首轮双半径观测。');
        record(a, 0);
        return a;
      });
      this._streams = this.agents.map((_,i) => gaussian((seed >>> 0) + Math.imul(i,0x9E3779B9)));
    }
    step() {
      ++this.t;
      this.agents.forEach((a,i) => {
        if (a.budget === 0) {
          status(a, '已停测', '本组实验预算已用尽，冻结最后一次参数估计。');
          record(a, this.t);
          return;
        }
        const [d, ask] = plan(i, a);
        // Wider spacing resolves curvature differences between exp and soft.
        const span = this.discovery ? .82 + .7 * d : d;
        const z = probe(this.law, span, Math.min(a.budget, ask), this._streams[i], this.discovery);
        a.budget -= z.cost;
        if (this.discovery) discover(i, a, z);
        else update[i](a, z);
        if (a.budget === 0) status(a, '已停测', '最后一轮实验已完成，最终指数估计为 ' + fmt(a.n) + '。');
        record(a, this.t, z);
      });
    }
    change(params) {
      const before = { ...this.law }, after = { ...before };
      if (this.discovery && families.includes(params.kind)) after.kind = params.kind;
      for (const [k, min, max] of [['n',1,3.5],['g',.5,2],['noise',0,.15]]) {
        if (Number.isFinite(params[k])) after[k] = Math.min(max, Math.max(min, params[k]));
      }
      if (Object.keys(before).every(k => before[k] === after[k])) return;
      this.law = { ...after };
      this.changes.push({ t:this.t, before, after });
    }
  };
})();
