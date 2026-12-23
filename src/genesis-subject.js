(function(){
 'use strict';
 const Z=GenesisMeta,defaults={...Z.defaults,feedback:.8};
 const channels=['structure','contest','law'];
 const zeros=n=>Array(n).fill(0);
 const same=(x,y)=>x.length===y.length&&x.every((v,i)=>v===y[i]);
 // Encode the entire sequence of relative activations at the ports.
 // No option name, final winner, fitness, or owner label is transmitted.
 function pressure(ring,d){
  if(!d)return zeros(ring.length);
  const port=[0,0,0,0];
  for(const beat of d.scores){
   for(let i=0;i<4;i++){
    let signed=0,amount=0;
    for(let k=0;k<beat.length;k++){
     signed+=beat[k]*d.options[k][i];
     amount+=d.options[k][i]
    }
    port[i]=.65*port[i]+(amount?Math.tanh(25*signed/amount):0)
   }
  }
  return ring.map(p=>p.port===-1?Math.tanh(port[p.dir]):0)
 }
 // Rotate the initial (1,1,1) weights toward a perpendicular vector of
 // equal length. Sensitivity is redistributed, never amplified overall.
 function weights(i,angle){
  const c=Math.cos(angle),s=Math.SQRT2*Math.sin(angle);
  return channels.map((_,k)=>c+s*Math.cos(2*Math.PI*((i+k)%3)/3))
 }
 function mix(memory,packet,omit=null,shift=0,lens=null){
  const n=memory.length;
  return memory.map((v,i)=>{
   const j=(i+shift)%n;
   let drive=0;
   const w=lens&&weights(i,lens[i]);
   for(let k=0;k<3;k++)if(channels[k]!==omit)drive+=packet[channels[k]][j]*(w?w[k]:1);
   return Math.tanh(.58*v+.23*(memory[(i+n-1)%n]-memory[(i+1)%n])+.84*drive)
  })
 }
 function network(ring,opts){
  const {gain,strength,traceRetention,feedback}=opts,n=ring.length;
  const control={signal:zeros(n),passiveMesh:zeros(n),passiveRule:zeros(n)};
  const net=Z.network(n,gain,strength,traceRetention,control);
  const pattern=ring.map(p=>p.dir+'/'+p.port).join('|');
  let memory=zeros(n),contest=zeros(n),lens=zeros(n),packet,field,external;
  const gates=h=>feedback?h.map(v=>.94*feedback*v):null;
  function prepare(input,contact){
   external=contact;
   packet={structure:net.links.slice(),contest,law:net.rule.map(v=>Math.tanh(v))};
   if(input){
    for(const key of channels){
     const a=input[key];
     if(!Array.isArray(a)||a.length!==n||Array.from(a).some(v=>!Number.isFinite(v)||Math.abs(v)>1))
      throw new RangeError('Invalid reading');
     packet[key]=a.slice()
    }
   }
   field=mix(memory,packet,null,0,lens);
   if(external)field=external.receive(field);
   control.signal=field.map(x=>x*feedback);
   circuit.gates=gates(field)
  }
  function review(d,replay){
   const run=h=>replay({mix:net.mix,gates:h?gates(h):null});
   d.pattern=pattern;d.packet=packet;d.memory=memory;d.field=field;
   d.rule=net.rule.slice();d.nextRule=null;d.passiveRule=null;d.passiveMesh=null;
   d.lens=lens;d.nextLens=null;
   if(external){
    external.review(d,h=>feedback?run(h).winner:d.winner);
    return
   }
   const silent=feedback?run(null):d;
   d.silent=silent.winner;d.silentFirst=silent.first;d.silentScores=silent.scores;
   d.neutral=feedback&&lens.some(Boolean)?run(mix(memory,packet)).winner:d.winner;
   d.rotated=feedback?run(mix(memory,packet,null,Math.floor(n/3),lens)).winner:d.winner;
   d.without=channels.map(k=>feedback&&packet[k].some(Boolean)?run(mix(memory,packet,k,0,lens)).winner:d.winner)
  }
  function write(f){
   const edits=net.write(f),d=circuit.record;
   // Signed circulation between adjacent sites changes how later
   // displacements will be read. Only an executed round advances this.
   lens=lens.map((angle,i)=>{
    const j=(i+1)%n,turn=memory[i]*field[j]-memory[j]*field[i];
    return Math.max(-Math.PI,Math.min(Math.PI,.97*angle+feedback*turn))
   });
   if(d){
    d.nextLens=lens;
    d.after=net.links.slice();d.nextRule=net.rule.slice();
    d.passiveMesh=control.passiveMesh.slice();d.passiveRule=control.passiveRule.slice()
   }
   memory=field;contest=pressure(ring,d);circuit.record=null;
   external?.emit(field,contest,d);
   return edits
  }
  const circuit={mix:net.mix,links:net.links,prepare,review,write};
  return circuit
 }
 function run(cohort,options={},medium=null){
  const opts={...defaults,...options};
  const {feedback,gain,strength,traceRetention,swap=null,mode,...settings}=opts;
  if(mode!=='open'||!Number.isFinite(feedback)||feedback<0||feedback>1||
    !Number.isFinite(gain)||gain<0||gain>12||!Number.isFinite(strength)||strength<0||strength>1.5||
    !Number.isFinite(traceRetention)||traceRetention<0||traceRetention>=1)
   throw new RangeError('Invalid feedback conditions');
  if(swap&&(!Number.isInteger(swap.t)||!swap.inputs||Object.keys(swap.inputs).length!==2))
   throw new RangeError('Invalid exchange');
  const nets=new Map(),edits={formed:0,lost:0};
  const applied=new Set();
  const plastic={
   begin:medium?.begin,
   read(a,t){
    if(!nets.has(a.id))nets.set(a.id,network(a.ring,opts));
    const net=nets.get(a.id);
    const input=swap&&swap.t===t?swap.inputs[a.id]:null;
    if(input)applied.add(a.id);
    net.prepare(input,medium?.contact(a));
    return net
   },
   write(a,f){
    const {formed,lost}=nets.get(a.id).write(f);
    edits.formed+=formed;edits.lost+=lost
   },
   drop:id=>{nets.delete(id);medium?.drop(id)}
  };
  const trial=GenesisChoice.run(cohort,{...settings,mode,plastic});
  if(swap&&applied.size!==2)throw new RangeError('Both readings must be delivered');
  Object.assign(trial.settings,{feedback,gain,strength,traceRetention,swap});
  return {...trial,edits}
 }
 function inspect(trial){
  const rows=trial.log.filter(r=>r.decision),{pairs}=GenesisSubjectStudy.survey(trial);
  const changed=rows.filter(({decision:d})=>d.winner!==d.silent);
  const redefined=rows.filter(({decision:d})=>d.winner!==d.neutral);
  const rotated=rows.filter(({decision:d})=>d.winner!==d.rotated);
  const contest=rows.filter(({decision:d})=>d.without[1]!==d.winner);
  // Both competitions open with the same unambiguous leader. Removing
  // the previous competition's pressure alone also changes the outcome.
  const revision=contest.filter(({decision:d})=>d.first>=0&&d.first===d.silentFirst&&
   d.silent===d.first&&d.winner!==d.first&&d.without[1]===d.first);
  const writes=rows.filter(r=>r.decision.after);
  const structural=writes.filter(({decision:d})=>!same(d.after,d.passiveMesh));
  const rewrites=structural.filter(({decision:d})=>!same(d.nextRule,d.passiveRule));
  const probes=[24,72].map(t=>pairs.find(({a})=>a.t>=t&&a.t<t+30&&a.t+12<=trial.settings.rounds)).filter(Boolean);
  return {rows,changed,redefined,rotated,contest,revision,writes,structural,rewrites,pairs,probes}
 }
 function fork(cohort,trial,pair,horizon=12){
  const {a,b}=pair||{};
  if(!Number.isInteger(horizon)||horizon<0||trial.settings.swap||!a?.decision||!b?.decision||
     a.id===b.id||a.t!==b.t||a.decision.pattern!==b.decision.pattern||
     !trial.log.includes(a)||!trial.log.includes(b))throw new RangeError('Invalid reading exchange');
  const t=a.t,end=Math.min(trial.settings.rounds,t+horizon);
  const swap={t,inputs:{[a.id]:b.decision.packet,[b.id]:a.decision.packet}};
  const alt=run(cohort,{...trial.settings,rounds:end,swap});
  const read=(w,id)=>new Map(w.log.filter(r=>r.t>=t&&r.t<=end&&r.id===id).map(r=>[r.t,r]));
  const main=[read(trial,a.id),read(trial,b.id)],other=[read(alt,a.id),read(alt,b.id)];
  const steps=[];
  for(let k=t;k<=end;k++){
   const sides=[a.id,b.id].map((id,j)=>{
    const x=main[j].get(k),y=other[j].get(k),p=x?.decision,q=y?.decision;
    const live=w=>w.frames[k].agents.some(v=>v.id===id);
    return {id,baseAlive:live(trial),altAlive:live(alt),changed:x&&y?!same(x.action,y.action):null,
     links:p&&q?Z.difference(p.mesh,q.mesh):null,rules:p&&q?Z.difference(p.rule,q.rule):null,
     lens:p&&q?Z.difference(p.lens,q.lens):null}
   });
   steps.push({t:k,sides})
  }
  return {end,left:other[0].get(t),right:other[1].get(t),steps}
 }
 globalThis.GenesisSubject={defaults,channels,weights,pressure,mix,run,inspect,fork}
})();
