// A present is a set of locally admissible readings at the SAME port.
// Every member must close through the same returned bits. No amplitudes,
// probabilities, winner, pruning order or observation history are stored.
(function(){
 'use strict';
 const seq=n=>Array.from({length:n},(_,i)=>i);
 const N=2048,probe=[0,3,2,4],allStates=seq(N);
 let local;
 function check(value,mask){
  if(!Number.isSafeInteger(value)||value<0||value>mask||(value&mask)!==value)
   throw new RangeError('超出可接入的范围')
 }
 function prepare(){
  if(local)return local;
  const machine=GenesisPersist.create(11,3,172),past=GenesisPast.create();
  const cores=Object.freeze(allStates.filter(x=>machine.events(x).some(p=>probe.every((v,i)=>p[i]===v))));
  const field=Uint16Array.from(allStates,past.field);
  const pins=Object.freeze(seq(11).filter(i=>field.some(y=>y>>i&1)));
  const full=pins.reduce((a,i)=>a|(1<<i),0);
  const expand=k=>pins.reduce((a,i,j)=>a|((k>>j&1)<<i),0);
  const wires=Object.freeze(seq(1<<pins.length).map(expand));
  const records=Object.freeze(cores.map(x=>past.detail(x).record));
  const sets=seq(1<<cores.length);
  const rows=sets.map(mask=>{
   const ids=Object.freeze(cores.map((_,i)=>i).filter(i=>mask>>i&1));
   const joined=ids.reduce((v,i)=>v|field[cores[i]],0);
   const first=machine.step(joined),read=machine.step(first);
   const conflict=ids.some(i=>records[i]!==records[ids[0]]);
   return Object.freeze({mask,ids,joined,first,read,conflict})
  });
  function detail(mask){check(mask,sets.length-1);return rows[mask]}
  // The four counterfactuals keep the detector fixed. The independent
  // control runs each input through both layers BEFORE combining outputs.
  function compare(i,j){
   if(!Number.isInteger(i)||!Number.isInteger(j)||i<0||j<0||i>=cores.length||j>=cores.length||i===j)
    throw new RangeError('请选择两个不同的现在');
   const a=1<<i,b=1<<j,trials=[0,a,b,a|b].map(detail);
   const [,u,v,together]=trials.map(x=>x.read);
   const separate=u|v;
   return {trials,separate,added:together&~separate,lost:(u&v)&~together}
  }
  local={cores,records,field,full,wires,sets,detail,compare};return local
 }
 const lengths=Object.freeze(seq(15).map(i=>4+2*i));
 const machines=new Map();
 function create(n=6){
  if(!lengths.includes(n))throw new RangeError('环长应为 4 至 32 的偶数');
  if(machines.has(n))return machines.get(n);
  const {cores,records,field,full,wires,sets,detail,compare}=prepare();
  // All sites except the shared port satisfy the original equation of
  // experiment 35. The residual at the port gives the required feedback q.
  const groups=new Map(wires.map(q=>[q,cores.map(()=>[])]));
  cores.forEach((x,i)=>{
   const v=Array(n);v[0]=x;
   for(let s=0;s<N;s++){
    v[1]=s;
    for(let j=2;j<n;j++)v[j]=v[j-2]^field[v[j-1]];
    if(s>v[n-1]||(v[n-2]^field[v[n-1]])!==x)continue;
    const q=s^v[n-1]^field[x];
    if(groups.has(q))groups.get(q)[i].push(Object.freeze(v.slice()))
   }
  });
  const byPort=new Map();
  for(const [q,columns] of groups){
   columns.forEach(x=>Object.freeze(x));
   byPort.set(q,columns.reduce((k,col,i)=>col.length?k|(1<<i):k,0))
  }
  function paths(i,q){
   check(q,full);
   if(!Number.isInteger(i)||i<0||i>=cores.length)throw new RangeError('没有这个自读状态');
   return groups.get(q)[i]
  }
  function support(q){check(q,full);return byPort.get(q)}
  function solve(wiring=full,mute=0){
   check(wiring,full);check(mute,sets.length-1);
   // Muting a sender only disconnects its output. It remains eligible
   // at the receiver. Recompute every solution, including the empty set.
   const trace=sets.map(k=>{
    const out=detail(k&~mute),q=out.read&wiring;
    return {k,read:out.read,q,next:support(q)}
   });
   const roots=sets.filter(k=>trace[k].next===k);
   // The static solutions have no ordering. Iterating from the open
   // system is a separate protocol and can miss a unique fixed point.
   const walk=[];
   let k=support(0);
   while(!walk.includes(k)){walk.push(k);k=trace[k].next}
   const start=walk.indexOf(k),period=walk.length-start;
   const selected=detail(walk[0]).conflict&&period===1&&roots.length===1&&
    detail(k).ids.length===1&&!!(k&walk[0]);
   return {n,wiring,mute,trace,roots,walk,start,period,selected}
  }
  const model=Object.freeze({n,cores,records,full,wires,detail,paths,support,solve,compare});
  machines.set(n,model);return model
 }
 function survey(){
  return lengths.flatMap(n=>{
   const m=create(n);
   return m.wires.map(wiring=>{
    const {roots,walk,start,period,selected}=m.solve(wiring);
    const singleton=roots.length===1&&m.detail(roots[0]).ids.length===1;
    return {n,wiring,roots,walk,start,period,singleton,selected,conflict:m.detail(walk[0]).conflict}
   })
  })
 }
 globalThis.GenesisNow=Object.freeze({create,lengths,survey})
})();
