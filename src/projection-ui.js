globalThis.installProjection=function(options,readSignal){
'use strict';
const {icon,open,downloadCSV,names,palette,badge}=options;
const $=id=>document.getElementById(id),canvas=$('dScene'),chart=$('dGraph');
const M=ProjectionModel,A=ProjectionAnalysis,scene=new ProjectionView.Scene(canvas);
const solids={cube:[-1,1,1,1],cross:[0,0,0,2],cell24:[1,0,0,1]};
const solidNames={cube:'超立方体',cross:'正十六胞体',cell24:'正二十四胞体'};
const home=()=>({yaw:.55,pitch:.37}),start=()=>({xw:34,yw:-18,zw:22});
const f=(x,d=2)=>x==null?'未知':x!==0&&(Math.abs(x)<.5*10**-d||Math.abs(x)>=1000)?x.toExponential(1):(+x.toFixed(d)).toFixed(d);
const vector=p=>'('+p.map(v=>f(v)).join(', ')+')';
const set=(el,value)=>{if(el.textContent!==String(value))el.textContent=value};
const label=(id,v)=>set($(id),v);
const knobs=[['xw','XW 平面'],['yw','YW 平面'],['zw','ZW 平面'],['level','切片 w']];
let kind='cube',model=M.solid(kind),camera=home(),angles=start(),cut=false,level=0,sample=null;
let active=false,playing=false,frame,last,dir=1,state,readChart;
const point=()=>sample?.point||solids[kind];
const value=k=>k==='level'?level:angles[k];
const steps=k=>k==='level'?[2,.01]:[90,1];
const current=()=>cut?'level':'xw';
$('dKnobs').innerHTML=knobs.map(([k,name])=>{
 const [max,step]=steps(k);
 return `<label class="knob"><span>${name}</span><input aria-label="${name}" type="range" id="d-${k}" min="${-max}" max="${max}" step="${step}"><output id="dv-${k}"></output></label>`
}).join('');
function sync(){
 for(const b of $('dSolids').children)b.setAttribute('aria-pressed',b.dataset.solid===kind);
 for(const b of $('dMode').children)b.setAttribute('aria-pressed',b.dataset.mode===(cut?'cut':'shadow'));
 $('d-level').parentElement.hidden=!cut;
 label('dName',solidNames[kind]);
 label('dFirst',cut?'中心切片':'重合 0°');
 label('dLast',cut?'移到边界':'旋开 90°');
 label('dTitle',cut?'截面记录':'反推第四维');
 label('dChartTitle',cut?'切片顶点数':'两点间距');
 label('dGuide',cut?'点击选择切片 w':'点击改变 XW 角度');
 label('dHint',cut?'拖动 w 穿过几何体。亮线是这一层的切面，暗线是整个物体的投影。':'拖动画面只会移动相机。试试「重合 0°」，再把第四维旋入视野。');
 $('dImport').innerHTML=icon(cut?'eye':sample?'cube':'plane')+(cut?'看完整投影':sample?'换回顶点':'取虚数空间信号');
 $('dPlot').classList.toggle('cutting',cut);
 const key=$('dKey').children;
 set(key[0],cut?'两层之间':'三维投影');set(key[1],cut?'穿过顶点时':'四维原距');
 const max=steps(current())[0];
 chart.setAttribute('aria-valuemin',-max);chart.setAttribute('aria-valuemax',max);
 chart.setAttribute('aria-label',cut?'切片 w 坐标':'XW 平面旋转角度');
 canvas.setAttribute('aria-label',(cut?'三维切片':'双生投影')+'，拖动改变相机方向');
 syncPlay()
}
function syncPlay(){
 const title=playing?'暂停':cut?'扫描切片':'旋转第四维';
 $('dPlay').innerHTML=icon(playing?'pause':'play');
 $('dPlay').setAttribute('aria-label',title);$('dPlay').title=title
}
function metrics(labels,values){
 [...$('dMetrics').children].forEach((el,i)=>{set(el.firstElementChild,labels[i]);set(el.lastElementChild,values[i])})
}
function update(){
 if(!active)return;
 const rotated=model.vertices.map(p=>M.rotate(p,angles));
 const section=cut?M.slice(rotated,model.edges,level):null;
 const pair=A.pair(point(),angles),knots=cut?A.profile(rotated,model.edges):null;
 state={model,rotated,section,pair,camera,cut,level,angles,knots};
 for(const [k] of knobs){
  const n=value(k);$('d-'+k).value=n;
  label('dv-'+k,k==='level'?f(n):n+'°')
 }
 chart.setAttribute('aria-valuenow',value(current()));
 const {actual,visible,fits}=pair;
 let a,b,text;
 if(cut){
  const n=section.vertices.length,m=section.edges.length,r=section.faces.length;
  const max=Math.max(...rotated.map(p=>p[3]));
  label('dCaption','切片  w = '+f(level));
  metrics(['顶点','棱','面'],[n,m,r]);
  a='w = '+f(level);b='|w| ≤ '+f(max);
  text=!n?'切片已穿过整个物体。这一层空无一物，沿 w 轴往回走就能再次遇到它。':
   n===1?'只触到一个顶点。再向外移动一点，整片世界就会消失。':
   r<=1?`边界上只剩${r===1?'一个多边形':'一条棱'}。朝中心移动，观察它怎样长出体积。`:
   `这层有 ${r} 个面。顶点数 − 棱数 + 面数 = ${n} − ${m} + ${r} = ${n-m+r}。试着移到边界。`
 }else{
  const [first,second]=fits;
  label('dCaption',sample?'信号 · '+sample.label:'双生点  A · B');
  metrics(['四维原距','三维投影','可见比例'],[f(actual),f(visible),actual?Math.round(100*first.strength)+'%':'—']);
  a='wₐ = '+f(first.estimate);b='wᵦ = '+f(second.estimate);
  text=first.estimate===null?'两次观测都丢掉了 w。两个点投在同一个位置，仍可能相隔很远。旋开 90° 试试。':
   actual===0?'这一拍的虚部为零，两个点完全重合。回到虚数空间，选取一个虚部非零的时刻。':
   first.strength>.999999?`第四维的差异全部显现。三维间距恰好等于四维间距 ${f(actual)}，现在可以分辨两个点。`:
   `对照零度和当前的两幅投影，能反推出 A、B 原来的 w。${first.strength<.18?'角度太小，微小读数误差也会被放大。':'试着重合它们，看看哪些信息会消失。'}`
 }
 $('dValues').innerHTML=`<b>${a}</b><b>${b}</b>`;label('dExplain',text);
 scene.draw(state);readChart=ProjectionView.graph(chart,state)
}
function stop(){
 playing=false;cancelAnimationFrame(frame);syncPlay()
}
function refresh(){stop();sync();update()}
function change(k,n){
 const [max,step]=steps(k);
 const v=Math.max(-max,Math.min(max,Math.round(n/step)*step));
 if(k==='level')level=+v.toFixed(2);else angles[k]=v;
 update()
}
function tick(now){
 if(!active||!playing)return;
 frame=requestAnimationFrame(tick);
 if(document.hidden||$('dialog').open){last=now;return}
 if(now-last<32)return;
 const k=current(),max=steps(k)[0],s=Math.min(.1,(now-last)/1000);
 if(value(k)*dir>=max-1e-9)dir*=-1;
 change(k,value(k)+dir*s*max*.32);last=now
}
$('dPlay').onclick=()=>{
 if(playing){stop();return}
 playing=true;syncPlay();last=performance.now();frame=requestAnimationFrame(tick)
};
$('dReset').onclick=()=>{
 angles=start();camera=home();cut=false;sample=null;kind='cube';model=M.solid(kind);level=0;dir=1;refresh()
};
$('dCamera').onclick=()=>{camera=home();update()};
$('dFirst').onclick=()=>{
 if(cut)level=0;else angles={xw:0,yw:0,zw:0};
 dir=1;refresh()
};
$('dLast').onclick=()=>{
 if(cut)level=Math.min(2,Math.max(...state.rotated.map(p=>p[3])));
 else angles={xw:90,yw:0,zw:0};
 dir=-1;refresh()
};
$('dImport').onclick=()=>{
 if(cut){cut=false;refresh();return}
 if(sample){sample=null;refresh();return}
 const snap=readSignal();
 if(!snap){
  open('无法配对这两拍','plane','<p>需要相邻两跳都有确定的复振幅。请回到虚数空间，选择路径中间的一拍。如果时间闭环有多解，请先选定一组解。</p>');return
 }
 sample=snap;angles={xw:0,yw:0,zw:0};dir=1;refresh()
};
for(const b of $('dSolids').children)b.onclick=()=>{kind=b.dataset.solid;model=M.solid(kind);sample=null;refresh()};
for(const b of $('dMode').children)b.onclick=()=>{cut=b.dataset.mode==='cut';refresh()};
for(const [k] of knobs)$('d-'+k).oninput=e=>{stop();change(k,+e.target.value)};
function zoom(){
 const on=document.body.classList.toggle('dFull');
 $('dZoom').innerHTML=icon(on?'shrink':'expand');
 $('dZoom').setAttribute('aria-label',on?'还原四维视图':'放大四维视图')
}
$('dZoom').onclick=zoom;
function drag(el,move){
 let start;
 el.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  el.setPointerCapture(e.pointerId);
  start={x:e.clientX,y:e.clientY,...camera};move(e,start)
 };
 el.onpointermove=e=>{if(start&&el.hasPointerCapture(e.pointerId))move(e,start)};
 el.onlostpointercapture=()=>{start=null}
}
drag(canvas,(e,p)=>{
 camera.yaw=p.yaw+(e.clientX-p.x)*.011;camera.pitch=p.pitch+(e.clientY-p.y)*.011;
 scene.draw(state)
});
drag(chart,e=>{
 if(playing)stop();
 const r=chart.getBoundingClientRect(),hit=readChart(e.clientX-r.left,e.clientY-r.top);
 if(hit.knot!==undefined){level=hit.knot;update()}
 else change(current(),hit.value)
});
chart.onkeydown=e=>{
 const k=current(),[max,step]=steps(k);
 const moves={ArrowLeft:-step,ArrowRight:step,ArrowUp:step,ArrowDown:-step,Home:-max-value(k),End:max-value(k)};
 if(Object.hasOwn(moves,e.key)){e.preventDefault();stop();change(k,value(k)+moves[e.key])}
};
document.addEventListener('keydown',e=>{
 if(!active||$('dialog').open)return;
 if(e.key==='Escape'&&document.body.classList.contains('dFull'))zoom();
 if(e.code==='Space'&&!['BUTTON','INPUT','SELECT'].includes(document.activeElement.tagName)){e.preventDefault();$('dPlay').click()}
});
const observer=new ResizeObserver(()=>{if(active)update()});
observer.observe(canvas);observer.observe(chart);
function activate(on){
 if(!on&&document.body.classList.contains('dFull'))zoom();
 active=on;$('projectionLab').hidden=!on;
 if(on)refresh();else stop()
}
function help(){
 open('四维投影 · 思想实验','cube',`<div class="noticebox">如果我们只能看到三维的影子，两个重合的点会是同一个吗？点「重合 0°」，再点「旋开 90°」。留意四维原距一直不变。</div>
 <h3>转动相机，还是转动世界？</h3><p>拖动画面只改变观看三维影子的方向。滑杆按 XW、YW、ZW 的顺序旋转四维坐标，再丢掉 w。图表中的距离取自三维坐标，与屏幕上两点相隔的像素数无关。播放键来回扫描 XW，点下方曲线可以选取角度。</p>
 <h3>让两拍信号变成一个点</h3><p>「取虚数空间信号」读取上一跳与这一拍的两个复数 (x + iy, z + iw)。它们共同定义 A = (x, y, z, w)。把第二个复数取共轭，就得到镜像 B = (x, y, z, −w)。再点「旋开 90°」显出原本看不见的虚部。取样只保留当时的读数，几何体作为参照。</p>
 <h3>如果整个宇宙只活在某一层</h3><p>选「三维切片」，沿 w 轴扫描。切片只保留与该层相交的部分。图上金点标出切片穿过原顶点的时刻，点在两层之间可以查看其他截面。顶点数、棱数和面数只统计切片。</p>
 <p class="fine">四维空间由两对实数坐标构成。投影、截面与反演按几何计算。把物理世界设想成它的影子属于虚构。</p>`,570)
}
$('dProof').onclick=()=>{
 const {pair,section,rotated}=state;
 if(cut){
  const [lo,hi]=[Math.min,Math.max].map(fn=>fn(...rotated.map(p=>p[3])));
  open('一条棱怎样留下一个点','cube',`<div class="noticebox">旋转后顶点的 w 范围为 ${f(lo,4)} 至 ${f(hi,4)}，当前切片在 ${f(level,4)}。</div>
  <p>取每条棱的两端 P 和 Q。若这一层在两个端点之间，插值得到交点，再取前三个坐标。整条棱都在切片上时保留两个端点。</p>
  <div class="dMath">t = (w − P.w) / (Q.w − P.w)<br>交点 = P + t (Q − P)</div>
  <p>重合的交点合并后得到 ${section.vertices.length} 个点。取凸包并合并共面的多边形，得到 ${section.edges.length} 条棱、${section.faces.length} 个面。</p>`,510);
  return
 }
 const {origins,probes,fits}=pair,{v,offset,delta,estimate,strength,error}=fits[0];
 open('从两次投影找回 w','cube',`<div class="noticebox">${sample?'取样 '+sample.label+'，两次复振幅合成':'选取一对顶点，原始坐标为'} A = ${vector(point())}。B 只翻转最后一项的符号。下面的反推只使用投影和旋转角度。</div>
 <h3>第一幅影子</h3><p>零度时，A 和 B 都在 ${vector(origins[0])}。把未知的 w 暂设为零，经过当前旋转后投到 ${vector(offset)}。</p>
 <h3>第二幅影子</h3><p>当前 A 在 ${vector(probes[0])}，B 在 ${vector(probes[1])}。把第四维单位向量做同样的旋转和投影得到 v。A 相对上述零值预测的位移为 Δ。</p>
 <div class="dMath">v = ${vector(v)}<br>Δ = ${vector(delta)}<br>|v| = ${f(strength,4)}<br>Δ = w v</div>
 <p>${estimate===null?'当 v 为零时，任意 w 都能产生相同的影子，无法唯一求解。':'w = (Δ · v) / (v · v)。由此算出 A 的 w 为 '+f(estimate)+'，B 的 w 为 '+f(fits[1].estimate)+'。A 的拟合残差为 '+f(error<1e-12?0:error)+'。'}</p>`,540)
};
$('dTeam').onclick=()=>{
 const {pair,section,rotated}=state;
 const {strength,delta,v,estimate}=pair.fits[0],n=section?.vertices.length;
 const axis=v.map(Math.abs).indexOf(Math.max(...v.map(Math.abs)));
 const limit=Math.max(...rotated.map(p=>p[3]));
 const rows=cut?[
  ['交点',`从 ${model.edges.length} 条棱与这一层的交点出发，去重后还剩 ${n} 个。`],
  ['不存在的世界',`检验「每一层都有物质」。这次物体只延伸到 |w| = ${f(limit,4)}。${n?'试着越过这个范围。':'当前切片已是反例。'}`],
  ['镜像',`这个物体中心对称。已知这一层有 ${n} 个顶点，我预测相反的 w 也有 ${n} 个。`],
  ['扫描',`若每次前进 0.01，可跨过很窄的区间。金点取自实际顶点高度，可以显示滑杆跳过的变化。`],
  ['复核',section.faces.length>1?`用顶点、棱和面交叉检查，V − E + F = ${n-section.edges.length+section.faces.length}。`:'截面没有包围三维体积，不能套用封闭多面体的检验。']
 ]:[
  ['几何反演',estimate===null?'这次旋转无法将 w 带入三维。':`用三轴共同拟合，A 的 w 为 ${f(estimate)}，B 的 w 为 ${f(pair.fits[1].estimate)}。`],
  ['零假设',`假设 A 的 w 为零。实际投影与预测相差 ${f(Math.hypot(...delta))}。${Math.hypot(...delta)>1e-9?'无噪声条件下可以排除这个假设。':'还无法排除这个假设。'}`],
  ['读数的不确定性',`假设 w 的先验服从标准正态分布，三轴噪声独立且服从标准差 0.05 的零均值正态分布，则后验标准差为 ${f(1/Math.hypot(1,strength/.05),3)}。`],
  ['单轴测量',estimate===null?'三个坐标对 w 都没有响应。':`优先读 ${'XYZ'[axis]} 轴，每单位 w 在该轴位移 ${f(v[axis],3)}，单轴反算为 ${f(delta[axis]/v[axis])}。`],
  ['独立复核',estimate===null?'建议把 XW 旋到 90° 再观测一次。':`由投影间距除以可见比例得到 ${f(pair.visible/strength)}。与四维原距 ${f(pair.actual)} 对照。`]
 ];
 open('五位研究者 · 四维投影','group',rows.map(([title,text],i)=>`<div class="iReview" style="--tone:${palette[i]}">${badge(i)}<div><b>${names[i]} · ${title}</b><p>${text}</p></div></div>`).join(''),545)
};
function save(){
 const {pair,section}=state;
 const cfg=[solidNames[kind],angles.xw,angles.yw,angles.zw];
 const rows=[['几何体','XW_deg','YW_deg','ZW_deg',...(cut?['切片w','顶点数','棱数','面数','顶点序号','x','y','z']:['来源','点','原x','原y','原z','原w','投影x','投影y','投影z','反推w','四维原距','三维投影间距'])]];
 if(cut){
  const base=[...cfg,level,section.vertices.length,section.edges.length,section.faces.length];
  if(section.vertices.length)section.vertices.forEach((p,i)=>rows.push([...base,i+1,...p]));
  else rows.push([...base,null,null,null,null])
 }else pair.probes.forEach((p,i)=>rows.push([...cfg,sample?.label||'顶点','AB'[i],...pair.origins[i],point()[3]*(i?-1:1),...p,pair.fits[i].estimate,pair.actual,pair.visible]));
 downloadCSV('Genesis-Projection.csv',rows)
}
return {activate,help,save}
};
