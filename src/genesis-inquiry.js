(function(){
 'use strict';
 const I=GenesisIdea,axes=[0,1,2,3];
 const defaults={...I.defaults,interaction:1,plasticity:.55};
 const mode=(code,h)=>axes.map(k=>code&(128>>(k+h*4))?1:-1);
 const dot=(a,b)=>a.reduce((v,x,k)=>v+x*b[k],0)/4;
 // A host's current matrix scatters the two incoming modes. There are
 // no identity tests, dictionaries, truth values or symbolic operations.
 function radiate(fields,here,lens){
  return fields.map(pair=>pair.map((v,h)=>axes.map(k=>{
   const cross=pair[1-h];
   const local=.58*cross[(k+1)%4]-.45*v[(k+3)%4]+.37*here[k];
   let y=local;
   for(let j=0;j<4;j++)y+=lens[k*4+j]*(v[j]+.56*cross[(j+1)%4])*.58;
   return Math.tanh(y)
  })))
 }
 function coupling(rays,fields,i,j){
  return [0,1].map(h=>dot(rays[i][h],fields[j][h]))
 }
 // No success signal. The selected pattern also acts on the very
 // coefficients which modulate the next encounter. Only survivors write.
 function revise(lens,input,here,ink,plasticity){
  if(!plasticity)return lens;
  const [u,v]=[0,1].map(h=>mode(input.code,h));
  return lens.map((a,n)=>{
   const i=n>>2,j=n%4;
   const turn=lens[4*j+(i+1)%4]*u[j]-lens[4*((j+3)%4)+i]*v[i];
   const state=(.7*u[i]+.3*ink[i])*(v[j]+.65*here[j]);
   return Math.tanh(a*(1-.26*plasticity)+plasticity*(state+.44*turn))
  })
 }
 // Three synchronous sweeps. Removing an edge leaves both endpoints
 // present in the same competition. No updated value is read mid-sweep.
 function settle(q,edges=q.edges,field='gain',history=null){
  const {raw,interaction}=q;
  let scores=raw;
  if(history)history.push(scores);
  const n=raw.length,scale=interaction/Math.sqrt(Math.max(1,n-1));
  if(!interaction||!edges.length)return raw;
  for(let pass=0;pass<3;pass++){
   const x=new Float64Array(2*n);
   for(const edge of edges){
    const {i,j}=edge,g=edge[field];
    for(let h=0;h<2;h++){
     const s=(edge.clamp?raw:scores)[i][h];
     x[2*j+h]+=g[h]*s/(1+s)
    }
   }
   scores=raw.map((pair,i)=>pair.map((a,h)=>a*Math.exp(2.4*Math.tanh(scale*x[2*i+h]))));
   if(history)history.push(scores)
  }
  return scores
 }
 function pick(q,scores){
  const idx=[0,1].map(h=>scores.reduce((best,a,i)=>a[h]>scores[best][h]?i:best,0));
  return {code:(q.codes[idx[0]]&240)|(q.codes[idx[1]]&15),ids:idx.map(i=>q.ids[i])}
 }
 function replay(q,disabled=[],field='gain',clamp=null){
  if(!['gain','old','reset'].includes(field)||!Array.isArray(disabled)||
   (clamp!==null&&(!Number.isInteger(clamp)||!q.edges[clamp]))||
   disabled.some(i=>!Number.isInteger(i)||!q.edges[i]))throw new RangeError('Invalid link replay');
  const history=[];
  const edges=q.edges.map((e,i)=>i===clamp?{...e,clamp:true}:e).filter((_,i)=>!disabled.includes(i));
  const scores=settle(q,edges,field,history);
  return {...pick(q,scores),scores,steps:history.map(s=>pick(q,s))}
 }
 function run(cohort,options={},inner=null){
  const {interaction,plasticity,cut=null,...opts}={...defaults,...options};
  if(!Number.isFinite(interaction)||interaction<0||interaction>2||
    !Number.isFinite(plasticity)||plasticity<0||plasticity>1||opts.mute||
    (cut!==null&&(!Number.isInteger(cut.id)||cut.id<1||!Number.isInteger(cut.t)||cut.t<1||
     !Array.isArray(cut.disabled)||!['gain','old','reset'].includes(cut.field))))
   throw new RangeError('Invalid inquiry settings');
  const memory=new Map(),zero=Array(16).fill(0);
  let applied=false;
  const relations={
   receive(id,t,sources,here,raw,choose){
    const state=memory.get(id),lens=state?.next||zero,oldLens=state?.lens||zero;
    const ids=sources.map(s=>s.mark),codes=sources.map(s=>s.code);
    const fields=codes.map(code=>[mode(code,0),mode(code,1)]);
    const rays=radiate(fields,here,lens);
    const old=lens===oldLens?rays:radiate(fields,here,oldLens);
    const reset=oldLens===zero?old:radiate(fields,here,zero);
    const edges=[];
    for(let i=0;i<ids.length;i++)for(let j=0;j<ids.length;j++)if(i!==j){
     edges.push({i,j,from:ids[i],to:ids[j],gain:coupling(rays,fields,i,j),
      old:coupling(old,fields,i,j),reset:coupling(reset,fields,i,j)})
    }
    const q={ids,codes,here,interaction,lens,oldLens,last:state?.mark??null,raw,edges};
    const intervene=cut&&cut.t===t&&cut.id===id;
    if(intervene)applied=true;
    const input=choose(intervene?replay(q,cut.disabled,cut.field,cut.clamp).scores:settle(q));
    const projection=inner?.receive(id,t,q,input);
    const actual=projection?.actual||input;
    return {
     actual,
     review(d,select){
      projection?.review(d,select);
      const plain=choose(raw),prior=choose(settle(q,edges,'old')),fixed=choose(settle(q,edges,'reset'));
      Object.assign(q,{code:actual.code,echo:actual.drive,plain:plain.code,plainEcho:plain.drive,
       prior:prior.code,fixed:fixed.code,without:select(plain),previous:select(prior)});
      d.inquiry=q
     },
     write(m){
      projection?.write(m);
      const next=revise(lens,actual,here,m.ink,plasticity);
      memory.set(id,{lens,next,mark:m.id})
     }
    }
   }
  };
  const w=I.run(cohort,opts,relations);
  if(cut&&!applied)throw new RangeError('No matching inquiry');
  Object.assign(w.settings,{interaction,plasticity,cut});
  return w
 }
 // Observer: the only meaning of a link here is the result of a removal.
 // A two-link path must still work in isolation and both links must be
 // individually necessary, in isolation as well as in the full encounter.
 function witness(q,links){
  if(q.code===q.plain)return null;
  for(const a of links)for(const b of links){
   const u=q.edges[a],v=q.edges[b];
   if(u.j!==v.i||new Set([q.codes[u.i],q.codes[u.j],q.codes[v.j]]).size!==3)continue;
   const pair=pick(q,settle(q,[u,v]));
   if(pair.code!==q.code)continue;
   const first=pick(q,settle(q,[u])),second=pick(q,settle(q,[v]));
   if(first.code===q.code||second.code===q.code)continue;
   // Upstream removal must alter the terminal record's occupancy, not
   // merely change the selection of the intermediate record.
   if(!pair.ids.some((id,h)=>(id===v.to)!==(second.ids[h]===v.to)))continue;
   // Joint necessity can also arise from two independent effects on the
   // final competition. Hold ONLY B's outgoing signal at its initial level
   // to check whether A's effect has to pass through B in this subgraph.
   const clamp=pick(q,settle(q,[u,{...v,clamp:true}])).code;
   return {a,b,first:first.code,second:second.code,clamp}
  }
  return null
 }
 function inspect(w){
  const all=[],both=[],chains=[],shifts=[],reversed=[],doubts=[],fresh=[],actions=[],ruled=[],revised=[];
  const support=[],oppose=[],critical=[],conflict=[];
  const seen=new Map(),different=[];
  for(const r of w.log){
   const d=r.decision,q=d?.inquiry;
   if(!q)continue;
   const index=all.length,trial=replay(q),links=[],changes=[];
   const sequence=trial.steps.map(s=>s.code);
   const flip=sequence.some((v,i)=>i>=2&&sequence[i-1]!==v&&sequence.slice(0,i-1).includes(v));
   const e={index,q,t:r.t,id:r.id,winner:d.winner,written:d.written??null,sequence,links,changes,flip};
   all.push(e);
   if(q.ids.length<2)continue;
   both.push(e);
   if(q.code!==q.plain){
    shifts.push(e);if(!q.codes.includes(q.code))fresh.push(e)
   }
   if(d.winner!==q.without)actions.push(e);
   if(d.winner!==q.previous)revised.push(e);
   if(flip)doubts.push(e);
   if(q.code!==q.prior)ruled.push(e);
   const impacts=new Map();
   for(let k=0;k<q.edges.length;k++){
    const edge=q.edges[k],{to}=edge;
    const alt=pick(q,settle(q,q.edges.filter((_,i)=>i!==k)));
    if(alt.code!==q.code)links.push(k);
    const delta=trial.ids.filter(id=>id===to).length-alt.ids.filter(id=>id===to).length;
    if(delta){
     const target=impacts.get(to)||[[],[]];
     target[delta>0?0:1].push(k);impacts.set(to,target)
    }
    changes.push({delta,code:alt.code})
   }
   const pos=changes.findIndex(v=>v.delta>0),neg=changes.findIndex(v=>v.delta<0);
   if(pos>=0)support.push(e);
   if(neg>=0)oppose.push(e);
   for(const [target,[yes,no]] of impacts)if(yes.length&&no.length){
    e.contest={target,yes:yes[0],no:no[0]};conflict.push(e);break
   }
   if(links.length)critical.push(e);
   if(links.length>1){
    e.path=witness(q,links);
    if(e.path)chains.push(e)
   }
   if(q.code!==q.prior&&q.edges.some(s=>s.gain.some((v,h)=>v*s.old[h]<0)))reversed.push(e);
   if(q.last){
    const other=seen.get(r.t);
    if(!other)seen.set(r.t,e);
    else if(other.id!==e.id){
     const fields=q.codes.map(code=>[mode(code,0),mode(code,1)]);
     const rays=radiate(fields,q.here,other.q.lens);
     const edges=q.edges.map(s=>({...s,gain:coupling(rays,fields,s.i,s.j)}));
     const counter=pick(q,settle(q,edges));
     e.swap={id:other.id,index:other.index,code:counter.code};
     if(counter.code!==q.code)different.push(e)
    }
   }
  }
  const forecast=GenesisInquiryStudy.forecast(w);
  const probes=[24,72].map(t=>both.find(e=>e.t>=t&&e.t<t+30&&e.t+8<=w.settings.rounds)).filter(Boolean);
  const mediated=chains.filter(e=>e.path.clamp!==e.q.code);
  const transfer=GenesisInquiryStudy.transfer(both);
  return {all,both,chains,mediated,critical,shifts,fresh,actions,ruled,revised,reversed,doubts,different,conflict,support,oppose,probes,forecast,transfer}
 }
 function fork(cohort,w,e,disabled,field='gain',horizon=8,clamp=null){
  const {id,t}=e;
  if(w.settings.cut||!Number.isInteger(horizon)||horizon<0||
    !w.log.some(r=>r.t===t&&r.id===id&&r.decision?.inquiry===e.q))throw new RangeError('Invalid inquiry replay');
  const cut={id,t,field,disabled,clamp},end=Math.min(t+horizon,w.settings.rounds);
  const alt=run(cohort,{...w.settings,rounds:end,cut});
  const rows=z=>new Map(z.log.filter(r=>r.id===id&&r.t>=t&&r.t<=end).map(r=>[r.t,r]));
  const primary=rows(w),other=rows(alt),steps=[];
  const has=(z,k)=>z.frames[k].agents.some(v=>v.id===id);
  const diff=(a,b)=>a&&b?a.some((v,i)=>v!==b[i]):null;
  for(let k=t;k<=end;k++){
   const a=primary.get(k),b=other.get(k);
   const p=a?.decision?.inquiry,s=b?.decision?.inquiry;
   steps.push({t:k,base:has(w,k),alt:has(alt,k),choice:diff(a?.action,b?.action),
    code:p&&s?p.code!==s.code:null,lens:diff(p?.lens,s?.lens),baseCode:p?.code,altCode:s?.code})
  }
  const d=other.get(t).decision;
  return {steps,code:d.inquiry.code,winner:d.winner}
 }
 globalThis.GenesisInquiry={defaults,run,replay,inspect,fork}
})();
