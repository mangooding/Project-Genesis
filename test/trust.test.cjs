'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['life','evolution','symbiosis','conflict','trust'])require('../src/'+name+'-model.js');
const {limit,threshold,seed,simulate}=TrustModel;
const scores=f=>f.units.map(u=>u.trust);
const actions=f=>f.units.map(u=>u.action);
const reasons=f=>f.units.map(u=>u.reason);

test('trust responds to the other star only after both have acted',()=>{
  const run=simulate();
  assert.deepEqual(run.slice(0,6).map(scores),[[60,60],[70,70],[80,80],[90,30],[40,40],[0,0]]);
  assert.deepEqual(reasons(run[3]),['breach','auto']);
  assert.deepEqual(actions(run[3]),['grab','share']);
  assert.deepEqual(actions(run[4]),['share','grab']);
  assert.ok(run[5].clash);
  assert.equal(run.findIndex(f=>!f.units[0].alive),10);
  assert.deepEqual(reasons(run[11]),['none','alone']);
  assert.deepEqual(scores(simulate(undefined,{breaker:'b'})[3]),[30,90]);
  const intact=simulate(undefined,{breaker:'none',start:threshold});
  assert.ok(intact.slice(1).every(f=>f.units.every(u=>u.reason==='auto'&&u.action==='share')));
  assert.deepEqual(scores(intact[limit]),[100,100]);
});

test('a pledge buys time, but only five joint beats restore voluntary cooperation from zero',()=>{
  const runs=Array.from({length:6},(_,duration)=>simulate(undefined,{duration}));
  assert.deepEqual(runs.map(run=>run[limit].alive),[1,1,1,2,1,2]);
  for(const [duration,run] of runs.entries()){
    assert.deepEqual(run.slice(0,6),runs[0].slice(0,6));
    assert.ok(run.slice(6,6+duration).every(f=>reasons(f).every(r=>r==='pledge')));
    assert.deepEqual(scores(run[5+duration]),[10*duration,10*duration]);
    assert.deepEqual(reasons(run[6+duration]),['auto','auto']);
    assert.equal(run[6+duration].clash,duration<5);
  }
  assert.ok(runs[3][limit].clash);
  assert.deepEqual(scores(runs[5][limit]),[100,100]);
  const unilateral=simulate(undefined,{pledge:'a',duration:5});
  assert.deepEqual(reasons(unilateral[9]),['pledge','auto']);
  assert.deepEqual(scores(unilateral[9]),[0,40]);
  assert.deepEqual(reasons(unilateral[10]),['none','alone']);
  assert.deepEqual(scores(unilateral[limit]),[0,40]);
  assert.deepEqual(reasons(simulate(undefined,{after:0,duration:3})[3]),['breach','pledge']);
});

test('imported actions influence both initial scores in order and never mutate the conflict world',()=>{
  const settings={supply:8,priority:'b',truce:2};
  const history=ConflictModel.simulate(undefined,settings).slice(0,4);
  const before=structuredClone(history);
  const initial=seed({history,...settings});
  assert.deepEqual(initial.past,[['grab','share'],['grab','grab'],['share','share']]);
  const snapshot=structuredClone(initial);
  const run=simulate(initial,{breaker:'none'});
  assert.deepEqual(scores(run[0]),[30,10]);
  assert.deepEqual(scores(simulate(initial,{penalty:10})[0]),[70,50]);
  assert.equal(run[0].total,history[3].total);
  assert.equal(run[1].priority,1);
  assert.equal(run[1].income,8);
  assert.deepEqual(initial,snapshot);
  assert.deepEqual(history,before);
});

test('import preserves half-cent reserves, extinct stars and the last mutual observation',()=>{
  const C=ConflictModel,base=C.seed();
  const history=C.simulate({...base,ring:.01},{a:'share',supply:7}).slice(0,2);
  const fractional=seed({history,supply:7,priority:'alternate'});
  assert.equal(simulate(fractional)[0].units[0].stock,7.505);
  const single=seed({...C.defaults,history:C.simulate().slice(0,13)});
  assert.equal(single.past.length,8);
  assert.ok(simulate(single).every(f=>!f.units[0].alive&&f.units[0].taken===0));
  for(const start of [{units:[],ring:0},{...base,ring:0,units:base.units.map(u=>({...u,stock:0}))}]){
    const extinct=seed({...C.defaults,history:C.simulate(start,{supply:0}).slice(0,2)});
    assert.ok(simulate(extinct).every(f=>!f.total&&!f.alive&&!f.income));
  }
});

test('trust and conflict settle identical actions identically, including all lost light',()=>{
  const base=seed();
  for(let supply=0;supply<=12;supply++)for(const start of [0,100]){
    const policy=start?'share':'grab';
    const expected=ConflictModel.simulate(undefined,{supply,a:policy,b:policy});
    const run=simulate({...base,supply},{start,breaker:'none'});
    assert.equal(run.length,limit+1);
    for(const f of run){
      const units=f.units.map(({trust,reason,...u})=>u);
      assert.deepEqual({...f,units},expected[f.t]);
      if(f.t)assert.ok(Math.abs(run[f.t-1].total+f.income-f.total-f.spent-f.waste-f.loss)<1e-8);
    }
  }
});

test('invalid trust settings, memories and reserves are rejected',()=>{
  const base=seed();
  for(const options of [{start:-1},{start:101},{gain:0},{gain:31},{penalty:101},{penalty:0},
    {breaker:'both'},{breach:0},{breach:13},{pledge:'none'},{after:13},{duration:1.5},{duration:6}]){
    assert.throws(()=>simulate(base,options),RangeError);
  }
  for(const invalid of [{supply:13},{priority:'both'},{past:[['none','share']]},{past:null},{ring:17}]){
    assert.throws(()=>simulate({...base,...invalid}),RangeError);
  }
  assert.throws(()=>seed({history:[]}),RangeError);
});
