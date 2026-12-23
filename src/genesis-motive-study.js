(function(){
 'use strict';
 const block=6,minimum=4,eps=1e-12;
 const directions=[0,1,2,3];
 const pore=p=>p/(1+p);

 // The null allocation is uniform over proposals, not compass points.
 // Fixed allocations provide no opportunity to express a preference.
 function score(r,d){
  const {options,plain}=r.decision;
  let min=Infinity,max=-Infinity,sum=0;
  for(const option of options){
   min=Math.min(min,option[d]);max=Math.max(max,option[d]);sum+=option[d]
  }
  if(max===min)return null;
  const value=x=>(x*options.length-sum)/((max-min)*options.length);
  return {score:value(r.action[d]),plain:value(options[plain][d])}
 }

 // Lock the sign and direction before seeing any held-out record.
 function infer(rows){
  const candidates=[];
  for(const d of directions){
   const valid=rows.map(r=>score(r,d)).filter(Boolean);
   if(valid.length<minimum)continue;
   const early=valid.reduce((s,v)=>s+v.score,0)/valid.length;
   candidates.push({d,early})
  }
  return [1,-1].map(sign=>{
   const sorted=candidates.slice().sort((a,b)=>sign*(b.early-a.early));
   if(!sorted.length||sign*sorted[0].early<=eps)return null;
   if(sorted.length>1&&Math.abs(sorted[0].early-sorted[1].early)<=eps)return null;
   return {...sorted[0],sign}
  }).filter(Boolean)
 }

 function validate(rows,{d,early,sign}){
  const trace=rows.map(r=>{
   const v=score(r,d);
   if(!v)return {r,score:null,plain:null,costly:false};
   // Compare only free material at this contact. A competing proposal
   // must simultaneously give a better return and weaken this tendency.
   const take=a=>a.reduce((s,k,i)=>s+Math.min(k,r.available[i]),0);
   const actual=take(r.action);
   const costly=sign*v.score>0&&r.decision.options.some(a=>
    sign*(r.action[d]-a[d])>0&&take(a)>actual);
   return {r,...v,costly}
  });
  const held=trace.slice(block).filter(x=>x.score!==null),n=held.length;
  if(n<minimum)return null;
  const mean=key=>held.reduce((s,x)=>s+x[key],0)/n;
  return {id:rows[0].id,d,early,late:mean('score'),plain:mean('plain'),n,
   costly:held.filter(x=>x.costly).length,trace}
 }

 function novelty(r,history){
  if(!history.length)return null;
  const ranked=[];
  for(const d of directions){
   if(!r.decision.options.some(v=>v[d]>0))continue;
   const x=pore(r.pore[d]),y=r.light[d];
   let dist=Infinity;
   for(let k=0;k<history.length;k+=2){
    dist=Math.min(dist,(x-history[k])**2+(y-history[k+1])**2)
   }
   ranked.push({d,distance:Math.sqrt(dist)})
  }
  if(ranked.length<2)return null;
  ranked.sort((a,b)=>b.distance-a.distance);
  const {d,distance}=ranked[0];
  if(distance-ranked[1].distance+eps<.02)return null;
  const v=score(r,d);
  return v?{r,d,...v,distance}:null
 }

 function survey({log}){
  const individuals=new Map(),approach=[],avoid=[],novel=[];
  for(const r of log){
   if(!individuals.has(r.id))individuals.set(r.id,{rows:[],history:[]});
   const state=individuals.get(r.id),{rows,history}=state;
   if(r.decision){
    if(rows.length>=block){
     const sample=novelty(r,history);
     if(sample)novel.push(sample)
    }
    if(rows.length<block*2){
     rows.push(r);
     if(rows.length===block)state.locked=infer(rows);
     if(rows.length===block*2)for(const candidate of state.locked){
      const sample=validate(rows,candidate);
      if(sample)(candidate.sign>0?approach:avoid).push(sample)
     }
    }
   }
   // A forced contact is still an experience, but cannot be a choice.
   // No aspect of the current action is included until after scoring.
   for(const d of directions)if(r.action[d]>0)history.push(pore(r.pore[d]),r.light[d])
  }
  return {approach,avoid,novel}
 }
 // Unlike the held-out comparison, the intervention must also include
 // individuals that will never reach a twelfth opportunity.
 function challenges({log,settings}){
  const states=new Map(),out=[];
  for(const r of log){
   if(!r.decision||r.t+12>settings.rounds)continue;
   if(!states.has(r.id))states.set(r.id,{rows:[]});
   const state=states.get(r.id);
   if(state.rows.length<block){
    state.rows.push(r);
    if(state.rows.length===block)state.target=infer(state.rows).find(x=>x.sign>0);
    continue
   }
   if(!state.target)continue;
   const {d,early}=state.target;
   if(!(score(r,d)?.score>0))continue;
   const amounts=r.decision.options.map(v=>v[d]);
   out.push({r,d,early,option:amounts.indexOf(Math.min(...amounts))});
   state.target=null
  }
  return out
 }
 globalThis.GenesisMotiveStudy={survey,challenges}
})();
