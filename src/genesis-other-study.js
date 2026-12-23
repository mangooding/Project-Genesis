(function(){
 'use strict';
 // Observer only. The training boundary is fixed even on a shorter replay.
 const cutoff=60,minimum=6;
 const counts=()=>({EW:0,NS:0});
 function majority({EW,NS}){
  if(EW+NS<minimum||EW===NS)return null;
  return EW>NS?'EW':'NS'
 }

 function decode(voices){
  const groups=new Map(),seen=new Set(),held=[],language=[];
  // A single emission can reach several neighbours. Count the sender's
  // action once, independent of audience size and of successful reception.
  for(const v of voices){
   if(!v.action||!v.signal)continue;
   const ew=v.action[0]+v.action[2],ns=v.action[1]+v.action[3];
   if(ew===ns)continue;
   const key=v.id+':'+v.t;
   if(seen.has(key))continue;
   seen.add(key);
   const truth=ew>ns?'EW':'NS',sign=v.signal>0?'positive':'negative';
   if(v.t>cutoff){held.push({v,truth,sign});continue}
   if(!groups.has(v.family))groups.set(v.family,{all:counts(),positive:counts(),negative:counts()});
   const g=groups.get(v.family);
   g.all[truth]++;g[sign][truth]++
  }
  for(const {v,truth,sign} of held){
   const g=groups.get(v.family);
   if(!g)continue;
   const guess=majority(g[sign]),base=majority(g.all);
   if(guess&&base)language.push({v,guess,base,truth})
  }
  return language
 }

 // Form one group per broadcast, never one group per receiving edge.
 // This is an observer's readout. No listener is told the mean.
 function pool(forecast){
  const groups=new Map(),out=[];
  for(const e of forecast){
   const key=e.from+':'+e.t;
   if(!groups.has(key))groups.set(key,new Map());
   groups.get(key).set(e.to,e)
  }
  for(const members of groups.values()){
   if(members.size<2)continue;
   const edges=Array.from(members.values()),e=edges[0];
   const estimate=edges.reduce((s,x)=>s+x.prediction,0)/edges.length;
   const losses=edges.map(x=>Math.abs(x.prediction-e.actual));
   const error=Math.abs(estimate-e.actual);
   out.push({edges,estimate,error,individual:losses.reduce((s,x)=>s+x,0)/edges.length,
    repeat:Math.abs(e.signal-e.actual),better:error+1e-10<Math.min(...losses)})
  }
  return out
 }
 function survey({edges,voices}){
  const forecast=[],reliable=[],unreliable=[];
  for(const e of edges){
   if(e.history>=2&&Number.isFinite(e.actual))forecast.push(e);
   // Group by prior errors alone. Keep silent senders, ties and unchanged
   // decisions here; neither the current error nor the outcome is a filter.
   if(e.history>=3&&e.r?.decision){
    if(e.error<e.baseError)reliable.push(e);
    else unreliable.push(e)
   }
  }
  // Every edge remains eligible for the internal-wave distance comparison.
  return {forecast,resonance:edges.slice(),reliable,unreliable,language:decode(voices),collective:pool(forecast)}
 }
 globalThis.GenesisOtherStudy={survey}
})();
