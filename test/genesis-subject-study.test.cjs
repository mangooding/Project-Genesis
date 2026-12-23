'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-subject-study');
const {survey}=GenesisSubjectStudy;
const x=[1,-1,0,0],y=[0,0,1,-1],zero=[0,0,0,0];
const affine=(v,s,b=0)=>Float64Array.from(v,z=>s*z+b);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,a+' != '+b);
function row(id,{t=10,family=1,pattern='A',memory=x,structure=x,contest=zero,law=zero}={}){
 return {id,t,family,decision:{pattern,memory,packet:{structure,contest,law}}}
}
function observe(log,births={}){
 const ancestry=new Map(log.map(r=>[r.id,{born:births[r.id]??1}]));
 return survey({log,ancestry}).pairs
}

test('pairing is greedy by age within time and fingerprint, independent of family and signal agreement',()=>{
 const log=[row(6),row(1),row(4,{family:2}),row(2),row(5),row(3),row(7),
  row(8,{pattern:'B'}),row(9,{t:11}),{id:10,t:10,decision:null}];
 const births={1:8,2:7,3:4,4:2,5:2,6:1,7:1,8:7,9:8};
 // Age two is too young. Age three is isolated. Age six pairs with the
 // lower-numbered of the age-eight circuits; the final age-nine has no mate.
 const order=pairs=>pairs.map(p=>[p.a.id,p.b.id]);
 assert.deepEqual(order(observe(log,births)),[[3,4],[5,6]]);
 assert.deepEqual(order(observe(log.slice().reverse(),births)),[[3,4],[5,6]]);
 assert.deepEqual(observe([row(1),row(1)]),[])
});

test('own and swapped scores use prior memories and the raw sum before channel normalization',()=>{
 const a=row(1,{memory:affine(x,.3,.1),structure:affine(x,.5,.2),contest:affine(y,.25)});
 const b=row(2,{memory:affine(y,.6,-.2),structure:affine(y,.5,-.1),contest:affine(x,.25)});
 const copy=structuredClone([a,b]);
 const [p]=observe([a,b]);
 assert.equal(p.a,a);assert.equal(p.b,b);
 close(p.all.own,2/Math.sqrt(5));close(p.all.cross,1/Math.sqrt(5));
 close(p.all.delta,1/Math.sqrt(5));
 close(p.structure.delta,1);close(p.contest.delta,-1);assert.equal(p.law,null);
 assert.deepEqual([a,b],copy)
});

test('exchanging the observations reverses the result without changing the memory assignment',()=>{
 const a=row(1),b=row(2,{memory:y,structure:y});
 const [original]=observe([a,b]);
 const [swapped]=observe([row(1,{structure:y}),row(2,{memory:y})]);
 close(original.all.own,swapped.all.cross);
 close(original.all.cross,swapped.all.own);
 close(swapped.all.delta,-1);
 assert.ok(original.all.delta>0)
});

test('equal evidence remains a tie and later measurements cannot rewrite an earlier comparison',()=>{
 const earlier=[row(1),row(2,{structure:y})];
 const [p]=observe(earlier);
 assert.equal(p.all.delta,0);assert.equal(p.structure.delta,0);
 close(p.all.own,.5);close(p.all.cross,.5);
 const later=[row(1,{t:11,memory:y}),row(2,{t:11,structure:y})];
 const result=observe(earlier.concat(later));
 assert.deepEqual(result[0],p);close(result[1].all.delta,-1)
});

test('zero norm cancels the preselected pair, without recycling its partner or dropping valid channels',()=>{
 const log=[
  row(1,{memory:[.3,.3,.3,.3]}),row(2),
  row(3,{contest:affine(x,-1)}),row(4),
  row(5,{structure:zero,law:x}),row(6,{memory:y,law:y})
 ];
 const pairs=observe(log);
 assert.deepEqual(pairs.map(p=>[p.a.id,p.b.id]),[[5,6]]);
 assert.equal(pairs[0].structure,null);assert.equal(pairs[0].contest,null);
 close(pairs[0].law.delta,1);assert.ok(pairs[0].all.delta>0)
});
