// Seven linked copies of experiment 33. Only 77 bits and the phase of
// contact enter an update. All names, interventions and verdicts are external.
(function(){
 'use strict';
 const links=[[1,2],[0,3,4],[0,3,5],[1,2,4,5],[1,3,6],[2,3,6],[4,5]];
 const sites=links.map((_,i)=>i),mask=2047,initial=[1359,0,0,0,0,0,0];
 const {toggle,qualifies}=GenesisReflex;
 let inner;
 const same=(x,y)=>x.every((s,i)=>s===y[i]);
 const arms=['natural','sourceErase','sourceCut','sourceRescue','leftOnly','rightOnly','neither','echoOff','jointErase','jointCut','jointRescue',
  'leftErase','leftCut','leftRescue','rightErase','rightCut','rightRescue','variantLeft','variantRight','variantBoth',
  'soloLeftErase','soloLeftCut','soloLeftRescue','soloRightErase','soloRightCut','soloRightRescue'];
 function check(x){
  if(!Array.isArray(x)||x.length!==7||!sites.every(i=>Number.isInteger(x[i])&&x[i]>=0&&x[i]<=mask))
   throw new RangeError('需要七个 0 至 2047 的环状态')
 }
 function clock(t){if(!Number.isSafeInteger(t)||t<0)throw new RangeError('步数应为非负整数')}
 function create(code=46){
  if(!Number.isInteger(code)||code<0||code>=64)throw new RangeError('接触表应为 0 至 63 的整数');
  const ring=inner??=GenesisPersist.create(11,3,172);
  // Count separate columns in parallel. A dark bit can light up when
  // exactly one or two neighbors are lit, according to the six table bits.
  function gate(x,i){
   let zero=mask,one=0,two=0;
   for(const j of links[i]){
    const b=x[j];
    two=(two&~b)|(one&b);one=(one&~b)|(zero&b);zero&=~b
   }
   const r=code>>(2*(links[i].length-2));
   return ((r&1)?one:0)|((r&2)?two:0)
  }
  const exchange=x=>x.map((s,i)=>~s&gate(x,i));
  function contact(x){check(x);return exchange(x)}
  function tick(x,t){
   const y=x.map(ring.step);
   return t%4===3?exchange(y):y
  }
  function step(x,t){check(x);clock(t);return tick(x,t)}
  function at(path,t){
   clock(t);
   if(t<path.states.length)return path.states[t];
   if(!path.period)throw new RangeError('尚未找到周期');
   return path.states[path.start+(t-path.start)%path.period]
  }
  // Construct a small list of one-off edits. Never compare a pre-edit
  // frame to a post-edit frame when detecting the eventual cycle.
  function edits(arm){
   if(!arms.includes(arm))throw new RangeError('未知干预');
   const list=[];
   function add(t,i,b){list.push({t,i,b})}
   if(arm==='rightOnly'||arm==='neither'||arm.startsWith('soloRight'))add(4,1,null);
   if(arm==='leftOnly'||arm==='neither'||arm.startsWith('soloLeft'))add(4,2,null);
   if(arm==='variantLeft'||arm==='variantBoth')add(4,1,3);
   if(arm==='variantRight'||arm==='variantBoth')add(4,2,10);
   if(arm==='echoOff')add(8,0,null);
   const src=arm.startsWith('source'),joint=arm.startsWith('joint'),i=src?0:joint?6:/left/i.test(arm)?1:2;
   if(/Cut$|Rescue$/.test(arm))add(src?1:joint?13:5,i,src?3:8);
   if(/Erase$|Rescue$/.test(arm))add(src?2:joint?14:6,i,src?2:9);
   return list
  }
  const cache=new Map();
  function run(arm='natural'){
   if(cache.has(arm))return cache.get(arm);
   const actions=edits(arm),after=actions.at(-1)?.t||0;
   const states=[],seen=new Map();
   let x=initial.slice(),start=null,period=null;
   for(let t=0;t<=4096;t++){
    if(t<=after)for(const a of actions)if(a.t===t)x[a.i]=a.b===null?0:toggle(x[a.i],a.b);
    if(t>=after){
     const key=t%4+'|'+x.join();
     if(seen.has(key)){start=seen.get(key);period=t-start;break}
     seen.set(key,t)
    }
    states.push(x);x=tick(x,t)
   }
   const path={arm,states,start,period,actions};
   cache.set(arm,path);return path
  }
  // Check full intra-ring probes even across a contact. In a three-step
  // probe there is at most one exchange. Its incoming bits from the other
  // six rings are independent of any local edit up to that exchange.
  const probes=[];
  for(const [a,N] of ring.neighbors.entries())for(const b of N)for(const c of ring.neighbors[b]){
   if(a===c||N.includes(c))continue;
   for(const h of ring.neighbors[b])if(h!==a&&h!==c)probes.push([a,b,c,h])
  }
  const table=new Uint16Array(6144),plain=Uint16Array.from({length:2048},(_,s)=>ring.step(s));
  const activeCache=new Map();
  function active(x,t,i){
   const phase=t%4;
   if(!phase)return ring.active(x[i]);
   let y=x;
   for(let k=phase;k<4;k++)y=y.map(ring.step);
   const bits=gate(y,i),key=(phase*2048+bits)*2048+x[i];
   if(activeCache.has(key))return activeCache.get(key);
   for(let j=0;j<3;j++)for(let z=0;z<2048;z++){
    const v=plain[z];
    table[(j<<11)+z]=((j+1)<<11)|(phase+j===3?(~v&bits):v)
   }
   const yes=probes.some(p=>qualifies(table,x[i],...p));
   activeCache.set(key,yes);return yes
  }
  function live(path){
   if(!path.period)return null;
   return path.states.some((x,t)=>t>=path.start&&sites.some(i=>active(x,t,i)))
  }
  function support(path){
   return sites.filter(i=>path.states.some((x,t)=>t>=4&&x[i]!==0))
  }
  const returns=(path,x)=>path.period!==null&&path.states.some((y,t)=>t>=path.start&&t%4===0&&same(y,x));
  function event(arm,t,i){return ring.active(at(run(arm),t)[i])}
  function gone(arm){return live(run(arm))===false}
  function assess(){
   const base=run(),pair=at(base,4),out=at(base,12),L=run('leftOnly'),R=run('rightOnly');
   const left=support(L),right=support(R);
   const twin=ring.active(pair[1])&&pair[1]===pair[2]&&pair.filter(Boolean).length===2;
   const source=twin&&returns(base,initial)&&['sourceErase','sourceCut'].every(a=>
    !event(a,4,1)&&!event(a,4,2)&&gone(a))&&same(at(run('sourceRescue'),4),pair);
   const alone=(p,tag)=>returns(p,at(p,4))&&gone(tag+'Erase')&&gone(tag+'Cut')&&
    returns(run(tag+'Rescue'),at(p,4));
   const split=source&&!left.some(i=>right.includes(i))&&alone(L,'soloLeft')&&alone(R,'soloRight')&&gone('neither');
   const merged=split&&ring.active(out[6])&&out.filter(Boolean).length===1&&
    ['leftOnly','rightOnly','neither','leftErase','leftCut','rightErase','rightCut'].every(a=>!event(a,12,6))&&
    ['leftRescue','rightRescue'].every(a=>same(at(run(a),12),out));
   return {code,twin,source,split,merged,left,right,period:base.period,back:merged&&same(at(base,24),initial)&&!event('jointErase',24,0)&&!event('jointCut',24,0)&&
    gone('jointErase')&&gone('jointCut')&&same(at(run('jointRescue'),24),initial)}
  }
  // Exhaust both single-site perturbations, including the unchanged case.
  // A different complete read counts only if each matched control differs.
  function variants(){
   const pair=at(run(),4),rows=[];
   for(let a=-1;a<11;a++)for(let b=-1;b<11;b++){
    let x=pair.slice();
    if(a>=0)x[1]=toggle(x[1],a);
    if(b>=0)x[2]=toggle(x[2],b);
    for(let t=4;t<12;t++)x=tick(x,t);
    const s=x[6];rows.push({a,b,s,active:ring.active(s)})
   }
   for(const row of rows){
    const {a,b,s}=row;
    row.novel=row.active&&s!==rows[0].s&&s!==rows[(a+1)*12].s&&s!==rows[b+1].s
   }
   return rows
  }
  return {code,contact,step,run,at,active,live,assess,variants,events:ring.events}
 }
 function survey(){return Array.from({length:64},(_,code)=>create(code).assess())}
 globalThis.GenesisFork=Object.freeze({create,survey,arms:Object.freeze(arms),links:Object.freeze(links.map(a=>Object.freeze(a)))})
})();
