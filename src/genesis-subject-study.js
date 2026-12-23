(function(){
 'use strict';
 const channels=['structure','contest','law'];

 function centered(v){
  if(!v?.length)return null;
  // Shift by one sample first so even a constant non-integer vector
  // gives exact zeros, independent of summation roundoff.
  const u=Array.from(v,x=>x-v[0]);
  const mean=u.reduce((s,x)=>s+x,0)/u.length;
  for(let i=0;i<u.length;i++)u[i]-=mean;
  const norm=Math.hypot(...u);
  if(!norm||!Number.isFinite(norm))return null;
  return u.map(x=>x/norm)
 }
 function combined({structure,contest,law}){
  return Array.from(structure,(x,i)=>x+contest[i]+law[i])
 }
 function cosine(a,b){
  const dot=a.reduce((s,x,i)=>s+x*b[i],0);
  return Math.max(-1,Math.min(1,dot))
 }
 function inspect(a,b){
  // Both assignments use exactly the same two prior memories. Only
  // the ownership of the two present observations is exchanged.
  const x=a.decision,y=b.decision;
  const u=centered(x.memory),v=centered(y.memory);
  if(!u||!v||u.length!==v.length||!x.packet||!y.packet)return null;
  function compare(left,right){
   const p=centered(left),q=centered(right);
   if(!p||!q||p.length!==u.length||q.length!==u.length)return null;
   const own=(cosine(u,p)+cosine(v,q))/2;
   const cross=(cosine(u,q)+cosine(v,p))/2;
   const delta=own-cross;
   return {own,cross,delta:Math.abs(delta)<=1e-12?0:delta}
  }
  const all=compare(combined(x.packet),combined(y.packet));
  if(!all)return null;
  const pair={a,b,all};
  for(const k of channels)pair[k]=compare(x.packet[k],y.packet[k]);
  return pair
 }

 function survey({log,ancestry}){
  const times=new Map(),pairs=[];
  for(const r of log){
   if(!r.decision)continue;
   const age=r.t-ancestry.get(r.id)?.born;
   if(!Number.isFinite(age)||age<3)continue;
   if(!times.has(r.t))times.set(r.t,new Map());
   const groups=times.get(r.t),pattern=r.decision.pattern;
   if(!groups.has(pattern))groups.set(pattern,new Map());
   const members=groups.get(pattern);
   if(!members.has(r.id))members.set(r.id,{r,age})
  }
  for(const groups of times.values())for(const members of groups.values()){
   const rows=[...members.values()].sort((a,b)=>a.age-b.age||a.r.id-b.r.id);
   for(let i=0;i+1<rows.length;){
    const a=rows[i++],b=rows[i];
    if(b.age-a.age>2)continue;
    // Commit to this pairing before looking at a single measurement.
    // A missing score must never free either circuit for a second try.
    i++;
    const pair=inspect(a.r,b.r);
    if(pair)pairs.push(pair)
   }
  }
  return {pairs}
 }
 globalThis.GenesisSubjectStudy={survey}
})();
