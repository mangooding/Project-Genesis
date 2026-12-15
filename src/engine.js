(() => {
  'use strict';

  // All policies assume the same nominal instrument precision. The actual
  // noise and physics are available only inside the virtual laboratory.
  const sigma = .06;
  const sq = x => x * x;
  const fmt = x => x.toFixed(2);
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
  function probe({ n, g, noise }, d, cost, rand) {
    const r1 = Math.exp(-d), r2 = Math.exp(d);
    function read(r) {
      let error = 0;
      for (let j = 0; j < cost; ++j) error += rand();
      return g * r ** (-n) * Math.exp(noise * error / cost);
    }
    const a1 = read(r1), a2 = read(r2);
    return { r1, r2, a1, a2, cost, obsN: Math.log(a1 / a2) / (2 * d), obsG: Math.sqrt(a1 * a2) };
  }
  const idle = { r1:null, r2:null, a1:null, a2:null, cost:0, obsN:null, obsG:null };
  function record(a, t, result = idle) {
    const { n, g, state, note, budget } = a;
    a.history.push({ t, n, g, budget, state, note, ...result });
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

  globalThis.GenesisEngine = class GenesisEngine {
    constructor(seed = 42) {
      this.t = 0;
      this.law = { n:2, g:1, noise:.035 };
      this.changes = [];
      this.agents = [[2.9,.95], [1.3,1.22], [2.63,1.15], [1.57,.8], [2.31,.9]].map(([n,g],i) => {
        const a = { n, g, budget:200, history:[] };
        if (i === 2) Object.assign(a, { vn:sq(.075), vg:sq(.06) });
        if (i === 4) Object.assign(a, { pool:[], archive:[] });
        status(a, '待观测', '初始猜想尚未检验，等待首轮双半径观测。');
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
        const z = probe(this.law, d, Math.min(a.budget, ask), this._streams[i]);
        a.budget -= z.cost;
        update[i](a, z);
        if (a.budget === 0) status(a, '已停测', '最后一轮实验已完成，最终指数估计为 ' + fmt(a.n) + '。');
        record(a, this.t, z);
      });
    }
    change(params) {
      const before = { ...this.law }, after = { ...before };
      for (const [k, min, max] of [['n',1,3.5],['g',.5,2],['noise',0,.15]]) {
        if (Number.isFinite(params[k])) after[k] = Math.min(max, Math.max(min, params[k]));
      }
      if (Object.keys(before).every(k => before[k] === after[k])) return;
      this.law = { ...after };
      this.changes.push({ t:this.t, before, after });
    }
  };
})();
