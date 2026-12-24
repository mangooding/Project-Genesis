(function(){
 'use strict';
 const V=GenesisCulture;
 const defaults={...V.defaults,influence:.85,resonance:.8,bitFlip:.035};
 const axes=[0,1,2,3];
 const sign=(code,i)=>code&(128>>i)?1:-1;
 const join=(a,b)=>(a&240)|(b&15);
 const pattern=v=>v.reduce((code,x)=>2*code+Number(x>0),0);
 // Fixed noise at each site, independent of the order of contacts and
 // the number of draws made in either side of a replay.
 function noise(seed,t,cell,i){
  let n=Math.imul(seed,2654435761)^Math.imul(t,1597334677)^Math.imul(cell+1,3812015801)^Math.imul(i+1,95868977);
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return ((n^(n>>>16))>>>0)/4294967296
 }
 function run(cohort,options={},relations=null){
  const {influence,resonance,bitFlip,mute=null,...opts}={...defaults,...options};
  const inRange=(n,max)=>Number.isFinite(n)&&n>=0&&n<=max;
  if(!inRange(influence,1.5)||!inRange(resonance,1)||!inRange(bitFlip,1)||opts.intervention||
     (mute!==null&&(!Number.isInteger(mute.t)||mute.t<1||!Number.isInteger(mute.id)||mute.id<1)))
   throw new RangeError('Invalid idea settings');
  let applied=false;
  const layer={
   contact(a,t,local){
    const {cell,ring}=a;
    const sources=local.map((m,i)=>m?.idea&&opts.access>0?{
     mark:m.id,code:m.idea.code,fade:2**(-(t-m.t-1)/opts.duration),
     phase:.84+.32*noise(opts.seed,t,cell,i)
    }:null).filter(Boolean);
    function average(v){
     const out=[0,0,0,0],count=[0,0,0,0];
     ring.forEach((p,i)=>{out[p.dir]+=v[i];count[p.dir]++});
     return out.map((x,i)=>x/Math.max(1,count[i]))
    }
    // Two finite modes compete for space independently. A contact only
    // sees signed amplitudes, transient phase and the surrounding field.
    // The observer can also remove the content term on these same inputs.
    let exchange;
    function occupy(base){
     const here=average(base);
     const raw=sources.map(s=>{
      const halves=[0,4].map(j=>axes.reduce((v,i)=>v+sign(s.code,i+j)*here[i],0)/4);
      const overlap=halves[0]+halves[1];
      return halves.map(v=>s.phase*s.fade*Math.exp(resonance*(1.15*overlap+1.65*v)))
     });
     const take=get=>sources.reduce((best,s,i)=>get(i)>get(best)?i:best,0);
     const blind=sources[take(i=>sources[i].phase*sources[i].fade)];
     const strength=influence*opts.access;
     function choose(scores){
      const picks=[0,1].map(k=>take(i=>scores[i][k]));
      const [left,right]=picks.map(i=>sources[i]);
      const code=join(left.code,right.code);
      const drive=axes.map(k=>Math.tanh(strength*(.62*left.fade*sign(code,k)+.38*right.fade*sign(code,k+4))));
      return {code,sources:[left.mark,right.mark],blind:blind.mark,candidates:sources.map(s=>s.mark),scores,drive}
     }
     exchange=relations?.receive(a.id,t,sources,here,raw,choose);
     return exchange?exchange.actual:choose(raw)
    }
    let before,idea,silent=false;
    function project(h,input=idea){
     if(!input||silent||!influence)return h;
     return h.map((v,i)=>{
      const z=input.drive[ring[i].dir];
      return z?(v+z)/(1+v*z):v
     })
    }
    return {
     project,
     receive(h){
      before=h;
      if(sources.length){
       idea=occupy(h);
       if(mute?.t===t&&mute.id===a.id)applied=silent=true
      }
      return project(h)
     },
     review(d,select){
      exchange?.review(d,input=>select(project(before,input)));
      d.idea=idea?{...idea,off:select(before)}:null
     },
     write(m,field,contest){
      // With no donor, only a non-silent internal state can leave a form.
      // A mutation acts on a stored copy, never on the reader's input.
      if(!idea){
       let raw=[...m.ink,...average(field.map((x,i)=>x-.8*contest[i]))];
       // Near-exact cancellation in a newly formed circuit can otherwise
       // amplify opposite floating-point residuals into unrelated symbols.
       if(opts.cosmos&&!opts.cosmos.reference)raw=raw.map(x=>Math.abs(x)<1e-12?0:x);
       m.idea=raw.some(Boolean)?{code:pattern(raw),sources:[],flip:0}:null;
       return
      }
      let flip=0;
      for(let i=0;i<8;i++)if(noise(opts.seed,t,cell,i+5)<bitFlip)flip|=128>>i;
      m.idea={code:idea.code^flip,sources:idea.sources,flip,blind:idea.blind,candidates:idea.candidates}
      exchange?.write(m)
     }
    }
   }
  };
  const w=V.run(cohort,opts,layer);
  if(mute&&!applied)throw new RangeError('No matching reception');
  Object.assign(w.settings,{influence,resonance,bitFlip,mute});
  return w
 }
 // Count *descents*, not coincidences of an eight-bit shape. Even two
 // identical donors start a new line if they supply different halves.
 function inspect(w){
  const lines=[],items=[],byMark=new Map(),lost=new Map(),sizes=new Map();
  const {marks,frames,archive,ancestry}=w,end=frames.length-1;
  let prev=new Set();
  for(const f of frames){
   const ids=new Set(f.agents.map(a=>a.id));
   for(const id of prev)if(!ids.has(id))lost.set(id,f.t);
   prev=ids
  }
  function ancestor(id,reader){
   for(let k=ancestry.get(reader)?.parent;k!=null;k=ancestry.get(k)?.parent)if(k===id)return true;
   return false
  }
  const visibleUntil=new Map();
  for(let t=1;t<=end;t++)for(const id of archive[t])if(id)visibleUntil.set(id,t);
  for(const m of marks){
   const a=m.idea;if(!a)continue;
   const [l,h]=a.sources,split=l!==h,copy=!!l&&!split&&!a.flip;
   const parent=copy?byMark.get(l):null;
   const line=parent?.line||{root:m,death:lost.get(m.author)??null,hosts:new Set(),nodes:[],last:m.t,depth:0,late:0};
   if(!parent)lines.push(line);
   const born=ancestry.get(m.author).born,late=line.death!=null&&line.death<born&&!ancestor(line.root.author,m.author);
   const novel=split&&[l,h].every(id=>marks[id-1].idea.code!==join(marks[l-1].idea.code,marks[h-1].idea.code));
   const x={m,line,parent,depth:parent?parent.depth+1:0,late,born,split,novel,children:[]};
   parent?.children.push(x);line.hosts.add(m.author);line.nodes.push(x);
   if(late)line.late++;
   line.depth=Math.max(line.depth,x.depth);line.last=Math.max(line.last,visibleUntil.get(m.id));
   byMark.set(m.id,x);items.push(x);
   sizes.set(a.code,(sizes.get(a.code)||0)+1)
  }
  lines.sort((a,b)=>b.hosts.size-a.hosts.size||b.depth-a.depth||b.nodes.length-a.nodes.length);
  const copies=items.filter(x=>x.parent);
  const cross=copies.filter(x=>x.parent.m.author!==x.m.author);
  const bridges=copies.filter(x=>x.late);
  const extinct=lines.filter(l=>l.last<end);
  const effects=[],races=[];
  for(const r of w.log){
   const d=r.decision,a=d?.idea;
   if(!a)continue;
   const free=i=>d.options[i].reduce((v,x,k)=>v+Math.min(x,r.available[k]),0);
   const item=byMark.get(d.written);
   const event={r,a,item,delta:free(d.winner)-free(a.off),changed:d.winner!==a.off,
    shifted:marks[a.blind-1].idea.code!==a.code};
   effects.push(event);
   if(a.candidates.some(id=>marks[id-1].idea.code!==marks[a.candidates[0]-1].idea.code))races.push(event)
  }
  const changed=effects.filter(e=>e.changed);
  const costs=changed.filter(e=>e.delta<0);
  const afterCost=costs.filter(e=>e.item?.parent&&e.item.children.some(x=>x.m.author!==e.r.id));
  const eligible=effects.filter(e=>e.r.t<=end-8);
  const probes=[24,72].map(t=>eligible.find(e=>e.r.t>=t&&e.r.t<t+30)).filter(Boolean);
  return {items,lines,byMark,sizes,extinct,copies,cross,bridges,effects,races,changed,costs,afterCost,probes,
   flipped:items.filter(x=>x.m.idea.flip),mixed:items.filter(x=>x.split),novel:items.filter(x=>x.novel),
   shifted:races.filter(e=>e.shifted),tested:GenesisIdeaStudy.survey(w)}
 }
 // Two writing distributions may differ even if the entire population
 // of living hosts follows exactly the same trajectory.
 function diversity(w){
  const counts=new Map();let n=0,pairs=0;
  for(const m of w.marks){
   if(!m.idea||m.t<=w.settings.rounds*2/3)continue;
   const k=m.idea.code,v=counts.get(k)||0;
   pairs+=2*v;n++;counts.set(k,v+1)
  }
  return {n,forms:counts.size,match:n>1?pairs/(n*(n-1)):null}
 }
 function control(cohort,w){
  const opts={...w.settings,influence:0,mute:null};
  const first=run(cohort,opts);
  const second=run(cohort,{...opts,resonance:0});
  const same=first.log.length===second.log.length&&first.log.every((r,i)=>{
   const s=second.log[i];
   return r.id===s.id&&r.t===s.t&&r.live===s.live&&r.birth===s.birth&&
    r.action.every((v,k)=>v===s.action[k])
  });
  return {first:diversity(first),second:diversity(second),same}
 }
 function fork(cohort,w,e,horizon=8){
  if(!e?.r?.decision?.idea||!w.log.includes(e.r)||w.settings.mute||!Number.isInteger(horizon)||horizon<0)
   throw new RangeError('Invalid idea replay');
  const {id,t}=e.r,end=Math.min(w.settings.rounds,t+horizon);
  const alt=run(cohort,{...w.settings,rounds:end,mute:{id,t}});
  const rows=world=>new Map(world.log.filter(x=>x.id===id&&x.t>=t&&x.t<=end).map(r=>[r.t,r]));
  const main=rows(w),other=rows(alt),steps=[];
  const present=(world,k)=>world.frames[k].agents.some(x=>x.id===id);
  const diff=(x,y)=>x&&y?x.some((v,i)=>v!==y[i]):null;
  for(let k=t;k<=end;k++){
   const a=main.get(k),b=other.get(k);
   steps.push({t:k,base:present(w,k),alt:present(alt,k),action:diff(a?.action,b?.action),
    field:diff(a?.decision?.field,b?.decision?.field),
    rule:diff(a?.decision?.nextRule,b?.decision?.nextRule),mesh:diff(a?.decision?.after,b?.decision?.after)})
  }
  return {steps,other:other.get(t)}
 }
 globalThis.GenesisIdea={defaults,run,inspect,diversity,control,fork}
})();
