'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-motive-study');
const {survey}=GenesisMotiveStudy;
const empty=[0,0,0,0],pair=[[5,1,0,0],[1,5,0,0]],other=[[0,0,5,1],[0,0,1,5]];
function entry(t,options=pair,chosen=0,plain=1,extra={}){
 return {t,id:1,raw:options[0],action:options[chosen],pore:empty,light:empty,available:empty,
  decision:{options,chosen,plain},...extra}
}
const block=(start,make)=>Array.from({length:6},(_,i)=>make(start+i));

test('challenge is scheduled on the first pursuit after training, with no survival filter',()=>{
 const log=[...block(1,t=>entry(t)),entry(7,pair,1),entry(8,other),entry(9,pair,0,1,{live:false})];
 const challenges=rounds=>GenesisMotiveStudy.challenges({log,settings:{rounds}});
 assert.deepEqual(challenges(20),[]);
 const first=[{r:log.at(-1),d:0,early:.5,option:1}];
 assert.deepEqual(challenges(21),first);
 log.push(entry(10));
 assert.deepEqual(challenges(36),first)
});

test('inference uses adjacent competitions, skips fixed directions and scores the same held-out opportunities',()=>{
 const log=[
  ...block(1,t=>entry(t,t<=4?pair:other)),
  entry(7,pair,0,1,{decision:null}),
  entry(8,pair,0,1,{available:[1,5,0,0]}),
  entry(9,pair,0,1,{available:[6,6,0,0]}),
  entry(10,pair,0,1,{available:[5,1,0,0]}),
  // A better alternative exists here, but this choice opposed the early bias.
  entry(11,pair,1,1,{available:[5,1,0,0]}),
  entry(12,other),entry(13,other)
 ];
 const {approach,avoid}=survey({log});
 assert.equal(approach.length,1);assert.equal(avoid.length,1);
 for(const [d,sample] of [approach[0],avoid[0]].entries()){
  const {trace,...s}=sample,sign=d===0?1:-1;
  assert.deepEqual(s,{id:1,d,early:sign*.5,late:sign*.25,plain:-sign*.5,n:4,costly:1});
  assert.equal(trace.length,12);
  assert.equal(trace[6].r,log[7]);
  assert.deepEqual(trace[6],{r:log[7],score:sign*.5,plain:-sign*.5,costly:true});
  assert.deepEqual(trace[4],{r:log[4],score:null,plain:null,costly:false});
  assert.deepEqual(trace.slice(7).map(x=>x.costly),Array(5).fill(false))
 }
 const later=survey({log:log.concat(block(14,t=>entry(t,pair,1)))});
 assert.deepEqual(later.approach,approach);assert.deepEqual(later.avoid,avoid)
});

test('incomplete blocks, directional ties and zero means are not preferences',()=>{
 const log=block(1,t=>entry(t)).concat(block(7,t=>entry(t)));
 assert.deepEqual(survey({log:log.slice(0,-1)}),{approach:[],avoid:[],novel:[]});
 const equal=log.map(r=>entry(r.t,[[3,3,0,0],[0,0,6,0]]));
 const s=survey({log:equal});
 assert.deepEqual(s.approach,[]);
 assert.deepEqual(s.avoid.map(a=>a.d),[2]);
 const balanced=log.map(r=>entry(r.t,pair,r.t%2));
 assert.deepEqual(survey({log:balanced}),{approach:[],avoid:[],novel:[]})
});

test('loss of opportunities in the locked direction cannot promote a runner-up in hindsight',()=>{
 const p=[[5,0,3,0],[2,5,1,0],[1,7,0,0]];
 const log=block(1,t=>entry(t,p)).concat(block(7,t=>entry(t,t<=9?p:[[0,0,8,0],[0,8,0,0]])));
 const s=survey({log});
 // East led west (7/12 versus 5/9), but only west still has six opportunities.
 assert.deepEqual(s.approach,[]);
 assert.equal(s.avoid[0].d,1);assert.equal(s.avoid[0].n,6)
});

test('a single counterfactual must both weaken the tendency and offer strictly more free material',()=>{
 const p=[[4,2,0,0],[2,4,0,0],[4,0,2,0]];
 const log=block(1,t=>entry(t)).concat(block(7,t=>entry(t,p,0,2,{available:[4,0,2,0]})));
 const a=survey({log}).approach[0];
 // Option 1 reduces east but pays less. Option 2 pays more with unchanged east.
 assert.equal(a.costly,0);
 assert.equal(a.trace[6].score,1/3)
});

test('novelty pools only the same individual’s earlier sampled ports, including forced contacts',()=>{
 const sides=[[6,0,0,0],[0,6,0,0]];
 const input=(t,chosen,x,y,u,v,extra={})=>entry(t,sides,chosen,1-chosen,{
  pore:[x,u,0,0],light:[y,v,0,0],...extra
 });
 const log=[
  input(1,0,1,.5,0,0,{id:2}),
  // The second port is visible but never touched in the first six decisions.
  ...block(1,t=>input(t,0,0,0,1,.5)),
  input(7,0,1,.5,0,.25),
  input(8,1,0,0,1,.5),
  input(9,1,0,0,3,.75,{decision:null}),
  input(10,1,3,.75,1,.5),
  input(11,1,1/3,0,1,.5),
  input(12,0,1/3,0,1,.5),
  input(13,0,1/3,0,1,.5)
 ];
 const {novel}=survey({log});
 assert.deepEqual(novel.map(x=>[x.r.t,x.d,x.score,x.plain,x.distance]),[
  [7,0,.5,-.5,Math.sqrt(.5)],[11,0,-.5,.5,.25],[12,0,.5,-.5,.25]
 ]);
 assert.equal(novel[0].r,log[7]);
 assert.deepEqual(survey({log:log.slice(0,8)}).novel,[novel[0]])
});

test('novelty requires six prior competitions, a separable maximum and a variable direction',()=>{
 const prior=block(1,t=>entry(t));
 const target=(t,gap)=>entry(t,pair,0,1,{light:[.5+gap,.5,0,0]});
 const observed=gap=>survey({log:prior.concat(target(7,gap))}).novel;
 assert.equal(observed(.02).length,1);
 assert.deepEqual(observed(.019),[]);
 assert.deepEqual(observed(0),[]);
 assert.deepEqual(survey({log:prior.slice(1).concat(target(7,.5))}).novel,[]);
 const fixed=entry(7,[[1,4,0,0],[1,0,4,0]],0,1,{light:[1,.3,.1,0]});
 assert.deepEqual(survey({log:prior.concat(fixed)}).novel,[])
});
