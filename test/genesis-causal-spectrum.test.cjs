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
 'genesis-nested-field','genesis-nested','genesis-causal-study','genesis-causal-spectrum']){
 require('../src/'+name)
}
const S=GenesisCausalSpectrum,N=GenesisNested;
const settings={seed:37,stock:48,rounds:16,barrier:.35,bits:3};

test('both channel widths round-trip every code, including wrapped seeds',()=>{
 for(const bits of [3,4])for(const seed of [1,999]){
  const count=2**bits,seeds=new Set();
  for(let id=0;id<count;id++){
   const w=S.decode(id,{bits,seed});
   assert.equal(w.seed,(seed-1+Math.floor(id*999/count))%999+1);
   seeds.add(w.seed);
   assert.equal(S.encode(w,bits),id)
  }
  assert.equal(seeds.size,count)
 }
 for(const bits of [0,2,3.5,5,NaN])assert.throws(()=>S.run({bits}),RangeError);
 for(const id of [-1,.5,8,NaN])assert.throws(()=>S.decode(id),RangeError);
 for(const seed of [0,1000,1.2,NaN])assert.throws(()=>S.decode(0,{seed}),RangeError);
 assert.throws(()=>S.encode({origin:[],law:[]}),RangeError)
});

test('each direction reads velocity and signed row response, independent of the author',()=>{
 const e={origin:Array(8).fill(0),law:Array(16).fill(0)};
 assert.equal(S.encode(e,4),0);
 e.origin[0]=.5;
 e.origin[5]=-.5;
 e.law[8]=-.5; // opposite direction, negative coefficient
 e.law[15]=.5;
 assert.equal(S.encode(e,4),15);
 e.law[2]=1; // cancel the first velocity
 e.origin[1]=-1;
 assert.equal(S.encode(e,4),3);
 assert.equal(S.encode({...e,id:77,seed:2,mark:4,cell:19,born:9,signal:1},3),1)
});

test('simultaneous peeling retains downstream worlds and counts parallel records',()=>{
 const edges=[
  {from:0,to:1},{from:0,to:1},{from:1,to:2},
  {from:3,to:4,born:1,exact:true},{from:4,to:3,born:0,exact:true},
  {from:4,to:5},{from:6,to:6,born:2,exact:false}
 ];
 assert.deepEqual(S.analyze(8,edges),{
  cycles:[[3,4],[6]],localCycles:[[6]],exactCycles:[[3,4]],
  survivors:[3,4,5,6],layers:[[0,7],[1],[2]]
 });
 assert.deepEqual(S.analyze(0,[]),{cycles:[],localCycles:[],exactCycles:[],survivors:[],layers:[]})
});

test('the complete graph contains every actual emission from one run per signal',t=>{
 const spawn=N.spawn,observed=[],nodes=[];
 t.mock.method(N,'root',()=>assert.fail('unexpected root world'));
 t.mock.method(N,'spawn',(input,opts)=>{
  const from=nodes.length;
  assert.deepEqual(input,S.decode(from,settings));
  assert.deepEqual(opts,{rounds:settings.rounds});
  const w=spawn(input,opts),f=w.frames.at(-1);
  nodes.push({id:from,seed:input.seed,alive:f.agents.length,viable:w.physical.viable,
   births:f.births.reduce((a,b)=>a+b,0)});
  for(const e of w.events){
   const {id,t,mark,cell,born,signal,origin,law}=e;
   let to=0;
   for(let i=0;i<3;i++){
    const row=law.slice(i*4,i*4+4);
    const response=row.reduce((a,b)=>a+b,0)-2*row[(i+2)%4];
    to=to*2+Number(2*(origin[i]-origin[i+4])+response>0)
   }
   const dest=S.decode(to,settings);
   const exact=e.seed===dest.seed&&origin.every((x,i)=>x===dest.origin[i])&&law.every((x,i)=>x===dest.law[i]);
   observed.push({from,to,t,id,mark,born,cell,signal,exact})
  }
  return w
 });
 const result=S.run(settings);
 assert.equal(nodes.length,8);
 assert.ok(observed.length>0);
 assert.deepEqual(result.nodes,nodes);
 assert.deepEqual(result.edges,observed);
 assert.deepEqual(result,{bits:3,nodes,edges:observed,...S.analyze(8,observed)});
 t.mock.restoreAll();
 const closed=S.run({...settings,barrier:1});
 assert.deepEqual(closed.nodes,nodes);
 assert.deepEqual(closed.edges,[]);
 assert.deepEqual(closed.layers,[nodes.map(n=>n.id)]);
 assert.deepEqual(closed.survivors,[]);
 assert.deepEqual(closed.cycles,[])
});

test('exact matching requires the original seed and every component, even in the same bin',t=>{
 const dest=S.decode(0);
 t.mock.method(N,'spawn',input=>{
  const events=[];
  if(input.seed===dest.seed){
   for(let i=0;i<4;i++)events.push({...structuredClone(dest),t:1,id:i+1,mark:i+1,born:0,cell:i,signal:.5});
   events[1].seed++;
   events[2].origin[7]+=Number.EPSILON;
   events[3].law[15]+=Number.EPSILON
  }
  return {events,frames:[{agents:[],births:[]}],physical:{viable:0}}
 });
 const graph=S.run();
 assert.deepEqual(graph.edges.map(e=>e.to),[0,0,0,0]);
 assert.deepEqual(graph.edges.map(e=>e.exact),[true,false,false,false]);
 assert.deepEqual(graph.exactCycles,[[0]]);
 assert.deepEqual(graph.localCycles,[])
});
