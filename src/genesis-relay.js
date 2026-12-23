(function(){
 'use strict';
 // Finite observation of an open lattice. The widest possible input spans
 // 144 sites; even 64 steps of propagation cannot reach the packed boundary.
 const {width:W,height:H}=GenesisModel;
 const stride=1024,mid=stride/2,limit=64;
 const pack=(x,y)=>(y+mid)*stride+x+mid;
 const x=i=>i%stride-mid,y=i=>Math.floor(i/stride)-mid;
 const near=[-1,1,-stride,stride,-stride-1,-stride+1,stride-1,stride+1];
 const modes=['free','isolate','cut','shuffle','scatter'];
 function source(node,wrap=true){
  const {cells}=node;
  function origin(size,axis){
   if(!wrap)return 0;
   const used=new Uint8Array(size);
   for(const i of cells)used[axis(i)]=1;
   return Math.max(0,used.indexOf(0))
  }
  const ox=origin(W,i=>i%W),oy=origin(H,i=>Math.floor(i/W));
  const raw=Array.from(cells,i=>[(i%W-ox+W)%W,(Math.floor(i/W)-oy+H)%H]);
  const ax=raw.map(v=>v[0]),ay=raw.map(v=>v[1]);
  const cx=Math.floor((Math.min(...ax)+Math.max(...ax))/2),cy=Math.floor((Math.min(...ay)+Math.max(...ay))/2);
  return Int32Array.from(raw,([a,b])=>pack(a-cx,b-cy)).sort()
 }
 const flip=(set,i)=>{if(!set.delete(i))set.add(i)};
 // Each occupied site with a neighbour excites four edges. The two ends
 // of a shared edge cancel. Even ids point east, odd ids point south.
 function emit(sites){
  const bound=new Set(sites),edges=new Set();
  for(const i of bound){
   if(!near.some(d=>bound.has(i+d)))continue;
   flip(edges,2*i);flip(edges,2*(i-1));
   flip(edges,2*i+1);flip(edges,2*(i-stride)+1)
  }
  return Int32Array.from(edges)
 }
 // This is the entire reconstruction rule. No template, clock, coordinates
 // of the original body, or past field are available to the receiving layer.
 function land(edges){
  const out=new Set();
  for(const e of edges){
   const i=e>>1;
   flip(out,i);flip(out,i+(e%2?stride:1))
  }
  return Int32Array.from(out)
 }
 function shuffle(edges,seed){
  if(!edges.length)return edges;
  // Reassign the same number of pulses without replacement, within the
  // bounding box. Energy can change on landing as incident pulses cancel.
  let l=Infinity,r=-Infinity,u=Infinity,b=-Infinity;
  for(const e of edges){
   const i=e>>1;
   l=Math.min(l,x(i));r=Math.max(r,x(i));u=Math.min(u,y(i));b=Math.max(b,y(i))
  }
  const choices=[];
  for(let j=u;j<=b;j++)for(let i=l;i<=r;i++)choices.push(2*pack(i,j),2*pack(i,j)+1);
  let state=seed>>>0;
  for(let i=0;i<edges.length;i++){
   state=(Math.imul(state,1664525)+1013904223)>>>0;
   const k=i+Math.floor((choices.length-i)*state/4294967296);
   [choices[i],choices[k]]=[choices[k],choices[i]]
  }
  return Int32Array.from(choices.slice(0,edges.length))
 }
 // The observer accepts only isolated, eight-connected components identical
 // up to translation and with no occupied site in common with the parent.
 function detect(sites,parent){
  if(sites.length<parent.length)return [];
  const todo=new Set(sites),old=new Set(parent),copies=[];
  const first=parent[0];
  for(const root of todo){
   const part=[root];todo.delete(root);
   for(let j=0;j<part.length;j++)for(const d of near){
    const v=part[j]+d;
    if(todo.delete(v))part.push(v)
   }
   if(part.length!==parent.length||part.some(i=>old.has(i)))continue;
   const group=Int32Array.from(part).sort(),offset=group[0]-first;
   if(group.every((v,j)=>v-parent[j]===offset))copies.push(group)
  }
  // Report in spatial order. In the isolation trial the rightmost is kept.
  return copies.sort((a,b)=>x(b[0])-x(a[0])||y(a[0])-y(b[0]))
 }
 function run(input,{mode='free',steps=limit,interrupt=0,seed=37}={}){
  if(!modes.includes(mode)||!Number.isInteger(steps)||steps<1||steps>limit||
   !Number.isInteger(interrupt)||interrupt<0||interrupt>=steps)throw new RangeError('Invalid relay settings');
  if(!input.length||new Set(input).size!==input.length||
   !input.every(i=>Number.isInteger(i)&&Math.abs(x(i))<400&&Math.abs(y(i))<400))
   throw new RangeError('Invalid initial sites');
  let sites=Int32Array.from(input).sort();
  if(mode==='scatter'){
   const side=Math.ceil(Math.sqrt(sites.length));
   sites=sites.map((_,i)=>pack(2*(i%side)-side,2*Math.floor(i/side)-side))
  }
  let parent=sites;
  const frames=[],hits=[];
  for(let t=0;t<=steps;t++){
   const copies=t?detect(sites,parent):[],multiple=copies.length>=2;
   if(multiple)hits.push(t);
   const kept=mode==='isolate'&&multiple?copies[0]:null;
   if(kept)parent=kept;
   let edges=t<steps?emit(kept||sites):new Int32Array();
   const sent=edges.length;
   if(t===interrupt){
    if(mode==='cut')edges=new Int32Array();
    if(mode==='shuffle')edges=shuffle(edges,seed)
   }
   frames.push({t,sites,edges,sent,copies,kept});
   // Sites are now gone. Frames are a read-only log for replay.
   if(t<steps)sites=land(edges)
  }
  return {mode,frames,hits,interrupt}
 }
 globalThis.GenesisRelay={pack,x,y,source,emit,land,run,detect,limit}
})();
