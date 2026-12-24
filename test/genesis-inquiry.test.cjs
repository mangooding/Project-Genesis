'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-relay',
 'genesis-loop','genesis-selection','genesis-ecosystem','genesis-habitat-events','genesis-habitat',
 'genesis-sense','genesis-sense-study','genesis-inner','genesis-inner-study','genesis-agency',
 'genesis-choice','genesis-choice-study','genesis-motive-study','genesis-motive','genesis-meta',
 'genesis-meta-study','genesis-subject','genesis-subject-study','genesis-other','genesis-other-study',
 'genesis-culture','genesis-culture-study','genesis-idea','genesis-idea-study',
 'genesis-inquiry','genesis-inquiry-study']){
 require('../src/'+name)
}
const cohort=GenesisSelection.origins();
const run=options=>GenesisInquiry.run(cohort,{...GenesisIdea.defaults,rounds:14,interaction:1,plasticity:.55,...options});
const world=run();
const encounters=w=>w.log.filter(r=>r.decision?.inquiry);

test('directed interactions involve only distinct readable editions from the previous surface',()=>{
 let contested=0;
 for(const {t,cell,decision:d} of world.log)if(d){
  const q=d.inquiry;
  assert.equal(!!q,!!d.idea);
  if(!q)continue;
  const expected=[cell,...GenesisEcosystem.neighbors(cell)]
   .map(i=>world.marks[world.archive[t-1][i]-1])
   .filter(m=>m?.idea&&m.t<t&&t-m.t<=world.settings.duration).map(m=>m.id);
  assert.deepEqual(q.ids,expected);
  assert.equal(q.code,d.idea.code);
  assert.ok(Number.isInteger(q.plain)&&q.plain>=0&&q.plain<=255);
  for(const [values,size] of [[q.lens,16],[q.echo,4],[q.plainEcho,4]]){
   assert.equal(values.length,size);
   assert.ok(values.every(Number.isFinite))
  }
  const pairs=new Set(q.edges.map(e=>e.from+':'+e.to));
  assert.equal(q.edges.length,expected.length*(expected.length-1));
  for(const i of expected)for(const j of expected)if(i!==j)assert.ok(pairs.has(i+':'+j));
  if(expected.length>1)contested++
 }
 assert.ok(contested>0)
});

test('turning off interactions recovers the previous idea experiment including host choices and storage',()=>{
 const options={...GenesisIdea.defaults,rounds:9,duration:4,bitFlip:.125};
 const prior=GenesisIdea.run(cohort,options),w=run({...options,interaction:0});
 const choices=v=>v.log.map(({id,t,decision:d,action})=>[id,t,d?.winner,d?.field,action]);
 const editions=v=>v.marks.map(({id,t,cell,author,ink,idea})=>[id,t,cell,author,ink,idea]);
 assert.deepEqual(w.frames,prior.frames);
 assert.deepEqual(w.archive,prior.archive);
 assert.deepEqual(choices(w),choices(prior));
 assert.deepEqual(editions(w),editions(prior));
 for(const {decision:{inquiry:q}} of encounters(w)){
  assert.equal(q.code,q.plain);
  assert.deepEqual(q.echo,q.plainEcho)
 }
});

test('freezing plasticity keeps every host matrix neutral while still admitting competing inputs',()=>{
 const fixed=encounters(run({rounds:10,plasticity:0}));
 assert.ok(fixed.some(r=>r.decision.inquiry.edges.length));
 for(const r of fixed)assert.ok(r.decision.inquiry.lens.every(v=>v===0));
 assert.ok(encounters(world).some(r=>r.decision.inquiry.lens.some(v=>v!==0)))
});

test('future rounds cannot alter earlier matrices, receptions or records',()=>{
 const rounds=8,short=run({rounds});
 for(const key of ['marks','log'])assert.deepEqual(short[key],world[key].filter(x=>x.t<=rounds));
 for(const key of ['frames','archive'])assert.deepEqual(short[key],world[key].slice(0,rounds+1))
});

