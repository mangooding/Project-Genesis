(function(){
 'use strict';
 function jobs(){
  const V=GenesisUnseen;
  let w,p,cohort;
  return function work({kind,settings,origins,index}){
   if(kind!=='run')return V.fork(cohort,w,p.all[index],kind);
   cohort=origins;
   w=V.run(cohort,settings);p=V.inspect(w);
   return p
  }
 }
 const V=GenesisUnseen,$=id=>document.getElementById(id);
 const mint='#78eed5',violet='#c2adff',gold='#ffca87',dim='#96b0ce',ice='#e0eeff';
 const hex=n=>n.toString(16).padStart(2,'0').toUpperCase();
 const phi=n=>'Φ '+hex(n),name=i=>'甲乙'[i],letter=i=>'ABCD'[i];
 const read=n=>n.toString(2).padStart(2,'0'),sense=code=>read(V.glimpse(code));
 const head=s=>'<h3>'+s+'</h3>',note=s=>'<p>'+s+'</p>';
 const action=(k,s)=>'<button data-do="'+k+'">'+s+'</button>';
 const group=s=>'<div class="uxTools">'+s+'</div>';
 const focus=(s,on)=>on?'<em>'+s+'</em>':s;
 const stats=(...items)=>'<div class="uxStats">'+items.map(([v,k])=>'<div><strong>'+v+'</strong>'+k+'</div>').join('')+'</div>';
 const table=(cols,rows)=>'<table><thead><tr>'+cols.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(r=>'<tr>'+r.map(s=>'<td>'+s+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const pct=(v,n)=>n?(100*v/n).toFixed(1)+'%':'—';
 const pages={
  unseen:['未见之物','同一次接收，生命内部展开甲、乙两个世界。各自演化 12 步后，末态可以影响宿主的真实选择。用时间轴回看每一步。',
   {privateEffects:'从未接收且改选',privateOnly:'未写入也未接收',witnesses:'未写入且改选',absent:'始终未写入',realized:'后来才写入',unseen:'此前未写入',changed:'撤去会改选',probes:'固定窗口',all:'全部推演'}],
  law:['另一套法则','保持同一个内部起点。左边按生命生成的法则演化，右边只换回它的基础法则。两边都不再读取外部信息。',
   {lawAction:'换法则会改选',lawShift:'法则改变末态',all:'全部推演'}],
  math:['数学猜想','只看前 8 步，寻找能完整重复的最短周期。锁定猜想后再看最后 4 步，并用同一个周期检验另一个内部世界。',
   {cycles:'非恒定周期',broken:'外推失败',portable:'可跨世界检验',constants:'始终同形',all:'全部推演'}],
  origin:['起源之谜','把生命前两次接收时的局部读数，当作它最早的两段经验。两个内部世界能否从不同起点解释同一段过去？',
   {roots:'有第三次可核对',split:'第三步预测分歧',origins:'两种起源都吻合',pairs:'全部成对推演'}],
  pulse:['造物之问','观察者只在右侧世界的某一步注入一次扰动。若内部只能看见东、南两个方向的正负，它能发现外界介入吗？',
   {hidden:'隐蔽干预',exposed:'可见干预',all:'全部推演'}]
 };
 function paint(tracks,k,labels,page,pulse){
  const v=ConflictView.stars.fit($('uxMap'));if(!v||!tracks)return;
  const {c,w,h}=v,tiny=w<385;
  function text(x,y,s,col=dim,n=11,align='center'){
   c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.font='500 '+n+'px system-ui,sans-serif';c.fillText(s,x,y)
  }
  function line(x,y,a,b,col,size=1){
   c.strokeStyle=col;c.lineWidth=size;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
  }
  function circle(x,y,r,col,fill=false){
   c.beginPath();c.arc(x,y,r,0,Math.PI*2);
   if(fill){c.fillStyle=col;c.fill()}else{c.lineWidth=1;c.strokeStyle=col;c.stroke()}
  }
  const h0=h-108,cy=h0*.51,R=Math.min(w*.18,(h0-61)/2);
  const dx=(w-32)/13,grid=h0+15;
  line(w/2,14,w/2,h0-8,'#263a50');
  tracks.forEach((track,j)=>{
   const x=w*(.25+.5*j),tone=j?violet:mint,a=track[k],code=V.encode(a);
   text(x,16,labels[j],tone,tiny?11:12);
   const g=c.createRadialGradient(x,cy,2,x,cy,R*1.16);
   g.addColorStop(0,tone+'30');g.addColorStop(1,'#09142300');circle(x,cy,R*1.16,g,true);
   for(let i=1;i<=3;i++)circle(x,cy,i*R/3,'#2b4159');
   const xy=(i,r)=>[x+Math.cos(i*Math.PI/4)*r,cy+Math.sin(i*Math.PI/4)*r];
   for(let i=0;i<8;i++){
    line(x,cy,...xy(i,R),'#293d52');
    const vertical=i===2||i===6;
    const [sx,sy]=xy(i,vertical?R-7:R+9);
    text(sx+(vertical?11:0),sy,i%2?'·':'东南西北'[i/2],dim,tiny?9:10)
   }
   // Cardinal axes are the current four amplitudes. The in-between
   // positions are the four delayed amplitudes from the same trajectory.
   const point=(a,i)=>xy(i,R*(.18+.8*Math.abs(a[i%2?4+(i>>1):i>>1])));
   for(let t=Math.max(0,k-5);t<=k;t++){
    c.beginPath();
    for(let i=0;i<8;i++){
     const p=point(track[t],i);
     if(!i)c.moveTo(...p);else c.lineTo(...p)
    }
    c.closePath();c.strokeStyle=t===k?tone:tone+'36';c.lineWidth=t===k?1.5:.85;c.stroke();
    if(t===k){c.fillStyle=tone+'22';c.fill()}
   }
   for(let i=0;i<8;i++){
    const z=a[i%2?4+(i>>1):i>>1],p=point(a,i),col=z>0?mint:violet;
    circle(...p,4.4,col+'45',true);circle(...p,2.2,col,true)
   }
   circle(x,cy,2.5,gold,true);
   text(x,h0-10,phi(code)+'   ·   '+sense(code),ice,13);
   const y=grid+32*j;
   track.forEach((values,t)=>{
    for(let b=0;b<8;b++){
     c.globalAlpha=.47+.53*Math.min(1,Math.abs(values[b]));
     c.fillStyle=values[b]>0?mint:violet;
     c.fillRect(16+dx*t+1,y+b*3.25,dx-2,2.55)
    }
    c.globalAlpha=1;
    if(j===1)text(16+dx*(t+.5),y+39,t===0?'初':String(t),k===t?gold:dim,10)
   })
  });
  line(13,h0+3,w-13,h0+3,'#2b3b51');
  c.strokeStyle=gold;c.lineWidth=1.35;c.strokeRect(16+dx*k,grid-3,dx,64);
  const divider=page==='math'?9:page==='pulse'?pulse.step:null;
  if(divider)line(16+dx*divider,grid-6,16+dx*divider,grid+61,gold,1.6);
  return {dx,grid}
 }
 globalThis.installUnseenPanel=function({analysis,config,downloadCSV,icon}){
  const std=Object.keys(GenesisModel.defaults).every(k=>config[k]===GenesisModel.defaults[k]);
  const origins=GenesisSelection.origins(std?analysis.history[24]:undefined),root=$('gxUnseenPanel');
  const fields={seed:['种子',1,9999,1],duration:['留存轮数',1,120,1],freedom:['法则偏移',0,1,.05],
   projection:['想象反馈',0,1.5,.05],plasticity:['规则可塑性',0,1,.05]};
  root.innerHTML='<div id="uxHead"><div id="uxPages">'+Object.entries(pages).map(([k,v])=>'<button data-page="'+k+'">'+v[0]+'</button>').join('')+
   '</div><div id="uxNav"><select id="uxFilter" aria-label="样本范围"></select><button id="uxPrev" aria-label="上一例">'+icon('prev')+'</button>'+
   '<input id="uxIndex" type="number" min="1" aria-label="样本序号"><span id="uxCount"></span><button id="uxNext" aria-label="下一例">'+icon('step')+'</button></div></div>'+
   '<div id="uxIntro"></div><div id="uxBusy" role="status"></div><div id="uxGrid" hidden><div id="uxLeft"><div id="uxFocus"></div>'+
   '<canvas id="uxMap" role="img" aria-label="两个内部世界的十二步推演"></canvas>'+
   '<div id="uxPlayer"><button id="uxPlay" aria-label="播放或暂停">▶</button><button id="uxBefore" aria-label="上一步">'+icon('prev')+'</button>'+
   '<input id="uxRange" aria-label="推演步数" type="range" min="0" max="12"><button id="uxAfter" aria-label="下一步">'+icon('step')+'</button><span id="uxTime"></span></div>'+
   '<div id="uxKey">青点为正，紫点为负。半径表示振幅，斜向点保留前一步。下方每列是一帧，八行记录正负，编号旁两位只显示东、南。</div>'+
   '</div><div id="uxRight"></div></div>'+
   '<div id="uxBase"><div id="uxConfig">'+Object.entries(fields).map(([k,[s,min,max,step]])=>'<label>'+s+
   '<input id="ux-'+k+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'"></label>').join('')+'</div>'+
   '<button id="uxReset">恢复默认</button><button id="uxSave" disabled>导出推演</button></div>'+
   '<details id="uxMethod"><summary>这里的「不存在」指什么？怎样区分想象、猜想与证据？</summary>'+
   note('每次接收后，前一轮内部推演的余波、当前内波、思想和判断矩阵组成两组起点，并各自改变四向耦合。推演中只使用起点和生成的法则。前后两步的四向振幅共八个正负位，沿用地表形态的编号。两条末态共同参与当轮选择，外部档案和检验结果不参与计算。')+
   note('地表指全部写入记录，直接接收指在内部推演前已被接收的八位形态。整场未见只限本次模拟与这两个通道，允许内部重复出现。后来出现不等于由想象创造。固定窗口取第 24–53、72–101 轮各首次可比较接收的甲世界。关闭想象反馈可复现上一层。')+
   note('每条轨迹前八步完整匹配的最短周期须在 1 至 4 内。排除恒定后再检验末四步。迁移检验只把周期长度带给同一次接收的另一世界，用对方前八步末尾的模板预测，剔除训练段相同或对方恒定的情形。统计由观察者完成。')+
   note('起源检验每个生命只取第二次可观察接收时内生的两个世界，对照前两次接收前内波东、南的正负。两个起点的编号和矩阵都不同、且都符合前两次读数才算并存。第三次可比接收只用于核对，缺失不补。前两次是回看，起点不是实际出生记录。')+
   note('外部扰动是观察者另做的实验，只在副本内向一个方向加入一次振幅。两位和八位读出都可能漏掉连续数值的变化。能看到差异也不能据此判断原因具有意图。模型中没有数字概念、神灵、创世故事或相信它们的奖励。')+'</details>';
  const right=$('uxRight'),filter=$('uxFilter');
  let report,opts,task,branch,page='unseen',index=0,list=[],item,e,tracks,labels,geo,step=12,timer=null,pulse,reveal=false;
  const sibling=v=>report.all[v.index^1];
  function pause(){clearInterval(timer);timer=null;$('uxPlay').textContent='▶'}
  function seek(t){
   if(!tracks)return;
   step=Math.max(0,Math.min(12,t));
   $('uxTime').textContent=step?'第 '+step+' 步':'起点';
   $('uxBefore').disabled=!step;$('uxAfter').disabled=step===12;$('uxRange').value=step;
   $('uxMap').setAttribute('aria-label','第 '+step+' 步，'+tracks.map((v,i)=>labels[i]+' '+phi(V.encode(v[step]))).join('，'));
   geo=paint(tracks,step,labels,page,pulse)
  }
  const observer=new ResizeObserver(()=>seek(step));observer.observe($('uxMap'));
  function compare(){
   const b=sibling(e);
   labels=['内部世界 '+name(e.branch),'内部世界 '+name(b.branch)];
   tracks=[V.trace(e.world),V.trace(b.world)];
   if(page==='law'){
    labels=['生成法则 · '+name(e.branch),'基础法则'];
    tracks[1]=V.trace({...e.world,law:e.baseLaw})
   }
   if(page==='pulse'){
    labels=['封闭推演','单次外力'];
    tracks[1]=V.trace(e.world,pulse)
   }
   if(page==='math')labels=['提出周期 · '+name(e.branch),'迁移检验 · '+name(b.branch)];
   seek(step)
  }
  function unseen(){
   const a=e.first==null?'整场没有写入':e.first<e.t?'第 '+e.first+' 轮已有':e.first===e.t?'同轮才写入':'第 '+e.first+' 轮才写入';
   return head('形态 '+phi(e.code)+' 在哪里出现过？')+
    table(['观察范围','结果'],[['本轮直接接收',phi(e.input)],['内部起点 → 末态',phi(e.initial)+' → '+phi(e.code)],['地表记录',a],['整场直接接收',e.received?'曾经接收':'从未接收']])+
    stats([letter(e.winner),'实际选择'],[letter(e.world.off),'移除'+name(e.branch)+'的反馈'],[letter(e.quiet),'移除两路反馈'])+
    group(action('remove',task?'正在重放…':'移除一次 · 追踪后果')+action('sibling','查看另一世界'))+
    note('本场 '+report.all.length+' 次推演中，'+report.privateOnly.length+' 次末态既未写入地表，也未被任何生命直接接收。其中 '+report.privateEffects.length+' 次单独移除这一路反馈会改选。')+
    note('另有 '+report.realized.length+' 次末态在之后才首次写入。两类均按推演计数，同一形态可以重复出现。')
  }
  function matrix(s,v){
   return '<div><div class="uxMatrix">'+v.map(x=>'<span style="background:rgba('+(x>=0?'59,193,170':'161,106,235')+','+(.08+Math.min(1,Math.abs(x))*.55)+')">'+x.toFixed(1)+'</span>').join('')+'</div>'+s+'</div>'
  }
  function law(){
   const diff=e.world.codes.findIndex((v,i)=>v!==V.encode(tracks[1][i+1]));
   return head('从同一个 '+phi(e.initial)+' 出发')+
    '<div class="uxMatrices">'+matrix('生成法则',e.world.law)+matrix('基础法则',e.baseLaw)+'</div>'+
    table(['观察量','生成法则','基础法则'],[['末态',phi(e.code),phi(e.world.fixed)],['宿主选择',letter(e.winner),letter(e.world.common)]])+
    note(diff<0?'十二步的八位形态相同，连续振幅仍可能不同。':'两条轨迹在第 '+(diff+1)+' 步首次出现不同形态。矩阵颜色和数字表示四个方向之间的耦合。')+
    group((diff>=0?action('diff','跳到首次分歧'):'')+action('fixed',task?'正在重放…':'换回一次 · 追踪后果'))+
    note('本场 '+report.lawShift.length+' 次更换法则会改变末态，'+report.lawAction.length+' 次进一步改变当轮选择。只替换这一路的反馈，保留原来的内部记忆。')
  }
  function math(){
   const p=e.period,v=report.cycles,j=report.portable;
   const rate=(a,k,key)=>pct(a.reduce((s,b)=>s+b[k][key],0),a.length*4);
   let s=head(!p?'前八步没有找到短周期':p.p===1?'前八步是同一个形态':'前八步提出的猜想 · 周期 '+p.p);
   if(p){
    const predicted=(v,i)=>v[8-p.p+i%p.p];
    const row=(v,k)=>[k,...v.slice(8).map((x,i)=>focus(hex(x),x===predicted(v,i)))];
    const predict=v=>[0,1,2,3].map(i=>hex(predicted(v,i)));
    const a=e.world.codes,b=sibling(e).world.codes;
    s+=table(['末四步',9,10,11,12],[['世界'+name(e.branch)+' · 预测',...predict(a)],row(a,'实际'),...(e.transfer?[['迁移 · 预测',...predict(b)],row(b,'对方实际')]:[])])+
     note('青色表示命中。原世界命中 '+p.correct+' / 4 步。'+(e.transfer?'只带走周期长度，另一个世界命中 '+e.transfer.correct+' / 4 步。':'此例没有进入跨世界检验。'))
   }
   return s+head('本场非恒定周期 · 盲测命中率')+
    table(['检验','轨迹数','最短周期','固定两步','沿用末步'],[['自身',v.length,...['correct','two','baseline'].map(k=>rate(v,'period',k))],
     ['迁移',j.length,...['correct','two','baseline'].map(k=>rate(j,'transfer',k))]])+
    note('金线右侧四步不参与猜想。找周期的是观察者。规律可以来自振荡，不能据此断言生命理解了数。')
  }
  function origin(){
   const {a,b,record}=item;
   const guess=i=>[i+1,sense(a.world.codes[i]),sense(b.world.codes[i]),i===2&&!reveal?'待揭晓':record[i]?read(record[i].sample):'无记录'];
   return head('两个起点，同一段过去？')+
    table(['局部经验','世界甲','世界乙','实际读数'],[['起点',phi(a.initial),phi(b.initial),'未知'],guess(0),guess(1),...(reveal?[guess(2)]:[])])+
    note('读数只取东、南两个方向。第 '+record[0].t+'、'+record[1].t+' 轮是这个生命最早两次可比接收。'+
      (report.origins.includes(item)?'两组不同起点和法则都符合这两段经验。':'这一对未满足两种起源并存的条件。'))+
    group(action('reveal',reveal?'收起第三次':'核对第三次经验'))+
    (reveal?note(!record[2]?'没有观察到第三次接收。':('第 '+record[2].t+' 轮实际读数为 '+read(record[2].sample)+'。'+
     (V.glimpse(a.world.codes[2])===V.glimpse(b.world.codes[2])?'两者预测相同，这次读数无法在两者中作出区分。':
      (report.resolved.includes(item)?'只有世界'+(V.glimpse(a.world.codes[2])===record[2].sample?'甲':'乙')+'吻合。':'两种预测都落空。')))):'')+
    stats([report.origins.length,'两种起源并存'],[report.split.length,'第三步有分歧'],[report.resolved.length,'仅一个吻合'])+
    note('在 '+report.pairs.length+' 对推演中，预测有分歧且真的有第三次经验可核对的只有 '+report.roots.length+' 对。这里检验的是解释是否唯一。')
  }
  function impact(){
   const v=V.probe(e.world,pulse);
   const time=t=>t?'第 '+t+' 步':'未发现';
   const delta=tracks[0].reduce((d,a,i)=>Math.max(d,...a.map((x,j)=>Math.abs(x-tracks[1][i][j]))),0);
   return table(['两侧首次出现差异','观察结果'],[
    ['连续振幅最大差',delta.toFixed(4)],['全部八位形态',time(v.first)],['只读东、南两位',time(v.visible)]])+
    note(v.visible?'这个有限的观察者可以看出差异，仍无法仅凭差异判断外力来自谁。':v.first?'八位形态已经改变，但只凭这两位，十二步内无法区分两条历史。':
     delta?'连续振幅改变了，两种正负读数都没有察觉。':'没有施加扰动。')+
    note('默认实验在第 4 步把西向振幅加 1。本场 '+report.hidden.length+' 次改变了完整形态却没有改变两位读数，'+report.exposed.length+' 次两位读数也改变。上方调节只重放当前例。')
  }
  function pulseView(){
   return head('如果从外部拨动一次')+
    '<div id="uxPulse"><label>第几步<select id="uxTick">'+Array.from({length:12},(_,i)=>'<option '+(pulse.step===i+1?'selected':'')+'>'+(i+1)+'</option>').join('')+'</select></label>'+
    '<label>方向<select id="uxPort">'+[...'东南西北'].map((s,i)=>'<option value="'+i+'" '+(pulse.port===i?'selected':'')+'>'+s+'</option>').join('')+'</select></label>'+
    '<label>注入振幅 <output id="uxAmount">'+pulse.amount.toFixed(1)+'</output><input id="uxPush" type="range" min="-2" max="2" step=".1" value="'+pulse.amount+'"></label></div>'+
    group(action('zero','撤去外力')+action('standard','默认扰动')+action('go','定位干预步'))+
    '<div id="uxImpact">'+impact()+'</div>'
  }
  function result(){
   const lane=(s,key,live=false)=>'<b>'+s+'</b>'+branch.rows.map(r=>'<span class="'+(r[key]?live?'live':'hot':'')+'">'+
    (r[key]==null?'—':live?r[key]?'在':'亡':r[key]?'异':'同')+'</span>').join('');
   return head('第 '+e.t+' 轮 · '+(page==='law'?'换回基础法则':'撤去世界'+name(e.branch)+'的反馈'))+
    stats([letter(e.winner),'原选择'],[letter(branch.winner),'重放选择'])+
    '<div id="uxBranch" style="--n:'+branch.rows.length+'"><b>轮次</b>'+branch.rows.map(r=>'<span>'+r.t+'</span>').join('')+
    lane('原世界','live',true)+lane('重放后','alternate',true)+lane('行动','action')+lane('内波','field')+lane('推演','thought')+'</div>'+
    note('只改变一次推演末态对宿主的反馈。原来的内部推演和记忆保留。从下一轮起，生命和环境各自演化。')+
    note('存亡按轮末计算。其余行比较同一生命的当轮记录，横线表示无法配对。后续差异也可能由环境传递。')+group(action('back','返回当前样本'))
  }
  function show(){
   $('uxIndex').value=item?index+1:'';$('uxIndex').disabled=!item;
   $('uxIndex').max=Math.max(1,list.length);$('uxCount').textContent='/ '+list.length;
   $('uxPrev').disabled=index===0;$('uxNext').disabled=index+1>=list.length;
   $('uxLeft').hidden=!item;$('uxGrid').classList.toggle('uxEmpty',!item);
   if(!item){tracks=null;right.innerHTML=note('这次模拟没有符合条件的样本。可以切换观察范围或恢复默认。');return}
   $('uxFocus').innerHTML='第 '+e.t+' 轮 · #'+e.id+'<span>'+(page==='origin'?'第 2 次经验':'世界'+name(e.branch)+' · 末态 '+phi(e.code))+'</span>';
   compare();
   right.innerHTML=branch?result():({unseen,law,math,origin,pulse:pulseView})[page]()
  }
  function select(i){
   pause();index=Math.max(0,Math.min(list.length-1,i));item=list[index];
   e=item?.a||item;
   pulse={...V.probeDefaults};reveal=false;branch=null;
   step=page==='origin'?2:page==='pulse'?pulse.step:page==='math'?8:12;show()
  }
  function pick(k,i=0){filter.value=k;list=report[k];select(i)}
  function visit(k){
   page=k;$('uxIntro').textContent=pages[page][1];
   for(const b of $('uxPages').children)b.setAttribute('aria-pressed',b.dataset.page===page);
   const sets=Object.entries(pages[page][2]);
   filter.innerHTML=sets.map(([s,v])=>'<option value="'+s+'">'+v+'</option>').join('');
   pick(sets.find(([s])=>report[s].length)?.[0]||sets[0][0])
  }
  const calc=genesisCalculator(data=>{
   const operation=task;task=null;$('uxHead').inert=$('uxGrid').inert=false;
   if(operation==='run'){
    report=data;report.broken=report.cycles.filter(v=>!v.period.perfect);
    $('uxBusy').hidden=true;$('uxHead').hidden=$('uxGrid').hidden=$('uxSave').disabled=false;visit(page)
   }else{branch=data;show()}
  },message=>{
   task=null;$('uxBusy').hidden=false;$('uxBusy').textContent='计算中断，可恢复默认后重试。'+(message||'')
  },jobs);
  function compute(values){
   pause();opts={...values};report=item=e=branch=tracks=null;task='run';
   for(const k in fields)$('ux-'+k).value=opts[k];
   $('uxIntro').textContent=pages[page][1];$('uxBusy').textContent='正在演化 '+opts.rounds+' 轮，核对内部推演和外部记录…';
   $('uxBusy').hidden=false;$('uxGrid').hidden=$('uxHead').hidden=$('uxSave').disabled=true;
   calc.send({kind:'run',origins,settings:opts})
  }
  $('uxPages').onclick=ev=>{if(report&&ev.target.dataset.page)visit(ev.target.dataset.page)};
  filter.onchange=()=>pick(filter.value);
  $('uxIndex').onchange=ev=>select(Math.trunc(+ev.target.value)-1);
  $('uxPrev').onclick=()=>select(index-1);$('uxNext').onclick=()=>select(index+1);
  $('uxRange').oninput=ev=>{pause();seek(+ev.target.value)};
  $('uxBefore').onclick=()=>{pause();seek(step-1)};$('uxAfter').onclick=()=>{pause();seek(step+1)};
  $('uxMap').onclick=ev=>{
   if(!geo)return;
   const b=ev.currentTarget.getBoundingClientRect();
   if(ev.clientY-b.top>=geo.grid-8){pause();seek(Math.floor((ev.clientX-b.left-16)/geo.dx))}
  };
  $('uxPlay').onclick=()=>{
   if(timer){pause();return}
   if(step===12)seek(0);$('uxPlay').textContent='Ⅱ';
   timer=setInterval(()=>{seek(step+1);if(step===12)pause()},440)
  };
  right.oninput=ev=>{
   if(!ev.target.closest('#uxPulse'))return;
   pause();pulse={step:+$('uxTick').value,port:+$('uxPort').value,amount:+$('uxPush').value};
   step=pulse.step;compare();
   $('uxAmount').value=pulse.amount.toFixed(1);$('uxImpact').innerHTML=impact()
  };
  right.onclick=ev=>{
   const cmd=ev.target.closest('button')?.dataset.do;if(!cmd||task)return;
   pause();
   if(cmd==='sibling')return pick('all',e.index^1);
   if(cmd==='diff')return seek(1+e.world.codes.findIndex((v,i)=>v!==V.encode(tracks[1][i+1])));
   if(cmd==='go')return seek(pulse.step);
   if(cmd==='reveal'){reveal=!reveal;step=reveal?3:2}
   if(cmd==='standard'||cmd==='zero'){
    pulse=cmd==='standard'?{...V.probeDefaults}:{...pulse,amount:0};step=pulse.step
   }
   if(cmd==='back')branch=null;
   if(cmd==='remove'||cmd==='fixed'){
    task=cmd;$('uxHead').inert=$('uxGrid').inert=true;
    calc.send({kind:cmd,index:e.index})
   }
   show()
  };
  for(const k in fields)$('ux-'+k).onchange=ev=>{
   const b=ev.target;if(!b.value||!b.validity.valid){b.value=opts[k];return}
   compute({...opts,[k]:+b.value})
  };
  $('uxReset').onclick=()=>{page='unseen';compute(V.defaults)};
  $('uxSave').onclick=()=>{
   const data=[['种子','留存轮数','法则偏移','想象反馈','可塑性','轮次','宿主','世界','当轮输入','起点','12步形态','末态','首次地表写入','本场直接接收过','实际选择','撤去本路','撤去两路','基础法则末态','换法则选择','周期','命中数','迁移命中数','默认扰动八位分歧步','默认扰动两位分歧步','初始振幅','生成矩阵','基础矩阵']];
   for(const v of report.all){
    const w=v.world,a=V.probe(w);
    const vec=xs=>JSON.stringify(xs);
    data.push([opts.seed,opts.duration,opts.freedom,opts.projection,opts.plasticity,v.t,v.id,name(v.branch),phi(v.input),phi(v.initial),
     w.codes.map(hex).join('/'),phi(v.code),v.first,+v.received,letter(v.winner),letter(w.off),letter(v.quiet),phi(w.fixed),letter(w.common),
     v.period?.p,v.period?.correct,v.transfer?.correct,a.first,a.visible,vec(w.origin),vec(w.law),vec(v.baseLaw)])
   }
   downloadCSV('Genesis-Unseen-'+opts.seed+'.csv',data)
  };
  compute(V.defaults);
  return {pause,dispose(){pause();observer.disconnect();calc.stop()}}
 }
})();
