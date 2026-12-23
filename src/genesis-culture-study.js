(function(){
 'use strict';
 // The observer assigns this code only after the run. Negative ink in
 // every direction is a valid 0000 pattern, distinct from a blank record.
 const glyph=ink=>Array.from(ink,x=>x>0?'1':'0').join('');
 const counts=()=>({EW:0,NS:0});
 function majority({EW,NS}){
  if(EW+NS<6||EW===NS)return null;
  return EW>NS?'EW':'NS'
 }

 function decode(marks){
  const groups=new Map(),held=[],decoded=[];
  for(const m of marks.values()){
   if(!m.action||m.t<1)continue;
   const ew=m.action[0]+m.action[2],ns=m.action[1]+m.action[3];
   if(ew===ns)continue;
   const truth=ew>ns?'EW':'NS',code=glyph(m.ink);
   if(m.t>60){held.push({m,code,truth});continue}
   if(!groups.has(m.family))groups.set(m.family,{all:counts(),codes:new Map()});
   const {all,codes}=groups.get(m.family);
   if(!codes.has(code))codes.set(code,counts());
   all[truth]++;codes.get(code)[truth]++
  }
  for(const {m,code,truth} of held){
   const group=groups.get(m.family);
   if(!group?.codes.has(code))continue;
   const guess=majority(group.codes.get(code)),base=majority(group.all);
   if(guess&&base)decoded.push({m,code,guess,base,truth})
  }
  return decoded
 }

 function disappearances(frames){
  const lost=new Map();
  let previous=new Set();
  for(const f of frames){
   const live=new Set(f.agents.map(a=>a.id));
   for(const id of previous)if(!live.has(id)&&!lost.has(id))lost.set(id,f.t);
   previous=live
  }
  return lost
 }

 function survey({marks,log,ancestry,frames}){
  const records=new Map(),lost=disappearances(frames),ancestors=new Map();
  const reads=[],legacy=[],benefit=[];
  for(const m of marks){
   if(!records.has(m.id)&&m.ink.some(x=>x!==0))records.set(m.id,m)
  }
  function lineage(id){
   if(!ancestors.has(id)){
    const parents=new Set();
    for(let p=ancestry.get(id)?.parent;p!=null&&!parents.has(p);p=ancestry.get(p)?.parent)parents.add(p);
    ancestors.set(id,parents)
   }
   return ancestors.get(id)
  }
  for(const r of log){
   const d=r.decision;
   if(!d)continue;
   const born=ancestry.get(r.id)?.born;
   const start=reads.length;
   for(const {mark,dir,muted} of d.reads){
    const m=records.get(mark);
    if(!m||m.author===r.id||m.t>=r.t)continue;
    const death=lost.get(m.author)??null;
    const event={m,r,dir,muted,death,born,ancestor:lineage(r.id).has(m.author),changed:muted!==d.winner};
    reads.push(event);
    if(death!==null&&death<born)legacy.push(event)
   }
   // Individual masks count exposures. The full mask yields only one
   // material comparison per competition, even with several authors.
   if(reads.length===start||r.t<1||r.t>120)continue;
   const free=a=>a.reduce((s,k,i)=>s+Math.min(k,r.available[i]),0);
   const delta=free(r.action)-free(d.options[d.alone??d.unread]);
   const oldDelta=free(r.action)-free(d.options[d.fresh??d.winner]);
   benefit.push({r,delta,oldDelta,period:Math.floor((r.t-1)/40)})
  }
  return {decoded:decode(records),reads,legacy,benefit}
 }
 globalThis.GenesisCultureStudy={survey,glyph}
})();
