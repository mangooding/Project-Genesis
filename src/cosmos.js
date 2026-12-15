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
 // Keep the texture fixed to the planet, not to its moving terminator.
 const c=layer(216),im=c.createImageData(216,216),d=im.data;
 const map=new Float32Array(d.length),tint=i===3?[126,211,274]:[255,224,160];
 for(let y=0;y<216;y++)for(let x=0;x<216;x++){
  const k=(x+216*y)*4,u=(x-108)/102,v=(y-108)/102,r=Math.hypot(u,v);
  if(r>1)continue;
  const z=Math.sqrt(1-r*r),f=fbm(4*u+z+4*i,4*v+2*z,7,.66),v2=v*.94+u*.343+z*.12;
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
  map[k]=rgb[0];map[k+1]=rgb[1];map[k+2]=rgb[2];map[k+3]=z;
  d[k+3]=Math.min(255,(1-r)*25500);
 }
 let lastX=9,lastY=9,lastZ=9;
 return (lx,ly,lz)=>{
  if(Math.abs(lx-lastX)+Math.abs(ly-lastY)+Math.abs(lz-lastZ)<.018)return c.canvas;
  lastX=lx;lastY=ly;lastZ=lz;
  for(let y=0,k=0;y<216;y++)for(let x=0;x<216;x++,k+=4){
   if(!d[k+3])continue;
   const planar=((x-108)*lx+(y-108)*ly)/102,z=map[k+3],tilt=1-z;
   const lit=Math.max(0,planar+lz*z),base=.042+.56*lit+.47*Math.sqrt(lit);
   const rim=tilt*tilt*tilt*(.23+Math.max(0,planar));
   d[k]=map[k]*base+rim*tint[0]+1;
   d[k+1]=map[k+1]*base+rim*tint[1]+3;
   d[k+2]=map[k+2]*base+rim*tint[2]+8;
  }
  c.putImageData(im,0,0);return c.canvas;
 };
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
const radii=[.65,1.11,1.64,2.16], phases=[.82,3.93,-.17,2.59], sizes=[.245,.327,.56,.652];
const colors=['255,145,82','174,180,254','255,204,135','95,183,255'];
const ticksPerRound=128, step=.11/ticksPerRound, core=.24;
const defaultLaw={kind:'power',n:2,g:1};

// Use a continuous, linear interior field inside the unresolved stellar core.
// The independent research probes always measure the original law.
function acceleration(law,d){
 return d>=core ? GenesisEngine.acceleration(law,d) : GenesisEngine.acceleration(law,core)*d/core;
}
class OrbitSystem{
 constructor(law){this.reset(law)}
 reset(law=defaultLaw){
  this.age=0;this.ticks=0;this.positions=[];this.law={...law};
  this.circular=true;
  this.bodies=radii.map((d,i)=>{
   const a=acceleration(law,d),v=Math.sqrt(a*d),x=d*cos(phases[i]),y=d*sin(phases[i]);
   return {x,y,d,a,phase:phases[i],omega:v/d,vx:-v*y/d,vy:v*x/d,trail:[{x,y}]};
  });
 }
 setLaw(law){
  if(law.n!==this.law.n||law.g!==this.law.g||law.kind!==this.law.kind)this.circular=false;
  this.law={...law};
  for(const body of this.bodies)body.a=acceleration(this.law,body.d);
 }
 advance(delta,law=this.law){
  if(law.n!==this.law.n||law.g!==this.law.g||law.kind!==this.law.kind)this.setLaw(law);
  if(!(delta>0)||!Number.isFinite(delta))return;
  this.age+=delta;
  // The integration grid is tied to simulated time, never the monitor frame rate.
  const end=Math.floor(this.age*ticksPerRound+1e-7);
  while(this.ticks<end){
   this.ticks++;
   for(const b of this.bodies){
    if(this.circular){
     // Start on the exact solution. Even tiny integration errors can dislodge
     // an unperturbed but unstable circular orbit in a steep force field.
     const t=b.phase+b.omega*this.ticks*step;
     b.x=b.d*cos(t);b.y=b.d*sin(t);b.vx=-b.omega*b.y;b.vy=b.omega*b.x;
    }else{
     // Velocity Verlet: kick, drift, kick. A law change does not reset velocities.
     let kick=.5*step*b.a/(b.d||1);
     b.vx-=kick*b.x;b.vy-=kick*b.y;
     b.x+=step*b.vx;b.y+=step*b.vy;
     b.d=Math.hypot(b.x,b.y);b.a=acceleration(this.law,b.d);
     kick=.5*step*b.a/(b.d||1);
     b.vx-=kick*b.x;b.vy-=kick*b.y;
    }
    const last=b.trail[b.trail.length-1];
    if(this.ticks%16===0||(b.x-last.x)**2+(b.y-last.y)**2>.016**2){
     b.trail.push({x:b.x,y:b.y});
     if(b.trail.length>280)b.trail.shift();
    }
   }
  }
 }
}

