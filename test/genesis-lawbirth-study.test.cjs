'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-lawbirth-study');
const {inspect,survey}=GenesisLawbirthStudy;
const identity=Array.from({length:16},(_,i)=>i);
const all=value=>({quiet:value,mass:value,rotate:value,opposite:value,invertible:value});

test('all sixteen rows determine silence, mass, rotation, complement and permutation',()=>{
 assert.deepEqual(inspect(identity),all(true));
 assert.deepEqual(inspect(Uint8Array.from(identity,x=>(x>>1)|((x&1)<<3))),all(true));
 assert.deepEqual(inspect(identity.map(x=>x^15)),{...all(true),quiet:false,mass:false});
 const swap=identity.map(x=>(x&12)|((x&1)<<1)|((x&2)>>1));
 assert.deepEqual(inspect(swap),{...all(true),rotate:false});
 const changed=identity.slice();
 changed[15]=0;
 assert.deepEqual(inspect(changed),{...all(false),quiet:true,rotate:true});
 assert.deepEqual(inspect(new Uint8Array(16)),all(false));
 for(const book of [null,identity.slice(1),Array(16),...[-1,16,NaN,1.5].map(x=>[...identity.slice(1),x])])
  assert.throws(()=>inspect(book),RangeError)
});

function model(t,run){
 const previous=globalThis.GenesisLawbirth;
 globalThis.GenesisLawbirth={run};
 t.after(()=>{
  if(previous===undefined)delete globalThis.GenesisLawbirth;
  else globalThis.GenesisLawbirth=previous
 })
}

test('paired seeds wrap across layouts and all runs finish before the first inspection',t=>{
 const calls=[];
 model(t,options=>{
  calls.push(options);
  return {frames:Array.from({length:11},(_,i)=>({
   t:i,field:i<2?Uint8Array.of(0,0):Uint8Array.of(0,1),
   get book(){
    assert.equal(calls.length,32);
    return i<2||i===10?new Uint8Array(16):identity
   }
  }))}
 });
 const result=survey({seed:997,steps:10,mode:'echo',mobile:true});
 assert.equal(result.window,8);
 assert.equal(result.mode,'echo');
 assert.equal(result.mobile,true);
 const spaces=[['cluster','cross'],['cluster','diagonal'],['spread','cross'],['spread','diagonal']];
 const seeds=[997,998,999,1,2,3,4,5];
 assert.deepEqual(calls,spaces.flatMap(([layout,geometry])=>
  seeds.map(seed=>({seed,steps:10,layout,geometry,mode:'echo',mobile:true,source:'noise'}))));
 assert.deepEqual(result.groups.map(g=>[g.layout,g.geometry]),spaces);
 for(const {train,blind} of result.groups){
  assert.deepEqual(train.seeds,seeds.slice(0,4));
  assert.deepEqual(blind.seeds,seeds.slice(4));
  assert.deepEqual(train.stable,all(4));
  assert.deepEqual(blind.stable,all(4))
 }
 assert.deepEqual(result.rules.map(r=>[r.input,r.output]),[[1,1]])
});

test('echo adds just one indirect lookup and deduplicates overlap within each tick',t=>{
 const book=identity.slice();
 book[1]=2;book[2]=3;book[3]=4;book[5]=1;
 model(t,()=>({frames:Array.from({length:9},(_,i)=>({
  t:i,book,field:Uint8Array.of(0,1,1,5)
 }))}));
 const {rules}=survey({mode:'echo',steps:8});
 assert.deepEqual(rules.map(r=>[r.input,r.output,r.groups[0].train.ticks]),
  [[1,2,32],[2,3,32],[5,1,32]])
});

test('one tick, a hidden change, terminal death and a uniform field cannot fake persistence',t=>{
 model(t,({seed,steps,layout,geometry})=>{
  const frames=Array.from({length:steps+1},(_,i)=>{
   const book=identity.slice(),words=[0,1];
   if(i<2)words.push(2,5);
   if(i<3)words.push(3);
   if(!i)words.push(4,4,4,4); // repeated at many cells but only one tick
   if(i===7&&seed>=39)book[5]=7;
   if(i===7&&seed===40)book[2]=book[3]=0;
   if(seed===41&&i===steps)words.fill(0);
   if(seed===42&&i===4)words.fill(9);
   if(seed===43&&i===4)book.fill(15);
   if(seed===44&&i===7)book[1]=0;
   const field=Uint8Array.from(layout==='spread'||geometry==='diagonal'?[0,7]:words);
   return {t:i,book,field}
  });
  return {frames}
 });
 const {groups,rules}=survey({steps:8});
 const {train,blind}=groups[0];
 assert.deepEqual(train.stable,{...all(2),quiet:4});
 assert.deepEqual([blind.active,blind.collapsed,blind.extinct],[1,2,1]);
 assert.deepEqual(rules.map(r=>[r.input,r.output,r.groups[0].train.held,r.groups[0].train.ticks]),
  [[1,1,4,32],[3,3,3,9],[2,2,3,6],[5,5,2,4]]);
 assert.deepEqual(rules[0].groups[0].blind,{used:1,held:0,ticks:0});
 assert.deepEqual(rules[0].groups[1].blind,{used:0,held:0,ticks:0});
 assert.deepEqual(rules[1].groups[0].blind,{used:1,held:1,ticks:3})
});

test('a short observation window never counts as eight stable executions',t=>{
 model(t,({steps,mode,mobile})=>{
  assert.equal(mode,'transport');
  assert.equal(mobile,false);
  return {frames:Array.from({length:steps+1},(_,i)=>({
   t:i,book:identity,field:Uint8Array.of(1,2)
  }))}
 });
 const result=survey({steps:7});
 assert.equal(result.mode,'transport');
 assert.equal(result.mobile,false);
 assert.deepEqual(result.groups[0].train.stable,all(0));
 assert.deepEqual(result.rules,[]);
 for(const options of [{steps:0},{steps:1.5},{steps:129},{seed:0},{seed:1000},{seed:NaN},
  {mode:'unknown'},{mobile:1}])
  assert.throws(()=>survey(options),RangeError)
});
