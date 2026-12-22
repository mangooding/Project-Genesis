'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/life-model.js');
require('../src/evolution-model.js');
require('../src/symbiosis-model.js');
const {limit,capacity,ringCapacity,pair,simulate}=SymbiosisModel;
const start=pair(),light=n=>({gold:n,blue:n}),stores=f=>f.units.map(u=>[u.gold,u.blue]);

test('the light partners are the lowest and highest distinct individuals from evolution',()=>{
  const sample=EvolutionModel.simulate()[30],saved=structuredClone(sample);
  assert.deepEqual(pair(sample),start);
  assert.deepEqual(start,[{id:942,root:7,trait:2},{id:951,root:7,trait:6}]);
  assert.deepEqual(sample,saved);
  const same=pair({units:[{id:41,root:1,trait:7},{id:15,root:1,trait:7}]});
  assert.deepEqual(same.map(u=>u.id),[15,41]);
  assert.equal(simulate(same).findIndex(f=>!f.alive),5);
  for(const units of [[],[sample.units[0]]]){
    const h=simulate(pair({units}));
    assert.equal(h.length,limit+1);
    assert.ok(h.every(f=>f.units.length===0&&!f.alive&&!f.connected));
  }
});

test('two-way trade keeps both partners alive while a one-way gift delays only the recipient',()=>{
  const mutual=simulate(start);
  assert.ok(mutual.every(f=>f.alive===2&&f.connected));
  assert.deepEqual(mutual[1].units.map(u=>u.sent),[2.1,2.1]);
  assert.deepEqual(mutual[1].deposit,light(2));
  assert.deepEqual(mutual[8].ring,light(16));
  const alone=simulate(start,{a:0,b:0});
  assert.equal(alone.findIndex(f=>!f.alive),9);
  assert.deepEqual(stores(alone[8]),[[8,0],[0,8]]);
  for(const a of [0,70]){
    const one=simulate(start,{a,b:70-a});
    assert.equal(one.findIndex(f=>f.alive===1),9);
    assert.equal(one[9].units[a?1:0].alive,true);
    assert.equal(one.findIndex(f=>f.alive===0),18);
    assert.ok(one.every(f=>!f.ring.blue&&!f.ring.gold));
  }
});

test('late eclipse drains private stores first and then the shared reserve, which can refill',()=>{
  const h=simulate(start,{eclipse:13}),off=simulate(start,{eclipse:13,ring:false});
  assert.deepEqual(h.slice(0,13),simulate(start).slice(0,13));
  assert.deepEqual(h.filter(f=>f.dark).map(f=>f.t),[13,14,15,16]);
  for(const i of [13,14,15,16]){
    assert.deepEqual(h[i].income,light(0));
    assert.deepEqual(h[i].withdraw,light(i<15?0:8));
    assert.equal(h[i].alive,2);
  }
  assert.deepEqual(stores(h[14]),[[0,0],[0,0]]);
  assert.deepEqual(h[16].ring,light(0));
  assert.deepEqual(stores(h[17]),[[.9,1.1],[1.1,.9]]);
  assert.deepEqual(h[24].deposit,light(0));
  assert.deepEqual(h[25].deposit,light(1.2));
  assert.deepEqual(h[33].ring,light(16));
  assert.equal(off.findIndex(f=>!f.alive),15);
  assert.equal(simulate(start,{eclipse:1}).findIndex(f=>!f.alive),3);
});

test('cutting the link preserves the shared past and releases the ring before rescue',()=>{
  const h=simulate(start,{cut:12,eclipse:13});
  assert.deepEqual(h.slice(0,13),simulate(start).slice(0,13));
  assert.deepEqual(h[13].waste,light(16));
  assert.equal(h.findIndex(f=>!f.alive),15);
  assert.ok(h.slice(13).every(f=>!f.connected&&!f.withdraw.gold&&!f.withdraw.blue));
  assert.equal(simulate(start,{cut:12}).findIndex(f=>!f.alive),21);
  const early=simulate(start,{eclipse:8});
  assert.deepEqual(early[10].ring,light(6));
  assert.deepEqual(early[11].withdraw,light(0));
  assert.equal(early[11].alive,0);
});

test('each color balances independently through fractional transfers, death, overflow and eclipse',()=>{
  const sum=(f,c)=>f.ring[c]+f.units.reduce((n,u)=>n+u[c],0);
  const copy=structuredClone(start);
  for(const [x,y] of [[0,8],[0,1],[2,6],[3,4],[5,8],[4,4]]){
    const members=start.map((u,i)=>({...u,trait:i?y:x}));
    for(const options of [{},{a:63,b:59,cut:17},{a:79,b:31,eclipse:8},{a:35,b:67,eclipse:29,ring:false},{eclipse:13}]){
      const h=simulate(members,options);
      for(let i=1;i<h.length;i++){
        const p=h[i-1],f=h[i];
        assert.ok(f.alive<=p.alive);
        assert.equal(f.alive,f.units.filter(u=>u.alive).length);
        for(const c of ['gold','blue']){
          assert.ok(f.ring[c]>=0&&f.ring[c]<=ringCapacity);
          assert.ok(f.units.every(u=>u[c]>=0&&u[c]<=capacity&&(u.alive||u[c]===0)));
          assert.ok(Math.abs(sum(p,c)+f.income[c]-f.spent[c]-f.waste[c]-sum(f,c))<1e-8);
        }
      }
    }
  }
  assert.deepEqual(start,copy);
  assert.deepEqual(simulate(start),simulate(start));
});

test('invalid exchange controls and ambiguous partner identities are rejected',()=>{
  for(const options of [{a:-1},{b:101},{cut:.5},{eclipse:61},{ring:0}]){
    assert.throws(()=>simulate(start,options),RangeError);
  }
  assert.throws(()=>simulate([start[0],start[0]]),RangeError);
  assert.throws(()=>simulate([start[0],{...start[1],trait:9}]),RangeError);
});
