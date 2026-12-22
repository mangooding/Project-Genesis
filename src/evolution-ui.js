globalThis.installEvolution=function(options,life){
 'use strict';
 const {icon,open,close,downloadCSV,names,palette,badge}=options;
 const $=id=>document.getElementById(id),M=EvolutionModel,V=EvolutionView,{limit}=M;
 const canvas=$('evScene'),draw=V.scene(canvas,inspect),plot=V.chart($('evChart'),seek);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const cases=[
  ['星光反转','第 24 代起金光变成蓝光。两组共用同一套抽签随机数，看看哪一组还能靠近蓝端。',36,{}],
  ['换光前夜','从最后一个金光世代开始。单步观察换光后的第一代，追踪哪一支留下了后代。',23,{}],
  ['被锁住的颜色','禁止变异。初代拥有的颜色会减少，光色反转后，已经消失的颜色还能回来吗？',48,{mutation:0}],
  ['幸运的家族','关闭光色选择，亲代机会均等。只靠抽签，有多少个始祖家族能留到最后？',48,{selection:false}],
  ['另一片天空','先蓝后金。把同一群始祖放在相反的星光下，比较哪支家族留到了最后。',36,{reverse:true}],
  ['永恒金光','始终保持金光。即使没有环境反转，持续变异也会让部分后代离开金端。',32,{flip:limit+1}]
 ];
 const light=v=>v===0?'金光':'蓝光',mean=f=>f.mean===null?'—':f.mean.toFixed(2);
 const num=id=>String(id).padStart(2,'0');
 let active=false,running=false,frame,last,initial,origin,rule,t,world,series,trees,focus;
 const here=()=>series[world][t];
 const group=()=>world?'无变异组':'实验组';
 const bins=V.colors.map((color,i)=>{
  const b=document.createElement('button');
  b.style.setProperty('--ink',color);b.innerHTML=`<span></span><i></i>${i}`;
  b.onclick=()=>{const u=here().units.find(u=>u.trait===i);if(u)inspect(t,u.id)};
  $('evBins').append(b);return b
 });
 function playLabel(){
  $('evPlay').innerHTML=icon(running?'pause':'play');
  $('evPlay').setAttribute('aria-label',running?'暂停进化':t===limit?'从头播放':'播放进化')
 }
 function stop(){running=false;cancelAnimationFrame(frame);playLabel()}
 function redraw(){
  if(!active||!series)return;
  draw(trees[world],t,rule.flip,focus);plot(series,t,rule.flip)
 }
 function tick(now){
  if(!active||!running)return;
  if(document.hidden||$('dialog').open){stop();return}
  if(now-last>=(reduced.matches?700:365)){
   t++;last=now;
   if(t>=limit)stop();
   render()
  }
  if(running)frame=requestAnimationFrame(tick)
 }
 function play(from=t){
  stop();t=from===limit?0:from;focus=null;
  running=true;playLabel();render();last=performance.now();frame=requestAnimationFrame(tick)
 }
 function seek(n,id=null){stop();t=Math.max(0,Math.min(limit,n));focus=id;playLabel();render()}
 function compute(){
  stop();focus=null;
  series=[M.simulate(initial,rule),M.simulate(initial,{...rule,mutation:0})];
  trees=series.map(V.branches);render()
 }
 function begin(seed,name,gen,settings={}){
  initial=seed;origin=name;t=gen;world=0;rule={...M.defaults,...settings};compute()
 }
 function preset(i){
  const [name,,gen,settings]=cases[i];begin(M.founders(),name,gen,settings)
 }
 function report(){
  const f=here(),a=series[0][t],b=series[1][t],n=f.units.length,flipped=t>=rule.flip;
  const root=f.units[0]?.root;
  let title,reason;
  if(!n){
   title='没有星灵可以繁衍';
   reason='这一拍的生命已经全部消亡。回到「生命」选择还有星灵的一拍，或恢复双生家族。'
  }else if(!t){
   title=`${n} 个始祖，${f.counts.filter(Boolean).length} 种色阶`;
   reason='色阶 0 偏金，8 偏蓝。第 0 代来自「生命」。从下一代起，每代有 32 个位置，亲代可以多次中选。'
  }else if(!rule.selection){
   title=`没有偏好，${f.roots} 个家族延续至今`;
   reason=`亲代机会均等。从 ${initial.length} 个家族出发，即使没有光色选择，抽签也能让一些支系消失。换一组随机数再看。`
  }else if(world||!rule.mutation){
   title=f.counts.includes(n)?`这一代只剩色阶 ${f.units[0].trait}`:`仍保留 ${f.counts.filter(Boolean).length} 种色阶`;
   reason=`关闭变异后，后代只能继承已有色阶。${flipped?'即使换了星光，已经消失的色阶也无法再出现。':'下一代的抽签可能让稀有色阶消失。'}`
  }else if(flipped){
   const diff=Math.abs(b.mean-f.target)-Math.abs(a.mean-f.target);
   title=diff===0?'两组离目标同样远':`${diff>0?'实验组':'无变异组'}更接近${light(f.target)}端`;
   reason=`第 ${rule.flip} 代起转为${light(f.target)}。`+(f.roots===1?`当前 ${n} 个星灵都来自 ${num(root)} 号始祖，分布在 ${f.counts.filter(Boolean).length} 种色阶上。`:
    `当前有 ${f.roots} 个始祖家族留下后代，平均色阶为 ${mean(f)}。`)
  }else{
   title=f.roots===1?`只剩 ${num(root)} 号的家族`:`${f.roots} 个始祖家族仍有后代`;
   reason=`在${light(f.target)}下，越靠近色阶 ${f.target} 的亲代越容易中选。本代有 ${f.mutations} 个后代的色阶与亲代不同。`
  }
  $('evFinding').textContent=title;$('evReason').textContent=reason;
  $('evTest').textContent=n?'追溯一条谱系':'恢复双生家族'
 }
 function render(){
  const f=here(),n=f.units.length,peak=Math.max(1,...f.counts);
  $('evSource').textContent=origin;
  $('evGen').textContent=`第 ${t} 代`;
  $('evCaption').textContent=`${group()} · ${light(f.target)} · ${f.roots} 个始祖家族`;
  $('evBack').disabled=!t;$('evNext').disabled=t===limit;
  $('evPlay').disabled=$('evRestart').disabled=!n;
  $('evShift').disabled=!n||(t===limit&&rule.flip>limit);
  $('evShift').textContent=t>=rule.flip?'重看换光':'下代换光';
  $('evRate').value=rule.mutation;$('evRateVal').textContent=rule.mutation+'%';
  $('evFlip').value=rule.flip;$('evFlipVal').textContent=rule.flip>limit?'不反转':`第 ${rule.flip} 代`;
  $('evSelection').checked=rule.selection;
  const [start,end]=rule.reverse?['蓝光','金光']:['金光','蓝光'];
  $('evDirection').innerHTML=`<span>${start}</span> → <span>${end}</span>`;
  $('evDirection').setAttribute('aria-pressed',rule.reverse);
  $('evMutation').textContent=`本代变异 ${f.mutations} / ${n}`;
  bins.forEach((b,i)=>{
   const count=f.counts[i];
   b.disabled=!count;b.firstChild.textContent=count||'';
   b.children[1].style.height=57*count/peak+'%';
   b.title=`色阶 ${i}，${count} 个星灵`+(count?'，点按追溯一位成员':'');
   b.setAttribute('aria-label',b.title)
  });
  for(const b of $('evWorlds').children)b.setAttribute('aria-pressed',+b.dataset.world===world);
  const actual=mean(series[0][t]),alt=mean(series[1][t]);
  $('evActual').textContent=actual;$('evAlt').textContent=alt;
  $('evChart').setAttribute('aria-valuenow',t);
  $('evChart').setAttribute('aria-valuetext',`第 ${t} 代，实验组 ${actual}，无变异 ${alt}`);
  $('evSeed').textContent=`换一组 · ${rule.seed}`;
  canvas.setAttribute('aria-label',`${group()}第 ${t} 代，共 ${n} 个星灵，${f.roots} 个家族。点按任意星灵查看亲子关系，或用左右方向键选取当代星灵并按回车追溯。`);
  playLabel();report();redraw()
 }
 $('evPlay').onclick=()=>running?stop():play();
 $('evRestart').onclick=()=>play(0);
 $('evBack').onclick=()=>seek(t-1);$('evNext').onclick=()=>seek(t+1);
 $('evReset').onclick=()=>preset(0);
 $('evShift').onclick=()=>{
  if(t<rule.flip){rule.flip=t+1;compute()}
  const start=Math.max(0,rule.flip-1);
  if(reduced.matches)seek(Math.min(limit,rule.flip+10));else play(start)
 };
 $('evLoad').onclick=()=>{
  const snap=life.snapshot();
  begin(M.founders(snap),`15 生命 · 第 ${snap.t} 拍`,0);
  canvas.scrollIntoView({block:'nearest'})
 };
 $('evRate').oninput=e=>{rule.mutation=+e.target.value;world=0;compute()};
 $('evFlip').oninput=e=>{rule.flip=+e.target.value;compute()};
 $('evSelection').onchange=e=>{rule.selection=e.target.checked;compute()};
 $('evDirection').onclick=()=>{rule.reverse=!rule.reverse;compute()};
 $('evDice').onclick=()=>{rule.seed=(rule.seed+1)>>>0;compute()};
 $('evWorlds').onclick=e=>{
  if(e.target.dataset.world!==undefined){world=+e.target.dataset.world;seek(t)}
 };
 function zoom(){
  const full=document.body.classList.toggle('evFull');
  $('evZoom').setAttribute('aria-label',full?'退出放大':'放大进化树');
  $('evZoom').innerHTML=icon(full?'shrink':'expand')
 }
 $('evZoom').onclick=zoom;
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('dialog').open&&document.body.classList.contains('evFull'))zoom()
 });
 $('evCases').onclick=()=>{
  stop();
  open('进化 · 思想实验','star','<div class="qStories" id="evStories">'+cases.map(([title,desc],i)=>`<button data-case="${i}"><b>0${i+1}</b><span>${title}<small>${desc}</small></span>${icon('right')}</button>`).join('')+'</div><p class="fine">选择场景会从「生命」默认第 30 拍的 10 个星灵重新开始，其他维度的进度保持不变。</p>');
  $('evStories').onclick=e=>{const b=e.target.closest('button');if(b){close();preset(+b.dataset.case)}}
 };

 function inspect(g,id){
  stop();
  const path=[];
  for(let p=trees[world][g].find(p=>p.u.id===id);p;p=p.parent)path.unshift(p);
  if(!path.length)return;
  const u=path.at(-1).u,changes=path.filter(p=>p.u.delta).length;
  const descendants=series[world][t].units.filter(v=>v.root===u.root).length;
  open(`${group()} · ${num(u.id)} 号的谱系`,'evolution',`<p>始祖是 ${num(u.root)} 号。从第 0 代到第 ${g} 代，这条亲子链发生了 ${changes} 次色阶变化。到第 ${t} 代，该始祖家族还有 ${descendants} 个成员。</p>
   <p>每格上方是代数，下方是色阶。箭头表示与亲代相比的变化。点一格回到那一代，查看高亮的祖先路径。</p>
   <div id="evTreePath">${path.map(({t,u})=>`<button data-gen="${t}" title="${num(u.id)} 号"><span>${t} 代</span><b style="color:${V.colors[u.trait]}">${u.trait}${u.delta>0?'↑':u.delta<0?'↓':''}</b></button>`).join('')}</div>
   <p class="fine">第 ${g} 代 · ${num(u.id)} 号 · ${u.parent?`亲代 ${num(u.parent)} 号`:'来自生命维度'} · 色阶 ${u.trait}</p>`,585);
  $('evTreePath').onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   const p=path[+b.dataset.gen];close();seek(p.t,p.u.id);canvas.scrollIntoView({block:'nearest'})
  }
 }
 $('evTest').onclick=()=>{
  const f=here();
  if(!f.units.length){preset(0);return}
  const best=f.units.reduce((a,b)=>Math.abs(a.trait-f.target)<=Math.abs(b.trait-f.target)?a:b);
  inspect(t,focus??best.id)
 };
 canvas.onkeydown=e=>{
  const row=trees[world][t],n=row.length;
  if(!n)return;
  if(e.key==='Enter'){e.preventDefault();$('evTest').click();return}
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
  e.preventDefault();stop();
  const i=row.findIndex(p=>p.u.id===focus),by=e.key==='ArrowRight'?1:-1;
  focus=row[i<0?(by>0?0:n-1):(i+by+n)%n].u.id;
  redraw()
 };
 $('evLedger').onclick=()=>{
  stop();
  const gens=[...new Set([0,rule.flip-1,rule.flip,t,limit])].filter(g=>g<=limit).sort((a,b)=>a-b);
  const table=gens.map(g=>{
   const [a,b]=series.map(s=>s[g]);
   return `<tr><th>${g}</th><td>${light(a.target)}</td><td>${mean(a)}</td><td>${mean(b)}</td><td>${a.mutations}</td><td>${a.roots}</td></tr>`
  }).join('');
  open('进化 · 两组演化记录','chart',`<p>随机种子 ${rule.seed}。两组从同一批始祖出发，共用相同的光色、选择方式和抽签随机数。对照组的变异概率固定为零。</p>
   <div id="evRecords"><table><thead><tr><th>代</th><th>光色</th><th>实验均值</th><th>对照均值</th><th>变异</th><th>家族</th></tr></thead><tbody>${table}</tbody></table></div>
   <p>最后两列只统计实验组里色阶不同于亲代的个体数，以及留下当代后裔的始祖家族数。个体编号只在各自的历史中有效。</p>
   <div class="dMath">第 ${t} 代 · ${group()}<br>从色阶 0 到 8 的个体数<br>${here().counts.join('　')}</div>`,570)
 };
 $('evTeam').onclick=()=>{
  stop();
  const f=here();
  const rows=[
   ['先看守恒量',`本代共 ${f.units.length} 个星灵。只要还有始祖，此后的每代都有 32 个位置。观察各种颜色所占的份额。`],
   ['让猜想冒险','关闭变异，记下还有哪些色阶。若彻底消失的色阶后来又出现，就推翻了这条遗传规则。'],
   ['偶然也能集中','关闭匹配优先，多换几组随机数。机会相等时，某个始祖家族仍可能占据全部位置。'],
   ['控制抽签','每个位置分别抽取亲代、变异机会和变化方向。关闭变异不会错开后续抽签，亲代群体却会逐代分化。'],
   ['谁在变化','一颗星灵的色阶终身固定。进化树沿亲子链记录变化，折线则记录整个族群的均值。试着比较这两种尺度。']
  ];
  open('五位研究者 · 进化','group',rows.map(([title,value],i)=>`<div class="iReview" style="--tone:${palette[i]}">${badge(i)}<div><b>${names[i]} · ${title}</b><p>${value}</p></div></div>`).join(''),545)
 };
 function help(){
  stop();
  open('进化维度 · 星光变了，谁留下后代？','evolution',`<div class="noticebox">默认第 24 代起由金光换成蓝光。点「重看换光」，再切换「无变异对照」。星光相同，为什么两棵树会长成不同的颜色？</div>
   <h3>读懂这棵树</h3><p>从左往右读，每条线连接亲代与后代。亮枝延续到了当前一代，暗枝已经中断。上下位置用于分开家族。点按树上的星点或色阶柱，追溯这条亲子链。也可以在树上用左右键选择当代个体，按回车查看。</p>
   <p>下方点按、拖动或用方向键选代。紫线是实验组，青色虚线是无变异对照。切换组别会同时切换上图与分布。用「下代换光」安排一次反转，滑块推到最右可以保持恒定星光。</p>
   <h3>什么能够传下去？</h3><p>「读入 15 生命」只复制当拍存活的星灵，保留编号作为始祖。储能不足 24 的个体从色阶 4 起步。其余按正、反旋涡方向分别取 3 和 5。没有始祖就没有后代。</p>
   <p>每代重新分配 32 个星位。金光偏好色阶 0，蓝光偏好色阶 8。在新光色下，每个星位独立抽一次亲代，同一亲代可以多次中选。</p>
   <div class="dMath">匹配优先时，抽签权重 ＝ 2 的（8 − 色阶与目标的距离）次方<br>关闭匹配优先时，每个亲代的权重都为 1</div>
   <p>后代继承亲代色阶。按设定的概率尝试变异，向上或向下移动一档的机会各半。越界则留在原档，只统计实际变化。重算时保持抽签随机数不变。「换一组」会更换随机种子。</p>
   <p class="fine">这是虚构的星灵模型。它固定了每代的位置数，用来观察家族和性状分布的变化。</p>`,610)
 }
 function save(){
  stop();
  const rows=[['代','组别','来源','种子','变异概率百分比','匹配优先','反转代','光色','目标色阶','平均色阶','实际变异数','家族数','编号','亲代','始祖','个体色阶','变化']];
  series.forEach((history,k)=>history.forEach(f=>{
   const base=[f.t,k?'无变异':'实验组',origin,rule.seed,k?0:rule.mutation,rule.selection?1:0,rule.flip>limit?'':rule.flip,light(f.target),f.target,f.mean,f.mutations,f.roots];
   for(const u of f.units)rows.push([...base,u.id,u.parent,u.root,u.trait,u.delta]);
   if(!f.units.length)rows.push([...base,...Array(5).fill('')])
  }));
  downloadCSV('Genesis-Evolution.csv',rows)
 }
 function activate(on){
  active=on;$('evolutionLab').hidden=!on;
  if(!active){stop();if(document.body.classList.contains('evFull'))zoom();return}
  if(!series)preset(0);else redraw()
 }
 const resize=new ResizeObserver(redraw);
 resize.observe(canvas);resize.observe($('evChart'));
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)stop()});
 function snapshot(){
  if(!series)preset(0);
  return {t,group:group(),units:here().units.map(({id,root,trait})=>({id,root,trait}))}
 }
 return {activate,help,save,snapshot}
};
