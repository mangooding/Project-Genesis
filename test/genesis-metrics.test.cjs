'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-metrics.js');
const {measure,shuffle}=GenesisMetrics;

test('flat fields have no spatial contrast and repeated measurements forget earlier clusters',()=>{
 const field=new Float32Array(144*96).fill(.25);
 assert.deepEqual(measure(field,144,96),{
  peak:.25,mean:.25,active:field.length,count:1,largest:field.length,coherence:0
 });
 field.fill(0);
 assert.deepEqual(measure(field,144,96),{peak:0,mean:0,active:0,count:0,largest:0,coherence:0});
 assert.equal(measure(Float32Array.of(.5),1,1).coherence,0);
 assert.throws(()=>measure(field,96,96),RangeError)
});

test('four-neighbour components span both periodic seams and ignore smaller fragments',()=>{
 const a=Float32Array.from([
  .2,0,0,0,0,.2,
  0,.25,.25,0,0,0,
  0,.25,.25,0,.5,0,
  0,.25,0,.199,0,0,
  .2,0,0,0,0,.2
 ]);
 const open=measure(a,6,5,false),periodic=measure(a,6,5);
 assert.equal(open.count,1);
 assert.equal(open.active,10);
 assert.equal(periodic.active,10);
 assert.equal(periodic.count,2);
 assert.equal(periodic.largest,5);
 assert.equal(periodic.peak,.5);
 assert.equal(periodic.mean,a.reduce((s,v)=>s+v,0)/a.length);
 assert.deepEqual(measure(a,6,5,false),open)
});

test('spatial correlation uses each directed neighbour once, including on thin grids',()=>{
 for(const [w,h] of [[1,4],[2,3],[4,2],[5,7]])for(const wrap of [false,true]){
  const a=Float32Array.from({length:w*h},(_,i)=>(i%7)/16);
  const mean=a.reduce((s,v)=>s+v,0)/a.length;
  let pairs=0,cross=0;
  for(let i=0;i<a.length;i++)for(let j=0;j<a.length;j++){
   const x=Math.abs(i%w-j%w),y=Math.abs(Math.floor(i/w)-Math.floor(j/w));
   const distance=wrap?Math.min(x,w-x)+Math.min(y,h-y):x+y;
   if(distance===1){pairs++;cross+=(a[i]-mean)*(a[j]-mean)}
  }
  const variance=a.reduce((s,v)=>s+(v-mean)**2,0);
  const expected=a.length*cross/(pairs*variance);
  assert.ok(Math.abs(measure(a,w,h,wrap).coherence-expected)<1e-12)
 }
 const checker=Float32Array.from({length:16},(_,i)=>(i%4+Math.floor(i/4))%2*.5);
 assert.equal(measure(checker,4,4).coherence,-1);
 assert.equal(measure(checker,4,4).count,0)
});

test('seeded shuffle preserves brightness values while removing spatial organisation',()=>{
 const field=Float32Array.from({length:64*32},(_,i)=>i%64<32 ? .375 : .125);
 const copy=field.slice(),a=shuffle(field,7);
 assert.deepEqual(a,shuffle(field,7));
 assert.notDeepEqual(a,shuffle(field,8));
 assert.deepEqual(a.slice().sort(),copy.slice().sort());
 assert.deepEqual(field,copy);
 const original=measure(field,64,32),randomised=measure(a,64,32);
 assert.equal(original.mean,randomised.mean);
 assert.equal(original.active,randomised.active);
 assert.equal(original.coherence,.96875);
 assert.ok(Math.abs(randomised.coherence)<.1)
});
