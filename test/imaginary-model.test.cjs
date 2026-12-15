'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../src/imaginary-model.js');
const {simulate,resolveFree} = ImaginaryModel;
const pulse = Object.freeze({id:1, side:'A', t:16, kind:'pulse'});
const look = Object.freeze({id:2, side:'B', t:20, kind:'look'});
const near = (x,y) => assert.ok(Math.abs(x-y) < 1e-10, x+' vs '+y);

test('small signals survive attenuation while a perpendicular detector reads zero', () => {
  const run = simulate({events:[pulse],delay:1,gain:.1,phase:45,angle:45});
  const z = run.b[63];
  assert.ok(z.abs>0 && Math.abs(z.abs/1e-47-1)<1e-12);
  assert.equal(z.projection,0);
  assert.equal(simulate({events:[pulse],gain:1,phase:45,delay:1}).a[18].re,0);
});

test('quarter turns preserve amplitude at unit gain, even when a projection vanishes', () => {
  const options = {events:[pulse], gain:1};
  const run = simulate(options);
  assert.equal(run.a.length,64);
  assert.equal(run.b.length,64);
  assert.deepEqual(run.k,{re:0,im:1});
  assert.equal(run.a[16].re,1);
  assert.equal(run.b[20].abs,1);
  assert.equal(run.b[20].projection,0);
  assert.equal(run.a[24].re,-1);
  assert.equal(run.b[28].im,-1);
  assert.equal(run.a[32].re,1);
  assert.equal(run.a[32].terms[0].hops,4);
  assert.equal(run.a[32].terms[0].source,pulse);
  near(simulate({...options, angle:90}).b[20].projection,1);
  near(simulate({...options, angle:45}).b[20].projection,Math.SQRT1_2);
});

test('reversed signals precede their source and stop at the time boundary', () => {
  const {a,b,dAB,dBA} = simulate({events:[pulse], mode:'reverse'});
  assert.equal(dAB,-4);
  assert.equal(dBA,-4);
  near(b[12].im,.8);
  near(a[8].re,-.64);
  near(a[0].re,.8**4);
  assert.equal(b[20].abs,0);
  assert.equal(b[60].terms.length,0);
});

test('keeping all individual terms supports destructive interference and event omission', () => {
  const events = Object.freeze([pulse,look]);
  const options = {events, gain:1, phase:-90};
  const result = simulate(options);
  assert.equal(result.b[20].terms.length,2);
  assert.equal(result.b[20].abs,0);
  assert.equal(result.a[24].abs,0);
  assert.equal(simulate({...options, omit:1}).b[20].im,1);
  assert.equal(simulate({...options, omit:2}).b[20].im,-1);
  assert.equal(simulate({...options, gain:0}).b[20].terms.length,1);
});

test('closed pairs satisfy both original equations for arbitrary rotation and both sources', () => {
  const events = [pulse,{...look,t:12}];
  const {a,b,k,dAB,dBA} = simulate({events, mode:'loop', phase:37, gain:.93});
  assert.equal(dAB,-4);
  assert.equal(dBA,4);
  const A = a[16], B = b[12];
  near(A.re,1+k.re*B.re-k.im*B.im);
  near(A.im,k.im*B.re+k.re*B.im);
  near(B.re,k.re*A.re-k.im*A.im);
  near(B.im,1+k.im*A.re+k.re*A.im);
  for (const v of [A,B]) {
    assert.deepEqual(v.terms.map(x=>x.hops),[0,1]);
    near(v.terms[0].re+v.terms[1].re,v.re);
    near(v.terms[0].im+v.terms[1].im,v.im);
  }
  near(simulate({events:[pulse],mode:'loop',gain:1}).a[16].re,.5);
  assert.equal(simulate({events,mode:'loop',gain:.99999,phase:0}).a[16].status,'ok');
});

test('singular pairs expose contradictions and unforced freedom without changing open endpoints', () => {
  const events = [pulse,{...pulse,id:3,t:0},{...look,t:63}];
  const run = simulate({events,mode:'loop',phase:0,gain:1});
  for (const v of [run.a[16],run.b[12]]) {
    assert.equal(v.status,'inconsistent');
    assert.equal(v.terms[0].re,1);
  }
  for (const v of [run.a[7],run.b[3]]) assert.equal(v.status,'free');
  for (const v of [run.a[16],run.b[3]]) {
    for (const key of ['re','im','abs','projection']) assert.equal(v[key],null);
  }
  assert.equal(run.a[0].re,1);
  assert.equal(run.b[63].im,1);
  assert.equal(resolveFree(run,'B',12,2,3),null);
  assert.equal(resolveFree(run,'A',0,2,3),null);
  assert.deepEqual(resolveFree(run,'A',7,2,3),{a:{t:7,re:2,im:3},b:{t:3,re:2,im:3}});
});

test('opposed forcing admits arbitrary self-consistent choices from either side of a loop', () => {
  const events = [pulse,{...pulse,id:2,side:'B',t:12}];
  const run = simulate({events,mode:'loop',phase:180,gain:1});
  assert.equal(run.a[16].status,'free');
  assert.equal(run.b[12].status,'free');
  const expected = {a:{t:16,re:2,im:3},b:{t:12,re:-1,im:-3}};
  assert.deepEqual(resolveFree(run,'A',16,2,3),expected);
  assert.deepEqual(resolveFree(run,'B',12,-1,-3),expected);
  assert.equal(run.a[16].re,null);
  assert.equal(run.b[12].im,null);
});
