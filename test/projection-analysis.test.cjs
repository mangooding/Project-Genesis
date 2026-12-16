'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/projection-model.js');
require('../src/projection-analysis.js');
const {pair,profile,recover}=ProjectionAnalysis;
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-10,`${x} differs from ${y}`);

test('a zero projection gives no unique w, while the second view can separate a conjugate pair',()=>{
 const xyz=[1,0,0];
 const unseen=recover(xyz,xyz,{});
 assert.equal(unseen.estimate,null);
 assert.equal(unseen.strength,0);
 const p=pair([...xyz,.8],{xw:90});
 near(p.actual,1.6);near(p.visible,1.6);
 assert.deepEqual(p.fits.map(item=>item.estimate),[.8,-.8]);
 const same=pair([...xyz,0],{xw:25});
 assert.equal(same.visible,0);near(same.fits[0].estimate,0);
});

test('two measured shadows recover signed depth and triple rotations preserve the visibility bound',()=>{
 for(const angles of [{xw:2},{yw:-36},{zw:63},{xw:32,yw:45,zw:-22}]){
  const p=pair([-1,3,.3,-1.6],angles);
  near(p.fits[0].estimate,-1.6);near(p.fits[1].estimate,1.6);
  near(p.fits[0].error,0);
  near(p.visible,p.fits[0].strength*p.actual);
  assert.ok(p.visible<=p.actual+1e-10);
 }
 const offAxis=recover([0,0,0],[-2,1,0],{xw:90});
 near(offAxis.estimate,2);near(offAxis.error,1)
});

test('the 24-cell has distinct slices exactly at and just after vertex levels',()=>{
 const {vertices,edges}=ProjectionModel.solid('cell24');
 const knots=profile(vertices,edges);
 assert.deepEqual(knots.map(k=>[k.w,k.at,k.after]),[[-2,0,0],[-1,6,24],[0,12,24],[1,6,0],[2,0,null]])
});
