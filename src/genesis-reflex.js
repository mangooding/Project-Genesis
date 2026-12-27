// Six binary differences, the six unordered pairs of four anonymous
// places. Two differences are neighbors if they share an endpoint.
// No input, output, observer, decoder or feedback role enters step().
(function(){
 'use strict';
 const seq=n=>Array.from({length:n},(_,i)=>i),sites=seq(6),states=seq(64);
 const bit=(s,i)=>s>>i&1,toggle=(s,i)=>s^(1<<i),opposite=i=>5-i;
 const neighbors=sites.map(i=>sites.filter(j=>i!==j&&opposite(i)!==j));
 const address=states.map(s=>sites.map(i=>5*bit(s,i)+neighbors[i].reduce((k,j)=>k+bit(s,j),0)));
 function check(x,n){if(!Number.isInteger(x)||x<0||x>=n)throw new RangeError('数值超出范围')}
 function step(rule,state){
  check(rule,1024);check(state,64);
  let next=0;
  for(const i of sites)next|=bit(rule,address[state][i])<<i;
  return next
 }
 function orbit(rule,s){
  check(rule,1024);check(s,64);
  const order=[],seen=new Map();
  while(!seen.has(s)){
   seen.set(s,order.length);order.push(s);s=step(rule,s)
  }
  const start=seen.get(s);
  return {states:order,start,period:order.length-start}
 }
 // Everything below is an external test, never passed back into step.
 // A probe asks whether toggling a alone changes b's next value.
 const reads=(next,s,a,b)=>bit(next[s]^next[toggle(s,a)],b);
 const probes=[];
 for(const a of sites)for(const b of neighbors[a])for(const h of neighbors[b]){
  if(h!==a&&h!==opposite(a))probes.push([a,b,h])
 }
 function level(next,s,a,b,h,c=opposite(a)){
  if(!reads(next,s,a,b))return 0;
  const z=toggle(s,h),x=next[s],w=next[z];
  // Compare two contexts in which b and c have identical first outputs.
  // In one b responds to a, in the other it ignores a. After two updates,
  // c must distinguish those contexts for BOTH values of a, in either code.
  if(reads(next,z,a,b)||bit(x^w,b)||bit(x^w,c))return 1;
  const y=next[x],u=next[w];
  if(!bit(y^u,c)||bit(y^next[next[toggle(s,a)]],c)||bit(u^next[next[toggle(z,a)]],c))return 1;
  // Both records must actually change on the original trajectory.
  // Cancel only b's change, not the whole state. Does c now differ?
  if(!bit(x^s,b)||!bit(y^x,c))return 2;
  const cut=next[toggle(x,b)];
  if(!bit(cut^y,c))return 2;
  // Does c gate a subsequent instance of the very same sensitivity?
  const r=reads(next,y,a,b);
  if(reads(next,toggle(y,c),a,b)===r)return 3;
  // Necessity under the b cut, then rescue by restoring just c.
  if(reads(next,cut,a,b)===r||reads(next,toggle(cut,c),a,b)!==r)return 4;
  return 5
 }
 function audit(rule,s,a,b,h){
  check(rule,1024);check(s,64);
  if(!probes.some(([i,j,k])=>a===i&&b===j&&h===k))throw new RangeError('需要相邻的前两处和独立的背景差异');
  const next=states.map(x=>step(rule,x)),c=opposite(a),z=toggle(s,h);
  const x=next[s],y=next[x],blocked=toggle(x,b),cut=next[blocked];
  const cells=[s,toggle(s,a),z,toggle(z,a)].map(t=>{
   const first=next[t],second=next[first];
   return {s:t,x:first,y:second,source:bit(t,a),context:bit(t,h),out:bit(first,b),
    prior:bit(first,c),record:bit(second,c),r:reads(next,t,a,b)}
  });
  const trials=[y,toggle(y,c),cut,toggle(cut,c)].map(t=>({
   state:t,signal:bit(t,c),off:bit(next[t&~(1<<a)],b),on:bit(next[t|1<<a],b),r:reads(next,t,a,b)
  }));
  return {rule,s,a,b,c,h,level:level(next,s,a,b,h),x,y,blocked,cut,cells,trials}
 }
 function rank(next,s){
  let best=-1,choice=null;
  const counts=seq(6).fill(0);
  for(const p of probes){
   const l=level(next,s,p[0],p[1],p[2]);
   counts[l]++;
   if(l>best){best=l;choice=p}
  }
  return {best,choice,counts}
 }
 function scan(rule,s){
  check(rule,1024);check(s,64);
  return rank(states.map(t=>step(rule,t)),s)
 }
 // Is the correspondence portable beyond the four diagnostic states?
 // A constant relation cannot carry a distinction, even if it agrees.
 function coverage(rule,a,b){
  check(rule,1024);check(a,6);
  if(!neighbors[a].includes(b))throw new RangeError('需要相邻的两处差异');
  const next=states.map(t=>step(rule,t)),c=opposite(a);
  const direct=[],inverse=[];
  let responsive=0;
  for(const t of states){
   const r=reads(next,t,a,b),record=bit(next[next[t]],c);
   responsive+=r;
   (r===record?direct:inverse).push(t)
  }
  return {direct,inverse,responsive,universal:responsive>0&&responsive<64&&(!direct.length||!inverse.length)}
 }
 function study(){
  const counts=seq(6).fill(0),onCycle=seq(6).fill(0),rules=seq(6).fill(0);
  const hits=[],ever=seq(6).fill(0);
  let universal=0;
  for(let rule=0;rule<1024;rule++){
   // All ordered adjacent pairs are equivalent under permutations
   // preserving opposite pairs. State enumeration includes every context.
   if(coverage(rule,0,1).universal)universal++;
   const next=states.map(t=>step(rule,t)),scores=states.map(s=>rank(next,s).best);
   const top=Math.max(...scores);
   for(let l=0;l<=top;l++)rules[l]++;
   for(const s of states){
    const seen=new Set();
    let t=s,peak=scores[s];
    while(!seen.has(t)){seen.add(t);peak=Math.max(peak,scores[t]);t=next[t]}
    for(let l=0;l<=peak;l++)ever[l]++;
    for(let l=0;l<=scores[s];l++){
     counts[l]++;
     if(t===s)onCycle[l]++
    }
    if(scores[s]>=4)hits.push({rule,s,level:scores[s],cycle:t===s})
   }
  }
  return {counts,onCycle,rules,ever,hits,universal}
 }
 globalThis.GenesisReflex=Object.freeze({step,orbit,audit,scan,study,coverage,bit,toggle,opposite,
  qualifies:(next,s,a,b,c,h)=>level(next,s,a,b,h,c)===5,
  neighbors:neighbors.map(a=>a.slice()),probes:probes.map(p=>p.slice())})
})();
