globalThis.installRelation=function(options,labs){
 'use strict';
 const {icon,open,close,downloadCSV,names,palette,badge}=options;
 const {paradox,imaginary,memory}=labs,V=RelationView,{label}=V;
 const $=id=>document.getElementById(id),canvas=$('rScene'),graph=$('rGraph');
 const fmt=v=>v!==0&&Math.abs(v)<.0005?v.toExponential(2):v.toFixed(3);
 const cluster=[[0,1,1],[0,2,1],[1,3,1],[2,4,1],[3,4,1],[1,5,1],[2,5,1]];
 const islands=[...cluster,...cluster.map(([a,b,s])=>[a+6,b+6,s])];
 const diamond=[[0,1,1],[0,2,1],[1,6,1],[2,6,-1]];
 const stories=[
  ['相望，却无法抵达','把两颗主星拖到一起。距离再近，没有连线，另一边也收不到光。',islands,0,6],
  ['一步跨过两个世界','保留原有位置，只接通 A0 与 B0。看看光需要几拍。',[...islands,[0,6,1]],0,6],
  ['两条路，一片黑暗','两条路一样长，其中一条反相。将 A2 与 B0 改为同相，看看光会不会出现。',diamond,2,6],
  ['最早的光走了远路','两条两跳路径彼此抵消，第三条路多走一跳，反而先被看见。',[...diamond,[0,3,1],[3,4,1],[4,6,1]],2,6]
 ];
 let positions=V.initial(),edges=islands,from=0,to=6,pending=null,history=[];
 let pulses,event,source,target,t,gain=.9,useMemory=false,amplitude,out,ref;
 let active=false,running=false,raf,elapsed=0,last,drag=null;
 const stepMs=820,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const nodes=Array.from({length:12},(_,i)=>label(i));
 const pair=(a,b,i,j)=>(a===i&&b===j)||(a===j&&b===i);
 const signOf=(i,j)=>edges.find(([a,b])=>pair(a,b,i,j))?.[2]??0;
 function changed(i,j,sign){
  const list=edges.filter(([a,b])=>!pair(a,b,i,j));
  if(sign)list.push([i,j,sign]);
  return list
 }
 function syncSource(reset=false){
  pulses=paradox.events().filter(e=>e.kind==='pulse');
  if(!pulses.length)pulses.push({side:'A',t:16,id:-1});
  const old=event;
  event=(!reset&&pulses.find(e=>e.id===old?.id))||pulses[0];
  $('rEvent').replaceChildren(...pulses.map(e=>new Option(`${e.id===-1?'示例 ':''}${e.side} · 第 ${e.t} 拍`,e.id)));
  $('rEvent').value=event.id;
  if(reset||!old||event.t!==old.t||event.side!==old.side)t=event.t
 }
 function length(){
  const [x,y]=positions[0],[u,v]=positions[6];
  return Math.round(Math.hypot((x-u)*1000,(y-v)*480))
 }
 function scene(){
  if(!active)return;
  V.scene(canvas,{positions,edges,source,target,from,to,pending,signal:out.frames[t],progress:reduced?0:elapsed/stepMs,gain,degree:out.degree});
  $('rLength').textContent=length()
 }
 function draw(){
  scene();V.graph(graph,out,ref,target,t,event.t);
  $('rTime').textContent=`第 ${t} 拍`;
  graph.setAttribute('aria-valuenow',t);
  const value=fmt(out.frames[t][target]);
  $('rValue').textContent=label(target)+'  '+value;
  graph.setAttribute('aria-valuetext',`第 ${t} 拍，接收振幅 ${value}`);
  $('rStep').disabled=t===63;
  $('rPlay').disabled=t===63&&event.t===63
 }
 function report(){
  const {first,distance:d}=out,earliest=d===null?null:event.t+d;
  const selection=signOf(from,to),pairName=label(from)+' ↔ '+label(to);
  let title,text;
  if(d===null){
   title='两颗主星之间没有路';text='拖动主星，图上间距会变。点「直连两端」，让光直接跨过两个世界。'
  }else if(earliest>63){
   title='最早也要到第 '+earliest+' 拍';text='观测只到第 63 拍。换一束更早发射的光，再检查有没有信号。'
  }else if(!gain||!amplitude){
   title=gain?'记忆抹去了发射信号':'每走一步，振幅归零';text=gain?'关闭「读取记忆」后再看，发射源将恢复单位振幅。':'两端仍有通路，调高每跳保留率就能重新传递信号。'
  }else if(first===null){
   title='有路，光却相消了';text=`第 ${earliest} 拍，各路振幅之和为 0，到第 63 拍仍未收到光。试把 ${pairName} ${selection<0?'改为同相':'换成反相'}。`
  }else{
   title=first>earliest?'最短的路上，光相消了':`${label(source)} → ${label(target)} · ${d} 跳`;
   text=(first>earliest?`第 ${earliest} 拍的接收振幅为 0。`:`第 ${event.t} 拍发射，`)+`第 ${first} 拍首次收到光，振幅 ${fmt(out.frames[first][target])}。`+(first===earliest?'拖远主星，再看抵达时间。':'')
  }
  $('rPath').textContent=title;$('rText').textContent=text;
  $('rSend').disabled=first===null;
  $('rSend').title=first===null?'目前没有可追踪的光':'将首个非零振幅送入虚数空间';
  $('rHops').textContent=d===null?'不可达':d+' 跳';
  $('rFirst').textContent=first===null?'—':`第 ${first} 拍`
 }
 function editControls(){
  $('rFrom').value=from;$('rTo').value=to;
  for(const key of ['rFrom','rTo'])for(const o of $(key).options)o.disabled=+o.value===(key==='rFrom'?to:from);
  $('rTip').textContent=pending===null?'拖动星点，或依次点选两端':`已选 ${label(pending)}，请点另一端`;
  for(const b of $('rLinks').children){
   b.setAttribute('aria-pressed',+b.dataset.link===signOf(from,to));b.disabled=pending!==null
  }
  $('rUndo').disabled=!history.length;
  $('rBridge').textContent=signOf(0,6)?'断开直连':'直连两端';
  $('rRef').textContent=(signOf(from,to)?'断开':'同相接通')+` ${label(from)}–${label(to)}`
 }
 function compute(time='auto'){
  stop();
  source=event.side==='A'?0:6;target=6-source;
  amplitude=useMemory?memory.gain(event.side,event.t):1;
  const params={source,target,t:event.t,gain,amplitude};
  out=RelationModel.simulate({...params,edges});
  ref=RelationModel.simulate({...params,edges:changed(from,to,signOf(from,to)?0:1)});
  if(time==='auto')t=out.first??Math.min(63,event.t+(out.distance??0));
  $('rCaption').textContent=`${label(source)} → ${label(target)} · 第 ${event.t} 拍发射`+(useMemory?' ×'+fmt(amplitude):'');
  $('rGain').value=Math.round(gain*100);$('rGainVal').textContent=$('rGain').value+'%';
  $('rMemory').setAttribute('aria-pressed',useMemory);
  editControls();report();draw()
 }
 function alter(i,j,sign){
  if(signOf(i,j)===sign)return;
  history.push({edges,from:i,to:j});if(history.length>50)history.shift();
  from=i;to=j;pending=null;edges=changed(i,j,sign);compute()
 }
 function preset(i){
  [,,edges,from,to]=stories[i];history=[];pending=null;positions=V.initial();gain=.9;useMemory=false;
  syncSource(true);compute()
 }

 function playButton(){
  $('rPlay').innerHTML=icon(running?'pause':'play');
  $('rPlay').setAttribute('aria-label',running?'暂停传播':'播放传播')
 }
 function stop(){cancelAnimationFrame(raf);running=false;elapsed=0;playButton()}
 function seek(k){stop();t=Math.min(63,Math.max(0,k));draw()}
 function tick(now){
  if(!running)return;
  if(!document.hidden&&!$('dialog').open){
   elapsed+=Math.min(100,now-last);
   if(elapsed>=stepMs){elapsed-=stepMs;t++;if(t>=63)stop();draw()}
   else if(!reduced)scene()
  }
  last=now;if(running)raf=requestAnimationFrame(tick)
 }
 function zoom(){
  const full=document.body.classList.toggle('rFull');
  $('rZoom').innerHTML=icon(full?'shrink':'expand');
  $('rZoom').setAttribute('aria-label',full?'退出放大':'放大关系网')
 }
 function activate(on){
  active=on;$('relationLab').hidden=!on;
  if(!on){stop();drag=null;pending=null;if(document.body.classList.contains('rFull'))zoom();return}
  syncSource();compute('keep')
 }
 $('rZoom').onclick=zoom;
 document.addEventListener('keydown',e=>{
  if(!active||$('dialog').open||e.key!=='Escape')return;
  if(document.body.classList.contains('rFull'))zoom();
  pending=null;editControls();scene()
 });
 $('rPlay').onclick=()=>{
  if(running){stop();scene();return}
  if(t===63||t===out.first)seek(event.t);
  if(t===63)return;
  running=true;last=performance.now();playButton();raf=requestAnimationFrame(tick)
 };
 $('rStep').onclick=()=>seek(t+1);
 $('rRewind').onclick=()=>seek(event.t);
 graph.onclick=e=>seek(V.timeAt(graph,e));
 graph.onkeydown=e=>{
  const k={ArrowLeft:t-1,ArrowRight:t+1,ArrowUp:t+1,ArrowDown:t-1,Home:0,End:63}[e.key];
  if(k!==undefined){e.preventDefault();seek(k)}
 };
 $('rReset').onclick=()=>preset(0);
 $('rBridge').onclick=()=>alter(0,6,signOf(0,6)?0:1);
 $('rMemory').onclick=()=>{useMemory=!useMemory;compute()};
 $('rGain').oninput=e=>{gain=Number(e.target.value)/100;compute()};
 $('rEvent').onchange=e=>{event=pulses.find(p=>p.id===Number(e.target.value));compute()};
 $('rUndo').onclick=()=>{
  if(!history.length)return;
  ({edges,from,to}=history.pop());pending=null;compute()
 };
 for(const key of ['rFrom','rTo']){
  $(key).replaceChildren(...nodes.map((name,i)=>new Option(name,i)));
  $(key).onchange=()=>{from=+$('rFrom').value;to=+$('rTo').value;pending=null;compute('keep')}
 }
 $('rLinks').onclick=e=>{if(e.target.dataset.link!==undefined)alter(from,to,+e.target.dataset.link)};
 canvas.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  const i=V.pick(canvas,positions,e);if(i<0){pending=null;editControls();scene();return}
  drag={i,x:e.clientX,y:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId)
 };
 canvas.onpointermove=e=>{
  if(!e.isPrimary)return;
  if(!drag){canvas.style.cursor=V.pick(canvas,positions,e)<0?'default':'grab';return}
  if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4)return;
  drag.moved=true;canvas.style.cursor='grabbing';positions[drag.i]=V.pick(canvas,positions,e,true);scene()
 };
 canvas.onpointerup=e=>{
  if(!drag||!e.isPrimary)return;
  const {i,moved}=drag;drag=null;canvas.style.cursor='grab';if(moved)return;
  if(pending===null||pending===i){pending=pending===null?i:null;editControls();scene();return}
  from=pending;to=i;pending=null;compute('keep')
 };
 canvas.onpointercancel=()=>{drag=null};
 $('rSend').onclick=()=>{
  const k=out.first;if(k===null)return;
  imaginary.probe({side:label(target)[0],t:k,amplitude:out.frames[k][target]});location.hash='imaginary'
 };
 $('rCases').onclick=()=>{
  open('关系 · 思想实验','star','<div class="qStories" id="rStories">'+stories.map(([name,desc],i)=>`<button data-case="${i}"><b>0${i+1}</b><span>${name}<small>${desc}</small></span>${icon('right')}</button>`).join('')+'</div><p class="fine">选择实验会重置布局与连线，采用事件簿中的首个脉冲。</p>');
  $('rStories').onclick=e=>{const b=e.target.closest('button');if(b){close();preset(+b.dataset.case)}}
 };

 const route=()=>out.path.map(label).join(' → ')||'无通路';
 $('rProof').onclick=()=>{
  const k=out.distance!==null&&event.t+out.distance<=63?event.t+out.distance:null;
  const beats=[...new Set([k,out.first,t])].filter(b=>b!==null&&b>event.t).sort((a,b)=>a-b);
  const rows=beats.map(b=>{
   const terms=[];
   for(const [i,j,s] of edges){
    const a=i===target?j:j===target?i:null;
    if(a!==null&&out.frames[b-1][a])terms.push(`${label(a)} 贡献 ${fmt(s*gain*out.frames[b-1][a]/out.degree[a])}`)
   }
   return `<h3>第 ${b} 拍 · 合计 ${fmt(out.frames[b][target])}</h3><p>${terms.join('，')||'没有信号传入。'}</p>`
  });
  open('从连线推到振幅','relation',`<div class="noticebox">一条最短路　${route()}</div>
   <p>在第 ${event.t} 拍，${label(source)} 发出 ${fmt(amplitude)}。每一拍，星点将振幅均分给所有相邻星点，乘以 ${gain}。反相连线再乘以 −1。</p>
   <div class="dMath">下一拍的接收振幅 = Σ（邻点振幅 × 保留率 × 符号 ÷ 邻点的连线数）</div>
   ${rows.join('')}<p class="fine">接收端为 ${label(target)}。最短路仅计算跳数。振幅逐拍累加所有路径的贡献，包括折返路径。显示值经过舍入。</p>`,550)
 };
 $('rTeam').onclick=()=>{
  const rows=[
   ['空间',`两颗主星相距 ${length()} 个图上单位。移动位置不会改变相邻星点的名单。`],
   ['最短路',out.distance===null?'从发射端出发，走遍能到的星点也找不到接收端。':`只数跳数，最快可以沿 ${route()} 前进。`],
   ['相位',`网中有 ${edges.filter(e=>e[2]<0).length} 条反相连线。第 ${t} 拍，${label(target)} 的合振幅是 ${fmt(out.frames[t][target])}。`],
   ['记忆',`第 ${event.t} 拍的发射振幅是 ${fmt(amplitude)}。${useMemory?'它已计入当地记忆。':'打开「读取记忆」可改变发射振幅。'}`],
   ['对照',`只改一条连线，${$('rRef').textContent}。${ref.first===null?'在观测窗口内收不到光。':`首次收到光的时刻为第 ${ref.first} 拍。`}`]
  ];
  open('五位研究者 · 关系','group',rows.map(([title,text],i)=>`<div class="iReview" style="--tone:${palette[i]}">${badge(i)}<div><b>${names[i]} · ${title}</b><p>${text}</p></div></div>`).join(''),530)
 };
 function help(){
  open('关系维度 · 虚构法则','relation',`<div class="noticebox">把 A0 拖到 B0 旁边，光仍然无法抵达。再点「直连两端」，两个世界只差一拍。</div>
   <h3>谁能影响谁？</h3><p>图上间距来自 1000 × 480 的坐标平面。关系距离只看最少走几条连线。依次点两颗星，或用下拉框选两端，就能断开、同相连接或反相连接。浅金色点线代表尚未接通的选区，粉色虚线代表反相。</p>
   <h3>有路就会有光吗？</h3><p>每拍将振幅均分给邻点，再乘每跳保留率。反相连接改变正负号。同拍到达的振幅可能相消。「首次收到」取第 0 到 63 拍中接收振幅首次非零的时刻。曲线上的金色虚线展示只改变所选连线的结果。</p>
   <h3>从另一条历史发射</h3><p>发射源取自悖论宇宙的事件簿。没有脉冲时使用 A 世界第 16 拍的示例。可读取发射地的记忆，将接收的首个非零振幅送入虚数空间，继续追踪。切换实验保留本页设置，刷新后还原。</p>`,560)
 }
 function save(){
  const rows=[['拍',...nodes,'接收端','对照振幅','对照操作','发射端','发射拍','读取记忆','每跳保留率','图上间距','关系距离','首次收到','连线与符号']];
  const links=edges.map(([i,j,s])=>`${label(i)} ${label(j)} ${s}`).join(' | ');
  out.frames.forEach((row,k)=>rows.push([k,...row,label(target),ref.frames[k][target],$('rRef').textContent,label(source),event.t,useMemory,gain,length(),out.distance,out.first,links]));
  downloadCSV('Genesis-Relation.csv',rows)
 }
 const resize=new ResizeObserver(()=>{if(active)draw()});
 resize.observe(graph);resize.observe(canvas);
 // A separate unit-pulse experiment reads only the current wiring and gain.
 return {activate,help,save,network:()=>({edges:edges.map(edge=>edge.slice()),gain})}
};
