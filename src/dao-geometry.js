(function(){
 'use strict';
 const tau=2*Math.PI;
 function oval(c,x,y,rx,ry,color,width=1,angle=0){
  c.beginPath();c.ellipse(x,y,rx,ry,angle,0,tau);
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 function star(g,x,y,r){
  const {glow,ink,tone,pale}=g;
  glow(x,y,r,tone+'60');glow(x,y,.45*r,tone+'bd');glow(x,y,.24*r,pale+'dc');
  ink(x,y,r*.1,pale)
 }
 const pretty=x=>String(Number(x.toFixed(6)));

 // Compare the integer target with the limit before rounding any finite sum.
 // In particular, a limit equal to the target can never count as an arrival.
 function journey(t,percent,target){
  const q=percent/100,limit=q===1?null:100/(100-percent);
  const relation=target*(100-percent)-100;
  const first=relation>=0?null:q===1?target:Math.ceil(Math.log1p(-target*(100-percent)/100)/Math.log(q));
  const steps=[0];
  for(let i=0;i<t;i++)steps.push(steps[i]+q**i);
  return {t,percent,target,limit,first,steps,distance:steps[t],arrived:first!==null&&t>=first}
 }
 function drawWave(g,s,b,phase){
  const {c,ink,glow,line,tone,pale,rnd}=g;
  // Both panels use exactly the same distance scale, including during zoom.
  const scale=84/Math.max(7,s.t,s.target),r=s.distance*scale,goal=s.target*scale;
  c.save();
  glow(0,0,96,tone+'18');
  for(let j=0;j<120;j++){
   const a=j*tau/120,outer=j%5?90:94;
   line([[87*Math.cos(a),87*Math.sin(a)],[outer*Math.cos(a),outer*Math.sin(a)]],tone+(j%5?'33':'85'),.7)
  }
  c.setLineDash([3,3]);
  oval(c,0,0,goal,goal,'#dfcfff',1.1);c.setLineDash([]);
  for(let i=0;i<4;i++){
   const a=i*tau/4,x=goal*Math.cos(a),y=goal*Math.sin(a);
   ink(x,y,1.5,'#e6d4ff');glow(x,y,5,'#e6d4ff73')
  }
  c.globalCompositeOperation='lighter';
  for(let i=1;i<s.t;i++){
   const ri=s.steps[i]*scale;
   oval(c,0,0,ri,ri,tone+'50',.8);
   const a=i*2.4+.13*phase;
   ink(ri*Math.cos(a),ri*Math.sin(a),1.2,tone)
  }
  if(r>0){
   const shell=c.createRadialGradient(0,0,0,0,0,r);
   shell.addColorStop(0,tone+'04');shell.addColorStop(.8,tone+'0d');
   shell.addColorStop(.97,tone+'49');shell.addColorStop(1,tone+'8f');
   c.fillStyle=shell;c.beginPath();c.arc(0,0,r,0,tau);c.fill();
   for(let i=0;i<10;i++){
    const a=phase*.12+i*.32;
    oval(c,0,0,r*.997,r*(.72+.22*Math.sin(i*.7)),tone+'39',.67,a)
   }
   for(let j=0;j<300;j++){
    const a=tau*rnd()+phase*.1,rr=r*Math.sqrt(1-rnd()**4);
    ink(rr*Math.cos(a),rr*Math.sin(a),.18+.64*rnd(),j%6?tone+'b0':pale)
   }
   oval(c,0,0,r,r,tone,1.2);
   const a=phase*.52;
   star(g,r*Math.cos(a),r*Math.sin(a),13)
  }
  star(g,0,0,15);
  c.restore()
 }
 const infinity={
  title:'无限',question:'能永远走下去，就一定能抵达任意远处吗？',
  worlds:['等步前进','等比前进'],start:8,metric:'累计路程',
  controls:[{label:'步长保留',min:50,max:100,value:80,unit:'%'},{label:'目标半径',min:2,max:16,value:5,unit:' 格'}],
  run(t,[percent,target]){
   const a=journey(t,100,target),b=journey(t,percent,target);
   const lead=a.arrived?'甲已到达目标。':'甲第 '+target+' 拍到达。';
   const tail=b.first!==null?'乙'+(b.arrived?'已于':'将在')+'第 '+b.first+' 拍到达。':
     b.limit===target?'乙还差 '+pretty(target-b.distance)+' 格。每拍缩短差距，却永远有余量。':
     '乙的极限约为 '+pretty(b.limit)+' 格，小于目标 '+target+' 格。';
   const finding=b.first===null?(b.limit===target?'无限接近，永不到达':'目标在极限之外'):
     percent===100?'两道波前始终重合':b.arrived?'两道波前都已抵达':'两条路径都可到达';
   return {states:[a,b],readings:[a,b].map(x=>pretty(x.distance)+' 格'),finding,detail:lead+tail}
  },
  draw:drawWave,
  method:'从第 0 拍的原点出发，第一步都走 1 格。甲每步不变。乙每步保留上一步的比例 q。若 q 小于 1，前 n 步共走 (1−qⁿ)/(1−q) 格，极限是 1/(1−q)。q 等于 1 时路程无界。实线是波前，虚线是目标。两图同步缩放，抵达拍号由公式计算。',
  guide:'目标设为 5 格，把步长保留从 80% 调到 81%。逐拍走到第 15 拍，观察这 1% 如何改变可达性。',
  link:'relation',bridge:'这里的路程有上界。进入「关系」，再看一条路能否抵达还取决于哪些连接。'
 };
 // A rotationally equivariant map, with an unstable point at r=0
 // and an entire circle of fixed points at r=1.
 function valley(t,offset,degrees){
  const angle=degrees*Math.PI/180,trail=[offset/1000];
  for(let i=0;i<t;i++){
   const r=trail[i];
   trail.push(2*r/Math.sqrt(1+3*r*r))
  }
  const radius=trail[t],x=radius*Math.cos(angle),y=radius*Math.sin(angle);
  return {t,angle,radius,x,y,height:(1-radius**2)**2,trail}
 }
 function drawValley(g,s,b,phase){
  const {c,ink,line,glow,tone,pale,rnd}=g;
  // Oblique view of the surface. A marker on the floor shows the axial
  // displacement separately from the height of the point on the surface.
  const surface=(r,a)=>[64*r*Math.cos(a),22+32*r*Math.sin(a)-55*(1-r*r)**2];
  c.save();glow(0,3,96,tone+'20');
  for(let i=0;i<3;i++)oval(c,0,41,89-i*4,44-i*2,tone+'36',.7);
  const [x,y]=surface(s.radius,s.angle),px=64*s.x,py=41+32*s.y;
  c.setLineDash([2,3]);line([[0,41],[px,py],[x,y]],tone+'aa',1);c.setLineDash([]);
  ink(px,py,2,tone);
  c.globalCompositeOperation='lighter';
  const levels=Array.from({length:38},(_,i)=>1.4*i/37);
  for(const r of levels){
   const [cx,cy]=surface(r,0);
   oval(c,0,cy,cx,cx/2,tone+(r<.6?'58':'36'),.72)
  }
  for(let j=0;j<44;j++){
   const a=tau*j/44;
   line(levels.map(r=>surface(r,a)),tone+'44',.62)
  }
  for(let k=0;k<3;k++)oval(c,0,22,64,32,tone+(k===0?'ff':'2a'),1+k*3);
  for(let i=0;i<290;i++){
   const a=rnd()*tau+phase*.05,r=i%3 ? .94+.12*rnd():rnd()*1.4;
   const [u,v]=surface(r,a);
   ink(u,v,rnd()**3*.85+.22,i%8?tone+'c4':pale)
  }
  oval(c,0,-33,9,4.5,pale+'88',.9);
  if(s.radius){
   const path=Array.from({length:38},(_,i)=>surface(s.radius*i/37,s.angle));
   line(path,pale+'ae',1.35);
   for(const r of s.trail){
    const [u,v]=surface(r,s.angle);
    ink(u,v,1.36,pale)
   }
  }
  c.restore();
  c.save();
  glow(x,y,23,'#0c071ffe');
  oval(c,x,y,10+1.8*Math.sin(phase*2),10+1.8*Math.sin(phase*2),pale+'89',.92);
  star(g,x,y,35);
  c.restore()
 }
 const symmetry={
  title:'对称',question:'法则不偏向任何方向，世界为什么会选中一个方向？',
  worlds:['精确居中','初始扰动'],start:10,metric:'距中心',
  controls:[{label:'初始偏移',min:0,max:20,value:2,unit:'‰'},{label:'偏移方位',min:0,max:359,value:32,unit:'°'}],
  run(t,[offset,degrees]){
   const a=valley(t,0,0),b=valley(t,offset,degrees);
   const show=r=>r>.99995?'＞0.9999':String(Number(r.toFixed(4)));
   const finding=!offset?'中心没有自行选择方向':b.radius<.1?'细小的偏移决定方向':
    b.radius<.95?'位置偏离，法则仍然对称':'无数个方向共享一个谷底';
   const detail=offset?'甲仍在中心。乙与中心的距离约为最初 '+offset+'‰ 偏移的 '+Number((b.radius*1000/offset).toFixed(2))+' 倍。旋转 '+degrees+'° 只选定方位，不改变距离。':
    '甲乙都精确停在中心。改变方位也无效，给一点偏移才能离开这个不稳定的平衡点。';
   return {states:[a,b],readings:[a,b].map(v=>show(v.radius)),finding,detail}
  },
  draw:drawValley,
  method:'环形势谷的高度 V=(r²−1)²。中心是局部高点，半径 1 的圆周都是谷底。每拍将位置向量乘以 2/√(1+3r²)。该系数只看半径，先旋转再演化与先演化再旋转等价。初始偏移以谷底半径的千分比表示。模型按斜视图绘制，0° 朝右，顺时针为正。',
  guide:'将初始偏移从 0 调到 1‰，走到第 12 拍。把方位转过半圈，看看哪个读数依然不变。',
  link:'emergence',bridge:'对称法则容许有方向的结果。进入「涌现」，观察局部运动何时形成整体旋转。'
 };
 // Compute every generation exactly. Only the render tree is pruned at
 // sub-pixel radii, so the counts do not depend on display resolution.
 function nest(t,branches,cap){
  const depth=Math.min(t,cap),frontier=branches**depth;
  const total=branches===1?depth+1:(branches*frontier-1)/(branches-1);
  return {branches,depth,total,frontier}
 }
 function drawNest(g,s,b,phase){
  const {c,ink,line,glow,tone,pale,rnd}=g;
  const k=s.branches;
  const ratio=[0,.81,.46,.427,.38][k],orbit=[0,.161,.488,.52,.58][k];
  function ring(x,y,r,a,depth){
   if(r<2.4){
    ink(x,y,r*.66,depth<s.depth?tone:pale);return
   }
   const leaf=depth===s.depth;
   if(r>7){
    glow(x,y,r,tone+(leaf?'75':'22'));
    const band=c.createRadialGradient(x,y,r*.72,x,y,r);
    band.addColorStop(0,tone+'00');band.addColorStop(1,tone+'26');
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=band;c.fill();
    oval(c,x,y,r*.94,r*.94,tone+'40',.72);
    for(let j=0;j<r*.7;j++){
     const theta=tau*rnd()+a,rr=r*(.74+.26*rnd());
     ink(x+rr*Math.cos(theta),y+rr*Math.sin(theta),rnd()*.54+.19,tone+'b5')
    }
   }
   oval(c,x,y,r,r,tone+(leaf?'de':'ad'),r>45?1.08:.7);
   if(leaf){
    if(r<6){ink(x,y,r*.25,pale);return}
    star(g,x,y,Math.min(r*.86,27));
    return
   }
   for(let j=0;j<k;j++){
    const theta=a+tau*j/k,dx=r*Math.cos(theta),dy=r*Math.sin(theta);
    const u=x+orbit*dx,v=y+orbit*dy;
    if(r>9){
     line([[x+.96*dx,y+.96*dy],[x+dx,y+dy]],pale,1);
     glow(x+.98*dx,y+.98*dy,Math.min(9,r*.26),tone+'d1');
     ink(x+.98*dx,y+.98*dy,r>27?1.1:.65,pale)
    }
    ring(u,v,r*ratio,theta+(k===1 ? .93:Math.PI/k),depth+1)
   }
  }
  c.save();c.globalCompositeOperation='lighter';
  ring(0,0,88,-Math.PI/2+.075*phase,0);
  c.restore()
 }
 const recursion={
  title:'递归',question:'每个世界都包含更小的世界，在哪里停下？',
  worlds:['单支嵌套','多支嵌套'],start:7,metric:'世界总数',
  controls:[{label:'每层分支',min:2,max:4,value:3,unit:'个'},{label:'终止深度',min:0,max:16,value:12,unit:'层'}],
  run(t,[branches,cap]){
   const a=nest(t,1,cap),b=nest(t,branches,cap);
   const finding=!cap?'只有最外层的世界':t>=cap?'触及边界，递归终止':!t?'同一个起点':'相同深度，不同规模';
   const detail='最外层算第 0 层。第 '+b.depth+' 层，甲有 1 个世界，乙有 '+b.frontier+' 个。'+
    (t>=cap?'到达终止深度后，时间继续，层数不再增加。':'下一层，乙会再生成 '+b.frontier*branches+' 个。');
   return {states:[a,b],readings:[a,b].map(x=>String(x.total)),finding,detail}
  },
  draw:drawNest,
  method:'每拍只展开最新一层。甲的每个世界内含 1 个子世界，乙的每个世界内含 k 个。到深度 d 时，甲共有 d+1 个，乙共有 1+k+…+kᵈ 个。在终止层不再复制。圆代表嵌套范围，太小的子树合画成光点。计数包含所有层，有限展开不等于完成无限递归。',
  guide:'把每层分支调到 4，终止深度调到 3。第 3 拍乙共有 85 个世界。继续播放，再放开深度限制。',
  link:'identity',bridge:'每个子世界继承同一条生成规则。进入「同一性」，追问共享规则是否就算同一个存在。'
 };
 Object.assign(globalThis.Dao.models,{infinity,symmetry,recursion})
})();
