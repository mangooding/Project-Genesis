'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-relay',
 'genesis-loop','genesis-selection','genesis-ecosystem','genesis-habitat-events','genesis-habitat',
 'genesis-sense','genesis-sense-study','genesis-inner','genesis-inner-study','genesis-agency',
 'genesis-choice','genesis-choice-study','genesis-motive-study','genesis-motive','genesis-meta','genesis-meta-study']){
 require('../src/'+name)
}
const Z=GenesisMeta,cohort=GenesisSelection.origins(),settings={...GenesisMotive.defaults,rounds:28,gain:5};
const run=patch=>Z.run(cohort,{...settings,...patch});
const world=run(),rows=world.log.filter(r=>r.decision);
const sum=v=>v.reduce((a,b)=>a+b,0);
const count=(a,b)=>a.reduce((n,x,i)=>n+Number(x!==b[i]),0);

test('replay excludes changes due to passive decay and never rewrites the recorded life',()=>{
 const x={u:[.6,.6,.6],v:[0,0,0],prior:[0,0,0],old:[0,0,1],angle:[0,0,0]};
 const d={mesh:[1,1,1],source:x,rule:[Math.PI/2,0,Math.PI/2]},before=structuredClone(d);
 assert.deepEqual(Z.echo(d),{again:[0,1,0],passive:[1,1,1],reverted:[0]});
 assert.deepEqual(d,before);
 // A small natural rotation suffices to lose the link in this case.
 const edge={mesh:[1],source:{u:[0],v:[.60],prior:[0],old:[0],angle:[1]},rule:[.94]};
 assert.deepEqual(Z.echo(edge),{again:[0],passive:[0],reverted:[]});
 assert.equal(Z.echo({source:null}),null)
});

test('the observer retains only actual rewrites undone by the new local rule',()=>{
 const {reflections,recent,exposed}=Z.inspect(world);
 assert.ok(reflections.length&&recent.length&&exposed.length);
 for(const {r,again,passive,reverted} of reflections){
  const d=r.decision;
  for(const k of reverted){
   assert.notEqual(d.mesh[k],d.source.old[k]);
   assert.equal(passive[k],d.mesh[k]);
   assert.equal(again[k],d.source.old[k])
  }
 }
});

test('zero gain leaves the earlier rewiring experiment intact',()=>{
 const rounds=14,old=GenesisMotive.run(cohort,{...GenesisMotive.defaults,rounds});
 const off=run({rounds,gain:0});
 assert.deepEqual(off.frames,old.frames);
 assert.deepEqual(off.lineage,old.lineage);
 const choices=w=>w.log.map(({id,t,action,flow,decision:d})=>[id,t,action,flow,d?.mesh,d?.after]);
 assert.deepEqual(choices(off),choices(old));
 assert.ok(off.log.some(r=>r.decision?.mesh.some(Boolean)));
 for(const {decision:d} of off.log)if(d){
  assert.ok(d.rule.every(x=>x===0));
  assert.equal(d.winner,d.fixed);
  assert.equal(d.winner,d.frozen)
 }
});

test('the decision reads the preceding settlement and new children start without acquired rules',()=>{
 const last=new Map();
 let children=0,changed=0,deaths=0;
 for(const {id,t,family,live,decision:d} of rows){
  const prev=last.get(id),p=world.ancestry.get(id);
  assert.equal(d.rule.length,cohort[family].ring.length);
  assert.ok(d.rule.every(Number.isFinite));
  if(t===p.born+1){
   assert.ok(d.rule.every(x=>x===0)&&d.mesh.every(x=>x===0));
   if(p.parent!==null)children++
  }
  if(prev?.t===t-1){
   assert.deepEqual(d.rule,prev.d.nextRule);
   assert.deepEqual(d.mesh,prev.d.after);
   if(!prev.d.rule.some(Boolean))assert.deepEqual(d.fixedMesh,d.mesh);
   if(count(d.rule,prev.d.rule))changed++
  }
  if(!live){
   assert.equal(d.after,null);
   assert.equal(d.nextRule,null);
   deaths++
  }else assert.ok(d.nextRule.every(Number.isFinite));
  last.set(id,{t,d})
 }
 assert.ok(children&&changed&&deaths)
});

