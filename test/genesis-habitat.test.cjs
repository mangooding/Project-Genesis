'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-relay',
 'genesis-loop','genesis-selection','genesis-ecosystem','genesis-habitat-events','genesis-habitat']){
 require('../src/'+name)
}
const cohort=GenesisSelection.origins();
const options={seed:37,stock:56,rounds:36,radiance:3/8,mutation:12,halfLife:24,haze:3};
const simulate=patch=>GenesisHabitat.run(cohort,{...options,...patch});
const control=simulate();
const sum=values=>values.reduce((n,v)=>n+v,0);
const positive=v=>Number.isFinite(v)&&v>=0;

function audit(trial){
 const cells=GenesisSelection.width*GenesisSelection.height;
 assert.equal(trial.total,cells*options.stock+4*sum(cohort.map(x=>x.ring.length)));
 for(const f of trial.frames){
  assert.equal(f.free+f.bound+f.buried,trial.total);
  assert.equal(f.power,f.used+f.dissipated);
  assert.equal(sum(f.land),f.free);
  assert.equal(sum(f.silt),f.buried);
  assert.equal(sum(f.agents.map(a=>cohort[a.family].ring.length)),f.bound);
  for(const field of [f.pore,f.dust,f.loft,f.transmission,f.supply,f.land,f.silt]){
   assert.equal(field.length,cells);
   assert.ok(field.every(positive))
  }
  assert.ok(f.transmission.every(v=>v<=1))
 }
}

test('terrain conserves material and energy, and a shorter replay has the same past',()=>{
 audit(control);
 assert.deepEqual(simulate({rounds:12}).frames,control.frames.slice(0,13));
 assert.ok(control.frames.some(f=>f.transmission.some(v=>v<1)));
 assert.ok(control.imprints.length>0);
 const last=control.frames.at(-1),residual=new Float64Array(last.pore.length);
 for(const m of control.imprints){
  residual[m.cell]+=m.weight*2**(-(last.t-m.t)/options.halfLife)
 }
 assert.ok(last.pore.every((v,i)=>Math.abs(v-residual[i])<1e-10))
});

test('without terrain memory all original ecosystem state and exchanges are preserved',()=>{
 const older=GenesisEcosystem.run(cohort,options),plain=simulate({remember:false});
 assert.deepEqual(plain.imprints,[]);
 for(const [t,f] of older.frames.entries()){
  const replay=plain.frames[t];
  for(const key of Object.keys(f))assert.deepEqual(replay[key],f[key]);
  assert.ok(replay.transmission.every(v=>v===1));
  for(const field of [replay.pore,replay.loft,replay.dust])assert.ok(field.every(v=>!v))
 }
 assert.deepEqual(plain.observations,older.observations)
});

test('one-time erasure preserves the past and reopens the sky without refilling the soil',()=>{
 const t=14,trial=simulate({erase:t}),now=trial.frames[t],before=control.frames[t-1];
 audit(trial);
 assert.deepEqual(trial.frames.slice(0,t),control.frames.slice(0,t));
 assert.ok(before.pore.some(v=>v>0)&&before.dust.some(v=>v>0));
 assert.ok(now.transmission.every(v=>v===1)&&now.dust.every(v=>!v));
 // This round may already have left new traces. Only those can be present.
 const fresh=new Float64Array(now.pore.length);
 for(const m of trial.imprints)if(m.t===t)fresh[m.cell]+=m.weight;
 assert.deepEqual(now.pore,fresh);
 assert.equal(sum(now.supply),before.free+sum(Array.from(before.silt,v=>Math.ceil(v/4))));
 assert.ok(trial.frames[t+1].dust.some(v=>v>0))
});

test('omitting one departed circuit removes only its pore contribution at death',()=>{
 const {t,id,cell,weight}=control.imprints[0];
 const trial=simulate({omit:id});
 audit(trial);
 assert.ok(control.frames[t-1].agents.some(a=>a.id===id&&a.cell===cell));
 assert.ok(!control.frames[t].agents.some(a=>a.id===id));
 assert.ok(!trial.imprints.some(m=>m.id===id));
 assert.deepEqual(trial.frames.slice(0,t),control.frames.slice(0,t));
 const expected=structuredClone(control.frames[t]);
 expected.pore[cell]-=weight;
 assert.deepEqual(trial.frames[t],expected);
 assert.notDeepEqual(trial.frames[t+1].supply,control.frames[t+1].supply)
});

test('complete darkness leaves no survivors and terrain cannot spawn a replacement',()=>{
 const dark=simulate({ambient:0,rounds:10,erase:4});
 audit(dark);
 for(const f of dark.frames.slice(1)){
  assert.equal(f.agents.length,0);
  assert.equal(sum(f.births),0);
  assert.equal(f.power,0)
 }
 for(const patch of [{halfLife:0},{haze:Infinity},{remember:1},{erase:37},{omit:-1}]){
  assert.throws(()=>simulate(patch),RangeError)
 }
});

test('a later circuit can depend on a writer gone before its birth',()=>{
 const {run,analyze,witness}=GenesisHabitat;
 const base=run(cohort),first=base.imprints[0],branch=run(cohort,{omit:first.id});
 const d=witness(base,branch);
 assert.ok(d.born>first.t&&d.born<d.t);
 assert.equal(witness(base,base),null);
 assert.deepEqual(base.frames[d.t-1].agents,branch.frames[d.t-1].agents);
 assert.ok(!base.frames[d.t].agents.some(a=>a.id===d.id));
 assert.ok(branch.frames[d.t].agents.some(a=>a.id===d.id));
 assert.ok(branch.frames[d.t].agents.some(a=>a.parent===d.id&&!branch.frames[d.t-1].agents.some(q=>a.id===q.id)));
 assert.deepEqual([d.actual,d.other],[0,2]);
 assert.ok(d.pressure>=10&&d.contrast<10);
 const event=analyze(base).crashes[0];
 assert.ok(event.recovered>event.low);
 assert.ok(base.frames.slice(event.recovered-5,event.recovered+1).every(f=>f.agents.length>=event.peak*.8));
 assert.ok(base.frames[event.low].agents.length<run(cohort,{haze:0}).frames[event.low].agents.length)
});

test('habitat labels are retrospective, exclusive and independent of future frames',()=>{
 const {run,analyze,span}=GenesisHabitat;
 const base=run(cohort),report=analyze(base),t=report.focus;
 const early=analyze(run(cohort,{rounds:t}));
 assert.deepEqual(early.areas,report.areas.slice(0,t+1));
 assert.ok(early.areas.slice(0,span).every(a=>!a.patches.length));
 const row=report.areas[t];
 assert.ok(row.forest&&row.desert&&row.oasis);
 const cells=row.patches.flatMap(p=>p.cells);
 assert.equal(new Set(cells).size,cells.length);
 assert.equal(row.forest+row.desert+row.oasis,cells.length);
 for(const p of row.patches){
  if(p.kind==='oasis')assert.ok(p.dry*2>=p.border&&p.cells.length<=4);
  else assert.ok(p.cells.length>=6)
 }
 for(const [i,slots] of report.niches.entries()){
  const visits=sum(slots.map(s=>s.visits));
  assert.equal(visits,sum(base.frames.slice(0,-1).map(f=>f.counts[i])));
  assert.equal(sum(slots.map(s=>s.births)),base.births[i]);
  assert.ok(Math.abs(sum(slots.map(s=>s.expected))-visits)<1e-8)
 }
});
