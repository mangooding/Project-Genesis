(function(){
 'use strict';
 // Observation only. These functions never advance or alter the circuit.
 const width=6,horizon=4,tolerance=1e-12;
 function share(row){
  if(row?.length!==4)return undefined;
  let s=0;
  for(let d=0;d<4;d++){
   if(!Number.isFinite(row[d])||row[d]<0)return undefined;
   s+=row[d]
  }
  if(!Number.isFinite(s))return undefined;
  // A silent contact has no directional distribution.
  return s?[row[0]/s,row[1]/s,row[2]/s,row[3]/s]:null
 }
 function error(a,b){
  let loss=0;
  for(let d=0;d<4;d++)loss+=(a[d]-b[d])**2;
  return loss
 }

 // Index permutations retain multiplicities when multiple contacts coincide.
 const orders=[];
 function enumerate(seq,left){
  if(!left.length){orders.push(seq);return}
  for(const i of left)enumerate(seq.concat(i),left.filter(j=>j!==i))
 }
 enumerate([],Array.from({length:width},(_,i)=>i));

 function replay(past,dream){
  if(!(past?.length>=width&&dream?.length>=width))return null;
  const last=Array.from(past.slice(-width),share),waves=Array.from(dream,share);
  if(last.includes(null)||last.includes(undefined)||waves.includes(null)||waves.includes(undefined))return null;
  const hold=last.reduce((s,p)=>s+error(p,last[width-1]),0)/width;
  // Give every ordering the same opportunity to pick its best window.
  // Cache each pairwise error once for all 720 searches.
  const costs=last.map(p=>Float64Array.from(waves,w=>error(p,w)));
  let start=0,loss=Infinity,count=0;
  for(const order of orders){
   let best=Infinity,at=0;
   for(let i=0;i<=waves.length-width;i++){
    let s=0;
    for(let j=0;j<width;j++)s+=costs[order[j]][i+j];
    if(s<best){best=s;at=i}
   }
   if(order===orders[0]){loss=best/width;start=at}
   if(best/width<=loss+tolerance)count++
  }
  const rank=count/orders.length;
  return {start,loss,rank,hold,hit:rank<=.05&&loss<hold}
 }

 function forecast(past,dream,future){
  if(past?.length!==12||!(dream?.length>=horizon)||future?.length!==horizon)return null;
  const history=Array.from(past,share),last=history.at(-1);
  if(!last||history.includes(undefined))return null;
  const active=history.filter(Boolean),average=[0,0,0,0];
  for(const p of active)for(let d=0;d<4;d++)average[d]+=p[d];
  for(let d=0;d<4;d++)average[d]/=active.length;
  let loss=0,hold=0,mean=0;
  // No window selection or time shifting is allowed for the future.
  for(let i=0;i<horizon;i++){
   const guess=share(dream[i]),truth=share(future[i]);
   if(!guess||!truth)return null;
   loss+=error(guess,truth);hold+=error(last,truth);mean+=error(average,truth)
  }
  loss/=horizon;hold/=horizon;mean/=horizon;
  return {loss,hold,mean,win:loss<hold&&loss<mean}
 }

 function novelty(past,dream){
  if(!past?.length||!dream?.length)return null;
  const history=Array.from(past,share),series=[];
  if(history.includes(undefined)||!history.some(Boolean))return null;
  let index=0,distance=0,near=null;
  for(let i=0;i<dream.length;i++){
   const wave=share(dream[i]);
   if(wave===undefined)return null;
   if(!wave){series.push(0);continue}
   let min=Infinity,source=null;
   for(let j=0;j<history.length;j++){
    const p=history[j];if(!p)continue;
    let s=0;
    for(let d=0;d<4;d++)s+=Math.abs(wave[d]-p[d])/2;
    if(s<min){min=s;source=j}
   }
   series.push(min);
   if(near===null||min>distance){index=i;distance=min;near=source}
  }
  return {index,distance,near,series}
 }
 globalThis.GenesisInnerStudy={replay,forecast,novelty}
})();
