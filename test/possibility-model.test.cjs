'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../src/possibility-model.js');
const {simulate,draw} = PossibilityModel;
const near = (x,y) => assert.ok(Math.abs(x-y)<1e-12,x+' vs '+y);
const probabilities = run => run.outputs.map(o => o.p);

test('eight coherent histories select one exit, moved by each 45 degree step', () => {
  assert.deepEqual(probabilities(simulate()),[1,0,0,0,0,0,0,0]);
  for (let i=0;i<8;i++) {
    const run = simulate({step:i*45});
    assert.equal(run.count,8);
    assert.deepEqual(probabilities(run),run.outputs.map((_,j)=>+(i===j)));
    assert.equal(draw(run.outputs,0),i);
    assert.equal(draw(run.outputs,1-Number.EPSILON),i);
  }
});

test('closing a single history opens all seven previously dark exits', () => {
  const open = Object.freeze([true,true,false,true,true,true,true,true]);
  const run = simulate({open});
  assert.equal(run.count,7);
  run.outputs.forEach((out,j) => {
    near(out.p,j===0 ? 7/8 : 1/56);
    assert.deepEqual(out.terms[2],{re:0,im:0});
    near(out.re,out.terms.reduce((s,z)=>s+z.re,0));
    near(out.im,out.terms.reduce((s,z)=>s+z.im,0));
  });
});

test('opposite signed memories redirect the light, whereas a shared phase leaves probabilities unchanged', () => {
  const memory = Object.freeze([1,-1,1,-1,1,-1,1,-1]);
  const run = simulate({memory});
  assert.deepEqual(run.angles,[90,-90,90,-90,90,-90,90,-90]);
  assert.deepEqual(probabilities(run),[0,0,0,0,1,0,0,0]);
  near(run.outputs[4].im,1);
  assert.deepEqual(probabilities(simulate({memory:Array(8).fill(.5)})),probabilities(simulate()));
});

test('no coherence or one open path gives equal probabilities and half-open sampling intervals', () => {
  const uniform = Array(8).fill(1/8);
  for (const run of [simulate({coherence:0,step:30}),simulate({open:uniform.map((_,i)=>i===6)})]) {
    assert.deepEqual(probabilities(run),uniform);
    for (let j=0;j<8;j++) assert.equal(draw(run.outputs,j/8),j);
  }
  const sparse = [0,.5,0,0,.5,0,0,0].map(p=>({p}));
  assert.equal(draw(sparse,0),1);
  assert.equal(draw(sparse,.5),4);
  assert.equal(draw(sparse,1-Number.EPSILON),4);
});

test('changing the phase of one history and varying coherence preserves total probability', () => {
  const phases = [0,0,0,180,0,0,0,0];
  const shifted = simulate({phases});
  near(shifted.outputs[0].p,9/16);
  for (const o of shifted.outputs.slice(1)) near(o.p,1/16);
  for (let i=1;i<=100;i++) {
    const coherence=i/100,open=phases.map((_,k)=>(k+i)%3!==0);
    const {outputs}=simulate({phases,coherence,open,step:-i*5.13});
    near(outputs.reduce((s,o)=>s+o.p,0),1);
    for (const o of outputs) {
      assert.ok(o.p>=0 && o.p<=1);
      near(o.p,coherence*(o.re**2+o.im**2)+(1-coherence)/8);
    }
  }
});

test('malformed histories and invalid draws are rejected', () => {
  for (const cfg of [{open:Array(8).fill(false)},{open:Array(8).fill(1)},{phases:[]},
                     {phases:Array(8)},{step:Infinity},{memory:Array(8).fill(-2)},{coherence:1.1}]) {
    assert.throws(()=>simulate(cfg),RangeError);
  }
  for (const u of [-1,1,NaN]) assert.throws(()=>draw(simulate().outputs,u),RangeError);
  assert.throws(()=>draw(Array(8).fill({p:0}),.5),RangeError);
});
