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
 'genesis-nested-field','genesis-nested','genesis-causal-study','genesis-causal','genesis-causal-spectrum',
 'genesis-lawbirth','genesis-lawbirth-study']){
 require('../src/'+name)
}
const L=GenesisLawbirth,W=72,H=48;
const settings={seed:37,steps:64,layout:'spread',geometry:'cross',source:'noise'};
const world=L.run(settings);

test('the changing graph determines the first repeat and the lookup depth for every input',()=>{
 const w=L.run({mode:'orbit'});
 const depths=[];
 for(const f of w.frames.slice(0,-1)){
  const next=received(f.field,f.book,w.settings.geometry);
  const outputs=f.book.map((_,i)=>{
   let n=i;
   const path=[];
   while(!path.includes(n)){path.push(n);n=f.book[n]}
   assert.deepEqual(L.orbit(f.book,i),{path,repeat:n});
   if(i===6&&f.field.includes(6))depths.push(path.length);
   return n
  });
  for(let k=0;k<next.length;k++)next[k]^=f.field[k]^outputs[f.field[k]];
  assert.deepEqual(next,w.frames[f.t+1].field)
 }
 assert.equal(depths.length,64);
 assert.deepEqual([Math.min(...depths),Math.max(...depths)],[1,13]);
 const p=L.inspect(w),chain=p.chains.find(c=>c.edits[0].type==='create');
 assert.deepEqual(chain.edits.map(e=>e.index),[6,12,0]);
 const fork=L.replay(w,{block:{t:1,index:6}});
 assert.deepEqual([fork.frames[2].book[12],fork.frames[3].book[0]],chain.alternate.slice(1));
 assert.equal(L.difference(w.frames[4].field,fork.frames[4].field),3141)
});

test('recursion candidates come from discovery samples without leaking held-out outcomes',()=>{
 const s=GenesisLawbirthStudy.survey({mode:'orbit'});
 assert.equal(s.rules.length,3);
 for(const r of s.rules){
  assert.ok(r.groups[0].train.held>=2);
  assert.equal(r.groups[0].blind.used,4);
  assert.equal(r.groups[0].blind.held,0)
 }
 assert.equal(s.groups.flatMap(g=>[g.train,g.blind]).reduce((n,x)=>n+x.active,0),32)
});

test('second lookup and the four incoming bits jointly determine every site',()=>{
 const w=L.run({...settings,mode:'echo',mobile:true,steps:12});
 let moved=0;
 for(const [i,f] of w.frames.slice(0,-1).entries()){
  const next=w.frames[i+1],a=received(f.field,f.book,'cross');
  for(let k=0;k<a.length;k++)a[k]^=f.field[k]^f.book[f.book[f.field[k]]];
  assert.deepEqual(a,next.field);
  assert.deepEqual(next.book,next.slots.map(j=>a[j]));
  assert.equal(new Set(next.slots).size,16);
  if(next.slots[0]!==f.slots[0])moved++;
  for(let r=0;r<16;r++){
   const x=f.field[next.slots[r]];
   const incoming=L.sources(w,i+1,r).reduce((v,s,d)=>v+(s.bit<<d),0);
   assert.equal(incoming^x^f.book[f.book[x]],next.book[r])
  }
 }
 assert.ok(moved>0);
 assert.throws(()=>L.run({mode:'custom'}),RangeError);
 assert.throws(()=>L.run({mobile:1}),RangeError)
});

test('an executed edit changes a second edit which changes a third and ordinary sites',()=>{
 const w=L.run({mode:'echo'}),p=L.inspect(w);
 assert.deepEqual(p.counts,{create:43,change:854,remove:42});
 assert.equal(p.events.length,p.counts.create+p.counts.change+p.counts.remove);
 const {edits,alternate,outside}=p.chains[0];
 assert.deepEqual(edits.map(e=>[e.t,e.index]),[[1,0],[2,7],[3,3]]);
 assert.deepEqual(alternate,[5,8,4]);
 // Reconstruct each leg independently from the base field. A path
 // intervention holds every other simultaneous site and lookup fixed.
 for(const [k,e] of edits.entries()){
  const f=w.frames[e.t],book=f.book.slice();
  book[e.index]=alternate[k];
  const next=received(f.field,book,'cross');
  for(let j=0;j<next.length;j++)next[j]^=f.field[j]^book[book[f.field[j]]];
  const target=edits[k+1];
  if(target){
   assert.equal(next[w.slots[target.index]],alternate[k+1]);
   assert.notEqual(target.value,alternate[k+1])
  }else{
   const normal=w.frames[e.t+1].field;
   assert.equal(outside,next.filter((v,j)=>!w.slots.includes(j)&&v!==normal[j]).length);
   assert.ok(outside>0)
  }
 }
 const cut=L.replay(w,{block:{t:1,index:0}});
 assert.deepEqual(cut.frames.slice(0,2),w.frames.slice(0,2));
 assert.equal(L.difference(w.frames[4].field,cut.frames[4].field),2980);
 assert.equal(L.inspect(L.run({source:'empty',mode:'echo'})).chains.length,0)
});

test('the two quiet rows persist into a separate continuation with different responses to a cut',()=>{
 const T=GenesisLawbirthStudy,a=T.survey({mode:'echo'});
 assert.deepEqual(a.cases.map(c=>[c.settings.seed,c.property,c.subset]),[[40,'quiet','train'],[44,'quiet','blind']]);
 const [x,y]=a.cases.map(v=>T.follow(v));
 assert.deepEqual([x.since,y.since,x.until,y.until],[49,28,128,128]);
 for(const r of [x,y]){
  assert.equal(r.block.index,0);
  assert.equal(r.delta[r.since],0);
  assert.ok(r.delta[r.since+1]>0);
  assert.ok(r.base.slice(r.since).every(f=>f.book[0]===0));
  assert.ok(r.base.slice(r.since+1).some(f=>f.edits>0))
 }
 assert.deepEqual([x.other[128].book[0],y.other[128].book[0]],[0,8]);
 assert.throws(()=>T.follow({...a.cases[0],property:'opposite'}),RangeError)
});

