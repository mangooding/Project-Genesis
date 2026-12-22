globalThis.installExistence=function(options,labs){
 'use strict';
 const {icon,open,close,downloadCSV,names,palette,badge}=options;
 const {laws,meaning}=labs,M=ExistenceModel,{scene,keys,labels,fmt}=ExistenceView;
 const $=id=>document.getElementById(id),name=RelationView.label;
 const chain=[[0,1,1],[1,2,1],[2,3,1],[3,6,1]];
 const stories=[
  ['迟到的光','A1 消失两拍后，B0 收到了光。把移除时刻从第 2 拍提前到第 1 拍，再看读数。',chain,5,4,0],
  ['只忘掉那一拍','B0 从第 5 拍重新记忆。先恢复旧记录，再试试允许星点反复响应，看看回声能否带回证据。',chain,5,5,5],
  ['对谁都不重要的星？','A1 对 B0 的全部读数都没有影响。换到旁支尽头的 A3，看看谁还能为它作证。',[...chain.slice(0,3),[0,6,1]],5,3,0],
  ['沉默也能作证','两条路上的光恰好相消。如果 A1 从来没有出现，另一条路上的反相信号还会消失吗？',[[0,1,1],[0,2,1],[1,6,1],[2,6,-1]],5,2,0],
  ['消失改变了光的去向','让光在岔路均分。A1 消失后，A2 少了一条回头路，观察者能区分三段历史吗？',chain,4,4,0]
 ];
 const paint=scene($('existScene'),observe);
 const choices=Array.from({length:11},(_,i)=>i+1);
 let input,sim,origin,t,from,active=false,running=false,frame,start,seek;
 function draw(phase=0){if(active&&sim)paint(input,sim,t,phase)}
 function stop(){
  running=false;cancelAnimationFrame(frame);
  $('existPlay').innerHTML=icon('play');$('existPlay').setAttribute('aria-label',t===12?'重新播放':'播放传播')
 }
 function tick(now){
  if(!active||!running)return;
  if(document.hidden||$('dialog').open){stop();draw();return}
  const phase=(now-start)/900;
  if(phase>=1){
   start=now;t++;if(t===12)stop();render()
  }else draw(phase);
  if(running)frame=requestAnimationFrame(tick)
 }
 function play(){
  if(running){stop();draw();return}
  if(t===12)t=0;
  running=true;start=performance.now();
  $('existPlay').innerHTML=icon('pause');$('existPlay').setAttribute('aria-label','暂停传播');
  render();frame=requestAnimationFrame(tick)
 }
 function go(k){
  t=Math.max(0,Math.min(12,k));stop();render()
 }
 function observe(id){
  if(!id||id===input.node)return;
  input.observer=id;go(t)
 }
 function compute(){
  sim=M.simulate(input);go(t)
 }
 function begin(i){
  const [title,,edges,mask,beat,first]=stories[i];
  input={edges,mask,gain:.9,node:1,observer:6,cut:2};
  origin=title;t=beat;from=first;compute()
 }
 function evidence(observer=input.observer,until=t){
  return from>until?null:M.inspect(sim,{observer,from,until})
 }
 function timeline(){
  const {observer}=input;
  $('existArchive').textContent=name(observer)+' 的记忆';
  $('existForget').textContent=from?'恢复记录':'清空记忆';
  $('existRange').textContent=from>t?'暂无保留的记录':`保留第 ${from} 至 ${t} 拍`;
  const bar=$('existTimeline');
  if(!bar.children.length){
   bar.innerHTML='<span>拍号</span>'+Array.from({length:13},(_,i)=>`<button data-beat="${i}" aria-label="查看第 ${i} 拍">${i}</button>`).join('')+
    labels.map((s,j)=>`<span>${s}</span>`+Array.from({length:13},(_,i)=>`<button tabindex="-1" data-beat="${i}" data-row="${j}"></button>`).join('')).join('')
  }
  for(const b of bar.querySelectorAll('button')){
   const k=+b.dataset.beat;
   b.setAttribute('aria-pressed',k===t);
   if(b.dataset.row===undefined)continue;
   const j=+b.dataset.row,v=sim[keys[j]][k][observer];
   const state=k>t?'future':k<from?'lost':v>0?'positive':v<0?'negative':'silent';
   b.className=state;
   const read=state==='future'?'尚未接收':state==='lost'?'已遗忘':fmt(v);
   b.title=`${labels[j]} · 第 ${k} 拍 · ${read}`;b.setAttribute('aria-label',b.title);
   b.textContent=state==='future'?'':state==='lost'?'╱':v>0?'+':v<0?'−':'·'
  }
 }
 function report(){
  const {node,observer,cut}=input,who=name(observer),star=name(node),ev=evidence();
  const a=ev?.trace.first,b=ev?.presence.first,c=ev?.total.first;
  let title,reason;
  if(!ev){
   title='记录已清空，历史仍在';
   reason=`${who} 忘掉了第 ${from-1} 拍及以前的读数。三段历史里的星点和光都没有被改写。`
  }else if(t<cut){
   title='还没到移除时刻';
   reason=`第 ${cut} 拍才会移除 ${star}。`+(a===null?'当前记录与从未存在的情况相同。':`${who} 在第 ${a} 拍已能分辨它与从未存在的差别。`)
  }else if(a!==null&&b!==null&&c!==null){
   title='三段历史都能分辨';
   reason=`第 ${a} 拍，消失和从未存在的读数不同。第 ${b} 拍，${who} 也能分辨 ${star} 是否留下。`
  }else if(a!==null){
   title=b===null?'能证明来过，不能证明还在':'消失本身留下了痕迹';
   const first=sim.gone[a][observer],other=sim.never[a][observer];
   reason=`第 ${cut} 拍移除 ${star} 的历史中，${who} 在第 ${a} 拍读到 ${fmt(first)}。`+
    (b===null?`让 ${star} 留下，读数也一样。若它从未存在，读数为 ${fmt(other)}。`:`始终在与从未存在的读数都是 ${fmt(other)}。`)
  }else if(b!==null){
   title='消失与从未来过，无法区分';
   reason=`第 ${b} 拍，只有让 ${star} 留下才会改变 ${who} 的读数。现有记录不足以判断它是否曾经存在。`
  }else{
   title='三段历史留下了相同的记录';
   reason=`仅凭 ${who} 保留的读数，无法判断 ${star} 是否来过。`+(from?'更早的记录已经被遗忘。':'别的星点可能看见了不同的事。')
  }
  $('existFinding').textContent=title;$('existReason').textContent=reason;
  const later=evidence(observer,12)?.trace.first;
  const witness=choices.slice().reverse().find(id=>id!==observer&&id!==node&&evidence(id)?.trace.first!=null);
  let action;
  if(a==null&&later!=null){
   action=`看到第 ${later} 拍`;seek=()=>go(later)
  }else if(a==null&&from){
   action='找回旧记录';seek=()=>{from=0;go(t)}
  }else if(a==null&&witness){
   action=`换 ${name(witness)} 观察`;seek=()=>observe(witness)
  }else if(a!=null&&a!==t){
   action=`回看第 ${a} 拍`;seek=()=>go(a)
  }else if(t!==cut){
   action='回到移除时刻';seek=()=>go(cut)
  }else{
   action='从头重放';seek=replay
  }
  $('existSeek').textContent=action
 }
 function render(){
  const {observer,node,cut,mask,gain}=input;
  $('existBeat').textContent=`第 ${t} 拍`;
  $('existBack').disabled=t===0;$('existNext').disabled=t===12;
  $('existSource').textContent=origin;
  $('existCaption').textContent=`A0 → ${name(observer)}　·　第 ${cut} 拍移除 ${name(node)}`;
  $('existCut').value=cut;$('existCutVal').textContent=`第 ${cut} 拍`;
  for(const [key,value,other] of [['existObserver',observer,node],['existNode',node,observer]]){
   const s=$(key);s.value=value;
   for(const opt of s.options)opt.disabled=Number(opt.value)===other
  }
  for(const b of $('existMode').children)b.setAttribute('aria-pressed',!!(mask&4)===!!Number(b.dataset.once));
  $('existLaw').textContent=laws.fullName(mask).split(' · ').slice(0,2).join(' · ')+` · ${Math.round(gain*100)}%`;
  $('existScene').setAttribute('aria-label',`${$('existCaption').textContent}。第 ${t} 拍，${name(observer)} 的实时振幅。`+keys.map((k,j)=>labels[j]+' '+fmt(sim[k][t][observer])).join('，'));
  timeline();report();draw()
 }
 function replay(){t=0;stop();play()}
 $('existSeek').onclick=()=>seek();
 $('existPlay').onclick=play;$('existReplay').onclick=replay;
 $('existNext').onclick=()=>go(t+1);$('existBack').onclick=()=>go(t-1);
 $('existReset').onclick=()=>begin(0);
 $('existLoad').onclick=()=>{
  const {edges,gain,mask,take,turn}=meaning.proposal();
  origin=`10 · 第 ${turn} 次 · ${take?'采纳':'跳过'}`;
  input={edges,gain,mask,node:1,observer:6,cut:2};t=4;from=0;compute()
 };
 for(const id of ['existObserver','existNode'])$(id).replaceChildren(...choices.map(i=>new Option(name(i),i)));
 $('existObserver').onchange=e=>observe(+e.target.value);
 $('existNode').onchange=e=>{input.node=+e.target.value;compute()};
 $('existCut').oninput=e=>{input.cut=+e.target.value;compute()};
 $('existMode').onclick=e=>{
  if(e.target.dataset.once===undefined)return;
  input.mask=(input.mask&3)|(+e.target.dataset.once*4);compute()
 };
 $('existTimeline').onclick=e=>{if(e.target.dataset.beat!==undefined)go(+e.target.dataset.beat)};
 $('existTimeline').onkeydown=e=>{
  const n=+e.target.dataset.beat;
  const dest={ArrowLeft:n-1,ArrowRight:n+1,Home:0,End:12}[e.key];
  if(dest!==undefined){
   e.preventDefault();go(dest);$('existTimeline').querySelector(`[data-beat="${t}"]`).focus()
  }
 };
 $('existForget').onclick=()=>{from=from?0:t+1;go(t)};
 function zoom(){
  const full=document.body.classList.toggle('existFull');
  $('existZoom').setAttribute('aria-label',full?'退出放大':'放大三段历史');
  $('existZoom').innerHTML=icon(full?'shrink':'expand')
 }
 $('existZoom').onclick=zoom;
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('dialog').open&&document.body.classList.contains('existFull'))zoom()
 });

 $('existCases').onclick=()=>{
  stop();draw();
  open('存在 · 思想实验','star','<div class="qStories" id="existStories">'+stories.map(([title,desc],i)=>`<button data-case="${i}"><b>0${i+1}</b><span>${title}<small>${desc}</small></span>${icon('right')}</button>`).join('')+'</div><p class="fine">选择实验会重置本页的网络、时间和记忆。</p>');
  $('existStories').onclick=e=>{const b=e.target.closest('button');if(b){close();begin(+b.dataset.case)}}
 };
 $('existNetwork').onclick=()=>{
  stop();draw();
  const {edges,node,gain,mask,cut}=input;
  const links=edges.map(([a,b,s])=>`<div>${name(a)} ─ ${name(b)}　${s<0?'反相':'同相'}${a===node||b===node?'　<span class="reveal">随星点移除</span>':''}</div>`).join('');
  open('存在 · 传播网络','relation',`<p>${laws.fullName(mask)}，每跳保留 ${Number((gain*100).toFixed(2))}%。A0 在第 0 拍发出振幅 +1 的脉冲。星点之间的连线可以双向传播。</p>
   <div class="dMath">${links||'没有连线'}</div>
   <p>在中途消失的历史中，第 ${cut} 拍的光抵达后，${name(node)} 和它的连线一起移除。其他星点保留收到的光。${mask&2?'当前只取振幅大小，反相连线不会翻转符号。':'反相连线使光翻转符号。'}</p>`,480)
 };
 function goals(){
  const {edges,node,mask,gain}=input;
  return ['light','self','quiet'].map((goal,i)=>{
   const score=links=>LawsModel.simulate({edges:links,mask,gain,goal}).score;
   const a=score(edges),b=score(edges.filter(e=>e[0]!==node&&e[1]!==node));
   return `${['亮度','辨认','安静'][i]}　${a.toFixed(3)}　／　${b.toFixed(3)}`
  }).join('<br>')
 }
 $('existProof').onclick=()=>{
  stop();draw();
  const ev=evidence(),{observer}=input;
  const rows=ev?Array.from({length:t-from+1},(_,i)=>`<tr><th>${from+i}</th>${keys.map(key=>`<td>${fmt(sim[key][from+i][observer])}</td>`).join('')}</tr>`).join(''):'';
  const details=ev?['trace','presence','total'].map((k,i)=>{
   const v=ev[k];
   return ['消失与从未存在','始终在与消失','始终在与从未存在'][i]+'　'+(v.first===null?'未见差异':`第 ${v.first} 拍首次不同，最大差 ${Number(v.peak.toPrecision(5))}`)
  }).join('<br>'):'没有可用读数。恢复记录后再比较。';
  open('记录与证据 · '+name(observer),'chart',`<p>按拍对照保留下来的振幅。界面读数经过舍入，判断使用原始值，忽略浮点舍入误差。</p>
    <div class="dMath">${details}</div>
    ${rows?`<table id="existTable"><thead><tr><th>拍</th>${labels.map(s=>`<th>${s}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`:''}
    <h3>如果只问 B0 的三个目标</h3>
    <p>独立复算 08 的完整十二拍，依次列出「始终在」和「从未存在」的分数。这里使用 B0，和上方观察者的记忆分开计算。</p>
    <div class="dMath">${goals()}</div>`,570)
 };
 $('existTeam').onclick=()=>{
  stop();draw();
  const rows=[
   ['传播时间',`每一拍，光沿一条连线前进。移除 ${name(input.node)} 后，已送往邻点的光仍可能继续前行。`],
   ['反例','试试「沉默也能作证」。如果一个星点的贡献被另一束光抵消，移除它反而会让观察者看见光。'],
   ['证据范围',`只用 ${name(input.observer)} 记住的时间段对照这三段历史。即使排除了其中一段，仍可能有其他机制产生相同读数。`],
   ['换个位置','把观察者移到离消失点更近的地方。有些痕迹只存在于旁支，经过分流或相消，未必能抵达远方。'],
   ['意义与存在','如果这颗星对你的全部目标都无用，却曾照亮另一个世界，它是否需要你的记忆才能存在？']
  ];
  open('五位研究者 · 存在','group',rows.map(([title,text],i)=>`<div class="iReview" style="--tone:${palette[i]}">${badge(i)}<div><b>${names[i]} · ${title}</b><p>${text}</p></div></div>`).join(''),535)
 };
 function help(){
  stop();draw();
  open('存在维度 · 迟到的光','existence',`<div class="noticebox">点「从头看」。A1 在第 2 拍消失，它发出的光却在第 4 拍抵达。再把移除时刻提前到第 1 拍，看 B0 能否收到它。</div>
   <h3>三段历史</h3><p>画面上方是全知视角。第一行保留星点。第二行在选定拍的光抵达后移除星点和全部相连的边。第三行从开局就没有这颗星。三行都从 A0 同时发光，沿用 08 的传播规则。橙色标出实验对象，绿色和粉色亮光分别表示正、反相振幅。</p>
   <h3>观察者能知道什么？</h3><p>点图中的其他星点或用下拉框换观察者。拍号可以点击，也可以用方向键移动。清空记忆会遮去截至当前拍的全部记录，切换观察者时沿用同一段遗忘时间。新读数仍会写入。恢复记录可重新检查过去。全知视角和导出文件保留完整模拟。</p>
   <p>「中途消失」与「从未存在」不同，说明它的过去留下了痕迹。「始终在」与「中途消失」不同，说明移除产生了影响。只凭一段相同的记录，无法推断它从来就不存在。</p>
   <h3>把第 10 维带进来</h3><p>「读入 10 意义」复制该页当前建议执行的第一步法则、连线和保留率，重新发射一束光。未打开过 10 时采用默认首轮。操作不会替 10 作决定。点「核对读数」还可独立查看 B0 的三项目标评分。</p>
   <p class="fine">这里的存在证据只适用于选定的三段模拟历史。刷新会重置各实验的进度。</p>`,565)
 }
 function save(){
  const {observer,node,mask,cut,edges,gain}=input;
  const rows=[['拍','历史','消失点','移除拍','观察者','当前拍','记忆起拍','当前记录状态','观察者振幅','法则','每跳保留率','连线',...Array.from({length:12},(_,i)=>name(i))]];
  const links=JSON.stringify(edges);
  for(let k=0;k<=12;k++)keys.forEach((key,j)=>{
   const row=sim[key][k];
   rows.push([k,labels[j],name(node),cut,name(observer),t,from,k>t?'未来':k<from?'已遗忘':'已保留',row[observer],laws.fullName(mask),gain,links,...row])
  });
  downloadCSV('Genesis-Existence.csv',rows)
 }
 function activate(on){
  active=on;$('existenceLab').hidden=!on;
  if(!on){stop();if(document.body.classList.contains('existFull'))zoom();return}
  if(!sim)begin(0);else draw()
 }
 new ResizeObserver(()=>draw()).observe($('existScene'));
 // Give 12 only the memories still available in the history with removal.
 function snapshot(){
  if(!sim)begin(0);
  const {observer,node,cut,edges}=input;
  const records=[];
  for(let k=from;k<=t;k++)records.push([k,sim.gone[k][observer]]);
  const live=edges.filter(([a,b])=>t<cut||(a!==node&&b!==node));
  return {records,edges:live.map(e=>e.slice()),observer,t}
 }
 return {activate,help,save,snapshot}
};
