'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../src/engine.js');
const OrbitSystem = require('../src/cosmos.js');

const motion = b => [b.x, b.y, b.vx, b.vy];
const momentum = b => b.x * b.vy - b.y * b.vx;
test('initial circular orbits remain circular even for steep fields', () => {
  for (const kind of ['power', 'exp', 'soft']) {
    const system = new OrbitSystem({ kind, n: 3.5, g: 2 });
    const initial = system.bodies.map(b => b.d);
    system.advance(200);
    system.bodies.forEach((b, i) => {
      assert.ok(Math.abs(Math.hypot(b.x, b.y) - initial[i]) < 1e-10);
    });
  }
});

test('eccentric inverse-square orbits have bounded energy error', () => {
  const system = new OrbitSystem();
  const energy = b => .5 * (b.vx ** 2 + b.vy ** 2) - 1.5 / b.d;
  const initial = system.bodies.map(energy);
  system.setLaw({ kind: 'power', n: 2, g: 1.5 });
  for (let i = 0; i < 200; i++) {
    system.advance(1);
    system.bodies.forEach((b, j) => assert.ok(Math.abs(energy(b) - initial[j]) < 2e-5));
  }
});

test('changing a law preserves position and velocity but produces a new orbit', () => {
  const system = new OrbitSystem();
  system.advance(12);
  const before = system.bodies.map(motion);
  const oldRadius = system.bodies[0].d;
  const law = { kind: 'soft', n: 2.4, g: 1.2 };
  system.setLaw(law);
  assert.deepEqual(system.bodies.map(motion), before);
  assert.equal(system.bodies[0].a, GenesisEngine.acceleration(law, oldRadius));
  system.advance(10);
  assert.ok(Math.abs(system.bodies[0].d - oldRadius) > .01);
  const single = system.bodies.map(motion);
  system.reset();
  for (let i = 0; i < 12 * 30; i++) system.advance(1 / 30);
  for (let i = 0; i < 10 * 40; i++) system.advance(1 / 40, law);
  assert.deepEqual(system.bodies.map(motion), single);
});

test('close passes and escaping orbits stay finite and conserve angular momentum', () => {
  const system = new OrbitSystem();
  const angular = system.bodies.map(momentum);
  let dMin = Infinity, dMax = 0;
  for (const kind of ['power', 'exp', 'soft']) {
    system.advance(0, { kind, n: 3.5, g: 1 });
    for (let t = 0; t < 64; t++) {
      system.advance(1);
      system.bodies.forEach((b, i) => {
        dMin = Math.min(dMin, b.d);
        dMax = Math.max(dMax, b.d);
        assert.ok(motion(b).every(Number.isFinite));
        assert.ok(Math.abs(momentum(b) - angular[i]) < 1e-10);
        assert.ok(b.trail.length <= 280);
      });
    }
  }
  assert.ok(dMin < .24 && dMax > 4);
});
