'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-metrics','genesis-model','genesis-trace','genesis-mask','genesis-copy']){
 require('../src/'+name)
}
const {create,limit,width:W,height:H}=GenesisModel;
const {find,experiment}=GenesisCopy;

function observe(config){
 const world=create(config),frames=[world.snapshot()];
 while(frames.length<=limit)frames.push(world.advance());
 const analysis=GenesisTrace.scan(frames);
 return {analysis,events:analysis.events,frames}
}

test('the default seed has persistent splits but no matched pair at 62 per mille',()=>{
 const {events,frames}=observe({seed:37,fade:62});
 assert.ok(events.length>0);
 assert.deepEqual(find(events,frames),[])
});

test('the first 65 per mille candidate survives all three controls, two others lack follow-up',()=>{
 const config={seed:37,fade:65},{events,frames}=observe(config);
 const input=[frames[33],frames[63],frames[68]],before=structuredClone(input);
 const rows=find(events,frames),first=rows[0];
 assert.equal(events.length,58);
 assert.equal(rows.length,3);
 assert.deepEqual([first.id+1,first.ref.t,first.event.t,first.end,first.until],[39,33,50,63,68]);
 for(const row of rows){
  const trial=experiment(config,row);
  for(let t=1;t<row.until;t++)assert.equal(trial.advance(),null);
  const r=trial.advance();
  assert.throws(()=>trial.advance(),RangeError);
  if(row!==first){
   assert.equal(row.until,limit);
   assert.equal(r.independent,null);
   assert.equal(r.passed,false);
   continue
  }
  assert.deepEqual(r.missing,[0,0,0]);
  assert.ok(r.earlyGone&&r.control&&r.independent&&r.passed);
  assert.deepEqual(r.shamTrace.map(q=>q.t),[61,62,63]);
  assert.deepEqual(r.lateTrace.map(q=>q.t),[63,64,65,66,67,68]);
  assert.ok(r.removed>0);
  for(const i of first.ref.cells){
   assert.equal(r.runs.early[33].light[i],0);
   assert.equal(r.runs.sham[33].light[i],frames[33].light[i])
  }
  for(const i of first.home.at(-1).cells)assert.equal(r.runs.late[63].light[i],0);
  for(const i of first.copy.at(-1).cells)assert.equal(r.runs.late[63].light[i],frames[63].light[i])
 }
 assert.deepEqual(input,before)
});

test('the new branch in the 32/67 sample divides again without a second qualifying pair',()=>{
 const config={seed:37,feed:32,fade:67},{events,frames,analysis}=observe(config);
 const [row]=find(events,frames);
 assert.deepEqual([row.id+1,row.ref.t,row.event.t,row.end,row.until],[18,9,32,47,52]);
 const info=GenesisCopy.context(row,analysis,frames);
 assert.deepEqual([info.others,info.similar],[52,42]);
 assert.equal(info.next.t,68);
 assert.equal(info.repeat,undefined);
 const engine=experiment(config,row);
 let checks;
 while(!checks)checks=engine.advance();
 assert.deepEqual(checks.missing,[0,0,0]);
 assert.ok(checks.passed)
});

test('a pre-lit destination, a short match or a change in scale disqualifies a pair',()=>{
 function square(t,x,side=4){
  const area=side*side,cells=Int32Array.from({length:area},(_,i)=>x+i%side+W*Math.floor(i/side));
  return {t,cells,area,light:area*.3}
 }
 const frames=[],light=new Float32Array(W*H);
 frames[3]={light};
 const parents=Array.from({length:6},(_,i)=>square(i+1,5));
 const left=Array.from({length:5},(_,i)=>square(i+7,5));
 const right=Array.from({length:5},(_,i)=>square(i+7,25));
 for(const i of parents[2].cells)light[i]=.3;
 const split={t:7,parents,left,right},check=changes=>find([{...split,...changes}],frames);
 assert.equal(check({}).length,1);
 assert.deepEqual(check({right:right.slice(0,4)}),[]);
 assert.deepEqual(check({right:right.map(n=>square(n.t,25,5))}),[]);
 assert.deepEqual(check({left:left.map(n=>square(n.t,50))}),[]);
 for(const i of right[0].cells)light[i]=.3;
 assert.deepEqual(check({}),[])
});
