(() => {
'use strict';
const colors=['#64efce','#ba9aff'],gold='#ffca80',muted='#93a4bc',eps=1e-10;
function layout(canvas){
 const w=canvas.clientWidth,h=canvas.clientHeight,left=w<380?35:43;
 const dx=(w-left-9)/64,lane=(h-20)/2;
 return {w,h,left,dx,lane,x:i=>left+(i+.5)*dx}
}
function pick(canvas,clientX,clientY){
 const {w,h,left,dx,lane}=layout(canvas),rect=canvas.getBoundingClientRect();
 const col=((clientX-rect.left)*w/rect.width-left)/dx;
 return {side:(clientY-rect.top)*h/rect.height<lane?'A':'B',t:Math.max(0,Math.min(63,Math.floor(col)))}
}
function draw(canvas,{data,reference,side,t,source,resolved}){
 const {w,h,left,dx,lane,x}=layout(canvas);
 if(dx<=0||lane<20)return;
 const c=canvas.getContext('2d'),dpr=Math.min(2,window.devicePixelRatio||1);
 if(canvas.width!==Math.round(w*dpr))canvas.width=Math.round(w*dpr);
 if(canvas.height!==Math.round(h*dpr))canvas.height=Math.round(h*dpr);
 c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
 c.font='11px Consolas,monospace';c.textAlign='center';c.textBaseline='middle';
 function line(x1,y1,x2,y2,color,width=1){
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 function label(value,u,v,color=muted){
  c.fillStyle=color;c.fillText(value,u,v)
 }
 // Keep a single scale for both lanes, even when the source is suppressed.
 const lanes=['a','b'].map(key=>data[key].map((z,i)=>resolved?.[key]?.t===i?resolved[key]:z));
 const peak=Math.max(1,...lanes.flat().map(z=>z.abs),
  ...(reference?[...reference.a,...reference.b].map(z=>Math.abs(z.projection)):[]));
 const unit=10**Math.floor(Math.log10(peak)),limit=Math.ceil(peak/unit-1e-12)*unit;
 const radius=lane*.5-8,scale=radius/limit,bar=Math.min(9,dx*.54),dot=Math.min(3.1,dx*.39);
 const cursor=x(t),active=side==='A'?0:1,selected=colors[active];
 for(let i=0;i<64;i+=8)line(x(i),0,x(i),lane*2,'#263140');
 c.fillStyle=selected+'19';c.fillRect(cursor-dx*.5,active*lane,dx,lane);
 line(cursor,0,cursor,lane*2,'#b5c7e058');
 line(cursor,active*lane,cursor,(active+1)*lane,selected+'bd',1.4);
 lanes.forEach((values,row)=>{
  const key=row?'b':'a',name=row?'B':'A',color=colors[row],zero=(row+.5)*lane;
  line(left,zero,w-9,zero,color+'47');
  label(name,left/2,zero,color);
  if(lane>=45){
   c.setLineDash([3,4]);
   for(const sign of [1,-1]){
    const y=zero-sign*radius;
    line(left,y,w-9,y,'#344052a8');label((sign>0?'+':'−')+limit,left/2,y)
   }
   c.setLineDash([])
  }
  values.forEach((z,i)=>{
   const u=x(i),ref=reference?.[key][i],chosen=resolved?.[key]?.t===i;
   if(chosen){
    c.fillStyle=color+'30';c.fillRect(u-dx*.5,row*lane,dx,lane)
   }
   if(z.status==='inconsistent'){
    const r=Math.min(4,dx*.4);
    for(const d of [-1,1])line(u-r,zero-d*r,u+r,zero+d*r,'#ff708d',1.6)
   }else if(z.status==='free'&&!chosen){
    const r=Math.min(2.6,dx*.35);
    c.beginPath();c.moveTo(u-r,zero);c.lineTo(u,zero-2.8);c.lineTo(u+r,zero);c.lineTo(u,zero+2.8);
    c.closePath();c.strokeStyle='#8191ad8f';c.lineWidth=1;c.stroke()
   }else if(z.abs>0){
    if(Math.abs(z.projection)>eps){
     c.fillStyle=color;c.fillRect(u-bar/2,zero,bar,-scale*z.projection)
    }
    c.beginPath();c.arc(u,zero-z.abs*scale,dot,0,Math.PI*2);
    c.fillStyle='#0b1420';c.fill();c.strokeStyle=color;c.lineWidth=1.4;
    c.shadowBlur=5;c.shadowColor=color;c.stroke();c.shadowBlur=0
   }
   if(ref?.status==='ok'&&(z.projection===null||Math.abs(ref.projection-z.projection)>eps)){
    const bw=Math.min(dx*.86,bar+3);
    c.strokeStyle=gold;c.lineWidth=1;
    if(Math.abs(ref.projection)>eps)c.strokeRect(u-bw/2,zero,bw,-scale*ref.projection);
    else line(u-bw/2,zero,u+bw/2,zero,gold,1.6)
   }
  });
  if(source?.side===name){
   const sx=x(source.t),y=row*lane;
   c.fillStyle=gold;c.beginPath();c.moveTo(sx-4,y);c.lineTo(sx+4,y);c.lineTo(sx,y+5);c.fill()
  }
 });
 for(const i of (w<440?[0,16,32,48,63]:[0,8,16,24,32,40,48,56,63])){
  if(Math.abs(x(i)-cursor)>21)label(i,x(i),h-8)
 }
 label(t,cursor,h-8,selected)
}
globalThis.ImaginaryChart={draw,pick};
})();
