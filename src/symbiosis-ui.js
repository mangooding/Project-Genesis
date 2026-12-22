globalThis.installSymbiosis=function(options,evolution){
 'use strict';
 const {icon,open,close,downloadCSV,names,palette,badge}=options;
 const $=id=>document.getElementById(id),M=SymbiosisModel,V=SymbiosisView;
 const {limit,duration,capacity,ringCapacity,need}=M,{sum,total,fmt}=V;
 const worlds=['共生环','仅交换','独居'],who=['甲','乙'];
 const canvas=$('syScene'),draw=V.scene(canvas,inspect),plot=V.chart($('syChart'),seek);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const cases=[
  ['双星互养','甲缺蓝光，乙缺金光。切到独居，看看同一拍还有几颗星存活。',30,12,{}],
  ['四拍无光','第 13 拍起日蚀。储备充足的共生环能让两颗星一起撑到天亮吗？',30,12,{eclipse:13}],
  ['早来一拍','第 8 拍开始日蚀，共生环还差一点才存满。先看两颗星的结局，再点「推迟一拍」重演。',30,7,{eclipse:8}],
  ['单向赠予','只有甲愿意送出余光。跳到第 10 拍，看看谁还在，又能独自撑几拍。',30,10,{b:0}],
  ['同样的匮乏','取第 48 代最偏金和最偏蓝的两颗星。此时双方都缺金光，交换意愿再强也有极限。',48,0,{a:100,b:100}],
  ['独居也能活','第 0 代的两颗始祖能各自维持。关掉联系，再试着让它们度过日蚀。',0,12,{}]
 ];
 let active=false,running=false,raf,last,until,t,initial,source,rule,series,world;
 const here=()=>series[world][t];
 const isolated=()=>world===2||t>rule.cut;
 const asText=p=>`${fmt(p.gold)} 金光、${fmt(p.blue)} 蓝光`;
 function playLabel(){
  $('syPlay').innerHTML=icon(running?'pause':'play');
  $('syPlay').setAttribute('aria-label',running?'暂停实验':t===limit?'从头播放':'播放实验')
 }
 function stop(){running=false;cancelAnimationFrame(raf);playLabel()}
 function redraw(){
  if(!active||!series)return;
  draw(here(),world);plot(series,t,rule,world)
 }
 function tick(now){
  if(!active||!running)return;
  if(document.hidden||$('dialog').open){stop();redraw();return}
  const elapsed=now-last,ms=reduced.matches?620:330;
  if(elapsed>=ms){
   last=now;t++;if(t===until)stop();render()
  }else if(!reduced.matches)draw(here(),world,t+elapsed/ms);
  if(running)raf=requestAnimationFrame(tick)
 }
 function play(end=limit){
  stop();if(t===limit)t=0;
  until=end;last=performance.now();running=true;render();raf=requestAnimationFrame(tick)
 }
 function seek(n){stop();t=Math.max(0,Math.min(limit,n));render()}
 function advance(end){
  const goal=Math.min(end,limit);
  if(reduced.matches||t>=goal)seek(goal);else play(goal)
 }
 function compute(){
  stop();
  series=[rule,{...rule,ring:false},{...rule,ring:false,cut:0}].map(o=>M.simulate(initial,o));
  render()
 }
 function begin(pair,name,beat,options={}){
  initial=pair;source=name;t=beat;world=0;rule={...M.defaults,...options};compute()
 }
 function preset(i){
  const [name,,generation,beat,options]=cases[i];
  begin(M.pair(EvolutionModel.simulate()[generation]),name,beat,options)
 }
 function report(){
  const f=here(),[a,b]=f.units,[shared,trade,apart]=series.map(s=>s[t].alive);
  let title,reason;
  if(!a){
   title='还缺一对星灵';
   reason='读入的这一代没有两颗可配对的星灵。可以回到「进化」另选一代，也可以载入双星互养。'
  }else if(rule.eclipse&&t>=rule.eclipse&&t<=rule.eclipse+duration+4){
   title=f.dark?`日蚀第 ${t-rule.eclipse+1} 拍，存活 ${f.alive} 颗`:`星光恢复，存活 ${f.alive} 颗`;
   reason=`同一拍，共生环存活 ${shared} 颗，仅交换 ${trade} 颗，独居 ${apart} 颗。`+
    (sum(f.withdraw)?`本拍共生环补给了${asText(f.withdraw)}。`:f.dark&&f.alive?'先消耗各自的储备，仍有缺口时再动用环里的余光。':'熄灭的星灵不会随光照恢复而复活。')
  }else if(!f.alive){
   const lost=series[world].find(row=>!row.alive).t;
   title=`第 ${lost} 拍，两颗星都已熄灭`;
   reason=a.trait>5||b.trait<3?`两颗星都缺${a.trait>5?'金':'蓝'}光，彼此的余光无法补齐缺口。`:
    `每颗星都要同时付出两色各 ${need} 份。此刻，共生环存活 ${shared} 颗，仅交换 ${trade} 颗，独居 ${apart} 颗。`
  }else if(f.alive===1){
   const id=a.alive?0:1;
   title=`只剩${who[id]}还在发光`;
   reason=`${who[1-id]}已经熄灭，交换停止。${who[id]}手里还有${asText(f.units[id])}。继续播放，看看自己采集的光能否补足消耗。`
  }else if(isolated()){
   title='两颗星各自维持';
   reason=`双方都要付出金光和蓝光各 ${need} 份。当前相互不送光。甲还存有${asText(a)}，乙还存有${asText(b)}。`
  }else if(!t){
   title='从相同的库存出发';
   reason=`甲的色阶是 ${a.trait}，乙是 ${b.trait}。每颗星都带着金光和蓝光各 ${capacity} 份。点击星灵查看各自每拍能采集多少光。`
  }else if(a.sent&&b.sent){
   title=apart<2?'一起活下来的两颗星':'双方都在交换余光';
   reason=`独居时有 ${apart} 颗存活。`+(world?'这个世界只交换，不储存共同余光。试试制造日蚀，再看共生环的结果。':
    `共生环已存下${asText(f.ring)}。制造一次日蚀，看看能否一起撑过 ${duration} 拍。`)
  }else{
   title=a.sent||b.sent?'只有一方送出了余光':'这一拍没有交换';
   reason=`甲送出 ${fmt(a.sent)} 份金光，乙送出 ${fmt(b.sent)} 份蓝光。只有双方都送出余光，才可能把溢出的光存入共生环。`
  }
  $('syFinding').textContent=title;$('syReason').textContent=reason;
  $('syDelay').hidden=!rule.eclipse||rule.eclipse>limit-duration;
  $('syTest').textContent=!initial.length?'载入双星':rule.eclipse?'撤销日蚀':!f.alive||t>limit-duration?'回到起点':'制造日蚀'
 }
 function stocks(){
  const f=here();
  ['syLeft','syRight','syRing'].forEach((id,i)=>{
   const row=$(id),u=i===2?f.ring:f.units[i],cells=row.children;
   const note=!initial.length?'—':i<2?u.alive?`送出 ${fmt(u.sent)}`:'已熄灭':
    world?'无共生环':!f.connected?'已断开':sum(f.withdraw)?`取出 ${fmt(sum(f.withdraw))}`:
    sum(f.deposit)?`存入 ${fmt(sum(f.deposit))}`:sum(u)===2*ringCapacity?'已存满':'无存取';
   row.disabled=!initial.length;
   cells[1].textContent=u?fmt(u.gold):'—';cells[2].textContent=u?fmt(u.blue):'—';
   cells[3].textContent=note
  })
 }
 function render(){
  const f=here(),none=!initial.length;
  $('sySource').textContent=source;$('syBeat').textContent=`第 ${t} 拍`;
  $('syCaption').textContent=`${worlds[world]} · 存活 ${f.alive} / ${initial.length} · ${f.dark?'日蚀':isolated()?'独立采光':'光照中'}`;
  $('syBack').disabled=t===0;$('syNext').disabled=t===limit;
  $('syPlay').disabled=$('syRestart').disabled=none;
  $('syCut').disabled=none||world===2||rule.cut===limit&&(t===limit||f.alive<2);
  $('syCut').classList.toggle('on',rule.cut<limit);
  $('syCut').textContent=rule.cut===limit?'切断联系':'撤销断联';
  for(const [id,v] of [['syA',rule.a],['syB',rule.b]]){
   $(id).value=v;$(id+'Val').textContent=v+'%'
  }
  for(const b of $('syWorlds').children)b.setAttribute('aria-pressed',+b.dataset.world===world);
  const totals=series.map(s=>total(s[t]));
  ['syAll','syTrade','syAlone'].forEach((id,i)=>$(id).textContent=totals[i]);
  $('syChart').setAttribute('aria-valuenow',t);
  $('syChart').setAttribute('aria-valuetext',`第 ${t} 拍，`+totals.map((x,i)=>worlds[i]+'储光 '+x).join('，'));
  canvas.setAttribute('aria-label',`${worlds[world]}，第 ${t} 拍，存活 ${f.alive} 颗，共同储备${asText(f.ring)}。左右方向键查看甲乙，回车查看共生环。`);
  playLabel();stocks();report();redraw()
 }

 $('syPlay').onclick=()=>{if(running){stop();redraw()}else play()};
 $('syRestart').onclick=()=>{t=0;play()};
 $('syBack').onclick=()=>seek(t-1);$('syNext').onclick=()=>seek(t+1);
 $('syReset').onclick=()=>preset(0);
 $('syLoad').onclick=()=>{
  const snap=evolution.snapshot();
  begin(M.pair(snap),`16 进化 · 第 ${snap.t} 代`+(snap.group==='无变异组'?' · 对照':''),0);
  canvas.scrollIntoView({block:'nearest'})
 };
 function rate(key,value){
  rule[key]=+value;if(world===2)world=0;compute()
 }
 $('syA').oninput=e=>rate('a',e.target.value);$('syB').oninput=e=>rate('b',e.target.value);
 $('syCut').onclick=()=>{
  if(rule.cut<limit){rule.cut=limit;compute();return}
  rule.cut=t;compute();advance(t+10)
 };
 $('syTest').onclick=()=>{
  canvas.scrollIntoView({block:'nearest'});
  if(!initial.length){preset(0);return}
  if(rule.eclipse){rule.eclipse=0;compute();return}
  if(!here().alive||t>limit-duration){seek(0);return}
  rule.eclipse=t+1;compute();advance(t+duration+1)
 };
 $('syDelay').onclick=()=>{
  canvas.scrollIntoView({block:'nearest'});
  t=rule.eclipse;rule.eclipse++;compute();advance(t+duration+1)
 };
 $('syWorlds').onclick=e=>{
  if(e.target.dataset.world===undefined)return;
  world=+e.target.dataset.world;seek(t);canvas.scrollIntoView({block:'nearest'})
 };
 function zoom(){
  const full=document.body.classList.toggle('syFull');
  $('syZoom').setAttribute('aria-label',full?'退出放大':'放大共生环');
  $('syZoom').innerHTML=icon(full?'shrink':'expand')
 }
 $('syZoom').onclick=zoom;
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('dialog').open&&document.body.classList.contains('syFull'))zoom()
 });
 $('syCases').onclick=()=>{
  stop();redraw();
  open('共生 · 思想实验','star','<div class="qStories" id="syStories">'+cases.map(([name,desc],i)=>`<button data-case="${i}"><b>0${i+1}</b><span>${name}<small>${desc}</small></span>${icon('right')}</button>`).join('')+'</div><p class="fine">选择场景会读入默认进化历史中的一对星灵。原有的进化实验保持不变。</p>');
  $('syStories').onclick=e=>{const b=e.target.closest('button');if(b){close();preset(+b.dataset.case)}}
 };
 function inspect(i){
  if(!initial.length)return;
  stop();redraw();
  const f=here();
  if(i===2){
   open(`共生环 · 第 ${t} 拍`,'symbiosis',`<p>${worlds[world]}。${world?'这个世界不启用共生环。':!f.connected?'双方已分离，环里的光已经散失。':'每种光最多共同储存 16 份。'}</p>
    <div class="dMath">本拍存入 ${asText(f.deposit)}<br>本拍取出 ${asText(f.withdraw)}<br>当前还剩 ${asText(f.ring)}</div>
    <p>环只有在能同时补齐两颗星的缺口时才放出余光。两颗星的私人储备都用完后，每一拍要从环中取出金光和蓝光各 8 份。</p>`,495);
   return
  }
  const u=f.units[i],other=f.units[1-i],prev=series[world][Math.max(0,t-1)].units[i];
  const active=t>0&&prev.alive&&!f.dark;
  const income=active?{gold:9-u.trait,blue:1+u.trait}:{gold:0,blue:0};
  open(`${who[i]} · ${u.id} 号星灵`,'life',`<p>${source}，色阶 ${u.trait}，来自 ${u.root} 号始祖家族。${u.alive?'仍在发光。':`于第 ${series[world].find(f=>!f.units[i].alive).t} 拍熄灭。`}</p>
   <div class="dMath">第 ${t} 拍采集 ${asText(income)}<br>送出 ${fmt(u.sent)} 份${i?'蓝':'金'}光，收到 ${fmt(other.sent)} 份${i?'金':'蓝'}光<br>个人储备 ${asText(u)}</div>
   <p>色阶决定采光能力。有光时每拍可采金光 ${9-u.trait} 份、蓝光 ${1+u.trait} 份。外圈的金色与蓝色光点显示私人储备，每种最多 ${capacity} 份。</p>`,510)
 }
 $('syLeft').onclick=()=>inspect(0);$('syRight').onclick=()=>inspect(1);$('syRing').onclick=()=>inspect(2);
 $('syLedger').onclick=()=>{
  stop();redraw();
  const current=here(),last=series[world][Math.max(0,t-1)];
  const stored=(f,c)=>f.units.reduce((n,u)=>n+u[c],f.ring[c]);
  const rows=['gold','blue'].map((c,i)=>`<tr><th>${i?'蓝光':'金光'}</th>${
   [stored(last,c),current.income[c],current.spent[c],current.waste[c],stored(current,c)].map(v=>`<td>${fmt(v)}</td>`).join('')
  }</tr>`).join('');
  open(`${worlds[world]} · 第 ${t} 拍的收支`,'chart',`<p>储光总量包括两颗星的个人储备与共生环中的余光。金光和蓝光分别结算。</p>
   <div id="syRecords"><table><thead><tr><th>颜色</th><th>${t?'上拍':'初始'}</th><th>采集</th><th>维持</th><th>散失</th><th>结余</th></tr></thead><tbody>${rows}</tbody></table></div>
   <div class="dMath">${total(last)} ＋ ${fmt(sum(current.income))} − ${fmt(sum(current.spent))} − ${fmt(sum(current.waste))} ＝ ${total(current)}</div>
   <p>交换与存取只改变光的位置。超出容量的余光、个体熄灭时的库存和断联后共生环的余额都计入散失。</p>
   <p class="fine">同一拍存活数　${series.map((s,i)=>worlds[i]+' '+s[t].alive).join('　')}</p>`,546)
 };
 $('syTeam').onclick=()=>{
  stop();redraw();
  const f=here();
  const rows=[
   ['两种光分开记账',`这一拍合计采集 ${fmt(sum(f.income))} 份，维持用了 ${fmt(sum(f.spent))} 份。核对收支，看看剩下的光去了哪里。`],
   ['检验依赖','先让两者分开生活，再只开放一个方向的交换。比较谁先熄灭，谁能多撑几拍。'],
   ['三组对照','比较独居和仅交换，可以看到互相赠予的作用。再比较仅交换与共生环，才能看清共同储备的作用。'],
   ['差一拍的余量','个人库存只能维持两拍无光。试着分别在第 8 拍和第 9 拍开始日蚀，记录环中还剩多少光。'],
   ['共同的边界','甲和乙各有库存，共生环却只有在双方都没熄灭时才存在。如果拆开它们，哪一部分会立刻消失？']
  ];
  open('五位研究者 · 共生','group',rows.map(([title,value],i)=>`<div class="iReview" style="--tone:${palette[i]}">${badge(i)}<div><b>${names[i]} · ${title}</b><p>${value}</p></div></div>`).join(''),545)
 };
 function method(){
  return `<h3>私人储备与交换</h3>
   <p>每颗星从两色各 ${capacity} 份开始。每拍先采光。甲将本拍采集的金光中超过 ${need} 的部分按比例送给乙，乙同样送出蓝光。两边同时送出，不能转送刚收到的光。</p>
   <div class="dMath">每拍采集金光 ＝ 9 − 色阶<br>每拍采集蓝光 ＝ 1 ＋ 色阶<br>每颗星每拍需要金光、蓝光各 ${need} 份</div>
   <h3>共生环怎样维持？</h3>
   <p>先用私人库存和这拍收到的光。若有缺口，只有环能一次补齐双方缺口时才允许取光。付得起两色的星灵继续存活，付完后可以是零。付不起就熄灭，余光散失。</p>
   <p>每色分别结算。当拍双方都送出余光，且两颗星都已存满这种光，多出的部分才能进入环，每色上限 ${ringCapacity}。一方熄灭或联系切断，环里的光随即散失。</p>
   <p class="fine">共生环是这个虚构世界中人为设定的共享储备机制。共同存活不等于已经形成统一的意识。</p>`
 }
 $('syMath').onclick=()=>{stop();redraw();open('共生 · 交换规则','symbiosis',method(),580)};
 function help(){
  stop();redraw();
  open('共生维度 · 两颗星，一条命？','symbiosis',`<div class="noticebox">点「恢复初始」，再点「制造日蚀」。从第 13 拍开始，连续 4 拍没有星光。等光照恢复后，切换「仅交换」与「独居」，比较同一拍还有谁在发光。</div>
   <p>三组从同样的两颗星出发。「独居」从不交换，「仅交换」允许互赠，「共生环」还允许共同储光。下图实线代表当前所选世界。点按、拖动或用方向键选拍。点星灵、共生环或储备表中的一行查看详细记录。</p>
   <p>调节送出比例会从头推演。「切断联系」从当前拍结束后生效。「制造日蚀」使所有世界从下一拍开始停采 4 拍。两项干预都可以单独撤销。</p>
   <p>「读入 16 进化」从当前组、当前代中分别选择色阶最低和最高的两颗星。色阶相同时取编号最小和最大的两颗。默认取第 30 代，甲乙的色阶分别为 2 和 6。</p>
   ${method()}`,610)
 }

 function save(){
  stop();redraw();
  const rows=[['拍','世界','来源','甲送出比例%','乙送出比例%','末次连接拍','日蚀首拍','无光','双方相连','存活数','储光总量',
   ...who.flatMap(n=>['编号','始祖','色阶','存活','金光','蓝光','送出'].map(s=>n+s)),
   ...['共同储备','采集','维持','散失','存入','取出'].flatMap(n=>[n+'金光',n+'蓝光'])]];
  for(let i=0;i<=limit;i++)series.forEach((s,j)=>{
   const f=s[i];
   const members=f.units.flatMap(u=>[u.id,u.root,u.trait,+u.alive,u.gold,u.blue,u.sent]);
   rows.push([i,worlds[j],source,j===2?0:rule.a,j===2?0:rule.b,j===2?0:rule.cut,rule.eclipse||'',+f.dark,+(f.connected&&j!==2),f.alive,total(f),
    ...(members.length?members:Array(14).fill('')),
    ...[f.ring,f.income,f.spent,f.waste,f.deposit,f.withdraw].flatMap(p=>[p.gold,p.blue])])
  });
  downloadCSV('Genesis-Symbiosis.csv',rows)
 }
 function activate(on){
  active=on;$('symbiosisLab').hidden=!on;
  if(!active){stop();if(document.body.classList.contains('syFull'))zoom();return}
  if(!series)preset(0);else redraw()
 }
 const resize=new ResizeObserver(redraw);
 resize.observe(canvas);resize.observe($('syChart'));
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&running){stop();redraw()}});
 function snapshot(){
  if(!series)preset(0);
  const f=here();
  return {t,world:worlds[world],units:f.units.map(u=>({...u})),ring:{...f.ring}}
 }
 return {activate,help,save,snapshot}
};
