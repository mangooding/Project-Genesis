'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-relay',
 'genesis-loop','genesis-selection','genesis-ecosystem','genesis-habitat-events','genesis-habitat',
 'genesis-sense','genesis-sense-study','genesis-inner','genesis-inner-study','genesis-agency']){
 require('../src/'+name)
}
const A=GenesisAgency,cohort=GenesisSelection.origins(),world=A.collect(cohort);
const {trial}=world,options={delay:4},report=A.survey(world,options);
const sample=report.rows.find(r=>r.actual&&r.life.next.raw.includes(0));
const sum=a=>a.reduce((s,x)=>s+x,0);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);

test('the three comparisons replay deterministically with a swap on active ports only',()=>{
 assert.ok(report.distinct>0&&report.unequal>0);
 assert.deepEqual(A.survey(world,options),report);
 for(const r of report.rows){
  const {raw,action}=r.life.next,[a,b]=r.actions,[i,j]=r.choices[r.pairIndex];
  assert.ok(raw[i]&&raw[j]&&action[i]!==action[j]);
  assert.deepEqual(a,action);
  assert.deepEqual(b,a.map((v,d)=>d===i?a[j]:d===j?a[i]:v));
  assert.equal(sum(b),sum(raw));
  assert.equal(r.actual,Math.sign(sum(r.feedback[0])-sum(r.feedback[1])))
 }
 for(const k of ['normal','empty','mute']){
  const q=report.byKey[k];
  assert.equal(q.aligned+q.crossed+q.ties,report.distinct);
  assert.equal(q.wins,report.rows.filter(r=>r.actual&&r.actual===r[k].choice).length)
 }
});

test('neither inventory nor later experience can inform the proposed action',()=>{
 const {ring,past,next}=sample.life;
 const life={ring,past,get future(){throw Error('lookahead')},
  next:{raw:next.raw,action:next.action,available:[0,0,0,0],
   get flow(){throw Error('outcome leaked')},get free(){throw Error('withdrawal leaked')}}};
 const dry=A.evaluate(life,options);
 assert.deepEqual(dry.actions,sample.actions);
 assert.deepEqual(dry.waves,sample.waves);
 assert.equal(dry.actual,0);
 for(const k of ['normal','empty','mute']){
  assert.equal(dry[k].choice,sample[k].choice);
  assert.equal(dry[k].gap,0)
 }
});

test('receiving either sensory signal agrees with one more physical tick of the inherited ring',()=>{
 const {ring,past}=sample.life;
 for(const delay of [1,4,32]){
  const settings={delay,copy:.6,decay:.94,twist:1.1},r=A.evaluate(sample.life,settings);
  for(const [i,action] of r.actions.entries())for(const [j,input] of r.feedback.entries()){
   const tick=GenesisInner.field(ring,settings);
   for(const f of past)tick(f);
   tick(action.map(n=>n*settings.copy));
   for(let k=1;k<delay;k++)tick();
   const expected=tick(input).total;
   close(A.receive(ring,r.waves[i],input,settings.decay),expected);
   close(r.normal.matrix[i][j],expected)
  }
 }
});

test('blank history, absent motor copy and equal feedback have distinct controls',()=>{
 const blank=A.evaluate({...sample.life,past:[]},options);
 const mute=A.evaluate(sample.life,{...options,copy:0});
 assert.deepEqual(blank.normal,sample.empty);
 assert.deepEqual(mute.normal,sample.mute);
 assert.deepEqual(mute.waves[0],mute.waves[1]);
 assert.equal(blank.normal.choice,0);
 assert.ok(report.rows.some(r=>!r.distinct));
 for(const r of report.rows){
  assert.equal(r.mute.direction,0);
  assert.equal(r.mute.choice,0);
  if(!r.distinct)for(const k of ['normal','empty','mute'])assert.equal(r[k].direction,0)
 }
});

