'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-inner-study');
const {replay,forecast,novelty}=GenesisInnerStudy;
const E=[1,0,0,0],S=[0,1,0,0],W=[0,0,1,0],N=[0,0,0,1],silent=[0,0,0,0];
const mix=[1,1,0,0],last=[E,S,W,N,mix,[0,0,1,1]];
const past=Array(6).fill(silent).concat(last);
const scale=(v,k)=>Float64Array.from(v,x=>x*k);

test('replay locates the best chronological window and uses direction shares, not amplitudes',()=>{
 const dream=[N,N,N,...last.map((v,i)=>scale(v,1/(i+1)))];
 const a=replay(past,dream);
 assert.equal(a.start,3);
 assert.equal(a.loss,0);
 assert.equal(a.hold,5/6);
 assert.equal(a.rank,1/720);
 assert.ok(a.hit);
 assert.deepEqual(last,past.slice(-6))
});

test('the permutation null also searches every window and counts ties and repeated indices',()=>{
 const reverse=last.slice().reverse();
 // Every window spanning the join repeats the middle contact.
 assert.equal(replay(past,last.concat(reverse)).rank,2/720);
 const same=Array(12).fill(E);
 assert.deepEqual(replay(same,same),{start:0,loss:0,rank:1,hold:0,hit:false});
 assert.equal(replay(past,Array(8).fill([.02,.31,.22,.45])).rank,1);
 const repeated=[E,E,E,S,S,S];
 assert.equal(replay(same.slice(0,6).concat(repeated),repeated).rank,36/720)
});

test('forecast fixes the immediate four beats and weights non-silent historical shares equally',()=>{
 const history=Array(6).fill(silent).concat(Array(3).fill(scale(E,80)),Array(3).fill(S));
 const east=Array(4).fill(E),south=Array(4).fill(S);
 assert.deepEqual(forecast(history,east.concat(silent),east),{loss:0,hold:2,mean:.5,win:true});
 assert.deepEqual(forecast(history,south.concat(east),east),{loss:2,hold:2,mean:.5,win:false});
 assert.equal(forecast(history,Array(4).fill(mix),east).win,false);
 assert.equal(forecast(history,south,south).win,false)
});

test('missing or silent target beats cannot count as replay or a successful forecast',()=>{
 const four=last.slice(0,4);
 for(const invalid of [silent,[NaN,1,2,3],[-1,2,3,4],[1,1,2]]){
  const bad=[invalid,...four.slice(1)];
  assert.equal(replay(past,last.concat([invalid])),null);
  assert.equal(forecast(past,bad,four),null);
  assert.equal(forecast(past,four,bad),null)
 }
 assert.equal(replay(past,last.slice(1)),null);
 assert.equal(forecast(past,four,[]),null);
 assert.equal(forecast(past,four.slice(0,3),four),null)
});

test('novelty reports nearest original indices, ignores silent history and treats silent waves as zero',()=>{
 const history=Array(10).fill(silent).concat([E,S]);
 const dream=[silent,E,[1,3,0,0],[0,2,2,0],scale(S,7)];
 assert.deepEqual(novelty(history,dream),{index:3,distance:.5,near:11,series:[0,0,.25,.5,0]});
 assert.equal(novelty(history,[N]).distance,1);
 assert.deepEqual(novelty(history,[silent]),{index:0,distance:0,near:null,series:[0]});
 assert.equal(novelty([silent],dream),null)
});