test('a local change in the writing rule must change the mesh before it can change a winner',()=>{
 for(const key of ['fixed','frozen']){
  let different=0;
  for(const {decision:d} of rows){
   assert.ok(d.options[d[key]]);
   const mesh=d[key+'Mesh'];
   assert.equal(mesh.length,d.mesh.length);
   assert.ok(mesh.every(x=>x===0||x===1||x===-1));
   if(!count(mesh,d.mesh))assert.equal(d[key],d.winner);
   if(d[key]!==d.winner)different++
  }
  assert.ok(different>0)
 }
});

test('the observed and both substitute meshes replay from one shared pre-write state',()=>{
 const keep=settings.traceRetention;
 for(const {decision:d} of rows){
  const s=d.source;
  if(!s)continue;
  for(let i=0;i<d.mesh.length;i++){
   const bridge=angle=>{
    const input=s.u[i]*Math.cos(angle)+s.v[i]*Math.sin(angle);
    const w=keep*s.prior[i]+(1-keep)*input;
    if(s.old[i]*w>=.06)return s.old[i];
    return Math.abs(w)>=.12?Math.sign(w):0
   };
   assert.equal(d.mesh[i],bridge(s.angle[i]));
   assert.equal(d.fixedMesh[i],bridge(0));
   assert.equal(d.frozenMesh[i],bridge(s.previous[i]))
  }
 }
});

test('future contacts cannot affect earlier actions, rewiring or rule updates',()=>{
 const rounds=11,short=run({rounds});
 assert.deepEqual(short.frames,world.frames.slice(0,rounds+1));
 assert.deepEqual(short.log,world.log.filter(r=>r.t<=rounds));
 assert.deepEqual(short.lineage,world.lineage.filter(p=>p.born<=rounds))
});

test('a modified rule cannot mint extra pulses, resources or energy',()=>{
 const extra=world.frames.map(()=>0);
 for(const {t,action,raw,flow,available,decision:d} of world.log){
  if(d)assert.deepEqual(action,d.options[d.chosen]);
  assert.equal(sum(action),sum(raw));
  for(let k=0;k<4;k++){
   const paid=Math.min(action[k],available[k]);
   assert.ok(flow[k]>=paid&&flow[k]<=action[k]);
   extra[t]+=flow[k]-paid
  }
 }
 for(const f of world.frames){
  assert.equal(f.used+f.dissipated,f.power);
  assert.equal(f.free+f.buried+f.bound,world.total);
  assert.equal(f.shell+f.loose,extra[f.t])
 }
});

test('freezing one rule reaches behavior through a later wiring update, never retroactively',()=>{
 const log=new Map(rows.map(r=>[r.id+'-'+r.t,r]));
 const at=(r,dt)=>log.get(r.id+'-'+(r.t+dt));
 const event=rows.find(r=>r.decision.frozen!==r.decision.winner&&at(r,-1)&&at(r,-2));
 assert.ok(event);
 const start=at(event,-2),branch=Z.fork(cohort,world,start,2);
 for(const key of ['action','flow','available'])assert.deepEqual(branch.other[key],start[key]);
 for(const key of ['mesh','rule','scores','winner','after']){
  assert.deepEqual(branch.other.decision[key],start.decision[key])
 }
 assert.deepEqual(branch.other.decision.nextRule,start.decision.rule);
 assert.ok(count(start.decision.nextRule,start.decision.rule)>0);
 assert.equal(branch.end,event.t);
 const middle=branch.steps.find(s=>s.t===event.t-1),final=branch.steps.at(-1);
 assert.ok(middle.rules>0);
 assert.equal(middle.links,0);
 assert.deepEqual(middle.base,middle.alt);
 const d=event.decision;
 assert.equal(final.links,count(d.mesh,d.frozenMesh));
 assert.deepEqual(final.base,event.action);
 assert.deepEqual(final.alt,d.options[d.frozen]);
 assert.notDeepEqual(final.base,final.alt);
 assert.equal(branch.baseAlive,event.live)
});

test('invalid rule gains and intervention windows are rejected',()=>{
 for(const gain of [-.1,12.1,NaN,Infinity])assert.throws(()=>run({gain,rounds:1}),RangeError);
 assert.throws(()=>Z.fork(cohort,world,rows[0],-1),RangeError);
 assert.throws(()=>Z.fork(cohort,world,{...rows[0]}),RangeError);
 assert.throws(()=>run({rounds:1,lock:{id:9999,t:1}}),RangeError)
});
