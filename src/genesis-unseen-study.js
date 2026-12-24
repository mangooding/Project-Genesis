(function(){
 'use strict';
 const valid=x=>Number.isInteger(x)&&x>=0&&x<=255;

 // Only inscriptions count. A later appearance must not be mistaken for
 // evidence that a shape was available when it first arose internally.
 function catalog(marks){
  const history=new Map();
  for(const {t,idea} of marks){
   if(idea==null)continue;
   const {code}=idea;
   if(!valid(code)||!Number.isInteger(t)||t<0)throw new RangeError('Invalid surface record');
   const entry=history.get(code);
   if(!entry)history.set(code,{first:t,last:t,count:1});
   else{
    entry.first=Math.min(entry.first,t);
    entry.last=Math.max(entry.last,t);
    entry.count++
   }
  }
  return history
 }

 // The first eight steps fix both the shortest template and its phase.
 // Never append a test observation to either predictor.
 function period(codes){
  if((!Array.isArray(codes)&&!ArrayBuffer.isView(codes))||codes.length!==12)
   throw new RangeError('Expected twelve internal shapes');
  for(let i=0;i<12;i++)if(!valid(codes[i]))throw new RangeError('Invalid internal shape');
  for(let p=1;p<=4;p++){
   let i=p;
   while(i<8&&codes[i]===codes[i%p])i++;
   if(i<8)continue;
   let correct=0,baseline=0;
   for(;i<12;i++){
    if(codes[i]===codes[i%p])correct++;
    if(codes[i]===codes[7])baseline++
   }
   return {p,correct,total:4,baseline,perfect:correct===4}
  }
  return null
 }
 // Freeze the last p training values. None of the four answers becomes
 // input to a later prediction, even when p comes from the other world.
 function repeat(codes,p){
  if(!Number.isInteger(p)||p<1||p>4||codes.length!==12)throw new RangeError('Invalid template');
  let correct=0;
  for(let i=0;i<4;i++)if(codes[8+i]===codes[8-p+i%p])correct++;
  return correct
 }
 globalThis.GenesisUnseenStudy={catalog,period,repeat}
})();
