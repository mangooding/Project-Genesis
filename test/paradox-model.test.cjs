'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../src/paradox-model.js');
const {simulate} = ParadoxModel;
const pulse = Object.freeze({id:1, t:12, side:'A', kind:'pulse'});
const look = Object.freeze({id:2, t:4, side:'B', kind:'look'});
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-9, x + ' vs ' + y);

test('an ordinary pulse affects only its own reference, with no active observation', () => {
  const events = Object.freeze([pulse, look]);
  const ref = simulate(), run = simulate({events});
  assert.equal(run.events, events);
  assert.deepEqual(run.a, run.baseA);
  assert.deepEqual(run.b, ref.b);
  assert.deepEqual(run.b, run.baseB);
  near(run.a[12] - ref.a[12], 42);
  near(run.a[23] - ref.a[23], 42 * Math.exp(-11 / 3));
  assert.equal(run.a[24], ref.a[24]);
  assert.equal(run.causes[12][0].source, pulse);
});

test('future shock rewrites the past and respects both ends of its interval', () => {
  const rules = {future:true};
  const r = simulate({events:[pulse], rules});
  assert.equal(r.a[3], r.baseA[3]);
  near(r.a[4] - r.baseA[4], 25);
  near(r.a[11] - r.baseA[11], 25 * Math.exp(-7 / 3));
  assert.equal(r.a[12], r.baseA[12]);
  const early = simulate({events:[{...pulse, t:3}], rules});
  assert.equal(early.causes[0][0].age, 5);
  near(early.a[0] - early.baseA[0], 25 * Math.exp(-5 / 3));
});

test('echoes alternate, decay and never reactivate the other laws', () => {
  const r = simulate({events:[pulse, look], rules:{future:true, echo:true}});
  const echoes = r.causes.flat().filter(z => z.type === 'echo' && !z.age);
  assert.equal(echoes.length, 10);
  echoes.forEach((e, i) => {
    assert.equal(e.side, i % 2 ? 'A' : 'B');
    assert.equal(e.source, pulse);
    near(e.value, 42 * .64 ** (i + 1));
    assert.ok(r.causes[12 + 5 * (i + 1)].includes(e));
  });
  const born = simulate({events:[look], rules:{echo:true, look:true}});
  near(born.a[9] - born.baseA[9], 12 * .64);
  near(born.b[4] - born.baseB[4], 12);
  assert.ok(born.causes[63].some(c => c.type === 'look' && c.value === 12));
});

test('deleted events leave only optional persistent memories', () => {
  const ghosts = [pulse, look];
  assert.deepEqual(simulate({ghosts}), simulate());
  const r = simulate({ghosts, rules:{ghost:true, echo:true, future:true, look:true}});
  assert.equal(r.events.length, 0);
  assert.equal(r.causes[3].length, 0);
  near(r.b[4] - r.baseB[4], 9);
  near(r.a[63] - r.baseA[63], 9);
  assert.ok(r.causes.flat().every(c => c.type === 'ghost'));
});

test('custom responses are independent, signed, and clipped at the window edges', () => {
  const events = [pulse, look];
  const custom = {on:true, when:'look', delta:-6, where:'both', what:'flare'};
  const r = simulate({events, custom});
  near(r.a[0] - r.baseA[0], 40 * Math.exp(-2 / 3));
  near(r.b[0] - r.baseB[0], 40 * Math.exp(-2 / 3));
  const star = simulate({events, custom:{...custom, delta:1, where:'other', what:'star'}});
  assert.deepEqual(star.b, star.baseB);
  near(star.a[63] - star.baseA[63], 12);
  const dark = simulate({events, custom:{...custom, delta:0, where:'same', what:'dark'}});
  assert.equal(dark.b[4], 0);
  assert.equal(dark.causes[4][0].value, -40);
  const late = simulate({events:[{...look, t:63}], custom:{...custom, delta:1}});
  assert.equal(late.causes.length, 64);
  assert.deepEqual(late.causes.flat(), []);
});
