(function(){
 'use strict';
 const labels=['始终在','中途消失','从未存在'],keys=['stay','gone','never'];
 const light='#70eedf',dark='#ff94bf',gold='#ffca84',skyBlue='#abc9ff';
 const tau=2*Math.PI;
 function fmt(v){
  if(!v)return '0';
  return (v<0?'−':'+')+(Math.abs(v)<.00005?Math.abs(v).toExponential(1):Math.abs(v).toFixed(4))
 }
 function dot(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill()
 }
 function ring(c,x,y,r,color,width=1){
  c.beginPath();c.arc(x,y,r,0,tau);c.lineWidth=width;c.strokeStyle=color;c.stroke()
 }
 function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function background(w,h,d){
  const sky=document.createElement('canvas');
  sky.width=Math.round(w*d);sky.height=Math.round(h*d);
  const c=sky.getContext('2d');c.scale(d,d);
  c.fillStyle='#060c17';c.fillRect(0,0,w,h);
  glow(c,.27*w,.65*h,.54*w,'#263f7a62');
  glow(c,.81*w,.27*h,.44*w,'#11636a44');
  let n=1111;const rand=()=>{n=n*16807%2147483647;return n/2147483647};
  for(let i=0;i<Math.min(2800,w*h/273);i++){
   c.globalAlpha=.12+rand()*.56;
   dot(c,rand()*w,rand()*h,.2+rand()**5*1.1,'#dbedff')
  }
  return sky
 }
 // Keep each star in the same place across all three histories.
 function layout({edges,node,observer}){
  const ids=new Set([0,node,observer]),route=[0];
  for(const [a,b] of edges){ids.add(a);ids.add(b)}
  for(const a of route){
   for(const [i,j] of edges){
    const b=i===a?j:j===a?i:null;
    if(b!==null&&!route.includes(b))route.push(b)
   }
  }
  for(const i of ids)if(!route.includes(i))route.push(i);
  return [...route.filter(i=>i!==observer),observer]
 }
 function scene(canvas,pick){
  const c=canvas.getContext('2d'),name=RelationView.label;
  let sky,targets=[];
  canvas.onclick=e=>{
   const rect=canvas.getBoundingClientRect();
   const found=targets.find(p=>Math.hypot(p.x-e.clientX+rect.left,p.y-e.clientY+rect.top)<p.radius);
   if(found)pick(found.id)
  };
  return (input,sim,t,phase=0)=>{
   const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio||1);
   if(!w||!h)return;
   if(!sky||canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
    sky=background(w,h,d);canvas.width=sky.width;canvas.height=sky.height
   }
   c.setTransform(d,0,0,d,0,0);c.drawImage(sky,0,0,w,h);
   const {node,observer,cut,edges,mask}=input;
   const narrow=w<545,tiny=w<370,ids=layout(input);
   const left=narrow?26:Math.min(124,w*.17),right=w-(narrow?26:Math.min(135,w*.19));
   const top=narrow?78:86,lane=(h-top-74)/3,space=(right-left)/(ids.length-1);
   const x=id=>left+space*ids.indexOf(id),radius=Math.min(9,space*.22,lane*.106);
   const text=(s,x,y,color,size,align='center',mono=false)=>{
    c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
    c.font=`${mono?600:500} ${size}px ${mono?'Consolas,monospace':'"Microsoft YaHei",sans-serif'}`;c.fillText(s,x,y)
   };
   targets=[];
   keys.forEach((key,j)=>{
    const row=sim[key][t],center=top+lane*(j+.5)+(narrow?2:0);
    const removed=j===2||j===1&&t>=cut;
    const y=id=>center-Math.sin(Math.PI*ids.indexOf(id)/(ids.length-1))*Math.min(16,lane*.14);
    const ink=row[observer]<0?dark:row[observer]?light:'#92a7c1';
    const labelY=narrow?top+j*lane+1:center;
    text(labels[j],narrow?14:18,labelY,j===1?gold:'#c6d8ee',narrow?12:14,'left');
    text((narrow?name(observer)+'  ':'')+fmt(row[observer]),w-(narrow?14:20),labelY,ink,narrow?13:16,'right',true);
    if(j){c.fillStyle='#adc4ff17';c.fillRect(14,top+j*lane-(narrow?12:0),w-28,1)}
    for(const [a,b,sign] of edges){
     if(removed&&(a===node||b===node))continue;
     const xa=x(a),ya=y(a),xb=x(b),yb=y(b);
     const bend=Math.abs(xb-xa)>1.1*space?Math.min(40,lane*.37)*((a+b)%2?1:-1):0;
     const mx=(xa+xb)*.5,my=(ya+yb)*.5+bend;
     const negative=sign<0&&!(mask&2);
     c.beginPath();c.moveTo(xa,ya);c.quadraticCurveTo(mx,my,xb,yb);
     if(negative)c.setLineDash([4,4]);
     c.strokeStyle=negative?'#ea98bdab':'#7896bb91';c.lineWidth=1.4;c.stroke();c.setLineDash([]);
     if(!phase||t>=12)continue;
     for(const source of [a,b]){
      const dest=source===a?b:a;
      if(!row[source]||((mask&4)&&sim[key].slice(0,t+1).some(f=>f[dest])))continue;
      const u=source===a?phase:1-phase,v=1-u;
      const px=xa*v*v+2*mx*u*v+xb*u*u,py=ya*v*v+2*my*u*v+yb*u*u;
      const tone=(mask&2)||row[source]*sign>0?light:dark;
      glow(c,px,py,13,tone+'aa');dot(c,px,py,2.4,tone)
     }
    }
    for(const id of ids){
     const px=x(id),py=y(id),v=row[id],r=radius;
     const col=id===node?gold:id===observer?light:skyBlue;
     if(id&&id!==node)targets.push({x:px,y:py,id,radius:Math.min(19,space*.48)});
     if(id===node&&removed){
      c.setLineDash(j===1?[4,3]:[1,4]);ring(c,px,py,r+4,j===1?gold:'#718296',1.5);c.setLineDash([]);
      if(j===1){
       c.beginPath();
       for(let k=0;k<11;k++){
        const a=k*tau/11,rad=r*(1.6+Math.sin(k*7)*.7);
        dot(c,px+Math.cos(a)*rad,py+Math.sin(a)*rad,.55+k%3*.32,'#ffcf9099')
       }
      }
     }else{
      const shade=v?(v>0?light:dark):col,size=v?r:r*.68;
      glow(c,px,py,v?Math.min(58,lane*.5):2.7*r,shade+(v?'80':'3b'));
      if(id===observer||id===node)ring(c,px,py,r+4,col+'ab',1.2);
      if(v){
       const ray=Math.min(4*r,space*.48);
       c.save();c.translate(px,py);c.scale(1,.085);glow(c,0,0,ray,shade+'d9');c.restore();
       ring(c,px,py,r+7+Math.abs(v)*r,shade+'56')
      }
      const g=c.createRadialGradient(px-size*.3,py-size*.35,0,px,py,size);
      g.addColorStop(0,v?'#ffffff':shade);g.addColorStop(.55,v?shade:'#45617d');g.addColorStop(1,v?shade+'95':'#112136');
      dot(c,px,py,size,g);ring(c,px,py,size,shade+'99')
     }
     text(name(id),px,py+Math.min(lane*(narrow?.23:.29),26),id===node&&j===2?'#8193aa':col,tiny?10:narrow?11:12,'center',true)
    }
   })
  }
 }
 globalThis.ExistenceView={scene,labels,keys,fmt}
})();
