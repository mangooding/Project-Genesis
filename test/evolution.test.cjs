'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/life-model.js');
require('../src/evolution-model.js');
const {limit,capacity,defaults,founders,simulate}=EvolutionModel;

test('evolution imports the living cohort and never repopulates an empty world',()=>{
  const life=LifeModel.simulate(),source=life[30],start=founders(source);
  assert.deepEqual(start,founders());
  assert.deepEqual(start.map(u=>u.trait),[4,4,3,5,3,5,3,5,4,4]);
  const late=founders(life[180]);
  assert.deepEqual(late.map(u=>u.root),life[180].units.map(u=>u.id));
  const dead=LifeModel.simulate(undefined,{cut:30})[39];
  const history=simulate(founders(dead));
  assert.equal(history.length,limit+1);
  assert.ok(history.every(f=>!f.units.length&&!f.roots&&!f.mutations&&f.mean===null));
});

test('every descendant traces back one generation and inherits its root and a nearby trait',()=>{
  const start=founders(),copy=structuredClone(start),history=simulate(start);
  assert.deepEqual(start,copy);
  assert.deepEqual(history[0].units,start);
  const ids=new Set(start.map(u=>u.id));
  for(let t=1;t<=limit;t++){
    const prev=history[t-1],f=history[t];
    assert.equal(f.units.length,capacity);
    assert.ok(f.roots<=prev.roots);
    assert.equal(f.roots,new Set(f.units.map(u=>u.root)).size);
    assert.equal(f.mutations,f.units.filter(u=>u.delta!==0).length);
    assert.deepEqual(f.counts,Array.from({length:9},(_,i)=>f.units.filter(u=>u.trait===i).length));
    assert.equal(f.mean,f.units.reduce((sum,u)=>sum+u.trait,0)/capacity);
    for(const u of f.units){
      const p=prev.units.find(x=>x.id===u.parent);
      assert.ok(p&&!ids.has(u.id));
      ids.add(u.id);
      assert.equal(u.root,p.root);
      assert.ok([0,1,-1].includes(u.delta));
      assert.equal(u.trait,p.trait+u.delta);
      assert.ok(u.trait>=0&&u.trait<=8);
    }
  }
});

test('changing the light affects only the draw at the switch and subsequent generations',()=>{
  const a=simulate(),b=simulate(undefined,{flip:limit+1});
  assert.deepEqual(a.slice(0,defaults.flip),b.slice(0,defaults.flip));
  assert.equal(a[defaults.flip].target,8);
  assert.equal(b[defaults.flip].target,0);
  assert.ok(a[defaults.flip-1].mean<1&&a[limit].mean>7&&b[limit].mean<1);
  const back=simulate(undefined,{reverse:true});
  assert.ok(back[defaults.flip-1].mean>7&&back[limit].mean<1);
  const fixed=simulate(undefined,{mutation:0});
  assert.ok(fixed.every(f=>!f.mutations&&f.units.every(u=>u.trait>=3&&u.trait<=5)));
  assert.equal(fixed[limit].mean,3);
});

test('neutral draws replay exactly and do not depend on light or mutation draws',()=>{
  const settings={selection:false,seed:1024};
  const a=simulate(undefined,settings),b=simulate(undefined,{...settings,reverse:true,flip:7});
  const c=simulate(undefined,{...settings,mutation:0});
  assert.deepEqual(a,simulate(undefined,settings));
  assert.notDeepEqual(a,simulate(undefined,{...settings,seed:1025}));
  for(let t=1;t<=limit;t++){
    assert.deepEqual(a[t].units,b[t].units);
    assert.deepEqual(a[t].units.map(u=>u.parent),c[t].units.map(u=>u.parent));
  }
});

test('outward changes at the spectrum endpoints do not count as mutations',()=>{
  const first=trait=>simulate([{id:71,trait}],{mutation:100})[1];
  const low=first(0),high=first(8),middle=first(4);
  assert.equal(middle.mutations,capacity);
  assert.ok(low.mutations>0&&high.mutations>0);
  assert.equal(low.mutations+high.mutations,capacity);
  assert.equal(low.mutations,low.counts[1]);
  assert.equal(high.mutations,high.counts[7]);
});

test('the model rejects invalid controls, traits and ambiguous founder ids',()=>{
  for(const bad of [{seed:-1},{mutation:101},{flip:0},{flip:50},{selection:0},{reverse:1}]){
    assert.throws(()=>simulate([],bad),RangeError);
  }
  assert.throws(()=>simulate([{id:1,trait:9}]),RangeError);
  assert.throws(()=>simulate([{id:1,trait:2},{id:1,trait:3}]),RangeError);
});
