(function(){
 'use strict';
 const G=GenesisModel,S=GenesisSelection;
 const vector=(v,n)=>Array.isArray(v)&&v.length===n&&Array.from(v).every(Number.isFinite);
 // One unforced step of GenesisUnseen's delayed four-channel field.
 // A child continues this exact clock past the parent's private horizon.
 function advance(state,law){
  if(!vector(state,8)||!vector(law,16))throw new RangeError('Invalid universe state');
  const next=[];
  for(let i=0;i<4;i++){
   let x=.36*state[i]-.77*state[i+4];
   for(let j=0;j<4;j++)x+=law[4*i+j]*state[j];
   next.push(Math.tanh(x))
  }
  return next.concat(state.slice(0,4))
 }
 function form({seed,origin,law}){
  if(!Number.isInteger(seed)||seed<1||seed>999)throw new RangeError('Invalid field seed');
  const frames=[];
  let state=origin,frame;
  const field=G.create({seed},()=>({
   feed:G.defaults.feed+state[0]+state[2],
   fade:G.defaults.fade+state[1]+state[3]
  }));
  for(let t=1;t<=24;t++){
   state=advance(state,law);
   frame=field.advance();
   if(t===1||t%6===0)frames.push({t,light:frame.light,error:frame.error})
  }
  // Only structures from this child's own field may found its ecology.
  // An empty array explicitly avoids selection's reference-world fallback.
  const regions=GenesisTrace.scan([frame]).history[0];
  const live=regions.filter(r=>r.live),rings=S.origins(regions),taken=new Set();
  const cohort=rings.slice(0,4).map(r=>{
   const first=live[r.region-1].cells[0];
   const x=Math.floor((first%G.width)*S.width/G.width);
   const y=Math.floor(Math.floor(first/G.width)*S.height/G.height);
   let cell=x+y*S.width;
   while(taken.has(cell))cell=(cell+1)%(S.width*S.height);
   taken.add(cell);
   return {...r,cell}
  });
  return {cohort,active:live.length,viable:rings.length,frames,state}
 }
 globalThis.GenesisNestedField={advance,form}
})();