test('B3 uses its own physical field and can be replayed without reconstructing the parent',()=>{
 const w=L.run({source:'b3',mode:'echo',steps:6});
 assert.notDeepEqual(w.frames[0].field,world.frames[0].field);
 assert.deepEqual(L.replay(w,{}),w)
});
const read=(field,slots)=>Array.from(slots,i=>field[i]);

// Reconstruct a target from its four incoming bits, including wrapped edges
// and the sixteen sites that currently supply the effective table.
function received(field,book,geometry){
 const next=new Uint8Array(W*H);
 const at=(x,y)=>book[field[(y+H)%H*W+(x+W)%W]];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  next[y*W+x]=geometry==='cross'?
   (at(x-1,y)&1)|(at(x,y-1)&2)|(at(x+1,y)&4)|(at(x,y+1)&8):
   (at(x-1,y-1)&1)|(at(x+1,y-1)&2)|(at(x+1,y+1)&4)|(at(x-1,y+1)&8)
 }
 return next
}

test('each geometry reads its own changing physical sites and routes bits synchronously',()=>{
 const diagonal=L.run({...settings,layout:'cluster',geometry:'diagonal',steps:8});
 assert.deepEqual(diagonal.frames[0].field,world.frames[0].field);
 assert.notDeepEqual(diagonal.slots,world.slots);
 for(const {settings:o,frames,slots} of [world,diagonal]){
  assert.equal(slots.length,16);
  assert.equal(new Set(slots).size,16);
  assert.ok(slots.every(i=>Number.isInteger(i)&&i>=0&&i<W*H));
  assert.equal(frames.length,o.steps+1);
  for(const [t,{field,book}] of frames.entries()){
   assert.equal(frames[t].t,t);
   assert.ok(field instanceof Uint8Array&&field.length===W*H);
   assert.ok(field.every(v=>v<16));
   assert.deepEqual([...book],read(field,slots));
   if(t<o.steps)assert.deepEqual(received(field,book,o.geometry),frames[t+1].field)
  }
  assert.ok(frames.some(f=>f.book.some((v,i)=>v!==frames[0].book[i])))
 }
});

test('extending a run preserves earlier fields and an empty start receives no outside words',()=>{
 const short=L.run({...settings,steps:7});
 assert.deepEqual(short.slots,world.slots);
 assert.deepEqual(short.frames,world.frames.slice(0,8));
 const empty=L.run({...settings,seed:999,source:'empty',steps:128});
 assert.equal(empty.frames.length,129);
 for(const f of empty.frames){
  assert.ok(f.field.every(v=>v===0));
  assert.ok(f.book.every(v=>v===0))
 }
});

test('freezing the lookup changes later propagation without pinning the physical sites',()=>{
 const {frames,slots}=L.run({...settings,steps:8},{freeze:true});
 assert.deepEqual(frames[0].field,world.frames[0].field);
 assert.deepEqual(frames[1].field,world.frames[1].field);
 const initial=world.frames[0].book;
 for(const [t,f] of frames.entries()){
  assert.deepEqual([...f.book],[...initial]);
  if(t)assert.deepEqual(f.field,received(frames[t-1].field,initial,settings.geometry))
 }
 assert.ok(frames.some(f=>read(f.field,slots).some((v,i)=>v!==initial[i])));
 assert.ok(frames.some((f,t)=>f.field.some((v,i)=>v!==world.frames[t].field[i])))
});

test('a one-step block reverts only the specified lookup and then reads the changed world',()=>{
 const {frames}=world;
 const t=frames.findIndex((f,t)=>t>0&&t<settings.steps-1&&
  f.book.some((v,i)=>v!==frames[t-1].book[i]&&f.field.includes(i)));
 assert.ok(t>0);
 const book=[...frames[t].book];
 const index=book.findIndex((v,i)=>v!==frames[t-1].book[i]&&frames[t].field.includes(i));
 book[index]=frames[t-1].book[index];
 const cut=L.run({...settings,steps:t+2},{block:{t,index}});
 for(let k=0;k<=t;k++)assert.deepEqual(cut.frames[k].field,frames[k].field);
 const next=cut.frames[t+1];
 assert.deepEqual(next.field,received(frames[t].field,book,settings.geometry));
 assert.ok(next.field.some((v,i)=>v!==frames[t+1].field[i]));
 assert.deepEqual([...next.book],read(next.field,cut.slots));
 assert.deepEqual(cut.frames[t+2].field,received(next.field,next.book,settings.geometry))
});

test('only valid words, times, initial sources and bounded settings are admitted',()=>{
 const options={...settings,seed:1,steps:1,source:'b3'};
 assert.equal(L.run(options).frames.length,2);
 for(const [key,values] of Object.entries({
  seed:[0,1000,1.5],steps:[0,129,NaN],source:['foreign'],layout:['random'],geometry:['line']
 })){
  for(const value of values)assert.throws(()=>L.run({...settings,[key]:value}),RangeError)
 }
 for(const [t,index] of [[0,0],[3,0],[1.5,0],[1,-1],[1,16],[1,.5]]){
  assert.throws(()=>L.run({...settings,steps:3},{block:{t,index}}),RangeError)
 }
});
