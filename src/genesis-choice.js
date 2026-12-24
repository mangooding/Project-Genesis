(function(){
 'use strict';
 const defaults={seed:37,stock:48,haze:2,mutation:12,rounds:120,rate:150,mode:'open'};
 const origin=[2,2,2],limit=10;
 const same=(a,b)=>a.every((v,i)=>v===b[i]);
 function draw(seed,t,cell,key){
  let v=seed^Math.imul(0x6c8e9cf5,t+1)^Math.imul(0x9e3779b1,cell+1)^Math.imul(0x85ebca6b,key);
  v=Math.imul(v^v>>>16,0x7feb352d);v=Math.imul(v^v>>>15,0x846ca68b);
  return (v^v>>>16)>>>0
 }
 function traits(code){
  return {twist:.15+.25*code[0],inertia:.1+.2*code[1],gate:.012*(1+code[2]),decay:.96}
 }
 function optionsFor(raw,base){
  const ports=[0,1,2,3].filter(d=>raw[d]);
  const options=[];
  for(let k=0;k<ports.length;k++){
   const v=[0,0,0,0];
   ports.forEach((d,i)=>v[d]=base[ports[(i+k)%ports.length]]);
   if(!options.some(q=>same(q,v)))options.push(v)
  }
  return options
 }
 // Candidate waves fork the same previous state. Their only coupling is
 // through a common gate. No stock, fitness, offspring or clock of the
 // external world is an input to the competition.
 function compete(ring,prior,options,code,tie,cap=limit,bridges=null){
  const p={...traits(code),bridges},tracks=options.map(()=>GenesisInner.field(ring,p,prior));
  const charge=options.map(()=>0),scores=[],leaders=[];
  let changes=0,last=-1,timeout=true,top=0,contenders=[];
  for(let k=0;k<cap;k++){
   const drive=tracks.map((tick,j)=>{
    const f=tick(k?null:options[j]);
    let power=0;
    for(let i=0;i<ring.length;i++)if(ring[i].port===-1)power+=f.cells[i];
    if(!f.total)return 0;
    if(!bridges?.gates)return power/f.total;
    // Reweight only the readout. No energy is added to the waves.
    let change=0;
    for(let i=0;i<ring.length;i++)if(ring[i].port===-1)change+=f.cells[i]*bridges.gates[i];
    return (power+change)/(f.total+change)
   });
   const common=drive.reduce((a,b)=>a+b,0)/drive.length;
   for(let j=0;j<tracks.length;j++)charge[j]=p.inertia*charge[j]+drive[j]-common;
   scores.push(charge.slice());
   top=Math.max(...charge);
   contenders=[];
   let runner=-Infinity;
   for(let j=0;j<charge.length;j++){
    if(top-charge[j]<=1e-10)contenders.push(j);
    else if(charge[j]>runner)runner=charge[j]
   }
   const lead=contenders.length===1?contenders[0]:-1;
   leaders.push(lead);
   if(lead<0)continue;
   if(last!==-1&&lead!==last)changes++;
   last=lead;
   if(top-runner>=p.gate){timeout=false;break}
  }
  const winner=contenders[tie%contenders.length];
  const decision={options,winner,chosen:winner,first:leaders[0],leaders,changes,timeout,
   tied:contenders.length>1,scores};
  return {decision,tracks}
 }

 function run(cohort,settings={}){
  const opts={...defaults,...settings};
  const {seed,stock,haze,mutation,rounds,rate,mode,redirect=null}=opts;
  if(!Number.isInteger(rate)||rate<0||rate>1000||!['open','reset','passive','instant'].includes(mode))
   throw new RangeError('Invalid choice conditions');
  const lineage=[],ancestry=new Map(),states=new Map(),pending=new Map();
  const {plastic}=opts;
  const selector={
   begin:plastic?.begin,
   register(a,born){
    const parent=ancestry.get(a.parent);
    const source=parent&&mode!=='reset'?parent.code:origin;
    const code=source.slice();
    let locus=-1;
    if(parent&&draw(seed,born,a.cell,30)%1000<rate){
     locus=draw(seed,born,a.cell,31)%3;
     const v=code[locus];
     code[locus]+=v===0?1:v===4?-1:draw(seed,born,a.cell,32)%2?1:-1
    }
    const record={id:a.id,parent:a.parent,g:a.g,family:a.family,born,code,locus};
    ancestry.set(a.id,record);lineage.push(record)
   },
   choose(a,t,raw,base,forced){
    if(mode==='passive')return null;
    const {id,ring}=a,record=ancestry.get(id),prior=states.get(id)||null;
    const options=optionsFor(raw,base),bridges=plastic?.read(a,t);
    if(options.length<2){
     if(forced&&!same(base,forced))throw new RangeError('No competing direction');
     const tick=GenesisInner.field(ring,{...traits(record.code),bridges},prior);
     tick(base);pending.set(id,tick);return null
    }
    const tie=draw(seed,t,a.cell,33),cap=mode==='instant'?1:limit;
    const race=(code,state,net=bridges)=>compete(ring,state,options,code,tie,cap,net);
    const {decision:d,tracks}=race(record.code,prior);
    d.blank=prior?race(record.code,null).decision.winner:d.winner;
    if(bridges){
     d.mesh=bridges.links.slice();
     d.plain=d.mesh.some(Boolean)?race(record.code,prior,null).decision.winner:d.winner;
     d.after=null;
     if(bridges.compare)bridges.compare(d,t,net=>race(record.code,prior,net).decision.winner);
     if(bridges.review)bridges.review(d,net=>race(record.code,prior,net).decision);
     bridges.record=d
    }
    if(record.locus>=0){
     const before=mode==='reset'?origin:ancestry.get(record.parent).code;
     d.unmutated=race(before,prior).decision.winner
    }
    if(forced){
     d.chosen=options.findIndex(v=>same(v,forced));
     if(d.chosen<0)throw new RangeError('Unknown candidate')
    }
    pending.set(id,tracks[d.chosen]);
    return {action:options[d.chosen],decision:d}
   },
   settle(a,flow,live){
    if(mode==='passive')return;
    const {id,ring}=a;
    if(live){
     // Only the executed wave survives. The feedback arrives after the
     // actual withdrawal; descendants inherit coefficients but no waves.
     const tick=pending.get(id)||GenesisInner.field(ring,
      {...traits(ancestry.get(id).code),bridges:plastic?.read(a)},states.get(id));
     const f=tick(flow);
     states.set(id,f);
     plastic?.write(a,f)
    }else{
     states.delete(id);
     plastic?.drop(id)
    }
    pending.delete(id)
   }
  };
  const trial=GenesisSense.run(cohort,{seed,stock,haze,mutation,rounds,redirect,selector,recordFree:true,
   ...(opts.cosmos?{cosmos:opts.cosmos}:{})});
  trial.settings={...trial.settings,rate,mode};
  delete trial.settings.selector;
  return {...trial,lineage,ancestry}
 }
 globalThis.GenesisChoice={run,defaults,traits,optionsFor,compete,limit}
})();
