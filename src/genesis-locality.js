// Each end of a link keeps its own compatible subset. No joint readout
// or equality condition is imposed. Static constraints and update orders
// are different questions, even for two identical local circuits.
(function(){
 'use strict';
 const N=GenesisNow,sets=Array.from({length:32},(_,i)=>i);
 function create(n=14){
  const m=N.create(n),read=sets.map(k=>m.detail(k).read);
  const mark=sets.map(k=>{
   const d=m.detail(k);
   return d.ids.length===0?'empty':d.conflict?'both':String(m.records[d.ids[0]])
  });
  function receive(w){
   if(!m.wires.includes(w))throw new RangeError('只能接回 A、B、D、I、K');
   return read.map(r=>m.support(w&r))
  }
  const order=(a,b)=>a-b;
  function pair(a=258,b=a){
   const A=receive(a),B=receive(b);
   const pairs=sets.filter(x=>A[B[x]]===x).map(x=>[x,B[x]]);
   // The replay control takes separate recordings of the two marginal
   // repertoires. It forgets which readings were obtained together.
   const left=[...new Set(pairs.map(p=>p[0]))].sort(order);
   const right=[...new Set(pairs.map(p=>p[1]))].sort(order);
   const replay=left.flatMap(x=>right.map(y=>[x,y]));
   function run(first){
    let x=m.support(0),y=x;
    const walk=[],seen=new Map();
    while(!seen.has(32*x+y)){
     seen.set(32*x+y,walk.length);walk.push([x,y]);
     const u=A[y],v=B[x];
     x=first==='right'?A[v]:u;
     y=first==='left'?B[u]:v
    }
    const start=seen.get(32*x+y);
    return {walk,start,period:walk.length-start}
   }
   const any=pairs.length>0;
   const opposite=([x,y])=>(mark[x]==='0'&&mark[y]==='1')||(mark[x]==='1'&&mark[y]==='0');
   return {n,a,b,pairs,replay,left,right,together:run('together'),leftFirst:run('left'),rightFirst:run('right'),
    linked:pairs.length<replay.length,unequal:any&&pairs.every(([x,y])=>x!==y),
    disjoint:any&&pairs.every(([x,y])=>x&&y&&!(x&y)),opposed:any&&pairs.every(opposite)}
  }
  function trio(w=258){
   const response=receive(w),frozen=[],live=[];
   // Keep the old pair relation on all edges, without opening new ports.
   for(const [x,y] of pair(w).pairs)for(const z of sets){
    if(response[x]===z&&response[z]===x&&response[y]===z&&response[z]===y)frozen.push([x,y,z])
   }
   // A real third input changes what a listener receives. Combine the
   // incoming bits with the same OR contact as in experiment 36.
   const from=(x,y)=>m.support((read[x]|read[y])&w);
   for(const x of sets)for(const y of sets){
    const z=from(x,y);
    if(x===from(y,z)&&y===from(x,z))live.push([x,y,z])
   }
   return {n,w,frozen,live}
  }
  return {n,m,read,mark,pair,trio}
 }
 function survey(){
  return N.lengths.flatMap(n=>{
   const model=create(n);
   return model.m.wires.map(w=>{
    const p=model.pair(w),t=model.trio(w);
    return {n,w,pairs:p.pairs,replay:p.replay.length,linked:p.linked,unequal:p.unequal,
     disjoint:p.disjoint,opposed:p.opposed,period:p.together.period,
     frozen:t.frozen.length,live:t.live.length}
   })
  })
 }
 // Remove the readout ports, the observer core filter and all feedback.
 // Enumerate the unchanged substrate from experiment 35. Only AFTER
 // solving, check for a complete self-read at any position or probe.
 function silence(n=14){
  if(!N.lengths.includes(n))throw new RangeError('环长应为 4 至 32 的偶数');
  const past=GenesisPast.create(n),net=GenesisPersist.create(11,3,172);
  const field=Uint16Array.from({length:2048},(_,i)=>past.field(i));
  const groups=new Map();
  let total=0,quiet=0;
  for(let a=0;a<2048;a++)for(let b=0;b<2048;b++){
   let x=a,y=b;
   for(let i=0;i<n;i++){const z=x^field[y];x=y;y=z}
   if(x!==a||y!==b)continue;
   const row=[a,b];
   for(let i=2;i<n;i++)row.push(row[i-2]^field[row[i-1]]);
   total++;
   const sites=row.flatMap((s,i)=>net.active(s)?[i]:[]);
   if(!sites.length)quiet++;
   // Each dihedral class has a representative starting at its minimum.
   // Keep the full key to account for repeated and reflected motifs.
   if(a!==Math.min(...row)||b>row[n-1])continue;
   let key=null;
   for(let i=0;i<n;i++)if(row[i]===a)for(const d of [1,-1]){
    const k=row.map((_,j)=>row[(n+i+d*j)%n]).join('.');
    if(key===null||k<key)key=k
   }
   if(groups.has(key))continue;
   const period=row.findIndex((v,i)=>i>0&&v===a&&row[(i+1)%n]===b);
   groups.set(key,{row,sites,period:period<0?n:period})
  }
  const worlds=[...groups.values()],silent=worlds.filter(x=>!x.sites.length);
  return {n,total,quiet,worlds,silent,full:silent.filter(x=>x.period===n)}
 }
 globalThis.GenesisLocality=Object.freeze({create,survey,silence})
})();
