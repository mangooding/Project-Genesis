(function(){
 'use strict';
 const windowSize=8;
 const properties=['quiet','mass','rotate','opposite','invertible'];
 const rotate=x=>((x<<1)&15)|(x>>3);
 const mass=Array.from({length:16},(_,x)=>(x&1)+(x>>1&1)+(x>>2&1)+(x>>3));
 function inspect(book){
  if(!(Array.isArray(book)||book instanceof Uint8Array)||book.length!==16)
   throw new RangeError('Expected sixteen outputs');
  let conserves=true,equivariant=true,complements=true,mask=0;
  for(let x=0;x<16;x++){
   const y=book[x];
   if(!Number.isInteger(y)||y<0||y>15)throw new RangeError('Invalid four-bit output');
   mask|=1<<y;
   if(mass[x]!==mass[y])conserves=false;
   if(book[rotate(x)]!==rotate(y))equivariant=false;
   if(book[x^15]!==(y^15))complements=false
  }
  // The all-silent table is never evidence, even for silence or rotation.
  return {quiet:mask!==1&&book[0]===0,mass:conserves,rotate:mask!==1&&equivariant,
   opposite:complements,invertible:mask===65535}
 }
 function measure({seed,tail,mode}){
  // The terminal field is an outcome. Its book has not executed yet.
  const played=tail.slice(0,-1);
  const uniform=a=>a.every(x=>x===a[0]);
  const flat=tail.filter(f=>uniform(f.field));
  if(flat.some(f=>!f.field[0]))return {seed,state:'extinct'};
  if(flat.length||played.some(f=>uniform(f.book)))return {seed,state:'collapsed'};
  if(played.length<windowSize)return {seed,state:'active'};
  const checks=played.map(f=>inspect(f.book));
  const stable=properties.filter(key=>checks.every(check=>check[key]));
  // One use per tick at most, regardless of the number of matching cells.
  const ticks=Array(16).fill(0);
  for(const {field,book} of played){
   const used=new Set(field);
   // Echo reads R(R(x)). Snapshot the first inputs to avoid a third lookup.
   if(mode==='echo')for(const x of Array.from(used))used.add(book[x]);
   if(mode==='orbit')for(const x of Array.from(used))
    for(const v of GenesisLawbirth.orbit(book,x).path)used.add(v);
   for(const x of used)ticks[x]++
  }
  const outputs=Array.from(played[0].book,(y,x)=>played.every(f=>f.book[x]===y)?y:null);
  return {seed,state:'active',stable,ticks,outputs}
 }
 function summarize(samples){
  const stable=Object.fromEntries(properties.map(k=>[k,0]));
  const result={seeds:samples.map(s=>s.seed),states:samples.map(s=>s.state),active:0,extinct:0,collapsed:0,stable};
  for(const s of samples){
   result[s.state]++;
   for(const key of s.stable||[])stable[key]++
  }
  return result
 }
 function score(samples,input,output){
  const result={used:0,held:0,ticks:0};
  for(const s of samples){
   if(!s.ticks||s.ticks[input]<2)continue;
   result.used++;
   if(s.outputs[input]!==output)continue;
   result.held++;
   result.ticks+=s.ticks[input]
  }
  return result
 }
 function survey({seed=37,steps=64,mode='transport',mobile=false}={}){
  if(!Number.isInteger(seed)||seed<1||seed>999||!Number.isInteger(steps)||steps<1||steps>128||
     !['transport','echo','orbit'].includes(mode)||typeof mobile!=='boolean')
   throw new RangeError('Invalid survey settings');
  // Paired initial seeds in all four spaces. Finish every run before
  // selecting or scoring anything. No observer enters the model.
  const runs=[];
  for(const layout of ['cluster','spread'])for(const geometry of ['cross','diagonal']){
   const samples=[];
   for(let i=0;i<8;i++){
    const n=(seed-1+i)%999+1;
    const {frames}=GenesisLawbirth.run({seed:n,steps,layout,geometry,mode,mobile,source:'noise'});
    samples.push({seed:n,mode,tail:frames.slice(-windowSize-1)})
   }
   runs.push({layout,geometry,samples})
  }
  const batches=runs.map(({samples})=>({
   train:samples.slice(0,4).map(measure),blind:samples.slice(4).map(measure)
  }));
  const groups=runs.map(({layout,geometry},i)=>({layout,geometry,
   train:summarize(batches[i].train),blind:summarize(batches[i].blind)}));
  // Discovery is restricted to the first four cluster/cross runs. Neither
  // held-out seeds nor alternate spaces influence selection or tie-breaking.
  const discovery=batches[0].train,rules=[];
  for(let input=0;input<16;input++){
   for(const output of new Set(discovery.map(s=>s.outputs?.[input]))){
    if(output==null||(!input&&!output))continue;
    if(score(discovery,input,output).held<2)continue;
    const groups=batches.map(({train,blind})=>({
     train:score(train,input,output),blind:score(blind,input,output)
    }));
    rules.push({input,output,groups})
   }
  }
  rules.sort((a,b)=>{
   const x=a.groups[0].train,y=b.groups[0].train;
   return y.held-x.held||y.ticks-x.ticks||a.input-b.input||a.output-b.output
  });
  const cases=[];
  for(const [i,g] of groups.entries())for(const subset of ['train','blind']){
   for(const sample of batches[i][subset])for(const property of sample.stable||[]){
    cases.push({property,subset,settings:{seed:sample.seed,steps,geometry:g.geometry,layout:g.layout,mode,mobile,source:'noise'}})
   }
  }
  return {seed,steps,mode,mobile,window:windowSize,groups,rules,cases}
 }
 // Lock the discovery window before extending the trajectory. The two
 // runs share the entire initial field. Only one executed lookup can differ.
 function follow({settings,property}){
  if(!properties.includes(property))throw new RangeError('Unknown property');
  const L=GenesisLawbirth,w=L.run({...settings,steps:128}),{frames}=w,h=settings.steps;
  const holds=f=>inspect(f.book)[property]&&!f.field.every(v=>v===f.field[0])&&!f.book.every(v=>v===f.book[0]);
  if(!Number.isInteger(h)||h<windowSize||h>128||!frames.slice(h-windowSize,h).every(holds))
   throw new RangeError('No stable window');
  let since=h-1,until=h;
  while(since&&holds(frames[since-1]))since--;
  while(until<128&&holds(frames[until]))until++;
  const first=frames[since],change=since?first.book.findIndex((x,i)=>x!==frames[since-1].book[i]):-1;
  const index=property==='quiet'&&since&&frames[since-1].book[0]!==0?0:change;
  const block=index<0?null:{t:since,index};
  const cut=block?L.replay(w,{block}):null;
  const history=run=>run.frames.map((f,t)=>({
   ok:holds(f),edits:t?L.difference(run.frames[t-1].book,f.book):0,book:f.book
  }));
  return {since,until,block,base:history(w),other:cut&&history(cut),
   delta:cut?frames.map((f,i)=>L.difference(f.field,cut.frames[i].field)):null}
 }
 globalThis.GenesisLawbirthStudy={inspect,survey,follow}
})();
