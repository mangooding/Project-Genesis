'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-relay',
 'genesis-loop','genesis-selection','genesis-ecosystem','genesis-habitat-events','genesis-habitat',
 'genesis-sense','genesis-sense-study','genesis-inner','genesis-inner-study']){
 require('../src/'+name)
}
const cohort=GenesisSelection.origins();
const {field,isolate,controls,collect,inspect,wake}=GenesisInner;
const world=collect(cohort),{trial,lives}=world;
const sum=a=>a.reduce((s,x)=>s+x,0);
const zero=[0,0,0,0];
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);

test('an isolated ring loses exactly the prescribed squared amplitude at each beat',()=>{
 const ring=cohort[0].ring,pulse=zero.slice();
 pulse[ring.find(p=>p.port===-1).dir]=7;
 for(const decay of [0,.97,1]){
  const {awake,dream}=isolate(ring,[zero,pulse],{decay,twist:1.2});
  assert.equal(awake[0].total,0);
  assert.equal(dream.length,2*ring.length);
  let expected=7;
  for(const f of [awake[1],...dream]){
   expected*=decay**2;
   close(f.total,expected);
   close(sum(f.cells),expected);
   close(sum(f.a.map((a,i)=>a*a+f.b[i]**2)),expected)
  }
 }
 for(const options of [{decay:-.01},{decay:1.1},{twist:NaN},{twist:3}]){
  assert.throws(()=>field(ring,options),RangeError)
 }
});

test('odd and even drives superpose as amplitudes only in the linear control',()=>{
 const life=lives[0];
 for(const twist of [0,.65]){
  const result={life,...isolate(life.ring,life.past,{twist})};
  const checks=controls(result,{twist});
  assert.ok(checks.every(c=>c.twin===0));
  assert.ok(checks.some(c=>c.order>1e-6));
  if(twist===0)assert.ok(checks.every(c=>c.residual<1e-12));
  else assert.ok(checks.some(c=>c.residual>1e-3))
 }
});

test('recording inherited wiring leaves the physical history and all choices untouched',()=>{
 const plain=GenesisSense.run(cohort,{...trial.settings,recordRing:false});
 assert.deepEqual(plain.frames,trial.frames);
 assert.deepEqual(plain.observations,trial.observations);
 assert.deepEqual(plain.log,trial.log.map(({ring,...r})=>r));
 assert.ok(trial.log.every(r=>r.ring.length===cohort[r.family].ring.length))
});

test('age twelve eligibility requires only six active recent contacts, never a future contact',()=>{
 const born=new Map(),flows=new Map(trial.log.map(r=>[r.id+':'+r.t,r.flow]));
 const expected=[];
 for(const f of trial.frames)for(const {id} of f.agents){
  if(!born.has(id))born.set(id,f.t);
  if(f.t-born.get(id)!==12)continue;
  const past=Array.from({length:12},(_,i)=>flows.get(id+':'+(f.t-11+i))||zero);
  if(past.slice(-6).every(v=>sum(v)>0))expected.push({id,t:f.t,past})
 }
 assert.deepEqual(lives.map(({id,t,past})=>({id,t,past})),expected);
 const silent=lives.find(l=>!l.next),life=lives.find(l=>l.future.length===4);
 assert.ok(silent&&life);
 assert.equal(wake(cohort,world,inspect(silent),0),null);
 const original=inspect(life),hidden=inspect({...life,future:[],next:null});
 assert.deepEqual(original.awake,hidden.awake);
 assert.deepEqual(original.dream,hidden.dream)
});

test('one isolated pattern changes a real allocation without gifting pulses, grains or energy',()=>{
 let result,index=-1;
 for(const life of lives){
  if(!life.next)continue;
  const {raw,pore,light,memory,action}=life.next;
  result={life,...isolate(life.ring,life.past)};
  index=result.dream.findIndex(f=>GenesisSense.route(raw,pore,light,memory,f.power).some((n,d)=>n!==action[d]));
  if(index>=0)break
 }
 assert.ok(index>=0);
 const event=wake(cohort,world,result,index),{before,after,t,end}=event;
 assert.equal(t,result.life.t+1);
 assert.deepEqual(before.available,after.available);
 assert.equal(sum(before.action),sum(after.action));
 assert.ok(event.moved>0);
 assert.equal(event.moved,sum(before.action.map((n,i)=>Math.max(0,n-after.action[i]))));
 const alt=GenesisSense.run(cohort,{...trial.settings,recordRing:false,
  wake:{id:before.id,t,power:result.dream[index].power}});
 assert.deepEqual(alt.frames.slice(0,t),trial.frames.slice(0,t));
 assert.deepEqual(after,alt.log.find(r=>r.t===t&&r.id===before.id));
 assert.equal(event.branch,alt.frames[end].agents.length);
 for(const f of alt.frames){
  assert.equal(f.free+f.bound+f.buried,trial.total);
  assert.equal(f.power,f.used+f.dissipated)
 }
 assert.throws(()=>wake(cohort,world,result,result.dream.length),RangeError)
});
