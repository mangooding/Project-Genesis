'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-relay','genesis-loop','genesis-selection']){
 require('../src/'+name)
}
const {origins,run}=GenesisSelection;
const inputs=origins(),before=structuredClone(inputs);
const sizes=inputs.map(p=>p.ring.length);
const sum=list=>list.reduce((total,value)=>total+value,0);
const whole=n=>Number.isInteger(n)&&n>=0;
const control=run(inputs);

function audit(trial,stock=40,rounds=96){
 const {frames,total,families}=trial;
 assert.equal(frames.length,rounds+1);
 assert.equal(total,192*stock+4*sum(sizes));
 assert.deepEqual(Array.from(frames[0].counts),[4,4,4,4]);
 assert.equal(frames[0].free,192*stock);
 assert.equal(frames[0].bound,4*sum(sizes));
 for(const [t,f] of frames.entries()){
  assert.equal(f.t,t);
  assert.ok([f.free,f.held,f.bound,f.buried,f.energy,f.spent,f.charge,f.mutations,f.passed].every(whole));
  assert.equal(f.free+f.held+f.bound+f.buried,total);
  assert.equal(f.energy,f.spent+f.charge);
  assert.equal(f.land.length,192);assert.equal(f.sediment.length,192);
  assert.ok(f.land.every(whole)&&f.sediment.every(whole));
  assert.equal(sum(f.land),f.free);assert.equal(sum(f.sediment),f.buried);
  assert.equal(f.agents.length,sum(f.counts));
  assert.ok(f.agents.every(a=>whole(a.cell)&&a.cell<192&&whole(a.root)&&a.root<16&&a.family===Math.floor(a.root/4)));
  assert.equal(sum(f.agents.map(a=>sizes[a.family])),f.bound);
  const prior=frames[t-1];
  if(prior)assert.ok(f.energy>=prior.energy&&f.spent>=prior.spent);
  for(const list of [f.counts,f.births,f.deaths])assert.ok(list.length===4&&list.every(whole));
  for(let i=0;i<4;i++){
   assert.equal(f.counts[i],4+f.births[i]-f.deaths[i]);
   assert.equal(f.counts[i],f.agents.filter(a=>a.family===i).length);
   if(prior)assert.ok(f.births[i]>=prior.births[i]&&f.deaths[i]>=prior.deaths[i])
  }
 }
 assert.equal(families.length,16);assert.ok(families.every(whole));
 for(let i=0;i<16;i++)assert.equal(families[i],frames.at(-1).agents.filter(a=>a.root===i).length);
 for(let i=0;i<4;i++)assert.equal(sum(families.slice(4*i,4*i+4)),frames.at(-1).counts[i])
}

test('the founders are the four working circuits from the earlier isolation trial',()=>{
 assert.deepEqual(inputs.map(v=>v.region),[1,4,29,38]);
 assert.deepEqual(sizes,[66,42,32,32]);
 assert.deepEqual(inputs.map(v=>v.area),[114,71,44,46]);
 for(const entry of inputs)assert.equal(GenesisLoop.run(entry.ring,{record:false}).completed,8);
 assert.deepEqual(inputs,before)
});

test('competition accounts for every birth, death, grain and unit of energy',()=>{
 audit(control);
 assert.ok(control.frames.some(f=>sum(f.births)>0));
 assert.ok(control.frames.some(f=>f.buried>0));
 assert.ok(control.frames.some(f=>f.free<control.frames[0].free))
});

test('same seed replays the same history and removing the observer preserves the lineage census',()=>{
 const short=run(inputs,{rounds:16,seed:37});
 assert.deepEqual(short.frames,control.frames.slice(0,17));
 assert.notDeepEqual(run(inputs,{rounds:16,seed:38}).frames[0].agents,short.frames[0].agents);
 assert.deepEqual(run(inputs,{record:false}).families,control.families);
 assert.deepEqual(inputs,before)
});

test('mutated signals can reach another generation and switching errors off removes those events',()=>{
 const clean=run(inputs,{mutation:0});
 assert.ok(clean.frames.every(f=>f.mutations===0&&f.passed===0));
 assert.ok(control.frames.some(f=>f.mutations>0));
 assert.ok(control.frames.some(f=>f.passed>0))
});

test('partitioning and immediate recycling keep the same initial resource budget',()=>{
 for(const mode of ['split','instant']){
  const trial=run(inputs,{mode});
  audit(trial);
  if(mode==='instant')assert.ok(trial.frames.every(f=>f.buried===0));
  if(mode==='split')for(const f of trial.frames){
   for(const a of f.agents)assert.equal(a.family,+(a.cell%16>=8)+2*(a.cell>=96))
  }
  assert.ok(trial.frames.some((f,i)=>f.free!==control.frames[i].free));
  assert.deepEqual(inputs,before)
 }
});

test('without energy the initial rings eventually disappear and no founder is rescued',()=>{
 const dark=run(inputs,{period:0,stock:32});
 audit(dark,32);
 assert.ok(dark.frames.every(f=>f.energy===0&&sum(f.births)===0));
 assert.equal(sum(dark.families),0);
 assert.equal(dark.frames.at(-1).bound,0)
});

test('observer names and source areas do not influence ecological interactions',()=>{
 const renamed=inputs.map((o,i)=>({...o,region:inputs[3-i].region,area:1000+i}));
 assert.deepEqual(run(renamed,{record:false}).families,control.families);
 const dry=run(inputs,{stock:0,rounds:6});
 audit(dry,0,6);
 assert.equal(sum(dry.frames.at(-1).births),0)
});
