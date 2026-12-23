'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-relay','genesis-loop','genesis-selection','genesis-ecosystem']){
 require('../src/'+name)
}
const {width:W,height:H}=GenesisSelection,{run}=GenesisEcosystem;
const origins=GenesisSelection.origins(),original=structuredClone(origins);
const lengths=origins.map(o=>o.ring.length);
const sum=a=>a.reduce((n,v)=>n+v,0);
const valid=n=>Number.isSafeInteger(n)&&n>=0;
const baseline=run(origins);

function audit({frames,births,deaths,total},stock=40){
 assert.equal(total,W*H*stock+4*sum(lengths));
 const seen=new Set(),born=[0,0,0,0],dead=[0,0,0,0];
 let prior=new Map();
 for(const [t,f] of frames.entries()){
  assert.equal(f.t,t);
  assert.ok(f.land.every(valid)&&f.silt.every(valid));
  assert.equal(sum(f.land),f.free);assert.equal(sum(f.silt),f.buried);
  assert.equal(sum(f.agents.map(a=>lengths[a.family])),f.bound);
  assert.equal(f.free+f.bound+f.buried,total);
  assert.ok([f.power,f.used,f.dissipated,f.light,f.loose,f.shell,f.breaks].every(valid));
  assert.equal(f.power,f.used+f.dissipated);
  const here=new Map(f.agents.map(a=>[a.id,a]));
  assert.equal(here.size,f.agents.length);
  assert.equal(new Set(f.agents.map(a=>a.cell)).size,here.size);
  for(const a of f.agents){
   assert.ok(valid(a.cell)&&a.cell<W*H);
   if(prior.has(a.id)){assert.deepEqual(a,prior.get(a.id));continue}
   assert.ok(!seen.has(a.id));seen.add(a.id);
   if(!t){assert.equal(a.parent,null);assert.equal(a.g,0);continue}
   const p=prior.get(a.parent);
   assert.ok(p);
   assert.deepEqual([a.g,a.family,a.root],[p.g+1,p.family,p.root]);
   const x=Math.abs(p.cell%W-a.cell%W);
   const y=Math.abs(Math.floor(p.cell/W)-Math.floor(a.cell/W));
   assert.equal(Math.min(x,W-x)+Math.min(y,H-y),1);
   born[a.family]++
  }
  for(const a of prior.values())if(!here.has(a.id))dead[a.family]++;
  assert.deepEqual(f.births,born);assert.deepEqual(f.deaths,dead);
  assert.deepEqual(f.counts,born.map((v,k)=>4+v-dead[k]));
  assert.equal(f.used,sum(born.map((v,k)=>v*lengths[k])));
  prior=here
 }
 assert.deepEqual(births,born);assert.deepEqual(deaths,dead)
}

test('material, energy, occupied cells and parentage balance throughout the habitat',()=>{
 audit(baseline);
 assert.ok(sum(baseline.births)>0&&sum(baseline.deaths)>0);
 audit(run(origins,{stock:0,hardness:1,mutation:1000,rounds:8}),0)
});

test('fixed draws replay exactly and region names and area labels are not ecological inputs',()=>{
 const renamed=origins.map((o,i)=>({...o,region:99-i,area:100+i}));
 assert.deepEqual(run(renamed,{rounds:12}).frames,baseline.frames.slice(0,13));
 const silent=run(origins,{record:false});
 assert.deepEqual(silent.births,baseline.births);assert.deepEqual(silent.deaths,baseline.deaths);
 assert.deepEqual(origins,original)
});

test('channel controls begin at identical sites and block only the specified flows',()=>{
 for(const mode of ['open','dark','rigid','sealed']){
  const trial=mode==='open'?baseline:run(origins,{mode});
  if(mode!=='open')audit(trial);
  assert.deepEqual(trial.frames[0],baseline.frames[0]);
  assert.equal(trial.frames.some(f=>f.light>0),mode==='open'||mode==='rigid');
  assert.equal(trial.frames.some(f=>f.loose||f.shell||f.breaks),mode==='open'||mode==='dark')
 }
});

