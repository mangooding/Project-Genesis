'use strict';
const {test}=require('node:test');

test('a first cross-host retest cannot be replaced with a later positive finding',()=>{
 const pair=(id,t,delta,codes=[0,5])=>({id,t,q:{codes,edges:[{i:0,j:1}]},changes:[{delta}]});
 const first=pair(2,2,1),other=pair(4,5,0);
 const [v]=GenesisInquiryStudy.transfer([pair(1,1,0),first,pair(3,2,1),pair(2,3,-1),
  pair(3,4,1,[0,5,0]),other,pair(6,6,-1)]);
 assert.equal(v.first,first);
 assert.equal(v.second,other);
 assert.equal(v.result,0);
 assert.equal(GenesisInquiryStudy.transfer([first,pair(3,3,1,[5,0])]).length,0)
});
const assert=require('node:assert/strict');
require('../src/genesis-inquiry-study');
const {forecast}=GenesisInquiryStudy;
const EW=[2,0,1,0],NS=[0,3,0,2],tie=[1,2,2,1];
const row=(t,action,echo,plainEcho)=>({t,action,decision:echo?{inquiry:{echo,plainEcho}}:null});

test('one forecast per round uses paired receivers but includes nonreceivers in world flow',()=>{
 const log=[row(61,EW,EW,EW),row(61,EW,NS,EW),row(61,NS),row(61,NS),
  row(62,EW),row(62,NS),row(62,EW)];
 const original=structuredClone(log);
 const study=forecast({log});
 assert.deepEqual(study,{trained:0,polarity:1,plainPolarity:1,rows:[
  {t:61,signal:-2,plain:6,guess:-1,base:1,now:-1,truth:1,n:2}
 ]});
 assert.deepEqual(log,original)
});

test('calibration stops before the split and cannot learn from held-out labels',()=>{
 const log=[row(59,EW,NS,EW),row(60,EW,EW,NS),row(61,EW,EW,NS),row(62,EW,EW,NS),
  row(63,EW),row(119,EW,EW,NS),row(120,NS,EW,NS),row(121,EW)];
 const result=forecast({log});
 assert.deepEqual([result.trained,result.polarity,result.plainPolarity],[1,-1,1]);
 assert.deepEqual(result.rows.map(x=>[x.t,x.guess,x.base,x.truth]),[
  [61,-1,-1,1],[62,-1,-1,1],[119,-1,-1,-1]
 ]);
 log[6].action=EW;
 const last=forecast({log}).rows.at(-1);
 assert.deepEqual([last.guess,last.base,last.truth],[-1,-1,1])
});

test('all competitors share a comparable set, ties and missing rounds are excluded',()=>{
 const log=[row(1,EW,EW,NS),row(2,EW,EW,NS),row(3,NS),
  row(61,EW,tie,NS),row(62,EW,EW,tie),row(63,tie,EW,NS),row(64,EW,EW,NS),
  row(65,tie),row(66,EW),row(67,EW,EW,NS),row(70,NS,NS,EW),row(71,EW)];
 const study=forecast({log});
 assert.deepEqual([study.trained,study.polarity,study.plainPolarity],[2,1,1]);
 assert.deepEqual(study.rows.map(x=>x.t),[70]);
 assert.deepEqual(forecast({log:[]}).rows,[])
});
