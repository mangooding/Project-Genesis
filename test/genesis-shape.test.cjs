'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const module of ['dao-model','genesis-model','genesis-shape'])require('../src/'+module);
const {width:W,height:H}=GenesisModel;
const {measure,average,distance}=GenesisShape;

function region(points,x=0,y=0,brightness=.25){
 const cells=Int32Array.from(points,([i,j])=>((y+j+H)%H)*W+(x+i+W)%W);
 return {cells,area:cells.length,light:cells.length*brightness}
}

test('translation across both seams preserves shape without changing the cell list',()=>{
 const points=[[0,0],[0,1],[1,1],[2,1],[2,2]];
 const local=region(points,45,32),wrapped=region(points,-1,-1);
 const initial=structuredClone(wrapped);
 assert.deepEqual(measure(local),measure(local,false));
 assert.deepEqual(measure(local),measure(wrapped));
 assert.notDeepEqual(measure(local),measure(wrapped,false));
 assert.deepEqual(wrapped,initial)
});

test('moments distinguish horizontal, vertical and oblique regions from isotropic ones',()=>{
 const line=[[0,0],[1,0],[2,0]];
 const h=measure(region(line)),v=measure(region(line.map(([x,y])=>[y,x])));
 assert.deepEqual(h,{a:1,b:0,brightness:.25});
 assert.deepEqual(v,{a:-1,b:0,brightness:.25});
 assert.equal(distance(h,v),1);
 assert.equal(distance(h,measure(region(line,2,3,.5))),0);
 assert.deepEqual(measure(region([[0,0],[1,0],[1,1]])),{a:0,b:.5,brightness:.25});
 for(const points of [[[0,0]],[[0,0],[0,1],[1,0],[1,1]],[[0,0],[1,0],[-1,0],[0,1],[0,-1]]]){
  assert.deepEqual(measure(region(points)),{a:0,b:0,brightness:.25})
 }
});

test('averaging preserves brightness and both shape coordinates independently',()=>{
 const values=Object.freeze([Object.freeze({a:1,b:0,brightness:.5}),Object.freeze({a:0,b:-.5,brightness:.25})]);
 assert.deepEqual(average(values),{a:.5,b:-.25,brightness:.375});
 assert.throws(()=>average([]),RangeError);
 assert.throws(()=>measure(region([])),RangeError)
});
