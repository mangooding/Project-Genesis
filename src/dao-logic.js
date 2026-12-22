(function(){
 'use strict';
 const tau=2*Math.PI,rose='#ff89ae',jade='#8bf1d5';
 const polar=(a,r)=>[r*Math.sin(a),-r*Math.cos(a)];

 // Compare two separate bodies and one body with two visible images.
 const nonlocality={
  title:'非局域性',question:'相距遥远的两点，能不能是同一个存在？',
  worlds:['逐格传光','同体两影'],start:6,metric:'右端点亮',
  controls:[{label:'两端距离',min:3,max:12,value:9,unit:' 格'},{label:'点亮时刻',min:1,max:4,value:2,unit:' 拍'}],
  run(t,[distance,onset]){
   const steps=Math.min(distance,t-onset),lit=steps>=0,arrived=steps===distance;
   const local={distance,left:lit,right:arrived,front:Math.max(0,steps),arrival:onset+distance};
   const shared={distance,left:lit,right:lit,arrival:onset};
   const states=[local,shared];
   const readings=states.map(s=>(s.right?'第 ':'预计第 ')+s.arrival+' 拍');
   const finding=!lit?'光源还没有点亮':!arrived?'一端等待，另一端已亮':'此刻相同，来路不同';
   const detail=!lit?'第 '+onset+' 拍点亮左端。甲的两端相隔 '+distance+' 格，乙的两端共用同一个开关。':
    !arrived?'甲的光每拍前进一格，还差 '+(distance-steps)+' 格。乙在第 '+onset+' 拍就同时亮起，因为两端显示的是同一份状态。':
    '甲的光走了 '+distance+' 拍才到右端。乙的两幅影像一直同步。拉大距离，只有甲的等待时间会变长。';
   return {states,readings,finding,detail}
  },
  draw(g,s,b,phase){
   const {c,ink,glow,line,tone,pale,rnd}=g;
   const dx=31+2.9*s.distance,r=14+s.distance*.31;
   const point=u=>[dx*(2*u-1),-25*Math.sin(Math.PI*u)];
   c.save();c.rotate(-.32);
   if(b){
    // Both bright cores are projections of the same extended pattern.
    const color=s.left?tone:'#7988a7';
    glow(0,0,88,color+(s.left?'30':'12'));
    for(let j=0;j<32;j++){
     const angle=tau*j/32+.1*phase,loft=Math.sin(angle)*57;
     const arc=[];
     for(let i=0;i<=50;i++){
      const u=i/50,q=Math.sin(Math.PI*u);
      arc.push([(2*u-1)*dx+q*Math.cos(angle)*11,loft*q*(.65+.35*Math.cos(tau*u))])
     }
     line(arc,color+(j%5?'36':'88'),j%5 ? .6 : 1.1);
     for(let k=0;k<7;k++){
      const [x,y]=arc[1+Math.floor(rnd()*49)];
      ink(x,y,.32+rnd()*.56,color+'b0')
     }
    }
    // A shared envelope surrounds both images, with no relay in between.
    for(let j=0;j<8;j++){
     const shell=[];
     for(let k=0;k<=100;k++){
      const a=tau*k/100;
      shell.push([(dx+26-j*.73)*Math.cos(a),(49-j*.8+2*Math.sin(5*a+phase))*Math.sin(a)])
     }
     line(shell,color+(j===0?'96':'25'),j===0?1:.7)
    }
   }else{
    const fraction=s.left?Math.min(1,(s.front+phase-Math.floor(phase))/s.distance):0;
    const path=Array.from({length:81},(_,j)=>point(j/80));
    line(path,'#65789764',1.4);
    for(let k=0;k<2;k++){
     const trace=path.map(([x,y],j)=>[x,y+(k?1:-1)*5*Math.sin(Math.PI*j/80)*Math.cos(tau*j/18-phase)]);
     line(trace,tone+'57',.7)
    }
    if(s.left){
     const lit=path.slice(0,1+Math.floor(80*fraction));lit.push(point(fraction));
     line(lit,tone+'40',5);line(lit,tone,1.4);
     const [x,y]=point(fraction);glow(x,y,17,tone+'c0');ink(x,y,3,pale)
    }
    for(let j=1;j<s.distance;j++){
     const [x,y]=point(j/s.distance),hot=j<=s.front;
     ink(x,y,3.5,hot?tone:'#647996');ink(x,y,2.1,hot?pale:'#162338');
     if(hot)glow(x,y,9,tone+'ba')
    }
    // Short tick marks measure separation in the local world.
    for(let j=0;j<=s.distance;j++){
     const x=dx*(2*j/s.distance-1),edge=!j||j===s.distance;
     line([[x,32],[x,edge?40:36]],tone+'88',.8)
    }
    line([[-dx,35],[dx,35]],tone+'70',.8)
   }
   for(const sign of [-1,1]){
    const lit=sign===1?s.right:s.left,base=lit?tone:'#7786a2';
    const x=sign*dx;
    glow(x,0,r*1.92,base+(lit?'d1':'4c'));
    ink(x,0,r,'#071322');
    for(let j=0;j<8;j++){
     const loop=[];
     for(let i=0;i<=60;i++){
      const a=i*tau/60,d=r*(.97+.07*Math.sin(a*6+j*.67+phase));
      loop.push([x+Math.cos(a)*d,Math.sin(a)*d])
     }
     line(loop,base+(j%2?'70':'40'),.7)
    }
    for(let j=0;j<145;j++){
     const a=tau*rnd()+phase*.35,rad=r*(.12+1.2*rnd()**.6);
     ink(x+Math.cos(a)*rad,Math.sin(a)*rad,.27+.55*rnd(),base+'b4')
    }
    if(lit){
     glow(x,0,r*1.26,tone+'ff');glow(x,0,r*.69,pale+'ff');ink(x,0,r*.21,pale);
     line([[x-r*1.35,0],[x+r*1.35,0]],pale+'9c',.73)
    }else ink(x,0,2,base)
   }
   c.restore()
  },
  method:'甲有两盏独立的灯，左端点亮后，信号每拍走一格，右端到达时刻等于点亮时刻加距离。乙只有一个开关，两端是它的两幅影像，亮度同时改变。甲下方的刻线表示两端距离。乙是虚构的世界设定，不能由此推断现实中的量子通信能力。',
  guide:'停在第 6 拍，把点亮时刻设为第 2 拍，再把距离从 9 格缩到 4 格。看哪一个右端刚好亮起。',
  link:'relation',bridge:'进入关系网，给远处两点加一条直连边，比较只隔一跳与共用同一状态的区别。'
 };

 // A closed chain makes the first lamp feed back into itself. We update
 // one lamp at a time and independently check every static constraint.
 function circuit(t,n,gates){
  const flip=Array(n).fill(false),lamps=Array(n).fill(false);
  for(let j=0;j<gates;j++)flip[Math.floor(j*n/gates)]=true;
  lamps[0]=true;
  const expected=i=>lamps[(i+n-1)%n]!==flip[i];
  for(let k=1;k<=t;k++)lamps[k%n]=expected(k%n);
  const misses=lamps.filter((lamp,i)=>lamp!==expected(i)).length;
  return {flip,lamps,misses,solutions:gates%2?0:2,last:t%n,lit:lamps.filter(Boolean).length}
 }
 const selfReference={
  title:'自指',question:'一条规则绕回自己，能不能满足自己的要求？',
  worlds:['依次照抄','途中取反'],start:7,metric:'亮灯数',
  controls:[{label:'环上灯数',min:3,max:8,value:6,unit:' 盏'},{label:'取反开关',min:0,max:3,value:1,unit:' 个'}],
  run(t,[n,gates]){
   const states=[circuit(t,n,0),circuit(t,n,gates)],b=states[1];
   const readings=states.map(s=>s.lit+' / '+n+' · '+(!s.solutions?'无解':s.misses?'传递中':'自洽'));
   const finding=!b.solutions?'绕一圈，自己否定了自己':b.misses?'有解，还在传递':'所有灯都满足了规则';
   const detail=!b.solutions?
    '乙每绕一圈要取反 '+gates+' 次。首灯必须与自身相反，因此没有静止的解。第 '+t+' 拍仍有 '+b.misses+' 盏灯不满足规则。':
    (gates?'乙的两次取反相互抵消。':'乙没有开启取反。')+(b.misses?'首灯的状态尚未传遍全环。再走 '+(n-1-t)+' 拍，就能看到一组自洽的排列。':
     '乙有两种自洽排列。首灯从亮开始，得到其中一种，现在有 '+b.lit+' 盏灯亮。');
   return {states,readings,finding,detail}
  },
  draw(g,s,b,phase){
   const {c,ink,glow,line,tone,pale,rnd}=g,n=s.lamps.length;
   const base=s.misses?(s.solutions?tone:rose):jade;
   const aperture=(!s.solutions?20:16)+1.3*Math.sin(phase*1.3);
   c.save();
   glow(0,0,88,tone+'1f');
   // Each arc is an instruction from a lamp to its clockwise neighbour.
   for(let i=0;i<n;i++){
    const angle=tau*i/n,from=angle-tau/n,reverse=s.flip[i],color=reverse?rose:tone;
    for(let k=0;k<9;k++){
     const arc=[];
     for(let j=0;j<=32;j++){
      const q=j/32;
      arc.push(polar(from+q*tau/n,68+Math.sin(q*Math.PI)*(k-4)*1.15))
     }
     line(arc,color+(k===4?'ae':'38'),k===4?1.3:.66)
    }
    c.save();c.rotate(angle-Math.PI/n);
    glow(0,-68,reverse?14:9,color+'80');
    if(reverse){
     ink(0,-68,6,'#341529');
     for(const d of [-1,1])line([[-3.9,-68-3.9*d],[3.9,-68+3.9*d]],color,1.85)
    }else line([[-3,-72],[2,-68],[-3,-64]],pale,1.3);
    c.restore();
   }
   // A knot that closes when all the simultaneous requirements agree.
   for(let k=0;k<14;k++){
    const path=[];
    for(let j=0;j<=108;j++){
     const a=j*tau/108+phase*.075;
     const radius=aperture+9+7*Math.cos(a*n+k*.19)+.6*k;
     const [x,y]=polar(a,radius);
     path.push([x,y])
    }
    line(path,base+(k%4?'3d':'99'),.68)
   }
   for(let i=0;i<210;i++){
    const a=rnd()*tau+phase*.075;
    const [x,y]=polar(a,aperture+9+7*Math.cos(a*n)+10*rnd());
    ink(x,y,.18+.7*rnd(),base+'bb')
   }
   glow(0,0,aperture*1.55,base+'94');
   if(s.misses){
    for(const sign of [-1,1]){
     const arc=[];
     for(let j=0;j<=18;j++)arc.push(polar((sign<0?Math.PI:0)+.25+j*.145,12));
     line(arc,base,1.5)
    }
    const d=(s.lamps[0]?1:-1)*4;
    glow(d,0,6,base+'cb');ink(d,0,2,pale)
   }else{
    const ring=Array.from({length:61},(_,j)=>polar(j*tau/60,12));
    line(ring,base,1.5);glow(0,0,10,base+'ff');ink(0,0,3,pale)
   }
   for(const [i,on] of s.lamps.entries()){
    const a=tau*i/n,[x,y]=polar(a,68);
    const loop=Array.from({length:41},(_,j)=>[x+10*Math.cos(j*tau/40),y+10*Math.sin(j*tau/40)]);
    glow(x,y,23,tone+(on?'ed':'30'));ink(x,y,10,'#0a1521');
    line(loop,on?pale:'#92a2bf',1.1);
    if(on){
     glow(x,y,10,tone+'ff');ink(x,y,5,pale);glow(x,y,6,pale+'ee')
    }
    if(i===s.last){
     const [u,v]=polar(a,87);
     ink(u,v,2.2,pale);glow(u,v,9,tone+'dd')
    }
   }
   c.restore()
  },
  method:'最上方是首灯，初始只有它亮。从下一盏开始，每拍顺时针更新一盏，外侧光点标出刚更新的位置。普通箭头复制上一盏，红叉将明暗取反。首灯也必须服从末灯。静止的解要求所有灯同时满足规则。奇数次取反要求首灯与自身相反，无解。偶数次取反允许两组互补的解。中央圆环闭合时，全部规则同时成立。',
  guide:'设 6 盏灯，从第 6 拍走到第 12 拍，看乙的首灯翻转。再把取反开关从 1 个调到 2 个，观察自洽如何恢复。',
  link:'awareness',bridge:'在意识实验里，世界通过回声辨认自己的行动。回到灯环，可以分清收到自己的信号和满足自己的规则。'
 };

 // After k-1 unit steps every integer in [-q,q] is reachable. Since d<=3
 // and q>=1, intervals translated by d touch or overlap on the lattice.
 // Each vertical stride consumes one new step and narrows the row by d.
 function reach(t,k,d,expand){
  const q=Math.min(t,k-1),h=t-q,top=expand?h:0;
  const rows=[];
  for(let j=-top;j<=top;j++)rows.push({y:j*d,r:q+(h-Math.abs(j))*d});
  const count=rows.reduce((sum,row)=>sum+2*row.r+1,0);
  return {rows,count,width:q+h*d,height:top*d}
 }
 const transcendence={
  title:'超越',question:'只会沿线移动的世界，怎样抵达线外？',
  worlds:['改写步长','增设方向'],start:10,metric:'可达位置',
  controls:[{label:'改写时刻',min:2,max:12,value:6,unit:' 拍'},{label:'新步长',min:1,max:3,value:2,unit:' 格'}],
  run(t,[k,d]){
   const states=[reach(t,k,d,false),reach(t,k,d,true)];
   const [a,b]=states,off=b.count-a.count,readings=states.map(s=>s.count+' 个');
   const finding=off?'新方向打开了线外空间':'两个世界都在同一条线上';
   const detail=off?'甲只能左右走。乙还能上下走，已经有 '+off+' 个位置落在旧直线之外。甲无论把步长调到多大也到不了那里。':
    '两边都从原点出发，可以停留或左右走一格。到第 '+k+' 拍，乙会多出一对原先不存在的方向。';
   return {states,readings,finding,detail}
  },
  draw(g,s,b,phase){
   const {c,ink,glow,line,tone,pale,rnd}=g;
   const scale=84/Math.max(6,s.width);
   const project=(x,y)=>[(x+y*.28)*scale,y*scale*.8];
   c.save();c.rotate(-.22);
   if(!s.height){
    // The luminous axis is thin in the transverse direction. Its endpoint
    // rings and dust are decorations; only the regular beads are positions.
    const extent=s.width*scale;
    for(let j=0;j<15;j++){
     const points=[];
     for(let i=-40;i<=40;i++){
      const u=i/40;
      const y=9*(1-u*u)*Math.sin(u*tau*1.7+phase*.6+j*.24);
      points.push([extent*u,y])
     }
     line(points,tone+'4e',.72)
    }
    for(const sign of [-1,1]){
     for(let k=0;k<5;k++){
      const curve=[];
      for(let j=0;j<=60;j++){
       const a=tau*j/60,w=1-.15*k;
       curve.push([sign*extent+7*w*Math.cos(a),w*18*Math.sin(a)])
      }
      line(curve,tone+'77',.75)
     }
    }
    for(let j=0;j<180;j++){
     const u=rnd()*2-1;
     ink(u*extent,16*(rnd()-.5),.3+.4*rnd(),tone+'9e')
    }
   }else{
    const left=[],right=[];
    for(const {r,y} of s.rows){
     left.push(project(-r,y));right.push(project(r,y));
     const weight=1-Math.abs(y)/s.height;
     const [x0,y0]=project(0,y);
     glow(x0,y0,15+weight*30,tone+'24')
    }
    const boundary=left.concat(right.reverse(),[left[0]]);
    line(boundary,tone+'47',4.3);
    line(boundary,tone+'ea',1.15);
    for(let x=-s.width;x<=s.width;x++){
     const column=s.rows.filter(row=>row.r>=Math.abs(x));
     const y=column.at(-1).y;
     if(y)line([project(x,-y),project(x,y)],tone+'45',.6)
    }
   }
   for(const {y,r} of s.rows){
    const col=y?tone:pale;
    line([project(-r,y),project(r,y)],col+(y?'59':'e5'),y ? .69 : 1.35);
    for(let x=-r;x<=r;x++){
     const [px,py]=project(x,y),edge=Math.abs(x)===r||Math.abs(y)===s.height;
     const size=Math.min(scale*.28,2.3);
     if(edge)glow(px,py,Math.min(12,scale*1.3),tone+'c0');
     ink(px,py,size*(y&&!edge ? .72 : 1),col)
    }
   }
   glow(0,0,13,pale+'d0');ink(0,0,3.5,pale);
   c.restore()
  },
  method:'每拍可停留或沿一个方向走一步，初始只能向左或向右走一格。从改写那一拍起，两边都使用新步长，乙还可以选择上或下。亮点表示可达位置，抵达同一点的路径只计一次，白线标出旧世界。画面随范围缩放。乙能增加方向，仍依赖一条更高层的规则允许它扩展。',
  guide:'把新步长设成 1，从改写前一拍走到改写那一拍。步长完全没有变化，乙却已经能走出直线。',
  link:'laws',bridge:'法则实验在预设的传播规则之间选择。这里还可以检验新规则有没有为世界增加独立的方向。'
 };

 Object.assign(globalThis.Dao.models,{nonlocality,selfReference,transcendence});
})();
