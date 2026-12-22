'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
globalThis.Dao??={models:{}};
require('../src/dao-dynamics.js');
const {conservation,chance,irreversibility}=Dao.models;

test('both boundaries count every quantum exactly once, including the halo',()=>{
  for(const flux of [0,1,4,5])for(let t=0;t<=16;t++){
    const [a,b]=conservation.run(t,[flux,60]).states;
    assert.equal(a.count,96);
    assert.equal(b.escaped.length,t*flux);
    assert.equal(b.count+b.outside,96);
    assert.equal(b.core[0]+b.core[1]+b.escaped.length,96);
    assert.equal(new Set([...b.inside,...b.escaped].map(p=>p.id)).size,96);
    assert.equal(b.count,b.inside.length+b.escaped.filter(p=>p.r<=60).length);
    if(!flux)assert.deepEqual(a,b);
  }
});
test('moving the detector changes its reading independently of the motion',()=>{
  const worlds=[45,46,60,92].map(r=>conservation.run(9,[4,r]).states[1]);
  assert.deepEqual(worlds.map(s=>s.count),[60,64,72,96]);
  for(const s of worlds)assert.deepEqual(s.escaped,worlds[0].escaped);
});
test('exact branch weights and sampled flux agree at every junction within each world',()=>{
  for(const size of [1,73,1024]){
    const [exact,sample]=chance.run(16,[size,999]).states;
    for(const world of [exact,sample])for(const [k,row] of world.levels.entries()){
      assert.ok(Math.abs(row.reduce((a,b)=>a+b,0)-1)<1e-10);
      if(!k)continue;
      const prev=world.levels[k-1],right=world.right[k-1];
      for(const [i,p] of row.entries()){
        const inherited=(right[i-1]||0)+(prev[i]||0)-(right[i]||0);
        assert.ok(Math.abs(p-inherited)<1e-10);
      }
    }
    assert.deepEqual(exact.levels[4],[1,4,6,4,1].map(x=>x/16));
    assert.equal(sample.first.length,17);
    assert.ok(Math.abs(sample.fraction*size-Math.round(sample.fraction*size))<1e-10);
  }
});
test('changing the sample size and time preserves the first ray, changing the seed need not',()=>{
  const [base,one]=chance.run(16,[1,37]).states;
  const [copy,more]=chance.run(16,[420,37]).states;
  const [same,other]=chance.run(16,[1,999]).states;
  assert.deepEqual(base,copy);assert.deepEqual(base,same);
  assert.deepEqual(one.first,more.first);
  assert.notDeepEqual(one.first,other.first);
  assert.deepEqual(chance.run(9,[420,37]).states[1].levels,more.levels.slice(0,10));
  assert.equal(chance.run(0,[1,1]).states[0].fraction,0);
});
test('inverse weaving exactly undoes every forward stage for each shift',()=>{
  for(let shift=1;shift<=24;shift++)for(let t=0;t<=8;t++){
    const [before]=irreversibility.run(t,[shift,0]).states;
    const [a,b]=irreversibility.run(16-t,[shift,0]).states;
    assert.deepEqual(a.cells,b.cells);
    assert.deepEqual(a.cells,before.cells);
  }
});
test('erasure only begins on beat eight and inversion never fills an unknown slot',()=>{
  for(const percent of [0,1,55,100])for(let t=0;t<=16;t++){
    const [a,b]=irreversibility.run(t,[7,percent]).states;
    assert.equal(b.cells.filter(v=>v===-1).length,t<8?0:8*percent);
    assert.ok(b.cells.every((v,i)=>v===-1||v===a.cells[i]));
    if(t===16)assert.equal(b.displaced,0);
  }
});
