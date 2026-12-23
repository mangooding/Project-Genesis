(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const {width:W,height:H,limit}=GenesisModel,{find,experiment,span,delay,occupied}=GenesisCopy;
 const labels=['原场','提前移除','等量调暗','事后移除'];
 const pct=n=>(100*n).toFixed(1)+'%';
 function bounds(row,wrap){
  const anchor=row.ref.cells[0],x=anchor%W,y=Math.floor(anchor/W);
  const diff=(a,n)=>wrap?(a+1.5*n)%n-n/2:a;
  let l=0,r=0,b=0,u=0;
  const e=row.event;
  for(const node of [...e.parents,...e.left,...e.right]){
   if(node.t<row.ref.t||node.t>row.until)continue;
   for(const i of node.cells){
    const a=diff(i%W-x,W),v=diff(Math.floor(i/W)-y,H);
    l=Math.min(a,l);r=Math.max(a,r);u=Math.min(v,u);b=Math.max(v,b)
   }
  }
  const size=Math.min(H,Math.max(26,r-l+10,b-u+10));
  const edge=(center,n)=>wrap?center:Math.max(0,Math.min(n-size,center));
  return {w:size,h:size,x:edge(x+Math.round((l+r+1-size)/2),W),y:edge(y+Math.round((u+b+1-size)/2),H)}
 }
 globalThis.installCopyPanel=function({analysis,world,config,microscope,downloadCSV,demo,visit,replay,icon}){
  const {events}=analysis,{frames,wrap}=world,rows=find(events,frames,wrap);
  const root=$('gpPanel');
  let row,context,result,t,mode=0,first,end,timer,job,paintA,paintB;
  root.innerHTML=
   '<div id="gpMenu"><select id="gpWorld" aria-label="选择复制实验世界"><option value="own">当前世界</option><option value="repeat">再分裂样本 · 32 / 67‰</option><option value="branch">分枝样本 · 36 / 65‰</option></select>'+
    '<span>'+events.length+' 次分裂中有 <b>'+rows.length+'</b> 个候选</span>'+
    '<select id="gpPick" aria-label="选择候选事件">'+rows.map((r,i)=>'<option value="'+i+'">事件 '+(r.id+1)+'　·　第 '+r.ref.t+' 至 '+r.end+' 拍</option>').join('')+'</select></div>'+
   '<div id="gpEmpty" hidden><h3>未找到两支同时符合条件的事件</h3><p>追踪到第 '+limit+' 拍，没有同时满足轮廓、大小、亮度和位置要求的分裂。可以切换样本，或回到创世调整法则。</p><button id="gpTry">查看再分裂样本 '+icon('right')+'</button></div>'+
   '<div id="gpGrid"><div id="gpLeft">'+
    '<div id="gpModes" class="segments" role="group" aria-label="查看干预对照">'+labels.map((l,i)=>'<button data-mode="'+i+'">'+l+'</button>').join('')+'</div>'+
    '<div id="gpImages">'+['A','B'].map(k=>'<figure><figcaption id="gpCap'+k+'"></figcaption><canvas id="gpCanvas'+k+'"></canvas></figure>').join('')+'</div>'+
    '<div id="gpPlayer"><button id="gpPlay"></button><output for="gpTime" id="gpBeat"></output><input id="gpTime" type="range" aria-label="复制检验拍号"><button class="smallbtn" id="gpRestart">从头回看</button></div>'+
    '<div id="gpSteps"></div><p class="fine" id="gpLegend"></p>'+
   '</div><div id="gpRight">'+
    '<div id="gpShape"></div><div id="gpTests" aria-live="polite"></div>'+
    '<div id="gpConclusion"></div><div id="gpActions"><button id="gpDescendant" class="smallbtn"></button><button id="gpSave" class="smallbtn">导出检验 CSV</button></div>'+
   '</div></div>'+
   '<p id="gpContext" class="fine"></p>'+
   '<details id="gpMethod"><summary>怎样排除巧合、残影和普通分裂？</summary>'+
    '<p>只观察十道生成的光场。没有预设个体、写入模板或把光从一处拷到另一处。先按「追踪分裂」的标准筛选，再沿每条链向前寻找原团。</p>'+
    '<p>原团参考拍至少早于分裂 4 拍。参考拍及前两拍的亮区轮廓须稳定。对齐时只允许平移，分数为两倍最大重叠格数除以两团总格数，完全一致为 100%。原团前两拍各须达到 85%。所有比较还要求面积相差不超过 25%，平均亮度相差不超过 15%。</p>'+
    '<p>从分裂后第 2 拍开始，寻找最早的连续 3 拍，两支每拍与同一原团的轮廓分数均须达到 80%。原位一支每拍须覆盖原团至少一半的格子。新位置一支每拍至少 90% 的格子在参考拍未亮。每次分裂只取首个合格窗口，同窗取最早合格参考拍。</p>'+
    '<p>提前移除在参考拍擦去原团的光，检查连续 3 拍中新位置每拍仍亮的格子是否都不超过 10%。等量调暗在同一拍从远处扣除等量的光，避开两地左右 24 列及同列的远端交换点。事后移除在两支达标的末拍擦去原位一支，继续观察 5 拍。暗质保持不变，擦去的光在守恒开启时计入储池，关闭时计入离场。</p>'+
    '<p>等量和事后对照中，新位置须保持独立连通、持续周转，满足 80% 轮廓、面积和亮度门槛，与原场达标末拍的新支以及上一拍各自重叠过半。没有足够光量或拍数时记为待定。背景比较只统计达标末拍其他活跃亮区的形态、大小和亮度。</p>'+
    '<p>这是网格图案的检验。相似分支可能是同一套规则偏好的形状。去掉一处的光也会改变全场反馈。要确认持续自我复制，还需在未经干预的原场中，沿新支再次找到候选并重新检验。</p></details>';
  $('gpWorld').value=demo==='repeat'?'repeat':demo?'branch':'own';
  $('gpWorld').onchange=e=>visit(2,e.target.value==='repeat'?'repeat':e.target.value==='branch');
  $('gpTry').onclick=()=>visit(2,'repeat');
  if(!rows.length){
   $('gpEmpty').hidden=false;
   for(const id of ['gpPick','gpGrid','gpContext'])$(id).hidden=true;
   return {pause(){},dispose(){}}
  }
  const modes=Array.from($('gpModes').children);
  function pause(){
   clearTimeout(timer);timer=0;if(!root.isConnected)return;
   $('gpPlay').innerHTML=icon('play');$('gpPlay').setAttribute('aria-label','播放推演')
  }
  function dispose(){pause();cancelAnimationFrame(job)}
  function play(from){
   pause();t=from;draw();
   $('gpPlay').innerHTML=icon('pause');$('gpPlay').setAttribute('aria-label','暂停回放');
   function tick(){
    if(!root.isConnected||root.hidden||document.hidden||t===end){pause();return}
    t++;draw();
    if(t<end)timer=setTimeout(tick,220);else pause()
   }
   timer=setTimeout(tick,220)
  }
  function draw(){
   const e=row.event,n=t-e.t;
   const seen=n<0?[e.parents.at(n)]:[e.left[n],e.right[n]].filter(Boolean);
   const zone=row.copy[Math.max(0,Math.min(span-1,t-row.end+span-1))];
   const left=mode?t:row.ref.t;
   const ref=mode?seen:[row.ref];
   paintA(frames[left],ref,false);
   const other=mode&&result.runs[['','early','sham','late'][mode]][t];
   paintB(other||frames[t],mode?[zone]:seen,!!mode);
   for(const [k,text] of [['A',(mode?'原场':'原团')+' · 第 '+left+' 拍'],['B',labels[mode]+' · 第 '+t+' 拍']]){
    $('gpCap'+k).textContent=text;$('gpCanvas'+k).setAttribute('aria-label',text)
   }
   $('gpBeat').value='第 '+t+' 拍';$('gpTime').value=t;
   for(const b of $('gpSteps').children)b.setAttribute('aria-pressed',t===+b.dataset.t);
   if(!mode){
    $('gpLegend').textContent='两图同一位置、同一尺度。实线沿原场亮区边缘绘制。'
   }else{
    const amount=mode===3?'移除原位一支后第 '+(t-row.end)+' 拍':(mode===1?'原处擦去':'远处扣除')+' '+result.removed.toFixed(2)+' 份光';
    $('gpLegend').textContent=amount+'。虚线标记新支位置，当前有 '+occupied(other,zone)+' / '+zone.area+' 格仍亮。'
   }
  }
  function switchMode(i){
   pause();mode=i;
   modes.forEach((b,j)=>{b.classList.toggle('on',j===i);b.setAttribute('aria-pressed',j===i)});
   first=mode===3?row.end:row.ref.t;end=mode===3?row.until:row.end;
   $('gpTime').min=first;$('gpTime').max=end;
   $('gpPlay').disabled=$('gpRestart').disabled=end===first;
   const points=mode===3?[[first,'擦去'],[end,'复核']]:[[first,'原团'],[row.event.t,'分开'],[row.end-span+1,'比对'],[row.end,'达标']];
   $('gpSteps').innerHTML=points.map(([at,label])=>'<button data-t="'+at+'">'+label+' · '+at+'</button>').join('');
   for(const b of $('gpTests').querySelectorAll('button'))b.setAttribute('aria-pressed',+b.dataset.mode===mode);
   t=end;draw()
  }
  function report(){
   const {earlyGone,control,independent,missing}=result;
   const checks=[
    [earlyGone,'提前移除','新位置亮格 '+missing.join('、')],
    [control,'等量调暗',control===null?'远处光量不足':'连续 '+result.shamTrace.filter(d=>d.ok).length+' / '+span+' 拍符合'],
    [independent,'事后移除',independent===null?'只剩 '+(row.until-row.end)+' 拍':'保留 '+result.lateTrace.slice(1).filter(d=>d.ok).length+' / '+delay+' 拍']
   ];
   const state=result.passed?'三项对照均通过':checks.some(c=>c[0]===false)?'部分对照未通过':'观察不足，暂不判定';
   $('gpTests').innerHTML='<strong>'+state+'</strong>'+checks.map(([ok,title,detail],j)=>
    '<button data-mode="'+(j+1)+'"><b>'+title+'</b><span>'+detail+'</span><em data-result="'+ok+'">'+(ok===null?'待定':ok?'通过':'未过')+'</em></button>').join('');
   modes.forEach((b,i)=>b.disabled=i===2&&control===null);
   $('gpTests').querySelector('[data-mode="2"]').disabled=control===null;
   $('gpSave').disabled=false;
   const {next,repeat}=context;
   const later=next?'原场新支在第 '+next.t+' 拍再分裂，'+(repeat?'又出现一组候选，尚需单独检验。':'两支未再次满足全部形态和位置条件。'):'原场追踪到第 '+limit+' 拍，未观察到新支再次独立分裂。';
   $('gpConclusion').textContent=later;
   $('gpDescendant').hidden=!next;
   if(next)$('gpDescendant').innerHTML='追踪第 '+next.t+' 拍'+icon('right')
  }
  function choose(index){
   dispose();row=rows[index];result=null;context=GenesisCopy.context(row,analysis,frames,wrap);
   const box=bounds(row,wrap);
   paintA=microscope($('gpCanvasA'),box,wrap);paintB=microscope($('gpCanvasB'),box,wrap);
   const home=row.home.at(-1),copy=row.copy.at(-1),score=row.copyFit.at(-1);
   $('gpShape').innerHTML='<h3>第 '+row.end+' 拍 · 对比原团 '+row.ref.area+' 格</h3>'+
    '<div>原位　'+home.area+' 格 <b>'+pct(row.homeFit.at(-1).score)+'</b></div>'+
    '<div>新位置　'+copy.area+' 格 <b>'+pct(score.score)+'</b></div>'+
    '<p>平移原团后有 '+score.common+' 格与新支重合。新支所在的 '+copy.area+' 格中，原先有 '+occupied(frames[row.ref.t],copy)+' 格亮着。</p>';
   $('gpContext').textContent='同拍其他 '+context.others+' 个活跃亮区中，有 '+context.similar+' 个也符合轮廓、大小和亮度要求。形态相似可能来自共同规则，单次通过不能证明持续自我复制。';
   $('gpTests').innerHTML='<span role="status">正在用同一种子推演三组对照…</span>';
   $('gpConclusion').textContent='';$('gpDescendant').hidden=true;
   $('gpSave').disabled=true;modes.forEach((b,i)=>b.disabled=i!==0);
   switchMode(0);
   const engine=experiment(config,row);
   function step(){
    if(!root.isConnected)return;
    result=engine.advance();
    if(result)report();else job=requestAnimationFrame(step)
   }
   job=requestAnimationFrame(step)
  }
  function save(){
   const off=Dao.order.filter(k=>!config[k]).map(k=>Dao.models[k].title).join('、');
   const csv=[['种子','回流‰','额外耗散‰','关闭法则','事件','参考拍','分裂拍','达标拍','拍','原团格数','原位格数','原位轮廓分','新支格数','新支轮廓分','原先亮格','平移x','平移y','提前移除后亮格','等量对照符合','事后移除符合','三项均通过','新支再分裂拍','再次出现候选']];
   const bool=v=>v==null?'':+v;
   for(let n=row.end-span+1;n<=row.until;n++){
    const j=n-row.end+span-1,fit=row.copyFit[j],u=row.copy[j];
    csv.push([config.seed,config.feed,config.fade,off,row.id+1,row.ref.t,row.event.t,row.end,n,row.ref.area,
     row.home[j]?.area,row.homeFit[j]?.score,u?.area,fit?.score,u?occupied(frames[row.ref.t],u):'',fit?.dx,fit?.dy,
     result.missing[j],bool(result.shamTrace[j]?.ok),bool(result.lateTrace[n-row.end]?.ok),
     bool(result.control===null||result.independent===null?null:result.passed),context.next?.t,context.next?+!!context.repeat:''])
   }
   downloadCSV('Genesis-Copy-'+config.seed+'-'+config.feed+'-'+config.fade+'-'+(row.id+1)+'.csv',csv)
  }
  $('gpPick').onchange=e=>choose(+e.target.value);
  $('gpTime').oninput=e=>{pause();t=+e.target.value;draw()};
  $('gpPlay').onclick=()=>timer?pause():play(t===end?first:t);
  $('gpRestart').onclick=()=>play(first);
  $('gpSteps').onclick=e=>{if(e.target.dataset.t){pause();t=+e.target.dataset.t;draw()}};
  $('gpTests').onclick=$('gpModes').onclick=e=>{
   const button=e.target.closest('[data-mode]');
   if(button&&!button.disabled)switchMode(+button.dataset.mode)
  };
  $('gpDescendant').onclick=()=>replay(context.next);
  $('gpSave').onclick=save;
  choose(0);
  return {pause,dispose}
 }
})();
