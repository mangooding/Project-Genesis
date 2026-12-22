(function(){
 'use strict';
 const {fmt,stars:{fit,ink,text,glow,random,sky,vortex}}=ConflictView;
 const {limit,threshold}=DeceptionModel,tau=2*Math.PI;
 const violet='#d1adff',mint='#83efd5',orange='#ff9d68',muted='#a4b4cc';
 const tones=['#ffb477','#76dbff'];
 const word={grab:'抢占',share:'守约',none:'—'};
 const cooperate=f=>f.alive===2&&f.units.every(u=>u.action==='share');
 function line(c,points,col,width=1){
  c.beginPath();for(const p of points)c.lineTo(...p);
  c.strokeStyle=col;c.lineWidth=width;c.stroke()
 }

 // Signals travel from the actor to a lens, then from the lens to the observer.
 // A grab produces a jagged burst. A promise travels in smooth parallel waves.
 function beam(c,x0,x1,r,act,time,seed){
  if(act==='none')return;
  const grab=act==='grab',col=grab?orange:mint,rnd=random(seed);
  function point(u,phase,depth){
   const envelope=Math.sin(u*Math.PI)**.64;
   const wave=grab?Math.asin(Math.sin(34*u-5*time+phase))*.55+.32*Math.sin(17*u+phase):
    Math.sin(9*u-time*2.2+phase)*.76;
   return [x0+(x1-x0)*u,r*envelope*(wave*depth+.18*Math.sin(10*u-time))]
  }
  c.save();c.globalCompositeOperation='lighter';
  for(let j=0;j<24;j++){
   const phase=rnd()*tau,depth=.12+.34*rnd();
   const points=[];
   for(let k=0;k<=78;k++)points.push(point(k/78,phase,depth));
   line(c,points,col+(j%5?'46':'13'),j%5 ? .85 : 4)
  }
  for(let j=0;j<195;j++){
   const u=(rnd()+.57*time)%1;
   const [x,y]=point(u,rnd()*tau,.55*rnd());
   ink(c,x,y,.21+rnd()**4*1.23,j%8?col+'ae':'#fff6e7');
   if(j%16===0)glow(c,x,y,r*.12,col+'70')
  }
  const [x,y]=point(.2+(time*.66%1)*.6,0,.22);
  glow(c,x,y,r*.28,col+'db');glow(c,x,y,r*.12,'#ffeec7');
  c.restore()
 }
 function lens(c,r,time,masked,exposed){
  const edge=exposed?mint:masked?violet:'#99c9ef',rnd=random(318);
  c.save();c.lineJoin='round';
  glow(c,0,0,1.55*r,exposed?'#23c2af54':'#9655ed5a');
  for(const sign of [-1,1]){
   c.save();c.scale(sign,1);
   if(exposed){c.translate(.18*r,0);c.rotate(.12)}
   const a=[0,-r],b=[.45*r,0],d=[0,r],e=[.18*r,-.35*r],f=[.16*r,.34*r],o=[0,0];
   const fill=c.createLinearGradient(0,-r,.33*r,r);
   fill.addColorStop(0,edge+'ea');fill.addColorStop(.36,'#301761');fill.addColorStop(.55,'#0d142f');fill.addColorStop(.85,'#543e99');fill.addColorStop(1,edge);
   for(const [i,polygon] of [[a,b,e],[e,b,f],[b,d,f],[d,o,f],[a,e,o],[e,f,o]].entries()){
    c.beginPath();for(const p of polygon)c.lineTo(...p);c.closePath();
    c.fillStyle=fill;c.fill();
    c.fillStyle=i%2?edge+'36':'#1d0c4636';c.fill();
    c.strokeStyle=edge+'8c';c.lineWidth=.85;c.stroke()
   }
   line(c,[a,b,d],edge,1.6);
   for(let i=0;i<7;i++){
    const x=(.05+i*.04)*r;
    line(c,[[0,-r],[x,-.32*r],[.4*r,0],[x,.32*r],[0,r]],edge+'48',.72)
   }
   c.restore()
  }
  c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<6;i++){
   c.beginPath();c.ellipse(0,0,(.35+i*.04)*r,r*(.97+i*.035),.18*Math.sin(time*.6+i*.2)+i*.076-.2,0,tau);
   c.strokeStyle=edge+(i===1?'a5':'46');c.lineWidth=i===1?1.2:.75;c.stroke()
  }
  for(let k=0;k<165;k++){
   const x=(rnd()-.5)*r*1.52,y=((rnd()+time*.16)%1-.5)*r*2.13;
   ink(c,x,y,rnd()**3*1.24+.17,edge+'aa')
  }
  glow(c,0,-r,.38*r,edge+'a1');glow(c,0,r,.38*r,edge+'a1');
  c.restore();
  const eye=r*.34;
  c.beginPath();c.moveTo(-eye,0);c.quadraticCurveTo(0,-1.21*eye,eye,0);
  c.quadraticCurveTo(0,1.21*eye,-eye,0);c.fillStyle='#13112c';c.fill();c.strokeStyle=edge;c.lineWidth=1.7;c.stroke();
  if(masked&&!exposed){
   line(c,[[-eye*.79,eye*.91],[eye*.79,-eye*.91]],'#1d1531',5);
   line(c,[[-eye*.79,eye*.91],[eye*.79,-eye*.91]],'#fff3ff',2.3)
  }else{
   glow(c,0,0,eye*.82,edge);ink(c,0,0,.36*eye,edge);ink(c,0,0,.19*eye,'#141027')
  }
  c.restore()
 }

 function scene(canvas,inspect){
  let key,bg,stars,targets=[];
  canvas.onclick=e=>{
   const rect=canvas.getBoundingClientRect();
   const hit=targets.find(([x,y,r])=>Math.hypot(e.clientX-rect.left-x,e.clientY-rect.top-y)<r);
   if(hit)inspect(hit[3])
  };
  canvas.onkeydown=e=>{
   const i={ArrowLeft:0,ArrowRight:1,Enter:2}[e.key];
   if(i!==undefined&&targets.length){e.preventDefault();inspect(i)}
  };
  return (f,side,time=f.t)=>{
   const dim=fit(canvas);if(!dim)return;
   const {w,h,c,d}=dim,cx=w/2,cy=h*.487,dx=Math.min(.293*w,.57*h);
   const small=w<470,r=Math.min(.365*dx,.149*h),R=Math.min(.56*dx,h*.187);
   const stamp=[w,h,d].join('/');
   if(key!==stamp){key=stamp;bg=sky(w,h,d);stars=[vortex(r,d,0),vortex(r,d,1)]}
   c.drawImage(bg,0,0,w,h);targets=[];
   if(!f.units.length){text(c,'没有星灵可以传递信号',cx,cy,15,muted);return}
   const sender=f.units[side],live=sender.signal!=='none',falseSignal=live&&sender.action!==sender.signal;
   c.save();c.translate(cx,cy);
   if(live){
    c.save();if(side)c.scale(-1,1);
    beam(c,-dx,-R*.37,r,sender.action,time,135);
    beam(c,R*.37,dx,r,sender.signal,time,912);
    c.restore()
   }
   if(live||f.alive===2)lens(c,R,time,falseSignal,!!f.caught);
   else{
    c.save();c.globalAlpha=.26;lens(c,R,time,false,false);c.restore()
   }
   const status=!live?f.t?'信号中断':'等待信号':f.caught?'已揭穿':falseSignal?'伪装中':'如实传递';
   const sy=-(R+(small?23:30));
   text(c,status,0,sy,small?12:15,f.caught?mint:falseSignal?violet:muted,true);
   if(live){
    const score=f.units[1-side].trust;
    text(c,(side?'甲':'乙')+'的信任 '+score,0,-sy,small?11:14,f.caught?mint:violet,true)
   }
   targets.push([cx,cy,R*.86,2],[cx,cy+sy,28,2]);
   for(const [i,u] of f.units.entries()){
    const x=i?dx:-dx,col=tones[i],name=i?'乙':'甲';
    targets.push([cx+x,cy,r*1.5,i]);
    c.save();c.translate(x,0);
    if(u.alive){
     const size=r*(.76+.24*u.stock/8);
     c.save();c.rotate((i?-1:1)*time*.17);c.drawImage(stars[i],-2*size,-2*size,4*size,4*size);c.restore()
    }else{glow(c,0,0,r,'#748aa254');ink(c,0,0,r*.87,'#0a0c19df')}
    for(let j=0;j<8;j++){
     const a=j*tau/8+.037,b=a+tau/8-.074;
     c.beginPath();c.arc(0,0,r*1.055,a,b);c.lineWidth=small?1.4:2;c.strokeStyle='#9cbdd14c';c.stroke();
     if(j<u.stock){
      c.beginPath();c.arc(0,0,r*1.055,a,a+(b-a)*Math.min(1,u.stock-j));c.strokeStyle=col;c.stroke()
     }
    }
    c.restore();
    const y=r+Math.max(19,r*.39),s=i===side?sender.action:sender.signal;
    const label=i===side?name+'的行动':name+'收到';
    if(live){
     text(c,label+' · '+word[s],x,sy,small?11:15,s==='grab'?orange:mint,true)
    }
    text(c,name+' · '+(!u.alive?'熄灭':u.reason==='alone'?'独活':!f.t?'待行动':word[u.action]),x,y,small?12:15,u.alive?col:muted,true);
    text(c,'领取 '+fmt(u.taken)+'   余 '+fmt(u.stock),x,y+18,small?10:12,'#c4cfe1')
   }
   c.restore()
  }
 }
 function chart(canvas,pick){
  let from,step,current;
  const select=n=>pick(Math.max(0,Math.min(limit,n)));
  function pointer(e){select(Math.round((e.clientX-canvas.getBoundingClientRect().left-from)/step))}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointer(e)};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))pointer(e)};
  canvas.onkeydown=e=>{
   const n={ArrowLeft:current-1,ArrowDown:current-1,ArrowRight:current+1,ArrowUp:current+1,Home:0,End:limit}[e.key];
   if(n!==undefined){e.preventDefault();select(n)}
  };
  return (grid,history,ends,t,side,audit)=>{
   const dim=fit(canvas);if(!dim)return;
   const {w,h,c}=dim,small=w<480,size=small?10:12,left=small?25:34,bottom=h-22;
   current=grid?audit:t;step=(w-left-(grid?2:11))/(limit+(grid?1:0));from=left+(grid?step/2:0);
   const x=n=>from+step*n,y=n=>bottom-(bottom-10)*n/100;
   if(grid){
    const row=(bottom-2)/4;
    for(let j=0;j<4;j++){
     const top=1+j*row;
     text(c,['查','甲','乙','合'][j],left*.43,top+row/2,size+1,[violet,...tones,mint][j],true);
     for(const [k,f] of ends.entries()){
      const flag=j===0||j===3,yes=j===0?f.caught:cooperate(f);
      const col=flag?(yes?(j?mint:violet):'#535d73'):f.units[j-1]?.alive?mint:'#ff9586';
      const pos=x(k),width=step-(small?2:4);
      c.fillStyle=col+(k===current?'5a':'21');c.fillRect(pos-width/2,top+2,width,row-4);
      const mid=top+row/2,r=Math.min(4,step*.29);
      if(flag&&yes)line(c,[[pos-r,mid],[pos-r*.27,mid+r*.78],[pos+r,mid-r]],col,1.5);
      else if(flag||!f.units.length)ink(c,pos,mid,1.2,col);
      else if(f.units[j-1].alive)ink(c,pos,mid,r*.83,col);
      else for(const d of [-1,1])line(c,[[pos-r,mid-r*d],[pos+r,mid+r*d]],col,1.25)
     }
    }
    c.strokeStyle='#f2ebff';c.lineWidth=1.3;c.strokeRect(x(current)-step/2+1,1,step-2,bottom-1)
   }else{
    const observer=1-side;
    const records=history.filter(f=>!f.t||f.units[side]?.signal!=='none');
    if(history[0].units.length){
     const last=records.at(-1);
     if(last.t<limit){
      c.fillStyle='#0a101b94';c.fillRect(x(last.t),0,x(limit)-x(last.t),bottom);
      if(limit-last.t>=(small?9:5))text(c,'联系中断',x((last.t+limit)/2),y(70),size,muted)
     }
     const curve=(rows,key)=>rows.map(row=>[x(row.t),y(row.units[observer][key])]);
     const actual=curve(records,'trust'),informed=curve(records,'informed');
     c.beginPath();for(const p of actual.concat(informed.slice().reverse()))c.lineTo(...p);
     c.fillStyle='#b07cff21';c.fill();
     line(c,actual,violet,3.3);c.setLineDash([5,4]);line(c,informed,mint,2.1);c.setLineDash([]);
     for(const f of records){
      const u=f.units[side];
      if(u.signal!==u.action)ink(c,x(f.t),bottom+5,1.85,orange)
     }
     if(audit&&history[audit].audit)line(c,[[x(audit),3],[x(audit),bottom]],'#ffe0b3ad',2.5);
     if(t<=last.t){
      const u=history[t].units[observer];
      ink(c,x(t),y(u.trust),5,violet);ink(c,x(t),y(u.informed),3.4,mint)
     }
    }
    for(const k of [0,threshold,100]){
     c.setLineDash(k===threshold?[3,4]:[]);
     line(c,[[from,y(k)],[x(limit),y(k)]],k===threshold?'#a1c2dc75':'#a7bddd34');
     c.setLineDash([]);text(c,k,left*.43,y(k),size,muted)
    }
    line(c,[[x(t),3],[x(t),bottom+1]],'#ebe8ff90')
   }
   const tick=small?4:2;
   for(let i=0;i<=limit;i++){
    if(i%tick!==0&&current!==i)continue;
    if(i!==current&&Math.abs(i-current)*step<16)continue;
    text(c,!i&&grid?'无':i,x(i),h-8,size,current===i?'#fff':muted,current===i)
   }
  }
 }
 globalThis.DeceptionView={scene,chart,cooperate}
})();
