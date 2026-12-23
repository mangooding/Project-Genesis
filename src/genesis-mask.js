(function(){
 'use strict';
 const {width:W,height:H}=GenesisModel;
 const stride=2*W-1,origin=(H-1)*stride+W-1;
 const counts=new Uint32Array(stride*(2*H-1)),keys=new Int32Array(counts.length);
 const shortest=(d,size)=>2*d>=size?d-size:2*d< -size?d+size:d;
 function match(a,b,wrap=true){
  const from=a.cells,to=b.cells;
  if(!from.length||!to.length)throw new RangeError('Expected two nonempty regions');
  // Each pair of occupied cells contributes one intersection to exactly one shift.
  let used=0;
  for(let i=0;i<from.length;i++){
   const x=from[i]%W,y=Math.floor(from[i]/W);
   for(let j=0;j<to.length;j++){
    let sx=to[j]%W-x,sy=Math.floor(to[j]/W)-y;
    if(wrap){sx=shortest(sx,W);sy=shortest(sy,H)}
    const key=origin+sy*stride+sx;
    if(counts[key]++===0)keys[used++]=key
   }
  }
  const overlap=counts[origin];
  let common=0,dx=0,dy=0,best=Infinity;
  // Clear only the touched bins. Resolve ties independently of traversal order.
  for(let i=0;i<used;i++){
   const key=keys[i],hits=counts[key];
   counts[key]=0;
   if(hits<common)continue;
   const sx=key%stride-W+1,sy=Math.floor(key/stride)-H+1,d=sx*sx+sy*sy;
   if(hits>common||d<best||(d===best&&(sy<dy||(sy===dy&&sx<dx)))){
    common=hits;dx=sx;dy=sy;best=d
   }
  }
  return {score:2*common/(from.length+to.length),common,overlap,dx,dy}
 }
 globalThis.GenesisMask={match}
})();
