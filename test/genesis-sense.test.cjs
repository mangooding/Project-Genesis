'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-relay',
 'genesis-loop','genesis-selection','genesis-ecosystem','genesis-habitat-events','genesis-habitat',
 'genesis-sense','genesis-sense-study']){
 require('../src/'+name)
}
const cohort=GenesisSelection.origins();
const setup={seed:40,stock:72,rounds:60,haze:4,halfLife:24,radiance:3/8,mutation:12};
const retention=.75,zero=[0,0,0,0],clear=[1,1,1,1];
const {run,route,update}=GenesisSense;
const simulate=patch=>run(cohort,{...setup,retention,apply:true,...patch});
const trial=simulate();
const {study,probe}=GenesisSenseStudy;
const report=study(trial);
const sum=a=>a.reduce((x,y)=>x+y,0);
const differs=(a,b)=>a.some((v,i)=>v!==b[i]);

test('routing spends exactly the external pulses and every imported grain has a source',()=>{
 const extra=new Array(trial.frames.length).fill(0),seen=new Set();
 assert.ok(trial.log.length);
 for(const e of trial.log){
  const key=e.t+'-'+e.id;
  assert.ok(!seen.has(key));seen.add(key);
  const a=trial.frames[e.t-1].agents.find(a=>a.id===e.id);
  assert.equal(e.cell,a.cell);
  assert.equal(e.family,a.family);
  for(const v of [e.raw,e.action,e.flow,e.available]){
   assert.equal(v.length,4);
   assert.ok(v.every(n=>Number.isInteger(n)&&n>=0))
  }
  assert.ok(sum(e.raw)>0);
  assert.equal(sum(e.action),sum(e.raw));
  for(let d=0;d<4;d++){
   if(!e.raw[d])assert.equal(e.action[d],0);
   const free=Math.min(e.available[d],e.action[d]);
   assert.ok(e.flow[d]>=free&&e.flow[d]<=e.action[d]);
   extra[e.t]+=e.flow[d]-free
  }
 }
 for(const f of trial.frames){
  assert.equal(extra[f.t],f.loose+f.shell);
  assert.equal(f.free+f.bound+f.buried,trial.total);
  assert.equal(f.power,f.used+f.dissipated)
 }
});

test('decisions replay from the current traces and only the same individual’s prior experience',()=>{
 const previous=new Map();
 let adjacent=0,environment=0,history=0;
 for(const e of trial.log){
  const last=previous.get(e.id);
  if(!last)assert.deepEqual(e.memory,zero);
  if(last){
   let m=update(last.memory,last.flow,retention);
   for(let t=last.t+1;t<e.t;t++)m=update(m,zero,retention);
   assert.deepEqual(e.memory,m);
   if(last.t+1===e.t)adjacent++
  }
  assert.deepEqual(route(e.raw,e.pore,e.light,e.memory),e.action);
  if(differs(e.action,route(e.raw,zero,clear,e.memory)))environment++;
  if(differs(e.action,route(e.raw,e.pore,e.light,zero)))history++;
  previous.set(e.id,e)
 }
 assert.ok(adjacent>0&&environment>0&&history>0)
});

test('a one-contact sensory cut leaves its past, local inventory and personal history intact',()=>{
 const e=trial.log.find(r=>differs(r.action,route(r.raw,zero,clear,r.memory)));
 const cut=simulate({cut:{id:e.id,t:e.t}});
 assert.deepEqual(cut.frames.slice(0,e.t),trial.frames.slice(0,e.t));
 const row=cut.log.find(r=>r.id===e.id&&r.t===e.t);
 for(const name of ['raw','pore','light','memory','available'])assert.deepEqual(row[name],e[name]);
 assert.deepEqual(row.action,route(e.raw,zero,clear,e.memory));
 assert.notDeepEqual(row.action,e.action)
});

test('a shorter run or a future erasure cannot change earlier choices or exchanges',()=>{
 const t=18,short=simulate({rounds:t}),erased=simulate({erase:t+1});
 assert.deepEqual(short.log,trial.log.filter(e=>e.t<=t));
 assert.deepEqual(short.frames,trial.frames.slice(0,t+1));
 assert.deepEqual(erased.log.filter(e=>e.t<=t),short.log);
 assert.deepEqual(erased.frames.slice(0,t+1),short.frames)
});

test('passive readout leaves the entire habitat trajectory and all pair exchanges intact',()=>{
 const passive=simulate({apply:false}),original=GenesisHabitat.run(cohort,setup);
 assert.ok(passive.log.some(e=>differs(e.action,e.raw)));
 for(const k of ['frames','imprints','observations','births','deaths'])assert.deepEqual(passive[k],original[k]);
 assert.notDeepEqual(trial.frames.at(-1).land,passive.frames.at(-1).land)
});

test('zero retention removes personal history while the environment can still be sensed',()=>{
 const immediate=simulate({retention:0});
 assert.ok(immediate.log.some(e=>differs(e.action,e.raw)));
 for(const e of immediate.log){
  assert.deepEqual(e.memory,zero);
  assert.deepEqual(e.action,route(e.raw,e.pore,e.light,zero))
 }
 for(const retention of [-.1,1,Infinity,NaN])assert.throws(()=>simulate({retention}),RangeError)
});

