globalThis.installMeaning=function(options,labs){
 'use strict';
 const {icon,open,close,downloadCSV,names,palette,badge}=options;
 const {laws,will}=labs,M=MeaningModel,$=id=>document.getElementById(id);
 const paint=MeaningView.scene($('meaningScene'),seek),who=['甲','乙'],goals=will.namesOf;
 const stories=[
  ['一束光值得多久？','甲想让光更早抵达。先看眼前的得失，再跳到判断翻转的那一轮。',0,1,50],
  ['听不见反相的世界','只看乙的得分。甲争取来的亮度，对想辨清信号、消除回声的乙意味着什么？',0,1,100],
  ['如果先让乙决定','乙想让每颗星只响应一次。看到第四轮，甲的目标也会受益吗？',1,4,50],
  ['无法改写的宇宙','把改写门槛提高到 100 分。两条未来完全重合，还有什么差别可归给这次选择？',0,12,50,100],
  ['不再追光的甲','第五轮，两个甲的愿望第一次分开。点「逐轮对照」，看哪一个甲还想让世界更亮。',0,5,50]
 ];
 const fmt=x=>x.toFixed(2);
 const signed=x=>x===0?'0.00':(x>0?'+':'−')+(Math.abs(x)<.005?Math.abs(x).toExponential(1):fmt(Math.abs(x)));
 const tone=x=>x>0?'gain':x<0?'loss':'even';
 const verdict=x=>x>0?'采纳':x<0?'跳过':'持平';
 const log=[];
 let active=false,source,seed,config,states,actor,horizon,weight,sim,means;
 const combine=pair=>(1-weight)*pair[0]+weight*pair[1];
 const scores=()=>means[horizon-1];
 const actorName=i=>`${who[i]} · ${goals[sim.opening[i].state.goal]}`;
 function draw(){
  if(!active||!means)return;
  paint(['taken','skipped'].map(k=>means.map(m=>combine(m[k]))),horizon)
 }
 function reversal(){
  const sign=Math.sign(means[0].net);
  return means.findIndex(m=>m.net*sign<0)+1
 }
 function target(){
  const flip=reversal();
  return horizon===1?(flip||12):1
 }
 function render(){
  const {taken,skipped,delta,net}=scores(),opening=sim.opening[actor];
  const flip=reversal(),change=will.change(opening);
  $('meaningTaken').textContent=fmt(combine(taken));$('meaningSkipped').textContent=fmt(combine(skipped));
  $('meaningNet').textContent=signed(net);$('meaningNet').className=tone(net);
  $('meaningHorizon').textContent=`看到第 ${horizon} 轮`;
  $('meaningBack').disabled=horizon===1;$('meaningNext').disabled=horizon===12;
  $('meaningJump').textContent=horizon!==1?'只看首轮':flip?`第 ${flip} 轮反转`:'看完 12 轮';
  $('meaningScene').setAttribute('aria-valuenow',horizon);
  $('meaningScene').setAttribute('aria-valuetext',`看到第 ${horizon} 轮，采纳均分 ${fmt(combine(taken))}，跳过均分 ${fmt(combine(skipped))}，净得失 ${signed(net)}`);
  $('meaningTurn').textContent=`第 ${log.length+1} 次决定`;
  $('meaningSource').textContent=source;
  for(const b of $('meaningActors').children){
   const i=+b.dataset.actor;
   b.textContent=actorName(i);b.setAttribute('aria-pressed',i===actor)
  }
  $('meaningProposal').textContent=opening.trial.accepted?
    `${who[actor]}提议${change}。另一条未来只跳过这一次改写。`:
    `${who[actor]}${change}。没有改写，两条未来将会重合。`;
  const share=Math.round(weight*100);
  $('meaningWeight').value=share;
  $('meaningShare').textContent=`甲 ${100-share}%　乙 ${share}%`;
  for(const b of $('meaningPresets').children)b.setAttribute('aria-pressed',+b.dataset.weight===share);
  $('meaningTable').tBodies[0].innerHTML=who.map((_,i)=>`<tr>
   <th scope="row">${actorName(i)}</th><td>${fmt(taken[i])}</td><td>${fmt(skipped[i])}</td>
   <td class="${tone(delta[i])}">${signed(delta[i])}</td></tr>`).join('');
  $('meaningNote').textContent=`前 ${horizon} 轮均分 · 采纳减去跳过`;
  $('meaningFinding').className=tone(net);
  $('meaningFinding').textContent=`${net>0?'值得采纳':net<0?'建议跳过':'得失相抵'}　${signed(net)} 分`;
  const last=sim.rounds[horizon-1];
  let reason;
  if(!opening.trial.accepted)reason='08 的改写条件未满足。两条未来从同一条法则出发，每轮的得分都一样。';
  else if(last.taken.goal!==last.skipped.goal)reason=`第 ${horizon} 轮，${who[last.speaker]}的愿望也分岔了。首轮采纳，${who[last.speaker]}现在想${goals[last.taken.goal]}。首轮跳过，${who[last.speaker]}现在想${goals[last.skipped.goal]}。`;
  else if(flip&&horizon===1)reason=`眼下${verdict(net)}更好。看到第 ${flip} 轮，判断就会反转。继续往后看，双方的愿望也可能改变。`;
  else if(flip&&net*means[0].net<0&&delta[0]*delta[1]<0)reason=`首轮${verdict(means[0].net)}更好。算到第 ${horizon} 轮，${who[delta[0]<0?0:1]}的加权损失${net<0?'超过':'低于'}${who[delta[0]>0?0:1]}的加权收益。`;
  else if(!net)reason='按当前权重，两条未来得分相同。双方各自的经历仍可能不同。平分时沿用原法则。';
  else if(delta[0]*delta[1]<0)reason=`${who[delta[0]>0?0:1]}受益，${who[delta[0]<0?0:1]}受损。试着改变双方的权重，看看决定会不会改变。`;
  else reason=`按双方最初的目标衡量，${delta.every(v=>v>=0)?'采纳':'跳过'}这次改写，双方都不会吃亏。`;
  $('meaningReason').textContent=reason;
  $('meaningUndo').disabled=!log.length;
  $('meaningCommit').textContent=(net>0?'采纳':'跳过')+'并继续';
  draw()
 }
 function weigh(share){
  weight=share/100;means=sim.rounds.map((_,i)=>M.value(sim.rounds,i+1,weight));render()
 }
 function forecast(){
  sim=M.simulate({seed,states,config,actor});weigh(Math.round(weight*100))
 }
 function begin(index,load=false){
  const [,,speaker,h,w,cost]=stories[index];
  const input=will.snapshot(load);
  seed=input.seed;states=input.states;config=input.config;
  if(cost!==undefined)seed.cost=cost;
  source=load?`09 意志 · 第 ${input.round} 轮`:cost?'门槛 100 分':'日蚀的甲 · 余响的乙';
  actor=speaker;horizon=h;weight=w/100;log.length=0;forecast()
 }
 function seek(i){
  if(i!==horizon&&i>=1&&i<=12){horizon=i;render()}
 }
 $('meaningReset').onclick=()=>begin(0);
 $('meaningLoad').onclick=()=>begin(0,true);
 $('meaningActors').onclick=e=>{if(e.target.dataset.actor!==undefined){actor=+e.target.dataset.actor;forecast()}};
 $('meaningWeight').oninput=e=>weigh(+e.target.value);
 $('meaningPresets').onclick=e=>{if(e.target.dataset.weight!==undefined)weigh(+e.target.dataset.weight)};
 $('meaningNext').onclick=()=>seek(horizon+1);
 $('meaningBack').onclick=()=>seek(horizon-1);
 $('meaningJump').onclick=()=>seek(target());
 $('meaningCommit').onclick=()=>{
  log.push({actor,horizon,weight,states,net:scores().net});
  ({states,actor}=M.advance(sim,horizon,weight));forecast()
 };
 $('meaningUndo').onclick=()=>{
  if(!log.length)return;
  ({states,actor,horizon,weight}=log.pop());forecast()
 };
 function zoom(){
  const full=document.body.classList.toggle('meaningFull');
  $('meaningZoom').setAttribute('aria-label',full?'退出放大':'放大两条未来');
  $('meaningZoom').innerHTML=icon(full?'shrink':'expand')
 }
 $('meaningZoom').onclick=zoom;
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('dialog').open&&document.body.classList.contains('meaningFull'))zoom()
 });
 $('meaningCases').onclick=()=>{
  open('意义 · 思想实验','star','<div class="qStories" id="meaningStories">'+stories.map(([name,desc],i)=>`<button data-case="${i}"><b>0${i+1}</b><span>${name}<small>${desc}</small></span>${icon('right')}</button>`).join('')+'</div><p class="fine">选择场景会重新开始本页实验，保留 09 的进度。</p>');
  $('meaningStories').onclick=e=>{const b=e.target.closest('button');if(b){close();begin(+b.dataset.case)}}
 };

 $('meaningDetails').onclick=()=>{
  const short={light:'亮度',quiet:'安静',self:'辨认'};
  const cell=r=>`<td>${short[r.goal]}<small>${laws.fullName(r.mask)}</small></td>`;
  const rows=sim.rounds.map((r,i)=>`<tr ${i+1===horizon?'aria-current="true"':''}>
    <th scope="row"><button data-horizon="${i+1}">${i+1} · ${who[r.speaker]}</button></th>${cell(r.taken)}${cell(r.skipped)}
    <td class="${tone(means[i].net)}">${signed(means[i].net)}</td></tr>`).join('');
  const decisions=log.map((item,i)=>`第 ${i+1} 次　${who[item.actor]}　${item.net>0?'采纳':'跳过'}　${signed(item.net)} 分　看 ${item.horizon} 轮`).join('<br>');
  open('两条未来 · 逐轮对照','chart',`<p>每行显示当轮决策者追求的目标和生效的法则。最后一列按双方开局目标计算，取从首轮到该轮的加权平均差。点轮数可回到图中。</p>
    <table id="meaningHistory"><thead><tr><th>轮 · 谁</th><th>首轮采纳</th><th>首轮跳过</th><th>平均差</th></tr></thead><tbody>${rows}</tbody></table>
    ${decisions?'<h3>你已执行的决定</h3><p>'+decisions+'</p>':''}`,630);
  $('meaningHistory').onclick=e=>{const b=e.target.closest('button');if(b){close();seek(+b.dataset.horizon)}}
 };
 $('meaningProof').onclick=()=>{
  const {taken,skipped,delta,net}=scores(),share=Math.round(100*weight);
  const detail=who.map((_,i)=>`<h3>${actorName(i)}</h3><p>采纳后前 ${horizon} 轮的均分为 ${fmt(taken[i])}，跳过后为 ${fmt(skipped[i])}，相差 ${signed(delta[i])} 分。</p>`).join('');
  const r=sim.rounds[0];
  open('一次改写的净得失','meaning',`<p>两条未来共享一张关系网。第一轮由${who[actor]}决定，之后轮流改写。</p>
   <div class="dMath">采纳　${laws.fullName(r.taken.mask)}<br>跳过　${laws.fullName(r.skipped.mask)}</div>
   ${detail}<h3>按双方权重合并</h3>
   <div class="dMath">${100-share}% × (${signed(delta[0])}) + ${share}% × (${signed(delta[1])}) ≈ ${signed(net)} 分</div>
   <p>亮度奖励尽早收到强光。辨认只看随发射相位翻转的分量。安静还会扣除回声的影响。沿用 08 的计分规则，各轮等权。页面保留两位小数，计算使用原值。</p>
   <p class="fine">权重由你指定。正分采纳，负分跳过，平分时保留原法则。小于 10⁻¹² 分的差异视为零。</p>`,550)
 };
 $('meaningTeam').onclick=()=>{
  const {delta}=scores(),flip=reversal(),disagree=sim.rounds.findIndex(r=>r.taken.goal!==r.skipped.goal);
  const rows=[
   ['相同的起点','只阻止第一次改写，连线、记忆和轮流决策的顺序都保持一致。后来的不同可以追溯到这次干预。'],
   ['对照实验','试试「无法改写的宇宙」。若第一轮根本无法改写，此后两条未来还会分开吗？'],
   ['权重',`甲的得失是 ${signed(delta[0])} 分，乙是 ${signed(delta[1])} 分。给谁更高的权重，是价值判断，不能从这些读数直接推导。`],
   ['观察期限',flip?`在同一组权重下，看到第 ${flip} 轮就会得到与首轮相反的判断。`:'在这十二轮里，还没有出现与首轮正负相反的判断。'],
   ['最初的愿望',disagree>=0?`第 ${disagree+1} 轮，两条未来里同一个决策者想要的东西不同了。此刻还应该用最初的愿望衡量它吗？`:'如果两条路最终得到相同的分数，走过的过程本身有价值吗？']
  ];
  open('五位研究者 · 意义','group',rows.map(([title,text],i)=>`<div class="iReview" style="--tone:${palette[i]}">${badge(i)}<div><b>${names[i]} · ${title}</b><p>${text}</p></div></div>`).join(''),535)
 };
 function help(){
  open('意义维度 · 如果当时没有改写','meaning',`<div class="noticebox">用默认设置，点「第 4 轮反转」。再点「只看甲」和「只看乙」。同一个决定，对谁值得，又能值得多久？</div>
   <h3>一念分出两条未来</h3>
   <p>甲和乙各自按 09 的记忆选定目标。选谁先决定，就从谁的法则出发。紫色实线采纳这次改写，青色虚线只跳过这一次。此后双方共用各自分支的法则，在相同环境中更新记忆，轮流按 08、09 的规则决定是否改写。</p>
   <h3>看到第几轮？</h3>
   <p>点按或拖动图表，也可选中图表后用左右方向键。每个点表示从第一轮到该轮的加权均分。读数越高，双方开局时的目标实现得越好。切换决策者会重算两条未来，改变评价权重与观察期限只影响判断。</p>
   <h3>让判断影响下一次决定</h3>
   <p>点「采纳并继续」或「跳过并继续」，只执行第一轮。净得失为正时采纳，否则沿用原法则。双方保留自己的新记忆，下一次默认由另一方决定，重新选择目标，重新展望十二轮。点「撤销上次决定」可退回。</p>
   <p>「读入 09 意志」会复制该页当前轮开始时双方的状态和设置。未打开过 09 时使用默认首轮。读入、恢复初始或切换思想实验会重置本页决定记录，09 保持原样。导出包含本次预测和此前已执行的决定。</p>
   <p class="fine">这是一种虚构的衡量方式。目标、权重和观察期限都是假设，分数只对这组假设有效。</p>`,570)
 }
 function save(){
  const rows=[['第几次决定','执行情况','看几轮','甲权重','乙权重','甲起始状态','乙起始状态','甲初始目标','乙初始目标','预测轮','决策者','采纳目标','采纳法则','采纳甲分','采纳乙分','跳过目标','跳过法则','跳过甲分','跳过乙分','截至该轮甲平均差','截至该轮乙平均差','截至该轮加权平均差','记忆保留','坚持','环境','传播保留率','门槛','连线']];
  const edges=JSON.stringify(seed.edges);
  [...log,{states,actor,horizon,weight}].forEach((entry,index)=>{
   const current=index===log.length;
   const forecast=current?sim:M.simulate({seed,config,states:entry.states,actor:entry.actor});
   const meta=[index+1,current?'未执行':entry.net>0?'采纳':'跳过',entry.horizon,1-entry.weight,entry.weight,
    ...entry.states.map(s=>JSON.stringify(s)),...forecast.opening.map(r=>goals[r.state.goal])];
   forecast.rounds.forEach(({speaker,taken,skipped},i)=>{
    const {delta,net}=M.value(forecast.rounds,i+1,entry.weight);
    rows.push([...meta,i+1,who[speaker],goals[taken.goal],laws.fullName(taken.mask),...taken.scores,
     goals[skipped.goal],laws.fullName(skipped.mask),...skipped.scores,...delta,net,config.retention,config.inertia,config.experience,seed.gain,seed.cost,edges])
   })
  });
  downloadCSV('Genesis-Meaning.csv',rows)
 }
 function activate(on){
  active=on;$('meaningLab').hidden=!on;
  if(!on){if(document.body.classList.contains('meaningFull'))zoom();return}
  if(!sim)begin(0);else draw()
 }
 new ResizeObserver(draw).observe($('meaningScene'));
 // Copy the first law recommended by the current forecast, without committing it.
 function proposal(){
  if(!sim)begin(0);
  const take=scores().net>0;
  return {edges:seed.edges.map(edge=>edge.slice()),gain:seed.gain,
   mask:sim.rounds[0][take?'taken':'skipped'].mask,take,turn:log.length+1}
 }
 return {activate,help,save,proposal}
};
