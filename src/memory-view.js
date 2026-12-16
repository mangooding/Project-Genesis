(() => {
 'use strict';
 const tau=2*Math.PI,warm='#ffac62',cold='#5aece5';
 function fit(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio||1,2);
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
  }
  const c=canvas.getContext('2d');
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
  return {w,h,c}
 }
 function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
 function circle(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill()
 }
 function ring(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,tau);c.strokeStyle=color;c.lineWidth=1;c.stroke()
 }
 function sky(w,h,r){
  const bg=document.createElement('canvas'),c=bg.getContext('2d');
  bg.width=w;bg.height=h;
  let s=811;
  const rnd=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
  c.fillStyle='#050914';c.fillRect(0,0,w,h);
  for(const k of [.26,.74]){
   glow(c,k*w,.47*h,2.2*r,'#30447361');
   for(const f of [1.19,1.3,1.88])ring(c,k*w,.47*h,r*f,'#b7d4ff19');
   c.save();c.translate(k*w,h*.47);
   for(let i=0;i<96;i++){
    c.rotate(tau/96);c.fillStyle=i%8?'#aecff730':'#aecff78c';c.fillRect(1.19*r,0,i%8?3:8,1)
   }
   c.restore()
  }
  for(let i=0;i<w*h/200;i++){
   const x=rnd()*w,y=rnd()*h,d=rnd();
   if(d>.993)glow(c,x,y,6,'#90b6ff66');
   circle(c,x,y,.28+1.02*d**10,d>.96?'#effaffad':'#b1d3ff69')
  }
  return bg
 }
 // A deformed sphere sampled along rotating latitudes. Depth separates
 // the bright foreground filaments from their fainter counterparts.
 function orb(c,x,y,r,gain,color,time){
  const power=Math.min(1,Math.abs(gain)/2),turn=gain<0?-1:1;
  c.save();c.translate(x,y);
  glow(c,0,0,1.72*r,color+(power>.45?'60':'37'));
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,'#071025');g.addColorStop(.72,'#101731');g.addColorStop(.95,color+'46');g.addColorStop(1,color+'08');
  circle(c,0,0,r,g);
  c.globalCompositeOperation='lighter';
  const phase=turn*time*.37;
  for(let j=1;j<41;j++){
   const a=Math.PI*j/41,ca=Math.cos(a),sa=Math.sin(a);
   c.strokeStyle=color;c.globalAlpha=.135+power*.12;c.lineWidth=.8;
   c.beginPath();
   for(let n=0;n<=120;n++){
    const b=tau*n/120;
    const wave=Math.sin(b*3+phase*2+ca*7)*.084+Math.cos(b*5-phase+ca*9)*.037;
    const radius=r*(.91+wave);
    const v=ca*radius,u=sa*Math.cos(b)*radius,z=sa*Math.sin(b)*radius;
    const yy=.74*v+.673*z,depth=.74*z-.673*v;
    const rot=.44*Math.sin(phase+a*2)+.74;
    const dx=u*Math.cos(rot)-yy*Math.sin(rot),dy=yy*Math.cos(rot)+u*Math.sin(rot);
    if(n===0||depth<0&&n%4===1)c.moveTo(dx,dy);else c.lineTo(dx,dy);
    if((n*31+j*13)%29===0&&depth>0){
     c.fillStyle='#ffffff';const d=.85+power; c.fillRect(dx,dy,d,d)
    }
   }
   c.stroke()
  }
  ring(c,0,0,r,color);
  c.globalAlpha=.22+.68*power;
  for(let k=0;k<6;k++){
   c.beginPath();c.ellipse(0,0,r*(1.06+k*.013),r*(.3+.035*k),.45+.22*Math.sin(phase)+k*.035,0,tau);
   c.strokeStyle=color+'9d';c.stroke()
  }
  if(gain!==0){
   const core=r*(.055+power*.32)*(1+.05*Math.cos(time*3));
   c.globalAlpha=.35+.65*power;glow(c,0,0,core*2.65,color+'be');glow(c,0,0,core*1.43,color+'ff');
   c.globalAlpha=.9;glow(c,0,0,core*.77,'#fffffffe');
   circle(c,0,0,core*.22,'white');
   for(const a of [0,Math.PI*.5]){
    c.rotate(a);c.fillStyle='#ffffffe6';c.beginPath();c.ellipse(0,0,core*1.25,core*.024,0,0,tau);c.fill()
   }
  }
  c.restore()
 }
 function beam(c,x,y,d,r,t,sign){
  c.save();c.translate(x,y);c.scale(sign,1);c.globalCompositeOperation='lighter';
  for(let i=0;i<16;i++){
   c.strokeStyle=i%2?'#abbcff54':'#ffe6c044';c.lineWidth=.8;c.beginPath();
   for(let n=0;n<=112;n++){
    const q=n/112,offset=Math.sin(q*Math.PI)*Math.sin(q*tau*2.3-t*3+i*.27);
    c.lineTo(d*q,offset*r*(.06+.12*Math.sin(i*.43)**2))
   }
   c.stroke()
  }
  for(let i=0;i<4;i++){
   const q=(t*.52+i/4)%1;
   glow(c,q*d,0,7,'#fff5c882');circle(c,q*d,0,1.3,'white')
  }
  c.restore()
 }
 class Scene{
  constructor(canvas){this.canvas=canvas}
  draw(a,b,on,clock){
   const {w,h,c}=fit(this.canvas);if(!w||!h)return;
   const r=Math.floor(Math.min(w*.169,h*.28,h*.53-133));
   if(r<1)return;
   if(this.sky?.width!==w||this.sky?.height!==h){
    this.sky=sky(w,h,r);this.canvas.parentElement.style.setProperty('--orb',r+'px')
   }
   const y=h*.47;
   c.drawImage(this.sky,0,0);
   orb(c,w*.26,y,r,on?a:0,on?warm:'#657aa5',clock);
   orb(c,w*.74,y,r,on?b:0,on?cold:'#657aa5',clock);
   if(on){
    beam(c,w/2,y,w*.24,r,clock,1);beam(c,w/2,y,w*.24,r,clock,-1);
    glow(c,w/2,y,Math.min(55,r*.54),'#fbe4ab99')
   }
   c.save();c.translate(w/2,y);c.rotate(Math.PI/4);
   const d=Math.max(5,r*.076);
   c.strokeStyle=on?'#ffe4b9':'#8394bb';c.strokeRect(-d,-d,2*d,2*d);
   c.fillStyle=on?'#ffffef':'#536282';c.fillRect(-d*.52,-d*.52,d*1.04,d*1.04);c.restore()
  }
 }
 function graph(canvas,field,t){
  const {w,h,c}=fit(canvas);if(!w||!h)return;
  const left=29,right=w-13,top=15,base=h-26;
  const X=n=>left+n*(right-left)/63,Y=m=>top+(1-m)*(base-top)/2;
  c.font='12px Consolas,monospace';c.textAlign='right';c.fillStyle='#a5b5ce';
  for(const m of [1,.5,0,-.5,-1]){
   if(Number.isInteger(m))c.fillText(m===1?'+1':m,left-9,Y(m)+4);
   c.strokeStyle=m===0?'#41516a':'#293344';c.beginPath();c.moveTo(left,Y(m));c.lineTo(right,Y(m));c.stroke()
  }
  c.textAlign='center';
  for(const n of w<420?[0,16,32,48,63]:[0,8,16,24,32,40,48,56,63]){
   c.fillText(n,X(n),base+19);c.strokeStyle='#27314277';c.beginPath();c.moveTo(X(n),top);c.lineTo(X(n),base);c.stroke()
  }
  c.strokeStyle='#d8e4ff91';c.beginPath();c.moveTo(X(t),3);c.lineTo(X(t),base+4);c.stroke();
  for(const [data,color] of [[field.A,warm],[field.B,cold]]){
   const g=c.createLinearGradient(0,top,0,base);
   g.addColorStop(0,color+'38');g.addColorStop(.5,color+'05');g.addColorStop(1,color+'38');
   c.beginPath();c.moveTo(left,Y(data[0].memory));
   for(const p of data.slice(1)){
    if(p.write)c.lineTo(X(p.t),Y(data[p.t-1].memory));
    c.lineTo(X(p.t),Y(p.memory))
   }
   c.setLineDash(data===field.B?[5,4]:[]);c.lineWidth=2;c.strokeStyle=color;c.stroke();c.setLineDash([]);
   c.lineTo(right,Y(0));c.lineTo(left,Y(0));c.fillStyle=g;c.fill();
   c.fillStyle=color;
   for(const p of data)if(p.write)c.fillRect(X(p.t)-3.5,Y(p.memory)-3.5,7,7);
   const y=Y(data[t].memory);
   glow(c,X(t),y,14,color+'bb');circle(c,X(t),y,5,color);circle(c,X(t),y,2.8,'#121826')
  }
  return x=>Math.round(63*(x-left)/(right-left))
 }
 globalThis.MemoryView={Scene,graph};
})();
