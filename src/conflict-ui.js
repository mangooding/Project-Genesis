globalThis.installConflict=function(options,symbiosis){
 'use strict';
 const {icon,open,close,downloadCSV,names,palette,badge}=options;
 const $=id=>document.getElementById(id),M=ConflictModel,V=ConflictView,{fmt}=V;
 const {scarcity,limit,need}=M,who=['甲','乙'],actions={share:'守约',grab:'抢占',reply:'反制',none:'未行动'};
 const order={a:'甲先',b:'乙先',alternate:'轮流'};
 const canvas=$('cfScene'),draw=V.scene(canvas,inspect),plot=V.chart($('cfChart'),pick);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const cases=[
  ['最后一次机会','甲抢占，乙从下一拍起反制。现在是第 5 拍，试试立即停战，再和晚一拍比较。',5,{}],
  ['第一轮反制','甲先抢到了 6 份光。再走一拍，看乙会怎样回应，双方还要额外付出多少。',1,{}],
  ['太晚的停战','第 7 拍结束后改为平分。两颗星能否撑到回暖？撤销停战，比较同一拍。',12,{truce:7}],
  ['永远的先手','甲乙都抢占，甲始终先领。把顺序改成乙先，看看先手改变了谁的命运。',12,{b:'grab',priority:'a'}],
  ['单方面守约','乙始终守约，即使甲一再抢占也不反制。没有正面冲突，乙就能活下来吗？',9,{b:'share'}],
  ['再少两份光','短缺期供光降到 5 份。打开「停战时机」，看看从第 0 拍起就守约够不够。',5,{supply:5}]
 ];
 let active=false,running=false,frame,last,until,t,source,initial,rule,history,reference,base,peaceRuns,ends,latest,mode;
 const here=()=>history[t],settled=()=>rule.truce<=scarcity;
 const result=f=>!f.units.length?'无星灵':f.alive===2?'双方存活':!f.alive?'双方熄灭':(f.units[0].alive?'仅甲':'仅乙')+'存活';
 const selected={cfA:'a',cfB:'b',cfPriority:'priority'};
 function playLabel(){
  $('cfPlay').innerHTML=icon(running?'pause':'play');
  $('cfPlay').setAttribute('aria-label',running?'暂停推演':t===limit?'从头播放':'播放推演')
 }
 function stop(){running=false;cancelAnimationFrame(frame);playLabel()}
 function redraw(){
  if(!active||!history)return;
  draw(here());plot(mode,history,reference,ends,t,rule.truce)
 }
 function tick(now){
  if(!active||!running)return;
  if(document.hidden||$('dialog').open){stop();redraw();return}
  const elapsed=now-last,ms=reduced.matches?850:550;
  if(elapsed>=ms){
   last=now;t++;
   if(t>=until)stop();render()
  }else if(!reduced.matches)draw(here(),t+elapsed/ms);
  if(running)frame=requestAnimationFrame(tick)
 }
 function play(end=limit){
  stop();mode='time';if(t===limit)t=0;
  until=end;last=performance.now();running=true;render();frame=requestAnimationFrame(tick)
 }
 function seek(n){stop();mode='time';t=Math.min(limit,Math.max(0,n));render()}
 function compare(){
  history=settled()?peaceRuns[rule.truce]:base;
  reference=settled()?base:peaceRuns[0]
 }
 function compute(){
  stop();
  base=M.simulate(initial,{...rule,truce:limit});
  // Enumerate every cutoff. Success is not necessarily monotone in time.
  peaceRuns=Array.from({length:scarcity+1},(_,truce)=>M.simulate(initial,{...rule,truce}));
  ends=peaceRuns.map(run=>run[limit]);
  latest=-1;ends.forEach((f,i)=>{if(f.alive===2)latest=i});
  compare();render()
 }
 function begin(seed,name,beat,settings={}){
  initial=seed;source=name;t=beat;rule={...M.defaults,...settings};mode='time';compute()
 }
 function preset(i){
  const [name,,beat,settings]=cases[i];begin(M.seed(),name,beat,settings)
 }
 function tryTruce(n){
  stop();mode='peace';t=limit;rule.truce=Math.max(0,Math.min(scarcity,n));compare();render()
 }
 function pick(n){if(mode==='peace')tryTruce(n);else seek(n)}
 function report(){
  const f=here(),cut=rule.truce,grid=mode==='peace',loss=history.slice(0,t+1).reduce((n,row)=>n+row.loss,0);
  const [a,b]=f.units;
  let title,reason,button,run;
  if(!a||initial.units.filter(u=>u.alive).length<2){
   title=a?'没有两颗存活的星灵':'没有星灵可供观察';
   reason='共生实验中已经熄灭的星灵不会复活。选一个甲乙都存活的时刻重新读入，或载入默认星群。';
   button='载入默认星群';run=()=>preset(0)
  }else{
   const next=latest>=0&&latest<scarcity&&cut===latest;
   if(latest===-1||latest===scarcity){
    button=grid?'回看短缺期':'比较停战时机';
    run=grid?()=>seek(1):()=>tryTruce(0)
   }else{
    button=next?'再晚一拍停战':`试第 ${latest} 拍停战`;
    run=()=>tryTruce(next?latest+1:latest)
   }
   if(grid){
    title=`第 ${cut} 拍后停战，${result(f)}`;
    reason=`到第 ${limit} 拍，若不停战则${result(base[limit])}。`+(latest<0?'所有停战时刻都无法让两颗星同时存活。试试增加供光。':
     latest===scarcity?'不干预也能让两颗星存活。点选其他列，检查更早停战的结果。':`第 ${latest} 拍末是能保住双方的最晚时刻。点选任一列查看结果。`)
   }else if(!f.alive||f.alive===1){
    title=`第 ${t} 拍，${result(f)}`;
    const deaths=who.map((name,i)=>{const dead=history.find(row=>!row.units[i].alive);return dead&&dead.t<=t?`${name}在第 ${dead.t} 拍熄灭`:''}).filter(Boolean);
    reason=deaths.join('，')+'。'+(settled()?`如果不停战，同一拍${result(reference[t])}。`:`如果双方一开始就守约，同一拍${result(reference[t])}。`)
   }else if(f.peace){
    title='停战后，双方都还在发光';
    reason=`第 ${cut} 拍结束后双方改为平分。若按原策略继续，第 ${t} 拍${result(reference[t])}。停战前已经损失的 ${fmt(loss)} 份光不能追回。`
   }else if(!t){
    title='光还在环里';
    reason=`甲乙各要 ${need} 份光。接下来 ${scarcity} 拍，每拍两颗星合计只能采到 ${rule.supply} 份。先看谁会改变约定。`
   }else if(f.clash){
    title=`双方抢占，${who[f.priority]}先领`;
    reason=`这拍损耗 ${fmt(f.loss)} 份，甲领到 ${fmt(a.taken)} 份，乙领到 ${fmt(b.taken)} 份。`+
     (latest>=0&&latest<scarcity&&t===latest?'现在停战还能让双方存活。再晚一拍会怎样？':`冲突已累计损耗 ${fmt(loss)} 份光。`)
   }else if(f.priority!==null){
    title=`${who[f.priority]}抢占，${who[1-f.priority]}守约`;
    reason=`抢占的一方可以先领最多 6 份。只要另一方不抢，就不会额外消耗光。看看下一拍的回应。`
   }else{
    title=t>scarcity?'星光回暖，双方存活':'双方都按约定领取';
    reason=`各自领到 ${fmt(a.taken)} 份光，共生环剩余 ${fmt(f.ring)} 份。${t<=scarcity?'若领到的光不够维持一拍，差额从各自的储备扣除。':'换一种策略，对照同一批星灵的结局。'}`
   }
  }
  $('cfFinding').textContent=title;$('cfReason').textContent=reason;
  $('cfTest').textContent=button;$('cfTest').onclick=()=>{
   run();$(mode==='peace'?'cfPlot':'cfScope').scrollIntoView({block:'nearest'})
  }
 }
 function render(){
  const f=here(),none=!f.units.length,grid=mode==='peace';
  const resultLabel=settled()?'不停战':'始终守约';
  $('cfSource').textContent=source;$('cfBeat').textContent=`第 ${t} 拍`;
  $('cfCaption').textContent=(t===0?'初始储备':t<=scarcity?'短缺期':'回暖期')+' · '+(f.peace?'已停战 · ':'')+`存活 ${f.alive} / ${f.units.length}`;
  $('cfBack').disabled=t===0;$('cfNext').disabled=t===limit;
  $('cfPlay').disabled=$('cfRestart').disabled=none;
  $('cfTruce').disabled=!settled()&&(f.alive!==2||t>scarcity);
  $('cfTruce').textContent=settled()?'撤销停战':'此刻停战';
  $('cfTruce').classList.toggle('on',settled());
  for(const [id,key] of Object.entries(selected)){
   for(const b of $(id).children)b.setAttribute('aria-pressed',b.dataset.value===rule[key])
  }
  $('cfSupply').value=rule.supply;$('cfSupplyVal').textContent=rule.supply+' 份';
  $('cfTakeA').textContent=none?'—':fmt(f.units[0].taken);
  $('cfTakeB').textContent=none?'—':fmt(f.units[1].taken);
  $('cfBurn').textContent=fmt(f.loss);
  $('cfLeft').disabled=$('cfRight').disabled=none;
  for(const b of $('cfModes').children)b.setAttribute('aria-pressed',b.dataset.mode===mode);
  $('cfPlotTitle').textContent=grid?'存活结果':'剩余光能';
  $('cfActual').textContent=grid?`第 ${rule.truce} 拍后停战`:`当前 ${fmt(f.total)}`;
  $('cfOther').textContent=grid?result(f):`${resultLabel} ${fmt(reference[t].total)}`;
  const chart=$('cfChart');
  chart.setAttribute('aria-label',grid?'选择从哪一拍结束后停战':'选择观察拍号');
  chart.setAttribute('aria-valuemax',grid?scarcity:limit);
  chart.setAttribute('aria-valuenow',grid?rule.truce:t);
  chart.setAttribute('aria-valuetext',grid?`第 ${rule.truce} 拍后停战，${result(f)}`:`第 ${t} 拍，当前余光 ${fmt(f.total)}，${resultLabel}余光 ${fmt(reference[t].total)}`);
  canvas.setAttribute('aria-label',`第 ${t} 拍，甲乙的行动为${f.units.map(u=>actions[u.action]).join('、')}，环中余光 ${fmt(f.ring)}。左右方向键查看甲乙，回车核对收支。`);
  playLabel();report();redraw()
 }

 $('cfPlay').onclick=()=>{if(running){stop();redraw()}else play()};
 $('cfRestart').onclick=()=>{t=0;play()};
 $('cfBack').onclick=()=>seek(t-1);$('cfNext').onclick=()=>seek(t+1);
 $('cfReset').onclick=()=>preset(0);
 $('cfLoad').onclick=()=>{
  const snap=symbiosis.snapshot();
  begin(M.seed(snap),`17 共生 · ${snap.world} · ${snap.t} 拍`,0);canvas.scrollIntoView({block:'nearest'})
 };
 for(const [id,key] of Object.entries(selected))$(id).onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  rule[key]=b.dataset.value;compute()
 };
 $('cfSupply').oninput=e=>{rule.supply=+e.target.value;compute()};
 $('cfTruce').onclick=()=>{
  stop();mode='time';
  if(settled()){rule.truce=limit;compare();render();return}
  rule.truce=t;compare();
  if(reduced.matches)seek(scarcity+1);else play(scarcity+1)
 };
 $('cfModes').onclick=e=>{
  if(e.target.dataset.mode==='peace'&&mode!=='peace')tryTruce(settled()?rule.truce:Math.min(t,scarcity));
  if(e.target.dataset.mode==='time'&&mode!=='time')seek(rule.truce)
 };
 function zoom(){
  const full=document.body.classList.toggle('cfFull');
  $('cfZoom').setAttribute('aria-label',full?'退出放大':'放大星群');
  $('cfZoom').innerHTML=icon(full?'shrink':'expand')
 }
 $('cfZoom').onclick=zoom;
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('dialog').open&&document.body.classList.contains('cfFull'))zoom()
 });
 $('cfCases').onclick=()=>{
  stop();redraw();
  open('冲突 · 思想实验','star','<div class="qStories" id="cfStories">'+cases.map(([name,desc],i)=>`<button data-case="${i}"><b>0${i+1}</b><span>${name}<small>${desc}</small></span>${icon('right')}</button>`).join('')+'</div><p class="fine">每个场景都从「共生」默认第 12 拍出发。其他维度的进度保持不变。</p>');
  $('cfStories').onclick=e=>{const b=e.target.closest('button');if(b){close();preset(+b.dataset.case)}}
 };
 function inspect(i){
  if(i===2){ledger();return}
  stop();redraw();
  const f=here(),u=f.units[i];if(!u)return;
  const prev=history[Math.max(0,t-1)],p=prev.units[i],policy=i?rule.b:rule.a;
  let reason;
  if(!t)reason='从这一拍的个人储备出发。下一拍双方同时决定怎样领光。';
  else if(!p.alive)reason='此前已经熄灭，无法再领取新光。';
  else if(prev.alive<2)reason='只剩一方时不再争抢。失去对方后，光源也只剩一半。';
  else if(f.peace)reason=`第 ${rule.truce} 拍后停战，双方都按守约规则领取。`;
  else if(policy==='reply')reason=`上一拍${who[1-i]}${actions[prev.units[1-i].action]}，所以本拍${who[i]}${actions[u.action]}。反制只看上一拍。`;
  else reason=policy==='grab'?'选择抢占，本拍争取最多 6 份光。':'选择守约，本拍只领维持所需的光。';
  const paid=t&&u.alive?need:0,spill=t?p.stock+u.taken-paid-u.stock:0;
  open(`${who[i]} · ${u.id} 号星灵`,'life',`<p>${source}。色阶 ${u.trait}，始祖 ${u.root} 号。设定策略为${actions[policy]}。</p>
   <h3>第 ${t} 拍 · ${actions[u.action]}</h3><p>${reason}</p>
   <div class="dMath">原有 ${fmt(p.stock)} ＋ 领取 ${fmt(u.taken)} − 维持 ${paid} − 散失 ${fmt(spill)} ＝ 剩余 ${fmt(u.stock)}</div>
   <p>${u.alive?'个人储备上限为 8 份。付完维持费后即使一份不剩，也能活到下一拍。':`第 ${history.find(f=>!f.units[i].alive).t} 拍已经熄灭，余光随之散失。`}</p>`,510)
 }
 function ledger(){
  stop();redraw();
  const f=here(),prev=history[Math.max(0,t-1)];
  const rows=f.units.map((u,i)=>`<tr><th>${who[i]}</th><td>${actions[u.action]}</td><td>${fmt(prev.units[i].stock)}</td><td>${fmt(u.taken)}</td><td>${t&&u.alive?need:0}</td><td>${fmt(u.stock)}</td></tr>`).join('');
  open(`第 ${t} 拍 · 光能收支`,'chart',`<p>${t?'上一拍':'初始'}共生环存光 ${fmt(prev.ring)} 份，本拍新增 ${fmt(f.income)} 份。${f.priority===null?'本拍没有争抢。':`${who[f.priority]}先领。`}结算后环中剩下 ${fmt(f.ring)} 份。</p>
   <div id="cfRecords"><table><thead><tr><th>星灵</th><th>行动</th><th>原有</th><th>领取</th><th>维持</th><th>剩余</th></tr></thead><tbody>${rows}</tbody></table></div>
   <div class="dMath">上拍总量 ＋ 新光 − 争抢损耗 − 维持 − 其他散失<br>${fmt(prev.total)} ＋ ${fmt(f.income)} − ${fmt(f.loss)} − ${fmt(f.spent)} − ${fmt(f.waste)} ＝ ${fmt(f.total)}</div>
   <p class="fine">总量含个人储备和共生环。多领后存不下的光、熄灭时的余额及无法存入环的光都计入其他散失。</p>`,555)
 }
 $('cfLeft').onclick=()=>inspect(0);$('cfRight').onclick=()=>inspect(1);
 $('cfLoss').onclick=$('cfLedger').onclick=ledger;
 $('cfTeam').onclick=()=>{
  stop();redraw();
  const rows=[
   ['能量去哪了',`这一拍新增 ${fmt(here().income)} 份，争抢损耗 ${fmt(here().loss)} 份，其他散失 ${fmt(here().waste)} 份。进到收支表，区分冲突损耗和储备溢出。`],
   ['单方面守约','只让一方抢占，另一方始终守约。如果没有双抢损耗，是否就足以保证两颗星都活下来？'],
   ['谁先行动','保持策略和供光不变，只交换双抢时的先手。比较两种结果，看看获胜的一方是否也随之改变。'],
   ['扫描所有时机',`逐一比较第 0 至 ${scarcity} 拍结束后停战的结果，其中有 ${ends.filter(f=>f.alive===2).length} 种能保住双方。提前停战也可能改变余光分配。`],
   ['共同的损失','当一颗星拿走最后的光，它可能也失去了维持共生环的伙伴。从下一拍起，独活的一方只能采到此前一半的光。']
  ];
  open('五位研究者 · 冲突','group',rows.map(([title,value],i)=>`<div class="iReview" style="--tone:${palette[i]}">${badge(i)}<div><b>${names[i]} · ${title}</b><p>${value}</p></div></div>`).join(''),545)
 };
 function method(){
  return `<h3>共同的光源</h3>
   <p>第 1 至 12 拍是短缺期，两颗星共用每拍设定的供光。第 13 拍起回暖，每拍供光 12 份。只剩一颗星时，供光减半。本拍新光与环内储备合并分配。</p>
   <p>守约只取所需的 4 份。双方守约时平分，每人最多 4 份。抢占最多取 6 份，若只有一方抢占，它先领。反制者第一拍守约，之后只在对方上一拍抢占时才抢占。</p>
   <div class="dMath">双抢先损耗 2 份光，不足 2 份则全部损耗<br>再按争抢顺序领取。轮流时奇数拍甲先，偶数拍乙先</div>
   <p>个人原有储备加上领到的光，付满 4 份就能存活，否则熄灭。个人最多存 8 份，溢出部分散失。双方都活着时，尚未分配的光可存入共生环，最多 16 份。失去伙伴后环消散。</p>
   <p class="fine">这是一个虚构的资源分配实验。每种策略都按照设定执行，结果由库存和规则共同决定。</p>`
 }
 $('cfMath').onclick=()=>{stop();redraw();open('冲突 · 分光规则','conflict',method(),575)};
 function help(){
  stop();redraw();
  open('冲突维度 · 共生环之争','conflict',`<div class="noticebox">默认停在第 5 拍。点「此刻停战」，再点「再晚一拍停战」，比较谁能活过短缺期。点两颗星查看它们的决定与个人收支。</div>
   <p>改动策略、争抢顺序和供光会从同一起点重算。停战在所选拍结束后生效，此后的每一拍双方都守约。撤销停战可在同一拍查看原策略的结果。</p>
   <p>「逐拍变化」显示个人和共生环的剩余光能总和。实线是当前推演。尚未停战时，虚线是从头守约的对照。停战后，虚线改为沿用原策略的对照。</p>
   <p>「停战时机」每列代表在这一拍结束后停战，两行分别显示甲乙第 24 拍的存活情况。点按、拖动或用方向键选列，场景会显示终局。切回「逐拍变化」可回到所选拍再播放。</p>
   <p>「读入 17 共生」复制当前世界的星灵、存活状态和库存。一份金光和一份蓝光配成一份可用光，个人与环分别配对，未配对的余光不带入。默认从共生环世界第 12 拍开始。</p>
   ${method()}`,610)
 }

 function save(){
  stop();redraw();
  const rows=[['来源','甲策略','乙策略','双抢顺序','短缺期供光','停战于拍末','拍','已停战','双抢','先领','新增','冲突损耗','维持','其他散失','共生环','总量','存活数',...who.flatMap(name=>['编号','始祖','色阶','行动','领取','储备','存活'].map(k=>name+k))]];
  for(const [cut,run] of [base,...peaceRuns].entries())for(const f of run){
   const individuals=f.units.flatMap(u=>[u.id,u.root,u.trait,actions[u.action],u.taken,u.stock,+u.alive]);
   rows.push([source,actions[rule.a],actions[rule.b],order[rule.priority],rule.supply,cut===0?'不停战':cut-1,f.t,+f.peace,+f.clash,who[f.priority]||'',f.income,f.loss,f.spent,f.waste,f.ring,f.total,f.alive,
    ...(individuals.length?individuals:Array(14).fill(''))])
  }
  downloadCSV('Genesis-Conflict.csv',rows)
 }
 function activate(on){
  active=on;$('conflictLab').hidden=!on;
  if(!active){stop();if(document.body.classList.contains('cfFull'))zoom();return}
  if(!history)preset(0);else redraw()
 }
 const resize=new ResizeObserver(redraw);
 resize.observe(canvas);resize.observe($('cfChart'));
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&running){stop();redraw()}});
 function snapshot(){
  if(!history)preset(0);
  const {supply,priority}=rule;
  return {supply,priority,history:history.slice(0,t+1).map(f=>({...f,units:f.units.map(u=>({...u}))}))}
 }
 return {activate,help,save,snapshot}
};
