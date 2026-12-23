(function(){
 'use strict';
 // All comparisons read completed actions. Neither score enters the race.
 function direction(v){
  const peak=Math.max(...v),d=v.indexOf(peak);
  return d===v.lastIndexOf(peak)?d:-1
 }
 function summarize({log}){
  const preference={n:0,repeat:0,expected:0,blank:0},last=new Map();
  const result={n:0,hesitant:0,reversed:0,timeout:0,internal:0,preference};
  for(const {id,action,decision:d} of log){
   if(!d)continue;
   result.n++;
   if(d.changes>=2)result.hesitant++;
   if(d.first>=0&&d.first!==d.winner)result.reversed++;
   if(d.timeout)result.timeout++;
   if(d.winner!==d.blank)result.internal++;

   const actual=direction(action),blank=direction(d.options[d.blank]);
   if(actual<0||blank<0){last.delete(id);continue}
   // Uniform over eligible allocations, not over compass directions.
   // Several distinct allocations can favour the same direction.
   const counts=[0,0,0,0];
   let n=0;
   for(const option of d.options){
    const k=direction(option);
    if(k>=0){counts[k]++;n++}
   }
   const prev=last.get(id);
   if(prev){
    preference.n++;
    if(actual===prev.actual)preference.repeat++;
    if(blank===prev.blank)preference.blank++;
    let matches=0;
    for(let k=0;k<4;k++)matches+=counts[k]*prev.counts[k];
    preference.expected+=matches/(n*prev.n)
   }
   last.set(id,{actual,blank,counts,n})
  }
  return result
 }

 // Existing children and their future branches are not part of the
 // intervention. Follow new branches independently in each world, even
 // after a parent dies or the two worlds reuse a number for different births.
 function survivors(frames,id,start,end){
  const old=new Set(frames[start-1]?.agents.map(p=>p.id)),line=new Set([id]);
  for(let t=start;t<=end;t++){
   for(const p of frames[t].agents){
    if(!old.has(p.id)&&line.has(p.parent))line.add(p.id)
   }
  }
  return frames[end].agents.filter(p=>line.has(p.id)).length
 }
 function compare(trial,alternative,row,horizon=12){
  const {t:start,id}=row,a=trial.frames,b=alternative.frames;
  const end=Math.min(start+horizon,a.length-1,b.length-1);
  if(!Number.isInteger(start)||start<0||!Number.isInteger(horizon)||horizon<0||end<start)
   throw new RangeError('Invalid comparison window');
  const requests=({log})=>new Map(log.filter(r=>r.id===id&&r.t>=start&&r.t<=end).map(r=>[r.t,r.action]));
  const main=requests(trial),other=requests(alternative),steps=[],delta=[0,0,0,0];
  let alive=true,shared=false,streak=0,recovered=null;
  for(let t=start;t<=end;t++){
   let gap=null;
   if(alive){
    const x=main.get(t),y=other.get(t);
    if(t>start&&x&&y)shared=true;
    gap=0;
    for(let k=0;k<4;k++){
     delta[k]+=(x?.[k]??0)-(y?.[k]??0);
     gap+=Math.abs(delta[k])/2
    }
    alive=a[t].agents.some(p=>p.id===id)&&b[t].agents.some(p=>p.id===id)
   }
   steps.push({t,gap,both:alive});
   const initial=steps[0].gap;
   streak=alive&&initial>0&&2*gap<=initial?streak+1:0;
   if(recovered===null&&streak>=2&&shared)recovered=t
  }
  return {end,base:survivors(a,id,start,end),alt:survivors(b,id,start,end),steps,recovered}
 }
 function inspect(trial){
  const rows=trial.log.filter(r=>r.decision),children=new Map();
  let mutations=0,passed=0,switched=0,more=0,less=0,tied=0;
  for(const a of trial.lineage){
   if(a.parent===null)continue;
   if(!children.has(a.parent))children.set(a.parent,[]);
   children.get(a.parent).push(a);
   if(a.locus>=0)mutations++;
   else if(trial.settings.mode!=='reset'&&trial.ancestry.get(a.parent).locus>=0)passed++
  }
  for(const r of rows){
   const d=r.decision;
   if(d.unmutated!=null&&d.unmutated!==d.winner)switched++;
   if(d.first<0||d.first===d.winner)continue;
   const take=k=>d.options[k].reduce((s,v,j)=>s+Math.min(v,r.available[j]),0);
   const delta=take(d.winner)-take(d.first);
   if(delta>0)more++;else if(delta<0)less++;else tied++
  }
  return {...summarize(trial),rows,children,mutations,passed,switched,more,less,tied}
 }
 function fork(cohort,trial,row,option,horizon=12){
  const {id,t,decision:d}=row;
  if(!Number.isInteger(option)||!d?.options[option]||option===d.chosen||
     !Number.isInteger(horizon)||horizon<0)throw new RangeError('Invalid alternative');
  const rounds=Math.min(t+horizon,trial.settings.rounds);
  const alt=GenesisChoice.run(cohort,{...trial.settings,rounds,redirect:{id,t,action:d.options[option]}});
  const other=alt.log.find(r=>r.t===t&&r.id===id);
  return {...compare(trial,alt,row,horizon),other,option}
 }
 globalThis.GenesisChoiceStudy={summarize,compare,inspect,fork}
})();
