// Static, unoriented cycles. At every position: L xor R = field(X).
// Recurrence is only a way to enumerate solutions of the cyclic constraints.
// Neither a history, an arrow nor an observer is part of a configuration.
(function(){
 'use strict';
 const N=2048,now=1359,probe=[0,3,2,4],tap=1<<3,charge=1<<2;
 const arms=Object.freeze(['natural','wire','erase','cut','rescue']);
 let math;
 function number(x){
  if(!Number.isInteger(x)||x<0||x>=N)throw new RangeError('每处状态应为 0 至 2047 的整数')
 }
 function tables(){
  if(math)return math;
  const net=GenesisPersist.create(11,3,172),T=Uint16Array.from({length:N},(_,i)=>net.step(i));
  // The same A probe is wired into each copy. This is a combinational
  // circuit within one site, not a clock advancing along either side.
  const sense=x=>T[x]^T[x^1],field=T.map(u=>sense(T[u]));
  const test=net.test(now,probe),natural=field[now];
  const outlets={natural,wire:(natural&~tap)|(sense(test.erase)&tap),
   erase:sense(test.erase),cut:sense(test.cut),rescue:sense(test.rescue)};
  const record=x=>Number(!!(T[T[x]]&charge)),response=x=>Number(!!(sense(x)&tap));
  math={net,T,field,outlets,record,response};
  return math
 }
 function create(n=16){
  if(!Number.isInteger(n)||n%2||n<4||n>32)throw new RangeError('环长应为 4 至 32 的偶数');
  const {net,T,field:G,outlets,record,response}=tables();
  const steps=Array.from({length:n},(_,i)=>i),half=n/2;
  const field=x=>{number(x);return G[x]};
  function outlet(arm){
   if(!arms.includes(arm))throw new RangeError('未知接线方式');
   return outlets[arm]
  }
  function valid(x,arm='natural'){
   const atZero=outlet(arm);
   if(!Array.isArray(x)||x.length!==n||!steps.every(i=>Number.isInteger(x[i])&&x[i]>=0&&x[i]<N))return false;
   if(arm!=='natural'&&x[0]!==now)return false;
   return steps.every(i=>(x[(i+n-1)%n]^x[(i+1)%n])===((i||arm==='natural')?G[x[i]]:atZero))
  }
  // Fix the measured core but not a starting past. Every one of 2048
  // choices of a neighbor fixes a unique candidate. Close BOTH seams.
  function solve(arm='natural',pin=null){
   const atZero=outlet(arm),rows=[];
   if(pin!==null)number(pin);
   const v=Array(n);v[0]=now;
   for(let s=0;s<N;s++){
    v[1]=s;
    for(let j=2;j<n;j++)v[j]=v[j-2]^G[v[j-1]];
    if(pin!==null&&v[half]!==pin)continue;
    if(s>v[n-1]||(v[n-1]^s)!==atZero||(v[n-2]^G[v[n-1]])!==now)continue;
    rows.push(v.slice())
   }
   return rows
  }
  function inspect(v,arm='natural'){
   if(v?.[0]!==now||!valid(v,arm))throw new RangeError('不是当前观察位置的闭合解');
   // Score the two possible readings on the rest of the ring. Exclude
   // ALL copies of the tested present. Never break a tie using labels.
   const marks=v.map(record),signals=v.map(response);
   if(arm==='erase'||arm==='cut')marks[0]^=1;
   const score=d=>steps.filter(i=>v[i]!==now&&marks[i]===signals[(i+n+d)%n]).length;
   const plus=score(1),minus=score(-1),direction=Math.sign(plus-minus);
   const target=direction===1?1:direction===-1?n-1:null;
   const period=steps.find(k=>k>0&&steps.every(i=>v[(i+k)%n]===v[i]))||n;
   const meet=steps.find(k=>k>0&&v[k]===v[n-k]);
   return {marks,signals,plus,minus,direction,period,meet,
    tested:v.filter(x=>x!==now).length,match:direction?marks[0]===signals[target]:null}
  }
  // Do not count observing the same cycle at a different site as
  // discovering another world. The intervention, if any, is rooted at 0.
  function key(v){
   const keys=[];
   for(const k of steps)if(v[k]===now){
    for(const d of [1,-1])keys.push(steps.map(i=>v[(n+k+i*d)%n]).join('.'))
   }
   return keys.sort()[0]
  }
  function report(){
   const paths=solve(),views=paths.map(x=>inspect(x));
   const forced=steps.slice(0,half+1).map(i=>{
    const values=Array.from(new Set(paths.flatMap(v=>[v[i],v[(n-i)%n]]))).sort((a,b)=>a-b);
    if(!values.length)return {values,on:0,off:0};
    return {values,on:values.reduce((x,y)=>x&y),off:(N-1)^values.reduce((x,y)=>x|y)}
   });
   const oriented=views.filter(x=>x.direction).length;
   return {n,paths,views,forced,worlds:new Set(paths.map(key)).size,oriented,
    hits:views.filter(x=>x.match===true).length,early:views.filter(x=>x.meet<half).length}
  }
  // Optional independent check with no observation fixed, including
  // both orientations and all labeled origins. Count ordered pairs only.
  function census(){
   const counts=new Uint16Array(N);
   let total=0;
   for(let a=0;a<N;a++)for(let b=0;b<N;b++){
    let x=a,y=b;
    for(let j=0;j<n;j++){const z=x^G[y];x=y;y=z}
    if(x===a&&y===b){counts[a]++;total++}
   }
   const cores=[];
   for(let a=0;a<N;a++)if(counts[a]&&net.events(a).some(p=>p.every((v,j)=>v===probe[j])))cores.push(a);
   return {n,total,states:counts.filter(Boolean).length,cores,observed:counts[now]}
  }
  function detail(x){
   number(x);
   return {core:x,first:T[x],second:T[T[x]],record:record(x),response:response(x),out:G[x]}
  }
  return {n,now,field,outlet,valid,solve,inspect,report,census,detail,key}
 }
 globalThis.GenesisPast=Object.freeze({create,arms})
})();
