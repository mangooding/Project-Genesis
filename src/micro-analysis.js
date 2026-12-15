(() => {
'use strict';
const {distribution,M,bins,threshold,hbarc}=MicroPhysics;
const sum=a=>a.reduce((x,y)=>x+y,0);
const clamp=v=>Math.min(1,Math.max(0,v));
const f=v=>v.toFixed(2);
function histogram(hits){
 const counts=new Array(bins).fill(0);
 for(const z of hits)counts[z.bin]++;
 return counts
}
// Geometry and known phase only. None of these estimators receives the marker setting.
function estimate({energy,spacing,width,phase,slits},hits){
 const labels=['矩估计','反驳检验','后验均值','近期拟合','四态证据'];
 if(slits==='single'||hits.length<12)return labels.map((name,i)=>[name,slits==='single'?'不可辨识':'等待样本',slits==='single'?'单缝没有两条可干涉的路径。仅从屏上落点也无法区分单缝和两缝完全去相干。':'至少积累 12 个落点，再估计条纹可见度。']);
 const {pdf:p,lambda}=distribution({energy,spacing,width,phase,slits,visibility:0});
 const t=p.map((_,i)=>Math.cos(2*Math.PI*spacing*Math.sin(Math.atan(((i+.5)/bins*12-6)/1000))/lambda+phase));
 const m=sum(p.map((a,i)=>a*t[i])),m2=sum(p.map((a,i)=>a*t[i]**2));
 const n=hits.length,counts=histogram(hits),recent=histogram(hits.slice(-256));
 const a=sum(t.map((v,i)=>v*counts[i]))/n;
 const moment=clamp((a-m)/Math.max(1e-10,m2-a*m));
 const ls=[],lr=[];
 for(let k=0;k<=100;k++){
  const v=k/100;let s=0,r=0;
  for(let i=0;i<bins;i++)if(counts[i]){
   const log=Math.log(Math.max(1e-15,1+v*t[i]))-Math.log1p(v*m);
   s+=counts[i]*log;r+=recent[i]*log
  }
  ls.push(s);lr.push(r)
 }
 const best=Math.max(...ls),match=ls.map((s,i)=>best-s<2?i/100:null).filter(x=>x!==null);
 const w=ls.map(z=>Math.exp(z-best)),mean=sum(w.map((z,i)=>i*z))/(100*sum(w));
 const short=lr.indexOf(Math.max(...lr))/100;
 // Score independent blocks for strong fringes vs. no fringes.
 let plus=0,minus=0;
 for(let j=0;j+128<=n;j+=128){
  let odds=0;
  for(let k=j;k<j+128;k++)odds+=Math.log1p(.8*t[hits[k].bin])-Math.log1p(.8*m);
  if(odds>3)plus++;if(odds< -3)minus++
 }
 const verdict=plus?(minus?'证据冲突':'支持强干涉'):(minus?'倾向无干涉':'证据不足');
 return [
  [labels[0],'V ≈ '+f(moment),'由落点的平均相位余弦反推干涉可见度 V。已校正单缝包络的贡献，并将估计限制在 0 到 1。'],
  [labels[1],f(match[0])+'–'+f(match.at(-1)),'保留对数似然比最佳候选低不到 2 的 V 值。这里显示未被排除的范围，并非严格的置信区间。'],
  [labels[2],'V ≈ '+f(mean),'把 0 到 1 等分为 101 个候选可见度，赋予相同先验，再根据整组落点的似然计算后验均值。'],
  [labels[3],'V ≈ '+f(short),'只取最后 '+Math.min(256,n)+' 个落点，选择对数似然最大的 V。少量样本会使结果波动。'],
  [labels[4],verdict,`每 128 个落点比较 V = 0.8 和 V = 0 两个具体假说。对数似然差超过 ±3 才分别记录。支持前者 ${plus} 组，支持后者 ${minus} 组。两者都出现就保留冲突。这是演示判据，不能由此断定电子具体经过了哪条缝。`]
 ];
}
function category(z){
 if(z.elastic)return '弹性散射';
 if(z.W<threshold)return '未达阈值';
 if(z.W>=2&&z.q2>=1)return '深度非弹性';
 if(z.W<2)return '低 W 非弹性';
 return '低 Q² 非弹性'
}
function reconstruct(E,theta,Ep){
 const q2=4*E*Ep*Math.sin(theta/2)**2,nu=E-Ep;
 return {q2,nu,x:q2/(2*M*nu),W:Math.sqrt(Math.max(0,M*M+2*M*nu-q2)),resolution:hbarc/Math.sqrt(q2)}
}
function proton({E,Ep,theta}){
 const obs=reconstruct(E,theta,Ep),elastic=E/(1+2*E/M*Math.sin(theta/2)**2);
 const bands=[-.02,.02].map(d=>reconstruct(E,theta,Math.min(elastic,Ep*(1+d))));
 const low=bands[0].q2>=1,high=bands[1].W>=2;
 const det=Ep*.02;
 const like=z=>Math.exp(-.5*((Ep-z)/det)**2);
 let alt=0,nAlt=0;
 for(let j=0;j<95;j++){
  const x=.05+.01*j,ep=E/(1+2*E/(M*x)*Math.sin(theta/2)**2);
  if(reconstruct(E,theta,ep).W>=threshold){alt+=like(ep);nAlt++}
 }
 const post=like(elastic)/(like(elastic)+alt/Math.max(1,nAlt));
 return [
  ['动量转移','Q² '+f(obs.q2),`由出射电子反推 Q² = 4EE′ sin²(θ/2) = ${f(obs.q2)} GeV²。对应特征长度 ℏc/√Q² 约 ${obs.resolution.toFixed(4)} fm。`],
  ['弹性检验',Math.abs(Ep-elastic)<1e-7?'符合弹性':'偏离弹性',`若质子保持完整，出射能量应为 ${elastic.toFixed(4)} GeV。当前 E′ 为 ${Ep.toFixed(4)} GeV。这里对比理想运动学数值。`],
  ['弹性后验',!Number.isFinite(post)||!nAlt?'候选不足':(post*100).toFixed(1)+'%','示例模型假定两类先验各半，出射能量读数的高斯标准差为该读数的 2%。非弹性一侧等权取能产生新强子的 x 网格。此数值依赖人为先验，不代表实际碰撞概率。'],
  ['读数敏感性',f(bands[0].x)+'–'+f(bands[1].x),'固定入射能量和角度，将出射能量上下扰动 2%，限制在弹性上界以内，反推 x 的区间。'],
  ['深散射判据',low&&high?'稳定达标':obs.q2>=1&&obs.W>=2?'边界待核':'证据不足','把 Q² ≥ 1 GeV² 和 W ≥ 2 GeV 作为本实验的教学筛选条件。若 E′ 改变 ±2% 后仍满足两项，才记作稳定达标。单次事件无法确定击中了哪一种夸克。']
 ]
}
globalThis.MicroAnalysis={histogram,estimate,category,reconstruct,proton};

})();
