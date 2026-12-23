(function(){
 'use strict';
 const {fit}=ConflictView.stars;
 const O=GenesisOther,$=id=>document.getElementById(id);
 const mint='#75efd5',violet='#ba9eff',gold='#ffc074',dim='#96aec6';
 const dir='东南西北',letter=i=>i<0?'并列':'ABCD'[i];

 const pages={
  meet:['相遇','信号只能传到相邻格，隔一轮抵达。选一条传递路径，保留材料、内波和候选，只让其中一路静音。'],
  model:['他者模型','接收者只见到一串数值。沿这个方向学习变化后，它能推演出下一次信号吗？与直接重复刚收到的读数比较。'],
  empathy:['共情检验','同一处内波，分别在收到信号和单路静音时演化。哪一次更接近发送时的内波？两边都计入。'],
  speech:['语言检验','先观察 60 轮，再冻结解码方法。信号的正负能否帮助旁观者猜中发送者把更多请求投向了哪个轴？'],
  trust:['信任检验','只依据当时已有的预测记录，区分过去较容易预测和较难预测的方向。再观察接收者的选择受哪一侧影响更大。'],
  group:['群体传播','暂时切断一条路径，观察其他个体会不会改选。再单独替换接收者发出的下一段信号，隔离经由材料和环境传递的影响。']
 };
 const btn=(id,s)=>'<button id="'+id+'">'+s+'</button>';
 const head=s=>'<h3>'+s+'</h3>',note=s=>'<p>'+s+'</p>';
 const tools=s=>'<div class="gyTools">'+s+'</div>';
 const stats=(...pairs)=>'<div class="gyStats">'+pairs.map(([v,s])=>'<div><strong>'+v+'</strong>'+s+'</div>').join('')+'</div>';
 const table=(header,rows)=>'<table><thead><tr>'+header.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const sum=v=>v.reduce((a,b)=>a+b,0);
 const fmt=x=>x==null?'—':Math.abs(x)<.0005?'0.000':(x>0?'+':'')+x.toFixed(3);

 const {width:W,height:H}=GenesisSelection;
 const pct=(v,n)=>n?(100*v/n).toFixed(1)+'%':'—';
 const turn=e=>e.r?.decision&&e.r.decision.muted[e.dir]!==e.r.decision.winner;
 const diff=e=>Math.abs(e.before-e.target)-Math.abs(e.after-e.target);
 const axis=x=>x==='EW'?'东西':'南北';
 const key=(t,id)=>t+'|'+id;
 const avg=(a,f)=>a.length?(sum(a.map(f))/a.length).toFixed(4):'—';
 const raw=e=>Math.abs(e.actual-e.signal),err=e=>Math.abs(e.actual-e.prediction);
 const sides=e=>e.v?[e.v.id]:[e.from,e.to];
 const time=e=>e.v?.t??e.t;
 const colors=[mint,violet,'#8fc9ff',gold];
 function map(frame,links,item){
  const z=fit($('gyTrace'));if(!z)return;
  const {c,w,h}=z;
  function text(x,y,s,col=dim,size=11,align='center'){
   c.font='500 '+size+'px system-ui,sans-serif';c.textBaseline='middle';c.textAlign=align;c.fillStyle=col;c.fillText(s,x,y)
  }
  if(!frame){text(w/2,h/2,'暂无可比记录');return}
  const dx=(w-22)/W,dy=(h-51)/H,R=Math.min(dx,dy);
  const pos=cell=>[11+dx*(cell%W+.5),27+dy*(Math.floor(cell/W)+.5)];
  const dot=(x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill()};
  function line(a,b,color,width=1){
   c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  const [src,dst]=sides(item);
  for(let i=0;i<W*H;i++)dot(...pos(i),1.3,'#29425a');
  const drawEdge=(e,hot)=>{
   const [x,y]=pos(e.sourceCell),[u,v]=pos(e.cell);
   const a=Math.abs(x-u)>2*dx?Math.sign(x-u)*dx:u-x;
   const b=Math.abs(y-v)>2*dy?Math.sign(y-v)*dy:v-y;
   function beam(x,y){
    const mx=x+a*.55,my=y+b*.55;
    const col=hot?'#fff1ab':e.signal>=0?'#53d6bb66':'#af91f588';
    line([x,y],[x+a,y+b],col,hot?3.5:1+Math.abs(e.signal)*1.55);
    if(hot){
     const angle=Math.atan2(b,a);
     for(const sign of [-1,1])line([mx,my],[mx-R*.25*Math.cos(angle+sign*.75),my-R*.25*Math.sin(angle+sign*.75)],col,2)
    }
   }
   beam(x,y);
   if(x+a!==u||y+b!==v)beam(u-a,v-b)
  };
  if(dst)for(const e of links)drawEdge(e,false);
  for(const a of frame.agents){
   const [x,y]=pos(a.cell),color=colors[a.family%4];
   const radius=R*.26;
   dot(x,y,radius*1.75,color+'17');dot(x,y,radius,color+'43');
   c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.strokeStyle=color+'ac';c.lineWidth=1;c.stroke();
   dot(x,y,radius*.40,color)
  }
  if(item.group)for(const e of item.group.edges){
   const [x,y]=pos(e.cell);
   drawEdge(e,true);
   c.beginPath();c.arc(x,y,R*.38,0,Math.PI*2);c.strokeStyle=mint;c.lineWidth=2;c.stroke()
  }
  else if(dst)drawEdge(item,true);
  const horizontal=dst&&Math.floor(item.cell/W)===Math.floor(item.sourceCell/W);
  for(const [i,id] of sides(item).entries()){
   const [x,y]=pos(item.v?item.v.cell:i?item.cell:item.sourceCell),color=i?mint:gold;
   c.save();c.shadowBlur=12;c.shadowColor=color;dot(x,y,.36*R,color);c.restore();
   dot(x,y,.25*R,'#102132');dot(x,y,.125*R,color);
   let side=i?1:-1;
   if(!horizontal&&(x<62||x>w-62))side=x<62?1:-1;
   const px=Math.max(24,Math.min(w-24,horizontal?x:x+side*(26+R*.4)));
   const py=horizontal?y+side*(R*.4+11):y;
   c.fillStyle='#081421ef';c.fillRect(px-21,py-9,42,18);text(px,py,'#'+id,color)
  }
  text(12,13,'第 '+frame.t+' 轮末  ·  '+frame.agents.length+' 个体',dim,11,'left');
  text(w-12,13,dst?'下一轮抵达 '+links.length+' 路':'发送时刻',dim,11,'right');
  text(w/2,h-11,dst?'金色为发送者   →   青色为接收者':'高亮发送者  ·  每次发出只计一次',dim,11);
  return {pos,R}
 }
 globalThis.installOtherPanel=function({analysis,config,downloadCSV,icon}){
  const std=Object.keys(GenesisModel.defaults).every(k=>config[k]===GenesisModel.defaults[k]);
  const cohort=GenesisSelection.origins(std?analysis.history[24]:undefined),root=$('gyPanel');
  const fields={seed:['种子',1,9999,1],stock:['每格材料',0,96,1],haze:['遮光强度',0,8,.5],
   coupling:['传递强度',0,1.5,.05],feedback:['内部反馈',0,1,.05]};
  root.innerHTML='<div id="gyHead"><div id="gyPages">'+Object.entries(pages).map(([k,[s]])=>
   '<button data-page="'+k+'">'+s+'</button>').join('')+'</div>'+
   '<div id="gyNav"><select id="gyFilter" aria-label="记录范围"></select><button id="gyBack" aria-label="上一例">'+icon('prev')+'</button>'+
   '<input type="number" min="1" id="gyIndex" aria-label="样本编号"><span id="gyCount"></span><button id="gyMore" aria-label="下一例">'+icon('step')+'</button></div></div>'+
   '<div id="gyIntro"></div><div id="gyGrid"><div id="gyLeft"><div id="gyTop"><b id="gyFocus"></b><span id="gyResult"></span></div>'+
   '<canvas id="gyTrace" role="img" aria-label="各个体的位置和局部信号的传递路径"></canvas>'+
   '<div id="gySite"><button id="gyPlay" aria-label="回放时间轴">▶</button><button id="gyPrev" aria-label="上一轮">'+icon('prev')+'</button><span id="gyNumber"></span>'+
   '<input type="range" id="gyRange" min="1" aria-label="样本轮次"><button id="gyNext" aria-label="下一轮">'+icon('step')+'</button></div>'+
   '<div id="gyMoves"></div></div><div id="gyRight"></div></div>'+
   '<div id="gyBase"><div id="gyConfig">'+Object.entries(fields).map(([k,[name,min,max,step]])=>
   '<label>'+name+'<input id="gy-'+k+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'"></label>').join('')+'</div>'+
   btn('gyReset','恢复默认')+btn('gySave','导出记录')+'</div>'+


   '<details id="gyMethod"><summary>信号里有什么？怎样检验理解、信任与集体意识？</summary>'+
   note('每轮存续者的混合内波与竞争残留各自取均值，按 2.1 和 1.45 加权后经双曲正切压缩，只留下一个数，下一轮传给四邻。世界上下、左右相接。编号和真实内波只供观察者使用。没有词典、伙伴名单、关系奖励或合作指令。')+
   note('每个方向独立保留最近两次输入及局部系数。新读数抵达时，根据上次预测的偏差修订系数，拟合下一次的变化量。中断后清空。收到的数和第一步预测共同扰动该方向的接点，后两步只用于展示。传递强度调到零可复现「主体涌现」的行动。')+
   note('只比较已有至少两次历史预测、发送方随后又发出信号的场合。预测的是可观测的信号，隐藏的完整内部活动不可直接读取。内波接近按接收方与发送方发出时的均值绝对差计算，不能当作情感体验。')+
   note('语言检验按发送者的起源组，分别统计正、负信号和不看符号时的请求主轴。前 60 轮每组至少六条且有唯一多数才可解码，略过零信号、无竞争与轴向平局。第 61 轮起只检验原解码器。信任检验按同一接收方向至少三次以往绝对误差分组，检验单路静音是否改变胜者。')+
   note('固定窗口取第 24 至 53 轮、72 至 101 轮各首个接收方有竞争的样本，不按后果选取。分支只静音一次，往后最多八轮，第三方统计限干预前已存在且两边都有请求的个体。另在原世界仅替换接收者下一次广播，比较原世界下一轮的其他听者，包含当轮新生者。')+
   note('观察器不向模型提供配对、评分或解码结果。信号传播、预测或同步不能单独证明语言、信任、共情或集体意识。')+'</details>';
  const right=$('gyRight'),filter=$('gyFilter');
  let trial,opts,report,branch,index=0,page='meet',list=[],item,timer=null,geo,byTime,voice,relayEdge=null;
  const draw=()=>{
   const view=relayEdge||item;
   geo=map(view&&trial.frames[time(view)-(view.v?0:1)],view?byTime.get(time(view))||[]:[],view)
  };
  const observer=new ResizeObserver(draw);observer.observe($('gyTrace'));
  function pause(){clearTimeout(timer);timer=null;$('gyPlay').textContent='▶'}
  function dispose(){pause();observer.disconnect()}
  function meet(e){
   const d=e.r.decision;
   const cases=[['实际选择',d.winner],['只静音 #'+e.from,d.muted[e.dir]],['全部静音',d.quiet],['仅当前信号',d.raw],['重复当前信号',d.echo]];
   return head('来自'+dir[e.dir]+'侧的一个数')+
    stats([fmt(e.signal),'收到的信号'],[fmt(e.prediction),'对下一轮的估计'])+
    table(['条件','胜者','请求 · 东南西北'],cases.map(([name,i])=>[name,letter(i),d.options[i].join(' / ')]))+
    note('接收者不知道信号属于谁。模型只沿这个方向积累经验，当前已有 '+e.history+' 次历史预测。')+
    tools(btn('gyCut','追踪静音后果')+btn('gyGo','看他者模型'))+
    note('全场 '+report.rows.length+' 次竞争，全部静音后 '+report.changed.length+' 次改选。用重复读数替换预测，仅 '+report.beyond.length+' 次改选。')
  }
  function model(e){
   if(e.group){
    const a=report.collective,g=e.group;
    return head('同一段广播 · '+g.edges.length+' 个接收者')+
     table(['接收者','预测','绝对误差'],g.edges.map(v=>['#'+v.to,fmt(v.prediction),err(v).toFixed(4)])
      .concat([['合并预测',fmt(g.estimate),g.error.toFixed(4)]]))+
     note('实测 '+fmt(e.actual)+'。'+(g.better?'合并后比每个成员都准。':'至少有一个成员的预测和平均值一样准或更准。'))+
     head('整场 · '+a.length+' 组的平均绝对误差')+
     stats([avg(a,x=>x.individual),'个体'],[avg(a,x=>x.error),'合并'],[avg(a,x=>x.repeat),'沿用读数'])+
     note(a.filter(x=>x.better).length+' 组合并后严格优于所有成员。平均值由观察者计算，没有传给任何个体，不能由此推断共享意识。')
   }
   const a=report.forecast;
   return head('#'+e.to+' 对这个方向的内部推演')+
    table(['轮次','内推信号','事后实测','重复读数'],e.path.map((x,i)=>[
     e.t+i,fmt(x),fmt(voice.get(key(e.t+i,e.from))?.signal),fmt(e.signal)]))+
    note('不接收中间的新信号，用当前学到的系数连续推演三步。只有第一步会进入接收者本轮的内部活动。破折号表示发送者没有后续记录。')+
    head('整场 · '+a.length+' 次可比的一步预测')+
    stats([avg(a,err),'模型平均绝对误差'],[avg(a,raw),'重复读数误差'])+
    note('误差越小越准。只有方向上的历史经验，没有对方身份或未来行动。')+
    tools(btn('gyPool','比较多人预测'))
  }
  function empathy(e){
   const a=report.resonance,up=a.filter(v=>diff(v)>1e-10).length,down=a.filter(v=>diff(v)<-1e-10).length;
   return head('一次传递让内波更接近吗？')+
    table(['内波均值','强度','距发送者'],[
     ['发送时',fmt(e.target),'—'],['单路静音',fmt(e.before),Math.abs(e.before-e.target).toFixed(3)],
     ['实际接收',fmt(e.after),Math.abs(e.after-e.target).toFixed(3)]])+
    note('这次接收后，双方内波的距离'+(Math.abs(diff(e))<=1e-10?'没有变化。':(diff(e)>0?'缩短了 ':'增加了 ')+Math.abs(diff(e)).toFixed(3)+'。'))+
    head('整场 · '+a.length+' 次传递')+
    stats([up,'更近'],[down,'更远'],[a.length-up-down,'不变'])+
    note('发送信号本身就来自内波。简单的物理耦合也会造成接近，无法凭此判定接收者感受到了对方的体验。')
  }
  function speech(s){
   const {v,guess,truth,base}=s,a=report.language;
   const hits=k=>a.filter(x=>x[k]===x.truth).length;
   return head('信号能透露行动吗？')+
    stats([fmt(v.signal),'广播值'],[axis(truth),'实际主轴'])+
    table(['观察端解码','推测','本次'],[['起源组与正负号',guess],['只看起源组',base]].map(([name,x])=>[name,axis(x),x===truth?'命中':'未命中']))+
    head('第 61 至 120 轮 · '+a.length+' 条')+
    stats([pct(hits('guess'),a.length),'加入信号'],[pct(hits('base'),a.length),'不看信号'])+
    note('观察者尝试把正负号当作符号。只在未参与拟合的后半场检验。即使能猜中行动，也无法单独证明双方共享词义。')
  }
  function trust(e){
   const group=a=>[a.length,a.filter(turn).length,pct(a.filter(turn).length,a.length)];
   const d=e.r.decision;
   return head('过去 '+e.history+' 次预测 · '+(e.error<e.baseError?'优于重复':'未优于重复'))+
    stats([e.error.toFixed(4),'历史模型误差'],[e.baseError.toFixed(4),'历史重复误差'])+
    note('只静音这一路，#'+e.to+' 的选择'+(turn(e)?'从 '+letter(d.winner)+' 变为 '+letter(d.muted[e.dir])+'。':'仍然是 '+letter(d.winner)+'。'))+
    head('更容易预测的信号更有影响吗？')+
    table(['按过去误差分组','机会','改选','比例'],[['优于重复',...group(report.reliable)],['未优于重复',...group(report.unreliable)]])+
    note('分组只用本轮以前已能核对的预测误差。没有给任何个体预设信誉。两个方向的样本数和信号强度都可能不同。')
  }
  function group(e){
   const mode=filter.value==='probes'?'固定窗口':demo(e)?'事后选取的传播示例':'自由选样';
   let out=head(mode+' · 第 '+e.t+' 轮')+
    note('只让 #'+e.from+' 到 #'+e.to+' 的这次信号缺席，随后恢复正常传递。');
   if(!branch)return out+tools(btn('gyFork','静音一次 · 分出两个世界'))+
    note('第一项比较原有个体的行动。第二项回到原世界，只替换 #'+e.to+' 的下一次广播，检验其他接收者是否单凭信号就会改变行动。');
   const b=branch;
   const lane=(name,get)=>'<div class="gyLane"><span>'+name+'</span>'+b.steps.map(s=>{
    const v=get(s);
    return '<i class="'+(v==null?'absent':v?'on':'')+'">'+(v==null?'·':typeof v==='boolean'?(v?'异':'同'):v)+'</i>'
   }).join('')+'</div>';
   out+='<div id="gyBranch" style="--n:'+b.steps.length+'">'+lane('轮次',x=>x.t)+lane('接收者',x=>x.receiver)+lane('其他',x=>x.ids.length)+'</div>'+
    note('其他一行只统计分支前已存在的第三方中改变行动的个体数。圆点表示没有可比请求。')+head('第二次传递 · 单独替换广播');
   if(!b.relay)return out+note('没有可比的后续广播或第三方竞争。');
   const {before,after,ids,changed}=b.relay;
   return out+note('#'+e.to+' 发出的信号由 '+fmt(before)+' 换成 '+fmt(after)+'，其余条件保持原样。')+
    note('第 '+(e.t+1)+' 轮有 '+ids.length+' 个可比的其他接收者。'+(changed.length?changed.map(id=>'#'+id+
     (trial.ancestry.get(id).born===e.t?'（新生）':'')).join('、')+' 改变了选择。':'没有出现改选。'))+
    tools(btn('gySource','首次传递')+ids.map(id=>'<button data-recipient="'+id+'" aria-pressed="'+(relayEdge?.to===id)+'">查看 #'+id+'</button>').join(''))+
    note('这里也包括新生者。信号能传递影响，不能据此认定整个群体有统一体验。')
  }
  function demo(e){
   return e&&opts.seed===37&&e.t===10&&e.from===72&&e.to===94&&Object.keys(O.defaults).every(k=>opts[k]===O.defaults[k])
  }
  function show(){
   item=list[index];
   $('gyIndex').value=list.length?index+1:'';$('gyIndex').max=Math.max(1,list.length);
   $('gyCount').textContent='/ '+list.length;$('gyIndex').disabled=!item;
   $('gyBack').disabled=index===0;$('gyMore').disabled=index+1>=list.length;
   $('gySite').hidden=!item;
   if(!item){
    $('gyFocus').textContent='暂无符合条件的记录';
    $('gyMoves').innerHTML=$('gyResult').textContent='';
    right.innerHTML=note('本场没有符合条件的记录。可切换范围、换一个种子或恢复默认。');draw();return
   }
   const e=relayEdge||item,t=time(e),d=e.r?.decision;
   $('gyRange').max=opts.rounds;$('gyRange').value=time(item);
   $('gyNumber').textContent='第 '+time(item)+' 轮';
   $('gyPrev').disabled=time(item)===time(list[0]);$('gyNext').disabled=time(item)===time(list.at(-1));
   $('gyFocus').textContent=e.v?'#'+e.v.id+' 发出信号':'#'+e.from+' → #'+e.to;
   if(e.group)$('gyFocus').textContent='#'+e.from+' → '+e.group.edges.length+' 个邻居';
   $('gyResult').textContent=e.v?'第 '+t+' 轮':'第 '+(t-1)+' 轮发出 · 第 '+t+' 轮抵达';
   $('gyTrace').setAttribute('aria-label',$('gyFocus').textContent+'，'+$('gyResult').textContent);
   draw();
   $('gyMoves').innerHTML=e.v?table(['实际分配',...dir],[['请求束数',...e.v.action]]):
    table(['信号','发送时刻','实际','单路静音'],[[fmt(e.signal),'第 '+(t-1)+' 轮发出',d?letter(d.winner):'无竞争',d?letter(d.muted[e.dir]):'无竞争']]);
   if(relayEdge)$('gyMoves').innerHTML=table(['第二次传递','原广播','替换后','行动'],[
    ['#'+e.from+' → #'+e.to,fmt(branch.relay.before),fmt(branch.relay.after),branch.relay.changed.includes(e.to)?'改选':'不变']]);
   if(e.group)$('gyMoves').innerHTML=note('金色是发送者，青色外环标出所有参与本次比较的接收者。每个方向都至少有两次可核对的历史预测。');
   right.innerHTML={meet,model,empathy,speech,trust,group}[page](item);
   if(page==='group'&&report.example&&item!==report.example)right.innerHTML+=tools(btn('gyDemo','查看三方传播示例'))
  }
  function select(i,keep=false){
   if(!keep)pause();
   index=Math.min(Math.max(0,i),Math.max(0,list.length-1));branch=null;relayEdge=null;show()
  }
  function pick(key,focus){
   filter.value=key;list=report[key];select(focus?list.indexOf(focus):0)
  }
  function visit(key,focus=null){
   page=key;
   for(const b of $('gyPages').children)b.setAttribute('aria-pressed',b.dataset.page===key);
   $('gyIntro').textContent=pages[key][1];
   const groups={meet:{contacts:'全部接收',decisive:'单路改选',surprise:'预测改变选择'},model:{forecast:'可核对预测',many:'多人预测'},
    empathy:{resonance:'全部信号'},speech:{language:'留出检验'},trust:{reliable:'优于重复',unreliable:'未优于重复'},
    group:{probes:'固定窗口',contacts:'全部接收',decisive:'单路改选'}}[key];
   filter.innerHTML=Object.entries(groups).map(([k,s])=>'<option value="'+k+'">'+s+'</option>').join('');
   filter.disabled=filter.children.length===1;
   pick(focus?'contacts':filter.value,focus||(key==='meet'?(report.example||report.decisive[0]):null))
  }
  function compute(values){
   opts={...values};
   for(const k in fields)$('gy-'+k).value=opts[k];
   trial=O.run(cohort,opts);report=O.inspect(trial);
   report.many=report.collective.map(group=>({...group.edges[0],group}));
   report.example=report.contacts.find(demo);
   report.surprise=report.contacts.filter(e=>e.r.decision.echo!==e.r.decision.winner&&e.prediction!==e.signal);
   voice=new Map(trial.voices.map(v=>[key(v.t,v.id),v]));
   byTime=new Map();
   for(const e of trial.edges){
    if(!byTime.has(e.t))byTime.set(e.t,[]);
    byTime.get(e.t).push(e)
   }
   visit(page)
  }
  $('gyPages').onclick=e=>{if(e.target.dataset.page)visit(e.target.dataset.page)};
  filter.onchange=()=>pick(filter.value);
  $('gyIndex').onchange=e=>select(Math.trunc(+e.target.value)-1);
  $('gyBack').onclick=()=>select(index-1);$('gyMore').onclick=()=>select(index+1);
  function seek(t,keep=false){
   const i=list.findIndex(e=>time(e)>=t);
   select(i<0?list.length-1:i,keep)
  }
  $('gyPrev').onclick=()=>{let i=index;while(i>0&&time(list[i])===time(item))i--;select(i)};
  $('gyNext').onclick=()=>seek(time(item)+1);
  $('gyRange').oninput=e=>seek(+e.target.value);
  $('gyPlay').onclick=()=>{
   if(timer){pause();return}
   $('gyPlay').textContent='Ⅱ';
   if(time(item)===time(list.at(-1)))select(0,true);
   const tick=()=>{
    if(time(item)===time(list.at(-1))){pause();return}
    seek(time(item)+1,true);timer=setTimeout(tick,780)
   };
   timer=setTimeout(tick,620)
  };
  $('gyTrace').onclick=e=>{
   if(!geo||relayEdge)return;
   const rect=e.currentTarget.getBoundingClientRect(),dx=e.clientX-rect.left,dy=e.clientY-rect.top;
   let best=geo.R,hit=-1;
   list.forEach((v,i)=>{
    if(time(v)!==time(item))return;
    const [x,y]=geo.pos(v.v?.cell??v.cell);
    const dist=Math.hypot(x-dx,y-dy);
    if(dist<best){best=dist;hit=i}
   });
   if(hit>=0)select(hit)
  };
  right.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   pause();
   if(b.id==='gyCut')visit('group',item);
   if(b.id==='gyDemo')visit('group',report.example);
   if(b.id==='gySource'){relayEdge=null;show()}
   if(b.dataset.recipient){
    relayEdge=byTime.get(item.t+1).find(e=>e.from===item.to&&e.to===Number(b.dataset.recipient));
    show()
   }
   if(b.id==='gyGo')visit('model');
   if(b.id==='gyPool')pick('many');
   if(b.id==='gyFork'){branch=O.fork(cohort,trial,item);show()}
  };
  for(const k in fields)$('gy-'+k).onchange=e=>{
   const b=e.target;if(!b.value||!b.validity.valid){b.value=opts[k];return}
   compute({...opts,[k]:+b.value})
  };
  $('gyReset').onclick=()=>{page='meet';compute(O.defaults)};
  $('gySave').onclick=()=>{
   const data=[['种子','每格材料','遮光','传递强度','内部反馈','接收轮','发送者','接收者','接收方向','信号','预测1','预测2','预测3','下轮实测','历史样本','历史模型误差','历史重复误差','发送时内波','接收内波','静音内波','实际选择','单路静音','全部静音','仅当前信号','重复信号','发送主轴','符号解码','只看起源组','干预后其他改选数','中继原信号','中继替换值','单独替换后改变的个体']];
   const decoded=new Map(report.language.map(x=>[key(x.v.t,x.v.id),x]));
   for(const e of trial.edges){
    const d=e.r?.decision,b=e===item?branch:null,s=decoded.get(key(e.t-1,e.from));
    data.push([opts.seed,opts.stock,opts.haze,opts.coupling,opts.feedback,e.t,e.from,e.to,dir[e.dir],
     e.signal,...e.path,e.actual,e.history,e.error,e.baseError,e.target,e.after,e.before,
     ...(d?[d.winner,d.muted[e.dir],d.quiet,d.raw,d.echo].map(letter):[null,null,null,null,null]),
     s?.truth,s?.guess,s?.base,b?.steps.map(x=>x.ids.length).join('/'),b?.relay?.before,b?.relay?.after,b?.relay?.changed.join('/')])
   }
   downloadCSV('Genesis-Other-'+opts.seed+'.csv',data)
  };
  compute(O.defaults);return {pause,dispose}
 }
})();