test('the free-grain observer excludes transfers and does not disturb the world',()=>{
 const plain=GenesisSense.run(cohort,{...trial.settings,recordFree:false});
 assert.deepEqual(plain.frames,trial.frames);
 assert.deepEqual(plain.log,trial.log.map(({free,...r})=>r));
 const transferred=trial.log.reduce((n,r)=>{
  assert.deepEqual(r.free,r.action.map((x,d)=>Math.min(x,r.available[d])));
  return n+sum(r.flow)-sum(r.free)
 },0);
 assert.equal(transferred,sum(trial.frames.map(f=>f.loose+f.shell)))
});

test('substituting one action reproduces both withdrawals and conserves material and energy',()=>{
 const {one,two,frames}=A.fork(cohort,world,sample);
 const {id,t}=one,redirect={id,t,action:sample.actions[1]};
 const alt=GenesisSense.run(cohort,{...trial.settings,recordRing:false,redirect});
 assert.deepEqual(alt.frames.slice(0,t),trial.frames.slice(0,t));
 assert.deepEqual([one.action,two.action],sample.actions);
 assert.deepEqual([one.free,two.free],sample.feedback);
 assert.deepEqual(one.available,two.available);
 assert.deepEqual(two,alt.log.find(r=>r.id===id&&r.t===t));
 assert.equal(frames[0].t,t-1);
 assert.deepEqual(frames[0].delta,[]);
 assert.ok(frames.some(f=>f.delta.length));
 for(const f of frames){
  const a=trial.frames[f.t],b=alt.frames[f.t],changed=[];
  for(let i=0;i<a.land.length;i++)if(a.land[i]!==b.land[i]||a.silt[i]!==b.silt[i])changed.push(i);
  assert.deepEqual(f.delta,changed)
 }
 for(const f of alt.frames){
  assert.equal(f.free+f.bound+f.buried,trial.total);
  assert.equal(f.power,f.used+f.dissipated)
 }
});

test('redirection rejects closed directions, invalid pulse budgets and missing contacts',()=>{
 const {id,t,raw,action}=sample.life.next,from=action.findIndex(n=>n>0),off=raw.indexOf(0);
 const closed=action.slice(),extra=action.slice();
 closed[from]--;closed[off]++;extra[from]++;
 const attempt=(redirect,apply=true)=>GenesisSense.run(cohort,{...trial.settings,rounds:t,redirect,apply});
 for(const bad of [closed,extra,[1,2,3],action.map(x=>x/2)]){
  assert.throws(()=>attempt({id,t,action:bad}),RangeError)
 }
 assert.throws(()=>attempt({id,t,action},false),RangeError);
 assert.throws(()=>attempt({id:999999,t,action}),RangeError);
 assert.throws(()=>A.evaluate(sample.life,options,sample.choices.length),RangeError)
});

test('a replay changes only the sensed pulse, and an exact replay cannot reveal its origin',()=>{
 const eligible=report.rows.filter(r=>r.distinct&&r.after);
 assert.equal(report.paired,eligible.length);
 assert.ok(report.only>0);
 const r=eligible.find(v=>v.after.normal.moved&&!v.after.mute.moved);
 const next=trial.log.find(v=>v.id===r.life.id&&v.t===r.after.t);
 assert.equal(A.after(r,null),null);
 assert.equal(A.after(r,r.life.next),null);
 assert.ok(eligible.every(v=>v.after.twin===0));
 assert.deepEqual(A.after(r,next,{...options,copy:0}).normal,r.after.mute);
 for(const [index,key] of ['own','swap'].entries()){
  const tick=GenesisInner.field(r.life.ring,A.defaults);
  r.life.past.forEach(v=>tick(v));tick(r.actions[0]);
  for(let k=1;k<options.delay;k++)tick();
  const power=tick(r.feedback[index]).power;
  const alt=GenesisSense.run(cohort,{...trial.settings,rounds:next.t,wake:{id:next.id,t:next.t,power}});
  const event=alt.log.find(v=>v.id===next.id&&v.t===next.t);
  assert.deepEqual(event.action,r.after.normal[key]);
  assert.deepEqual(event.available,next.available);
  assert.deepEqual(alt.frames.slice(0,next.t),trial.frames.slice(0,next.t))
 }
});
