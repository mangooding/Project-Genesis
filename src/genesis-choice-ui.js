(function(){
 'use strict';
 const {fit}=ConflictView.stars;
 const {defaults,run,traits,limit}=GenesisChoice;
 const {inspect,fork}=GenesisChoiceStudy;
 const $=id=>document.getElementById(id),sum=a=>a.reduce((m,n)=>m+n,0);
 const mint='#74eed4',dim='#9bb1ca',palette=[mint,'#ffbb78','#bc9fff','#73baff'];
 const letter=i=>i<0?'平局':'ABCD'[i];
 const tag=i=>'<b style="color:'+(palette[i]||dim)+'">'+letter(i)+'</b>';
 const pct=(n,d)=>d?(100*n/d).toFixed(1)+'%':'—';
 const val=n=>n.toFixed(3);
 const title=s=>'<h3>'+s+'</h3>',note=s=>'<p>'+s+'</p>';
 const btn=(id,s)=>'<button id="'+id+'">'+s+'</button>';
 const tools=s=>'<div class="gcTools">'+s+'</div>';
 const table=(head,rows)=>'<table><thead><tr>'+head.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(a=>'<tr>'+a.map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const stats=(...items)=>'<div class="gcStats">'+items.map(([v,s])=>'<div><strong>'+v+'</strong>'+s+'</div>').join('')+'</div>';
 const pages={race:'竞争现场',genes:'决策遗传',habit:'偏好与犹豫',plan:'规划与目的',will:'意志检验'};
 const desc={
  race:'每个方案从同一份内部状态出发。领先差先达到门槛的方案接管取材，实际流入再改变下一次竞争。',
  genes:'子代从零振动开始。环段仍会遗传和变异，控制竞争的三个参数也能独立传给后代。',
  habit:'同一回路会不会反复偏向某个方向？分开统计方向重复、领先换手和到时仍未拉开差距。',
  plan:'让另一个方案只执行一次。观察后续取材是否补回方向差距，以及哪条新生支系延续得更久。',
  will:'保留眼前的痕迹、端口残留和候选动作，只清空上轮的内部波。重新竞争，检验这次行动是否改变。'
 };
 const altered=r=>r.decision.unmutated!=null&&r.decision.unmutated!==r.decision.winner;
 const reverse=r=>r.decision.first>=0&&r.decision.first!==r.decision.winner;
 const wait=r=>r.decision.changes>=2;
 const depends=r=>r.decision.blank!==r.decision.winner;
 const filters={all:['全部选择',()=>true],change:['反复换手',wait],late:['首尾不同',reverse],gene:['变异改选',altered],inner:['依赖内波',depends],time:['到时裁决',r=>r.decision.timeout]};
 function text(c,x,y,s,col=dim,px=11,align='center'){
  c.fillStyle=col;c.font='500 '+px+'px system-ui, sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y)
 }
 function line(c,x,y,u,v,col,width=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=width;c.stroke()
 }
 function dot(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()
 }
 function chart(r,k){
  const z=fit($('gcTrace'));if(!z)return;
  const {w,h,c}=z;
  if(!r){text(c,w/2,h/2,'没有可比的竞争');return}
  const {leaders,scores,options}=r.decision,n=scores.length;
  const top=46,base=h-44,mid=(base+top)/2,step=(w-50)/n,X=i=>45+step*(i+.5);
  const max=Math.max(.01,Math.ceil(Math.max(...scores.flat().map(Math.abs))*100)/100);
  const Y=v=>mid-v/max*(mid-top);
  text(c,13,19,'相对激发',dim,11,'left');
  text(c,w-12,19,'第 '+(k+1)+' / '+n+' 拍  ·  '+(leaders[k]<0?'并列':letter(leaders[k])+' 领先'),palette[leaders[k]]||dim,12,'right');
  for(let j=-2;j<=2;j++){
   const y=Y(max*j/2);
   line(c,43,y,w-7,y,j?'#23354b':'#425973');
   if(j%2===0)text(c,37,y,j?(max*j/2).toFixed(2):'0',dim,10,'right')
  }
  for(let j=0;j<n;j++){
   const x=X(j),color=palette[leaders[j]]||dim;
   if(j===k){c.fillStyle=color+'12';c.fillRect(x-step*.44,top-8,step*.88,base-top+15)}
   line(c,x,top-7,x,base+6,j===k?color+'75':'#1b3145');
   text(c,x,h-11,j+1,dim,10);
   if(j<=k)text(c,x,h-27,leaders[j]<0?'=':letter(leaders[j]),color,12)
  }
  for(let i=0;i<options.length;i++){
   const col=palette[i];
   c.save();c.lineJoin='round';c.shadowColor=col+'98';c.shadowBlur=6;
   c.beginPath();
   for(let j=0;j<=k;j++)c.lineTo(X(j),Y(scores[j][i]));
   c.strokeStyle=col;c.lineWidth=2.3;c.stroke();c.restore();
   for(let j=0;j<=k;j++){
    const x=X(j),y=Y(scores[j][i]);
    if(k===j)dot(c,x,y,10,col+'32');
    dot(c,x,y,j===k?5:3.6,col);dot(c,x,y,1.65,'#071624')
   }
  }
 }
 function gapChart(branch){
  const z=fit($('gcGap'));if(!z)return;
  const {c,w,h}=z,a=branch.steps;
  const max=Math.max(1,...a.map(f=>f.gap||0)),X=i=>16+(w-32)*i/Math.max(1,a.length-1),Y=n=>h-21-(h-31)*n/max;
  const y=Y(a[0].gap/2);
  c.setLineDash([3,4]);line(c,8,y,w-8,y,'#93795c');c.setLineDash([]);
  for(const [i,f] of a.entries()){
   if(f.gap!==null){
    if(i)line(c,X(i-1),Y(a[i-1].gap),X(i),Y(f.gap),mint,1.8);
    dot(c,X(i),Y(f.gap),3,f.both?f.t===branch.recovered?'#ffbc73':mint:'#ff8787')
   }else text(c,X(i),h/2,'—','#5d6f82');
   if(i%2===0)text(c,X(i),h-8,f.t,dim,10)
  }
 }
 globalThis.installChoicePanel=function({analysis,config,downloadCSV,icon}){
  const std=Object.keys(GenesisModel.defaults).every(k=>config[k]===GenesisModel.defaults[k]);
  const cohort=GenesisSelection.origins(std?analysis.history[24]:undefined),root=$('gcPanel');
  root.innerHTML=
   '<div id="gcHead"><div id="gcPages">'+Object.entries(pages).map(([k,s])=>'<button data-page="'+k+'">'+s+'</button>').join('')+'</div>'+
   '<div id="gcNav"><select id="gcFilter" aria-label="筛选竞争记录"></select><button id="gcBack" aria-label="上一例">'+icon('prev')+'</button>'+
    '<input type="number" min="1" id="gcIndex" aria-label="样本编号"><span id="gcCount"></span><button id="gcMore" aria-label="下一例">'+icon('step')+'</button></div></div>'+
   '<div id="gcIntro"></div><div id="gcGrid"><div id="gcLeft"><div id="gcTop"><b id="gcFocus"></b><span id="gcResult"></span></div>'+
    '<canvas id="gcTrace" role="img" aria-label="各方案的逐拍相对激发量，点击定位"></canvas>'+
    '<div id="gcPlayer"><button id="gcPlay"></button><button id="gcPrev" aria-label="上一拍">'+icon('prev')+'</button>'+
    '<input id="gcTime" type="range" min="0" value="0" aria-label="竞争回放"><button id="gcNext" aria-label="下一拍">'+icon('step')+'</button>'+
    btn('gcReplay','从头回放')+'</div><div id="gcMoves"></div></div><div id="gcRight"></div></div>'+
   '<div id="gcBase"><div id="gcConfig"><label>种子<input id="gcSeed" type="number" min="1" max="9999"></label>'+
    '<label>每格材料<input id="gcStock" type="number" min="0" max="96"></label>'+
    '<label>遮光强度<input id="gcHaze" type="number" min="0" max="8" step=".5"></label>'+
    '<label>决策变异 ‰<input id="gcRate" type="number" min="0" max="1000"></label>'+
    '<label>子代参数<select id="gcMode"><option value="open">继承</option><option value="reset">重置</option></select></label></div>'+
    btn('gcReset','恢复默认')+btn('gcSave','导出选择')+'</div>'+
    '<details id="gcMethod"><summary>谁决定行动？怎样判断偏好、规划和意志？</summary>'+
    note('沿用四种回路、内部世界和动作副本。先取本格材料。从原有传导分配开始，把剩余请求数沿开放方向循环置换，去重后有 2 至 4 个方案才计作竞争。每个方案的请求总量相同，不能开启新方向。取材先后沿用生态系统的规则。')+
    note('各方案从同一份上轮振动出发，第一拍接收各自动作副本，随后无新输入。每拍计算取材端口占全环振动强度的比例，减去各方案均值，加上按惯性保留的上拍相对激发。第一与第二名之差达到门槛即执行，最多 10 拍，到时取最高者，并列才按种子打破。只有执行方案的波与真实材料流入延续到下一轮。内部拍不额外消耗世界轮次。')+
    note('起初三个决策参数相同。子代继承亲代参数，变异时随机一项在五档内移动一档。重置组每次出生都从初始值出发再变异。原有环段自身的变异率仍为 12‰。新生回路不继承亲代振动。默认优先展示曾把变异传给子代、首尾不同且反复换手的样本，统计覆盖全部记录。')+
    note('方向偏好按同一个体的相邻两次竞争计算，最多请求方向并列会中断。按各次候选等概率算出重复次数期望。换手忽略平局，至少两次换手是犹豫的行为指标。清空上轮波与还原变异都是固定当前状态的单次对照。')+
    note('规划只在首拍有唯一领先且最终改选时比较邻格当时可取的游离材料。强制替换则真正重跑世界，只换一次执行方案，继续演化最多 12 轮。只计该回路和从干预轮起由它新建的支系，排除旧子代及其后代。')+
    note('方向差距为两条路径上该个体从干预轮起累计请求的四向差值绝对值之和的一半。后续至少一轮双方都有请求且连续两轮存活、差距减半，才记录回落。哪条路径更好只供观察，回路没有看到库存、奖励或后代数。导出中的方向顺序为东、南、西、北。')+'</details>';
  const right=$('gcRight'),fields={seed:'gcSeed',stock:'gcStock',haze:'gcHaze',rate:'gcRate',mode:'gcMode'};
  let opts,trial,report,page='race',rows,row,k=0,timer=0,branch=null,control=null;
  const draw=()=>{
   if(!root.isConnected||root.hidden)return;
   chart(row,k);
   if(branch&&$('gcGap'))gapChart(branch)
  };
  const observer=new ResizeObserver(draw);observer.observe($('gcTrace'));
  function pause(){
   clearTimeout(timer);timer=0;
   if(!root.isConnected)return;
   $('gcPlay').innerHTML=icon('play');$('gcPlay').setAttribute('aria-label','播放竞争')
  }
  function dispose(){pause();observer.disconnect()}
  function race(){
   const d=row.decision,p=traits(trial.ancestry.get(row.id).code);
   const scores=d.scores[k].slice().sort((a,b)=>b-a),last=k+1===d.leaders.length;
   const over=last?(d.timeout?(d.tied?'到时并列，按种子打破平局':'到时仍未达门槛，取最高值'):'领先差达到门槛'):'竞争还在继续';
   return title('哪一个方案接管行动？')+
    stats([val(scores[0]-scores[1]),'当前领先差'],[val(p.gate),'执行门槛'])+
    '<div id="gcLeads">'+d.leaders.map((a,i)=>'<button data-beat="'+i+'" aria-label="定位第 '+(i+1)+' 拍" aria-pressed="'+(i===k)+'">'+(i<=k?tag(a):'·')+'</button>').join('')+'</div>'+
    note('依次显示每拍的领先者。'+over+'。')+
    (last?note('执行 '+tag(d.chosen)+'，向邻格发出 '+sum(row.action)+' 束请求。实际获得 '+sum(row.free)+' 粒游离材料，加上回路间转移共 '+sum(row.flow)+' 粒。'+(row.birth?'本轮成功繁衍。':row.live?'本轮存活。':'本轮解体。')):'')+
    title('全场 · '+trial.settings.rounds+' 轮')+
    stats([report.n,'实际竞争'],[report.reversed,'最终改选'],[report.timeout,'到时裁决'])+
    tools(btn('gcTurn','看反复换手')+btn('gcGoGene','追踪参数遗传'))
  }
  function genes(){
   const a=trial.ancestry.get(row.id),parent=trial.ancestry.get(a.parent),kids=report.children.get(a.id)||[],child=kids.find(x=>x.locus<0)||kids[0];
   const d=row.decision,labels=['非线性','惯性','门槛'];
   const entries=[parent,a,child].filter(Boolean).map(x=>{
    const p=traits(x.code);
    return ['#'+x.id,x.g,...[p.twist.toFixed(2),p.inertia.toFixed(1),val(p.gate)].map((v,i)=>x.locus===i?'<b>'+v+'</b>':v)]
   });
   return title('亲代、当前个体与一名子代')+
    table(['回路','代数',...labels],entries)+
    note((a.locus>=0?'#'+a.id+' 出生时，'+labels[a.locus]+'变动一档。固定本轮起始振动，单独撤销这次变异，胜者为 '+tag(d.unmutated)+'，实际是 '+tag(d.winner)+'。':'#'+a.id+' 出生时没有决策参数变异。')+
     (child?opts.mode==='reset'?'子代先重置为初始值。':child.locus<0?'#'+child.id+' 完整继承了三个参数。':'#'+child.id+' 也发生了变异。':'未观察到子代。'))+
    stats([report.mutations,'变异出生'],[report.passed,'变异亲代原样传下'],[report.switched,'局部改选次数'])+
    note('变异出生按个体计，局部改选按竞争次数计。高亮表示出生时发生变化的参数。')+
    tools(btn('gcMutant','定位变异改选')+btn('gcControl',opts.mode==='reset'?'对照正常遗传':'对照不传参数'))+
    (control?note('第 '+opts.rounds+' 轮，当前世界存活 '+trial.frames.at(-1).agents.length+' 个，切换传递方式后存活 '+control+' 个。单个世界的终点不足以判断哪种机制更有利。'):'')
  }
  function habit(){
   const p=report.preference,d=row.decision;
   return title('最多请求的方向会重复吗？')+
    table(['相邻选择 · '+p.n+' 对','重复次数','比例'],[['实际执行',p.repeat,pct(p.repeat,p.n)],
     ['等概率期望',p.expected.toFixed(1),pct(p.expected,p.n)],['清空上轮波',p.blank,pct(p.blank,p.n)]])+
    note('每次只比较同一个体的开放方向。方向偏向也可能来自端口布局、过去的形变和当地环境。')+
    title('是犹豫，还是来回振荡？')+
    stats([report.hesitant,'至少两次换手'],[report.reversed,'首拍与最终不同'])+
    note('本例领先者换了 '+d.changes+' 次。换手是可观测的波动，不能据此推断内心感受。')+
    tools(btn('gcTurn','看反复换手')+btn('gcTimeout','看到时裁决'))
  }
  function plan(){
   const d=row.decision;
   let html=title('多演化几拍，结果更好吗？')+
    stats([report.more,'游离材料更多'],[report.tied,'一样多'],[report.less,'更少'])+
    note('全场 '+report.reversed+' 次首拍有唯一领先且最终改选。收益按当时实际可取的游离材料计算，未参与竞争。')+
    '<div class="gcTools"><select id="gcOther" aria-label="强制执行的方案">'+d.options.map((a,i)=>i===d.chosen?'':'<option value="'+i+'">强制执行 '+letter(i)+(i===d.first?' · 首拍领先':'')+'</option>').join('')+'</select>'+
    btn('gcFork','重跑分支')+btn('gcFixed','固定样本')+'</div>';
   if(!branch)return html+note('固定样本取第 24 轮起首次首尾不同的选择，强制执行首拍领先者一次。观察接下来 12 轮的方向差距与存活支系。');
   const b=branch;
   return html+table(['第 '+b.end+' 轮','实际 '+letter(d.chosen),'强制 '+letter(b.option)],[
    ['当时游离材料',sum(row.free),sum(b.other.free)],['自身与新支系存活',b.base,b.alt]])+
    '<canvas id="gcGap" role="img" aria-label="两个分支累计请求方向差距"></canvas>'+
    note('累计方向差距从 '+b.steps[0].gap+' 束起，虚线为一半。'+(b.recovered?'第 '+b.recovered+' 轮确认差距连续两轮减半。':'未确认持续回落。')+
     (b.steps.some(x=>!x.both)?'分支有个体死亡后停止比较。':'')+'偏差缩小可能来自环境反馈，无法单凭它确认目标。')
  }
  function will(){
   const d=row.decision,actual=d.options[d.winner],other=d.options[d.blank];
   return title('相同环境下，内部状态能改变行动吗？')+
    table(['当前接触','胜者','东','南','西','北'],[['原状态',tag(d.winner),...actual],['清空上轮波',tag(d.blank),...other]])+
    note('当前个体的端口形变和决策参数相同。'+(depends(row)?'只抹去上轮波，胜出的请求分配就改变了。':'这一轮，两种状态下胜出的行动相同。'))+
    stats([report.internal,'全场改选'],[pct(report.internal,report.n),'占全部竞争'])+
    note('这能检验内部状态对行动的因果作用。所有选择仍受传播、门槛和并列规则约束，实验无法判定主观意愿。')+
    tools(btn('gcInternal','找依赖内波的行动')+btn('gcDoBlank','执行清空后的方案'))
  }
  function refresh(){
   const d=row.decision,atEnd=k===d.leaders.length-1;
   $('gcTime').value=k;
   $('gcResult').textContent=atEnd?'执行 '+letter(d.chosen):'演化中';
   $('gcMoves').innerHTML=table(['方案','东','南','西','北','相对激发'],d.options.map((v,i)=>[
    tag(i)+(atEnd&&d.chosen===i?' ✓':''),...v,val(d.scores[k][i])]));
   if(page==='race')right.innerHTML=race();
   draw()
  }
  function show(){
   pause();$('gcIntro').textContent=desc[page];
   for(const el of $('gcPages').children)el.setAttribute('aria-pressed',el.dataset.page===page);
   for(const id of ['gcSave','gcFilter','gcBack','gcMore','gcIndex','gcPlay','gcPrev','gcNext','gcTime','gcReplay'])$(id).disabled=!row;
   if(!row){
    $('gcFocus').textContent='没有发生多方案竞争';$('gcResult').textContent='';
    $('gcCount').textContent='/ 0';$('gcIndex').value='';$('gcMoves').innerHTML='';
    right.innerHTML=title('没有可比方案')+note('需要至少两个开放方向，且有两种以上不同分配。试试调整材料量或遮光强度。');draw();return
   }
   const d=row.decision,a=trial.ancestry.get(row.id);
   $('gcIndex').max=rows.length;$('gcIndex').value=rows.indexOf(row)+1;$('gcCount').textContent='/ '+rows.length;
   $('gcFocus').textContent='#'+row.id+' · 第 '+a.g+' 代 · 第 '+row.t+' 轮';
   $('gcTime').max=d.leaders.length-1;k=d.leaders.length-1;
   right.innerHTML=({race,genes,habit,plan,will})[page]();
   if(page==='genes')$('gcMutant').disabled=!report.switched;
   if(page==='will'){
    $('gcInternal').disabled=!report.internal;$('gcDoBlank').disabled=!depends(row)
   }
   if($('gcTurn'))$('gcTurn').disabled=!report.hesitant;
   if($('gcTimeout'))$('gcTimeout').disabled=!report.timeout;
   if(page==='plan'){
    $('gcFixed').disabled=!fixed();
    if(branch||reverse(row))$('gcOther').value=branch?.option??d.first
   }
   refresh()
  }
  const fixed=()=>report.rows.find(v=>v.t>=24&&v.t<54&&reverse(v));
  function load(r){row=r;branch=null;show()}
  function filter(key,r){
   if(!$('gcFilter').querySelector('[value="'+key+'"]:enabled'))return;
   $('gcFilter').value=key;rows=report.rows.filter(filters[key][1]);load(r||rows[0])
  }
  function compute(settings){
   pause();control=null;opts=settings;
   for(const [key,id] of Object.entries(fields))$(id).value=opts[key];
   trial=run(cohort,opts);report=inspect(trial);
   $('gcFilter').innerHTML=Object.entries(filters).map(([key,[label,fn]])=>'<option value="'+key+'" '+(report.rows.some(fn)?'':'disabled')+'>'+label+'</option>').join('');
   if(!report.n){rows=[];load(null);return}
   const featured=report.rows.find(v=>altered(v)&&wait(v)&&reverse(v)&&!v.decision.timeout&&
    opts.mode!=='reset'&&report.children.get(v.id)?.some(c=>c.locus<0));
   filter('all',featured||report.rows.find(v=>wait(v)&&reverse(v))||report.rows[0])
  }
  function rerun(v,i){
   pause();page='plan';
   if(v!==row){$('gcFilter').value='all';rows=report.rows;row=v}
   branch=fork(cohort,trial,v,i);show()
  }
  function seek(i){pause();k=Math.min(row.decision.leaders.length-1,Math.max(0,i));refresh()}
  function play(i){
   clearTimeout(timer);k=i;refresh();
   if(k===row.decision.leaders.length-1)return pause();
   $('gcPlay').innerHTML=icon('pause');$('gcPlay').setAttribute('aria-label','暂停竞争');
   timer=setTimeout(()=>play(k+1),590)
  }
  $('gcPages').onclick=e=>{const b=e.target.closest('[data-page]');if(b){page=b.dataset.page;show()}};
  $('gcFilter').onchange=e=>filter(e.target.value);
  $('gcIndex').onchange=e=>{
   if(e.target.validity.valid&&e.target.value)load(rows[+e.target.value-1]);
   else e.target.value=rows.indexOf(row)+1
  };
  $('gcBack').onclick=()=>load(rows[(rows.indexOf(row)-1+rows.length)%rows.length]);
  $('gcMore').onclick=()=>load(rows[(rows.indexOf(row)+1)%rows.length]);
  $('gcTime').oninput=e=>seek(+e.target.value);
  $('gcPrev').onclick=()=>seek(k-1);$('gcNext').onclick=()=>seek(k+1);
  $('gcReplay').onclick=()=>play(0);
  $('gcPlay').onclick=()=>timer?pause():play((k+1)%row.decision.leaders.length);
  $('gcTrace').onclick=e=>{
   if(!row)return;
   const rect=e.currentTarget.getBoundingClientRect();
   seek(Math.floor((e.clientX-rect.left-45)*row.decision.leaders.length/(rect.width-50)))
  };
  right.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   const id=b.id;
   if(b.dataset.beat!==undefined)seek(+b.dataset.beat);
   if(id==='gcGoGene'){page='genes';show()}
   const key={gcTurn:'change',gcTimeout:'time',gcMutant:'gene',gcInternal:'inner'}[id];
   if(key)filter(key);
   if(id==='gcFork')rerun(row,+$('gcOther').value);
   if(id==='gcFixed'){const v=fixed();rerun(v,v.decision.first)}
   if(id==='gcDoBlank')rerun(row,row.decision.blank);
   if(id==='gcControl'){
    if(control===null)control=run(cohort,{...opts,mode:opts.mode==='open'?'reset':'open'}).frames.at(-1).agents.length;
    show()
   }
  };
  for(const [key,id] of Object.entries(fields))$(id).onchange=e=>{
   const b=e.target;if(!b.value||!b.validity.valid){b.value=opts[key];return}
   compute({...opts,[key]:key==='mode'?b.value:+b.value})
  };
  $('gcReset').onclick=()=>{page='race';compute(defaults)};
  $('gcSave').onclick=()=>{
   const data=[['种子','每格材料','遮光强度','决策变异千分率','子代参数','轮次','个体','亲代','代数','出生轮','非线性','惯性','门槛','变异位点','候选分配 东南西北','逐拍领先者','逐拍相对激发','领先换手','到时裁决','到时并列','执行','清空上轮波','撤销变异','实际分配','游离材料','实际流入合计','存活','繁衍','强制方案','终点轮次','实际支系','对照支系','方向差距','回落确认']];
   for(const r of report.rows){
    const a=trial.ancestry.get(r.id),p=traits(a.code),d=r.decision,b=r===row?branch:null;
    data.push([opts.seed,opts.stock,opts.haze,opts.rate,opts.mode,r.t,r.id,a.parent,a.g,a.born,p.twist,p.inertia,p.gate,
     ['无','非线性','惯性','门槛'][a.locus+1],d.options.map(v=>v.join('/')).join(' | '),d.leaders.map(letter).join(' '),
     d.scores.map(v=>v.join('/')).join(' | '),d.changes,+d.timeout,+d.tied,letter(d.chosen),letter(d.blank),
     d.unmutated==null?null:letter(d.unmutated),r.action.join('/'),sum(r.free),sum(r.flow),+r.live,+r.birth,
     b?letter(b.option):null,b?.end,b?.base,b?.alt,b?.steps.map(v=>v.gap??'—').join('/'),b?.recovered])
   }
   downloadCSV('Genesis-Choice-'+opts.seed+'.csv',data)
  };
  compute(defaults);return {pause,dispose}
 }
})();
