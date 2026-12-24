'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-relay',
 'genesis-loop','genesis-selection','genesis-ecosystem','genesis-habitat-events','genesis-habitat',
 'genesis-sense','genesis-sense-study','genesis-inner','genesis-inner-study','genesis-agency',
 'genesis-choice','genesis-choice-study','genesis-motive','genesis-motive-study','genesis-meta',
 'genesis-meta-study','genesis-subject','genesis-subject-study','genesis-other','genesis-other-study',
 'genesis-culture','genesis-culture-study','genesis-idea','genesis-idea-study',
 'genesis-inquiry','genesis-inquiry-study','genesis-unseen','genesis-unseen-study',
 'genesis-nested-field','genesis-nested']){
 require('../src/'+name)
}
const N=GenesisNested,cohort=GenesisSelection.origins();
const settings={seed:37,stock:48,rounds:12},barrier=.35;
const root=N.root(cohort,{...settings,barrier});

function audit(w,rounds){
 assert.equal(w.frames.length,rounds+1);
 const lives=new Map();
 for(const [t,f] of w.frames.entries()){
  assert.equal(f.t,t);
  assert.equal(f.free+f.buried+f.bound,w.total);
  assert.equal(f.used+f.dissipated,f.power);
  for(const x of [f.free,f.buried,f.bound,f.used,f.dissipated])assert.ok(x>=0);
  for(const a of f.agents){
   const life=lives.get(a.id);
   if(life)assert.equal(life.last,t-1);
   lives.set(a.id,{born:life?.born??t,last:t})
  }
 }
 let last=1;
 for(const e of w.events){
  assert.ok(e.t>=last&&e.t<=rounds);
  last=e.t;
  const author=w.frames[e.t].agents.find(a=>a.id===e.id);
  assert.ok(author);
  assert.equal(e.cell,author.cell);
  const life=lives.get(e.id);
  assert.equal(e.born,life.born);
  assert.ok(e.born<e.t);
  assert.equal(e.death,life.last===rounds?null:life.last+1);
  assert.ok(e.branch===0||e.branch===1);
  assert.ok(Number.isInteger(e.seed)&&e.seed>=1&&e.seed<=999);
  assert.ok(Number.isFinite(e.signal));
  for(const [v,n] of [[e.origin,8],[e.law,16],[e.baseLaw,16]]){
   assert.equal(v.length,n);
   assert.ok(Array.from(v).every(Number.isFinite))
  }
 }
}

test('each opening belongs to a local survivor and carries its own imagined law',()=>{
 audit(root,settings.rounds);
 assert.ok(root.events.length);
 const prior=GenesisUnseen.run(cohort,settings);
 let checked=0;
 for(const e of root.events){
  const mark=prior.marks[e.mark-1];
  assert.deepEqual([mark.author,mark.t,mark.cell],[e.id,e.t,e.cell]);
  const u=prior.log.find(r=>r.id===e.id&&r.t===e.t)?.decision?.unseen;
  if(!u)continue;
  const branch=u.worlds[e.branch];
  assert.deepEqual(e.origin,branch.origin);
  assert.deepEqual(e.law,branch.law);
  assert.deepEqual(e.baseLaw,u.baseLaw);
  checked++
 }
 assert.ok(checked>0)
});

test('closing every opening leaves parent resources, births and deaths unchanged',()=>{
 const sealed=N.root(cohort,{...settings,barrier:1});
 assert.deepEqual(sealed.events,[]);
 assert.deepEqual(sealed.frames,root.frames)
});

test('a detached event can run its child longer without revising any earlier state',()=>{
 const event=root.events[0],copy=structuredClone(event);
 const child=N.spawn(copy,{rounds:12});
 audit(child,12);
 assert.deepEqual(copy,event);
 const short=N.spawn(structuredClone(event),{rounds:6});
 assert.deepEqual(short.frames,child.frames.slice(0,7));
 // Death is retrospective. At round six a surviving author's fate is unknown.
 const prefix=child.events.filter(e=>e.t<=6).map(e=>({...e,death:e.death>6?null:e.death}));
 assert.deepEqual(short.events,prefix);
 const before=structuredClone(child.frames);
 copy.law.fill(0);
 copy.origin.fill(0);
 assert.deepEqual(child.frames,before);
 assert.notStrictEqual(child.frames[0].land,root.frames[0].land)
});

