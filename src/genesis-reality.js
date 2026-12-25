(function(){
 'use strict';
 // The bits are storage, not names. A possibility is the entire equivalence
 // class of a finite symmetric, loopless yes/no relation, including n = 0.
 const spaces=new Map();
 function size(n){
  if(!Number.isInteger(n)||n<0||n>7)throw new RangeError('规模应为 0 到 7 的整数')
 }
 function bit(i,j){
  return i<j?1<<(j*(j-1)/2+i):1<<(i*(i-1)/2+j)
 }
 function encode(rows){
  const n=rows.length;
  size(n);
  let mask=0;
  for(let i=0;i<n;i++){
   const x=rows[i];
   if(!Number.isInteger(x)||x<0||x>=1<<n||(x>>i&1))throw new RangeError('需要无自环的二元关系');
   for(let j=0;j<i;j++){
    if((x>>j&1)!==(rows[j]>>i&1))throw new RangeError('关系应对称');
    if(x>>j&1)mask|=bit(i,j)
   }
  }
  return mask
 }
 function decode(n,mask){
  const rows=Array(n).fill(0);
  for(let i=1;i<n;i++)for(let j=0;j<i;j++)if(mask&bit(i,j)){
   rows[i]|=1<<j;rows[j]|=1<<i
  }
  return rows
 }
 function permutations(n){
  const p=[],out=[];
  function visit(used){
   if(p.length===n){
    let inverse=0;
    const moves=[];
    for(let i=0;i<n;i++){
     inverse|=i<<(3*p[i]);
     for(let j=0;j<i;j++)moves.push(bit(p[i],p[j]))
    }
    out.push({inverse,moves});return
   }
   for(let i=0;i<n;i++)if(!(used>>i&1)){
    p.push(i);visit(used|1<<i);p.pop()
   }
  }
  visit(0);return out
 }
 // A packed inverse transports the canonical roles back to the caller.
 function merge(roles,inverse){
  for(let i=0;i<roles.length;i++){
   const a=roles[i],b=roles[(inverse>>3*i)&7];
   if(a!==b)for(let j=0;j<roles.length;j++)if(roles[j]===a||roles[j]===b)roles[j]=Math.min(a,b)
  }
 }
 function space(n){
  size(n);
  if(spaces.has(n))return spaces.get(n);
  const count=1<<(n*(n-1)/2),full=count-1,perms=permutations(n);
  const leader=new Int32Array(count).fill(-1),back=new Int32Array(count);
  const classes=new Map();
  for(let k=0;k<count;k++){
   if(leader[k]>=0)continue;
   const roles=Array.from({length:n},(_,i)=>i);
   for(const {inverse,moves} of perms){
    let target=0;
    for(let t=k;t;t&=t-1)target|=moves[31-Math.clz32(t&-t)];
    leader[target]=k;back[target]=inverse;
    if(target===k)merge(roles,inverse)
   }
   const both=roles.slice();
   // For a self-complementary relation all reversing permutations are a
   // single coset. One reversal plus the ordinary automorphisms suffices.
   if(leader[full^k]===k)merge(both,back[full^k]);
   classes.set(k,{roles,both})
  }
  const s={leader,back,classes,full};
  spaces.set(n,s);return s
 }
 function catalog(n,dual=false){
  const {classes,leader,full}=space(n),out=[];
  for(const k of classes.keys())if(!dual||k<=leader[full^k])out.push(decode(n,k));
  return out
 }
 function identify(rows,dual=false){
  const mask=encode(rows),{leader,back,classes,full}=space(rows.length);
  const x=dual&&leader[full^mask]<leader[mask]?full^mask:mask;
  const key=leader[x],p=back[x],group=classes.get(key);
  const partition=dual?group.both:group.roles;
  const roles=partition.map((_,i)=>partition[p>>3*i&7]);
  return {key,roles}
 }
 function flip(rows,i,j){
  const x=rows.slice();x[i]^=1<<j;x[j]^=1<<i;return x
 }
 function omit(rows,i){
  const lo=(1<<i)-1;
  return rows.filter((_,j)=>i!==j).map(x=>(x&lo)|((x>>1)&~lo))
 }
 globalThis.GenesisReality={catalog,identify,flip,omit}
})();
