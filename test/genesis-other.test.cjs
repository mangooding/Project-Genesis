'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-relay',
 'genesis-loop','genesis-selection','genesis-ecosystem','genesis-habitat-events','genesis-habitat',
 'genesis-sense','genesis-sense-study','genesis-inner','genesis-inner-study','genesis-agency',
 'genesis-choice','genesis-choice-study','genesis-motive-study','genesis-motive','genesis-meta',
 'genesis-meta-study','genesis-subject','genesis-subject-study','genesis-other','genesis-other-study']){
 require('../src/'+name)
}
const cohort=GenesisSelection.origins(),O=GenesisOther;
const settings={...GenesisSubject.defaults,rounds:24,coupling:.85};
const run=patch=>O.run(cohort,{...settings,...patch});
const world=run(),sum=a=>a.reduce((s,x)=>s+x,0);
const voice=new Map(world.voices.map(v=>[v.t+'-'+v.id,v]));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-11,`${a} != ${b}`);
const differs=(a,b)=>a.some((x,j)=>x!==b[j]);

test('an internal rollout is three free steps with frozen coefficients and no new observations',()=>{
 const w=[.1,.25,-.5],x=[1,.4,.1];
 const path=O.project(w,x);
 close(path[0],.55);
 close(path[1],.5875);
 close(path[2],.559375);
 assert.deepEqual(x,[1,.4,.1]);
 assert.deepEqual(w,[.1,.25,-.5]);
 for(const e of world.edges){
  assert.equal(e.path[0],e.prediction);
  assert.ok(e.path.every(x=>Math.abs(x)<=1))
 }
});

test('the isolated second broadcast alone can alter a third circuit in the original world',()=>{
 const e=world.edges.find(v=>v.t===10&&v.from===72&&v.to===94);
 const b=O.fork(cohort,world,e,1);
 assert.equal(b.steps[0].receiver,true);
 assert.deepEqual(b.relay.changed,[114]);
 assert.equal(world.ancestry.get(114).born,10);
 assert.ok(!b.steps[1].ids.includes(114))
});

test('zero coupling preserves each isolated reading, physical choice and population update',()=>{
 const rounds=12,off=run({rounds,coupling:0});
 const old=GenesisSubject.run(cohort,{...GenesisSubject.defaults,rounds});
 const contacts=w=>w.log.map(({t,id,action,flow,decision:d})=>[t,id,action,flow,d?.field]);
 assert.deepEqual(contacts(off),contacts(old));
 assert.deepEqual(off.frames,old.frames);
 assert.deepEqual(off.lineage,old.lineage)
});

test('each receiving port learns from earlier arrivals only and clears its history after a gap',()=>{
 const prior=new Map();
 let trained=0;
 for(const e of world.edges){
  const key=e.to+'-'+e.dir,old=prior.get(key);
  const prev=old?.t===e.t-1?old:null;
  const state=O.observe(prev?.state??null,e.signal);
  assert.equal(e.prediction,state.prediction);
  assert.ok(Number.isFinite(e.prediction)&&Math.abs(e.prediction)<=1);
  if(prev){
   const count=prev.e.history+1;
   assert.equal(e.history,count);
   close(e.error*count,prev.e.error*(count-1)+Math.abs(e.signal-prev.e.prediction));
   close(e.baseError*count,prev.e.baseError*(count-1)+Math.abs(e.signal-prev.e.signal));
   if(count>=2)trained++
  }else{
   assert.deepEqual([e.history,e.error,e.baseError],[0,0,0]);
   assert.equal(e.prediction,e.signal)
  }
  prior.set(key,{e,t:e.t,state})
 }
 assert.ok(trained>0)
});

test('a receiver hears the preceding emission of one immediate neighbor, even across a seam',()=>{
 const {width:w,height:h}=GenesisSelection;
 const prior=world.frames.map(f=>new Map(f.agents.map(p=>[p.id,p.cell])));
 const seen=new Set();
 assert.ok(world.edges.length);
 assert.equal(voice.size,world.voices.length);
 for(const v of world.voices){
  assert.equal(prior[v.t].get(v.id),v.cell);
  assert.ok(Number.isFinite(v.signal)&&Number.isFinite(v.state))
 }
 for(const e of world.edges){
  const key=[e.t,e.to,e.dir].join('-');
  assert.ok(!seen.has(key));seen.add(key);
  const source=voice.get((e.t-1)+'-'+e.from);
  const i=prior[e.t-1].get(e.to),x=i%w;
  const near=[i-x+(x+1)%w,(i+w)%(w*h),i-x+(x+w-1)%w,(i+w*h-w)%(w*h)];
  assert.equal(near[e.dir],source.cell);
  assert.equal(e.signal,source.signal);
  assert.equal(e.target,source.state);
  assert.equal(e.actual,voice.get(e.t+'-'+e.from)?.signal??null);
  if(e.r){
   assert.equal(e.r.t,e.t);
   assert.equal(e.r.id,e.to);
   const d=e.r.decision;
   if(d)close(e.after,sum(d.field)/d.field.length)
  }
 }
});

