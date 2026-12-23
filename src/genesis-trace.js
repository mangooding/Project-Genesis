(function(){
 'use strict';
 const {width:W,height:H}=GenesisModel,N=W*H;
 const {threshold,measure}=GenesisMetrics;
 const before=4,after=5;
 // Read the fields after evolution. No mask or condition feeds back into the world.
 function inspect(f,cells,wrap){
  const area=cells.length;
  let light=0,converted=0,spent=0,rim=0;
  for(const i of cells){
   light+=f.light[i];converted+=f.converted[i];spent+=f.spent[i];
   if(i%W?f.light[i-1]<threshold:!wrap||f.light[i+W-1]<threshold)rim++;
   if(i%W<W-1?f.light[i+1]<threshold:!wrap||f.light[i-W+1]<threshold)rim++;
   if(i>=W?f.light[i-W]<threshold:!wrap||f.light[i+N-W]<threshold)rim++;
   if(i<N-W?f.light[i+W]<threshold:!wrap||f.light[i+W-N]<threshold)rim++
  }
  const compact=rim?4*Math.PI*area/(rim*rim):0;
  const turnover=Math.min(converted,spent)/light;
  const bounded=area>=12&&area<=N/40&&compact>=.18;
  const live=bounded&&turnover>=.5;
  return {t:f.t,cells,area,light,converted,spent,compact,turnover,bounded,live,prev:[],next:[]}
 }
 function follow(u,forward){
  const links=forward?u.next:u.prev;
  if(links.length!==1)return null;
  const {a,b,n}=links[0],v=forward?b:a;
  if(!v.live||a.next.length!==1||b.prev.length!==1||2*n<Math.max(a.area,b.area))return null;
  return v
 }
 function chain(first,forward){
  const nodes=[];
  for(let u=first;u;u=follow(u,forward))nodes.push(u);
  return forward?nodes:nodes.reverse()
 }
 function scan(frames,wrap=true){
  let last=new Array(N),next=new Array(N);
  const events=[],history=[],stats=[];
  let lastT;
  for(const f of frames){
   if(lastT!==undefined&&f.t!==lastT+1)last.fill(undefined);
   lastT=f.t;
   next.fill(undefined);
   const nodes=[],overlap=new Map();
   measure(f.light,W,H,wrap,cells=>{
    const b=inspect(f,cells,wrap);nodes.push(b);
    overlap.clear();
    for(const i of cells){
     const a=last[i];
     if(a)overlap.set(a,(overlap.get(a)||0)+1);
     next[i]=b
    }
    for(const [a,n] of overlap){
     const edge={a,b,n};a.next.push(edge);b.prev.push(edge)
    }
   });
   history.push(nodes);
   stats.push({count:nodes.length,bounded:nodes.filter(u=>u.bounded).length,active:nodes.filter(u=>u.live).length});
   [last,next]=[next,last]
  }
  let splits=0;
  for(const nodes of history)for(const u of nodes){
   if(u.next.length!==2)continue;
   const [x,y]=u.next;
   if(!u.next.every(({b,n})=>b.prev.length===1&&2*n>=b.area&&5*n>=u.area))continue;
   if((x.n+y.n)<.6*u.area)continue;
   splits++;
   if(!u.live||!x.b.live||!y.b.live)continue;
   const parents=chain(u,false);
   if(parents.length<before)continue;
   const left=chain(x.b,true),right=chain(y.b,true);
   if(Math.min(left.length,right.length)<after)continue;
   events.push({t:u.t+1,parents,left,right,depth:1})
  }
  // Count only uninterrupted chains, never assign an origin through a merger.
  const byParent=new Map(events.map(e=>[e.parents[0],e]));
  for(let i=events.length-1;i>=0;i--){
   const e=events[i];
   e.children=[byParent.get(e.left[0]),byParent.get(e.right[0])].filter(Boolean);
   e.depth=1+Math.max(0,...e.children.map(c=>c.depth))
  }
  return {events,splits,stats,history}
 }
 // Resolve ties by scan order and fill the time between consecutive splits.
 function lineage(first){
  const path=[],rows=new Map();
  for(let e=first;e;e=e.children.find(c=>c.depth===e.depth-1)){
   path.push(e);
   for(const node of e.parents){
    if(node.t>=first.t-before&&!rows.has(node.t))rows.set(node.t,[node])
   }
   for(let i=0;i<after;i++)rows.set(e.t+i,section(e,e.t+i))
  }
  return {path,rows,end:path.at(-1).t+after-1}
 }
 function section(event,t){
  if(t<event.t-before||t>=event.t+after)return [];
  const i=t-event.t;
  return i<0?[event.parents.at(i)]:[event.left[i],event.right[i]]
 }
 function overlap(event,f){
  return section(event,f.t).map(u=>{
   let hit=0;
   for(const i of u.cells)if(f.light[i]>=threshold)hit++;
   return {hit,area:u.area}
  })
 }
 function intervention(event,mode,wrap=true){
  const cells=event.parents.at(-before).cells;
  if(mode==='remove')return cells.slice();
  if(mode==='alone'){
   const keep=new Set(cells);
   return Array.from({length:N},(_,i)=>i).filter(i=>!keep.has(i))
  }
  if(mode!=='half')throw new RangeError('Unknown intervention');
  // Cut along x, unwrapping the local neighbourhood around its first cell.
  const anchor=cells[0]%W;
  const x=i=>wrap?(i-anchor+W*1.5)%W:i%W;
  return Array.from(cells).sort((a,b)=>x(a)-x(b)||a-b).slice(0,Math.floor(cells.length/2))
 }
 // Recreate the exact pre-intervention state, including the unrounded fields.
 function fork(config,event,mode){
  const g=GenesisModel.create(config),start=event.t-before;
  const indices=intervention(event,mode,config.infinity);
  const end=mode==='alone'?GenesisModel.limit:event.t+after-1;
  let t=0;
  return {start,end,advance(){
   if(t>=end)throw new RangeError('End of comparison');
   const f=g.advance();
   return ++t===start?g.erase(indices):f
  }}
 }
 globalThis.GenesisTrace={scan,before,after,section,lineage,overlap,intervention,fork}
})();
