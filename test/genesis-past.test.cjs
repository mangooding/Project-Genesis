'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-reflex');
require('../src/genesis-persist');
require('../src/genesis-past');
const P=globalThis.GenesisPast;
const here=1359;

// Compute the 11 local outputs directly from the four neighbors.
function local(x){
 let result=0;
 for(let i=0;i<11;i++){
  let count=0;
  for(const d of [-3,-1,1,3])count+=x>>((i+d+11)%11)&1;
  const address=5*(x>>i&1)+count;
  result|=(172>>address&1)<<i
 }
 return result
}
const response=y=>local(y)^local(y^1);
const field=Array.from({length:2048},(_,u)=>response(local(local(u))));
const first=local(here),record=local(first),blocked=local(first^8);
const center={
 natural:field[here],
 wire:(field[here]&~8)|(response(record^4)&8),
 erase:response(record^4),
 cut:response(blocked),
 rescue:response((blocked&~4)|(record&4))
};

// Start two arms at the observation and meet at the antipode. Agreement
// of the two endpoints alone is insufficient: check its own equation.
function half(first,distance){
 const path=[here,first];
 for(let j=1;j<distance;j++)path.push(path[j-1]^field[path[j]]);
 return path
}
function expected(n,arm){
 const all=[],k=n/2;
 for(let a=0;a<2048;a++){
  const b=a^center[arm];
  if(a>b)continue;
  const left=half(a,k),right=half(b,k);
  if(left[k]!==right[k]||(left[k-1]^right[k-1])!==field[left[k]])continue;
  all.push(left.concat(right.slice(1,k).reverse()))
 }
 return all
}

test('each susceptibility field value comes from the same local rule 172',()=>{
 const m=P.create();
 assert.deepEqual(center,{natural:1280,wire:1288,erase:266,cut:266,rescue:1280});
 for(let u=0;u<2048;u++)assert.equal(m.field(u),field[u])
});

test('all even sizes and interventions match the independent two-arm construction',()=>{
 for(let n=4;n<=32;n+=2){
  const m=P.create(n);
  for(const arm of Object.keys(center)){
   const all=m.solve(arm);
   assert.deepEqual(all,expected(n,arm),n+' / '+arm);
   for(const row of all){
    assert.equal(m.valid(row,arm),true);
    assert.equal(m.valid([here,...row.slice(1).reverse()],arm),true);
    const broken=row.slice();
    broken[n/2]^=1;
    assert.equal(m.valid(broken,arm),false)
   }
  }
 }
});

test('changing the center constraint is different from filtering the old histories',()=>{
 const m=P.create(),all=m.solve(),pair=m.solve('natural',78),changed=m.solve('wire',78);
 assert.equal(all.length,34);
 assert.deepEqual(pair,all.filter(row=>row[8]===78));
 assert.deepEqual(pair.map(row=>[row[1],row[15]]),[[230,1510],[236,1516]]);
 assert.deepEqual(changed.map(row=>[row[1],row[15]]),[[699,1971]]);
 // Every noncentral equation already holds. Only testing the seam at
 // position zero can distinguish the modified ring from a natural one.
 assert.equal(m.valid(changed[0]),false);
 for(const row of pair)assert.equal(m.valid(row,'wire'),false);
 assert.deepEqual(m.solve('erase',78),[]);
 assert.deepEqual(m.solve('cut',78),[]);
 assert.deepEqual(m.solve('rescue',78),pair);
 assert.deepEqual(m.solve('natural',0),[]);
 assert.deepEqual(m.solve(),all)
});

test('out of range lengths, local states and boundary conditions are rejected',()=>{
 for(const n of [0,2,5,15.5,33,34,NaN])assert.throws(()=>P.create(n),RangeError);
 const m=P.create();
 for(const x of [-1,2048,0.5,NaN]){
  assert.throws(()=>m.field(x),RangeError);
  assert.throws(()=>m.solve('natural',x),RangeError)
 }
 assert.throws(()=>m.solve('unknown'),RangeError)
});

test('the two readings are the same static world seen from different positions',()=>{
 const m=P.create(),[a,b]=m.solve('natural',78);
 assert.deepEqual(b,a.slice(12).concat(a.slice(0,12)));
 assert.equal(m.key(a),m.key(b));
 assert.deepEqual(m.detail(1359),{core:1359,first:1202,second:965,record:1,response:1,out:1280});
 for(const v of [a,b]){
  const f=m.inspect(v),r=m.inspect([here,...v.slice(1).reverse()]);
  assert.deepEqual([f.plus,f.minus,f.tested,f.direction],[11,3,14,1]);
  assert.deepEqual([r.plus,r.minus,r.direction,r.match],[3,11,-1,f.match]);
  for(let k=0;k<16;k++)assert.ok(m.valid(v.slice(k).concat(v.slice(0,k))))
 }
 assert.equal(m.inspect(a).match,false);
 assert.equal(m.inspect(b).match,true);
 const w=m.inspect(m.solve('wire',78)[0],'wire');
 assert.equal(w.direction,0);
 assert.equal(w.match,null)
});

test('arrow scores leave out the target, preserve ties and keep rooted counts distinct from worlds',()=>{
 const m=P.create(),r=m.report();
 assert.deepEqual([r.paths.length,r.worlds,r.oriented,r.hits,r.early],[34,31,14,10,27]);
 assert.deepEqual(r.forced.map(x=>x.values.length),[1,68,13,66,13,66,15,68,8]);
 assert.equal(r.forced[1].on|r.forced[1].off,0);
 assert.equal(r.forced[2].on|r.forced[2].off,756);
 assert.deepEqual(m.census(),{n:16,total:68848,states:2040,cores:[807,1005,1359,1524,1671],observed:68});
 for(const v of r.paths){
  const info=m.inspect(v);
  if(info.direction===0)assert.equal(info.match,null);
  assert.ok(v.every((z,i)=>m.detail(z).out===(v[(i+1)%16]^v[(i+15)%16])))
 }
});
