(function(){
 'use strict';
 const {width,height,limit}=LifeModel,tau=Math.PI*2,ink='#aff1a9',violet='#b7a4fc';
 const hue=sign=>sign>0?'#ffbe78':'#62e5ee';
 function fit(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,window.devicePixelRatio||1);
  if(!w||!h)return;
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
  }
  const c=canvas.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
  return {c,w,h,d}
 }
 function dot(c,x,y,r,col){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 function haze(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function path(c,points,color,line){
  c.strokeStyle=color;c.lineWidth=line;c.beginPath();
  for(const p of points)c.lineTo(...p);
  c.stroke()
 }
 function random(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 }
 function backdrop(w,h,d,light){
  const surface=document.createElement('canvas');surface.width=Math.round(w*d);surface.height=Math.round(h*d);
  const c=surface.getContext('2d'),rnd=random(332);
  c.scale(d,d);
  c.fillStyle='#040b14';c.fillRect(0,0,w,h);
  c.globalCompositeOperation='lighter';
  haze(c,w*.19,h*.5,w*.47,'#276c701e');
  haze(c,w*.78,h*.55,w*.52,'#21458530');
  for(let i=0;i<1800;i++){
   const x=w*rnd(),y=h*rnd(),b=rnd();
   dot(c,x,y,b**6*1.1+.18,b>.98?'#bbffe37a':'#88bfdd47')
  }
  if(light){
   const a=w/2,r=Math.min(h*.15,w*.094),b=-r/3;
   c.globalAlpha=.45+.55*light/96;
   haze(c,a,b,r*5,'#72ffd74e');haze(c,a,b,r*2,'#beef9c69');
   for(let i=0;i<48;i++){
    c.save();c.translate(a,b);c.rotate((rnd()-.5)*2.8);
    const length=(.42+rnd()*.74)*h,fade=c.createLinearGradient(0,0,0,length);
    fade.addColorStop(0,'#b8ffbb1f');fade.addColorStop(1,'#6effa300');
    c.fillStyle=fade;c.beginPath();c.moveTo(0,0);c.lineTo(length*rnd()*.15,length);c.lineTo(-length*.02,length);
    c.fill();c.restore()
   }
   for(let i=0;i<800;i++){
    const angle=.2+rnd()*(Math.PI-.4),radius=r*(.9+.25*rnd()+rnd()**4*1.5);
    dot(c,a+radius*Math.cos(angle),b+radius*Math.sin(angle),rnd()*.98+.15,'#ebffb159')
   }
   c.globalAlpha=1;
   const sun=c.createRadialGradient(a,b,0,a,b,r);
   sun.addColorStop(0,'#b4ef9282');sun.addColorStop(.93,'#fff79d73');sun.addColorStop(1,'#fffabbdf');
   dot(c,a,b,r,sun)
  }
  return surface
 }
 // Radius encodes charge. Gaps in the outer ring track shell loss.
 function spirit(c,u,r,time,selected){
  const col=hue(u.sign),p=u.id*7.73+time*.08,hot=u.sign>0?'#fff4bc':'#c2fff5';
  const rnd=random(u.id*9173);
  const polar=(a,s)=>[Math.cos(a)*r*s,Math.sin(a)*r*s];
  const rim=a=>1+.036*Math.sin(5*a+p)+.045*Math.cos(3*a-p)+.022*Math.sin(8*a+p);
  c.save();
  c.globalCompositeOperation='lighter';
  haze(c,0,0,2.2*r,col+'37');
  const g=c.createRadialGradient(-r*.15,-r*.12,0,0,0,r);
  g.addColorStop(0,col+'75');g.addColorStop(.47,col+'0e');
  g.addColorStop(.9,col+'3b');g.addColorStop(1,col+'0b');
  dot(c,0,0,r,g);
  for(let j=0;j<3;j++){
   const ring=[];
   for(let i=0;i<=84;i++){
    const a=tau*i/84,rad=rim(a)+j*.042*Math.sin(4*a+p*j);
    ring.push(polar(a,rad))
   }
   path(c,ring,col+(j?'55':'a5'),j?.75:1.1)
  }
  const whole=u.shell/100;
  for(let j=0;j<48;j++){
   const a=tau*j/48+p;
   if((j*13%48)/48>=whole)continue;
   const [x,y]=polar(a,1.12*rim(a));
   dot(c,x,y,Math.max(.62,.032*r),col+'c5')
  }
  c.lineCap='round';
  for(let j=0;j<5;j++){
   const s=[];
   for(let i=0;i<=32;i++){
    const v=i/32,a=p*2+tau*j/5+u.sign*(v*2.9+.23*Math.sin(7*v+p));
    s.push(polar(a,.14+.74*v))
   }
   path(c,s,col+'72',Math.max(.65,r*.025))
  }
  for(let j=0;j<44;j++){
   const [x,y]=polar(tau*rnd()+p,rnd()*.79+.14);
   dot(c,x,y,Math.max(.42,rnd()**3*r*.058),j%4?col+'ac':hot+'cf')
  }
  haze(c,0,0,r*.65,col+'cc');dot(c,0,0,r*.15,hot);
  dot(c,-r*.28,-r*.4,r*.075,hot+'bc');
  c.restore();
  if(selected){
   c.lineWidth=1.7;c.strokeStyle='#e4fff2';
   for(let i=0;i<4;i++){
    const a=tau/4*i;
    c.beginPath();c.arc(0,0,r*1.34,a-.28,a+.28);c.stroke()
   }
  }
 }
 function scene(canvas,onPick){
  let targets=[],sky,key;
  canvas.onclick=e=>{
   const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
   const nearest=targets.map(p=>({...p,dist:Math.hypot(p.x-x,p.y-y)})).sort((a,b)=>a.dist-b.dist)[0];
   if(nearest&&nearest.dist<=Math.max(16,nearest.r*1.6))onPick(nearest.id)
  };
  return (history,t,rule,focus,fraction=1)=>{
   const f=fit(canvas);if(!f)return;
   const {c,w,h,d}=f,frame=history[t],units=frame.units,prev=history[t-1]?.units||[];
   const light=t>rule.cut?0:rule.supply;
   const stamp=[w,h,d,light].join('/');
   if(key!==stamp){key=stamp;sky=backdrop(w,h,d,light)}
   c.drawImage(sky,0,0,w,h);
   const dx=Math.min(w/width,h/height*1.28),dy=Math.min((h-20)/height,dx*1.16);
   const unit=Math.min(dx,dy),time=t+fraction-1;
   const x=u=>w*.5+(u.x-width*.5)*dx,y=u=>h*.5+(u.y-height*.5)*dy;
   const smooth=1-(1-fraction)**3;
   targets=units.map(u=>{
    const parent=!u.age&&u.parent&&prev.find(p=>p.id===u.parent);
    const radius=unit*(5.45+u.energy/14)*(1+.025*Math.sin(time*.9+u.id));
    return {u,id:u.id,x:parent?x(parent)+(x(u)-x(parent))*smooth:x(u),
     y:parent?y(parent)+(y(u)-y(parent))*smooth:y(u),r:radius*(parent ? .2+.8*smooth : 1)}
   });
   c.globalCompositeOperation='lighter';
   for(const p of targets){
    const parent=targets.find(q=>q.id===p.u.parent),col=hue(p.u.sign);
    if(parent){
     const mx=(p.x+parent.x)/2,my=(p.y+parent.y)/2;
     for(const k of [-1,1]){
      c.beginPath();c.moveTo(parent.x,parent.y);
      c.quadraticCurveTo(mx+k*(parent.y-p.y)*.16,my+k*(p.x-parent.x)*.16,p.x,p.y);
      c.strokeStyle=col+'66';c.lineWidth=1;c.stroke()
     }
    }
    if(light&&frame.income){
     const stream=random(p.id*417);
     for(let k=0;k<9;k++){
      const a=(stream()+time*.035)%1;
      const u=w*.5+(p.x-w*.5)*a+(stream()-.5)*unit*5;
      const v=p.y*a+(stream()-.5)*unit*4;
      dot(c,u,v,unit*(.085+stream()*.15),'#daffbd72')
     }
    }
   }
   if(rule.hit&&t>=rule.hit&&t<rule.hit+4){
    c.globalAlpha=1-(t-rule.hit)/4;haze(c,w/2,h/2,w*.63,'#ff48344d');c.globalAlpha=1
   }
   c.globalCompositeOperation='source-over';
   for(const p of targets){
    c.save();c.translate(p.x,p.y);spirit(c,p.u,p.r,time,p.id===focus);c.restore()
   }
   if(fraction<1){
    for(const a of prev)if(!units.some(u=>u.id===a.id)){
     c.save();c.translate(x(a),y(a));c.globalAlpha=1-fraction;
     spirit(c,a,unit*6*(1+fraction*.4),time,false);c.restore()
    }
   }
   if(!units.length){
    c.fillStyle='#c0d6dc';c.textAlign='center';c.font='500 15px "Microsoft YaHei",sans-serif';
    c.fillText(history[0].units.length?'最后一颗星灵已熄灭':'未找到活跃的旋涡核心',w/2,h*.52)
   }
  }
 }

 const value=(f,metric)=>metric==='count'?f.units.length:f.energy;
 function chart(canvas,seek){
  let current,left,dx;
  canvas.setAttribute('aria-valuemax',limit);
  function pick(e){seek(Math.round((e.clientX-canvas.getBoundingClientRect().left-left)/dx))}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pick(e)};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))pick(e)};
  canvas.onkeydown=e=>{
   const n={ArrowLeft:current-1,ArrowDown:current-1,ArrowRight:current+1,ArrowUp:current+1,Home:0,End:limit}[e.key];
   if(n!==undefined){e.preventDefault();seek(n)}
  };
  return (history,reference,rule,metric,t)=>{
   const f=fit(canvas);if(!f)return;
   const {c,w,h}=f,bottom=h-23;
   left=w<450?31:40;dx=(w-left-15)/limit;current=t;
   const curves=[history,reference].map(a=>a.map(f=>value(f,metric)));
   const peak=Math.max(1,...curves[0],...curves[1]);
   const step=peak>100?25:peak>30?5:1,top=4*step*Math.ceil(peak/(4*step));
   const x=i=>left+i*dx,y=v=>bottom-(bottom-19)*v/top;
   c.font=`${w<450?10:11}px Consolas,monospace`;c.textBaseline='middle';
   for(let i=0;i<=4;i++){
    const v=i*top/4;
    c.fillStyle='#a7c4db21';c.fillRect(left,y(v),w-left-10,1);
    c.fillStyle='#a0b2c8';c.textAlign='right';c.fillText(v,left-7,y(v))
   }
   c.textAlign='center';
   for(let i=0;i<=limit;i+=30){
    c.fillStyle='#a7c4db15';c.fillRect(x(i),17,1,bottom-17);
    c.fillStyle='#a0b2c8';c.fillText(i,x(i),h-9)
   }
   function marker(i,label,color){
    c.fillStyle=color;c.fillRect(x(i),14,1,bottom-14);
    const pad=c.measureText(label).width/2+2;
    c.fillText(label,Math.max(pad,Math.min(w-pad,x(i))),7)
   }
   if(rule.hit)marker(rule.hit,rule.hit+' 冲击','#ff9e84');
   if(rule.cut<limit){
    const near=rule.hit&&Math.abs(rule.cut-rule.hit)*dx<70;
    if(near)c.clearRect(0,0,w,14);
    marker(rule.cut,near?`冲击 ${rule.hit} · 断光 ${rule.cut}`:rule.cut+' 断光','#ffce8a')
   }
   curves.forEach((series,i)=>{
    c.beginPath();
    for(let j=0;j<series.length;j++){
     if(j&&metric==='count')c.lineTo(x(j),y(series[j-1]));
     c.lineTo(x(j),y(series[j]))
    }
    c.strokeStyle=i?violet:ink;c.lineWidth=i?1.6:2;
    if(i)c.setLineDash([4,4]);c.stroke();c.setLineDash([]);
    if(!i){
     const shade=c.createLinearGradient(0,18,0,bottom);
     shade.addColorStop(0,'#abff9e38');shade.addColorStop(1,'#abff9e03');
     c.lineTo(x(limit),bottom);c.lineTo(left,bottom);c.fillStyle=shade;c.fill()
    }
   });
   c.fillStyle='#def4f49a';c.fillRect(x(t),16,1,bottom-15);
   dot(c,x(t),y(curves[1][t]),3.7,violet);dot(c,x(t),y(curves[0][t]),3.8,ink)
  }
 }
 globalThis.LifeView={scene,chart,hue,value}
})();
