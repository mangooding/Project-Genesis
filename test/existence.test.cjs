'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/relation-model.js');
require('../src/awareness-model.js');
require('../src/laws-model.js');
require('../src/existence-model.js');
const {simulate,inspect}=ExistenceModel;
const edges=[[0,1,1],[1,2,1],[2,3,1],[3,6,1]];
const none={first:null,peak:0};

test('a signal survives the vanished star and arrives two beats later',()=>{
  const sim=simulate({edges});
  assert.equal(sim.gone[1][1],.9);
  assert.equal(sim.gone[2][2],.81);
  assert.equal(sim.never[2][2],0);
  assert.deepEqual(inspect(sim,{until:3}).trace,none);
  const evidence=inspect(sim,{from:4,until:4});
  assert.equal(evidence.trace.first,4);
  assert.ok(Math.abs(evidence.trace.peak-.6561)<1e-12);
  assert.deepEqual(evidence.total,evidence.trace);
  assert.deepEqual(evidence.presence,none);
  assert.deepEqual(inspect(sim,{from:5}).trace,none);
  assert.deepEqual(inspect(sim).trace,evidence.trace);
  assert.equal(inspect(sim,{observer:2}).trace.first,2);
});

test('all eight laws match 08 for a surviving star and one absent from the start',()=>{
  const links=[...edges,[0,3,-1],[1,6,1],[3,1,-1]];
  const original=structuredClone(links);
  for(let mask=0;mask<=7;mask++){
    const options={edges:links,mask};
    const {stay,gone,never}=simulate({...options,cut:0});
    assert.deepEqual(stay,LawsModel.simulate(options).plusFrames);
    assert.deepEqual(never,LawsModel.simulate({...options,edges:links.filter(([a,b])=>a!==1&&b!==1)}).plusFrames);
    assert.deepEqual(gone,never);
    assert.equal(stay.length,13);
    assert.ok(stay.every(row=>row.length===12));
    const late=simulate({...options,cut:12});
    assert.deepEqual(late.gone.slice(0,12),stay.slice(0,12));
    assert.equal(late.gone[12][1],0);
    assert.deepEqual(inspect(late).presence,none);
  }
  assert.deepEqual(links,original);
});

test('at the cut, arriving light vanishes only at the removed node and later shares use the new graph',()=>{
  const fork=[[0,1,1],[0,6,1]];
  const sim=simulate({edges:fork,gain:1,mask:0,cut:1});
  assert.equal(sim.gone[1][1],0);
  assert.equal(sim.gone[1][6],.5);
  assert.equal(sim.gone[2][0],.5);
  assert.equal(sim.gone[3][6],.5);
  assert.equal(sim.never[1][6],1);
  const later=simulate({edges:fork,gain:1,mask:0,cut:2});
  assert.equal(later.gone[3][6],1);
  assert.equal(later.stay[3][6],.5);
  assert.deepEqual(inspect(later).presence,{first:3,peak:.5});
});

test('removing a star does not refresh spent single-response nodes',()=>{
  const sim=simulate({edges:[[0,1,1],[0,2,1],[2,1,1],[2,6,-1]],gain:1,mask:4,cut:1});
  assert.equal(sim.gone[2][0],0);
  assert.equal(sim.gone[2][6],-.25);
  assert.deepEqual(sim.gone[3],Array(12).fill(0));
});

test('a side branch is immaterial to every B0 goal yet leaves evidence at A3',()=>{
  const links=[...edges.slice(0,3),[0,6,1]];
  const sim=simulate({edges:links});
  assert.deepEqual(inspect(sim),{trace:none,presence:none,total:none});
  assert.equal(inspect(sim,{observer:3}).trace.first,3);
  for(const goal of ['light','self','quiet']){
    const score=edges=>LawsModel.simulate({edges,mask:5,goal}).score;
    assert.equal(score(links),score(links.filter(edge=>!edge.slice(0,2).includes(1))));
  }
});

test('cancellation can make silence evidence of a missing star',()=>{
  const sim=simulate({edges:[[0,1,1],[0,2,1],[1,6,1],[2,6,-1]]});
  assert.equal(sim.gone[2][6],0);
  assert.equal(sim.never[2][6],-.81);
  assert.equal(inspect(sim).trace.first,2);
});

test('relative tolerance rejects roundoff but preserves an isolated faint trace',()=>{
  const sim=simulate({edges,gain:1e-5});
  assert.equal(inspect(sim).trace.first,4);
  sim.never[4][6]=sim.gone[4][6]*(1+Number.EPSILON);
  assert.deepEqual(inspect(sim).trace,none);
});

test('reject source removal, overlapping observers, invalid laws and invalid observation windows',()=>{
  for(const args of [{node:0},{node:6},{node:12},{observer:0},{observer:12},{cut:-1},{cut:13},{cut:1.5},{mask:8},{gain:2}]){
    assert.throws(()=>simulate({edges,...args}),RangeError);
  }
  const sim=simulate({edges});
  for(const args of [{observer:0},{observer:12},{from:1,until:0},{until:13},{from:-1},{until:.1}]){
    assert.throws(()=>inspect(sim,args),RangeError);
  }
});
