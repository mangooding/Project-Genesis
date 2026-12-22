'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/identity-model.js');
const {simulate,judge}=IdentityModel;
const source={records:[[0,0],[4,.6561],[5,0]],edges:[[1,0,1],[2,3,-1],[3,11,1]],goal:'light'};
const ids=Array.from({length:12},(_,i)=>i);
const policy=mode=>({memory:mode,ties:mode,will:mode});
const result=(a,b,missing=[])=>({a,b,missing});

test('the initial world holds every particle and every record regardless of later transfers',()=>{
  const sim=simulate({source,k:0,instant:true,policies:policy('erase')});
  assert.deepEqual(sim.a,{particles:ids,memory:source.records,ties:source.edges,will:source.goal,continuous:true});
  assert.deepEqual(sim.b,{particles:[],memory:[],ties:[],will:null,continuous:false});
  assert.deepEqual(judge(sim,source,['memory','ties','particles','continuous','will']),result(true,false));
});

test('one batch breaks continuity only when it removes every original at once',()=>{
  for(let k=0;k<=12;k++){
    const seq=simulate({source,k}),batch=simulate({source,k,instant:true});
    assert.deepEqual([...seq.b.particles,...seq.a.particles],ids);
    assert.equal(seq.b.particles.length,k);
    assert.equal(seq.a.continuous,true);
    assert.equal(batch.a.continuous,k<12);
    assert.deepEqual({...seq.a,continuous:batch.a.continuous},batch.a);
    assert.deepEqual(seq.b,batch.b);
    assert.equal(batch.b.continuous,false);
    assert.deepEqual(judge(seq,source,['particles']),result(k===0,k===12));
    assert.deepEqual(judge(batch,source,['continuous']),result(k<12,false));
  }
});

test('each policy acts only at its due step, even for a zero reading or reversed edge',()=>{
  const run=k=>simulate({source,k,policies:{memory:'copy',ties:'move',will:'erase'}});
  assert.deepEqual(run(1).b.ties,[]);
  assert.deepEqual(run(2).b.ties,[[1,0,1]]);
  assert.deepEqual(run(3).b.memory,[]);
  const {a,b}=run(4);
  assert.deepEqual(a.memory,source.records);
  assert.deepEqual(b.memory,[[0,0]]);
  assert.deepEqual(a.ties,[[3,11,1]]);
  assert.deepEqual(b.ties,source.edges.slice(0,2));
  assert.equal(run(11).a.will,'light');
  assert.equal(run(12).a.will,null);
  assert.equal(run(12).b.will,null);
});

test('two copies can both meet a rule, and a conjunction can also select neither',()=>{
  const original=structuredClone(source);
  const copy=simulate({source,policies:policy('copy')});
  assert.deepEqual(judge(copy,source,['memory','ties','will']),result(true,true));
  assert.deepEqual(judge(copy,source,['memory','continuous']),result(true,false));
  assert.deepEqual(judge(copy,source,['particles','will']),result(false,true));
  assert.deepEqual(judge(copy,source,['particles','continuous']),result(false,false));
  copy.a.memory[0][1]=1;
  copy.b.ties[0][2]=-1;
  assert.deepEqual(copy.b.memory,original.records);
  assert.deepEqual(copy.a.ties,original.edges);
  assert.deepEqual(source,original);
  assert.deepEqual(judge(copy,source,['memory','ties']),result(false,false));
});

test('moving all content and forgetting all content give different heirs',()=>{
  const criteria=['memory','ties','will'];
  for(const [mode,verdict] of [['stay',result(true,false)],['move',result(false,true)],['erase',result(false,false)]]){
    assert.deepEqual(judge(simulate({source,policies:policy(mode)}),source,criteria),verdict);
  }
  const records=ids.concat(12).map(i=>[i,0]);
  const {b}=simulate({source:{...source,records},k:11,policies:{memory:'move'}});
  assert.deepEqual(b.memory,records.slice(0,11));
  assert.equal(b.will,null);
});

test('missing evidence in an imported history cannot count as a full match',()=>{
  const empty={records:[],edges:[],goal:'quiet'};
  const sim=simulate({source:empty});
  assert.deepEqual(judge(sim,empty,['will','ties','memory']),result(false,false,['ties','memory']));
  assert.deepEqual(judge(sim,empty,['will']),result(true,false));
  const silent={...empty,records:[[12,0]]};
  assert.deepEqual(judge(simulate({source:silent}),silent,['memory']),result(true,false));
});

test('reject malformed schedules, policies, observations, edges and criteria',()=>{
  for(const args of [{k:-1},{k:.5},{k:13},{instant:1},{policies:null},{policies:{will:'mix'}},{policies:{unknown:'stay'}}]){
    assert.throws(()=>simulate({source,...args}),RangeError);
  }
  for(const part of [{goal:'unknown'},{records:[[0,0],[0,1]]},{records:[[13,0]]},{records:[[4,NaN]]},
    {edges:[[0,0,1]]},{edges:[[0,1,1],[1,0,-1]]},{edges:[[0,12,-1]]},{edges:[[0,1,0]]}]){
    assert.throws(()=>simulate({source:{...source,...part}}),RangeError);
  }
  const sim=simulate({source});
  for(const bad of [[],['ties','ties'],['other'],'memory',null])assert.throws(()=>judge(sim,source,bad),RangeError);
});