function belt(){
 // Cache the whole dust texture. Rotate in the orbital plane before projecting.
 const c=layer(1536);
 c.globalCompositeOperation='lighter';
 for(let i=0;i<2600;i++){
  const a=rand()*TAU,r=(.54+(rand()+rand()+rand()-1.5)*.10)*768,b=rand()**2;
  disk(c,768+r*cos(a),768+r*sin(a),.75+b*1.9,'rgba(244,213,177,'+(.05+b*.62)+')');
 }
 return c.canvas;
}
function drawTrail(c,b,i,rx,ry){
 const n=b.trail.length;
 if(n<2)return;
 c.lineJoin='round';c.lineCap='round';
 const stride=Math.ceil(n/22);
 for(let j=0;j<n;j+=stride){
  const end=Math.min(n,j+stride),p=b.trail[j],alpha=(end/n)**1.6;
  c.beginPath();c.moveTo(p.x*rx,p.y*ry);
  for(let k=j+1;k<=end;k++){
   const point=b.trail[k]||b;
   c.lineTo(point.x*rx,point.y*ry);
  }
  c.strokeStyle='rgb('+colors[i]+')';
  c.globalAlpha=.12*alpha;c.lineWidth=5;c.stroke();
  c.globalAlpha=.93*alpha;c.lineWidth=1.45;c.stroke();
 }
 c.globalAlpha=1;
}
class Cosmos extends OrbitSystem{
 constructor(canvas,targets){
  super();this.el=canvas;this.c=canvas.getContext('2d');this.targets=targets;
  this.tracks=true;this.zoom=1;this.bg=backdrop();this.star=sun();
  this.balls=radii.map((_,i)=>planet(i));this.rings=rings();this.dust=belt();
  this.sparks=Array.from({length:170},()=>[rand(),rand()*TAU,.15+rand()*.85]);
 }
 setZoom(factor){
  this.zoom=Math.min(1.65,Math.max(.65,Number(factor)||1));
  this.draw();
 }
 setLaw(law){super.setLaw(law);this.draw()}
 resize(){
  const el=this.el;this.w=el.clientWidth;this.h=el.clientHeight;
  this.dpr=Math.min(2,window.devicePixelRatio||1);el.width=this.w*this.dpr;el.height=this.h*this.dpr;this.draw();
 }
 target(i,pos,w,h){
  const el=this.targets[i],ww=Math.max(36,pos.r*2.25);
  el.classList.toggle('back',pos.x+ww/2+52>w);
  el.style.cssText='width:'+ww+'px;height:'+ww+'px;transform:translate('+(pos.x-ww/2)+'px,'+(pos.y-ww/2)+'px);--tone:rgb('+colors[i]+');z-index:'+pos.order+';'+(pos.hidden?'visibility:hidden;':'');
 }
 drawPlanet(c,item){
  const {i,x,y,r,d,depth,offscreen}=item;
  const br=Math.atan2(y,x);
  c.save();c.translate(x,y);
  if(offscreen){
   c.rotate(br);c.strokeStyle='rgb('+colors[i]+')';c.lineWidth=2;
   c.beginPath();c.moveTo(-4,-6);c.lineTo(3,0);c.lineTo(-4,6);c.stroke();
   disk(c,-7,0,1.7,c.strokeStyle);c.restore();return;
  }
  c.save();c.rotate(br);
  halo(c,-.36*r,0,r*1.62,[[0,'rgba('+colors[i]+',.64)'],[.59,'rgba('+colors[i]+',.18)'],[1,'rgba('+colors[i]+',0)']]);
  c.restore();
  if(i===2){
   c.save();c.rotate(-.35);c.drawImage(this.rings,-r*3.1,-r*3.1,r*6.2,r*6.2);c.restore();
  }
  // A small fill light keeps the night side legible. Foreshortening sets the phase.
  const lz=-.83*depth/d,lxy=Math.sqrt(1-lz*lz);
  const sphere=this.balls[i](-cos(br)*lxy,-sin(br)*lxy,lz);
  c.drawImage(sphere,-1.06*r,-1.06*r,2.12*r,2.12*r);
  if(i===2){
   c.save();c.rotate(-.35);c.beginPath();c.rect(-r,0,2*r,r);c.clip();
   c.drawImage(this.rings,-r*3.1,-r*3.1,r*6.2,r*6.2);c.restore();
  }
  c.restore();
 }
 drawStar(c,sz){
  c.save();c.globalCompositeOperation='lighter';
  c.save();c.scale(1,.032);halo(c,0,0,sz*6,[[0,'#ffa64c'],[.22,'#8c3912'],[.45,'#50210c'],[1,'#50210c00']]);c.restore();
  const pulse=1+.023*sin(this.age*1.08);
  halo(c,0,0,sz*2.9*pulse,[[0,'#ffc857'],[.29,'#ffb431'],[.374,'#ad4c09'],[.47,'#632404'],[.65,'#2c1004'],[1,'#2c100400']]);
  c.globalCompositeOperation='source-over';
  c.save();c.rotate(this.age*.026);c.drawImage(this.star,-sz*2.56,-sz*2.56,sz*5.12,sz*5.12);c.restore();
  for(const [p,a,z] of this.sparks){
   const f=(p+this.age*z*.145)%1, r=sz*(.98+f*f*z*1.58);
   disk(c,cos(a)*r,sin(a)*r,.2+.78*z,'rgba(255,184,83,'+(1-f)*.82+')');
  }
  c.restore();
 }
 draw(){
  const {c,w,h,dpr}=this;if(!w||!h)return;
  const maxD=Math.max(...this.bodies.map(b=>b.d));
  const scale=this.zoom*Math.max(.63,Math.min(1,radii[3]/maxD));
  const cx=w*.5,cy=h*.485,sz=Math.min(w*.061,h*.111)*scale**.76;
  const rx=Math.min(w*.436,h*1.03)*scale/radii[3],ry=Math.min(h*.337,w*.264)*scale/radii[3];
  const ang=-.20,skew=sin(ang),level=cos(ang),inclination=Math.sqrt(1-(ry/rx)**2);
  c.setTransform(dpr,0,0,dpr,0,0);
  c.drawImage(this.bg,0,0,w,h);c.save();c.translate(cx,cy);
  c.globalCompositeOperation='lighter';
  halo(c,0,0,sz*6.4,[[0,'#fd913d'],[.15,'#9d4916'],[.35,'#451e08'],[.62,'#1c0902'],[1,'#0a020000']]);
  c.save();c.rotate(ang);
  c.save();c.scale(rx*radii[3],ry*radii[3]);c.rotate(this.age*.075);c.drawImage(this.dust,-1,-1,2,2);c.restore();
  if(this.tracks){
   for(let i=0;i<4;i++){
    const b=this.bodies[i];
    c.beginPath();c.ellipse(0,0,rx*radii[i],ry*radii[i],0,0,TAU);
    c.strokeStyle='rgba(190,207,227,'+(.33+i*.019)+')';c.lineWidth=.92;c.stroke();
    drawTrail(c,b,i,rx,ry);
   }
  }
  c.restore();c.globalCompositeOperation='source-over';
  const sorted=this.bodies.map((b,i)=>{
   const u=rx*b.x,v=ry*b.y,d=b.d,depth=b.y*inclination;
   const x=level*u-skew*v,y=level*v+skew*u;
   // Only the marker is constrained to the viewport. A departing body keeps moving.
   const edge=Math.max(1,Math.abs(x)/Math.max(1,cx-23),Math.abs(y)/Math.max(1,cy-23));
   const offscreen=edge>1;
   const r=offscreen?7:sz*sizes[i]*(1+.12*b.y/(d||1));
   const hidden=d<core||(depth<0&&Math.hypot(x,y)+r<sz*.96);
   return {i,x:x/edge,y:y/edge,r,d,depth,offscreen,hidden,speed:Math.hypot(b.vx,b.vy),a:b.a};
  }).sort((a,b)=>a.depth-b.depth);
  let starDrawn=false;
  sorted.forEach((item,order)=>{
   if(item.depth>=0&&!starDrawn){this.drawStar(c,sz);starDrawn=true}
   const pos={...item,x:cx+item.x,y:cy+item.y,order:order+1};
   this.positions[item.i]=pos;this.target(item.i,pos,w,h);
   if(!item.hidden)this.drawPlanet(c,item);
  });
  if(!starDrawn)this.drawStar(c,sz);
  c.restore();
 }
}
globalThis.Cosmos=Cosmos;
if(typeof module!=='undefined')module.exports=OrbitSystem;
})();
