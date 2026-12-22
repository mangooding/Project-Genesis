globalThis.installIdentity=function(options,labs){
 'use strict';
 const {icon,open,close,downloadCSV,names,palette,badge}=options;
 const {existence,will}=labs,$=id=>document.getElementById(id);
 const M=IdentityModel,paint=IdentityView.scene($('idScene')),label=RelationView.label;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const titles={particles:'原始粒子',memory:'记忆',ties:'关系',will:'意志',continuous:'过程连续'};
 const fields=Object.keys(titles),content=['memory','ties','will'];
 const modes={stay:'留在甲',move:'移给乙',copy:'复制',erase:'抹去'};
 const cases=[
  ['换尽全身，还是我吗？','甲逐颗换掉全部粒子，乙用旧粒子重建。先看过程连续，再改看原始粒子。','stay',['continuous']],
  ['两个我醒来','双方拥有相同的记忆、关系和意志。再加一项判据，谁会胜出？','copy',content],
  ['无人继承的过去','一口气替换全部粒子。甲的延续在何处中断？把方式切回逐颗替换。','stay',['continuous'],true],
  ['我去了另一边','粒子、记忆、关系、意志都交给乙，甲仍在运行。再勾上过程连续会怎样？','move',['particles',...content]],
  ['忘记一生之后','随着粒子替换抹去全部记忆，但保留关系和意志。只凭记忆还能找到原来的我吗？','stay',['memory'],false]
 ];
 const criterionText=keys=>keys.map(k=>titles[k]).join('、');
 const particleNames=world=>world.particles.map(label).join('、')||'无';
 const records=world=>world.memory.map(([beat,v])=>`${beat} 拍 ${ExistenceView.fmt(v)}`).join('，')||'无';
 const links=world=>world.ties.map(([a,b,s])=>`${label(a)}${s>0?'—':'↔⁻'}${label(b)}`).join('，')||'无';
 let source,origin,k,instant,policies,criteria,sim,judgment,active=false,running=false,frame,started;
 const action=()=>criteria.length===1&&criteria[0]==='particles'?'continuous':'particles';
 function sample(){
  const edges=Array.from({length:12},(_,i)=>[i,(i+5)%12,1]);
  const signal=LawsModel.simulate({edges,mask:1,gain:.9}).positive;
  return {edges,records:signal.map((v,i)=>[i+1,v]),goal:'light'}
 }
 function evaluate(count){
  const result=M.simulate({source,k:count,instant,policies});
  const verdict=criteria.length?M.judge(result,source,criteria):null;
  return {result,verdict}
 }
 function verdictName(v){
  if(!v)return '请先选择判据';
  if(v.missing.length)return '缺少原始证据';
  if(v.a&&v.b)return '两个世界都符合';
  if(!v.a&&!v.b)return '没有世界符合';
  return v.a?'甲继承了身份':'乙继承了身份'
 }
 function explain(){
  if(!judgment)return '勾选至少一项。可以用不同的判据审视同一次替换。';
  if(judgment.missing.length)return `读入的样本缺少${criterionText(judgment.missing)}，无法核对。可以改选其他判据。`;
  if(judgment.a&&judgment.b)return `双方都完整保留了${criterionText(criteria)}。这些条件无法选出唯一的继承者。`;
  if(criteria.length===1&&criteria[0]==='continuous'){
   if(instant&&k===12)return '甲在一次替换中失去了全部旧粒子。乙从空位开始重建，两边都没有延续原来的过程。';
   if(!k)return '甲仍是起初的世界，乙还没有粒子。点播放键，看看换完最后一颗时发生了什么。';
   return instant?`甲仍保留 ${12-k} 颗原粒子。一次换完 12 颗，连续性才会中断。`:
    `甲每次只换一颗，相邻两步总有 11 颗粒子相同。${k===12?'乙拿到了全部原粒子，却是从空位开始重建的。':'乙正用拆下的原粒子重新组装。'}`
  }
  if(criteria.length===1&&criteria[0]==='particles'){
   return k===12?'12 颗原粒子全部到了乙。切回过程连续，看看同一次替换会得到什么答案。':
    k?`甲还有 ${12-k} 颗，乙拿到了 ${k} 颗。没有一方集齐全部原粒子。`:'12 颗原粒子都还在甲。'
  }
  if(!judgment.a&&!judgment.b){
   const fail=side=>criteria.find(key=>!M.judge(sim,source,[key])[side]);
   return `甲未满足「${titles[fail('a')]}」，乙未满足「${titles[fail('b')]}」。试试少选一项。`
  }
  return `${judgment.a?'甲':'乙'}完整保留了${criterionText(criteria)}。只有勾选的特征参与这次判断。`
 }
 function draw(flight){if(active&&sim)paint(sim,source,judgment,flight)}
 function switchPlay(){
  $('idPlay').innerHTML=icon(running?'pause':'play');
  $('idPlay').setAttribute('aria-label',running?'暂停替换':instant?'同时替换全部粒子':k===12?'重放替换过程':'继续替换')
 }
 function stop(){
  running=false;cancelAnimationFrame(frame);switchPlay();draw()
 }
 function render(){
  ({result:sim,verdict:judgment}=evaluate(k));
  $('idSource').textContent=origin;$('idCount').value=k;
  $('idProgress').textContent=`已换 ${k} / 12`;
  $('idCount').setAttribute('aria-valuetext',`替换 ${k} 颗，共 12 颗`);
  $('idPrev').disabled=!k;$('idNext').disabled=k===12;
  $('idPaceNote').textContent=instant?'滑块设定一次换掉的数量，播放时一次换完。':'甲每次换一颗新粒子，乙用拆下的原粒子重建。';
  $('idAim').textContent=`初始意志 · ${will.namesOf[source.goal]}`;
  for(const b of $('idPace').children)b.setAttribute('aria-pressed',(b.dataset.pace==='batch')===instant);
  for(const b of $('idPolicies').querySelectorAll('button'))b.setAttribute('aria-pressed',policies[b.dataset.key]===b.dataset.mode);
  for(const key of fields){
   const check=$('idCheck-'+key),on=criteria.includes(key);
   check.checked=on;
   const row=check.closest('tr'),match=M.judge(sim,source,[key]);
   row.classList.toggle('idOn',on);
   for(const [i,side] of ['a','b'].entries()){
    const cell=row.cells[i+1],world=sim[side],v=match[side];
    const total=key==='particles'?12:key==='memory'?source.records.length:key==='ties'?source.edges.length:1;
    const n=key==='will'||key==='continuous'?Number(v):world[key].length;
    cell.textContent=!total?'无样本':key==='will'?(v?will.namesOf[world.will]:'无'):key==='continuous'?
      (v?'连续':side==='b'?'另起':'中断'):`${n} / ${total}`;
    cell.classList.toggle('idMatch',v);
    cell.style.setProperty('--fraction',(total?n*100/total:0)+'%')
   }
  }
  $('idFinding').textContent=verdictName(judgment);
  $('idReason').textContent=explain();
  $('idSwitch').textContent='只看'+titles[action()];
  $('idScene').setAttribute('aria-label',`甲有 ${12-k} 颗原粒子和 ${k} 颗新粒子。乙收回 ${k} 颗原粒子。${verdictName(judgment)}。`);
  switchPlay();draw()
 }
 function tick(now){
  if(!running||!active)return;
  if(document.hidden||$('dialog').open){stop();return}
  const elapsed=(now-started)/(instant?1250:720);
  if(elapsed>=1){
   k=instant?12:k+1;started=now;
   if(k===12)running=false;
   render()
  }else if(!reduced.matches)draw({from:k,to:instant?12:k+1,p:elapsed});
  if(running)frame=requestAnimationFrame(tick)
 }
 $('idPlay').onclick=()=>{
  if(running){stop();return}
  if(instant||k===12)k=0;
  running=true;started=performance.now();render();frame=requestAnimationFrame(tick)
 };
 function seek(n){stop();k=Math.max(0,Math.min(12,n));render()}
 function begin(i){
  const [title,,mode,keys,batch]=cases[i];
  source=sample();origin=title;instant=!!batch;criteria=keys.slice();
  policies={memory:i===4?'erase':mode,ties:mode,will:mode};seek(12)
 }
 $('idPrev').onclick=()=>seek(k-1);$('idNext').onclick=()=>seek(k+1);
 $('idCount').oninput=e=>seek(+e.target.value);
 $('idReset').onclick=()=>begin(0);
 $('idLoad').onclick=()=>{
  const s=existence.snapshot(),aim=will.intent();
  source={records:s.records,edges:s.edges,goal:aim.goal};
  origin=`09 甲 · 第 ${aim.round} 轮　11 ${label(s.observer)} · ${s.t} 拍`;seek(k)
 };
 $('idPace').onclick=e=>{
  if(!e.target.dataset.pace)return;
  instant=e.target.dataset.pace==='batch';seek(k)
 };
 $('idPolicies').innerHTML=content.map(key=>`<div class="idRow"><b>${titles[key]}</b>
  <div class="segments" role="group" aria-label="${titles[key]}的去向">${Object.entries(modes).map(([mode,text])=>`<button data-mode="${mode}" data-key="${key}">${text}</button>`).join('')}</div></div>`).join('');
 $('idPolicies').onclick=e=>{
  const {key,mode}=e.target.dataset;
  if(key){policies[key]=mode;seek(k)}
 };
 $('idTable').tBodies[0].innerHTML=fields.map(key=>`<tr><th scope="row"><label><input type="checkbox" id="idCheck-${key}">${titles[key]}</label></th><td></td><td></td></tr>`).join('');
 $('idTable').onchange=()=>{
  criteria=fields.filter(key=>$('idCheck-'+key).checked);render()
 };
 $('idSwitch').onclick=()=>{criteria=[action()];render()};
 function zoom(){
  const full=document.body.classList.toggle('idFull');
  $('idZoom').setAttribute('aria-label',full?'退出放大':'放大两个世界');
  $('idZoom').innerHTML=icon(full?'shrink':'expand')
 }
 $('idZoom').onclick=zoom;
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('dialog').open&&document.body.classList.contains('idFull'))zoom()
 });
 $('idCases').onclick=()=>{
  stop();
  open('同一性 · 思想实验','star','<div class="qStories" id="idStories">'+cases.map(([title,desc],i)=>`<button data-case="${i}"><b>0${i+1}</b><span>${title}<small>${desc}</small></span>${icon('right')}</button>`).join('')+'</div><p class="fine">选择实验会恢复默认样本，停在全部替换完成时。点击播放可从头观看。</p>');
  $('idStories').onclick=e=>{const b=e.target.closest('button');if(b){close();begin(+b.dataset.case)}}
 };

 $('idInventory').onclick=()=>{
  stop();
  const entries=[{particles:Array.from({length:12},(_,i)=>i),memory:source.records,ties:source.edges,will:source.goal},sim.a,sim.b];
  const lists=entries.map((world,j)=>`<h3>${['起点','甲 · 延续体','乙 · 重建体'][j]}</h3>
   <p>原粒子　${particleNames(world)}<br>意志　${will.namesOf[world.will]||'无'}<br>记忆　${records(world)}<br>关系　${links(world)}</p>`).join('');
  open('核对来源 · 已换 '+k+' 颗','catalog',`<p class="fine">${origin}。原粒子按 A0 至 A5、B0 至 B5 的次序替换。「↔⁻」表示反相连线，零读数也算一条记忆。</p>${lists}`,590)
 };
 function method(){
  return `<h3>完整保留与过程连续</h3>
   <p>原始粒子要逐颗相同，记忆要保留每条记录的拍号与读数，关系要保留所有连线和正负号，意志只比较起初选定的目标。没有可用的记忆或关系样本时，勾选该项会报告缺少证据。</p>
   <p>这里规定，延续原来的运行过程需要相邻两步至少共用一颗粒子。甲逐颗更换时，每一步都留下 11 颗。若一次换完，甲的过程就此中断。乙从空位新建，没有继承甲的运行过程。</p>`
 }
 $('idProof').onclick=()=>{
  stop();
  const table=fields.map(key=>{
   const single=M.judge(sim,source,[key]);
   return `<tr><th>${criteria.includes(key)?'✓ ':''}${titles[key]}</th><td>${verdictName(single)}</td></tr>`
  }).join('');
  open('同一性 · 查看判定','identity',`<div class="noticebox">${verdictName(judgment)}。${explain()}</div>
   <h3>只按一项来判断</h3>
   <table id="idProofTable"><thead><tr><th>当前勾选 ✓</th><th>单项结果</th></tr></thead><tbody>${table}</tbody></table>
   <p class="fine">主实验要求同时满足所有勾选的判据。改变判据不会移动粒子或改写任何记录。</p>${method()}`,550)
 };
 $('idTeam').onclick=()=>{
  stop();
  const rows=[
   ['逐颗清点',`甲还保留 ${12-k} 颗原粒子，乙拿到 ${k} 颗。无论怎样复制记忆，原粒子的总数始终是 12。`],
   ['同样的终点','把进度拉到最右，单选「过程连续」，切换逐颗和同时替换。如果只检查最终的材料，能发现差别吗？'],
   ['缺少记录',source.records.length?`原样本有 ${source.records.length} 条记忆，其中 ${source.records.filter(r=>r[1]===0).length} 条记录了零振幅。记得没有光，仍然是一段记忆。`:'第 11 维没有留下可用的读数。无法验证的相同，不能当作已验证的相同。'],
   ['复制与移交','复制能让甲和乙同时拥有相同的记录。移交会让甲失去已给乙的那一份。试着只改记忆的去向。'],
   ['唯一的我','如果两个世界都记得同一生，也想要同一个未来，哪一条判据有资格让其中一个失去「我」的名字？']
  ];
  open('五位研究者 · 同一性','group',rows.map(([title,text],i)=>`<div class="iReview" style="--tone:${palette[i]}">${badge(i)}<div><b>${names[i]} · ${title}</b><p>${text}</p></div></div>`).join(''),540)
 };
 function help(){
  stop();
  open('同一性维度 · 谁还是原来的我？','identity',`<div class="noticebox">先点播放。看着甲换掉 12 颗粒子，乙用原粒子重建。终点处点「只看原始粒子」，再切回「只看过程连续」。两次判定之间，两个世界都没有改变。</div>
   <h3>读图</h3><p>金色是原粒子，青色是新粒子，空心圆是乙尚未填满的位置。紫色短弧代表记忆，内部连线代表保留的关系，中心亮点表示原来的意志。滑块选择替换总数。逐颗替换时沿途每一步都发生，同时替换时从初始状态一次换到选定数量。</p>
   <h3>记忆、关系和意志去哪里？</h3>
   <p>每项都可以留在甲、移给乙、复制给双方或抹去。记忆按先后顺序分配到十二次替换中。关系连接的是位置，两个端点都换过时才处理这条关系。意志在第 12 颗换完时处理。改变去向会从起点重算到当前进度。</p>
   ${method()}
   <h3>读取其他维度</h3><p>默认样本由十二颗粒子组成，沿用 08 的传播规则，记录 B0 的十二拍。读入后，意志取自 09 甲当前的目标，记忆与关系取自 11「中途消失」这一行在当前拍保留的观察记录和连线。保留本页的进度和判断设置，原实验不受影响。</p>
   <p class="fine">判据是这个虚构世界的约定。它们可以选出一个、两个或零个继承者。导出包含当前设置下所有替换数量的分项记录。</p>`,595)
 }
 function save(){
  const rows=[['样本','替换方式','替换数','当前进度','世界','原粒子','原粒子数','记忆拍号与读数','关系连线','意志目标','过程连续','记忆去向','关系去向','意志去向','勾选判据','判定','初始记忆','初始关系','初始意志']];
  for(let n=0;n<=12;n++){
   const {result,verdict}=evaluate(n);
   for(const key of ['a','b']){
    const world=result[key];
    rows.push([origin,instant?'同时':'逐颗',n,n===k?'是':'',key==='a'?'甲':'乙',particleNames(world),world.particles.length,
     JSON.stringify(world.memory),JSON.stringify(world.ties),will.namesOf[world.will]||'无',world.continuous?'是':'否',
     ...content.map(f=>modes[policies[f]]),criterionText(criteria),verdictName(verdict),JSON.stringify(source.records),JSON.stringify(source.edges),will.namesOf[source.goal]])
   }
  }
  downloadCSV('Genesis-Identity.csv',rows)
 }
 function activate(on){
  active=on;$('identityLab').hidden=!on;
  if(!on){stop();if(document.body.classList.contains('idFull'))zoom();return}
  if(!source)begin(0);else draw()
 }
 new ResizeObserver(()=>draw()).observe($('idScene'));
 function snapshot(){
  if(!sim)begin(0);
  return structuredClone({a:sim.a,b:sim.b,k})
 }
 return {activate,help,save,snapshot}
};
