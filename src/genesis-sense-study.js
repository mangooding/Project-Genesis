(function(){
 'use strict';
 const {width:W,height:H}=GenesisSelection;
 const {route,update,run}=GenesisSense;
 const zero=[0,0,0,0],clear=[1,1,1,1];
 const sum=a=>a.reduce((s,n)=>s+n,0);
 const change=(a,b)=>a.reduce((s,n,d)=>s+Math.abs(n-b[d]),0)/2;
 const take=(a,stock)=>a.reduce((s,n,d)=>s+Math.min(n,stock[d]),0);
 const share=a=>a.map(n=>n/sum(a));
 const error=(a,b)=>a.reduce((s,n,d)=>s+(n-b[d])**2,0);
 function around(i){
  const x=i%W;
  return [i-x+(x+1)%W,(i+W)%(W*H),i-x+(x+W-1)%W,(i+W*H-W)%(W*H)]
 }
 // Shuffle the same individual's strictly earlier passages, including
 // silent rounds, using a stream independent of the physical simulation.
 function scramble(past,r,retention){
  if(!retention||!past.length)return zero;
  let key=Math.imul(r.t,13933)^Math.imul(r.id,741103);
  const mixed=past.slice();
  for(let j=mixed.length-1;j>0;j--){
   key=(Math.imul(key,1664525)+1013904223)>>>0;
   const k=Math.floor((key/4294967296)*(j+1));
   [mixed[k],mixed[j]]=[mixed[j],mixed[k]]
  }
  return mixed.reduce((m,f)=>update(m,f,retention),zero)
 }
 const metrics=()=>({n:0,action:0,reset:0,shuffle:0,blind:0,raw:0,hold:0});
 function study(trial){
  const {log,frames,settings}=trial,{retention,rounds}=settings;
  const history=new Map(),rows=[],learn=metrics(),forecast=metrics();
  let seen=0,changed=0,wins=0,losses=0;
  for(const r of log){
   const {t,id,raw,pore,light,action,available}=r;
   if(!history.has(id))history.set(id,{at:t,flows:[],contacts:0});
   const h=history.get(id);
   while(h.at<t){h.flows.push(zero);h.at++}
   const blind=route(raw,zero,clear,r.memory),reset=route(raw,pore,light,zero);
   const shuffle=route(raw,pore,light,scramble(h.flows,r,retention));
   const n=change(action,blind),m=change(action,reset);
   const choices={action,reset,shuffle,blind,raw};
   const got={};
   for(const key in choices)got[key]=take(choices[key],available);
   const gain=got.action-got.reset;
   const multi=raw.filter(v=>v>0).length>1;
   if(multi){seen++;if(n)changed++}
   // The last half is reserved for testing. Eligibility is determined
   // before seeing what was gathered or whether the circuit survived.
   const test=multi&&h.contacts>=4&&t>rounds/2;
   if(test){
    learn.n++;if(gain>0)wins++;if(gain<0)losses++;
    for(const key in choices)learn[key]+=got[key]
   }
   h.flows.push(r.flow);h.at=t+1;h.contacts++;
   rows.push({...r,n,m,test,got,gain,blind,reset,shuffle})
  }
  // Only a passive reader may be scored against the future; its proposed
  // reallocation cannot bring about the target. No fitted decoder.
  if(!settings.apply)for(const r of rows){
   if(!r.test||r.t>=rounds)continue;
   const near=around(r.cell),supply=t=>near.map(i=>frames[t].supply[i]);
   const now=supply(r.t),next=supply(r.t+1);
   if(!sum(next)||!sum(now))continue;
   const target=share(next),scores={hold:error(share(now),target)};
   for(const k of ['raw','action','blind','reset','shuffle'])scores[k]=error(share(r[k]),target);
   r.forecast={now,next,scores};
   forecast.n++;
   for(const k in scores)forecast[k]+=scores[k]
  }
  if(forecast.n)for(const k in forecast)if(k!=='n')forecast[k]/=forecast.n;
  return {rows,seen,changed,learn,wins,losses,forecast}
 }

 // Pore contributions decay linearly before the nonlinear contact law.
 // Remove only a reading, never the writer's effects on past events.
 function legacy(trial,row){
  const {frames,imprints,settings}=trial,{id,t,cell,raw,pore,light,memory,action}=row;
  const birth=frames.find(f=>f.agents.some(a=>a.id===id)).t;
  const links=around(cell);
  for(const w of imprints){
   if(w.t>=birth)break;
   if(settings.erase<=t&&w.t<settings.erase)continue;
   const d=links.indexOf(w.cell);
   if(d<0||!raw[d])continue;
   const part=w.weight*.5**((t-w.t)/settings.halfLife);
   const input=pore.slice();input[d]=Math.max(0,input[d]-part);
   const masked=route(raw,input,light,memory);
   if(change(action,masked))return {birth,writer:w.id,at:w.t,d,part,masked,got:take(masked,row.available)}
  }
  return null
 }

 // One contact is masked for one round. In addition to re-running the
 // whole world, replay identical subsequent inputs onto both residuals.
 function probe(cohort,trial,row){
  const {id,t}=row,{retention,rounds}=trial.settings;
  if(!trial.settings.apply||!row.n)throw new RangeError('An active, trace-sensitive contact is required');
  const alt=run(cohort,{...trial.settings,cut:{t,id}});
  const masked=alt.log.find(r=>r.t===t&&r.id===id);
  const byTime=new Map(trial.log.filter(r=>r.id===id).map(r=>[r.t,r]));
  let other=row.memory,alive=true;
  const steps=[];
  for(let i=t;i<=Math.min(rounds,t+12);i++){
   const a=trial.frames[i],b=alt.frames[i],r=byTime.get(i);
   let altered=0;
   for(let k=0;k<a.land.length;k++){
    if(a.land[k]!==b.land[k]||a.silt[k]!==b.silt[k])altered++
   }
   let echo=null;
   if(alive&&r){
    const out=i===t?masked.action:route(r.raw,r.pore,r.light,other);
    echo=change(r.action,out)
   }
   other=update(other,i===t?masked.flow:r?.flow||zero,retention);
   alive=alive&&a.agents.some(p=>p.id===id)&&b.agents.some(p=>p.id===id);
   steps.push({t:i,altered,echo,alive,original:a.agents.length,branch:b.agents.length})
  }
  return {id,t,steps,masked}
 }
 globalThis.GenesisSenseStudy={study,probe,around,legacy}
})();
