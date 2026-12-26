// Only the bare symmetric difference relation enters the walk counts.
// Test every possible location. No signal has a recipient or a meaning.
(function(){
 'use strict';
 const limit=12,seq=n=>Array.from({length:n},(_,i)=>i);
 function bits(mask){
  const a=[];
  for(;mask;mask&=mask-1)a.push(31-Math.clz32(mask&-mask));
  return a
 }
 function check(rows){
  if(!Array.isArray(rows)||rows.length>8)throw new RangeError('仅接受零至八个位置');
  for(let i=0;i<rows.length;i++){
   const m=rows[i];
   if(!Number.isInteger(m)||m<0||m>=1<<rows.length||(m>>i&1)||bits(m).some(j=>!(rows[j]>>i&1)))
    throw new RangeError('需要无自环的对称差异关系')
  }
 }
 function site(rows,i){
  if(!Number.isInteger(i)||i<0||i>=rows.length)throw new RangeError('位置超出范围')
 }
 function depth(L){
  if(!Number.isInteger(L)||L<2||L>limit)throw new RangeError('只接受 2 至 12 步')
 }
 function inspect(input,back=false){
  check(input);
  const rows=input.slice(),n=rows.length,neighbors=rows.map(bits);
  // Count walks ending at each directed edge. The first and last steps
  // need not be distinct. Only consecutive steps may cancel. Slots 0 and
  // 1 contain no signal; reserve one extra length for a held-out test.
  const traces=seq(n).map(v=>{
   const trace=Array(limit+2).fill(0);
   let incoming=new Float64Array(n*n),out=new Float64Array(n*n);
   for(const w of neighbors[v])incoming[v*n+w]=1;
   for(let d=2;d<=limit+1;d++){
    for(let i=0;i<n;i++){
     let all=0;
     for(const u of neighbors[i])all+=incoming[u*n+i];
     for(const j of neighbors[i]){
      const value=all-(back?0:incoming[j*n+i]);
      out[i*n+j]=value;
      if(j===v)trace[d]+=value
     }
    }
    const tmp=incoming;incoming=out;out=tmp
   }
   return trace
  });
  return {n,rows,traces,back}
 }
 function leaf(rows,v){
  check(rows);site(rows,v);
  const n=rows.length;
  if(n===8)throw new RangeError('最多八个位置');
  const changed=rows.slice();changed[v]|=1<<n;changed.push(1<<v);
  return changed
 }
 function firstDiff(a,b,L=limit){
  for(let d=2;d<=L;d++)if(a[d]!==b[d])return d;
  return -1
 }
 function flip(rows,i,j,back=false){
  check(rows);site(rows,i);site(rows,j);
  if(i===j)throw new RangeError('不可选择自环');
  const before=inspect(rows,back),changed=rows.slice();
  changed[i]^=1<<j;changed[j]^=1<<i;
  const after=inspect(changed,back);
  const first=before.traces.map((t,v)=>firstDiff(t,after.traces[v]));
  // Compare places the edit did not touch, without declaring either a
  // subject. Require both to register the change within the window.
  const pairs=[];
  for(let a=0;a<rows.length;a++)for(let b=a+1;b<rows.length;b++){
   if(a===i||b===i||a===j||b===j||first[a]<0||first[b]<0)continue;
   const split=firstDiff(after.traces[a],after.traces[b]);
   const prior=firstDiff(before.traces[a],before.traces[b]);
   const start=Math.max(first[a],first[b],split);
   if(split>=0&&(prior<0||start<prior))pairs.push({a,b,split,start,prior})
  }
  return {before,after,first,pairs}
 }
 // A single checkable walk. Memoize failed suffixes rather than building
 // an exponentially large list. An optional edge must occur in the walk.
 function path(rows,v,d,back=false,edge=null){
  check(rows);site(rows,v);depth(d);
  const miss=new Set(),list=rows.map(bits);
  function walk(last,at,left,used){
   if(!left)return used&&at===v?[v]:null;
   const key=[last,at,left,used].join('.');
   if(miss.has(key))return null;
   for(const w of list[at]){
    if(!back&&w===last)continue;
    const next=used||(at===edge[0]&&w===edge[1])||(at===edge[1]&&w===edge[0]);
    const rest=walk(at,w,left-1,next);
    if(rest)return [at,...rest]
   }
   miss.add(key);return null
  }
  return walk(-1,v,d,!edge)
 }
 // Only this external comparison uses an atlas. Positions equivalent by
 // a relabeling of the entire graph contribute a single rooted candidate.
 function catalog(back=false){
  const worlds=[];
  for(let n=0;n<=7;n++)for(const [index,rows] of GenesisReality.catalog(n,false).entries()){
   const g=inspect(rows,back),roles=GenesisReality.identify(rows,false).roles;
   const reps=seq(n).filter(v=>roles.indexOf(roles[v])===v);
   worlds.push({...g,index:index+1,roles,reps})
  }
  return worlds
 }
 function blind(worlds,trace,L){
  depth(L);
  let hits=0,roots=0;
  const next=new Set(),examples=[];
  // Neither size, edges, test site nor the readout at L+1 is passed in.
  for(const g of worlds){
   let match=false;
   for(const v of g.reps){
    const t=g.traces[v];
    if(firstDiff(trace,t,L)!==-1)continue;
    if(!match){hits++;match=true}
    roots++;next.add(t[L+1]);
    if(examples.length<3)examples.push({n:g.n,index:g.index,rows:g.rows,v,next:t[L+1]})
   }
  }
  return {worlds:hits,roots,next:[...next].sort((a,b)=>a-b),examples}
 }
 function census(worlds,L){
  depth(L);
  const freq=new Map(),signature=t=>t.slice(2,L+1).join('/');
  for(const g of worlds)for(const v of g.reps){
   const key=signature(g.traces[v]);freq.set(key,(freq.get(key)||0)+1)
  }
  const rows=seq(8).map(n=>({n,total:0,signal:0,apart:0,unique:0}));
  for(const g of worlds){
   const r=rows[g.n];r.total++;
   if(g.traces.some(t=>t.slice(2,L+1).some(Boolean)))r.signal++;
   const byDegree=new Map();
   let apart=false,unique=false;
   g.traces.forEach((t,i)=>{
    const k=signature(t),d=bits(g.rows[i]).length;
    if(byDegree.has(d)&&byDegree.get(d)!==k)apart=true;
    if(freq.get(k)===1)unique=true;
    byDegree.set(d,k)
   });
   if(apart)r.apart++;
   if(unique)r.unique++
  }
  return rows
 }
 globalThis.GenesisSpark=Object.freeze({inspect,bits,leaf,firstDiff,flip,path,catalog,blind,census,limit})
})();
