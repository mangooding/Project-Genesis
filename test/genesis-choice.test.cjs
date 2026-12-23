'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-relay',
 'genesis-loop','genesis-selection','genesis-ecosystem','genesis-habitat-events','genesis-habitat',
 'genesis-sense','genesis-sense-study','genesis-inner','genesis-inner-study','genesis-agency','genesis-choice']){
 require('../src/'+name)
}
const cohort=GenesisSelection.origins(),base={seed:37,stock:48,haze:2,rounds:45,mutation:12};
require('../src/genesis-choice-study');
const run=patch=>GenesisChoice.run(cohort,{...base,rate:150,mode:'open',...patch});
const trial=run(),initial=[2,2,2],sum=a=>a.reduce((x,y)=>x+y,0);
const free=(a,stock)=>a.map((n,d)=>Math.min(n,stock[d]));
const differs=(a,b)=>a.some((v,d)=>v!==b[d]);

function audit(world){
 const transfer=world.frames.map(()=>0);
 for(const r of world.log){
  const paid=free(r.action,r.available);
  assert.equal(sum(r.action),sum(r.raw));
  for(let d=0;d<4;d++){
   assert.ok(r.flow[d]>=paid[d]&&r.flow[d]<=r.action[d]);
   transfer[r.t]+=r.flow[d]-paid[d]
  }
 }
 for(const f of world.frames){
  assert.equal(transfer[f.t],f.shell+f.loose);
  assert.equal(f.free+f.buried+f.bound,trial.total);
  assert.equal(f.power,f.used+f.dissipated)
 }
}

test('only active directions compete, with one shared pulse budget and one physical withdrawal',()=>{
 audit(trial);
 const rows=trial.log.filter(r=>r.decision);
 assert.ok(rows.length>0);
 for(const {raw,action,decision:d} of rows){
  assert.ok(d.options.length>=2);
  for(const a of d.options){
   assert.equal(a.length,4);
   assert.ok(a.every((n,k)=>Number.isInteger(n)&&n>=0&&(!n||raw[k])));
   assert.equal(sum(a),sum(raw))
  }
  assert.deepEqual(action,d.options[d.chosen]);
  assert.equal(d.chosen,d.winner);
  assert.equal(typeof d.timeout,'boolean');
  assert.equal(d.first,d.leaders[0]);
  assert.ok(d.options[d.blank]);
  const leaders=d.leaders.filter(i=>i!==-1);
  assert.ok(leaders.every(i=>Number.isInteger(i)&&i>=0&&i<d.options.length));
  assert.equal(d.changes,leaders.filter((n,i)=>i>0&&n!==leaders[i-1]).length)
 }
});

test('the decision stops at the first clear lead or times out, and instant stops after one beat',()=>{
 for(const world of [trial,run({mode:'instant',rounds:12})]){
  const cap=world===trial?GenesisChoice.limit:1;
  for(const {id,decision:d} of world.log){
   if(!d)continue;
   const {gate}=GenesisChoice.traits(world.ancestry.get(id).code);
   assert.equal(d.scores.length,d.leaders.length);
   assert.ok(d.scores.length<=cap);
   if(d.timeout)assert.equal(d.scores.length,cap);
   for(const [i,scores] of d.scores.entries()){
    const [top,second]=scores.slice().sort((a,b)=>b-a);
    assert.equal(d.leaders[i],top-second<=1e-10?-1:scores.indexOf(top));
    assert.equal(top-second>=gate,!d.timeout&&i===d.scores.length-1)
   }
   const last=d.scores.at(-1);
   assert.ok(Math.max(...last)-last[d.winner]<=1e-10)
  }
 }
});

test('a shorter horizon cannot affect existing contests, births or earlier worlds',()=>{
 const rounds=15,short=run({rounds});
 assert.deepEqual(short.frames,trial.frames.slice(0,rounds+1));
 assert.deepEqual(short.log,trial.log.filter(r=>r.t<=rounds));
 assert.deepEqual(short.lineage,trial.lineage.filter(p=>p.born<=rounds))
});

function checkInheritance(world,reset){
 const parents=new Map(world.lineage.map(p=>[p.id,p]));
 assert.equal(parents.size,world.lineage.length);
 const births=new Set();
 for(const f of world.frames)for(const p of f.agents)if(!births.has(p.id)){
  births.add(p.id);
  const r=parents.get(p.id);
  assert.equal(r.born,f.t);
  assert.equal(r.g,p.g);
  assert.equal(r.parent,p.parent)
 }
 assert.equal(births.size,parents.size);
 for(const p of world.lineage){
  if(!p.g){assert.deepEqual(p.code,initial);continue}
  const parent=parents.get(p.parent);
  assert.ok(parent.born<p.born);
  assert.equal(p.g,parent.g+1);
  const source=reset?initial:parent.code;
  assert.ok([-1,0,1,2].includes(p.locus));
  assert.equal(p.code.length,3);
  p.code.forEach((x,i)=>assert.equal(Math.abs(x-source[i]),Number(i===p.locus)))
 }
}