test('learning scores compare equal inventories on later encounters without conditioning on success',()=>{
 const seen=new Map(),eligible=[];
 for(const r of report.rows){
  const prior=seen.get(r.id)||0;
  seen.set(r.id,prior+1);
  const test=prior>=4&&r.t>setup.rounds/2&&r.raw.filter(Boolean).length>1;
  assert.equal(r.test,test);
  if(test)eligible.push(r)
 }
 assert.ok(eligible.length>0);
 assert.equal(eligible.length,report.learn.n);
 for(const k of ['action','blind','raw','reset','shuffle']){
  let grains=0;
  for(const r of eligible){
   const free=sum(r.available.map((n,i)=>Math.min(n,r[k][i])));
   assert.equal(r.got[k],free);
   grains+=free
  }
  assert.equal(report.learn[k],grains)
 }
 assert.equal(report.wins,eligible.filter(r=>r.got.action>r.got.reset).length);
 assert.equal(report.losses,eligible.filter(r=>r.got.action<r.got.reset).length);
 assert.equal(report.forecast.n,0);
 assert.ok(report.rows.every(r=>!r.forecast))
});

test('shuffled choices use only the same individual’s strictly earlier passages',()=>{
 const r=report.rows.find(r=>r.test&&differs(r.shuffle,r.reset));
 assert.ok(r);
 const log=trial.log.filter(e=>e.id===r.id&&e.t<=r.t);
 log[log.length-1]={...log.at(-1),flow:[99,0,0,0],live:false};
 const last=study({...trial,log}).rows.at(-1);
 assert.deepEqual(last.shuffle,r.shuffle);
 assert.equal(last.test,true);
 assert.deepEqual(last.got,r.got)
});

test('passive forecast uses next-round supply, wraps edges and skips missing distributions',()=>{
 const {width:w,height:h}=GenesisSelection;
 const frames=Array.from({length:11},()=>({supply:new Int32Array(w*h)}));
 // At the top left, supply moves from west and north to east and south.
 frames[6].supply[w-1]=frames[6].supply[w*(h-1)]=7;
 frames[7].supply[1]=frames[7].supply[w]=3;
 frames[9].supply[1]=frames[10].supply[1]=1;
 const log=[1,2,3,4,6,7,8,10].map(t=>({id:9,t,cell:0,raw:clear,action:[2,2,0,0],
  pore:[8,8,0,0],light:[1,1,0,0],memory:zero,flow:zero,available:zero}));
 const result=study({frames,log,settings:{rounds:10,retention,apply:false}});
 assert.deepEqual(result.rows.filter(r=>r.forecast).map(r=>r.t),[6]);
 assert.equal(result.forecast.n,1);
 assert.equal(result.forecast.action,0);
 assert.equal(result.forecast.raw,.25);
 assert.equal(result.forecast.hold,1)
});

test('a probe compares the real alternate landscape separately from the fixed-input echo',()=>{
 const r=report.rows.find(r=>r.n&&r.live&&r.t<=setup.rounds-12);
 const {steps,masked}=probe(cohort,trial,r);
 const alt=simulate({cut:{id:r.id,t:r.t}});
 assert.deepEqual(masked.action,r.blind);
 assert.equal(steps.length,13);
 let alive=true,memory=r.memory;
 for(const [i,s] of steps.entries()){
  assert.equal(s.t,r.t+i);
  const a=trial.frames[s.t],b=alt.frames[s.t];
  const altered=a.land.reduce((n,x,k)=>n+Number(x!==b.land[k]||a.silt[k]!==b.silt[k]),0);
  assert.equal(s.altered,altered);
  const contact=trial.log.find(e=>e.id===r.id&&e.t===s.t);
  if(alive&&contact){
   const out=i?route(contact.raw,contact.pore,contact.light,memory):r.blind;
   assert.equal(s.echo,sum(out.map((n,d)=>Math.max(n-contact.action[d],0))))
  }else assert.equal(s.echo,null);
  memory=update(memory,i?(contact?.flow||zero):masked.flow,retention);
  alive=alive&&[a,b].every(f=>f.agents.some(e=>e.id===r.id));
  assert.equal(s.alive,alive)
 }
 assert.throws(()=>probe(cohort,trial,{...r,n:0}),RangeError)
});

test('one earlier writer can be hidden from a reader born long after it disappeared',()=>{
 const world=run(cohort,{rounds:61});
 const r=world.log.find(v=>v.id===799&&v.t===61);
 const pore=r.pore.slice(),m=GenesisSenseStudy.legacy(world,r);
 assert.deepEqual([m.writer,m.at,m.birth,m.d],[51,11,55,3]);
 assert.ok(m.at<m.birth&&m.birth<r.t);
 assert.ok(!world.frames[m.at].agents.some(v=>v.id===m.writer));
 const reduced=pore.slice();
 reduced[m.d]-=.625*.5**(50/24);
 assert.deepEqual(route(r.raw,reduced,r.light,r.memory),m.masked);
 assert.deepEqual([r.action[m.d],m.masked[m.d],m.got],[15,14,14]);
 assert.deepEqual(r.pore,pore);
 assert.equal(GenesisSenseStudy.legacy(world,world.log[0]),null)
});
