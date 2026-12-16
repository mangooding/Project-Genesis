(() => {
 'use strict';
 const {rotate,shadow,cutPoints}=ProjectionModel;
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 const diff=(a,b)=>a.map((x,i)=>x-b[i]);
 // The inputs are two 3D measurements and a known rotation. Never read the original w.
 function recover(origin,observed,angles){
  const project=p=>rotate(p,angles).slice(0,3);
  const offset=project([...origin,0]),v=project([0,0,0,1]),delta=diff(observed,offset);
  const strength=Math.hypot(...v);
  const estimate=strength<1e-10?null:dot(delta,v)/dot(v,v);
  const error=Math.hypot(...delta.map((d,i)=>d-v[i]*(estimate??0)));
  return {offset,v,delta,strength,estimate,error}
 }
 function pair(point,angles){
  const copy=[...point.slice(0,3),-point[3]];
  const origins=shadow([point,copy]);
  const probes=shadow([point,copy].map(p=>rotate(p,angles)));
  const fits=probes.map((p,i)=>recover(origins[i],p,angles));
  return {origins,probes,fits,actual:Math.abs(2*point[3]),visible:Math.hypot(...diff(...probes))}
 }
 // Between two consecutive vertex heights the same edges meet the slice.
 // At a vertex several crossings can coincide. Keep those isolated values.
 function profile(vertices,edges){
  const heights=[-2,2,...vertices.map(p=>Math.min(2,Math.max(-2,p[3])))].sort((a,b)=>a-b);
  const count=w=>cutPoints(vertices,edges,w).length;
  const knots=heights.filter((h,i)=>!i||h-heights[i-1]>1e-9);
  return knots.map((w,i)=>({w,at:count(w),after:i+1<knots.length?count((w+knots[i+1])/2):null}))
 }
 globalThis.ProjectionAnalysis={recover,pair,profile};
})();
