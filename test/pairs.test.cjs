'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../src/engine.js');
require('../src/pairs.js');
const { run, summarize } = globalThis.GenesisPairs;

test('a no-op intervention reproduces the same history in both arms', () => {
  const config = {
    seed: 17, discovery: false, fork: 4, horizon: 7,
    changes: [{ t: 0, after: { n: 2.5 } }, { t: 4, after: { n: 1.8 } },
              { t: 4, after: { g: 1.2 } }, { t: 5, after: { n: 3 } }],
    intervention: { n: 1.8, g: 1.2 }
  };
  const trial = run(config);
  assert.equal(trial.lawA.n, 1.8);
  assert.equal(trial.lawA.g, 1.2);
  assert.deepEqual(trial.lawA, trial.lawB);
  for (const { a, b } of trial.agents) {
    assert.deepEqual(a, b);
    assert.equal(a.curve.length, 8);
  }
  assert.deepEqual(run(config), trial);
});

test('the fork uses pre-intervention estimates, then counts only paid follow-up samples', () => {
  const trial = run({
    discovery: false, fork: 6, horizon: 8,
    changes: [{ t: 0, after: { noise: 0 } }],
    intervention: { n: 3 }
  });
  const { a, b } = trial.agents[0];
  assert.ok(a.curve[0] < 1e-9);
  // At r = 2, the old power-law estimate predicts twice the new acceleration.
  assert.ok(Math.abs(b.curve[0] - 100) < 1e-9);
  assert.equal(a.first, 1);
  assert.equal(a.hit, 3);
  assert.equal(a.paid, 8);
  assert.equal(b.hit, null);
  assert.equal(b.error, b.curve.at(-1));
});

test('both arms replay an existing family switch in discovery mode', () => {
  const trial = run({
    discovery: true, seed: 9, fork: 7, horizon: 5,
    changes: [{ t: 2, after: { kind: 'exp', g: 1.4, noise: 0 } }],
    intervention: { kind: 'soft' }
  });
  assert.equal(trial.lawA.kind, 'exp');
  assert.equal(trial.lawB.kind, 'soft');
  assert.equal(trial.lawB.g, 1.4);
  for (const { a, b } of trial.agents) {
    assert.equal(a.curve.length, 6);
    assert.equal(b.curve.length, 6);
    assert.ok(a.curve.every(Number.isFinite) && b.curve.every(Number.isFinite));
  }
});

test('the 200 round cutoff cannot fabricate extra confirmations from idle agents', () => {
  const trial = run({ discovery: false, fork: 196, horizon: 24, changes: [{ t: 0, after: { noise: 0 } }] });
  assert.equal(trial.horizon, 4);
  const engineer = trial.agents[3].a;
  assert.equal(engineer.paid, 0);
  assert.equal(engineer.first, null);
  assert.equal(engineer.hit, null);
  assert.equal(engineer.curve.length, 5);
  const last = run({ discovery: false, fork: 200 });
  assert.equal(last.horizon, 0);
  assert.equal(last.agents[0].a.curve.length, 1);
  assert.throws(() => run({ fork: 201 }), RangeError);
  assert.throws(() => run({ horizon: -1 }), RangeError);
  assert.throws(() => summarize([trial, last]), RangeError);
});

test('summary separates confirmation rate from conditional median and averages full costs', () => {
  const row = (hit, paid, error) => ({ hit, paid, error, curve: [100, error] });
  const runs = [3, 8, null].map((hit, i) => ({
    agents: [{ a: row(hit, 5 + i, 1 + i), b: row(null, 8, 7) }]
  }));
  const [result] = summarize(runs);
  assert.deepEqual(result.a, { rate: 2/3, hit: 5.5, paid: 6, error: 2, curve: [100, 2] });
  assert.deepEqual(result.b, { rate: 0, hit: null, paid: 8, error: 7, curve: [100, 7] });
  assert.deepEqual(result.delta, { rate: -2/3, paid: 2, error: 5 });
  assert.deepEqual(summarize([]), []);
});
