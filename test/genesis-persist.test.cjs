'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-reflex');
require('../src/genesis-persist');
const S=globalThis.GenesisPersist,old=globalThis.GenesisReflex;
const seq=n=>Array.from({length:n},(_,i)=>i);
const bit=(s,i)=>s>>i&1;
const keys=events=>events.map(p=>p.join(',')).sort();

test('the six-site ring is the previous graph after relabelling opposite pairs',()=>{
 // Old opposite pairs (i,5-i) become (j,j+3) on the ring.
 const ring=[0,1,2,5,4,3];
 const rename=s=>ring.reduce((t,j,i)=>t+(bit(s,i)<<j),0);
 for(let rule=0;rule<1024;rule++){
  const net=S.create(6,2,rule);
  for(let s=0;s<64;s++){
   assert.equal(net.step(rename(s)),rename(old.step(rule,s)));
  }
 }
 // Include two near misses as well as the four laws reaching level five.
 for(const rule of [218,250,554,618,659,678]){
  const net=S.create(6,2,rule);
  for(let s=0;s<64;s++){
   const expected=old.probes.filter(([a,b,h])=>old.audit(rule,s,a,b,h).level===5)
    .map(([a,b,h])=>[ring[a],ring[b],ring[5-a],ring[h]]);
   assert.deepEqual(keys(net.events(rename(s))),keys(expected));
  }
 }
});

test('restoring one bit can take a detour before returning to the original cycle',()=>{
 const net=S.create(8,2,116),p=[0,2,4,3];
 assert.equal(net.events(85).length,8);
 const t=net.test(85,p);
 assert.deepEqual([t.y,t.erase,t.cut,t.rescue],[85,69,64,80]);
 assert.deepEqual(net.orbit(85),{states:[85,170],start:0,period:2});
 assert.deepEqual(net.orbit(t.erase),{states:[69,214,1],start:2,period:1});
 assert.deepEqual(net.orbit(t.cut),{states:[64],start:0,period:1});
 assert.deepEqual(net.orbit(t.rescue),{states:[80,112,136,170,85],start:3,period:2});
 for(const s of [1,64])assert.deepEqual(net.events(s),[]);
 assert.equal(t.kept,true);
 assert.equal(net.partner(t),null);
});

test('recovering the period alone does not restore the original cycle',()=>{
 const net=S.create(7,2,210),t=net.test(63,[1,0,5,6]);
 assert.equal(t.repeat,true);
 assert.equal(net.orbit(63).period,6);
 assert.deepEqual(net.orbit(t.rescue),{states:[117,4,27,31,17,10,123],start:1,period:6});
 assert.equal(t.kept,false);
});

test('two separated events on the same eight-step cycle sustain each other in both directions',()=>{
 const net=S.create(11,3,172),p=[0,3,2,4],q=[0,8,9,7];
 const states=[155,1359,1202,965,750,1835,1234,573,1908];
 assert.deepEqual(net.orbit(155),{states,start:1,period:8});
 assert.deepEqual(states.map(s=>net.events(s)),[[],[p],[],[],[],[q],[],[],[]]);
 for(const [s,probe,target,other] of [[1359,p,1835,q],[1835,q,1359,p]]){
  const t=net.test(s,probe);
  assert.equal(t.kept,true);
  // The perturbation is at step two. Two more ordinary updates reach step four.
  const reaches=u=>keys(net.events(net.step(net.step(u)))).includes(other.join(','));
  assert.deepEqual([t.y,t.erase,t.cut,t.rescue].map(reaches),[true,false,false,true]);
  const pair=net.partner(t);
  assert.deepEqual([pair.gap,pair.other.s,pair.other.p],[4,target,other]);
 }
 assert.deepEqual(net.slower(155),seq(7).map(i=>({stride:i+2,phases:[]})));
});

