'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../src/relation-model.js');
const {simulate} = RelationModel;
const near = (x,y) => assert.ok(Math.abs(x-y)<1e-12,x+' vs '+y);
const diamond = sign => [[0,1,1],[0,2,1],[1,6,1],[2,6,sign]];

test('disconnected components and isolated sources have no receiver signal',()=>{
  const run = simulate({edges:[[1,6,1]]});
  assert.equal(run.frames.length,64);
  assert.ok(run.frames.every(row=>row.length===12));
  assert.equal(run.distance,null);
  assert.deepEqual(run.path,[]);
  assert.equal(run.first,null);
  assert.equal(run.frames[16][0],1);
  assert.ok(run.frames[17].every(x=>x===0));
});

test('an undirected negative edge flips a pulse twice on a round trip',()=>{
  const edges = Object.freeze([Object.freeze([6,0,-1])]);
  const run = simulate({edges});
  assert.equal(run.distance,1);
  assert.deepEqual(run.path,[0,6]);
  assert.equal(run.first,17);
  assert.equal(run.frames[17][6],-.9);
  near(run.frames[18][0],.81);
  assert.deepEqual(edges,[[6,0,-1]]);
});

test('a direct bridge receives the outgoing share for its source degree',()=>{
  const run = simulate({edges:[[0,1,1],[0,2,1],[0,6,1]]});
  assert.equal(run.degree[0],3);
  assert.equal(run.degree[6],1);
  near(run.frames[17][6],.3);
});

test('two equal routes can add or cancel despite identical graph distance',()=>{
  const bright = simulate({edges:diamond(1)}), dark = simulate({edges:diamond(-1)});
  assert.equal(bright.distance,2);
  assert.equal(dark.distance,2);
  assert.equal(bright.first,18);
  near(bright.frames[18][6],.405);
  assert.equal(dark.first,null);
  assert.ok(dark.frames.every(row=>row[6]===0));
});

test('a longer route can carry the first nonzero signal after shorter routes cancel',()=>{
  const edges = diamond(-1).concat([[0,3,1],[3,4,1],[4,6,1]]);
  const run = simulate({edges,t:2,gain:1,amplitude:-1});
  assert.equal(run.distance,2);
  assert.equal(run.frames[4][6],0);
  assert.equal(run.first,5);
  near(run.frames[5][6],-1/12);
});

test('finite windows, zero gain, weak signals and a zero-distance receiver',()=>{
  const edges = [[0,6,1]];
  assert.equal(simulate({edges,t:62}).first,63);
  assert.equal(simulate({edges,t:63}).first,null);
  assert.equal(simulate({edges,gain:0}).first,null);
  assert.equal(simulate({edges,amplitude:0}).first,null);
  assert.equal(simulate({edges,amplitude:1e-80}).first,17);
  const same = simulate({edges:[],source:4,target:4,t:0});
  assert.equal(same.first,0);
  assert.equal(same.distance,0);
  assert.deepEqual(same.path,[4]);
});

test('reject invalid slots, duplicate edges, self-loops and invalid controls',()=>{
  for (const cfg of [{source:12},{target:-1},{t:64},{t:.5},{gain:1.1},{amplitude:NaN},
    {edges:[[0,0,1]]},{edges:[[0,2,1],[2,0,-1]]},{edges:[[0,2,0]]},{edges:[[0,12,1]]}]) {
    assert.throws(()=>simulate({edges:[],...cfg}),RangeError);
  }
});
