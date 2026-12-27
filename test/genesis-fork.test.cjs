'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-reflex');
require('../src/genesis-persist');
require('../src/genesis-fork');
const F=globalThis.GenesisFork;
const adjacent=[[1,2],[0,3,4],[0,3,5],[1,2,4,5],[1,3,6],[2,3,6],[4,5]];
const sites=Array.from({length:11},(_,i)=>i);
const bit=(x,i)=>x>>i&1;

// Scalar reference for a single column across all seven rings.
function gate(code,column){
 return adjacent.map((neighbors,index)=>{
  const count=neighbors.filter(i=>bit(column,i)).length;
  if(bit(column,index)||!count||count>2)return 0;
  return bit(code,2*(neighbors.length-2)+count-1)
 })
}
function local(x){
 let next=0;
 for(const i of sites){
  const count=[1,3,8,10].reduce((n,j)=>n+bit(x,(i+j)%11),0);
  next|=bit(172,5*bit(x,i)+count)<<i
 }
 return next
}
function update(x,t,code){
 const y=x.map(local);
 if((t+1)%4)return y;
 const z=adjacent.map(()=>0);
 for(const i of sites){
  const column=y.reduce((k,b,row)=>k|(bit(b,i)<<row),0);
  gate(code,column).forEach((v,row)=>z[row]|=v<<i)
 }
 return z
}
const actions={
 natural:[],sourceErase:[[2,0,2]],sourceCut:[[1,0,3]],sourceRescue:[[1,0,3],[2,0,2]],
 leftErase:[[6,1,9]],leftCut:[[5,1,8]],leftRescue:[[5,1,8],[6,1,9]],
 rightErase:[[6,2,9]],rightCut:[[5,2,8]],rightRescue:[[5,2,8],[6,2,9]],
 leftOnly:[[4,2]],rightOnly:[[4,1]],neither:[[4,1],[4,2]],
 variantLeft:[[4,1,3]],variantRight:[[4,2,10]],variantBoth:[[4,1,3],[4,2,10]]
};
function replay(arm,code=46){
 const edits=actions[arm],last=edits.at(-1)?.[0]??0;
 const states=[],seen=new Map();
 let x=[1359,0,0,0,0,0,0];
 for(let t=0;t<4096;t++){
  for(const [when,j,b] of edits)if(when===t)x[j]=b===undefined?0:x[j]^(1<<b);
  if(t>=last){
   const key=[t%4,...x].join();
   if(seen.has(key)){
    const start=seen.get(key);
    return {states,start,period:t-start}
   }
   seen.set(key,t)
  }
  states.push(x);
  x=update(x,t,code)
 }
 throw Error('reference did not repeat for '+arm)
}

test('all 64 contact tables act independently on every possible seven-bit column',()=>{
 for(let code=0;code<64;code++){
  const m=F.create(code);
  for(let first=0;first<128;first+=11){
   const input=adjacent.map(()=>0),expected=input.slice();
   for(const i of sites){
    const column=(first+i)%128;
    gate(code,column).forEach((value,j)=>{
     input[j]|=bit(column,j)<<i;
     expected[j]|=value<<i
    })
   }
   assert.deepEqual(m.contact(Object.freeze(input)),expected)
  }
  let x=[1359,738,513,88,701,1024,1189];
  for(let t=0;t<12;t++){
   const expected=update(x,t,code);
   assert.deepEqual(m.step(Object.freeze(x),t),expected);
   x=expected
  }
 }
});

test('the phase and the end of an intervention both matter for a cycle',()=>{
 const off=F.create(0).run();
 assert.deepEqual([off.start,off.period],[4,4]);
 assert.ok(off.states.slice(4).every(x=>x.every(v=>v===0)));
 const m=F.create();
 for(const arm of Object.keys(actions)){
  const p=m.run(arm),ref=replay(arm);
  assert.deepEqual([p.start,p.period],[ref.start,ref.period],arm);
  assert.deepEqual(p.states,ref.states,arm);
  for(const k of [0,1,ref.period-1]){
   assert.deepEqual(m.at(p,ref.start+112*ref.period+k),ref.states[ref.start+k],arm)
  }
 }
});

