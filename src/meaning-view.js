(function(){
 'use strict';
 const colors=['#c8a3ff','#56dfe8'];
 function dot(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill()
 }
 function halo(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
 function backdrop(w,h,d){
  const sky=document.createElement('canvas');sky.width=Math.round(w*d);sky.height=Math.round(h*d);
  const c=sky.getContext('2d');c.scale(d,d);c.fillStyle='#070b16';c.fillRect(0,0,w,h);
  halo(c,w*.25,h*.25,w*.52,'#54398a4d');halo(c,w*.8,h*.76,w*.53,'#12567842');
  let n=870;
  const random=()=>{n=n*16807%2147483647;return n/2147483647};
  for(let i=0;i<Math.min(2400,w*h/390);i++){
   c.globalAlpha=.11+random()*.58;
   dot(c,w*random(),h*random(),.22+1.05*random()**5,'#ddebff')
  }
  return sky
 }
 function scene(canvas,onSelect){
  const c=canvas.getContext('2d');
  let sky,left,step;
  const choose=e=>{
   if(!step)return;
   const px=e.clientX-canvas.getBoundingClientRect().left;
   onSelect(1+Math.max(0,Math.min(11,Math.round((px-left)/step))))
  };
  canvas.onpointerdown=e=>{
   if(e.button!==0||!e.isPrimary)return;
   canvas.setPointerCapture(e.pointerId);choose(e)
  };
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))choose(e)};
  canvas.onkeydown=e=>{
   const t=+canvas.getAttribute('aria-valuenow');
   const target={ArrowLeft:t-1,ArrowRight:t+1,Home:1,End:12,ArrowUp:t+1,ArrowDown:t-1}[e.key];
   if(target!==undefined){e.preventDefault();onSelect(Math.min(12,Math.max(target,1)))}
  };
  return (data,horizon)=>{
   const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio||1,2);
   if(!w||!h)return;
   const small=w<500,top=small?103:114,bottom=h-(small?97:108);
   left=small?33:52;step=(w-left-(small?22:40))/11;
   const right=left+11*step,x=i=>left+step*i,mark=horizon-1;
   if(!sky||canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
    sky=backdrop(w,h,d);canvas.width=sky.width;canvas.height=sky.height
   }
   c.setTransform(d,0,0,d,0,0);c.drawImage(sky,0,0,w,h);
   const all=data.flat(),min=Math.min(...all),max=Math.max(...all);
   const tick=Math.max(1,Math.ceil((max-min)/4)),low=Math.max(0,Math.floor(min-tick*.4));
   const high=low+tick*Math.max(3,Math.ceil((max-low)/tick));
   const y=v=>bottom-(v-low)/(high-low)*(bottom-top);
   c.font=`${small?10:12}px Consolas, monospace`;c.textBaseline='middle';c.textAlign='right';
   c.lineWidth=1;
   for(let j=low;j<=high;j+=tick){
    c.fillStyle='#9fadc5';c.fillText(j,left-11,y(j));
    c.fillStyle='#acbcff21';c.fillRect(left,y(j),right-left,1)
   }
   c.textAlign='center';
   for(let i=0;i<12;i++){
    c.fillStyle=i===mark?'#e4e8ff40':'#94a8e714';c.fillRect(x(i),top-9,1,bottom-top+18);
    if(i===mark)dot(c,x(i),bottom+23,small?10:12,'#dbc7ff');
    c.fillStyle=i===mark?'#19122b':'#abbcd6';c.fillText(i+1,x(i),bottom+23)
   }
   // Both paths use the same running averages as the table. Each strand
   // meets every measured point, with no vertical overshoot on the main line.
   function trace(row,offset){
    c.beginPath();c.moveTo(left,y(row[0]));
    for(let i=1;i<row.length;i++){
     const a=y(row[i-1]),b=y(row[i]);
     c.bezierCurveTo(x(i-1)+.39*step,a+offset,x(i)-.39*step,b+offset,x(i),b)
    }
    c.stroke()
   }
   c.save();c.globalCompositeOperation='lighter';
   data.forEach((row,k)=>{
    const color=colors[k];
    c.strokeStyle=color+'0b';c.lineWidth=1;
    for(let j=-10;j<=10;j++)trace(row,j*Math.min(2,step*.043));
    c.shadowBlur=13;c.shadowColor=color;c.strokeStyle=color+'de';c.lineWidth=2;
    if(k)c.setLineDash([5,4]);
    trace(row,0);c.setLineDash([]);c.shadowBlur=0;
    row.forEach((v,i)=>{
     halo(c,x(i),y(v),i===mark?32:12,color+'57');
     dot(c,x(i),y(v),i===mark?4:2.4,color)
    })
   });
   c.restore();
   const a=y(data[0][mark]),b=y(data[1][mark]);
   c.lineWidth=1;c.strokeStyle='#f0e5ff';
   for(const py of new Set([a,b])){
    c.beginPath();c.arc(x(mark),py,8,0,Math.PI*2);c.stroke()
   }
   if(Math.abs(a-b)>22){
    c.strokeStyle='#e4e7ffaf';c.setLineDash([2,3]);c.beginPath();
    c.moveTo(x(mark),Math.min(a,b)+9);c.lineTo(x(mark),Math.max(a,b)-9);c.stroke();c.setLineDash([])
   }
  }
 }
 globalThis.MeaningView={scene}
})();
