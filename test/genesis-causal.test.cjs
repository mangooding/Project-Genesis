'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-relay',
 'genesis-loop','genesis-selection','genesis-ecosystem','genesis-habitat-events','genesis-habitat',
 'genesis-sense','genesis-sense-study','genesis-inner','genesis-inner-study','genesis-agency',
 'genesis-choice','genesis-choice-study','genesis-motive','genesis-motive-study','genesis-meta',
 'genesis-meta-study','genesis-subject','genesis-subject-study','genesis-other','genesis-other-study',
 'genesis-culture','genesis-culture-study','genesis-idea','genesis-idea-study',
 'genesis-inquiry','genesis-inquiry-study','genesis-unseen','genesis-unseen-study',
 'genesis-nested-field','genesis-nested','genesis-causal-study','genesis-causal','genesis-causal-spectrum']){
 require('../src/'+name)
}
const C=GenesisCausal,N=GenesisNested,cohort=GenesisSelection.origins();
const result=C.experiment(cohort);

test('a stable child pulse changes the parent history only from its reception onward',()=>{
 const {stable,period,nodes,tests}=result;
 assert.ok(stable);
 assert.equal(period,null);
 const s=tests.find(e=>e.from===1&&e.to===0);
 assert.ok(s);
 const child=nodes[s.from],parent=nodes[s.to];
 assert.equal(child.parent,parent.id);
 assert.equal(child.start,parent.start+child.event.t);
 assert.equal(s.start,child.start);
 assert.equal(s.id,child.pulse.id);
 assert.equal(s.t,child.pulse.t);
 assert.equal(s.at,5);
 assert.equal(s.causal,child.start+s.t<parent.start+s.at);
 const [actual,cut]=s.frames;
 assert.deepEqual(actual.slice(0,s.at),cut.slice(0,s.at));
 const first=actual.findIndex((f,t)=>f.land.some((x,i)=>x!==cut[t].land[i]));
 assert.equal(s.field,first<0?null:first);
 assert.ok(s.life>=s.at);
 assert.equal(parent.alive,s.actual.alive);
 assert.equal(s.actual.alive,52);
 assert.equal(s.cut.alive,53);
 assert.equal(s.creator.born,child.event.born);
 assert.equal(s.creator.death,child.event.death);
 assert.equal(s.creator.death,12);
 assert.equal(s.creator.absent,false);
 assert.notEqual(s.creator.alternate,null);
 assert.equal(s.creator.otherDeath,null)
});

test('a loop of demographic effects is distinct from a loop of changed emissions',()=>{
 const {cycles,dependencies,tests,nodes}=result;
 const groups=edges=>GenesisCausalStudy.cycles(nodes.length,edges);
 assert.ok(cycles.length>0);
 assert.deepEqual(cycles,groups(tests.filter(e=>e.life!==null)));
 assert.deepEqual(dependencies,groups(tests.filter(e=>e.changed)));
 assert.notDeepEqual(cycles,dependencies)
});

test('zero strength recovers the uncoupled parent and its first child',()=>{
 const options={rounds:4,count:2,strength:0,barrier:0};
 const {stable,nodes,tests,trace}=C.experiment(cohort,options);
 assert.ok(stable);
 assert.deepEqual(tests,[]);
 assert.ok(trace.every(p=>p.links===0));
 const root=N.root(cohort,options),event=root.events[0];
 assert.ok(event);
 const child=N.spawn(event,options);
 assert.equal(nodes.length,2);
 for(const [i,w] of [root,child].entries()){
  const last=w.frames.at(-1),node=nodes[i];
  assert.equal(node.seed,w.settings.seed);
  assert.equal(node.alive,last.agents.length);
  assert.equal(node.births,last.births.reduce((s,x)=>s+x,0));
  assert.equal(node.open,w.events.length)
 }
 assert.equal(nodes[1].parent,0);
 assert.equal(nodes[1].event.id,event.id);
 assert.equal(nodes[1].start,event.t)
});

test('reception requires an external matching pulse in the window and respects global time',()=>{
 const p={phase:1,band:1,power:.5,start:3,t:2,dir:1};
 const listen=(outputs,start=0,opts={})=>C.receive(outputs,0,3,start,
  {...C.defaults,shift:0,rounds:5,forward:true,...opts});
 assert.deepEqual(listen([]),[]);
 assert.deepEqual(listen([p,null,{...p,band:0}],1),[]);
 assert.deepEqual(listen([null,p],1,{strength:0}),[]);
 assert.deepEqual(listen([null,p],1,{rounds:4}),[]);
 assert.deepEqual(listen([null,p]),[]);
 assert.deepEqual(listen([null,{...p,start:4}]),[]);
 const [e]=listen([null,p],1);
 assert.deepEqual([e.from,e.to,e.at,e.amount],[1,0,5,.4]);
 assert.equal(listen([null,{...p,start:4}],0,{forward:false})[0].at,5)
});

test('invalid settings are rejected before any simulation starts',()=>{
 for(const [key,values] of Object.entries({
  count:[1,7,2.5],shift:[-1,16,NaN],rounds:[3,25,4.5],seed:[0,1000],
  stock:[-1,97],strength:[-.1,1.1,NaN],barrier:[-.1,Infinity],forward:[1,null]
 })){
  for(const value of values)assert.throws(()=>C.experiment(cohort,{[key]:value}),RangeError)
 }
});

test('a projected return is replayed from actual inscriptions, not from supplied destinations',()=>{
 const settings={bits:3,rounds:16,seed:37,stock:48,barrier:.35};
 const graph=GenesisCausalSpectrum.run(settings);
 const start=graph.edges.find(e=>e.born&&C.path(graph.edges,e).length>1);
 const route=C.path(graph.edges,start);
 assert.deepEqual(route.map(e=>e.from),[3,0,2]);
 const result=C.replay(settings,route);
 assert.equal(result.equal,true);
 assert.deepEqual(result.steps.map(e=>e.mark),[17,36,43]);
 assert.equal(result.steps[0].born,1);
 assert.deepEqual(graph.localCycles,[]);
 assert.deepEqual(graph.exactCycles,[]);
 assert.deepEqual(C.path(graph.edges.filter(v=>v.from!==2),start),[]);
 assert.throws(()=>C.replay(settings,[{...start,to:6}]),/Signal changed/);
 assert.throws(()=>C.replay(settings,[{...start,mark:999999}]),/Missing writer/);
 assert.throws(()=>C.replay(settings,[]),RangeError)
});
