(function(){
 'use strict';
 const tau=Math.PI*2;
 const orbit=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];
 const pct=x=>Number((100*x).toFixed(2))+'%';

 // Every quantum has one permanent identity. Core transfers are independent
 // of the observer's boundary. A leaked quantum remains in the outer halo.
 const total=96;
 function inventory(t,flux,radius){
  const cut=48+Math.round(24*Math.sin(t*tau/8));
  const core=[0,0],escaped=[],inside=[];
  for(let id=0;id<total;id++){
   const order=(id*37+53)%total;
   if(order<t*flux){
    const age=t-1-Math.floor(order/flux);
    escaped.push({id,r:Math.min(92,46+age*5),age})
   }else{
    const group=+(id>=cut);
    core[group]++;inside.push({id,group})
   }
  }
  const outside=escaped.filter(p=>p.r>radius).length;
  return {core,inside,escaped,flux,radius,outside,count:total-outside}
 }
 function ring(c,r,color,width=1){
  c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 function drawReservoir(g,state,b,phase){
  const {c,ink,glow,line,tone,pale}=g;
  const {inside,escaped,core,radius}=state;
  const rim='#9be9de',lost='#ff9679';
  c.save();
  glow(0,0,93,tone+'23');
  ring(c,43,tone+'66',1);
  c.setLineDash([2,3]);ring(c,radius,rim+'cf',.9);c.setLineDash([]);
  for(let k=0;k<32;k++){
   const a=k*tau/32;
   line([orbit(a,radius-1.6),orbit(a,radius+(k%4===0?3.4:1.8))],rim+(k%4?'60':'bd'),.8)
  }
  c.globalCompositeOperation='lighter';
  // Detached quanta curve into the observation halo. Only the heads count.
  for(const {id,r,age} of escaped){
   const a=id*2.39996+phase*.065+age*.2;
   const col=r>radius?lost:rim;
   const trail=[];
   for(let k=0;k<=10;k++)trail.push(orbit(a-.025*k,Math.max(43,r-.73*k)));
   line(trail,col+'57',1);
   const [x,y]=orbit(a,r);
   glow(x,y,6,col+'62');ink(x,y,1.6,col);ink(x,y,.72,pale)
  }
  c.rotate(phase*.14-.43);
  // Two vortices share a thin stream of light. Its direction follows the tide.
  for(let i=0;i<12;i++){
   const points=[];
   for(let j=0;j<=48;j++){
    const u=j/48;
    points.push([-22+44*u,Math.sin(tau*u)*(.25*i+4)+Math.sin(Math.PI*u)*(i-6)*.53])
   }
   line(points,tone+'3b',.75)
  }
  for(let k=0;k<2;k++){
   const sign=k?1:-1,x0=sign*21;
   const col=k?'#ae96ff':tone,weight=core[k]/72;
   glow(x0,0,21,col+'54');
   for(let arm=0;arm<6;arm++){
    const points=[];
    for(let j=0;j<38;j++){
     const a=arm*tau/6+(phase*.48+j*.089)*sign,r=2+j*.44;
     points.push([x0+r*Math.cos(a),r*Math.sin(a)])
    }
    line(points,col+'75',.8)
   }
   glow(x0,0,6+10*weight,col+'ba');
   if(core[k])ink(x0,0,1+weight*2,pale)
  }
  for(const {id,group} of inside){
   const sign=group?1:-1,r=3+((id*7)%32)*.46;
   const a=sign*(phase*.48+r*.21)+(id%6)*tau/6;
   const col=group?'#ceb8ff':tone;
   const x=sign*21+r*Math.cos(a),y=r*Math.sin(a);
   glow(x,y,3.6,col+'7d');ink(x,y,1.07,pale)
  }
  c.restore()
 }
 const conservation={
  title:'守恒',question:'当光越过边界，究竟是光消失了，还是我们少算了一部分？',
  worlds:['封闭双核','开放双核'],start:9,metric:'界内光量',
  controls:[{label:'每拍逸出',min:0,max:5,value:4,unit:'份'},{label:'观测半径',min:45,max:96,value:60,unit:'格'}],
  run(t,[flux,radius]){
   const left=inventory(t,0,radius),right=inventory(t,flux,radius);
   const n=right.escaped.length;
   const finding=right.outside?'越过边界的光仍然存在':n?'逸出的光还在观测范围内':'两核交换，总量未变';
   const detail='甲的两核各有 '+left.core.join('、')+' 份。乙逸出 '+n+' 份，其中 '+(n-right.outside)+' 份仍在虚线内。界内 '+right.count+' ＋ 界外 '+right.outside+' ＝ 96。';
   return {states:[left,right],readings:[left.count+' 份',right.count+' 份'],finding,detail}
  },
  draw:drawReservoir,
  method:'每个世界有 96 份光，两个光核按八拍周期交换。开放双核每拍还把指定份数送到半径 46 格处。逸出的光每拍向外移动 5 格，到 92 格停留。虚线圈内和线上都计入读数。无论如何移动观测边界，每份光都只归入一侧。',
  guide:'把每拍逸出调到 4，停在第 9 拍。把观测半径从 45 拉到 92，看看消失的 36 份光去了哪里。',
  link:'boundary',bridge:'在边界实验中，改动边界还能改变系统真正接收的信号。这里的虚线只控制统计范围。'
 };

 // Split light deterministically in one world, then sample the same binary
 // paths in the other. Reserve 16 draws per ray so changing t keeps prefixes.
 function rays(t,size,seed){
  const levels=Array.from({length:t+1},(_,k)=>Array(k+1).fill(0));
  const right=levels.map(row=>row.slice()),first=[];
  levels[0][0]=1;
  if(!size){
   for(let k=0;k<t;k++)for(let j=0;j<=k;j++){
    const half=levels[k][j]/2;
    right[k][j]=half;
    levels[k+1][j]+=half;levels[k+1][j+1]+=half
   }
  }else{
   let x=seed;
   for(let n=0;n<size;n++){
    let pos=0;
    if(!n)first.push(pos);
    for(let k=0;k<16;k++){
     x=(Math.imul(1664525,x)+1013904223)>>>0;
     if(k>=t)continue;
     const step=x>>>31;
     right[k][pos]+=step/size;pos+=step;
     levels[k+1][pos]+=1/size;
     if(!n)first.push(pos)
    }
   }
  }
  const fraction=levels[t].slice(Math.floor(t/2)+1).reduce((a,b)=>a+b,0);
  return {levels,right,first,fraction,size}
 }
 function drawBranches(g,state,b,phase){
  const {c,glow,ink,line,tone,pale}=g;
  const {levels,right,first}=state;
  const t=levels.length-1,point=(k,j)=>[(j*2-k)*5.45,-81+k*7.7];
  const peak=Math.max(...levels[t]);
  c.save();
  glow(0,-37,61,tone+'14');
  for(let k=0;k<=16;k++)for(let j=0;j<=k;j++){
   const [x,y]=point(k,j);
   if(k>t||!levels[k][j])ink(x,y,.72,'#a5c0e64a')
  }
  c.globalCompositeOperation='lighter';
  for(let k=0;k<t;k++)for(let j=0;j<=k;j++){
   const from=point(k,j);
   for(let dir=0;dir<2;dir++){
    const p=dir?right[k][j]:levels[k][j]-right[k][j];
    if(p<1e-10)continue;
    const to=point(k+1,j+dir);
    line([from,to],tone+'47',1.1+Math.sqrt(p)*4.5);
    line([from,to],tone+'d6',.22+Math.sqrt(p)*1.85)
   }
  }
  if(first.length>1){
   const path=first.map((j,k)=>point(k,j));
   line(path,'#ff90ad74',2.7);line(path,pale,1.15);
   const u=phase%1,from=path[t-1],to=path[t];
   glow(to[0]*u+from[0]*(1-u),to[1]*u+from[1]*(1-u),6,'#ffbad8b0')
  }
  for(let k=0;k<=t;k++)for(let j=0;j<=k;j++){
   if(!levels[k][j])continue;
   const [x,y]=point(k,j),scale=Math.sqrt(levels[k][j]);
   glow(x,y,1.6+scale*6,tone+'86');
   ink(x,y,.35+scale*1.75,first[k]===j?pale:tone)
  }
  // The highlighted zone is strictly to the right of the origin.
  line([[-92,87],[92,87]],'#a7bdd464',.7);
  c.setLineDash([1.5,2.8]);line([[0,46],[0,91]],'#d1eeff86',.8);c.setLineDash([]);
  for(let j=0;j<=t;j++){
   const [x,y]=point(t,j),p=levels[t][j];
   const color=x>0?'#74eace':tone;
   c.fillStyle=color+'20';c.fillRect(x-3.25,55,6.5,31);
   if(!p)continue;
   const h=1+29*p/peak;
   line([[x,y+2],[x,86-h]],color+'40',.82);
   c.fillStyle=color+'a4';c.fillRect(x-3.25,86-h,6.5,h);
   line([[x-3.25,86-h],[x+3.25,86-h]],pale,1);
   if(first[t]===j)ink(x,91,2,pale)
  }
  c.restore()
 }
 const chance={
  title:'必然与偶然',question:'没有哪束光注定向右，整群光的去向却能算出来吗？',
  worlds:['等分光路','逐束抽样'],start:14,metric:'右侧占比',
  controls:[{label:'抽样数量',min:1,max:1024,value:128,unit:'束'},{label:'随机种子',min:1,max:999,value:37,unit:''}],
  run(t,[size,seed]){
   const exact=rays(t,0,seed),sample=rays(t,size,seed);
   const x=sample.first[t]*2-t,right=Math.round(sample.fraction*size);
   const pos=x?(x>0?'右侧':'左侧')+Math.abs(x)+' 格':'中央';
   const diff=Math.abs(sample.fraction-exact.fraction)*100;
   const gap=diff<1e-8?'':diff<.01?'不到 0.01':Number(diff.toFixed(2));
   const finding=!t?'所有光束从同一点出发':size===1?'一束光只走出一条路':gap?'抽样留下了偏差':'两种读数此刻相同';
   const detail='第一束光在'+pos+'。'+size+' 束里有 '+right+' 束落在右侧，'+(gap?'与等分结果相差 '+gap+' 个百分点。':'占比与等分结果一致。');
   return {states:[exact,sample],readings:[pct(exact.fraction),pct(sample.fraction)],finding,detail}
  },
  draw:drawBranches,
  method:'每拍光向左或右走一格。甲把每个位置的光量严格平分，得到全部路径的精确分布。乙用可复现的伪随机数逐束选择左右，亮线追踪第一束。柱高按各自最高柱归一，右侧占比只统计中心线以右的光。这个过程可以比较抽样偏差，无法裁定世界是否存在真正的随机。',
  guide:'固定第 14 拍，先只抽一束并更换种子，再把数量拉到 1024。观察第一束光和整群的偏差是否一起变化。',
  link:'possibility',bridge:'这里相遇的路径只累加光量。在可能性实验里，不同的候选路径还可以彼此抵消。'
 };

 // Each beat acts on two adjacent rings. Interleaving two 50-slot rows is
 // invertible even after erasure, but an unknown bit stays unknown.
 const sectors=50,marks=800;
 const origin=Array.from({length:marks},(_,i)=>{
  const row=Math.floor(i/sectors),theta=(i%sectors)*tau/sectors;
  return +(Math.cos(5*theta-.72*row+.68*Math.sin(.56*row))>.13)
 });
 function weave(cells,pair,shift,undo){
  const offset=pair*2*sectors;
  const input=cells.slice(offset,offset+2*sectors);
  for(let i=0;i<2*sectors;i++){
   const lane=+(i>=sectors),direction=lane?-1:1;
   const out=((i+sectors+direction*shift)%sectors)*2+lane;
   if(undo)cells[offset+i]=input[out];else cells[offset+out]=input[i]
  }
 }
 function rewind(t,shift,percent){
  const cells=origin.slice();
  for(let k=0;k<Math.min(t,8);k++)weave(cells,k,shift,false);
  const missing=t>=8?percent*8:0;
  if(missing)for(let k=0;k<missing;k++)cells[(k*317+239)%marks]=-1;
  for(let k=8;k<t;k++)weave(cells,15-k,shift,true);
  const displaced=cells.reduce((n,v,i)=>n+Number(v>=0&&v!==origin[i]),0);
  return {cells,missing,displaced,t}
 }
 function drawDial(g,state,b,phase){
  const {c,ink,glow,line,tone,pale}=g;
  const {cells,t}=state;
  c.save();
  glow(0,0,97,tone+'22');
  ring(c,90,tone+'84',.7);
  for(let k=0;k<sectors;k++){
   const a=k*tau/sectors;
   line([orbit(a,92),orbit(a,k%5===0?97:94)],k%5===0?pale:tone+'95',k%5===0?1.4:.8)
  }
  if(t<16){
   const next=t<8?t:15-t;
   ring(c,17+next*8.9,tone+'1d',8.7)
  }
  c.lineCap='round';
  for(let i=0;i<marks;i++){
   const row=Math.floor(i/sectors),r=15+4.45*row;
   const a=(i%sectors)*tau/sectors;
   if(cells[i]<0){
    ink(...orbit(a,r),.7,'#a5b4ca69');
    continue
   }
   const span=.043;
   c.beginPath();c.arc(0,0,r,a-span,a+span);
   c.strokeStyle=cells[i]?tone:tone+'43';
   c.lineWidth=cells[i]?2.75:1.3;c.stroke();
   if(cells[i]){
    const [x,y]=orbit(a,r);
    ink(x,y,.83,pale);
    if(i%3===0)glow(x,y,6,tone+'81')
   }
  }
  c.rotate(-tau*.25+phase*tau/16);
  ring(c,10,tone+'94',.8);line([[0,0],[9,0]],pale,1.35);
  ink(0,0,1.7,pale);glow(0,0,12,tone+'92');
  c.restore()
 }
 const irreversibility={
  title:'不可逆性',question:'把每一步都精确倒放，就能找回已经抹去的信息吗？',
  worlds:['保留刻度','抹去刻度'],start:14,metric:'可读刻度',
  controls:[{label:'错位步长',min:1,max:24,value:7,unit:'格'},{label:'抹除比例',min:0,max:100,value:55,unit:'%'}],
  run(t,[shift,percent]){
   const a=rewind(t,shift,0),b=rewind(t,shift,percent);
   const finding=t<8?'混合仍然保留全部刻度':t===8?(b.missing?'乙丢失了原始标记':'两份记录都完整'):
     t<16?'逆转相同的交换步骤':b.missing?'位置归位，标记仍有缺口':'两个世界都恢复了原图';
   const detail=t<8?'两边已错开 '+t+' 对环带。各有 '+a.displaced+' 格明暗不同于起点，信息仍然完整。':
     t<16?'已逆转 '+(t-8)+' 对环带。甲有 '+a.displaced+' 格仍与起点不同。乙还有 '+b.missing+' 格失去了明暗记录。':
     b.missing?'甲完整复原。乙的 '+b.missing+' 格只剩空位。若不知道原图，每个空位都可能曾经亮或暗。':'每次交换都有唯一的逆操作。没有抹除时，两边都能准确复原 800 格。';
   return {states:[a,b],readings:[marks+' 格',marks-b.missing+' 格'],finding,detail}
  },
  draw:drawDial,
  method:'16 圈环带各有 50 格亮暗标记。前八拍逐对反向错开环带，将两圈交织排列。第 8 拍末乙把指定比例的标记替换成未知，画成灰点。接着按逆序逐对解开排列。逆操作只读取当前刻度，原图仅用于比对。没有备份或其他先验时，抹除会让不同输入得到同一结果。',
  guide:'到第 16 拍比较两张图。把抹除比例调为 0，再改变错位步长。无论混合得多复杂，完整记录都能复原。',
  link:'memory',bridge:'这里在一个时刻抹掉标记。去记忆实验，观察旧信息逐渐衰减会怎样改变未来。'
 };
 Object.assign(globalThis.Dao.models,{conservation,chance,irreversibility});
})();
