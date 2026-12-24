(function(){
 'use strict';
 const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);

 // IDs are local to a replay. Across replays an individual is identified
 // by its founding site and the full path of birth times and positions.
 function history(){
  const byId=new Map(),byKey=new Map();
  function sample({t,agents}){
   const alive=new Set();
   for(const {id,parent,cell,family} of agents){
    if(!byId.has(id)){
     const source=t===0?null:byId.get(parent)?.key;
     if(source===undefined)throw new RangeError('Missing parent in history');
     const key=t===0?family+':'+cell:source+'/'+t+':'+cell;
     const entry={id,key,source,cell,born:t};
     byId.set(id,entry);
     byKey.set(key,entry)
    }
    alive.add(byId.get(id).key)
   }
   return alive
  }
  return {byId,byKey,sample}
 }
 function missing(a,b){
  let n=0;
  for(const {born,key} of a.byKey.values())if(born>0&&!b.byKey.has(key))n++;
  return n
 }
 function witness(a,b,cut,launch){
  const {key,born,source,cell}=a.byId.get(launch.id);
  const alternate=b.byKey.get(key)?.id??null,absent=alternate===null;
  // Another writer at any time may still launch exactly this universe.
  const lawLost=!cut.events.some(e=>e.seed===launch.seed&&
   same(e.origin,launch.origin)&&same(e.law,launch.law));
  const parent=b.byKey.get(source);
  const strict=born>0&&absent&&lawLost&&parent!==undefined&&
   cut.frames[born-1].agents.some(agent=>agent.id===parent.id)&&
   !Array.from(b.byKey.values()).some(r=>r.source===source&&r.cell===cell);
  return {born,absent,strict,lawLost,alternate}
 }
 function compare(actual,cut,launch=null){
  if(actual.frames.length!==cut.frames.length)throw new RangeError('Different replay lengths');
  const a=history(),b=history();
  let field=null,life=null;
  for(let t=0;t<actual.frames.length;t++){
   const f=actual.frames[t],g=cut.frames[t];
   if(f.t!==t||g.t!==t)throw new RangeError('Misaligned replay frames');
   if(field===null&&!same(f.land,g.land))field=t;
   const one=a.sample(f),two=b.sample(g);
   if(life===null&&(one.size!==two.size||Array.from(one).some(k=>!two.has(k))))life=t
  }
  return {field,life,loss:missing(a,b),gain:missing(b,a),creator:launch?witness(a,b,cut,launch):null}
 }

 // Tarjan's algorithm, using only the supplied directed edges. A singleton
 // component qualifies exactly when the caller supplied its self-edge.
 function cycles(count,edges){
  if(!Number.isInteger(count)||count<0)throw new RangeError('Invalid graph size');
  const out=Array.from({length:count},()=>new Set());
  for(const {from,to} of edges){
   if(!Number.isInteger(from)||!Number.isInteger(to)||!out[from]||!out[to])
    throw new RangeError('Invalid edge');
   out[from].add(to)
  }
  const index=Array(count).fill(-1),low=[],stack=[],active=new Set(),groups=[];
  let time=0;
  function visit(v){
   index[v]=low[v]=time++;
   stack.push(v);active.add(v);
   for(const w of out[v]){
    if(index[w]<0){
     visit(w);
     low[v]=Math.min(low[v],low[w])
    }else if(active.has(w))low[v]=Math.min(low[v],index[w])
   }
   if(low[v]!==index[v])return;
   const group=[];
   let w;
   do{
    w=stack.pop();
    active.delete(w);group.push(w)
   }while(w!==v);
   if(group.length>1||out[v].has(v))groups.push(group.sort((a,b)=>a-b))
  }
  for(let v=0;v<count;v++)if(index[v]<0)visit(v);
  return groups.sort((a,b)=>a[0]-b[0])
 }
 globalThis.GenesisCausalStudy={compare,cycles}
})();
