(() => {
'use strict';
// All five observers see the schedule but only the readings through the current tick.
globalThis.paradoxObservers=function({a,b,baseA,baseB,events},t){
 const end=Math.floor(t),tol=.01,n=end+1;
 const schedule=new Map();
 let first=Infinity;
 for(const e of events){
  first=Math.min(first,e.t);
  // Skip simultaneous interventions when testing single-event responses.
  schedule.set(e.t,schedule.has(e.t)?null:e)
 }
 let peak=0,side='',when=0,onset=-1,count=0,prevA=0,prevB=0;
 let pulses=0,cross=0,looks=0,changed=0;
 for(let i=0;i<=end;i++){
  const x=a[i]-baseA[i],y=b[i]-baseB[i];
  const useA=Math.abs(x)>=Math.abs(y),diff=useA?x:y;
  if(Math.abs(diff)>Math.abs(peak)){peak=diff;side=useA?'A':'B';when=i}
  if(Math.abs(diff)>tol){if(onset<0)onset=i;count++}
  const e=schedule.get(i),da=Math.abs(x-prevA),db=Math.abs(y-prevB);
  if(i>0&&e?.kind==='pulse'){
   pulses++;if((e.side==='A'?db:da)>tol)cross++
  }
  if(i>0&&e?.kind==='look'){
   looks++;if(Math.max(da,db)>tol)changed++
  }
  prevA=x;prevB=y
 }
 const early=onset>=0&&onset<first;
 const timing=first===Infinity?['缺少事件','安排一次未来脉冲，再检查脉冲前的光度。']:
  first===0?['缺少前段','首次事件就在第 0 拍。把它推迟几拍，留一段时间检查事前偏差。']:
  early?['提前 '+(first-onset)+' 拍',`第 ${onset} 拍的光度已经偏离对照超过 ${tol}，首个事件却排在第 ${first} 拍。试着推迟这个事件，看偏差是否跟着移动。`]:
  ['暂无反例',`首个事件排在第 ${first} 拍。已读到第 ${Math.min(end,first-1)} 拍，事前光度与对照之差均未超过 ${tol}。`];
 const against=looks-changed;
 return [
  ['峰值偏差',count?side+(peak>0?' 偏亮':' 偏暗'):'符合对照',count?
   `最大偏差出现在第 ${when} 拍。与同拍对照相比，${side} 宇宙的光度${peak>0?'高':'低'}了 ${Math.abs(peak).toFixed(3)}。`:
   `已比较 ${n} 拍，两边光度与各自对照之差均未超过 ${tol}。`],
  ['事前检验',...timing],
  ['偏离率后验',((count+1)*100/(n+2)).toFixed(1)+'%',
   `${n} 拍中有 ${count} 拍至少一侧偏离对照超过 ${tol}。假设各拍独立且偏离率固定，均匀先验给出的后验均值为 (${count} + 1) / (${n} + 2)。相邻读数可能相关，此估计仅作演示。`],
  ['跨界同步',pulses?cross+' / '+pulses:'等待脉冲',
   `从第 1 拍起，只检查单独施加一次脉冲的时刻。${pulses} 次中有 ${cross} 次，另一侧相对对照的偏差比前一拍变化超过 ${tol}。同步也可能来自早先的余波。`],
  ['观测效应',changed?(against?'证据冲突':'有支持'):(against?'有反例':'证据不足'),
   `从第 1 拍起，检验单独观测时是否总有一侧的光度偏差比前一拍变化超过 ${tol}。支持 ${changed} 次，反例 ${against} 次。试着移除观测再比较，检查是否另有原因。`]
 ]
};
})();