test('later responses cannot alter past readings, predictions or choices',()=>{
 const rounds=10,short=run({rounds});
 assert.deepEqual(short.frames,world.frames.slice(0,rounds+1));
 for(const key of ['voices','edges','log']){
  assert.deepEqual(short[key],world[key].filter(r=>r.t<=rounds))
 }
});

test('communication and local replays do not mint physical pulses, material or power',()=>{
 const transfers=world.frames.map(()=>0);
 const learned=new Set(world.edges.filter(e=>e.prediction!==e.signal).map(e=>e.r));
 for(const r of world.log)if(r.decision&&!learned.has(r))assert.equal(r.decision.echo,r.decision.winner);
 for(const {t,raw,action,flow,available,decision:d} of world.log){
  if(d){
   assert.deepEqual(action,d.options[d.chosen]);
   for(const k of [d.raw,d.quiet,d.echo])assert.ok(d.options[k])
  }
  assert.equal(sum(raw),sum(action));
  for(let i=0;i<4;i++){
   const loose=Math.min(action[i],available[i]);
   assert.ok(flow[i]>=loose&&flow[i]<=action[i]);
   transfers[t]+=flow[i]-loose
  }
 }
 for(const f of world.frames){
  assert.equal(f.shell+f.loose,transfers[f.t]);
  assert.equal(f.bound+f.free+f.buried,world.total);
  assert.equal(f.used+f.dissipated,f.power)
 }
});

test('muting a single incoming edge reproduces the local replay in a real world fork',()=>{
 const {decisive,contacts}=O.inspect(world);
 const e=decisive.find(e=>e.history&&e.r.live&&contacts.some(x=>x.t===e.t+1&&x.from===e.to&&x.to!==e.from));
 assert.ok(e);
 const {other,end,steps,relay}=O.fork(cohort,world,e,4);
 const r=e.r,d=r.decision;
 assert.equal(other.id,e.to);
 assert.equal(other.t,e.t);
 assert.equal(end,Math.min(e.t+4,settings.rounds));
 for(const key of ['memory','mesh','rule','lens','options'])assert.deepEqual(other.decision[key],d[key]);
 assert.equal(other.decision.winner,d.muted[e.dir]);
 assert.deepEqual(other.action,d.options[d.muted[e.dir]]);
 assert.notDeepEqual(other.action,r.action);
 close(sum(other.decision.field)/other.decision.field.length,e.before);
 assert.equal(steps[0].receiver,true);
 assert.ok(!steps[0].sender);
 assert.deepEqual(steps[0].ids,[]);
 const {t,from,to}=e;
 const alt=run({rounds:end,intervention:{kind:'cut',t,from,to}});
 assert.deepEqual(alt.frames.slice(0,t),world.frames.slice(0,t));
 const incoming=w=>w.edges.filter(x=>x.t===t).map(x=>[x.from,x.to,x.signal]);
 assert.deepEqual(incoming(alt),incoming(world).filter(([i,j])=>i!==from||j!==to));
 const originals=world.frames[t-1].agents.map(p=>p.id).filter(id=>id!==from&&id!==to);
 for(const step of steps){
  const actions=w=>new Map(w.log.filter(r=>r.t===step.t).map(r=>[r.id,r.action]));
  const a=actions(world),b=actions(alt);
  assert.deepEqual(step.ids,originals.filter(id=>a.has(id)&&b.has(id)&&differs(a.get(id),b.get(id))))
 }
 if(relay){
  const modified=alt.voices.find(v=>v.t===t&&v.id===to);
  assert.equal(modified.signal,relay.after);
  const pulse=run({rounds:t+1,intervention:{kind:'pulse',t:t+1,from:to,signal:relay.after}});
  assert.deepEqual(pulse.frames.slice(0,t+1),world.frames.slice(0,t+1));
  const listeners=contacts.filter(x=>x.t===t+1&&x.from===to&&x.to!==from);
  assert.deepEqual(relay.ids,listeners.map(x=>x.to));
  assert.deepEqual(relay.changed,listeners.filter(x=>{
   const row=pulse.log.find(y=>y.t===x.t&&y.id===x.to);
   return differs(x.r.action,row.action)
  }).map(x=>x.to))
 }
 assert.throws(()=>O.fork(cohort,world,e,-1),RangeError)
});

test('invalid signal coupling cannot start an experiment',()=>{
 for(const coupling of [-.1,1.51,Infinity,NaN]){
  assert.throws(()=>run({coupling,rounds:1}),RangeError)
 }
 for(const intervention of [{kind:'pulse',from:1,t:2,signal:1.1},{kind:'cut',from:1,to:1,t:2}]){
  assert.throws(()=>run({rounds:2,intervention}),RangeError)
 }
});
