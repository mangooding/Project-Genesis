'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/relation-model.js');
require('../src/awareness-model.js');
require('../src/laws-model.js');
require('../src/will-model.js');
require('../src/meaning-model.js');
const {simulate,value}=MeaningModel;
const seed={edges:[[0,1,1],[0,2,1],[1,6,1],[2,6,-1],[0,3,1],[3,4,1],[4,6,1]],gain:.9,mask:1,cost:0};
const states=['eclipse','echo'].map(past=>WillModel.start({...seed,past}));
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,`${a} != ${b}`);

test('one shared decision helps one goal and hurts the other, and its average value reverses by round four',()=>{
  const {opening,rounds}=simulate({seed,states});
  assert.deepEqual(opening.map(r=>r.state.goal),['light','quiet']);
  assert.equal(rounds.length,12);
  assert.deepEqual(rounds.slice(0,5).map(r=>[r.speaker,r.taken.mask,r.skipped.mask]),
    [[0,3,1],[1,1,5],[0,3,7],[1,1,5],[0,5,7]]);
  const first=value(rounds,1),later=value(rounds,4);
  assert.deepEqual(first.delta,rounds[0].delta);
  near(first.delta[0],25.7);
  near(first.delta[1],-5.1385070839500955);
  near(first.net,10.280746458024952);
  near(later.net,-2.220186614506238);
  near(value(rounds,4,0).net,later.delta[0]);
  near(value(rounds,4,1).net,later.delta[1]);
  assert.equal(value(rounds,12).delta[0],0);
});

test('goals can diverge after the intervention but both paths are scored against the same opening goals',()=>{
  const {rounds}=simulate({seed,states});
  assert.equal(rounds[4].taken.goal,'quiet');
  assert.equal(rounds[4].skipped.goal,'light');
  for(const r of rounds){
    for(const {scores,mask} of [r.taken,r.skipped]){
      assert.deepEqual(scores,['light','quiet'].map(goal=>LawsModel.simulate({...seed,mask,goal}).score));
    }
    assert.deepEqual(r.delta,r.taken.scores.map((s,i)=>s-r.skipped.scores[i]));
  }
});

test('the second speaker can open with their own imported law, without mutating the experiment',()=>{
  const input={seed,states:[states[0],{...states[1],mask:3}],actor:1,
    config:{retention:.8,inertia:.2,experience:'mirror'}};
  const snapshot=structuredClone(input);
  const {opening,rounds}=simulate(input);
  assert.deepEqual(input,snapshot);
  assert.deepEqual(opening,input.states.map(state=>WillModel.step({...seed,...input.config,state})));
  assert.equal(rounds[0].speaker,1);
  assert.equal(rounds[0].skipped.mask,3);
  assert.equal(rounds[0].taken.mask,opening[1].state.mask);
  assert.equal(rounds[1].speaker,0);
  for(const key of ['taken','skipped']){
    const state={...opening[0].state,mask:rounds[0][key].mask};
    const next=WillModel.step({...seed,...input.config,state});
    assert.equal(rounds[1][key].mask,next.state.mask);
    assert.equal(rounds[1][key].goal,next.state.goal);
  }
});

test('blocking the opening rewrite leaves no causal difference at any horizon',()=>{
  const {opening,rounds}=simulate({seed:{...seed,cost:100},states});
  assert.equal(opening[0].trial.accepted,false);
  rounds.forEach(({taken,skipped},i)=>{
    assert.deepEqual(taken,skipped);
    assert.equal(value(rounds,i+1,.7).net,0);
  });
});

test('judging a longer future changes only the opening action and passes both memories forward',()=>{
  const sim=simulate({seed,states});
  for(const [horizon,weight,branch] of [[1,.5,'taken'],[4,.5,'skipped'],[12,0,'skipped']]){
    const next=MeaningModel.advance(sim,horizon,weight);
    assert.equal(next.actor,1);
    assert.deepEqual(next.states,sim.opening.map(({state})=>({...state,mask:sim.rounds[0][branch].mask})));
    const replay=simulate({seed,...next}).opening[1].state;
    assert.equal(replay.goal,sim.rounds[1][branch].goal);
    assert.equal(replay.mask,sim.rounds[1][branch].mask);
  }
});

test('invalid speaker, states, horizon and weights are rejected',()=>{
  for(const args of [{states:[]},{states:[states[0]]},{actor:-1},{actor:'0'}]){
    assert.throws(()=>simulate({seed,states,...args}),RangeError);
  }
  const {rounds}=simulate({seed,states});
  for(const h of [0,13,1.5,NaN])assert.throws(()=>value(rounds,h),RangeError);
  for(const w of [-.1,1.1,NaN,'0'])assert.throws(()=>value(rounds,1,w),RangeError);
  assert.throws(()=>value(rounds.slice(0,2),3),RangeError);
});
