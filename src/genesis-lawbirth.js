(function(){
 'use strict';
 const width=72,height=48,size=width*height;
 const defaults={seed:37,steps:64,source:'noise',layout:'spread',geometry:'cross',mobile:false,mode:'transport'};
 const valid=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
 const at=(x,y)=>(x+width)%width+width*((y+height)%height);
 function wiring(diagonal){
  const dirs=diagonal?[[1,1],[-1,1],[-1,-1],[1,-1]]:[[1,0],[0,1],[-1,0],[0,-1]];
  const paths=dirs.map(([x,y])=>Uint16Array.from({length:size},(_,i)=>at(i%width+x,Math.floor(i/width)+y)));
  return {dirs,paths}
 }
 const wires={cross:wiring(false),diagonal:wiring(true)};
 function check(options){
  const {seed,steps,source,layout,geometry,mobile,mode}={...defaults,...options};
  if(!valid(seed,1,999)||!valid(steps,1,128)||!['noise','empty','b3'].includes(source)||
     !['spread','cluster'].includes(layout)||!['cross','diagonal'].includes(geometry)||typeof mobile!=='boolean'||
     !['transport','echo','orbit'].includes(mode))
   throw new RangeError('Invalid law field');
  return {seed,steps,source,layout,geometry,mobile,mode}
 }
 function start({source,seed}){
  const field=new Uint8Array(size);
  if(source==='empty')return field;
  // Take the actual first light field, or the 24th beat of the decoded B3.
  // Neither the parent controller nor its rate equation runs after import.
  const {light}=source==='noise'?GenesisModel.create({seed}).advance():
   GenesisNestedField.form(GenesisCausalSpectrum.decode(3,{seed,bits:3})).frames.at(-1);
  const mean=light.reduce((a,b)=>a+b,0)/light.length;
  for(let i=0;i<size;i++){
   const j=2*(i%width)+288*Math.floor(i/width);
   field[i]=Number(light[j]>mean)+2*(light[j+1]>mean)+4*(light[j+145]>mean)+8*(light[j+144]>mean)
  }
  return field
 }
 function addresses(layout){
  return Array.from({length:16},(_,i)=>{
   const x=i%4,y=i>>2;
   return layout==='cluster'?at(width/2-2+x,height/2-2+y):at(9+x*18,6+y*12)
  })
 }
 const read=(field,slots)=>slots.map(i=>field[i]);
 // Follow the current table as a graph. A finite deterministic map
 // necessarily revisits an address. There is no selected depth or sink.
 function orbit(book,x){
  let visited=0;
  const path=[];
  while(!(visited&(1<<x))){
   visited|=1<<x;
   path.push(x);x=book[x]
  }
  return {path,repeat:x}
 }
 // The sixteen words are ordinary sites. A single synchronous lookup and
 // transmission rule applies to the whole field, including those sites.
 function advance(f,book,o,freeze){
  const {paths:[east,south,west,north],dirs}=wires[o.geometry];
  const next=new Uint8Array(size),old=f.field;
  const repeat=o.mode==='orbit'?book.map((_,x)=>orbit(book,x).repeat):null;
  for(let i=0;i<size;i++){
   const mask=book[old[i]];
   // In the second substrate the outgoing word also addresses the same
   // book. Its reply flips local bits before the incoming signals arrive.
   if(o.mode==='echo')next[i]^=old[i]^book[mask];
   if(repeat)next[i]^=old[i]^repeat[old[i]];
   next[east[i]]^=mask&1;next[south[i]]^=mask&2;
   next[west[i]]^=mask&4;next[north[i]]^=mask&8
  }
  let slots=f.slots;
  if(o.mobile&&!freeze){
   // Optional moving readout. Each word is also an input to the current
   // book. Translate all addresses by the net direction of their outputs.
   let dx=0,dy=0;
   for(const i of slots){
    const v=book[old[i]];
    for(let d=0;d<4;d++)if(v&(1<<d)){dx+=dirs[d][0];dy+=dirs[d][1]}
   }
   if(dx||dy)slots=slots.map(i=>at(i%width+Math.sign(dx),Math.floor(i/width)+Math.sign(dy)))
  }
  return {t:f.t+1,field:next,slots,book:freeze?book:read(next,slots)}
 }
 function evolve(settings,field,control){
  const {freeze=false,block=null}=control;
  if(typeof freeze!=='boolean'||block!==null&&(freeze||!valid(block?.t,1,settings.steps-1)||!valid(block.index,0,15)))
   throw new RangeError('Invalid law intervention');
  const slots=addresses(settings.layout);
  const frames=[{t:0,field,slots,book:read(field,slots)}];
  for(let t=0;t<settings.steps;t++){
   const f=frames[t];
   let words=f.book;
   if(t===block?.t){
    words=words.slice();
    words[block.index]=frames[t-1].book[block.index]
   }
   frames.push(advance(f,words,settings,freeze))
  }
  return {settings,slots,frames}
 }
 function run(options={},control={}){
  const settings=check(options);
  return evolve(settings,start(settings),control)
 }
 function replay(w,control){
  return evolve(w.settings,w.frames[0].field.slice(),control)
 }
 const kind=(old,value)=>old===value?'same':!value?'remove':!old?'create':'change';
 function difference(a,b){
  let n=0;
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])n++;
  return n
 }
 // Trace four senders, including absences. One bit can arrive per port.
 function sources(w,t,index){
  if(!valid(t,1,w.settings.steps)||!valid(index,0,15))throw new RangeError('Invalid source');
  const f=w.frames[t-1],dest=w.frames[t].slots[index],{paths}=wires[w.settings.geometry];
  return paths.map((_,d)=>{
   const cell=paths[(d+2)%4][dest],address=f.field[cell],value=f.book[address];
   return {cell,address,value,bit:(value>>d)&1}
  })
 }
 // Isolate a single lookup from its physical storage. Keep the actual
 // incoming field unchanged, replacing one output only for this transition.
 function effect(w,t,index,alternate){
  if(!valid(t,0,w.settings.steps-1)||!valid(index,0,15)||!valid(alternate,0,15))
   throw new RangeError('Invalid lookup');
  const f=w.frames[t],actual=w.frames[t+1],book=f.book.slice();
  book[index]=alternate;
  const other=advance(f,book,w.settings,false),changed=[];
  for(let i=0;i<16;i++)if(actual.book[i]!==other.book[i])changed.push({index:i,value:other.book[i]});
  let outside=difference(actual.field,other.field);
  const excluded=new Set([...actual.slots,...other.slots]);
  for(const i of excluded)if(actual.field[i]!==other.field[i])outside--;
  return {changed,outside,moved:actual.slots[0]!==other.slots[0]}
 }
 function inspect(w){
  const {frames,settings}=w;
  const events=[],counts={create:0,change:0,remove:0},rows=[],chains=[];
  const seen=frames[0].book.map(v=>new Set([v]));
  for(const f of frames){
   const uses=Array(16).fill(0);
   const routes=settings.mode==='orbit'?f.book.map((_,x)=>orbit(f.book,x).path):null;
   for(const v of f.field){
    if(routes){for(const x of routes[v])uses[x]++;continue}
    uses[v]++;
    if(settings.mode==='echo')uses[f.book[v]]++
   }
   const t=f.t,edits=Array(16).fill(null);
   rows.push({t,uses,edits});
   if(!t)continue;
   for(let index=0;index<16;index++){
    const old=frames[t-1].book[index],value=f.book[index],type=kind(old,value);
    if(type==='same')continue;
    const e={t,index,old,value,type,fresh:value!==0&&!seen[index].has(value),
     hits:t===settings.steps?0:uses[index]};
    counts[type]++;seen[index].add(value);
    events.push(e);edits[index]=e
   }
  }
  // Each leg is tested anew against the original history. This tests a
  // specific mediation path, not a correlation between consecutive edits.
  const cache=new Map();
  function test(e,v){
   const k=(e.t*16+e.index)*16+v;
   if(!cache.has(k))cache.set(k,effect(w,e.t,e.index,v));
   return cache.get(k)
  }
  for(const e of events){
   if(!e.hits)continue;
   const a=test(e,e.old);
   e.outside=a.outside;e.moved=a.moved;e.affects=a.changed.length;
   if(e.t+3>settings.steps)continue;
   for(const x of a.changed){
    const b=rows[e.t+1].edits[x.index];
    if(!b?.hits||b.index===e.index)continue;
    const next=test(b,x.value);
    for(const y of next.changed){
     const c=rows[e.t+2].edits[y.index];
     if(!c?.hits||c.index===b.index||c.index===e.index)continue;
     const out=test(c,y.value);
     if(out.outside)chains.push({edits:[e,b,c],alternate:[e.old,x.value,y.value],outside:out.outside})
    }
   }
  }
  return {events,counts,rows,chains}
 }
 globalThis.GenesisLawbirth={defaults,width,height,run,replay,inspect,effect,sources,difference,orbit}
})();
