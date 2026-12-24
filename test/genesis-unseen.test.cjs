'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-relay',
 'genesis-loop','genesis-selection','genesis-ecosystem','genesis-habitat-events','genesis-habitat',
 'genesis-sense','genesis-sense-study','genesis-inner','genesis-inner-study','genesis-agency',
 'genesis-choice','genesis-choice-study','genesis-motive','genesis-motive-study','genesis-meta',
 'genesis-meta-study','genesis-subject','genesis-subject-study','genesis-other','genesis-other-study',
 'genesis-culture','genesis-culture-study','genesis-idea','genesis-idea-study',
 'genesis-inquiry','genesis-inquiry-study','genesis-unseen','genesis-unseen-study']){
 require('../src/'+name)
}
const U=GenesisUnseen,cohort=GenesisSelection.origins();
const run=options=>U.run(cohort,{...GenesisInquiry.defaults,rounds:14,...options});
const world=run();
const encounters=w=>w.log.filter(r=>r.decision?.unseen);

test('a private trajectory replays from its recorded origin and law alone',()=>{
 const events=encounters(world);
 assert.ok(events.length>0);
 for(const {decision:d} of events){
  const u=d.unseen,valid=i=>Number.isInteger(i)&&i>=0&&i<d.options.length;
  assert.ok(valid(u.quiet));
  assert.equal(u.worlds.length,2);
  assert.equal(u.baseLaw.length,16);
  assert.ok(u.baseLaw.every(Number.isFinite));
  for(const {origin,law,codes,off,common,fixed} of u.worlds){
   assert.ok(valid(off)&&valid(common));
   assert.equal(origin.length,8);
   assert.equal(law.length,16);
   assert.ok([...origin,...law].every(Number.isFinite));
   assert.equal(codes.length,12);
   assert.ok(codes.every(c=>Number.isInteger(c)&&c>=0&&c<=255));
   const from=Object.freeze([...origin]),rule=Object.freeze([...law]);
   assert.deepEqual(U.evolve(from,rule),codes);
   assert.equal(U.evolve(from,u.baseLaw).at(-1),fixed);
   for(let i=1;i<codes.length;i++)assert.equal(codes[i]&15,codes[i-1]>>4)
  }
 }
});

test('a silent inner field is a valid zero pattern and malformed inputs cannot impersonate it',()=>{
 const origin=Array(8).fill(0),law=Array(16).fill(0);
 assert.deepEqual(U.evolve(origin,law),Array(12).fill(0));
 for(const bad of [Array(8),origin.slice(1),[NaN,...origin.slice(1)]])
  assert.throws(()=>U.evolve(bad,law),RangeError);
 for(const bad of [Array(16),law.slice(1),[Infinity,...law.slice(1)]])
  assert.throws(()=>U.evolve(origin,bad),RangeError)
});

test('a common law leaves origins free, while changing only the law can change a trajectory',()=>{
 const fixed=encounters(run({rounds:9,freedom:0}));
 assert.ok(fixed.length);
 for(const {decision:{unseen:u}} of fixed){
  for(const v of u.worlds)assert.deepEqual(v.law,u.baseLaw)
 }
 assert.ok(fixed.some(({decision:{unseen:{worlds:[a,b]}}})=>a.origin.some((v,i)=>v!==b.origin[i])));
 assert.ok(encounters(world).some(({decision:{unseen:u}})=>u.worlds.some(v=>
  U.evolve(v.origin,u.baseLaw).some((code,i)=>code!==v.codes[i]))))
});

test('zero projection recovers the preceding inquiry world with its original settings',()=>{
 const opts={...GenesisInquiry.defaults,rounds:9,duration:4,interaction:.8,plasticity:.25};
 const prior=GenesisInquiry.run(cohort,opts),muted=run({...opts,projection:0});
 const choices=w=>w.log.map(({id,t,decision:d,action})=>[id,t,action,d?.winner,d?.field]);
 for(const key of ['frames','archive','marks'])assert.deepEqual(muted[key],prior[key]);
 assert.deepEqual(choices(muted),choices(prior));
 for(const {decision:d} of encounters(muted)){
  assert.equal(d.unseen.quiet,d.winner);
  for(const w of d.unseen.worlds)assert.equal(w.off,d.winner)
 }
});

