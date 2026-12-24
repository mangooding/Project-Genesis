(function(){
 'use strict';
 const Q=GenesisInquiry;
 const defaults={...Q.defaults,projection:.9,freedom:.8};
 const modes=[0,1,2,3,4,5,6,7],steps=12;
 const sign=(v,i)=>v&(128>>i)?1:-1;
 const encode=a=>a.reduce((x,v)=>x*2+Number(v>0),0);
 const vector=(a,n)=>Array.isArray(a)&&a.length===n&&Array.from(a).every(Number.isFinite);
 // A private second-order field: four current amplitudes and four delayed
 // amplitudes. After initialization no outside sample enters these steps.
 function simulate(origin,law,pulse=null,states=null){
  if(!vector(origin,8)||!vector(law,16))throw new RangeError('Invalid internal state');
  if(pulse&&(!Number.isInteger(pulse.step)||pulse.step<1||pulse.step>steps||
    !Number.isInteger(pulse.port)||pulse.port<0||pulse.port>3||
    !Number.isFinite(pulse.amount)||Math.abs(pulse.amount)>2))throw new RangeError('Invalid pulse');
  let v=origin;
  const codes=[];
  for(let k=1;k<=steps;k++){
   const next=[];
   for(let i=0;i<4;i++){
    let x=.36*v[i]-.77*v[i+4];
    for(let j=0;j<4;j++)x+=law[4*i+j]*v[j];
    if(pulse&&k===pulse.step&&pulse.port===i)x+=pulse.amount;
    next.push(Math.tanh(x))
   }
   v=next.concat(v.slice(0,4));
   states?.push(v);
   codes.push(encode(v))
  }
  return {codes,tail:v}
 }
 const evolve=(origin,law)=>simulate(origin,law).codes;
 function trace(world,pulse=null){
  const states=[world.origin];
  simulate(world.origin,world.law,pulse,states);
  return states
 }
 const end=codes=>codes[steps-1];
 function generate(q,input,prior,freedom){
  const baseLaw=q.lens.map((a,k)=>{
   const i=k>>2,j=k%4;
   return .72*a+.38*q.here[i]*input.drive[j]+.32*sign(input.code,i+4)*sign(input.code,j)
  });
  const worlds=[0,1].map(b=>{
   const origin=modes.map(i=>{
    const d=i%4,k=(d+1+b)%4;
    const local=i<4?q.here[d]:input.drive[d];
    return Math.tanh(.62*local+.74*prior[b][i]+.43*sign(input.code,(i+4*b)%8)+
     .48*(q.lens[4*k+d]+(b?1:-1)*q.here[k]))
   });
   // The same transformation generates both operators. No target outcome,
   // external archive or measure of novelty enters the recurrence.
   const law=baseLaw.map((v,k)=>{
    const i=k>>2,j=k%4;
    return v+freedom*(origin[i+4]*origin[j]-.65*origin[i]*origin[j+4]+.4*prior[b][4*j%8+i])
   });
   const {codes,tail}=simulate(origin,law);
   const fixed=freedom?end(evolve(origin,baseLaw)):end(codes);
   return {origin,law,codes,tail,fixed}
  });
  return {worlds,baseLaw}
 }
 function run(cohort,options={},space=null){
  const {projection,freedom,intervene=null,...opts}={...defaults,...options};
  if(!Number.isFinite(projection)||projection<0||projection>1.5||
     !Number.isFinite(freedom)||freedom<0||freedom>1||opts.cut||
     (intervene!==null&&(!Number.isInteger(intervene.id)||intervene.id<1||
      !Number.isInteger(intervene.t)||intervene.t<1||![0,1].includes(intervene.branch)||
      !['remove','fixed'].includes(intervene.kind))))throw new RangeError('Invalid unseen settings');
  const memory=new Map(),blank=modes.map(()=>0),received=new Set();
  let applied=false;
  const inner={
   receive(id,t,q,input){
    received.add(input.code);
    const u=generate(q,input,memory.get(id)||[blank,blank],freedom);
    const {worlds}=u;
    const pair=worlds.map(w=>end(w.codes));
    function drive(codes){
     if(!projection)return input;
     return {...input,drive:input.drive.map((v,i)=>{
      let delta=0;
      for(const code of codes)if(code!==null)delta+=.34*sign(code,i)+.21*sign(code,i+4);
      const z=Math.tanh(projection*delta);
      return z?(v+z)/(1+v*z):v
     })}
    }
    function change(b,kind){
     return pair.map((v,i)=>i!==b?v:kind==='fixed'?worlds[i].fixed:null)
    }
    const active=intervene&&intervene.t===t&&intervene.id===id;
    if(active)applied=true;
    const actual=drive(active?change(intervene.branch,intervene.kind):pair);
    return {
     actual,
     review(d,select){
      u.quiet=select(input);
      for(let i=0;i<2;i++){
       const w=worlds[i];
       w.off=select(drive(change(i,'remove')));
       w.common=w.fixed===pair[i]&&!active?d.winner:select(drive(change(i,'fixed')))
      }
      d.unseen=u
     },
     write(m){
      // Only the channel to this choice can be closed in a fork. The two
      // trajectory residues remain private, and are never copied to a mark.
      memory.set(id,worlds.map(w=>w.tail));
      space?.emit(m,u)
     }
    }
   }
  };
  const trial=Q.run(cohort,space?.advance?{...opts,cosmos:space}:opts,inner);
  delete trial.settings.cosmos;
  if(intervene&&!applied)throw new RangeError('No matching internal field');
  Object.assign(trial.settings,{projection,freedom,intervene});
  return {...trial,received}
 }
 const glimpse=code=>code>>6;
 const probeDefaults={step:4,port:2,amount:1};
 function probe(world,pulse=probeDefaults){
  const forced=simulate(world.origin,world.law,pulse);
  const first=forced.codes.findIndex((v,k)=>v!==world.codes[k]);
  const visible=forced.codes.findIndex((v,k)=>glimpse(v)!==glimpse(world.codes[k]));
  return {codes:forced.codes,first:first<0?null:first+1,visible:visible<0?null:visible+1}
 }
 // Only the observer labels absences, regularities and compatible pasts.
 // Register a pair of origins once, at the reader's second encounter.
 function inspect(w){
  const study=GenesisUnseenStudy,history=study.catalog(w.marks);
  const all=[],unseen=[],absent=[],realized=[],changed=[],witnesses=[],familiar=[],lawShift=[],lawAction=[];
  const patterns=[],cycles=[],constants=[],hidden=[],exposed=[],pairs=[],origins=[],split=[];
  const privateOnly=[],privateEffects=[],portable=[];
  const seen=new Map(),distinct=new Set();
  let altered=0,encounters=0;
  for(const r of w.log){
   const d=r.decision,u=d?.unseen;
   if(!u)continue;
   const q=d.inquiry,record=seen.get(r.id)||[];
   seen.set(r.id,record);
   const sample=glimpse(encode([...q.here,0,0,0,0]));
   if(record.length<3)record.push({t:r.t,sample});
   if(u.quiet!==d.winner)altered++;
   encounters++;
   const start=all.length;
   u.worlds.forEach((world,branch)=>{
    const code=end(world.codes),mark=history.get(code);
    const e={index:all.length,id:r.id,t:r.t,branch,code,winner:d.winner,world,quiet:u.quiet,baseLaw:u.baseLaw,received:w.received.has(code),
     initial:encode(world.origin),input:q.code,first:mark?.first??null,period:study.period(world.codes)};
    all.push(e);
    if(!mark||mark.first>=r.t){
     unseen.push(e);
     if(!mark){
      absent.push(e);distinct.add(code);
      if(world.off!==d.winner)witnesses.push(e)
     if(!w.received.has(code)){
      privateOnly.push(e);
      if(world.off!==d.winner)privateEffects.push(e)
     }
     }else if(mark.first>r.t)realized.push(e)
    }else familiar.push(e);
    if(world.off!==d.winner)changed.push(e);
    if(world.fixed!==code)lawShift.push(e);
    if(world.common!==d.winner)lawAction.push(e);
    if(e.period){
     patterns.push(e);
     (e.period.p===1?constants:cycles).push(e)
     e.period.two=study.repeat(world.codes,2);
     const partner=u.worlds[1-branch].codes;
     if(e.period.p>1&&new Set(partner.slice(0,8)).size>1&&
       partner.slice(0,8).some((v,k)=>v!==world.codes[k])){
      e.transfer={correct:study.repeat(partner,e.period.p),two:study.repeat(partner,2),baseline:study.repeat(partner,1)};
      portable.push(e)
     }
    }
    const impact=probe(world);
    if(impact.visible)exposed.push(e);
    else if(impact.first)hidden.push(e)
   });
   if(record.length===2){
    const pair={a:all[start],b:all[start+1],record};
    pairs.push(pair);
    if(pair.a.initial===pair.b.initial||!pair.a.world.law.some((v,i)=>v!==pair.b.world.law[i]))continue;
    if(record.every(({sample},k)=>[pair.a,pair.b].every(e=>glimpse(e.world.codes[k])===sample))){
     origins.push(pair);
     if(glimpse(pair.a.world.codes[2])!==glimpse(pair.b.world.codes[2]))split.push(pair)
    }
   }
  }
  const roots=split.filter(v=>v.record.length===3);
  const resolved=roots.filter(v=>[v.a,v.b].some(e=>glimpse(e.world.codes[2])===v.record[2].sample));
  const probes=[24,72].map(t=>all.find(e=>e.t>=t&&e.t<t+30&&e.t+8<=w.settings.rounds)).filter(Boolean);
  return {all,unseen,absent,realized,changed,witnesses,familiar,lawShift,lawAction,patterns,cycles,constants,
   hidden,exposed,pairs,origins,split,roots,resolved,probes,privateOnly,privateEffects,portable,
   encounters,altered,distinct:distinct.size,surface:history.size}
 }
 function fork(cohort,w,e,kind,horizon=8){
  if(!['remove','fixed'].includes(kind)||w.settings.intervene||!Number.isInteger(horizon)||horizon<0||
    !w.log.some(r=>r.t===e?.t&&r.id===e.id&&r.decision?.unseen?.worlds[e.branch]===e.world))
   throw new RangeError('Invalid unseen replay');
  const {id,t,branch}=e,until=Math.min(w.settings.rounds,t+horizon);
  const alt=run(cohort,{...w.settings,rounds:until,intervene:{id,t,branch,kind}});
  const track=s=>new Map(s.log.filter(r=>r.id===id&&r.t>=t&&r.t<=until).map(r=>[r.t,r]));
  const base=track(w),other=track(alt),rows=[];
  const alive=(s,k)=>s.frames[k].agents.some(v=>v.id===id);
  const differs=(a,b)=>a&&b?a.some((x,i)=>x!==b[i]):null;
  for(let k=t;k<=until;k++){
   const a=base.get(k),b=other.get(k);
   rows.push({t:k,live:alive(w,k),alternate:alive(alt,k),action:differs(a?.action,b?.action),
    field:differs(a?.decision?.field,b?.decision?.field),
    thought:differs(a?.decision?.unseen?.worlds[branch].codes,b?.decision?.unseen?.worlds[branch].codes)})
  }
  return {winner:other.get(t).decision.winner,rows}
 }
 globalThis.GenesisUnseen={defaults,run,evolve,trace,inspect,fork,probe,probeDefaults,glimpse,encode}
})();
