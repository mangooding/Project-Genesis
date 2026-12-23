'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-relay',
 'genesis-loop','genesis-selection','genesis-ecosystem','genesis-habitat-events','genesis-habitat',
 'genesis-sense','genesis-sense-study','genesis-inner','genesis-inner-study','genesis-agency',
 'genesis-choice','genesis-choice-study','genesis-motive-study','genesis-motive','genesis-meta',
 'genesis-meta-study','genesis-subject','genesis-subject-study']){
 require('../src/'+name)
}
const cohort=GenesisSelection.origins(),U=GenesisSubject;
const settings={...GenesisMeta.defaults,rounds:24,feedback:.8};
const run=patch=>U.run(cohort,{...settings,...patch});
const world=run(),rows=world.log.filter(r=>r.decision);
const sum=a=>a.reduce((s,x)=>s+x,0);
const silent=a=>a.every(v=>v===0);
test('sensing redistributes fixed sensitivity and a revised reading can change the actual winner',()=>{
 let switches=0;
 for(const {decision:d} of rows){
  for(let i=0;i<d.lens.length;i++){
   const w=U.weights(i,d.lens[i]);
   assert.ok(Math.abs(sum(w.map(x=>x*x))-3)<1e-12);
   if(d.nextLens){
    const j=(i+1)%d.lens.length;
    const turn=d.memory[i]*d.field[j]-d.memory[j]*d.field[i];
    assert.equal(d.nextLens[i],Math.max(-Math.PI,Math.min(Math.PI,.97*d.lens[i]+settings.feedback*turn)))
   }
  }
  if(silent(d.lens))assert.equal(d.neutral,d.winner);
  if(d.neutral!==d.winner)switches++
 }
 assert.ok(switches>0)
});

test('a revision requires a common first leader and a reversal due to the previous contest',()=>{
 const {revision}=U.inspect(world);
 for(const {decision:d} of revision){
  assert.ok(d.first>=0);
  assert.equal(d.first,d.silentFirst);
  assert.equal(d.first,d.silent);
  assert.equal(d.first,d.without[1]);
  assert.notEqual(d.first,d.winner)
 }
});
function checkInput(d,previous){
 const ring=d.pattern.split('|').map(site=>{
  const [dir,port]=site.split('/').map(Number);
  return {dir,port}
 });
 assert.deepEqual(d.packet.structure,d.mesh);
 assert.deepEqual(d.packet.law,d.rule.map(Math.tanh));
 assert.deepEqual(d.packet.contest,U.pressure(ring,previous));
 assert.deepEqual(d.field,U.mix(d.memory,d.packet,null,0,d.lens))
}

test('disabling feedback preserves the previous physical world, decisions and writing rules',()=>{
 const rounds=14,off=run({rounds,feedback:0});
 const original=GenesisMeta.run(cohort,{...GenesisMeta.defaults,rounds});
 const actions=w=>w.log.map(({id,t,action,flow,decision:d})=>
  [id,t,action,flow,d?.scores,d?.mesh,d?.after,d?.rule,d?.nextRule]);
 assert.deepEqual(actions(off),actions(original));
 assert.deepEqual(off.frames,original.frames);
 assert.deepEqual(off.lineage,original.lineage);
 for(const {decision:d} of off.log)if(d){
  assert.equal(d.winner,d.silent);
  assert.deepEqual(d.after,d.passiveMesh);
  assert.deepEqual(d.nextRule,d.passiveRule)
 }
});

test('each survivor sees its own previous state and descendants start without acquired state',()=>{
 const last=new Map();
 let children=0,carried=0;
 for(const {id,t,decision:d} of rows){
  const p=world.ancestry.get(id),prev=last.get(id);
  const {structure,contest,law}=d.packet;
  checkInput(d,prev?.t===t-1?prev.d:null);
  assert.equal(typeof d.pattern,'string');
  for(const v of [structure,contest,law,d.memory,d.field]){
   assert.equal(v.length,d.mesh.length);
   assert.ok(v.every(Number.isFinite))
  }
  if(t===p.born+1){
   assert.ok(silent(d.lens));
   assert.ok(silent(d.memory)&&silent(d.mesh)&&silent(d.rule)&&silent(contest));
   if(p.g)children++
  }
  if(prev?.t===t-1){
   assert.deepEqual(d.lens,prev.d.nextLens);
   assert.equal(prev.d.pattern,d.pattern);
   assert.deepEqual(d.memory,prev.d.field);
   assert.deepEqual(d.mesh,prev.d.after);
   assert.deepEqual(d.rule,prev.d.nextRule);
   if(!silent(d.memory))carried++
  }
  last.set(id,{t,d})
 }
 assert.ok(children>0&&carried>0)
});

