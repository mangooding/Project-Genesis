(() => {
 'use strict';
 const tau=Math.PI*2,gold='#ffd28c',lilac='#c7a6ff',mint='#81f1df';
 const spectrum=['#75dbff','#70faf7','#8dffda','#c1e2ff','#b9afff','#c495ff','#ef9fff','#ff9bbe'];
 const pct=p=>p>0&&p<.0001?'<0.01%':p<1&&p>.9999?'>99.99%':+(100*p).toFixed(2)+'%';
 function surface(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio||1);
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
  }
  const c=canvas.getContext('2d');
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
  return {c,w,h}
 }
 function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
 function dot(c,x,y,r,col){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 function ring(c,x,y,r,col,lw=1){
  c.beginPath();c.arc(x,y,r,0,tau);c.lineWidth=lw;c.strokeStyle=col;c.stroke()
 }
 function starfield(w,h,x,y,r){
  const sky=document.createElement('canvas'),c=sky.getContext('2d');
  sky.width=w;sky.height=h;let seed=12980;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  c.fillStyle='#050916';c.fillRect(0,0,w,h);
  glow(c,.2*w,.4*h,h*.71,'#0a52694c');glow(c,.67*w,.6*h,h*.86,'#46226a77');
  for(let i=0;i<w*h/185;i++){
   const u=random()*w,v=random()*h,a=random()**6;
   if(a>.96)glow(c,u,v,6,'#94c7ff6b');
   dot(c,u,v,.25+a,random()>.8?'#e2c7ff9a':'#b7ccff6c')
  }
  c.save();c.translate(x,y);c.rotate(.37);c.scale(1,1.34);
  for(const n of [1.66,2.5,3.8]){
   ring(c,0,0,n*r,'#bec6ff26',.8);
   for(let i=0;i<440;i++){
    const a=random()*tau,d=n*r+Math.pow(random(),2)*16;
    dot(c,Math.cos(a)*d,Math.sin(a)*d,random()*.9,'#b9adff66')
   }
  }
  c.restore();return sky
 }
 function gate(c,x,y,r,t){
  c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
  glow(c,0,0,2.5*r,'#9871ff73');
  for(let i=0;i<19;i++){
   const a=i/19,rot=a*Math.PI+t*.12;
   c.beginPath();c.ellipse(0,0,r*(1.26+.07*Math.cos(t+a*tau)),r*(.61+.18*Math.sin(3*rot)),rot,0,tau);
   c.strokeStyle=i%3?'#c59bff66':'#9bf6ff95';c.lineWidth=.87;c.stroke()
  }
  for(let j=0;j<140;j++){
   const a=t*(j%2?.29:-.34)+j*2.4,d=r*(1.42+.18*Math.cos(a*5+j));
   dot(c,d*Math.cos(a),d*Math.sin(a),j%5?.69:1.16,'#cfdfffcb')
  }
  c.globalCompositeOperation='source-over';
  ring(c,0,0,r*.79,'#f6f5ff',2);dot(c,0,0,r*.77,'#0b0920');
  glow(c,0,0,r*.78,'#9c88ff92');
  // A fine luminous iris encodes the eight input channels.
  c.rotate(-t*.17);
  for(let k=0;k<8;k++){
   c.rotate(tau/8);c.strokeStyle=spectrum[k];c.lineWidth=1.3;
   c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(r*.12,-r*.46,r*.62,0);c.stroke()
  }
  glow(c,0,0,r*.44,'#dac6ffef');dot(c,0,0,Math.max(2,r*.115),'white');c.restore()
 }
 function strand(c,point,color,on,weight,t,shift){
  c.save();c.globalCompositeOperation='lighter';
  const band=(amount,phase)=>{
   c.beginPath();
   for(let j=0;j<=70;j++){
    const u=j/70,[x,y]=point(u);
    c.lineTo(x,y+amount*Math.sin(u*Math.PI)*Math.sin(u*16-t*2+phase))
   }
  };
  c.strokeStyle=color;
  if(!on){
   c.globalAlpha=.44;c.lineWidth=1.25;c.setLineDash([3,5]);band(0,0);c.stroke();c.restore();return
  }
  band(0,0);
  for(const [width,alpha] of [[10,.045],[4,.13],[1.35,.69]]){
   c.lineWidth=width;c.globalAlpha=alpha*weight;c.stroke()
  }
  c.globalAlpha=.23*weight;c.lineWidth=.84;
  for(let j=0;j<5;j++){band((2+j)*weight,j*1.4+shift);c.stroke()}
  for(let j=0;j<8;j++){
   const u=(t*.23+shift+j/8)%1,[x,y]=point(u);
   c.globalAlpha=.87*weight;dot(c,x,y,1.3,'#fdffff');
   if(j%3===0)glow(c,x,y,7,color+'c8')
  }
  c.restore()
 }
 class Scene{
  constructor(canvas){this.canvas=canvas}
  draw(state,t){
   const {w,h,c}=surface(this.canvas);if(!w||!h)return;
   const {model,cfg,index,selected,labels,result}=state;
   const small=w<540,cx=w*.50,cy=h*.5-2;
   const r=Math.min(w*.087,h*.116),dy=Math.min((h-156)/7,w*.091);
   const left=w*.068,end=w-(small?48:103),pin=(left+cx)/2;
   if(this.bg?.width!==w||this.bg?.height!==h)this.bg=starfield(w,h,cx,cy,r);
   c.drawImage(this.bg,0,0);
   this.targets=[];
   for(let i=0;i<8;i++){
    const off=dy*(i-3.5),col=spectrum[i],on=cfg.open[i],angle=model.angles[i]*Math.PI/180;
    const curve=u=>[left+(cx-left)*u,cy+off*Math.sin(u*Math.PI)**1.56];
    strand(c,curve,on?col:'#596780',on,i===index?1.22:.84,t,(angle/tau%1+1)%1);
    const p=model.outputs[i].p,y=cy+off;
    const focus=result===i||selected===i;
    const signal=p>0,color=signal?(result===i?gold:col):'#7983a9';
    const out=u=>[cx+(end-cx)*u,cy+off*(1-Math.cos(u*Math.PI))*.5];
    strand(c,out,color,signal,.56+.67*Math.sqrt(p),t,i/8);
    if(signal){
     glow(c,end,y,12+13*Math.sqrt(p),color+'d5');dot(c,end,y,3+3*Math.sqrt(p),color);dot(c,end,y,1.9,'white')
    }else ring(c,end,y,4,'#7182a6',1.1);
    if(focus)ring(c,end,y,Math.min(10,dy*.4),gold,1.3);
    c.font=(focus?'bold ':'')+(small?'11':'13')+'px Consolas,monospace';
    c.textBaseline='middle';c.textAlign='left';c.fillStyle=focus?gold:signal?'#e6ecff':'#92a1bc';
    c.fillText(labels[i],end+14,y);
    if(!small){
     c.fillStyle=signal?color:'#75829c';c.textAlign='right';c.font='12px Consolas,monospace';c.fillText(pct(p),w-14,y)
    }
    this.targets.push({x:end,y,i,kind:'result',right:w})
   }
   glow(c,left,cy,r*.98,'#99baff96');ring(c,left,cy,r*.35,'#cffaff83');
   glow(c,left,cy,r*.43,'#affefffa');dot(c,left,cy,Math.max(3,r*.145),'white');
   gate(c,cx,cy,r,t);
   const size=Math.min(12,dy*.38);
   for(let i=0;i<8;i++){
    const y=cy+(i-3.5)*dy,on=cfg.open[i],col=i===index?gold:on?spectrum[i]:'#6c7692';
    if(i===index){glow(c,pin,y,size*2.25,gold+'99');ring(c,pin,y,size+3,gold+'ad')}
    dot(c,pin,y,size,on?'#121934':'#090c16');ring(c,pin,y,size,col,1.25);
    c.textAlign='center';c.fillStyle=col;c.font='bold '+(small?'11':'12')+'px Consolas,monospace';c.fillText(i+1,pin,y+.5);
    if(!on){
     c.beginPath();c.moveTo(pin-size,y+size);c.lineTo(pin+size,y-size);c.strokeStyle='#fd8ca4';c.stroke()
    }
    this.targets.push({x:pin,y,i,kind:'path',right:pin})
   }
  }
  hit(e){
   const rect=this.canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
   const dist=o=>Math.hypot(x-Math.max(o.x,Math.min(o.right,x)),y-o.y);
   return this.targets?.filter(o=>dist(o)<21).sort((a,b)=>dist(a)-dist(b))[0]
  }
 }
 function graph(canvas,{model,ref,selected,labels,hits,total}){
  const {c,w,h}=surface(canvas);if(!w||!h)return;
  const s=w/8,base=h-25,Y=p=>base-p*(base-20);
  const width=Math.min(47,s*.51);
  c.textAlign='center';c.font=(w<400?'10':'12')+'px Consolas,monospace';
  for(let i=0;i<8;i++){
   const x=s*(i+.5),p=model.outputs[i].p,y=Y(p),col=i===selected?gold:spectrum[i];
   if(i===selected){c.fillStyle='#f4b8660c';c.fillRect(x-s*.48,0,s*.96,h)}
   const grad=c.createLinearGradient(0,y-2,0,base+3);
   grad.addColorStop(0,col);grad.addColorStop(1,col+'4a');
   c.fillStyle=grad;c.fillRect(x-width/2,Math.min(base-1.5,y),width,Math.max(1.5,base-y));
   const control=total?hits[i]/total:ref.outputs[i].p;
   c.strokeStyle=total?mint:'#bca9e2';c.setLineDash(total?[]:[3,3]);
   c.strokeRect(x-width*.65,Y(control),width*1.3,Math.max(1,base-Y(control)));c.setLineDash([]);
   c.fillStyle=p===0?'#8c9ab3':col;
   c.fillText(pct(p),x,Math.min(y,Y(control))-6,s-2);
   c.fillStyle=i===selected?gold:'#c3cfe1';c.fillText(labels[i],x,h-6)
  }
  return x=>Math.min(7,Math.max(0,Math.floor(x/s)))
 }
 function polygon(canvas,output){
  const {c,w,h}=surface(canvas);if(!w||!h)return;
  const points=[[0,0]];
  for(const z of output.terms){
   const [x,y]=points.at(-1);points.push([x+z.re,y-z.im])
  }
  const bounds=[0,1].map(k=>[Math.min(...points.map(p=>p[k])),Math.max(...points.map(p=>p[k]))]);
  const [[x0,x1],[y0,y1]]=bounds,scale=(Math.min(w,h)-19)/Math.max(x1-x0,y1-y0,.05);
  c.translate(w/2-scale*(x1+x0)/2,h/2-scale*(y1+y0)/2);
  points.forEach(([x,y],i)=>{
   if(!i)return;
   const [px,py]=points[i-1];if(px===x&&py===y)return;
   c.beginPath();c.moveTo(px*scale,py*scale);c.lineTo(x*scale,y*scale);c.lineWidth=2;c.strokeStyle=spectrum[i-1];c.stroke();
   dot(c,x*scale,y*scale,2.1,'white')
  });
  const [x,y]=points.at(-1);
  c.setLineDash([3,2]);c.beginPath();c.moveTo(0,0);c.lineTo(x*scale,y*scale);c.strokeStyle=gold;c.lineWidth=1.6;c.stroke();
  c.setLineDash([]);ring(c,0,0,4,'white');dot(c,x*scale,y*scale,3.5,gold)
 }
 globalThis.PossibilityView={Scene,graph,polygon,pct};
})();
