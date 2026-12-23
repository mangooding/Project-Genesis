(function(){
 'use strict';
 // This observer has its own deterministic stream. Replaying or changing
 // the number of permutations cannot consume the world's random draws.
 function generator(seed){
  let state=seed>>>0;
  return ()=>{
   state=(state+0x6d2b79f5)>>>0;
   let n=Math.imul(state^(state>>>15),state|1);
   n^=n+Math.imul(n^(n>>>7),n|61);
   return ((n^(n>>>14))>>>0)/4294967296
  }
 }
 function shuffle(counts,random){
  for(let i=counts.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1));
   [counts[i],counts[j]]=[counts[j],counts[i]]
  }
 }
 function shares(worlds,random){
  const sums=[0,0,0,0];
  for(const {counts,total} of worlds){
   // Permuting the 16 family sizes is equivalent to reassigning four
   // founder labels of each kind. Never split an individual family.
   if(random)shuffle(counts,random);
   for(let k=0;k<4;k++){
    const i=k*4;
    sums[k]+=(counts[i]+counts[i+1]+counts[i+2]+counts[i+3])/total
   }
  }
  return sums.map(s=>s/worlds.length)
 }
 const range=a=>Math.max(...a)-Math.min(...a);
 function compare(samples,{seed=37,iterations=999}={}){
  if(!Array.isArray(samples)||!Number.isSafeInteger(seed)||!Number.isSafeInteger(iterations)||iterations<1)
   throw new RangeError('Invalid permutation settings');
  const worlds=[];
  for(const row of samples){
   if(row?.length!==16)throw new RangeError('Expected 16 founder counts');
   const counts=Array.from(row);
   if(counts.some(n=>!Number.isSafeInteger(n)||n<0))throw new RangeError('Invalid family size');
   const total=counts.reduce((sum,n)=>sum+n,0);
   if(!Number.isSafeInteger(total))throw new RangeError('Invalid population total');
   if(total)worlds.push({counts,total})
  }
  const used=worlds.length,extinct=samples.length-used;
  if(!used)return {means:null,spread:null,p:null,used,extinct,iterations};
  const means=shares(worlds),spread=range(means),random=generator(seed);
  let hits=0;
  // Include ties, allowing for rounding in the cross-world means.
  const tolerance=4*Number.EPSILON*used;
  for(let i=0;i<iterations;i++)if(range(shares(worlds,random))>=spread-tolerance)hits++;
  return {means,spread,p:(hits+1)/(iterations+1),used,extinct,iterations}
 }
 globalThis.GenesisSelectionStats={compare}
})();