test('invalid settings cannot bypass the limits on world size and opening strength',()=>{
 for(const [key,min,max] of [['seed',1,999],['stock',0,96],['rounds',1,60],['barrier',0,1]]){
  const invalid=[min-1,max+1,NaN,Infinity];
  if(key!=='barrier')invalid.push(min+.5);
  for(const value of invalid){
   assert.throws(()=>N.root(cohort,{...settings,rounds:1,barrier,[key]:value}),RangeError)
  }
 }
 for(const rounds of [0,61,1.5,NaN])assert.throws(()=>N.spawn(structuredClone(root.events[0]),{rounds}),RangeError);
 audit(N.root(cohort,{seed:1,stock:0,rounds:1,barrier:0}),1);
 audit(N.root(cohort,{seed:999,stock:96,rounds:1,barrier:1}),1)
});

test('replay the first sibling split, then continue through a locally born writer',()=>{
 const tree=[];
 N.attach(tree,root);
 for(let i=0;i<4;i++){
  const slot=N.next(tree);
  const e=tree[slot.parent].world.events[slot.index];
  const w=N.spawn(structuredClone(e),{rounds:24});
  audit(w,24);
  assert.equal(w.frames[0].agents.length,Math.min(4,w.physical.viable));
  for(let t=1;t<w.frames.length;t++){
   assert.deepEqual(w.frames[t].state,GenesisNestedField.advance(w.frames[t-1].state,e.law))
  }
  N.attach(tree,w,slot);
  assert.throws(()=>N.attach(tree,w,slot),RangeError)
 }
 assert.deepEqual(tree.slice(1).map(v=>v.slot.parent),[0,1,1,3]);
 const w=tree[1].world,e=w.events[tree[3].slot.index];
 assert.deepEqual([e.id,e.born,e.t,e.death],[19,14,15,18]);
 assert.ok(e.parent&&e.g>0);
 assert.equal(tree[2].world.events.length,0);
 assert.equal(N.summarize(tree).local,1);
 assert.equal(N.summarize(tree).depth,3);
 assert.equal(N.summarize(tree).pending,tree.reduce((s,n)=>s+n.world.events.length,0)-4);
 const episode=structuredClone(e);
 for(const key of ['id','t','born','death','g','parent','cell','mark','branch','ink','signal'])delete episode[key];
 const longer=N.spawn(episode,{rounds:36});
 assert.ok(N.prefix(tree[3].world,longer));
 assert.equal(w.settings.rounds,24);
 longer.frames[10].land[0]++;
 assert.equal(N.prefix(tree[3].world,longer),false)
});

test('restoring only the base law changes the field and its local population',()=>{
 const e=root.events[0],a=N.spawn(e),b=N.spawn(e,{control:true});
 assert.deepEqual(a.settings,b.settings);
 assert.deepEqual(a.physical.frames[0],b.physical.frames[0]);
 assert.notDeepEqual(a.physical.frames.at(-1).light,b.physical.frames.at(-1).light);
 assert.notDeepEqual(a.frames.at(-1).agents,b.frames.at(-1).agents);
 const shut=N.spawn({...e,barrier:1});
 assert.deepEqual(shut.frames,a.frames);
 assert.equal(shut.events.length,0);
 assert.ok(a.events.length>0)
});

test('an empty world continues to redistribute its material without substitute life',()=>{
 const tree=[],w=N.spawn({seed:3,origin:Array(8).fill(1),law:Array(16).fill(1),stock:48,barrier:0},{rounds:5});
 audit(w,5);
 assert.equal(w.physical.viable,0);
 assert.ok(w.frames.every(f=>!f.agents.length));
 assert.notDeepEqual(w.frames[0].land,w.frames.at(-1).land);
 assert.equal(w.attempts,0);
 assert.equal(w.events.length,0);
 N.attach(tree,root);
 N.attach(tree,w,{parent:0,index:0});
 assert.equal(N.summarize(tree).empty,1);
 assert.deepEqual(N.next(tree),{parent:0,index:1})
});
