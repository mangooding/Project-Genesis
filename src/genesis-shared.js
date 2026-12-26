// No shared assignment is sampled. Observers compare only through the two
// incident overlaps. The ring wires their ports and schedules deliveries.
(function(){
 'use strict';
 const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
 const readings=[0,1,2,3]; // bit v in a local table permits (v >> 1, v & 1).
 function check(condition){
  if(!condition)throw new RangeError('Invalid shared-world input')
 }
 function valid(mask){return Number.isInteger(mask)&&mask>=1&&mask<=15}
 function ports(mask,flip=0){
  let left=0,right=0;
  for(const v of readings)if(mask>>v&1){
   left|=1<<(v>>1);right|=1<<((v&1)^flip)
  }
  return {left,right}
 }
 const zeros=n=>Array(n+1).fill(0);
 const channels=n=>seq(4,()=>zeros(n));
 function observer(mask,flip){
  let prev,next,local,offers;
  function reset(){local=mask;offers=ports(local,flip)}
  // Synchronous arc consistency. Neither neighbor receives the pairing
  // between the two ports, so this stage can miss a cyclic contradiction.
  function prune(){
   const left=prev.offers().right,right=next.offers().left;
   let keep=0;
   for(const v of readings)if((local>>v&1)&&(left>>(v>>1)&1)&&(right>>((v&1)^flip)&1))keep|=1<<v;
   const changed=keep!==local;
   local=keep;
   return changed
  }
  function publish(){offers=ports(local,flip)}
  // A message has four counting polynomials. Their indices are the probe
  // at the origin and the translated bit expected at the receiving port.
  // Degree d counts exactly d disagreements along the open path.
  function pass(packet,n){
   const out=channels(n);
   for(const v of readings)if(mask>>v&1){
    for(let j=0;j<4;j++){
     const delta=(j&1)^(v>>1),to=out[(j&2)|((v&1)^flip)];
     for(let d=0;d<n;d++)to[d+delta]+=packet[j][d]
    }
   }
   return out
  }
  // Withhold the sender's ENTIRE local table until the probes return.
  // Its outgoing translation is part of the overlap, not its testimony.
  function circulate(n){
   let packet=channels(n);
   for(const s of [0,1])packet[2*s+(s^flip)][0]=1;
   const trace=[];
   function log(){trace.push(packet.map(row=>row[0]))}
   log();
   // Follow links back to the sender without reading any remote table.
   for(let peer=next;peer!==self;peer=peer.next()){
    packet=peer.pass(packet,n);log()
   }
   return {packet,trace}
  }
  function blind(n){
   const {packet}=circulate(n);
   return readings.map(v=>packet[2*(v&1)+(v>>1)][0])
  }
  function ask(n,neighbor,rounds){
   const {packet,trace}=circulate(n);
   const hist=zeros(n),incoming=zeros(n),by=channels(n);
   let supported=0;
   for(const v of readings)if(mask>>v&1){
    for(const b of [0,1]){
     const row=packet[2*(v&1)+b],delta=b^(v>>1);
     for(let d=0;d<n;d++){
      hist[d+delta]+=row[d];
      by[v][d+delta]+=row[d];
      if(delta)incoming[d+delta]+=row[d]
     }
    }
    if(by[v][0])supported|=1<<v
   }
   return {n,mask,flip,local,neighbor,rounds,trace,hist,by,incoming,min:hist.findIndex(x=>x>0),supported}
  }
  function invert(){flip^=1}
  function rename(){
   let changed=0;
   for(const v of readings)if(mask>>v&1)changed|=1<<(3-v);
   mask=changed;invert();prev.invert()
  }
  const self={link(a,b){prev=a;next=b},next:()=>next,offers:()=>offers,local:()=>local,
   reset,prune,publish,ask,blind,pass,invert,rename,edit(m){check(valid(m));mask=m}};
  return self
 }
 function ring(masks,flips){
  check(Array.isArray(masks)&&masks.length>=3&&masks.length<=8);
  const n=masks.length;
  if(flips===undefined)flips=Array(n).fill(0);
  check(Array.isArray(flips)&&flips.length===n);
  const peers=seq(n,i=>{
   check(valid(masks[i])&&(flips[i]===0||flips[i]===1));
   return observer(masks[i],flips[i])
  });
  peers.forEach((p,i)=>p.link(peers[(i+n-1)%n],peers[(i+1)%n]));
  function at(i){check(Number.isInteger(i)&&i>=0&&i<n);return peers[i]}
  function ask(i){
   const home=at(i);
   for(const p of peers)p.reset();
   let neighbor,rounds=0,changed;
   do{
    changed=false;
    for(const p of peers)if(p.prune())changed=true;
    for(const p of peers)p.publish();
    if(!rounds)neighbor=home.local();
    if(changed)rounds++
   }while(changed);
   return home.ask(n,neighbor,rounds)
  }
  return {n,ask,blind:i=>at(i).blind(n),edit:(i,m)=>at(i).edit(m),flip:i=>at(i).invert(),rename:i=>at(i).rename()}
 }
 // Independent census of *inputs*, not a prior over worlds. Extend the
 // transfer matrix by one local relation at a time. No witness is stored.
 function survey(n){
  check(n===3||n===4);
  const result={n,total:0,zero:0,one:0,many:0,hidden:0};
  function extend(k,a,b,c,d,open){
   if(k===n){
    result.total++;
    if(a+d===0){
     result.zero++;
     // With a singleton port after pruning, cutting there gives a path
     // with fixed ends. Arc consistency on a path implies a solution.
     // A surviving unsatisfiable circle thus has two values at EVERY port.
     if(open)result.hidden++
    }else if(a+d===1)result.one++;
    else result.many++;
    return
   }
   for(let mask=1;mask<=15;mask++){
    const x=mask&1,y=mask>>1&1,z=mask>>2&1,w=mask>>3,p=ports(mask);
    extend(k+1,a*x+b*z,a*y+b*w,c*x+d*z,c*y+d*w,open&&p.left===3&&p.right===3)
   }
  }
  extend(0,1,0,0,1,true);
  return result
 }
 globalThis.GenesisShared=Object.freeze({ring,survey,ports})
})();
