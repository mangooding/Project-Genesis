'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-meta-study');
const {survey}=GenesisMetaStudy;
const east=[4,0,0,0],south=[0,4,0,0],west=[0,0,4,0],zero=[0,0,0,0];
const highEast=[1,0,0,0],highSouth=[0,1,0,0];
function row(t,{id=1,pore=highEast,light=zero,options=[east,south],winner=0,first=-1,fixed,available=zero}={}){
 return {id,t,pore,light,available,action:options[winner],
  decision:{options,winner,chosen:winner,first,fixed}}
}
const learn=(fn=()=>({}))=>Array.from({length:6},(_,i)=>row(i+1,fn(i+1)));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,a+' != '+b);
const moved=t=>row(t,{pore:highSouth,winner:1,first:0,fixed:0,available:[3,0,0,0]});

test('the seventh contest is eligible without future survival, and the thirteenth cannot replace a missed opportunity',()=>{
 const last=moved(9);
 const prefix=[...learn(),{id:1,t:7,decision:null},row(8,{id:2}),last];
 const s=survey({log:prefix});
 const event={r:last,axis:'pore',sign:1,early:.5,score:.5,fixed:-.5,first:-.5,dir:1,prev:0};
 assert.deepEqual(s,{transfer:[event],restraint:[{...event,cost:3,fixedCost:0}]});
 assert.equal(s.transfer[0].r,last);
 // Later contests have a strong light cue but negligible pore contrast.
 const later=Array.from({length:5},(_,i)=>row(10+i,{pore:[0,.0005,0,0],light:highSouth}));
 assert.deepEqual(survey({log:prefix.concat(later,moved(15))}),s)
});

test('the absolute strongest cue is locked, and a low-light bias flips all later scores consistently',()=>{
 const history=learn(t=>({pore:t<=4?highEast:highSouth,light:highSouth}));
 const refused=row(7,{light:highEast,first:0,winner:0,fixed:1,available:east});
 const noLoss=row(8,{light:highSouth,first:1,winner:0,available:east});
 const noLeader=row(9,{light:highEast,winner:1});
 const {transfer,restraint}=survey({log:history.concat(refused,noLoss,noLeader)});
 assert.deepEqual(transfer.map(x=>[x.r.t,x.axis,x.sign,x.early,x.dir,x.prev]),[
  [7,'light',-1,.5,1,0],[9,'light',-1,.5,1,0]
 ]);
 assert.equal(transfer[1].first,null);
 assert.deepEqual(restraint.map(x=>[x.first,x.score,x.fixed,x.cost,x.fixedCost]),[
  [-.5,-.5,.5,0,4],[-.5,.5,.5,0,0]
 ])
});

test('a lock needs six genuine contests, at least four comparable readings and an untied absolute mean',()=>{
 const empty={transfer:[],restraint:[]};
 const train=n=>learn(t=>({pore:t<=n?highEast:zero}));
 assert.deepEqual(survey({log:train(3).concat(moved(7))}),empty);
 assert.equal(survey({log:train(4).concat(moved(7))}).transfer.length,1);
 assert.deepEqual(survey({log:learn(()=>({light:highSouth})).concat(moved(7))}),empty);
 const mostly=learn().slice(0,5);
 assert.deepEqual(survey({log:mostly.concat({id:1,t:6,decision:null},row(7,{id:2}),moved(8))}),empty)
});

test('a previously observed direction may transfer away from a unique mode, while a tied mode requires a new direction',()=>{
 const train=n=>learn(t=>({pore:t<=n?highEast:highSouth,winner:t<=n?0:1}));
 const later=[moved(7),row(8,{pore:[0,0,1,0],options:[east,south,west],winner:2})];
 assert.deepEqual(survey({log:train(4).concat(later)}).transfer.map(x=>[x.dir,x.prev]),[[1,0],[2,0]]);
 assert.deepEqual(survey({log:train(3).concat(later)}).transfer.map(x=>[x.dir,x.prev]),[[2,-1]])
});

test('directional ties can still produce conflict, and unavailable ports cannot dominate the ranking',()=>{
 const ambiguous=row(7,{pore:[1,1,0,99],options:[east,south,west],winner:1,first:2,available:west});
 const {transfer,restraint}=survey({log:learn().concat(ambiguous,moved(8))});
 assert.deepEqual(transfer.map(x=>x.r.t),[8]);
 assert.deepEqual(restraint.map(x=>[x.dir,x.cost,x.fixedCost]),[[-1,4,4],[1,3,0]])
});

test('weighted allocation scores use transformed pores, with separate immediate losses for each alternative',()=>{
 // Candidate readings are 8/16, 10/16 and 3/16, giving a mean of 7/16.
 const r=row(7,{pore:[1,3,0,9],options:[east,[2,2,0,0],[0,1,3,0]],winner:0,
  fixed:1,first:2,available:[0,1,3,0]});
 const {restraint:[x]}=survey({log:learn().concat(r)});
 close(x.score,1/7);close(x.fixed,3/7);close(x.first,-4/7);
 assert.deepEqual([x.dir,x.prev,x.cost,x.fixedCost],[1,0,4,3])
});
