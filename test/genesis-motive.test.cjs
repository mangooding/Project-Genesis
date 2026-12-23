'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-relay',
 'genesis-loop','genesis-selection','genesis-ecosystem','genesis-habitat-events','genesis-habitat',
 'genesis-sense','genesis-sense-study','genesis-inner','genesis-inner-study','genesis-agency',
 'genesis-choice','genesis-choice-study','genesis-motive-study','genesis-motive']){
 require('../src/'+name)
}
const M=GenesisMotive,C=GenesisChoice,cohort=GenesisSelection.origins();
const settings={...C.defaults,rounds:28,strength:.65,traceRetention:.76};
const run=patch=>M.run(cohort,{...settings,...patch});
const world=run(),races=world.log.filter(r=>r.decision);
const sum=a=>a.reduce((x,y)=>x+y,0);

test('a transient crossing, overshoot or a missing paired contact does not establish compensation',()=>{
 const step=(t,x,paired=true)=>({t,delta:[x,0,0,0],paired});
 const steps=[step(9,4),step(10,1),step(11,-3),step(12,0),step(13,0,false),step(14,2)];
 assert.equal(M.restored({steps},0),null);
 steps.push(step(15,-2));
 assert.equal(M.restored({steps},0),15);
 assert.equal(M.restored({steps},1),null);
 assert.equal(M.restored({steps:[{paired:false,delta:null}]},0),null)
});

test('maintenance probes use the first change in each fixed window, including deaths',()=>{
 const log=[23,24,25,54,73,74].map(t=>({id:t,t,live:t!==24,action:[1,0,0,0],pore:[0,0,0,0],light:[1,1,1,1],
  decision:{winner:0,plain:1,options:[[1,0,0,0],[0,1,0,0]]}}));
 const report=M.inspect({log,settings:{rounds:120}});
 assert.deepEqual(report.probes.map(r=>r.t),[24,73])
});

test('opposite and matching displacements create signed bridges that rotate waves without amplification',()=>{
 const n=10,net=M.network(n,settings.strength,settings.traceRetention),silent=new Float64Array(n);
 const a=Float64Array.from([1,1,0,0,0,-1,1,0,0,0]);
 assert.deepEqual(net.write({a,b:silent}),{formed:4,lost:0});
 assert.deepEqual(net.links,[-1,1,0,0,0,-1,1,0,0,0]);
 const next=a.slice(),back=silent.slice();
 net.mix(next,back);
 assert.ok(back[5]<0&&back[6]>0);
 const norm=v=>sum(v.map(x=>x*x));
 assert.ok(Math.abs(norm(next)+norm(back)-norm(a))<1e-12);
 for(let t=0;t<3;t++)assert.equal(net.write({a:silent,b:silent}).lost,0);
 assert.equal(net.write({a:silent,b:silent}).lost,4);
 assert.ok(net.links.every(x=>!x))
});

test('zero coupling reproduces the old choices, exchanges and full habitat trajectory',()=>{
 const rounds=14,off=run({rounds,strength:0});
 const old=C.run(cohort,{...C.defaults,rounds});
 assert.deepEqual(off.frames,old.frames);
 assert.deepEqual(off.lineage,old.lineage);
 assert.deepEqual(off.observations,old.observations);
 const decisions=w=>w.log.map(({id,t,action,flow,decision:d})=>[id,t,action,flow,d?.scores]);
 assert.deepEqual(decisions(off),decisions(old))
});

test('only the same individual carries realized links from settlement into the next contest',()=>{
 const last=new Map();
 let consecutive=0,newborns=0,changed=0;
 assert.ok(world.edits.formed>0&&world.edits.lost>0);
 for(const {id,family,t,live,decision:d} of races){
  const prev=last.get(id);
  const mesh=m=>{
   assert.equal(m.length,cohort[family].ring.length);
   assert.ok(m.every(x=>x===-1||x===0||x===1))
  };
  mesh(d.mesh);
  if(live)mesh(d.after);else assert.equal(d.after,null);
  if(t===world.ancestry.get(id).born+1){
   assert.ok(d.mesh.every(x=>x===0));
   newborns++
  }
  if(prev?.t===t-1){
   assert.deepEqual(d.mesh,prev.after);
   if(d.mesh.some(Boolean))consecutive++
  }
  assert.ok(d.options[d.plain]);
  if(d.plain!==d.winner){assert.ok(d.mesh.some(Boolean));changed++}
  last.set(id,{t,after:d.after})
 }
 assert.ok(newborns&&consecutive&&changed)
});

