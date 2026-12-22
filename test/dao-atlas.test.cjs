'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','dao-geometry','dao-dynamics','dao-logic','atlas'])require('../src/'+name+'.js');
const {order,models,limit}=Dao;
const {entries,layers,instruments,byKey}=WorldAtlas;

test('five disjoint layers cover all thirty experiments and preserve old routes',()=>{
 const original='projection paradox imaginary memory possibility relation awareness laws will meaning existence identity boundary emergence life evolution symbiosis conflict trust deception'.split(' ');
 assert.deepEqual(entries.slice(0,20).map(e=>e.key),original);
 assert.deepEqual(entries.slice(20).map(e=>e.key),order);
 assert.deepEqual(entries.map(e=>e.id),Array.from({length:30},(_,i)=>i+1));
 assert.deepEqual(layers.map(l=>l.name),['道','法则','结构','涌现','现象']);
 assert.deepEqual(layers.flatMap(l=>l.ids).sort((a,b)=>a-b),entries.map(e=>e.id));
 assert.deepEqual(layers.at(-1).ids,[17,18,19,20]);
 assert.equal(byKey.size,33);
 assert.deepEqual(instruments.map(e=>e.key),['gravity','electron','proton']);
 for(const entry of entries)assert.ok(layers.find(l=>l.key===entry.group).ids.includes(entry.id));
});

test('a signed sum of zero is compatible with an empty or an occupied world',()=>{
 const model=models.void;
 for(const rate of [0,1,6])for(const life of [1,8,12])for(let t=0;t<=limit;t++){
  const [a,b]=model.run(t,[rate,life]).states;
  assert.equal(a.count,0);
  assert.equal(b.count,2*rate*Math.min(t,life));
  assert.equal(b.positive-b.negative,b.net);
  assert.equal(b.net,a.net);
  assert.equal(b.net,0);
 }
});

test('each law exposes two reproducible worlds, a bridge to an existing experiment, and finite results',()=>{
 function finite(x){
  if(typeof x==='number')assert.ok(Number.isFinite(x));
  else if(x&&typeof x==='object')for(const value of Object.values(x))finite(value);
 }
 assert.equal(order.length,10);
 for(const key of order){
  const m=models[key];
  assert.equal(m.worlds.length,2);
  assert.equal(m.controls.length,2);
  assert.ok(m.guide&&m.question&&m.method&&m.bridge&&m.metric);
  assert.ok(byKey.get(m.link)?.id<=20);
  assert.ok(m.start>=0&&m.start<=limit);
  const inputs=m.controls.map(c=>c.value);
  assert.deepEqual(m.run(m.start,inputs),m.run(m.start,inputs));
  for(const values of [inputs,...['max','min'].flatMap(a=>['min','max'].map(b=>[m.controls[0][a],m.controls[1][b]]))]){
   for(let t=0;t<=limit;t++){
    const r=m.run(t,values);
    assert.equal(r.states.length,2);assert.equal(r.readings.length,2);
    assert.ok(r.finding&&r.detail&&r.readings.every(x=>String(x).length));
    assert.doesNotMatch([...r.readings,r.finding,r.detail].join(' '),/undefined|NaN|Infinity/);
    finite(r.states)
   }
  }
 }
});