test('relations neither change the request budget nor create material or power',()=>{
 const total=v=>v.reduce((s,x)=>s+x,0);
 for(const r of world.log)assert.equal(total(r.raw),total(r.action));
 for(const f of world.frames){
  assert.equal(f.free+f.buried+f.bound,world.total);
  assert.equal(f.power,f.used+f.dissipated)
 }
});

test('interaction and plasticity have separate finite ranges with inclusive endpoints',()=>{
 assert.doesNotThrow(()=>run({rounds:2,interaction:2,plasticity:1}));
 for(const [key,max] of [['interaction',2],['plasticity',1]]){
  for(const value of [-.01,max+.01,NaN,Infinity])assert.throws(()=>run({rounds:1,[key]:value}),RangeError)
 }
});

test('observer replays hold candidates fixed and only use each reader’s own earlier matrix',()=>{
 const Q=GenesisInquiry,last=new Map();
 for(const {id,t,decision:d} of encounters(world)){
  const q=d.inquiry,edges=q.edges.map((_,k)=>k);
  assert.equal(Q.replay(q).code,q.code);
  assert.equal(Q.replay(q,edges).code,q.plain);
  assert.equal(Q.replay(q,[],'old').code,q.prior);
  assert.equal(Q.replay(q,[],'reset').code,q.fixed);
  if(q.last){
   const m=world.marks[q.last-1];
   assert.ok(m.t<t);
   assert.equal(m.author,id);
   if(last.get(id)?.written===m.id)assert.deepEqual(q.oldLens,last.get(id).inquiry.lens)
  }
  last.set(id,d)
 }
 const q=encounters(world)[0].decision.inquiry;
 assert.throws(()=>Q.replay(q,[-1]),RangeError);
 assert.throws(()=>Q.replay(q,[],'future'),RangeError);
 assert.throws(()=>Q.replay(q,[],'gain',q.edges.length),RangeError)
});

test('a pair can be necessary together yet not require the signal to pass through its middle',()=>{
 const Q=GenesisInquiry,w=run({rounds:41}),p=Q.inspect(w);
 assert.ok(p.chains.length>p.mediated.length&&p.mediated.length>0);
 for(const {q,path:{a,b,clamp}} of p.chains){
  const cut=q.edges.map((_,i)=>i).filter(i=>i!==a&&i!==b);
  assert.equal(q.edges[a].to,q.edges[b].from);
  assert.equal(Q.replay(q,cut).code,q.code);
  assert.notEqual(q.plain,q.code);
  for(const k of [a,b]){
   assert.notEqual(Q.replay(q,[k]).code,q.code);
   assert.notEqual(Q.replay(q,[...cut,k]).code,q.code)
  }
  assert.equal(Q.replay(q,cut,'gain',b).code,clamp)
 }
 const e=p.mediated[0],{a,b,clamp}=e.path;
 assert.deepEqual([e.t,e.id,e.q.code,clamp],[41,494,0x91,0x9b]);
 const disabled=e.q.edges.map((_,i)=>i).filter(i=>i!==a&&i!==b);
 const result=Q.fork(cohort,w,e,disabled,'gain',0,b);
 assert.equal(result.code,clamp);
 assert.equal(result.steps[0].code,true);
 assert.equal(result.steps[0].lens,false);
 assert.throws(()=>Q.fork(cohort,w,e,disabled,'gain',-1),RangeError)
});

test('a one-time rollback and a link removal agree with the exact rematches',()=>{
 const Q=GenesisInquiry,p=Q.inspect(world);
 for(const [e,field] of [[p.ruled[0],'old'],[p.shifts[0],'gain']]){
  const disabled=field==='old'?[]:e.q.edges.map((_,k)=>k);
  const b=Q.fork(cohort,world,e,disabled,field,2);
  assert.equal(b.code,field==='old'?e.q.prior:e.q.plain);
  assert.equal(b.winner,field==='old'?e.q.previous:e.q.without);
  assert.equal(b.steps[0].lens,false);
  assert.ok(b.steps.length<=3)
 }
});
