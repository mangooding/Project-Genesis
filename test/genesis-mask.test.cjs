'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const module of ['dao-model','genesis-model','genesis-mask'])require('../src/'+module);
const {width:W,height:H}=GenesisModel;
const {match}=GenesisMask;
function region(points,x=0,y=0){
 const cells=Int32Array.from(points,([i,j])=>((y+j+H)%H)*W+(x+i+W)%W);
 return {cells}
}
const elbow=[[0,0],[0,1],[1,1],[2,1],[2,2]];

test('integer registration separates original overlap from the best translated overlap',()=>{
 const a=region(elbow,10,10),b=region(elbow,11,10);
 const before=structuredClone([a,b]);
 assert.deepEqual(match(a,b),{score:1,common:5,overlap:2,dx:1,dy:0});
 assert.deepEqual(match(b,a),{score:1,common:5,overlap:2,dx:-1,dy:0});
 assert.deepEqual(match(a,a),{score:1,common:5,overlap:5,dx:0,dy:0});
 assert.deepEqual([a,b],before)
});

test('a shape crossing both seams matches exactly only under periodic translation',()=>{
 const a=region(elbow,-1,-1),b=region(elbow,3,2);
 assert.deepEqual(match(a,b),{score:1,common:5,overlap:0,dx:4,dy:3});
 assert.ok(match(a,b,false).score<1);
 const c=region(elbow,0,0),d=region(elbow,W-4,H-3);
 assert.deepEqual(match(c,d,false),{score:1,common:5,overlap:0,dx:W-4,dy:H-3});
 assert.deepEqual(match(c,d),{score:1,common:5,overlap:0,dx:-4,dy:-3})
});

test('Dice penalises both unequal sizes and rotation without scaling the mask',()=>{
 const line=region([[0,0],[1,0],[2,0]]),long=region([[0,0],[1,0],[2,0],[3,0],[4,0]]);
 assert.deepEqual(match(line,long),{score:.75,common:3,overlap:3,dx:0,dy:0});
 assert.equal(match(line,region([[0,0],[0,1],[0,2]])).score,1/3);
 assert.throws(()=>match(region([]),line),RangeError)
});

test('ties prefer short shifts, then smaller y and x, including half-period shifts',()=>{
 const a=region([[0,0]],5,5);
 const targets=[[4,0],[0,1],[1,0],[-1,0]];
 for(const order of [targets,targets.slice().reverse()]){
  assert.deepEqual(match(a,region(order,5,5)),{score:.4,common:1,overlap:0,dx:-1,dy:0})
 }
 assert.deepEqual(match(a,region([[W/2,H/2]],5,5)),{score:1,common:1,overlap:0,dx:-W/2,dy:-H/2})
});
