(function(){
 'use strict';
 const defaults={...GenesisHabitat.defaults,seed:37,stock:48,haze:2,retention:.75,apply:true};
 const zero=()=>[0,0,0,0],sum=a=>a.reduce((x,y)=>x+y,0);

 // A passage changes the contact it traverses; the deformation saturates
 // and relaxes. There is no signal for birth, survival or future supply.
 function update(memory,flow,retention){
  return memory.map((m,d)=>retention*(m+(1-m)*flow[d]/(4+flow[d])))
 }

 // A finite pulse train is divided among the original active directions.
 // Integer apportionment conserves its length. A closed port stays closed.
 function route(raw,pore,light,memory,inner=null){
  const n=sum(raw);
  if(!n)return zero();
  const weights=raw.map((k,d)=>k*(1+3*pore[d]/(1+pore[d]))*(.25+.75*light[d])*(1+3*memory[d])*
    (inner?1+inner[d]/(1+inner[d]):1));
  const total=sum(weights),quota=weights.map(v=>v*n/total),counts=quota.map(Math.floor);
  const order=[0,1,2,3].sort((a,b)=>(quota[b]-counts[b])-(quota[a]-counts[a])||raw[b]-raw[a]);
  for(let i=0,left=n-sum(counts);i<left;i++)counts[order[i]]++;
  return counts
 }

 function steer(requests,raw,action){
  const spare=raw.map((n,d)=>n-action[d]);
  for(const r of requests){
   if(spare[r.dir]<=0)continue;
   const target=spare.findIndex(v=>v<0);
   spare[r.dir]--;spare[target]++;r.dir=target
  }
 }

 function run(cohort,options={}){
  const opts={...defaults,...options};
  const {retention,apply,cut=null,rounds,wake=null,redirect=null}=opts;
  if(redirect!==null&&(!apply||!Number.isSafeInteger(redirect.id)||redirect.id<1||
   !Number.isInteger(redirect.t)||redirect.t<1||redirect.t>rounds||
   !Array.isArray(redirect.action)||redirect.action.length!==4))
   throw new RangeError('Invalid redirection');
  let redirected=false;
  if(wake!==null&&(!Number.isSafeInteger(wake.id)||wake.id<1||!Number.isInteger(wake.t)||wake.t<1||
   wake.t>rounds||!Array.isArray(wake.power)||wake.power.length!==4||
   !wake.power.every(n=>Number.isFinite(n)&&n>=0)))throw new RangeError('Invalid re-entry');
  if(!Number.isFinite(retention)||retention<0||retention>=1||typeof apply!=='boolean'||
    (cut!==null&&(!Number.isSafeInteger(cut.id)||cut.id<1||!Number.isInteger(cut.t)||cut.t<1||cut.t>rounds)))
   throw new RangeError('Invalid contact settings');
  const states=new Map(),log=[];
  const {selector}=opts;
  let ground,sky;
  const coupling={
   register:selector?.register,
   begin(terrain,t){
    selector?.begin?.(t);
    // Read a simultaneous surface, before any circuit disintegrates.
    ground=terrain.pore.slice();sky=terrain.light
   },
   orient(s,links,t){
    const {id,cell,family}=s.a,raw=zero(),memory=states.get(id)||zero();
    for(const r of s.imports)raw[r.dir]++;
    const pore=links.map(i=>ground[i]),light=links.map(i=>sky[i]);
    const cutHere=cut?.id===id&&cut.t===t;
    const field=wake?.id===id&&wake.t===t?wake.power:null;
    let action=cutHere?route(raw,zero(),[1,1,1,1],memory):route(raw,pore,light,memory,field);
    const base=action;
    if(redirect?.id===id&&redirect.t===t){
     const next=Array.from(redirect.action);
     if(!next.every((v,d)=>Number.isSafeInteger(v)&&v>=0&&(!v||raw[d]))||sum(next)!==sum(raw))
      throw new RangeError('Redirection must preserve the active ports and pulse budget');
     action=next;redirected=true
    }
    const choice=selector?.choose(s.a,t,raw,base,action===base?null:action);
    if(choice)action=choice.action;
    s.contact={t,id,cell,family,raw,pore,light,memory,action};
    if(selector)s.contact.decision=choice?.decision??null;
    if(opts.recordRing)s.contact.ring=s.a.ring;
    if(apply)steer(s.imports,raw,action)
   },
   // Inventory is visible to the observer only after the pulse is set.
   observe(s,links,land){s.contact.available=links.map(i=>land[i])},
   settle(s,o){
    const id=s.a.id,row=s.contact;
    let flow=zero();
    if(row){
     flow=s.harvest.slice();
     for(const r of s.imports)if(r.paid)flow[r.dir]++;
     if(opts.recordFree)row.free=flow.map((n,d)=>n-s.harvest[d]);
     row.flow=flow;row.live=o.live;row.birth=o.birth;log.push(row)
    }
    selector?.settle(s.a,flow,o.live);
    if(!o.live)states.delete(id);
    else if(row||states.has(id))states.set(id,update(states.get(id)||zero(),flow,retention))
   }
  };
  const trial=GenesisHabitat.run(cohort,{...opts,record:true,coupling});
  if(redirect&&!redirected)throw new RangeError('No contact at that time');
  return {...trial,log,settings:opts}
 }
 globalThis.GenesisSense={run,route,update,defaults}
})();
