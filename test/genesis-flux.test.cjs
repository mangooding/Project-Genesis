'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/dao-model.js');
require('../src/genesis-metrics.js');
require('../src/genesis-model.js');
const {create,width,height}=GenesisModel,N=width*height;
const sum=a=>a.reduce((n,x)=>n+x,0);
const zero=a=>a.every(x=>x===0);

test('flux starts empty and integrates one beat of conversion and dissipation',()=>{
 const world=create(),born=world.advance();
 for(const f of [create().snapshot(),born]){
  assert.notEqual(f.converted.buffer,f.spent.buffer);
  for(const a of [f.converted,f.spent]){
   assert.ok(a instanceof Float32Array&&a.length===N&&zero(a))
  }
 }
 const first=world.advance(),second=world.advance();
 for(const [prev,f] of [[born,first],[first,second]]){
  assert.ok(f.converted.every(x=>x>0)&&f.spent.every(x=>x>0));
  // Diffusion moves light between cells but does not alter the global balance.
  assert.ok(Math.abs(f.sumV-prev.sumV-sum(f.converted)+sum(f.spent))<1e-4)
 }
 assert.ok(zero(create({void:false}).advance().converted));
 for(const [law,key] of [['recursion','converted'],['irreversibility','spent']]){
  const off=create({[law]:false});off.advance();
  assert.ok(zero(off.advance()[key]))
 }
});

test('erasure transfers only selected light and preserves the beat and previous flux',()=>{
 for(const conservation of [false,true]){
  const world=create({conservation});
  world.advance();
  const old=world.advance(),copy=world.snapshot();
  const i=old.light.indexOf(old.peak),j=(i+1)%N;
  const f=world.erase([i,j]),removed=old.sumV-f.sumV;
  assert.ok(Math.abs(removed-old.light[i]-old.light[j])<1e-7);
  assert.equal(f.light[i]+f.light[j],0);
  assert.ok(f.light.every((v,k)=>k===i||k===j||v===old.light[k]));
  assert.equal(f.peak,Math.max(...f.light));
  for(const k of ['dark','sumU','step','opened','t','mass','spent','converted'])assert.deepEqual(f[k],old[k]);
  assert.ok(Math.abs(f.reserve-old.reserve-(conservation?removed:0))<1e-8);
  assert.ok(Math.abs(f.lost-old.lost-(conservation?0:removed))<1e-8);
  assert.ok(f.error<1e-8);
  assert.deepEqual(old,copy);
  f.converted.fill(-1);f.spent.fill(-1);
  assert.deepEqual(world.snapshot().converted,old.converted);
  assert.deepEqual(world.snapshot().spent,old.spent);
  assert.ok(world.advance().error<1e-8)
 }
});

test('removing all light at birth prevents amplification in a same-seed replay',()=>{
 const baseline=create(),control=create();
 assert.deepEqual(control.advance(),baseline.advance());
 const f=control.erase(Int32Array.from({length:N},(_,i)=>i));
 assert.equal(f.peak+f.sumV,0);
 const erased=control.advance(),normal=baseline.advance();
 assert.ok(zero(erased.light)&&zero(erased.converted)&&zero(erased.spent));
 assert.equal(erased.opened,0);
 assert.ok(normal.opened>0&&normal.active>0);
 assert.equal(erased.t,normal.t)
});

test('invalid erasures leave the entire world untouched',()=>{
 const world=create(),f=world.advance();
 for(const a of [null,'1',1,[],[0,0],[0,-1],[1,N],[0,1.5],[0,NaN],[0,'1'],[0,,2]]){
  assert.throws(()=>world.erase(a),RangeError)
 }
 assert.deepEqual(world.snapshot(),f)
});
