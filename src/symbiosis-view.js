(function(){
 'use strict';
 const {capacity,ringCapacity,limit,duration}=SymbiosisModel;
 const gold='#ffb558',blue='#61ccff',mint='#91f5da',tau=Math.PI*2;
 const lines=[mint,'#c4aaff','#ffae72'];
 const fmt=v=>String(Number(v.toFixed(2)));
 const sum=p=>p.gold+p.blue,total=f=>Number(fmt(f.units.reduce((n,u)=>n+sum(u),sum(f.ring))));
 function fit(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio||1);
  if(!w||!h)return;
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
  }
  const c=canvas.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
  return {c,w,h,d}
 }
 function dot(c,x,y,r,ink){
  c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 function haze(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function label(c,str,x,y,size,col,bold=false){
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;
  c.font=`${bold?600:400} ${size}px "Microsoft YaHei",sans-serif`;c.fillText(str,x,y)
 }
 function random(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 }
 function sheet(size,d){
  const surface=document.createElement('canvas');surface.width=surface.height=Math.ceil(size*d);
  const c=surface.getContext('2d');c.scale(d,d);c.translate(size/2,size/2);
  return {surface,c}
 }
 // Render each spiral once per scale; composite its orbit and the live flows separately.
 function star(r,d,index){
  const {c,surface}=sheet(4*r,d),rnd=random(index+317),ink=index?blue:gold;
  const tone=index?'#4470ff':'#ff5b28',white=index?'#dcfaff':'#fff5cf';
  c.globalCompositeOperation='lighter';
  haze(c,0,0,r*1.97,tone+'4e');haze(c,0,0,r*1.35,ink+'56');
  for(let j=0;j<35;j++){
   const phase=j*tau/35;
   c.beginPath();
   for(let k=0;k<=120;k++){
    const a=tau*k/120,rad=r*(.64+.17*Math.cos(3*a+phase)+.055*Math.sin(7*a-phase)+.09*Math.cos(phase));
    c.lineTo(rad*Math.cos(a),rad*Math.sin(a))
   }
   c.strokeStyle=ink+'30';c.lineWidth=.65;c.stroke()
  }
  for(let i=0;i<2450;i++){
   const t=rnd(),a=(i%5)*tau/5+3.3*t+rnd()*.41;
   const dist=r*(.09+.88*t+(.5-rnd())*.09),x=dist*Math.cos(a),y=dist*Math.sin(a);
   const s=.28+Math.pow(rnd(),6)*r*.012;
   dot(c,x,y,s,i%7?ink+'97':white+'b4');
   if(i%23===0)haze(c,x,y,r*.082,ink+'43')
  }
  for(let i=0;i<600;i++){
   const a=tau*rnd(),dist=r*(.93+.59*rnd()**3);
   dot(c,Math.cos(a)*dist,Math.sin(a)*dist,rnd()**4+.25,ink+'77')
  }
  haze(c,0,0,r*.63,tone+'d8');haze(c,0,0,r*.4,ink+'ff');
  haze(c,0,0,r*.25,white+'ef');dot(c,0,0,r*.119,white);
  return surface
 }
 function sky(w,h,d){
  const surface=document.createElement('canvas'),rnd=random(49);
  surface.width=Math.round(w*d);surface.height=Math.round(h*d);
  const c=surface.getContext('2d');c.scale(d,d);
  c.fillStyle='#040914';c.fillRect(0,0,w,h);
  haze(c,w*.5,h*.54,w*.55,'#332f6a49');
  for(let i=0;i<1500;i++){
   const x=rnd()*w,y=rnd()*h,l=rnd();
   dot(c,x,y,.22+l**7*1.12,l>.98?'#c0eaff9f':'#749ac650')
  }
  return surface
 }
 function flow(c,dir,gap,r,phase,amount){
  const color=dir===1?gold:blue;
  const height=r*.72;
  c.save();c.scale(dir,dir);c.globalCompositeOperation='lighter';
  for(let j=-5;j<=5;j++){
   const lift=(height+j*r*.024)*4/3;
   c.beginPath();c.moveTo(-gap,0);
   c.bezierCurveTo(-gap*.55,-lift,gap*.55,-lift,gap,0);
   c.strokeStyle=color+(j?'27':'b5');c.lineWidth=j ? .72 : 1.5;c.stroke()
  }
  const n=Math.min(40,Math.floor(5+amount*7));
  for(let i=0;i<n;i++){
   const p=(i/n+phase*.22)%1,q=1-p;
   const x=gap*(p**3-q**3+1.65*q*p*(p-q)),y=-4*height*p*q+Math.sin(21*i+phase)*r*.08;
   if(i%4===0)haze(c,x,y,9,color+'80');
   dot(c,x,y,i%4 ? .95 : 1.9,i%4?color:'#fffbdc')
  }
  c.restore()
 }
 function spirit(c,u,index,r,phase,img,dark){
  const col=index?blue:gold;
  if(u.alive){
   const level=sum(u)/(2*capacity);
   const radius=r*(.78+level*.22);
   c.save();c.globalAlpha=(dark ? .6 : 1)*(.78+.22*level);
   c.scale(index?-1:1,1);c.rotate(phase*.12);
   c.drawImage(img,-2*radius,-2*radius,4*radius,4*radius);c.restore()
  }else{
   haze(c,0,0,r,'#738aa522');
   dot(c,0,0,r*.7,'#060d19bb')
  }
  for(let i=0;i<112;i++){
   const a=i*tau/112;
   const k=i%56,full=(i<56?u.blue:u.gold)/capacity;
   dot(c,r*1.04*Math.cos(a),r*1.04*Math.sin(a),i%4?Math.max(.45,r*.009):Math.max(1,r*.015),
    k<56*full?(i<56?blue:gold):'#92b2ce50')
  }
  if(!u.alive)label(c,'熄灭',0,0,r<50?11:14,'#abb7cd');
  label(c,(index?'乙':'甲')+' · 色阶 '+u.trait,0,r+21,r<55?11:14,u.alive?col:'#8597b0',true)
 }
 function center(c,f,r,phase,world){
  const level=sum(f.ring),tiny=r<55,rad=r*.48;
  if(world||!f.connected){
   label(c,world===2?'独居':f.connected?'仅交换':'已断开',0,0,tiny?11:14,'#b3c4db');
   return
  }
  c.save();c.globalCompositeOperation='lighter';
  haze(c,0,0,rad*1.75,mint+(level?'50':'15'));
  const n=level?10:2;
  for(let j=0;j<n;j++){
   c.beginPath();
   for(let i=0;i<=96;i++){
    const a=i*tau/96,s=rad*(1+.06*Math.sin(6*a+j*tau/n+phase));
    c.lineTo(Math.cos(a)*s,Math.sin(a)*s)
   }
   c.strokeStyle=mint+(level?'68':'3d');c.lineWidth=.78;c.stroke()
  }
  c.restore();
  dot(c,0,0,rad*.87,'#061829dc');
  for(let k=0;k<2;k++){
   const fraction=(k?f.ring.blue:f.ring.gold)/ringCapacity;
   if(!fraction)continue;
   const a=k*Math.PI+.04;
   c.beginPath();c.arc(0,0,rad*1.17,a,a+(Math.PI-.08)*fraction);
   c.lineWidth=1.85;c.strokeStyle=k?blue:gold;c.stroke()
  }
  if(tiny)label(c,fmt(level),0,0,level%1?10:14,'#dbfff9',true);
  else{
   label(c,'共生环',0,-rad*.24,Math.min(14,rad*.32),mint);
   label(c,fmt(level),0,rad*.28,Math.min(25,rad*.47),'#edfff8',true)
  }
 }

 function scene(canvas,inspect){
  let stamp,bg,stars,targets=[];
  canvas.onclick=e=>{
   const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
   const p=targets.find(p=>Math.hypot(x-p.x,y-p.y)<=p.rad);
   if(p)inspect(p.i)
  };
  canvas.onkeydown=e=>{
   const i={ArrowLeft:0,ArrowRight:1,Enter:2}[e.key];
   if(i!==undefined&&targets.length){e.preventDefault();inspect(i)}
  };
  return (f,world,phase=f.t)=>{
   const dim=fit(canvas);if(!dim)return;
   const {c,w,h,d}=dim,cx=w*.5,cy=h*.475,gap=Math.min(w*.273,h*.563);
   const r=Math.min(gap*.447,h*.219),key=[w,h,d].join('/');
   if(stamp!==key){stamp=key;bg=sky(w,h,d);stars=[star(r,d,0),star(r,d,1)]}
   c.drawImage(bg,0,0,w,h);targets=[];
   if(!f.units.length){
    label(c,'需要两颗星灵才能开始',cx,cy,15,'#c1d1e5');return
   }
   if(f.dark){
    c.fillStyle='#01020697';c.fillRect(0,0,w,h);
    haze(c,cx,cy,r*1.76,'#6b5dba64')
   }
   c.save();c.translate(cx,cy);
   const [a,b]=f.units;
   if(f.connected&&world!==2){
    if(a.sent)flow(c,1,gap,r,phase,a.sent);
    if(b.sent)flow(c,-1,gap,r,phase,b.sent);
    if(sum(f.withdraw)||sum(f.deposit)){
     const sign=sum(f.withdraw)?1:-1;
     for(const side of [-1,1])for(let i=0;i<13;i++){
      const p=(i/13+phase*.25)%1,dx=gap*(sign>0?p:1-p);
      const y=r*.05*Math.sin(tau*(p+phase*.2));
      dot(c,dx*side,y,i%3?1:1.9,mint)
     }
    }
   }
   for(let i=0;i<2;i++){
    const offset=i?gap:-gap;
    targets.push({x:cx+offset,y:cy,rad:r+14,i});
    c.save();c.translate(offset,0);spirit(c,f.units[i],i,r,phase,stars[i],f.dark);c.restore()
   }
   targets.push({x:cx,y:cy,rad:Math.max(24,r*.69),i:2});
   center(c,f,r,phase,world);
   const size=r<55?11:13,offset=r*.91+10;
   if(f.dark){
    label(c,'日蚀',0,-offset,size,'#cbbdff',true);
    if(sum(f.withdraw))label(c,'补给 '+fmt(sum(f.withdraw)),0,offset,size,mint)
   }else if(f.connected&&world!==2){
    if(a.sent)label(c,fmt(a.sent)+'  →',0,-offset,size,gold,true);
    if(b.sent)label(c,'←  '+fmt(b.sent),0,offset,size,blue,true)
   }
   c.restore()
  }
 }
 function chart(canvas,seek){
  let left,dx,current;
  canvas.setAttribute('aria-valuemax',limit);
  function pick(e){seek(Math.round((e.clientX-canvas.getBoundingClientRect().left-left)/dx))}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pick(e)};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))pick(e)};
  canvas.onkeydown=e=>{
   const n={ArrowLeft:current-1,ArrowDown:current-1,ArrowRight:current+1,ArrowUp:current+1,Home:0,End:limit}[e.key];
   if(n!==undefined){e.preventDefault();seek(n)}
  };
  return (histories,t,settings,world)=>{
   const dim=fit(canvas);if(!dim)return;
   const {c,w,h}=dim,bottom=h-21,size=w<420?10:11,{cut,eclipse}=settings;
   current=t;left=w<420?23:31;dx=(w-left-13)/limit;
   const x=i=>left+dx*i,y=n=>bottom-(bottom-20)*n/(4*capacity+2*ringCapacity);
   for(let i=0;i<=64;i+=16){
    c.fillStyle='#9db9db25';c.fillRect(left,y(i),w-left-11,1);label(c,i,left*.39,y(i),size,'#adbad1')
   }
   for(let i=0;i<=limit;i+=w<420?10:5)label(c,i,x(i),h-8,size,'#adbad1');
   if(eclipse){
    c.fillStyle='#a58bff28';c.fillRect(x(eclipse-.5),14,dx*duration,bottom-14);
    label(c,'日蚀',x(eclipse+1.5),7,size,'#cfbaff')
   }
   if(cut<limit){
    const tagX=Math.max(17,Math.min(w-17,x(cut))),near=eclipse&&Math.abs(tagX-x(eclipse+1.5))<34;
    c.fillStyle='#ffad8e98';c.fillRect(x(cut),14,1,bottom-14);
    label(c,'断联',near?tagX+(tagX>w/2?-42:42):tagX,7,size,'#ffc096')
   }
   const order=[0,1,2].filter(i=>i!==world);order.push(world);
   for(const i of order){
    const series=histories[i];
    c.beginPath();for(const f of series)c.lineTo(x(f.t),y(total(f)));
    c.strokeStyle=lines[i];c.lineWidth=i===world?2.2:1.65;
    if(i!==world)c.setLineDash(i===2?[2,4]:[6,4]);
    c.stroke();c.setLineDash([])
   }
   c.fillStyle='#d9ebff87';c.fillRect(x(t),16,1,bottom-15);
   for(const i of order)dot(c,x(t),y(total(histories[i][t])),i===world?4:3,lines[i])
  }
 }
 globalThis.SymbiosisView={scene,chart,fmt,sum,total}
})();
