'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../src/memory-model.js');
const {simulate,fromEvents} = MemoryModel;
const marks = Object.freeze([
  Object.freeze({side:'A',t:8,value:1}),
  Object.freeze({side:'B',t:8,value:-1})
]);
const near = (x,y) => assert.ok(Math.abs(x-y)<1e-12, x+' vs '+y);

test('two quiet worlds react differently to the same probe after opposite histories', () => {
  const {A,B} = simulate({marks});
  assert.equal(A.length,64);
  assert.equal(B.length,64);
  assert.deepEqual(A[8],{t:8,write:1,memory:1,gain:2});
  assert.equal(A[16].write,0);
  assert.equal(B[16].write,0);
  near(A[16].gain,1+.96**8);
  near(B[16].gain,1-.96**8);
  near(A[17].memory,.96**9);
});

test('rewriting a beat leaves earlier samples and the other world intact', () => {
  const run = simulate({marks});
  const changed = simulate({marks:[...marks,{side:'A',t:20,value:-1}]});
  assert.deepEqual(changed.A.slice(0,20),run.A.slice(0,20));
  assert.deepEqual(changed.B,run.B);
  near(changed.A[20].memory,run.A[20].memory-1);
  near(changed.A[21].gain,run.A[21].gain-.96);
});

test('forgetting, no coupling, extinction and phase inversion are distinct', () => {
  assert.deepEqual(simulate({marks,retention:0}).B[9],{t:9,write:0,memory:0,gain:1});
  assert.equal(simulate({marks,coupling:0}).B[8].gain,1);
  assert.equal(simulate({marks,retention:1}).B[63].gain,0);
  const run = simulate({marks,retention:1,coupling:2});
  assert.equal(run.B[63].gain,-1);
  assert.equal(run.A[63].gain,3);
  assert.equal(simulate({marks,retention:.8,coupling:1.25}).B[9].gain,0);
});

test('event conversion preserves inputs and sums simultaneous writes before clamping', () => {
  const events = Object.freeze([
    Object.freeze({id:1,side:'A',t:8,kind:'pulse'}),
    Object.freeze({id:2,side:'B',t:8,kind:'look'})
  ]);
  assert.deepEqual(fromEvents(events),marks);
  const list = [1,1,-1,1,1].map((value,i)=>({side:'A',t:i<3?0:1,value}));
  const {A} = simulate({marks:list});
  assert.deepEqual(A[0],{t:0,write:1,memory:1,gain:2});
  assert.deepEqual(A[1],{t:1,write:2,memory:1,gain:2});
  assert.deepEqual(simulate({marks:list.reverse()}).A,A);
});

test('invalid marks, event kinds and coefficients are rejected', () => {
  for (const patch of [{side:'C'},{t:64},{t:-1},{t:1.5},{value:0}]) {
    assert.throws(()=>simulate({marks:[{...marks[0],...patch}]}),RangeError);
  }
  for (const cfg of [{retention:NaN},{retention:1.1},{coupling:-1},{coupling:3}]) {
    assert.throws(()=>simulate(cfg),RangeError);
  }
  assert.throws(()=>fromEvents([{side:'A',t:0,kind:'other'}]),RangeError);
});
