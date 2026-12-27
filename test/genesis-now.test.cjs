'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-reflex');
require('../src/genesis-persist');
require('../src/genesis-past');
require('../src/genesis-now');
const N=globalThis.GenesisNow;

// Compute T from the local rule and test the five probe conditions
// independently of the production probe, tables and path solver.
const states=Array.from({length:2048},(_,i)=>i);
const T=states.map(s=>{
 let y=0;
 for(let i=0;i<11;i++){
  let k=5*(s>>i&1);
  for(const d of [-3,-1,1,3])k+=s>>((i+11+d)%11)&1;
  y|=(172>>k&1)<<i
 }
 return y
});
const record=s=>T[T[s]],response=s=>T[s]^T[s^1],R=states.map(s=>response(record(s)));
const reads=s=>response(s)&8;
const cores=states.filter(s=>{
 const z=s^16,x=T[s],y=T[x],u=record(z),blocked=T[x^8];
 return reads(s)&&!reads(z)&&!((x^T[z])&12)&&
  ((y^u)&4)&&!((y^record(s^1))&4)&&!((u^record(z^1))&4)&&
  ((x^s)&8)&&((y^x)&4)&&((blocked^y)&4)&&
  reads(y)!==reads(y^4)&&reads(y)!==reads(blocked)&&reads(y)===reads(blocked^4)
});
const masks=Array.from({length:32},(_,k)=>k);
const wires=states.filter(q=>!(q&~1291));
const join=masks.map(k=>cores.reduce((v,s,i)=>k>>i&1?v|R[s]:v,0));
const read=join.map(record);

// Join two half-paths at the antipode. Each terminal pair fixes the
// entire arm going back to the core, so the required partner is unique.
function arms(n,s){
 const paths=new Map(wires.map(q=>[q,[]])),pairs=new Map();
 for(const a of states){
  const v=[s,a];
  for(let j=1;j<n/2;j++)v.push(v[j-1]^R[v[j]]);
  pairs.set(v.at(-1)*2048+v.at(-2),v)
 }
 for(const v of pairs.values()){
  const end=v.at(-1),w=pairs.get(end*2048+(v.at(-2)^R[end]));
  if(!w||v[1]>w[1])continue;
  const q=R[s]^v[1]^w[1];
  paths.get(q).push(v.concat(w.slice(1,-1).reverse()))
 }
 return paths
}
function expected(support,mask,mute){
 const next=masks.map(k=>support.get(read[k&~mute]&mask));
 const roots=masks.filter(k=>next[k]===k),walk=[];
 let k=support.get(0);
 while(!walk.includes(k)){walk.push(k);k=next[k]}
 const start=walk.indexOf(k);
 return {roots,walk,start,period:walk.length-start}
}

test('the five cores share one probe and all 32 joined inputs use ordinary rule 172 twice',()=>{
 const m=N.create();
 assert.deepEqual(cores,[807,1005,1359,1524,1671]);
 assert.deepEqual(m.cores,cores);
 for(const k of masks){
  const d=m.detail(k);
  assert.equal(d.joined,join[k]);
  assert.equal(d.read,read[k])
 }
 assert.deepEqual([read[0],read[2],read[4],read[6]],[0,2036,707,360]);
 assert.equal(read[2]&read[4]&~read[6],640);
 assert.equal(read[6]&~(read[2]|read[4]),8);
 assert.equal(read[6],read[16])
});

test('all sizes agree with half-path matching, including feedback and muted senders',()=>{
 for(let n=4;n<=32;n+=2){
  const m=N.create(n),all=cores.map(s=>arms(n,s)),support=new Map();
  for(const q of wires){
   let present=0;
   all.forEach((paths,i)=>{
    const rows=paths.get(q);
    assert.deepEqual(m.paths(i,q),rows,'n='+n+', core='+i+', feedback='+q);
    if(rows.length)present|=1<<i
   });
   support.set(q,present);
   assert.equal(m.support(q),present)
  }
  for(const mask of wires)for(const mute of [0,1,2,4,8,16,31]){
   const {roots,walk,start,period}=m.solve(mask,mute);
   assert.deepEqual({roots,walk,start,period},expected(support,mask,mute),'n='+n+', wires='+mask+', mute='+mute)
  }
 }
});

test('a unique allowed set need not be reached by feedback iteration',()=>{
 const m=N.create();
 assert.deepEqual(m.solve(1025).roots,[1,6]);
 for(const mute of [2,4])assert.deepEqual(m.solve(1025,mute).roots,[1]);
 assert.deepEqual(m.solve(256).roots,[2]);
 const s=m.solve();
 assert.deepEqual(s.roots,[1]);
 assert.deepEqual(s.walk,[6,5,20]);
 assert.equal(s.start,1);
 assert.equal(s.period,2);
 assert.deepEqual(N.create(12).solve().roots,[16]);
 assert.deepEqual(N.create(16).solve().roots,[14])
});

test('invalid sizes, subsets, indices and wires outside the five ports are rejected',()=>{
 const m=N.create();
 for(const n of [2,5,34,6.5,NaN])assert.throws(()=>N.create(n),RangeError);
 for(const i of [-1,5,2.5,NaN])assert.throws(()=>m.paths(i,0),RangeError);
 for(const k of [-1,32,1.5,NaN]){
  assert.throws(()=>m.detail(k),RangeError);
  assert.throws(()=>m.solve(0,k),RangeError)
 }
 for(const q of [-1,4,1292,2048,1.5,NaN]){
  assert.throws(()=>m.support(q),RangeError);
  assert.throws(()=>m.paths(0,q),RangeError);
  assert.throws(()=>m.solve(q),RangeError)
 }
});

test('opposite C records share one return and activate a previously dark output',()=>{
 const m=N.create(),r=m.solve(1025),pair=m.compare(1,2);
 assert.deepEqual(m.records,[0,0,1,0,0]);
 assert.equal(m.detail(6).conflict,true);
 assert.equal(r.trace[6].q,0);
 assert.equal(r.trace[6].next,6);
 assert.equal(m.paths(1,0).length,2);
 assert.equal(m.paths(2,0).length,1);
 assert.deepEqual(pair.trials.map(x=>x.read),[0,2036,707,360]);
 assert.equal(pair.separate,2039);
 assert.equal(pair.added,8);
 assert.equal(pair.lost,640);
 assert.deepEqual(m.compare(2,1).trials.map(x=>x.read),[0,707,2036,360]);
 assert.equal(m.detail(16).read,m.detail(6).read);
 assert.throws(()=>m.compare(1,1),RangeError)
});

test('static uniqueness, reached singleton, and one compatible history are distinct',()=>{
 const m=N.create(),s=m.solve(256);
 assert.deepEqual(s.walk,[6,2]);
 assert.equal(s.selected,true);
 assert.equal(m.paths(1,s.trace[2].q).length,2);
 assert.equal(m.solve(1291).selected,false);
 assert.deepEqual(N.create(10).solve().roots,[]);
 const rows=N.survey(),count=f=>rows.filter(f).length;
 assert.equal(new Set(rows.map(r=>r.n+'-'+r.wiring)).size,480);
 assert.equal(count(r=>r.conflict),416);
 assert.equal(count(r=>r.roots.length===0),51);
 assert.equal(count(r=>r.roots.length===1),382);
 assert.equal(count(r=>r.singleton),13);
 assert.equal(count(r=>r.period>1),59);
 assert.equal(count(r=>r.selected),7)
});
