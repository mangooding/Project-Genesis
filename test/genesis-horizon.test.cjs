'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-horizon');
const F=globalThis.GenesisHorizon;
const sorted=ids=>[...ids].sort((a,b)=>a-b);
const mask=ids=>ids.reduce((bits,id)=>bits|(1<<id),0);
const flip=([i,j])=>(1<<i)^(1<<j);

test('the unscored run can gain, lose, hide and abbreviate capabilities',()=>{
  const run=F.run({seed:496});
  assert.deepEqual(F.run({seed:496}),run);
  assert.equal(run.length,25);
  for(const [i,{w,event:e}] of run.entries()){
    if(!i)continue;
    const old=run[i-1].w;
    assert.equal(F.inspect(w).rank-F.inspect(old).rank,e.delta);
    if(e.kind==='fire')assert.equal(e.delta,0);
    else if(e.i!==e.j){
      assert.equal(F.plan(old,e.i,e.j)===null,e.delta>0);
      assert.equal(F.plan(w,e.i,e.j)===null,e.delta<0)
    }
  }
  assert.equal(run[2].event.type,'expand');
  assert.equal(run[4].event.type,'shrink');
  assert.deepEqual(F.plan(run[9].w,1,3),[5,4,5]);
  assert.equal(run[19].event.type,'shortcut');
  assert.deepEqual(F.plan(run[18].w,4,5),[5,6,11]);
  assert.deepEqual(F.plan(run[19].w,4,5),[12])
});

test('history census includes neutral events and never extends a stopped history',()=>{
  for(const opts of [{n:0},{self:false},{contacts:false}]){
    assert.equal(F.run(opts).length,1);
    const rows=F.survey(opts);
    assert.equal(rows[0].stalled,1);
    assert.ok(rows.slice(1).every(r=>!r.histories))
  }
  const data=F.survey({limit:6});
  assert.deepEqual(data.map(r=>r.histories),[1,1,4,21,171,2020,33254]);
  assert.deepEqual(data.map(r=>r.open),[0,0,1,11,126,1769,31559]);
  assert.equal(data[6].latent,2626);
  assert.equal(F.survey({n:2,self:false,limit:1})[1].open,1)
});

// Tiny worlds only. Explore actual states, without asking the model for moves.
function reachable({parts,live}){
  const seen=new Set([mask(live)]),queue=[mask(live)];
  for(let head=0;head<queue.length;head++){
    const state=queue[head];
    for(let k=0;k<parts.length;k++){
      if(!parts[k]||!(state&(1<<k)))continue;
      const next=state^flip(parts[k]);
      if(seen.has(next))continue;
      seen.add(next);
      queue.push(next);
    }
  }
  return seen;
}

function checkWorld(w){
  const {parts,live}=w,start=mask(live),seen=reachable(w);
  const {domain,rank,now}=F.inspect(w);
  assert.equal(2**rank,seen.size);
  const descendants=new Set(live);
  for(let k=parts.length-1;k>=0;k--){
    if(descendants.has(k)&&parts[k])for(const child of parts[k])descendants.add(child);
  }
  assert.deepEqual(sorted(domain),sorted(descendants));

  // Graph rank at this instant counts independent effects with the edge list fixed.
  const effects=new Set([0]);
  for(const k of live)if(parts[k]){
    for(const bits of [...effects])effects.add(bits^flip(parts[k]));
  }
  assert.equal(2**now,effects.size);

  for(let i=0;i<parts.length;i++)for(let j=i;j<parts.length;j++){
    const goal=start^flip([i,j]),plan=F.plan(w,i,j);
    const label=`live=[${live}], pair=(${i},${j})`;
    if(!seen.has(goal)){
      assert.equal(plan,null,label);
      continue;
    }
    assert.ok(Array.isArray(plan),label);
    if(i===j)assert.deepEqual(plan,[],label);
    let state=start;
    for(const k of plan){
      assert.ok(Number.isInteger(k)&&parts[k]&&(state&(1<<k)),label);
      state^=flip(parts[k]);
    }
    assert.equal(state,goal,label);
  }
}

