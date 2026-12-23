'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/dao-model.js');
require('../src/genesis-metrics.js');
require('../src/genesis-model.js');
const {create,width,height}=GenesisModel,N=width*height;

test('matched control spreads the same loss proportionally over a disjoint pool',()=>{
 for(const conservation of [true,false]){
  const direct=create({conservation}),control=create({conservation});
  for(let t=0;t<4;t++){direct.advance();control.advance()}
  const before=control.snapshot(),source=Int32Array.of(1,2,3,4);
  const pool=Uint16Array.from({length:256},(_,i)=>N-1-i);
  const a=direct.erase(source),b=control.eraseEquivalent(source,pool);
  assert.equal(a.reserve,b.reserve);assert.equal(a.lost,b.lost);
  assert.ok(Math.abs(a.sumV-b.sumV)<1e-8&&b.error<1e-8);
  const total=pool.reduce((s,i)=>s+before.light[i],0);
  const keep=1-(before.sumV-a.sumV)/total;
  assert.ok(keep>0&&keep<1);
  assert.ok(b.light.every((v,i)=>i<N-pool.length?v===before.light[i]:Math.abs(v-before.light[i]*keep)<1e-7));
  for(const key of ['t','step','dark','converted','spent'])assert.deepEqual(b[key],before[key]);
  assert.equal(b.peak,Math.max(...b.light));
  assert.ok(control.advance().error<1e-8)
 }
});

test('matched control supports empty light and exact depletion without division by zero',()=>{
 const world=create({symmetry:false}),dark=world.snapshot();
 assert.deepEqual(world.eraseEquivalent([0],[1]),dark);
 const initial=world.advance(),f=world.eraseEquivalent([0],[1]);
 assert.equal(f.light[0],initial.light[0]);assert.equal(f.light[1],0);
 assert.deepEqual(world.eraseEquivalent([1],[2]),f)
});

test('invalid or insufficient matched controls fail before any write',()=>{
 const world=create({symmetry:false}),before=world.advance();
 for(const invalid of [null,[],[0,0],[1.5],[N],[-1],['0']]){
  assert.throws(()=>world.eraseEquivalent(invalid,[3,4]),RangeError);
  assert.throws(()=>world.eraseEquivalent([3],invalid),RangeError)
 }
 assert.throws(()=>world.eraseEquivalent([1,2],[2,3,4]),RangeError);
 assert.throws(()=>world.eraseEquivalent([1,2],[3]),RangeError);
 assert.deepEqual(world.snapshot(),before)
});
