'use strict';
globalThis.GenesisParallel = function({lab,open,icon,fmt,eq,kindName,kindChoices,baseSeed,downloadCSV,names,palette,pct}){
 const $=id=>document.getElementById(id),modal=$('dialog');
 const maxFork=Math.min(lab.t,197),initial=Math.min(maxFork,176);
 function baseline(t){
  return lab.changes.filter(z=>z.t<=t).at(-1)?.after||lab.changes[0]?.before||lab.law;
 }
 const opposite=a=>lab.discovery?(a.kind==='exp'?'soft':'exp'):'power';
 const start=baseline(initial);
 let type=opposite(start),selected=4,iterations=20,token=0,last=null;
 const choices=lab.discovery?kindChoices('pairKinds',type):'';
 const slider=(id,name,min,max,step,value)=>`<label class="pSlide"><span>${name}</span><input type="range" id="${id}" aria-label="${name}" min="${min}" max="${max}" step="${step}" value="${value}"><output id="${id}Out"></output></label>`;
 const card=(side,title,color)=>`<div class="universeCard" style="--arm:${color}"><div class="galaxy" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div><b>${side}　${title}</b><div class="cardLaw" id="law${side}"></div><div class="muteline" id="meta${side}"></div></div></div>`;
 open('平行宇宙','branch',`<div class="pairTop">${card('A','保留原定律','#81beff')}${card('B','改写定律','#ffc679')}</div>
 <div class="pairGrid">
  <aside>
   <div class="blocktitle"><b>实验设置</b><button id="same" class="tinyLink">让 B 与 A 相同</button></div>
   ${slider('forkAt','分叉轮次',0,maxFork,1,initial)}
   ${slider('pSpan','后续轮数',3,Math.min(60,200-initial),1,24)}
   <div class="divider"></div>
   <div class="muteline">仅修改宇宙 B</div>${choices}
   ${slider('pn','指数 n',1,3.5,.05,lab.discovery?start.n:(start.n===3?2:3))}
   ${slider('pg','系数 G',.5,2,.05,start.g)}
   ${slider('ps','噪声 σ',0,.15,.005,start.noise)}
   <div class="divider"></div>
   <div class="spread"><span>配对数量</span><div class="segments" id="counts">${[1,20,100].map(v=>`<button data-count="${v}" class="${v===iterations?'on':''}" aria-pressed="${v===iterations}">${v} 对</button>`).join('')}</div></div>
   <button class="gold wide" id="launch"></button>
   <div class="muteline" id="seedRange"></div>
  </aside>
  <section class="pOutput">
   <div class="blocktitle"><b>配对结果</b><button class="tinyLink" id="exportPairs">${icon('save')}导出明细</button></div>
   <div id="pResults" aria-live="polite"></div>
  </section>
 </div>
 <details class="metricInfo"><summary>如何读取结果？</summary>
 <p>每对宇宙从同一种子起步，在分叉点前重放同一段干预史。分叉之后 A 保留当时的定律，B 采用新设定，两边独立继续。历史中晚于分叉点的干预不重放。实验不消耗主宇宙预算。若需要更长的可用预算，可把分叉点往前移。</p>
 <p>确认率为窗口内连续三轮达标的样本比例。每轮必须实际测量，认对公式、n 的绝对误差 ≤ 0.08，且 G 的相对误差 ≤ 6%。确认用时为成功样本的中位轮数，未确认显示横线。花费取整个窗口的平均值，包括未达标样本。</p>
 <p>误差取半径 0.5、1、2 处最大加速度相对误差的样本均值。第 0 轮用分叉前的估计分别对照两边真值。两边初始随机序列相同，策略改变采样次数后，噪声序列的消耗进度可能分化。</p></details>`,1060);
 modal.classList.add('parallel');
 function read(){
  return {discovery:lab.discovery,changes:lab.changes,fork:+$('forkAt').value,horizon:+$('pSpan').value,intervention:{kind:type,n:+$('pn').value,g:+$('pg').value,noise:+$('ps').value}};
 }
 const pretty=v=>v>=1000?v.toExponential(1)+'%':v.toFixed(1)+'%';
 function update(){
  token++;last=null;
  $('pSpan').max=Math.min(60,200-(+$('forkAt').value));
  const d=read(),a=baseline(d.fork),b=d.intervention;
  for(const [el,law] of [['A',a],['B',b]]){
   $('law'+el).innerHTML=`a = ${eq(law,true)}`;
   $('meta'+el).textContent=kindName(law.kind)+'　噪声 '+pct(law.noise);
  }
  for(const id of ['forkAt','pSpan','pn','pg','ps'])$(''+id+'Out').textContent=id==='ps'?pct(+$('ps').value):id.length===2?fmt(+$(id).value):$(id).value;
  modal.querySelectorAll('[data-kind]').forEach(q=>q.setAttribute('aria-pressed',type===q.dataset.kind));
  $('launch').textContent=`运行 ${iterations} 对宇宙`;
  $('launch').disabled=false;
  $('exportPairs').disabled=true;
  $('seedRange').textContent=`种子 ${baseSeed}${iterations>1?' – '+(baseSeed+iterations-1):''} · 每对重放前 ${d.fork} 轮`;
  $('pResults').innerHTML=`<div class="waiting">${icon('branch')}<b>从第 ${d.fork} 轮分叉</b><span>两边沿用相同的观测史，各自再运行 ${d.horizon} 轮。</span></div>`;
 }
 function lines(){
  const {stats,horizon}=last,agent=stats[selected],a=agent.a.curve,b=agent.b.curve;
  const peak=Math.max(...a,...b,1),max=peak*1.05;
  const w=560,h=138,x=j=>51+(w-68)*j/horizon,y=v=>10+(1-v/max)*(h-39);
  const line=(series,color)=>`<polyline fill="none" stroke="${color}" stroke-linejoin="round" style="stroke-width:2" points="${series.map((v,k)=>x(k)+','+y(v)).join(' ')}"/><circle cx="${x(horizon)}" cy="${y(series[horizon])}" r="3" fill="${color}"/>`;
  const grid=[0,.5,1].map(z=>`<path d="M51 ${y(z*max)}H${w-17}" stroke="#314051" stroke-dasharray="3 5"/><text x="44" y="${y(z*max)+4}" text-anchor="end">${max*z>=10000?(max*z).toExponential(0):Math.round(max*z)}%</text>`).join('');
  const ticks=[...new Set([0,Math.round(horizon/4),Math.round(horizon/2),Math.round(3*horizon/4),horizon])];
  const sign=v=>{const rounded=+v.toFixed(1);return (rounded>0?'+':'')+rounded};
  $('pairPlot').innerHTML=`<div class="spread"><b style="color:${palette[selected]}">${names[selected]} · 加速度误差</b><span class="keyAB"><span class="blueA">A　${pretty(agent.a.error)}</span><span class="goldB">B　${pretty(agent.b.error)}</span></span></div><svg role="img" aria-label="后续 ${horizon} 轮误差曲线，末轮 A 为 ${pretty(agent.a.error)}，B 为 ${pretty(agent.b.error)}" viewBox="0 0 ${w} ${h}">${grid}${ticks.map(k=>`<text x="${x(k)}" y="130" text-anchor="middle">+${k}</text>`).join('')}${line(a,'#81beff')}${line(b,'#ffc679')}</svg>
  <div class="muteline delta">B − A　确认率 ${sign(agent.delta.rate*100)} 个百分点　·　平均花费 ${sign(agent.delta.paid)} 点</div>`;
  $('pResults').querySelectorAll('[data-row]').forEach(q=>q.setAttribute('aria-pressed',+q.dataset.row===selected));
  $('pResults').querySelectorAll('[data-pick]').forEach(q=>q.classList.toggle('chosen',+q.dataset.pick===selected));
 }
 const both=(a,b)=>`<span class="blueA">${a}</span><span class="goldB">${b}</span>`;
 function render(){
  const {runs,stats,horizon}=last;
  const hit=x=>x===null?'—':x;
  $('pResults').innerHTML=`<div class="resultMeta">每格按 <span class="blueA">A</span> / <span class="goldB">B</span> 排列 · ${runs.length} 对 × ${horizon} 轮 · 点击行查看曲线</div>
  <table class="pTable"><thead><tr><th>研究者</th><th>确认率</th><th>确认轮数</th><th>花费</th></tr></thead>
  <tbody>${stats.map(({a,b},i)=>`<tr data-pick="${i}"><td><button data-row="${i}" style="--tone:${palette[i]}">${names[i]}</button></td><td>${both(pct(a.rate),pct(b.rate))}</td><td>${both(hit(a.hit),hit(b.hit))}</td><td>${both(+fmt(a.paid,1),+fmt(b.paid,1))}</td></tr>`).join('')}</tbody></table>
  <div id="pairPlot"></div>`;
  $('pResults').querySelectorAll('[data-pick]').forEach(row=>row.onclick=()=>{selected=+row.dataset.pick;lines()});
  lines();
 }
 function startBatch(fromClick=false){
  const config=read(),id=++token,count=iterations,runs=[];
  $('launch').disabled=true;$('exportPairs').disabled=true;
  $('pResults').innerHTML='<div class="waiting"><b>正在重放观测与干预</b><progress id="progress" value="0" max="'+count+'"></progress></div>';
  function batch(){
   if(id!==token||!modal.open||!modal.classList.contains('parallel')||!$('progress'))return;
   try{
    const due=performance.now()+18;
    do {runs.push(GenesisPairs.run({...config,seed:baseSeed+runs.length}))}while(runs.length<count&&performance.now()<due);
    $('progress').value=runs.length;
    $('launch').textContent=`复验中 ${runs.length} / ${count}`;
    if(runs.length<count){requestAnimationFrame(batch);return}
    last={runs,stats:GenesisPairs.summarize(runs),horizon:runs[0].horizon,config};
    render();
    if(fromClick&&matchMedia('(max-width:765px)').matches)$('body').querySelector('.pOutput').scrollIntoView({block:'start',behavior:'instant'});
    $('exportPairs').disabled=false;
    $('launch').disabled=false;$('launch').textContent=`重新运行 ${count} 对`;
   }catch(e){
    $('launch').disabled=false;$('launch').textContent='重试';
    $('pResults').textContent='未能完成配对实验。'+e.message;
   }
  }
  requestAnimationFrame(batch);
 }
 function exportRows(){
  if(!last)return;
  const history=last.config.changes.filter(v=>v.t<=last.config.fork).map(z=>[z.t,z.after]);
  const rows=[['种子','模式','分叉轮','后续轮数','研究者','宇宙','定律','n','G','噪声','首次达标','连续确认','总花费','末轮误差(%)','分叉前干预','各轮误差(%)']];
  for(const r of last.runs)r.agents.forEach((s,i)=>{
   for(const arm of ['A','B']){
    const m=s[arm.toLowerCase()],law=r['law'+arm];
    rows.push([r.seed,lab.discovery?'公式探索':'参数反演',r.fork,r.horizon,names[i],arm,law.kind,law.n,law.g,law.noise,m.first,m.hit,m.paid,m.error,JSON.stringify(history),JSON.stringify(m.curve)]);
   }
  });
  downloadCSV(`Genesis-Pairs-T${last.config.fork}-${last.runs.length}.csv`,rows);
 }
 modal.addEventListener('close',()=>{token++},{once:true});
 $('same').onclick=()=>{const a=baseline(read().fork);type=a.kind;$('pn').value=a.n;$('pg').value=a.g;$('ps').value=a.noise;update()};
 $('body').querySelectorAll('input').forEach(x=>x.oninput=update);
 $('body').querySelectorAll('[data-kind]').forEach(x=>x.onclick=()=>{type=x.dataset.kind;update()});
 $('counts').onclick=e=>{if(!e.target.dataset.count)return;iterations=+e.target.dataset.count;for(const b of $('counts').children){b.classList.toggle('on',e.target===b);b.setAttribute('aria-pressed',e.target===b)}update()};
 $('launch').onclick=()=>startBatch(true);$('exportPairs').onclick=exportRows;
 update();startBatch();
};