// Independent four-corner truth table. Each observation repeats the natural
// update k times, including observations made after an intervention.
function referenceEvents(n,d,rule){
 const sites=seq(n),adj=sites.map(i=>sites.filter(j=>{
  const gap=Math.abs(i-j),distance=Math.min(gap,n-gap);
  return distance===1||distance===d;
 }));
 const next=seq(1<<n).map(s=>sites.reduce((out,i)=>{
  const count=adj[i].filter(j=>bit(s,j)).length;
  return out+(bit(rule,5*bit(s,i)+count)<<i);
 },0));
 const probes=[];
 for(const a of sites)for(const b of adj[a])for(const c of adj[b]){
  if(c!==a&&!adj[a].includes(c))for(const h of adj[b])if(h!==a&&h!==c)probes.push([a,b,c,h]);
 }
 return (s,k)=>{
  function F(t){for(let j=0;j<k;j++)t=next[t];return t}
  return probes.filter(([a,b,c,h])=>{
   const response=t=>bit(F(t)^F(t^(1<<a)),b),z=s^(1<<h),x=F(s);
   if(!response(s)||response(z)||bit(x^F(z),b)||bit(x^F(z),c))return false;
   const code=[s,s^(1<<a),z,z^(1<<a)].map(t=>bit(F(F(t)),c)).join('');
   if(code!=='0011'&&code!=='1100')return false;
   const y=F(x),cut=F(x^(1<<b));
   if(!bit(s^x,b)||!bit(y^x,c)||!bit(y^cut,c))return false;
   const trials=[y,y^(1<<c),cut,cut^(1<<c)].map(response).join('');
   return trials==='0110'||trials==='1001';
  });
 };
}

test('stride applies to every observation, while interventions require a unit-stride event',()=>{
 const net=S.create(8,2,116),expected=referenceEvents(8,2,116);
 for(const k of [8,1,7,2,6,3,5,4])for(let s=0;s<256;s++){
  assert.deepEqual(keys(net.events(s,k)),keys(expected(s,k)),`state ${s}, stride ${k}`);
 }
 const p=[1,2,4,0];
 assert.deepEqual(net.events(55,7),[p]);
 assert.deepEqual(net.events(55),[]);
 assert.throws(()=>net.test(55,p),RangeError);
 for(const k of [0,1.5,9])assert.throws(()=>net.events(55,k),RangeError);
});

test('the survey counts each labelled rule and state once, even with several probes',()=>{
 for(const [n,expected] of [[6,[65536,36,0,0]],[8,[262144,1288,48,8]]]){
  const {total,hit,repeat,kept}=S.survey(n,2);
  assert.deepEqual([total,hit,repeat,kept],expected);
 }
});

test('the apparent outer window spans multiple periods and responds to an inner cut',()=>{
 const m=S.create(10,2,390),q=m.layers(771,8);
 assert.deepEqual(q.outer,[6,7,9,5]);
 assert.deepEqual(q.inner.p,[0,1,3,2]);
 assert.equal(q.offset,2);
 assert.equal(m.orbit(771).period,3);
 assert.equal(q.wrap,true);
 assert.equal(m.layers(771,3),null);
 // Replay the 16 ordinary transitions. Intervene at most once at
 // each diagnostic step without using the model's intervention code.
 const ends=[],responses=[];
 for(const mode of ['natural','erase','block','restore']){
  let s=771;
  for(let i=1;i<=16;i++){
   s=m.step(s);
   if(i===3&&(mode==='block'||mode==='restore'))s^=2;
   if(i===4&&(mode==='erase'||mode==='restore'))s^=8;
  }
  ends.push(s);
  let other=s^64;
  for(let i=0;i<8;i++){s=m.step(s);other=m.step(other)}
  responses.push(bit(s^other,7));
 }
 assert.deepEqual(ends,[975,967,967,975]);
 assert.deepEqual(q.ends,ends);
 assert.deepEqual(responses,[1,0,0,1]);
 assert.deepEqual(q.responses,responses);
 const mutual=S.create(11,3,172);
 assert.ok(mutual.slower(155).every(row=>row.phases.length===0));
});

test('invalid rings, rules, and states cannot silently change the experiment',()=>{
 for(const args of [[5,2,1],[6,3,1],[12,2,1],[7,2,1024],[7,1,1],[8,2.5,1]]){
  assert.throws(()=>S.create(...args),RangeError);
 }
 const m=S.create(7,2,1);
 for(const f of [m.step,m.events,m.orbit])for(const u of [-1,128,0.1,'4']){
  assert.throws(()=>f(u),RangeError);
 }
});
