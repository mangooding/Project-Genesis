(() => {
 'use strict';
 const tau=2*Math.PI,ice='#85ecff',gold='#ffcb85';
 function surface(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio||1);
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
  }
  const c=canvas.getContext('2d');
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
  return {c,w,h}
 }
 function line(c,a,b,color,size=1){
  c.strokeStyle=color;c.lineWidth=size;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()
 }
 function dot(c,p,r,color){
  c.beginPath();c.arc(p.x,p.y,r,0,tau);c.fillStyle=color;c.fill()
 }
 function glow(c,p,r,color){
  const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(p.x-r,p.y-r,r*2,r*2)
 }
 // Static sky and instrument markings can be shared across camera frames.
 function sky(w,h){
  const bg=document.createElement('canvas'),c=bg.getContext('2d');
  bg.width=w;bg.height=h;
  let seed=2081;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const y=h*.476,x=w*.5,r=Math.min(w*.4,h*.42);
  c.fillStyle='#050916';c.fillRect(0,0,w,h);
  glow(c,{x:x-.69*r,y:y-.2*r},1.65*r,'#224c7b6c');
  glow(c,{x:x+.69*r,y:y+.28*r},1.6*r,'#4e317365');
  for(let i=0;i<w*h/280;i++){
   const p={x:rnd()*w,y:rnd()*h},f=rnd();
   if(f>.989)glow(c,p,6,'#7acfff70');
   c.globalAlpha=.18+rnd()*.69;dot(c,p,.25+.97*f**9,i%5?'#bfdbff':gold)
  }
  c.globalAlpha=1;
  c.save();c.translate(x,y);
  for(const radius of [1.02,1.095,1.46]){
   c.strokeStyle='#98caff20';c.lineWidth=.8;
   c.beginPath();c.arc(0,0,r*radius,0,tau);c.stroke()
  }
  for(let i=0;i<120;i++){
   c.rotate(tau/120);
   line(c,{x:1.02*r,y:0},{x:1.02*r+(i%10?3:10),y:0},i%10?'#84bdf044':'#a0d8ff99')
  }
  c.rotate(-.21);
  for(const n of [1.16,1.71,2.12]){
   c.strokeStyle='#8cc2fc2a';c.beginPath();c.ellipse(0,0,r*n,r*n*.294,0,0,tau);c.stroke();
   for(let i=0;i<270;i++){
    const t=rnd()*tau,rx=r*n+(rnd()-.5)*18;
    dot(c,{x:rx*Math.cos(t),y:.294*rx*Math.sin(t)},.4+rnd()*.55,i%4?'#8cc2fc55':'#e2d2ff6a')
   }
  }
  c.restore();
  return bg
 }
 function drawMesh(c,mesh,points,cut,ghost=false){
  const color=p=>cut?'#75f5df':p.side>0?'#ffbf86':p.side<0?'#67eeff':'#ada5ff';
  if(!ghost){
   c.save();c.globalCompositeOperation='lighter';
   const faces=mesh.faces.map(face=>{
    const corners=face.map(i=>points[i]);
    return {corners,depth:corners.reduce((sum,p)=>sum+p.z,0)/face.length}
   }).sort((a,b)=>a.depth-b.depth);
   for(const {corners,depth} of faces){
    const [a,b,d]=corners;
    const normal=(b.x-a.x)*(d.y-a.y)-(d.x-a.x)*(b.y-a.y);
    if(Math.abs(normal)<.01)continue;
    const shade=c.createLinearGradient(a.x,a.y,d.x,d.y);
    shade.addColorStop(0,color(a));shade.addColorStop(.53,'#5b6af3');shade.addColorStop(1,color(d));
    c.globalAlpha=(cut?.17:faces.length>40?.022:.055)*(1.15+.23*depth);
    c.beginPath();for(const p of corners)c.lineTo(p.x,p.y);
    c.closePath();c.fillStyle=shade;c.fill()
   }
   c.restore()
  }
  for(const [i,j] of mesh.edges){
   const a=points[i],b=points[j];
   if(ghost){line(c,a,b,'#a3c4ff20',.9);continue}
   const g=c.createLinearGradient(a.x,a.y,b.x,b.y);
   g.addColorStop(0,color(a));g.addColorStop(1,color(b));
   const power=Math.max(.2,.69+(a.z+b.z)*.098);
   c.globalAlpha=power*.14;line(c,a,b,g,5);
   c.globalAlpha=Math.min(1,power);line(c,a,b,g,(cut?1.95:mesh.edges.length>50?.95:1.45)*(.9+power*.29))
  }
  c.globalAlpha=1;
  if(ghost)return;
  for(const p of points){
   glow(c,p,13,color(p)+'a0');dot(c,p,2.2+.36*p.z,'#eeffff')
  }
 }
 function mark(c,p,color,text){
  glow(c,p,31,color+'cc');dot(c,p,9,color);dot(c,p,7.5,'#101c33');dot(c,p,4.6,color);dot(c,p,2.4,'white');
  const dir=text==='B'?1:-1,px=p.x+dir*19,py=p.y+dir*16;
  c.font='bold 14px Consolas,monospace';c.textAlign='center';c.textBaseline='middle';
  c.lineWidth=4;c.strokeStyle='#070d19';c.strokeText(text,px,py);c.fillStyle=color;c.fillText(text,px,py)
 }
 class Scene{
  constructor(canvas){this.canvas=canvas}
  draw({model,rotated,section,pair,camera}){
   const {w,h,c}=surface(this.canvas);if(!w||!h)return;
   if(this.bg?.width!==w||this.bg?.height!==h)this.bg=sky(w,h);
   c.drawImage(this.bg,0,0);
   const {yaw,pitch}=camera,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
   const R=Math.max(...rotated.map(p=>Math.hypot(...p)),section?0:Math.hypot(...pair.origins[0],pair.actual/2));
   const scale=Math.min(w*.415,(h-116)*.49)/R;
   const project=([x,y,z],side=0)=>{
    const depth=cy*z-sy*x;
    return {x:w*.5+(cy*x+sy*z)*scale,y:h*.482-(cp*y-sp*depth)*scale,z:(sp*y+cp*depth)*2/R,side}
   };
   drawMesh(c,model,rotated.map((p,i)=>project(p,model.vertices[i][3])),false,!!section);
   if(section){
    drawMesh(c,section,section.vertices.map(p=>project(p)),true);
    if(!section.vertices.length){
     c.fillStyle='#dcf6ff';c.textAlign='center';c.font='15px sans-serif';c.fillText('这一层没有交点',w/2,h*.49)
    }
   }else{
    const [a,b]=pair.probes.map(p=>project(p));
    if(Math.hypot(a.x-b.x,a.y-b.y)<7)mark(c,a,'#efcaff','A·B');
    else{
     c.setLineDash([5,4]);line(c,a,b,'#fff7df',1.8);c.setLineDash([]);
     mark(c,a,gold,'A');mark(c,b,ice,'B')
    }
   }
   if(w>=470){
    const base={x:42,y:h-48};
    ['X','Y','Z'].forEach((name,i)=>{
     const p=project([+(i===0),+(i===1),+(i===2)]),color=[gold,ice,'#c1acff'][i];
     const dx=(p.x-w*.5)/scale,dy=(p.y-h*.482)/scale;
     line(c,base,{x:base.x+dx*25,y:base.y+dy*25},color,1.4);
     c.fillStyle=color;c.font='11px monospace';c.textAlign='center';c.fillText(name,base.x+dx*35,base.y+dy*35+3)
    })
   }
  }
 }
 function graph(canvas,{cut,knots,angles,level,pair,section}){
  const {c,w,h}=surface(canvas);if(!w||!h)return;
  const l=39,r=w-14,top=16,bottom=h-27,max=cut?2:90;
  const limit=cut?Math.max(...knots.map(k=>Math.max(k.at,k.after))):pair.actual||1;
  const X=v=>l+(v+max)/(max*2)*(r-l),Y=v=>bottom-v/limit*(bottom-top);
  const levelNow=cut?level:angles.xw;
  const points=[];
  if(cut){
   for(let i=1;i<knots.length;i++){
    const {after,w:start}=knots[i-1];
    points.push({x:X(start),y:Y(after)},{x:X(knots[i].w),y:Y(after)})
   }
  }else{
   const rad=Math.PI/180,k=Math.cos(angles.yw*rad)*Math.cos(angles.zw*rad);
   for(let a=-90;a<=90;a++)points.push({x:X(a),y:Y(pair.actual*Math.sqrt(Math.max(0,1-(Math.cos(a*rad)*k)**2)))})
  }
  c.font='12px Consolas,monospace';c.fillStyle='#9aaac0';c.textAlign='right';
  for(let i=0;i<=4;i++){
   const n=cut?Math.round(limit*i/4):limit*i/4,y=Y(n);
   line(c,{x:l,y},{x:r,y},'#34435899');
   c.fillText(cut?String(n):n>999||n&&n<.01?n.toExponential(0):n.toFixed(2),l-7,y+4)
  }
  c.textAlign='center';
  for(let i=-2;i<=2;i++){
   const x=X(i*max/2);
   line(c,{x,y:top},{x,y:bottom},'#31465c62');
   c.fillText(i*max/2+(cut?'':'°'),x,bottom+19)
  }
  const grad=c.createLinearGradient(0,top,0,bottom);
  grad.addColorStop(0,'#68d7ff49');grad.addColorStop(1,'#257fd505');
  c.beginPath();points.forEach(p=>c.lineTo(p.x,p.y));c.strokeStyle=ice;c.lineWidth=2.1;c.stroke();
  c.lineTo(r,bottom);c.lineTo(l,bottom);c.closePath();c.fillStyle=grad;c.fill();
  if(cut)knots.filter(k=>k.at>0).forEach(k=>dot(c,{x:X(k.w),y:Y(k.at)},3,gold));
  else{
   c.setLineDash([7,5]);const y=Y(pair.actual);line(c,{x:l,y},{x:r,y},gold,1.4);c.setLineDash([])
  }
  const x=X(levelNow),y=Y(cut?section.vertices.length:pair.visible);
  line(c,{x,y:5},{x,y:bottom},'#e6faff9c');
  glow(c,{x,y},15,'#77e6ffd0');dot(c,{x,y},5,'#e7ffff');dot(c,{x,y},3,'#2584b4')
  return (u,v)=>{
   if(cut){
    const gap=k=>Math.hypot(X(k.w)-u,Y(k.at)-v);
    const match=knots.filter(k=>k.at>0&&gap(k)<=9).sort((a,b)=>gap(a)-gap(b))[0];
    if(match)return {knot:match.w}
   }
   return {value:max*(2*(u-l)/(r-l)-1)}
  }
 }
 globalThis.ProjectionView={Scene,graph};
})();
