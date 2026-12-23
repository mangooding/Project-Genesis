'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-relay',
 'genesis-loop','genesis-selection','genesis-ecosystem','genesis-habitat-events','genesis-habitat',
 'genesis-sense','genesis-sense-study','genesis-inner','genesis-inner-study','genesis-agency',
 'genesis-choice','genesis-choice-study','genesis-motive-study','genesis-motive','genesis-meta',
 'genesis-meta-study','genesis-subject','genesis-subject-study','genesis-other','genesis-other-study',
 'genesis-culture','genesis-culture-study','genesis-idea','genesis-idea-study']){
 require('../src/'+name)
}
const cohort=GenesisSelection.origins();
const run=options=>GenesisIdea.run(cohort,{rounds:24,...options});
const world=run();
const byte=x=>assert.ok(Number.isInteger(x)&&x>=0&&x<=255);

function audit(w){
 function prior(id,t,cell){
  const m=w.marks[id-1];
  assert.ok(m?.idea&&m.id===id);
  assert.ok(m.t<t&&t-m.t<=w.settings.duration);
  assert.equal(w.archive[t-1][m.cell],id);
  assert.ok(m.cell===cell||GenesisEcosystem.neighbors(cell).includes(m.cell));
  return m.idea.code
 }
 function compose(sources,t,cell){
  assert.equal(sources.length,2);
  const [a,b]=sources.map(id=>prior(id,t,cell));
  return (a&240)|(b&15)
 }
 let transmitted=0,received=0;
 for(const {idea,t,cell} of w.marks)if(idea){
  byte(idea.code);byte(idea.flip);
  if(!idea.sources.length)continue;
  const code=compose(idea.sources,t,cell);
  assert.equal(idea.code,code^idea.flip);
  transmitted++
 }
 for(const {id,t,cell,decision:d} of w.log)if(d){
  const eligible=[cell,...GenesisEcosystem.neighbors(cell)].map(i=>w.marks[w.archive[t-1][i]-1])
   .filter(m=>m?.idea&&t-m.t<=w.settings.duration).map(m=>m.id);
  assert.equal(!!d.idea,!!eligible.length);
  if(!d.idea)continue;
  const {code,sources,off,candidates,blind,scores}=d.idea;
  assert.ok(Number.isInteger(off)&&d.options[off]);
  assert.deepEqual(candidates,eligible);
  assert.ok(candidates.includes(blind));
  for(const candidate of candidates)prior(candidate,t,cell);
  for(const k of [0,1]){
   const values=scores.map(s=>s[k]);
   assert.equal(values[candidates.indexOf(sources[k])],Math.max(...values))
  }
  assert.equal(code,compose(sources,t,cell));
  if(d.written){
   const m=w.marks[d.written-1];
   assert.equal(m.author,id);
   assert.equal(m.t,t);
   assert.deepEqual(m.idea.sources,sources);
   assert.equal(m.idea.code,code^m.idea.flip)
  }
  received++
 }
 assert.ok(received>0&&transmitted>0)
}

test('the two inherited halves come from eligible local editions before mutation',()=>{
 audit(world);
 const forms=world.marks.map(m=>m.idea).filter(Boolean);
 assert.ok(forms.some(x=>!x.sources.length));
 assert.ok(forms.some(x=>x.sources.length&&x.sources[0]===x.sources[1]&&!x.flip));
 assert.ok(forms.some(x=>x.sources[0]!==x.sources[1]));
 assert.ok(forms.some(x=>x.sources.length&&x.flip));
 assert.ok(world.log.some(r=>r.decision?.idea?.candidates.length>1))
});

test('bit-flip endpoints and a single readable round apply to every inherited form',()=>{
 for(const bitFlip of [0,1]){
  const trial=run({rounds:10,duration:1,bitFlip});
  audit(trial);
  for(const {idea} of trial.marks)if(idea?.sources.length)assert.equal(idea.flip,bitFlip?255:0)
 }
});

test('without resonance both halves use the same content-blind winner',()=>{
 const trial=run({rounds:10,resonance:0});
 const copies=trial.marks.filter(m=>m.idea?.sources.length);
 assert.ok(copies.some(m=>m.idea.candidates.length>1));
 for(const {idea} of copies)assert.deepEqual(idea.sources,[idea.blind,idea.blind])
});