test('the same prefix is reproduced independently of later encounters',()=>{
 const rounds=11,short=run({rounds});
 assert.deepEqual(short.frames,world.frames.slice(0,rounds+1));
 assert.deepEqual(short.log,world.log.filter(r=>r.t<=rounds));
 assert.deepEqual(short.lineage,world.lineage.filter(r=>r.born<=rounds))
});

test('internal proposals cannot add material, pulse requests or usable power',()=>{
 const transfers=world.frames.map(()=>0);
 for(const {t,action,raw,available,flow,decision:d} of world.log){
  if(d)assert.deepEqual(action,d.options[d.chosen]);
  assert.equal(sum(action),sum(raw));
  for(let k=0;k<4;k++){
   const paid=Math.min(action[k],available[k]);
   assert.ok(flow[k]>=paid&&flow[k]<=action[k]);
   transfers[t]+=flow[k]-paid
  }
 }
 for(const f of world.frames){
  assert.equal(transfers[f.t],f.shell+f.loose);
  assert.equal(f.free+f.bound+f.buried,world.total);
  assert.equal(f.used+f.dissipated,f.power)
 }
});

test('replacing a winner changes the executed contact but cannot affect that same competition',()=>{
 const r=races.find(r=>r.decision.plain!==r.decision.winner&&r.t+4<=settings.rounds);
 const d=r.decision,option=d.plain,branch=M.fork(cohort,world,r,option,4);
 const {other}=branch;
 assert.equal(branch.end,r.t+4);
 assert.equal(branch.option,option);
 assert.equal(other.decision.chosen,option);
 assert.deepEqual(other.action,d.options[option]);
 assert.deepEqual(other.available,r.available);
 for(const key of ['mesh','scores','leaders','winner','plain'])assert.deepEqual(other.decision[key],d[key]);
 const redirect={id:r.id,t:r.t,action:d.options[option]};
 const alt=run({rounds:branch.end,redirect});
 assert.deepEqual(alt.frames.slice(0,r.t),world.frames.slice(0,r.t));
 assert.deepEqual(other,alt.log.find(x=>x.id===r.id&&x.t===r.t));
 assert.deepEqual(branch.steps.map(({t,gap,both})=>({t,gap,both})),GenesisChoiceStudy.compare(world,alt,r,4).steps);
 const diff=[0,0,0,0];
 for(const s of branch.steps){
  const get=w=>w.log.find(x=>x.id===r.id&&x.t===s.t)?.action;
  const x=get(world),y=get(alt);
  diff.forEach((v,i)=>diff[i]=v+(x?.[i]??0)-(y?.[i]??0));
  assert.equal(s.paired,!!(s.both&&x&&y));
  assert.deepEqual(s.delta,s.both?diff:null)
 }
 const alive=w=>w.frames[branch.end].agents.some(p=>p.id===r.id);
 assert.equal(branch.baseAlive,alive(world));
 assert.equal(branch.altAlive,alive(alt))
});

test('invalid coupling, retention, interventions and comparison windows are rejected',()=>{
 for(const patch of [{strength:-.1},{strength:NaN},{strength:1.6},{traceRetention:-1},{traceRetention:1},{mode:'reset'}]){
  assert.throws(()=>run({...patch,rounds:2}),RangeError)
 }
 const r=races[0],d=r.decision;
 assert.throws(()=>M.fork(cohort,world,r,d.chosen),RangeError);
 assert.throws(()=>M.fork(cohort,world,r,d.options.length),RangeError);
 assert.throws(()=>M.fork(cohort,world,r,(d.chosen+1)%d.options.length,-1),RangeError)
});
