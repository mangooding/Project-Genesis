(() => {
'use strict';
const {cos,sin,sqrt,PI,max,min,exp,abs}=Math,T=PI*2;
const blue='#62dcff',cold='#a191ff',gold='#ffc266',pink='#ff7596';
function rng(seed=7){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function layer(w,h){const c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);return c.getContext('2d')}
function path(c,pts,col,weight=1,fill=false){
 c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
 if(fill){c.closePath();c.fillStyle=col;c.fill()}else{c.strokeStyle=col;c.lineWidth=weight;c.stroke()}
}
function line(c,a,b,col,width){path(c,[a,b],col,width)}
function orb(c,x,y,r,fill){c.beginPath();c.arc(x,y,r,0,T);c.fillStyle=fill;c.fill()}
function ring(c,x,y,r,color,width=1,b=1,rot=0,s=0,e=T){
 c.beginPath();c.ellipse(x,y,r,r*b,rot,s,e);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function mist(c,x,y,r,color,p=.5){
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=p;
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(.25,color+'78');g.addColorStop(.6,color+'20');g.addColorStop(1,color+'00');
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
}
function text(c,x,y,s,color='#a7bfd6',size=12,align='center',bold=false){
 c.save();c.font=(bold?'600 ':'')+size+'px "Segoe UI","Microsoft YaHei",sans-serif';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
 c.shadowColor='#020610';c.shadowBlur=4;c.fillText(s,x,y);c.restore()
}
function bead(c,x,y,r,col){
 mist(c,x,y,r*3,col,.68);
 const g=c.createRadialGradient(x-r*.32,y-r*.4,.01,x,y,r);
 g.addColorStop(0,'#ffffff');g.addColorStop(.27,col);g.addColorStop(.71,col+'b0');g.addColorStop(.89,'#141833');g.addColorStop(1,col);
 orb(c,x,y,r,g);ring(c,x,y,r,col,.8)
}
function grid(w,h){
 const c=layer(w*1.5,h*1.5);c.scale(1.5,1.5);
 c.fillStyle='#050914';c.fillRect(0,0,w,h);mist(c,w*.47,h*.49,h*.9,'#21487a',.37);
 mist(c,w*.77,h*.4,h*.62,'#34266c',.27);
 const r=rng();
 for(let i=0;i<1200;i++){c.fillStyle=`rgba(168,202,255,${r()**3*.56})`;const sz=r()*.92+.15;c.fillRect(w*r(),h*r(),sz,sz)}
 c.lineWidth=.65;
 for(let i=-15;i<=15;i++){
  line(c,[w*(.5+i*.027),h*.26],[w*(.5+i*.097),h],'#5072aa1e');
  const y=h*(.26+Math.pow(abs(i)/15,1.8)*.74);if(i>=0)line(c,[0,y],[w,y],'#6384b914');
 }
 return c.canvas
}
class Scene {
 constructor(canvas){this.el=canvas;this.ctx=canvas.getContext('2d')}
 begin(){
  const e=this.el,w=e.clientWidth,h=e.clientHeight;if(!w||!h)return false;
  const scale=min(2,window.devicePixelRatio||1);
  if(w!==this.w||h!==this.h||scale!==this.ratio){
   e.width=w*scale;e.height=h*scale;this.w=w;this.h=h;this.ratio=scale;
   this.bg=grid(w,h);this.key=null
  }
  const c=this.ctx;c.setTransform(scale,0,0,scale,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.drawImage(this.bg,0,0,w,h);
  return true;
 }
}
class WaveView extends Scene{
 field(cfg,pdf){
  // Display coordinates exaggerate both slit size and wave spacing.
  const w=720,h=484,c=layer(w,h),im=c.createImageData(w,h),d=im.data;
  const one=cfg.slits==='single',v=one?0:cfg.visibility;
  const n=1000*1.22643/Math.sqrt(cfg.energy)/cfg.spacing;
  const peak=max(...pdf);
  for(let i=0;i<w;i++){
   const t=i/w,m=1/(.12+.88*t),fade=Math.sqrt(1-t*.3),far=t*t;
   for(let j=0;j<h;j++){
    const y=j/h-.5,sy=.116*(1-t),z=(y-sy)*m,k=(y+sy)*m;
    const ca=exp(-z*z*6),cb=one?0:exp(-k*k*6);
    const phase=T*12*y/n/(.5+.5*t)+cfg.phase;
    const strength=(ca*ca+cb*cb+2*ca*cb*v*cos(phase))*.25;
    // Blend the schematic near field into the actual normalized detector profile.
    const intensity=pdf[Math.floor(j/h*pdf.length)]/peak;
    const s=sqrt(strength*(1-far)+intensity*far)*fade*max(0,min(1,(.5-abs(y))*12));
    const p=(j*w+i)*4;d[p]=89+67*t;d[p+1]=201-66*t;d[p+2]=255;d[p+3]=s*155;
   }
  }
  c.putImageData(im,0,0);this.light=c.canvas;
  this.screen=layer(280,870);this.hitCount=0;
 }
 draw({cfg,pdf,hits,time,wave,flash}){
  if(!this.begin())return;
  const {w,h,ctx:c}=this,tiny=w<520,sy=h*(tiny?.48:.485),x0=w*.29,x1=w*.805,dh=h*(tiny?.54:.66),screenW=w*.132;
  const key=JSON.stringify(cfg);
  if(key!==this.key||hits.length<this.hitCount||this.bank!==hits){this.field(cfg,pdf);this.bank=hits;this.key=key}
  const slit=dh*.116,open=dh*(.018+.00035*cfg.width);
  const p=(u,v)=>[x0+(x1-x0)*u-v*w*.056,sy+v*dh];
  const start=w*.119;
  // Wedge of incoming electron probability amplitude.
  c.save();c.globalCompositeOperation='lighter';
  const beam=c.createLinearGradient(start,0,x0,0);beam.addColorStop(0,'#4dd4ff88');beam.addColorStop(1,'#3676ff0c');
  path(c,[[start,sy],p(0,-.32),p(0,.32)],beam,1,true);
  if(wave){
   c.save();c.translate(x0+w*.028,sy-dh/2);c.transform(1,0,-.056*w/dh,1,0,0);
   c.drawImage(this.light,0,0,x1-x0,dh);c.restore();
   for(let a=(time*.32)% .16;a<1;a+=.16){
    const x=start+(x0-start)*a;
    ring(c,start,sy,x-start+.5,'#63dbffa3',1.15,1,0,-.49,.49);
   }
   const speed=.088*Math.sqrt(cfg.energy/100),period=max(.054,min(.148,.106*Math.sqrt(100/cfg.energy)));
   for(const sign of cfg.slits==='both'?[-1,1]:[1]){
    const gap=sign*.116;
    for(let f=(time*speed+(sign<0?cfg.phase/T*period:0))%period;f<=1.34;f+=period){
     c.beginPath();let pen=false;
     for(let j=-44;j<=44;j++){
      const a=j/44*1.13,u=f*cos(a),v=gap+f*sin(a)*.84;
      if(u>1||abs(v)>.49){pen=false;continue}
      const [xx,yy]=p(u,v);
      if(pen)c.lineTo(xx,yy);else c.moveTo(xx,yy);pen=true
     }
     const g=c.createLinearGradient(0,sy-dh*.5,0,sy+dh*.5);
     const col=sign<0?'#4adfff':cfg.visibility<.1&&cfg.slits==='both'?'#ffb477':'#b497ff';
     g.addColorStop(0,col+'00');g.addColorStop(.5+gap,col+(f<.33?'c9':'7d'));g.addColorStop(1,col+'00');
     c.strokeStyle=g;c.lineWidth=f<.3?1.45:1;c.stroke();
    }
   }
  }
  // Fine particles indicate the amplitude field, not measured paths.
  const r=rng(34);
  for(let i=0;i<740;i++){
   const u=(r()+time*.035)%1, v=(r()+r()+r()-1.5)*.256*u+((i%2&&cfg.slits==='both')?-.116:.116)*(1-u);
   const [x,y]=p(u,v);
   c.fillStyle=i%3?'#a5e6ff99':'#c3b4ffb3';c.fillRect(x,y,r()*1.48+.3,.84)
  }
  c.restore();
  // Machined source barrel.
  const rr=min(w*.04,h*.074);
  for(let i=0;i<5;i++){
   const a=w*(.014+.0206*i),len=.025*w,rad=rr*[.84,1,.82,.72,.51][i];
   const g=c.createLinearGradient(a,sy-rad,a,sy+rad);['#141b32','#8294ae','#344569','#071321','#485d81'].forEach((z,j)=>g.addColorStop(j/4,z));
   c.fillStyle=g;c.fillRect(a,sy-rad,len,2*rad);
   c.beginPath();c.ellipse(a+len,sy,rad*.25,rad,0,0,T);c.fillStyle='#0b1729';c.fill();c.strokeStyle=i===4?blue:'#8295b1';c.lineWidth=1.1;c.stroke();
  }
  mist(c,start,sy,rr*1.82,blue,.85);orb(c,start,sy,3.8,'#cbffff');
  c.save();c.translate(x0,sy);c.transform(1,0,-w*.056/dh,1,0,0);
  const barrier=w*.019;
  function wall(a,b){
   const g=c.createLinearGradient(-barrier,0,barrier*.42,0);
   g.addColorStop(0,'#334466');g.addColorStop(.7,'#62738c');g.addColorStop(1,'#9aa9be');
   c.fillStyle=g;c.fillRect(-barrier,a,barrier,b-a);
   path(c,[[0,a],[barrier*.76,a+barrier*.3],[barrier*.76,b+barrier*.3],[0,b]],'#1c2a45',1,true);
   line(c,[0,a],[0,b],'#7299c9',1);line(c,[-barrier,a],[0,a],'#b6c3ce',1.2);
   for(let y=a+6;y<b;y+=6)line(c,[-barrier*.88,y],[-barrier*.47,y],'#121929aa',.8);
  }
  if(cfg.slits==='both'){wall(-dh*.49,-slit-open);wall(-slit+open,slit-open)}
  else wall(-dh*.49,slit-open);
  wall(slit+open,dh*.49);
  for(const f of cfg.slits==='both'?[-1,1]:[1]){
   mist(c,0,f*slit,rr*1.2,blue,.75);
   const shade=cfg.slits==='both'&&cfg.visibility<1?(f===1?gold:blue):blue;
   line(c,[0,f*slit-open],[0,f*slit+open],shade,2.8);
   if(cfg.slits==='both'&&cfg.visibility<1){
    ring(c,0,f*slit,open*1.76,shade,1.65,1.2);
    text(c,barrier*1.8,f*slit,f===1?'B':'A',shade,11);
   }
  }
  c.restore();
  // A single persistent point per detected electron on the oblique sensor.
  const sc=this.screen;
  for(let i=this.hitCount;i<hits.length;i++){
   const z=hits[i],x=z.y*280,y=z.x*870;
   sc.fillStyle='#5598ff57';sc.fillRect(x-3,y-3,6,6);
   sc.fillStyle=i%6?'#d9f7ffec':'#91d5ff';sc.fillRect(x-1.6,y-1.6,3.2,3.2)
  }
  this.hitCount=hits.length;
  c.save();c.translate(...p(1,-.5));c.transform(1,.081*h/screenW,-w*.056/dh,1,0,0);
  c.fillStyle='#0a1729f2';c.fillRect(0,0,screenW,dh);
  for(let i=0;i<8;i++)line(c,[screenW*i/8,0],[screenW*i/8,dh],'#7ccaff18',.7);
  for(let j=0;j<=12;j++){
   const y=dh*j/12;line(c,[0,y],[screenW,y],'#9defff23',.8);line(c,[screenW+2,y],[screenW+6,y],'#aabddbba',1)
  }
  c.globalCompositeOperation='lighter';c.imageSmoothingQuality='high';c.drawImage(sc.canvas,0,0,screenW,dh);
  if(hits.length&&flash>.01){
   const z=hits.at(-1);mist(c,z.y*screenW,z.x*dh,17,gold,flash);orb(c,z.y*screenW,z.x*dh,2+flash,gold)
  }
  c.strokeStyle='#76c8ffad';c.strokeRect(0,0,screenW,dh);
  line(c,[0,0],[0,dh],blue,1.8);line(c,[screenW,0],[screenW,dh],'#81b9d3',1.2);c.restore();
  if(!tiny){
   text(c,w*.075,sy+rr+22,'电子源',blue);
   text(c,x0-w*.061,sy+.412*dh,cfg.slits==='both'?'双缝板':'单缝板','#a7bfd6',12,'right');
   text(c,x1+screenW*.6,sy+dh*.5+h*.108,'探测屏',blue);
   if(wave)text(c,w*.53,h*.126,'概率波示意','#93aed2',11);
  }
 }
}
globalThis.WaveView=WaveView;
class ProtonView extends Scene{
 constructor(el){
  super(el);const r=rng(7309);
  this.cloud=Array.from({length:4900},()=>[r()*T,Math.acos(2*r()-1),.35+.65*r()**.46,r()]);
  this.sea=Array.from({length:16},(_,i)=>[T*i/16+.1*r(),.59+.35*r(),r()*T]);
 }
 draw(frame){
  if(!this.begin())return;
  if(frame.inside)this.core(frame);else this.eventView(frame)
 }
 core({time:t,layer:mode}){
  const {w,h,ctx:c}=this,small=w<540,R=min(h*.338,w*.326),x=w/2,y=h*.475;
  c.save();c.translate(x,y);
  c.setLineDash([3,7]);ring(c,0,0,R*1.11,'#80bcff46');c.setLineDash([]);
  for(let j=0;j<100;j++){
   const a=T*j/100,r=R*1.14;line(c,[r*cos(a),r*sin(a)],[(r+(j%5?2:6))*cos(a),(r+(j%5?2:6))*sin(a)],j%5?'#739adc52':'#9ad2ff99',.9)
  }
  mist(c,0,0,R*1.55,cold,.48);mist(c,-R*.47,-R*.38,R*.86,'#237cff',.43);
  // A volume of particles and flux textures, with no position inference.
  c.globalCompositeOperation='lighter';
  for(const [az,beta,m,s] of this.cloud){
   const a=az+t*.077, v=sin(beta),f=1+.042*sin(beta*7-2*a+t*.41),b=beta+.09*sin(3*a+t*.31);
   const u=sin(b)*cos(a),d=sin(b)*sin(a),k=R*m*f*(1+d*.086),yy=cos(b)*k;
   c.globalAlpha=(.13+.75*s**3)*(.57+.28*d+.2*m);
   c.fillStyle=yy>R*.3?'#ee8bff':u>0?'#afb5ff':'#60d3ff';
   const sz=.4+s**4*1.54;c.fillRect(k*u,yy,sz,sz)
  }
  c.globalAlpha=1;
  for(let j=0;j<47;j++){
   const a=T*j/47, pts=[];
   for(let k=0;k<=120;k++){
    const b=k*T/120,rr=R*(.92+.05*sin(4*b+t*.46+a)+.055*cos(7*b-t*.17+3*a)+.027*sin(11*b+t*.35+a*4)),u=rr*cos(b),v=rr*sin(b)*(.38+.61*abs(cos(a*.5)));
    pts.push([u*cos(a)+v*sin(a),v*cos(a)-u*sin(a)])
   }
   path(c,pts,j%2?'#7279ff2b':'#40c4ff22',.8)
  }
  const qs=[[-.435,-.215,blue,'u'],[.382,-.318,gold,'u'],[.079,.415,pink,'d']].map(([u,v,col,label],j)=>[R*(u+.065*sin(j*3+.48*t)),R*(v+.048*cos(j*4+.61*t)),col,label]);
  const opacity=k=>mode==='all'||mode===k?1:.24;
  c.globalAlpha=opacity('gluon');
  for(let i=0;i<3;i++){
   const [xa,ya,col]=qs[i],[xb,yb,col2]=qs[(i+1)%3];
   const g=c.createLinearGradient(xa,ya,xb,yb);g.addColorStop(0,col);g.addColorStop(.52,'#c8acff');g.addColorStop(1,col2);
   for(let strand=0;strand<21;strand++){
    const pts=[],a=strand*3.89;
    for(let j=0;j<=95;j++){
     const u=j/95,v=sin(u*PI),z=a+t*(strand%2?1:-1)*.73+i+T*u*2;
     const m=R*v*(.044+.11*strand/20),twist=7*u*T+t*1.4+strand*.55;
     const x=xa*(1-u)+u*xb+m*(sin(z)+.63*cos(twist)),y=ya*(1-u)+u*yb+m*(cos(z*.82)+.63*sin(twist));
     pts.push([x,y])
    }
    c.globalAlpha=opacity('gluon')*(strand<3?.63:.28);
    path(c,pts,g,strand<3?1.45:.86)
   }
  }
  c.globalAlpha=opacity('sea');
  for(const [a,d,f] of this.sea){
   const b=a+.17*cos(t*.35+f),u=cos(b)*R*d,v=sin(b)*R*d,k=R*.055;
   mist(c,u,v,R*.119,blue,.8);
   const [dx,dy]=[cos(f+t*.72)*k,sin(f+t*.72)*k];
   line(c,[u+dx,v+dy],[u-dx,v-dy],'#afcfff82');
   orb(c,u+dx,v+dy,R*.018,blue);ring(c,u-dx,v-dy,R*.021,pink,1.3)
  }
  c.globalCompositeOperation='source-over';c.globalAlpha=opacity('valence');
  for(const [u,v,col,label] of qs){
   mist(c,u,v,R*.45,col,.7);bead(c,u,v,R*.151,col);
   text(c,u,v,label,'white',max(15,R*.175),'center',true)
  }
  c.globalAlpha=1;
  if(!small){
   const labels=[[-1,-.41,'价夸克  u / d',blue,'valence',qs[0][0]-R*.18,qs[0][1]], [1,-.26,'胶子场  g',cold,'gluon',R*.34,R*.07], [1,.52,'海夸克对  q q̄',pink,'sea',R*.62,R*.41]];
   for(const [sign,pos,name,col,kind,tx,ty] of labels){
    const a=sign*R*1.18,b=pos*R,l=sign*min(R*1.4,w*.5-94);if(abs(l)<R*.82)continue;
    c.globalAlpha=opacity(kind);
    path(c,[[tx,ty],[a,b],[l,b]],col+'97',.95);orb(c,tx,ty,2,col);
    text(c,l+sign*7,b,name,col,12,sign===1?'left':'right')
   }
  }
  c.restore()
 }
 eventView({time:t,event:e,progress:p,forbidden}){
  const {ctx:c,w,h}=this,r=min(w*.413,h*.415),cx=w*.456,cy=h*.51;
  c.save();c.translate(cx,cy);
  for(let i=1;i<=6;i++)ring(c,0,0,r*i/6,'#7497cd33',.8);
  for(let i=0;i<72;i++){
   const a=i*T/72,s=.88+(i%3)*.032;
   ring(c,0,0,r*s,i%3?'#6088d742':'#879edb76',r*.019,1,0,a+.008,a+.075);
   if(i%6===0)line(c,[0,0],[r*cos(a),r*sin(a)],'#83a0d830',1)
  }
  mist(c,0,0,r*.6,cold,.45);
  const ray=(a,ma,k,col,width)=>{
   if(k<=0)return;
   const zz=ma*k,x=zz*cos(a),y=zz*sin(a);
   c.save();c.globalCompositeOperation='lighter';
   const g=c.createLinearGradient(0,0,x,y);g.addColorStop(0,'#ffefe6');g.addColorStop(.19,col);g.addColorStop(1,col+'9f');
   c.shadowColor=col;c.shadowBlur=9;line(c,[0,0],[x,y],g,width);c.restore();
   mist(c,x,y,15,col,.66);orb(c,x,y,2.2,'#ffffff');
  };
  const incoming=min(1,p/.39),l=w*.395,hx=-(1-incoming)*l;
  line(c,[-l,0],[0,0],'#4476a480');line(c,[-l,0],[hx,0],blue,2);
  for(let i=0;i<9;i++)mist(c,hx-i*6,0,7+i*1.1,blue,.58/(1+i*.6));
  text(c,-l*.82,-17,'e⁻  '+e.E.toFixed(1)+' GeV',blue,w<480?10:13);
  const out=forbidden?0:min(1,max(0,(p-.39)/.44));
  if(!out||e.elastic)bead(c,0,0,r*.078,gold);
  if(out>0){
   const a=-e.theta,xx=cos(a),yy=sin(a);
   const qAngle=Math.atan2(-e.Ep*yy,e.E-e.Ep*xx);
   const length=(a,z)=>min(r*z,(cy-27)/max(.001,-sin(a)),(h*.79-cy)/max(.001,sin(a)),w*.41/max(.001,abs(cos(a))));
   const L=length(a,1.22),qb=length(qAngle,1.14);
   ray(a,L,out,blue,2.5);
   const n=e.elastic?1:16,rand=rng(17);
   for(let i=0;i<n;i++){
    const b=qAngle+(e.elastic?0:(rand()-.5)*1.2);
    ray(b,min(length(b,1.32),qb*(e.elastic?1:.4+rand()*.93)),out,i%2?pink:gold,e.elastic?2.5:1)
   }
   c.setLineDash([3,5]);line(c,[0,0],[w*.47,0],'#a5bad967');c.setLineDash([]);
   ring(c,0,0,r*.45,blue,1.1,1,0,a,0);
   if(out>.62){
    text(c,L*xx,L*yy-14,`e′  ${e.Ep.toFixed(2)} GeV`,blue,w<540?10:13);
    text(c,r*.62*cos(a/2),r*.62*sin(a/2)+8,(e.theta*180/PI).toFixed(1)+'°','#aacdee',11);
    text(c,qb*cos(qAngle),qb*sin(qAngle)+18,e.elastic?'p′ · 反冲质子':'X · 强子末态',gold,w<540?10:13);
   }
   const burst=exp(-((out-.15)**2)*18);
   mist(c,0,0,r*(.35+.37*burst),gold,.5+burst);mist(c,0,0,r*.23,blue,.72+burst)
  }
  if(forbidden)text(c,0,r*.34,'低于强子产生阈值',gold,13);
  c.restore()
 }
}
globalThis.ProtonView=ProtonView;

})();
