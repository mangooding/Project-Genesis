'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-reality');
require('../src/genesis-spark');
const S=globalThis.GenesisSpark;

// Enumerate actual walks, continuing even after an intermediate return.
function walks(rows,back){
 return rows.map((_,root)=>{
  const counts=Array(14).fill(0);
  function visit(prev,at,d){
   if(d>=2&&at===root)counts[d]++;
   if(d===13)return;
   for(let j=0;j<rows.length;j++){
    if((rows[at]&(1<<j))&&(back||j!==prev))visit(at,j,d+1)
   }
  }
  visit(-1,root,0);
  return counts
 })
}
const traces=result=>Array.from(result.traces,t=>Array.from(t));

test('empty and isolated worlds are valid, malformed adjacency is rejected',()=>{
 assert.deepEqual(traces(S.inspect([])),[]);
 assert.deepEqual(traces(S.inspect([0])),[Array(14).fill(0)]);
 for(const rows of [null,[1],[2,0],[2],[0,-1],[0,0.5],Array(9).fill(0)]){
  assert.throws(()=>S.inspect(rows))
 }
});

test('a new leaf can hear the triangle by returning on its first edge',()=>{
 const triangle=Object.freeze([6,5,3]),rows=S.leaf(triangle,1);
 assert.deepEqual(rows,[6,13,3,2]);
 const t=S.inspect(rows).traces[3];
 assert.equal(t[2],0);
 assert.equal(t[5],2);
 assert.equal(t[8],2);
 assert.equal(S.inspect(rows,true).traces[3][2],1)
});

for(const back of [false,true]){
 test(`walk counts and edge changes commute with relabeling (back=${back})`,()=>{
  const rows=Object.freeze([6,5,11,4,0]),order=[4,2,0,3,1];
  const renamed=order.map(i=>order.reduce((mask,j,k)=>mask|(((rows[i]>>j)&1)<<k),0));
  const before=walks(rows,back),after=walks([6,5,11,20,8],back);
  const first=before.map((t,i)=>t.findIndex((value,d)=>d>=2&&d<=12&&value!==after[i][d]));
  const permute=values=>order.map(i=>values[i]);
  const add=S.flip(rows,3,4,back),other=S.flip(renamed,order.indexOf(4),order.indexOf(3),back);
  assert.deepEqual(traces(S.inspect(rows,back)),before);
  assert.deepEqual(traces(add.before),before);
  assert.deepEqual(traces(add.after),after);
  assert.deepEqual(Array.from(add.first),first);
  assert.deepEqual(traces(other.before),permute(before));
  assert.deepEqual(traces(other.after),permute(after));
  assert.deepEqual(Array.from(other.first),permute(first));
  const remove=S.flip([6,5,11,20,8],4,3,back);
  assert.deepEqual(traces(remove.after),before);
  assert.deepEqual(Array.from(remove.first),first)
 })
}

test('closing a cycle at one end of a path reveals changes through step 12 only',()=>{
 const path=[2,5,10,20,40,80,160,64];
 const square=S.flip(path,0,3),triangle=S.flip(path,0,2);
 assert.deepEqual(Array.from(square.first),[4,4,4,4,6,8,10,12]);
 assert.deepEqual(Array.from(triangle.first),[3,3,3,5,7,9,11,-1]);
 assert.equal(triangle.after.traces[7][13],2)
});

// For K_n the adjacency eigenvalues are n-1 once and -1 with multiplicity n-1.
function completeTrace(n){
 return Array.from({length:14},(_,d)=>d<2?0:((n-1)**d+(n-1)*(-1)**d)/n)
}

test('dense eight-point counts retain integers larger than 32 bits',()=>{
 const rows=Array.from({length:8},(_,i)=>255^(1<<i));
 assert.deepEqual(traces(S.inspect(rows,true)),rows.map(()=>completeTrace(8)))
});

function prediction({worlds,roots,next}){
 return {worlds,roots,next}
}

test('blind counts distinguish whole worlds from root orbits and ignore the future',()=>{
 const catalog=S.catalog(),silent=Array(14).fill(0);
 assert.equal(catalog.length,1253);
 // Burnside counts with one fixed point, by size 1..7: 1,2,6,20,90,544,5096.
 // At step 3, every edge among the neighbors gives two oriented triangles.
 const all={worlds:1252,roots:5759,next:Array.from({length:16},(_,i)=>2*i)};
 const baseline=S.blind(catalog,silent,2);
 assert.deepEqual(prediction(baseline),all);
 const clique=completeTrace(7);
 clique[2]=0;
 assert.deepEqual(S.blind(catalog,clique,2),baseline);
 assert.deepEqual(prediction(S.blind(catalog,clique,3)),{worlds:1,roots:1,next:[120]})
});

test('two untouched positions register the same deletion at different lengths',()=>{
 const input=[30,17,9,5,3],f=S.flip(input,0,1);
 assert.deepEqual(f.before.traces[2],f.before.traces[4]);
 assert.equal(f.first[2],5);
 assert.equal(f.first[4],3);
 assert.ok(f.pairs.some(p=>p.a===2&&p.b===4&&p.start===5&&p.split===3));
 for(const v of [2,4]){
  const d=f.first[v],p=S.path(input,v,d,false,[0,1]);
  assert.equal(p.length,d+1);
  assert.equal(p[0],v);assert.equal(p[d],v);
  for(let i=1;i<=d;i++){
   assert.ok(input[p[i-1]]>>p[i]&1);
   if(i>=2)assert.notEqual(p[i],p[i-2]);
  }
  assert.ok(p.some((x,i)=>i&&Math.min(x,p[i-1])===0&&Math.max(x,p[i-1])===1));
  assert.equal(S.path(f.after.rows,v,d,false,[0,1]),null);
 }
});

test('a unique prediction need not identify its source, and the size cap matters',()=>{
 const worlds=S.catalog(),t=S.inspect([30,17,9,5,3]).traces[4];
 assert.deepEqual(prediction(S.blind(worlds,t.slice(0,9),8)),{worlds:15,roots:27,next:[14]});
 assert.equal(t[9],14);
 const book=[126,125,3,3,3,3,3],q=S.inspect(book).traces[2];
 assert.deepEqual(prediction(S.blind(worlds,q.slice(0,7),6)),{worlds:1,roots:1,next:[96]});
 assert.deepEqual(S.inspect(S.leaf(book,2)).traces[2],q);
 const census=S.census(worlds,8);
 assert.equal(census.slice(0,7).reduce((a,r)=>a+r.unique,0),0);
 assert.deepEqual(['total','signal','apart','unique'].map(k=>census.reduce((s,r)=>s+r[k],0)),[1253,1173,795,655]);
});

test('with reversals, an isolated root can accompany any world of size zero to six',()=>{
 const catalog=S.catalog(true),clique=completeTrace(7);
 assert.equal(catalog.length,1253);
 assert.deepEqual(prediction(S.blind(catalog,Array(14).fill(0),12)),{worlds:209,roots:209,next:[0]});
 const next=clique[13];
 clique[13]=0;
 assert.deepEqual(prediction(S.blind(catalog,clique,12)),{worlds:1,roots:1,next:[next]});
 assert.deepEqual(prediction(S.blind(catalog,completeTrace(8),2)),{worlds:0,roots:0,next:[]})
});
