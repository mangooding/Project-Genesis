(function(){
 'use strict';
 const tau=Math.PI*2,cyan='#71ecdf',violet='#c3a2ff',gold='#f8c37a';
 const tone=v=>v>0?cyan:v<0?violet:'#8899c6';
 function prepare(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio||1,2);
  const pw=Math.round(w*d),ph=Math.round(h*d);
  if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph}
  const c=canvas.getContext('2d');
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
  return {c,w,h,d}
 }
 function rng(start){
  let seed=start;
  return ()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
 }
 function disc(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 function ring(c,r,color,width=1,start=0,end=tau){
  c.lineWidth=width;c.strokeStyle=color;c.beginPath();c.arc(0,0,r,start,end);c.stroke()
 }
 function halo(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function ray(c,x,y,u,v,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
 }
 // Reuse the stationary sky, including both banks of filaments, across beats.
 function sky(w,h,d,cy,r){
  const layer=document.createElement('canvas');
  layer.width=Math.round(w*d);layer.height=Math.round(h*d);
  const c=layer.getContext('2d'),rnd=rng(7301);
  c.scale(d,d);c.translate(w/2,cy);
  c.fillStyle='#060914';c.fillRect(-w/2,-cy,w,h);
  halo(c,-w*.28,0,r*2.25,'#3b287b4d');halo(c,w*.25,0,r*2.4,'#11607550');
  for(let i=0;i<Math.min(2500,w*h/400);i++){
   const x=(rnd()-.5)*w,y=rnd()*h-cy;
   c.globalAlpha=.12+rnd()*.65;disc(c,x,y,rnd()**3*1.1+.2,'#dce0ff')
  }
  c.globalAlpha=1;
  const span=Math.min(w*.39,r*2.94),sweep=w*.55;
  const gradient=c.createLinearGradient(-sweep,0,sweep,0);
  for(const [t,col] of [[0,'#7756ce00'],[.16,'#9a7afb'],[.43,'#ded9ff'],[.63,'#b6f8fc'],[.85,'#4ecad0'],[1,'#389bb100']])gradient.addColorStop(t,col);
  c.globalCompositeOperation='lighter';
  for(const sign of [-1,1]){
   for(let j=0;j<82;j++){
    const a=(rnd()-.5)*.55,b=(rnd()-.5)*.38,phase=rnd()*tau;
    const thickness=j<5?.05:1;
    c.lineWidth=j===0?1.5:.3+rnd()*.55;
    c.globalAlpha=j<5?.27:.025+rnd()*.09;
    c.strokeStyle=gradient;c.beginPath();
    for(let k=0;k<=140;k++){
     const x=(k/70-1)*sweep,f=x/span;
     const y=sign*r*(Math.cos(Math.min(1.45,Math.abs(f))*Math.PI/2)*1.04+thickness*(a*Math.sin(f*3+phase)+b*Math.cos(f*6+phase)));
     c.lineTo(x,y)
    }
    c.stroke()
   }
   for(let j=0;j<1550;j++){
    const f=rnd()*2.5-1.25,x=span*f,delta=(rnd()+rnd()+rnd()-1.5)*(.15+rnd()*.52);
    const y=sign*r*(Math.cos(f*Math.PI/2)*1.04+delta);
    c.globalAlpha=.12+rnd()*.6;disc(c,x,y,.16+rnd()**4*1.18,x<0?violet:cyan)
   }
  }
  c.globalAlpha=1;
  for(const s of [-1,1]){
   const x=s*span,col=s<0?violet:cyan;
   halo(c,x,0,r*.36,col+'88');halo(c,x,0,r*.12,col+'e0');
   ray(c,x-r*.28,0,x+r*.28,0,col,.65);ray(c,x,-r*.12,x,r*.12,col,.65);
   disc(c,x,0,1.9,'#eeffff')
  }
  return layer
 }
 function eye(canvas){
  let background,key;
  return (trace,index,value)=>{
   const {c,w,h,d}=prepare(canvas);if(!w||!h)return;
   const top=Math.max(64,h*.13),bottom=Math.max(104,h*.225);
   const cy=(h+top-bottom)/2,r=Math.max(42,Math.min(w*.232,(h-top-bottom)*.443));
   const id=[w,h,d].join('-');
   if(id!==key){key=id;background=sky(w,h,d,cy,r)}
   c.drawImage(background,0,0,w,h);c.save();c.translate(w/2,cy);
   const v=trace[index],col=tone(v),rnd=rng(813);
   const peak=Math.max(1,...trace.map(Math.abs));
   halo(c,0,0,1.75*r,col+'26');
   disc(c,0,0,.985*r,'#0b0d20');
   const iris=c.createRadialGradient(0,0,r*.39,0,0,r);
   for(const [t,s] of [[0,'#050712'],[.12,'#213455'],[.46,'#172746'],[.81,'#342d58'],[1,'#0c1023']])iris.addColorStop(t,s);
   disc(c,0,0,r,iris);
   const step=tau/12;
   // Each wedge is tied to a single measured beat, with the first at twelve o'clock.
   for(let j=0;j<12;j++){
    const angle=step*j-Math.PI/2,sign=tone(trace[j]),energy=Math.sqrt(Math.abs(trace[j])/peak);
    c.save();c.rotate(angle);
    c.globalCompositeOperation='lighter';
    for(let i=0;i<98;i++){
     const a=(rnd()-.5)*step,s=Math.cos(a),t=Math.sin(a);
     const inner=r*(.4+rnd()*.19),outer=r*(.62+rnd()*.305);
     c.globalAlpha=(.1+energy*.56+(index===j?.22:0))*(.18+rnd()*.78);
     c.lineWidth=.25+rnd()*.84;c.strokeStyle=rnd()>.28?sign:'#998bee';
     c.beginPath();c.moveTo(s*inner,t*inner);
     c.quadraticCurveTo(r*.68,r*(t*.7+(rnd()-.5)*.085),s*outer,t*outer);c.stroke();
     if(i%3===0)disc(c,s*outer,t*outer,rnd()*.94,sign)
    }
    c.globalAlpha=1;c.globalCompositeOperation='source-over';
    ring(c,r*.948,sign+'81',.8,-step/2+.03,step/2-.03);
    ring(c,r,sign+(energy?'f0':'54'),1+energy*2.7,-step/2+.023,step/2-.023);
    if(j===index){
     ring(c,r*1.066,'#ffffff',1.5,-.18,.18);halo(c,r*1.065,0,12,sign+'c7');
     disc(c,r*1.065,0,2.6,'#fff')
    }
    c.restore()
   }
   for(let j=0;j<120;j++){
    c.rotate(tau/120);ray(c,.83*r,0,(j%10===0?.927:.858)*r,0,'#c3e9ff66',.8)
   }
   halo(c,0,0,.71*r,col+'9a');
   disc(c,0,0,r*.458,'#060b18');ring(c,.454*r,col+'dc',1.4);ring(c,r*.4,col+'28',1);
   c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';
   const size=Math.min(28,r*(value.length>6?.14:.18));
   c.font=`600 ${size}px Consolas, monospace`;c.fillText(value,0,0,r*.74);
   c.restore()
  }
 }
 function axes(w){const left=w<440?52:76;return {left,unit:(w-left-6)/12}}
 function indexAt(canvas,e){
  const {left,unit}=axes(canvas.clientWidth);
  return Math.max(0,Math.min(11,Math.floor((e.clientX-canvas.getBoundingClientRect().left-left)/unit)))
 }
 function plot(canvas,traces,index){
  const {c,w,h}=prepare(canvas);if(!w||!h)return;
  const {left,unit}=axes(w),row=(h-23)/3;
  const peak=Math.max(...traces.filter(Boolean).flat().map(Math.abs))||1,width=Math.min(unit*.46,23);
  c.textBaseline='middle';
  c.fillStyle='#b0c0ff12';c.fillRect(left+index*unit,1,unit,h-1);
  const colors=[gold,cyan,violet];
  traces.forEach((trace,j)=>{
   const y=(j+.5)*row+1,col=colors[j];
   c.font=`${w<440?11:12}px "Microsoft YaHei",sans-serif`;c.textAlign='left';c.fillStyle=col;
   c.fillText(['自身预测','正相','反相'][j],1,y);
   ray(c,left,y,w-6,y,'#344052',1);
   c.textAlign='center';
   if(!trace){
    const center=left+6*unit;
    c.fillStyle='#101620';c.fillRect(center-49,y-10,98,20);c.fillStyle='#93a4c0';c.fillText('等待反相试探',center,y);return
   }
   trace.forEach((v,i)=>{
    const x=left+(i+.5)*unit,dy=-(row*.41)*(v/peak);
    c.globalAlpha=i===index?1:.74;
    if(v){
     c.fillStyle=col+'88';c.fillRect(x-width/2,y,width,dy);
     ray(c,x-width/2,y+dy,x+width/2,y+dy,col,2)
    }else disc(c,x,y,1.6,col);
    c.globalAlpha=1
   })
  });
  c.font='12px Consolas,monospace';
  for(let i=0;i<12;i++){c.fillStyle=i===index?'#fff':'#9baec5';c.fillText(i+1,left+(i+.5)*unit,h-9)}
 }
 globalThis.AwarenessView={eye,indexAt,plot}
})();
