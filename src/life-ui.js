globalThis.installLife=function(options,emergence){
 'use strict';
 const {icon,open,close,downloadCSV,names,palette,badge}=options;
 const $=id=>document.getElementById(id),M=LifeModel,V=LifeView,{limit}=M;
 const canvas=$('lfScene'),draw=V.scene(canvas,select),plot=V.chart($('lfChart'),seek);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const scenarios=[
  ['双生家族','两枚反向旋涡成为两个家族。点选一颗星灵，从它的谱系回到诞生的那一拍。',30,{}],
  ['第一位后代','从两个始祖开始。用「看首次繁衍」追踪第一次分裂，核对亲代交出的能量。',0,{}],
  ['无光之夜','第 30 拍结束后切断光源。继续播放，观察它们靠各自的储能能撑多久。',30,{cut:30}],
  ['破碎的外壳','第 31 拍遭受冲击。继续推演，观察修复中的消耗，再和从未修复的星群比较。',31,{hit:31}],
  ['只管繁衍','从一开始就省去修复费。追踪第一代，看看省下的能量能否换来更久的存续。',18,{repair:false}],
  ['丰饶的极限','把星光调到最大。每个星灵能吸收的光有上限，空间和年龄也影响族群规模。',50,{supply:96}]
 ];
 let active=false,running=false,frame,last,end,t,initial,rule,history,reference,origin,focus,registry,metric;
 const here=()=>history[t],chosen=()=>here().units.find(u=>u.id===focus);
 const number=id=>String(id).padStart(2,'0');
 const label=()=>rule.cut<limit?'不断供':rule.repair?'不修复':'有修复';
 function playLabel(){
  $('lfPlay').innerHTML=icon(running?'pause':'play');
  $('lfPlay').setAttribute('aria-label',running?'暂停演化':t===limit?'从头播放':'播放演化')
 }
 function stop(){
  running=false;cancelAnimationFrame(frame);playLabel()
 }
 function redraw(){
  if(!active||!history)return;
  draw(history,t,rule,focus);plot(history,reference,rule,metric,t)
 }
 function seek(n){
  stop();t=Math.max(0,Math.min(limit,n));render()
 }
 function tick(now){
  if(!active||!running)return;
  if(document.hidden||$('dialog').open){stop();redraw();return}
  const duration=reduced.matches?400:205;
  if(now-last>=duration){
   last=now;t++;
   if(t>=end)stop();
   render(running&&!reduced.matches?0:1)
  }else if(!reduced.matches)draw(history,t,rule,focus,(now-last)/duration);
  if(running)frame=requestAnimationFrame(tick)
 }
 function play(until=limit){
  stop();if(t===limit)t=0;
  end=until;last=performance.now();running=true;playLabel();render();
  frame=requestAnimationFrame(tick)
 }
 function indexFamily(){
  registry=new Map();
  for(const f of history){
   for(const u of f.units){
    if(!registry.has(u.id)){
     registry.set(u.id,{...u,birth:f.t,children:[]});
     if(u.parent)registry.get(u.parent).children.push(u.id)
    }
    registry.get(u.id).last=f.t
   }
  }
 }
 function compute(){
  stop();
  history=M.simulate(initial,rule);
  const alternative=rule.cut<limit?{cut:limit}:{repair:!rule.repair};
  reference=M.simulate(initial,{...rule,...alternative});
  indexFamily();render()
 }
 function begin(seed,source,beat,settings={}){
  initial=seed;origin=source;rule={...M.defaults,...settings};metric='count';t=beat;
  focus=seed[0]?.id;compute()
 }
 function preset(i){
  const [name,,beat,settings]=scenarios[i];
  begin(M.founders(),name,beat,settings)
 }
 function select(id){
  if(!here().units.some(u=>u.id===id))return;
  focus=id;specimen();draw(history,t,rule,focus)
 }
 function cycle(by){
  const list=here().units,n=list.length;if(!n)return;
  const index=list.findIndex(u=>u.id===focus);
  select(list[index<0?(by<0?n-1:0):(index+by+n)%n].id)
 }
 function specimen(){
  const list=here().units;
  let node=registry.get(focus);
  while(node&&node.birth>t)node=registry.get(node.parent);
  focus=node?.id??list[0]?.id;node=registry.get(focus);
  const u=chosen(),energy=u?.energy??0,shell=u?.shell??0;
  $('lfName').textContent=node?`${number(node.id)} 号 · 第 ${node.gen} 代 · ${u?'已活 '+u.age+' 拍':'已消亡'}`:'暂无星灵';
  $('lfName').style.color=node?V.hue(node.sign):'';
  $('lfPrevUnit').disabled=$('lfNextUnit').disabled=list.length<=(u?1:0);
  $('lfEnergy').value=energy;$('lfEnergyVal').textContent=energy+'/36';
  $('lfShell').value=shell;$('lfShellVal').textContent=shell+'%';
  const children=node?.children.filter(id=>registry.get(id).birth<=t).length;
  $('lfKin').textContent=!node?'需要活跃的旋涡核心':!u?`第 ${node.last+1} 拍消亡 · ${children} 个后代`:
   (node.parent?`亲代 ${number(node.parent)} 号`:'始祖')+` · 直接后代 ${children} 个`;
  $('lfTrace').disabled=!node
 }
 function report(){
  const f=here(),n=f.units.length,other=reference[t].units.length;
  const first=history.findIndex(row=>row.born>0);
  const total=[...registry.values()].filter(u=>u.birth<=t).length;
  const generation=Math.max(0,...f.units.map(u=>u.gen));
  let title,reason,action,run;
  if(!initial.length){
   title='这一拍没有生命的起点';
   reason='需要星群仍在点亮，并且能测到相位核。回到「涌现」选择有旋涡的时刻，或用双生旋涡重新开始。';
   action='载入双生旋涡';run=()=>preset(0)
  }else if(rule.cut<limit&&t>=rule.cut){
   title=!n?'星群已全部消亡':t===rule.cut?'最后一拍星光':`断光 ${t-rule.cut} 拍，剩下 ${n} 个`;
   reason=`第 ${rule.cut} 拍结束后断供。此刻星群还剩 ${f.energy} 份能量。保持供给的对照还有 ${other} 个星灵存活。`;
   action=n&&t<limit?'看断光之后':'回到断光前';run=n&&t<limit?()=>advance(16):()=>seek(rule.cut)
  }else if(!n){
   title=`第 ${history.findIndex(row=>!row.units.length)} 拍，族群消亡`;
   reason=`从 ${initial.length} 个始祖开始，诞生了 ${total-initial.length} 个后代。同一拍，${label()}的对照还有 ${other} 个星灵。`;
   action='重看最后一拍';run=()=>seek(history.findIndex(row=>!row.units.length)-1)
  }else if(rule.hit&&t>=rule.hit){
   const healed=f.units.filter(u=>u.shell===100).length;
   title=`冲击后，${healed} / ${n} 个外壳完好`;
   reason=`第 ${rule.hit} 拍的冲击额外扣去 68 点外壳。本拍修复花了 ${f.healing} 份能量。`+comparison();
   action=t<Math.min(limit,rule.hit+12)?'看冲击之后':'回到冲击时';
   run=t<Math.min(limit,rule.hit+12)?()=>advance(rule.hit+12-t):()=>seek(rule.hit)
  }else{
   title=f.born?`新生 ${f.born} 个，消亡 ${f.lost} 个`:total===initial.length?'第一代正在积蓄能量':`从 ${initial.length} 个始祖，到 ${n} 个星灵`;
   reason=total===initial.length?`储能达到 36、外壳至少 80，附近有空位时才能繁衍。${first>0?'首次繁衍发生在第 '+first+' 拍。':'这段历史中没有出现后代。'}`:
    `在世的星灵已到第 ${generation} 代。累计诞生 ${total-initial.length} 个后代，消亡 ${total-n} 个。`+comparison();
   action=first>0?'看首次繁衍':'恢复初始';
   run=first>0?()=>{focus=history[first].units.find(u=>!u.age).id;seek(first)}:()=>preset(0)
  }
  $('lfFinding').textContent=title;$('lfReason').textContent=reason;
  $('lfTest').textContent=action;$('lfTest').onclick=()=>{canvas.scrollIntoView({block:'nearest'});run()}
 }
 function comparison(){
  return rule.cut<limit?`对照组持续供光，存活 ${reference[t].units.length} 个。`:
   `从一开始${rule.repair?'关闭':'开启'}修复的对照存活 ${reference[t].units.length} 个。`
 }
 function render(fraction=1){
  const f=here(),n=f.units.length;
  $('lfBeat').textContent=`第 ${t} 拍`;$('lfSource').textContent=origin;
  $('lfCaption').textContent=`存活 ${n} · 新生 ${f.born} · 消亡 ${f.lost}`+(t>rule.cut||!rule.supply?' · 无光':'');
  $('lfBack').disabled=!t;$('lfNext').disabled=t===limit;
  $('lfSupply').value=rule.supply;$('lfSupplyVal').textContent=rule.supply;
  $('lfRepair').checked=rule.repair;
  $('lfHit').disabled=!rule.hit&&(!n||t===limit);
  $('lfHit').classList.toggle('on',!!rule.hit);
  $('lfHit').textContent=rule.hit?`撤销第 ${rule.hit} 拍冲击`:'冲击星群';
  $('lfCut').disabled=rule.cut===limit&&(!n||!rule.supply||t===limit);
  $('lfCut').textContent=rule.cut<limit?'撤销断供':'切断星光';
  $('lfCut').classList.toggle('on',rule.cut<limit);
  for(const b of $('lfMetrics').children)b.setAttribute('aria-pressed',b.dataset.metric===metric);
  const measured=V.value(f,metric),other=V.value(reference[t],metric);
  $('lfActual').textContent=measured;$('lfAltLabel').textContent=label();$('lfAlt').textContent=other;
  $('lfChart').setAttribute('aria-valuenow',t);
  $('lfChart').setAttribute('aria-valuetext',`第 ${t} 拍，${metric==='count'?'存活数':'总储能'} ${measured}，${label()}对照 ${other}`);
  canvas.setAttribute('aria-label',`第 ${t} 拍，存活 ${n} 个星灵，总储能 ${f.energy}。点按或使用左右方向键追踪个体`);
  specimen();report();draw(history,t,rule,focus,fraction);plot(history,reference,rule,metric,t)
 }

 function advance(steps){
  const death=history.findIndex(f=>f.t>t&&!f.units.length);
  const until=Math.min(t+steps,limit,death<0?limit:death);
  if(reduced.matches||t>=until)seek(until);else play(until)
 }
 $('lfPlay').onclick=()=>{if(running){stop();redraw()}else play()};
 $('lfRestart').onclick=()=>{t=0;play()};
 $('lfBack').onclick=()=>seek(t-1);$('lfNext').onclick=()=>seek(t+1);
 $('lfPrevUnit').onclick=()=>cycle(-1);$('lfNextUnit').onclick=()=>cycle(1);
 canvas.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();cycle(e.key==='ArrowLeft'?-1:1)}
 };
 $('lfLoad').onclick=()=>{
  const snap=emergence.snapshot();
  begin(M.founders(snap),`14 涌现 · 第 ${snap.t} 拍${snap.disconnected?'（断联）':''}`,0);
  canvas.scrollIntoView({block:'nearest'})
 };
 $('lfReset').onclick=()=>preset(0);
 $('lfSupply').oninput=e=>{rule.supply=+e.target.value;compute()};
 $('lfRepair').onchange=e=>{rule.repair=e.target.checked;compute()};
 $('lfCut').onclick=()=>{
  if(rule.cut<limit){rule.cut=limit;compute();return}
  rule.cut=t;compute();advance(16)
 };
 $('lfHit').onclick=()=>{
  if(rule.hit)rule.hit=0;
  else{rule.hit=t+1;t++}
  compute();canvas.scrollIntoView({block:'nearest'})
 };
 $('lfMetrics').onclick=e=>{
  if(e.target.dataset.metric){metric=e.target.dataset.metric;render()}
 };
 function zoom(){
  const full=document.body.classList.toggle('lfFull');
  $('lfZoom').setAttribute('aria-label',full?'退出放大':'放大星群');
  $('lfZoom').innerHTML=icon(full?'shrink':'expand')
 }
 $('lfZoom').onclick=zoom;
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('dialog').open&&document.body.classList.contains('lfFull'))zoom()
 });
 $('lfCases').onclick=()=>{
  stop();redraw();
  open('生命 · 思想实验','star','<div class="qStories" id="lfStories">'+scenarios.map(([name,desc],i)=>`<button data-case="${i}"><b>0${i+1}</b><span>${name}<small>${desc}</small></span>${icon('right')}</button>`).join('')+'</div><p class="fine">每个场景从同一对旋涡出发。选择场景会重置生命实验。</p>');
  $('lfStories').onclick=e=>{const b=e.target.closest('button');if(b){close();preset(+b.dataset.case)}}
 };
 $('lfTrace').onclick=()=>{
  stop();redraw();
  const path=[],target=registry.get(focus);
  for(let u=target;u;u=registry.get(u.parent))path.unshift(u);
  const children=target.children.map(id=>registry.get(id)).filter(u=>u.birth<=t);
  function entry(u){
   return `<button data-member="${u.id}" aria-current="${u===target}"><b>${number(u.id)} 号 · 第 ${u.gen} 代</b><span>${u.birth} 拍出生 · ${u.last<t?u.last+1+' 拍消亡':'仍在世'}</span>${icon('right')}</button>`
  }
  open(`${number(focus)} 号 · 第 ${t} 拍的谱系`,'branch',`<p>从始祖到当前个体。点一行，回到它出生的那一拍。</p>
   <div id="lfRegister">${path.map(entry).join('')}<h3>直接后代</h3>${children.length?children.map(entry).join(''):'<p>截至这一拍还没有直接后代。</p>'}</div>`,480);
  $('lfRegister').onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   close();focus=+b.dataset.member;seek(registry.get(focus).birth);canvas.scrollIntoView({block:'nearest'})
  }
 };
 $('lfLedger').onclick=()=>{
  stop();redraw();
  const f=here(),before=history[t? t-1:0].energy;
  open(`第 ${t} 拍 · 能量收支`,'chart',`<p>${t?'上一拍总储能':'初始总储能'} ${before}。本拍可用星光 ${t&&t<=rule.cut?rule.supply:0}，实际吸收 ${f.income}。每个星灵一拍最多吸收 6 份。</p>
   <div class="dMath">${before} ＋ ${f.income} 吸收 − ${f.upkeep} 维持 − ${f.healing} 修复<br>− ${f.division} 繁衍 − ${f.waste} 损失 ＝ ${f.energy} 剩余</div>
   <p>新生 ${f.born} 个，亲代转交的 ${f.born*14} 份储能仍在族群里。每次繁衍另消耗 4 份。损失含消亡个体带走的余额与储能溢出。</p>
   <p class="fine">左图显示到第 ${limit} 拍。${rule.cut<limit?'紫色虚线只撤销断供，其他规则不变。':'紫色虚线只将修复开关从第 0 拍起取反，两组在冲击前就可能不同。'}</p>`,540)
 };
 $('lfTeam').onclick=()=>{
  stop();redraw();
  const f=here();
  const rows=[
   ['收支守恒',`本拍吸收 ${f.income} 份能量，花在维持和修复上的有 ${f.upkeep+f.healing} 份。繁衍另花 ${f.division} 份。比较相邻两拍的总储能。`],
   ['断光检验','切断星光后，若还能永远维持自身，能量账本就有问题。看看最后一颗星灵在哪一拍熄灭。'],
   ['同一项干预',rule.cut<limit?'紫线保留原供给，与当前实验在断供前完全一致。':'两组从开始就使用不同的修复策略。若要比较冲击本身，用「撤销冲击」在同一拍复核。'],
   ['留多少余量','亲代每次交出 14 份能量，还要支付 4 份繁衍费用。试试在第一批后代出现的前后分别断光。'],
   ['家族也会老去吗','个体年龄不断增长，后代却从零开始。追溯一颗年轻星灵的谱系，看看它的始祖是否仍与它同在。']
  ];
  open('五位研究者 · 生命','group',rows.map(([title,value],i)=>`<div class="iReview" style="--tone:${palette[i]}">${badge(i)}<div><b>${names[i]} · ${title}</b><p>${value}</p></div></div>`).join(''),545)
 };
 function method(){
  return `<h3>星光怎样换来时间？</h3>
   <p>每个始祖带着 14 份能量和 100 点外壳。每拍先平分星光，余数轮流分配，每个个体最多收 6 份。然后年龄增加 1 拍，外壳磨损 2 点。冲击额外扣去 68 点。</p>
   <div class="dMath">维持费 ＝ 3 ＋ 已活满的 40 拍数<br>修复 2 点外壳花费 1 份能量，每拍最多花 4 份</div>
   <p>先付维持费，再用余量修复未破碎的外壳。能量或外壳归零，星灵就消亡。储能至少 36 且外壳至少 80 的幸存者，在附近有空位时可以分出后代。</p>
   <h3>后代继承什么？</h3>
   <p>亲代交出 14 份能量，再花 4 份繁衍费用。后代继承旋涡方向和颜色，年龄归零，外壳完整。每个个体最多存 36 份能量。空间上限为 26 个星灵，体型相互避让。</p>
   <p class="fine">这是人为设定的虚构生命模型。旋涡提供起点，代谢、修复与繁衍来自这一维新增的规则。</p>`
 }
 $('lfMath').onclick=()=>{stop();redraw();open('生命 · 星灵的规则','life',method(),585)};
 function help(){
  stop();redraw();
  open('生命维度 · 当旋涡有了后代','life',`<div class="noticebox">点「恢复初始」，再点「冲击星群」，看外壳从 100% 降到 38%。选「看冲击之后」，追踪哪些星灵能活下来。也可以切断星光，再撤销断供，比较同一拍。</div>
   <p>点按星灵或用左右方向键追踪个体。金色和青色代表两种旋涡方向。个体越大，储能越多。外圈的点越完整，外壳越完好。弧线连接在世的亲子。点「追溯谱系」可以回到某个祖先出生的那一拍。</p>
   <p>改变供光或修复开关会从初态重新推演。每次实验可以安排一次冲击和一次断供。冲击发生在下一拍，断供从当前拍结束后生效。撤销会按原规则重算。</p>
   <p>点按、拖动或用方向键在下图选拍。绿线显示当前族群，紫色虚线把修复开关从头反过来。安排断供后，紫线改为只撤销断供。两条曲线可以切换存活数和总储能。</p>
   <h3>从第 14 维出发</h3><p>默认取双生旋涡第 54 拍的两个核。「读入 14 涌现」复制当前已演化画面中的相位核，按位置和方向放置最多 8 个始祖，太近的起点会错开。若没有刚亮的星或没有相位核，就不会产生生命。</p>
   ${method()}`,610)
 }

 function save(){
  stop();redraw();
  const rows=[['拍','来源','组别','供光','自我修复','断供于拍末','冲击拍','存活','新生','消亡','总储能','吸收','维持','修复','繁衍','损失','个体','亲代','代数','年龄','方向','横坐标','纵坐标','个体储能','外壳']];
  for(let i=0;i<=limit;i++)[history,reference].forEach((series,k)=>{
   const f=series[i],cut=k?limit:rule.cut,repair=k&&rule.cut===limit?!rule.repair:rule.repair;
   const shared=[i,origin,k?label()+'对照':'当前',rule.supply,repair?1:0,cut===limit?'':cut,rule.hit||'',f.units.length,f.born,f.lost,f.energy,f.income,f.upkeep,f.healing,f.division,f.waste];
   for(const u of f.units)rows.push([...shared,u.id,u.parent,u.gen,u.age,u.sign,u.x,u.y,u.energy,u.shell]);
   if(!f.units.length)rows.push([...shared,...Array(9).fill('')])
  });
  downloadCSV('Genesis-Life.csv',rows)
 }
 function activate(on){
  active=on;$('lifeLab').hidden=!on;
  if(!on){stop();if(document.body.classList.contains('lfFull'))zoom();return}
  if(!history)preset(0);else redraw()
 }
 const resize=new ResizeObserver(redraw);
 resize.observe(canvas);resize.observe($('lfChart'));
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&running){stop();redraw()}});
 function snapshot(){
  if(!history)preset(0);
  return {t,units:here().units.map(({id,sign,energy})=>({id,sign,energy}))}
 }
 return {activate,help,save,snapshot}
};
