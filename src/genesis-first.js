(function(){
 'use strict';
 // No atoms, initial container, names, coordinates or predefined classes.
 // Array indices are only storage. A constructor is an explicit intervention.
 function check(n){
  if(!Number.isInteger(n)||n<0||n>4)throw new RangeError('范围为 0 到 4')
 }
 function build({rounds=4,empty=false,wrap=false,merge=false}={}){
  check(rounds);
  const rows=[],counts=[0],seen=new Set();
  for(let r=0;r<rounds;r++){
   const size=rows.length;
   for(let mask=0;mask<(1<<size);mask++){
    if(seen.has(mask))continue;
    const ok=mask===0?empty:(mask&(mask-1))?merge:wrap;
    if(!ok)continue;
    const row=[];
    for(let i=0;i<size;i++)if(mask>>i&1)row.push(i);
    rows.push(row);seen.add(mask)
   }
   counts.push(rows.length)
  }
  return {rows,counts}
 }
 // Can a move on one side be matched on the other using the previous
 // partition? The only possible first witness is a missing reply. A probe
 // that disallows this inference needs at least one actual reply to refute.
 function challenge(rows,a,b,colors,vacancy){
  const replies=rows[b];
  for(const move of rows[a]){
   if(!replies.length&&!vacancy)continue;
   if(!replies.some(x=>colors[x]===colors[move]))return {from:a,to:b,move}
  }
  return null
 }
 function mismatch(rows,i,j,colors,vacancy){
  return challenge(rows,i,j,colors,vacancy)||challenge(rows,j,i,colors,vacancy)
 }
 function classify(rows,match){
  const reps=[];
  return rows.map((_,i)=>{
   const k=reps.findIndex(j=>match(i,j));
   if(k>=0)return k;
   reps.push(i);return reps.length-1
  })
 }
 function observe(rows,{vacancy=true,count=false}={}){
  let colors=rows.map(()=>0);
  const frames=[colors];
  while(true){
   let next;
   if(count){
    // Counting is an independent stronger probe. It can see multiplicity
    // and recognizes zero even if the missing-reply probe was removed.
    const codes=rows.map(row=>row.map(j=>colors[j]).sort((a,b)=>a-b).join(','));
    next=classify(rows,(i,j)=>codes[i]===codes[j])
   }else next=classify(rows,(i,j)=>!mismatch(rows,i,j,colors,vacancy));
   if(next.every((v,i)=>v===colors[i]))break;
   colors=next;frames.push(colors)
  }
  return {frames}
 }
 // Trace a finite distinction back through *every* possible answer. A leaf
 // is the exact comparison at which answering became impossible.
 function proof(rows,i,j,frames=observe(rows).frames){
  const depth=frames.findIndex(p=>p[i]!==p[j]);
  if(depth<1)return null;
  const {from,to,move}=mismatch(rows,i,j,frames[depth-1],true);
  return {from,to,move,depth,answers:rows[to].map(k=>proof(rows,move,k,frames))}
 }
 function partitions(n){
  const out=[];
  function visit(p,max){
   if(p.length===n){out.push(p);return}
   for(let k=0;k<=max+1;k++)visit([...p,k],Math.max(max,k))
  }
  visit([],-1);return out
 }
 const lists=Array.from({length:5},(_,i)=>partitions(i));
 function stable(rows,p){
  const codes=[];
  for(let i=0;i<rows.length;i++){
   let code=0;
   for(const j of rows[i])code|=1<<p[j];
   for(let j=0;j<i;j++)if((code===codes[j])!==(p[i]===p[j]))return false;
   codes.push(code)
  }
  return true
 }
 function fixed(rows){
  check(rows.length);
  return lists[rows.length].filter(p=>stable(rows,p)).map(p=>p.slice())
 }
 function decode(n,key){
  check(n);
  if(!Number.isInteger(key)||key<0||key>=1<<(n*n))throw new RangeError('超出表格范围');
  const rows=Array.from({length:n},()=>[]);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(key>>(n*i+j)&1)rows[i].push(j);
  return rows
 }
 function census(n){
  check(n);
  const total=1<<(n*n),examples={};
  let serial=0,forced=0,serialForced=0,serialOptional=0,serialCounted=0;
  const depths=Array(Math.max(n,1)).fill(0);
  for(let key=0;key<total;key++){
   const rows=decode(n,key);
   const depth=observe(rows).frames.length-1;
   depths[depth]++;
   if(depth>0)forced++;
   if(rows.some(r=>!r.length)){
    if(depth===n-1&&depth>0)examples.deep??=key;
    continue
   }
   serial++;
   if(depth>0)serialForced++;
   const optional=lists[n].some(p=>p.includes(1)&&stable(rows,p));
   const counted=observe(rows,{count:true}).frames.length>1;
   if(optional)serialOptional++;
   if(counted)serialCounted++;
   if(!optional)examples.only??=key;
   if(optional&&!counted)examples.loop??=key;
   if(counted&&!optional)examples.count??=key
  }
  return {n,total,serial,forced,serialForced,serialOptional,serialCounted,depths,examples}
 }
 const switches=['empty','wrap','merge','vacancy'];
 function audit(){
  const cases=Array.from({length:16},(_,mask)=>{
   const settings=Object.fromEntries(switches.map((k,i)=>[k,!!(mask>>i&1)]));
   const {rows,counts}=build(settings),{frames}=observe(rows,settings);
   const classes=new Set(frames.at(-1)).size;
   return {mask,settings,counts,classes}
  });
  return cases.map(c=>({...c,minimal:c.classes>1&&
   !cases.some(d=>d.mask!==c.mask&&(d.mask&c.mask)===d.mask&&d.classes>1)}))
 }
 globalThis.GenesisFirst={build,observe,proof,fixed,decode,census,audit}
})();
