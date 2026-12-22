globalThis.installEmergence=function(options,boundary){
 'use strict';
 const {icon,open,close,downloadCSV,names,palette,badge}=options;
 const $=id=>document.getElementById(id),M=EmergenceModel,V=EmergenceView;
 const {width:w,height:h}=M,limit=240,canvas=$('emScene');
 const draw=V.scene(canvas),plot=V.chart($('emChart'),limit,seek);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const cases=[
  ['双生旋涡','先看一条光带怎样卷出两个方向相反的旋涡，再从同一拍切断所有联系。','pair',54],
  ['只有一次的浪潮','从中心点亮一小片星。波到达边缘之后，还会有新的光出现吗？','dot',15],
  ['碎星群岛','五处闪光和五片冷却区交错。看看不同的旋涡能否在同一片星群里维持。','scatter',54],
  ['旋涡的前夜','回到第 0 拍。把一条光带放在冷却区上方，用下一拍追踪两端的变化。','pair',0],
  ['无人响应','还是那条光带，提高点亮门槛。试着调低门槛，看波能否再次传开。','pair',14,9],
  ['亲手点亮','在空白星群上画一段亮线，再沿一侧涂一层冷却区。点「演化」，看它会长成什么。','empty',0]
 ];
 let active=false,running=false,frame,last,end,worlds,rule,initial,source,origin;
 let t,cut,world,point,draft,pen,tail;
 const clamp=(n,max)=>Math.max(0,Math.min(n,max));
 const state=age=>age===0?'静息':age===1?'刚亮':'冷却';
 const current=()=>worlds[world][t];
 const record=cells=>({cells,...M.stats(cells,rule)});
 function compare(){
  // Both worlds share the same history through the intervention.
  const branch=worlds[0].slice(0,cut+1),off={...rule,connected:false};
  for(let j=cut+1;j<=limit;j++){
   const prev=branch[j-1];
   branch.push(prev.active||prev.cooling?record(M.step(prev.cells,off)):prev)
  }
  worlds[1]=branch
 }
 function compute(){
  stop();
  const cells=initial.map(a=>Math.min(a,rule.recovery));
  const linked=[record(cells)];
  for(let j=1;j<=limit;j++){
   const prev=linked[j-1];
   linked.push(prev.active||prev.cooling?record(M.step(prev.cells,rule)):prev)
  }
  worlds=[linked];compare();render()
 }
 function begin(cells,name,beat,threshold=M.defaults.threshold,info=''){
  initial=cells;rule={...M.defaults,threshold};t=beat;cut=0;world=0;
  source=name;origin=info;point={x:53,y:40};compute()
 }
 function preset(i){
  const [name,,kind,beat,threshold]=cases[i];
  begin(M.seed(kind),name,beat,threshold);
  if(kind==='empty')edit()
 }
 function playLabel(){
  $('emPlay').innerHTML=icon(running?'pause':'play');
  $('emPlay').setAttribute('aria-label',running?'暂停演化':t===limit?'从头播放':'播放演化')
 }
 function stop(){running=false;cancelAnimationFrame(frame);playLabel()}
 function seek(n){
  if(draft)return;
  stop();t=clamp(n,limit);render()
 }
 function tick(now){
  if(!running||!active)return;
  if(document.hidden||$('dialog').open){stop();return}
  if(now-last>=(reduced.matches?260:100)){
   last=now;t++;
   if(t>=end)stop();
   render()
  }
  if(running)frame=requestAnimationFrame(tick)
 }
 function play(until=limit){
  stop();if(t===limit)t=0;
  end=until;last=performance.now();running=true;playLabel();render();frame=requestAnimationFrame(tick)
 }
 function probe(){
  const {cells}=current(),{x,y}=point,i=y*w+x,a=cells[i];
  const lit=M.neighbors(cells,x,y),off=world===1&&t>=cut;
  V.local($('emLocal'),cells,rule.recovery,point);
  $('emCoord').textContent=`星 (${x+1}, ${y+1}) · ${state(a)}`;
  $('emSignals').textContent=`邻居亮了 ${lit} 颗，收到 ${off?0:lit} 个信号`;
  const next=t<limit?worlds[world][t+1].cells[i]:M.step(cells,{...rule,connected:!off})[i];
  $('emFate').textContent=next===1?'达到门槛，下一拍点亮':next===0?(a?'下一拍恢复静息':'下一拍保持静息'):
   `还要冷却 ${rule.recovery-next+1} 拍`
 }
 function report(){
  const {active:lit,cooling,cores}=current(),n=cores.length;
  const paired=n===2&&cores[0].sign!==cores[1].sign;
  let title,reason;
  if(world&&t>=cut){
   title=t===cut?'信号从下一拍起中断':cooling?'星群只剩余光':'星群已完全沉寂';
   reason=`第 ${cut} 拍结束时切断联系。`+(t===cut?'两份星群此刻完全相同。再走一拍，看还有没有新星点亮。':
    `此刻还有 ${cooling} 颗在冷却，${lit} 颗刚亮。同一拍，保持联系的星群有 ${worlds[0][t].active} 颗刚亮。`)
  }else if(!lit){
   title=cooling?'最后一圈余光':'没有新的光了';
   reason=`刚亮的星为零，${cooling} 颗还在冷却。没有新的信号，星群无法自行重启。试着回到第 0 拍，降低门槛或改画初态。`
  }else if(paired){
   let start=t;
   while(start>0){
    const prev=worlds[0][start-1],p=prev.cores;
    if(!prev.active||p.length!==2||p[0].sign===p[1].sign)break;
    start--
   }
   title=`一正一负，已持续 ${t-start+1} 拍`;
   reason=`每颗星都留在原地，只有亮起的位置在变。第 ${start} 拍起，连续检测到两个方向相反的相位核。试试切断联系。`
  }else if(n){
   title=`星群中出现了 ${n} 个相位核`;
   reason=`${lit} 颗星刚亮，${cooling} 颗在冷却。沿小方格一圈，状态也能绕一圈。继续播放，看看这些核能维持多久。`
  }else{
   title=t?'信号在传播，还没有相位核':'最初只给一次信号';
   reason=`${lit} 颗星刚亮，${cooling} 颗在冷却。静息的星只要同时收到至少 ${rule.threshold} 个信号，下一拍就会点亮。观察光带的边缘。`
  }
  $('emFinding').textContent=title;$('emReason').textContent=reason;
  $('emTest').textContent=world?'看相连的世界':!lit||t===limit?'回到第 0 拍':'从此刻断联'
  $('emFlip').textContent=world?'相连':'断联';
  $('emFlip').disabled=!world&&(!lit||t===limit);
  $('emFlip').setAttribute('aria-label',world?'看相连的世界':'从此刻断联')
 }
 function redraw(){
  if(!active||!worlds)return;
  const f=current();
  if(draft)draw(draft,[],rule.recovery,null);else draw(f.cells,f.cores,rule.recovery,point);
  plot(worlds,t,cut)
 }
 function render(){
  const f=current();
  $('emSource').textContent=source;$('emBeat').textContent=`第 ${t} 拍`;
  $('emBack').disabled=t===0;$('emNext').disabled=t===limit;
  $('emThreshold').value=rule.threshold;$('emThresholdVal').textContent=rule.threshold+' 颗';
  $('emCool').value=rule.recovery-1;$('emCoolVal').textContent=rule.recovery-1+' 拍';
  for(const b of $('emWorlds').children)b.setAttribute('aria-pressed',+b.dataset.world===world);
  $('emCaption').textContent=draft?'拖动画笔 · 完成后从第 0 拍演化':
   `${world?`第 ${cut} 拍后断联`:'始终相连'} · ${f.active} 刚亮 · ${f.cooling} 冷却`;
  $('emOn').textContent=worlds[0][t].active;$('emOff').textContent=worlds[1][t].active;
  $('emChart').setAttribute('aria-valuenow',t);
  $('emChart').setAttribute('aria-valuetext',`第 ${t} 拍，相连 ${worlds[0][t].active} 颗，断联对照 ${worlds[1][t].active} 颗`);
  canvas.setAttribute('aria-label',draft?'拖动画笔，方向键移位，空格落笔':`第 ${t} 拍，${f.active} 颗刚亮，${f.cooling} 颗冷却，${f.cores.length} 个相位核。点按星群或用方向键移动探针`);
  report();probe();redraw()
 }

 $('emPlay').onclick=()=>running?stop():play();
 $('emStart').onclick=()=>{t=0;play()};
 $('emBack').onclick=()=>seek(t-1);$('emNext').onclick=()=>seek(t+1);
 $('emFlip').onclick=$('emTest').onclick=()=>{
  stop();
  canvas.scrollIntoView({block:'nearest'});
  if(world){world=0;render();return}
  if(!current().active||t===limit){seek(0);return}
  cut=t;compare();world=1;
  const until=Math.min(limit,cut+rule.recovery);
  if(reduced.matches)seek(until);else play(until)
 };
 $('emWorlds').onclick=e=>{
  if(e.target.dataset.world!==undefined){world=+e.target.dataset.world;seek(t)}
 };
 $('emThreshold').oninput=e=>{rule.threshold=+e.target.value;compute()};
 $('emCool').oninput=e=>{rule.recovery=+e.target.value+1;compute()};
 $('emReset').onclick=()=>preset(0);
 $('emLoad').onclick=()=>{
  const snap=boundary.snapshot(),cells=M.seed('empty'),rows=[];
  snap.states.forEach((s,i)=>{
   const values=[s.sense,s.memory,s.will];
   rows.push((i?'乙':'甲')+'（'+values.map(v=>Number(v.toPrecision(4))).join('，')+'）');
   values.forEach((value,j)=>{
    if(!value)return;
    const radius=2+Math.round(4*Math.min(1,Math.abs(value)));
    const cx=i?95:48,cy=17+23*j;
    for(let y=-radius;y<=radius;y++)for(let x=-radius;x<=radius;x++){
     if(x*x+y*y<=radius*radius)cells[(cy+y)*w+cx+x]=value>0?1:2
    }
   })
  });
  begin(cells,`13 边界 · 第 ${snap.t} 拍`,0,M.defaults.threshold,rows.join('，'))
 };
 function zoom(){
  const full=document.body.classList.toggle('emFull');
  $('emZoom').setAttribute('aria-label',full?'退出放大':'放大星群');
  $('emZoom').innerHTML=icon(full?'shrink':'expand')
 }
 $('emZoom').onclick=zoom;
 document.addEventListener('keydown',e=>{
  if(!active||e.key!=='Escape'||$('dialog').open)return;
  if(draft)finish(false);else if(document.body.classList.contains('emFull'))zoom()
 });
 function choosePen(n){
  pen=n;
  for(const b of $('emPens').children)b.setAttribute('aria-pressed',+b.dataset.pen===n)
 }
 function editing(on){
  $('emBar').hidden=on;$('emBrush').hidden=!on;$('emCases').disabled=on;
  for(const id of ['emRules','emPlot','emReport'])$(id).inert=on;
  canvas.classList.toggle('drawing',on);tail=null
 }
 function edit(){
  stop();draft=current().cells.slice();choosePen(1);editing(true);render();
  canvas.scrollIntoView({block:'nearest'})
 }
 function finish(commit){
  const next=draft;draft=null;editing(false);
  if(commit){
   initial=next;source='手绘星群';origin='';cut=t=world=0;compute();
   if(!reduced.matches)play()
  }else render()
 }
 $('emEdit').onclick=edit;
 $('emPens').onclick=e=>{if(e.target.dataset.pen!==undefined)choosePen(+e.target.dataset.pen)};
 $('emCancel').onclick=()=>finish(false);
 $('emRun').onclick=()=>finish(true);
 function paint(p){
  const prev=tail||p,n=Math.max(1,Math.ceil(Math.hypot(p.x-prev.x,p.y-prev.y)));
  for(let k=1;k<=n;k++){
   const cx=Math.round(prev.x+(p.x-prev.x)*k/n),cy=Math.round(prev.y+(p.y-prev.y)*k/n);
   for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
    if(i*i+j*j<=5&&cx+i>=0&&cx+i<w&&cy+j>=0&&cy+j<h)draft[(cy+j)*w+cx+i]=pen
   }
  }
  tail=p;draw(draft,[],rule.recovery,null)
 }
 canvas.onpointerdown=e=>{
  const p=V.pick(canvas,e);if(!p)return;
  if(draft){canvas.setPointerCapture(e.pointerId);tail=null;point=p;paint(p)}
  else{point=p;probe();redraw()}
 };
 canvas.onpointermove=e=>{
  if(!draft||!canvas.hasPointerCapture(e.pointerId))return;
  const p=V.pick(canvas,e);
  if(p)paint(p);else tail=null
 };
 canvas.onkeydown=e=>{
  if(draft&&e.key===' '){e.preventDefault();tail=null;paint(point);return}
  const move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(!move)return;
  e.preventDefault();point={x:clamp(point.x+move[0],w-1),y:clamp(point.y+move[1],h-1)};
  if(draft)draw(draft,[],rule.recovery,point);else{probe();redraw()}
 };
 $('emCases').onclick=()=>{
  stop();
  open('涌现 · 思想实验','star','<div class="qStories" id="emStories">'+cases.map(([title,desc],i)=>`<button data-case="${i}"><b>0${i+1}</b><span>${title}<small>${desc}</small></span>${icon('right')}</button>`).join('')+'</div><p class="fine">选择场景会重置本页的初态和规则，其他维度保持原样。</p>');
  $('emStories').onclick=e=>{const b=e.target.closest('button');if(b){close();preset(+b.dataset.case)}}
 };
 function method(){
  return `<h3>每颗星只看邻居</h3>
   <p>${w} × ${h} 个位置固定不动。每颗星看周围 5 × 5 的方格，去掉自身和四角，最多能收到 20 个信号。边缘之外没有邻居。全体按上一拍的状态同步更新。</p>
   <div class="dMath">静息且收到 ≥ ${rule.threshold} 个信号 → 点亮 1 拍 → 冷却 ${rule.recovery-1} 拍 → 静息</div>
   <p>只有刚亮的星发信号。冷却中即使收到信号也无法点亮。断联只把收到的信号数改为零，冷却过程继续。</p>
   <h3>怎样找到旋涡中心？</h3>
   <p>把静息、刚亮、依次冷却看作一圈，共 ${rule.recovery+1} 个阶段。沿 2 × 2 方格顺时针走一圈，相邻两格取较短的相位差，正好半圈保留原方向。累积为正或负一整圈，便用 ＋ 或 − 标记相位核。超过 24 个核时只统计数量。</p>
   <p class="fine">相位核只用于读图，不参与传播。冷却的余迹也可能短暂产生相位核。判断波是否还在传播，要同时看连续多拍的点亮数。</p>`
 }
 $('emMath').onclick=()=>{stop();open('涌现 · 从局部到整体','emergence',method(),585)};
 $('emProof').onclick=()=>{
  stop();
  const rows=worlds.map((history,j)=>{
   const {active,cooling,cores}=history[t],plus=cores.filter(p=>p.sign>0).length;
   return `<tr><th>${j?'断联对照':'始终相连'}</th><td>${active}</td><td>${cooling}</td><td>${w*h-active-cooling}</td><td>${plus} / ${cores.length-plus}</td></tr>`
  }).join('');
  open(`第 ${t} 拍 · 两个世界`,'chart',`<p>${source}。两个世界在第 ${cut} 拍结束时仍逐格相同，之后仅对照组切断所有联系。</p>
   <table id="emReadings"><thead><tr><th>星群</th><th>刚亮</th><th>冷却</th><th>静息</th><th>核 ＋ / −</th></tr></thead><tbody>${rows}</tbody></table>
   <div class="dMath">每行刚亮、冷却、静息合计 ${w*h} 颗</div>
   <p>白金色表示刚亮，青色到紫色为冷却，暗点为静息。图中小框对应右侧探针。切换世界时，探针仍指向同一颗星。</p>${origin?`<p>感知、记忆、意志的初始读数依次为${origin}。</p>`:''}`,555)
 };
 $('emTeam').onclick=()=>{
  stop();
  const rows=[
   ['位置与波速','选一颗星逐拍看。它从未移动，前一颗星发出的信号却能让更远的星接着亮起。'],
   ['切断联系',`如果图案需要信号接力，那么第 ${cut} 拍后断联，对照组下一拍就应有 0 颗刚亮。可以用导出的逐拍记录检验。`],
   ['多看几拍',`这一拍记录了 ${current().cores.length} 个相位核。单凭一帧无法判断旋涡是否稳定，也要观察后续的点亮数。`],
   ['改一个条件','先保留点亮门槛，只延长冷却时间，观察光带间距。恢复初始后再单独改变门槛。'],
   ['整体的身份','第 54 拍的旋涡和第 80 拍的旋涡，还是同一个吗？试着追踪相位核，再比较不同时刻组成旋臂的星。']
  ];
  open('五位研究者 · 涌现','group',rows.map(([title,value],i)=>`<div class="iReview" style="--tone:${palette[i]}">${badge(i)}<div><b>${names[i]} · ${title}</b><p>${value}</p></div></div>`).join(''),545)
 };

 function help(){
  stop();
  open('涌现维度 · 谁在指挥旋涡？','emergence',`<div class="noticebox">点「从头看」，观察光带两端怎样卷起。等旋涡出现后点「从此刻断联」，再点「看相连的世界」，比较同一拍的两种结果。</div>
   <p>点按星群移动金框，或选中画面后用方向键逐格移动。探针方框标记中央的星，周围是它能接收信号的邻居。白金色表示刚亮，青到紫表示冷却，暗点表示静息。</p>
   <p>下图青线显示相连世界每拍刚亮的星数。橙色虚线从断联时刻开始，此前两组完全相同。默认在第 0 拍结束时断联。点按、拖动或用方向键选择拍号。改动规则会从相同初态重新推演。</p>
   <h3>自己创造初态</h3><p>点「手绘初态」可在当前画面上涂画。用「点亮」画一条线，在一侧涂上「冷却」，点「演化」从第 0 拍开始新实验。「思想实验」里也能选空白星群。</p>
   <p>「读入 13 边界」复制甲乙当拍的读数，左甲右乙，从上到下分别为感知、记忆、意志。正值点亮，负值冷却，零保持静息。圆斑半径为 2 加上读数绝对值乘 4 后取整，最多 6 格。读入后用默认规则独立演化。</p>
   ${method()}<p class="fine">这是一个虚构的离散世界。出现稳定的整体图案，无法据此推断它具有意识或意志。</p>`,610)
 }
 function save(){
  stop();
  const rows=[['拍','世界','来源','边界初值','门槛','冷却拍数','对照断联于拍末','刚亮','冷却','静息','正核','负核','探针列','探针行','探针状态','探针收到信号']];
  for(let j=0;j<=limit;j++)worlds.forEach((history,k)=>{
   const {cells,active,cooling,cores}=history[j],pos=cores.filter(p=>p.sign>0).length;
   rows.push([j,k?'断联对照':'始终相连',source,origin,rule.threshold,rule.recovery-1,cut,
    active,cooling,w*h-active-cooling,pos,cores.length-pos,point.x+1,point.y+1,state(cells[point.y*w+point.x]),k&&j>=cut?0:M.neighbors(cells,point.x,point.y)])
  });
  downloadCSV('Genesis-Emergence.csv',rows)
 }
 function activate(on){
  active=on;$('emergenceLab').hidden=!on;
  if(!on){stop();if(document.body.classList.contains('emFull'))zoom();return}
  if(!worlds)preset(0);else redraw()
 }
 const resize=new ResizeObserver(redraw);
 resize.observe(canvas);resize.observe($('emChart'));
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)stop()});
 function snapshot(){
  if(!worlds)preset(0);
  const {active,cores}=current();
  return {width:w,height:h,t,active,cores:cores.map(p=>({...p})),disconnected:world===1&&t>cut}
 }
 return {activate,help,save,snapshot}
};
