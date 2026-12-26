(function(){
 'use strict';
 const ids=n=>Array.from({length:n},(_,i)=>i);
 function count(m){
  let k=0;
  for(;m;m&=m-1)k++;
  return k
 }
 const inside=(x,y)=>x!==y&&(x&y)===x;
 // A view has a distinguished centre. Its other visible points all touch
 // that centre. Canonicalize their induced graph and (optionally) the
 // number of stubs each has, without looking at the far ends of the stubs.
 function signature(rows,v,mask,boundary,layout=false){
  const others=ids(rows.length).filter(i=>rows[v]>>i&1);
  const labels=others.map(i=>8*count(rows[i]&mask)+(boundary?count(rows[i]&~mask):0));
  const sorted=labels.slice().sort((x,y)=>x-y),order=[];
  let best=Infinity,sequence;
  function visit(used,code){
   if(code>=best)return;
   const k=order.length;
   if(k===others.length){best=code;if(layout)sequence=order.slice();return}
   for(let a=0;a<others.length;a++)if(!(used>>a&1)&&labels[a]===sorted[k]){
    const i=others[a];
    let next=code;
    for(let j=0;j<k;j++)if(rows[i]>>order[j]&1)next|=1<<(k*(k-1)/2+j);
    order.push(i);visit(used|1<<a,next);order.pop()
   }
  }
  visit(0,0);return layout?sequence:sorted.join('.')+':'+best
 }
 // No initial observer, orientation, transition function or event log.
 // Every query below is a function of the same immutable undirected graph.
 function inspect(input){
  if(!Array.isArray(input)||input.length>7)throw new RangeError('只接受 0 至 7 个位置');
  const rows=Object.freeze(input.slice()),n=rows.length,all=ids(n);
  for(const v of all){
   const x=rows[v];
   if(!Number.isInteger(x)||x<0||x>=1<<n||(x>>v&1)||all.some(i=>(rows[i]>>v&1)!==(x>>i&1)))
    throw new RangeError('需要无自环的对称关系')
  }
  const masks=rows.map((x,i)=>x|1<<i);
  const views=masks.map((mask,v)=>{
   const points=all.filter(i=>mask>>i&1);
   const past=all.filter(i=>inside(masks[i],mask)),future=all.filter(i=>inside(mask,masks[i]));
   const parents=past.filter(i=>!past.some(j=>inside(masks[i],masks[j])));
   const stubs=rows.map((x,i)=>mask>>i&1?count(x&~mask):0);
   const outside=stubs.reduce((s,k)=>s+k,0);
   const code=signature(rows,v,mask,true);
   return {v,mask,points,past,parents,future,stubs,outside,code,
    blind:outside?signature(rows,v,mask,false):code,
    // If one silently seals every cut edge, these partial views pass
    // the apparent containment test despite missing information.
    falsePast:points.filter(i=>stubs[i]&&inside(masks[i]&mask,mask))}
  });
  // Enumerate all saturated chains, never treating the order of graph
  // construction, point numbers, or rendering as a chronology.
  function paths(v){
   const u=views[v];
   if(!u.paths)u.paths=u.parents.length?u.parents.flatMap(i=>paths(i).map(p=>[...p,v])):[[v]];
   return u.paths
  }
  function extension(v){
   const u=views[v];
   if(u.ahead===undefined)u.ahead=u.future.length?1+Math.max(...u.future.map(extension)):0;
   return u.ahead
  }
  let max=0;
  for(const u of views){
   const chains=paths(u.v);
   u.stories=[...new Map(chains.map(p=>[p.map(i=>views[i].code).join('/'),p])).values()];
   u.stories.sort((a,b)=>b.length-a.length);
   u.depth=u.stories[0].length;
   u.starts=new Set(u.stories.map(p=>views[p[0]].code)).size;
   max=Math.max(max,u.depth);extension(u.v)
  }
  return {rows,views,max}
 }
 // Only one local image is available to the inner observer. Search for
 // another whole with the same image but a different possible continuation.
 function study(limit=7){
  if(!Number.isInteger(limit)||limit<0||limit>7)throw new RangeError('规模应为 0 至 7');
  const worlds=[],totals=[];
  for(let n=0;n<=limit;n++){
   const catalog=GenesisReality.catalog(n,false);
   const total={n,all:catalog.length,pair:0,chain:0,four:0,many:0,max:0};
   for(const [index,rows] of catalog.entries()){
    const g=inspect(rows),many=g.views.some(u=>u.starts>1);
    total.pair+=+(g.max>=2);total.chain+=+(g.max>=3);total.many+=+many;
    total.four+=+(g.max>=4);total.max=Math.max(total.max,g.max);
    worlds.push({n,index,rows,max:g.max,many,readings:g.views.map(u=>[u.code,u.blind,u.ahead,u.depth])})
   }
   totals.push(total)
  }
  return {worlds,totals}
 }
 function matches(worlds,key,centre,blind=false){
  const field=blind?1:0,w=worlds[key],value=w.readings[centre][field],out=[];
  for(const [k,other] of worlds.entries())if(k!==key){
   for(const [i,r] of other.readings.entries())if(r[field]===value)
    out.push({key:k,centre:i,ahead:r[2],depth:r[3]})
  }
  return out
 }
 function layout(g,v,blind=false){
  return signature(g.rows,v,g.views[v].mask,!blind,true)
 }
 function examples({worlds,totals}){
  const depth=Math.max(...totals.map(x=>x.max));
  const key=worlds.findIndex(w=>w.max===depth);
  const g=inspect(worlds[key].rows),end=g.views.find(u=>u.depth===depth);
  const first=end?.stories[0][0],base={key,centre:end?.v};
  let twins,cut;
  if(first!==undefined){
   const view=g.views[first];
   const other=matches(worlds,key,first).find(m=>worlds[m.key].n===g.rows.length&&m.ahead!==view.ahead);
   if(other)twins=[{key,centre:first},other]
  }
  for(const [k,w] of worlds.entries()){
   const view=inspect(w.rows).views.find(u=>!u.past.length&&u.falsePast.length);
   if(!view)continue;
   const other=matches(worlds,k,view.v,true).find(m=>m.depth>1);
   if(other){cut=[{key:k,centre:view.v},other];break}
  }
  return {base,twins,cut}
 }
 globalThis.GenesisStill={inspect,study,matches,examples,layout}
})();
