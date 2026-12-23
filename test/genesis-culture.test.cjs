'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-relay',
 'genesis-loop','genesis-selection','genesis-ecosystem','genesis-habitat-events','genesis-habitat',
 'genesis-sense','genesis-sense-study','genesis-inner','genesis-inner-study','genesis-agency',
 'genesis-choice','genesis-choice-study','genesis-motive-study','genesis-motive','genesis-meta',
 'genesis-meta-study','genesis-subject','genesis-subject-study','genesis-other','genesis-other-study',
 'genesis-culture','genesis-culture-study']){
 require('../src/'+name)
}
const cohort=GenesisSelection.origins(),V=GenesisCulture;
const settings={...GenesisOther.defaults,rounds:24,access:.9,duration:24};
const run=patch=>V.run(cohort,{...settings,...patch});
const world=run(),report=V.inspect(world);
const sum=v=>v.reduce((s,x)=>s+x,0);
const near=cell=>[cell,...GenesisEcosystem.neighbors(cell)];

test('each link uses the actual output of the preceding posthumous reading',()=>{
 assert.ok(report.chain.length>=2);
 let prior;
 for(const e of report.chain){
  assert.ok(e.death!==null&&e.death<e.born);
  if(prior)assert.equal(e.m,prior);
  prior=world.marks[e.r.decision.written-1];
  assert.equal(prior.author,e.r.id);
  assert.equal(prior.t,e.r.t);
  assert.ok(prior.parents.includes(e.m.id))
 }
});

test('private and recent counterfactuals preserve the reader’s own records',()=>{
 for(const {r,delta,oldDelta} of report.benefit){
  const d=r.decision;
  const others=d.reads.filter(x=>world.marks[x.mark-1].author!==r.id);
  const old=others.filter(x=>world.marks[x.mark-1].t<r.t-1);
  assert.ok(others.length);
  if(others.length===1)assert.equal(d.alone,others[0].muted);
  if(others.length===d.reads.length)assert.equal(d.alone,d.unread);
  if(old.length===0)assert.equal(d.fresh,d.winner);
  if(old.length===1)assert.equal(d.fresh,old[0].muted);
  if(old.length===others.length)assert.equal(d.fresh,d.alone);
  const free=k=>sum(d.options[k].map((v,i)=>Math.min(v,r.available[i])));
  assert.equal(delta,free(d.winner)-free(d.alone));
  assert.equal(oldDelta,free(d.winner)-free(d.fresh))
 }
});

test('the default witness has no shared lifetime and is outside the direct ancestral chain',()=>{
 const e=report.shifts[0];
 assert.deepEqual([e.m.id,e.m.t,e.m.author,e.death,e.born,e.r.t,e.r.id,e.ancestor],[32,2,1,3,9,10,95,false]);
 assert.deepEqual([e.r.decision.winner,e.muted],[0,3])
});

test('zero access preserves the previous communication experiment and all internal readings',()=>{
 const rounds=12,off=run({rounds,access:0});
 const old=GenesisOther.run(cohort,{...GenesisOther.defaults,rounds});
 const contacts=w=>w.log.map(({t,id,action,flow,decision:d})=>[t,id,action,flow,d?.field]);
 assert.deepEqual(contacts(off),contacts(old));
 assert.deepEqual(off.frames,old.frames);
 assert.deepEqual(off.voices,old.voices)
});

function audit(w,duration){
 const records=new Map(w.marks.map(m=>[m.id,m]));
 assert.equal(records.size,w.marks.length);
 const byTime=w.frames.map(()=>[]);
 for(const m of w.marks)byTime[m.t].push(m);
 const surface=Array(GenesisSelection.width*GenesisSelection.height).fill(null);
 for(const {t} of w.frames){
  for(let i=0;i<surface.length;i++){
   if(surface[i]!==null&&t-records.get(surface[i]).t>duration)surface[i]=null
  }
  for(const m of byTime[t]){
   assert.equal(m.previous,surface[m.cell]);
   surface[m.cell]=m.id
  }
  assert.deepEqual(w.archive[t],surface)
 }
 function prior(id,t,cell){
  const m=records.get(id);
  assert.ok(m.t<t&&t-m.t<=duration);
  assert.ok(near(cell).includes(m.cell));
  assert.equal(w.archive[t-1][m.cell],id);
  assert.ok(m.ink.some(Boolean));
  return m
 }
 for(const m of w.marks){
  assert.equal(w.archive[m.t][m.cell],m.id);
  assert.equal(m.ink.length,4);
  assert.ok(m.ink.every(Number.isFinite));
  assert.equal(new Set(m.parents).size,m.parents.length);
  for(const id of m.parents)prior(id,m.t,m.cell)
 }
 let reads=0;
 for(const {t,cell,decision:d} of w.log)if(d){
  assert.ok(d.options[d.unread]);
  const expected=near(cell).map(i=>records.get(w.archive[t-1][i]))
   .filter(m=>m&&t-m.t<=duration&&m.ink.some(Boolean));
  assert.equal(d.reads.length,expected.length);
  const dirs=new Set();
  for(const {mark,dir,muted} of d.reads){
   const m=prior(mark,t,cell);
   assert.equal(near(cell)[dir+1],m.cell);
   assert.ok(!dirs.has(dir)&&d.options[muted]);
   dirs.add(dir);reads++
  }
 }
 assert.ok(reads>0)
}

