(function(){
 'use strict';
 const {width:W,height:H,limit}=GenesisModel;
 const {fit,ink,glow,text,sky,random}=ConflictView.stars;
 const mint='#89f0d5',gold='#ffc481',muted='#99adc7';
 // A fixed transfer function lets a dim world stay dim. Every field, including
 // the shuffled control, uses exactly the same thresholds and lighting.
 const stops=[
  [0,3,8,18],[.028,6,17,36],[.075,13,38,64],[.14,19,95,116],
  [.19,54,179,168],[.20,128,238,200],[.23,53,156,163],[.29,49,86,115],
  [.315,116,97,94],[.36,251,155,76],[.395,255,218,145],[.47,255,247,216],[1,255,250,227]
 ];
 const palette=Array.from({length:1001},(_,i)=>{
  const l=i/1000,k=Math.max(1,stops.findIndex(s=>s[0]>=l));
  const a=stops[k-1],b=stops[k],r=(l-a[0])/(b[0]-a[0]);
  return a.slice(1).map((v,j)=>v+r*(b[j+1]-v))
 });
 function surface(scale,W=GenesisModel.width,H=GenesisModel.height){
  const img=document.createElement('canvas'),w=img.width=W*scale,h=img.height=H*scale;
  const c=img.getContext('2d'),data=c.createImageData(w,h),buf=data.data;
  const samples=new Float32Array(w*h),r=random(9001),dust=new Uint8Array(w*h);
  for(let i=0;i<dust.length;i++)dust[i]=Math.floor(148*r()**60);
  return (values,wrap)=>{
   for(let y=0;y<h;y++){
    const yy=(y+.5)/scale-.5,j=Math.floor(yy),fy=yy-j;
    const row=(j<0?(wrap?H-1:0):j)*W,row2=(j===H-1?(wrap?0:j):j+1)*W;
    for(let x=0;x<w;x++){
     const xx=(x+.5)/scale-.5,i=Math.floor(xx),fx=xx-i;
     const a=i<0?(wrap?W-1:0):i,b=i===W-1?(wrap?0:i):i+1;
     const top=values[row+a]*(1-fx)+values[row+b]*fx;
     const bottom=values[row2+a]*(1-fx)+values[row2+b]*fx;
     samples[y*w+x]=top+fy*(bottom-top)
    }
   }
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,v=samples[i],p=i*4,col=palette[Math.min(1000,Math.round(v*1000))];
    const diff=(samples[x+1<w?i+1:i]-samples[x?i-1:i]+samples[y+1<h?i+w:i]-samples[y?i-w:i])*scale;
    const lit=1+Math.min(.4,Math.max(-.49,diff*1.24));
    const contour=Math.max(0,1-170*Math.abs(v-.20))*38;
    const patina=dust[i]*Math.min(.97,v*3.3)+contour;
    buf[p]=col[0]*lit+patina;buf[p+1]=col[1]*lit+patina;
    buf[p+2]=col[2]*lit+patina;buf[p+3]=255
   }
   c.putImageData(data,0,0);
   return img
  }
 }
 function scene(canvas,probe){
  let stamp,bg,render,boxes=[];
  canvas.onclick=e=>{
   const b=canvas.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
   boxes.forEach(([left,top,w,h],i)=>{
    if(x>=left&&x<left+w&&y>=top&&y<top+h)probe(i,Math.floor((x-left)*W/w),Math.floor((y-top)*H/h))
   })
  };
  canvas.onkeydown=e=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();probe(0,W/2,H/2)}
  };
  return (fields,wrap,quick=false)=>{
   const size=fit(canvas);if(!size)return;
   const {w,h,d,c}=size,twin=fields.length===2,stack=twin&&w<530,margin=w<520?6:10;
   const scale=quick?2:Math.max(2,Math.min(7,Math.round(Math.min(w/W,h/H)*d)));
   const key=[w,h,d,scale].join('/');
   if(stamp!==key){bg=sky(w,h,d);render=surface(scale);stamp=key}
   c.drawImage(bg,0,0,w,h);boxes=[];
   const span=w/(twin&&!stack?2:1),tall=h/(stack?2:1),cap=twin?29:0;
   const ratio=Math.min((span-margin*2)/W,(tall-margin*2-cap)/H);
   const fw=ratio*W,fh=ratio*H;
   for(const [i,f] of fields.entries()){
    const cx=span*(.5+(stack?0:i)),cy=tall*(.5+(stack?i:0))+cap/2;
    const x=cx-fw/2,y=cy-fh/2;
    boxes.push([x,y,fw,fh]);
    if(twin)text(c,f.name+' · '+f.count+' 个亮区',cx,y-17,w<460?12:14,i?gold:mint,true);
    if(f.peak>0){
     glow(c,cx,cy,Math.max(fw,fh)*.7,'#137c8f30');
     c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
     c.drawImage(render(f.light,f.wrap??wrap),x,y,fw,fh)
    }else{c.fillStyle='#040914';c.fillRect(x,y,fw,fh)}
    c.strokeStyle='#849bbc45';c.lineWidth=.85;c.strokeRect(x,y,fw,fh);
    c.strokeStyle=i?gold:mint;c.lineWidth=1.4;
    for(const u of [0,1])for(const v of [0,1]){
     const px=x+u*fw,py=y+v*fh;
     c.beginPath();c.moveTo(px+(u?-9:9),py);c.lineTo(px,py);c.lineTo(px,py+(v?-9:9));c.stroke()
    }
    if(f.peak<.0001)text(c,!f.mass?'空场':'光已衰减',cx,cy,w<550?12:15,muted);
    else if(f.active===W*H&&f.peak-f.mean<.01)text(c,'均匀发光',cx,cy,14,'#34353c',true)
   }
  }
 }
 function chart(canvas,seek){
  let left,step,now;
  const select=n=>seek(Math.min(limit,Math.max(0,n)));
  function point(e){select(Math.round((e.clientX-canvas.getBoundingClientRect().left-left)/step))}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);point(e)};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))point(e)};
  canvas.onkeydown=e=>{
   const n={Home:0,End:limit,ArrowLeft:now-1,ArrowDown:now-1,ArrowRight:now+1,ArrowUp:now+1}[e.key];
   if(n!==undefined){e.preventDefault();select(n)}
  };
  return (series,compare,t)=>{
   const size=fit(canvas);if(!size)return;
   const {c,w,h}=size,bottom=h-18,top=9;now=t;left=30;step=(w-left-12)/limit;
   const max=Math.max(5,...series.map(f=>f.count),...(compare||[]).map(f=>f.count));
   const x=n=>left+step*n,y=n=>bottom-(bottom-top)*n/max;
   for(const n of [0,max]){
    c.fillStyle='#8197b931';c.fillRect(left,y(n),w-left-10,1);text(c,n,12,y(n),10,muted)
   }
   for(let k=0;k<=limit;k+=20)text(c,k,x(k),h-6,10,muted);
   for(const [j,set] of [series,compare].entries()){
    if(!set?.length)continue;
    c.beginPath();set.forEach((f,i)=>c.lineTo(x(i),y(f.count)));
    c.strokeStyle=j?gold:mint;c.lineWidth=1.8;
    if(j)c.setLineDash([3,3]);c.stroke();c.setLineDash([]);
    if(!j){
     c.lineTo(x(set.length-1),bottom);c.lineTo(x(0),bottom);c.closePath();
     const grad=c.createLinearGradient(0,top,0,bottom);grad.addColorStop(0,'#65efcb40');grad.addColorStop(1,'#65efcb05');
     c.fillStyle=grad;c.fill()
    }
    ink(c,x(t),y(set[t].count),j?2.7:3.6,j?gold:mint)
   }
   c.fillStyle='#d0e0fc9c';c.fillRect(x(t),3,1,bottom-2)
  }
 }
 globalThis.GenesisView={scene,chart,surface}
})();
