// The same instantaneous local law as experiment 32. Only the
// neighborhood changes. A trajectory never receives any test result.
(function(){
 'use strict';
 const {qualifies,bit,toggle}=GenesisReflex;
 const seq=n=>Array.from({length:n},(_,i)=>i);
 function check(v,top){
  if(!Number.isInteger(v)||v<0||v>=top)throw new RangeError('参数超出范围')
 }
 function layout(n,d){
  check(n,12);check(d,n);check(n-6,6);check(d-2,Math.floor((n-1)/2)-1);
  const size=1<<n,sites=seq(n),neighbors=sites.map(i=>[1,d,n-1,n-d].map(k=>(i+k)%n));
  const probes=[];
  for(const a of sites)for(const b of neighbors[a])for(const c of neighbors[b]){
   if(c===a||neighbors[a].includes(c))continue;
   for(const h of neighbors[b])if(h!==a&&h!==c)probes.push([a,b,c,h])
  }
  // Rotating all sites conjugates the update and every intervention.
  // Precompute one row per rotation class. Restore labeled totals by weight.
  const reps=[],seen=new Uint8Array(size);
  const turn=s=>((s<<1)&(size-1))|(s>>(n-1));
  for(let s=0;s<size;s++)if(!seen[s]){
   const copies=[];
   for(let t=s;!seen[t];t=turn(t)){seen[t]=1;copies.push(t)}
   const address=sites.map(i=>5*bit(s,i)+neighbors[i].reduce((z,j)=>z+bit(s,j),0));
   reps.push({s,copies,address})
  }
  return {n,d,size,neighbors,probes,reps,turn}
 }
 function machine(graph,rule){
  check(rule,1024);
  const {n,d,size,neighbors,probes,reps,turn}=graph;
  const next=new Uint16Array(size);
  for(const {address,copies} of reps){
   let y=0;
   for(let i=0;i<n;i++)y|=bit(rule,address[i])<<i;
   for(const s of copies){next[s]=y;y=turn(y)}
  }
  function step(s){check(s,size);return next[s]}
  function orbit(s){
   check(s,size);
   const states=[],seen=new Map();
   while(!seen.has(s)){
    seen.set(s,states.length);states.push(s);s=next[s]
   }
   const start=seen.get(s);
   return {states,start,period:states.length-start}
  }
  // All faster and slower readings use the unmodified trajectory.
  const jumps=[null,next];
  function events(s,stride=1){
   check(s,size);check(stride,9);check(stride-1,8);
   while(jumps.length<=stride)jumps.push(jumps[jumps.length-1].map(x=>next[x]));
   const table=jumps[stride],found=[];
   for(const p of probes)if(qualifies(table,s,p[0],p[1],p[2],p[3]))found.push(p);
   return found
  }
  const marked=new Int8Array(size);
  function active(s){
   if(!marked[s]){
    marked[s]=-1;
    for(const p of probes)if(qualifies(next,s,p[0],p[1],p[2],p[3])){marked[s]=1;break}
   }
   return marked[s]===1
  }
  function fate(s,original){
   const path=orbit(s),loop=path.states.slice(path.start);
   return {...path,loop,live:loop.some(active),returns:loop.includes(original)}
  }
  function test(s,p){
   check(s,size);
   if(!Array.isArray(p)||p.length!==4||!events(s).some(q=>q.every((v,i)=>p[i]===v)))
    throw new RangeError('这里没有指定的完整自读事件');
   const [,b,c]=p,x=next[s],y=next[x];
   // One intervention only. From the second step onward no further help.
   const erase=toggle(y,c),cut=next[toggle(x,b)],rescue=toggle(cut,c);
   const paths=[y,erase,cut,rescue].map(t=>fate(t,s));
   const repeat=paths[0].returns;
   const kept=repeat&&!paths[1].live&&!paths[2].live&&paths[3].returns;
   return {s,p,x,y,erase,cut,rescue,paths,repeat,kept}
  }
  // Require two non-overlapping windows on the SAME cycle. In each
  // direction test the partner's actual event at its expected offset.
  function relay(left,right,gap){
   if(gap<3||left.p[2]===right.p[2]||!left.kept||!right.kept)return false;
   const reaches=t=>{
    for(let i=2;i<gap;i++)t=next[t];
    return qualifies(next,t,...right.p)
   };
   return !reaches(left.erase)&&!reaches(left.cut)&&reaches(left.rescue)
  }
  function partner(t){
   if(!t.kept)return null;
   const cycle=orbit(t.s).states;
   for(let gap=3;gap<=cycle.length-3;gap++){
    const s=cycle[gap];
    for(const p of events(s)){
     const q=test(s,p);
     if(relay(t,q,gap)&&relay(q,t,cycle.length-gap))return {gap,other:q}
    }
   }
   return null
  }
  // A slower outer event is a separate, stronger hypothesis than two
  // interlocked local events. Search every phase, never just the start.
  function slower(s){
   const path=orbit(s),loop=path.states.slice(path.start);
   return seq(7).map(i=>{
    const stride=i+2,phases=loop.filter(t=>events(t,stride).length);
    return {stride,phases}
   })
  }
  // Do not infer nesting from synchrony. Act on a complete inner event
  // strictly inside a coarse window and retest the outer sensitivity.
  // Also flag windows which span a full period (possible aliasing).
  function layers(s,stride){
   const outer=events(s,stride),jump=jumps[stride];
   if(!outer.length)return null;
   const path=orbit(s);
   if(path.start)return null;
   for(let i=1;i+2<2*stride;i++){
    const u=path.states[i%path.period];
    for(const p of events(u)){
     const inner=test(u,p);
     if(!inner.kept)continue;
     const ends=[inner.y,inner.erase,inner.cut,inner.rescue].map(t=>{
      for(let j=i+2;j<2*stride;j++)t=next[t];
      return t
     });
     for(const q of outer){
      const [a,b]=q,responses=ends.map(t=>bit(jump[t]^jump[toggle(t,a)],b));
      if(responses[0]!==responses[1]&&responses[0]!==responses[2]&&responses[0]===responses[3]){
       return {s,stride,offset:i,outer:q,inner,ends,responses,wrap:2*stride>=path.period}
      }
     }
    }
   }
   return null
  }
  return {n,d,rule,neighbors,step,orbit,events,active,test,partner,slower,layers}
 }
 function create(n,d,rule){return machine(layout(n,d),rule)}
 function survey(n,d){
  const graph=layout(n,d);
  const r={n,d,total:1024*graph.size,hit:0,repeat:0,kept:0,mutual:0,slow:0,unwrapped:0};
  for(let rule=0;rule<1024;rule++){
   const m=machine(graph,rule);
   for(const {s,copies} of graph.reps){
    if(!m.active(s))continue;
    const w=copies.length;
    r.hit+=w;
    if(m.orbit(s).start)continue;
    r.repeat+=w;
    const sustained=m.events(s).map(p=>m.test(s,p)).filter(t=>t.kept);
    if(!sustained.length)continue;
    r.kept+=w;
    if(sustained.some(t=>m.partner(t)))r.mutual+=w;
    let slow=false,unwrapped=false;
    for(const row of m.slower(s))for(const t of row.phases){
     const x=m.layers(t,row.stride);
     if(x){slow=true;if(!x.wrap)unwrapped=true}
    }
    if(slow)r.slow+=w;
    if(unwrapped)r.unwrapped+=w
   }
  }
  return r
 }
 function study(){
  const result=[];
  for(let n=6;n<=11;n++)for(let d=2;d<n/2;d++)result.push(survey(n,d));
  return result
 }
 globalThis.GenesisPersist=Object.freeze({create,survey,study})
})();
