'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-selection-stats');
const {compare}=GenesisSelectionStats;
const family=(i,n=1)=>Array.from({length:16},(_,k)=>k===i?n:0);
const empty=()=>new Uint32Array(16);

test('extinct worlds are counted separately and active worlds get equal weight',()=>{
 const samples=[family(2,10000),empty(),family(7,1)];
 const saved=structuredClone(samples);
 const result=compare(samples);
 assert.deepEqual(result.means,[.5,.5,0,0]);
 assert.equal(result.spread,.5);
 assert.equal(result.used,2);
 assert.equal(result.extinct,1);
 assert.deepEqual(samples,saved);
 assert.deepEqual(compare([empty(),empty()]),{means:null,spread:null,p:null,used:0,extinct:2,iterations:999})
});

test('one prolific founder is no evidence of repeated selection across worlds',()=>{
 const result=compare([family(13,50000)]);
 assert.equal(result.spread,1);
 assert.equal(result.p,1);
 const balanced=compare([family(0),family(4),family(8),family(12)]);
 assert.deepEqual(balanced.means,[.25,.25,.25,.25]);
 assert.equal(balanced.p,1)
});

test('repeated concentration across independently relabelled worlds reaches the plus-one floor',()=>{
 const samples=Array.from({length:16},(_,i)=>family(4+i%4));
 const result=compare(samples,{seed:0,iterations:199});
 assert.equal(result.spread,1);
 assert.equal(result.p,1/200)
});

test('permutations keep exactly four founders per label and are repeatable',()=>{
 const row=empty();row[0]=row[1]=1;
 // Given the first founder's label, 3 of the remaining 15 share it.
 const result=compare([row]);
 assert.ok(Math.abs(result.p-3/15)<.04);
 assert.deepEqual(result,compare([row],{seed:37,iterations:999}));
 assert.equal(row[0],1);assert.equal(row[1],1)
});

test('invalid family sizes and permutation settings are rejected',()=>{
 for(const row of [[],new Array(16),family(0,-1),family(1,.5),family(2,NaN)]){
  assert.throws(()=>compare([row]),RangeError)
 }
 assert.throws(()=>compare([],{iterations:0}),RangeError)
});