test('with feedback off the cultural surface, inner states and actions are preserved',()=>{
 const settings={...GenesisCulture.defaults,rounds:12,mutation:250};
 const trial=run({...settings,influence:0});
 const old=GenesisCulture.run(cohort,settings);
 const actions=w=>w.log.map(({t,id,action,flow,decision:d})=>[t,id,action,flow,d?.field]);
 assert.deepEqual(actions(trial),actions(old));
 assert.deepEqual(trial.frames,old.frames);
 assert.deepEqual(trial.archive,old.archive);
 assert.deepEqual(trial.marks.map(({idea,...m})=>m),old.marks);
 for(const {decision:d} of trial.log)if(d?.idea)assert.equal(d.idea.off,d.winner)
});

test('later rounds cannot change earlier donors, mutations or choices',()=>{
 const rounds=8,short=run({rounds});
 for(const key of ['marks','log'])assert.deepEqual(short[key],world[key].filter(x=>x.t<=rounds))
});

test('idea influence preserves material, power and each request budget',()=>{
 const sum=a=>a.reduce((s,x)=>s+x,0);
 for(const r of world.log)assert.equal(sum(r.raw),sum(r.action));
 for(const f of world.frames){
  assert.equal(f.free+f.buried+f.bound,world.total);
  assert.equal(f.power,f.used+f.dissipated)
 }
});

test('probabilities and feedback strengths must be finite and bounded',()=>{
 for(const [key,max] of [['influence',1.5],['resonance',1],['bitFlip',1]]){
  for(const value of [-.01,max+.01,NaN,Infinity])assert.throws(()=>run({rounds:1,[key]:value}),RangeError)
 }
});

test('only unmutated single-source copies prolong a line, with extinction timed by the archive',()=>{
 const p=GenesisIdea.inspect(world);
 assert.ok(p.lines.length>1&&p.cross.length>0&&p.bridges.length>0);
 assert.equal(p.copies.length+p.lines.length,p.items.length);
 assert.equal(p.extinct.length,p.lines.filter(l=>!world.archive.at(-1).some(id=>p.byMark.get(id)?.line===l)).length);
 for(const v of p.items){
  const {m,parent,line}=v,a=m.idea;
  assert.equal(line.root.idea.code,a.code);
  assert.equal(!!parent,a.sources.length===2&&a.sources[0]===a.sources[1]&&!a.flip);
  if(!parent)assert.equal(m,line.root);
  else{
   assert.equal(v.depth,parent.depth+1);
   assert.equal(parent.line,line);
   assert.ok(parent.children.includes(v))
  }
  if(v.late){
   assert.ok(line.death!==null&&line.death<v.born);
   for(let id=m.author;id!=null;id=world.ancestry.get(id)?.parent)assert.notEqual(id,line.root.author)
  }
 }
});

test('withdraw one influence without changing the incoming pair or the earlier history',()=>{
 const p=GenesisIdea.inspect(world),e=p.afterCost[0];
 assert.ok(e.delta<0&&e.item.children.some(x=>x.m.author!==e.r.id));
 const replay=GenesisIdea.fork(cohort,world,e);
 assert.equal(replay.other.decision.winner,e.a.off);
 assert.deepEqual(replay.other.decision.idea.sources,e.a.sources);
 assert.ok(replay.steps[0].action&&replay.steps[0].field);
 const {id,t}=e.r;
 const alt=run({rounds:t,mute:{id,t}});
 assert.deepEqual(alt.frames.slice(0,t),world.frames.slice(0,t));
 assert.throws(()=>GenesisIdea.fork(cohort,world,e,-1),RangeError);
 assert.throws(()=>run({rounds:1,mute:{id,t:1}}),RangeError)
});

test('the matched-host control uses a without-replacement probability and preserves host outcomes',()=>{
 const {first,second,same}=GenesisIdea.control(cohort,world);
 assert.ok(same&&first.n>0);
 assert.equal(first.n,second.n);
 const m=code=>({t:3,idea:{code}});
 const settings={rounds:3};
 assert.deepEqual(GenesisIdea.diversity({settings,marks:[m(0),m(0),m(6),{...m(6),t:2}]}),
  {n:3,forms:2,match:1/3});
 assert.equal(GenesisIdea.diversity({settings,marks:[m(0)]}).match,null)
});
