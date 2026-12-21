(function(){
 'use strict';
 const tau=2*Math.PI,old='#82beff',fresh='#ffb17c',neg='#fa82c0';
 function fit(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio||1,2);
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
  }
  const c=canvas.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);return {w,h,d,c}
 }
 const point=(c,x,y,r,fill)=>{c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,tau);c.fill()};
 function halo(c,x,y,r,tint){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,tint);g.addColorStop(1,tint.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
 function stroke(c,a,b,color,weight=1,dash=[]){
  c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=color;c.lineWidth=weight;c.setLineDash(dash);c.stroke();c.setLineDash([])
 }
 function seed(n){return ()=>{n=n*16807%2147483647;return n/2147483647}}
 function cosmos(w,h,d,r,cy){
  const image=document.createElement('canvas');image.width=w*d;image.height=h*d;
  const c=image.getContext('2d'),rand=seed(1705);
  c.scale(d,d);c.fillStyle='#070a14';c.fillRect(0,0,w,h);
  for(let j=0;j<Math.min(w*h/420,1750);j++){
   c.globalAlpha=rand()*.55+.05;point(c,w*rand(),h*rand(),.28+rand()**4,'#e6eeff')
  }
  c.globalAlpha=1;
  for(const [cx,col,secondary] of [[w*.25,old,'#9173fe'],[w*.75,fresh,'#ef6655']]){
   c.save();c.translate(cx,cy);const rnd=seed(8206);
   halo(c,0,0,1.72*r,col+'2c');
   const sphere=c.createRadialGradient(-.26*r,-.4*r,0,0,0,r);
   sphere.addColorStop(0,col+'13');sphere.addColorStop(.84,'#090d1fbb');sphere.addColorStop(.98,col+'40');sphere.addColorStop(1,col+'10');
   point(c,0,0,r,sphere);
   c.lineWidth=.8;
   for(const angle of [-.55,.55]){
    c.save();c.rotate(angle);
    for(let k=0;k<9;k++){
     const a=k*tau/18;
     c.strokeStyle=col+'22';c.beginPath();c.ellipse(0,0,r,r*Math.abs(Math.cos(a)),0,0,tau);c.stroke()
    }
    c.restore()
   }
   c.rotate(-.36);
   c.globalCompositeOperation='lighter';
   for(let k=0;k<24;k++){
    c.beginPath();c.strokeStyle=(k%2?col:secondary)+(k===2?'b2':'26');
    c.ellipse(0,0,r*(1.25+k*.013),r*(.39+.018*k),.13*Math.sin(k*.3),0,tau);c.stroke()
   }
   for(let k=0;k<1700;k++){
    const a=tau*rnd(),offset=(rnd()+rnd()-1)*.15;
    const x=1.35*r*Math.cos(a)*(1+offset),y=.49*r*Math.sin(a)*(1+offset)+offset*r*.44;
    const bright=rnd()**5;
    c.globalAlpha=.11+bright*.7;
    point(c,x,y,.22+bright*(.44+r*.003),k%3?col:secondary)
   }
   c.globalAlpha=1;
   for(const a of [0,Math.PI]){
    const x=r*1.355*Math.cos(a),y=r*.5*Math.sin(a);
    halo(c,x,y,r*.24,col+'b0');halo(c,x,y,r*.06,col);point(c,x,y,1.65,'#ffffff')
   }
   c.restore()
  }
  const grad=c.createLinearGradient(0,cy-r,0,cy+r);
  grad.addColorStop(0,'#798cc300');grad.addColorStop(.5,'#a6b5d27d');grad.addColorStop(1,'#798cc300');
  stroke(c,[w/2,cy-r],[w/2,cy+r],grad);
  return image
 }
 const layout=[[-.74,0],[0,-.6],[0,-.07],[-.36,.54],[.36,.54],[-.7,-.53],
               [.74,0],[.65,-.61],[.7,.56],[-.7,.60],[0,.88],[.12,.26]];
 const widthOf=(n)=>n&&Math.abs(n)<.0005?n.toExponential(1):n.toFixed(3);
 const signed=n=>(n>0?'+':'')+widthOf(n);
 const score=n=>n.toFixed(3).replace(/0$/,'');
 function scene(canvas){
  let bg,key;
  return function({initial,current,generation,edges,beat,phase}){
   const {c,w,h,d}=fit(canvas);if(!w||!h)return;
   const mobile=w<480,top=mobile?83:Math.max(77,h*.17),bottom=82;
   const cy=(h+top-bottom)/2,r=Math.max(36,Math.min(w*.158,(h-top-bottom-64)/2.18));
   const stamp=[w,h,d].join('/');
   if(stamp!==key){bg=cosmos(w,h,d,r,cy);key=stamp}
   c.drawImage(bg,0,0,w,h);c.textAlign='center';c.textBaseline='middle';
   const pts=layout.map(([x,y])=>[x*r,y*r]);
   const visible=new Set([0,6]);for(const [a,b] of edges){visible.add(a);visible.add(b)}
   for(const [world,cx,col,tag] of [[initial,w*.25,old,'初始世界'],[current,w*.75,fresh,`第 ${generation} 代`]]){
    c.save();c.translate(cx,cy);
    const values=(phase===1?world.plusFrames:world.minusFrames)[beat];
    const pos=values[6];
    const cap=mobile?12:Math.min(18,Math.max(14,w*.017));
    c.fillStyle=col;c.font=`600 ${cap}px "Microsoft YaHei",sans-serif`;
    c.fillText(`${tag}  ·  ${score(world.score)} 分`,0,-r-22,w*.45);
    c.fillStyle='#d7dfef';c.font=`${cap}px Consolas,monospace`;
    c.fillText(`B0  ${signed(pos)}`,0,r+22);
    for(const [a,b,sign] of edges){
     const flip=sign<0&&!(world.mask&2);
     const ink=flip?neg:col;
     stroke(c,pts[a],pts[b],'#030717ba',4);
     stroke(c,pts[a],pts[b],ink+'d8',1.4,flip?[4,4]:[]);
     if(flip){
      const x=(pts[a][0]+pts[b][0])/2,y=(pts[a][1]+pts[b][1])/2;
      point(c,x,y,6,'#33182e');stroke(c,[x-3,y],[x+3,y],neg,1.7)
     }
    }
    for(const i of visible){
     const [x,y]=pts[i],v=values[i],light=Math.sqrt(Math.abs(v)),ink=v<0?neg:col;
     const star=i===0||i===6,sz=(star?.059:.033)*r+1.35;
     halo(c,x,y,sz*3+r*.57*light,ink+(light?'bf':'52'));
     if(star||v){
      c.strokeStyle=ink;c.lineWidth=1;c.beginPath();c.arc(x,y,sz+3+light*3,0,tau);c.stroke()
     }
     point(c,x,y,sz+1.5,'#0b1020');point(c,x,y,sz,ink+(light?'ff':'b0'));
     if(v){point(c,x,y,sz*.8*light,'#fff');halo(c,x,y,sz*1.9,'#ffffffaf')}
     if(star){
      c.font=`600 ${mobile?10:12}px Consolas,monospace`;
      c.lineWidth=3;c.strokeStyle='#0b1020';c.fillStyle='#fff';
      c.strokeText(i?'B0':'A0',x,y+sz+15);c.fillText(i?'B0':'A0',x,y+sz+15)
     }
    }
    c.restore()
   }
  }
 }
 const axes=w=>({left:37,step:(w-52)/11});
 function timeAt(canvas,e){
  const {left,step}=axes(canvas.clientWidth);
  return Math.max(1,Math.min(12,1+Math.round((e.clientX-canvas.getBoundingClientRect().left-left)/step)))
 }
 function graph(canvas,a,b,beat){
  const {c,w,h}=fit(canvas);if(!w||!h)return;
  const {left,step}=axes(w),x=i=>left+i*step,mid=(h-15)/2;
  const peak=Math.max(...a.map(Math.abs),...b.map(Math.abs))||1;
  const y=v=>mid-(mid-12)*v/peak;
  c.textAlign='right';c.textBaseline='middle';c.font='11px Consolas,monospace';
  for(const v of [-peak,0,peak]){
   stroke(c,[left,y(v)],[w-15,y(v)],v?'#263146':'#46546c');
   c.fillStyle='#a3b1c9';c.fillText(v?v.toFixed(2):'0',left-7,y(v),29)
  }
  c.textAlign='center';
  for(let i=0;i<12;i++){
   c.fillStyle=i===beat-1?'#fff':'#94a5c0';c.fillText(i+1,x(i),h-7)
  }
  stroke(c,[x(beat-1),4],[x(beat-1),h-19],'#cedaff88',1,[3,3]);
  for(const [series,color,base] of [[a,old,true],[b,fresh,false]]){
   c.beginPath();c.setLineDash(base?[6,4]:[]);c.strokeStyle=color;c.lineWidth=base?2:1.7;
   series.forEach((v,i)=>c.lineTo(x(i),y(v)));c.stroke();c.setLineDash([]);
   series.forEach((v,i)=>{const size=base?4.2:2.5;point(c,x(i),y(v),i===beat-1?size+2:size,color)})
  }
 }
 globalThis.LawsView={scene,graph,timeAt,signed,score}
})();
