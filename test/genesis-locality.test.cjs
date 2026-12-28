'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-reflex');
require('../src/genesis-persist');
require('../src/genesis-past');
require('../src/genesis-now');
require('../src/genesis-locality');
const L=globalThis.GenesisLocality;
const masks=Array.from({length:32},(_,i)=>i);
const wires=Array.from({length:2048},(_,i)=>i).filter(w=>!(w&~1291));

// Use the previous experiment's path tables. Independently enumerate
// all ordered assignments, including empty sets and relabelled copies.
function oracle(n){
 const base=GenesisNow.create(n),read=masks.map(k=>base.detail(k).read);
 const support=[];
 for(const w of wires)support[w]=base.cores.reduce((m,_,i)=>m|(base.paths(i,w).length?1<<i:0),0);
 function pair(a,b){
  const pairs=[];
  for(const x of masks)for(const y of masks){
   if(x===support[read[y]&a]&&y===support[read[x]&b])pairs.push([x,y])
  }
  const xs=masks.filter(x=>pairs.some(p=>x===p[0])),ys=masks.filter(y=>pairs.some(p=>y===p[1]));
  return {pairs,replay:xs.flatMap(x=>ys.map(y=>[x,y]))}
 }
 function trio(w){
  const frozen=[],live=[],accept=Array.from({length:32},()=>new Uint8Array(32));
  for(const [x,y] of pair(w,w).pairs)accept[x][y]=1;
  const input=read.map(a=>read.map(b=>support[(a|b)&w]));
  for(let x=0;x<32;x++)for(let y=0;y<32;y++)for(let z=0;z<32;z++){
   if(accept[x][y]&&accept[y][z]&&accept[z][x])frozen.push([x,y,z]);
   if(input[y][z]===x&&input[x][z]===y&&input[x][y]===z)live.push([x,y,z])
  }
  return {frozen,live}
 }
 return {pair,trio}
}

test('independent pair, replay and triangle enumeration across all 480 symmetric settings',()=>{
 assert.equal(wires.length,32);
 for(let n=4;n<=32;n+=2){
  const m=L.create(n),ref=oracle(n);
  for(const w of wires){
   const {pairs,replay}=m.pair(w),{frozen,live}=m.trio(w);
   assert.deepEqual({pairs,replay},ref.pair(w,w),'pair '+n+'/'+w);
   assert.deepEqual({frozen,live},ref.trio(w),'trio '+n+'/'+w)
  }
 }
});

test('the two default readings disagree, while independent replay allows agreement',()=>{
 const m=L.create(),p=m.pair(),t=m.trio();
 assert.deepEqual(p.pairs,[[3,4],[4,3]]);
 assert.deepEqual(p.replay,[[3,3],[3,4],[4,3],[4,4]]);
 assert.deepEqual(t.frozen,[]);
 assert.deepEqual(t.live,[[4,28,28],[28,4,28],[28,28,4]]);
 assert.deepEqual(m.pair(266).pairs,[[3,4],[4,3],[31,31]]);
 assert.deepEqual(m.pair(0).pairs,[[31,31]]);
 assert.deepEqual(m.pair(258,0).pairs,[[4,31]]);
 assert.deepEqual(m.pair(0,258).pairs,[[31,4]]);
 assert.deepEqual(m.pair().pairs,p.pairs)
});

test('asymmetric channel cuts exchange the two columns under reflection',()=>{
 const mirror=rows=>rows.map(([x,y])=>[y,x]).sort(([x,y],[u,v])=>x-u||y-v);
 const m=L.create(14),ref=oracle(14);
 for(const a of wires)for(const b of [0,2,256,258,266,1291]){
  const {pairs,replay}=m.pair(a,b),back=m.pair(b,a);
  assert.deepEqual({pairs,replay},ref.pair(a,b));
  assert.deepEqual(mirror(pairs),back.pairs);
  assert.deepEqual(mirror(replay),back.replay)
 }
});

test('invalid lengths and either invalid port mask are rejected',()=>{
 for(const n of [0,2,5,34,13.5,NaN])assert.throws(()=>L.create(n),RangeError);
 const m=L.create();
 for(const w of [-1,4,1292,2048,1.5,NaN]){
  assert.throws(()=>m.pair(w,258),RangeError);
  assert.throws(()=>m.pair(258,w),RangeError);
  assert.throws(()=>m.trio(w),RangeError)
 }
});

test('equal starts oscillate synchronously but the two update orders select opposite records',()=>{
 const m=L.create(),s=m.pair();
 assert.deepEqual(s.together,{walk:[[31,31],[4,4],[3,3]],start:1,period:2});
 assert.deepEqual(s.leftFirst.walk,[[31,31],[4,3]]);
 assert.deepEqual(s.rightFirst.walk,[[31,31],[3,4]]);
 assert.deepEqual(s.pairs.map(([x,y])=>[m.mark[x],m.mark[y]]),[['0','1'],['1','0']]);
 assert.deepEqual(m.pair(266).pairs,[[3,4],[4,3],[31,31]]);
 assert.deepEqual(m.pair(0,0).pairs,[[31,31]]);
 assert.equal(m.pair(266).opposed,false)
});

test('the sweep does not treat an inconsistent link as forced disagreement',()=>{
 const rows=L.survey();
 assert.equal(new Set(rows.map(r=>r.n+'/'+r.w)).size,480);
 assert.deepEqual(['linked','unequal','disjoint','opposed'].map(k=>rows.filter(s=>s[k]).length),[97,45,7,1]);
 assert.deepEqual(rows.filter(r=>r.opposed).map(r=>[r.n,r.w]),[[14,258]]);
 assert.equal(rows.filter(s=>!s.pairs.length).length,6);
 assert.ok(rows.every(r=>r.pairs.length||(!r.opposed&&!r.unequal&&!r.disjoint)))
});

test('all remaining rings re-expand into the exact unfiltered count with no self-read prerequisite',()=>{
 const g=L.silence(),p=GenesisPast.create(14),machine=GenesisPersist.create(11,3,172);
 assert.deepEqual([g.total,g.quiet,g.worlds.length,g.silent.length,g.full.length],[7338,2300,506,184,96]);
 const all=new Set(),silent=new Set();
 for(const {row,sites,period} of g.worlds){
  assert.ok(p.valid(row));
  assert.deepEqual(row.flatMap((x,i)=>machine.events(x).length?[i]:[]),sites);
  const rotations=new Set();
  for(let i=0;i<14;i++){
   const a=row.slice(i).concat(row.slice(0,i));
   rotations.add(a.join());
   for(const key of [a.join(),a.reverse().join()]){
    all.add(key);
    if(!sites.length)silent.add(key)
   }
  }
  assert.equal(rotations.size,period)
 }
 assert.equal(all.size,g.total);
 assert.equal(silent.size,g.quiet);
 assert.throws(()=>L.silence(15),RangeError)
});
