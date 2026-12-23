(function(){
 'use strict';
 const threshold=.20,minSize=4;
 let cache;

 // Reuse the same directed edges for connectivity and spatial correlation.
 // A wrapped axis with one or two cells adds no distinct neighbours.
 function grid(w,h,wrap){
  if(cache&&cache.w===w&&cache.h===h&&cache.wrap===wrap)return cache;
  const n=w*h,offset=new Int32Array(n+1),edges=new Int32Array(4*n);
  let k=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x;
   if(x>0)edges[k++]=i-1;
   else if(wrap&&w>2)edges[k++]=i+w-1;
   if(x+1<w)edges[k++]=i+1;
   else if(wrap&&w>2)edges[k++]=i-w+1;
   if(y>0)edges[k++]=i-w;
   else if(wrap&&h>2)edges[k++]=i+n-w;
   if(y+1<h)edges[k++]=i+w;
   else if(wrap&&h>2)edges[k++]=i-n+w;
   offset[i+1]=k
  }
  cache={w,h,wrap,offset,edges,marked:new Uint8Array(n),queue:new Int32Array(n)};
  return cache
 }

 function measure(values,w,h,wrap=true,visit){
  const n=w*h;
  if(!Number.isInteger(w)||w<1||!Number.isInteger(h)||h<1||values.length!==n)
   throw new RangeError('Field dimensions must match the brightness array');
  const {offset,edges,marked,queue}=grid(w,h,wrap);
  let peak=values[0],sum=0,active=0,count=0,largest=0;
  for(let i=0;i<n;i++){
   const v=values[i];
   sum+=v;
   if(v>peak)peak=v;
   marked[i]=v>=threshold?1:0;
   active+=marked[i]
  }
  const mean=sum/n;
  let variance=0,cross=0;
  for(let i=0;i<n;i++){
   const v=values[i]-mean;
   variance+=v*v;
   for(let k=offset[i];k<offset[i+1];k++)cross+=v*(values[edges[k]]-mean);
   if(!marked[i])continue;
   let size=1;
   marked[i]=0;queue[0]=i;
   for(let head=0;head<size;head++){
    const at=queue[head];
    for(let k=offset[at];k<offset[at+1];k++){
     const j=edges[k];
     if(marked[j]){marked[j]=0;queue[size++]=j}
    }
   }
   if(size>=minSize){
    count++;largest=Math.max(largest,size);
    if(visit)visit(queue.slice(0,size))
   }
  }
  // Global Moran's I with unit edge weights. Flat fields have no contrast.
  const coherence=offset[n]&&variance>Number.EPSILON*n?n*cross/(offset[n]*variance):0;
  return {peak,mean,active,count,largest,coherence}
 }

 function shuffle(values,seed){
  const out=new Float32Array(values);
  let state=seed>>>0;
  for(let i=out.length-1;i>0;i--){
   state=(Math.imul(1664525,state)+1013904223)>>>0;
   const j=Math.floor((i+1)*state/4294967296),v=out[i];
   out[i]=out[j];out[j]=v
  }
  return out
 }

 globalThis.GenesisMetrics={measure,shuffle,threshold}
})();
