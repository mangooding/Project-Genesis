(function(){
 'use strict';
 const M=GenesisMotive;
 const defaults={...M.defaults,gain:5};
 const difference=(x,y)=>x.reduce((s,v,i)=>s+(v!==y[i]),0);
 function check(gain){
  if(!Number.isFinite(gain)||gain<0||gain>12)throw new RangeError('Invalid rule gain')
 }
 // The two observables form a vector with length (x²+y²)/(1+x²+y²).
 // Rotating the local readout changes what is written, not its maximum.
 function project(u,v,angle){
  return u*Math.cos(angle)+v*Math.sin(angle)
 }
 function network(n,gain=defaults.gain,strength=defaults.strength,retention=defaults.traceRetention,control=null){
  check(gain);
  const net=M.network(n,strength,retention,adapt);
  const zeros=()=>Array(n).fill(0);
  const rule=zeros(),lastRule=zeros(),lastV=zeros(),lastChange=zeros();
  const fixed=zeros(),frozen=zeros();
  let source=null,held=false;
  function adapt(i,x,y,prior,old,base){
   const den=1+x*x+y*y,u=2*x*y/den,v=(x*x-y*y)/den;
   const at=angle=>angle===0?base:retention*prior+(1-retention)*project(u,v,angle);
   const angle=rule[i],original=at(angle);
   // Optional internal return path. The bounded displacement only
   // modifies this write. Link thresholds and trace bounds still hold.
   const signal=control?.signal[i]||0;
   const w=signal?original+(1-retention)*.72*signal*(1-Math.abs(project(u,v,angle))):original;
   const change=w-prior;
   // Only the previous write is recomputed for either local control.
   // Both start with the very same pre-write trace, link and displacements.
   fixed[i]=M.connection(old,base);
   frozen[i]=M.connection(old,at(lastRule[i]));
   source.u[i]=u;source.v[i]=v;source.prior[i]=prior;source.old[i]=old;
   source.angle[i]=angle;source.previous[i]=lastRule[i];
   // Signed swept area of two successive (imbalance, trace change) pairs.
   // The update can only affect a later write. No fitness or action labels.
   const area=lastV[i]*change-lastChange[i]*v;
   const clamp=a=>Math.max(-Math.PI,Math.min(Math.PI,a));
   if(control){
    control.passiveMesh[i]=M.connection(old,original);
    control.passiveRule[i]=clamp(.94*angle+gain*(lastV[i]*(original-prior)-lastChange[i]*v))
   }
   lastRule[i]=angle;
   if(!held)rule[i]=clamp(.94*angle+gain*area+.62*signal);
   lastV[i]=v;lastChange[i]=change;
   return w
  }
  function compare(d,t,replay){
   d.rule=rule.slice();d.nextRule=null;d.source=source;
   d.fixedMesh=fixed.slice();d.frozenMesh=frozen.slice();
   const winner=mask=>difference(d.mesh,mask)?replay({mix:(a,b)=>net.mix(a,b,mask)}):d.winner;
   d.fixed=winner(fixed);
   d.frozen=difference(fixed,frozen)?winner(frozen):d.fixed
  }
  function write(f){
   source={u:zeros(),v:zeros(),prior:zeros(),old:zeros(),angle:zeros(),previous:zeros()};
   return net.write(f)
  }
  return {links:net.links,mix:net.mix,rule,compare,write,hold(){held=true}}
 }
 function run(cohort,options={}){
  const {gain,strength,traceRetention,lock=null,mode,...opts}={...defaults,...options};
  check(gain);
  if(mode!=='open'||!Number.isFinite(strength)||strength<0||strength>1.5||
     !Number.isFinite(traceRetention)||traceRetention<0||traceRetention>=1)
   throw new RangeError('Invalid meta conditions');
  const networks=new Map(),edits={formed:0,lost:0};
  let locked=false;
  function read({id,ring}){
   if(!networks.has(id)){
    const net=network(ring.length,gain,strength,traceRetention);
    if(lock?.id===id){
     const compare=net.compare;
     net.compare=(d,t,replay)=>{
      compare(d,t,replay);
      if(t===lock.t){net.hold();locked=true}
     }
    }
    networks.set(id,net)
   }
   return networks.get(id)
  }
  const plastic={read,drop:id=>networks.delete(id),write(a,f){
   const net=read(a),{formed,lost}=net.write(f);
   edits.formed+=formed;edits.lost+=lost;
   if(net.record){
    net.record.after=net.links.slice();
    net.record.nextRule=net.rule.slice();
    net.record=null
   }
  }};
  const trial=GenesisChoice.run(cohort,{...opts,mode,plastic});
  if(lock&&!locked)throw new RangeError('No competition to lock');
  Object.assign(trial.settings,{gain,strength,traceRetention,lock});
  return {...trial,edits}
 }
 // Observer only. Present the exact same input and pre-write trace to
 // the learned law and a law allowed to decay without local feedback.
 function echo(d,retention=defaults.traceRetention){
  const x=d.source;
  if(!x)return null;
  const again=[],passive=[],reverted=[];
  for(let i=0;i<d.mesh.length;i++){
   const at=a=>a===x.angle[i]?d.mesh[i]:M.connection(x.old[i],
    retention*x.prior[i]+(1-retention)*project(x.u[i],x.v[i],a));
   again.push(at(d.rule[i]));
   passive.push(at(.94*x.angle[i]));
   if(x.old[i]!==d.mesh[i]&&passive[i]===d.mesh[i]&&again[i]===x.old[i])reverted.push(i)
  }
  return {again,passive,reverted}
 }
 function inspect(trial){
  const rows=trial.log.filter(r=>r.decision);
  const exposed=rows.filter(({decision:d})=>difference(d.mesh,d.fixedMesh)>0);
  const changed=exposed.filter(({decision:d})=>d.winner!==d.fixed);
  const recent=rows.filter(({decision:d})=>d.winner!==d.frozen);
  const reflections=[];
  for(const r of rows){
   const result=echo(r.decision,trial.settings.traceRetention);
   if(result?.reverted.length)reflections.push({r,...result})
  }
  // Choose a focal life without looking at the outcome of this contact.
  const probes=[24,72].map(t=>rows.find(r=>r.t>=t&&r.t<t+30&&r.t+12<=trial.settings.rounds&&
   r.decision.rule.some(a=>a!==0))).filter(Boolean);
  return {rows,exposed,changed,recent,reflections,probes,...GenesisMetaStudy.survey(trial)}
 }
 function fork(cohort,trial,row,horizon=12){
  if(!Number.isInteger(horizon)||horizon<0||!row?.decision||trial.settings.lock||
     !trial.log.includes(row))throw new RangeError('Invalid rule intervention');
  const {id,t}=row,end=Math.min(t+horizon,trial.settings.rounds);
  const alt=run(cohort,{...trial.settings,rounds:end,lock:{id,t}});
  const contacts=w=>new Map(w.log.filter(r=>r.id===id&&r.t>=t&&r.t<=end).map(r=>[r.t,r]));
  const left=contacts(trial),right=contacts(alt),steps=[];
  const alive=(w,i)=>w.frames[i].agents.some(a=>a.id===id);
  for(let i=t;i<=end;i++){
   const x=left.get(i),y=right.get(i),a=x?.decision,b=y?.decision;
   steps.push({t:i,both:alive(trial,i)&&alive(alt,i),base:x?.action??null,alt:y?.action??null,
    links:a&&b?difference(a.mesh,b.mesh):null,rules:a&&b?difference(a.rule,b.rule):null})
  }
  return {end,other:right.get(t),steps,baseAlive:alive(trial,end),altAlive:alive(alt,end)}
 }
 globalThis.GenesisMeta={defaults,run,network,inspect,fork,project,difference,echo}
})();
