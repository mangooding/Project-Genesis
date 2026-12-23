(function(){
 'use strict';
 const {width:W,height:H}=GenesisModel;

 // On a torus each connected region projects to a single interval on each
 // axis. Cut through an unused coordinate to put the whole interval together.
 function cut(used){
  return Math.max(0,used.indexOf(0))
 }
 function measure({cells,area,light},wrap=true){
  if(!cells.length||cells.length!==area)throw new RangeError('Invalid region area');
  let x0=0,y0=0;
  if(wrap){
   const cols=new Uint8Array(W),rows=new Uint8Array(H);
   for(const i of cells){cols[i%W]=1;rows[Math.floor(i/W)]=1}
   x0=cut(cols);y0=cut(rows)
  }
  let sx=0,sy=0,xx=0,yy=0,xy=0;
  for(const i of cells){
   const x=(i%W-x0+W)%W,y=(Math.floor(i/W)-y0+H)%H;
   sx+=x;sy+=y;xx+=x*x;yy+=y*y;xy+=x*y
  }
  // The common covariance divisor cancels. Integer sums avoid round-off
  // differences when the same shape moves to another part of the field.
  xx=area*xx-sx*sx;yy=area*yy-sy*sy;xy=area*xy-sx*sy;
  const total=xx+yy;
  return {a:total?(xx-yy)/total:0,b:total?2*xy/total:0,brightness:light/area}
 }
 function average(values){
  if(!values.length)throw new RangeError('Expected at least one measurement');
  let a=0,b=0,brightness=0;
  for(const v of values){a+=v.a;b+=v.b;brightness+=v.brightness}
  const n=values.length;
  return {a:a/n,b:b/n,brightness:brightness/n}
 }
 const distance=(v,w)=>Math.hypot(v.a-w.a,v.b-w.b)/2;
 globalThis.GenesisShape={measure,average,distance}
})();
