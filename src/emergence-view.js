(function(){
 'use strict';
 const {width:cols,height:rows}=EmergenceModel,cyan='#74ebda',amber='#ffb77d';
 function fit(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio||1);
  if(!w||!h)return;
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
  }
  const c=canvas.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
  return {c,w,h,d}
 }
 function dot(c,x,y,r,ink){
  c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=ink;c.fill()
 }
 function geometry(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const dx=Math.min(w/cols,(h-40)/rows*1.24),dy=Math.min((h-40)/rows,dx*1.12);
  return {dx,dy,left:(w-cols*dx)/2,top:(h-rows*dy)/2}
 }
 function pick(canvas,e){
  const {dx,dy,left,top}=geometry(canvas),r=canvas.getBoundingClientRect();
  const x=Math.floor((e.clientX-r.left-left)/dx),y=Math.floor((e.clientY-r.top-top)/dy);
  if(x>=0&&x<cols&&y>=0&&y<rows)return {x,y}
 }
 function color(age,recovery){
  if(age===0)return '#374865';
  if(age===1)return '#fff7d9';
  const v=(age-2)/(recovery-2);
  return `hsl(${162+92*v} 90% ${74-47*v}%)`
 }
 // Bake each phase's halo and point of light once per scale.
 function sprites(unit,d,recovery){
  const size=Math.ceil(unit*d*4),r=size/2;
  return Array.from({length:recovery+1},(_,age)=>{
   const star=document.createElement('canvas');star.width=star.height=size;
   const c=star.getContext('2d'),ink=color(age,recovery);
   const glow=c.createRadialGradient(r,r,0,r,r,r);
   glow.addColorStop(0,age===1?'#c6fff6':ink);glow.addColorStop(1,'transparent');
   c.fillStyle=glow;c.globalAlpha=age===1?.55:.16;c.fillRect(0,0,size,size);
   c.globalAlpha=1;dot(c,r,r,r*(age===1?.185:.145-.06*age/recovery),ink);
   return star
  })
 }
 function scene(canvas){
  let stamp,cache;
  const dust=Float32Array.from({length:cols*rows},(_,i)=>((Math.imul(i^929,1664525)^Math.imul(i*i,1013904223))>>>0)/4294967296);
  return (cells,cores,recovery,point)=>{
   const frame=fit(canvas);if(!frame)return;
   const {c,w,h,d}=frame,{dx,dy,left,top}=geometry(canvas);
   const unit=Math.min(dx,dy),key=[unit,d,recovery].join('/');
   if(stamp!==key){stamp=key;cache=sprites(unit,d,recovery)}
   const x=a=>left+dx*(a+.5),y=b=>top+dy*(b+.5);
   const sky=c.createRadialGradient(w/2,h*.54,0,w/2,h*.54,Math.max(w,h)*.61);
   sky.addColorStop(0,'#0a1931');sky.addColorStop(1,'#040711');
   c.fillStyle=sky;c.fillRect(0,0,w,h);
   for(let i=0;i<1200;i++){
    const l=dust[i]*w,t=dust[i+2013]*h;
    c.fillStyle=i%9?'#809bd34a':'#e1e7ff90';c.fillRect(l,t,i%5?.7:1.3,i%5?.7:1.3)
   }
   c.globalCompositeOperation='lighter';
   for(let i=0;i<cells.length;i++){
    const a=cells[i],u=x(i%cols),v=y(Math.floor(i/cols)),shine=dust[i];
    if(!a){
     const side=Math.max(.6,unit*(.07+.14*shine));
     c.fillStyle=shine>.87?'#5a8aa68a':'#31528b66';c.fillRect(u-side/2,v-side/2,side,side);continue
    }
    const r=unit*(1.36+.95*shine);
    c.drawImage(cache[a],u-r,v-r,2*r,2*r)
   }
   c.globalCompositeOperation='source-over';
   const fade=c.createLinearGradient(0,0,0,h);
   fade.addColorStop(0,'#040815fc');fade.addColorStop(.18,'#04081537');
   fade.addColorStop(.31,'#04081500');fade.addColorStop(.72,'#04081500');
   fade.addColorStop(.88,'#04081566');fade.addColorStop(1,'#040815f5');
   c.fillStyle=fade;c.fillRect(0,0,w,h);
   if(cores.length<=24)for(const core of cores){
    const u=x(core.x),v=y(core.y),r=Math.max(5,unit*1.52);
    dot(c,u,v,r,'#081322dc');
    c.strokeStyle=core.sign>0?'#bda1ff':'#86edff';c.lineWidth=1.2;c.stroke();
    c.beginPath();c.moveTo(u-r*.5,v);c.lineTo(u+r*.5,v);
    if(core.sign>0){c.moveTo(u,v-r*.5);c.lineTo(u,v+r*.5)}
    c.stroke()
   }
   if(point){
    const u=x(point.x),v=y(point.y),r=Math.max(8,unit*2.55);
    c.strokeStyle='#ffcf84';c.lineWidth=1.4;c.shadowColor='#090710';c.shadowBlur=3;
    for(const a of [-1,1])for(const b of [-1,1]){
     c.beginPath();c.moveTo(u+a*r*.45,v+b*r);c.lineTo(u+a*r,v+b*r);c.lineTo(u+a*r,v+b*r*.45);c.stroke()
    }
    dot(c,u,v,1.7,'#ffd389');c.shadowBlur=0
   }
  }
 }
 function local(canvas,cells,recovery,point){
  const c=canvas.getContext('2d');c.clearRect(0,0,150,150);
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
   const x=point.x+i,y=point.y+j;
   if(i*i+j*j>5||x<0||x>=cols||y<0||y>=rows)continue;
   const a=cells[y*cols+x],u=75+i*29,v=75+j*29;
   if(!i&&!j){c.strokeStyle=amber;c.lineWidth=2.5;c.strokeRect(u-14,v-14,28,28)}
   dot(c,u,v,a===1?10:8,color(a,recovery))
  }
 }

 function chart(canvas,limit,seek){
  let left,step,current;
  canvas.setAttribute('aria-valuemax',limit);
  function select(e){seek(Math.round((e.clientX-canvas.getBoundingClientRect().left-left)/step))}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);select(e)};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))select(e)};
  canvas.onkeydown=e=>{
   const next={ArrowRight:current+1,ArrowUp:current+1,ArrowLeft:current-1,ArrowDown:current-1,Home:0,End:limit}[e.key];
   if(next!==undefined){e.preventDefault();seek(next)}
  };
  return (worlds,t,cut)=>{
   const frame=fit(canvas);if(!frame)return;
   const {c,w,h}=frame,small=w<480,bottom=h-23;
   current=t;left=small?35:43;step=(w-left-15)/limit;
   const high=Math.max(1,...worlds[0].map(f=>f.active)),unit=10**Math.floor(Math.log10(high/4));
   const scale=Math.ceil(high/4/unit)*4*unit;
   const x=i=>left+step*i,y=n=>bottom-(bottom-14)*n/scale;
   c.font=`${small?10:11}px Consolas,monospace`;c.textBaseline='middle';
   for(let n=0;n<=4;n++){
    const v=n*scale/4;
    c.fillStyle='#92b1db24';c.fillRect(left,y(v),w-left-12,1);
    c.textAlign='right';c.fillStyle='#95a9c4';c.fillText(v,left-7,y(v))
   }
   c.textAlign='center';
   for(let n=0;n<=limit;n+=small?60:30){
    c.fillStyle='#92b1db14';c.fillRect(x(n),7,1,bottom-7);
    c.fillStyle='#95a9c4';c.fillText(n,x(n),h-9)
   }
   worlds.forEach((history,i)=>{
    const ink=i?amber:cyan;
    c.beginPath();
    for(let j=i?cut:0;j<=limit;j++)c.lineTo(x(j),y(history[j].active));
    c.lineWidth=i?1.7:1.6;c.strokeStyle=ink;
    if(i)c.setLineDash([5,3]);c.stroke();c.setLineDash([]);
    if(!i){
     const gradient=c.createLinearGradient(0,10,0,bottom);
     gradient.addColorStop(0,'#56efd530');gradient.addColorStop(1,'#56efd503');
     c.lineTo(x(limit),bottom);c.lineTo(left,bottom);c.fillStyle=gradient;c.fill()
    }
   });
   c.fillStyle='#ffb77d77';c.fillRect(x(cut),6,1,bottom-6);
   c.fillStyle=amber;c.textAlign=cut>limit*.75?'right':'left';
   c.fillText(`${cut} 拍后断联`,x(cut)+(cut>limit*.75?-5:5),8);
   c.fillStyle='#dde9ffaa';c.fillRect(x(t),15,1,bottom-13);
   if(t>cut)dot(c,x(t),y(worlds[1][t].active),3.7,amber);
   dot(c,x(t),y(worlds[0][t].active),3.7,cyan)
  }
 }
 globalThis.EmergenceView={scene,chart,pick,local}
})();
