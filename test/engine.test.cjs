'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../src/engine.js');
const Engine = globalThis.GenesisEngine;

test('a noiseless pair identifies both parameters', () => {
  const lab = new Engine(42);
  lab.change({ n: 2.65, g: 1.3, noise: 0 });
  lab.step();
  for (const agent of lab.agents) {
    const z = agent.history[1];
    assert.ok(Math.abs(z.obsN - 2.65) < 1e-10);
    assert.ok(Math.abs(z.obsG - 1.3) < 1e-10);
  }
});

test('a new law affects only future samples and never directly changes a belief', () => {
  const lab = new Engine();
  for (let i = 0; i < 12; i++) lab.step();
  const previous = structuredClone(lab.agents);
  lab.change({ n: 3, noise: 0 });
  assert.deepEqual(lab.agents, previous);
  assert.equal(lab.changes[0].t, 12);
  lab.step();
  for (const agent of lab.agents) {
    assert.ok(Math.abs(agent.history[13].obsN - 3) < 1e-10);
  }
});

test('fixed seeds reproduce observations and budgets never go negative', () => {
  function replay() {
    const lab = new Engine(42);
    for (let t = 0; t < 200; t++) {
      if (t === 19) lab.change({ n: 3 });
      if (t === 50) lab.change({ g: 2, noise: 0.15 });
      lab.step();
    }
    return lab.agents.map(a => a.history);
  }
  const histories = replay();
  assert.deepEqual(histories, replay());
  for (const h of histories) {
    assert.equal(h.length, 201);
    assert.equal(h[0].budget, 200);
    for (let t = 1; t < h.length; t++) {
      const z = h[t];
      assert.equal(z.budget, h[t-1].budget - z.cost);
      assert.ok(z.budget >= 0 && z.cost >= 0 && z.cost <= 3);
      assert.ok(Number.isFinite(z.n) && Number.isFinite(z.g));
      if (!h[t-1].budget) assert.equal(z.cost, 0);
    }
    assert.equal(h.at(-1).budget, 0);
  }
});