test('each mutation changes one inherited locus by one step, independently of ring mutation',()=>{
 checkInheritance(trial,false);
 assert.ok(trial.lineage.some(p=>p.locus>=0));
 assert.ok(trial.lineage.some(p=>p.locus===-1&&differs(p.code,initial)));
 const fixed=run({rate:0,rounds:15});
 assert.ok(fixed.lineage.some(p=>p.g>0));
 for(const p of fixed.lineage){
  assert.equal(p.locus,-1);
  assert.deepEqual(p.code,initial)
 }
});

test('reset descendants may mutate but never inherit an altered parental code',()=>{
 const reset=run({mode:'reset'});
 checkInheritance(reset,true);
 const changed=new Set(reset.lineage.filter(p=>p.locus>=0).map(p=>p.id));
 assert.ok(reset.lineage.some(p=>changed.has(p.parent)&&p.locus===-1))
});

test('passive contests leave the original withdrawals and habitat unchanged',()=>{
 const passive=run({mode:'passive'}),original=GenesisSense.run(cohort,base);
 assert.deepEqual(passive.frames,original.frames);
 assert.deepEqual(passive.observations,original.observations);
 const contacts=w=>w.log.map(({t,id,raw,action,available,flow})=>({t,id,raw,action,available,flow}));
 assert.deepEqual(contacts(passive),contacts(original));
 assert.notDeepEqual(passive.frames.at(-1).land,trial.frames.at(-1).land)
});

test('a single replacement changes withdrawal only after the contest and preserves history',()=>{
 const changed=r=>r.decision?.options.find(a=>differs(free(a,r.available),free(r.action,r.available)));
 const r=trial.log.find(changed);
 assert.ok(r);
 const {id,t}=r,action=changed(r),alt=run({redirect:{id,t,action}});
 assert.deepEqual(alt.frames.slice(0,t),trial.frames.slice(0,t));
 const other=alt.log.find(e=>e.t===t&&e.id===id);
 assert.deepEqual(other.available,r.available);
 assert.deepEqual(other.decision.leaders,r.decision.leaders);
 assert.equal(other.decision.winner,r.decision.winner);
 assert.notEqual(other.decision.chosen,other.decision.winner);
 assert.deepEqual(other.action,action);
 assert.deepEqual(other.decision.options[other.decision.chosen],action);
 assert.notDeepEqual(free(other.action,other.available),free(r.action,r.available));
 audit(alt)
});

test('a balanced command outside the candidate set cannot be injected into a contest',()=>{
 const r=trial.log.find(r=>r.decision&&r.action.filter(Boolean).length>1);
 const action=r.raw.map(()=>0);
 action[r.raw.findIndex(Boolean)]=sum(r.raw);
 assert.ok(r.decision.options.every(a=>differs(a,action)));
 assert.throws(()=>run({redirect:{id:r.id,t:r.t,action}}),RangeError);
 for(const rate of [-1,.5,1001])assert.throws(()=>run({rate}),RangeError)
});

test('a competing wave, its local mutation control and the real branch stay distinct',()=>{
 const {inspect,fork}=GenesisChoiceStudy;
 const report=inspect(trial);
 assert.equal(report.more+report.less+report.tied,report.reversed);
 assert.equal(report.rows.length,report.n);
 assert.ok(report.mutations&&report.passed&&report.switched);
 const sample=report.rows.find(r=>r.id===91&&r.t===12);
 assert.deepEqual(sample.decision.leaders,[2,0,2,0]);
 assert.equal(sample.decision.unmutated,1);
 assert.ok(report.children.get(91).some(p=>p.locus<0&&p.code.every((v,i)=>v===trial.ancestry.get(91).code[i])));
 const first=report.rows.find(r=>r.t>=24&&r.decision.first>=0&&r.decision.first!==r.decision.winner);
 const other=fork(cohort,trial,first,first.decision.first);
 assert.equal(other.other.decision.chosen,first.decision.first);
 assert.equal(other.other.decision.winner,first.decision.winner);
 assert.deepEqual(other.other.available,first.available);
 assert.equal(other.recovered,35);
 assert.throws(()=>fork(cohort,trial,first,first.decision.winner),RangeError);
 assert.equal(inspect(run({mode:'reset',rounds:16})).passed,0)
});
