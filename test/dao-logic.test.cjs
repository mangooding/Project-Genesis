'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
globalThis.Dao??={models:{}};
require('../src/dao-logic.js');
const {nonlocality,selfReference,transcendence}=Dao.models;

test('distant images share one switch while the relayed light travels one cell per beat',()=>{
 for(let d=3;d<=12;d++)for(let start=1;start<=4;start++)for(let t=0;t<=16;t++){
  const [a,b]=nonlocality.run(t,[d,start]).states;
  assert.equal(a.left,t>=start);
  assert.equal(b.left,b.right);
  assert.equal(b.left,a.left);
  assert.equal(a.right,t>=start+d);
  assert.equal(a.arrival-b.arrival,d);
  assert.equal(a.front,Math.min(d,Math.max(0,t-start)))
 }
});

test('an exhaustive truth table matches the fixed point count and the actual lamp dynamics',()=>{
 for(let n=3;n<=8;n++)for(let gates=0;gates<=3;gates++){
  const ring=t=>selfReference.run(t,[n,gates]).states[1];
  const start=ring(0);
  assert.equal(start.flip.filter(Boolean).length,gates);
  let solutions=0;
  for(let mask=0;mask<2**n;mask++){
   const light=i=>!!(mask&(1<<i));
   if(start.flip.every((reverse,i)=>light(i)===(light((i+n-1)%n)!==reverse)))solutions++
  }
  assert.equal(solutions,start.solutions);
  const first=ring(n-1),next=ring(2*n-1);
  if(gates%2){
   assert.deepEqual(next.lamps,first.lamps.map(v=>!v));
   for(let t=0;t<=16;t++)assert.ok(ring(t).misses>0)
  }else{
   assert.equal(first.misses,0);
   assert.deepEqual(first.lamps,next.lamps)
  }
  for(let t=0;t<=16;t++)assert.deepEqual(ring(t),selfReference.run(t,[n,gates]).states[1]);
  assert.equal(selfReference.run(n-1,[n,gates]).states[0].lit,n)
 }
});

test('adding a direction changes reachability even if the stride does not change',()=>{
 const values=[6,1];
 const pre=transcendence.run(5,values).states;
 assert.deepEqual(pre[0],pre[1]);
 const [line,plane]=transcendence.run(6,values).states;
 assert.equal(line.count,13);
 // The new direction is available from all eleven old positions.
 assert.equal(plane.count,35);
 assert.deepEqual(plane.rows,[{y:-1,r:5},{y:0,r:6},{y:1,r:5}])
});

test('the compressed rows match independent reachable sets, including the largest stride',()=>{
 for(const [k,stride] of [[2,3],[6,2],[12,1]])for(const b of [0,1]){
  const positions=new Set(['0,0']);
  for(let t=0;t<=16;t++){
   if(t){
    const d=t>=k?stride:1;
    for(const point of [...positions]){
     const [x,y]=point.split(',').map(Number);
     for(const sign of [-1,1]){
      positions.add([x+d*sign,y].join(','));
      if(b&&t>=k)positions.add([x,y+d*sign].join(','))
     }
    }
   }
   const state=transcendence.run(t,[k,stride]).states[b];
   assert.equal(state.count,positions.size);
   for(const {r,y} of state.rows)for(let x=-r;x<=r;x++)assert.ok(positions.has(x+','+y))
  }
 }
});
