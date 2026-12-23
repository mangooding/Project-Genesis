(function(){
 'use strict';
 const W=16,H=12,N=W*H,beats=32;
 const {seed:trace,reach,deposit}=GenesisLoop;
 const zeros=()=>[0,0,0,0],sum=a=>a.reduce((v,n)=>v+n,0);
 const nearby=Array.from({length:N},(_,i)=>{
  const x=i%W;
  return [i-x+(x+1)%W,(i+W)%N,i-x+(x+W-1)%W,(i+N-W)%N]
 });
 function quadrant(i){return +(i%W>=W/2)+2*(i>=N/2)}
 const islands=nearby.map((_,i)=>{
  const x=i%(W/2),y=Math.floor(i/W)%(H/2);
  return [i+(x+1<W/2?1:1-W/2),i+W*(y+1<H/2?1:1-H/2),
   i+(x?-1:W/2-1),i+W*(y?-1:H/2-1)]
 });
 // The founding cohort is always the previous experiment's reference world,
 // even when entered from a world with different laws.
 function origins(history){
  if(!history){
   const world=GenesisModel.create({seed:37}),frames=[world.snapshot()];
   while(frames.length<=24)frames.push(world.advance());
   history=GenesisTrace.scan(frames).history[24]
  }
  return history.filter(n=>n.live).map((n,i)=>{
   const edges=GenesisRelay.emit(GenesisRelay.source(n,true));
   return {region:i+1,area:n.area,ring:trace(edges)}
  }).filter(v=>v.ring.length&&GenesisLoop.run(v.ring,{record:false}).completed===8)
 }
 function stream(seed){
  let state=seed>>>0;
  return n=>{
   state=(state+0x6d2b79f5)>>>0;
   let x=Math.imul(state^state>>>15,state|1);
   x^=x+Math.imul(x^x>>>7,x|61);
   return Math.floor(((x^x>>>14)>>>0)/4294967296*n)
  }
 }
 function shuffle(a,rnd){
  for(let i=a.length-1;i>0;i--){const j=rnd(i+1),p=a[i];a[i]=a[j];a[j]=p}
 }
 function run(cohort,{seed=37,stock=40,period=2,mutation=12,rounds=96,mode='shared',record=true}={}){
  const ok=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
  if(cohort.length!==4||cohort.some(o=>!o.ring.length)||!ok(seed,0xffffffff)||
   !ok(rounds,512)||!ok(stock,256)||stock%4||!ok(period,8)||!ok(mutation,1000)||
   !['shared','split','instant'].includes(mode))throw new RangeError('Invalid ecology settings');
  const split=mode==='split',links=split?islands:nearby;
  const land=new Int32Array(N).fill(stock),sediment=new Int32Array(N);
  const mix=stream(seed),drift=stream(seed^0x6e2ac741),noise=stream(seed^0x124af085);
  const order=Array.from({length:N},(_,i)=>i);
  shuffle(order,mix);
  // Four independent 8 x 6 tori, same density and total amount of material.
  if(split)order.splice(0,N,...zeros().flatMap((_,k)=>order.filter(i=>quadrant(i)===k).slice(0,4)));
  const frames=[],births=zeros(),deaths=zeros(),reasons={wave:0,matter:0,energy:0};
  let agents=[],energy=0,spent=0,mutations=0,passed=0,clock=0;
  function create(ring,cell,root,g,edits=[]){
   return {ring,cell,root,g,edits,
    head:0,wait:0,wave:1,held:0,charge:0,echoes:[],age:0}
  }
  for(let id=0;id<16;id++)agents.push(create(cohort[Math.floor(id/4)].ring,order[id],id,0));
  const total=N*stock+sum(agents.map(a=>a.ring.length));
  const family=a=>Math.floor(a.root/4);
  function snap(t){
   if(!record)return;
   const counts=zeros();
   let held=0,bound=0,charge=0;
   const view=agents.map(a=>{
    counts[family(a)]++;held+=a.held;bound+=a.ring.length;charge+=a.charge;
    return {cell:a.cell,family:family(a),g:a.g,age:a.age,root:a.root,edits:a.edits.length}
   });
   frames.push({t,counts,births:births.slice(),deaths:deaths.slice(),reasons:{...reasons},
    free:sum(land),held,bound,buried:sum(sediment),energy,spent,charge,mutations,passed,
    land:land.slice(),sediment:sediment.slice(),agents:view})
  }
  // Local debris becomes available again gradually. Diffusion moves free
  // grains without creating any.
  function weather(){
   const delta=new Int32Array(land.length);
   for(let i=0;i<N;i++){
    const to=links[i][drift(4)];
    const released=Math.ceil(sediment[i]/8);
    sediment[i]-=released;land[i]+=released;
    const flow=Math.floor(land[i]/5);
    delta[i]-=flow;delta[to]+=flow
   }
   for(let i=0;i<land.length;i++)land[i]+=delta[i]
  }
  function dissolve(a,cause){
   const i=a.cell;
   (mode==='instant'?land:sediment)[i]+=a.held+a.ring.length;
   spent+=a.charge;deaths[family(a)]++;
   if(cause)reasons[cause]++
  }
  // The steering channel is unchanged. A perturbed echo may connect a
  // different port or none at all. New connections must work to be passed on.
  function bud(a){
   const edits=[],ring=[];
   let front={x:0,y:0,dir:a.ring.at(-1).dir};
   for(let i=0;i<a.ring.length;i++){
    const turn=(a.ring[i].dir-a.ring.at(i-1).dir+5)%4-1;
    let echo=a.echoes[i];
    if(noise(1000)<mutation){
     echo=((echo??3)+1+noise(3))%4;
     if(echo===3)echo=null;
     edits.push(i);mutations++
    }
    const part=deposit(front,{turn,echo},i);
    ring.push(part.part);front=part.front
   }
   for(const k of a.edits){
    if(!k.sent&&!edits.includes(k.i)&&ring[k.i].port===a.ring[k.i].port){
     k.sent=true;passed++
    }
   }
   const cell=links[a.cell][mix(4)];
   return create(ring,cell,a.root,a.g+1,edits.map(i=>({i,sent:false})))
  }
  // Process a single microbeat. No score, lineage rank, population target
  // or prescribed lifetime enters the local resource and propagation rules.
  function tick(a,newborn){
   const i=a.head,v=a.ring[i];
   if(!a.wait){
    if(v.port===0)a.wave=reach;
    if(!a.wave){dissolve(a,'wave');return false}
    a.wave--;a.wait=v.dir===a.ring.at(i-1).dir?1:8;
    a.echoes[i]=v.port===0?0:null
   }
   a.age++;
   if(v.port===-1&&!(clock%2)){
    const local=a.cell,other=links[local][v.dir];
    const src=land[local]?local:other;
    if(land[src]){land[src]--;a.held++;a.echoes[i]=1}
   }
   if(v.port===1&&period&&clock%period===0){energy++;a.charge++;a.echoes[i]=2}
   if(--a.wait||++a.head<a.ring.length)return true;
   const n=a.ring.length;
   if(a.held<n||a.charge<n){dissolve(a,a.held<n?'matter':'energy');return false}
   newborn.push(bud(a));births[family(a)]++;
   a.held-=n;a.charge-=n;spent+=n;
   // A residual charge can send another pulse around the existing ring.
   // A new ring has no stock, and the old ring never banks the surplus.
   if(!a.charge){dissolve(a);return false}
   spent+=a.charge;land[a.cell]+=a.held;
   a.held=0;a.charge=0;a.wave=1;a.head=0;
   return true
  }
  snap(0);
  for(let t=1;t<=rounds;t++){
   weather();
   for(let h=0;h<beats&&agents.length;h++){
    clock++;
    const newborn=[];
    if(!(clock%2))shuffle(agents,mix);
    let alive=0;
    for(const a of agents)if(tick(a,newborn))agents[alive++]=a;
    agents.length=alive;agents.push(...newborn)
   }
   snap(t)
  }
  const families=Array(16).fill(0);
  for(const a of agents)families[a.root]++;
  return {frames,families,total}
 }
 globalThis.GenesisSelection={origins,run,width:W,height:H,beats}
})();
