(function(){
 'use strict';
 const {fit}=ConflictView.stars;
 const Z=GenesisMeta,U=GenesisSubject,$=id=>document.getElementById(id);
 const mint='#75efd5',violet='#ba9eff',gold='#ffc074',dim='#96aec6';
 const letter=i=>i<0?'并列':'ABCD'[i];

 const pages={
  inputs:['内在感知','连线、上一轮的竞争过程和更新规则同时传入内波。保留外界条件和全部候选，依次切断这三路输入，看谁会改变选择。'],
  match:['同体辨认','找两个同轮、同结构、年龄接近的个体。仅凭上一轮的内波，能把两份当前读数配回原来的个体吗？'],
  doubt:['质疑选择','有反馈和断开反馈时，首拍由同一方案领先。追踪上一轮的竞争痕迹是否让这个个体在后面几拍改变选择。'],
  lens:['重新定义','同一段内部活动还会改变将来怎样读取自己。只把三个通道的读取权重恢复到出生时，再比一次。'],
  swap:['互换读数','只在这一轮交换两份读数。记忆、读取权重、真实连线和环境都留在原处。下一轮起各自读取自己的状态。']
 };
 const btn=(id,s)=>'<button id="'+id+'">'+s+'</button>';
 const head=s=>'<h3>'+s+'</h3>',note=s=>'<p>'+s+'</p>';
 const tools=s=>'<div class="guTools">'+s+'</div>';
 const stats=(...pairs)=>'<div class="guStats">'+pairs.map(([v,s])=>'<div><strong>'+v+'</strong>'+s+'</div>').join('')+'</div>';
 const table=(header,rows)=>'<table><thead><tr>'+header.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const fmt=x=>x==null?'—':(x>0?'+':'')+x.toFixed(3);

 const colors=[mint,violet,gold],names=['内部连线','竞争过程','修订法则'];
 const changed=(a,b)=>Z.difference(a,b);
 const dirText=x=>x>0?'同体更近':x<0?'互换更近':'相同';
 const outcome=v=>v==null?'·':v?'异':'同';
 const pickLabel=(s,i)=>'<b style="color:'+colors[i]+'">'+s+'</b>';
 function drawField(row,k){
  const z=fit($('guTrace'));if(!z)return;
  const {w,h,c}=z;
  function label(x,y,s,col=dim,size=11,align='center'){
   c.textAlign=align;c.textBaseline='middle';c.font='500 '+size+'px system-ui,sans-serif';c.fillStyle=col;c.fillText(s,x,y)
  }
  if(!row){label(w/2,h/2,'暂无可比记录');return}
  const d=row.decision,n=d.field.length,wide=w>=415,cx=wide?w*.285:w*.5,cy=h/2;
  const R=Math.min(cy-29,cx-15),tau=2*Math.PI,step=tau/n;
  const pos=(i,r)=>[cx+r*Math.sin(i*step),cy-r*Math.cos(i*step)];
  const dot=(x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill()};
  const line=(a,b,col,width=1)=>{c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=col;c.lineWidth=width;c.stroke()};
  const haze=c.createRadialGradient(cx,cy,0,cx,cy,R*1.12);
  haze.addColorStop(0,'#18304d');haze.addColorStop(.85,'#122a4066');haze.addColorStop(1,'#10223800');
  dot(cx,cy,1.12*R,haze);
  // The three lanes share a site index. Bars point inward for negative
  // values and outward for positive values. White is the integrated field.
  const layers=[...U.channels.map(key=>d.packet[key]),d.field];
  for(let l=0;l<4;l++){
   const col=colors[l]||'#d6f4ff',r=R*(.97-l*.187),values=layers[l];
   c.beginPath();c.arc(cx,cy,r,0,tau);c.strokeStyle=col+'45';c.lineWidth=1;c.stroke();
   for(let i=0;i<n;i++){
    const v=values[i],p=pos(i,r+v*.085*R),q=pos(i+1,r+values[(i+1)%n]*.085*R);
    if(l!==3){
     line(pos(i,r),p,col+'a6',n>40?3:5);
     dot(...p,v===0?.9:1.65,v===0?col+'60':col)
    }
    line(p,q,col+(l===3?'dd':'72'),l===3?1.65:.94)
   }
  }
  line(pos(k,R*.32),pos(k,R*1.10),'#ffdf9e',1.4);
  for(let j=0;j<4;j++){
   const p=pos(k,R*(.97-j*.187+layers[j][k]*.085));
   dot(...p,4,'#0a1421');dot(...p,2.7,colors[j]||'#ecfaff')
  }
  label(cx,cy-8,'接点',dim,10);label(cx,cy+9,k+1,'#f3f9ff',16);
  label(cx,13,'外 → 内   ·   '+n+' 个接点');
  ['连线','竞争','规则','内波'].forEach((s,j)=>label(cx+(j-1.5)*46,h-12,s,colors[j]||'#effbff'));
  if(wide){
   const left=w*.595,right=w-18,mid=(left+right)/2;
   label(left,21,'同一接点上的信号','#dcecff',12,'left');
   const signals=[...layers.slice(0,3),d.memory,d.field];
   signals.forEach((a,i)=>{
    const y=h*(.20+i*.165),col=colors[i]|| (i===3?dim:'#f3fbff');
    label(left,y,[...names,'上轮内波','当前内波'][i],col,11,'left');
    label(right,y,fmt(a[k]),col,12,'right');
    c.fillStyle='#21344c';c.fillRect(left,y+11,right-left,5);
    c.fillStyle=col;c.fillRect(mid,y+11,a[k]*(right-mid),5);
    line([mid,y+8],[mid,y+19],'#a9c5e1')
   })
  }
  return {cx,cy,R,n}
 }
 globalThis.installSubjectPanel=function({analysis,config,downloadCSV,icon}){
  const std=Object.keys(GenesisModel.defaults).every(k=>config[k]===GenesisModel.defaults[k]);
  const cohort=GenesisSelection.origins(std?analysis.history[24]:undefined),root=$('guPanel');
  const fields={seed:['种子',1,9999,1],stock:['每格材料',0,96,1],haze:['遮光强度',0,8,.5],
   gain:['修订强度',0,12,.5],feedback:['反馈强度',0,1,.05]};
  root.innerHTML='<div id="guHead"><div id="guPages">'+Object.entries(pages).map(([k,[s]])=>
   '<button data-page="'+k+'">'+s+'</button>').join('')+'</div>'+
   '<div id="guNav"><select id="guFilter" aria-label="记录范围"></select><button id="guBack" aria-label="上一例">'+icon('prev')+'</button>'+
   '<input type="number" min="1" id="guIndex" aria-label="样本编号"><span id="guCount"></span><button id="guMore" aria-label="下一例">'+icon('step')+'</button></div></div>'+
   '<div id="guIntro"></div><div id="guGrid"><div id="guLeft"><div id="guTop"><b id="guFocus"></b><span id="guResult"></span></div>'+
   '<canvas id="guTrace" role="img" aria-label="同一接点的连线、竞争、规则与混合内波"></canvas>'+
   '<div id="guSite"><button id="guPrev" aria-label="上一接点">'+icon('prev')+'</button><span id="guNumber"></span>'+
   '<input type="range" id="guRange" min="1" aria-label="接点位置"><button id="guNext" aria-label="下一接点">'+icon('step')+'</button></div>'+
   '<div id="guMoves"></div></div><div id="guRight"></div></div>'+
   '<div id="guBase"><div id="guConfig">'+Object.entries(fields).map(([k,[name,min,max,step]])=>
   '<label>'+name+'<input id="gu-'+k+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'"></label>').join('')+'</div>'+
   btn('guReset','恢复默认')+btn('guSave','导出记录')+'</div>'+

   '<details id="guMethod"><summary>哪些能力是给定的？能据此认定有了「我」吗？</summary>'+
   note('每个接点读取当前连线符号、上一轮各拍激发沿端口分布的残留和规则角度的双曲正切。三路加权后叠加上轮内波及相邻点的传播。接点之间内波的转动改变下一轮的三个读取权重，权重平方和始终为 3。初生时各权重均为 1，既往内波清空。')+
   note('混合内波可以调节竞争时各端口的敏感度，还能改变当轮写入的痕迹、下一轮的规则角度。反馈为零时只观察，世界复现「自改法则」。没有向个体输入身份、归属、正确答案、奖惩或目标。读写通路和局部变化公式由模型给定。')+
   note('断开反馈只在这场竞争中关闭端口调节。逐路切断保留既有内波和另外两路。错位把三路读数同时沿环移动约三分之一圈。写入对照保留已执行的波和真实流入，只关掉当次直接写回。所有重赛由观察者执行，不改变原世界。')+
   note('同一轮按环段方向及端口逐一匹配。个体年龄至少三轮，按年龄再按编号相邻配对，相差不超过两轮。分别计算过去内波与本次原始读数逐点相加后的去均值余弦相似度，比较原配对与交换配对的均值。零方差不可比。相同个体可以在不同轮次入样。')+
   note('反转要求首拍有同一明确领先者，断开反馈和仅去掉上一轮竞争读数时它都最终胜出，实际选择却改变。重置读取只把权重暂时恢复为 1。交换实验默认在第 24 至 53 和第 72 至 101 轮各取首个可比配对，另可自由选样。干预后最多追踪 12 轮，原个体消失就停止比较。')+
   note('时间连续性和固定连线都可能产生同体相似。改选和重新分配权重是可观察的行为，无法单凭这些结果确认主观认识、怀疑或自我意识。')+'</details>';
  const right=$('guRight'),filter=$('guFilter');
  let trial,opts,report,control,branch,index=0,page='inputs',list=[],row,site=0,side=0,geo,timer=null;
  const draw=()=>{geo=drawField(row,site)};
  const observer=new ResizeObserver(draw);observer.observe($('guTrace'));
  function pause(){clearInterval(timer);timer=null;const b=$('guPlay');if(b)b.textContent='回放此生'}
  function dispose(){pause();observer.disconnect()}
  function displaySite(){
   const d=row.decision,k=site,w=U.weights(k,d.lens[k]);
   $('guRange').max=d.mesh.length;$('guRange').value=k+1;
   $('guNumber').textContent='接点 '+(k+1)+' / '+d.mesh.length;
   $('guMoves').innerHTML=table(['内部信号','此处读数','读取权重','整路切断后'],U.channels.map((key,i)=>[
    pickLabel(names[i],i),fmt(d.packet[key][k]),fmt(w[i]),letter(d.without[i])]))+
    note('接点 '+(k+1)+' 的内波从 '+fmt(d.memory[k])+' 变为 '+fmt(d.field[k])+'。沿外环点选接点，向外为正，向内为负。');
   $('guTrace').setAttribute('aria-label','接点 '+(k+1)+' 当前内波 '+fmt(d.field[k])+'，实选 '+letter(d.winner));
   draw()
  }
  function inputs(){
   const d=row.decision;
   return head('哪些内部信号改变了这次选择？')+
    table(['本轮条件','胜者','请求束数 · 东南西北'],[
     ['实际',d.winner],['断开反馈',d.silent],['三路错位',d.rotated],['恢复初生权重',d.neutral]
    ].map(([name,i])=>[name,letter(i),d.options[i].join(' / ')]))+
    note(d.after?'保持实际流入不变，关闭本轮直接写回，有 '+changed(d.after,d.passiveMesh)+' 条连线、'+changed(d.nextRule,d.passiveRule)+' 个规则角度与实际不同。':'本轮解体，没有后续写入。')+
    head('整场 · '+report.rows.length+' 次竞争')+
    stats([report.changed.length,'断开后改选'],[report.rotated.length,'错位后改选'],[report.redefined.length,'重置后改选'])+
    tools(btn('guPlay',timer?'暂停回放':'回放此生')+btn('guGoDoubt','看首拍反转'))+
    note('身份编号只供观察者追踪。内波接收接点上的局部变化，无法读取编号。')
  }
  const counts=a=>[a.filter(v=>v.all.delta>0).length,a.filter(v=>v.all.delta===0).length,a.length];
  function sides(pair){
   return tools([pair.a,pair.b].map((r,j)=>'<button data-side="'+j+'" aria-pressed="'+(j===side)+'">查看 #'+r.id+'</button>').join(''))
  }
  function match(pair){
   const [n,t,total]=counts(report.pairs);
   const alt=control&&counts(control);
   return head('#'+pair.a.id+' 与 #'+pair.b.id+' · '+dirText(pair.all.delta))+sides(pair)+
    table(['比较内容','同体','互换','相差'],['all',...U.channels].map((k,i)=>{
     const x=pair[k];return [i?names[i-1]:'合并读数',fmt(x?.own),fmt(x?.cross),fmt(x?.delta)]
    }))+
    stats([n+'/'+total,'同体更接近'],[t,'平局'])+
    (alt?note('关闭反馈后，同体更接近 '+alt[0]+' / '+alt[2]+' 对。两个世界的样本可以不同。'):
     tools(btn('guControl','同种子关闭反馈')+btn('guExchange','互换这一对')))+
    (alt?tools(btn('guExchange','互换这一对')):'')+
    note('比较由观察者完成。前一轮的连线和规则会延续到下一轮，仅凭匹配率还无法确认个体认识自己。')
  }
  function doubt(){
   const d=row.decision;
   const rowOf=(name,leaders)=>'<div class="guLane"><span>'+name+'</span>'+Array.from({length:10},(_,i)=>
    '<i class="'+(i>=leaders.length?'absent':leaders[i]!==d.first?'on':'')+'">'+
    (i>=leaders.length?'·':leaders[i]<0?'=':letter(leaders[i]))+'</i>').join('')+'</div>';
   const leads=d.silentScores.map(a=>{
    const top=Math.max(...a);
    return a.filter(x=>top-x<=1e-10).length===1?a.indexOf(top):-1
   });
   const reversal=report.revision.includes(row);
   return head('从首拍到最终决定')+
    '<div id="guBranch">'+rowOf('实际',d.leaders)+rowOf('断开',leads)+'</div>'+
    note('每格是这一拍的领先者。等号表示并列，圆点表示已经停止。')+
    stats([letter(d.winner),'最终选择'],[letter(d.without[1]),'去掉竞争读数'],[letter(d.silent),'断开全部反馈'])+
    note(reversal?'两边一开始都由 '+letter(d.first)+' 领先。只去掉上一轮竞争留下的读数，最终胜者也会回到 '+letter(d.first)+'。':'这一次没有满足共同领先后反转的全部条件。')+
    head('整场 · '+report.contest.length+' 次依赖竞争读数')+
    note('其中 '+report.revision.length+' 次共同领先后反转。改选能由上一次竞争的痕迹引起，尚不能说明它有意识地怀疑自己。')
  }
  function lens(){
   const d=row.decision,k=site,w=U.weights(k,d.lens[k]),future=d.nextLens&&U.weights(k,d.nextLens[k]);
   return head('接点 '+(k+1)+' 怎样重新分配敏感度？')+
    table(['信号','出生','当前','写回后'],names.map((name,i)=>[pickLabel(name,i),'1.000',fmt(w[i]),fmt(future?.[i])]))+
    note('三个权重的平方和保持为 3。负权重会让同一信号产生相反作用。'+(future?'':'本轮解体，没有下一轮权重。'))+
    stats([letter(d.winner),'实际选择'],[letter(d.neutral),'恢复初生权重'])+
    note('只将全环读取权重重置一次，保留原有记忆、输入、连线、法则和方案。'+(d.winner===d.neutral?'胜者不变。':'胜者改变。'))+
    head('整场 · '+report.redefined.length+' 次重置后改选')+
    note('这说明读取自身的方式能影响下一次选择。它并没有得到关于「我是谁」的定义。')
  }
  function swap(pair){
   let out=head('第 '+row.t+' 轮 · #'+pair.a.id+' ⇄ #'+pair.b.id)+sides(pair);
   if(!branch)return out+note('这两个个体的遗传环形状一致。只对调一次三路读数，随后让两个世界各自演化。')+
     tools(btn('guFork','交换一次 · 追踪至第 '+Math.min(row.t+12,trial.settings.rounds)+' 轮'))+
     note(filter.value==='probes'?'固定窗口在查看后果前取样。也可在右上角选「全部配对」。':'当前是自由选样，临近终点时可能不足 12 轮。');
   const alt=side?branch.right:branch.left,end=branch.steps.at(-1).sides[side];
   const lane=(name,key)=>'<div class="guLane"><span>'+name+'</span>'+branch.steps.map(v=>{
    const x=key?v.sides[side][key]:v.t;
    return '<i class="'+(x==null?'absent':x?'on':'')+'">'+(key==='changed'?outcome(x):x??'·')+'</i>'
   }).join('')+'</div>';
   return out+note('交换这一轮，#'+row.id+' 原本选择 '+letter(row.decision.winner)+'，交换后选择 '+letter(alt.decision.winner)+'。')+
    '<div id="guBranch" style="--n:'+branch.steps.length+'">'+lane('轮次')+lane('权重','lens')+lane('连线','links')+lane('规则','rules')+lane('行动','changed')+'</div>'+
    note('数字是两个世界中不同的接点数。圆点表示没有可比记录。只交换第一轮，后续差异也可能经过环境传回。')+
    stats([end.baseAlive?'仍在':'解体','第 '+branch.end+' 轮 · 原世界'],[end.altAlive?'仍在':'解体','互换后'])
  }
  function show(){
   const s=list[index];row=s?.a?(side?s.b:s.a):s;
   $('guIndex').value=list.length?index+1:'';$('guIndex').max=Math.max(1,list.length);
   $('guCount').textContent='/ '+list.length;$('guIndex').disabled=!row;
   $('guBack').disabled=index===0;$('guMore').disabled=index+1>=list.length;
   $('guSite').hidden=!row;
   if(!row){
    $('guFocus').textContent='暂无符合条件的记录';
    $('guMoves').innerHTML=$('guResult').textContent='';
    right.innerHTML=note('这场没有符合当前筛选条件的样本。可试试其他筛选、种子或恢复默认。');draw();return
   }
   const d=row.decision;
   $('guFocus').textContent='#'+row.id+'  ·  第 '+row.t+' 轮';
   $('guResult').textContent=letter(d.winner)+' 实选 / '+letter(d.silent)+' 断开反馈';
   displaySite();
   right.innerHTML=page==='inputs'?inputs():page==='match'?match(s):page==='swap'?swap(s):page==='doubt'?doubt():lens()
  }
  function select(i,keep=false){
   if(!keep)pause();
   index=Math.min(Math.max(0,i),Math.max(0,list.length-1));branch=null;side=0;
   const s=list[index],d=(s?.a||s)?.decision;
   if(d&&!keep){
    const ranks=d.field.map((v,i)=>page==='lens'?Math.abs(d.lens[i]):
     page==='doubt'?Math.abs(d.packet.contest[i]):Math.abs(v-d.memory[i]));
    site=ranks.indexOf(Math.max(...ranks))
   }
   show()
  }
  function pick(key,focus){
   filter.value=key;list=report[key];select(focus?list.indexOf(focus):0)
  }
  function visit(key,focus=null){
   page=key;
   for(const b of $('guPages').children)b.setAttribute('aria-pressed',b.dataset.page===key);
   $('guIntro').textContent=pages[key][1];
   const groups={inputs:{rows:'全部竞争',changed:'断开后改选',rotated:'错位后改选',rewrites:'改变写入'},
    match:{pairs:'全部配对'},doubt:{revision:'首拍反转',contest:'竞争痕迹改选',rows:'全部竞争'},
    lens:{redefined:'重置后改选',rows:'全部竞争'},swap:{probes:'固定窗口',pairs:'全部配对'}}[key];
   filter.innerHTML=Object.entries(groups).map(([k,s])=>'<option value="'+k+'">'+s+'</option>').join('');
   filter.disabled=filter.children.length===1;
   pick(focus?'pairs':filter.value,focus||(key==='inputs'?(report.revision[0]||report.changed[0]):null))
  }
  function compute(values){
   opts={...values};control=null;
   for(const k in fields)$('gu-'+k).value=opts[k];
   trial=U.run(cohort,opts);report=U.inspect(trial);
   visit(page)
  }
  $('guPages').onclick=e=>{if(e.target.dataset.page)visit(e.target.dataset.page)};
  filter.onchange=()=>pick(filter.value);
  $('guIndex').onchange=e=>select(Math.trunc(+e.target.value)-1);
  $('guBack').onclick=()=>select(index-1);$('guMore').onclick=()=>select(index+1);
  function move(k){
   if(!row)return;
   const n=row.decision.mesh.length;site=(k+n)%n;show()
  }
  $('guPrev').onclick=()=>move(site-1);$('guNext').onclick=()=>move(site+1);
  $('guRange').oninput=e=>move(+e.target.value-1);
  $('guTrace').onclick=e=>{
   if(!geo)return;
   const {cx,cy,R,n}=geo,rect=e.currentTarget.getBoundingClientRect();
   const dx=e.clientX-rect.left-cx,dy=e.clientY-rect.top-cy;
   const distance=Math.hypot(dx,dy);
   if(distance>=R*.30&&distance<=R*1.2)move(Math.round(n*Math.atan2(dx,-dy)/(2*Math.PI)))
  };

  right.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.side!=null){side=+b.dataset.side;show()}
   if(b.id==='guGoDoubt')visit('doubt');
   if(b.id==='guExchange')visit('swap',list[index]);
   if(b.id==='guControl'){
    control=opts.feedback?GenesisSubjectStudy.survey(U.run(cohort,{...opts,feedback:0})).pairs:report.pairs;show()
   }
   if(b.id==='guPlay'){
    if(timer){pause();return}
    filter.value='rows';list=report.rows;
    const track=[];
    list.forEach((v,i)=>{if(v.id===row.id)track.push(i)});
    let pos=0;
    const tick=()=>{
     select(track[pos++],true);
     if(pos===track.length)pause()
    };
    timer=setInterval(tick,900);tick()
   }
   if(b.id==='guFork'){branch=U.fork(cohort,trial,list[index]);show()}
  };
  for(const key in fields)$('gu-'+key).onchange=e=>{
   const b=e.target;if(!b.value||!b.validity.valid){b.value=opts[key];return}
   compute({...opts,[key]:+b.value})
  };
  $('guReset').onclick=()=>{page='inputs';compute(U.defaults)};

  $('guSave').onclick=()=>{
   const data=[['种子','每格材料','遮光','修订强度','反馈强度','轮次','个体','亲代','连线','竞争过程','法则','上轮内波','当前内波','读取角度','下轮读取角度','候选 东南西北','逐拍领先者','实际','断开反馈','错位','去连线读数','去竞争读数','去法则读数','恢复初生权重','共同领先后反转','直接改写连线数','直接改写规则数','配对个体','同体相似度','互换相似度','交换后选择','分支终点','读取权重差','后续连线差','后续规则差','行动分歧']];
   const pairs=new Map(),events=new Set(report.revision);
   for(const p of report.pairs){pairs.set(p.a,[p,p.b.id,0]);pairs.set(p.b,[p,p.a.id,1])}
   const vector=v=>v?'值 '+v.map(x=>x.toFixed(5)).join('/'):'';
   for(const r of report.rows){
    const d=r.decision,[p,other,j]=pairs.get(r)||[],fork=p===list[index]?branch:null;
    const series=k=>fork?fork.steps.map(s=>{const v=s.sides[j][k];return v==null?'—':+v}).join('/'):'';
    data.push([opts.seed,opts.stock,opts.haze,opts.gain,opts.feedback,r.t,r.id,trial.ancestry.get(r.id).parent,
     ...U.channels.map(k=>vector(d.packet[k])),vector(d.memory),vector(d.field),vector(d.lens),vector(d.nextLens),
     d.options.map(v=>v.join('/')).join(' | '),d.leaders.map(letter).join('/'),letter(d.winner),letter(d.silent),letter(d.rotated),
     ...d.without.map(letter),letter(d.neutral),+events.has(r),d.after?changed(d.after,d.passiveMesh):'',
     d.nextRule?changed(d.nextRule,d.passiveRule):'',other,p?.all.own,p?.all.cross,
     fork?letter((j?fork.right:fork.left).decision.winner):null,fork?.end,series('lens'),series('links'),series('rules'),series('changed')])
   }
   downloadCSV('Genesis-Subject-'+opts.seed+'.csv',data)
  };
  compute(U.defaults);return {pause,dispose}
 }
})();
