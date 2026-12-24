(function(){
 'use strict';
 const contrast=([east,south,west,north])=>east+west-south-north;
 // Read-only observer. Include every action in the world axis, even if
 // its author received no thought or will not survive this round.
 function forecast({log}){
  const rounds=Array.from({length:121},()=>({world:0,signal:0,plain:0,n:0}));
  for(const {t,action,decision} of log){
   if(t<1||t>120)continue;
   const r=rounds[t],q=decision?.inquiry;
   r.world+=contrast(action);
   if(!q?.echo||!q.plainEcho)continue;
   r.signal+=contrast(q.echo);
   r.plain+=contrast(q.plainEcho);
   r.n++
  }
  const rows=[];
  let score=0,plainScore=0,trained=0;
  for(let t=1;t<120;t++){
   if(t===60)continue;
   const {signal,plain,n,world}=rounds[t];
   const now=Math.sign(world),truth=Math.sign(rounds[t+1].world);
   if(!n||!signal||!plain||!now||!truth)continue;
   if(t<60){
    score+=Math.sign(signal)*truth;
    plainScore+=Math.sign(plain)*truth;
    trained++
   }else rows.push({t,signal,plain,now,truth,n})
  }
  // Freeze both orientations using labels through round 60. A tie or
  // no training evidence leaves a readout in its original orientation.
  const polarity=score<0?-1:1,plainPolarity=plainScore<0?-1:1;
  for(const r of rows){
   r.guess=polarity*Math.sign(r.signal);
   r.base=plainPolarity*Math.sign(r.plain)
  }
  return {rows,polarity,plainPolarity,trained}
 }
 // Once per ordered pair of shapes. The first non-zero effect is the
 // hypothesis. Keep its first later test on another host, even a null.
 function transfer(events){
  const candidates=new Map(),tested=[];
  for(const e of events){
   const {codes,edges}=e.q;
   const unique=codes.map(v=>codes.indexOf(v)===codes.lastIndexOf(v));
   edges.forEach(({i,j},k)=>{
    if(!unique[i]||!unique[j])return;
    const a=codes[i],b=codes[j],key=a*256+b;
    const old=candidates.get(key);
    const delta=e.changes[k].delta;
    if(old===undefined){
     if(delta)candidates.set(key,{a,b,first:e,k,delta});
     return
    }
    if(!old||old.first.t>=e.t||old.first.id===e.id)return;
    tested.push({...old,second:e,other:k,result:delta});
    candidates.set(key,null)
   })
  }
  return tested
 }
 globalThis.GenesisInquiryStudy={forecast,transfer}
})();
