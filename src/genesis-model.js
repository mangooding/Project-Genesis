(function(){
 'use strict';
 const width=144,height=96,N=width*height,limit=80,steps=24;
 const defaults=Object.freeze({seed:37,feed:36,fade:62,...Object.fromEntries(Dao.order.map(key=>[key,true]))});
 function settings(options={}){
  const c={...defaults,...options};
  for(const [k,min,max] of [['seed',1,999],['feed',12,65],['fade',40,75]]){
   if(!Number.isInteger(c[k])||c[k]<min||c[k]>max)throw new RangeError('Invalid '+k)
  }
  if(Dao.order.some(key=>typeof c[key]!=='boolean'))throw new RangeError('Invalid world laws');
  return c
 }
 function neighbors(wrap){
  const all=Array.from({length:4},()=>new Int32Array(N)),[left,right,up,down]=all;
  for(let i=0;i<N;i++){
   left[i]=i%width?i-1:wrap?i+width-1:i;
   right[i]=i%width<width-1?i+1:wrap?i-width+1:i;
   up[i]=i>=width?i-width:wrap?i+N-width:i;
   down[i]=i<N-width?i+width:wrap?i-N+width:i
  }
  return all
 }
 const edges=[neighbors(false),neighbors(true)];
 function create(options,climate=null){
  const c=settings(options),[left,right,up,down]=edges[+c.infinity];
  const field=()=>new Float64Array(N);
  let u=field(),v=field(),nextU=field(),nextV=field();
  const converted=field(),dissipated=field();
  let t=0,reserve=0,lost=0,mass=0,sumU=0,sumV=0,peak=0,opened=0,step=0;
  const remote=c.nonlocality ? .0015:0;
  let feed=c.feed/1000,decay=c.fade/1000;
  function birth(){
   if(!c.void)return;
   let state=c.seed;
   for(let i=0;i<N;i++){
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    const noise=c.chance?state/4294967296-.5:(i===0 ? .5:0);
    v[i]=.095+(c.symmetry ? .18*noise:0);u[i]=1-v[i];
    sumU+=u[i];sumV+=v[i];peak=Math.max(peak,v[i])
   }
   mass=N
  }
  function evolve(){
   step++;
   if(!opened&&c.transcendence&&peak>=.48)opened=step;
   const planar=opened>0;
   // Only matter already in the reservoir can reenter the field.
   const turn=sumU<N?Math.min(feed,reserve/(N-sumU)):0;
   const feedback=c.selfReference ? .04*(sumV/N-.15):0;
   const fade=c.irreversibility?feed+decay+feedback:0;
   let a=0,b=0,high=0,removed=0;
   for(let i=0;i<N;i++){
    const x=u[i],y=v[i],l=left[i],r=right[i];
    let dx=u[l]+u[r]-2*x,dy=v[l]+v[r]-2*y;
    if(planar){
     dx+=u[up[i]]+u[down[i]]-2*x;
     dy+=v[up[i]]+v[down[i]]-2*y
    }
    const dark=x+.16*dx,other=i<N/2?i+N/2:i-N/2;
    const light=y+.08*dy+remote*(v[other]-y);
    const fire=c.recursion?Math.min(dark*.55,dark*light*light):0;
    const spent=fade*light;
    converted[i]+=fire;dissipated[i]+=spent;
    const d=dark-fire+turn*(1-dark),z=light+fire-spent;
    nextU[i]=d;nextV[i]=z;a+=d;b+=z;removed+=spent;
    if(z>high)high=z
   }
   if(c.conservation)reserve=Math.max(0,reserve-turn*(N-sumU)+removed);
   else lost+=removed;
   sumU=a;sumV=b;peak=high;
   [u,nextU]=[nextU,u];[v,nextV]=[nextV,v]
  }
  function snapshot(){
   const light=new Float32Array(v),dark=new Float32Array(u);
   return {t,light,dark,step,opened,mass,sumU,sumV,reserve,lost,
    converted:new Float32Array(converted),spent:new Float32Array(dissipated),
    error:Math.abs(sumU+sumV+reserve+lost-mass),
    ...GenesisMetrics.measure(light,width,height,c.infinity)}
  }
  function advance(){
   if(t>=limit)throw new RangeError('End of run');
   if(++t===1)birth();
   else if(mass){
    // A nested field can vary its rates once per beat. The initial noise
    // and the reservoir accounting are identical in a paired comparison.
    if(climate){
     const r=climate(t);
     if(!Number.isFinite(r.feed)||r.feed<12||r.feed>65||
        !Number.isFinite(r.fade)||r.fade<40||r.fade>75)throw new RangeError('Invalid field rates');
     feed=r.feed/1000;decay=r.fade/1000
    }
    converted.fill(0);dissipated.fill(0);
    for(let j=0;j<steps;j++)evolve()
   }
   return snapshot()
  }
  function selection(indices){
   if(!(Array.isArray(indices)||ArrayBuffer.isView(indices))||!indices.length||indices.length>N)
    throw new RangeError('Expected a nonempty array of cell indices');
   const cells=new Set(indices);
   if(cells.size!==indices.length)throw new RangeError('Duplicate cell index');
   let light=0;
   for(const i of cells){
    if(!Number.isInteger(i)||i<0||i>=N)throw new RangeError('Invalid cell index');
    light+=v[i]
   }
   return {cells,light}
  }
  function withdraw({cells,light},removed=light){
   if(removed>light)throw new RangeError('Insufficient light in control region');
   // An intervention between beats never contributes to the measured reaction flux.
   const keep=light?(light-removed)/light:0;
   for(const i of cells)v[i]*=keep;
   if(c.conservation)reserve+=removed;
   else lost+=removed;
   sumV=0;peak=0;
   for(const y of v){sumV+=y;if(y>peak)peak=y}
   return snapshot()
  }
  function erase(indices){return withdraw(selection(indices))}
  function eraseEquivalent(sourceIndices,poolIndices){
   const source=selection(sourceIndices),pool=selection(poolIndices);
   for(const i of source.cells)if(pool.cells.has(i))throw new RangeError('Overlapping control region');
   return withdraw(pool,source.light)
  }
  return {snapshot,advance,erase,eraseEquivalent}
 }
 globalThis.GenesisModel={width,height,limit,steps,defaults,settings,create}
})();
