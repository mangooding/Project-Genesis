'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-relay','genesis-loop']){
 require('../src/'+name)
}
const {source,emit,pack}=GenesisRelay,{seed,run}=GenesisLoop;
const world=GenesisModel.create({seed:37}),history=[world.snapshot()];
while(history.length<=24)history.push(world.advance());
const live=GenesisTrace.scan(history).history[24].filter(n=>n.live);
const edges=emit(source(live[3])),parent=seed(edges);
const shape=ring=>ring.map(p=>[p.x-ring[0].x,p.y-ring[0].y,p.dir]);
const ports=ring=>ring.map(p=>p.port);
const closed=trial=>trial.frames.filter(f=>f.phase==='closed');

function audit(trial,stock=96){
 let energy=0,spent=0;
 for(const f of trial.frames){
  for(const n of [f.free,f.held,f.lost,f.charge,f.energy,f.spent])assert.ok(Number.isInteger(n)&&n>=0);
  assert.equal(f.free+f.held+f.ring.length+f.lost,stock+parent.length);
  assert.equal(f.energy,f.charge+f.spent);
  assert.ok(f.energy>=energy&&f.spent>=spent);
  energy=f.energy;spent=f.spent;
  if(f.phase==='flight')assert.equal(f.ring.length,0)
 }
 assert.equal(closed(trial).length,trial.completed)
}

test('a single clockwise circuit comes from the actual relay boundary',()=>{
 assert.equal(live[3].area,71);
 assert.equal(parent.length,42);
 assert.equal(parent[0].port,0);
 assert.equal(new Set(parent.map(p=>p.x+','+p.y)).size,parent.length);
 assert.deepEqual([1,-1,0].map(k=>ports(parent).filter(p=>p===k).length),[16,12,14]);
 for(const [i,p] of parent.entries()){
  const next=parent[(i+1)%parent.length];
  assert.deepEqual([next.x-p.x,next.y-p.y],[[1,0],[0,1],[-1,0],[0,-1]][p.dir])
 }
 assert.deepEqual(seed(edges.slice(1)),[]); // broken
 assert.deepEqual(seed(emit([pack(0,0),pack(1,1)])),[]); // touching corners
 assert.deepEqual(seed(emit([pack(0,0),pack(1,0),pack(8,0),pack(9,0)])),[]) // two rings
});

test('each generation independently harvests, loses its carrier and rebuilds every functional port',()=>{
 const before=structuredClone(parent),trial=run(parent);
 assert.deepEqual(parent,before);
 assert.equal(trial.reason,'limit');assert.equal(trial.completed,8);
 audit(trial);
 let previous=parent;
 for(const [g,f] of closed(trial).entries()){
  const cycle=trial.frames.filter(t=>t.g===g);
  assert.equal(f.g,g);
  assert.ok(cycle.some(t=>t.phase==='flight'));
  assert.equal(Math.max(...cycle.map(t=>t.held)),48);
  assert.equal(f.energy,(g+1)*64);
  assert.deepEqual(shape(f.ring),shape(parent));
  assert.deepEqual(ports(f.ring),ports(parent));
  const oldIds=new Set(previous.map(p=>p.id));
  assert.equal(new Set(f.ring.map(p=>p.id)).size,parent.length);
  assert.ok(f.ring.every(p=>!oldIds.has(p.id)));
  previous=f.ring
 }
});

test('harvest and recycling determine the material threshold even at fixed initial area',()=>{
 const scarce=run(parent,{stock:41}),enough=run(parent,{stock:42});
 audit(scarce,41);audit(enough,42);
 assert.equal(scarce.reason,'matter');assert.equal(scarce.completed,0);
 assert.equal(enough.completed,8);
 const lost=run(parent,{mode:'drain',at:2});
 audit(lost);
 assert.equal(lost.reason,'matter');assert.equal(lost.completed,4);
 assert.equal(live[32].area,live[3].area);
 const other=run(seed(emit(source(live[32]))));
 assert.equal(other.completed,0);
 assert.equal(Math.max(...other.frames.map(f=>f.held)),20)
});

test('interruptions take effect at the chosen generation and cannot be undone by a template',()=>{
 const before=t=>t.frames.filter(f=>f.g<2);
 const control=before(run(parent));
 assert.equal(run(parent,{period:0}).completed,0);
 for(const [mode,reason] of [['dark','energy'],['bend','open'],['mute','wave'],['deafen','matter']]){
  const trial=run(parent,{mode,at:2});
  audit(trial);
  assert.deepEqual(before(trial),control);
  assert.equal(trial.reason,reason);
  const erased=mode==='mute'?0:mode==='deafen'?-1:null;
  if(erased===null){assert.equal(trial.completed,2);continue}
  assert.equal(trial.completed,3);
  const child=closed(trial).at(-1).ring;
  assert.deepEqual(shape(child),shape(parent));
  assert.deepEqual(ports(child),ports(parent).map(p=>p===erased?null:p));
  // Even with a fresh supply and no intervention, the missing port is still absent.
  const restart=run(child);
  assert.equal(restart.completed,0);
  assert.equal(restart.reason,reason)
 }
});

test('a silent collector leaves no echo and its loss persists even when resources return',()=>{
 const trial=run(parent,{stock:42});
 const first=closed(trial)[0].ring;
 const blank=first.findIndex(p=>p.port===null);
 assert.equal(parent[blank].port,-1);
 assert.equal(first.filter(p=>p.port===-1).length,11);
 const flight=trial.frames.find(f=>f.phase==='flight');
 assert.equal(flight.packets[blank].echo,null);
 assert.equal(flight.packets.length,42);
 for(const f of closed(run(first)))assert.deepEqual(ports(f.ring),ports(first));
 // A colder environment can prevent closure even with material to spare.
 assert.equal(run(parent,{period:4}).reason,'energy');
 assert.equal(run(parent,{period:3}).completed,8)
});

test('the physical circuit can run past the observation window with no replay log',()=>{
 const long=run(parent,{generations:512,record:false});
 assert.equal(long.completed,512);
 assert.deepEqual(long.frames,[]);
 assert.ok(long.rows.every(r=>r.status==='closed'&&r.ports&&r.free===96));
 for(const mode of ['normal','mute','deafen','bend','dark','drain']){
  const a=run(parent,{mode}),b=run(parent,{mode,record:false});
  assert.deepEqual([a.completed,a.reason],[b.completed,b.reason])
 }
});
