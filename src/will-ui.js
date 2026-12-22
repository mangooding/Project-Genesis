globalThis.installWill=function(options,laws){
 'use strict';
 const {icon,open,close,downloadCSV,names,palette,badge}=options;
 const M=WillModel,$=id=>document.getElementById(id),paint=WillView.scene($('willScene'));
 const actors=['甲','乙'],goals=['light','self','quiet'],namesOf={light:'争取亮度',self:'辨认自我',quiet:'抑制回声'};
 const env={normal:'平常',eclipse:'日蚀',mirror:'回放',echo:'余响'};
 const stories=[
  ['同一刻，两种选择','相同的信号，日蚀和余响两段过去。交换过去，再看选择是否也随之互换。','eclipse','echo','normal',75,6],
  ['失忆之后','两段旧经历都被抹去。逐渐提高记忆保留率，找到选择开始分岔的位置。','eclipse','echo','normal',0,6],
  ['镜中留下的疑问','甲曾在反相发射后仍看到原样回放。它还会试着辨认自己吗？','mirror','normal','normal',75,6],
  ['不肯改变的世界','双方都格外坚持上一轮的决定。推演几轮，再把坚持原目标降到零。','eclipse','echo','normal',75,85]
 ];
 const cap=24,points=v=>(100*v).toFixed(1),val=v=>Number(v.toFixed(4)).toString();
 let seed,source,pasts,first,rounds=[],config,timer,active=false;
 const current=()=>rounds.at(-1);
 const objective=r=>namesOf[r.state.goal];
 const startOf=i=>i===0?first:rounds[i-1].results.map(r=>r.state);
 const hasSameInput=pair=>['positive','negative'].every(k=>pair[0][k].every((x,i)=>x===pair[1][k][i]));
 function change({trial:t}){
  if(!t.accepted)return t.improvement>1e-10?'未过门槛，保留原法则':'沿用原法则';
  const on=t.after.mask&t.bit;
  if(t.bit===1)return on?'把均分改为复制':'把复制改为均分';
  if(t.bit===2)return on?'抹去相位正负':'恢复相位正负';
  return on?'让星点只响应一次':'允许星点反复响应'
 }
 function stop(){
  clearInterval(timer);timer=null;$('willAuto').textContent='自动推演';$('willAuto').setAttribute('aria-pressed','false')
 }
 function draw(){
  if(!active||!rounds.length)return;
  paint(rounds)
 }
 function render(){
  const {results}=current(),[a,b]=results,same=hasSameInput(results);
  const limit=rounds.length===cap;
  if(limit)stop();
  $('willBack').disabled=rounds.length===1;
  $('willNext').disabled=limit;$('willAuto').disabled=limit;
  $('willRound').textContent=`第 ${rounds.length} 轮`;
  $('willCaption').textContent=limit?'已完成 24 轮 · 可回看记录':`甲 · ${objective(a)}　乙 · ${objective(b)}`;
  $('willScene').setAttribute('aria-label',`第 ${rounds.length} 轮。甲选择${objective(a)}，乙选择${objective(b)}。圆点靠近优先级更高的目标。`);
  $('willSource').textContent=source+' · '+laws.fullName(seed.mask);
  $('willSource').title=`起点为 ${laws.fullName(seed.mask)}，每跳保留 ${Math.round(seed.gain*100)}%，改写门槛 ${seed.cost} 分`;
  $('willPastA').value=pasts[0];$('willPastB').value=pasts[1];
  $('willSwap').disabled=pasts[0]===pasts[1];
  for(const b of $('willEnv').children)b.setAttribute('aria-pressed',b.dataset.env===config.experience);
  $('willKeep').value=Math.round(config.retention*100);$('willKeepVal').textContent=$('willKeep').value+'%';
  $('willBias').value=Math.round(config.inertia*100);$('willBiasVal').textContent='+'+$('willBias').value+' 分';
  const max=Math.max(1,...results.flatMap(r=>r.priorities));
  $('willTable').tBodies[0].innerHTML=results.map((r,i)=>`<tr class="will${i}">
   <th scope="row"><b>${actors[i]}</b> ${objective(r)}</th>
   ${r.priorities.map((v,k)=>`<td class="${r.state.goal===goals[k]?'picked':''}"><span>${points(v)}</span><div><i style="width:${v*100/max}%"></i></div></td>`).join('')}
   </tr>`).join('');
  $('willSame').textContent=same?'正反两次，双方读数均相同':'同一环境，双方读数已有差异';
  const agree=a.state.goal===b.state.goal,oneLaw=a.state.mask===b.state.mask;
  let finding=agree?'双方都选择了'+objective(a):same?'读数相同，选择却不同':'两条不同的路';
  if(agree&&rounds.length>1&&startOf(rounds.length-1)[0].goal!==startOf(rounds.length-1)[1].goal)finding='两种意愿重新汇合';
  if(!agree&&oneLaw)finding='意愿不同，法则仍然相同';
  const history=rounds.length===1?(config.retention===0?'旧经历的权重为零。':`甲曾经历${env[pasts[0]]}，乙曾经历${env[pasts[1]]}。`):'';
  const text=change(a)===change(b)?`双方都${change(a)}。`:`甲${change(a)}，乙${change(b)}。`;
  $('willFinding').textContent=finding;
  $('willReason').textContent=history+text+(limit?'本次推演结束。':oneLaw?'':'下一轮将按各自的新法则接收信号。');
  draw()
 }
 // Inputs rerun only the displayed round. Earlier states are never inferred from a later choice.
 function compute(append=false){
  if(append&&rounds.length===cap)return;
  const i=append?rounds.length:rounds.length-1;
  const results=startOf(i).map(state=>M.step({...seed,state,...config}));
  rounds[i]={config:{...config},results};render()
 }
 function restart(){
  stop();first=pasts.map(past=>M.start({...seed,past}));rounds=[];compute(true)
 }
 function scenario(i){
  const [,,a,b,experience,keep,bias]=stories[i];
  return {seed:laws.seed(),pasts:[a,b],config:{experience,retention:keep/100,inertia:bias/100}}
 }
 function preset(i){
  ({seed,pasts,config}=scenario(i));source='默认';restart()
 }
 // A fork in 10 begins before the displayed decision, without advancing 09.
 function snapshot(useCurrent=false){
  if(useCurrent&&rounds.length){
   return structuredClone({seed,config,states:startOf(rounds.length-1),round:rounds.length})
  }
  const initial=scenario(0);
  return {seed:initial.seed,config:initial.config,states:initial.pasts.map(past=>M.start({...initial.seed,past})),round:1}
 }
 function replay(i){
  stop();const r=current().results[i];
  laws.replay(seed,r.trial.before.mask,r.state.goal,`意志${actors[i]} · 第 ${rounds.length} 轮`);
  location.hash='laws'
 }
 $('willReplayA').onclick=()=>replay(0);
 $('willReplayB').onclick=()=>replay(1);
 $('willReset').onclick=()=>preset(0);
 $('willLoad').title='复制 08 当前的连线、保留率、法则和门槛，重新开始';
 $('willLoad').onclick=()=>{seed=laws.seed(true);source='08';restart()};
 $('willSwap').onclick=()=>{pasts.reverse();restart()};
 ['willPastA','willPastB'].forEach((key,i)=>{
  $(key).replaceChildren(...Object.entries(env).map(([v,name])=>new Option(name,v)));
  $(key).onchange=e=>{pasts[i]=e.target.value;restart()}
 });
 $('willEnv').onclick=e=>{
  if(!e.target.dataset.env)return;stop();config.experience=e.target.dataset.env;compute()
 };
 $('willKeep').oninput=e=>{stop();config.retention=+e.target.value/100;compute()};
 $('willBias').oninput=e=>{stop();config.inertia=+e.target.value/100;compute()};
 $('willNext').onclick=()=>{stop();compute(true)};
 $('willBack').onclick=()=>{
  stop();if(rounds.length<2)return;
  rounds.pop();config={...current().config};render()
 };
 $('willAuto').onclick=()=>{
  if(timer){stop();return}
  $('willAuto').textContent='暂停推演';$('willAuto').setAttribute('aria-pressed','true');
  timer=setInterval(()=>{if(!document.hidden&&!$('dialog').open)compute(true)},1300);
  compute(true)
 };
 function zoom(){
  const full=document.body.classList.toggle('willFull');
  $('willZoom').setAttribute('aria-label',full?'退出放大':'放大选择轨迹');
  $('willZoom').innerHTML=icon(full?'shrink':'expand')
 }
 $('willZoom').onclick=zoom;
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('dialog').open&&document.body.classList.contains('willFull'))zoom()
 });
 $('willCases').onclick=()=>{
  stop();
  open('意志 · 思想实验','star','<div class="qStories" id="willStories">'+stories.map(([name,desc],i)=>`<button data-case="${i}"><b>0${i+1}</b><span>${name}<small>${desc}</small></span>${icon('right')}</button>`).join('')+'</div><p class="fine">选择场景会从默认法则重新开始，清空本页推演记录。</p>');
  $('willStories').onclick=e=>{const b=e.target.closest('button');if(b){close();preset(+b.dataset.case)}}
 };

 function math(){
  return `<h3>读数怎样变成选择？</h3>
   <p>沿用 08 的网络，从 A0 正反各发一次脉冲，记录 B0 的十二拍。日蚀只留下 5% 的振幅。回放让两次测量收到同一段正相信号。余响将上一拍输出的 85% 叠入下一拍，限在 −1 到 +1。平常则直接使用原读数。</p>
   <p>缺光程度取 1 减去正相振幅绝对值的峰值。辨认需求取 1 减去正反读数逐拍之差的绝对值总和与两次读数绝对值总和的比值。完全无光时，辨认需求设为零。回声负担取正相振幅绝对值之和减去峰值，再除以 6，最高为 1。</p>
   <div class="dMath">新记忆 = 保留率 × 旧记忆 + (1 − 保留率) × 本轮需求<br>优先级 = 100 × 新记忆 + 坚持加分</div>
   <p>加分仅给上一轮选择的目标，不写回记忆，第一轮没有加分。最高分胜出，同分依次优先亮度、辨认、抑制回声。比较时使用未舍入的值。</p>`
 }
 $('willProof').onclick=()=>{
  stop();
  const previous=startOf(rounds.length-1);
  const rows=current().results.map((r,i)=>{
   const old=previous[i],k=goals.indexOf(r.state.goal),bonus=old.goal===r.state.goal?config.inertia:0;
   return `<h3>${actors[i]} · ${objective(r)}</h3>
    <p>旧记忆 ${old.memory.map(points).join(' / ')}　　本轮需求 ${r.needs.map(points).join(' / ')}</p>
    <div class="dMath">${points(old.memory[k])} × ${val(config.retention)} + ${points(r.needs[k])} × ${val(1-config.retention)} + ${points(bonus)} ≈ ${points(r.priorities[k])} 分</div>
    <p>选择前　${laws.fullName(old.mask)}<br>选择后　${laws.fullName(r.state.mask)}<br>当前法则 ${val(r.trial.before.score)} 分，最佳候选 ${val(r.trial.before.score+r.trial.improvement)} 分，须提高超过 ${seed.cost} 分。</p>`
  }).join('');
  open('本轮判断依据','will','<p class="fine">三项依次为争取亮度、辨认自我、抑制回声。记忆与需求按百分制显示。下方的法则得分由 08 单独计算。</p>'+rows+math(),605)
 };
 $('willLog').onclick=()=>{
  stop();
  const rows=rounds.map((entry,i)=>`<tr><td>${i+1}</td><td>${env[entry.config.experience]}</td>`+entry.results.map((r,k)=>`<td class="will${k}"><b>${objective(r)}</b><small>${change(r)}</small></td>`).join('')+'</tr>').join('');
  open('意志 · 逐轮记录','chart',`<p>两者起点均为${laws.fullName(seed.mask)}，改写门槛 ${seed.cost} 分。甲的初始经历为${env[pasts[0]]}，乙为${env[pasts[1]]}。</p>
   <table id="willHistory"><thead><tr><th>轮</th><th>环境</th><th>甲</th><th>乙</th></tr></thead><tbody>${rows}</tbody></table>`,575)
 };
 $('willTeam').onclick=()=>{
  stop();
  const [a,b]=current().results;
  const rows=[
   ['共同条件',hasSameInput([a,b])?'这轮十二拍的正反读数逐项相同。若选择仍然不同，要检查记忆和上一轮目标。':'两者面对相同环境，但法则可能不同。先比较各自的接收振幅。'],
   ['反例','回到第一轮，把记忆保留调至零。如果两个起点相同的世界仍选择不同，就要重新检查模型。'],
   ['先前经历',`本轮旧记忆权重 ${points(config.retention)}%，新证据权重 ${points(1-config.retention)}%。这是设定的比重。`],
   ['执行',`甲${change(a)}，乙${change(b)}。提出一个目标，并不保证能找到满足门槛的新规则。`],
   ['意志的边界','这两个世界能选择目标。谁规定了它们只能渴望亮度、自我辨认和安静？']
  ];
  open('五位研究者 · 意志','group',rows.map(([title,text],i)=>`<div class="iReview" style="--tone:${palette[i]}">${badge(i)}<div><b>${names[i]} · ${title}</b><p>${text}</p></div></div>`).join(''),535)
 };
 function help(){
  stop();
  open('意志维度 · 同源实验','will',`<div class="noticebox">先看第一轮。点「⇄」交换过去，再把记忆保留调到零。观察选择能否互换，又能否重合。</div>
   <h3>三个方向</h3><p>每个圆点代表一个世界。它越靠近一个顶点，对应目标所占的比重越高。重合时显示「甲乙」。连线留下每轮的选择轨迹。点下一轮，看看选择怎样改变将来的读数。</p>
   <p>两个世界使用同一张关系网，以各自的过去建立初始记忆。它们把选出的目标交给 08，在原网络上试改一条法则。环境只改变感受到的光，不会改动 08 的评分方法。新法则从下一轮开始影响感觉。</p>
   ${math()}
   <h3>复演与重算</h3><p>切换过去或读入 08 会重新开始。改变环境和滑块只重算当前轮。退回上一轮会撤销末轮，最多推演 ${cap} 轮。切换维度保留进度，刷新会重置。点甲或乙的选择可在 08 复演，点「还原原实验」可取回之前的法则实验。</p>
   <p class="fine">这里模拟从经历中形成偏好的机制。三个候选目标和判断方法仍由程序设定，无法据此证明自由意志。</p>`,580)
 }
 function save(){
  const rows=[['轮','世界','初始经历','本轮环境','记忆保留','坚持加分设定','上一目标','旧记忆亮度','旧记忆辨认','旧记忆安静','缺光','难辨','余响','亮度分','辨认分','抑制回声分','选择','原法则','新法则','门槛','每跳保留率','本轮正相十二拍','本轮反相十二拍','连线与符号']];
  const links=seed.edges.map(([a,b,s])=>[a,b,s].join(' ')).join(' | ');
  rounds.forEach(({results,config:cfg},i)=>{
   const prev=startOf(i);
   results.forEach((r,j)=>rows.push([i+1,actors[j],env[pasts[j]],env[cfg.experience],cfg.retention,cfg.inertia*100,namesOf[prev[j].goal]||'',...prev[j].memory,...r.needs,...r.priorities.map(x=>x*100),objective(r),laws.fullName(prev[j].mask),laws.fullName(r.state.mask),seed.cost,seed.gain,JSON.stringify(r.positive),JSON.stringify(r.negative),links]))
  });
  downloadCSV('Genesis-Will.csv',rows)
 }
 function activate(on){
  active=on;$('willLab').hidden=!on;
  if(!on){stop();if(document.body.classList.contains('willFull'))zoom();return}
  if(!rounds.length)preset(0);else draw()
 }
 new ResizeObserver(draw).observe($('willScene'));
 function intent(){
  if(!rounds.length)preset(0);
  return {goal:current().results[0].state.goal,round:rounds.length}
 }
 return {activate,help,save,snapshot,change,namesOf,intent}
};
