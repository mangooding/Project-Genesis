(function(){
 'use strict';
 const M=GenesisReality;
 function count(x){
  let n=0;
  for(;x;x&=x-1)n++;
  return n
 }
 function pairs(n){
  const out=[];
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)out.push([i,j]);
  return out
 }
 function differences(values,all){
  let mask=0;
  for(const [k,[i,j]] of all.entries())if(values[i]!==values[j])mask|=1<<k;
  return mask
 }
 // Distance counts other witnesses that answer differently about i and j.
 // It survives both global readings of the relation. Distinct twins can be
 // at distance 0. A histogram records no directions, names or coordinates.
 function geometry(rows,all){
  const dist=rows.map(()=>rows.map(()=>0)),hist=rows.map(()=>Array(Math.max(1,rows.length-1)).fill(0));
  for(const [i,j] of all){
   const d=count((rows[i]^rows[j])&~((1<<i)|(1<<j)));
   dist[i][j]=dist[j][i]=d;
   hist[i][d]++;hist[j][d]++
  }
  // Find a shortest subset of distance counts retaining every distinction
  // available to this readout. Ties are shown in increasing column order.
  const cols=hist[0]?.length||0;
  const observed=hist.map(row=>row.join('.')),target=differences(observed,all);
  const masks=Array.from({length:1<<cols},(_,i)=>i).sort((a,b)=>count(a)-count(b));
  for(const mask of masks){
   const fields=Array.from({length:cols},(_,i)=>i).filter(i=>mask>>i&1);
   const codes=hist.map(r=>fields.map(i=>r[i]).join('·'));
   if(differences(codes,all)===target)return {dist,fields,codes,shadow:observed.sort().join('/')}
  }
 }
 function single(roles,i){return roles.indexOf(roles[i])===roles.lastIndexOf(roles[i])}
 // Positions are only potential references. Test every subset in isolation,
 // without relying on identities in the ambient relation. Empty and singleton
 // readings remain admissible. Maximality is an optional comparison filter.
 function readings(rows,dual){
  const valid=[],maximal=[];
  for(let mask=(1<<rows.length)-1;mask>=0;mask--){
   let r=rows;
   for(let i=rows.length-1;i>=0;i--)if(!(mask>>i&1))r=M.omit(r,i);
   const {roles,key}=M.identify(r,dual);
   if(new Set(roles).size!==r.length)continue;
   const type=r.length+'-'+key;
   valid.push({mask,type});
   if(r.length>=2&&!maximal.some(x=>(x.mask&mask)===mask))maximal.push({mask,type})
  }
  const types=new Set(maximal.map(x=>x.type)).size;
  const shared=maximal.length?maximal.reduce((m,x)=>m&x.mask,maximal[0].mask):0;
  return {valid,maximal,types,shared}
 }
 function inspect(rows,dual=true){
  const {key,roles}=M.identify(rows,dual),n=rows.length,all=pairs(n),diff=differences(roles,all);
  const alone=roles.map((_,i)=>single(roles,i));
  const edits=all.map(([i,j])=>{
   const alt=M.identify(M.flip(rows,i,j),dual);
   const next=differences(alt.roles,all);
   return {i,j,key:alt.key,roles:alt.roles,gain:next&~diff,loss:diff&~next}
  });
  const stable=edits.reduce((mask,e)=>mask&~e.loss,diff);
  // Only the counterfactual comparison aligns slots across two possibilities.
  // A dependency i -> j means j ceases to be unique when i is omitted.
  const hidden=rows.map((_,i)=>{
   const alt=M.identify(M.omit(rows,i),dual);
   return roles.map((_,j)=>j===i?null:alt.roles[j-(j>i?1:0)])
  });
  const depends=hidden.map(r=>r.map((_,j)=>alone[j]&&!single(r,j)));
  let oneWay=0,mutual=0;
  for(const [i,j] of all){
   if(depends[i][j]!==depends[j][i])oneWay++;
   else if(depends[i][j])mutual++
  }
  return {key,rows,roles,types:new Set(roles).size,unique:alone.filter(Boolean).length,
   diff,edits,stable,hidden,depends,oneWay,mutual,readings:readings(rows,dual),...geometry(rows,all)}
 }
 function survey(n,dual=true){
  const worlds=M.catalog(n,dual).map(r=>inspect(r,dual));
  const byKey=new Map(worlds.map(w=>[w.key,w])),shadows=new Map();
  for(const w of worlds){
   if(!shadows.has(w.shadow))shadows.set(w.shadow,[]);
   shadows.get(w.shadow).push(w.key)
  }
  // Order is derived *after* enumeration. Keep an arrow only for strict
  // refinement under an elementary edit, with no previously lost distinction.
  // Every such comparison can also be read backwards.
  for(const w of worlds.slice().sort((a,b)=>count(a.diff)-count(b.diff))){
   w.matches=shadows.get(w.shadow);
   w.depth=0;
   for(const e of w.edits)if(e.loss&&!e.gain)w.depth=Math.max(w.depth,1+byKey.get(e.key).depth)
  }
  const summary={n,total:worlds.length,full:worlds.filter(w=>n>1&&w.unique===n).length,
   robust:worlds.filter(w=>w.stable!==0).length,asymmetric:worlds.filter(w=>w.oneWay>0).length,
   shadows:shadows.size,longest:Math.max(...worlds.map(w=>w.depth))};
  return {worlds,summary}
 }
 globalThis.GenesisRealityStudy={count,pairs,inspect,survey}
})();
