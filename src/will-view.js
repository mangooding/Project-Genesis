(function(){
 'use strict';
 const tau=2*Math.PI,colors=['#ffc478','#61e7d7'];
 const vertexColors=['#ffe59c','#95b5ff','#d6a1ff'];
 const mix=([x,y],[a,b],t)=>[x+(a-x)*t,y+(b-y)*t];
 function dot(c,x,y,r,ink){
  c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 function glow(c,x,y,r,ink){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,ink);g.addColorStop(1,ink.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function line(c,p,q,color,width=1){
  c.lineWidth=width;c.strokeStyle=color;c.beginPath();c.moveTo(...p);c.lineTo(...q);c.stroke()
 }
 function background(w,h,d,points,cx,cy,rad){
  const layer=document.createElement('canvas');layer.width=Math.round(w*d);layer.height=Math.round(h*d);
  const c=layer.getContext('2d');c.scale(d,d);c.fillStyle='#060a14';c.fillRect(0,0,w,h);
  let seed=9064;const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};
  for(let i=0;i<Math.min(2100,w*h/330);i++){
   c.globalAlpha=.14+rand()*.55;dot(c,rand()*w,rand()*h,.18+rand()**4*1.15,'#d9e6ff')
  }
  c.globalAlpha=1;c.globalCompositeOperation='lighter';
  const size=Math.min(rad,w*.31);
  glow(c,cx,cy,size*1.6,'#29437c3b');
  c.save();c.translate(cx,cy);c.scale((points[2][0]-cx)/(.866*rad),1);
  for(let i=0;i<3;i++){
   const col=vertexColors[i];
   c.save();c.rotate((i-1)*tau/3);
   for(let j=0;j<14;j++){
    c.beginPath();c.ellipse(0,0,rad*(1.45+j*.021),rad*(.34+j*.021),.18+j*.028,0,tau);
    c.lineWidth=.65;c.strokeStyle=col+(j===6?'45':'12');c.stroke()
   }
   for(let j=0;j<1300;j++){
    const a=tau*rand(),offset=(rand()+rand()-1)*.22;
    const x=Math.cos(a)*(1.6+offset)*rad,y=Math.sin(a)*(.47+offset)*rad;
    c.globalAlpha=(.14+rand()**3*.62)*(Math.abs(x)>rad*.75?1:.4);
    dot(c,.94*x-.34*y,.34*x+.94*y,.2+rand()**4*1.2,col)
   }
   c.globalAlpha=1;c.restore()
  }
  for(let i=0;i<5;i++){
   c.beginPath();c.arc(0,0,rad*[.33,.67,1,1.03,1.13][i],0,tau);c.lineWidth=i===2?1.3:.7;
   c.strokeStyle=i===2?'#85baff5e':'#839bee35';c.stroke()
  }
  for(let j=0;j<120;j++){
   c.rotate(tau/120);line(c,[rad*1.03,0],[rad*(j%10===0?1.1:1.06),0],'#a7beff61',.9)
  }
  c.restore();
  for(let i=0;i<3;i++){
   const a=points[i],b=points[(i+1)%3],p=points[(i+2)%3],col=vertexColors[i];
   glow(c,...a,rad*.8,col+'26');
   const edge=c.createLinearGradient(...a,...b);edge.addColorStop(0,col);edge.addColorStop(1,vertexColors[(i+1)%3]);
   c.globalAlpha=.65;line(c,a,b,edge,1.4);c.globalAlpha=1;
   for(let k=1;k<9;k++)line(c,mix(a,b,k/9),mix(a,p,k/9),col+'22',.8);
   c.setLineDash([3,5]);line(c,a,mix(b,p,.5),col+'62',.8);c.setLineDash([]);
   glow(c,...a,22,col+'b5');glow(c,...a,9,col+'ce');dot(c,...a,3,'#ffffff')
  }
  c.globalCompositeOperation='source-over';
  c.font=`600 ${w<500?12:14}px "Microsoft YaHei",sans-serif`;
  c.textBaseline='middle';c.textAlign='center';
  for(const [i,text] of ['争取亮度','辨认自我','抑制回声'].entries()){
   const [x,y]=points[i],ty=y+(i===0?-19:24);
   c.lineWidth=5;c.strokeStyle='#090e1b';c.strokeText(text,x,ty);
   c.fillStyle=vertexColors[i];c.fillText(text,x,ty)
  }
  return layer
 }
 function scene(canvas){
  let bg,key;
  return function(rounds){
   const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio||1);
   if(!w||!h)return;
   const stamp=[w,h,d].join('-'),small=w<500;
   const top=Math.max(85,h*.184),bottom=Math.max(111,h*.234);
   const rad=Math.max(50,Math.min((h-top-bottom)/1.5,w*.34));
   const half=Math.min(w*.33,rad*1.35),cx=w/2,cy=(top+h-bottom)/2+rad*.25;
   const points=[[cx,cy-rad],[cx-half,cy+rad*.5],[cx+half,cy+rad*.5]];
   if(stamp!==key){
    key=stamp;canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
    bg=background(w,h,d,points,cx,cy,rad)
   }
   const c=canvas.getContext('2d');
   c.setTransform(d,0,0,d,0,0);c.drawImage(bg,0,0,w,h);
   function place(weights){
    const sum=weights.reduce((a,b)=>a+b,0);
    if(!sum)return [cx,cy];
    return [0,1].map(axis=>weights.reduce((v,p,i)=>v+points[i][axis]*(p/sum),0))
   }
   const coords=[0,1].map(i=>rounds.map(round=>place(round.results[i].priorities)));
   const tips=coords.map(path=>path.at(-1));
   const distance=Math.hypot(tips[0][0]-tips[1][0],tips[0][1]-tips[1][1]);
   for(let i=0;i<2;i++){
    const col=colors[i],path=coords[i],tip=tips[i],goal=rounds.at(-1).results[i].state.goal;
    const focus=points[['light','self','quiet'].indexOf(goal)];
    c.save();c.globalCompositeOperation='lighter';
    c.globalAlpha=.48;line(c,tip,focus,col,2.4);
    for(let k=1;k<path.length;k++){
     c.globalAlpha=.15+.75*(k/path.length);
     line(c,path[k-1],path[k],col,1.7);dot(c,...path[k-1],2.5,col)
    }
    c.restore()
   }
   const radius=small?10:12;
   // Overlapping decisions share a two-tone marker. The plotted positions stay exact.
   if(distance<1){
    const [x,y]=tips[0];
    glow(c,x,y,42,'#defaffac');dot(c,x,y,radius+7,'#081526');
    for(let i=0;i<2;i++){
     c.beginPath();c.arc(x,y,radius+6,i*Math.PI,Math.PI*(i+1));c.strokeStyle=colors[i];c.lineWidth=2;c.stroke()
    }
    c.font='600 12px "Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText('甲乙',x,y);
    return
   }
   for(let i=0;i<2;i++){
    const [x,y]=tips[i],col=colors[i];
    const dx=distance<radius*3?(i===0?-1:1)*(radius+6):0;
    glow(c,x,y,40,col+'99');dot(c,x,y,3,'#fff');
    if(dx)line(c,[x,y],[x+dx,y],col);
    dot(c,x+dx,y,radius+1,col);dot(c,x+dx,y,radius-1,'#081122');
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.font=`600 ${radius+1}px "Microsoft YaHei",sans-serif`;
    c.fillText(i?'乙':'甲',x+dx,y)
   }
  }
 }
 globalThis.WillView={scene}
})();
