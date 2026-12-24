(function(){
 'use strict';
 const {width:W,height:H}=GenesisSelection,N=W*H;
 const {reach,deposit}=GenesisLoop;
 const four=()=>[0,0,0,0],sum=a=>a.reduce((x,y)=>x+y,0);
 const neighbors=Array.from({length:N},(_,i)=>{
  const x=i%W;
  return [i-x+(x+1)%W,(i+W)%N,i-x+(x+W-1)%W,(i+N-W)%N]
 });
 // Each event uses its own deterministic draw. Disabling an environmental
 // channel never shifts the random sequence at an unrelated cell.
 function draw(seed,t,i,k){
  let v=seed^Math.imul(0x9e3779b1,t)^Math.imul(0x27d4eb2d,i+1)^Math.imul(0x85ebca6b,k+1);
  v=Math.imul(v^v>>>16,0x7feb352d);v=Math.imul(v^v>>>15,0x846ca68b);
  return (v^v>>>16)>>>0
 }
 // Each round is one local sweep. The earlier experiment timed every
 // microbeat separately. Here all sites settle their exchanges together.
 function read(a,t,ambient,seed,radiance,transmission=1){
  const requests=[],echo=[],light=four();
  let wave=1,clock=draw(seed,t,a.cell,0)%2,charge=0,incident=0;
  for(const [k,s] of a.ring.entries()){
   if(s.port===0)wave=reach;
   if(!wave)return null;
   wave--;echo.push(s.port===0?0:null);
   const duration=s.dir===a.ring.at(k-1).dir?1:8;
   for(let j=0;j<duration;j++){
    clock++;
    if(s.port===-1&&clock%2===0)requests.push({k,dir:s.dir});
    if(s.port===1&&ambient&&clock%ambient===0&&
       Math.round(++incident*transmission)>charge){
     echo[k]=2;
     charge++;
     if(Math.floor(charge*radiance)>Math.floor((charge-1)*radiance))light[s.dir]++
    }
   }
  }
  return {a,n:a.ring.length,echo,requests,light,charge,kept:charge-sum(light),
   gathered:0,imports:[],harvest:four(),loads:four(),incoming:four(),channels:[null,null,null,null],site:-1}
 }
 function makeChild(s,id,seed,t,mutation){
  const {a,echo}=s,ring=[];
  let front={x:0,y:0,dir:a.ring.at(-1).dir},edits=0;
  for(const [i,v] of a.ring.entries()){
   const turn=(v.dir-a.ring.at(i-1).dir+5)%4-1;
   let signal=echo[i];
   if(draw(seed,t,a.cell,500+i)%1000<mutation){
    signal=((signal??3)+1+draw(seed,t,a.cell,800+i)%3)%4;
    if(signal===3)signal=null;
    edits++
   }
   const step=deposit(front,{turn,echo:signal},i);
   ring.push(step.part);front=step.front
  }
  return {id,cell:s.site,family:a.family,root:a.root,ring,g:a.g+1,parent:a.id,edits}
 }
 function weather(land,silt,t,seed,terrain){
  const change=new Int32Array(N);
  for(let i=0;i<N;i++){
   const to=neighbors[i][draw(seed,t,i,1)%4];
   const release=Math.ceil(silt[i]*(terrain?terrain.release[i]:.25));
   land[i]+=release;silt[i]-=release;
   const rate=terrain?terrain.retention[to]/terrain.retention[i]:1;
   const flow=Math.min(land[i],Math.floor(land[i]*rate/5));
   change[i]-=flow;change[to]+=flow
  }
  for(let i=0;i<N;i++)land[i]+=change[i]
 }
 // A second phase settles pressure on each patch. All grains on the
 // surface have the same binding rule, regardless of source or ancestry.
 function outcome(s,hardness,omit=-1){
  const net=a=>sum(a)-(omit<0?0:a[omit]);
  const pressure=net(s.loads),light=net(s.incoming),intake=net(s.harvest);
  const broken=pressure>=hardness;
  const out=Math.min(pressure,broken?s.n:s.gathered);
  const mass=s.gathered+intake-(broken?0:out),power=s.kept+light;
  const live=!broken&&Math.min(mass,power)>=Math.ceil(s.n/4);
  const birth=live&&s.site>=0&&mass>=s.n&&power>=s.n;
  return {pressure,light,intake,out,mass,power,live,birth,broken}
 }
 function run(cohort,{seed=37,stock=40,ambient=2,hardness=10,mutation=12,rounds=72,mode='open',record=true,radiance=3/8,remove=null,terrain=null,coupling=null,cosmos=null}={}){
  const valid=(n,l,h)=>Number.isInteger(n)&&n>=l&&n<=h;
  const projected=cosmos&&!cosmos.reference;
  if((projected?cohort.length>4||!terrain||typeof cosmos.advance!=='function'||
      cohort.some(o=>!valid(o.cell,0,N-1))||new Set(cohort.map(o=>o.cell)).size!==cohort.length
     :cohort.length!==4)||cohort.some(o=>!o.ring.length)||!valid(seed,1,0xffffffff)||
   !valid(stock,0,96)||!valid(ambient,0,4)||!valid(hardness,1,80)||!valid(rounds,1,180)||
   !Number.isFinite(radiance)||radiance<0||radiance>1||
   (remove!==null&&(!valid(remove.t,1,rounds)||!valid(remove.id,1,Number.MAX_SAFE_INTEGER)))||
   !valid(mutation,0,1000)||!['open','dark','rigid','sealed'].includes(mode))throw new RangeError('Invalid habitat');
  const radiate=mode==='open'||mode==='rigid',pull=mode==='open'||mode==='dark';
  const initial=projected?cohort.map(({cell},family)=>({cell,family,root:family})):
   GenesisSelection.run(cohort,{seed,rounds:0}).frames[0].agents;
  let next=0;
  let agents=initial.map(a=>({id:++next,cell:a.cell,family:a.family,root:a.root,
   g:0,ring:cohort[a.family].ring,parent:null,edits:0}));
  if(coupling?.register)for(const a of agents)coupling.register(a,0);
  const land=new Int32Array(N).fill(stock),silt=new Int32Array(N),total=stock*N+sum(agents.map(a=>a.ring.length));
  const births=four(),deaths=four(),frames=[],observations=[];
  let power=0,dissipated=0,used=0,removed=false;
  function snap(t,flux){
   if(!record)return;
   const counts=four();
   const view=agents.map(({ring,...a})=>{counts[a.family]++;return a});
   frames.push({t,agents:view,counts,births:births.slice(),deaths:deaths.slice(),power,dissipated,used,
    land:land.slice(),silt:silt.slice(),free:sum(land),buried:sum(silt),bound:sum(agents.map(a=>a.ring.length)),...flux})
   if(terrain)terrain.log(frames.at(-1))
  }
  snap(0,{light:0,loose:0,shell:0,breaks:0});
  for(let t=1;t<=rounds;t++){
   // The full intervention returns the removed wire to local sediment
   // before diffusion. All subsequent competition and births run anew.
   if(remove?.t===t){
    const i=agents.findIndex(a=>a.id===remove.id);
    if(i<0)throw new RangeError('Absent circuit');
    retire(agents.splice(i,1)[0]);removed=true
   }
   if(terrain)terrain.advance(t,neighbors);
   cosmos?.advance(t,terrain);
   weather(land,silt,t,seed,terrain);
   if(terrain)terrain.supply(land);
   if(coupling)coupling.begin(terrain,t);
   const cells=Array(N).fill(null),sites=[],occupied=new Set(agents.map(a=>a.cell)),fresh=[];
   const flux={light:0,loose:0,shell:0,breaks:0};
   function retire(a,detached=0){
    deaths[a.family]++;silt[a.cell]+=a.ring.length;
    if(terrain)terrain.imprint(a,t,a.ring.length-detached)
   }
   // All occupants first draw from their own patch. Positions for possible
   // new circuits are reserved before outcomes, identical in local replays.
   for(const a of agents){
    const s=read(a,t,ambient,seed,radiance,terrain?.light[a.cell]);
    if(!s){retire(a);continue}
    sites.push(s);cells[a.cell]=s;power+=s.charge;
    const count=Math.min(land[a.cell],s.requests.length);
    for(let j=0;j<count;j++)s.echo[s.requests[j].k]=1;
    land[a.cell]-=count;s.gathered=count;
    s.imports=s.requests.slice(count);
   }
   sites.sort((a,b)=>draw(seed,t,a.a.cell,2)-draw(seed,t,b.a.cell,2));
   const reserved=new Set(occupied);
   for(const s of sites){
    const i=s.a.cell,links=neighbors[i],first=draw(seed,t,i,3)%4;
    for(let k=0;k<4;k++){
     const site=links[(first+k)%4];
     if(!reserved.has(site)){s.site=site;reserved.add(site);break}
    }
    for(let d=0;d<4;d++){
     const r=cells[links[d]];
     if(!r||!radiate)dissipated+=s.light[d];
     if(!r)continue;
     s.channels[d]=r;
     if(radiate)r.incoming[(d+2)%4]=s.light[d]
    }
    if(coupling&&s.imports.length){
     coupling.orient(s,links,t);
     coupling.observe(s,links,land)
    }
    for(const req of s.imports){
     const j=links[req.dir],r=cells[j];
     if(land[j]){land[j]--;s.gathered++;s.echo[req.k]=1;req.paid=true}
     else if(pull&&r)r.loads[(req.dir+2)%4]++
    }
   }
   // A pressure pulse can free only grains present before this phase.
   // A fractured wire releases bonded grains, unused material settles locally.
   for(const s of sites){
    const p=sum(s.loads),broken=p>=hardness;
    let available=broken?s.n:s.gathered;
    if(broken)flux.breaks++;
    for(let k=0;k<4;k++){
     const d=(draw(seed,t,s.a.cell,4)+k)%4,amount=Math.min(s.loads[d],available);
     if(!amount)continue;
     available-=amount;
     const r=s.channels[d],side=(d+2)%4;
     r.harvest[side]=amount;
     flux[broken?'shell':'loose']+=amount;
     let left=amount;
     for(const req of r.imports)if(!req.paid&&req.dir===side&&left){
      r.echo[req.k]=1;left--
     }
    }
   }
   for(const s of sites){
    const o=s.result=outcome(s,hardness),a=s.a;
    flux.light+=o.light;
    if(o.birth){
     const child=makeChild(s,++next,seed,t,mutation);
     coupling?.register?.(child,t);
     fresh.push(child);births[a.family]++;used+=s.n
    }
    dissipated+=o.power-(o.birth?s.n:0);
    if(terrain)terrain.disturb(a.cell,s.gathered+o.intake,o.birth?s.n:0);
    if(coupling)coupling.settle(s,o);
    if(o.live)fresh.push(a);else retire(a,o.broken?o.out:0);
    silt[a.cell]+=o.mass-(o.birth?s.n:0)-(o.broken?o.out:0)
   }
   for(const s of sites)for(let d=0;d<2;d++){
    const r=s.channels[d];if(!r)continue;
    const b=d+2;
    if(!s.loads[d]&&!r.loads[b]&&!s.incoming[d]&&!r.incoming[b])continue;
    const inspect=(v,k)=>({id:v.a.id,parent:v.a.parent,root:v.a.root,family:v.a.family,cell:v.a.cell,g:v.a.g,n:v.n,
     taken:v.harvest[k],heat:v.incoming[k],impact:v.loads[k],actual:v.result,cut:outcome(v,hardness,k)});
    observations.push({t,a:inspect(s,d),b:inspect(r,b)})
   }
   agents=fresh;snap(t,flux)
  }
  return {total,frames,observations,births,deaths,removed}
 }
 // Post-hoc only. An omitted edge suppresses the two directed transfers
 // and their loads, while keeping the other contacts and site reservations.
 function classify(observations){
  const predation=[],parasitism=[],cooperation=[],symbiosis=[];
  const drains=new Map(),pairs=new Map();
  const pairKey=(a,b)=>a<b?a+'-'+b:b+'-'+a;
  const both=s=>s.actual.birth&&!s.cut.birth&&s.actual.power-s.heat<s.n;
  for(const p of observations){
   if(both(p.a)&&both(p.b)){
    const key=pairKey(p.a.id,p.b.id);
    if(!pairs.has(key))pairs.set(key,[]);
    pairs.get(key).push(p);cooperation.push(p)
   }
   for(const [a,b] of [[p.a,p.b],[p.b,p.a]]){
    // Demand an actual birth needing this specific material transfer.
    if(!a.actual.birth||a.cut.birth||!a.taken||a.actual.mass-a.taken>=a.n)continue;
    const e={t:p.t,a,b};
    if(b.actual.broken&&b.cut.live&&b.impact>0)predation.push(e);
    if(b.actual.live&&!b.actual.birth&&b.cut.birth&&b.actual.mass<b.n&&b.actual.mass+a.taken>=b.n){
     const key=a.id+'-'+b.id;
     if(!drains.has(key))drains.set(key,[]);
     drains.get(key).push(e)
    }
   }
  }
  // A single costly extraction is insufficient. Use the same two individual
  // IDs rather than merging unrelated neighbours of the same colour.
  for(const list of drains.values())if(list.length>=2){
   parasitism.push({...list.at(-1),events:list})
  }
  // Require repeated reciprocal dependence of unrelated neighbours, and
  // also reciprocal dependence between one direct child of each partner.
  for(const child of cooperation){
   const {a,b}=child;
   if(a.family===b.family||!a.parent||!b.parent)continue;
   const parents=pairs.get(pairKey(a.parent,b.parent))?.filter(p=>p.t<child.t);
   if(parents?.length>=2)symbiosis.push({...child,events:parents.concat(child)})
  }
  return {predation,parasitism,cooperation,symbiosis}
 }
 globalThis.GenesisEcosystem={run,classify,neighbors:cell=>neighbors[cell].slice()}
})();
