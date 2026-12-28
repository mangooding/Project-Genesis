globalThis.installGenesis=function(options,atlas){
 'use strict';
 const {icon,open,close,downloadCSV,names,palette,badge}=options;
 const {width:W,height:H,limit,defaults,create}=GenesisModel,N=W*H;
 const $=id=>document.getElementById(id),lab=$('genesisLab');
 const {order,models}=Dao,title=k=>models[k].title;
 const rules={
  void:['成对生成','第 1 拍，每格生成一份可转化物质，并记下等量负值。负值只作记账。关闭后，空场一直为空。'],
  infinity:['边界相接','让左右、上下边缘相接，穿过边界仍是邻居。关闭后，物质在边界反射。'],
  symmetry:['允许破缺','允许每格初始的明暗比例偏离均值。关闭后，所有格都从同一个亮度 0.095 出发。'],
  conservation:['物质回流','耗散的光进入公共储池，下一步按各格暗质的缺口回流。关闭后，耗散量永久离场。'],
  recursion:['局部放大','亮度越高，暗质转成光就越快。每步转化暗质的比例为局部亮度的平方，上限 55%。关闭后停止转化。'],
  nonlocality:['远端交换','每格和同列相距半个世界的格子，同时交换亮度差的 1.5‰。关闭后切断远端连接。'],
  chance:['随机微扰','用种子决定每格初始偏移。关闭后只扰动左上角一格。关闭对称破缺时，两种扰动都无效。'],
  irreversibility:['亮度耗散','光在每一步丢失一部分。即使回流，原本的位置也已丢失。关闭后光不再耗散。'],
  selfReference:['全场反馈','平均亮度每高于 0.15 一点，耗散率就增加相应差值的 4%，低于时反向调节。关闭后移除这项反馈。'],
  transcendence:['展开纵向','最初只沿行扩散。任一格的亮度达到 0.48 后，从下一步起增加纵向扩散。关闭后始终只沿行扩散。']
 };
 const draw=GenesisView.scene($('gxField'),probe),chart=GenesisView.chart($('gxChart'),seek);
 const watch=installGenesisWatch(options);
 const dec=n=>n.toFixed(3),pct=n=>(100*n/N).toFixed(1)+'%';
 let config=defaults,mode='field',key='recursion',t=24,target=t,world,twin,mixed;
 let visible=false,full=false,playing=false,task=0,timer=0;
 function start(c){
  const engine=create(c);
  return {engine,frames:[engine.snapshot()],wrap:c.infinity}
 }
 function control(f){
  const light=GenesisMetrics.shuffle(f.light,config.seed);
  return {t:f.t,light,mass:f.mass,...GenesisMetrics.measure(light,W,H,config.infinity)}
 }
 const main=()=>world.frames[t],other=()=>twin.frames[t];
 const change=()=>(config[key]?'关闭':'开启')+title(key);
 const recipe=()=>'种子 '+config.seed+'　回流 '+config.feed+'‰　额外耗散 '+config.fade+'‰';
 const params=()=>recipe()+'<br>已关闭　'+(order.filter(k=>!config[k]).map(title).join('、')||'无');
 const current=()=>mode==='shuffle'?mixed:main();
 function picture(){
  if(!visible||task||!world||!main()||!mixed)return;
  const two=mode==='twin';
  draw(two?[{...main(),name:'原场'},{...other(),name:change(),wrap:twin.wrap}]:[current()],config.infinity,playing);
  chart(world.frames,two?twin.frames:null,t)
 }
 function update(){
  const f=main(),g=current(),two=mode==='twin',shuffled=mode==='shuffle';
  const notes=!f.mass?'空场':f.opened?'纵向已展开':t===1?'初始分布':'仅沿行扩散';
  $('gxStatus').textContent=two?'同一种子 · 只改一条':shuffled?'打散位置 · 保留全部亮度':W+' × '+H+'　'+notes+'　点格观测';
  $('gxBeat').value='第 '+t+' 拍';
  $('gxTime').value=t;
  $('gxChart').setAttribute('aria-valuenow',t);
  $('gxBack').disabled=!t;$('gxNext').disabled=t===limit;
  $('gxStats').innerHTML=[
   [shuffled?'打散亮区':'原场亮区',g.count],['最大亮区',g.largest+' 格'],['亮格占比',pct(g.active)],['空间相关',dec(g.coherence)]
  ].map(([k,v])=>'<div><span>'+k+'</span><b>'+v+'</b></div>').join('');
  let finding,detail;
  if(two){
   const h=other();
   finding='原场 '+f.count+' 个亮区，'+change()+'后 '+h.count+' 个';
   detail='最大亮区从 '+f.largest+' 格变为 '+h.largest+' 格。两界从第 0 拍各自推演，绿线和橙线分别记录亮区数。'
  }else if(shuffled){
   finding='同样的 '+f.active+' 个亮格，位置已打散';
   detail='空间相关从 '+dec(f.coherence)+' 变为 '+dec(g.coherence)+'。最大亮区从 '+f.largest+' 格变为 '+g.largest+' 格。曲线仍记录原场亮区数。'
  }else if(!f.mass){
   finding=t?'没有物质生成':'第 0 拍，空无一物';
   detail=config.void?'下一拍会生成等量的正负值。只有正值参与明暗转化。':'虚无已关闭。没有初始物质，其他法则也无从作用。'
  }else if(!f.active||!f.count){
   finding=f.active?'亮格尚未连成区':'还没有亮格';
   detail='峰值亮度 '+dec(f.peak)+'。亮度达到 0.20 且至少四格相连，才会计为一个亮区。'
  }else if(f.active===N){
   finding='整个世界连成一片';
   detail='所有格子都超过亮度门槛。这时单看亮区大小无法判断内部有没有结构。'
  }else{
   finding=f.largest>mixed.largest&&f.coherence-mixed.coherence>.2?'原场的亮格更集中':'对照两种排列';
   detail='打散后，空间相关从 '+dec(f.coherence)+' 变为 '+dec(mixed.coherence)+'，最大亮区从 '+f.largest+' 格变为 '+mixed.largest+' 格。'
  }
  $('gxFinding').textContent=finding;$('gxDetail').textContent=detail;
  $('gxTry').textContent=two?'返回原场':shuffled?'两界对照':'查看打散对照';
  picture()
 }
 function playback(on){
  const wasPlaying=playing;
  clearTimeout(timer);playing=on;
  $('gxPlay').innerHTML=icon(on?'pause':'play');
  $('gxPlay').setAttribute('aria-label',on?'暂停推演':'播放推演');
  if(!on&&wasPlaying)picture()
 }
 function tick(){
  if(!playing)return;
  if(target===limit){playback(false);return}
  timer=setTimeout(()=>{
   if(document.hidden||$('dialog').open)playback(false);
   else request(target+1)
  },165)
 }
 // One pending task follows the latest target. A new recipe discards both histories.
 function compute(){
  const end=performance.now()+14;
  const runs=mode==='twin'?[world,twin]:[world];
  for(const run of runs){
   while(run.frames.length<=target){
    run.frames.push(run.engine.advance());
    if(performance.now()>end){task=requestAnimationFrame(compute);return}
   }
  }
  task=0;t=target;mixed=control(main());$('gxBusy').hidden=true;
  update();tick()
 }
 function request(n){
  target=n;
  if(!visible)return;
  if(!world)world=start(config);
  if(mode==='twin'&&!twin)twin=start({...config,[key]:!config[key]});
  cancelAnimationFrame(task);
  if(world.frames.length<=n||mode==='twin'&&twin.frames.length<=n){
   $('gxBusy').hidden=false;task=requestAnimationFrame(compute)
  }else compute()
 }
 function seek(n){playback(false);request(n)}
 function controls(){
  $('gxSeed').value=config.seed;
  for(const id of ['Feed','Fade']){
   const value=config[id.toLowerCase()];
   $('gx'+id).value=value;$('gx'+id+'Val').value=value+'‰'
  }
  for(const b of $('gxLaws').children)b.setAttribute('aria-pressed',config[b.dataset.law]);
  for(const b of $('gxModes').children){
   const selected=b.dataset.mode===mode;
   b.setAttribute('aria-pressed',selected);b.classList.toggle('on',selected)
  }
  $('gxCompare').value=key;
  $('gxCounter').hidden=mode!=='twin';$('gxScale').hidden=mode==='twin';
  lab.classList.toggle('gxTwin',mode==='twin')
 }
 function reset(c,n=target){
  playback(false);world=twin=mixed=null;config=c;controls();request(n)
 }
 function sample(fade,n){
  mode='field';key='recursion';reset({...defaults,fade},n)
 }
 function switchMode(next){
  playback(false);mode=next;controls();request(target)
 }
 function zoom(on){
  full=on;document.body.classList.toggle('gxFull',on);
  $('gxZoom').innerHTML=icon(on?'shrink':'expand');
  $('gxZoom').setAttribute('aria-label',on?'退出放大':'放大世界')
 }
 function modal(name,symbol,content,w=550){
  playback(false);open(name,symbol,content,w)
 }
 function probe(side,x,y){
  if(task)return;
  const f=side?other():current(),i=x+y*W;
  const label=side?change():mode==='shuffle'?'打散对照':'原场';
  modal(label+' · 第 '+t+' 拍','eye','<div class="dMath">第 '+(y+1)+' 行，第 '+(x+1)+' 列<br>亮度 '+f.light[i].toFixed(5)+(f.dark?'　暗质 '+f.dark[i].toFixed(5):'')+'</div><p>'+(f.light[i]>=.2?'这是一格亮格。':'这里的亮度低于 0.20。')+'全场平均亮度为 '+dec(f.mean)+'，峰值为 '+dec(f.peak)+'。</p>')
 }
 function help(){
  modal('创世 · 万象初生','guide','<div class="noticebox">十条大道同时作用于同一片场。世界从空场开始，形状由每格的扩散、转化和耗散逐步形成。</div>'+
   '<h3>从哪一拍看起</h3><p>首页停在第 24 拍。点「从零推演」回到生成之前。点亮区可以读数，拖动进度条或点击曲线可以回看和向前推演。</p>'+
   '<h3>结构从哪里来</h3><p>「打散」只重排此刻的亮度。「双界」让同一种子从零开始，只翻转选中的一条法则。切换视图会保留原场。</p>'+
   '<h3>寻找生命迹象</h3><p>点「寻生」追踪分裂，再擦掉部分或全部亮区，观察后续演化。追踪器只读取世界的变化。</p>'+
   '<h3>改写世界</h3><p>点法则可开关它。改变种子或速率会重新推演到当前拍。世界样本提供可复现的起点。导出会计算完整的 0 至 80 拍。</p>'+
   '<p>这是一个虚构的反应扩散模型。空间聚集本身无法证明出现了生命、意志或意识。</p>')
 }
 function method(){
  modal('十道如何共同作用','laws','<p>这里将十问各自的思想转成同一模型里的规则。点名称可返回各自的独立实验。</p>'+
   '<div class="dMath">初始生成 → 明暗扩散与远端交换 → 暗质转光 → 耗散与回流<br>每拍 '+GenesisModel.steps+' 步。暗质向每个邻格扩散 16%，光扩散 8%。基础耗散率等于回流速率加额外耗散。</div>'+
   '<div id="gxMethods">'+order.map(k=>'<div><button data-key="'+k+'">'+title(k)+icon('right')+'</button><p>'+rules[k][1]+'</p></div>').join('')+'</div>',660);
  $('gxMethods').onclick=e=>{const b=e.target.closest('button');if(b)atlas.route(b.dataset.key)}
 }
 function balance(){
  function row(f,label){
   return '<h3>'+label+'</h3><div class="dMath">暗质 '+dec(f.sumU)+' ＋ 光 '+dec(f.sumV)+' ＋ 储池 '+dec(f.reserve)+'<br>＋ 离场 '+dec(f.lost)+' − 初始正值 '+f.mass+'<br>核算误差 '+f.error.toExponential(2)+'</div>'+
    '<p>场内和储池还剩 '+dec(f.sumU+f.sumV+f.reserve)+' 份。'+(f.opened?'第 '+f.opened+' 个演化步开放纵向扩散。':'纵向扩散尚未开放。')+'</p>'
  }
  modal('第 '+t+' 拍 · 总量核对','laws',row(main(),'原场')+(mode==='twin'?row(other(),change()):'')+
   '<p>生成时记下等额负值。守恒开启时，耗散的光可以回流。关闭时，离场量单独记账。显示值取三位小数，核算用未舍入的总量。</p>')
 }
 function explain(){
  modal('怎样辨认结构','chart','<h3>亮格和亮区</h3><p>亮度至少为 0.20 的格子记为亮格。上下左右相连的亮格达到四格，就算一个亮区。开启无限时跨边界也算相连。青色勾勒门槛，橙色表示更亮的内部。</p>'+
   '<h3>空间相关</h3><p>用全局 Moran’s I 比较相邻格的亮度。接近 1 表示相邻格很相似，接近 0 表示相邻关系弱。均匀场记作 0。</p>'+
   '<h3>打散对照</h3><p>保留每个亮度值，按种子重排一次。亮格总数不变，比较最大亮区和空间相关。碎片变多也会增加亮区数，单凭数量无法判断有序程度。一次重排只提供直观对照。</p>'+
   '<p>曲线横轴为拍号，纵轴为原场亮区数。双界模式另有橙色虚线代表对照场。</p>')
 }
 function team(){
  const f=main(),first=world.frames.slice(0,t+1).find(a=>a.count);
  const notes=[
   ['生成',f.mass?'从 '+f.mass+' 份物质出发，当前有 '+f.active+' 个亮格。':'此刻没有可供转化的物质。'],
   ['方向',f.opened?'亮度峰值触发了第 '+f.opened+' 步的纵向扩散。':'尚无纵向扩散，远端交换由非局域性单独控制。'],
   ['连通',first?'第 '+first.t+' 拍首次出现亮区，目前最大亮区有 '+f.largest+' 格。':'到这一拍为止，还没有出现过四格相连的亮区。'],
   ['对照','原场的空间相关为 '+dec(f.coherence)+'。打散后为 '+dec(mixed.coherence)+'。'],
   ['核算','当前储池有 '+dec(f.reserve)+' 份，累计离场 '+dec(f.lost)+' 份。']
  ];
  modal('五位研究者 · 原场第 '+t+' 拍','group',notes.map(([k,v],i)=>'<div class="iReview" style="--tone:'+palette[i]+'">'+badge(i)+'<div><b>'+names[i]+' · '+k+'</b><p>'+v+'</p></div></div>').join(''))
 }
 function log(){
  const two=mode==='twin',end=two?Math.min(world.frames.length,twin.frames.length):world.frames.length;
  const rows=world.frames.slice(0,end).map((f,i)=>'<tr><td><button data-t="'+i+'">'+i+'</button></td><td>'+f.count+'</td><td>'+f.largest+'</td><td>'+pct(f.active)+'</td><td>'+dec(f.coherence)+'</td>'+(two?'<td>'+twin.frames[i].count+'</td>':'')+'</tr>');
  modal('原场 · 逐拍记录','chart','<p>'+params()+'</p><p>已推演至第 '+(end-1)+' 拍，点拍号跳转。</p><div class="trRecords" id="gxRows"><table><thead><tr><th>拍</th><th>亮区</th><th>最大格数</th><th>亮格占比</th><th>空间相关</th>'+(two?'<th>'+change()+'后亮区</th>':'')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>',680);
  $('gxRows').onclick=e=>{const b=e.target.closest('button');if(b){close();seek(+b.dataset.t)}}
 }
 function save(){
  playback(false);
  const two=mode==='twin';
  for(const run of two?[world,twin]:[world])while(run.frames.length<=limit)run.frames.push(run.engine.advance());
  const rows=[['种子','回流‰','额外耗散‰',...order.map(title),'拍','场','亮区','最大亮区','亮格','空间相关','峰值','平均亮度','纵向展开步','暗质','光','储池','离场','误差']];
  function add(f,label,flip=false){
   rows.push([config.seed,config.feed,config.fade,...order.map(k=>+(flip&&k===key?!config[k]:config[k])),f.t,label,f.count,f.largest,f.active,f.coherence,f.peak,f.mean,f.opened??'',f.sumU??'',f.sumV??'',f.reserve??'',f.lost??'',f.error??''])
  }
  for(const f of world.frames){
   add(f,'原场');add(control(f),'打散');
   if(two)add(twin.frames[f.t],change(),true)
  }
  picture();downloadCSV('Genesis-World-'+config.seed+'.csv',rows)
 }
 function samples(){
  modal('世界样本','paths','<p>种子 37，十道全开，回流速率 36‰。选取样本会重置参数并重新推演。</p><div id="gxChoices">'+
   [['初生',62,24],['长脉',60,80],['群岛',64,80],['分枝',65,80]].map(([name,fade,n])=>'<button data-fade="'+fade+'" data-beat="'+n+'"><b>'+name+'</b>额外耗散 '+fade+'‰　·　第 '+n+' 拍'+icon('right')+'</button>').join('')+'</div>');
  $('gxChoices').onclick=e=>{const b=e.target.closest('button');if(b){close();sample(+b.dataset.fade,+b.dataset.beat)}}
 }
 $('gxLaws').innerHTML=order.map(k=>'<button data-law="'+k+'" title="'+rules[k][1]+'"><i></i><b>'+title(k)+'</b><small>'+rules[k][0]+'</small></button>').join('');
 $('gxCompare').innerHTML=order.map(k=>'<option value="'+k+'">'+title(k)+'</option>').join('');
 $('gxCompare').onchange=e=>{playback(false);key=e.target.value;twin=null;request(target)};
 $('gxLaws').onclick=e=>{
  const k=e.target.closest('button')?.dataset.law;
  if(k)reset({...config,[k]:!config[k]})
 };
 $('gxModes').onclick=e=>{if(e.target.dataset.mode)switchMode(e.target.dataset.mode)};
 $('gxTry').onclick=()=>switchMode({field:'shuffle',shuffle:'twin',twin:'field'}[mode]);
 $('gxTime').oninput=e=>seek(+e.target.value);
 $('gxPlay').onclick=()=>{
  if(playing){playback(false);return}
  playback(true);request(target===limit?0:target)
 };
 $('gxRestart').onclick=()=>{playback(true);request(0)};
 $('gxBack').onclick=()=>seek(Math.max(0,target-1));
 $('gxNext').onclick=()=>seek(Math.min(limit,target+1));
 $('gxSeed').onchange=e=>{
  if(e.target.value&&e.target.validity.valid)reset({...config,seed:+e.target.value});
  else e.target.value=config.seed
 };
 $('gxRoll').onclick=()=>reset({...config,seed:config.seed%999+1});
 for(const id of ['Feed','Fade'])$('gx'+id).oninput=e=>reset({...config,[id.toLowerCase()]:+e.target.value});
 $('gxReset').onclick=()=>sample(defaults.fade,24);
 $('gxSamples').onclick=samples;$('gxZoom').onclick=()=>zoom(!full);
 function trace(page=0,demo=false){
  playback(false);
  if(full)zoom(false);
  const c=demo==='repeat'?{...defaults,feed:32,fade:67}:demo?{...defaults,fade:65}:config;
  watch.show(c,demo?start(c):world,()=>picture(),n=>{
   if(demo){mode='field';key='recursion';reset(c,n)}
   else{switchMode('field');seek(n)}
  },page,demo,trace)
 }
 $('gxLife').onclick=$('gxTrack').onclick=()=>trace();
 $('gxInherit').onclick=()=>trace(1);
 $('gxCopy').onclick=()=>trace(2);
 $('gxRelay').onclick=()=>trace(3);
 $('gxLoop').onclick=()=>trace(4);
 $('gxSelection').onclick=()=>trace(5);
 $('gxEcosystem').onclick=()=>trace(6);
 $('gxHabitat').onclick=()=>trace(7);
 $('gxSense').onclick=()=>trace(8);
 $('gxInner').onclick=()=>trace(9);
 $('gxAgency').onclick=()=>trace(10);
 $('gxChoice').onclick=()=>trace(11);
 $('gxMotive').onclick=()=>trace(12);
 $('gxMeta').onclick=()=>trace(13);
 $('gxSubject').onclick=()=>trace(14);
 $('gxOther').onclick=()=>trace(15);
 $('gxCulture').onclick=()=>trace(16);
 $('gxIdea').onclick=()=>trace(17);
 $('gxInquiry').onclick=()=>trace(18);
 $('gxUnseen').onclick=()=>trace(19);
 $('gxNested').onclick=()=>trace(20);
 $('gxCausal').onclick=()=>trace(21);
 $('gxLawbirth').onclick=()=>trace(22);
 $('gxReality').onclick=()=>trace(23);
 $('gxFirst').onclick=()=>trace(24);
 $('gxLogic').onclick=()=>trace(25);
 $('gxHorizon').onclick=()=>trace(26);
 $('gxStill').onclick=()=>trace(27);
 $('gxShared').onclick=()=>trace(28);
 $('gxWe').onclick=()=>trace(29);
 $('gxSpark').onclick=()=>trace(30);
 $('gxReflex').onclick=()=>trace(31);
 $('gxPersist').onclick=()=>trace(32);
 $('gxFork').onclick=()=>trace(33);
 $('gxPast').onclick=()=>trace(34);
  $('gxNow').onclick=()=>trace(35);
  $('gxLocality').onclick=()=>trace(36);
 $('gxMethod').onclick=method;$('gxExplain').onclick=explain;
 for(const [id,fn] of [['Balance',balance],['HistoryLog',log],['Team',team]])$('gx'+id).onclick=()=>{if(!task)fn()};
 const watcher=new ResizeObserver(picture);
 watcher.observe($('gxMap'));watcher.observe($('gxChart'));
 document.addEventListener('keydown',e=>{
  if(!visible||$('dialog').open)return;
  if(e.key==='Escape'&&full)zoom(false);
  if(e.code==='Space'&&document.activeElement===document.body){e.preventDefault();$('gxPlay').click()}
 });
 document.addEventListener('visibilitychange',()=>{if(playing&&document.hidden)playback(false)});
 function activate(on){
  if(on===visible)return;
  visible=on;lab.hidden=!on;
  if(!on){cancelAnimationFrame(task);task=0;playback(false);zoom(false);return}
  controls();request(target)
 }
 return {activate,help,save,trace}
};
