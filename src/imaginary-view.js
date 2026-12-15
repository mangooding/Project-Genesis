(() => {
'use strict';
const {min,max,abs,sin,cos,PI,exp}=Math,T=2*PI,rad=PI/180;
const mint='#65f6d4',iris='#bb9aff',amber='#ffc374';
function streak(c,x,y,u,v,col,width=1){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=width;c.strokeStyle=col;c.stroke()
}
function glow(c,x,y,r,col,strength=1){
 const g=c.createRadialGradient(x,y,0,x,y,r),a=c.globalAlpha;
 g.addColorStop(0,col);g.addColorStop(.23,col+'70');g.addColorStop(1,col+'00');
 c.fillStyle=g;c.globalAlpha*=strength;c.fillRect(x-r,y-r,r*2,r*2);c.globalAlpha=a
}
function star(c,x,y,r,col){
 glow(c,x,y,r*2.8,col,.72);
 streak(c,x-r,y,x+r,y,col+'bd');streak(c,x,y-r,x,y+r,col+'bd');
 c.beginPath();c.arc(x,y,max(.85,r*.23),0,T);c.fillStyle='white';c.fill()
}
function ring(c,x,y,r,col,lw=1,a=0,z=T){
 c.beginPath();c.arc(x,y,r,a,z);c.strokeStyle=col;c.lineWidth=lw;c.stroke()
}
function rand(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
function axis(w,h){
 return {x:w*.5,y:h*.459,r:min(h*.304,w*.254)}
}
// A twisting sheet, seen along the plane of its long axis.
// Depth modulates light and the apparent bounds of each ribbon.
function wave(u,v,s,h){
 const theta=u*5.7+v*1.63+.31*s;
 const envelope=sin(PI*u)**.75;
 const y=.131*sin(5.2*u+1.63*s)+(.086*cos(theta)+v*.052)*envelope;
 return h*y/(1.08+.19*sin(theta))
}
function background(w,h,dpr){
 const el=document.createElement('canvas');el.width=w*dpr;el.height=h*dpr;
 const c=el.getContext('2d'),rng=rand(995),{x,y,r}=axis(w,h);
 c.scale(dpr,dpr);c.fillStyle='#050914';c.fillRect(0,0,w,h);
 c.globalCompositeOperation='lighter';
 for(const s of [-1,1]){
  const col=s<0?'#0a9fa1':'#6540cb';
  glow(c,x+s*w*.31,y,h*.72,col,.26);
  glow(c,x+s*r*.83,y-s*r*.12,r*1.32,col,.55);
  for(let i=0;i<122;i++){
   const v=2*(i/121)-1;
   c.strokeStyle=s<0?'#30dbd2':'#9561ff';c.globalAlpha=.035+(.15*rng())*(1-v*v);
   c.lineWidth=.4+rng()*.65;c.beginPath();
   for(let j=0;j<=115;j++){
    const u=j/115,dx=x+s*u*x,dy=y+wave(u,v,s,h);
    if(!j)c.moveTo(dx,dy);else c.lineTo(dx,dy)
   }
   c.stroke()
  }
  for(let j=0;j<w*15;j++){
   const u=rng(),v=rng()*2-1;
   const dx=x+s*u*x,dy=y+wave(u,v,s,h)+(rng()+rng()+rng()-1.5)*h*.145*rng();
   const size=rng()**4*1.16+.24;
   c.fillStyle=j%6?col:'#ffffff';c.globalAlpha=rng()*.78;
   c.fillRect(dx,dy,size,size)
  }
 }
 for(let j=0;j<Math.min(9000,w*h/127);j++){
  const u=rng()*w,v=rng()*h,q=rng()**6;
  c.globalAlpha=rng()*.82;c.fillStyle='#e3ebff';c.fillRect(u,v,.36+q,.36+q);
  if(q>.955&&rng()>.8)star(c,u,v,1+rng()*2,u<x?mint:iris)
 }
 c.globalAlpha=1;c.globalCompositeOperation='source-over';
 const fade=c.createLinearGradient(0,0,0,h);
 fade.addColorStop(0,'#040917d4');fade.addColorStop(.27,'#04091700');
 fade.addColorStop(.66,'#04091700');fade.addColorStop(1,'#040917ee');
 c.fillStyle=fade;c.fillRect(0,0,w,h);
 c.translate(x,y);
 // Instrument glass and angular vernier.
 glow(c,0,0,r*1.45,'#176a94',.54);
 const lens=c.createRadialGradient(0,0,0,0,0,r*1.1);
 lens.addColorStop(0,'#071429');lens.addColorStop(.68,'#091429fa');lens.addColorStop(.9,'#111932ee');lens.addColorStop(1,'#14364bad');
 c.fillStyle=lens;c.beginPath();c.arc(0,0,r*1.08,0,T);c.fill();
 for(let j=1;j<=4;j++)ring(c,0,0,r*j*.25,j===4?'#74b6d3b0':'#709dc142',.85);
 ring(c,0,0,r*1.082,'#79d8e857',1);
 for(let j=0;j<120;j++){
  const a=T*j/120,q=j%5?1.027:1.066;
  if(!(j%5))streak(c,0,0,r*cos(a),r*sin(a),'#92a8ff26',.72);
  streak(c,r*cos(a),r*sin(a),r*q*cos(a),r*q*sin(a),j%5?'#bbd8ff51':'#b8e5ffb0',j%5?.7:1.3)
 }
 streak(c,-r*1.1,0,r*1.1,0,mint+'ab',1);
 streak(c,0,-r*1.1,0,r*1.1,iris+'cf',1);
 return el
}
function label(c,x,y,s,col,size=12){
 c.save();c.fillStyle=col;c.font=`600 ${size}px Consolas,monospace`;
 c.textBaseline='middle';c.textAlign='center';c.shadowBlur=4;c.shadowColor='#030812';c.fillText(s,x,y);c.restore()
}
function arrow(c,x,y,u,v,col,width){
 const a=Math.atan2(v-y,u-x),l=min(10,Math.hypot(u-x,v-y)*.3);
 streak(c,x,y,u,v,col,width);
 c.fillStyle=col;c.beginPath();c.moveTo(u,v);
 c.lineTo(u-l*cos(a-.42),v-l*sin(a-.42));c.lineTo(u-l*cos(a+.42),v-l*sin(a+.42));c.fill()
}
class Plane{
 constructor(canvas){this.canvas=canvas}
 angle(e){
  const el=this.canvas,b=el.getBoundingClientRect(),{x,y,r}=axis(el.clientWidth,el.clientHeight);
  const dx=e.clientX-b.left-x,dy=y-e.clientY+b.top;
  if(Math.hypot(dx,dy)<r*.08)return null;
  return Math.round(Math.atan2(dy,dx)/rad)
 }
 draw({z,prior,angle,phase,side},time){
  const el=this.canvas,w=el.clientWidth,h=el.clientHeight,k=min(2,window.devicePixelRatio||1);
  if(!w||!h)return;
  if(w!==this.w||h!==this.h||k!==this.k){
   el.width=w*k;el.height=h*k;this.w=w;this.h=h;this.k=k;
   this.bg=background(w,h,k)
  }
  const c=el.getContext('2d'),{x,y,r}=axis(w,h),tiny=w<540,col=side==='A'?mint:iris;
  c.setTransform(k,0,0,k,0,0);c.drawImage(this.bg,0,0,w,h);
  const rng=rand(991);
  c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
  for(let i=0;i<530;i++){
   const s=i%2?1:-1,u=(rng()+time*(.045+.033*rng()))%1;
   const dx=s*u*x,dy=wave(u,rng()*2-1,s,h);
   if(dx*dx+dy*dy<r*r*1.2)continue;
   c.globalAlpha=.17+rng()*.7;
   if(i%37===0)star(c,dx,dy,3,s===1?iris:mint);
   else {c.fillStyle=s===1?iris:mint;c.fillRect(dx,dy,1+rng()*2,1)}
  }
  c.restore();
  c.save();c.translate(x,y);
  const extent=max(1,Math.ceil(max(z.abs||0,prior?.abs||0)-1e-9));
  const scale=r/extent,px=cos(angle*rad),py=-sin(angle*rad);
  const ice='#9af4e9',lilac='#d3baff',fs=tiny?11:13;
  const offset=r*1.082+(tiny?8:11);
  label(c,offset,0,String(extent),ice,fs);label(c,-offset,0,'−'+extent,ice,fs);
  const unit=extent===1?'i':extent+'i';
  label(c,0,-offset,unit,lilac,fs);label(c,0,offset,'−'+unit,lilac,fs);
  if(z.re===null){
   const free=z.status==='free',color=free?mint:'#ff7c99';
   for(let j=0;j<24;j++){
    const a=j*T/24+.24*time,v=r*(.68+.1*sin(j*.79+time));
    star(c,cos(a)*v,sin(a)*v,r*.032,color)
   }
   glow(c,0,0,r*.72,color,.25);
   const force=z.terms.reduce((p,q)=>[p[0]+q.re,p[1]+q.im],[0,0]);
   const value=[force[0]||'',force[1]?(force[0]&&force[1]>0?'+':'')+force[1]+'i':''].join('');
   label(c,0,-10,free?'0 = 0':'0 ≠ '+value,color,tiny?15:20);
   label(c,0,15,free?'无穷多解':'无自洽解','#fff',tiny?12:14);
   c.restore();return
  }
  // The shadow on a detector axis can vanish while the complex vector survives.
  const u=scale*z.re,v=-scale*z.im,D=z.projection*scale;
  if(prior?.abs>1e-7&&z.abs>1e-7){
   const a=-Math.atan2(prior.im,prior.re);
   c.setLineDash([2,5]);streak(c,0,0,prior.re*scale,-prior.im*scale,'#c6d6fe91',1.2);c.setLineDash([]);
   ring(c,prior.re*scale,-prior.im*scale,3.3,'#f3fdffb6',1.25);
   if(phase){
    const sweep=-phase*rad;
    const g=c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,col+'05');g.addColorStop(.73,col+'35');g.addColorStop(1,col+'03');
    c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.arc(0,0,r,a,a+sweep,sweep<0);c.fill();
    const q=r*.55;
    c.beginPath();c.arc(0,0,q,a,a+sweep,sweep<0);c.lineWidth=1;c.strokeStyle=col+'af';c.stroke();
    const f=a+sweep*((time*.34)%1);star(c,q*cos(f),q*sin(f),3.5,col)
   }
  }
  const dir=r*.96;
  c.setLineDash([6,4]);streak(c,-px*dir,-py*dir,px*dir,py*dir,amber+'cb',1.5);
  if(z.abs>.000001){
   c.setLineDash([2,4]);streak(c,u,v,D*px,D*py,amber+'ce',1.3)
  }
  c.setLineDash([]);
  if(abs(D)>1)streak(c,0,0,D*px,D*py,amber,4);
  c.save();c.translate(px*r*1.021,py*r*1.021);c.rotate(-angle*rad+PI/4);
  c.fillStyle=amber;c.fillRect(-3.2,-3.2,6.4,6.4);c.restore();
  if(z.abs>.000001){
   const g=c.createLinearGradient(0,0,u,v);g.addColorStop(0,'#b7d8ff');g.addColorStop(1,col);
   streak(c,0,0,u,v,col+'33',7);
   arrow(c,0,0,u,v,g,2.4);
   star(c,u,v,r*.054,col);ring(c,u,v,6+sin(time*2),col+'bf',1.1);
   glow(c,u,v,r*.25,col,.3)
  }
  ring(c,D*px,D*py,4.9,amber,1.7);star(c,0,0,4.2,'#eeeeff');
  if(z.abs*scale<1)label(c,0,-23,z.abs?'z ≈ 0':'z = 0','#f0f6ff',14);
  c.restore()
 }
}
globalThis.ImaginaryPlane=Plane;
})();
