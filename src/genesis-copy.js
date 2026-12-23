(function(){
 'use strict';
 const {width:W,height:H,limit}=GenesisModel;
 const {match}=GenesisMask;
 const span=3,delay=5;
 const comparable=(ref,node)=>Math.abs(node.area/ref.area-1)<=.25&&
  Math.abs((node.light/node.area)/(ref.light/ref.area)-1)<=.15;
 function occupied(f,node){
  let count=0;
  for(const i of node.cells)if(f.light[i]>=GenesisMetrics.threshold)count++;
  return count
 }
 // A shape is observed at full size. Allow translation only, and test both
 // branches at the very same times against the very same reference.
 function find(events,frames,wrap=true,minTime=0){
  const found=[];
  for(const [id,event] of events.entries()){
   const {parents,left,right,t}=event,options=[];
   for(let i=span-1;i<parents.length;i++){
    const ref=parents[i];
    if(t-ref.t<4)break;
    if(ref.t<minTime)continue;
    const earlier=parents.slice(i-span+1,i);
    if(earlier.every(u=>comparable(ref,u)&&match(ref,u,wrap).score>=.85))options.push(ref)
   }
   // One finding per split, taking the first qualifying window and template.
   search:for(let j=2;j+span<=Math.min(left.length,right.length);j++){
    const branches=[left.slice(j,j+span),right.slice(j,j+span)];
    for(const ref of options){
     if(!branches.every(group=>group.every(u=>comparable(ref,u))))continue;
     const sites=branches.map(group=>group.map(u=>occupied(frames[ref.t],u)/u.area));
     const far=sites.findIndex(group=>group.every(v=>v<=.10));
     if(far<0)continue;
     const fits=branches.map(group=>group.map(u=>match(ref,u,wrap)));
     const home=1-far;
     if(!fits[home].every(v=>2*v.overlap>=ref.area))continue;
     if(!fits.every(group=>group.every(v=>v.score>=.80)))continue;
     const end=t+j+span-1;
     found.push({id,event,ref,home:branches[home],copy:branches[far],homeFit:fits[home],
      copyFit:fits[far],far,sites:sites[far],end,until:Math.min(limit,end+delay)});
     break search
    }
   }
  }
  return found
 }
 // Exclude columns near the entire observed site and its nonlocal partners.
 function distantPool(row,wrap){
  const excluded=new Uint8Array(W);
  for(const u of [row.ref,...row.home,...row.copy]){
   for(const i of u.cells)for(let dx=-24;dx<=24;dx++){
    const x=i%W+dx;
    if(wrap)excluded[(x+W)%W]=1;
    else if(x>=0&&x<W)excluded[x]=1
   }
  }
  const pool=[];
  for(let i=0;i<W*H;i++)if(!excluded[i%W])pool.push(i);
  return pool
 }
 function track(ref,target,frames,wrap){
  const wanted=new Set(target.cells);
  const {history}=GenesisTrace.scan(frames,wrap);
  let previous=null;
  return history.map((nodes,j)=>{
   const which=nodes.find(n=>{
    if(!n.live||!comparable(ref,n))return false;
    let nCommon=0;
    for(const i of n.cells)if(wanted.has(i))nCommon++;
    if(2*nCommon<target.area||2*nCommon<n.area)return false;
    return match(ref,n,wrap).score>=.8
   });
   const linked=!j||!!(which&&previous&&which.prev.length===1&&previous.next.length===1&&
    which.prev[0].a===previous&&2*which.prev[0].n>=Math.max(previous.area,which.area));
   previous=which;
   return {t:frames[j].t,ok:!!which&&linked,score:which?match(ref,which,wrap).score:0}
  })
 }
 // Interventions only withdraw light. The shape matcher never supplies a cell value.
 function experiment(config,row){
  const {ref,copy,home,end,until}=row,wrap=config.infinity??true;
  const pool=distantPool(row,wrap);
  const early=GenesisModel.create(config),sham=GenesisModel.create(config),late=GenesisModel.create(config);
  const runs={early:[],sham:[],late:[]};
  let t=0,removed=0,available=true;
  function advance(){
   if(t>=until)throw new RangeError('Experiment finished');
   t++;
   if(t<=end){
    let a=early.advance(),b=available?sham.advance():null;
    if(t===ref.t){
     const old=a.sumV;
     a=early.erase(ref.cells);removed=old-a.sumV;
     const light=pool.reduce((sum,i)=>sum+b.light[i],0);
     available=light>removed+1e-6;
     if(available)b=sham.eraseEquivalent(ref.cells,pool)
    }
    if(t>=ref.t){
     runs.early[t]={t,light:a.light};
     if(available)runs.sham[t]=t>end-span?b:{t,light:b.light}
    }
   }
   let c=late.advance();
   if(t===end)c=late.erase(home.at(-1).cells);
   if(t>=end)runs.late[t]=c;
   if(t<until)return null;
   const missing=copy.map(u=>occupied(runs.early[u.t],u));
   const earlyGone=missing.every((n,j)=>10*n<=copy[j].area);
   const target=copy.at(-1);
   // Tracking starts again at the intervention, without importing any identities.
   const lateTrace=track(ref,target,runs.late.slice(end),wrap);
   const independent=until-end===delay?lateTrace.every(d=>d.ok):null;
   let shamTrace=[],control=null;
   if(available){
    const frames=runs.sham.slice(end-span+1);
    shamTrace=track(ref,target,frames,wrap);
    control=shamTrace.every(d=>d.ok)
   }
   const passed=earlyGone&&control===true&&independent===true;
   return {runs,removed,missing,earlyGone,shamTrace,control,lateTrace,independent,passed}
  }
  return {advance}
 }
 function context(row,analysis,frames,wrap=true){
  const child=row.far?row.event.right:row.event.left;
  const next=row.event.children.find(e=>e.parents[0]===child[0]);
  const repeat=next&&find([next],frames,wrap,row.end)[0];
  const others=analysis.history[row.end].filter(u=>u.live&&u!==row.home.at(-1)&&u!==row.copy.at(-1));
  const similar=others.filter(u=>comparable(row.ref,u)&&match(row.ref,u,wrap).score>=.8);
  return {next,repeat,others:others.length,similar:similar.length}
 }
 globalThis.GenesisCopy={find,span,delay,experiment,context,occupied}
})();
