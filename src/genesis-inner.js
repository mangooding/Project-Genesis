(function(){
 'use strict';
 const age=12,horizon=4;
 const zero=()=>[0,0,0,0],sum=a=>a.reduce((x,y)=>x+y,0);
 const defaults={seed:37,stock:48,haze:2,decay:.98,twist:.65};

 // This is a mechanical degree of freedom on a particular inherited ring.
 // Its intensity is not transferable material or harvestable energy.
 function field(ring,{decay=defaults.decay,twist=defaults.twist,bridges=null}={},initial=null){
  const n=ring.length,count=zero();
  if(n<2||!Number.isFinite(decay)||decay<0||decay>1||
   !Number.isFinite(twist)||twist<0||twist>2)throw new RangeError('Invalid resonator');
  const angles=ring.map((p,i)=>{
   if(p.port===-1)count[p.dir]++;
   const turn=(p.dir-ring.at(i-1).dir+5)%4-1;
   return .16*turn+.09*(p.port||0)
  });
  // A fork shares only the read-only starting amplitudes. Each tick
  // allocates its own outgoing waves before advancing either reference.
  let a=initial?.a??new Float64Array(n),b=initial?.b??new Float64Array(n);
  if(a.length!==n||b.length!==n)throw new RangeError('Mismatched wave state');
  return function tick(flow=null){
   const next=new Float64Array(n),back=new Float64Array(n);
   // A passing grain displaces its port. Neither an action label nor the
   // identity of the source travels with the displacement.
   for(let i=0;i<n;i++){
    const p=ring[i],d=p.dir;
    const push=flow&&p.port===-1?Math.sqrt(flow[d]/(2*count[d])):0;
    const u=a[i]+push,v=b[i]+push,intensity=u*u+v*v;
    const theta=angles[i]+twist*intensity/(1+intensity);
    const c=Math.cos(theta),s=Math.sin(theta);
    // Orthogonal scattering, uniform attenuation and opposite translations.
    // With no drive, total squared amplitude is multiplied by decay².
    next[(i+1)%n]=(u*c-v*s)*decay;
    back[(i+n-1)%n]=(u*s+v*c)*decay
   }
   if(bridges)bridges.mix(next,back);
   a=next;b=back;
   const power=zero(),cells=new Float64Array(n);
   for(let i=0;i<n;i++){
    cells[i]=a[i]*a[i]+b[i]*b[i];
    power[ring[i].dir]+=cells[i]
   }
   return {a,b,power,cells,total:sum(power)}
  }
 }
 // The oscillator has no access to the world clock, held-out contacts,
 // inventory, or result of comparing its output with the historical record.
 function isolate(ring,past,settings={}){
  const tick=field(ring,settings),awake=past.map(f=>tick(f)),dream=[];
  for(let k=0;k<ring.length*2;k++)dream.push(tick());
  return {awake,dream}
 }

 function collect(cohort,opts={}){
  const {seed,stock,haze}={...defaults,...opts};
  const trial=GenesisSense.run(cohort,{seed,stock,haze,recordRing:true,recordFree:!!opts.recordFree});
  const born=new Map(),contacts=new Map(),lives=[];
  for(const r of trial.log){
   if(!contacts.has(r.id))contacts.set(r.id,new Map());
   contacts.get(r.id).set(r.t,r)
  }
  for(const f of trial.frames)for(const p of f.agents){
   const {id,cell,family}=p;
   if(!born.has(id))born.set(id,f.t);
   const t=f.t,rows=contacts.get(id);
   if(t-born.get(id)!==age||!rows)continue;
   const flow=i=>rows.get(i)?.flow.slice()||zero();
   const past=Array.from({length:age},(_,k)=>flow(t-age+k+1));
   // One sample per individual at a fixed age. No condition on its future.
   if(past.slice(-6).some(v=>!sum(v)))continue;
   const future=Array.from({length:horizon},(_,k)=>flow(t+k+1));
   lives.push({id,cell,family,t,born:t-age,ring:rows.get(t).ring,past,
    future:future.every(f=>sum(f))?future:[],next:rows.get(t+1)||null})
  }
  return {trial,lives}
 }

 function inspect(life,settings={}){
  const {ring,past,future}=life;
  const {awake,dream}=isolate(ring,past,settings);
  const {replay,forecast,novelty}=GenesisInnerStudy;
  const outputs=dream.map(f=>f.power);
  return {life,awake,dream,replay:replay(past,outputs),
   forecast:forecast(past,outputs,future),novelty:novelty(past,outputs)}
 }
 function survey(world,settings={}){
  const results=world.lives.map(life=>inspect(life,settings));
  const tests=results.filter(r=>r.forecast),valid=results.filter(r=>r.replay);
  const avg=key=>tests.length?sum(tests.map(r=>r.forecast[key]))/tests.length:null;
  return {results,compared:valid.length,hits:valid.filter(r=>r.replay.hit).length,
   n:tests.length,wins:tests.filter(r=>r.forecast.win).length,
   loss:avg('loss'),mean:avg('mean'),hold:avg('hold')}
 }

 // Separate odd/even contacts without shifting their timestamps. Sum
 // amplitudes before squaring so ordinary linear interference cancels.
 function controls(result,settings={}){
  const {life:{ring,past},dream}=result;
  const odd=isolate(ring,past.map((v,i)=>i%2?zero():v),settings).dream;
  const even=isolate(ring,past.map((v,i)=>i%2?v:zero()),settings).dream;
  const copy=isolate(ring,past.map(v=>v.slice()),settings).dream;
  const reverse=isolate(ring,past.slice().reverse(),settings).dream;
  return dream.map((f,k)=>{
   let residual=0,twin=0,order=0,norm=0;
   for(const key of ['a','b'])for(let i=0;i<ring.length;i++){
    const x=f[key][i],y=odd[k][key][i]+even[k][key][i];
    residual+=(x-y)**2;norm+=x*x+y*y;
    twin+=(x-copy[k][key][i])**2;order+=(x-reverse[k][key][i])**2
   }
   return {residual:norm?Math.sqrt(residual/norm):0,twin:Math.sqrt(twin),order:Math.sqrt(order)}
  })
 }

 // One pulse on the very next real contact, with no subsidy of material.
 // Later agents are not matched by number once the two histories diverge.
 function wake(cohort,world,result,index){
  const {life,dream}=result,{trial}=world;
  if(!Number.isInteger(index)||index<0||index>=dream.length)throw new RangeError('Invalid isolated beat');
  if(!life.next)return null;
  const {id,t,action}=life.next;
  const alt=GenesisSense.run(cohort,{...trial.settings,recordRing:false,wake:{id,t,power:dream[index].power}});
  const row=alt.log.find(r=>r.id===id&&r.t===t);
  const moved=sum(row.action.map((v,d)=>Math.abs(v-action[d])))/2;
  const end=Math.min(t+12,trial.settings.rounds),a=trial.frames[end],b=alt.frames[end];
  let altered=0;
  for(let j=0;j<a.land.length;j++)if(a.land[j]!==b.land[j]||a.silt[j]!==b.silt[j])altered++;
  return {t,end,moved,altered,before:life.next,after:row,base:a.agents.length,branch:b.agents.length}
 }
 globalThis.GenesisInner={age,horizon,defaults,field,isolate,collect,inspect,survey,controls,wake}
})();
