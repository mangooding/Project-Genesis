(function(){
 'use strict';
 const {fmt,stars:{fit,ink,text,glow,random,sky,vortex}}=ConflictView;
 const {limit,threshold}=TrustModel;
 const colors=['#ffb477','#79d9ff'],lit=['#fff1cf','#e2ffff'],mint='#9cebd5',muted='#99abc6';
 const tau=Math.PI*2;

 // The two paths run in opposite directions. The head stops at the observer's
 // score, even when the other star has already reached the opposite shore.
 function path(c,side,dx,rise,score,time){
  const tone=colors[side],hot=lit[side],rnd=random(832+side);
  c.save();
  if(side)c.rotate(Math.PI);
  const point=(s,offset=0)=>{
   const angle=s*Math.PI;
   return [-dx*Math.cos(angle),-(rise+offset)*Math.sin(angle)]
  };
  const span=score/100;
  c.beginPath();c.ellipse(0,0,dx,rise,0,Math.PI,tau);
  c.setLineDash([2,5]);c.strokeStyle=tone+'64';c.lineWidth=1.2;c.stroke();c.setLineDash([]);
  c.globalCompositeOperation='lighter';
  const len=Math.max(.065,span);
  for(let j=0;j<34;j++){
   const twist=rnd()*tau,swing=(.065+.15*rnd())*rise,offset=(rnd()-.5)*rise*.22;
   c.beginPath();
   for(let k=0;k<=68;k++){
    const s=k/68*len;
    const wave=Math.sin(13*s+twist+.66*time)*swing*Math.sin(8*s+time*.27);
    c.lineTo(...point(s,offset+wave))
   }
   c.lineWidth=j%8===0?4:.72;c.strokeStyle=tone+(j%8===0?'0c':'42');c.stroke()
  }
  for(let k=0;k<310;k++){
   const s=((rnd()+.13*time)%1)*len,u=(rnd()-.5)*rise;
   const [x,y]=point(s,u*(.23+.38*Math.cos(7*s+time*.7)));
   ink(c,x,y,.22+rnd()**4*1.28,k%4?tone+'a2':hot);
   if(k%23===0)glow(c,x,y,rise*.15,tone+'68')
  }
  const [x,y]=point(span);
  if(span>0&&span<1){
   glow(c,x,y,rise*.44,tone+'ae');glow(c,x,y,rise*.22,hot);
   ink(c,x,y,3,hot);
   c.save();c.translate(x,y);c.rotate(Math.atan2(-rise*Math.cos(span*Math.PI),dx*Math.sin(span*Math.PI)));
   c.beginPath();c.moveTo(12,0);c.lineTo(-4,-5);c.lineTo(-1,0);c.lineTo(-4,5);c.closePath();c.fillStyle=hot;c.fill();
   c.restore()
  }
  c.restore()
 }

 function seal(c,r,together){
  for(let i=0;i<2;i++){
   const d=i?1:-1;
   c.save();c.translate(d*r*(together ? .49 : 1.26),0);c.rotate(-.68);
   const tone=colors[i];
   glow(c,0,0,2*r,tone+'40');
   c.beginPath();
   if(together)c.ellipse(0,0,r*1.16,r*.75,0,0,tau);
   else c.arc(0,0,r*.79,(i?Math.PI:0)+1.15,(i?Math.PI:0)+tau-.56);
   c.lineWidth=Math.max(1.6,r*.14);c.strokeStyle=tone;c.stroke();
   c.restore()
  }
  if(together)glow(c,0,0,r*.7,'#fff5d8');
  else{
   c.beginPath();c.moveTo(.26*r,-r);c.lineTo(-.15*r,0);c.lineTo(.17*r,0);c.lineTo(-.26*r,r);
   c.strokeStyle='#ff948a';c.lineWidth=1.6;c.stroke()
  }
 }

 function scene(canvas,inspect){
  let stamp,bg,stars,targets=[];
  canvas.onclick=e=>{
   const rect=canvas.getBoundingClientRect();
   const hit=targets.find(([x,y,r])=>Math.hypot(e.clientX-rect.left-x,e.clientY-rect.top-y)<r);
   if(hit)inspect(hit[3])
  };
  canvas.onkeydown=e=>{
   const i={ArrowLeft:0,ArrowRight:1,Enter:2}[e.key];
   if(i!==undefined&&targets.length){e.preventDefault();inspect(i)}
  };
  return (f,time=f.t)=>{
   const dim=fit(canvas);if(!dim)return;
   const {w,h,c,d}=dim,cx=w*.5,cy=h*.465,dx=Math.min(.289*w,.575*h);
   const r=Math.min(.39*dx,.158*h),rise=Math.min(.54*dx,.18*h),small=w<470;
   const key=[w,h,d].join('/');
   if(key!==stamp){stamp=key;bg=sky(w,h,d);stars=[vortex(r,d,0),vortex(r,d,1)]}
   c.drawImage(bg,0,0,w,h);targets=[];
   if(!f.units.length){text(c,'没有星灵可以建立信任',cx,cy,15,muted);return}
   c.save();c.translate(cx,cy);
   const pair=f.alive===2,linked=pair&&f.units.every(u=>u.trust>=threshold);
   if(pair){
    glow(c,0,0,dx,linked?'#157a794f':'#4532724c');
    for(const [i,u] of f.units.entries())path(c,i,dx,rise,u.trust,time);
    const mark=Math.min(r*.24,19);
    c.save();c.translate(0,-mark*.66);seal(c,mark,linked);c.restore();
    text(c,linked?'互信':f.units.some(u=>u.trust>=threshold)?'单向信任':'互疑',0,mark+8,small?11:14,linked?mint:'#ffd2c5',true)
   }else text(c,'联系中断',0,0,small?11:14,muted);
   for(const [i,u] of f.units.entries()){
    const sign=i?1:-1,x=sign*dx,tone=colors[i],name=i?'乙':'甲';
    const yScore=sign*(rise+Math.min(small?26:44,16+rise*.28));
    targets.push([cx+x,cy,r*1.45,i],[cx,cy+yScore,small?23:35,i]);
    c.save();c.translate(x,0);
    if(u.alive){
     const size=r*(.81+.19*u.stock/8);
     c.save();c.rotate(sign*time*.17);c.drawImage(stars[i],-2*size,-2*size,4*size,4*size);c.restore()
    }else{glow(c,0,0,r,'#7384b349');ink(c,0,0,r*.83,'#090d15eb')}
    for(let j=0;j<8;j++){
     const a=j*tau/8+.036,b=a+tau/8-.072;
     c.beginPath();c.arc(0,0,r*1.04,a,b);c.strokeStyle='#9cbdd140';c.lineWidth=small?1.5:2;c.stroke();
     if(j<u.stock){
      c.beginPath();c.arc(0,0,r*1.04,a,a+(b-a)*Math.min(1,u.stock-j));c.strokeStyle=tone;c.stroke()
     }
    }
    c.restore();
    const action=!u.alive?'熄灭':u.reason==='alone'?'独活':u.action==='none'?'待行动':u.action==='share'?'守约':'抢占';
    const y=r+Math.max(18,r*.31);
    text(c,name+' · '+action,x,y,small?12:15,u.alive?tone:muted,true);
    text(c,'余光 '+fmt(u.stock),x,y+18,small?10:12,'#b5c8dd');
    if(pair)text(c,(i?'乙 → 甲    ':'甲 → 乙    ')+u.trust,0,yScore,small?13:17,tone,true)
   }
   c.restore();targets.push([cx,cy,r,2])
  }
 }

 function chart(canvas,pick){
  let from,dx,current,max;
  function pointer(e){pick(Math.min(max,Math.max(0,Math.round((e.clientX-canvas.getBoundingClientRect().left-from)/dx))))}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointer(e)};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))pointer(e)};
  canvas.onkeydown=e=>{
   const n={ArrowRight:current+1,ArrowUp:current+1,ArrowLeft:current-1,ArrowDown:current-1,Home:0,End:max}[e.key];
   if(n!==undefined){e.preventDefault();pick(Math.min(max,Math.max(0,n)))}
  };
  return (mode,history,ends,t,rule)=>{
   const dim=fit(canvas);if(!dim)return;
   const {c,w,h}=dim,small=w<430,size=small?10:12,foot=h-22;
   const grid=mode==='pact';
   max=grid?ends.length-1:limit;current=grid?rule.duration:t;
   dx=grid?(w-2)/(max+1):(w-43)/limit;from=grid?dx*.5+1:31;
   const x=k=>from+dx*k,y=n=>foot-(foot-10)*n/100;
   if(grid){
    ends.forEach(({f,stable},k)=>{
     const col=stable?mint:f.alive===2?'#ffc383':'#ff9d95',pos=x(k),width=dx-4;
     c.beginPath();c.roundRect(pos-width/2,2,width,foot-2,6);
     c.fillStyle=col+(current===k?'26':'0a');c.fill();
     if(current===k){c.strokeStyle=col;c.lineWidth=1.4;c.stroke()}
     for(let i=0;i<2;i++){
      const unit=f.units[i],alive=unit?.alive;
      text(c,(i?'乙 ':'甲 ')+(alive?unit.trust:unit?'灭':'—'),pos,foot*(.22+i*.27),size,alive?colors[i]:muted,true)
     }
     text(c,!f.units.length?'空':stable?'互信':f.alive===2?'未恢复':f.alive?'独活':'全灭',pos,foot*.79,size,col,true);
     text(c,k+' 拍',pos,h-9,size,current===k?'#fff':muted,current===k)
    });
    return
   }
   if(rule.duration){
    c.fillStyle='#6fefd51a';c.fillRect(x(rule.after),6,dx*rule.duration,foot-6)
   }
   for(const k of [0,threshold,100]){
    c.beginPath();c.moveTo(from,y(k));c.lineTo(x(limit),y(k));c.lineWidth=1;
    c.strokeStyle=k===threshold?'#a5f3d591':'#b4cceb35';c.setLineDash(k===threshold?[4,4]:[]);c.stroke();c.setLineDash([]);
    text(c,k,12,y(k),size,k===threshold?mint:muted)
   }
   const breach=history.find(f=>f.units.some(u=>u.reason==='breach'));
   if(breach){c.fillStyle='#fa84694c';c.fillRect(x(breach.t)-2,5,4,foot-5)}
   c.fillStyle='#d4e8ff7d';c.fillRect(x(t),4,1,foot-2);
   for(const [i,u] of history[t].units.entries()){
    c.beginPath();
    for(const f of history){
     if(f.units[i].reason==='none'||f.units[i].reason==='alone')break;
     c.lineTo(x(f.t),y(f.units[i].trust))
    }
    c.setLineDash(i?[5,4]:[]);c.strokeStyle=colors[i];c.lineWidth=i?2:3.8;c.stroke();c.setLineDash([]);
    if(history[t].alive===2)ink(c,x(t),y(u.trust),i?3.3:5.2,colors[i])
   }
   for(let k=0;k<=limit;k+=small?4:2)text(c,k,x(k),h-9,size,k===t?'#fff':muted,k===t)
  }
 }
 globalThis.TrustView={scene,chart}
})();
