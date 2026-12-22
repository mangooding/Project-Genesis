'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/life-model.js');
require('../src/evolution-model.js');
require('../src/symbiosis-model.js');
require('../src/conflict-model.js');
const {limit,scarcity,capacity,ringCapacity,need,seed,simulate}=ConflictModel;
const sym=SymbiosisModel.simulate(),start=seed(sym[12]);
const stocks=f=>f.units.map(u=>u.stock);
const moves=f=>f.units.map(u=>u.action);
const selected=f=>f.units.map(u=>u.taken);
const survivors=f=>f.units.map(u=>u.alive);

test('only matching gold and blue carry over, preserving both identities and extinctions',()=>{
  assert.deepEqual(start,seed());
  assert.equal(start.ring,16);
  assert.deepEqual(stocks(start),[8,8]);
  const after=SymbiosisModel.simulate(undefined,{eclipse:13})[17];
  const before=structuredClone(after),partial=seed(after);
  assert.deepEqual(stocks(partial),[.9,.9]);
  assert.equal(partial.ring,0);
  assert.deepEqual(partial.units.map(u=>[u.id,u.root,u.trait]),after.units.map(u=>[u.id,u.root,u.trait]));
  assert.deepEqual(after,before);
  const single=seed(SymbiosisModel.simulate(undefined,{b:0})[10]);
  assert.deepEqual(survivors(single),[false,true]);
  assert.ok(simulate(single).every(f=>!f.units[0].alive&&f.units[0].taken===0));
  const extinct=seed(SymbiosisModel.simulate(undefined,{cut:0})[10]);
  for(const initial of [extinct,seed(SymbiosisModel.simulate([])[12])]){
    assert.ok(simulate(initial).every(f=>!f.alive&&!f.total&&!f.income));
  }
});

test('retaliation responds to the previous move, not to simultaneous intentions',()=>{
  const history=simulate(start);
  assert.deepEqual(moves(history[1]),['grab','share']);
  assert.deepEqual(selected(history[1]),[6,4]);
  assert.equal(history[1].loss,0);
  assert.deepEqual(moves(history[2]),['grab','grab']);
  assert.equal(history[2].loss,2);
  assert.equal(history[2].priority,1);
  assert.equal(history[3].priority,0);
  assert.deepEqual(selected(history[5]),[5,0]);
  assert.deepEqual(stocks(history[5]),[5,4]);
  const replies=simulate(start,{a:'reply',b:'reply'});
  assert.ok(replies.slice(1).every(f=>!f.clash&&f.alive===2&&f.priority===null));
  assert.deepEqual(replies,simulate(start,{a:'share',b:'share'}));
});

test('priority decides who gets scarce light while unilateral grabs bypass priority',()=>{
  const a=simulate(start,{priority:'a'}),b=simulate(start,{priority:'b'});
  assert.deepEqual(survivors(a[6]),[true,false]);
  assert.deepEqual(survivors(b[6]),[false,true]);
  assert.equal(a[7].income,3.5);
  assert.equal(a[scarcity+1].income,6);
  assert.equal(a[7].ring,0);
  assert.deepEqual(moves(a[7]),['share','none']);
  const one=simulate(start,{priority:'b',b:'share'});
  assert.equal(one[6].priority,0);
  assert.deepEqual(selected(one[6]),[6,2]);
  assert.deepEqual(survivors(one[9]),[true,false]);
});

test('a truce changes only future moves; one beat changes the last dual survival',()=>{
  const original=structuredClone(start),base=simulate(start);
  assert.deepEqual(base,simulate());
  const counts=[];
  for(let truce=0;truce<=scarcity;truce++){
    const branch=simulate(start,{truce});
    assert.deepEqual(branch.slice(0,truce+1),base.slice(0,truce+1));
    assert.ok(branch.slice(truce+1).every(f=>f.peace&&!f.clash&&!moves(f).includes('grab')));
    counts.push(branch[limit].alive);
  }
  assert.deepEqual(counts,[2,2,2,2,2,2,1,0,1,1,1,1,1]);
  assert.equal(simulate(start,{truce:6}).findIndex(f=>f.alive<2),9);
  assert.equal(base.findIndex(f=>!f.units[0].alive),8);
  assert.deepEqual(start,original);
  assert.equal(simulate(start,{supply:5,truce:0})[limit].alive,0);
  assert.equal(simulate(start,{supply:9})[limit].alive,2);
});

test('each beat balances paired light, never overfills the ring or revives a star',()=>{
  const fractional=seed(SymbiosisModel.simulate(undefined,{a:31,b:29})[1]);
  const imported={...fractional,ring:3.13};
  for(const initial of [start,imported])for(let supply=0;supply<=12;supply++){
    for(const truce of [0,2,5,limit]){
      const history=simulate(initial,{supply,truce});
      assert.equal(history.length,limit+1);
      for(let t=1;t<=limit;t++){
        const f=history[t],prior=history[t-1];
        assert.ok(Math.abs(prior.total+f.income-f.total-f.spent-f.waste-f.loss)<1e-8);
        assert.ok(f.ring>=0&&f.ring<=ringCapacity);
        assert.ok(f.waste>=0&&f.loss>=0&&f.loss<=2);
        assert.equal(f.spent,f.alive*need);
        assert.equal(f.alive,f.units.filter(u=>u.alive).length);
        assert.ok(f.alive===2||f.ring===0);
        f.units.forEach((u,i)=>{
          assert.ok(u.stock>=0&&u.stock<=capacity);
          assert.ok(!u.alive||prior.units[i].alive);
          assert.ok(u.alive||u.stock===0);
        });
      }
    }
  }
});

test('invalid strategies, times and reserves are rejected',()=>{
  for(const rule of [{a:'wrong'},{b:1},{priority:'both'},{supply:-1},{supply:13},{truce:1.5},{truce:25}]){
    assert.throws(()=>simulate(start,rule),RangeError);
  }
  assert.throws(()=>simulate({...start,ring:17}),RangeError);
  assert.throws(()=>simulate({...start,units:[start.units[0],start.units[0]]}),RangeError);
  assert.throws(()=>simulate({...start,units:start.units.map(u=>({...u,stock:-1}))}),RangeError);
});
