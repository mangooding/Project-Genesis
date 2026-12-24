(function(){
 'use strict';
 const F=GenesisNestedField,V=GenesisUnseen;
 const defaults={seed:37,rounds:24,stock:48,barrier:.35};
 const integer=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
 function check({seed,stock,rounds,barrier}){
  if(!integer(seed,1,999)||!integer(stock,0,96)||!integer(rounds,1,60)||
     !Number.isFinite(barrier)||barrier<0||barrier>1)throw new RangeError('Invalid universe settings');
  return {seed,stock,rounds,barrier}
 }
 // The same, one-way boundary for every inscription, at every depth. Only
 // the local mark and the velocity of each private field are available.
 function run(cohort,settings,physical=null,law=null,channel=null){
  const {seed,stock,rounds,barrier}=settings;
  const events=[],last=new Map(),states=[physical?.state??null];
  let attempts=0,peak=0;
  const space={
   emit(m,{worlds,baseLaw}){
    attempts++;
    const signals=worlds.map(w=>Math.abs(m.ink.reduce((s,x,i)=>s+x*(w.tail[i]-w.tail[i+4]),0)/8));
    const branch=Number(signals[1]>signals[0]),signal=signals[branch];
    peak=Math.max(peak,signal);
    const old=last.get(m.cell);
    last.set(m.cell,{signal,t:m.t});
    if(signal<=barrier||old&&old.t>=m.t-1&&old.signal>barrier)return;
    const {origin,law}=worlds[branch];
    events.push({t:m.t,cell:m.cell,id:m.author,mark:m.id,signal,branch,ink:m.ink.slice(),
     seed:(seed*31+m.t*173+m.cell*67+m.id*17+branch)%999+1,stock,barrier,
     origin:origin.slice(),law:law.slice(),baseLaw:baseLaw.slice()})
   }
  };
  // Continue the very same delayed field throughout ecology. Its gradients
  // affect retention and incident light, never a creature's score or code.
  if(physical)space.advance=(t,terrain)=>{
   const v=F.advance(states[t-1],law);
   states.push(v);
   for(let i=0;i<terrain.light.length;i++){
    const x=2*(i%16)/15-1,y=2*Math.floor(i/16)/11-1;
    terrain.retention[i]*=1+.22*(x*v[0]+y*v[1]);
    terrain.light[i]*=.9+.05*(x*v[2]+y*v[3])
   }
  };
  if(channel){
   const climate=space.advance;
   space.reference=!physical;
   space.advance=(t,terrain)=>{climate?.(t,terrain);channel.advance(t,terrain)}
  }
  const w=V.run(cohort,{seed,stock,rounds},space);
  if(channel)channel.observe(w.marks,w.ancestry);
  const frames=w.frames.map(({t,agents,counts,births,deaths,land,free,buried,bound,power,dissipated,used})=>
   ({t,agents,counts,births,deaths,land,free,buried,bound,power,dissipated,used,state:states[t]}));
  const seen=new Map();
  for(const f of frames)for(const a of f.agents)seen.set(a.id,f.t);
  // These annotations are made only after the entire world has run.
  for(const e of events){
   const {born,g,parent}=w.ancestry.get(e.id);
   Object.assign(e,{born,g,parent,death:seen.get(e.id)<rounds?seen.get(e.id)+1:null})
  }
  return {settings,frames,total:w.total,attempts,peak,events,physical}
 }
 function root(cohort,options={},channel=null){
  return run(cohort,check({...defaults,...options}),null,null,channel)
 }
 // No reference to a parent, its organisms, its terrain or its clock.
 function prepare(e,{rounds=defaults.rounds,control=false}={}){
  const settings=check({...e,rounds});
  const law=control?e.baseLaw:e.law;
  const physical=F.form({seed:e.seed,origin:e.origin,law});
  return (channel=null)=>run(physical.cohort,settings,physical,law,channel)
 }
 function spawn(e,options){
  return prepare(e,options)()
 }
 // A place in the queue is a complete initial condition, not a simulated
 // universe. The scheduler sees neither prospective outcomes nor ancestry.
 function next(tree){
  for(let parent=tree.length-1;parent>=0;parent--){
   const i=tree[parent].children.size;
   if(i<tree[parent].world.events.length){
    let index=0;
    while(tree[parent].children.has(index))index++;
    return {parent,index}
   }
  }
  return null
 }
 function attach(tree,world,slot=null){
  const id=tree.length,p=slot&&tree[slot.parent];
  if(id===0?slot!==null:!p?.world.events[slot.index]||p.children.has(slot.index))
   throw new RangeError('Unavailable universe');
  const node={id,depth:p?p.depth+1:0,slot,world,children:new Map()};
  if(p)p.children.set(slot.index,id);
  tree.push(node);
  return node
 }
 function summarize(tree){
  let depth=0,pending=0,local=0,empty=0,extinct=0,open=0;
  for(const node of tree){
   const {slot,world,children}=node;
   pending+=world.events.length-children.size;
   depth=Math.max(depth,node.depth);
   if(!slot)continue;
   if(slot.parent&&tree[slot.parent].world.events[slot.index].born>0)local++;
   if(!world.frames[0].agents.length)empty++;
   else if(!world.frames.at(-1).agents.length)extinct++;
   if(world.events.length)open++
  }
  return {depth,pending,local,empty,extinct,open}
 }
 // Replaying one more interval must not revise the earlier record. A death
 // beyond the first observation window was still unknown in that window.
 function prefix(before,after){
  const t=before.settings.rounds;
  if(after.settings.rounds<t)return false;
  const events=after.events.filter(e=>e.t<=t).map(e=>({...e,death:e.death>t?null:e.death}));
  return JSON.stringify(events)===JSON.stringify(before.events)&&
   before.frames.every((f,i)=>JSON.stringify(f)===JSON.stringify(after.frames[i]))
 }
 globalThis.GenesisNested={defaults,root,prepare,spawn,next,attach,summarize,prefix}
})();
