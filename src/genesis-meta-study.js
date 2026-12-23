(function(){
 'use strict';
 const block=6,minSpread=.001,eps=1e-12,dirs=[0,1,2,3];
 const sum=a=>a.reduce((s,x)=>s+x,0);

 // Compare the environmental readings reached by each allocation. Units
 // are proportions on both axes, irrespective of the pulse budget.
 function measure(r,axis){
  const signal=axis==='pore'?r.pore.map(p=>p/(1+p)):r.light;
  const {options}=r.decision;
  const mean=a=>a.reduce((s,k,d)=>s+k*signal[d],0)/sum(a);
  const levels=options.map(mean),range=Math.max(...levels)-Math.min(...levels);
  if(range+eps<minSpread)return null;
  const center=sum(levels)/levels.length;
  const normalize=x=>(x-center)/range;
  const open=dirs.filter(d=>options.some(a=>a[d]>0));
  return {signal,open,score:normalize(mean(r.action)),scores:levels.map(normalize)}
 }

 function best({signal,open},sign){
  const peak=Math.max(...open.map(d=>sign*signal[d]));
  return open.filter(d=>peak-sign*signal[d]<=eps)
 }
 function lock(rows){
  let target=null;
  for(const axis of ['pore','light']){
   const obs=rows.map(r=>measure(r,axis)).filter(Boolean);
   if(obs.length<4)continue;
   const avg=sum(obs.map(x=>x.score))/obs.length;
   const early=Math.abs(avg),sign=Math.sign(avg);
   if(early<=eps)continue;
   if(target){
    if(Math.abs(early-target.early)<=eps)return null;
    if(early<target.early)continue
   }
   // A split first place counts as familiar, but casts no vote for a
   // unique modal direction. Never break spatial ties by port order.
   const seen=new Set(),votes=[0,0,0,0];
   for(const x of obs){
    const top=best(x,sign);
    for(const d of top)seen.add(d);
    if(top.length===1)votes[top[0]]++
   }
   const common=dirs.filter(d=>votes[d]===Math.max(...votes));
   const prev=common.length===1?common[0]:-1;
   target={axis,sign,early,prev,seen}
  }
  return target
 }

 function survey({log}){
  const individuals=new Map(),transfer=[],restraint=[];
  for(const r of log){
   const d=r.decision;
   if(!d)continue;
   if(!individuals.has(r.id))individuals.set(r.id,{n:0,rows:[]});
   const state=individuals.get(r.id);
   state.n++;
   if(state.n<=block){
    state.rows.push(r);
    if(state.n===block)state.target=lock(state.rows);
    continue
   }
   // Admit each held-out event immediately, even if the circuit dies
   // before reaching its twelfth opportunity. Never switch to another axis.
   if(state.n>2*block||!state.target)continue;
   const {axis,sign,early,prev,seen}=state.target,x=measure(r,axis);
   if(!x)continue;
   const top=best(x,sign),dir=top.length===1?top[0]:-1;
   const frozen=d.fixed??d.winner;
   const orient=v=>Math.abs(v)<=eps?0:sign*v;
   const score=orient(x.score),fixed=orient(x.scores[frozen]);
   const first=d.first>=0?orient(x.scores[d.first]):null;
   const event={r,axis,sign,early,score,fixed,first,dir,prev};
   if(dir>=0&&(!seen.has(dir)||(prev>=0&&dir!==prev)))transfer.push(event);
   if(first===null||first>=0)continue;
   // Only free grains present at the choice, no later pressure transfers.
   const free=a=>a.reduce((s,k,i)=>s+Math.min(k,r.available[i]),0);
   const immediate=free(d.options[d.first]);
   const cost=score>0?Math.max(0,immediate-free(r.action)):0;
   const fixedCost=fixed>0?Math.max(0,immediate-free(d.options[frozen])):0;
   restraint.push({...event,cost,fixedCost})
  }
  return {transfer,restraint}
 }
 globalThis.GenesisMetaStudy={survey}
})();
