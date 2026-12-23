(function(){
 'use strict';
 const windowSize=12,hold=6;

 // The material arrows point from prey to consumer. A circuit ID, never
 // a colour, connects two separate and already verified predation events.
 function foodChains(observations){
  const {predation}=GenesisEcosystem.classify(observations);
  const chains=[],byHunter=new Map(),used=new Set();
  predation.sort((p,q)=>p.t-q.t);
  for(const e of predation){
   const c=e.a,prey=e.b;
   if(c.id===prey.id)continue;
   if(!used.has(prey.id)){
    const prev=byHunter.get(prey.id)?.findLast(p=>p.t<e.t&&p.b.id!==c.id);
    if(prev){
     const a=prev.b,b=prev.a;
     chains.push({from:prev.t,to:e.t,a,b,c,distinct:new Set([a.family,b.family,c.family]).size===3,
      first:b.taken,second:c.taken});
     used.add(prey.id)
    }
   }
   if(!byHunter.has(c.id))byHunter.set(c.id,[]);
   byHunter.get(c.id).push(e)
  }
  return chains
 }

 function populationCrashes(frames){
  const population=frames.map(f=>f.counts.reduce((a,b)=>a+b,0)),crashes=[];
  let episode=null,streak=0,earliest=0;
  for(let i=1;i<frames.length;i++){
   const n=population[i],t=frames[i].t;
   if(!episode){
    let top=i-1;
    for(let j=i-2;j>=earliest&&t-frames[j].t<=windowSize;j--){
     if(population[j]>population[top])top=j
    }
    const peak=population[top],start=frames[top].t;
    if(t-start>windowSize||peak<16||2*n>peak)continue;
    episode={start,low:t,recovered:null,peak,bottom:n};
    crashes.push(episode)
   }
   if(t-episode.start<=windowSize&&n<episode.bottom){
    episode.low=t;episode.bottom=n
   }
   // The recovery date is the confirmation round, not the first uptick.
   if(t!==frames[i-1].t+1)streak=0;
   streak=5*n>=4*episode.peak?streak+1:0;
   if(streak===hold){
    episode.recovered=t;episode=null;streak=0;earliest=i-hold+1
   }
  }
  return crashes
 }

 function lineageLosses(frames){
  // Look back over the supplied record only. A final positive count is
  // not an extinction, nor is an absence followed by a later observation.
  const last=[],extinctions=[];
  frames.forEach((f,i)=>f.counts.forEach((n,k)=>{if(n>0)last[k]=i}));
  for(let i=0;i+1<frames.length;i++){
   if(!last.includes(i))continue;
   const {t:start,counts}=frames[i],lost=[];
   let present=0,end=i;
   counts.forEach((n,k)=>{
    if(n<=0)return;
    present++;
    const gone=last[k]+1;
    if(gone<frames.length&&frames[gone].t-start<=windowSize){
     lost.push(k);end=Math.max(end,gone)
    }
   });
   if(present>=3&&2*lost.length>=present){
    extinctions.push({start,end:frames[end].t,lost});
    i=end-1
   }
  }
  return extinctions
 }

 function scan({frames,observations}){
  const end=frames.at(-1)?.t??-1;
  return {chains:foodChains(observations.filter(e=>e.t<=end)),
   crashes:populationCrashes(frames),extinctions:lineageLosses(frames)}
 }
 globalThis.GenesisHabitatEvents={scan}
})();
