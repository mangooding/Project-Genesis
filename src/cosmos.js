(() => {
'use strict';
const TAU = Math.PI * 2, sin=Math.sin,cos=Math.cos;
let s=18302;
function rand(){s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
const buf=Float32Array.from({length:65536},()=>rand());
function noise(x,y){
 const xx=Math.floor(x),yy=Math.floor(y);
 let a=x-xx,b=y-yy;
 a*=a*(3-2*a); b*=b*(3-2*b);
 const k=(xx+yy*263)&65535;
 return (buf[k]*(1-a)+buf[(k+1)&65535]*a)*(1-b)+(buf[(k+263)&65535]*(1-a)+buf[(k+264)&65535]*a)*b;
}
function fbm(x,y,n=6,d=.54){
 let f=0,w=1,q=0;
 for(let i=0;i<n;i++){
  q+=w; f+=w*noise(x,y); const u=x*1.76+y*1.05+27; y=y*1.76-x*1.05+14;x=u;w*=d;
 }
 return f/q;
}
function layer(w,h=w){ const a=document.createElement('canvas');a.width=w;a.height=h;return a.getContext('2d'); }
function disk(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
function halo(c,x,y,r,stops){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 for(const stop of stops) g.addColorStop(...stop);
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function backdrop(){
 const c=layer(1680,1000),w=c.canvas.width,h=c.canvas.height;
 const low=layer(840,500), im=low.createImageData(840,500),d=im.data;
 for(let y=0;y<500;y++) for(let x=0;x<840;x++){
  const i=(y*840+x)*4, u=x/500,v=y/500;
  const f=fbm(u*4,v*4+7,6,.57),a=fbm(u*3+f*1.35,v*4+f*1.55,8,.64);
  const r=fbm(16*u+6*f,16*v+7*a,5,.63);
  const line=(v-.76+.29*u+.46*(f-.5));
  const band=Math.exp(-line*line*13), haze=Math.max(0,.16+(a-.44)*1.7+(r-.5)*.53);
  const col=haze*band*(.36+.85*Math.abs(u-.84)), t=1-Math.min(1,Math.abs(u-.84)*2.1);
  const g=rand()*1.9;
  d[i]=4+8*f+col*(38+32*t)+g; d[i+1]=6+9*f+col*(60-22*t)+g; d[i+2]=12+14*f+col*(96-62*t)+g;d[i+3]=255;
 }
 low.putImageData(im,0,0);c.drawImage(low.canvas,0,0,w,h);
 c.globalCompositeOperation='lighter';
 for(let i=0;i<8200;i++){
  const x=rand()*w,y=rand()*h, a=rand()**6, t=rand();
  const color=t<.16?'255,192,139':t<.62?'152,194,255':'230,236,255';
  const rr=rand()*.6+.23+a*.65;
  if(a>.8 && rr>1.18)halo(c,x,y,rr*6,[[0,'rgba('+color+',.43)'],[.25,'rgba('+color+',.12)'],[1,'rgba('+color+',0)']]);
  disk(c,x,y,rr,'rgba('+color+','+(.15+.74*a)+')');
  if(a>.94&&rr>1.36){
   c.fillStyle='rgba('+color+',.26)';c.fillRect(x-5,y-.5,10,1);c.fillRect(x-.5,y-5,1,10);
  }
 }
 return c.canvas;
}
function sun(){
 const c=layer(820);
 c.translate(410,410);c.scale(1.6,1.6);
 // Solar atmosphere, unresolved corona filaments and prominences.
 c.globalCompositeOperation='lighter';
 for(let i=0;i<11000;i++){
  let a=rand()*TAU,r=94+rand()**4*(10+rand()*105);
  const b=a+.05*sin(a*9)+.024*cos(a*35)+.033*sin(a*6);
  c.beginPath();c.moveTo(93*cos(a),93*sin(a));c.lineTo(r*cos(b),r*sin(b));c.lineWidth=rand()*1.1;
  c.strokeStyle='rgba(255,130,30,'+rand()*.099+')';c.stroke();
 }
 for(let i=0;i<270;i++){
  const a=rand()*TAU,j=.025+rand()*.19,b=a+j,r=101+rand()**3*19;
  c.beginPath();c.moveTo(94*cos(a),94*sin(a));c.quadraticCurveTo(r*cos(a+.06),r*sin(a+.06),94*cos(b),94*sin(b));c.lineWidth=rand()*.85;c.strokeStyle='rgba(255,118,28,'+(.18+rand()*.58)+')';c.stroke();
 }
 const p=layer(316),im=p.createImageData(316,316),data=im.data;
 for(let y=0;y<316;y++)for(let x=0;x<316;x++){
  const k=(x+316*y)*4,u=(x-158)/151,v=(y-158)/151,l=Math.hypot(u,v);
  if(l>1.026)continue;
  const w=fbm(5*u+17,5*v+15,6,.66), m=fbm(u*18+w*2,v*18+w*2,5,.8),f=(w-.5)*1.2+(m-.5)*1.5+rand()*.16;
  const bright=.96-.58*l**4+f*.94+Math.max(0,l-.98)*19;
  data[k]=255;data[k+1]=116+138*bright;data[k+2]=21+165*bright**2;data[k+3]=Math.max(0,Math.min(255,(1.01-l+.013*f)*23500));
 }
 p.putImageData(im,0,0); c.globalCompositeOperation='source-over';c.drawImage(p.canvas,-100,-100,200,200);
 return c.canvas;
}
function planet(i){
 const c=layer(216),im=c.createImageData(216,216),d=im.data;
 for(let y=0;y<216;y++)for(let x=0;x<216;x++){
  const k=(x+216*y)*4,u=(x-108)/102,v=(y-108)/102,r=Math.hypot(u,v);
  if(r>1)continue;
  const z=Math.sqrt(1-r*r),f=fbm(4*u+z+4*i,4*v+2*z,7,.66),v2=v*.9-u*.28+z*.16;
  let rgb;
  if(i===0)rgb=[185+f*76,68+f*150,44+f*97];
  if(i===1)rgb=[90+f*154,99+f*176,136+f*163];
  if(i===2){
   let b=.28+.32*noise(v2*21,14)+.29*noise(v2*130,6)+.22*noise(v2*60+f*1.15,1.3);
   rgb=[139+b*116,84+b*166,35+b*180];
  }
  if(i===3){
   const cloud=fbm(u*8+f*3.5, v*11+f*2.5,6,.68),ice=Math.min(1,Math.max(0,(cloud-.50)*6+Math.max(0,Math.abs(v2)-.80)*4));
   rgb=(f>.536?[87,132,144]:[18,79,165]).map((q,k)=>q+(255-q)*ice+f*23);
  }
  let base=.045+.92*Math.max(0,-.88*u+.12*z)**.72;
  const rim=(1-z)**3*(.22+Math.max(0,-u));
  for(let j=0;j<3;j++)d[k+j]=rgb[j]*base+rim*(i===3?[126,211,274]:[255,224,160])[j]+[1,3,7][j];
  d[k+3]=Math.min(255,(1-r)*25500);
 }
 c.putImageData(im,0,0);return c.canvas;
}
function rings(){
 const c=layer(620);
 c.translate(310,310);c.scale(1,.242);
 for(let i=135;i<259;i++){
  let k=rand()*.3+.17+.24*sin(i*.06)**2;
  if((i>209&&i<218)||i>251||i<145)k*=.18;
  c.beginPath();c.arc(0,0,i,0,TAU);c.strokeStyle='rgba(244,205,158,'+k+')';c.lineWidth=1.2;c.stroke();
 }
 return c.canvas;
}
const radii=[.65,1.11,1.64,2.16], sizes=[.245,.327,.56,.652], colors=['255,145,82','174,180,254','255,204,135','95,183,255'];
class Cosmos {
 constructor(canvas,targets){
  this.el=canvas;this.c=canvas.getContext('2d'); this.targets=targets;
  this.tracks=true;this.reset();this.bg=backdrop();this.star=sun();this.balls=radii.map((r,i)=>planet(i));this.rings=rings();
  this.dust=Array.from({length:2150},()=>[rand()*TAU,.54+(rand()+rand()+rand()-1.5)*.10,rand()**2,rand()-.5]);
  this.sparks=Array.from({length:170},()=>[rand(),rand()*TAU,.15+rand()*.85]);
 }
 reset(){this.a=[.82,3.93,-.17,2.59];this.age=0;this.positions=[]}
 advance(delta,law){
  this.age+=delta;
  for(let i=0;i<4;i++)this.a[i]+=Math.sqrt(law.g/radii[i]**(law.n+1))*delta*.11;
 }
 resize(){
  const el=this.el;this.w=el.clientWidth;this.h=el.clientHeight;
  this.dpr=Math.min(2,window.devicePixelRatio||1);el.width=this.w*this.dpr;el.height=this.h*this.dpr;this.draw();
 }
 draw(){
  const {c,w,h,dpr}=this;if(!w||!h)return;
  const cx=w*.5,cy=h*.485,sz=Math.min(w*.061,h*.111),rx=Math.min(w*.436,h*1.03),
   ry=Math.min(h*.337,w*.264), ang=-.20, skew=sin(ang),level=cos(ang);
  c.setTransform(dpr,0,0,dpr,0,0);
  c.drawImage(this.bg,0,0,w,h);c.save();c.translate(cx,cy);
  c.globalCompositeOperation='lighter';
  halo(c,0,0,sz*6.4,[[0,'#fd913d'],[.15,'#9d4916'],[.35,'#451e08'],[.62,'#1c0902'],[1,'#0a020000']]);
  c.save();c.rotate(ang);
  for(const [a,r,b,j] of this.dust){
   c.fillStyle='rgba(238,204,160,'+(.045+b*.46)+')';
   const t=a+this.age*.034;
   c.fillRect(rx*r*cos(t),ry*r*sin(t)+j*h*.018,.35+b*1.1,.35+b*1.1);
  }
  if(this.tracks){
   for(let i=0;i<4;i++){
    const l=radii[i]/radii[3],x=rx*l,y=ry*l,col=colors[i];
    c.beginPath();c.ellipse(0,0,x,y,0,0,TAU);c.strokeStyle='rgba(190,207,227,'+(.33+i*.019)+')';c.lineWidth=.92;c.stroke();
    for(let j=0;j<46;j++){
     let t=this.a[i]-j*.025;
     c.beginPath();c.ellipse(0,0,x,y,0,t-.026,t);c.strokeStyle='rgba('+col+','+.78*(1-j/46)**2+')';c.lineWidth=1.55;c.stroke();
    }
   }
  }
  c.restore();
  c.save();c.scale(1,.032);halo(c,0,0,sz*6,[[0,'#ffa64c'],[.22,'#8c3912'],[.45,'#50210c'],[1,'#50210c00']]);c.restore();
  halo(c,0,0,sz*2.9,[[0,'#ffc857'],[.29,'#ffb431'],[.374,'#ad4c09'],[.47,'#632404'],[.65,'#2c1004'],[1,'#2c100400']]);
  c.globalCompositeOperation='source-over';
  c.save();c.rotate(this.age*.013);c.drawImage(this.star,-sz*2.56,-sz*2.56,sz*5.12,sz*5.12);c.restore();
  for(const [p,a,z] of this.sparks){
   const f=(p+this.age*z*.145)%1, r=sz*(.98+f*f*z*1.58);
   disk(c,cos(a)*r,sin(a)*r,.2+.78*z,'rgba(255,184,83,'+(1-f)*.82+')');
  }
  for(let i=0;i<4;i++){
   const f=radii[i]/radii[3],u=rx*f*cos(this.a[i]),v=ry*f*sin(this.a[i]),x=level*u-skew*v,y=level*v+skew*u, r=sz*sizes[i]*(1+.12*sin(this.a[i]));
   const br=Math.atan2(y,x);
   this.positions[i]={x:cx+x,y:cy+y,r,d:radii[i]};
   const target=this.targets[i], ww=Math.max(36,r*2.25);
   target.classList.toggle('back',cx+x+ww/2+52>w);
   target.style.cssText='width:'+ww+'px;height:'+ww+'px;transform:translate('+(cx+x-ww/2)+'px,'+(cy+y-ww/2)+'px);--tone:rgb('+colors[i]+')';
   c.save();c.translate(x,y);
   if(i===2){
    c.save();c.rotate(-.35);c.drawImage(this.rings,-r*3.1,-r*3.1,r*6.2,r*6.2);c.restore();
   }
   c.save();c.rotate(br);halo(c,-.28*r,0,r*1.74,[[0,'rgba('+colors[i]+',.67)'],[.59,'rgba('+colors[i]+',.19)'],[1,'rgba('+colors[i]+',0)']]);
   c.drawImage(this.balls[i],-1.06*r,-1.06*r,2.12*r,2.12*r);c.restore();
   if(i===2){
    c.save();c.rotate(-.35);c.beginPath();c.rect(-r,0,2*r,r);c.clip();c.drawImage(this.rings,-r*3.1,-r*3.1,r*6.2,r*6.2);c.restore();
   }
   c.restore();
  }
  c.restore();
 }
}
globalThis.Cosmos=Cosmos;
})();