test('future records cannot influence earlier imagined objects or actions',()=>{
 const rounds=8,short=run({rounds});
 for(const key of ['marks','log'])assert.deepEqual(short[key],world[key].filter(x=>x.t<=rounds));
 for(const key of ['frames','archive'])assert.deepEqual(short[key],world[key].slice(0,rounds+1))
});

test('imagining an object neither creates resources nor increases a request budget',()=>{
 const sum=v=>v.reduce((s,x)=>s+x,0);
 for(const r of world.log)assert.equal(sum(r.action),sum(r.raw));
 for(const f of world.frames){
  assert.equal(f.free+f.buried+f.bound,world.total);
  assert.equal(f.power,f.used+f.dissipated)
 }
});

test('projection and freedom are independently bounded finite parameters',()=>{
 assert.doesNotThrow(()=>run({rounds:2,projection:1.5,freedom:1}));
 for(const [key,max] of [['projection',1.5],['freedom',1]]){
  for(const value of [-.01,max+.01,NaN,Infinity])assert.throws(()=>run({rounds:1,[key]:value}),RangeError)
 }
});

test('only the post-run observer labels absent objects and later appearances',()=>{
 const p=U.inspect(world),codes=world.marks.filter(m=>m.idea).map(m=>m.idea.code);
 assert.equal(p.all.length,2*encounters(world).length);
 assert.equal(p.all.length,p.familiar.length+p.unseen.length);
 assert.ok(p.privateOnly.length>0&&p.realized.length>0);
 for(const e of p.privateOnly){
  assert.ok(!codes.includes(e.code));
  assert.ok(!world.received.has(e.code))
 }
 for(const e of p.realized)assert.ok(e.first>e.t);
 const v=p.privateEffects.find(e=>e.id===85&&e.t===11);
 assert.equal(v.code,0x7a);
 assert.deepEqual([v.winner,v.world.off],[1,0]);
 for(const kind of ['remove','fixed']){
  const b=U.fork(cohort,world,v,kind,2);
  assert.equal(b.winner,kind==='remove'?v.world.off:v.world.common);
  assert.equal(b.rows[0].thought,false);
  assert.equal(b.rows[0].action,true);
  if(kind==='remove')assert.deepEqual([b.rows[1].live,b.rows[1].alternate],[true,false])
 }
 assert.throws(()=>U.fork(cohort,world,v,'unknown'),RangeError);
 assert.throws(()=>run({intervene:{id:1,t:1,branch:0,kind:'remove'}}),RangeError)
});

test('origin candidates are fixed at the second encounter, before the third observation exists',()=>{
 const p=U.inspect(world),pair=p.roots.find(v=>v.a.id===97);
 assert.equal(pair.a.t,12);
 assert.notEqual(pair.a.initial,pair.b.initial);
 assert.notDeepEqual(pair.a.world.law,pair.b.world.law);
 const short=U.inspect(run({rounds:12})),prior=short.split.find(v=>v.a.id===97);
 assert.equal(prior.record.length,2);
 assert.deepEqual(pair.record.slice(0,2),prior.record);
 for(const key of ['a','b']){
  assert.deepEqual(pair[key].world,prior[key].world);
  assert.deepEqual(pair[key].world.codes.slice(0,2).map(U.glimpse),prior.record.map(r=>r.sample))
 }
 assert.notEqual(U.glimpse(pair.a.world.codes[2]),U.glimpse(pair.b.world.codes[2]));
 assert.equal(pair.record[2].t,13)
});

test('isolated perturbations distinguish a change of state from its visibility',()=>{
 const v=U.inspect(world).hidden[0].world,original=U.trace(v);
 const p=U.probe(v),shift=U.trace(v,U.probeDefaults);
 assert.equal(p.visible,null);
 assert.ok(p.first>=4);
 assert.deepEqual(shift.slice(0,4),original.slice(0,4));
 assert.deepEqual(shift.slice(1).map(U.encode),p.codes);
 assert.deepEqual(U.probe(v,{step:4,port:0,amount:0}).codes,v.codes);
 assert.deepEqual(U.trace(v),original);
 for(const patch of [{step:0},{port:4},{amount:Infinity}])
  assert.throws(()=>U.probe(v,{...U.probeDefaults,...patch}),RangeError)
});
