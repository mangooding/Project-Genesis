'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-relay']){
 require('../src/'+name)
}
const {pack,x,y,emit,land,source,detect,run}=GenesisRelay;
const sorted=values=>Array.from(values).sort((a,b)=>a-b);
const world=GenesisModel.create({seed:37}),history=[world.snapshot()];
while(history.length<=24)history.push(world.advance());
const candidates=GenesisTrace.scan(history).history[24].filter(n=>n.live&&n.area===71);
// The specimen straddles the top/bottom seam. The other 71-cell region is a control.
const specimen=candidates.find(n=>n.cells.some(i=>i<GenesisModel.width));
const input=source(specimen);

test('relay edges cancel in pairs, and reconstruction only needs the surviving edges',()=>{
 const a=pack(-3,5),b=pack(-2,5),edges=emit([a,b]);
 assert.deepEqual([x(a),y(a)],[-3,5]);
 assert.equal(emit([a]).length,0);
 assert.equal(edges.length,6);
 assert.ok(!edges.includes(2*a));
 assert.equal(emit([a,pack(-2,6)]).length,8);
 assert.deepEqual(sorted(land(edges)),sorted([a,b,pack(-4,5),pack(-1,5),
  pack(-3,4),pack(-2,4),pack(-3,6),pack(-2,6)]));
 assert.deepEqual(sorted(land([2*a,2*b])),[a,b+1]);
 assert.equal(land([2*a,2*a]).length,0)
});

test('a copy must be a disjoint, isolated translation of the full shape',()=>{
 const parent=[pack(0,0),pack(1,0),pack(2,0),pack(0,1)];
 const moved=parent.map(i=>pack(20+x(i),y(i)-30));
 assert.equal(detect(moved,parent).length,1);
 for(const wrong of [parent,parent.map(i=>i+1),[...moved,pack(23,-29)],
  parent.map(i=>pack(20-y(i),x(i))),parent.map(i=>pack(20+2*x(i),2*y(i)))]){
  assert.equal(detect(wrong,parent).length,0)
 }
});

test('free propagation reconstructs the seam-crossing specimen without rewriting its source',()=>{
 const original=specimen.cells.slice(),field=history[24].light.slice(),initial=input.slice();
 const {frames,hits}=run(input);
 assert.deepEqual(hits,[16,32,48,64]);
 assert.deepEqual(hits.map(t=>frames[t].copies.length),[4,4,16,4]);
 assert.equal(frames[64].edges.length,0);
 for(let t=0;t<64;t++)assert.deepEqual(sorted(land(frames[t].edges)),sorted(frames[t+1].sites));
 assert.deepEqual(input,initial);
 assert.deepEqual(frames[0].sites,initial);
 assert.deepEqual(source(specimen),input);
 assert.deepEqual(specimen.cells,original);
 assert.deepEqual(history[24].light,field);
 const other=candidates.find(n=>n!==specimen);
 assert.deepEqual(run(source(other)).hits,[])
});

test('each isolated successor can initiate the next reconstruction on its own',()=>{
 const {frames,hits}=run(input,{mode:'isolate'});
 assert.deepEqual(hits,[16,32,48,64]);
 let parent=input;
 for(const t of hits){
  const {copies,kept,edges}=frames[t];
  assert.equal(copies.length,4);
  const old=new Set(parent);
  for(const copy of copies){
   assert.equal(copy.length,input.length);
   const dx=x(copy[0])-x(input[0]),dy=y(copy[0])-y(input[0]);
   assert.ok(copy.every((p,j)=>!old.has(p)&&x(p)===x(input[j])+dx&&y(p)===y(input[j])+dy))
  }
  assert.deepEqual(kept,copies[0]);
  if(t<64){
   assert.deepEqual(sorted(edges),sorted(emit(kept)));
   assert.deepEqual(sorted(frames[t+1].sites),sorted(land(emit(kept))))
  }
  parent=kept
 }
});

test('cutting or scrambling pulses after the first hit breaks subsequent matches',()=>{
 const interrupt=17,options={interrupt,seed:37},base=run(input,options);
 for(const mode of ['cut','shuffle']){
  const trial=run(input,{...options,mode});
  assert.deepEqual(trial.hits,[16]);
  assert.deepEqual(trial.frames.slice(0,interrupt),base.frames.slice(0,interrupt));
  const f=trial.frames[interrupt];
  assert.deepEqual(f.sites,base.frames[interrupt].sites);
  assert.equal(f.sent,base.frames[interrupt].edges.length);
  assert.equal(f.edges.length,mode==='cut'?0:f.sent);
  assert.notDeepEqual(sorted(f.edges),sorted(base.frames[interrupt].edges));
  if(mode==='cut')assert.ok(trial.frames.slice(interrupt+1).every(g=>!g.sites.length))
 }
 const scatter=run(input,{mode:'scatter'});
 assert.equal(scatter.frames[0].sites.length,input.length);
 assert.equal(scatter.frames[0].edges.length,0);
 assert.deepEqual(scatter.hits,[])
});