test('pressure from an earlier contest can alter a later result and a live contact can alter both writes',()=>{
 const {revision,rewrites}=U.inspect(world);
 assert.ok(revision.length&&rewrites.length);
 for(const {decision:d} of revision){
  assert.ok(!silent(d.packet.contest));
  assert.equal(d.first,d.silentFirst);
  assert.equal(d.without[1],d.first);
  assert.notEqual(d.winner,d.first)
 }
 for(const {decision:d} of rewrites){
  assert.notDeepEqual(d.after,d.passiveMesh);
  assert.notDeepEqual(d.nextRule,d.passiveRule)
 }
});

test('input ablations stay within the real candidate set and never receive extra resources',()=>{
 const transfers=world.frames.map(()=>0);
 for(const {t,action,raw,available,flow,decision:d} of world.log){
  if(d){
   assert.equal(d.without.length,3);
   for(const i of [d.silent,d.rotated,...d.without])assert.ok(Number.isInteger(i)&&d.options[i]);
   assert.deepEqual(action,d.options[d.chosen])
  }
  assert.equal(sum(action),sum(raw));
  for(let i=0;i<4;i++){
   const free=Math.min(action[i],available[i]);
   assert.ok(free<=flow[i]&&flow[i]<=action[i]);
   transfers[t]+=flow[i]-free
  }
 }
 for(const f of world.frames){
  assert.equal(transfers[f.t],f.loose+f.shell);
  assert.equal(f.free+f.bound+f.buried,world.total);
  assert.equal(f.used+f.dissipated,f.power)
 }
});

test('future rounds cannot alter earlier input packets, contests or material transfers',()=>{
 const rounds=10,short=run({rounds});
 assert.deepEqual(short.log,world.log.filter(r=>r.t<=rounds));
 assert.deepEqual(short.frames,world.frames.slice(0,rounds+1))
});

test('a swap exchanges only the current packets of distinct contemporaries with equal wiring',()=>{
 const {pairs}=U.inspect(world);
 assert.ok(pairs.length);
 const used=new Set();
 for(const {a,b} of pairs){
  assert.notEqual(a.id,b.id);
  assert.equal(a.t,b.t);
  assert.equal(a.decision.pattern,b.decision.pattern);
  for(const r of [a,b]){
   assert.ok(!used.has(r));
   used.add(r)
  }
 }
 const pair=pairs[0],{a,b}=pair;
 const {left,right,end,steps}=U.fork(cohort,world,pair,4);
 assert.equal(end,Math.min(a.t+4,settings.rounds));
 for(const [self,donor,alt] of [[a,b,left],[b,a,right]]){
  assert.equal(alt.id,self.id);
  assert.equal(alt.t,self.t);
  assert.deepEqual(alt.decision.packet,donor.decision.packet);
  assert.deepEqual(alt.decision.field,U.mix(self.decision.memory,donor.decision.packet,null,0,self.decision.lens));
  for(const k of ['memory','mesh','rule','options']){
   assert.deepEqual(alt.decision[k],self.decision[k])
  }
 }
 const swap={t:a.t,inputs:{[a.id]:b.decision.packet,[b.id]:a.decision.packet}};
 const alt=run({rounds:end,swap});
 assert.deepEqual(alt.frames.slice(0,a.t),world.frames.slice(0,a.t));
 const contacts=new Map(alt.log.map(r=>[r.id+'-'+r.t,r]));
 const read=(id,t)=>contacts.get(id+'-'+t);
 for(const r of rows.filter(r=>r.t===a.t)){
  const x=read(r.id,r.t);
  if(r===a||r===b)assert.deepEqual(x,r===a?left:right);
  else assert.deepEqual(x.decision.packet,r.decision.packet)
 }
 let resumed=0;
 for(const {t,sides} of steps.slice(1))for(const s of sides){
  const d=read(s.id,t)?.decision;
  if(!d)continue;
  const prior=read(s.id,t-1)?.decision;
  checkInput(d,prior);
  if(prior)assert.deepEqual(d.memory,prior.field);
  if(t===a.t+1)resumed++
 }
 assert.ok(resumed);
 assert.throws(()=>U.fork(cohort,world,pair,-1),RangeError);
 assert.throws(()=>U.fork(cohort,world,{a,b:a}),RangeError);
 assert.throws(()=>run({rounds:a.t,swap:{t:a.t,inputs:{[a.id]:b.decision.packet}}}),RangeError)
});

test('feedback outside its finite physical range is rejected',()=>{
 for(const feedback of [-.1,1.1,Infinity,NaN])assert.throws(()=>run({feedback,rounds:1}),RangeError)
});
