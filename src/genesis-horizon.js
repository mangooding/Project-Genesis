(function(){
 'use strict';
 // Only realized shapes get IDs. Index order is topological, never a
 // catalogue of future shapes. An absent component keeps its identity.
 function initial(n=1){
  if(!Number.isInteger(n)||n<0||n>3)throw new RangeError('初始素点数应为 0 到 3');
  return {parts:Array(n).fill(null),live:Array.from({length:n},(_,i)=>i)}
 }
 const ordered=s=>Array.from(s).sort((a,b)=>a-b);
 function toggle(s,i){if(s.has(i))s.delete(i);else s.add(i)}
 function contact(w,i,j){
  const live=new Set(w.live);
  if(!live.has(i)||!live.has(j))throw new RangeError('接触需要在场的两端');
  if(i>j)[i,j]=[j,i];
  let parts=w.parts,k=parts.findIndex(p=>p&&p[0]===i&&p[1]===j);
  if(k<0){k=parts.length;parts=[...parts,[i,j]]}
  toggle(live,k);
  return {parts,live:ordered(live)}
 }
 function fire(w,k){
  if(!w.parts[k]||!w.live.includes(k))throw new RangeError('只能激发在场的结');
  const live=new Set(w.live);
  for(const x of w.parts[k])toggle(live,x);
  return {parts:w.parts,live:ordered(live)}
 }
 // With contacts suspended only smaller constituent shapes can be
 // switched. Descent through identical children has no effect.
 function components(parts,edges){
  const root=parts.map((_,i)=>i);
  let rank=0;
  for(const k of edges){
   const [i,j]=parts[k],x=root[i],y=root[j];
   if(x===y)continue;
   rank++;
   for(let t=0;t<root.length;t++)if(root[t]===y)root[t]=x
  }
  return {rank,root}
 }
 function inspect({parts,live}){
  const all=new Set(live),awake=new Set(live),parent=parts.map(()=>-1);
  for(let k=parts.length-1;k>=0;k--){
   if(!all.has(k)||!parts[k])continue;
   const [i,j]=parts[k];all.add(i);all.add(j);
   if(!awake.has(k)||i===j)continue;
   for(const x of parts[k])if(!awake.has(x)){awake.add(x);parent[x]=k}
  }
  const valid=k=>parts[k]&&parts[k][0]!==parts[k][1];
  const domain=ordered(all),available=live.filter(valid),usable=ordered(awake).filter(valid);
  const {rank,root}=components(parts,usable),now=components(parts,available).rank;
  return {domain,available,usable,parent,rank,root,now}
 }
 // Every edge in the wakeable graph can be executed in isolation. Activate
 // its missing ancestors, fire the target, then reverse the preparation.
 // The target cannot change a parent because its two children are older.
 function plan(w,i,j){
  if(i===j)return [];
  const {parts}=w,{usable,available,root,parent}=inspect(w);
  if(root[i]===undefined||root[i]!==root[j])return null;
  const edges=[...new Set([...available,...usable])];
  const path=new Map([[i,[]]]);
  for(const [v,trail] of path){
   if(v===j)break;
   for(const k of edges){
    const [x,y]=parts[k];
    if(v!==x&&v!==y)continue;
    const u=v===x?y:x;
    if(!path.has(u))path.set(u,[...trail,k])
   }
  }
  if(!path.has(j))return null;
  const out=[],active=new Set(w.live);
  function use(k){
   if(!active.has(k))throw new Error('未能唤醒所需的结');
   out.push(k);
   for(const v of parts[k])toggle(active,v)
  }
  // Younger (higher-index) edges go last. Earlier target flips therefore
  // cannot put a later edge or one of its activating ancestors to sleep.
  for(const k of path.get(j).slice().sort((x,y)=>x-y)){
   const chain=[];
   for(let s=k;!active.has(s);s=parent[s]){
    if(parent[s]<0)throw new Error('缺少激发路径');
    chain.push(s)
   }
   const prep=[];
   for(const s of chain.reverse())if(!active.has(s)){use(parent[s]);prep.push(parent[s])}
   use(k);
   for(const s of prep.reverse())use(s)
  }
  return out
 }
 function step(w,move){
  const {i,j}=move;
  const next=move.kind==='fire'?fire(w,move.k):contact(w,i,j);
  const k=move.kind==='fire'?move.k:next.parts.findIndex(p=>p&&p[0]===Math.min(i,j)&&p[1]===Math.max(i,j));
  const [x,y]=next.parts[k],before=inspect(w),after=inspect(next);
  const delta=after.rank-before.rank;
  const type=move.kind==='fire'?(x===y?'cancel':'fire'):
    delta>0?'expand':delta<0?'shrink':x===y?'cancel':next.live.includes(k)?'shortcut':'redundant';
  return {w:next,event:{kind:move.kind,i:x,j:y,k,delta,type,created:k===w.parts.length,
   added:move.kind==='contact'&&next.live.includes(k),nowDelta:after.now-before.now}}
 }
 function choices(w,{self=true,contacts=true}={}){
  const joins=[],fires=[];
  for(const i of w.live){
   if(w.parts[i])fires.push({kind:'fire',k:i});
   if(contacts)for(const j of w.live)if(i<j||(self&&i===j))joins.push({kind:'contact',i,j})
  }
  return {joins,fires}
 }
 function run({seed=1,n=1,steps=24,self=true,contacts=true}={}){
  const frames=[{w:initial(n),event:null}];
  let s=seed>>>0;
  const pick=max=>{
   s=(Math.imul(s,1664525)+1013904223)>>>0;
   return Math.floor(s*max/4294967296)
  };
  for(let t=0;t<steps;t++){
   const {joins,fires}=choices(frames.at(-1).w,{self,contacts});
   if(!joins.length&&!fires.length)break;
   const pool=joins.length&&(!fires.length||!pick(2))?joins:fires;
   frames.push(step(frames.at(-1).w,pool[pick(pool.length)]))
  }
  return frames
 }
 // Enumerate histories, not distinct universes. No trajectory is sampled
 // or pruned. A stalled history is terminal and has no extension.
 function survey({n=1,limit=5,self=true,contacts=true}={}){
  if(!Number.isInteger(limit)||limit<0||limit>6)throw new RangeError('最多枚举六次事件');
  const rows=Array.from({length:limit+1},(_,t)=>({t,histories:0,open:0,latent:0,peak:0,first:0,stalled:0}));
  function visit(w,t,seen){
   const row=rows[t],{rank,now}=inspect(w);
   row.histories++;
   if(rank>0){row.open++;if(!seen)row.first++}
   if(rank>now)row.latent++;
   row.peak=Math.max(row.peak,rank);
   const {joins,fires}=choices(w,{self,contacts});
   if(!joins.length&&!fires.length)row.stalled++;
   if(t===limit)return;
   for(const {i,j} of joins)visit(contact(w,i,j),t+1,seen||rank>0);
   for(const {k} of fires)visit(fire(w,k),t+1,seen||rank>0)
  }
  visit(initial(n),0,false);return rows
 }
 globalThis.GenesisHorizon={initial,contact,fire,inspect,plan,step,run,choices,survey}
})();
