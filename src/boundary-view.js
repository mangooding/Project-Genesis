(function(){
 'use strict';
 const tau=Math.PI*2,layers=['sense','memory','will'],labels=['感知','记忆','意志'];
 const colors=['#69e3e9','#d7a5ff','#ffc279'],early='#7de4f8',late='#ffb77d';
 const fmt=(v,d=3)=>v===0?'0':(v>0?'+':'−')+(Math.abs(v)<.5*10**-d?Math.abs(v).toExponential(1):Math.abs(v).toFixed(d));
 function fit(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio||1);
  if(!w||!h)return;
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
  }
  const c=canvas.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
  return {c,w,h,d}
 }
 function text(c,s,x,y,ink,size,mono=false){
  c.fillStyle=ink;c.textBaseline='middle';c.textAlign='center';
  c.font=`${mono?600:500} ${size}px ${mono?'Consolas,monospace':'"Microsoft YaHei",sans-serif'}`;
  c.fillText(s,x,y)
 }
 function dot(c,x,y,r,ink){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=ink;c.fill()
 }
 function halo(c,x,y,r,ink){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,ink);g.addColorStop(1,ink.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function sky(w,h,d){
  const bg=document.createElement('canvas');bg.width=Math.round(w*d);bg.height=Math.round(h*d);
  const c=bg.getContext('2d');c.scale(d,d);c.fillStyle='#060a16';c.fillRect(0,0,w,h);
  halo(c,.13*w,.51*h,.47*w,'#173c6853');halo(c,w*.88,h*.53,.44*w,'#50206953');
  let n=1522;const rand=()=>{n=n*16807%2147483647;return n/2147483647};
  for(let i=0;i<Math.min(2800,w*h/290);i++){
   c.globalAlpha=.12+rand()*.62;dot(c,w*rand(),h*rand(),.17+rand()**5*1.04,'#dfecff')
  }
  return bg
 }
 function world(c,x,y,r,state,side,time){
  const hue=side?'#c590ff':'#69dfff',sign=side?-1:1;
  c.save();c.translate(x,y);c.scale(sign,1);
  halo(c,0,0,1.6*r,hue+'44');
  const {sense,memory,will}=state;
  const amp=Math.tanh(Math.abs(memory));
  const pulse=1+.035*Math.sin(time*5)*amp;
  c.scale(pulse,pulse);
  const g=c.createRadialGradient(-r*.2,-r*.33,r*.04,0,0,r);
  g.addColorStop(0,hue+'51');g.addColorStop(.62,'#0c1128da');g.addColorStop(.9,hue+'46');g.addColorStop(1,hue+'08');
  dot(c,0,0,r,g);
  c.globalCompositeOperation='lighter';
  // A set of projected meridians changes its twist with the signed memory.
  for(let i=0;i<42;i++){
   const phi=i*tau/42+time*.28+memory*.52;
   c.beginPath();
   for(let j=0;j<=56;j++){
    const a=Math.PI*j/56,lat=Math.cos(a),b=phi+lat*(1.5+.72*Math.tanh(memory))+.17*Math.sin(a*7+phi*3+time*.4);
    const radial=r*Math.sin(a)*(.9+.07*Math.sin(phi*4+a*3));
    const px=radial*Math.cos(b),py=lat*r*.94+radial*Math.sin(b)*.2;
    c.lineTo(.98*px+.18*py,.98*py-.18*px)
   }
   c.lineWidth=i%6===0?1.2:.65;c.strokeStyle=hue+(i%6===0?'71':'2b');c.stroke()
  }
  for(let i=0;i<105;i++){
   const a=tau*i/105,rad=r*(1.03+.09*Math.sin(19*a+time));
   dot(c,Math.cos(a)*rad,Math.sin(a)*rad,.48+(i%4)*.21,hue+'7d')
  }
  for(let i=0;i<3;i++){
   const v=state[layers[i]],mag=Math.tanh(Math.abs(v));
   c.beginPath();c.ellipse(0,0,r*(.52+i*.22),r*(.22+.1*mag),i*1.01-.9+time*.09,0,tau);
   c.strokeStyle=colors[i]+(v?'8c':'32');c.lineWidth=1+mag*1.6;c.stroke()
  }
  halo(c,0,0,r*(.45+amp*.54),hue+'96');
  halo(c,0,0,r*.31,will<0?'#ff9eb5b3':'#ffe0b088');
  dot(c,0,0,r*(.059+.085*Math.tanh(Math.abs(will))),will<0?'#ff8db5':'#efe5ff');
  if(sense){
   c.scale(1,.11);halo(c,0,0,r*.95,sense>0?'#bcfffaed':'#ff8da8ed')
  }
  c.restore()
 }
 function scene(canvas){
  let bg;
  return (options,states,t,time=0)=>{
   const f=fit(canvas);if(!f)return;
   const {c,w,h,d}=f,mid=w/2,narrow=w<550,tiny=w<365;
   if(!bg||bg.width!==canvas.width||bg.height!==canvas.height)bg=sky(w,h,d);
   c.drawImage(bg,0,0,w,h);
   const cy=h*.48,dy=Math.min((h-160)*.315,Math.max(58,w*.16));
   const r=Math.max(12,Math.min(w*(narrow?.10:.117),(h-164)*.31));
   const left=w*(narrow?.148:.167),right=w-left;
   const gate=narrow?(tiny?24:28):42,open=t>0&&t<=options.cut;
   const live=options.share.map(v=>open?v:0);
   const span=dy*1.44;
   // The central membrane spreads apart at each open layer.
   c.save();c.globalCompositeOperation='lighter';
   for(const side of [-1,1])for(let i=0;i<14;i++){
    c.beginPath();
    for(let n=0;n<=100;n++){
     const z=n/50-1,drift=Math.sin(z*7+time+i*.28);
     const gap=live.reduce((a,value,index)=>a+value*Math.exp(-((z*1.44+1-index)**2)*6),0);
     const radius=2+i*.54+gap*(gate*.95+i*.61)+drift*(1+i*.22);
     c.lineTo(mid+side*radius,cy+z*span)
    }
    const g=c.createLinearGradient(0,cy-span,0,cy+span);
    g.addColorStop(0,'#acbfff00');g.addColorStop(.21,'#93cdff29');g.addColorStop(.73,'#d2a3ff29');g.addColorStop(1,'#cda3ff00');
    c.strokeStyle=g;c.lineWidth=1;c.stroke()
   }
   c.restore();
   for(const [i,key] of layers.entries()){
    const y=cy+(i-1)*dy,tone=colors[i],v=live[i];
    for(let j=0;j<2;j++){
     const start=j?right:left,sign=j?-1:1,end=mid-sign*(gate+(v?0:9));
     const strength=Math.tanh(Math.abs(states[j][key]));
     c.save();c.globalCompositeOperation='lighter';
     for(let a=0;a<(v?14:4);a++){
      c.beginPath();
      for(let n=0;n<=50;n++){
       const p=n/50,q=p*p*(3-2*p);
       const wave=Math.sin(tau*p*1.5+a*.73-time*2)*Math.sin(p*Math.PI);
       c.lineTo(start+(end-start)*p,cy+(y-cy)*q+wave*(3+strength*6+v*a*.78))
      }
      c.lineWidth=a?1:1.6;c.strokeStyle=tone+(a?(v?'2c':'19'):(v?'88':'45'));c.stroke()
     }
     if(v){
      const p=(time*.42+.64)%1,q=p*p*(3-2*p);
      const px=start+(end-start)*p,py=cy+(y-cy)*q;
      halo(c,px,py,12,tone+'80');dot(c,px,py,2.2,tone)
     }
     c.restore()
    }
    if(v)halo(c,mid,y,gate*1.7,tone+'35');
    c.beginPath();c.roundRect(mid-gate,y-14,gate*2,28,9);
    c.fillStyle=v?'#2d2244':'#0d1423';c.fill();c.strokeStyle=v?tone:'#3b465e';c.lineWidth=1;c.stroke();
    text(c,labels[i]+(narrow?'':v?' '+Math.round(v*100)+'%':' · 关'),mid,y,v?tone:'#a8b7cf',narrow?11:12);
    if(narrow)text(c,Math.round(v*100)+'%',mid,y+23,v?tone:'#94a2bd',10,true)
   }
   for(let j=0;j<2;j++){
    const x=j?right:left,ink=j?'#dbbaff':'#9ce7ff';
    world(c,x,cy,r,states[j],j,time);
    text(c,(j?'乙':'甲')+(options.actor===j?' · 受刺激':' · 观察'),x,cy+Math.max(r*1.19,dy*.94)+16,ink,tiny?11:narrow?12:14);
    const dx=narrow?Math.max(gate+29,w*.166):Math.max(80,w*.15);
    for(const [i,key] of layers.entries()){
     const px=mid+(j?dx:-dx),py=cy+(i-1)*dy,v=states[j][key];
     const str=fmt(v,narrow?2:3),size=tiny?11:narrow?12:w<680?13:15;
     const halfWidth=Math.max(1.2*size,str.length*.31*size+5);
     c.beginPath();c.roundRect(px-halfWidth,py-size*.74,halfWidth*2,size*1.48,5);
     c.fillStyle='#080d1bf2';c.fill();
     text(c,str,px,py,v?colors[i]:'#adb9cd',size,true)
    }
   }
  }
 }

 function chart(canvas,seek){
  let start,dx;
  function select(e){
   if(!dx)return;
   const x=e.clientX-canvas.getBoundingClientRect().left;
   seek(Math.round((x-start)/dx))
  }
  canvas.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   canvas.setPointerCapture(e.pointerId);select(e)
  };
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))select(e)};
  canvas.onkeydown=e=>{
   const t=Number(canvas.getAttribute('aria-valuenow'));
   const next={ArrowLeft:t-1,ArrowRight:t+1,ArrowUp:t+1,ArrowDown:t-1,Home:0,End:12}[e.key];
   if(next!==undefined){e.preventDefault();seek(next)}
  };
  return (effects,key,t)=>{
   const f=fit(canvas);if(!f)return;
   const {c,w,h}=f,small=w<450;
   start=small?32:43;dx=(w-start-15)/12;
   const x=i=>start+i*dx,rows=[effects.early,effects.late].map(row=>row.map(v=>v[key]));
   const size=Math.max(.01,...rows.flat().map(Math.abs)),mid=(h-19)/2,half=Math.max(1,mid-12);
   const y=v=>mid-half*v/size;
   for(const v of [-size,0,size]){
    c.fillStyle=v?'#98b4d223':'#839dc868';c.fillRect(start,y(v),w-start-10,1);
    text(c,Number(v.toFixed(3)),start*.4,y(v),'#a1b6ce',small?9:11,true)
   }
   for(let i=0;i<=12;i++){
    const active=i===t,ink=i===2?early:i===8?late:'#94aaca';
    c.fillStyle=active?'#e0ebff7a':ink+(i===2||i===8?'42':'14');
    c.fillRect(x(i),4,active?1.5:1,h-25);
    if(active)dot(c,x(i),h-10,9,'#cfdeff');
    text(c,i,x(i),h-10,active?'#10182c':ink,small?10:11,true)
   }
   rows.forEach((row,j)=>{
    const ink=j?late:early,begin=j?7:1;
    c.beginPath();c.moveTo(x(begin),y(row[begin]));
    for(let i=begin+1;i<13;i++)c.lineTo(x(i),y(row[i]));
    c.lineWidth=2;c.strokeStyle=ink;
    if(j)c.setLineDash([5,3]);c.stroke();c.setLineDash([]);
    for(let i=begin+1;i<13;i++){
     if(i===t)halo(c,x(i),y(row[i]),11,ink+'ba');
     dot(c,x(i),y(row[i]),i===t?4:2.25,ink)
    }
   })
  }
 }
 globalThis.BoundaryView={scene,chart,layers,labels,fmt}
})();
