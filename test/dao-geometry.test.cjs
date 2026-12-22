'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
globalThis.Dao??={models:{}};
require('../src/dao-geometry.js');
const {infinity,symmetry,recursion}=Dao.models;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} differs from ${b}`);

test('infinity distinguishes an unattainable limit from a later crossing',()=>{
 const result=infinity.run(16,[50,2]);
 assert.notEqual(result.readings[1],'2 格');
 assert.ok(!result.detail.includes('还差 0 格'));
 const [a,b]=infinity.run(8,[80,5]).states;
 assert.equal(a.first,5);assert.equal(a.limit,null);assert.equal(a.arrived,true);
 assert.equal(b.limit,5);assert.equal(b.first,null);assert.ok(b.distance<b.limit);
 const before=infinity.run(14,[81,5]).states[1],after=infinity.run(15,[81,5]).states[1];
 assert.ok(!before.arrived&&before.distance<5);
 assert.ok(after.arrived&&after.distance>5);
 assert.equal(after.first,15)
});

test('arrival computed from the geometric sum matches every finite wavefront',()=>{
 for(let p=50;p<=100;p++)for(let goal=2;goal<=16;goal++){
  const [a,b]=infinity.run(16,[p,goal]).states;
  const first=b.steps.findIndex(d=>d>=goal);
  assert.equal(first,b.first!==null&&b.first<=16?b.first:-1);
  assert.equal(b.arrived,first!==-1);
  for(let i=1;i<=16;i++)near(b.steps[i]-b.steps[i-1],(p/100)**(i-1));
  if(p===100)assert.deepEqual(a,b)
 }
});

test('a zero perturbation stays centered and nonzero displacements respect rotation',()=>{
 for(let t=0;t<=16;t++){
  const [center,right]=symmetry.run(t,[2,0]).states;
  const rotated=symmetry.run(t,[2,107]).states[1];
  near(center.radius,0);near(center.height,1);
  near(symmetry.run(t,[0,359]).states[1].radius,0);
  near(rotated.radius,right.radius);near(rotated.height,right.height);
  near(rotated.x,right.x*Math.cos(107*Math.PI/180));
  near(rotated.y,right.x*Math.sin(107*Math.PI/180));
  assert.ok(right.radius>0&&right.radius<1);
  if(t){
   const past=symmetry.run(t-1,[2,0]).states[1];
   assert.ok(right.radius>past.radius&&right.height<past.height)
  }
 }
 near(symmetry.run(0,[1,0]).states[1].radius,.001);
 assert.ok(symmetry.run(12,[1,0]).states[1].radius>.95)
});

test('recursive counts include the root and stop changing after the cap',()=>{
 for(const k of [2,3,4])for(const cap of [0,3,16]){
  let prev=0;
  for(let t=0;t<=16;t++){
   const [a,b]=recursion.run(t,[k,cap]).states;
   assert.equal(a.total,1+Math.min(t,cap));
   assert.equal(b.frontier,k**Math.min(t,cap));
   assert.equal(b.total-prev,t>cap?0:b.frontier);
   assert.ok(Number.isSafeInteger(b.total));
   prev=b.total
  }
 }
 assert.deepEqual(recursion.run(3,[4,3]).readings,['4','85']);
 assert.deepEqual(recursion.run(16,[4,16]).readings,['17','5726623061'])
});