test('the two independent continuations exchange under reflection and occupy disjoint sites',()=>{
 const mirror=([a,b,c,d,e,f,g])=>[a,c,b,d,f,e,g];
 const m=F.create(),both=m.run(),left=m.run('leftOnly'),right=m.run('rightOnly');
 assert.deepEqual([both.start,both.period],[0,24]);
 assert.deepEqual(m.at(both,4),[0,1835,1835,0,0,0,0]);
 assert.deepEqual(m.at(both,12),[0,0,0,0,0,0,1835]);
 assert.deepEqual([left.start,left.period,right.start,right.period],[4,8,4,8]);
 for(const x of both.states)assert.deepEqual(mirror(x),x);
 for(const pair of ['Only','Erase','Cut','Rescue']){
  assert.deepEqual(m.run('left'+pair).states.map(mirror),m.run('right'+pair).states)
 }
 const support=p=>p.states[0].flatMap((_,i)=>p.states.slice(p.start).some(x=>x[i])?[i]:[]);
 assert.deepEqual(support(left),[1,4]);
 assert.deepEqual(support(right),[2,5]);
 assert.deepEqual(support(m.run('neither')),[])
});

test('the original event is recoverable and the joint perturbation gives a different complete reading',()=>{
 const m=F.create(),localRing=GenesisPersist.create(11,3,172);
 for(const src of ['source','left','right']){
  const time=src==='source'?4:12,site=src==='source'?1:6;
  for(const action of ['Erase','Cut','Rescue']){
   const x=m.at(m.run(src+action),time);
   assert.equal(x[site]===1835,action==='Rescue');
   if(time===4)assert.equal(x[1],x[2])
  }
 }
 const merged=['natural','variantLeft','variantRight','variantBoth'].map(k=>m.at(m.run(k),12)[6]);
 assert.deepEqual(merged,[1835,1282,801,324]);
 assert.deepEqual(localRing.events(merged[3]),[[6,7,8,4]]);
 assert.equal(localRing.events(1835).some(p=>p.join()==='6,7,8,4'),false)
});

test('an isolated survivor still depends on its own record, and rescue by one bit suffices',()=>{
 const m=F.create();
 for(const k of ['soloLeft','soloRight','source','joint']){
  for(const mode of ['Erase','Cut'])assert.equal(m.live(m.run(k+mode)),false);
  const p=m.run(k+'Rescue'),solo=k.startsWith('solo');
  assert.equal(m.live(p),true);
  assert.deepEqual(m.at(p,24),m.at(m.run(solo?(k==='soloLeft'?'leftOnly':'rightOnly'):'natural'),24))
 }
 assert.deepEqual([m.run('jointErase').start,m.run('jointErase').period],[18,24]);
 assert.equal(m.at(m.run('jointErase'),24)[0],1077);
 const echo=m.run('echoOff');
 assert.equal(m.at(echo,12)[6],1835);
 assert.notDeepEqual(m.at(echo,24),m.at(echo,0));
 assert.deepEqual(m.at(echo,32),m.at(echo,0));
 assert.equal(m.live({period:null}),null)
});

test('exact probe accounting on each of the 24 frames counts contact crossings',()=>{
 const m=F.create(),p=m.run();
 const readings=p.states.map((x,t)=>x.flatMap((_,i)=>m.active(x,t,i)?[i+1]:[]));
 assert.deepEqual(readings,[[1],[2,3],[1,4,5,6],[7],[5,6],[2,3,4,7]].flatMap(a=>[a,[],[],[]]));
 const altered=m.variants();
 assert.equal(altered.length,144);
 assert.deepEqual(altered.filter(x=>x.novel).map(x=>[x.a,x.b,x.s]),[[3,10,324],[8,10,545],[10,3,324],[10,8,545]]);
 assert.equal(m.live(m.run('variantBoth')),false)
});

test('the topology and the initial state are fixed across all 64 laws',()=>{
 const r=F.survey();
 assert.deepEqual(['twin','source','split','merged','back'].map(k=>r.filter(x=>x[k]).length),[32,12,3,3,3]);
 assert.deepEqual(r.filter(x=>x.back).map(x=>x.code),[6,38,46]);
 const m=F.create();
 for(const k of [-1,64,NaN,1.5])assert.throws(()=>F.create(k),RangeError);
 assert.throws(()=>m.run('unknown'),RangeError);
 assert.throws(()=>m.contact([2]),RangeError);
 assert.throws(()=>m.step([0,0,0,0,0,0,2048],0),RangeError);
 assert.throws(()=>m.at(m.run(),-1),RangeError)
});
