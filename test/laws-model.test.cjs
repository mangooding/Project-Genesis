'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/relation-model.js');
require('../src/awareness-model.js');
require('../src/laws-model.js');
const {simulate,step}=LawsModel;
const edges=[[0,1,1],[0,2,1],[1,6,1],[2,6,-1],[0,3,1],[3,4,1],[4,6,1]];
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);

test('unmodified laws reproduce both unit probes from the relation network',()=>{
  const r=simulate({edges});
  for(const amplitude of [1,-1]){
    const frames=RelationModel.simulate({edges,amplitude,t:0}).frames.slice(0,13);
    assert.deepEqual(amplitude===1?r.plusFrames:r.minusFrames,frames);
    assert.deepEqual(amplitude===1?r.positive:r.negative,frames.slice(1).map(row=>row[6]));
  }
  near(r.score,2.025);
  near(r.peak,.061509375);
  assert.equal(r.beat,5);
  assert.deepEqual(r.self,r.positive);
});

test('light favors broadcasting and then erasing signs, at the cost of self-recognition',()=>{
  const generation=step({edges});
  assert.deepEqual(generation.candidates.map(c=>c.mask),[1,2,4]);
  assert.equal(generation.bit,1);
  near(generation.after.score,24.3);
  near(generation.improvement,22.275);
  const next=step({edges,mask:generation.after.mask});
  assert.equal(next.bit,2);
  assert.equal(next.after.mask,3);
  near(next.after.score,50);
  assert.equal(next.after.beat,2);
  assert.equal(next.after.positive[1],1);
  assert.deepEqual(next.after.positive,next.after.negative);
  assert.deepEqual(next.after.ambient,next.after.positive);
  assert.ok(next.after.self.every(v=>v===0));
  assert.equal(next.after.minusFrames[0][0],-1);
  assert.equal(step({edges,mask:3}).accepted,false);
});

test('changing the goal restores signs and then rewards a single clean arrival',()=>{
  const recognition=step({edges,mask:3,goal:'self'});
  assert.equal(recognition.before.score,0);
  assert.equal(recognition.after.mask,1);
  near(recognition.after.score,24.3);
  const quiet=step({edges,mask:1,goal:'quiet'});
  const {positive,peak}=quiet.before;
  near(quiet.before.score,24.3/(1+positive.reduce((s,v)=>s+Math.abs(v),0)-peak));
  assert.equal(quiet.after.mask,5);
  near(quiet.after.score,24.3);
  // The zero sum at beat 2 does not consume node 6. The detour still arrives.
  assert.equal(quiet.after.beat,3);
  near(quiet.after.positive[2],.729);
  assert.equal(quiet.after.positive.filter(Boolean).length,1);
  assert.ok(quiet.after.plusFrames.slice(1).every(row=>row[0]===0));
  const stop=step({edges,mask:5,goal:'quiet'});
  assert.ok(stop.improvement<0);
  assert.equal(stop.bit,0);
  assert.equal(stop.after.mask,5);
});

test('a generation must beat its cost strictly; ties stay put',()=>{
  const boundary=step({edges,cost:22.275});
  assert.equal(boundary.accepted,false);
  assert.equal(boundary.bit,0);
  assert.equal(boundary.before,boundary.after);
  assert.equal(step({edges,cost:22.274}).accepted,true);
  for(const dark of [step({edges:[]}),step({edges,gain:0})]){
    assert.equal(dark.improvement,0);
    assert.equal(dark.after.beat,null);
    assert.equal(dark.accepted,false);
  }
});

test('every law clamps only the net field and leaves the input graph untouched',()=>{
  const graph=edges.map(e=>Object.freeze([...e]));Object.freeze(graph);
  for(let mask=0;mask<8;mask++){
    const r=simulate({edges:graph,gain:1,mask});
    for(const frames of [r.plusFrames,r.minusFrames]){
      assert.equal(frames.length,13);
      assert.ok(frames.every(row=>row.length===12&&row.every(v=>Math.abs(v)<=1)));
    }
    assert.ok(r.score>=0&&r.score<=100);
    assert.equal(r.positive[1],mask&2?(mask&1?1:1/3):0);
  }
});

test('law choices and network parameters reject malformed inputs',()=>{
  for(const mask of [-1,8,1.5,null])assert.throws(()=>simulate({edges,mask}),RangeError);
  for(const cost of [-1,101,NaN,Infinity])assert.throws(()=>step({edges,cost}),RangeError);
  for(const bad of [{goal:'other'},{gain:2},{edges:[[0,6,1],[6,0,-1]]}]){
    assert.throws(()=>step({edges,...bad}),RangeError);
  }
});
