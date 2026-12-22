'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/identity-model.js');
require('../src/boundary-model.js');
const {simulate,seed,effects}=BoundaryModel;
const zero={sense:0,memory:0,will:0};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,`${a} != ${b}`);

test('a memory crosses without a sensation; a later probe cannot cross a closed boundary',()=>{
  const result=simulate(),{early,late}=effects(result);
  assert.equal(result.both.length,13);
  assert.deepEqual(result.first.slice(0,2),result.base.slice(0,2));
  assert.deepEqual(result.both.slice(0,8),result.first.slice(0,8));
  assert.deepEqual(result.both[2][0],{sense:1,memory:.5,will:.5});
  assert.deepEqual(early[2],{sense:0,memory:.5,will:.5});
  assert.equal(result.both[8][0].sense,-1);
  near(result.both[8][1].memory,.5*.86**6);
  for(const v of late)assert.deepEqual(v,zero);
  for(let k=2;k<=12;k++)near(early[k].memory,.5*.86**(k-2));
});

test('common input alone synchronizes both baseline readings without a cross-effect',()=>{
  for(const opts of [{cut:1,share:[1,1,1]},{cut:12,share:[0,0,0]}]){
    const result=simulate({...opts,common:true}),{early,late}=effects(result);
    for(const [a,b] of result.base)assert.deepEqual(a,b);
    assert.deepEqual(result.base.map(row=>row[1].sense),[0,.5,0,0,0,-.5,0,0,0,0,.5,0,0]);
    for(const v of [...early,...late])assert.deepEqual(v,zero);
  }
});

test('layers mix in order with independent gates and a cutoff inclusive of the chosen beat',()=>{
  const partial=effects(simulate({share:[.5,.5,.5],cut:2}));
  assert.deepEqual(partial.early[2],{sense:.25,memory:.375,will:.4375});
  const isolated=effects(simulate({share:[0,0,1],cut:8}));
  assert.deepEqual(isolated.early[2],{sense:0,memory:0,will:.5});
  assert.deepEqual(isolated.late[8],{sense:0,memory:0,will:-.5});
  assert.deepEqual(isolated.early[9],zero);
  assert.deepEqual(effects(simulate({share:[0,0,1],cut:7})).late[8],zero);
  const downstream=effects(simulate({share:[1,0,0],cut:8,common:true}));
  for(const key of ['sense','memory','will'])near(downstream.late[8][key],-.5);
  near(downstream.late[12].will,-.5*.86**4);
});

test('opposite goals cancel when sharing will; distinct states need not remain synchronized after separation',()=>{
  const initial=[{memory:4.2,goal:'light'},{memory:-.02,goal:'quiet'}];
  const result=simulate({initial,share:[1,1,1],cut:2});
  assert.deepEqual(result.both[0][1],{sense:0,memory:-.02,will:.02});
  for(const [a,b] of result.both.slice(1,3)){
    assert.deepEqual(a,b);assert.equal(a.will,0);
  }
  const [a,b]=result.both[3];
  assert.equal(a.memory,b.memory);
  assert.ok(a.will>1);
  assert.equal(a.will,-b.will);
});

test('swapping agents and the probe preserves receiver effects and leaves inputs untouched',()=>{
  const initial=[{memory:.2,goal:'self'},{memory:-.25,goal:null}];
  const opt={initial,common:true,share:[.4,.6,.8],cut:10};
  const original=structuredClone(opt);
  const a=simulate(opt),b=simulate({...opt,actor:1,initial:[...initial].reverse()});
  assert.deepEqual(opt,original);
  assert.deepEqual(effects(a,0),effects(b,1));
  assert.equal(a.both[0][0].will,-.2);
  assert.equal(a.both[11][1].will,0);
});

test('imported memories age against the latest shared clock, including remembered zero readings',()=>{
  const source={records:[[0,.2],[3,1],[5,0]],edges:[],goal:'quiet'};
  const snapshot=IdentityModel.simulate({source,k:8,policies:{memory:'move'}});
  const original=structuredClone(snapshot);
  assert.deepEqual(seed(snapshot),[{memory:0,goal:'quiet'},{memory:.2*.86**5+.86**2,goal:null}]);
  assert.deepEqual(snapshot,original);
  const empty=seed(IdentityModel.simulate({source,k:12,policies:{memory:'erase',will:'move'}}));
  assert.deepEqual(empty,[{memory:0,goal:null},{memory:0,goal:'quiet'}]);
});

test('a weak but isolated transmission survives paired subtraction',()=>{
  const changes=effects(simulate({share:[1e-16,0,0]}));
  assert.equal(changes.early[2].sense,5e-17);
});

test('reject malformed sharing, cutoff, actor, initial states and histories',()=>{
  for(const opt of [{share:[1,1]},{share:[0,NaN,0]},{share:[-.1,1,0]},{share:[1.1,1,0]},
    {cut:13},{cut:-1},{cut:2.2},{actor:2},{common:1},{initial:[]},{initial:[{memory:0,goal:'bad'},null]}]){
    assert.throws(()=>simulate(opt),RangeError);
  }
  assert.throws(()=>effects(simulate(),-1),RangeError);
  assert.throws(()=>effects({base:[]}),RangeError);
  const b={memory:[],will:null};
  for(const memory of [[[3,1],[3,0]],[[13,1]],[[1,NaN]],[[0]]]){
    assert.throws(()=>seed({a:{memory,will:null},b}),RangeError);
  }
  assert.throws(()=>seed({a:b,b:{memory:[],will:'bad'}}),RangeError);
});
