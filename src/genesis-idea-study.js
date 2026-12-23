(function(){
 'use strict';
 function axis([e,s,w,n]){
  const d=e+w-s-n;
  return d>0?'EW':d<0?'NS':null
 }
 const counts=()=>({EW:0,NS:0});
 function majority(c){
  if(!c||c.EW+c.NS<4||c.EW===c.NS)return null;
  return c.EW>c.NS?'EW':'NS'
 }
 // Observer only. Compare both decoders on the same encounters, including
 // those whose reader does not survive to observe the next landscape.
 function survey({log,frames}){
  const training=new Map(),held=[],result=[];
  for(const r of log){
   const {t,family}=r,code=r.decision?.idea?.code;
   // Never let a training label come from the held-out half, even if
   // frame 61 is available. Frame 120 labels the last eligible encounter.
   if(t<1||t===60||t>=120||!Number.isInteger(code)||code<0||code>255)continue;
   const land=frames[t+1]?.land;
   if(!land||!r.available)continue;
   const now=axis(r.available),truth=axis(GenesisEcosystem.neighbors(r.cell).map(i=>land[i]));
   if(!now||!truth)continue;
   const key=family+':'+now;
   if(t>60){held.push({r,code,truth,key});continue}
   if(!training.has(key))training.set(key,{all:counts(),codes:new Map()});
   const {all,codes}=training.get(key);
   if(!codes.has(code))codes.set(code,counts());
   all[truth]++;codes.get(code)[truth]++
  }
  for(const {r,code,truth,key} of held){
   const group=training.get(key);
   if(!group)continue;
   const base=majority(group.all),guess=majority(group.codes.get(code));
   if(base&&guess)result.push({r,code,guess,base,truth})
  }
  return result
 }
 // At a single instant, compare two receivers from different origin groups.
 // Require one traceable line, not just the same observed shape.
 function pairs(report){
  const pools=new Map(),shared=[],together=[],apart=[];
  const axis=(e,off)=>{
   const d=e.r.decision;
   const [east,south,west,north]=d.options[off?e.a.off:d.winner];
   return Math.sign(east+west-south-north)
  };
  for(const e of report.effects){
   const [i,j]=e.a.sources;
   const donor=report.byMark.get(i);
   if(i!==j||donor.m.author===e.r.id)continue;
   const key=e.r.t+':'+donor.line.root.id;
   const pool=pools.get(key)||[];
   const kept=axis(e,false),off=axis(e,true);
   if(!kept||!off)continue;
   for(const v of pool){
    if(v.e.r.family===e.r.family||v.e.r.id===e.r.id)continue;
    const pair={left:v.e,right:e,donor,actual:[v.kept,kept],quiet:[v.off,off]};
    shared.push(pair);
    if(kept===v.kept&&off!==v.off)together.push(pair);
    if(kept!==v.kept&&off===v.off)apart.push(pair)
   }
   pool.push({e,kept,off});pools.set(key,pool)
  }
  return {shared,together,apart}
 }
 globalThis.GenesisIdeaStudy={survey,pairs}
})();
