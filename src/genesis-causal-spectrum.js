(function(){
 'use strict';
 const N=GenesisNested,study=GenesisCausalStudy;
 const defaults={...N.defaults,rounds:16,bits:3};
 const vector=(a,n)=>Array.isArray(a)&&a.length===n&&Array.from(a).every(Number.isFinite);
 const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
 function size(bits){
  if(bits!==3&&bits!==4)throw new RangeError('Invalid channel width');
  return 2**bits
 }
 // Read directions in order, high bit first. Each row responds positively
 // to its own and adjacent ports, negatively to the opposing port.
 const weight=(i,j)=>(i+2)%4===j?-1:1;
 function encode({origin,law},bits=defaults.bits){
  size(bits);
  if(!vector(origin,8)||!vector(law,16))throw new RangeError('Invalid signal');
  let code=0;
  for(let i=0;i<bits;i++){
   let projection=(origin[i]-origin[i+4])/2;
   for(let j=0;j<4;j++)projection+=weight(i,j)*law[4*i+j]/4;
   code=2*code+Number(projection>0)
  }
  return code
 }
 function decode(id,options={}){
  const {bits,seed,stock,barrier}={...defaults,...options},count=size(bits);
  if(!Number.isInteger(id)||id<0||id>=count||!Number.isInteger(seed)||seed<1||seed>999)
   throw new RangeError('Invalid signal or seed');
  // Untransmitted directions are neutral. A transmitted sign projects
  // back to exactly +/- .75. Space the seeds evenly around the seed range.
  const origin=Array(8).fill(0),law=Array(16).fill(0);
  for(let i=0;i<bits;i++){
   const s=id&(1<<(bits-1-i))?1:-1;
   origin[i]=s/2;
   origin[i+4]=-s/2;
   for(let j=0;j<4;j++)law[4*i+j]=s*weight(i,j)/4
  }
  return {seed:(seed-1+Math.floor(id*999/count))%999+1,origin,law,stock,barrier}
 }
 function analyze(count,edges){
  const cycles=study.cycles(count,edges);
  const localCycles=study.cycles(count,edges.filter(e=>e.born>0));
  const exactCycles=study.cycles(count,edges.filter(e=>e.exact));
  // Remove every unsupported node simultaneously per layer. Parallel
  // inscriptions count separately on both insertion and removal. Worlds
  // fed by a cycle can survive this test without belonging to a cycle.
  const incoming=Array(count).fill(0),out=Array.from({length:count},()=>[]);
  for(const {from,to} of edges){
   incoming[to]++;
   out[from].push(to)
  }
  const layers=[];
  let survivors=Array.from({length:count},(_,i)=>i);
  while(survivors.length){
   const removed=survivors.filter(i=>incoming[i]===0);
   if(!removed.length)break;
   layers.push(removed);
   survivors=survivors.filter(i=>incoming[i]>0);
   for(const from of removed)for(const to of out[from])incoming[to]--
  }
  return {cycles,localCycles,exactCycles,survivors,layers}
 }
 function run(options={}){
  const settings={...defaults,...options},{bits,rounds}=settings;
  const inputs=Array.from({length:size(bits)},(_,i)=>decode(i,settings));
  const nodes=[],edges=[];
  // Every possible signal runs once. Neither incoming edges nor the
  // existence of a cycle can affect physics, writing or eligibility.
  for(const [from,input] of inputs.entries()){
   const w=N.spawn(input,{rounds}),last=w.frames.at(-1);
   nodes.push({id:from,seed:input.seed,alive:last.agents.length,
    births:last.births.reduce((a,b)=>a+b,0),viable:w.physical.viable});
   for(const e of w.events){
    const to=encode(e,bits),dest=inputs[to];
    const exact=e.seed===dest.seed&&same(e.origin,dest.origin)&&same(e.law,dest.law);
    const {t,id,mark,born,cell,signal}=e;
    edges.push({from,to,t,id,mark,born,cell,signal,exact})
   }
  }
  return {bits,nodes,edges,...analyze(inputs.length,edges)}
 }
 globalThis.GenesisCausalSpectrum={run,encode,decode,analyze}
})();
