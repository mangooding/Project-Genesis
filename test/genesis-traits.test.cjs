'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const module of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-shape','genesis-traits']){
 require('../src/'+module)
}
const {classify}=GenesisTraits;

function observe(fade){
 const world=GenesisModel.create({seed:37,fade});
 function* frames(){
  yield world.snapshot();
  for(let t=1;t<=GenesisModel.limit;t++)yield world.advance()
 }
 return classify(GenesisTrace.scan(frames()).events)
}

test('the default field has stable shape differences but no sustained transfer',()=>{
 const result=observe(62);
 assert.equal(result.total,32);
 assert.equal(result.paired,30);
 assert.equal(result.variants,29);
 assert.equal(result.passed,0);
 assert.ok(Math.abs(result.actual-.3382508460668675)<1e-12);
 assert.ok(Math.abs(result.control-.36558975920607134)<1e-12)
});

test('the branching field separates temporary echoes from a continuously retained shape',()=>{
 const result=observe(65);
 assert.equal(result.total,116);
 assert.equal(result.variants,114);
 assert.equal(result.followed,32);
 assert.equal(result.echoes,11);
 assert.equal(result.passed,1);
 const branches=result.families.flatMap(f=>f.branches);
 const carried=branches.find(b=>b.passed);
 assert.ok(carried.retained);
 assert.equal(carried.path[0].t,60);
 assert.equal(carried.next.t,70);
 const match=carried.matches.find(m=>m.echo);
 assert.deepEqual([match.hit,match.area],[73,84]);
 assert.deepEqual([carried.hits,carried.alternatives],[0,12]);
 assert.ok(branches.some(b=>b.echo.some(Boolean)&&!b.retained&&!b.passed))
});

// Minimal trace-shaped records isolate ancestry and timing from field dynamics.
function split(t,parents){
 const strip=start=>Array.from({length:5},(_,i)=>({
  t:start+i,cells:Int32Array.of(0,1,2,3),area:4,light:1
 }));
 return {t,parents:parents||strip(t-5),left:strip(t),right:strip(t),children:[]}
}

test('controls exclude a shared root and include only events within four beats, without mutating input',()=>{
 const root=split(8),a=split(13,root.left),b=split(13,root.right),c=split(18,a.right);
 root.children=[a,b];a.children=[c];
 const events=[root,a,b,split(17),c,split(23)];
 const copy=structuredClone(events);
 const {families}=classify(events,false);
 assert.equal(families[4].root,root);
 assert.equal(families[1].branches[1].next,families[4]);
 assert.deepEqual(families[1].controls.map(f=>f.id),[3]);
 assert.deepEqual(families[3].controls.map(f=>f.id),[4,1,2]);
 assert.deepEqual(families[4].controls.map(f=>f.id),[3]);
 assert.deepEqual(events,copy)
});

test('no eligible comparisons leaves the paired distances absent',()=>{
 for(const input of [[],[split(8)]]){
  const result=classify(input);
  assert.equal(result.paired,0);
  assert.equal(result.actual,null);
  assert.equal(result.control,null);
  for(const f of result.families)for(const b of f.branches)assert.equal(b.control,null)
 }
});