test('only prior local editions are read and overwritten versions cannot be retrieved',()=>{
 audit(world,settings.duration);
 assert.ok(world.marks.some(m=>world.archive[m.t-1][m.cell]!=null));
 assert.ok(world.marks.some(m=>m.parents.length>0))
});

test('a one-round medium keeps its records for the observer but drops old inputs',()=>{
 const short=run({rounds:12,duration:1});
 audit(short,1);
 assert.ok(report.reads.some(e=>e.r.t-e.m.t>1))
});

test('the historical record and actions have no dependence on future rounds',()=>{
 const rounds=10,short=run({rounds});
 for(const key of ['marks','log'])assert.deepEqual(short[key],world[key].filter(x=>x.t<=rounds));
 for(const key of ['frames','archive'])assert.deepEqual(short[key],world[key].slice(0,rounds+1))
});

test('a legacy requires strict separation of lives and explicit ancestry, never shared family alone',()=>{
 assert.ok(report.legacy.length);
 const deaths=new Map();
 for(const f of world.frames.slice(1)){
  const alive=new Set(f.agents.map(p=>p.id));
  for(const a of world.frames[f.t-1].agents)if(!alive.has(a.id))deaths.set(a.id,f.t)
 }
 for(const {m,r,death,born,ancestor} of report.legacy){
  const reader=world.ancestry.get(r.id);
  assert.equal(born,reader.born);
  assert.equal(death,deaths.get(m.author));
  assert.ok(m.t<death&&death<born&&born<r.t);
  let parent=reader.parent;
  while(parent!==null&&parent!==m.author)parent=world.ancestry.get(parent).parent;
  assert.equal(ancestor,parent===m.author)
 }
 const first=report.legacy.filter(e=>e.r.t===e.born+1);
 assert.ok(first.length);
 for(const {r} of first){
  const d=r.decision;
  for(const state of [d.memory,d.mesh,d.rule,d.packet.contest])assert.ok(!state.some(Boolean))
 }
});

test('hiding a single reading from one life agrees with its local rematch and leaves the past intact',()=>{
 const e=report.shifts.find(({m,r})=>r.live&&r.decision.reads.length>1&&world.log.some(x=>
  x.t===r.t+1&&x.id!==r.id&&x.id!==m.author&&x.decision?.reads.some(q=>q.mark===r.decision.written)));
 assert.ok(e);
 const {m,r}=e,{other,end,relay}=V.fork(cohort,world,e,3);
 assert.equal(other.id,r.id);
 assert.equal(other.t,r.t);
 assert.equal(other.decision.winner,e.muted);
 assert.deepEqual(other.action,r.decision.options[e.muted]);
 assert.notDeepEqual(other.action,r.action);
 const intervention={kind:'hide',t:r.t,reader:r.id,mark:m.id};
 const alt=run({rounds:end,intervention});
 assert.deepEqual(alt.frames.slice(0,r.t),world.frames.slice(0,r.t));
 assert.deepEqual(alt.archive.slice(0,r.t),world.archive.slice(0,r.t));
 assert.deepEqual(other,alt.log.find(x=>x.id===r.id&&x.t===r.t));
 const visible=w=>w.log.filter(x=>x.t===r.t&&x.decision).flatMap(x=>
  x.decision.reads.map(q=>[x.id,q.mark]));
 assert.deepEqual(visible(alt),visible(world).filter(([id,mark])=>id!==r.id||mark!==m.id));
 assert.ok(relay?.recipients.length);
 const {main,modified,recipients}=relay;
 assert.equal(main.id,r.decision.written);
 assert.deepEqual(modified,alt.marks.find(mark=>mark.id===other.decision.written));
 assert.ok(main.parents.includes(m.id)&&!modified.parents.includes(m.id));
 const copy=run({rounds:r.t+1,intervention:{kind:'replace',t:r.t+1,mark:main.id,ink:modified.ink}});
 assert.deepEqual(copy.frames.slice(0,r.t+1),world.frames.slice(0,r.t+1));
 assert.deepEqual(copy.marks.filter(x=>x.t<=r.t),world.marks.filter(x=>x.t<=r.t));
 for(const x of recipients){
  assert.ok(x.r.id!==r.id&&x.r.id!==m.author&&x.r.t===r.t+1);
  assert.deepEqual(x.other,copy.log.find(q=>q.t===x.r.t&&q.id===x.r.id));
  assert.equal(x.changed,x.r.action.some((n,i)=>n!==x.other.action[i]))
 }
 assert.throws(()=>V.fork(cohort,world,e,-1),RangeError)
});

test('the archive supplies neither resources nor usable power',()=>{
 for(const r of world.log)assert.equal(sum(r.raw),sum(r.action));
 for(const f of world.frames){
  assert.equal(f.free+f.buried+f.bound,world.total);
  assert.equal(f.power,f.used+f.dissipated)
 }
 for(const patch of [{access:-1},{access:1.6},{access:NaN},{duration:0},{duration:.5},{duration:121}]){
  assert.throws(()=>run({rounds:1,...patch}),RangeError)
 }
 const invalid={kind:'replace',t:1,mark:1,ink:[0,0,-1,1.1]};
 assert.throws(()=>run({rounds:1,intervention:invalid}),RangeError)
});
