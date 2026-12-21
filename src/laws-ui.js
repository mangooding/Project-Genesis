globalThis.installLaws=function(options,labs){
 'use strict';
 const {icon,open,close,downloadCSV,names,palette,badge}=options;
 const {relation,awareness}=labs,M=LawsModel,V=LawsView,$=id=>document.getElementById(id);
 const scene=V.scene($('lawScene')),graph=$('lawGraph');
 const rules=[
  [1,'分流','均分','复制','均分时，振幅除以邻点数。复制时，每条路都获得完整的一份。两种情况都会乘上每跳保留率。'],
  [2,'相位','保留正负','只取大小','保留正负时，反相连线会翻转符号。只取大小时，先把每条路的贡献取绝对值，再相加。'],
  [4,'响应','反复','仅一次','每个星点首次得到非零振幅后，仍可把它发出去，但不再接收下一束光。发射端也受此限制。']
 ];
 const goals={
  light:['争取亮度','光越早、越强，分数越高。只看接收振幅的大小。'],
  self:['辨认自我','只奖励跟随发射相位翻转的信号，越早越好。'],
  quiet:['抑制回声','保留可辨认的信号，同时减少其余各拍的回声。']
 };
 const diamond=[[0,1,1],[0,2,1],[1,6,1],[2,6,-1]];
 const stories=[
  ['亮度的代价','两条近路相消，第三条路绕远。让世界追求亮度，再换成「辨认自我」。',[...diamond,[0,3,1],[3,4,1],[4,6,1]],'light',0],
  ['只响一次','两个世界之间只有一条直连。怎样让第一束光留下，让后面的回声消失？',[[0,6,1]],'quiet',0],
  ['门槛下的黑暗','两条等长路径互相抵消。降低改写门槛，看看原本无法获准的规则能否让光通过。',diamond,'light',25],
  ['孤岛','两座孤岛之间没有连线。改变传播法则，能凭空造出一条路吗？',[[0,1,1],[0,3,1],[1,3,1],[6,2,1],[6,4,1],[2,4,1]],'light',0]
 ];
 let net,origin,goal,cost,initial,current,trial,log=[],beat=1,phase=1,active=false,auto,play;
 let startMask=0,backup=null;
 const score=V.score;
 const variant=(mask,r)=>r[mask&r[0]?3:2];
 const trace=world=>phase===1?world.positive:world.negative;
 const fullName=mask=>rules.map(r=>variant(mask,r)).join(' · ');
 const historyTitle=e=>e.rule[1]+'改为'+variant(e.to,e.rule);
 const bestBeat=world=>{
  const signal=goal==='light'?world.positive:world.self;
  const points=signal.map((v,i)=>Math.abs(v)/(i+1));
  return points.indexOf(Math.max(...points))+1
 };
 function draw(){
  if(!active)return;
  const a=trace(initial),b=trace(current);
  scene({initial,current,generation:log.length,edges:net.edges,beat,phase});
  V.graph(graph,a,b,beat);
  const left=V.signed(a[beat-1]),right=V.signed(b[beat-1]);
  $('lawTime').textContent='第 '+beat+' 拍';
  $('lawBase').textContent='初始 '+left;
  $('lawCurrent').textContent='演化 '+right;
  graph.setAttribute('aria-valuenow',beat);
  graph.setAttribute('aria-valuetext',`第 ${beat} 拍，初始 ${left}，演化 ${right}`);
  $('lawScene').setAttribute('aria-label',`第 ${beat} 拍，初始世界 ${score(initial.score)} 分，接收 ${left}。第 ${log.length} 代 ${score(current.score)} 分，接收 ${right}。`);
  for(const b of $('lawPhase').children)b.setAttribute('aria-pressed',+b.dataset.phase===phase)
 }
 function explain(){
  const last=log.at(-1),folded=!!(current.mask&2)&&current.peak>0;
  let title=last?`第 ${log.length} 代 · ${historyTitle(last)}`:'第 0 代 · 原始法则';
  let text=last?`按「${goals[last.goal][0]}」从 ${score(last.before)} 升至 ${score(last.after)} 分。`:'每次只试改一条规则，比较三种结果。';
  if(!trial.accepted&&trial.improvement>1e-10){
   title='未过门槛 · 保留当前法则';
   text=`最佳改法能提高 ${score(trial.improvement)} 分，必须超过 ${cost} 分才会生效。降低门槛可重新试算。`
  }else if(!trial.accepted&&!current.peak&&!trial.candidates.some(c=>c.peak)){
   title='三种改法都没能传来光';
   text='十二拍内仍收不到光。法则只能改变信号如何传播，无法增加连线。试试从 06 读入另一张关系网。'
  }else if(folded){
   const k=current.positive.findIndex(Boolean);
   text+=`第 ${k+1} 拍正反发射都读到 ${V.signed(current.positive[k])}。`;
   text+=trial.accepted?'下一代仍有改进空间。':goal==='light'?'光亮了，行动却无法辨认。试试「辨认自我」。':'没有单条规则能改善当前结果。'
  }else if(!trial.accepted){
   text+='再改任一条规则都不能提高当前得分，演化停止。'
  }else{
   text+=`下次试算最高可再提高 ${score(trial.improvement)} 分。`
  }
  $('lawFinding').textContent=title;$('lawReason').textContent=text
 }
 function refresh(mask,focus=false){
  trial=M.step({...net,mask,goal,cost});current=trial.before;
  initial=mask===startMask?current:M.simulate({...net,mask:startMask,goal});
  if(focus)beat=bestBeat(current);
  if(!trial.accepted)stopAuto();
  $('lawCaption').textContent=`${origin} · 每跳保留 ${Math.round(net.gain*100)}%`;
  for(const b of $('lawGoals').children)b.setAttribute('aria-pressed',b.dataset.goal===goal);
  $('lawGoalText').textContent=goals[goal][1];
  $('lawCost').value=cost;$('lawCostVal').textContent=cost+' 分';
  $('lawChoices').tBodies[0].innerHTML=rules.map((rule,i)=>{
   const c=trial.candidates[i],chosen=trial.bit===rule[0];
   return `<tr class="${chosen?'chosen':''}" title="${rule[4]}"><td>${rule[1]}</td><td>${variant(mask,rule)}</td><td>${variant(c.mask,rule)}</td><td>${score(c.score)}</td></tr>`
  }).join('');
  $('lawNext').disabled=!trial.accepted||!!auto;
  $('lawAuto').disabled=!trial.accepted;
  $('lawUndo').disabled=!log.length;
  $('lawNext').title=trial.accepted?'采用高亮的一条法则':'没有候选能超过改写门槛';
  explain();draw()
 }
 function advance(){
  if(!trial.accepted){stopAuto();return}
  const {before,after,bit,candidates}=trial;
  log.push({from:before.mask,to:after.mask,rule:rules.find(r=>r[0]===bit),goal,cost,before:before.score,after:after.score,points:candidates.map(c=>c.score)});
  refresh(after.mask,true)
 }
 function start(name,wiring,aim='light',threshold=0,first=false,mask=0){
  stop();origin=name;net=wiring;goal=aim;cost=threshold;phase=1;log=[];
  startMask=mask;refresh(mask,true);
  if(first&&trial.accepted)advance()
 }
 function seed(useCurrent=false){
  if(useCurrent&&current)return {edges:net.edges.map(e=>e.slice()),gain:net.gain,mask:current.mask,cost};
  const edges=stories[0][2].map(e=>e.slice()),gain=.9;
  return {edges,gain,mask:M.step({edges,gain}).after.mask,cost:0}
 }
 // Replay one decision without discarding the experiment the user left in 08.
 function replay({edges,gain,cost:gate},mask,aim,name){
  if(!backup)backup=current?{net,origin,goal,cost,log,beat,phase,startMask,mask:current.mask}:{};
  $('lawRestore').hidden=false;
  start(name,{edges,gain},aim,gate,true,mask)
 }
 $('lawRestore').onclick=()=>{
  stop();const saved=backup;backup=null;$('lawRestore').hidden=true;
  if(!saved?.net){preset(0);return}
  ({net,origin,goal,cost,log,beat,phase,startMask}=saved);
  refresh(saved.mask)
 };
 function preset(i){
  const [name,,edges,aim,threshold]=stories[i];
  start(name,{edges,gain:.9},aim,threshold,true)
 }
 function stopAuto(){
  clearInterval(auto);auto=null;
  $('lawAuto').setAttribute('aria-pressed','false');$('lawAuto').textContent='自动演化';
  $('lawNext').disabled=!trial?.accepted
 }
 function stopPlay(){
  if(!play)return;
  clearInterval(play);play=null;
  $('lawPlay').innerHTML=icon('play');$('lawPlay').setAttribute('aria-label','播放传播')
 }
 function stop(){stopAuto();stopPlay()}
 $('lawNext').onclick=()=>{stop();advance()};
 $('lawAuto').onclick=()=>{
  if(auto){stopAuto();return}
  stopPlay();$('lawAuto').textContent='暂停演化';$('lawAuto').setAttribute('aria-pressed','true');
  auto=setInterval(()=>{if(!document.hidden&&!$('dialog').open)advance()},1450);
  advance()
 };
 $('lawUndo').onclick=()=>{
  stop();const previous=log.pop();if(previous)refresh(previous.from,true)
 };
 $('lawReset').onclick=()=>start(origin,net,goal,cost,false,startMask);
 $('lawGoals').onclick=e=>{
  const aim=e.target.dataset.goal;if(!aim||aim===goal)return;
  stop();goal=aim;refresh(current.mask,true)
 };
 $('lawCost').oninput=e=>{stop();cost=Number(e.target.value);refresh(current.mask)};
 $('lawNetwork').onclick=()=>start('06 关系网',relation.network(),goal,cost);
 $('lawSend').onclick=()=>{stop();awareness.importTrial(current,log.length);location.hash='awareness'};
 $('lawPhase').onclick=e=>{if(e.target.dataset.phase){phase=+e.target.dataset.phase;draw()}};
 function seek(k){stop();beat=Math.min(12,Math.max(1,k));draw()}
 $('lawStep').onclick=()=>seek(beat%12+1);
 $('lawPlay').onclick=()=>{
  if(play){stopPlay();return}
  stopAuto();beat=1;draw();
  $('lawPlay').innerHTML=icon('pause');$('lawPlay').setAttribute('aria-label','暂停传播');
  play=setInterval(()=>{
   if(document.hidden||$('dialog').open)return;
   beat++;draw();if(beat===12)stopPlay()
  },650)
 };
 graph.onclick=e=>seek(V.timeAt(graph,e));
 graph.onkeydown=e=>{
  const k={ArrowLeft:beat-1,ArrowRight:beat+1,ArrowUp:beat+1,ArrowDown:beat-1,Home:1,End:12}[e.key];
  if(k!==undefined){e.preventDefault();seek(k)}
 };
 function zoom(){
  const full=document.body.classList.toggle('lawFull');
  $('lawZoom').innerHTML=icon(full?'shrink':'expand');
  $('lawZoom').setAttribute('aria-label',full?'退出放大':'放大双生宇宙')
 }
 $('lawZoom').onclick=zoom;
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('dialog').open&&document.body.classList.contains('lawFull'))zoom()
 });
 $('lawCases').onclick=()=>{
  stop();
  open('法则 · 思想实验','star','<div class="qStories" id="lawStories">'+stories.map(([name,desc],i)=>`<button data-case="${i}"><b>0${i+1}</b><span>${name}<small>${desc}</small></span>${icon('right')}</button>`).join('')+'</div><p class="fine">切换场景会重置本页记录，并自动尝试第一代。点「回到第 0 代」可从头演化。</p>');
  $('lawStories').onclick=e=>{const b=e.target.closest('button');if(b){close();preset(+b.dataset.case)}}
 };

 function math(){
  return `<h3>怎样选出下一代？</h3>
   <p>两边的连线和保留率相同。第 0 拍从 A0 分别发出 +1 和 −1，在 B0 记录接下来的十二拍。固定这两次试验，每个候选都从头重算。</p>
   <div class="dMath">亮度得分 = 100 × max（|正相振幅| ÷ 拍数）<br>自我得分 = 100 × max（|随动分量| ÷ 拍数）<br>抑制回声得分 = 自我得分 ÷ (1 + 回声总量)</div>
   <p>随动分量取正反两次读数之差的一半。回声计入正相测量中除第一次最高峰外的所有拍，按绝对值相加。画面上的正相、反相按钮只切换观察视角。</p>
   <p>每代都试改分流、相位、响应中的一项。最高分的增量必须严格超过门槛，平分按表格顺序优先。分数用未舍入的数值比较。若没有单项改法能胜出，世界停在当前规则组合。</p>`
 }
 $('lawHistory').onclick=()=>{
  stop();
  const rows=log.map((e,i)=>`<tr><td>${i+1}</td><td>${historyTitle(e)}</td><td>${goals[e.goal][0]} · ${e.cost} 分</td><td>${score(e.before)} → ${score(e.after)}</td></tr>`);
  open('历代推演','laws',`<div class="noticebox">${origin} · 第 ${log.length} 代<br>${fullName(current.mask)} · 当前得分 ${score(current.score)}</div>
   ${rows.length?'<table id="lawLog"><thead><tr><th>代</th><th>改写</th><th>当时目标与门槛</th><th>当时得分</th></tr></thead><tbody>'+rows.join('')+'</tbody></table>':'<p>仍处在第 0 代，还没有采纳新规则。</p>'}
   <p>保持当前目标「${goals[goal][0]}」，只改变一项的试算结果为${rules.map((r,i)=>variant(trial.candidates[i].mask,r)+' '+score(trial.candidates[i].score)+' 分').join('、')}。${trial.accepted?'下一代将采纳高亮候选。':'当前没有满足门槛的候选。'}</p>
   ${math()}`,595)
 };
 $('lawTeam').onclick=()=>{
  stop();
  const rows=[
   ['传播',`初始世界的正相峰值为 ${V.signed(initial.peak)}，演化后为 ${V.signed(current.peak)}。峰值出现得晚，得分也会打折。`],
   ['反例',`同一张网换成反相发射，第 ${beat} 拍读数从 ${V.signed(current.positive[beat-1])} 变为 ${V.signed(current.negative[beat-1])}。试着推翻你对光源的解释。`],
   ['证据',`十二拍里有 ${current.self.filter(Boolean).length} 拍可以区分正反动作。看不到差别时，还需要检查通路是否抹去了符号。`],
   ['约束',`允许复制时，能量守恒不再是这里的约束。每个星点的合振幅都会限制在 −1 到 +1 之间。`],
   ['选择',`世界能改动传播规则，却不能决定什么值得追求。「${goals[goal][0]}」这个目标仍由你设定。`]
  ];
  open('五位研究者 · 法则','group',rows.map(([title,text],i)=>`<div class="iReview" style="--tone:${palette[i]}">${badge(i)}<div><b>${names[i]} · ${title}</b><p>${text}</p></div></div>`).join(''),535)
 };
 function help(){
  stop();
  open('法则维度 · 双生宇宙','laws',`<div class="noticebox">左侧保留第 0 代，右侧按你的目标自动选择规则。默认已经尝试了第一代。点「演化一代」，再点「反相」，观察更亮的世界还认不认得自己的动作。</div>
   <h3>可改写的三条法则</h3>
   ${rules.map(r=>`<p><b>${r[1]}</b>　${r[4]}</p>`).join('')}
   <p>每拍先合并各路信号，再将星点振幅限制在 −1 至 +1。亮点代表当前有光的星点，粉色表示负振幅，粉色虚线表示反相连线。左蓝右橙，下面的曲线显示 B0 的实际读数。</p>
   ${math()}
   <h3>哪些东西会保留？</h3>
   <p>切换目标会按新标准给左右两边重新打分。撤销只退回一代法则，保留当前目标和门槛。「读入 06 关系网」复制当下的连线与保留率，从第 0 代开始，改线后需重新读入。「交给意识验证」把右侧世界正反两次的真实读数交给 07。它看不到这些规则。</p>
   <p class="fine">这是虚构实验。世界能在八种组合间选择，评分规则由你指定。切换实验保留进度，刷新后重置。</p>`,575)
 }
 function save(){
  const rows=[['场景','代','目标','门槛','分流','相位','响应','得分','试改分流','试改相位','试改响应','每跳保留率','连线与符号','拍','初始正相','初始反相','演化正相','演化反相','随动分量','固定分量']];
  const links=net.edges.map(([i,j,s])=>`${RelationView.label(i)} ${RelationView.label(j)} ${s}`).join(' | ');
  const records=log.map(e=>({mask:e.from,goal:e.goal,cost:e.cost,score:e.before,points:e.points}));
  records.push({mask:current.mask,goal,cost,score:current.score,points:trial.candidates.map(c=>c.score)});
  records.forEach((e,g)=>{
   const v=M.simulate({...net,mask:e.mask,goal:e.goal});
   v.positive.forEach((val,i)=>rows.push([origin,g,goals[e.goal][0],e.cost,...rules.map(r=>variant(e.mask,r)),e.score,...e.points,net.gain,links,i+1,initial.positive[i],initial.negative[i],val,v.negative[i],v.self[i],v.ambient[i]]))
  });
  downloadCSV('Genesis-Laws.csv',rows)
 }
 function activate(on){
  active=on;$('lawsLab').hidden=!on;
  if(!on){stop();if(document.body.classList.contains('lawFull'))zoom();return}
  if(!trial)preset(0);else draw()
 }
 const resize=new ResizeObserver(()=>{if(active)draw()});
 resize.observe(graph);resize.observe($('lawScene'));
 return {activate,help,save,seed,replay,fullName}
};
