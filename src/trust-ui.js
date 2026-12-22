globalThis.installTrust=function(options,conflict){
 'use strict';
 const {icon,open,close,downloadCSV,names,palette,badge}=options;
 const $=id=>document.getElementById(id),M=TrustModel,V=TrustView,{fmt}=ConflictView;
 const {limit,threshold}=M,{scarcity}=ConflictModel;
 const canvas=$('trScene'),draw=V.scene(canvas,inspect),plot=V.chart($('trChart'),pick);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const who=['甲','乙'],party={a:'甲',b:'乙',both:'双方',none:'无'};
 const action={share:'守约',grab:'抢占',none:'—'},cause={initial:'起点',auto:'自主',breach:'指定抢占',pledge:'履约',alone:'独活',none:'已熄灭'};
 const knobs={trStart:['start',''],trGain:['gain','+'],trPenalty:['penalty','−'],trBreach:['breach','',' 拍']};
 const buttons={trBreaker:'breaker',trPledge:'pledge'};
 const cases=[
  ['一次失约','两颗星原本都相信对方。甲只抢一次，乙能在同一拍察觉吗？',3,{}],
  ['从未失约','取消指定抢占。保持相同的供光和记忆规则，对照第 5 拍。',5,{breaker:'none'}],
  ['没有人先动手','初始信任只有 45 分，取消指定抢占。从第 0 拍出发，观察它们第一次分光。',0,{start:45,breaker:'none'}],
  ['只差一分','把抢占扣分设为 31。第 3 拍后乙只剩 49 分。把扣分调到 30，再看下一拍。',3,{penalty:31}],
  ['一个人的承诺','第 5 拍后，只有甲承诺守约 5 拍。点乙，看它在甲熄灭前累计了多少信任。',9,{pledge:'a',duration:5}],
  ['共同活着，仍然互疑','第 5 拍后一起守约 3 拍。点「修复时长」，比较多守约一拍和两拍的结果。',24,{duration:3}]
 ];
 let active=false,running=false,frame,last,until,initial,source,t,rule,mode,runs,ends,history;
 const here=()=>history[t],grid=()=>mode==='pact',both=f=>f.alive===2;
 const scores=f=>f.units.map(u=>u.trust).join(' / ');
 const outcome=f=>!f.units.length?'没有星灵':both(f)?'双方存活':!f.alive?'双方熄灭':(f.units[0].alive?'仅甲':'仅乙')+'存活';
 const voluntary=f=>both(f)&&f.units.every(u=>u.reason==='auto'&&u.action==='share');
 const plan=()=>rule.duration?party[rule.pledge]+'承诺 '+rule.duration+' 拍':'不作承诺';
 function playLabel(){
  $('trPlay').innerHTML=icon(running?'pause':'play');
  $('trPlay').setAttribute('aria-label',running?'暂停推演':grid()?'从承诺前一拍播放':t===limit?'从头播放':'播放推演')
 }
 function stop(){running=false;cancelAnimationFrame(frame);playLabel()}
 function redraw(){
  if(!active||!history)return;
  draw(here());plot(mode,history,ends,t,rule)
 }
 function tick(now){
  if(!active||!running)return;
  if(document.hidden||$('dialog').open){stop();redraw();return}
  const ms=reduced.matches?950:680,elapsed=now-last;
  if(elapsed>=ms){
   last=now;t++;if(t>=until)stop();render()
  }else if(!reduced.matches)draw(here(),t+elapsed/ms);
  if(running)frame=requestAnimationFrame(tick)
 }
 function play(end=limit){
  stop();
  if(grid())t=rule.after;
  if(t>=end)t=0;
  mode='time';until=end;last=performance.now();running=true;render();frame=requestAnimationFrame(tick)
 }
 function seek(n){stop();mode='time';t=Math.min(limit,Math.max(0,n));render()}
 function compute(){
  stop();
  runs=Array.from({length:6},(_,duration)=>M.simulate(initial,{...rule,duration}));
  ends=runs.map((run,n)=>{
   // Only count unforced cooperation sustained through the last beat.
   let first=limit+1;
   while(first>rule.after+n+1&&voluntary(run[first-1]))first--;
   return {f:run[limit],stable:first<=limit,first}
  });
  history=runs[rule.duration];render()
 }
 function begin(seed,name,beat,settings={}){
  initial=seed;source=name;t=beat;rule={...M.defaults,...settings};mode='time';compute()
 }
 function preset(i){const [name,,beat,settings]=cases[i];begin(M.seed(),name,beat,settings)}
 function compare(after,duration){
  if(document.body.classList.contains('trFull'))zoom();
  rule.after=after;rule.duration=duration;mode='pact';t=limit;compute();
  $('trPlot').scrollIntoView({block:'nearest'})
 }
 function pick(n){
  if(!grid()){seek(n);return}
  rule.duration=n;history=runs[n];render()
 }
 function repair(){compare(t,5)}
 function replay(){
  t=rule.after;mode='time';
  if(reduced.matches)seek(t);else play(t+rule.duration+1);
  canvas.scrollIntoView({block:'nearest'})
 }
 function report(){
  const f=here(),[a,b]=f.units,prev=history[Math.max(0,t-1)];
  const {after,duration}=rule,end=after+duration,entry=ends[duration];
  const breach=f.units.findIndex(u=>u.reason==='breach');
  let title,reason,label,run;
  if(!both(history[0])){
   title=a?'缺少一位伙伴':'没有星灵参与实验';
   reason='熄灭的星灵无法重新行动。请读入两颗星都活着的冲突时刻，或载入默认星群。';
   label='载入默认星群';run=()=>preset(0)
  }else if(grid()){
   title=plan()+'，'+outcome(f);
   const next=history[end+1],actions=next.units.map(u=>action[u.action]).join('、');
   const decision=both(history[end])?'第 '+(end+1)+' 拍，甲乙分别选择'+actions+'。':'第 '+end+' 拍末已经无法共同分光。';
   const effect=entry.stable?'从第 '+entry.first+' 拍起，双方一直自愿守约到终局。':
    both(f)?'虽然都活到了第 24 拍，双方仍未恢复自主合作。':
    who.map((name,i)=>{
     const death=history.find(row=>!row.units[i].alive);if(!death)return '';
     const light=history[death.t-1].units[i].stock+death.units[i].taken;
     return '第 '+death.t+' 拍'+name+'只有 '+fmt(light)+' 份光，不足 4 份，熄灭。'
    }).join('');
   reason=decision+effect+(duration?'未作承诺时，'+outcome(ends[0].f)+'。':'');
   label='回看过程';run=replay
  }else{
   const next=Math.min(t+2,limit),canRepair=both(f)&&t<=scarcity;
   if(breach>=0&&t<limit&&!duration){
    label='再走两拍';run=()=>reduced.matches?seek(next):play(next)
   }else if(canRepair&&!duration){
    label='比较修复时长';run=repair
   }else{
    label='比较修复时长';run=()=>compare(after,duration)
   }
   if(!both(f)){
    title='第 '+t+' 拍，'+outcome(f);
    const death=history.find(row=>!both(row));
    reason='第 '+death.t+' 拍，'+who.filter((_,i)=>!death.units[i].alive).join('、')+'的光不够维持生命。此后信任停留在最后一次共同分光的分数。'
   }else if(!t){
    title=initial.past.length?'带着上一轮的记忆出发':'还没有人抢过光';
    reason=(initial.past.length?'依次读入 '+initial.past.length+' 次共同分光，甲乙信任变为 '+scores(f)+'。':'起点是 '+rule.start+' 分。')+'达到 50 分就守约，低于 50 分就抢占。点下一拍，看看谁先出手。'
   }else if(breach>=0){
    title=who[breach]+'抢占，'+who[1-breach]+action[f.units[1-breach].action];
    reason='两颗星同时行动。'+who[1-breach]+'对'+who[breach]+'的信任从 '+prev.units[1-breach].trust+' 变成 '+f.units[1-breach].trust+'。'+who[breach]+'看到对方'+action[f.units[1-breach].action]+'，信任变成 '+f.units[breach].trust+'。下一拍才会按新分数行动。'
   }else if(t>after&&t<=end){
    title=party[rule.pledge]+'履约中 · 第 '+(t-after)+' / '+duration+' 拍';
    reason='甲乙的信任为 '+scores(f)+'。第 '+(end+1)+' 拍起承诺解除，观察双方能否自愿守约。点星体可以核对它的判断。'
   }else if(f.clash){
    title='两颗星都在抢光';
    reason='上一拍末的信任为 '+scores(prev)+'，都低于 50。本拍争抢损耗 '+fmt(f.loss)+' 份光。'+(canRepair?'可以从此刻起，让一方或双方试着守约。':'即使两颗星都还活着，它们也可能一直争抢。')
   }else if(f.priority!==null){
    title=who[f.priority]+'开始抢占';
    reason='上一拍末，'+who[f.priority]+'的信任只有 '+prev.units[f.priority].trust+'，低于 50。对方仍选择守约。这一拍结束后，甲乙的信任为 '+scores(f)+'。'
   }else{
    title=duration&&t>end?'承诺已到期，双方仍在守约':'双方自愿守约';
    reason='行动前的信任为 '+scores(prev)+'，都达到 50。双方各领 '+fmt(a.taken)+' 份光，环中还剩 '+fmt(f.ring)+' 份。'+(t===limit?'试试改变抢占扣分，再回看分岔。':'点星体查看选择的依据。')
   }
  }
  $('trFinding').textContent=title;$('trReason').textContent=reason;
  $('trTest').textContent=label;$('trTest').onclick=run
 }
 function render(){
  const f=here(),none=!f.units.length,comparing=grid(),{duration,after}=rule;
  const activePact=duration&&t>after&&t<=after+duration;
  $('trSource').textContent=source;$('trBeat').textContent='第 '+t+' 拍';
  $('trCaption').textContent=(activePact?'承诺期':!t?'初始记忆':t<=scarcity?'短缺期':'回暖期')+' · 存活 '+f.alive+' / '+f.units.length;
  $('trBack').disabled=!t;$('trNext').disabled=t===limit;
  $('trPlay').disabled=$('trRestart').disabled=none;
  $('trPact').disabled=!duration&&(!both(f)||t>scarcity);
  $('trPact').textContent=duration?'撤销承诺':'从此刻修复';$('trPact').classList.toggle('on',duration>0);
  for(const [id,[key,prefix,suffix='']] of Object.entries(knobs)){
   $(id).value=rule[key];$(id+'Val').textContent=prefix+rule[key]+suffix
  }
  $('trBreach').disabled=rule.breaker==='none';
  for(const [id,key] of Object.entries(buttons)){
   for(const b of $(id).children)b.setAttribute('aria-pressed',b.dataset.v===rule[key])
  }
  for(const [i,id] of ['trA','trB'].entries()){
   $(id).disabled=none;$(i?'trScoreB':'trScoreA').textContent=none?'—':f.units[i].trust
  }
  for(const b of $('trModes').children)b.setAttribute('aria-pressed',b.dataset.mode===mode);
  $('trTitle').textContent=comparing?'第 '+after+' 拍后':'双向信任';
  $('trNote').textContent=comparing?party[rule.pledge]+'承诺时长 · 第 24 拍结果':
   duration?'第 '+after+' 拍后'+plan()+' · 门槛 50':'橙线 甲对乙 · 蓝线 乙对甲 · 门槛 50';
  const chart=$('trChart');
  chart.setAttribute('aria-label',comparing?'选择承诺时长':'选择观察拍号');
  chart.setAttribute('aria-valuemax',comparing?5:limit);
  chart.setAttribute('aria-valuenow',comparing?duration:t);
  chart.setAttribute('aria-valuetext',(comparing?plan()+'，'+outcome(f):'第 '+t+' 拍')+(none?'':'，甲乙信任 '+scores(f)));
  canvas.setAttribute('aria-label','第 '+t+' 拍，'+outcome(f)+(none?'':'，甲乙信任 '+scores(f)+'。左右方向键查看星体，回车查看记录。'));
  report();playLabel();redraw()
 }
 $('trPlay').onclick=()=>{if(running){stop();redraw()}else play()};
 $('trRestart').onclick=()=>{mode='time';t=0;play()};
 $('trBack').onclick=()=>seek(t-1);$('trNext').onclick=()=>seek(t+1);
 $('trReset').onclick=()=>preset(0);
 $('trLoad').onclick=()=>{
  const snap=conflict.snapshot();
  begin(M.seed(snap),'18 冲突 · 第 '+snap.history.at(-1).t+' 拍',0,{breaker:'none'});
  canvas.scrollIntoView({block:'nearest'})
 };
 for(const [id,[key]] of Object.entries(knobs))$(id).oninput=e=>{rule[key]=+e.target.value;compute()};
 for(const [id,key] of Object.entries(buttons))$(id).onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  rule[key]=b.dataset.v;compute()
 };
 $('trPact').onclick=()=>{
  if(!rule.duration){repair();return}
  if(grid())t=rule.after;
  mode='time';rule.duration=0;compute()
 };
 $('trModes').onclick=e=>{
  const target=e.target.dataset.mode;
  if(target==='time'&&grid())seek(rule.after);
  if(target==='pact'&&!grid())compare(!rule.duration&&t<=scarcity?t:rule.after,rule.duration)
 };
 function zoom(){
  const full=document.body.classList.toggle('trFull');
  $('trZoom').setAttribute('aria-label',full?'退出放大':'放大星群');
  $('trZoom').innerHTML=icon(full?'shrink':'expand')
 }
 $('trZoom').onclick=zoom;
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('dialog').open&&document.body.classList.contains('trFull'))zoom()
 });
 $('trCases').onclick=()=>{
  stop();redraw();
  open('信任 · 思想实验','star','<div class="qStories" id="trStories">'+cases.map(([name,desc],i)=>'<button data-case="'+i+'"><b>0'+(i+1)+'</b><span>'+name+'<small>'+desc+'</small></span>'+icon('right')+'</button>').join('')+'</div><p class="fine">每次从共生环的同一批星灵出发，其他维度的进度保持不变。</p>');
  $('trStories').onclick=e=>{const b=e.target.closest('button');if(b){close();preset(+b.dataset.case)}}
 };
 function inspect(i){
  if(i===2){log();return}
  stop();redraw();
  const f=here(),u=f.units[i];if(!u)return;
  const p=history[Math.max(0,t-1)].units[i],other=f.units[1-i],name=who[i],peer=who[1-i];
  const reason={
   auto:'行动前，'+name+'对'+peer+'有 '+p.trust+' 分信任，'+(p.trust>=threshold?'达到 50，所以自愿守约。':'低于 50，所以选择抢占。'),
   pledge:'第 '+rule.after+' 拍后，'+party[rule.pledge]+'承诺守约 '+rule.duration+' 拍。本拍仍在约定内。',
   breach:'本拍指定'+name+'抢占一次，优先于修复承诺与信任判断。',
   alone:'伙伴已经熄灭，供光减半。独处时不再更新信任。',
   initial:'双方从 '+rule.start+' 分起步，按顺序读入 '+initial.past.length+' 次共同分光的记录。',
   none:'此前已经熄灭。保留最后一次观察到对方行动时的信任。'
  }[u.reason];
  const change=!t||u.action==='none'||other.action==='none'?'当前信任 '+u.trust:
   peer+action[other.action]+'，'+name+'对'+peer+'的信任从 '+p.trust+' 变为 '+u.trust;
  const spent=t&&u.alive?ConflictModel.need:0;
  open(name+' · '+u.id+' 号星灵','life',`<p>${source}。始祖 ${u.root} 号，色阶 ${u.trait}。</p>
   <h3>第 ${t} 拍 · ${t&&p.alive?action[u.action]:cause[u.reason]}</h3><p>${reason}</p>
   <div class="dMath">${change}</div><p>双方同时决定，分光之后才能观察到对方的行动。信任范围为 0 到 100。</p>
   <h3>个人储备 · ${u.alive?'存活':'已熄灭'}</h3>
   <p>原有 ${fmt(p.stock)} ＋ 领取 ${fmt(u.taken)} − 维持 ${spent} − 散失 ${fmt(p.stock+u.taken-spent-u.stock)} ＝ 剩余 ${fmt(u.stock)}</p>`,510)
 }
 function log(){
  stop();redraw();
  const rows=history.map(f=>'<tr class="'+(f.t===t?'on':'')+'"><th>'+f.t+'</th>'+f.units.map(u=>'<td>'+action[u.action]+' · '+cause[u.reason]+'</td><td>'+u.trust+'</td>').join('')+'<td>'+fmt(f.total)+'</td></tr>').join('');
  const past=initial.past.length?'<p>上轮甲 / 乙的行动依次为 '+initial.past.map(pair=>pair.map(a=>action[a]).join(' / ')).join('，')+'。</p>':'';
  open('行动记录 · '+source,'chart',`<p>信任列记录各自在该拍结束后对伙伴的判断。总光包含个人储备和共生环。当前为第 ${t} 拍，环内余光 ${fmt(here().ring)} 份。</p>${past}`+
   (here().units.length?'<div class="trRecords"><table><thead><tr><th>拍</th><th>甲行动</th><th>甲→乙</th><th>乙行动</th><th>乙→甲</th><th>总光</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<p>没有星灵参与实验。</p>'),640)
 }
 $('trA').onclick=()=>inspect(0);$('trB').onclick=()=>inspect(1);$('trLog').onclick=log;
 $('trTeam').onclick=()=>{
  stop();redraw();
  const first=history.find(f=>f.clash),other=M.simulate(initial,{...rule,breaker:'none'});
  const rows=[
   ['先行动，后观察','两颗星都看不到对方本拍的决定。'+(first?'第一次双抢在第 '+first.t+' 拍，前一拍双方的信任为 '+scores(history[first.t-1])+'。':'这次推演没有出现双抢。')],
   ['如果没有那一次抢占','只取消指定抢占，保留其他设置。到第 24 拍，'+outcome(other[limit])+'，共剩 '+fmt(other[limit].total)+' 份光。'],
   ['信任的代价','当前推演中，双抢累计损耗 '+fmt(history.reduce((n,f)=>n+f.loss,0))+' 份光。失去伙伴后，共生环消散，光源产量也减半。'],
   ['谁先守约','在相同起点下比较仅甲、双方和仅乙作出承诺。如果一方还在抢光，另一方能坚持几拍？'],
   ['活着与合作','从第 '+rule.after+' 拍末比较 0 到 5 拍的承诺。'+ends.filter(e=>both(e.f)).length+' 种让双方活到终局，其中 '+ends.filter(e=>e.stable).length+' 种在终局实现自愿合作。']
  ];
  open('五位研究者 · 信任','group',rows.map(([title,value],i)=>`<div class="iReview" style="--tone:${palette[i]}">${badge(i)}<div><b>${names[i]} · ${title}</b><p>${value}</p></div></div>`).join(''),545)
 };
 function method(){
  return `<h3>一颗星怎样做决定</h3>
   <p>双方同时根据各自对伙伴的信任行动。达到 50 分就守约，低于 50 分就抢占。指定的一次抢占优先，其次是修复期的守约承诺。承诺结束后，各自重新判断。</p>
   <div class="dMath">看到对方守约 ＋${rule.gain} 分，看到对方抢占 −${rule.penalty} 分<br>当拍结束后更新，最低 0 分，最高 100 分</div>
   <p>分光沿用第 18 维的规则。前 12 拍每拍共供光 ${initial.supply} 份，其后 12 份。每颗星要消耗 4 份光，个人最多存 8 份，共生环最多存 16 份。守约时平分，每颗星最多领 4 份。抢占先领，最多 6 份。双抢先损耗至多 2 份，再按${{alternate:'奇数拍甲先、偶数拍乙先',a:'甲先',b:'乙先'}[initial.priority]}的顺序分配。</p>
   <p>储备不足以补齐维持费就会熄灭。只剩一颗星时不再争抢，信任停止更新，光源减半，共生环消散。</p>
   <p class="fine">这是一个虚构的决策模型。分值、门槛和加减规则都属于这个实验。</p>`
 }
 $('trMath').onclick=()=>{stop();redraw();open('信任 · 行动规则','trust',method(),565)};
 function help(){
  stop();redraw();
  open('信任维度 · 失约之后','trust',`<div class="noticebox">第 3 拍，甲抢了一次。点「再走两拍」，再点「从此刻修复」。试着比较 3、4、5 拍的承诺，看看约定到期后各自会怎么选。</div>
   <p>上方橙弧表示甲对乙的信任，下方蓝弧表示乙对甲的信任。弧越长，分数越高。点星体查看决定与收支，点中央图标查看行动记录。</p>
   <p>「逐拍变化」可以点按、拖动或用方向键选拍。横虚线是 50 分门槛，红色竖线标记指定抢占，绿色区域是承诺期。</p>
   <p>在第 0 至 12 拍末可选择「从此刻修复」。默认先看承诺 5 拍的结果，再点选 0 至 5 拍中的任一列。每列上、下两行分别显示终局甲乙的信任或熄灭状态。互信表示双方在第 24 拍自愿守约。切回「逐拍变化」或点「回看过程」，可以从承诺前一拍重新观察。</p>
   <p>「读入 18 冲突」复制当前星灵、库存、供光、争抢顺序与双方共同分光的行动记录。从初始信任开始依次重算旧记录，随后重新开始 24 拍，取消指定抢占。原先的停战约束不再生效。</p>${method()}`,600)
 }
 function save(){
  stop();redraw();
  const rows=[['来源','旧记录甲乙','短缺期供光','优先顺序','初始信任','守约加分','抢占扣分','指定抢占者','指定抢占拍','承诺方','起于拍末','承诺时长','当前方案','拍','存活数','总光','共生环','新增','双抢损耗','维持','其他散失',...who.flatMap(name=>['编号','始祖','色阶','行动','原因','对伙伴的信任','领取','储备','存活'].map(k=>name+k))]];
  const past=initial.past.map(pair=>pair.map(a=>action[a]).join('/')).join(' ');
  const order={alternate:'轮流',a:'甲先',b:'乙先'};
  for(const [n,run] of runs.entries())for(const f of run){
   const individuals=f.units.flatMap(u=>[u.id,u.root,u.trait,action[u.action],cause[u.reason],u.trust,u.taken,u.stock,+u.alive]);
   rows.push([source,past,initial.supply,order[initial.priority],rule.start,rule.gain,rule.penalty,party[rule.breaker],rule.breaker==='none'?'':rule.breach,party[rule.pledge],rule.after,n,+(rule.duration===n),f.t,f.alive,f.total,f.ring,f.income,f.loss,f.spent,f.waste,...(individuals.length?individuals:Array(18).fill(''))])
  }
  downloadCSV('Genesis-Trust.csv',rows)
 }
 function activate(on){
  active=on;$('trustLab').hidden=!on;
  if(!active){stop();if(document.body.classList.contains('trFull'))zoom();return}
  if(!history)preset(0);else redraw()
 }
 const resize=new ResizeObserver(redraw);
 resize.observe(canvas);resize.observe($('trChart'));
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&running){stop();redraw()}});
 function snapshot(){
  if(!history)preset(0);
  const f=here();
  return {frame:{...f,units:f.units.map(u=>({...u}))},supply:initial.supply,priority:initial.priority,gain:rule.gain,penalty:rule.penalty}
 }
 return {activate,help,save,snapshot}
};
