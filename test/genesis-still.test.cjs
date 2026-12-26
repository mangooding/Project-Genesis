'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-reality');
require('../src/genesis-still');
const S=globalThis.GenesisStill;

test('all static worlds through seven positions retain empty cases, forks and view-equivalent histories',()=>{
 const data=S.study(),e=S.examples(data);
 assert.equal(data.worlds.length,1253);
 assert.deepEqual(data.totals.map(t=>t.chain),[0,0,0,0,0,2,23,258]);
 assert.deepEqual(data.totals[7],{n:7,all:1044,pair:930,chain:258,four:8,many:431,max:4});
 const sample=({key,centre})=>S.inspect(data.worlds[key].rows).views[centre];
 const v=sample(e.base);
 assert.equal(v.paths.length,4);
 assert.equal(v.stories.length,3);
 assert.equal(v.starts,3);
 const [a,b]=e.twins.map(sample),[x,y]=e.cut.map(sample);
 assert.equal(a.code,b.code);
 assert.deepEqual([a.ahead,b.ahead],[3,2]);
 assert.equal(x.blind,y.blind);
 assert.notEqual(x.code,y.code);
 assert.equal(x.past.length,0);
 assert.equal(x.falsePast.length,2);
 assert.equal(y.past.length,2);
 for(const group of [e.twins,e.cut]){
  const ordered=group.map(({key,centre})=>{
   const g=S.inspect(data.worlds[key].rows),blind=group===e.cut;
   const order=S.layout(g,centre,blind);
   return order.map(i=>[blind?0:g.views[centre].stubs[i],...order.map(j=>(g.rows[i]>>j)&1)])
  });
  assert.deepEqual(ordered[0],ordered[1])
 }
});
const sorted=xs=>[...xs].sort();

test('empty space has no history and equal neighborhoods do not order their centers',()=>{
 const empty=S.inspect([]);
 assert.deepEqual(empty.rows,[]);
 assert.deepEqual(empty.views,[]);
 assert.equal(empty.max,0);
 const {views,max}=S.inspect([6,5,3,0]);
 assert.equal(max,1);
 assert.deepEqual(views.map(v=>v.mask),[7,7,7,8]);
 for(const [i,v] of views.entries()){
  for(const key of ['past','parents','future'])assert.deepEqual(v[key],[]);
  assert.deepEqual(v.paths,[[i]])
 }
});

test('nested neighborhoods retain every saturated history, including shorter branches',()=>{
 // The first k centers form a clique. Each successive center sees one more outside vertex.
 for(const [rows,k,paths] of [
  [[6,13,27,6,4],3,[[0,1,2],[3,1,2],[4,2]]],
  [[14,29,59,119,14,12,8],4,[[0,1,2,3],[4,1,2,3],[5,2,3],[6,3]]]
 ]){
  const before=rows.slice(),{rows:out,views,max}=S.inspect(Object.freeze(rows));
  assert.deepEqual(out,before);
  assert.deepEqual(rows,before);
  assert.equal(max,k);
  assert.deepEqual(sorted(views[k-1].paths),sorted(paths))
 }
});

test('past and future follow strict set inclusion, parents remove all intermediate views',()=>{
 for(let n=1;n<=6;n++)for(const rows of GenesisReality.catalog(n,false)){
  const ids=rows.map((_,i)=>i),{views,max}=S.inspect(rows);
  const visible=ids.map(i=>ids.filter(j=>i===j||(rows[i]>>j&1)));
  const below=(i,j)=>visible[i].length<visible[j].length&&visible[i].every(x=>visible[j].includes(x));
  assert.equal(views.length,n);
  for(const i of ids){
   const v=views[i],past=ids.filter(j=>below(j,i));
   const parents=past.filter(j=>!past.some(k=>below(j,k)));
   assert.equal(v.mask,rows[i]|1<<i);
   assert.deepEqual(sorted(v.past),past);
   assert.deepEqual(sorted(v.future),ids.filter(j=>below(i,j)));
   assert.deepEqual(sorted(v.parents),parents);
   const paths=parents.length?parents.flatMap(j=>views[j].paths.map(p=>[...p,i])):[[i]];
   assert.deepEqual(sorted(v.paths),sorted(paths))
  }
  assert.equal(max,Math.max(...views.flatMap(v=>v.paths.map(p=>p.length))))
 }
});

test('renaming transports centers and chains while preserving both readings',()=>{
 const rows=[14,29,59,119,14,12,8],order=[5,2,4,1,0,6,3];
 const renamed=order.map(i=>order.reduce((m,j,k)=>m|((rows[i]>>j&1)<<k),0));
 const a=S.inspect(rows),b=S.inspect(renamed);
 assert.equal(a.max,b.max);
 for(const [i,j] of order.entries()){
  const v=a.views[j],w=b.views[i];
  for(const key of ['code','blind'])assert.equal(w[key],v[key]);
  for(const key of ['past','parents','future'])assert.deepEqual(sorted(w[key].map(x=>order[x])),sorted(v[key]));
  assert.deepEqual(sorted(w.paths.map(p=>p.map(x=>order[x]))),sorted(v.paths))
 }
});

test('a shared local reading can admit distinct continuations beyond the boundary',()=>{
 // Both roots see a triangle with one and two exits. Only the first shares an exit.
 const a=S.inspect([6,13,27,38,4,8]).views,b=S.inspect([6,13,51,34,4,12]).views;
 assert.equal(a[0].code,b[0].code);
 assert.equal(a[0].blind,b[0].blind);
 assert.deepEqual(a[2].paths.filter(p=>p[0]===0),[[0,1,2]]);
 assert.deepEqual(b[2].paths.filter(p=>p[0]===0),[[0,2]]);
 const c=S.inspect([6,5,59,4,4,4]).views;
 assert.equal(a[0].blind,c[0].blind);
 assert.notEqual(a[0].code,c[0].code)
});

// Independent oracle: try all orders of the visible neighbors, keeping the root fixed.
function reading(rows,root,blind){
 const ids=rows.map((_,i)=>i),neighbors=ids.filter(i=>rows[root]>>i&1);
 const outside=ids.filter(i=>i!==root&&!neighbors.includes(i));
 function encode(order,rest){
  if(rest.length)return rest.map(i=>encode([...order,i],rest.filter(j=>j!==i))).sort()[0];
  return JSON.stringify(order.map(i=>[
   order.map(j=>rows[i]>>j&1),blind?0:outside.filter(j=>rows[i]>>j&1).length
  ]))
 }
 return encode([root],neighbors)
}

test('each code identifies exactly one rooted local graph with its visible edge counts',()=>{
 for(const key of ['code','blind']){
  const forward=new Map(),reverse=new Map();
  for(let n=1;n<=6;n++)for(const rows of GenesisReality.catalog(n,false)){
   for(const [i,v] of S.inspect(rows).views.entries()){
    const expected=reading(rows,i,key==='blind');
    assert.equal(typeof v[key],'string');
    if(forward.has(expected))assert.equal(v[key],forward.get(expected));
    if(reverse.has(v[key]))assert.equal(expected,reverse.get(v[key]));
    forward.set(expected,v[key]);
    reverse.set(v[key],expected)
   }
  }
 }
});
