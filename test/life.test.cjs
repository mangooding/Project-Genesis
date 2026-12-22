'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/emergence-model.js');
require('../src/life-model.js');
const {defaults,founders,simulate,limit}=LifeModel;

test('only active wave cores can start a lineage, including the actual beat 54 pair',()=>{
  const m=EmergenceModel;
  let cells=m.seed('pair');
  for(let i=0;i<54;i++)cells=m.step(cells);
  const source={width:m.width,height:m.height,...m.stats(cells)};
  assert.deepEqual(founders(source),founders());
  assert.deepEqual(founders(source).map(u=>u.sign),[1,-1]);
  assert.deepEqual(founders({...source,active:0}),[]);
  assert.deepEqual(founders({...source,cores:[]}),[]);
  assert.ok(simulate([]).every(f=>!f.units.length&&!f.income&&!f.energy));
  const crowded=founders({...source,cores:Array(12).fill({x:.5,y:.5,sign:1})});
  assert.equal(crowded.length,8);
  crowded.forEach((u,i)=>{
    assert.ok(u.x>=10&&u.x<=150&&u.y>=19&&u.y<=71);
    for(const v of crowded.slice(0,i))assert.ok(Math.hypot(v.x-u.x,v.y-u.y)>=17);
  });
});

test('growth is deterministic, founders remain untouched and each birth retains its lineage',()=>{
  const seeds=founders(),history=simulate(seeds);
  assert.equal(history.length,limit+1);
  assert.deepEqual(seeds,founders());
  assert.deepEqual(history,simulate());
  assert.equal(history[30].units.length,10);
  assert.equal(history[30].energy,256);
  assert.equal(Math.max(...history[30].units.map(u=>u.gen)),3);
  assert.ok(history.some(f=>f.lost));
  assert.ok(history[limit].units.some(u=>u.gen>=6));
  const ids=new Set(seeds.map(u=>u.id));
  for(const f of history.slice(1)){
    const before=history[f.t-1].units;
    assert.equal(f.units.length,before.length+f.born-f.lost);
    assert.equal(f.units.filter(u=>u.age===0).length,f.born);
    for(const u of f.units.filter(u=>!u.age)){
      const parent=before.find(p=>p.id===u.parent);
      assert.equal(u.gen,parent.gen+1);
      assert.equal(u.sign,parent.sign);
      assert.equal(u.energy,14);
      assert.ok(!ids.has(u.id));
      ids.add(u.id);
    }
  }
});

test('the light budget balances on every beat including transfers, repairs and deaths',()=>{
  for(const opts of [defaults,{supply:96},{supply:40,hit:27,cut:43},{supply:95,repair:false,hit:17}]){
    const history=simulate(founders(),opts);
    for(const f of history.slice(1)){
      const prev=history[f.t-1];
      assert.equal(f.income,f.t>opts.cut?0:Math.min(opts.supply,prev.units.length*6));
      assert.equal(f.division,4*f.born);
      assert.equal(f.energy,prev.energy+f.income-f.upkeep-f.healing-f.division-f.waste);
      assert.equal(f.energy,f.units.reduce((sum,u)=>sum+u.energy,0));
      assert.ok(f.units.length<=26);
      assert.ok(f.units.every(u=>u.energy>0&&u.energy<=36&&u.shell>0&&u.shell<=100));
      for(const [i,u] of f.units.entries())for(const v of f.units.slice(0,i)){
        assert.ok(Math.hypot(v.x-u.x,v.y-u.y)>=17);
      }
    }
  }
});

test('severing the supply changes only subsequent beats and cannot restart an extinct colony',()=>{
  const linked=simulate(),cut=simulate(founders(),{cut:30});
  assert.deepEqual(cut.slice(0,31),linked.slice(0,31));
  assert.equal(cut[31].income,0);
  assert.equal(cut.find(f=>!f.units.length).t,39);
  assert.ok(cut.slice(39).every(f=>!f.units.length));
  assert.ok(linked[39].units.length>0);
  assert.deepEqual(simulate(founders(),{cut:0}),simulate(founders(),{supply:0}));
});

test('repair costs energy and allows some survivors to recover after a shock',()=>{
  const intact=simulate(),hit=simulate(founders(),{hit:30});
  assert.deepEqual(hit.slice(0,30),intact.slice(0,30));
  assert.equal(hit[30].healing,40);
  assert.ok(hit[30].units.every(u=>u.shell===38));
  assert.equal(hit[41].units.length,6);
  assert.ok(hit[41].units.every(u=>u.shell===100));
  assert.ok(hit[60].units.length>hit[41].units.length);
  const off=simulate(founders(),{hit:30,repair:false});
  assert.ok(off.every(f=>!f.healing));
  assert.equal(off.find(f=>!f.units.length).t,40);
  assert.equal(simulate(founders(),{repair:false}).find(f=>!f.units.length).t,82);
});

test('life controls reject invalid light levels and intervention times',()=>{
  for(const options of [{cut:-1},{cut:limit+1},{hit:2.2},{supply:97},{supply:-1},{repair:1}]){
    assert.throws(()=>simulate(founders(),options),RangeError);
  }
});
