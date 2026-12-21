'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/relation-model.js');
require('../src/awareness-model.js');
require('../src/laws-model.js');
require('../src/will-model.js');
const {experience,start,step}=WillModel;
const edges=[[0,1,1],[0,2,1],[1,6,1],[2,6,-1],[0,3,1],[3,4,1],[4,6,1]];
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,`${a} != ${b}`);

test('identical present observations support different goals and different physics after distinct histories',()=>{
  const a=start({edges}),b=start({edges,past:'echo'});
  const x=step({edges,state:a}),y=step({edges,state:b});
  assert.deepEqual(x.positive,y.positive);
  assert.deepEqual(x.negative,y.negative);
  assert.deepEqual(x.needs,y.needs);
  near(x.needs[2],.6215);
  near(x.priorities[0],.7125);
  near(y.priorities[2],.905375);
  assert.equal(x.state.goal,'light');
  assert.equal(x.state.mask,3);
  assert.equal(y.state.goal,'quiet');
  assert.equal(y.state.mask,5);
  assert.deepEqual(x.trial,LawsModel.step({edges,mask:1,goal:'light'}));
  assert.deepEqual(step({edges,state:a,retention:0}),step({edges,state:b,retention:0}));
});

test('the adopted law changes later observations and can overturn the original goal',()=>{
  let state=start({edges});
  const history=[];
  for(let i=0;i<4;i++){
    const r=step({edges,state});
    if(i===1){
      assert.deepEqual(r.positive,r.negative);
      assert.equal(r.needs[1],1);
      assert.equal(r.trial.accepted,false);
    }
    state=r.state;
    history.push([state.goal,state.mask]);
  }
  assert.deepEqual(history,[['light',3],['light',3],['quiet',1],['quiet',5]]);
});

test('sensor transformations preserve the original traces and use clipped recursive echoes',()=>{
  const positive=Object.freeze([1,.5,0,-1,-1,0,0,0,0,0,0,0]);
  const negative=Object.freeze(positive.map(x=>-x));
  const pair={positive,negative};
  const dim=experience(pair,'eclipse'),echo=experience(pair,'echo'),copy=experience(pair,'mirror');
  assert.deepEqual(dim.positive,positive.map(x=>.05*x));
  assert.deepEqual(dim.negative,negative.map(x=>.05*x));
  assert.deepEqual(echo.positive.slice(0,3),[1,1,.85]);
  assert.deepEqual(echo.negative.slice(0,3),[-1,-1,-.85]);
  assert.equal(echo.positive[4],-1);
  near(echo.positive[5],-.85);
  assert.equal(copy.needs[1],1);
  assert.deepEqual(copy.positive,copy.negative);
  assert.notEqual(copy.positive,copy.negative);
  const remembered=start({edges,past:'mirror'});
  assert.equal(step({edges,state:remembered}).state.goal,'self');
});

test('silence creates a need for light but no false attribution or unsupported path',()=>{
  const state=start({edges:[],past:'mirror'});
  assert.deepEqual(state.memory,[1,0,0]);
  const r=step({edges:[],state,experience:'echo'});
  assert.deepEqual(r.needs,[1,0,0]);
  assert.equal(r.state.goal,'light');
  assert.equal(r.trial.accepted,false);
  assert.equal(r.state.mask,state.mask);
});

test('inertia tips the decision without becoming memory and ties prefer the ordered goals',()=>{
  const memory=Object.freeze([.5,.5,.5]);
  const state=Object.freeze({mask:1,goal:'self',memory});
  const r=step({edges,state,retention:1,inertia:.06});
  assert.equal(r.state.goal,'self');
  assert.deepEqual(r.state.memory,memory);
  assert.notEqual(r.state.memory,memory);
  near(r.priorities[1],.56);
  assert.equal(step({edges,state,retention:1,inertia:0}).state.goal,'light');
  const changed=step({edges,state,retention:0,experience:'eclipse'});
  assert.equal(changed.state.goal,'light');
  assert.deepEqual(changed.state.memory,changed.needs);
});

test('the threshold can block a law change without vetoing the choice of goal',()=>{
  const state=start({edges});
  const blocked=step({edges,state,cost:25.7});
  assert.equal(blocked.state.goal,'light');
  assert.equal(blocked.state.mask,1);
  assert.equal(blocked.trial.accepted,false);
  assert.equal(step({edges,state,cost:25}).state.mask,3);
});

test('invalid histories, traces, memories and control ranges are rejected',()=>{
  const state=start({edges}),pair=LawsModel.simulate({edges});
  for(const opt of [{past:'wish'},{mask:8},{gain:-1}])assert.throws(()=>start({edges,...opt}),RangeError);
  for(const v of [-1,1.001,NaN,Infinity,'0.5',null]){
    for(const key of ['retention','inertia','gain'])assert.throws(()=>step({edges,state,[key]:v}),RangeError);
  }
  for(const opt of [{state:null},{state:{...state,mask:8}},{state:{...state,goal:'unknown'}},
    {state:{...state,memory:[1,0]}},{state:{...state,memory:[0,1,NaN]}},{experience:'void'},{cost:101}]){
    assert.throws(()=>step({edges,state,...opt}),RangeError);
  }
  for(const negative of [[],Array(12),Array(12).fill('0'),Array(12).fill(2)]){
    assert.throws(()=>experience({...pair,negative},'mirror'),RangeError);
  }
});
