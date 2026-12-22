(function(){
 'use strict';
 const {limit,scarcity,capacity,ringCapacity}=ConflictModel;
 const warm='#ff985e',cool='#67d2ff',peace='#86efd3',coral='#ff9d85';
 const tau=2*Math.PI;
 const fmt=n=>String(Number(n.toFixed(3)));
 function fit(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio||1);
  if(!w||!h)return;
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
  }
  const c=canvas.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
  return {c,w,h,d}
 }
 function ink(c,x,y,r,col){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 function glow(c,x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function text(c,s,x,y,size,col,bold=false){
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;
  c.font=`${bold?600:400} ${size}px "Microsoft YaHei",sans-serif`;c.fillText(s,x,y)
 }
 function random(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 }
 function surface(w,h,d,paint){
  const img=document.createElement('canvas');img.width=Math.round(w*d);img.height=Math.round(h*d);
  const c=img.getContext('2d');c.scale(d,d);paint(c);return img
 }
 function sky(w,h,d){
  const rnd=random(62);
  return surface(w,h,d,c=>{
   c.fillStyle='#050813';c.fillRect(0,0,w,h);
   glow(c,w*.5,h*.51,w*.58,'#24195258');
   for(let i=0;i<1600;i++){
    const x=rnd()*w,y=rnd()*h;
    ink(c,x,y,rnd()**8*1.15+.18,i%13?'#acbdd539':'#dbf1ff90')
   }
  })
 }
 // Paint the inner disc once at device resolution. The surrounding streams
 // and the impact front are driven by the current allocations.
 function vortex(r,d,index){
  const rnd=random(303+index),hot=index?'#ceffff':'#fff1c0';
  const tint=index?'#2363ff':'#ff381f',tone=index?cool:warm;
  return surface(4*r,4*r,d,c=>{
   c.translate(2*r,2*r);
   c.globalCompositeOperation='lighter';
   glow(c,0,0,2*r,tint+'5b');glow(c,0,0,r*1.26,tone+'38');
   for(let arm=0;arm<6;arm++){
    const base=arm*tau/6;
    for(let j=0;j<12;j++){
     c.beginPath();
     for(let i=0;i<=86;i++){
      const t=i/86,a=base+t*3.25+j*.024+.032*Math.sin(19*t+j/4);
      const dist=r*(.13+t*.74+.05*Math.sin(6*t+j*.48));
      c.lineTo(Math.cos(a)*dist,Math.sin(a)*dist)
     }
     c.strokeStyle=j%3?tint+'3c':tone+'8c';c.lineWidth=.83;c.stroke()
    }
   }
   for(let i=0;i<2300;i++){
    const q=rnd(),a=i%6*tau/6+q*3.25+rnd()*.82;
    const dist=(.11+q*.8+.075*rnd())*r,x=dist*Math.cos(a),y=dist*Math.sin(a);
    ink(c,x,y,rnd()**4*.98+.17,i%4?tone+'85':hot+'9c');
    if(i%11===0)glow(c,x,y,r*.076,tint+'55')
   }
   glow(c,0,0,r*.66,tint+'de');glow(c,0,0,r*.36,tone+'ef');glow(c,0,0,r*.18,hot+'ff');
   ink(c,0,0,r*.099,hot)
  })
 }
 function stream(c,r,length,col,amount,time,contested){
  if(!amount&&!contested)return;
  const rnd=random(322),strength=amount/6;
  c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<52;i++){
   const side=i%2?1:-1,angle=(.1+rnd()*.95)*side;
   const end=angle*r*(contested ? .64 : .15);
   c.beginPath();c.moveTo(-2.4*r,angle*1.58*r);
   c.bezierCurveTo(-.7*r,angle*1.15*r,.3*r,angle*.9*r,length,end);
   c.lineWidth=.5+rnd()*.65;
   c.strokeStyle=col+(i%4?'16':'30');c.stroke()
  }
  for(let j=0;j<190;j++){
   const q=(rnd()+time*(.45+rnd()*.32))%1;
   const start=contested?q:1-q;
   const x=length*start,y=r*(rnd()-.5)*(1-start*.69)*1.8;
   ink(c,x,y,rnd()**3*(.75+strength)+.19,col+(j%5?'83':'ed'))
  }
  if(amount){
   const g=c.createLinearGradient(0,0,length,0);
   g.addColorStop(0,col+'00');g.addColorStop(.42,col+'bb');g.addColorStop(1,'#fff5ecb8');
   for(let k=-6;k<=6;k++){
    const y=k*r*.012*(1+strength);
    c.beginPath();c.moveTo(0,0);
    c.bezierCurveTo(.55*length,y*2.9,.77*length,y*Math.cos(time*6+k),length,0);
    c.lineWidth=k ? .85 : 1.5;c.strokeStyle=g;c.stroke()
   }
  }
  c.restore()
 }
 function fracture(c,r,time,damage){
  const rnd=random(71),s=r*(.9+.15*damage);
  c.save();c.globalCompositeOperation='lighter';
  glow(c,0,0,s*1.36,'#ff396548');glow(c,0,0,s*.68,'#ff875a83');
  for(const dir of [-1,1]){
   const span=s*(dir<0?1.5:1.03);
   const edge=c.createLinearGradient(0,0,0,dir*span);
   edge.addColorStop(0,'#ff8daccc');edge.addColorStop(1,'#fa629000');
   for(let k=0;k<9;k++){
    c.beginPath();c.moveTo(0,0);
    for(let j=1;j<28;j++){
     const u=j/27,y=dir*span*u;
     const x=y*.22+s*(.09*Math.sin(u*21+time*3)+u*(rnd()-.5)*(.14+.04*k));
     c.lineTo(x,y)
    }
    c.lineWidth=k ? .9 : 1.7;c.strokeStyle=k?edge:'#ffecd5';c.stroke()
   }
   for(let i=0;i<104;i++){
    const a=(rnd()-.5)*1.25-.22,q=(rnd()+time*.49)%1;
    const l=span*q;
    ink(c,l*Math.sin(a),dir*l*Math.cos(a),rnd()*1.25+.25,i%2?'#ff806ccf':'#fff1bbaf')
   }
  }
  glow(c,0,0,r*.26,'#fffbed');c.restore()
 }
 function scene(canvas,inspect){
  let stamp,bg,stars,targets=[];
  canvas.onclick=e=>{
   const rect=canvas.getBoundingClientRect();
   const hit=targets.find(p=>Math.hypot(e.clientX-rect.left-p.x,e.clientY-rect.top-p.y)<p.r);
   if(hit)inspect(hit.id)
  };
  canvas.onkeydown=e=>{
   const id={ArrowLeft:0,ArrowRight:1,Enter:2}[e.key];
   if(id!==undefined&&targets.length){e.preventDefault();inspect(id)}
  };
  return (f,time=f.t)=>{
   const dim=fit(canvas);if(!dim)return;
   const {w,h,c,d}=dim,cx=w/2,cy=h*.466,gap=Math.min(w*.268,h*.58);
   const r=Math.min(gap*.435,h*.205),key=[w,h,d].join('/'),small=w<460;
   if(stamp!==key){stamp=key;bg=sky(w,h,d);stars=[vortex(r,d,0),vortex(r,d,1)]}
   c.drawImage(bg,0,0,w,h);targets=[];
   if(!f.units.length){text(c,'没有星灵参与分光',cx,cy,15,'#b5c4dc');return}
   const [a,b]=f.units;
   const bias=f.clash?(a.taken-b.taken)*.015:0,front=cx+gap*bias;
   const yLabel=cy+r+Math.max(20,r*.33);
   for(const [i,u] of f.units.entries()){
    const dir=i?-1:1,x=cx-dir*gap,col=i?cool:warm;
    targets.push({x,y:cy,r:r+14,id:i});
    c.save();c.translate(x,cy);c.scale(dir,1);
    if(u.action!=='none')stream(c,r,Math.abs(front-x),col,u.taken,time,f.clash);
    if(u.alive){
     const radius=r*(.77+.23*u.stock/capacity);
     c.save();c.rotate(.21*time);c.drawImage(stars[i],-2*radius,-2*radius,4*radius,4*radius);c.restore()
    }else{
     glow(c,0,0,r,'#91b3e629');ink(c,0,0,r*.69,'#090c16cf')
    }
    for(let k=0;k<capacity;k++){
     const start=tau*(k/capacity-.25)+.035,end=tau*((k+1)/capacity-.25)-.035;
     c.beginPath();c.arc(0,0,r*1.04,start,end);
     c.lineWidth=small?1.5:2.3;c.strokeStyle='#98a9ce4c';c.stroke();
     if(u.stock>k){
      c.beginPath();c.arc(0,0,r*1.04,start,start+(end-start)*Math.min(1,u.stock-k));c.strokeStyle=col;c.stroke()
     }
    }
    c.restore();
    const name=i?'乙':'甲',action={share:'守约',grab:'抢占',none:'待分配'}[u.action];
    text(c,name+' · '+(u.alive?action:'熄灭'),x,yLabel,small?12:15,u.alive?col:'#93a1be',true);
    text(c,'余光 '+fmt(u.stock),x,yLabel+19,small?10:12,'#b4c3d8')
   }
   targets.push({x:front,y:cy,r:r*.92,id:2});
   c.save();c.translate(front,cy);
   if(f.clash)fracture(c,r,time,f.loss);
   else if(f.alive===2){
    const R=r*.515;
    glow(c,0,0,r*1.28,peace+'40');ink(c,0,0,R,'#051625f4');
    for(let k=0;k<ringCapacity;k++){
     const start=tau*k/ringCapacity+.028;
     c.beginPath();c.arc(0,0,R,start,start+tau/ringCapacity-.056);
     c.lineWidth=2;c.strokeStyle=k<f.ring?peace:'#86c9c253';c.stroke()
    }
    text(c,fmt(f.ring),0,0,small?12:17,peace,true)
   }
   c.restore();
   text(c,f.clash?'损耗 '+fmt(f.loss):f.alive===2?'共生环':'环已消散',cx,yLabel,small?11:14,f.clash?'#ff9b97':peace,true);
   if(f.clash)text(c,'环余 '+fmt(f.ring),cx,yLabel+19,small?10:12,'#b4c3d8')
  }
 }

 function chart(canvas,onPick){
  let x0,step,current,end;
  function pointer(e){onPick(Math.round((e.clientX-canvas.getBoundingClientRect().left-x0)/step))}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointer(e)};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))pointer(e)};
  canvas.onkeydown=e=>{
   const n={ArrowRight:current+1,ArrowUp:current+1,ArrowLeft:current-1,ArrowDown:current-1,Home:0,End:end}[e.key];
   if(n!==undefined){e.preventDefault();onPick(n)}
  };
  return (mode,history,ref,results,t,cut)=>{
   const dim=fit(canvas);if(!dim)return;
   const {c,w,h}=dim,small=w<460,size=small?10:11;
   const panel=mode==='peace';
   end=panel?scarcity:limit;current=panel?Math.min(cut,scarcity):t;
   const left=small?24:31,bottom=h-21,x=i=>x0+i*step;
   step=(w-left-12)/(end+(panel?1:0));x0=left+(panel?step/2:0);
   if(panel){
    const y0=22,row=(bottom-y0)/2,width=step-(small?3:5);
    text(c,'每列代表在哪一拍结束后停战',w/2,8,size,'#a8b8cc');
    for(let i=0;i<2;i++){
     const mid=y0+(i+.5)*row;
     text(c,i?'乙':'甲',left*.43,mid,size+1,i?cool:warm,true);
     results.forEach((f,k)=>{
      const alive=f.units[i]?.alive,col=alive?peace:'#fa8988',y=mid-row/2+2;
      c.fillStyle=col+(current===k?'49':'18');c.beginPath();
      c.roundRect(x(k)-width/2,y,width,row-4,Math.min(6,width*.27));c.fill();
      text(c,alive?'存':'灭',x(k),mid,size+1,col,true)
     })
    }
    c.strokeStyle='#e6eeff';c.lineWidth=1.2;c.beginPath();
    c.roundRect(x(current)-width/2-1,y0,width+2,2*row,5);c.stroke()
   }else{
    const y=v=>bottom-(bottom-19)*v/(capacity*2+ringCapacity);
    c.fillStyle='#ffa5600b';c.fillRect(x(0),14,step*scarcity,bottom-14);
    text(c,'短缺期',x(scarcity/2),7,size,'#f4c295');text(c,'回暖期',x((scarcity+limit)/2),7,size,'#86cfeb');
    for(let k=0;k<=32;k+=8){
     c.fillStyle='#9baecd25';c.fillRect(left,y(k),w-left-10,1);
     text(c,k,left*.4,y(k),size,'#a1b1c8')
    }
    c.fillStyle='#9baecd55';c.fillRect(x(scarcity),15,1,bottom-14);
    if(cut<limit){
     c.fillStyle='#8bf1cc99';c.fillRect(x(cut),15,1.5,bottom-14)
    }
    for(const [i,series] of [history,ref].entries()){
     c.beginPath();for(const f of series)c.lineTo(x(f.t),y(f.total));
     c.strokeStyle=i?peace:coral;c.lineWidth=i?1.7:2.3;
     if(i)c.setLineDash([4,4]);c.stroke();c.setLineDash([])
    }
    c.fillStyle='#ebf5ff80';c.fillRect(x(t),14,1,bottom-13);
    ink(c,x(t),y(ref[t].total),3.6,peace);ink(c,x(t),y(history[t].total),3.9,coral)
   }
   for(let i=0;i<=end;i+=panel?1:small?4:2)text(c,i,x(i),h-9,size,i===current?'#fff':'#9eb0c9',i===current)
  }
 }
 globalThis.ConflictView={scene,chart,fmt,stars:{fit,ink,text,glow,random,sky,vortex}}
})();
