// Inputs are anonymous experiences and symmetric overlaps. Numbers name
// array positions only. No owner, direction, identity or partition is input.
(function(){
 'use strict';
 const seq=n=>Array.from({length:n},(_,i)=>i);
 function bits(x){
  const list=[];
  for(;x;x&=x-1)list.push(31-Math.clz32(x&-x));
  return list
 }
 function check(rows,k){
  if(!Number.isInteger(k)||k<3||k>8||!Array.isArray(rows)||rows.length>8)
   throw new RangeError('只接受 0 至 8 段体验和 3 至 8 的印证规模');
  const n=rows.length;
  for(let i=0;i<n;i++){
   const m=rows[i];
   if(!Number.isInteger(m)||m<0||m>=1<<n||(m>>i&1)||bits(m).some(j=>!(rows[j]>>i&1)))
    throw new RangeError('重叠关系必须对称，不允许自环')
  }
 }
 // Each experience can certify k-cliques in its neighborhood. Grow by
 // intersection: a new member must overlap every member already present.
 // Ordering avoids sending the same certificate multiple times.
 function collect(rows,k){
  const cells=[];
  function extend(mask,available,need){
   if(!need){cells.push(mask);return}
   while(available){
    const low=available&-available;
    available^=low;
    extend(mask|low,available&rows[31-Math.clz32(low)],need-1)
   }
  }
  extend(0,(1<<rows.length)-1,k);
  // k-clique percolation. Share one face to exchange a single member.
  // Only certificates are partitioned. Experiences need not be.
  const faces=new Map(),links=cells.map(()=>[]);
  cells.forEach((m,i)=>{
   for(const v of bits(m)){
    const face=m^(1<<v),first=faces.get(face);
    if(first===undefined)faces.set(face,i);
    else {links[first].push(i);links[i].push(first)}
   }
  });
  const seen=new Set(),groups=[],families=[];
  for(let i=0;i<cells.length;i++){
   if(seen.has(i))continue;
   const queue=[i],family=[];
   let group=0;
   seen.add(i);
   for(const a of queue){
    family.push(cells[a]);group|=cells[a];
    for(const b of links[a])if(!seen.has(b)){seen.add(b);queue.push(b)}
   }
   groups.push(group);families.push(family)
  }
  return {cells,groups,families}
 }
 // Color refinement starts without names or group memberships. Codes
 // denote equality within one round only, never persistent identities.
 const bag=(mask,colors)=>bits(mask).map(i=>colors[i]).sort((a,b)=>a-b).join(',');
 function refine(rows){
  const history=[rows.map(()=>0)];
  let classes=rows.length?1:0;
  while(classes<rows.length){
   const c=history[history.length-1];
   const keys=rows.map((m,i)=>c[i]+'|'+bag(m,c));
   const palette=[...new Set(keys)].sort();
   if(palette.length===classes)break;
   history.push(keys.map(s=>palette.indexOf(s)));classes=palette.length
  }
  return history
 }
 function inspect(input,k=3){
  check(input,k);
  const rows=input.slice(),n=rows.length,all=(1<<n)-1;
  const {cells,groups,families}=collect(rows,k),colors=refine(rows),pairs=[];
  const views=seq(n).map(i=>{
   const homes=seq(groups.length).filter(j=>groups[j]>>i&1);
   let inside=homes.length?all:0,any=0;
   for(const j of homes){inside&=groups[j];any|=groups[j]}
   return {homes,inside,maybe:any^inside,outside:homes.length?all^any:0}
  });
  const signs=groups.map(m=>colors.map(c=>bag(m,c)));
  groups.forEach((mask,b)=>{
   for(let a=0;a<b;a++){
    const split=signs[a].findIndex((s,r)=>s!==signs[b][r]);
    pairs.push({a,b,split,shared:mask&groups[a]})
   }
  });
  return {rows,n,k,groups,families,cells,views,colors,pairs,signs,
   shared:views.filter(v=>v.homes.length>1).length,free:views.filter(v=>!v.homes.length).length}
 }
 // Remove the incident overlaps of each member in turn. Require exact
 // recovery of the remainder, without presuming a surviving identity.
 function loss(rows,k=3){
  check(rows,k);
  const groups=collect(rows,k).groups,kept=groups.map(()=>0);
  for(let i=0;i<rows.length;i++){
   const bit=1<<i;
   if(!groups.some(m=>m&bit))continue;
   const cut=rows.map((m,j)=>i===j?0:m&~bit);
   const after=collect(cut,k).groups;
   groups.forEach((m,j)=>{if((m&bit)&&after.includes(m^bit))kept[j]|=bit})
  }
  return kept
 }
 function study(){
  // Exhaust the same anonymous inputs as the earlier static experiment.
  // Count each isomorphism class once, including the empty graph.
  return seq(8).map(n=>{
   const graphs=GenesisReality.catalog(n,false);
   const r={n,total:graphs.length,zero:0,one:0,many:0,shared:0,distinct:0,robust:0};
   for(const rows of graphs){
    const g=inspect(rows);
    r[g.groups.length===0?'zero':g.groups.length===1?'one':'many']++;
    if(g.shared)r.shared++;
    if(g.pairs.some(p=>p.split>=0))r.distinct++;
    if(g.groups.length&&loss(rows).some((m,j)=>m===g.groups[j]))r.robust++
   }
   return r
  })
 }
 globalThis.GenesisWe=Object.freeze({bits,inspect,loss,study})
})();
