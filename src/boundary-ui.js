globalThis.installBoundary=function(options,labs){
 'use strict';
 const {icon,open,close,downloadCSV,names,palette,badge}=options;
 const {identity,will}=labs,$=id=>document.getElementById(id);
 const M=BoundaryModel,{layers,labels,fmt}=BoundaryView,who=['甲','乙'];
 const draw=BoundaryView.scene($('boundScene')),plot=BoundaryView.chart($('boundChart'),seek);
 const sliders=['boundSense','boundMemory','boundWill'];
 const cases=[
  ['没看见，却记住了','第 2 拍只有甲看到光，乙却有了记忆。跳到第 8 拍，区分残留的旧记忆和新试探。',[0,1,0],2,2,'memory'],
  ['从未相通的同步','边界完全关闭，共同背景光让两边的读数同步。只刺激一方，另一方还会跟着动吗？',[0,0,0],12,1,'sense',true],
  ['借来的念头','只让意志相通。乙没有看到光，也没有记住光，却有了行动的倾向。',[0,0,1],12,2,'will'],
  ['同感，反向选择','甲追求亮度，乙想要安静。同一份感知和记忆会让两者想做同一件事吗？试着把意志共享拉满。',[1,1,0],12,2,'will',false,'quiet'],
  ['两个世界，一个当下','共享全部三层，直到第 7 拍。用第二次试探，看看完全重合的读数能否再次分开。',[1,1,1],7,2,'sense'],
  ['半开的边界','三层都开放一半。逐层比较乙的读数，追踪同一次试探如何在不同环节传递。',[.5,.5,.5],12,2,'memory']
 ];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const impact=row=>layers.some(key=>row[key]!==0);
 const aim=goal=>will.namesOf[goal]||'无目标';
 let config,result,effects,t,layer,source,active=false,running=false,frame,started,test;
 function playLabel(){
  $('boundPlay').innerHTML=icon(running?'pause':'play');
  $('boundPlay').setAttribute('aria-label',running?'暂停实验':t===12?'从头播放':'播放实验')
 }
 function stop(){
  running=false;cancelAnimationFrame(frame);playLabel()
 }
 function redraw(){
  if(!active||!result)return;
  draw(config,result.both[t],t);plot(effects,layer,t)
 }
 function tick(now){
  if(!active||!running)return;
  if(document.hidden||$('dialog').open){stop();redraw();return}
  if(now-started>=1000){
   started=now;t++;
   if(t===12)stop();
   render()
  }else if(!reduced.matches)draw(config,result.both[t],t,now/1000);
  if(running)frame=requestAnimationFrame(tick)
 }
 function seek(n){
  stop();t=Math.min(12,Math.max(0,n));render()
 }
 function report(){
  const {actor,common,share,cut}=config;
  const a=who[actor],b=who[1-actor],first=effects.early[2],late=effects.late[8];
  const [x,y]=result.both[t],same=layers.every(key=>x[key]===y[key]);
  let title,reason;
  if(t<2){
   title=t===1&&common?'两边都看到了背景光':'第一次试探之前';
   reason=t===1&&common?'甲乙同时收到 +0.5。相同的输入也能带来相同的读数。下一拍只给'+a+'一束光。':`第 2 拍给${a}正向刺激，第 8 拍再给反向刺激。观察${b}和对照组之间的差别。`
  }else if(t>=8&&!impact(late)&&effects.early[t].memory!==0){
   title='旧记忆还在，新刺激没传过来';
   reason=`第 ${t} 拍，第一次试探对${b}的记忆仍有 ${fmt(effects.early[t].memory,4)} 的影响。去掉第二次试探，${b}的三项读数都不变。`
  }else if(!impact(first)&&!impact(late)&&!impact(effects.early[t])){
   title='没有测到跨界影响';
   reason=`只刺激${a}时，${b}的读数与无试探的对照相同。`+(common?'两边都受共同背景光影响。':cut<2?'第一次试探前，边界已经关闭。':'可以单独开放记忆，再看差别。')
  }else if(t>=8){
   title=impact(late)?'第二次试探也传了过来':'第二次试探没有传过来';
   const affected=layers.map((key,i)=>late[key]?`${labels[i]} ${fmt(late[key])}`:'').filter(Boolean);
   reason=affected.length?`只去掉第二次试探作比较。第 8 拍，${b}的变化为${affected.join('、')}。`:`保留第一次试探，去掉第二次，${b}在第 8 拍的三项读数都相同。`
  }else if(same&&share.every(v=>v===1)&&t<=cut){
   title='三层读数完全重合';
   reason=`${b}也收到了${a}的试探。把共享截止时间放在第 8 拍之前，再给${a}一次刺激，看两边还会不会同步。`
  }else if(x.sense===y.sense&&x.memory===y.memory&&x.will*y.will<0){
   title='感受相同，意志相反';
   reason=`甲想${aim(config.initial[0].goal)}，乙想${aim(config.initial[1].goal)}。共同的记忆产生了方向相反的行动倾向。`
  }else if(!first.sense&&first.memory){
   title=`${b}没有看见，却记住了`;
   reason=`第 2 拍，光只照到${a}。${b}的感知没有变化，记忆却增加了 ${fmt(first.memory)}。`+(first.will?`${b}的意志也随之改变。`:'')
  }else if(!first.sense&&!first.memory&&first.will){
   title='只有意志越过了边界';
   reason=`第 2 拍，${b}的感知和记忆都没有改变，行动倾向却改变了 ${fmt(first.will)}。`
  }else{
   title='一次试探，三层变化';
   reason=`与没有试探时相比，第 2 拍${b}的感知、记忆与意志分别变化了 ${layers.map(key=>fmt(first[key])).join('、')}。`
  }
  $('boundFinding').textContent=title;$('boundReason').textContent=reason;
  let caption;
  if(!share.some(Boolean)||cut<2){
   caption='只开放记忆';test=()=>{config.share=[0,1,0];config.cut=2;layer='memory';t=2;compute()}
  }else if(cut<8){
   caption='开放到第 8 拍';test=()=>{config.cut=8;t=8;compute()}
  }else{
   caption='第 2 拍后关闭';test=()=>{config.cut=2;t=8;compute()}
  }
  $('boundTest').textContent=caption
 }
 function render(){
  const {initial,actor,share,cut,common}=config,full=share.every(v=>v===1)&&cut===12;
  const receiving=who[1-actor],focus=labels[layers.indexOf(layer)];
  $('boundSource').textContent=source;
  $('boundBeat').textContent=`第 ${t} 拍`;
  $('boundBack').disabled=t===0;$('boundNext').disabled=t===12;
  $('boundJump').textContent=t<2||t>=8?'首次试探':'第二次试探';
  $('boundCaption').textContent=`试探${who[actor]} · 2 拍 +1 ／ 8 拍 −1`;
  $('boundCommon').checked=common;
  for(const b of $('boundActors').children)b.setAttribute('aria-pressed',+b.dataset.actor===actor);
  for(const b of $('boundLayers').children)b.setAttribute('aria-pressed',b.dataset.layer===layer);
  sliders.forEach((id,i)=>{
   const v=Math.round(share[i]*100);
   $(id).value=v;$(id+'Val').textContent=v+'%'
  });
  $('boundCut').value=cut;
  $('boundCutVal').textContent=cut?`第 ${cut} 拍`:'不共享';
  $('boundStatus').textContent=t===0?'尚未开始':t>cut||!share.some(Boolean)?'三层均已关闭':labels.filter((_,i)=>share[i]).join('、')+'开放中';
  $('boundAll').textContent=full?'全部隔开':'全程共享三层';
  $('boundReceiver').textContent=`${receiving}受到的影响`;
  const one=t<2?'待试探':fmt(effects.early[t][layer],4),two=t<8?'待试探':fmt(effects.late[t][layer],4);
  $('boundEarly').textContent=one;$('boundLate').textContent=two;
  $('boundChart').setAttribute('aria-valuenow',t);
  $('boundChart').setAttribute('aria-valuetext',`第 ${t} 拍，${receiving}的${focus}。首次影响 ${one}，再次影响 ${two}`);
  $('boundScene').setAttribute('aria-label',`第 ${t} 拍，`+result.both[t].map((row,i)=>`${who[i]}目标${aim(initial[i].goal)}，`+layers.map((key,j)=>labels[j]+fmt(row[key])).join('，')).join('。'));
  playLabel();report();redraw()
 }
 function compute(){
  stop();result=M.simulate(config);effects=M.effects(result,config.actor);render()
 }
 function preset(i){
  const [title,,share,cut,beat,key,common=false,goal='light']=cases[i];
  config={actor:0,share:[...share],cut,common,initial:[{memory:0,goal:'light'},{memory:0,goal}]};
  t=beat;layer=key;source=title;compute()
 }
 $('boundReset').onclick=()=>preset(0);
 $('boundLoad').onclick=()=>{
  const snapshot=identity.snapshot();
  config.initial=M.seed(snapshot);source=`12 同一性 · 已换 ${snapshot.k} 颗`;compute()
 };
 $('boundPlay').onclick=()=>{
  if(running){stop();redraw();return}
  if(t===12)t=0;
  running=true;started=performance.now();render();frame=requestAnimationFrame(tick)
 };
 $('boundBack').onclick=()=>seek(t-1);$('boundNext').onclick=()=>seek(t+1);
 $('boundJump').onclick=()=>seek(t<2||t>=8?2:8);
 $('boundTest').onclick=()=>test();
 $('boundAll').onclick=()=>{
  config.share=Array(3).fill(config.share.every(v=>v===1)&&config.cut===12?0:1);config.cut=12;compute()
 };
 $('boundCommon').onchange=e=>{config.common=e.target.checked;compute()};
 $('boundActors').onclick=e=>{
  if(e.target.dataset.actor!==undefined){config.actor=+e.target.dataset.actor;compute()}
 };
 sliders.forEach((id,i)=>$(id).oninput=e=>{config.share[i]=+e.target.value/100;compute()});
 $('boundCut').oninput=e=>{config.cut=+e.target.value;compute()};
 $('boundLayers').onclick=e=>{if(e.target.dataset.layer){layer=e.target.dataset.layer;render()}};
 function zoom(){
  const full=document.body.classList.toggle('boundFull');
  $('boundZoom').setAttribute('aria-label',full?'退出放大':'放大三层边界');
  $('boundZoom').innerHTML=icon(full?'shrink':'expand')
 }
 $('boundZoom').onclick=zoom;
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('dialog').open&&document.body.classList.contains('boundFull'))zoom()
 });
 $('boundCases').onclick=()=>{
  stop();
  open('边界 · 思想实验','star','<div class="qStories" id="boundStories">'+cases.map(([title,desc],i)=>`<button data-case="${i}"><b>0${i+1}</b><span>${title}<small>${desc}</small></span>${icon('right')}</button>`).join('')+'</div><p class="fine">选择场景会重置本页设置，其他维度的进度不变。</p>');
  $('boundStories').onclick=e=>{const b=e.target.closest('button');if(b){close();preset(+b.dataset.case)}}
 };

 function method(){
  return `<h3>每拍按顺序处理三层</h3>
   <p>先接收本地的光并共享感知。再把上一拍记忆的 86% 加上本拍感知，随后共享记忆。最后按各自的目标算出意志，再共享意志。过了设定的截止拍，三层都停止共享。</p>
   <div class="dMath">共享后 = (1 − 共享率) × 自己的值 + 共享率 × 双方均值</div>
   <p>共享率为 0 时各自独立，为 100% 时双方取均值。这里用有方向的行动倾向表示意志。争取亮度取记忆，抑制回声取记忆的相反数，辨认自我取感知减记忆，无目标时取零。共享意志只改变当拍的行动倾向。</p>`
 }
 $('boundProof').onclick=()=>{
  stop();
  const b=1-config.actor;
  const rows=layers.map((key,i)=>`<tr><th>${labels[i]}</th>${
   [result.base[t][b],result.first[t][b],result.both[t][b],effects.early[t],effects.late[t]].map(row=>`<td>${fmt(row[key],4)}</td>`).join('')
  }</tr>`).join('');
  open(`第 ${t} 拍 · ${who[b]}的三组读数`,'chart',`<p>只给${who[config.actor]}试探信号。三组的初始状态、共享率、截止时间与背景光完全相同。</p>
   <div class="boundScroll"><table id="boundReadings"><thead><tr><th>层</th><th>无试探</th><th>仅首次</th><th>两次都做</th><th>首次影响</th><th>再次影响</th></tr></thead><tbody>${rows}</tbody></table></div>
   <div class="dMath">首次影响 = 仅首次 − 无试探<br>再次影响 = 两次都做 − 仅首次</div>
   <p>第一束光在第 2 拍到达，第二束反向信号在第 8 拍到达。比较同一拍的两个版本，就能扣掉旧记忆和共同背景光的影响。尚未发生的试探在表里记为零。</p>`,648)
 };
 $('boundMath').onclick=()=>{
  stop();
  const profile=config.initial.map(({goal,memory},i)=>`${who[i]}　${aim(goal)}　初始记忆 ${fmt(memory,4)}`).join('<br>');
  const values=layers.map((key,i)=>`${labels[i]}　${t&&t<=config.cut?Math.round(config.share[i]*100):0}%`).join('　');
  open('边界 · 本拍推导','boundary',`<p>${source}</p><div class="dMath">${profile}<br>第 ${t} 拍　${values}</div>
   ${method()}
   <p>${t?result.both[t].map((row,i)=>`${who[i]}　共享前记忆 ≈ ${fmt(result.both[t-1][i].memory,4)} × 0.86 + (${fmt(row.sense,4)}) = ${fmt(result.both[t-1][i].memory*.86+row.sense,4)}<br>共享后记忆 ${fmt(row.memory,4)}，意志 ${fmt(row.will,4)}`).join('<br>'):'第 0 拍保留初始状态，尚未共享。'}</p>
   <p class="fine">读入 12 时，以双方记录中最晚的拍号为准。每条读数乘以 0.86 的相隔拍数次方，再分别求和。无记录时初值设为零。目标取自 12 中各自留下的意志。</p>`,590)
 };
 $('boundTeam').onclick=()=>{
  stop();
  const b=who[1-config.actor];
  const rows=[
   ['传递顺序','先看感知，再看记忆，最后看意志。只开放前一层，也可能改变后两层。'],
   ['相同的读数','试试「从未相通的同步」。若边界关闭时仍能同步，光看同步就不能证明双方之间有传递。'],
   ['排除旧影响',`去掉第二次试探，${b}在第 8 拍的记忆是 ${fmt(result.first[8][1-config.actor].memory,4)}。第二次试探带来的净变化为 ${fmt(effects.late[8].memory,4)}。`],
   ['定位通路','把三项共享调到零，再一次只打开一层。保持试探和截止时间相同，逐层比较对照读数。'],
   ['自我的范围','即使每一拍的读数都相同，只要还有机会关上边界、单独改变其中一方，我们就有办法检验两者的差异。']
  ];
  open('五位研究者 · 边界','group',rows.map(([title,value],i)=>`<div class="iReview" style="--tone:${palette[i]}">${badge(i)}<div><b>${names[i]} · ${title}</b><p>${value}</p></div></div>`).join(''),545)
 };
 function help(){
  stop();
  open('边界维度 · 我到哪里为止？','boundary',`<div class="noticebox">默认只在前两拍共享记忆。点「第二次试探」，再点「开放到第 8 拍」。保持刺激不变，看第二束光能否穿过去。</div>
   <h3>两次试探</h3><p>只给一方信号，第 2 拍输入 +1，第 8 拍输入 −1。打开共同背景光后，双方在第 1、5、10 拍额外收到 +0.5、−0.5、+0.5。</p>
   <p>上图显示两次试探都发生时双方的实时读数，中间三条通路标明当拍的共享率。下图分别画出两次试探对另一方的净影响。青色实线是第一次，橙色虚线是第二次。选中感知、记忆或意志，可点按、拖动或用方向键选拍。</p>
   ${method()}
   <h3>从同一性出发</h3><p>「读入 12 同一性」复制甲乙各自的记忆与目标，保留当前的探测设置。原实验的进度不变。点「查看推导」核对初值，导出可获得完整三组历史。</p>
   <p class="fine">这些数值只描述虚构模型里的信息传递。完全同步仍不足以证明双方共用一个意识。</p>`,605)
 }
 function save(){
  stop();
  const rows=[['拍','对象','刺激对象','试探信号','共同背景光','三层共享截止拍','设定感知共享','设定记忆共享','设定意志共享','初始记忆','初始目标','层','无试探','仅首次','两次都做','首次影响','再次影响','来源']];
  for(let k=0;k<=12;k++)for(let i=0;i<2;i++)layers.forEach((key,j)=>{
   const values=[result.base[k][i][key],result.first[k][i][key],result.both[k][i][key]];
   rows.push([k,who[i],who[config.actor],i!==config.actor?0:k===2?1:k===8?-1:0,config.common?1:0,config.cut,...config.share,
    config.initial[i].memory,aim(config.initial[i].goal),labels[j],...values,
    i===config.actor?values[1]-values[0]:effects.early[k][key],i===config.actor?values[2]-values[1]:effects.late[k][key],source])
  });
  downloadCSV('Genesis-Boundary.csv',rows)
 }
 function activate(on){
  active=on;$('boundaryLab').hidden=!on;
  if(!on){stop();if(document.body.classList.contains('boundFull'))zoom();return}
  if(!config)preset(0);else redraw()
 }
 const resize=new ResizeObserver(redraw);
 resize.observe($('boundScene'));resize.observe($('boundChart'));
 function snapshot(){
  if(!config)preset(0);
  return structuredClone({t,states:result.both[t]})
 }
 return {activate,help,save,snapshot}
};
