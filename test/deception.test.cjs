'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['life','evolution','symbiosis','conflict','trust','deception'])require('../src/'+name+'-model.js');
const {seed,simulate,limit}=DeceptionModel;
const fields=(f,k)=>f.units.map(u=>u[k]);
const balances=f=>[f.ring,f.loss,f.waste,f.total,...fields(f,'stock'),...fields(f,'taken')];

test('a false report changes the next choice, never the current light allocation',()=>{
  const masked=simulate(),open=simulate(undefined,{mask:false});
  assert.deepEqual(fields(masked[2],'trust'),[80,80]);
  assert.deepEqual(fields(masked[3],'action'),['grab','share']);
  assert.deepEqual(fields(masked[3],'signal'),['share','share']);
  assert.deepEqual(fields(masked[3],'trust'),[90,90]);
  assert.deepEqual(fields(masked[3],'informed'),[90,30]);
  assert.deepEqual(balances(masked[3]),balances(open[3]));
  assert.equal(open[4].clash,true);
  assert.equal(masked[4].clash,false);
  assert.deepEqual(fields(masked[8],'stock'),[8,4]);
  assert.deepEqual(fields(masked[8],'taken'),[6,1]);
  assert.deepEqual(fields(masked[8],'trust'),[100,100]);
  assert.deepEqual(fields(masked[8],'informed'),[100,0]);
  assert.equal(masked[limit].lies,6);
  assert.equal(masked[limit].alive,2);
  assert.ok(open.every(f=>!f.lies&&f.units.every(u=>u.signal===u.action||u.reason==='alone')));
});

test('one unmasked scheme beat matches the same breach in the trust dimension',()=>{
  for(const actor of ['a','b']){
    const trust=TrustModel.simulate(undefined,{breaker:actor});
    const run=simulate(undefined,{actor,length:1,mask:false,audit:3});
    for(const f of run){
      assert.equal(f.audit,f.t===3);
      assert.equal(f.caught,0);
      assert.deepEqual(balances(f),balances(trust[f.t]));
      assert.deepEqual(fields(f,'action'),fields(trust[f.t],'action'));
      assert.deepEqual(fields(f,'trust'),fields(trust[f.t],'trust'));
      assert.deepEqual(fields(f,'informed'),fields(f,'trust'));
    }
  }
});

test('an audit only exposes lies already sent, including the current signal',()=>{
  const base=simulate(),early=simulate(undefined,{audit:2}),caught=simulate(undefined,{audit:5});
  assert.equal(early[2].audit,true);
  assert.deepEqual(early.slice(3),base.slice(3));
  assert.deepEqual(caught.slice(0,5),base.slice(0,5));
  assert.deepEqual(balances(caught[5]),balances(base[5]));
  assert.equal(caught[5].units[0].signal,'share');
  assert.equal(caught[5].units[1].trust,0);
  assert.equal(caught[6].clash,true);
  assert.equal(caught[6].units[0].signal,'grab');
  for(const f of caught.slice(5)){
    assert.equal(f.caught,5);
    assert.equal(f.lies,3);
    assert.deepEqual(fields(f,'trust'),fields(f,'informed'));
  }
  assert.deepEqual(fields(caught[limit],'alive'),[true,false]);
  const later=simulate(undefined,{audit:10});
  assert.equal(later[10].units[1].trust,20);
  assert.equal(later[10].lies,6);
  assert.ok(later[limit].clash);
  assert.equal(later[limit].alive,2);
  const recovered=simulate(undefined,{audit:12});
  assert.equal(recovered[12].units[1].trust,40);
  assert.deepEqual(fields(recovered[limit],'trust'),[100,100]);
});

test('swapping the actor mirrors asymmetric scores and stock before any clash',()=>{
  const a=simulate(),b=simulate(undefined,{actor:'b'});
  for(const f of a)for(const k of ['action','signal','reason','trust','informed','stock','taken']){
    assert.deepEqual(fields(f,k),fields(b[f.t],k).reverse());
  }
});

test('a final shared beat counts, but no scores or investigations change after a death',()=>{
  const run=simulate(undefined,{length:12,audit:11});
  assert.equal(run[10].units[1].alive,false);
  assert.equal(run[10].units[1].trust,100);
  assert.equal(run[10].units[1].informed,0);
  assert.equal(run[10].lies,8);
  assert.deepEqual(fields(run[11],'reason'),['alone','none']);
  for(const f of run.slice(11)){
    assert.equal(f.lies,8);
    assert.equal(f.audit,false);
    assert.equal(f.caught,0);
    assert.deepEqual(fields(f,'signal'),['none','none']);
    assert.deepEqual(fields(f,'trust'),[100,100]);
  }
  const last=simulate(undefined,{length:12,audit:10});
  assert.equal(last[10].caught,10);
  assert.equal(last[10].units[1].trust,0);
  assert.deepEqual(balances(last[10]),balances(run[10]));
});

test('trust imports preserve the snapshot, scores, rates, resources and extinct stars',()=>{
  const trust=TrustModel.simulate(),settings={supply:8,priority:'b',gain:3,penalty:17};
  const snapshot={frame:trust[3],...settings},copy=structuredClone(snapshot);
  const initial=seed(snapshot),before=structuredClone(initial);
  const run=simulate(initial,{start:1});
  assert.deepEqual(snapshot,copy);
  assert.deepEqual(initial,before);
  assert.deepEqual(fields(run[0],'trust'),[90,30]);
  assert.deepEqual(fields(run[0],'informed'),[90,30]);
  assert.equal(run[0].total,snapshot.frame.total);
  assert.equal(run[1].income,8);
  assert.equal(run[1].priority,1);
  assert.deepEqual(fields(run[1],'trust'),[73,33]);
  const single=seed({frame:trust[limit],...settings});
  assert.ok(simulate(single).every(f=>!f.units[0].alive&&!f.lies));
  const empty=seed({frame:{units:[],ring:0},...settings});
  assert.ok(simulate(empty,{audit:1}).every(f=>!f.alive&&!f.total&&!f.lies&&!f.audit));
});

test('light remains balanced through scarcity, exposure, death and recovery',()=>{
  const initial=seed();
  for(let supply=0;supply<=12;supply++)for(const audit of [0,3,8,12,24]){
    const run=simulate({...initial,supply},{audit});
    assert.equal(run.length,limit+1);
    for(const f of run.slice(1)){
      assert.ok(Math.abs(run[f.t-1].total+f.income-f.total-f.spent-f.waste-f.loss)<1e-8);
      assert.equal(f.lies,run[f.t-1].lies+f.units.filter(u=>u.reason==='scheme'&&u.signal==='share').length);
    }
  }
});

test('invalid settings, imported scores and reserves are rejected',()=>{
  const initial=seed();
  for(const options of [{actor:'both'},{start:0},{start:13},{length:0},{length:13},{length:1.5},{mask:1},{audit:-1},{audit:25}]){
    assert.throws(()=>simulate(initial,options),RangeError);
  }
  for(const change of [{gain:0},{penalty:101},{supply:13},{priority:'none'},{ring:-1}]){
    assert.throws(()=>simulate({...initial,...change}),RangeError);
  }
  initial.units[1].trust=101;
  assert.throws(()=>simulate(initial),RangeError);
  assert.throws(()=>seed({...initial,frame:initial}),RangeError);
});
