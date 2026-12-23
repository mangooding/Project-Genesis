'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-other-study');
const {survey}=GenesisOtherStudy;

function edge(extra={}){
 return {from:1,to:2,t:10,dir:2,signal:.4,prediction:.6,actual:.7,
  history:3,error:.1,baseError:.2,before:.1,after:.3,target:.5,
  r:{decision:{winner:0,muted:[0,0,1,0]}},...extra}
}
test('pooling compares distinct listeners to a shared broadcast without counting duplicate edges or ties as gains',()=>{
 const a=edge({to:3,prediction:.8}),b=edge({to:4,prediction:.6});
 const edges=[a,b,b,edge({from:2}),edge({t:11}),edge({t:12,to:5}),edge({t:12,to:6})];
 const {collective}=survey({edges,voices:[]});
 assert.equal(collective.length,2);
 assert.deepEqual(collective[0].edges,[a,b]);
 assert.equal(collective[0].estimate,.7);
 assert.equal(collective[0].better,true);
 assert.equal(collective[1].better,false)
});
test('forecasts require two past errors and a current observation, while all distances remain measurable',()=>{
 const edges=[
  edge({history:1,r:null}),edge({history:2,actual:0,after:.1}),
  edge({actual:null,after:-.4}),edge({r:{decision:null},prediction:-1})
 ];
 const {forecast,resonance}=survey({edges,voices:[]});
 assert.deepEqual(forecast,[edges[1],edges[3]]);
 assert.equal(forecast[0],edges[1]);
 assert.deepEqual(resonance,edges);
 assert.deepEqual(resonance.map(e=>Math.sign(Math.abs(e.after-e.target)-Math.abs(e.before-e.target))),[-1,0,1,-1])
});

test('reliability uses only prior errors and retains ties, unchanged choices and absent current signals',()=>{
 const unchanged={decision:{winner:0,muted:[0,0,0,0]}};
 const edges=[edge({actual:-1,r:unchanged}),edge({actual:null}),
  edge({error:.2,actual:.6}),edge({error:.5,r:unchanged}),
  edge({history:2}),edge({r:null}),edge({r:{decision:null}})];
 const {reliable,unreliable}=survey({edges,voices:[]});
 assert.deepEqual(reliable,[edges[0],edges[1]]);
 assert.deepEqual(unreliable,[edges[2],edges[3]])
});

// The largest single port opposes the dominant axis in both examples.
const EW=[3,4,2,0],NS=[4,3,0,2],tie=[4,2,0,2];
const voice=(id,t,signal,action,family=0)=>({id,t,signal,action,family});
const train=(id,n,signal,action,family=0)=>
 Array.from({length:n},(_,i)=>voice(id,61-n+i,signal,action,family));
const decode=(voices,rounds=120)=>survey({edges:[],voices,settings:{rounds}}).language;

test('the fixed split includes round 60, freezes separate family dictionaries, and keeps incorrect predictions',()=>{
 const history=[...train(1,6,1,NS),...train(2,7,-1,EW),...train(3,6,1,EW,1),...train(4,7,-1,NS,1)];
 const held=[voice(5,61,.01,NS),voice(6,61,.9,EW),voice(7,61,.6,EW,1),voice(8,62,-.3,NS,1)];
 const result=decode(history.concat(held));
 assert.deepEqual(result.map(({guess,base,truth})=>[guess,base,truth]),[
  ['NS','EW','NS'],['NS','EW','EW'],['EW','NS','EW'],['NS','NS','NS']
 ]);
 assert.equal(result[0].v,held[0]);
 assert.deepEqual(decode(history.concat(held[0]),61),result.slice(0,1));
 assert.deepEqual(decode(history,60),[]);
 const later=Array.from({length:15},(_,i)=>voice(5,63+i,.5,EW));
 assert.ok(decode(history.concat(held,later)).every(x=>x.v.family!==0||x.guess==='NS'))
});

test('both training votes require a unique majority, and duplicates cannot complete a six-observation group',()=>{
 const five=train(1,5,1,NS);
 const voices=[...five,{...five[0]},...train(2,8,-1,EW),
  ...train(3,3,1,NS,1),...train(4,3,1,EW,1),...train(5,8,-1,EW,1),
  ...train(6,6,1,NS,2),...train(7,6,-1,EW,2)];
 for(const family of [0,1,2,3])voices.push(voice(10+family,61,1,NS,family));
 assert.deepEqual(decode(voices),[])
});

test('zero, missing or tied observations do not influence either decoder, and one voice is scored once',()=>{
 const valid=voice(9,61,1,NS);
 const voices=[...train(1,6,1,NS),...train(2,7,-1,EW),...train(3,10,0,NS),
  ...train(4,10,1,tie),...train(5,10,1,null),
  voice(2,61,0,NS),voice(3,61,1,tie),voice(4,61,-1,null),valid,{...valid}];
 const before=structuredClone(voices);
 assert.deepEqual(decode(voices),[{v:valid,guess:'NS',base:'EW',truth:'NS'}]);
 assert.deepEqual(voices,before)
});
