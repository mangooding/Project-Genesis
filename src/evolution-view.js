(function(){
 'use strict';
 const {limit}=EvolutionModel;
 const colors=['#ffab49','#ffc46c','#ffdf9e','#f6dfce','#dcbefa','#b9adff','#809dff','#57bdff','#75edff'];
 const real='#c9acff',control='#78e0df',tau=2*Math.PI;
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
  c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 function haze(c,x,y,r,ink){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,ink);g.addColorStop(1,ink.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function label(c,text,x,y,ink,size,align='center'){
  c.textAlign=align;c.textBaseline='middle';c.font=`${size}px "Microsoft YaHei",sans-serif`;
  c.fillStyle=ink;c.fillText(text,x,y)
 }
 function random(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 }
 function background(w,h,d){
  const surface=document.createElement('canvas'),rnd=random(187);
  surface.width=w*d;surface.height=h*d;
  const c=surface.getContext('2d');c.scale(d,d);
  c.fillStyle='#050919';c.fillRect(0,0,w,h);
  haze(c,w*.41,h*.55,w*.67,'#39295545');
  haze(c,w*.92,h*.39,w*.53,'#16448136');
  for(let i=0;i<1800;i++){
   const x=rnd()*w,y=rnd()*h,s=rnd();
   dot(c,x,y,s**8*1.15+.18,s>.97?'#c4d7ff86':'#9197cd3d')
  }
  return surface
 }
 // Keep siblings together. Vertical position has no numerical meaning.
 function branches(history){
  const rows=[],nodes=new Map();
  for(const f of history){
   const row=f.units.map(u=>({u,t:f.t,parent:nodes.get(u.parent)}));
   row.sort((a,b)=>(a.parent?.index??0)-(b.parent?.index??0)||a.u.trait-b.u.trait||a.u.id-b.u.id);
   row.forEach((p,i)=>{
    p.index=i;
    const lane=(i+.5)/row.length-.5;
    p.y=p.parent?lane*.32+p.parent.y*.68:lane*.57;
    nodes.set(p.u.id,p)
   });
   rows.push(row)
  }
  return rows
 }
 function scene(canvas,inspect){
  let surface,stamp,targets=[];
  canvas.onclick=e=>{
   const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
   let best,dist=18;
   for(const p of targets){
    const d=Math.hypot(p.x-x,p.y-y);
    if(d<dist){dist=d;best=p}
   }
   if(best)inspect(best.t,best.u.id)
  };
  return (rows,t,flip,focus)=>{
   const dim=fit(canvas);if(!dim)return;
   const {c,w,h,d}=dim,small=w<480,mark=[w,h,d].join('/');
   if(stamp!==mark){surface=background(w,h,d);stamp=mark}
   c.drawImage(surface,0,0,w,h);
   targets=[];
   const living=rows[t];
   if(!living.length){
    label(c,'没有星灵留下后代',w/2,h/2,'#c8d3ea',15);return
   }
   const trail=new Set();
   for(let p=living.find(p=>p.u.id===focus);p;p=p.parent)trail.add(p);
   const pad=small?21:43,spread=h-(small?134:148),mid=h*.51;
   const x=g=>pad+(w-2*pad)*g/Math.max(t,5);
   for(let g=t;g>=0;g--){
    const row=rows[g];
    row.forEach((p,i)=>{
     p.flow=g===t?1:p.total||0;p.total=0;
     if(p.parent)p.parent.total=(p.parent.total||0)+p.flow;
     p.x=x(g);
     const age=t-g,tip=Math.max(0,1-age/6)**2;
     const wave=Math.sin(g*.31+.45)*.08+Math.sin(g*.59-1)*.032;
     p.yPos=mid+spread*((1-tip)*(p.y*.88+wave)+tip*((i+.5)/row.length-.5));
     targets.push({x:p.x,y:p.yPos,t:g,u:p.u})
    })
   }
   c.globalCompositeOperation='lighter';
   if(flip<=t){
    const split=(x(flip-1)+x(flip))/2;
    const g=c.createLinearGradient(0,57,0,h-77);
    g.addColorStop(0,'#9d84ff15');g.addColorStop(.5,'#b39aff9e');g.addColorStop(1,'#9d84ff0e');
    c.fillStyle=g;c.fillRect(split,57,1,h-134);
    if(split>200&&split<w-180)label(c,'换光',split,47,'#bcace6',11)
   }
   const rnd=random(701);
   for(let g=0;g<=t;g++){
    const row=rows[g];
    for(const p of row){
     const ink=colors[p.u.trait],x1=p.x,y1=p.yPos;
     if(p.index%5===0)haze(c,x1,y1,Math.min(h*.22,w*.12),ink+(small?'05':'0a'));
     for(let i=0;i<5;i++){
      const j=rnd(),u=x1+(rnd()-.5)*w*.06,v=y1+(rnd()-.5)*h*.25*j;
      dot(c,u,v,rnd()**4*.82+.18,ink+(j<.44?'a5':'44'))
     }
     const a=p.parent;if(!a)continue;
     const dx=x1-a.x;
     c.beginPath();c.moveTo(a.x,a.yPos);
     c.bezierCurveTo(a.x+dx*.45,a.yPos,x1-dx*.44,y1,x1,y1);
     const lit=trail.has(p),width=p.flow?1+Math.sqrt(p.flow)*.42:.8;
     c.lineWidth=lit?2.4:width*(small ? .75 : 1);
     c.strokeStyle=lit?'#fff3cd':ink+(trail.size?'38':p.flow?'e3':'59');c.stroke()
    }
   }
   for(let g=0;g<=t;g++){
    for(const p of rows[g]){
     const {x,yPos:y,flow,u}=p,edge=g===0||g===t,lit=trail.has(p);
     const r=edge?Math.min(3.2,spread/rows[g].length*(g===0 ? .16 : .235)):lit?2.8:flow?2:u.delta?1.35:.72;
     const ink=colors[u.trait];
     if(edge||lit||flow&&u.delta)haze(c,x,y,r*4.7,ink+'78');
     if(edge||lit){
      c.strokeStyle=ink+'93';c.lineWidth=.8;
      c.beginPath();c.arc(x,y,r*1.74,0,tau);c.stroke()
     }
     dot(c,x,y,r,ink+(edge||flow?'fe':u.delta?'bf':'6f'));
     if(edge||lit||flow&&u.delta)dot(c,x,y,r*.57,'#fff5f0ea')
    }
   }
   c.globalCompositeOperation='source-over';
   const bottom=h-(small?63:59);
   label(c,'始祖',pad,bottom,'#cac8e1',11);
   if(t>0&&x(t)-pad>42)label(c,`第 ${t} 代`,Math.min(w-27,x(t)),bottom,'#dee7f9',11)
  }
 }

 function chart(canvas,seek){
  let current,left,dx;
  canvas.setAttribute('aria-valuemax',limit);
  function point(e){seek(Math.round((e.clientX-canvas.getBoundingClientRect().left-left)/dx))}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);point(e)};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))point(e)};
  canvas.onkeydown=e=>{
   const n={ArrowLeft:current-1,ArrowDown:current-1,ArrowRight:current+1,ArrowUp:current+1,Home:0,End:limit}[e.key];
   if(n!==undefined){e.preventDefault();seek(n)}
  };
  return (histories,t,flip)=>{
   const f=fit(canvas);if(!f)return;
   const {c,w,h}=f,bottom=h-22,small=w<445;
   left=33;dx=(w-left-13)/limit;current=t;
   const x=i=>left+dx*i,y=v=>bottom-(bottom-23)*v/8;
   for(const [i,j] of [[0,Math.min(limit,flip)],[flip,limit]]){
    if(i>=j)continue;
    const target=histories[0][i].target,ink=colors[target],length=x(j)-x(i);
    c.fillStyle=ink+'0c';c.fillRect(x(i),18,length,bottom-18);
    c.fillStyle=ink+'8a';c.fillRect(x(i),16,length,2);
    if(length>38)label(c,target?'蓝光':'金光',x(i)+length/2,7,ink,11)
   }
   if(flip<=limit){c.fillStyle='#b7c3e854';c.fillRect(x(flip),16,1,bottom-16)}
   for(let k=0;k<=8;k+=2){
    c.fillStyle='#a7c4db24';c.fillRect(left,y(k),w-left-11,1);
    label(c,k===0?'金 0':k===8?'蓝 8':k,left-7,y(k),colors[k],small?10:11,'right')
   }
   for(let i=0;i<=limit;i+=small?8:4)label(c,i,x(i),h-9,'#a0b2c8',small?10:11);
   c.fillStyle='#dce5f88a';c.fillRect(x(t),15,1,bottom-15);
   if(histories[0][0].mean===null)return;
   histories.forEach((history,k)=>{
    const ink=k?control:real;c.strokeStyle=ink;c.lineWidth=k?1.8:2.3;
    c.beginPath();history.forEach(f=>c.lineTo(x(f.t),y(f.mean)));
    if(k)c.setLineDash([5,4]);c.stroke();c.setLineDash([]);
    const v=y(history[t].mean);haze(c,x(t),v,10,ink+'ac');dot(c,x(t),v,3.7,ink)
   })
  }
 }
 globalThis.EvolutionView={scene,chart,branches,colors}
})();
