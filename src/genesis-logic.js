(function(){
 'use strict';
 // The sole operation is a lookup, with no designated truth value. Signal
 // channels and available names are independent of the operation.
 function world(n,seed){
  let s=seed>>>0;
  function pick(max){
   s=(Math.imul(s,1664525)+1013904223)>>>0;
   return Math.floor(s*max/4294967296)
  }
  return {n,table:Array.from({length:n*n},()=>pick(n)),signals:Array.from({length:n},()=>pick(4)),names:1}
 }
 function express({n,names,table}){
  const steps=Array.from({length:n},(_,i)=>names>>i&1?{depth:0}:null);
  let mask=names;
  for(let depth=1;;depth++){
   const old=mask;
   for(let i=0;i<n;i++)if(old>>i&1)for(let j=0;j<n;j++)if(old>>j&1){
    const k=table[i*n+j];
    if(mask>>k&1)continue;
    mask|=1<<k;steps[k]={depth,left:i,right:j}
   }
   if(old===mask)return {mask,steps}
  }
 }
 // Exact BFS over ordered pairs. The unknown is used once. Every side
 // branch of a one-hole term denotes some element of the name closure.
 function compare(w,i,j){
  const {n,signals,table}=w,{mask}=express(w);
  const seen=new Set([i*n+j]),queue=[{a:i,b:j,path:[]}];
  for(let k=0;k<queue.length;k++){
   const {a,b,path}=queue[k];
   if(signals[a]!==signals[b])return path;
   for(let t=0;t<n;t++)if(mask>>t&1)for(const left of [false,true]){
    const x=table[left?t*n+a:a*n+t],y=table[left?t*n+b:b*n+t];
    if(x===y||seen.has(x*n+y))continue;
    seen.add(x*n+y);queue.push({a:x,b:y,path:[...path,{t,left,x,y}]})
   }
  }
  return null
 }
 // Breadth first closure in the algebra of four simultaneous trials.
 // A vector is a complete observation on aa,ab,ba,bb. Reusing one minimal
 // representative is exact here, even when inner terms leave the pair.
 function generate({n,table},a,b,summaryOnly=false){
  if(a===b)throw new RangeError('选择两个不同的状态');
  const nodes=[],patterns=Array(16).fill(-1),seen=new Uint8Array(n**4);
  let size=0,depth=0;
  function offer(u,v,w,z,left,right){
   const k=((u*n+v)*n+w)*n+z;
   if(seen[k])return;
   seen[k]=1;
   const id=nodes.length,values=[u,v,w,z];
   nodes.push({values,depth,left,right});
   let code=0;
   for(const x of values){
    if(x!==a&&x!==b)return;
    code=code*2+(x===b?1:0)
   }
   patterns[code]=id;size++
  }
  offer(a,a,b,b,-1,-1);offer(a,b,a,b,-1,-1);
  let start=0;
  while(start<nodes.length){
   const end=nodes.length;depth++;
   for(let i=0;i<end;i++){
    const x=nodes[i].values;
    for(let j=i<start?start:0;j<end;j++){
     const y=nodes[j].values;
     offer(table[x[0]*n+y[0]],table[x[1]*n+y[1]],table[x[2]*n+y[2]],table[x[3]*n+y[3]],i,j);
     if(summaryOnly&&size===16)return size
    }
   }
   start=end
  }
  return summaryOnly?size:{nodes,patterns,size,a,b}
 }
 function closed(w,a,b){
  for(const x of [a,b])for(const y of [a,b]){
   const v=w.table[x*w.n+y];
   if(v!==a&&v!==b)return false
  }
  return true
 }
 function decode(n,key){
  const table=Array.from({length:n*n},()=>{const v=key%n;key=Math.floor(key/n);return v});
  return {n,table,names:1,signals:Array(n).fill(0)}
 }
 function survey(n){
  if(n!==2&&n!==3)throw new RangeError('仅穷举二或三状态');
  const total=n**(n*n),hist=Array(17).fill(0),examples=[];
  let full=0,indirect=0,example=null;
  for(let key=0;key<total;key++){
   const w=decode(n,key);
   let best=0,pair,inside=false;
   for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
    const size=generate(w,i,j,true);
    if(size>best){best=size;pair=[i,j]}
    if(size===16&&closed(w,i,j))inside=true
   }
   hist[best]++;
   examples[best]??={key,pair};
   if(best===16){
    full++;
    if(!inside){indirect++;example??={key,pair}}
   }
  }
  return {n,total,hist,full,indirect,examples,example}
 }
 // Replay the actual terms outside the two-state experiment. Terms
 // indistinguishable on the four trials may differ elsewhere.
 function infer(w,g){
  const {n,table,signals}=w,{nodes,patterns,a,b}=g;
  const codes=patterns.flatMap((id,c)=>id<0?[]:[c]);
  const trials=[];
  for(let x=0;x<n;x++)for(let y=0;y<n;y++){
   const results=[x,y];
   for(let i=2;i<nodes.length;i++){
    const {left,right}=nodes[i];
    results.push(table[results[left]*n+results[right]])
   }
   const outputs=patterns.map(id=>id<0?null:results[id]);
   trials.push({x,y,outputs,local:(x===a||x===b)&&(y===a||y===b)})
  }
  const laws=[];
  for(const p of codes)for(const q of codes){
   if(p===q)continue;
   let here=0,there=0,fail=null,invalid=false;
   for(const t of trials){
    if(!(signals[t.outputs[p]]&1))continue;
    if(t.local)here++;
    there++;
    if(!(signals[t.outputs[q]]&1)){
     if(t.local){invalid=true;break}
     fail??=t
    }
   }
   // A never observed premise cannot earn a law by vacuity.
   if(here&&!invalid)laws.push({p,q,here,there,fail})
  }
  return {laws,trials}
 }
 globalThis.GenesisLogic={world,express,compare,generate,closed,decode,survey,infer}
})();