test('zero to three initial points carry no firing capacity',()=>{
  for(let n=0;n<=3;n++){
    const w=F.initial(n);
    assert.deepEqual(w.parts,Array(n).fill(null));
    assert.deepEqual(sorted(w.live),Array.from({length:n},(_,i)=>i));
    checkWorld(w);
  }
  assert.throws(()=>F.contact(F.initial(0),0,0));
});

test('contact is unordered, retains dormant IDs and is reversible on presence',()=>{
  const base=F.initial(2),w=F.contact(base,1,0);
  assert.deepEqual(w,F.contact(base,0,1));
  assert.deepEqual(w.parts,[null,null,[0,1]]);
  const off=F.contact(w,0,1);
  assert.deepEqual(off.parts,w.parts);
  assert.deepEqual(sorted(off.live),[0,1]);
  assert.deepEqual(F.contact(off,1,0),w);
  assert.deepEqual(sorted(w.live),[0,1,2]);
  assert.deepEqual(base,F.initial(2));
  checkWorld(off);
  assert.throws(()=>F.fire(off,2));
  assert.throws(()=>F.fire(w,0));
  const fired=F.fire(w,2);
  assert.deepEqual(fired.live,[2]);
  assert.throws(()=>F.contact(fired,0,2));
  assert.deepEqual(F.fire(fired,2),w);
  assert.deepEqual(sorted(w.live),[0,1,2]);
});

test('a hidden edge can be awakened, used and restored',()=>{
  let w=F.contact(F.initial(2),0,1);
  w=F.contact(w,0,2);
  w=F.contact(w,1,0);
  assert.deepEqual(sorted(w.live),[0,1,3]);
  const {now,rank}=F.inspect(w);
  assert.deepEqual([now,rank],[1,2]);
  checkWorld(w);
  const plan=F.plan(w,1,0);
  assert.ok(plan.includes(2));
  const result=plan.reduce(F.fire,w);
  assert.deepEqual(result.live,[3]);
  assert.deepEqual([...plan].reverse().reduce(F.fire,result),w);
});

test('a repeated child remains in the domain but cannot be awakened by its self-contact',()=>{
  let w=F.contact(F.initial(2),0,1);
  w=F.contact(w,2,2);
  w=F.contact(w,0,1);
  assert.deepEqual(sorted(w.live),[0,1,3]);
  assert.deepEqual(F.fire(w,3),w);
  assert.deepEqual(sorted(F.inspect(w).domain),[0,1,2,3]);
  assert.equal(F.inspect(w).rank,0);
  assert.equal(F.plan(w,0,1),null);
  checkWorld(w);
});

test('a redundant live edge provides a single-step shortcut without increasing rank',()=>{
  const path=F.contact(F.contact(F.initial(3),0,1),1,2);
  const triangle=F.contact(path,2,0);
  assert.equal(F.inspect(path).rank,2);
  assert.equal(F.inspect(triangle).rank,2);
  assert.deepEqual(F.plan(triangle,0,2),[5]);
  assert.deepEqual(F.plan(triangle,2,0),[5]);
  checkWorld(path);
  checkWorld(triangle);
});

test('every live subset of disconnected, nested and overlapping graphs agrees with BFS',()=>{
  for(const parts of [
    [null,null,null,[0,0],[0,1],[2,3]],
    [null,null,[0,1],[1,2],[2,3],[3,4],[4,5]],
    [null,null,null,[0,1],[1,2],[3,4],[0,3],[2,4]]
  ]){
    for(let bits=0;bits<(1<<parts.length);bits++){
      const live=parts.map((_,k)=>k).filter(k=>bits&(1<<k)).reverse();
      checkWorld({parts,live});
    }
  }
});
