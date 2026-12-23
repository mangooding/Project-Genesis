'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const module of ['dao-model','genesis-metrics','genesis-model','genesis-trace'])require('../src/'+module);
const {width:W,height:H,limit,defaults,create}=GenesisModel;
const {scan,fork,overlap}=GenesisTrace;

function* frames(config){
 const world=create(config);
 yield world.snapshot();
 for(let t=1;t<=limit;t++)yield world.advance()
}

test('the default field produces two successive divisions, both lost without recycling or amplification',()=>{
 const result=scan(frames(defaults));
 assert.equal(result.splits,46);
 assert.equal(result.events.length,16);
 assert.equal(Math.max(...result.events.map(e=>e.depth)),2);
 const first=result.events[0];
 assert.equal(first.t,8);
 assert.deepEqual(first.children.map(e=>e.t),[24]);
 const line=GenesisTrace.lineage(first);
 assert.equal(line.end,28);
 assert.equal(line.rows.size,25);
 for(let t=4;t<=28;t++){
  const nodes=line.rows.get(t);
  assert.ok(nodes.every(node=>node.t===t&&node.live));
  assert.equal(nodes.length,(t>=8&&t<=12)||t>=24?2:1)
 }
 assert.equal(line.rows.get(14)[0],first.right[6]);
 for(const law of ['conservation','recursion']){
  const control=scan(frames({[law]:false}));
  assert.equal(control.splits,0);
  assert.deepEqual(control.events,[])
 }
});

test('same-seed interventions yield distinct daughter overlaps and preserve the full ledger',()=>{
 // Only the first twelve beats are needed to locate the first qualifying event.
 const history=frames(defaults);
 const samples=Array.from({length:13},()=>history.next().value);
 const [event]=scan(samples).events;
 assert.equal(event.t,8);
 assert.deepEqual(overlap(event,samples[12]),[{hit:55,area:55},{hit:69,area:69}]);
 for(const mode of ['remove','half','alone']){
  const branch=fork(defaults,event,mode);
  assert.equal(branch.start,4);
  assert.equal(branch.end,mode==='alone'?80:12);
  let f;
  for(let t=1;t<=branch.end;t++){
   f=branch.advance();
   assert.equal(f.t,t);
   assert.ok(f.error<1e-8);
   assert.equal(f.lost,0);
   if(t<4)assert.deepEqual(f,samples[t]);
   if(t===4){
    assert.deepEqual(f.dark,samples[4].dark);
    if(mode==='alone')assert.equal(f.count,1)
   }
  }
  if(mode==='alone')assert.equal(f.count,11);
  else assert.deepEqual(overlap(event,f),[{hit:mode==='half'?49:0,area:55},{hit:0,area:69}]);
  assert.throws(()=>branch.advance(),RangeError)
 }
});

// A 9-by-4 rectangle crosses both seams. Removing its middle column leaves two squares.
function rectangle(t,shape=t<5?'one':'two'){
 const light=new Float32Array(W*H),converted=new Float32Array(W*H),spent=new Float32Array(W*H);
 if(shape!=='none')for(let y=-2;y<2;y++)for(let x=-4;x<=4;x++){
  if(shape==='two'&&x===0)continue;
  const i=((y+H)%H)*W+(x+W)%W;
  light[i]=.25;converted[i]=.25;spent[i]=.25
 }
 return {t,light,converted,spent}
}
const example=()=>Array.from({length:9},(_,i)=>rectangle(i+1));

test('the observer respects both seams and leaves every snapshot intact',()=>{
 const input=example(),original=structuredClone(input);
 const wrapped=scan(input,true),flat=scan(input,false);
 assert.deepEqual(wrapped.stats[0],{count:1,bounded:1,active:1});
 assert.equal(wrapped.events.length,1);
 assert.equal(wrapped.events[0].parents[0].area,36);
 assert.equal(wrapped.events[0].left[0].area,16);
 assert.equal(wrapped.events[0].right[0].area,16);
 assert.equal(flat.stats[0].count,4);
 assert.equal(flat.events.length,0);
 assert.deepEqual(input,original)
});

test('a missing beat, interruption or merger breaks continuity',()=>{
 for(const shape of ['none','one']){
  const input=example();
  input[6]=rectangle(7,shape);
  assert.equal(scan(input).events.length,0)
 }
 const gap=example();
 for(const frame of gap.slice(6))frame.t++;
 assert.equal(scan(gap).events.length,0)
});

test('a geometrical split alone cannot substitute for turnover in both directions',()=>{
 for(const key of ['converted','spent']){
  const input=example();
  for(const frame of input)frame[key].fill(0);
  const result=scan(input);
  assert.equal(result.splits,1);
  assert.equal(result.events.length,0);
  assert.ok(result.stats.every(s=>s.active===0))
 }
});
