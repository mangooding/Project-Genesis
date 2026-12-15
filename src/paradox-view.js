(() => {
'use strict';
const {PI,sin,cos,abs,min,max,exp,sqrt,pow}=Math,TAU=2*PI;
const blue='#64e3ff',rose='#ff9b98';
const palettes=[['#3076ff','#33cdff','#a8f7ff'],['#c33784','#ff7757','#ffdda0']];
function random(seed){
 return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
function layer(w,h){
 const el=document.createElement('canvas');el.width=Math.round(w);el.height=Math.round(h);return el.getContext('2d')
}
function glow(c,x,y,r,color,opacity=1){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(.12,color+'b0');g.addColorStop(.42,color+'39');g.addColorStop(1,color+'00');
 const a=c.globalAlpha;c.globalAlpha*=opacity;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.globalAlpha=a
}
function star(c,x,y,r,color){
 glow(c,x,y,r*3,color,.62);
 c.save();c.translate(x,y);c.fillStyle='white';c.beginPath();
 c.moveTo(-r,0);c.quadraticCurveTo(0,-r*.04,0,-r*1.26);
 c.quadraticCurveTo(0,-r*.04,r,0);c.quadraticCurveTo(0,r*.04,0,r*1.26);
 c.quadraticCurveTo(0,r*.04,-r,0);c.fill();c.restore()
}
function oval(c,x,y,r,b,angle,color,width=1,a=0,z=TAU){
 c.beginPath();c.ellipse(x,y,r,r*b,angle,a,z);c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
// Seeded, warped fractal noise, cached separately from the moving stars.
function sky(w,h){
 const W=min(980,Math.ceil(w)),H=min(690,Math.ceil(h)),c=layer(W,H),im=c.createImageData(W,H);
 const rand=random(338),noise=Float32Array.from({length:65536},()=>rand()-.5);
 const smooth=v=>v*v*(3-2*v);
 function n(u,v){
  const i=Math.floor(u),j=Math.floor(v),x=smooth(u-i),y=smooth(v-j),k=(i+256*j)&65535;
  return (noise[k]*(1-x)+noise[k+1&65535]*x)*(1-y)+(noise[k+256&65535]*(1-x)+noise[k+257&65535]*x)*y
 }
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const u=i/W,v=j/H,k=(i+j*W)*4,x=u*7,y=v*4;
  const curl=n(x*1.3,y*1.3),bend=n(x+curl,y+2*curl);
  let f=0;
  for(let z=1;z<100;z*=2)f+=n(z*(x+bend*.58),z*(y+curl*.45))/z**.64;
  const axis=v-.47-.12*sin(8*u+1.8)-.06*curl;
  const tint=smooth(min(1,max(0,(u-.29)*2.5)));
  const density=exp(-17*axis*axis)*(8+pow(max(0,f+.44),3)*33);
  const d=im.data,grain=rand()*2.2;
  d[k]=4+grain+density*(.44+tint*1.47);d[k+1]=7+grain+density*(.87-tint*.52);d[k+2]=18+grain+density*(1.92-tint*.67);d[k+3]=255
 }
 c.putImageData(im,0,0);c.globalCompositeOperation='lighter';
 for(let i=0;i<W*H/115;i++){
  const x=rand()*W,y=rand()*H,r=rand()**6,sz=.41+r*.96;
  c.globalAlpha=.16+rand()*.8;c.fillStyle=rand()>.5?'#fff4ef':'#c2d4ff';c.fillRect(x,y,sz,sz);
  if(r>.976&&rand()<.39)star(c,x,y,1.5+rand()*2.4,x<W*.5?blue:rose)
 }
 return c.canvas
}
// The far half of each inclined disk bends over the rim. The near half
// sweeps in front of the central pocket of stars.
function portal(index){
 const rand=random(490+index),c=layer(1000,1000),R=300,[outer,mid,hot]=palettes[index];
 c.translate(500,500);c.rotate(index?.29:-.29);
 c.globalCompositeOperation='lighter';
 glow(c,0,0,R*1.5,outer,.66);glow(c,0,0,R*.89,mid,.48);
 for(let k=0;k<110;k++){
  const rr=R*(.46+rand()*.88);
  oval(c,0,0,rr,.38+rand()*.47,(rand()-.5)*1.9,outer+'37',.5+rand(),k,k+rand()*3)
 }
 for(let k=0;k<17500;k++){
  const q=rand(),angle=k%3*TAU/3+q*5+rand()**1.6*1.4;
  const r=R*(.42+q*.78+(rand()-.5)*.20),x=cos(angle)*r,y=sin(angle)*r*.76;
  c.globalAlpha=(1-q)*.52;c.fillStyle=k%2?outer:mid;
  const size=rand()**2*2+.36;c.fillRect(x,y,size,size)
 }
 c.globalAlpha=1;
 const a=R*.477;
 for(let i=0;i<5;i++)oval(c,0,0,a,1,0,[outer+'12',mid+'1b',mid+'42',hot+'77','#ffffff'][i],[.48,.23,.1,.038,.009][i]*R);
 c.globalCompositeOperation='source-over';
 const well=c.createRadialGradient(0,0,0,0,0,a);
 well.addColorStop(0,'#100e2b');well.addColorStop(.74,'#030513');well.addColorStop(.9,'#0b0c1e');well.addColorStop(1,mid+'ca');
 c.fillStyle=well;c.beginPath();c.arc(0,0,a-.9,0,TAU);c.fill();
 c.globalCompositeOperation='lighter';
 for(let i=0;i<2100;i++){
  const r=a*rand()**.55,t=rand()*TAU;
  c.fillStyle=i%3?mid+'95':'#ecf4ff';c.globalAlpha=rand()*.85;
  c.fillRect(cos(t)*r,sin(t)*r,.5+rand()*1.3,1.4)
 }
 c.globalAlpha=1;
 for(let i=0;i<78;i++){
  const r=a*(.97+(rand()-.28)*.22),v=rand()*TAU;
  oval(c,0,0,r,1,0,i%2?hot+'58':mid+'8a',rand()*1.8,v,v+.9*rand())
 }
 function project(r,t){
  const x=r*cos(t),s=sin(t),bend=exp(-((x*x)/.184));
  return [R*x,R*(s*.185*r+(s<0?-bend*.37:bend*.102))]
 }
 for(let i=0;i<620;i++){
  const k=rand(),r=.51+k*.96,begin=rand()*TAU,length=rand()*(i<55?4.6:1.7);
  const col=k<.32?hot:k<.64?mid:outer;
  c.globalAlpha=pow(1-k,.95)*(.08+.47*rand());c.lineWidth=i<45?12:rand()*2+.28;
  c.strokeStyle=col;c.beginPath();
  for(let m=0;m<=40;m++){const p=project(r,begin+length*m/40);if(!m)c.moveTo(...p);else c.lineTo(...p)}
  c.stroke()
 }
 for(let i=0;i<12300;i++){
  const r=rand(),t=rand()*TAU,[x,y]=project(.52+1.02*r,t),sz=.42+rand()**4*2.11;
  c.globalAlpha=(1-r)*rand();c.fillStyle=i%4?hot:'#fff';
  c.fillRect(x,y+(rand()-.5)*R*.18*rand(),sz,sz)
 }
 c.globalAlpha=1;
 glow(c,-R*.54,0,74,hot,.73);glow(c,R*.54,0,74,hot,.7);
 return c.canvas
}
function frame(canvas){
 const c=canvas.getContext('2d'),w=canvas.clientWidth,h=canvas.clientHeight;
 if(!w||!h)return null;
 const k=min(2,window.devicePixelRatio||1);
 if(canvas.width!==Math.round(w*k)||canvas.height!==Math.round(h*k)){
  canvas.width=Math.round(w*k);canvas.height=Math.round(h*k)
 }
 c.setTransform(k,0,0,k,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;
 return {w,h,c}
}
class DreamView{
 constructor(canvas){this.canvas=canvas}
 draw(data,state,clock,flash){
  const ctx=frame(this.canvas);if(!ctx)return;
  const {w,h,c}=ctx;
  if(!this.rings)this.rings=[portal(0),portal(1)];
  if(w!==this.w||h!==this.h){
   this.bg=sky(w,h);this.w=w;this.h=h
  }
  c.drawImage(this.bg,0,0,w,h);
  const t=state.t,y=h*.453,R=min(w*.177,h*.327),span=w*.46,rand=random(139);
  const sides=['A','B'],colors=[blue,rose];
  c.globalCompositeOperation='lighter';
  for(let i=0;i<120;i++){
   const x=rand()*w,v=rand()*h,s=1+sin(i+clock*1.4);
   c.globalAlpha=.35*s;c.fillStyle='#f2eeff';c.fillRect(x,v,1.65,1.65)
  }
  c.globalAlpha=1;
  if(state.rules.echo){
   const g=c.createLinearGradient(.27*w,0,.73*w,0);
   g.addColorStop(0,blue);g.addColorStop(.5,'#c596ff');g.addColorStop(1,rose);
   c.strokeStyle=g;
   for(let i=0;i<62;i++){
    const d=(i/61-.5)*R,dy=sin(i*.14+clock*.5)*R*.12;
    c.globalAlpha=.055+rand()*.18;c.lineWidth=.35+rand()*.72;
    c.beginPath();c.moveTo(.27*w,y);
    c.bezierCurveTo(w*.41,y+dy+d*1.43,w*.59,y+dy-d*1.43,.73*w,y);c.stroke()
   }
   for(let i=0;i<220;i++){
    const p=(rand()+clock*.12)%1;
    const v=(rand()-.5)*R*sin(TAU*p)*.43+sin(clock*.9+2.6*p)*R*.08;
    c.globalAlpha=.24+rand()*.76;c.fillStyle=i%4?'#f4dfff':'#fff';c.fillRect(.27*w+p*span,y+v,rand()*2.4,.94)
   }
   c.globalAlpha=1;
   // Show each echo in transit during its five-beat journey.
   for(const e of state.events){
    if(t<e.t||(e.kind==='look'&&!state.rules.look))continue;
    const u=(t-e.t)/5,d=Math.floor(u),p=(e.side==='A'?d%2===0:d%2!==0)?u-d:1-u+d;
    const power=(e.kind==='look'?.72:1)*.8**d;
    star(c,.27*w+span*p,y+R*.12*sin(p*TAU),R*.14*power,colors[e.side==='A'?0:1])
   }
  }
  for(let i=0;i<2;i++){
   const value=(i?data.b:data.a)[t],level=1-exp(-value/52),col=colors[i];
   const r=R*(.88+.29*level),angle=i?.29:-.29;
   c.save();c.translate(w*(i?.73:.27),y);
   c.globalCompositeOperation='source-over';c.globalAlpha=min(1,.16+sqrt(value/16));
   const sz=r*10/3;c.drawImage(this.rings[i],-sz*.5,-sz*.5,sz,sz);
   c.globalCompositeOperation='lighter';
   glow(c,0,0,r*.82,col,.66*level);
   c.save();c.rotate(angle);
   for(let j=0;j<210;j++){
    const radial=.49+rand()*.85,q=rand()*TAU+clock*.41*(i?-1:1)/radial**1.5;
    const x=radial*cos(q),v=sin(q)*radial*.19;
    if(x*x+v*v<.24)continue;
    const z=rand();
    if(z>.978)star(c,x*r,v*r,r*.032,col);
    else {c.fillStyle=z>.65?'#ffffff':col;c.fillRect(x*r,v*r,.5+z*1.45,.86)}
   }
   for(let j=0;j<10;j++){
    const a=j*2.4+clock*(.23+j*.04)*(i?-1:1);
    oval(c,0,0,r*(.48+.013*j),1,0,col+'77',.78,a,a+.6)
   }
   c.restore();
   for(const f of data.causes[t]){
    if(f.side!==sides[i])continue;
    const id=f.source.id;
    if(f.type==='look'||f.type==='ghost'||(f.type==='custom'&&state.custom.what==='star')){
     const a=id*2.4+clock*.14+(f.type==='custom'?1:0),radius=r*(.68+.28*abs(sin(id*78)));
     const x=cos(a)*radius,v=sin(a)*radius*.77;
     if(f.type==='ghost'){
      oval(c,x,v,max(3,r*.046),1,0,'#b9a3ff',1.5);glow(c,x,v,r*.18,'#cbb4ff',.48)
     }else star(c,x,v,r*.114,'#ffd982')
    }else if(f.value>1){
     const reverse=f.type==='future',tint=reverse?'#e7b5ff':col;
     const wave=(f.age+1)/12;
     oval(c,0,0,r*(reverse?1.2-wave:.52+wave),1,0,tint+'69',.9);
     star(c,0,0,r*min(.29,f.value/114),tint)
    }
   }
   if(flash?.side===sides[i]){
    const v=flash.age;
    c.globalAlpha=1-v;oval(c,0,0,r*(.19+v*1.22),1,0,'#fff',1.3);glow(c,0,0,r*.81,col,.7)
   }
   c.restore()
  }
  c.globalCompositeOperation='source-over';
  const shade=c.createLinearGradient(0,0,0,h);
  for(const [p,v] of [[0,'e6'],[.21,'00'],[.63,'00'],[.8,'87'],[1,'ee']])shade.addColorStop(p,'#050815'+v);
  c.fillStyle=shade;c.fillRect(0,0,w,h)
 }
}
function xAxis(w){return {L:28,W:w-42}}
function beatAt(canvas,clientX){
 const {L,W}=xAxis(canvas.clientWidth);
 return max(0,min(63,Math.round((clientX-canvas.getBoundingClientRect().left-L)/W*63)))
}
function timeline(canvas,data,state){
 const ctx=frame(canvas);if(!ctx)return;
 const {w,h,c}=ctx,{L,W}=xAxis(w),B=h-22,T=12,H=B-T,t=state.t;
 const peak=Math.ceil(max(30,...data.a,...data.b,...data.baseA,...data.baseB)/30)*30;
 const x=i=>L+i*W/63,y=v=>B-H*v/peak;
 c.clearRect(0,0,w,h);c.font='11px Consolas,monospace';c.textBaseline='middle';
 function line(a,b,u,v,col,l=1){
  c.beginPath();c.moveTo(a,b);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=l;c.stroke()
 }
 c.fillStyle='#95a5bd';c.textAlign='right';
 const n=H<76?1:3;
 for(let j=0;j<=n;j++){
  const v=j*peak/n;
  c.setLineDash([3,4]);line(L,y(v),L+W,y(v),'#354156');c.fillText(String(v),L-6,y(v))
 }
 c.setLineDash([]);c.textAlign='center';
 for(const i of (w<480?[0,16,32,48,63]:[0,8,16,24,32,40,48,56,63]))c.fillText(String(i),x(i),h-7);
 for(const [j,arr] of [data.a,data.b,data.baseA,data.baseB].entries()){
  const col=j%2?rose:blue,reference=j>1;
  c.beginPath();arr.forEach((v,i)=>i?c.lineTo(x(i),y(v)):c.moveTo(x(i),y(v)));
  c.setLineDash(reference?[4,4]:[]);c.strokeStyle=reference?col+'8a':col;c.lineWidth=reference?1.2:1.85;c.stroke();
  if(!reference){
   const g=c.createLinearGradient(0,T,0,B);g.addColorStop(0,col+'40');g.addColorStop(1,col+'03');
   c.lineTo(x(63),B);c.lineTo(L,B);c.closePath();c.fillStyle=g;c.fill()
  }
 }
 c.setLineDash([]);
 for(const e of state.events){
  const col=e.side==='A'?blue:rose,u=x(e.t);
  line(u,T,u,B,col+'38');
  if(e.kind==='look')oval(c,u,5,3,1,0,col,1.4);
  else {c.fillStyle=col;c.beginPath();c.moveTo(u-4,2);c.lineTo(u+4,2);c.lineTo(u,9);c.fill()}
 }
 const X=x(t);
 c.fillStyle='#080b181f';c.fillRect(X,T,L+W-X,H);line(X,0,X,B,'#f3eeffcc',1.35);
 for(const [arr,col] of [[data.a,blue],[data.b,rose]]){
  const Y=y(arr[t]);c.fillStyle=col;oval(c,X,Y,3.85,1,0,'#080b14',2);c.fill()
 }
 canvas.setAttribute('aria-valuenow',t)
}
globalThis.ParadoxView={DreamView,timeline,beatAt};

})();
