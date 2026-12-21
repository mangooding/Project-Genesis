globalThis.installAwareness=function(options,relation){
 'use strict';
 const {icon,open,close,downloadCSV,names,palette,badge}=options;
 const M=AwarenessModel,V=AwarenessView,$=id=>document.getElementById(id);
 const canvas=$('aScene'),graph=$('aGraph'),paintEye=V.eye(canvas);
 const base=M.response({edges:[[0,6,1]],gain:.9}),empty=base.map(()=>0);
 const inverse=base.map(v=>-v);
 const stories=[
  ['借来的光','读数与旧预测分毫不差。只看一次，能认出自己吗？','off','replay'],
  ['真正的回声','换一个看起来完全相同的世界。反相之后，对比上一场实验。','direct','none'],
  ['黑暗里的两束光','发出脉冲后，一片漆黑。是没有光，还是光把彼此抵消了？','direct','inverse'],
  ['另一个我','对方能跟着你的动作同步变化。试着找出它和真正回声的差别。','off','mirror'],
  ['陌生的身体','通路变了。用两次测量更新自我模型，再看看下一轮预测。','invert','none']
 ];
 let prediction=base,priorAmbient=empty,channel='off',external='replay',revealed=false,learned=false;
 let own,background,positive,negative,result,index=0,networkKey,active=false,timer,trial;
 const fmt=v=>v==null?'—':v===0?'0.000':(v>0?'+':'')+(Math.abs(v)<.0005?v.toExponential(1):v.toFixed(3));
 const peak=row=>Math.max(...row.map(Math.abs));
 const traces=()=>[prediction,positive,negative];
 const namesOf={direct:'直连',off:'断开',invert:'反相直连',network:'06 关系网',none:'无',replay:'固定回放',inverse:'反相回放',mirror:'同步模仿'};
 function observe(action){
  // A transferred world may erase phase. Use its actual second reading.
  if(channel==='laws'&&action===-1){
   const fixed=external==='mirror'?background.map(x=>-x):background;
   return M.observe({own:trial.negative,external:fixed,action:1})
  }
  return M.observe({own,external:background,action,mirror:external==='mirror'})
 }
 function begin(){
  pause();
  if(channel==='network'){
   const wiring=relation.network();networkKey=JSON.stringify(wiring);own=M.response(wiring)
  }else if(channel==='laws')own=trial.positive;
  else own={direct:base,off:empty,invert:inverse}[channel];
  background={none:empty,replay:base,inverse,mirror:base}[external];
  positive=observe(1);negative=null;
  index=Math.max(0,positive.findIndex(Boolean));
  evaluate()
 }
 function preset(i){
  [,,channel,external]=stories[i];prediction=base;priorAmbient=empty;learned=false;revealed=false;begin()
 }
 function importNetwork(){
  channel='network';external='none';revealed=true;begin()
 }
 function importTrial(world,generation){
  trial={positive:world.positive.slice(),negative:world.negative.slice(),folded:!!(world.mask&2)};
  namesOf.laws='08 第 '+generation+' 代';
  const select=$('aChannel');
  select.querySelector('[value="laws"]')?.remove();
  select.add(new Option(namesOf.laws,'laws'));
  channel='laws';external='none';revealed=false;begin()
 }
 // Only the observer's two measurements and its stored prediction reach this function.
 function conclusion({kind,error}){
  if(learned&&!negative&&kind==='silent'&&error===0){
   return ['我预料到了这片黑暗。','新模型预测正确',peak(prediction)?'学到的自身回应与固定光恰好相消。再反相试探，检验黑暗里是否仍有光。':'上轮没有测到任何分量。这一轮同样没有收到光。试着改变通路，再核对预测。']
  }
  if(learned&&!negative&&kind==='match'){
   if(!peak(prediction))return ['我没能改变它，它却一直在。','新模型预测正确','上轮学到的自身回应为零。只用记下的固定分量，就能解释这十二拍。再反相一次，检验这次判断。'];
   return ['我记住了上一次的回应。','新模型预测正确','把学到的自身回应和固定分量相加，十二拍都符合预测。改变通路，再试一次，旧判断还会成立吗？']
  }
  switch(kind){
   case 'match':return ['这束光，和我记得的一样。','十二拍都符合预测','一次吻合也可能来自外界回放。点「反相试探」，把发射振幅从 +1 换成 −1，观察光会不会跟着反转。'];
   case 'mismatch':return ['这和我预想的不一样。','预测偏差最大为 '+fmt(error).replace('+',''),'通路改变和外界干扰都可能造成偏差。反转发射相位，再测一次，看看哪些信号会跟着变。'];
   case 'external':return ['我反过来发光，它却没有变。','光不随我的动作改变','正反两次读数完全一样。十二拍内，全部信号都来自固定分量。更新模型后，我将不再把这束光算作自己的回应。'];
   case 'self':return ['我一反转，它也跟着反转。','全部信号都跟随动作','两次读数正负相反。光可能来自自身，也可能来自一个完全同步的模仿者。仅凭这两次试探，无法区分它们。'];
   case 'mixed':return ['这里有跟着我变的光，也有不变的光。','两种信号同时存在','两次读数之差的一半随动作改变，和的一半保持不变。两种分量可以彼此抵消，使一次观测看起来一片漆黑。'];
   case 'silent':return negative
    ?['两次试探，都是一片黑暗。','十二拍内未检出信号','没有测到随动作变化的分量，也没有测到固定分量。断路、路径相消和超出观测窗口都可能造成沉默。']
    :['我发出了光，为什么什么都看不见？','正相发射后没有读数','自身信号与外界信号可能恰好抵消。反过来发一次光，看看黑暗能否被打破。']
  }
 }
 function evaluate(){
  const expected=prediction.map((x,i)=>x+priorAmbient[i]);
  result=M.infer({prediction:expected,positive,negative});
  const [voice,title,reason]=conclusion(result);
  $('aVoice').textContent=voice;$('aFinding').textContent=title;
  $('aReason').textContent=reason;
  $('aCaption').textContent=(negative?'反相发射 −1':'正相发射 +1')+' · '+(channel==='laws'?namesOf.laws:learned?'已更新模型':'初始模型');
  $('aProbe').textContent=negative?'再测一轮':'反相试探';
  $('aLearn').disabled=!negative;
  $('aLearn').title=negative?'将随动作改变的十二拍分量用作下轮预测':'完成反相试探后可更新预测';
  setup();if(active)draw()
 }
 function setup(){
  $('aChannel').value=channel;$('aExternal').value=external;
  $('aSetup').hidden=!revealed;$('aSecret').hidden=revealed;
  $('aReveal').textContent=revealed?'隐藏光源':'揭开光源';
  $('aReveal').setAttribute('aria-expanded',revealed);
  $('aWiring').innerHTML=(channel==='network'?'去改连线':'使用关系网')+icon('right');
  $('aWiring').title=channel==='network'?'返回 06 调整连线和保留率':'改用 06 当前关系网，关闭外界信号，保留学到的预测';
  if(channel==='laws'){
   $('aWiring').innerHTML='返回法则'+icon('right');
   $('aWiring').title='返回 08，继续演化或传入新一代读数'
  }
  if(!revealed){
   $('aSecret').querySelector('p').textContent=negative?'世界已经给出判断。揭开光源，看看有没有另一种解释。':'世界只知道自己的动作和收到的光。先让它做一次判断，再揭开光源核对。'
  }
 }
 function truth(){
  if(!revealed)return;
  const factor=negative?-1:1;
  const a=channel==='laws'&&negative?trial.negative[index]:own[index]*factor,b=background[index]*(external==='mirror'?factor:1);
  const note=external==='mirror'?'外界也会同步反相，这一部分会被误认成自身。':
   channel==='laws'?(trial.folded?'通路抹去正负，自己的信号也会被归入固定分量。':'通路保留正负，反相会翻转自身信号。'):
   channel==='network'?'只取 06 的连线和保留率，由 A0 发射，在 B0 测量。':
   external==='none'?'这一轮没有外界光源。':'回放的是初始直连信号，不受这次动作影响。';
  $('aTruth').textContent=`第 ${index+1} 拍，自身 ${fmt(a)}，外界 ${fmt(b)}。${note}`
 }
 function draw(){
  const fr=(negative||positive)[index],value=fmt(fr);
  paintEye(negative||positive,index,value);
  V.plot(graph,traces(),index);
  $('aTime').textContent=`${String(index+1).padStart(2,'0')} / 12`;
  $('aPred').textContent=fmt(prediction[index]);$('aPos').textContent=fmt(positive[index]);$('aNeg').textContent=fmt(negative?.[index]);
  $('aSelf').textContent=fmt(result.self?.[index]);$('aOutside').textContent=fmt(result.ambient?.[index]);
  canvas.setAttribute('aria-label',`第 ${index+1} 拍，${negative?'反相':'正相'}读数 ${value}`);
  graph.setAttribute('aria-valuenow',index+1);
  graph.setAttribute('aria-valuetext',`第 ${index+1} 拍，预测 ${fmt(prediction[index])}，正相 ${fmt(positive[index])}，反相 ${fmt(negative?.[index])}`);
  truth()
 }
 function pause(){
  if(!timer)return;
  clearInterval(timer);timer=null;
  $('aPlay').innerHTML=icon('play');$('aPlay').setAttribute('aria-label','播放十二拍')
 }
 function seek(k){pause();index=Math.max(0,Math.min(11,k));draw()}
 $('aPlay').onclick=()=>{
  if(timer){pause();return}
  if(index===11)seek(0);
  $('aPlay').innerHTML=icon('pause');$('aPlay').setAttribute('aria-label','暂停播放');
  timer=setInterval(()=>{
   if(document.hidden||$('dialog').open)return;
   index++;draw();if(index===11)pause()
  },700)
 };
 $('aStep').onclick=()=>seek((index+1)%12);
 graph.onclick=e=>seek(V.indexAt(graph,e));
 graph.onkeydown=e=>{
  const k={ArrowLeft:index-1,ArrowRight:index+1,ArrowUp:index+1,ArrowDown:index-1,Home:0,End:11}[e.key];
  if(k!==undefined){e.preventDefault();seek(k)}
 };
 $('aProbe').onclick=()=>{
  if(negative){begin();return}
  pause();negative=observe(-1);
  if(!positive[index]&&!negative[index])index=Math.max(0,negative.findIndex((v,i)=>v||positive[i]));
  evaluate()
 };
 $('aLearn').onclick=()=>{
  if(!result.self)return;
  prediction=result.self.slice();priorAmbient=result.ambient.slice();learned=true;begin()
 };
 $('aReveal').onclick=()=>{revealed=!revealed;setup();truth()};
 $('aChannel').onchange=e=>{channel=e.target.value;begin()};
 $('aExternal').onchange=e=>{external=e.target.value;begin()};
 $('aWiring').onclick=()=>{if(channel==='laws')location.hash='laws';else if(channel==='network')location.hash='relation';else importNetwork()};
 $('aReset').onclick=()=>preset(0);
 function zoom(){
  const full=document.body.classList.toggle('aFull');
  $('aZoom').innerHTML=icon(full?'shrink':'expand');
  $('aZoom').setAttribute('aria-label',full?'退出放大':'放大镜中实验')
 }
 $('aZoom').onclick=zoom;
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('dialog').open&&document.body.classList.contains('aFull'))zoom()
 });
 $('aCases').onclick=()=>{
  pause();
  open('意识 · 思想实验','star','<div class="qStories" id="aStories">'+stories.map(([name,desc],i)=>`<button data-case="${i}"><b>0${i+1}</b><span>${name}<small>${desc}</small></span>${icon('right')}</button>`).join('')+'</div><p class="fine">每个实验都从同一份直连预测开始，选择后将重置本页判断。</p>');
  $('aStories').onclick=e=>{const b=e.target.closest('button');if(b){close();preset(+b.dataset.case)}}
 };

 $('aProof').onclick=()=>{
  pause();
  const p=fmt(positive[index]),n=fmt(negative?.[index]);
  const proof=negative?`<div class="dMath">随动分量 = [ ${p} − (${n}) ] / 2 = ${fmt(result.self[index])}<br>固定分量 = [ ${p} + (${n}) ] / 2 = ${fmt(result.ambient[index])}</div>
   <p>这里假定两次测试间的通路和固定光源保持不变。若外界也能同步反相，它产生的光就会混入随动分量。</p>`:
   '<p>目前只有一次观测。无数对随动分量与固定分量都能相加得到这一个值。点「反相试探」再取得一次独立读数。</p>';
  open(`第 ${index+1} 拍 · 判断依据`,'branch',`<div class="noticebox">正相预测 ${fmt(prediction[index]+priorAmbient[index])}，其中自身 ${fmt(prediction[index])}，记下的固定光 ${fmt(priorAmbient[index])}。正相实测 ${p}。</div>
   <h3>同一个世界，做两次试探</h3>
   <p>正相读数等于随动分量加上固定分量。反相时，随动分量变号，固定分量保持不变。</p>
   ${proof}<p class="fine">结论比较全部十二拍。当前最大预测偏差为 ${fmt(result.error).replace('+','')}。面板数字经过舍入。</p>`,545)
 };
 $('aTeam').onclick=()=>{
  pause();
  const rows=[
   ['预测',`自身通路的预期峰值为 ${fmt(peak(prediction))}，正相实测峰值为 ${fmt(peak(positive))}。这里按绝对值取峰。`],
   ['反例',negative?'把完全同步的模仿者换成真正的回声。如果两组读数仍一样，这个实验就无法区分二者。':'如果整段光只是预先录好的回放，反转发射相位后，它应该原样出现。'],
   ['证据',`正相预测与实测的最大偏差为 ${fmt(result.error).replace('+','')}。即使偏差很小，也可能有好几种解释。`],
   ['分离信号',negative?`第 ${index+1} 拍的随动分量为 ${fmt(result.self[index])}，固定分量为 ${fmt(result.ambient[index])}。`:'把两次读数相加，随动作改变的部分会被消去。'],
   ['自我边界','可以把自己定义为那些能被自己的动作改变的东西。若另一个世界忠实模仿所有动作，它也会落入这个定义。']
  ];
  open('五位研究者 · 意识','group',rows.map(([title,text],i)=>`<div class="iReview" style="--tone:${palette[i]}">${badge(i)}<div><b>${names[i]} · ${title}</b><p>${text}</p></div></div>`).join(''),535)
 };
 function help(){
  pause();
  open('意识维度 · 镜中实验','eye',`<div class="noticebox">这层虚构规则模拟自我归因。世界能尝试判断自己的行动造成了什么。实验无法证明它具有主观体验。</div>
   <h3>这束光是我发的吗？</h3>
   <p>把 A0 当作手，B0 当作眼。世界在第 0 拍发出 +1，观察接下来的十二拍。初始预测来自一条保留率 90% 的直连，光沿原路折返。它只看得到动作与合成读数，看不到实验幕后。</p>
   <p>虹膜从正上方顺时针分成十二段，亮度随振幅大小变化。青色表示正值，紫色表示负值，中央是当前读数。点图表或按方向键切换拍数。</p>
   <h3>主动试探</h3>
   <p>点「反相试探」让世界在同样条件下改发 −1。比较两次测量，找出随动作改变的分量和保持固定的分量。更新模型后，前者成为新的自身预测，两者相加用来预测下一轮正相读数。</p>
   <h3>检验自我的边界</h3>
   <p>从「08 法则」点「交给意识验证」，会收到同一代的正相、反相读数。即使没有外部光源，抹去符号的通路也能产生完全相同的两次读数。揭开光源可核对这个判断。</p>
   <p>点「揭开光源」查看真实构成。固定回放始终重放初始直连的十二拍，反相回放将它们变号，同步模仿则跟着动作变号。更改设置会开始新一轮，保留学到的预测。</p>
   <p>「使用关系网」用第 06 项当前的连线与保留率替代自身通路，并关闭外界信号。始终以 A0 为源、B0 为眼，独立发射单位脉冲。换实验再回来仍保留模型，刷新页面或恢复初始会重置。</p>`,565)
 }
 function save(){
  // Hidden source settings are included only after the operator reveals them.
  const rows=[['拍','自身预测','预期固定光','正相实测','反相实测','随动分量','固定分量','判断','最大预测偏差','自身通路','外界光源','真实自身正相','真实外界正相','外界随动作反转']];
  positive.forEach((v,i)=>rows.push([i+1,prediction[i],priorAmbient[i],v,negative?.[i],result.self?.[i],result.ambient?.[i],$('aFinding').textContent,result.error,
   ...(revealed?[namesOf[channel],namesOf[external],own[i],background[i],external==='mirror']:[null,null,null,null,null])]));
  downloadCSV('Genesis-Awareness.csv',rows)
 }
 function activate(on){
  active=on;$('awarenessLab').hidden=!on;
  if(!on){
   pause();if(document.body.classList.contains('aFull'))zoom();return
  }
  if(!result||(channel==='network'&&networkKey!==JSON.stringify(relation.network())))begin();
  else draw()
 }
 const resize=new ResizeObserver(()=>{if(active)draw()});
 resize.observe(canvas);resize.observe(graph);
 return {activate,help,save,importNetwork,importTrial}
};
