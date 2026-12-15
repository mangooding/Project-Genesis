'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../src/micro-engine.js');
require('../src/micro-analysis.js');
const P=MicroPhysics, A=MicroAnalysis;
function near(a,b,tol=1e-9){assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`)}
test('the normalized detector uses the electron wavelength and 1 m baseline',()=>{
 const z=P.distribution();near(z.lambda,.122643);near(z.fringe,1.22643);
 for(const energy of [20,100,500])for(const width of [8,50])for(const phase of [0,Math.PI/2,Math.PI]){
  const {pdf}=P.distribution({phase,energy,width});
  near(pdf.reduce((a,b)=>a+b,0),1);
  assert.ok(pdf.every(v=>v>=0));
 }
 near(P.distribution({energy:400}).fringe,z.fringe/2)
});
test('changing phase moves maxima and full path marking erases interference',()=>{
 const a=P.distribution(),b=P.distribution({phase:Math.PI});
 assert.ok(a.pdf[150]>a.pdf[140]);near(b.pdf[150],0);
 assert.deepEqual(P.distribution({slits:'single'}).pdf,P.distribution({phase:1.3,visibility:0}).pdf);
 for(let j=0;j<150;j++)near(a.pdf[j],a.pdf[300-j]);
 assert.throws(()=>P.distribution({visibility:1.1}),RangeError)
});
test('reproducible sampling and inference use only geometry, phase and hits',()=>{
 for(const v of [0,.45,.8,1]){
  const shape={energy:100,width:20,spacing:100,phase:.2,slits:'both'};
  const {pdf}=P.distribution({...shape,visibility:v});
  const random=P.sampler(pdf,42),repeat=P.sampler(pdf,42);
  const sample=Array.from({length:10000},random);
  assert.deepEqual(sample.slice(0,12),Array.from({length:12},repeat));
  const r=A.estimate(shape,sample);
  assert.deepEqual(r,A.estimate({...shape,visibility:123,marker:123},sample));
  near(parseFloat(r[0][1].slice(4)),v,.05);
  near(parseFloat(r[2][1].slice(4)),v,.05);
  assert.equal(A.estimate({...shape,slits:'single'},sample)[0][1],'不可辨识');
 }
});
test('scattering observables invert to the incident parameters and conserve invariant mass',()=>{
 for(const E of [2,20,80])for(const deg of [3,24,130])for(const x of [.05,.3,1]){
  const theta=deg*Math.PI/180;
  const z=P.scatter({E,theta,x}),r=A.reconstruct(E,theta,z.Ep);
  near(z.nu+z.Ep,E);near(z.q2,4*E*z.Ep*Math.sin(theta/2)**2);
  near(r.x,x);near(r.W,z.W);near(r.resolution,z.resolution);
  near(z.W**2,P.M**2+2*P.M*z.nu-z.q2);
  if(x===1){near(z.W,P.M);assert.equal(A.category(z),'弹性散射')}
 }
 assert.equal(A.category(P.scatter({E:20,theta:24*Math.PI/180,x:.999})),'未达阈值');
 assert.throws(()=>P.scatter({E:2,theta:.3,x:1.1}),RangeError)
});
test('scans reject inelastic events below threshold and do not fabricate DIS at low energy',()=>{
 for(const E of [2,2.1,2.25,3,20,80]){
  const data=P.scan(E,42,180);assert.deepEqual(data,P.scan(E,42,180));
  for(const z of data)assert.ok(z.elastic||z.W>=P.threshold);
  assert.ok(data.some(z=>z.elastic));
  if(E===2)assert.ok(!data.some(z=>A.category(z)==='深度非弹性'));
  if(E>=20)assert.ok(data.some(z=>A.category(z)==='深度非弹性'))
 }
});
