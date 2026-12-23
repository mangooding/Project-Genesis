(function(){
 'use strict';
 const O=GenesisOther;
 const defaults={...O.defaults,access:.9,duration:24};
 const zero=()=>[0,0,0,0],differs=(a,b)=>a.some((v,i)=>v!==b[i]);
 const size=GenesisSelection.width*GenesisSelection.height;
 // Both fields come from the executed life. No letter, action, social role
 // or measure of success is passed to the surface.
 function inscribe(ring,field,contest,read){
  const v=zero(),count=zero();
  ring.forEach((site,i)=>{
   const k=site.dir;
   v[k]+=field[i]+.8*contest[i];count[k]++
  });
  const wave=v.map((x,k)=>x/Math.max(1,count[k]));
  return wave.map((x,k)=>Math.tanh(1.25*x-.72*wave[(k+2)%4]+
   .54*read[k]+.17*(read[(k+3)%4]-read[(k+1)%4])))
 }
 function run(cohort,options={},layer=null){
  const {access,duration,intervention=null,...opts}={...defaults,...options};
  if(!Number.isFinite(access)||access<0||access>1.5||
     !Number.isInteger(duration)||duration<1||duration>120||opts.swap)
   throw new RangeError('Invalid surface settings');
  if(intervention){
   const {kind,mark,t,reader,ink}=intervention;
   if(!['hide','replace'].includes(kind)||!Number.isInteger(mark)||mark<1||
     !Number.isInteger(t)||t<1||(kind==='hide'&&!Number.isInteger(reader))||
     (kind==='replace'&&(!Array.isArray(ink)||ink.length!==4||
      Array.from(ink).some(x=>!Number.isFinite(x)||Math.abs(x)>1))))
    throw new RangeError('Invalid archive intervention')
  }
  const marks=[],archive=[Array(size).fill(null)];
  let t,visible,pending,applied=false;
  const surface={
   begin(round){
    t=round;
    // All receivers read a snapshot. Even an earlier settlement in this
    // sweep can only leave a new version for the following sweep.
    visible=archive[t-1].map(id=>id&&t-marks[id-1].t<=duration?id:null);
    pending=visible.slice();archive.push(pending)
   },
   contact(a,neighbors){
    const extra=layer?.contact(a,t,[a.cell,...neighbors].map(cell=>marks[visible[cell]-1]));
    const sources=[];
    for(let dir=-1;dir<4;dir++){
     const id=visible[dir<0?a.cell:neighbors[dir]];
     if(!id)continue;
     const m=marks[id-1];
     let ink=m.ink;
     if(intervention?.t===t&&intervention.mark===id){
      if(intervention.kind==='replace'){ink=intervention.ink;applied=true}
      else if(intervention.reader===a.id){applied=true;continue}
     }
     if(!ink.some(Boolean))continue;
     const fade=2**(-(t-m.t-1)/duration);
     // Own cell: all four imprints. At a boundary the facing component
     // dominates, with weaker leakage into its two transverse directions.
     const value=ink.map((_,k)=>access*fade*(dir<0?.74*ink[k]:
      k===dir?ink[(dir+2)%4]:(k+2)%4===dir?0:.22*ink[k]));
     sources.push({mark:id,dir,value})
    }
    function combine(skip,omit){
     const v=zero();
     for(const s of sources)if(s!==skip&&!omit?.(marks[s.mark-1]))
      for(let j=0;j<4;j++)v[j]+=s.value[j];
     return v
    }
    const read=combine(null);
    let original;
    const imprint=(base,v)=>base.map((x,i)=>{
     const input=Math.tanh(v[a.ring[i].dir]);
     return input?(x+input)/(1+input*x):x
    });
    // Rematches of the older channels hold this extra input fixed.
    const overlay=(base,v=read)=>{
     const h=imprint(base,v);
     return extra?extra.project(h):h
    };
    return {
     overlay,
     receive(base){
      original=base;
      const h=imprint(base,read);
      return extra?extra.receive(h):h
     },
     review(d,replay){
      const select=h=>differs(h,d.field)?replay(h):d.winner;
      extra?.review(d,select);
      d.unread=select(extra?extra.project(original):original);
      d.reads=sources.map(s=>({mark:s.mark,dir:s.dir,
       muted:sources.length===1?d.unread:select(overlay(original,combine(s)))}));
      // Ownership and dates exist only in the observer's counterfactuals.
      const hide=omit=>{
       const removed=d.reads.filter(s=>omit(marks[s.mark-1]));
       if(!removed.length)return d.winner;
       if(removed.length===sources.length)return d.unread;
       if(removed.length===1)return removed[0].muted;
       return select(overlay(original,combine(null,omit)))
      };
      d.alone=hide(m=>m.author!==a.id);
      d.fresh=hide(m=>m.author!==a.id&&m.t<t-1)
     },
     write(field,contest,d){
      const ink=inscribe(a.ring,field,contest,read);
      const parents=sources.filter(s=>s.value.some(Boolean)).map(s=>s.mark);
      const id=marks.length+1;
      const m={id,t,cell:a.cell,author:a.id,family:a.family,ink,parents,
       previous:visible[a.cell],action:d?d.options[d.chosen]:null};
      extra?.write(m,field,contest);
      marks.push(m);pending[a.cell]=id;
      if(d)d.written=id
     }
    }
   }
  };
  const trial=O.run(cohort,opts,surface);
  if(intervention&&!applied)throw new RangeError('No such surface reading');
  Object.assign(trial.settings,{access,duration,intervention});
  return {...trial,marks,archive}
 }
 function inspect(trial){
  const study=GenesisCultureStudy.survey(trial);
  const {reads,legacy}=study;
  const changed=reads.filter(e=>e.changed);
  const shifts=legacy.filter(e=>e.changed);
  const unrelated=legacy.filter(e=>!e.ancestor);
  const probes=[24,72].map(t=>legacy.find(e=>e.r.t>=t&&e.r.t<t+30&&
   e.r.t+8<=trial.settings.rounds)).filter(Boolean);
  const combined=[],revised=[];
  for(const m of trial.marks){
   const authors=new Set(m.parents.map(id=>trial.marks[id-1].author));
   authors.delete(m.author);
   if(authors.size>=2)combined.push(m);
   if(m.previous&&m.parents.includes(m.previous)&&trial.marks[m.previous-1].author!==m.author&&
     differs(m.ink,trial.marks[m.previous-1].ink))revised.push(m)
  }
  // A link needs both a non-overlapping lifetime and the actual next inscription.
  const paths=new Map();
  let chain=[];
  for(const e of legacy){
   const child=trial.marks[e.r.decision.written-1];
   if(!child?.parents.includes(e.m.id))continue;
   const seq=[...(paths.get(e.m.id)||[]),e];
   if(seq.length>(paths.get(child.id)?.length||0))paths.set(child.id,seq);
   if(seq.length>chain.length)chain=seq
  }
  return {...study,changed,shifts,unrelated,probes,combined,revised,chain}
 }
 function fork(cohort,trial,e,horizon=8){
  if(!Number.isInteger(horizon)||horizon<0||trial.settings.intervention||
     !e?.r?.decision||!e.m||!trial.log.includes(e.r)||trial.marks[e.m.id-1]!==e.m||
     !e.r.decision.reads.some(x=>x.mark===e.m.id))throw new RangeError('Invalid reading');
  const {id:reader,t}=e.r,end=Math.min(t+horizon,trial.settings.rounds);
  const alt=run(cohort,{...trial.settings,rounds:end,
   intervention:{kind:'hide',reader,t,mark:e.m.id}});
  const contacts=w=>new Map(w.log.filter(x=>x.id===reader&&x.t>=t&&x.t<=end).map(r=>[r.t,r]));
  const base=contacts(trial),branch=contacts(alt),other=branch.get(t),steps=[];
  const alive=(w,k)=>w.frames[k].agents.some(p=>p.id===reader);
  for(let k=t;k<=end;k++){
   const a=base.get(k),b=branch.get(k);
   steps.push({t:k,changed:a&&b?differs(a.action,b.action):null,
    baseAlive:alive(trial,k),altAlive:alive(alt,k)})
  }
  // Remove material and live-signal confounds. Only expose the alternate
  // inscription for one sweep in the original, otherwise untouched world.
  const main=trial.marks[e.r.decision.written-1],modified=alt.marks[other.decision.written-1];
  let relay=null;
  if(main&&modified&&end>t){
   const candidates=trial.log.filter(r=>r.t===t+1&&r.id!==reader&&r.id!==e.m.author&&
    r.decision?.reads.some(x=>x.mark===main.id));
   if(candidates.length){
    const substitute=run(cohort,{...trial.settings,rounds:t+1,
     intervention:{kind:'replace',t:t+1,mark:main.id,ink:modified.ink}});
    const recipients=candidates.map(r=>{
     const next=substitute.log.find(x=>x.t===t+1&&x.id===r.id);
     return {r,other:next,changed:differs(r.action,next.action)}
    });
    relay={main,modified,recipients}
   }
  }
  return {end,other,steps,relay}
 }
 globalThis.GenesisCulture={defaults,run,inspect,fork,inscribe}
})();
