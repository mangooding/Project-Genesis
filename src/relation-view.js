(function(){
 'use strict';
 const tau=Math.PI*2, mint='#7de5dc',gold='#ffc283',rose='#ff91b7';
 const label=i=>(i<6?'A':'B')+(i%6);
 function fit(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio||1);
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
  }
  const c=canvas.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
  return {c,w,h}
 }
 function dot(c,x,y,r,col){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 function glow(c,x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function line(c,a,b,col,width=1,dash=[]){
  c.strokeStyle=col;c.lineWidth=width;c.setLineDash(dash);
  c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();c.setLineDash([])
 }
 function initial(){
  const left=[[.225,.50],[.255,.12],[.285,.88],[.072,.29],[.105,.76],[.409,.34]];
  return [...left,...left.map(([x,y])=>[1-x,1-y])]
 }
 function layout(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight,top=64,height=Math.max(1,h-top-79);
  return {w,h,top,height}
 }
 function pick(canvas,positions,e,drag=false){
  const {w,top,height}=layout(canvas),rect=canvas.getBoundingClientRect();
  const x=e.clientX-rect.left,y=e.clientY-rect.top;
  if(drag)return [Math.min(w-22,Math.max(22,x))/w,Math.min(.95,Math.max(.05,(y-top)/height))];
  let best=-1,near=21;
  positions.forEach(([u,v],i)=>{
   const d=Math.hypot(x-u*w,y-top-v*height);
   if(d<near){near=d;best=i}
  });
  return best
 }
 function scene(canvas,{positions,edges,source,target,from,to,pending,signal,progress,gain,degree}){
  const {c,w,h}=fit(canvas),{top,height}=layout(canvas);
  if(!w||!h)return;
  const pts=positions.map(([x,y])=>[x*w,y*height+top]),small=w<470;
  const colors=i=>i<6?gold:mint;
  // A fixed sky makes the effect of dragging independent of the pulse.
  let seed=7527;
  function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
  for(let j=0;j<Math.min(1250,w*h/650);j++){
   c.globalAlpha=.12+random()*.44;dot(c,random()*w,random()*h,random()*.94,'#bcd5ff')
  }
  c.globalAlpha=1;
  for(const i of [0,6]){
   const [x,y]=pts[i],color=colors(i),r=Math.min(w*.23,height*.62);
   glow(c,x,y,r*1.45,color+'19');
   c.save();c.translate(x,y);c.rotate(i?.54:-.54);c.scale(1,.59);
   for(let k=0;k<3;k++){
    c.strokeStyle=color+'1c';c.beginPath();c.arc(0,0,r*(.65+.18*k),0,tau);c.stroke()
   }
   for(let k=0;k<360;k++){
    const t=random()*tau,rr=r*(.21+.76*random());
    dot(c,Math.cos(t)*rr,Math.sin(t)*rr,random()*1.3,color+'45')
   }
   c.restore()
  }
  const selected=(a,b)=>a===from&&b===to||a===to&&b===from;
  if(pending===null&&!edges.some(([a,b])=>selected(a,b)))line(c,pts[from],pts[to],gold+'63',1,[3,7]);
  for(const [a,b,sign] of edges){
   const marked=selected(a,b)&&pending===null,neg=sign<0,col=neg?rose:a<6&&b<6?gold:mint;
   const [x,y]=pts[a],[u,v]=pts[b];
   if(marked)line(c,pts[a],pts[b],col+'24',7);
   line(c,pts[a],pts[b],col+(marked?'eb':neg?'dc':'91'),marked?2:1.3,neg?[6,4]:[]);
   if(neg){
    const cx=(x+u)/2,cy=(y+v)/2;
    dot(c,cx,cy,7,'#37182c');line(c,[cx-4,cy],[cx+4,cy],rose,1.8)
   }
   if(progress>0)for(const i of [a,b]){
    const value=signal[i]*gain*sign/degree[i];if(!value)continue;
    const t=i===a?progress:1-progress,px=x+(u-x)*t,py=y+(v-y)*t;
    const light=value<0?rose:'#bcffff';
    glow(c,px,py,13,light+'bf');dot(c,px,py,2.7,'#fff')
   }
  }
  c.textAlign='center';c.textBaseline='middle';
  pts.forEach(([x,y],i)=>{
   const center=i===source||i===target,ring=pending===null?i===from||i===to:i===pending;
   const v=signal[i],col=v<0?rose:colors(i),r=center?(small?10:13):5;
   const energy=Math.min(1,Math.sqrt(Math.abs(v)));
   glow(c,x,y,r*3+energy*36,col+(v?'b0':'50'));
   if(ring||center){
    c.strokeStyle=ring?'#f4f5df':col+'96';c.lineWidth=ring?1.3:1;
    c.beginPath();c.arc(x,y,r+5,0,tau);c.stroke()
   }
   dot(c,x,y,r+1,'#070e1b');dot(c,x,y,r,col+(v?'ff':'ce'));
   if(v)dot(c,x,y,r*(.32+.5*energy),'#fff');
   c.font=(center?'600 ':'')+(small?11:13)+'px "Microsoft YaHei",sans-serif';
   const text=label(i)+(center?(i===source?' 发射':' 接收'):'');
   const tx=Math.max(23,Math.min(w-23,x)),ty=y+(y>top+height*.7?-1:1)*(center?r+19:17);
   c.lineWidth=4;c.strokeStyle='#090e19';c.strokeText(text,tx,ty);
   c.fillStyle=center?colors(i):'#b9c9dd';c.fillText(text,tx,ty)
  })
 }
 const left=45,right=15;
 function timeAt(canvas,e){
  return Math.max(0,Math.min(63,Math.round(63*(e.clientX-canvas.getBoundingClientRect().left-left)/(canvas.clientWidth-left-right))))
 }
 function graph(canvas,now,reference,target,t,at){
  const {c,w,h}=fit(canvas);if(!w||!h)return;
  const peak=Math.max(.01,...[now,reference].flatMap(o=>o.frames.map(v=>Math.abs(v[target]))));
  const mid=(h-16)/2,x=k=>left+(w-left-right)*k/63,y=v=>mid-v*(mid-12)/peak;
  c.font='11px Consolas, monospace';c.textAlign='right';c.textBaseline='middle';
  for(const v of [peak,0,-peak]){
   line(c,[left,y(v)],[w-right,y(v)],v?'#233044':'#405066');
   c.fillStyle='#94a5bf';c.fillText(v?v.toFixed(2):'0',left-6,y(v))
  }
  c.textAlign='center';
  for(const k of [0,16,32,48,63])c.fillText(k,x(k),h-7);
  line(c,[x(at),6],[x(at),h-22],gold+'77',1,[3,4]);
  for(const o of [reference,now]){
   const ref=o===reference;
   c.lineWidth=ref?1.6:2;c.strokeStyle=ref?gold:mint;c.setLineDash(ref?[5,4]:[]);
   c.beginPath();o.frames.forEach((v,k)=>c.lineTo(x(k),y(v[target])));c.stroke()
  }
  line(c,[x(t),5],[x(t),h-22],'#e6f6ff90');
  dot(c,x(t),y(now.frames[t][target]),5,'#122533');dot(c,x(t),y(now.frames[t][target]),3,mint)
 }
 globalThis.RelationView={initial,label,pick,scene,graph,timeAt}
})();
