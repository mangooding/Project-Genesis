'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/dao-model.js');
require('../src/genesis-metrics.js');
require('../src/genesis-model.js');
const {create,width,height,steps,limit,defaults,settings}=GenesisModel;
const cells=width*height;

function observe(options,beats){
 const world=create(options),frames=[world.snapshot()];
 for(let t=1;t<=beats;t++)frames.push(world.advance());
 return frames
}
const baseline=observe({},24);
const same=(a,b)=>a.every((v,i)=>v===b[i]);

test('birth makes a balanced substrate with faint contrasts, not preformed bright regions',()=>{
 const [empty,born,first]=baseline;
 assert.equal(empty.mass,0);
 assert.ok(empty.light.every(x=>x===0)&&empty.dark.every(x=>x===0));
 assert.equal(born.mass,cells);
 assert.equal(born.step,0);
 assert.equal(born.opened,0);
 assert.equal(born.active,0);
 assert.ok(born.peak>born.mean&&born.peak<.20);
 assert.ok(born.light.every((x,i)=>Math.abs(x+born.dark[i]-1)<1e-7));
 assert.equal(first.step,steps);
 assert.ok(first.reserve>0);
 assert.ok(!same(born.light,first.light))
});

test('the same seed replays the field and a different seed only matters when noise is enabled',()=>{
 const replay=observe({seed:defaults.seed},3);
 for(const f of replay){
  assert.ok(same(f.light,baseline[f.t].light));
  assert.ok(same(f.dark,baseline[f.t].dark))
 }
 assert.ok(!same(observe({seed:99},2)[2].light,replay[2].light));
 const a=observe({chance:false,seed:1},2)[2],b=observe({chance:false,seed:999},2)[2];
 assert.ok(same(a.light,b.light)&&same(a.dark,b.dark));
 const world=create(),f=world.advance();
 f.light.fill(0);f.dark.fill(0);
 assert.ok(same(world.advance().light,replay[2].light))
});

test('a uniform start remains uniform, and disabling local amplification leaves a dark substrate',()=>{
 const uniform=observe({symmetry:false},24).at(-1);
 assert.equal(uniform.coherence,0);
 assert.ok(uniform.light.every(x=>x===uniform.light[0]));
 const quiet=observe({recursion:false},24).at(-1);
 assert.equal(quiet.count,0);
 assert.equal(quiet.active,0);
 assert.ok(quiet.peak<1e-6&&quiet.sumU>.99*cells)
});

test('each law changes at least one observable in the reference evolution',()=>{
 const expanded=baseline.find(f=>f.opened>0);
 assert.ok(expanded&&expanded.opened<=expanded.step);
 for(const law of Dao.order){
  const t=law==='transcendence'?expanded.t:2;
  const control=observe({[law]:false},t)[t],base=baseline[t];
  assert.ok(!same(control.light,base.light)||!same(control.dark,base.dark)||
   control.reserve!==base.reserve||control.lost!==base.lost,law);
  if(law==='transcendence')assert.equal(control.opened,0);
  if(law==='conservation')assert.ok(control.lost>0&&control.reserve===0)
 }
});

test('fields stay finite and nonnegative and the full ledger balances in open and closed worlds',()=>{
 const regimes=[baseline,observe({feed:12,fade:40,seed:1},10),
  observe({feed:65,fade:75,seed:999,infinity:false},10),
  observe({conservation:false},10),observe({irreversibility:false},10)];
 for(const frames of regimes)for(const f of frames){
  let u=0,v=0;
  for(let i=0;i<cells;i++){u+=f.dark[i];v+=f.light[i]}
  assert.ok(f.light.every(x=>Number.isFinite(x)&&x>=0));
  assert.ok(f.dark.every(x=>Number.isFinite(x)&&x>=0));
  // The exported arrays are Float32; the internal ledger retains Float64 precision.
  assert.ok(Math.abs(u-f.sumU)<cells*1e-7&&Math.abs(v-f.sumV)<cells*1e-7);
  assert.ok(f.reserve>=0&&f.lost>=0);
  assert.equal(f.error,Math.abs(f.sumU+f.sumV+f.reserve+f.lost-f.mass));
  assert.ok(f.error<cells*1e-10);
  assert.equal(f.mass,f.t?cells:0)
 }
 assert.equal(baseline.at(-1).lost,0);
 assert.equal(regimes.at(-1).at(-1).reserve,0)
});

test('emergent neighbourhoods have stronger spatial correlation than a brightness-preserving shuffle',()=>{
 const f=baseline[24];
 const shuffled=GenesisMetrics.measure(GenesisMetrics.shuffle(f.light,defaults.seed),width,height);
 assert.ok(f.count>0&&f.largest>=4&&f.active<cells);
 assert.equal(shuffled.active,f.active);
 assert.equal(shuffled.peak,f.peak);
 assert.ok(Math.abs(shuffled.mean-f.mean)<1e-12);
 assert.ok(f.coherence>shuffled.coherence+.2)
});

test('the published samples reproduce from an empty field and a single change in dissipation',()=>{
 const f=baseline[24];
 assert.deepEqual([f.count,f.largest,f.active],[45,270,4526]);
 assert.equal(observe({conservation:false},24).at(-1).count,0);
 for(const [fade,count,largest] of [[60,7,4719],[64,78,228]]){
  const run=observe({fade},limit);
  assert.ok(same(run[1].light,baseline[1].light));
  assert.deepEqual([run[limit].count,run[limit].largest],[count,largest])
 }
});

test('settings reject invalid inputs, and an empty universe stops at the same time horizon',()=>{
 for(const options of [{seed:0},{seed:1000},{feed:11},{feed:66},{fade:39},{fade:76},
  {seed:1.5},{feed:'36'},{fade:NaN},...Dao.order.map(key=>({[key]:1}))]){
  assert.throws(()=>settings(options),RangeError)
 }
 const world=create({void:false});
 for(let i=1;i<=limit;i++){
  const f=world.advance();
  assert.equal(f.t,i);
  assert.equal(f.mass+f.sumU+f.sumV+f.reserve+f.lost,0);
  assert.equal(f.active,0)
 }
 assert.throws(()=>world.advance(),RangeError);
 assert.equal(world.snapshot().t,limit)
});
