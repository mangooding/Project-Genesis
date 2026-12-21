'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../src/relation-model.js');
require('../src/awareness-model.js');
const {response,observe,infer} = AwarenessModel;
const dark = Object.freeze(Array(12).fill(0));
const pulse = Object.freeze(response({edges:[[0,6,1]],gain:.5}));
function pair(own,external,mirror=false) {
  const read = action=>observe({own,external,action,mirror});
  return {prediction:pulse,positive:read(1),negative:read(-1)};
}

test('the self-model samples beats 1 through 12 of the selected relationship network',()=>{
  assert.deepEqual(pulse,Array.from({length:12},(_,i)=>i%2 ? 0 : .5**(i+1)));
  assert.deepEqual(response({edges:[]}),dark);
  assert.deepEqual(response({edges:[[0,6,1]],gain:0}),dark);
  const echo = response({edges:[[1,4,-1]],source:1,target:4,gain:1});
  assert.deepEqual(echo,Array.from({length:12},(_,i)=>i%2 ? 0 : -1));
  assert.equal(response({edges:[[1,4,1]],source:4,target:4,gain:1})[11],1);
});

test('a recorded replay and a genuine echo match until the action is reversed',()=>{
  const real = pair(pulse,dark), replay = pair(dark,pulse);
  assert.deepEqual(real.positive,replay.positive);
  assert.deepEqual(infer({prediction:pulse,positive:replay.positive}),
    {kind:'match',self:null,ambient:null,error:0});
  assert.deepEqual(infer(real),{kind:'self',self:pulse,ambient:dark,error:0});
  assert.deepEqual(infer(replay),{kind:'external',self:dark,ambient:pulse,error:0});
});

test('the observer cannot separate a perfect action-following imitation from itself',()=>{
  const real = pair(pulse,dark), mirror = pair(dark,pulse,true);
  assert.deepEqual(mirror,real);
  assert.equal(infer(mirror).kind,'self');
});

test('a reversed edge violates the learned prediction but still follows the action',()=>{
  const own = response({edges:[[0,6,-1]],gain:.5});
  const trial = pair(own,dark);
  assert.deepEqual(infer({...trial,negative:null}),{kind:'mismatch',self:null,ambient:null,error:1});
  assert.deepEqual(infer(trial),{kind:'self',self:own,ambient:dark,error:1});
});

test('a dark first measurement can hide equal and opposite components',()=>{
  const external = pulse.map(x=>x ? -x : 0);
  const trial = pair(pulse,external);
  assert.deepEqual(trial.positive,dark);
  assert.equal(infer({...trial,negative:null}).kind,'silent');
  assert.deepEqual(infer(trial),{kind:'mixed',self:pulse,ambient:external,error:.5});
  assert.equal(infer({prediction:dark,positive:dark}).kind,'silent');
  assert.deepEqual(infer(pair(dark,dark)),{kind:'silent',self:dark,ambient:dark,error:.5});
});

test('roundoff is local and a weak late signal survives a much brighter early one',()=>{
  const weak = dark.slice(); weak[11] = 1e-80;
  const trial = pair(pulse,weak);
  assert.equal(infer({...trial,negative:null}).kind,'mismatch');
  assert.deepEqual(infer(trial),{kind:'mixed',self:pulse,ambient:weak,error:1e-80});
  const a = dark.slice(), b = dark.slice(); a[0] = .1+.2; b[0] = .3;
  assert.equal(infer({prediction:a,positive:b}).kind,'match');
  assert.equal(infer({prediction:a,positive:b,negative:a}).kind,'external');
  assert.equal(infer(pair(dark,weak)).kind,'external');
});

test('malformed traces, actions and network parameters are rejected',()=>{
  for (const trace of [null,[],Array(12),[...pulse,0],pulse.map(()=>NaN),pulse.map(()=>Infinity)]) {
    assert.throws(()=>observe({own:pulse,external:trace,action:1}),RangeError);
    assert.throws(()=>infer({prediction:trace,positive:pulse}),RangeError);
  }
  assert.throws(()=>infer({prediction:pulse,positive:pulse,negative:[]}),RangeError);
  for (const action of [0,2,'1',undefined]) assert.throws(()=>observe({own:pulse,external:dark,action}),RangeError);
  assert.throws(()=>pair(pulse,dark,1),RangeError);
  assert.throws(()=>response({edges:[],gain:1.1}),RangeError);
  assert.throws(()=>response({edges:[],target:12}),RangeError);
});
