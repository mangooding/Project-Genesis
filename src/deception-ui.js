globalThis.installDeception=function(options,trust){
 'use strict';
 const {icon,open,close,downloadCSV,names,palette,badge}=options;
 const $=id=>document.getElementById(id),M=DeceptionModel,V=DeceptionView,{fmt}=ConflictView;
 const {limit,threshold}=M,word={share:'守约',grab:'抢占',none:'—'},who=['甲','乙'];
 const reason={initial:'初始',auto:'自主',scheme:'指定抢占',alone:'独活',none:'已熄灭'};
 const canvas=$('dcScene'),chart=$('dcChart'),draw=V.scene(canvas,inspect),plot=V.chart(chart,pick);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const cases=[
  ['六次谎报','甲连抢 6 拍。乙看见的却是 6 次守约。点「再骗两拍」，看看乙还要等多久才能察觉。',8,{}],
  ['最后的信任','甲多抢两拍。乙在第 10 拍熄灭，最后一次判断仍是满分。打开信号记录，核对它拿到了多少光。',10,{length:8}],
  ['过早的核查','第 2 拍末检查，双方的记录都是真的。再走一拍，看看这次检查能否预防以后的欺骗。',2,{audit:2}],
  ['揭穿的代价','第 8 拍查出六次谎报。观察第 9 拍双方的选择，再比较不同时机的终局。',8,{audit:8}],
  ['迟来的真相','第 12 拍才核查。抢占已经停止，乙还能原谅甲吗？比较早一拍揭穿的世界。',12,{audit:12}],
  ['换一位说谎者','让乙抢占、甲接收信号。把「伪装守约」切换成「如实传递」，观察甲的反应。',6,{actor:'b'}]
 ];
 let active=false,running=false,frame,last,t,initial,source,rule,runs,history,ends,grid=false;
 const here=()=>history[t],side=()=>rule.actor==='a'?0:1;
 const outcome=f=>!f.units.length?'没有星灵':!f.alive?'双方熄灭':f.alive===2?'双方存活':(f.units[0].alive?'仅甲':'仅乙')+'存活';
 const paired=f=>f.units.length===2&&f.units[0].signal!=='none';
 const lied=f=>paired(f)&&f.units[side()].action!==f.units[side()].signal;
 const auditLabel=n=>n?'第 '+n+' 拍核查':'不核查';
 function playLabel(){
  $('dcPlay').innerHTML=icon(running?'pause':'play');
  $('dcPlay').setAttribute('aria-label',running?'暂停推演':grid?'从所选拍播放':t===limit?'从头播放':'播放推演')
 }
 function stop(){running=false;cancelAnimationFrame(frame);playLabel()}
 function redraw(){
  if(!active||!history)return;
  draw(here(),side());plot(grid,history,ends,t,side(),rule.audit)
 }
 function tick(now){
  if(!active||!running)return;
  if(document.hidden||$('dialog').open){stop();redraw();return}
  const ms=reduced.matches?950:690,elapsed=now-last;
  if(elapsed>=ms){
   last=now;t++;if(t>=limit)stop();render()
  }else if(!reduced.matches)draw(here(),side(),t+elapsed/ms);
  if(running)frame=requestAnimationFrame(tick)
 }
 function play(){
  stop();
  if(grid)t=rule.audit;
  if(t===limit)t=0;
  grid=false;last=performance.now();running=true;render();frame=requestAnimationFrame(tick)
 }
 function seek(n){stop();grid=false;t=Math.max(0,Math.min(n,limit));render()}
 function compute(){
  stop();
  // Each audit is its own history. The informed score in a history only
  // re-evaluates what happened there, without changing any past allocation.
  runs=Array.from({length:limit+1},(_,audit)=>M.simulate(initial,{...rule,audit}));
  ends=runs.map(run=>run[limit]);history=runs[rule.audit];render()
 }
 function begin(seed,name,beat,settings={}){
  initial=seed;source=name;t=beat;rule={...M.defaults,...settings};grid=false;compute()
 }
 function preset(i){const [name,,beat,settings]=cases[i];begin(M.seed(),name,beat,settings)}
 function chooseAudit(n){
  stop();rule.audit=n;history=runs[n];render()
 }
 function compare(){
  if(document.body.classList.contains('dcFull'))zoom();
  grid=true;t=limit;stop();render();$('dcPlot').scrollIntoView({block:'nearest'})
 }
 function pick(n){if(grid)chooseAudit(n);else seek(n)}
 function review(){
  seek(rule.audit);canvas.scrollIntoView({block:'nearest'})
 }
 function extend(){
  rule.length+=2;t+=2;compute();canvas.scrollIntoView({block:'nearest'})
 }
 function report(){
  const f=here(),s=side(),a=who[s],b=who[1-s],sender=f.units[s],listener=f.units[1-s];
  const n=rule.audit,when=history[n],end=rule.start+rule.length-1;
  let title,detail,label='比较核查时机',run=compare;
  if(history[0].alive<2){
   title=sender?'缺少可以接收信号的伙伴':'没有星灵参与实验';
   detail='熄灭的星灵不会复活。请在「信任」中选两颗星都活着的时刻重新读入。';
   label='载入默认星群';run=()=>preset(0)
  }else if(grid){
   title=auditLabel(n)+'，'+outcome(f);
   const audit=!n?'没有人检查信号。':!when.audit?'核查前已有星灵熄灭。':!when.caught?'核查时还没有谎报。':
    '查出 '+when.lies+' 次谎报，'+b+'的信任改为 '+when.units[1-s].trust+'。';
   const behavior=f.alive===2?(f.clash?'终局仍在双抢。':f.units.every(u=>u.action==='share')?'终局都在守约。':'终局只有一方抢占。'):'';
   detail=audit+behavior+(n?'若不核查，'+outcome(ends[0])+'。':'选一列，查看那一拍核查会怎样。');
   label=n?'回看核查拍':'回到起点';run=review
  }else if(f.alive<2){
   const death=history.find(row=>row.alive<2),id=death.units[1-s].alive?s:1-s;
   const dead=death.units[id],original=history[death.t-1].units[id];
   title=who[id]+'在第 '+death.t+' 拍熄灭';
   detail='原有 '+fmt(original.stock)+' 份，领到 '+fmt(dead.taken)+' 份，不够维持一拍。'+who[id]+'最后对'+who[1-id]+'的信任是 '+dead.trust+' 分，按真实行动重算为 '+dead.informed+' 分。';
  }else if(!t){
   title='还没有信号传来';
   detail=a+'从第 '+rule.start+' 拍起抢占 '+rule.length+' 拍。'+b+'对'+a+'的信任从 '+listener.trust+' 分起步。两颗星每拍各需 4 份光。';
   label='看第一次抢占';run=()=>seek(rule.start)
  }else if(f.audit){
   if(f.caught){
    const before=runs[0][t].units[1-s].trust;
    title='查出 '+f.lies+' 次谎报';
    detail=b+'对'+a+'的信任从 '+before+' 分校正到 '+listener.trust+' 分。'+a+'已领 '+fmt(sender.taken)+' 份，'+b+'已领 '+fmt(listener.taken)+' 份。核查不能追回已分配的光。'
   }else{
    title='核查时没有谎报';
    detail='双方的信号与行动相符。这次核查已经用完，之后的谎报仍可能奏效。';
    if(t<limit){label='再走一拍';run=()=>seek(t+1)}
   }
  }else if(lied(f)){
   title=a+'抢占，'+b+'看到的却是守约';
   detail=a+'领到 '+fmt(sender.taken)+' 份光，'+b+'领到 '+fmt(listener.taken)+' 份。'+b+'相信信号，给了 '+listener.trust+' 分。按'+a+'的实际行动重算，只有 '+listener.informed+' 分。';
   if(t===end&&rule.length<=10&&!n){label='再骗两拍';run=extend}
  }else if(f.caught){
   title='第 '+f.caught+' 拍已揭穿伪装';
   detail='甲'+word[f.units[0].action]+'，乙'+word[f.units[1].action]+'。从核查结束起，'+b+'能看见'+a+'的真实行动，当前信任为 '+listener.trust+' 分。';
  }else if(t<rule.start){
   title='抢占还没有开始';
   detail='目前'+b+'对'+a+'的信任为 '+listener.trust+' 分。第 '+rule.start+' 拍，'+a+'会开始抢占。';
   label='看第一次抢占';run=()=>seek(rule.start)
  }else{
   title=f.lies?'信号已经恢复如实传递':'行动和信号一致';
   detail=a+word[sender.action]+'，'+b+'收到的也是'+word[sender.signal]+'。'+(f.lies?'此前 '+f.lies+' 次谎报仍在记录中。此刻核查可以按实情重算信任。':'这条历史里，接收信号和看见真实行动得到的分数相同。')
  }
  $('dcFinding').textContent=title;$('dcReason').textContent=detail;
  $('dcTest').textContent=label;$('dcTest').onclick=run
 }
 function render(){
  const f=here(),s=side(),v=f.units[1-s],none=!v;
  $('dcSource').textContent=source;$('dcBeat').textContent='第 '+t+' 拍';
  const status=f.caught?'第 '+f.caught+' 拍揭穿':!rule.audit?'未核查':rule.audit>t?'第 '+rule.audit+' 拍待查':history[rule.audit].audit?'未查出谎报':'核查未执行';
  $('dcCaption').textContent=status+' · 存活 '+f.alive+' / '+f.units.length;
  $('dcBack').disabled=!t;$('dcNext').disabled=t===limit;
  $('dcPlay').disabled=$('dcRestart').disabled=none;
  $('dcAudit').disabled=!rule.audit&&(grid||!paired(f));
  $('dcAudit').textContent=rule.audit?'撤销核查':'此刻核查';
  $('dcAudit').classList.toggle('on',!!rule.audit);
  for(const b of $('dcActor').children)b.setAttribute('aria-pressed',b.dataset.side===rule.actor);
  for(const b of $('dcMask').children)b.setAttribute('aria-pressed',(b.dataset.mask==='on')===rule.mask);
  for(const [id,key] of [['dcStart','start'],['dcLength','length']]){
   $(id).value=rule[key];$(id+'Val').textContent=(key==='start'?'第 ':'')+rule[key]+' 拍'
  }
  $('dcObserver').textContent=who[1-s]+'对'+who[s]+'的判断';
  $('dcActual').textContent=none?'—':v.trust;
  $('dcInformed').textContent=none?'—':v.informed;
  $('dcCount').textContent=f.lies;
  $('dcBelief').disabled=$('dcEvidence').disabled=$('dcTruth').disabled=none;
  for(const b of $('dcModes').children)b.setAttribute('aria-pressed',grid===(b.dataset.mode==='audit'));
  $('dcTitle').textContent=grid?'核查结果':'信任偏差';
  $('dcNote').textContent=grid?'查出谎报 · 甲乙存活 · 共同守约':'紫线 当前信任 · 绿线 按实情重算';
  chart.setAttribute('aria-label',grid?'选择核查时机':'选择观察拍号');
  chart.setAttribute('aria-valuenow',grid?rule.audit:t);
  chart.setAttribute('aria-valuetext',(grid?auditLabel(rule.audit)+'，'+outcome(f):'第 '+t+' 拍')+(none?'':'，信任 '+v.trust+'，按实情重算 '+v.informed));
  canvas.setAttribute('aria-label','第 '+t+' 拍，'+outcome(f)+(none?'':'，'+who[s]+word[f.units[s].action]+'，信号'+word[f.units[s].signal]+'。左右方向键查看星体，回车查看记录。'));
  report();playLabel();redraw()
 }
 $('dcPlay').onclick=()=>{if(running){stop();redraw()}else play()};
 $('dcRestart').onclick=()=>{grid=false;t=0;play()};
 $('dcBack').onclick=()=>seek(t-1);$('dcNext').onclick=()=>seek(t+1);
 $('dcReset').onclick=()=>preset(0);
 $('dcLoad').onclick=()=>{
  const snap=trust.snapshot();
  begin(M.seed(snap),'19 信任 · 第 '+snap.frame.t+' 拍',0);
  canvas.scrollIntoView({block:'nearest'})
 };
 $('dcStart').oninput=e=>{rule.start=+e.target.value;compute()};
 $('dcLength').oninput=e=>{rule.length=+e.target.value;compute()};
 $('dcActor').onclick=e=>{
  const b=e.target.closest('button');if(b){rule.actor=b.dataset.side;compute()}
 };
 $('dcMask').onclick=e=>{
  const b=e.target.closest('button');if(b){rule.mask=b.dataset.mask==='on';compute()}
 };
 $('dcAudit').onclick=()=>chooseAudit(rule.audit?0:t);
 $('dcModes').onclick=e=>{
  if(e.target.dataset.mode==='time'&&grid)review();
  if(e.target.dataset.mode==='audit'&&!grid)compare()
 };
 function zoom(){
  const full=document.body.classList.toggle('dcFull');
  $('dcZoom').setAttribute('aria-label',full?'退出放大':'放大星群');
  $('dcZoom').innerHTML=icon(full?'shrink':'expand')
 }
 $('dcZoom').onclick=zoom;
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('dialog').open&&document.body.classList.contains('dcFull'))zoom()
 });
 $('dcCases').onclick=()=>{
  stop();redraw();
  open('欺骗 · 思想实验','star','<div class="qStories" id="dcStories">'+cases.map(([name,desc],i)=>'<button data-case="'+i+'"><b>0'+(i+1)+'</b><span>'+name+'<small>'+desc+'</small></span>'+icon('right')+'</button>').join('')+'</div><p class="fine">各场景使用同一批星灵。其他维度的进度保持不变。</p>');
  $('dcStories').onclick=e=>{const b=e.target.closest('button');if(b){close();preset(+b.dataset.case)}}
 };
 function inspect(i){
  if(i===2){log();return}
  stop();redraw();
  const f=here(),u=f.units[i];if(!u)return;
  const p=history[Math.max(0,t-1)].units[i],other=f.units[1-i],name=who[i],peer=who[1-i];
  const why={
   initial:'从这一拍的信任和光能储备出发。尚未发送信号。',
   scheme:'从第 '+rule.start+' 拍起，'+name+'被指定连续抢占 '+rule.length+' 拍。'+(lied(f)?'这一拍向'+peer+'谎报了守约。':f.caught?'伪装已经被揭穿。':'本拍如实传递了信号。'),
   auto:'行动前信任为 '+p.trust+' 分，'+(p.trust>=threshold?'达到 50 分，选择守约。':'低于 50 分，选择抢占。'),
   alone:'伙伴已经熄灭。此后供光减半，不再接收信号。',
   none:'此前已熄灭，保留最后一次判断。'
  }[u.reason];
  const evidence=paired(f)?peer+'实际'+word[other.action]+'，传来的信号为'+word[other.signal]+'。'+(f.caught&&i!==side()?'核查已揭穿伪装，按真实记录更新。':'按收到的信号更新。'):'本拍没有新的信号。';
  const cost=t&&u.alive?4:0;
  open(name+' · '+u.id+' 号星灵','life',`<p>${source}。始祖 ${u.root} 号，色阶 ${u.trait}。</p>
   <h3>第 ${t} 拍 · ${t&&p.alive?word[u.action]:reason[u.reason]}</h3><p>${why}</p>
   <h3>${name}对${peer}的判断</h3><p>${evidence}</p>
   <div class="dMath">当前信任 ${u.trust} 分　按实情重算 ${u.informed} 分</div>
   <p>实情分数使用这条历史中对方真正做过的行动。切换为「如实传递」会从头重演，双方也可能做出不同选择。</p>
   <h3>个人储备 · ${u.alive?'存活':'已熄灭'}</h3>
   <p>原有 ${fmt(p.stock)} ＋ 领取 ${fmt(u.taken)} − 维持 ${cost} − 散失 ${fmt(p.stock+u.taken-cost-u.stock)} ＝ 剩余 ${fmt(u.stock)}</p>`,535)
 }
 function log(){
  stop();redraw();
  const s=side(),a=who[s],b=who[1-s];
  const rows=history.filter(paired).map(f=>{
   const u=f.units[s],v=f.units[1-s],flag=f.audit?f.caught?'揭穿':'未发现':lied(f)?'谎报':'—';
   return `<tr class="${f.t===t?'on':''}"><th>${f.t}</th><td>${word[u.action]}</td><td>${word[u.signal]}</td><td>${flag}</td><td>${v.trust}</td><td>${v.informed}</td><td>${fmt(u.taken)} / ${fmt(v.taken)}</td></tr>`
  }).join('');
  open('信号记录 · '+a+' → '+b,'chart',`<p>只列出双方共同分光的拍次。行动和信号属于${a}，分数是${b}在该拍结束后对${a}的判断。核查保留当时发出的信号。</p>`+
   (rows?`<div class="trRecords"><table><thead><tr><th>拍</th><th>行动</th><th>信号</th><th>记录</th><th>信任</th><th>实情</th><th>${a} / ${b} 领取</th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p>没有共同分光的记录。</p>'),635)
 }
 $('dcBelief').onclick=$('dcEvidence').onclick=$('dcTruth').onclick=()=>inspect(1-side());
 $('dcMessages').onclick=$('dcLog').onclick=log;
 $('dcTeam').onclick=()=>{
  stop();redraw();
  const s=side(),peer=who[1-s],truth=M.simulate(initial,{...rule,mask:false}),first=history.find(lied);
  const reveals=ends.filter(f=>f.caught);
  const rows=[
   ['第一个假信号',first?'第 '+first.t+' 拍，'+peer+'收到守约信号。它当时的信任为 '+first.units[1-s].trust+' 分，按实情重算为 '+first.units[1-s].informed+' 分。':'这条历史中没有出现假信号。'],
   ['如果始终如实传递','从相同起点取消伪装，先前的决定也会重演。到第 24 拍，'+outcome(truth[limit])+'。当前方案则是'+outcome(ends[rule.audit])+'。'],
   ['光能账目','本拍新增 '+fmt(here().income)+' 份光，双抢损耗 '+fmt(here().loss)+' 份，维持消耗 '+fmt(here().spent)+' 份，其他散失 '+fmt(here().waste)+' 份。伪装只影响对方收到的消息。'],
   ['一次核查','逐拍尝试核查，24 个时刻中有 '+reveals.length+' 个能揭穿伪装。核查得太早看不到之后的谎言，太晚可能已经失去伙伴。'],
   ['揭穿后还能合作吗','在能揭穿伪装的方案中，有 '+reveals.filter(f=>f.alive===2).length+' 种能让双方活到终局，其中 '+reveals.filter(V.cooperate).length+' 种在终局共同守约。']
  ];
  open('五位研究者 · 欺骗','group',rows.map(([title,value],i)=>`<div class="iReview" style="--tone:${palette[i]}">${badge(i)}<div><b>${names[i]} · ${title}</b><p>${value}</p></div></div>`).join(''),545)
 };
 function method(){
  return `<h3>先分光，再读信号</h3>
   <p>除指定的抢占期外，双方依据上一拍结束时的信任行动。达到 50 就守约，低于 50 就抢占。只有指定抢占者能在指定期间把抢占伪装成守约。双方只依据信号更新信任，不会根据分到的光推断对方的行为。</p>
   <div class="dMath">看到守约 ＋${initial.gain} 分，看到抢占 −${initial.penalty} 分<br>分数限制在 0 至 100 之间</div>
   <p>「按实情重算」把同一条历史上的真实行动逐拍计分。切换「如实传递」会另起一条历史，从头按照真实信号重新决定每次行动。</p>
   <h3>只有一次核查</h3>
   <p>核查在所选拍结束时比对所有旧信号与真实行动。如果查出谎报，立即按实情重算信任，之后的伪装也会失效。已经领取的光不会返还。如果没有查出谎报，核查机会仍会用完。只有在本拍开始时两颗星都活着，才可以核查。</p>
   <p>前 12 拍每拍共供光 ${initial.supply} 份，之后 12 份。每颗星要消耗 4 份光，个人最多存 8 份，共生环最多存 16 份。守约平分，每人最多领 4 份。抢占先领，最多 6 份。双抢先损耗至多 2 份，再按${{alternate:'奇数拍甲先、偶数拍乙先',a:'甲先',b:'乙先'}[initial.priority]}的顺序领取。伙伴熄灭后，共生环消散，供光减半，信任不再更新。</p>
   <p class="fine">这是一个虚构的信号与决策实验。</p>`
 }
 $('dcMath').onclick=()=>{stop();redraw();open('欺骗 · 信号规则','deception',method(),575)};
 function help(){
  stop();redraw();
  open('欺骗维度 · 光的谎言','deception',`<div class="noticebox">从第 8 拍开始。先点「再骗两拍」，看乙最后的判断。恢复初始后点「此刻核查」，再比较第 11 拍和第 12 拍核查的结局。</div>
   <p>橙色锯齿表示抢占，绿色波纹表示守约。中间的透镜把真实行动变成信号。点两颗星查看判断和收支，点透镜查看逐拍记录。</p>
   <p>在「逐拍变化」里，横虚线是 50 分门槛，橙点代表谎报。点按、拖动或用方向键选拍。调节抢占者、起点、持续时间或伪装方式，会从相同起点重算。</p>
   <p>「核查时机」的每一列是一次独立推演。「无」表示不查。查字行打勾表示查出谎报，甲乙两行用绿点和叉号表示第 24 拍存活和熄灭，合字行打勾表示终局双方都守约。切回「逐拍变化」可以从选定的核查拍继续播放。</p>
   <p>读入第 19 维当前两颗星的信任、存活状态、库存、供光、争抢顺序与信任加减规则，再开启新一轮 24 拍。上一轮的指定行动与承诺不再生效。</p>${method()}`,610)
 }
 function save(){
  stop();redraw();
  const rows=[['来源','短缺期供光','争抢先手','守约加分','抢占扣分','抢占者','开始抢占','持续拍数','开启伪装','计划核查拍','当前方案','拍','执行核查','揭穿于','累计谎报','共同守约','存活数','总光','共生环','新增','双抢损耗','维持','其他散失',...who.flatMap(name=>['编号','始祖','色阶','行动','原因','发出信号','对伙伴的信任','按实情重算','领取','储备','存活'].map(k=>name+k))]];
  const order={alternate:'轮流',a:'甲先',b:'乙先'};
  for(const [n,run] of runs.entries())for(const f of run){
   const individuals=f.units.flatMap(u=>[u.id,u.root,u.trait,word[u.action],reason[u.reason],word[u.signal],u.trust,u.informed,u.taken,u.stock,+u.alive]);
   rows.push([source,initial.supply,order[initial.priority],initial.gain,initial.penalty,who[side()],rule.start,rule.length,+rule.mask,n||'不核查',+(n===rule.audit),f.t,+f.audit,f.caught||'',f.lies,+V.cooperate(f),f.alive,f.total,f.ring,f.income,f.loss,f.spent,f.waste,...(individuals.length?individuals:Array(22).fill(''))])
  }
  downloadCSV('Genesis-Deception.csv',rows)
 }
 function activate(on){
  active=on;$('deceptionLab').hidden=!on;
  if(!active){stop();if(document.body.classList.contains('dcFull'))zoom();return}
  if(!history)preset(0);else redraw()
 }
 const resize=new ResizeObserver(redraw);
 resize.observe(canvas);resize.observe(chart);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&running){stop();redraw()}});
 return {activate,help,save}
};
