(function(){
 'use strict';
 const defaults={seed:37,stock:48,haze:2,delay:4,copy:1,twist:.65,decay:.98};
 const sum=a=>a.reduce((x,y)=>x+y,0);
 const sign=n=>Math.abs(n)<1e-9?0:Math.sign(n);
 const equal=(a,b)=>a.every((n,d)=>n===b[d]);
 const free=(request,available)=>request.map((n,d)=>Math.min(n,available[d]));
 function pairs(raw,action){
  const choices=[];
  for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){
   if(raw[i]&&raw[j]&&action[i]!==action[j])choices.push([i,j])
  }
  return choices.sort(([i,j],[u,v])=>Math.abs(action[u]-action[v])-Math.abs(action[i]-action[j]))
 }
 // This phase receives a ring, history and candidate pulses only.
 // Neither a resource oracle nor reward or outcome labels enter the ring.
 function drive(ring,past,action,settings={}){
  const opts={...defaults,...settings};
  const {copy,delay}=opts;
  if(!Number.isFinite(copy)||copy<0||copy>2||!Number.isInteger(delay)||delay<1||delay>32)
   throw new RangeError('Invalid motor coupling');
  const tick=GenesisInner.field(ring,opts);
  for(const flow of past)tick(flow);
  let f=tick(action.map(n=>n*copy));
  for(let i=1;i<delay;i++)f=tick();
  return {f,tick}
 }
 function imagine(ring,past,action,settings={}){
  return drive(ring,past,action,settings).f
 }

 // Same physical law as one more tick of the ring. Orthogonal scattering
 // and translation preserve the norm, so it can be read before transport.
 function receive(ring,f,input,decay){
  const count=[0,0,0,0];
  for(const p of ring)if(p.port===-1)count[p.dir]++;
  let energy=0;
  ring.forEach((p,i)=>{
   const pulse=p.port===-1?Math.sqrt(input[p.dir]/(2*count[p.dir])):0;
   energy+=(f.a[i]+pulse)**2+(f.b[i]+pulse)**2
  });
  return energy*decay*decay
 }
 function plan(life,actions,options,history=life.past){
  return actions.map(a=>imagine(life.ring,history,a,options))
 }
 function compare(ring,waves,feedback,decay){
  // Rows are motor signals. Columns are sensory signals. Both totals
  // contain each motor and each sensation exactly once.
  const matrix=waves.map(w=>feedback.map(v=>receive(ring,w,v,decay)));
  const same=matrix[0][0]+matrix[1][1],cross=matrix[0][1]+matrix[1][0];
  return {matrix,same,cross,gap:same-cross,direction:sign(same-cross),
   choice:sign(waves[0].total-waves[1].total)}
 }
 function evaluate(life,options={},pairIndex=0){
  const opts={...defaults,...options},next=life.next;
  if(!next)return null;
  const choices=pairs(next.raw,next.action);
  if(!choices.length)return null;
  if(!Number.isInteger(pairIndex)||!choices[pairIndex])throw new RangeError('Invalid direction pair');
  const [i,j]=choices[pairIndex],a=next.action.slice(),b=a.slice();
  [b[i],b[j]]=[b[j],b[i]];
  const actions=[a,b];
  const waves=plan(life,actions,opts),empty=plan(life,actions,opts,[]);
  const mute=plan(life,actions,{...opts,copy:0});
  // Only the observer may inspect the available stock. At this point the
  // two internal trials have already finished. Physical withdrawals happen
  // before any transfer from another live circuit.
  const feedback=actions.map(v=>free(v,next.available)),actual=sign(sum(feedback[0])-sum(feedback[1]));
  const score=x=>compare(life.ring,x,feedback,opts.decay);
  return {life,choices,pairIndex,actions,waves,feedback,actual,
   distinct:!equal(...feedback),normal:score(waves),empty:score(empty),mute:score(mute)}
 }
 function collect(cohort,opts={}){
  return GenesisInner.collect(cohort,{...defaults,...opts,recordFree:true})
 }
 // Keep the physical action and inventory in world A fixed. Play back
 // either vibration into its private ring. At the next contact compare
 // the effect on routing, without giving it any extra material.
 function after(row,contact,settings={}){
  if(!contact||contact.id!==row.life.id||contact.t!==row.life.next.t+1)return null;
  const {life,actions,feedback}=row;
  const {raw,pore,light,memory}=contact;
  const one=(opts,signal)=>{
   const f=drive(life.ring,life.past,actions[0],opts).tick(signal);
   return GenesisSense.route(raw,pore,light,memory,f.power)
  };
  const distance=(a,b)=>sum(a.map((v,i)=>Math.abs(v-b[i])))/2;
  const pair=opts=>{
   const own=one(opts,feedback[0]),swap=one(opts,feedback[1]);
   return {own,swap,moved:distance(own,swap)}
  };
  const normal=pair(settings),mute=pair({...settings,copy:0});
  return {normal,mute,t:contact.t,twin:distance(normal.own,one(settings,feedback[0].slice()))}
 }
 function survey(world,options={}){
  const rows=world.lives.map(life=>evaluate(life,options)).filter(Boolean);
  const lookup=new Map();
  for(const row of rows)lookup.set(row.life.id,row);
  for(const contact of world.trial.log){
   const row=lookup.get(contact.id);
   if(row&&contact.t===row.life.next.t+1)row.after=after(row,contact,options)
  }
  const distinct=rows.filter(r=>r.distinct),unequal=rows.filter(r=>r.actual);
  const byKey={};
  for(const key of ['normal','empty','mute']){
   const aligned=distinct.filter(r=>r[key].direction>0).length;
   const crossed=distinct.filter(r=>r[key].direction<0).length;
   const wins=unequal.filter(r=>r[key].choice===r.actual).length;
   const abstain=unequal.filter(r=>!r[key].choice).length;
   byKey[key]={aligned,crossed,ties:distinct.length-aligned-crossed,wins,abstain}
  }
  const paired=distinct.filter(r=>r.after);
  return {rows,distinct:distinct.length,unequal:unequal.length,byKey,
   paired:paired.length,moved:paired.filter(r=>r.after.normal.moved).length,
   quiet:paired.filter(r=>r.after.mute.moved).length,
   only:paired.filter(r=>r.after.normal.moved&&!r.after.mute.moved).length,
   original:unequal.filter(r=>r.actual>0).length,
   changed:distinct.filter(r=>r.normal.direction!==r.empty.direction).length}
 }
 // Run the actual world with exactly one action substituted. Later births
 // are free to diverge, so compare patches and totals, not later serial IDs.
 function fork(cohort,world,row){
  const {trial}=world,{id,t}=row.life.next;
  const alt=GenesisSense.run(cohort,{...trial.settings,recordRing:false,redirect:{id,t,action:row.actions[1]}});
  const one=row.life.next,two=alt.log.find(x=>x.id===id&&x.t===t);
  if(!two||!equal(one.available,two.available)||!equal(one.free,row.feedback[0])||!equal(two.free,row.feedback[1]))
   throw new Error('Inconsistent branch replay');
  const frames=[];
  for(let i=t-1;i<=Math.min(trial.settings.rounds,t+12);i++){
   const a=trial.frames[i],b=alt.frames[i],delta=[];
   for(let j=0;j<a.land.length;j++){
    if(a.land[j]!==b.land[j]||a.silt[j]!==b.silt[j])delta.push(j)
   }
   frames.push({t:i,a,b,delta})
  }
  return {one,two,frames}
 }
 globalThis.GenesisAgency={defaults,imagine,receive,collect,evaluate,survey,fork,after}
})();
