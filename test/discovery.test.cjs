'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../src/engine.js');
const Engine = globalThis.GenesisEngine;
const discover = seed => new Engine(seed, { discovery:true });
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-9, x + ' does not match ' + y);

test('three exact readings resolve the family and both parameters', () => {
  const laws = {
    power: (r, n, g) => g / r ** n,
    exp: (r, n, g) => g * Math.exp(-n * (r - 1)),
    soft: (r, n, g) => g * (2 / (1 + r * r)) ** (n / 2),
  };
  for (const [kind, acceleration] of Object.entries(laws)) {
    for (const [n,g] of [[1, .5], [2.35, 1.3], [3.5, 2]]) {
      const lab = discover(42);
      lab.change({kind, n, g, noise:0});
      lab.step();
      for (const a of lab.agents) {
        const z = a.history[1];
        near(z.r1 * z.r2, 1);
        near(z.a0, g);
        near(z.a1, acceleration(z.r1, n, g));
        near(z.a2, acceleration(z.r2, n, g));
        assert.equal(z.kind, kind);
        near(z.n, n);
        near(z.g, g);
        near(z.obsN, n);
        near(z.obsG, g);
        near(Engine.acceleration(z, 1.75), acceleration(1.75, n, g));
      }
    }
  }
});

test('blind policies ignore intervention metadata and observe only resulting measurements', () => {
  const a = discover(17), b = discover(17);
  for (let t = 0; t < 12; t++) { a.step(); b.step(); }
  const before = structuredClone(a.agents);
  a.change({kind:'exp', noise:0});
  assert.deepEqual(a.agents, before);
  a.change({kind:'power', noise:.035});
  assert.equal(a.changes.length, 2);
  assert.equal(b.changes.length, 0);
  for (let t = 0; t < 4; t++) { a.step(); b.step(); }
  assert.deepEqual(a.agents, b.agents);
});

test('a surprise triggers remeasurement before a confirmed switch', () => {
  const lab = discover(42);
  lab.change({noise:0});
  for (let t = 0; t < 12; t++) lab.step();
  lab.change({kind:'exp'});
  lab.step();
  for (const i of [1, 4]) {
    assert.equal(lab.agents[i].kind, 'power');
    assert.ok(lab.agents[i].test);
  }
  lab.step();
  for (const i of [1, 4]) {
    assert.equal(lab.agents[i].kind, 'exp');
    assert.equal(lab.agents[i].history[14].cost, 3);
  }
  assert.equal(lab.agents[4].archive[0].kind, 'power');
  assert.equal(lab.agents[4].history[12].kind, 'power');
  assert.equal(lab.agents[0].kind, 'power');
});

test('discovery replays have reproducible spending and freeze when credits run out', () => {
  function run() {
    const lab = discover(53);
    for (let t = 0; t < 202; t++) {
      if (t % 15 === 0) lab.change({kind:['soft','exp','power'][(t / 15) % 3], noise:.15});
      lab.step();
    }
    return lab.agents.map(a => a.history);
  }
  const results = run();
  assert.deepEqual(results, run());
  for (const rows of results) {
    assert.equal(rows[0].budget, 200);
    assert.equal(rows.at(-1).budget, 0);
    for (const [i,z] of rows.entries()) {
      assert.ok(Number.isFinite(z.n) && Number.isFinite(z.g));
      if (!i) continue;
      const prev = rows[i - 1];
      assert.equal(z.budget, prev.budget - z.cost);
      assert.ok(z.budget >= 0 && z.cost >= 0 && z.cost <= 3);
      if (!prev.budget) {
        assert.equal(z.a0, null);
        assert.deepEqual([z.kind,z.n,z.g], [prev.kind,prev.n,prev.g]);
      }
    }
  }
});

test('the classic mode keeps its two-radius protocol and original seed-42 baseline', () => {
  const lab = new Engine(42);
  lab.change({kind:'soft'});
  assert.equal(lab.discovery, false);
  assert.equal(lab.law.kind, 'power');
  assert.equal(lab.changes.length, 0);
  for (let i = 0; i < 12; i++) lab.step();
  assert.deepEqual(lab.agents.map(a => Number(a.n.toFixed(3))), [2.003, 2.002, 2.034, 2.050, 1.990]);
  assert.ok(lab.agents.every(a => a.history.every(z => z.kind === 'power' && z.a0 === null)));
});
