(function(){
 'use strict';
 const {width:W,height:H}=GenesisSelection,N=W*H;
 const field=()=>new Float64Array(N);
 const defaults={seed:40,stock:72,mutation:12,radiance:3/8,rounds:120,halfLife:24,haze:8};
 // Pore space and optical depth are dimensionless traces, not a second
 // material pool. The terrain never receives a family score or a biome.
 function bed({halfLife,haze,erase,omit,remember}){
  let dust=field();
  const pore=field(),loft=field(),light=field().fill(1),release=field(),retention=field();
  const imprints=[],fade=Math.pow(.5,1/halfLife);
  let supply=new Int32Array(N);
  return {
   imprints,pore,light,release,retention,
   advance(t,links){
    if(t===erase){dust.fill(0);pore.fill(0);loft.fill(0)}
    const air=field();
    let mean=0;
    for(let i=0;i<N;i++){
     dust[i]=dust[i]*.83+loft[i]*.25;loft[i]*=.75;mean+=dust[i]/N
    }
    for(let i=0;i<N;i++){
     const [a,b,c,d]=links[i];
     air[i]=mean*.6+dust[i]*.2+(dust[a]+dust[b]+dust[c]+dust[d])*.05;
     // A deliberately steep, continuous optical response. No date, species,
     // population count or extinction criterion is consulted by the weather.
     light[i]=1/(1+(air[i]*haze/4)**8);
     pore[i]*=fade;
     const saturation=pore[i]/(1+pore[i]);
     release[i]=.25+.55*saturation;
     retention[i]=1+3*saturation
    }
    dust=air
   },
   supply(land){supply=land.slice()},
   disturb(cell,n,made){if(remember)loft[cell]+=(n/4+made)/32},
   imprint(a,t,n){
    if(!n||!remember||omit===a.id)return;
    pore[a.cell]+=n/32;
    imprints.push({t,id:a.id,cell:a.cell,family:a.family,weight:n/32})
   },
   log(f){
    f.pore=pore.slice();f.dust=dust.slice();f.transmission=light.slice();f.loft=loft.slice();
    f.supply=f.t?supply:f.land.slice()
   }
  }
 }
 function run(cohort,options={}){
  const opts={...defaults,remember:true,erase:null,omit:null,...options};
  const {halfLife,haze,erase,omit,remember,rounds}=opts;
  if(!Number.isFinite(halfLife)||halfLife<1||halfLife>180||
   !Number.isFinite(haze)||haze<0||haze>8||typeof remember!=='boolean'||
   (erase!==null&&(!Number.isInteger(erase)||erase<1||erase>rounds))||
   (omit!==null&&(!Number.isInteger(omit)||omit<1)))throw new RangeError('Invalid landscape');
  const terrain=bed(opts);
  const trial=GenesisEcosystem.run(cohort,{...opts,terrain});
  trial.imprints=terrain.imprints;
  return trial
 }
 const directions=Array.from({length:N},(_,i)=>{
  const x=i%W;
  return [i-x+(x+1)%W,(i+W)%N,i-x+(x+W-1)%W,(i+N-W)%N]
 });
 function components(mask){
  const seen=new Uint8Array(N),sets=[];
  for(let i=0;i<N;i++){
   if(!mask[i]||seen[i])continue;
   const group=[i];seen[i]=1;
   for(const v of group)for(const k of directions[v])if(mask[k]&&!seen[k]){
    group.push(k);seen[k]=1
   }
   sets.push(group)
  }
  return sets
 }
 const span=12;
 const counter=()=>Array.from({length:4},()=>({visits:0,births:0,expected:0}));
 function survey(trial){
  const {frames}=trial,areas=[],niches=Array.from({length:4},counter),availability=[0,0,0,0];
  const cover=field(),supply=field(),born=field(),history=[];
  for(const f of frames){
   const zones=new Uint8Array(N);
   const row={zones,forest:0,desert:0,oasis:0,patches:[]};
   areas.push(row);
   if(!f.t)continue;
   const before=frames[f.t-1],previous=new Map(before.agents.map(a=>[a.id,a]));
   const parents=new Set(f.agents.filter(a=>!previous.has(a.id)).map(a=>a.parent));
   const local=i=>(f.transmission[i]<.6?2:0)+(f.supply[i]>=32?1:0);
   const mix=[0,0,0,0];
   for(let i=0;i<N;i++){
    mix[local(i)]++;availability[local(i)]++;supply[i]+=f.supply[i]
   }
   for(let k=0;k<4;k++)for(let j=0;j<4;j++)niches[k][j].expected+=mix[j]*before.counts[k]/N;
   const breeders=[];
   for(const a of before.agents){
    const slot=niches[a.family][local(a.cell)];
    slot.visits++;
    if(parents.has(a.id)){
     breeders.push(a.cell);born[a.cell]++;slot.births++
    }
   }
   for(const a of f.agents)cover[a.cell]++;
   history.push({f,breeders});
   if(history.length>span){
    const old=history.shift();
    for(const a of old.f.agents)cover[a.cell]--;
    for(const i of old.breeders)born[i]--;
    for(let i=0;i<N;i++)supply[i]-=old.f.supply[i]
   }
   if(history.length<span)continue;
   function mark(kind,code,group){
    for(const i of group)zones[i]=code;
    row[kind]+=group.length;row.patches.push({kind,cells:group})
   }
   for(const group of components(cover.map((n,i)=>n<=1&&supply[i]<24*span))){
    if(group.length>=6)mark('desert',2,group)
   }
   for(const group of components(cover.map(n=>n>=span/2))){
    if(!group.some(i=>born[i]))continue;
    if(group.length>=6){mark('forest',1,group);continue}
    if(group.length>4)continue;
    const rim=new Set();
    for(const i of group){
     const [right,down,left,up]=directions[i];
     for(const j of [right,down,left,up,directions[up][0],directions[up][2],directions[down][0],directions[down][2]])
      if(!group.includes(j))rim.add(j)
    }
    const dry=[...rim].filter(i=>cover[i]<=2&&supply[i]<32*span).length;
    if(dry*2>=rim.size&&group.some(i=>supply[i]>=32*span)){
     mark('oasis',3,group);row.patches.at(-1).dry=dry;row.patches.at(-1).border=rim.size
    }
   }
  }
  return {areas,niches,availability}
 }
 // Compare only through the first demographic divergence. Later numeric
 // IDs can be assigned to different births after the trajectories split.
 function witness(main,branch){
  const states=(frame,prev)=>{
   const ids=new Set(prev.agents.map(a=>a.id)),live=new Set(),parents=new Set();
   for(const a of frame.agents){
    if(ids.has(a.id))live.add(a.id);else parents.add(a.parent)
   }
   return id=>!live.has(id)?0:parents.has(id)?2:1
  };
  const pressure=(trial,t,id)=>{
   for(const e of trial.observations)if(e.t===t){
    if(e.a.id===id)return e.a.actual.pressure;
    if(e.b.id===id)return e.b.actual.pressure
   }
   return 0
  };
  const born=new Map();
  for(let t=1;t<main.frames.length;t++){
   const prev=main.frames[t-1],a=main.frames[t],b=branch.frames[t];
   const one=states(a,prev),two=states(b,prev);
   for(const p of prev.agents){
    if(!born.has(p.id))born.set(p.id,t-1);
    if(one(p.id)!==two(p.id))return {t,id:p.id,cell:p.cell,born:born.get(p.id),
     actual:one(p.id),other:two(p.id),pressure:pressure(main,t,p.id),contrast:pressure(branch,t,p.id)}
   }
  }
  return null
 }
 function analyze(trial){
  const regions=survey(trial),events=GenesisHabitatEvents.scan(trial);
  // First simultaneous observation, otherwise the most habitat types
  // observed in a single frame. This only sets the initial viewing time.
  let best=-1,focus=0;
  for(const [t,a] of regions.areas.entries()){
   const types=Number(a.forest>0)+Number(a.desert>0)+Number(a.oasis>0);
   if(types>best){focus=t;best=types}
  }
  return {...regions,...events,focus:best?focus:trial.frames.length-1}
 }
 globalThis.GenesisHabitat={run,defaults,analyze,witness,span}
})();
