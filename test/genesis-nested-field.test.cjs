'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-relay',
 'genesis-loop','genesis-selection','genesis-ecosystem','genesis-habitat-events','genesis-habitat',
 'genesis-sense','genesis-sense-study','genesis-inner','genesis-inner-study','genesis-agency',
 'genesis-choice','genesis-choice-study','genesis-motive','genesis-motive-study','genesis-meta',
 'genesis-meta-study','genesis-subject','genesis-subject-study','genesis-other','genesis-other-study',
 'genesis-culture','genesis-culture-study','genesis-idea','genesis-idea-study',
 'genesis-inquiry','genesis-inquiry-study','genesis-unseen','genesis-unseen-study','genesis-nested-field']){
 require('../src/'+name)
}
const F=GenesisNestedField;
const origin=[.6,-.7,.3,-.4,.2,.15,-.35,.7];
const law=[.3,-.5,.8,-.6,.45,-.31,.19,.11,.2,.25,-.46,.4,.5,.12,.05,.9];

test('a new field evolves from exactly the same recurrence, including steps after twelve',()=>{
 const early=GenesisUnseen.trace({origin,law});
 const late=GenesisUnseen.trace({origin:early.at(-1),law});
 let state=origin;
 for(const expected of early.slice(1).concat(late.slice(1))){
  state=F.advance(state,law);
  assert.deepEqual(state,expected)
 }
 const child=F.form({seed:37,origin,law});
 assert.deepEqual(child.state,state);
 assert.deepEqual(child.frames.map(f=>f.t),[1,6,12,18,24]);
 for(const f of child.frames){
  assert.ok(f.light instanceof Float32Array&&f.light.length===144*96);
  assert.ok(f.error<1e-7)
 }
});

test('same seed and origin isolate the effect of the matrix on matter and usable founders',()=>{
 const common={seed:3,origin:Array(8).fill(1)};
 const a=F.form({...common,law:Array(16).fill(1)});
 const b=F.form({...common,law:Array(16).fill(0)});
 assert.deepEqual(a.frames[0],b.frames[0]);
 assert.notDeepEqual(a.frames.at(-1).light,b.frames.at(-1).light);
 assert.ok(a.active>0);
 assert.equal(a.viable,0);
 assert.deepEqual(a.cohort,[]);
 assert.ok(b.viable>0);
 assert.equal(b.cohort.length,Math.min(b.viable,4));
 assert.equal(new Set(b.cohort.map(v=>v.cell)).size,b.cohort.length);
 for(const v of b.cohort){
  assert.ok(v.cell>=0&&v.cell<192);
  assert.equal(GenesisLoop.run(v.ring,{record:false}).completed,8)
 }
});

test('zero state reproduces the unmodulated field and maps each viable region into its own cell',()=>{
 const f=F.form({seed:37,origin:Array(8).fill(0),law});
 const model=GenesisModel.create({seed:37});
 let last;
 for(let i=0;i<24;i++)last=model.advance();
 assert.deepEqual(f.frames.at(-1).light,last.light);
 const history=GenesisTrace.scan([last]).history[0];
 assert.deepEqual(f.cohort.map(({cell,...c})=>c),GenesisSelection.origins(history));
 assert.deepEqual(f.cohort.map(v=>v.cell),[0,4,101,151])
});

test('nested fields reject malformed parameters and out-of-range rates',()=>{
 for(const patch of [{seed:0},{seed:1000},{origin:origin.slice(1)},{law:Array(16)},{law:law.map(()=>NaN)}])
  assert.throws(()=>F.form({seed:37,origin,law,...patch}),RangeError);
 const m=GenesisModel.create({},()=>({feed:Infinity,fade:62}));
 m.advance();
 assert.throws(()=>m.advance(),RangeError)
});
