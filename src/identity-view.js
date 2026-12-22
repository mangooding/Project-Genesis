(function(){
 'use strict';
 const tau=Math.PI*2,old='#ffc078',fresh='#67dfef',memory='#c8abff';
 function dot(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill()
 }
 function arc(c,x,y,r,color,width=1,a=0,b=tau){
  c.beginPath();c.arc(x,y,r,a,b);c.lineWidth=width;c.strokeStyle=color;c.stroke()
 }
 function halo(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
 function star(c,x,y,r,color){
  const g=c.createRadialGradient(x-r*.32,y-r*.38,0,x,y,r);
  g.addColorStop(0,'#ffffff');g.addColorStop(.48,color);g.addColorStop(.85,color+'a8');g.addColorStop(1,'#162437');
  halo(c,x,y,3.1*r,color+'80');dot(c,x,y,r,g);arc(c,x,y,r,color+'bb',.95)
 }
 function background(w,h,d,cx,cy,r){
  const sky=document.createElement('canvas');sky.width=Math.round(w*d);sky.height=Math.round(h*d);
  const c=sky.getContext('2d');c.scale(d,d);c.fillStyle='#060a15';c.fillRect(0,0,w,h);
  halo(c,w*.5,cy,w*.56,'#2a285458');
  let n=1392;const rand=()=>{n=n*16807%2147483647;return n/2147483647};
  for(let i=0;i<Math.min(2300,w*h/314);i++){
   c.globalAlpha=.11+rand()*.64;
   dot(c,rand()*w,rand()*h,.22+1.12*rand()**6,'#ddeaff')
  }
  for(const x of cx){
   c.save();c.translate(x,cy);c.rotate(x<w*.5?-.36:.36);
   c.scale(1,.42);
   for(let j=0;j<14;j++)arc(c,0,0,r*(1.14+j*.029),'#8eaaff13',.6);
   for(let j=0;j<480;j++){
    const a=rand()*tau,m=r*(1.14+rand()*.37);
    c.globalAlpha=.1+rand()*.47;dot(c,m*Math.cos(a),m*Math.sin(a),.4+rand(),skyBlue)
   }
   c.restore()
  }
  return sky
 }
 const skyBlue='#9fc6ff';
 const angle=i=>i*tau/12-Math.PI/2;
 function scene(canvas){
  let sky;
  const c=canvas.getContext('2d');
  return (sim,source,judgment,flight)=>{
   const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio||1,2);
   if(!w||!h)return;
   const small=w<515,cx=[w*.254,w*.746],cy=(h-56)/2;
   const r=Math.max(12,Math.min(w*.169,(h-210)*.39)),size=Math.min(12,r*.098);
   if(!sky||canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
    sky=background(w,h,d,cx,cy,r);canvas.width=sky.width;canvas.height=sky.height
   }
   c.setTransform(d,0,0,d,0,0);c.drawImage(sky,0,0,w,h);
   const xy=(j,i,rho=1)=>[cx[j]+r*rho*Math.cos(angle(i)),cy+r*rho*Math.sin(angle(i))];
   const inFlight=i=>flight&&i>=flight.from&&i<flight.to;
   const text=(str,x,y,color,font)=>{
    c.font=font;c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(str,x,y)
   };
   for(const [j,key] of ['a','b'].entries()){
    const x=cx[j],world=sim[key],original=world.particles.length,lit=judgment?.[key];
    const tone=j||original>=6?old:fresh,occupied=j?original:12;
    halo(c,x,cy,r*1.65,tone+(lit?'35':'16'));
    arc(c,x,cy,r*1.18,lit?'#d5e7ff65':'#89a4cc27');
    arc(c,x,cy,r,'#a5c2f057');
    for(let i=0;i<72;i++){
     const a=i*tau/72;
     arc(c,x,cy,r*1.15,i%6===0?'#bbd7ff96':'#b4cdf339',i%6===0?3:1,a-.01,a+.01)
    }
    // Each link joins its named slots, independent of their current material.
    for(const [a,b,sign] of world.ties){
     c.beginPath();c.moveTo(...xy(j,a));c.lineTo(...xy(j,b));
     if(sign<0)c.setLineDash([4,4]);
     c.lineWidth=Math.max(.8,r*.009);c.strokeStyle=sign<0?'#ff9bba9c':tone+'80';c.stroke();c.setLineDash([])
    }
    if(occupied){
     c.save();c.translate(x,cy);c.globalCompositeOperation='lighter';
     for(let i=0;i<42;i++){
      const turn=i*Math.PI/42;
      const width=r*(.18+.48*occupied/12);
      c.beginPath();c.ellipse(0,0,width,width*(.32+Math.sin(turn*3)*.12),turn,0,tau);
      c.strokeStyle=tone+(i%5===0?'34':'15');c.lineWidth=.85;c.stroke()
     }
     c.restore()
    }
    const records=source.records;
    records.forEach(([beat],i)=>{
     const a=i*tau/records.length-Math.PI/2,b=a+tau/records.length;
     const found=world.memory.some(record=>record[0]===beat);
     arc(c,x,cy,r*.78,found?memory:'#7689a340',Math.max(1.5,r*.026),a+.044,b-.044)
    });
    if(world.will){
     halo(c,x,cy,r*.44,'#ebeaffb0');dot(c,x,cy,r*.088,'#fcfaff');
     c.save();c.translate(x,cy);c.scale(1,.13);halo(c,0,0,r*.45,'#fffaff');c.restore()
    }else{
     dot(c,x,cy,r*.12,'#0a1121');arc(c,x,cy,r*.12,'#b3bfd44a')
    }
    for(let i=0;i<12;i++){
     const [px,py]=xy(j,i);
     if(inFlight(i)){
      if(!j)star(c,px,py,size*(.06+.94*flight.p),fresh);
      else arc(c,px,py,size,'#b4d2f173')
     }else if(world.particles.includes(i))star(c,px,py,size,old);
     else if(!j)star(c,px,py,size,fresh);
     else{dot(c,px,py,size,'#091124');arc(c,px,py,size,'#8194af80')}
    }
    const labelY=cy+r*1.22+(small?20:22);
    text(j?'乙 · 重建体':'甲 · 延续体',x,labelY,lit?'#f6faff':'#b3c2d8',`600 ${small?13:15}px "Microsoft YaHei",sans-serif`);
    text(`原粒子 ${original} / 12`,x,labelY+(small?19:21),original?old:'#aab9d1',`${small?11:12}px "Microsoft YaHei",sans-serif`)
   }
   if(flight){
    const u=flight.p*flight.p*(3-2*flight.p);
    for(let i=flight.from;i<flight.to;i++){
     const [a,y]=xy(0,i),[b]=xy(1,i),bend=-Math.cos(angle(i)*2)*r*.25;
     const at=v=>[a+(b-a)*v,y+4*bend*v*(1-v)];
     for(let n=1;n<=12;n++)dot(c,...at(Math.max(0,u-n*.009)),size*(1-n/13),old+'47');
     star(c,...at(u),size,old)
    }
   }
  }
 }
 globalThis.IdentityView={scene}
})();