test('local cuts, traced material and individual identity constrain each inference',()=>{
 const {classify}=GenesisEcosystem;
 const raw=baseline.observations;
 const groups=classify(raw);
 for(const [i,f] of baseline.frames.entries()){
  const pairs=raw.filter(p=>p.t===i);
  const parties=pairs.flatMap(p=>[p.a,p.b]);
  assert.equal(sum(parties.map(p=>p.heat)),f.light);
  let fromWire=0,fromStores=0;
  for(const p of pairs)for(const [a,b] of [[p.a,p.b],[p.b,p.a]]){
   assert.equal(a.actual.power-a.cut.power,a.heat);
   assert.equal(a.actual.pressure-a.cut.pressure,a.impact);
   assert.equal(a.actual.intake-a.cut.intake,a.taken);
   assert.ok(a.taken<=b.impact);
   if(b.actual.broken)fromWire+=a.taken;else fromStores+=a.taken
  }
  assert.equal(fromWire,f.shell);assert.equal(fromStores,f.loose)
 }
 const kill=groups.predation[0],cost=groups.parasitism[0],mutual=groups.cooperation[0];
 assert.ok(kill&&cost&&mutual);
 assert.ok(kill.b.actual.broken&&kill.b.cut.live);
 assert.ok(kill.a.actual.birth&&!kill.a.cut.birth);
 assert.equal(classify([{...kill,a:{...kill.a,taken:0}}]).predation.length,0);
 assert.equal(classify([{...kill,b:{...kill.b,cut:{...kill.b.cut,live:false}}}]).predation.length,0);
 assert.equal(classify([cost.events[0]]).parasitism.length,0);
 assert.ok(cost.events.every(p=>p.a.id===cost.a.id&&p.b.id===cost.b.id&&
  p.b.actual.live&&!p.b.actual.birth&&p.b.cut.birth));
 assert.equal(classify([mutual]).symbiosis.length,0);
 assert.ok([mutual.a,mutual.b].every(a=>a.actual.birth&&a.actual.power-a.heat<a.n));
 assert.equal(classify(run(origins,{mode:'dark'}).observations).cooperation.length,0);
 assert.equal(classify(run(origins,{mode:'rigid'}).observations).predation.length,0)
});

test('an intervention is a new trajectory with identical history and material budget',()=>{
 const {t,a}=GenesisEcosystem.classify(baseline.observations).predation[0];
 const alternate=run(origins,{remove:{t,id:a.id}});
 assert.ok(alternate.removed);
 audit(alternate);
 assert.deepEqual(alternate.frames.slice(0,t),baseline.frames.slice(0,t));
 assert.ok(alternate.frames.slice(t).every(f=>!f.agents.some(v=>v.id===a.id)));
 assert.throws(()=>run(origins,{remove:{t:1,id:99999}}),RangeError)
});

test('mutualism requires repeated cross-lineage aid followed by aid between direct children',()=>{
 const {classify}=GenesisEcosystem;
 const p=classify(baseline.observations).cooperation.find(e=>e.a.family!==e.b.family);
 const f1={...p,t:1},f2={...p,t:2};
 const child={t:3,a:{...p.a,id:555,parent:p.a.id},b:{...p.b,id:666,parent:p.b.id}};
 assert.equal(classify([f1,child]).symbiosis.length,0);
 assert.equal(classify([f1,f2,child]).symbiosis.length,1);
 assert.equal(classify([f1,f2,{...child,b:{...child.b,parent:1234}}]).symbiosis.length,0)
});

test('no external energy prevents assembly and invalid settings fail before evolution',()=>{
 const cold=run(origins,{ambient:0,rounds:2});
 audit(cold);
 assert.equal(cold.frames.at(-1).power,0);assert.equal(sum(cold.births),0);
 for(const options of [{mode:'unknown'},{rounds:0},{seed:0},{ambient:5},{hardness:0},
  {stock:-1},{stock:96.5},{mutation:1001},{radiance:NaN},{radiance:1.1}]){
  assert.throws(()=>run(origins,options),RangeError)
 }
});
