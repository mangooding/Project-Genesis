(function(){
 'use strict';
 const N=GenesisNested;
 const defaults={...N.defaults,rounds:16,count:4,shift:4,strength:.8,forward:false};
 function check(options){
  const o={...defaults,...options};
  for(const [k,a,b] of [['count',2,6],['shift',0,15],['rounds',4,24],['seed',1,999],['stock',0,96]]){
   if(!Number.isInteger(o[k])||o[k]<a||o[k]>b)throw new RangeError('Invalid '+k)
  }
  if(typeof o.forward!=='boolean'||[o.strength,o.barrier].some(x=>!Number.isFinite(x)||x<0||x>1))
   throw new RangeError('Invalid boundary');
  return o
 }
 // One pulse per world per window. Read only a living writer's imprint.
 // The emitter has no access to its reception, relatives or a target.
 function emission(marks,ancestry,start){
  for(const m of marks){
   const a=m.ink.map(Math.abs),power=Math.max(...a);
   if(power<.25)continue;
   const dir=a.indexOf(power),band=Number(m.ink[dir]>0);
   const phase=(m.cell+4*dir+m.t)%16;
   return {id:m.author,born:ancestry.get(m.author).born,mark:m.id,t:m.t,cell:m.cell,
    start,band,dir,phase,power}
  }
  return null
 }
 function receive(outputs,to,seed,start,opts){
  const incoming=[];
  if(!opts.strength)return incoming;
  outputs.forEach((s,from)=>{
   if(!s||from===to||s.band!==seed%2)return;
   const at=1+(s.phase+seed+opts.shift)%16;
   if(at>opts.rounds||opts.forward&&start+at<=s.start+s.t)return;
   incoming.push({from,to,at,amount:opts.strength*s.power,...s})
  });
  return incoming
 }
 function apply(t,terrain,signals){
  for(const s of signals){
   if(t!==s.at)continue;
   for(let cell=0;cell<terrain.light.length;cell++){
    const x=cell%16,y=Math.floor(cell/16);
    const zone=(s.dir%2?y:x)+(s.dir<2?0:2);
    if((zone+s.phase)%4>=2)continue;
    terrain.light[cell]*=1-s.amount;
    terrain.retention[cell]*=1+s.amount
   }
  }
 }
 const boundary=e=>e&&[e.seed,e.origin,e.law];
 const compact=w=>({seed:w.settings.seed,alive:w.frames.at(-1).agents.length,
  births:w.frames.at(-1).births.reduce((a,b)=>a+b,0),open:w.events.length});
 const frames=w=>w.frames.map(f=>({land:f.land,sites:f.agents.map(a=>a.cell)}));
 const wave=p=>p&&[p.phase,p.band,p.dir,p.power,p.t];
 // Rebuild the actual creation tree on every pass, including all parent
 // inscriptions and each child's exact starting matrix. A previous pass
 // supplies only the proposed boundary waves, never an existing child.
 function experiment(cohort,options={}){
  const o=check(options),study=GenesisCausalStudy;
  const cases=new Map(),cache=new Map();
  function simulate(e,incoming){
   const key=JSON.stringify(boundary(e)),state=key+'|'+JSON.stringify(incoming.map(v=>[v.at,v.dir,v.phase,v.amount]));
   if(cache.has(state))return cache.get(state);
   if(!cases.has(key))cases.set(key,e?N.prepare(e,o):ch=>N.root(cohort,o,ch));
   let pulse;
   const world=cases.get(key)({
    advance:(t,terrain)=>apply(t,terrain,incoming),
    observe:(marks,ancestry)=>{pulse=emission(marks,ancestry,0)}
   });
   const result={world,pulse};
   cache.set(state,result);
   return result
  }
  function step(before){
   const tree=[],signals=[],outputs=[];
   for(let i=0;i<o.count;i++){
    const slot=N.next(tree);
    if(i&&!slot)break;
    const e=slot&&tree[slot.parent].world.events[slot.index];
    const start=e?tree[slot.parent].start+e.t:0;
    const incoming=receive(before,i,e?.seed??o.seed,start,o);
    const {world,pulse}=simulate(e,incoming);
    const node=N.attach(tree,world,slot);
    Object.assign(node,{e,start,incoming});
    signals.push(...incoming);
    outputs.push(pulse&&{...pulse,start})
   }
   return {tree,signals,outputs}
  }
  const trace=[],seen=new Map();
  let before=[],pass,stable=false,period=null;
  for(let k=0;k<8;k++){
   pass=step(before);
   const key=JSON.stringify(pass.outputs);
   const frontier=pass.tree.map(n=>({...compact(n.world),parent:n.slot?.parent??null}));
   trace.push({at:k+1,links:pass.signals.length,frontier});
   if(key===JSON.stringify(before)){stable=true;break}
   if(seen.has(key)){period=k-seen.get(key);break}
   seen.set(key,k);before=pass.outputs
  }
  const {tree,signals,outputs}=pass;
  const nodes=tree.map(n=>({id:n.id,start:n.start,parent:n.slot?.parent??null,
   ...compact(n.world),event:n.e&&{id:n.e.id,t:n.e.t,cell:n.e.cell,born:n.e.born,death:n.e.death},pulse:outputs[n.id]}));
  const tests=[];
  if(stable)for(const s of signals){
   const source=tree[s.from],dest=tree[s.to],actual=dest.world;
   const {world:cut,pulse}=simulate(dest.e,dest.incoming.filter(v=>v!==s));
   const launch=source.slot?.parent===s.to?source.e:null;
   const diff=study.compare(actual,cut,launch);
   const causal=s.start+s.t<dest.start+s.at;
   const changed=JSON.stringify(wave(pulse))!==JSON.stringify(wave(outputs[s.to]));
   if(launch){
    const id=diff.creator.alternate;
    diff.creator.death=launch.death;
    diff.creator.otherDeath=id===null?null:cut.frames.find(f=>f.t>launch.born&&!f.agents.some(a=>a.id===id))?.t??null
   }
   tests.push({...s,causal,...diff,changed,actual:compact(actual),cut:compact(cut),
    frames:[frames(actual),frames(cut)]})
  }
  const cycles=study.cycles(nodes.length,tests.filter(s=>s.life!==null));
  const dependencies=study.cycles(nodes.length,tests.filter(s=>s.changed));
  return {settings:o,trace,stable,period,nodes,tests,cycles,dependencies}
 }
 // Seek a return path only after the experiment. No path or desired
 // state enters a world's equations. A self-edge is not a multi-world loop.
 function path(edges,start){
  const queue=[[start]],seen=new Set([start.to]);
  if(start.from===start.to)return [start];
  for(const trail of queue){
   for(const next of edges){
    if(next.from!==trail.at(-1).to)continue;
    const more=trail.concat(next);
    if(next.to===start.from)return more;
    if(!seen.has(next.to)){queue.push(more);seen.add(next.to)}
   }
  }
  return []
 }
 function replay(options,route){
  if(!route.length)throw new RangeError('Empty route');
  const S=GenesisCausalSpectrum;
  let current=route[0].from,first;
  const steps=[];
  for(const hop of route){
   if(hop.from!==current)throw new RangeError('Disconnected path');
   const w=N.spawn(S.decode(current,options),options);
   const e=w.events.find(v=>v.mark===hop.mark&&v.t===hop.t&&v.id===hop.id);
   if(!e)throw new RangeError('Missing writer');
   if(!first)first=w;
   // Only the mark selects which real crossing to follow. Re-encode its
   // own state, never supply a proposed next state to the receiver.
   current=S.encode(e,options.bits);
   if(current!==hop.to)throw new RangeError('Signal changed');
   steps.push({from:hop.from,to:current,mark:e.mark,t:e.t,id:e.id,born:e.born})
  }
  const returned=N.spawn(S.decode(current,options),options);
  const equal=current===steps[0].from&&N.prefix(first,returned);
  return {steps,equal,rounds:options.rounds,events:first.events.length}
 }
 globalThis.GenesisCausal={defaults,experiment,receive,path,replay}
})();
