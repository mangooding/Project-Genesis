'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-unseen-study');
const {catalog,period}=GenesisUnseenStudy;

test('transferred periods use the destination training suffix and never copy held-out answers',()=>{
 const a=[7,7,7,7,7,5,4,3,0,4,3,5];
 assert.equal(GenesisUnseenStudy.repeat(a,3),3);
 assert.equal(GenesisUnseenStudy.repeat(a,1),1);
 assert.throws(()=>GenesisUnseenStudy.repeat(a,0),RangeError)
});

test('surface catalog counts editions including zero while ignoring silent marks and private shapes',()=>{
 const marks=[{t:7,idea:{code:0}},{t:2,idea:null},{t:3,code:17},{t:4,idea:{code:255}},
  {t:4,idea:{code:0}},{t:4,idea:{code:0}}];
 const index=catalog(marks);
 assert.deepEqual(index,catalog(marks.slice().reverse()));
 assert.deepEqual(index.get(0),{first:4,last:7,count:3});
 assert.deepEqual(index.get(255),{first:4,last:4,count:1});
 assert.equal(index.has(17),false);
 assert.equal(catalog([]).size,0)
});

test('constant shapes and repeated templates use the smallest exact period',()=>{
 assert.deepEqual(period(Array(12).fill(0)),{p:1,correct:4,total:4,baseline:4,perfect:true});
 assert.deepEqual(period([0,255,0,255,0,255,0,255,0,255,0,255]),
  {p:2,correct:4,total:4,baseline:2,perfect:true});
 assert.deepEqual(period([1,2,3,1,2,3,1,2,3,1,2,3]),
  {p:3,correct:4,total:4,baseline:1,perfect:true});
 assert.deepEqual(period([1,2,1,3,1,2,1,3,1,2,1,3]),
  {p:4,correct:4,total:4,baseline:1,perfect:true})
});

test('the held-out tail cannot fit, replace or advance either prediction template',()=>{
 assert.equal(period([8,9,1,2,1,2,1,2,1,2,1,2]),null);
 assert.equal(period([1,2,3,4,5,1,2,3,4,5,1,2]),null);
 assert.deepEqual(period([1,2,1,2,1,2,1,2,2,1,2,1]),
  {p:2,correct:0,total:4,baseline:2,perfect:false});
 assert.deepEqual(period([1,2,3,1,2,3,1,2,3,3,3,3]),
  {p:3,correct:2,total:4,baseline:0,perfect:false})
});

test('incomplete sequences and out-of-range codes cannot masquerade as a valid period',()=>{
 for(const seq of [[],Array(11).fill(1),Array(13).fill(1),Array(12),null])
  assert.throws(()=>period(seq),RangeError);
 for(const code of [-1,256,NaN,1.5,'1']){
  assert.throws(()=>period([...Array(11).fill(0),code]),RangeError);
  assert.throws(()=>catalog([{t:1,idea:{code}}]),RangeError)
 }
});
