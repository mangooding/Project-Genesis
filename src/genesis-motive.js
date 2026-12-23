(function(){
 'use strict';
 const defaults={...GenesisChoice.defaults,strength:.65,traceRetention:.76};
 function check(strength,retention){
  if(!Number.isFinite(strength)||strength<0||strength>1.5||
     !Number.isFinite(retention)||retention<0||retention>=1)
   throw new RangeError('Invalid rewiring conditions')
 }
 const span=n=>Math.min(5,Math.floor(n/2));
 function connection(old,w){
  if(old&&old*w>=.06)return old;
  return Math.abs(w)>=.12?Math.sign(w):0
 }
 function network(n,strength=defaults.strength,retention=defaults.traceRetention,adapt=null){
  check(strength,retention);
  if(!Number.isInteger(n)||n<2)throw new RangeError('Invalid ring length');
  const links=Array(n).fill(0),trace=new Float64Array(n);
  const skip=span(n),c=Math.cos(strength),s=Math.sin(strength);
  // Each forward slot and each backward slot belong to exactly one
  // possible pair. Open bridges therefore conserve squared amplitude.
  function mix(next,back,mask=links){
   for(let i=0;i<n;i++){
    if(!mask[i])continue;
    const j=(i+skip)%n,u=next[i],v=back[j],q=mask[i]*s;
    next[i]=u*c-v*q;back[j]=v*c+u*q
   }
  }
  // One physical update per surviving ring, after the executed action.
  // Only simultaneous, local displacements enter the slow contact trace.
  function write({a,b}){
   let formed=0,lost=0;
   if(strength)for(let i=0;i<n;i++){
    const j=(i+skip)%n,x=a[i]+b[i],y=a[j]+b[j];
    const old=links[i],prior=trace[i],base=retention*prior+(1-retention)*2*x*y/(1+x*x+y*y);
    const w=trace[i]=adapt?adapt(i,x,y,prior,old,base):base;
    links[i]=connection(old,w);
    if(old!==links[i]){if(old)lost++;if(links[i])formed++}
   }
   return {formed,lost}
  }
  return {links,mix,write}
 }
 function run(cohort,options={}){
  const {strength,traceRetention,mode,...opts}={...defaults,...options};
  check(strength,traceRetention);
  if(mode!=='open')throw new RangeError('Rewiring requires open competition');
  const networks=new Map(),edits={formed:0,lost:0};
  function read({id,ring}){
   if(!networks.has(id))networks.set(id,network(ring.length,strength,traceRetention));
   return networks.get(id)
  }
  const plastic={read,drop:id=>networks.delete(id),write(a,f){
   const net=read(a),{formed,lost}=net.write(f);
   edits.formed+=formed;edits.lost+=lost;
   if(net.record){
    net.record.after=net.links.slice();
    net.record=null
   }
  }};
  const trial=GenesisChoice.run(cohort,{...opts,mode,plastic});
  Object.assign(trial.settings,{strength,traceRetention});
  return {...trial,edits}
 }
 function inspect(trial){
  const rows=trial.log.filter(r=>r.decision);
  const changed=rows.filter(({decision:d})=>d.winner!==d.plain);
  // Fixed windows. No conditioning on subsequent actions or survival.
  const probes=[24,72].map(t=>changed.find(r=>r.t>=t&&r.t<t+30&&r.t+12<=trial.settings.rounds)).filter(Boolean);
  return {rows,changed,probes,challenges:GenesisMotiveStudy.challenges(trial),...GenesisMotiveStudy.survey(trial)}
 }
 function fork(cohort,trial,row,option,horizon=12){
  const {id,t,decision:d}=row;
  if(!Number.isInteger(option)||!d?.options[option]||option===d.chosen||
     !Number.isInteger(horizon)||horizon<0||trial.settings.redirect)
   throw new RangeError('Invalid intervention');
  const rounds=Math.min(t+horizon,trial.settings.rounds);
  const alt=run(cohort,{...trial.settings,rounds,redirect:{id,t,action:d.options[option]}});
  const other=alt.log.find(r=>r.t===t&&r.id===id);
  const result=GenesisChoiceStudy.compare(trial,alt,row,horizon);
  const requests=w=>new Map(w.log.filter(r=>r.id===id&&r.t>=t&&r.t<=result.end).map(r=>[r.t,r.action]));
  const main=requests(trial),forced=requests(alt);
  const delta=[0,0,0,0];
  for(const step of result.steps){
   const a=main.get(step.t),b=forced.get(step.t);
   step.paired=step.both&&!!a&&!!b;
   step.delta=step.both?delta.map((x,k)=>delta[k]=x+(a?.[k]||0)-(b?.[k]||0)):null
  }
  const alive=world=>world.frames[result.end].agents.some(p=>p.id===id);
  return {...result,other,option,baseAlive:alive(trial),altAlive:alive(alt)}
 }
 function restored(branch,d){
  const initial=branch.steps[0].delta?.[d];
  if(!(initial>0))return null;
  let streak=0;
  for(const s of branch.steps.slice(1)){
   streak=s.paired&&2*Math.abs(s.delta[d])<=initial?streak+1:0;
   if(streak===2)return s.t
  }
  return null
 }
 globalThis.GenesisMotive={run,defaults,network,span,connection,inspect,fork,restored}
})();
