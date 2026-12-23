(function(){
 'use strict';
 const U=GenesisSubject;
 const defaults={...U.defaults,coupling:.85};
 const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
 const vectors=()=>[null,null,null,null];
 // Free continuation under the current coefficients. No observations or
 // correction steps are available to these three internal predictions.
 function project(w,x){
  const path=[];
  for(let k=0;k<3;k++){
   const next=Math.max(-1,Math.min(1,x[1]+w.reduce((s,v,i)=>s+v*x[i],0)));
   path.push(next);
   x=[1,next,x[1]]
  }
  return path
 }
 // A filter belongs to a physical receiving port, never to a named
 // individual. Only the scalar arriving now can correct its last forecast.
 function observe(previous,value){
  const p=previous;
  const history=p?p.history+1:0;
  const w=p?p.w.slice():[0,0,0],x=[1,value,p?.value??0];
  let error=0,baseError=0;
  if(p){
   const delta=value-p.prediction;
   const norm=p.x.reduce((s,k)=>s+k*k,.15);
   for(let k=0;k<w.length;k++)w[k]+=.64*delta*p.x[k]/norm;
   error=(p.history*p.error+Math.abs(delta))/history;
   baseError=(p.history*p.baseError+Math.abs(value-p.value))/history
  }
  // Fit the change from persistence. On a new port the forecast and
  // baseline coincide, so loud first arrivals carry no reliability debt.
  const path=project(w,x);
  return {value,history,w,x,error,baseError,prediction:path[0],path}
 }
 function run(cohort,options={},archive=null){
  const {coupling,intervention=null,...opts}={...defaults,...options};
  if(!Number.isFinite(coupling)||coupling<0||coupling>1.5||opts.swap||
     (intervention&&(!Number.isInteger(intervention.t)||!['cut','pulse'].includes(intervention.kind)||
      (intervention.kind==='pulse'&&(!Number.isFinite(intervention.signal)||Math.abs(intervention.signal)>1)))))
   throw new RangeError('Invalid signal conditions');
  const edges=[],voices=[],ports=new Map();
  let t,incoming,outgoing=new Map(),applied=false;
  const medium={
   begin(round){t=round;incoming=outgoing;outgoing=new Map();archive?.begin(t)},
   drop(id){ports.delete(id)},
   contact(a){
    const {id,cell,ring,family}=a;
    const filters=ports.get(id)||vectors(),neighbors=GenesisEcosystem.neighbors(cell);
    const trace=archive?.contact(a,neighbors);
    const readings=vectors(),current=[],raw=[0,0,0,0],total=[0,0,0,0];
    for(let dir=0;dir<4;dir++){
     const source=incoming.get(neighbors[dir]);
     if(!source){filters[dir]=null;continue}
     let signal=source.signal;
     if(intervention?.t===t&&intervention.from===source.id){
      if(intervention.kind==='cut'&&intervention.to===id){
       filters[dir]=null;applied=true;continue
      }
      if(intervention.kind==='pulse'){signal=intervention.signal;applied=true}
     }
     const s=filters[dir]=observe(filters[dir],signal);
     const {history,prediction,error,baseError}=s;
     // The prediction error and the observer's labels never gate influence.
     raw[dir]=coupling*signal;
     total[dir]=coupling*(signal+prediction);
     const e={t,from:source.id,to:id,dir,signal,prediction,history,error,baseError,path:s.path,
      target:source.state,sourceCell:source.cell,cell,actual:null,r:null};
     current.push(e);edges.push(e);readings[dir]=e
    }
    ports.set(id,filters);
    let original,withRaw,withEcho,without;
    function drive(base,x){
     return base.map((v,i)=>{
      const z=Math.tanh(x[ring[i].dir]);
      return z?(v+z)/(1+v*z):v
     })
    }
    return {
     receive(base){
      original=base;
      const local=current.length?drive(base,total):base;
      const field=trace?trace.receive(local):local;
      if(!current.length)return field;
      const state=mean(field);
      withRaw=drive(base,raw);withEcho=drive(base,raw.map(v=>v*2));without=vectors();
      for(const e of current){
       const silent=without[e.dir]=local.map((v,i)=>ring[i].dir===e.dir?base[i]:v);
       e.before=mean(trace?trace.overlay(silent):silent);e.after=state
      }
      return field
     },
     review(d,replay){
      const rerun=h=>{
       if(!coupling||!h)return d.winner;
       const field=trace?trace.overlay(h):h;
       return field.some((v,i)=>v!==d.field[i])?replay(field):d.winner
      };
      trace?.review(d,replay);
      d.quiet=rerun(original);d.raw=rerun(withRaw);d.echo=rerun(withEcho);
      d.muted=readings.map(e=>e?rerun(without[e.dir]):d.winner)
     },
     emit(field,contest,d){
      trace?.write(field,contest,d);
      const state=mean(field);
      const signal=Math.tanh(2.1*state+1.45*mean(contest));
      // Broadcast a single projection. The rest of this record is for
      // retrospective scoring only and is never passed to the filter.
      const v={id,t,cell,family,signal,state,action:d?d.options[d.chosen]:null};
      voices.push(v);outgoing.set(cell,v)
     }
    }
   }
  };
  const trial=U.run(cohort,opts,medium);
  if(intervention&&!applied)throw new RangeError('No matching transmission');
  const key=(t,id)=>t+':'+id;
  const sound=new Map(voices.map(v=>[key(v.t,v.id),v]));
  const actions=new Map(trial.log.map(r=>[key(r.t,r.id),r]));
  // Resolve labels and outcomes only after both sweeps are finished.
  for(const e of edges){
   e.actual=sound.get(key(e.t,e.from))?.signal??null;
   e.r=actions.get(key(e.t,e.to))??null
  }
  Object.assign(trial.settings,{coupling,intervention});
  return {...trial,edges,voices}
 }
 function inspect(trial){
  const rows=trial.log.filter(r=>r.decision);
  const changed=rows.filter(({decision:d})=>d.winner!==d.quiet);
  const modeled=rows.filter(({decision:d})=>d.winner!==d.raw);
  const beyond=rows.filter(({decision:d})=>d.winner!==d.echo);
  const contacts=trial.edges.filter(e=>e.r?.decision);
  const decisive=contacts.filter(e=>e.r.decision.muted[e.dir]!==e.r.decision.winner);
  const probes=[24,72].map(t=>contacts.find(e=>e.t>=t&&e.t<t+30&&e.t+8<=trial.settings.rounds)).filter(Boolean);
  return {rows,changed,modeled,beyond,contacts,decisive,probes,...GenesisOtherStudy.survey(trial)}
 }
 function fork(cohort,trial,edge,horizon=8){
  if(!Number.isInteger(horizon)||horizon<0||trial.settings.intervention||!trial.edges.includes(edge)||!edge.r?.decision)
   throw new RangeError('Invalid transmission');
  const {from,to,t}=edge,end=Math.min(t+horizon,trial.settings.rounds);
  const alt=run(cohort,{...trial.settings,rounds:end,intervention:{kind:'cut',from,to,t}});
  const other=alt.log.find(r=>r.id===to&&r.t===t);
  const collect=w=>{
   const m=new Map();
   for(const r of w.log)if(r.t>=t&&r.t<=end){
    if(!m.has(r.t))m.set(r.t,new Map());
    m.get(r.t).set(r.id,r)
   }
   return m
  };
  const a=collect(trial),b=collect(alt),steps=[];
  // Only original lives, never unrelated births sharing a later serial.
  const original=trial.frames[t-1].agents.map(p=>p.id);
  const differs=(x,y)=>x&&y?x.action.some((v,i)=>v!==y.action[i]):null;
  for(let k=t;k<=end;k++){
    const ids=[],comparable=[];
   let sender=null,receiver=null;
   for(const id of original){
    const delta=differs(a.get(k)?.get(id),b.get(k)?.get(id));
    if(id===from)sender=delta;
    else if(id===to)receiver=delta;
    else if(delta!==null){comparable.push(id);if(delta)ids.push(id)}
   }
   steps.push({t:k,sender,receiver,ids,n:comparable.length})
  }
  // Isolate the signal path to third parties. In an otherwise untouched
  // world replace only the receiver's next broadcast, never its materials.
  const broadcast=w=>w.voices.find(v=>v.id===to&&v.t===t);
  const main=broadcast(trial),modified=broadcast(alt);
  let relay=null;
  if(end>t&&main&&modified&&trial.edges.some(e=>e.t===t+1&&e.from===to)){
   const candidates=trial.edges.filter(e=>e.t===t+1&&e.from===to&&e.to!==from&&e.r?.decision);
   if(candidates.length){
    const pulse=run(cohort,{...trial.settings,rounds:t+1,
     intervention:{kind:'pulse',from:to,signal:modified.signal,t:t+1}});
    const results=collect(pulse).get(t+1);
    relay={before:main.signal,after:modified.signal,ids:candidates.map(e=>e.to),
     changed:candidates.filter(e=>differs(e.r,results?.get(e.to))).map(e=>e.to)}
   }
  }
  return {end,other,steps,relay}
 }
 globalThis.GenesisOther={defaults,run,inspect,fork,observe,project}
})();
