(function(){
 'use strict';
 // Retain the full trajectories for replays, send only the fields displayed
 // by the panel. A code of zero is a polarized pattern, not a missing mark.
 function ideaJobs(){
  const I=GenesisIdea;
  let cohort,w,p;
  return function job({kind,settings,origins,index}){
   if(kind==='fork')return I.fork(cohort,w,p.effects[index]).steps;
   if(kind==='control')return I.control(cohort,w);
   cohort=origins;
   w=I.run(cohort,settings);p=I.inspect(w);
   const small=r=>({id:r.id,t:r.t,family:r.family,cell:r.cell,winner:r.decision.winner});
   const latest=new Map(),again=[];
   const effects=p.effects.map((e,i)=>{
    const v={...e,r:small(e.r),index:i};
    const key=v.r.id+':'+v.a.code,last=latest.get(key);
    if(last?.delta<0){v.previous=last.r.t;again.push(v)}
    latest.set(key,v);
    return v
   });
   const map=new Map(p.effects.map((e,i)=>[e,effects[i]]));
   const result={...p,effects,again,tested:p.tested.map(x=>({...x,r:small(x.r)}))};
   const pairs=GenesisIdeaStudy.pairs(p);
   for(const k of ['shared','together','apart'])result[k]=pairs[k].map(v=>({...v,left:map.get(v.left),right:map.get(v.right)}));
   for(const k of ['races','changed','costs','afterCost','probes','shifted'])result[k]=p[k].map(e=>map.get(e));
   return result
  }
 }
 function calculator(done,error,factory=ideaJobs){
  let worker,job,url,timer;
  function stop(){
   clearTimeout(timer);worker?.terminate();worker=null;job=null;
   if(url){URL.revokeObjectURL(url);url=null}
  }
  function send(data){
   if(data.kind==='run')stop();
   if(!job&&!worker){
    try{
     const code='('+installGenesisModels.toString()+')({order:'+JSON.stringify(Dao.order)+'});'+
      'const job=('+factory.toString()+')();onmessage=e=>postMessage(job(e.data));';
     url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
     worker=new Worker(url);
     worker.onmessage=e=>done(e.data);
     worker.onerror=e=>{stop();error(e.message)}
    }catch{job=factory()}
   }
   if(worker)worker.postMessage(data);
   else timer=setTimeout(()=>{try{done(job(data))}catch(e){error(e.message)}},20)
  }
  return {stop,send}
 }
 globalThis.genesisCalculator=calculator;
 const $=id=>document.getElementById(id);
 const binary=n=>n.toString(2).padStart(8,'0'),name=n=>'Φ '+n.toString(16).toUpperCase().padStart(2,'0');
 const pct=(n,d=1)=>d&&n!=null?(100*n/d).toFixed(2)+'%':'—';
 const letter=i=>'ABCD'[i],axis=x=>x==='EW'?'东西':'南北';
 const head=s=>'<h3>'+s+'</h3>',note=s=>'<p>'+s+'</p>';
 const btn=(k,s)=>'<button data-do="'+k+'">'+s+'</button>';
 const tools=s=>'<div class="gkTools">'+s+'</div>';
 const mark=(id,s)=>'<button data-mark="'+id+'">'+s+'</button>';
 const flag=(s,active)=>active?'<em>'+s+'</em>':s;
 const stats=(...pairs)=>'<div class="gkStats">'+pairs.map(([v,s])=>'<div><strong>'+v+'</strong>'+s+'</div>').join('')+'</div>';
 const table=(cols,rows)=>'<table><thead><tr>'+cols.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(row=>'<tr>'+row.map(s=>'<td>'+s+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const bits=(n,flip=0)=>'<span class="gkBits" aria-label="'+binary(n)+'">'+[...binary(n)].map((s,k)=>
  '<b class="'+(flip&(128>>k)?'flip':s==='1'?'pos':'neg')+'">'+s+'</b>').join('')+'</span>';
 const describe=x=>!x.m.idea.sources.length?'初次刻写':x.parent?'原样复制':(x.split?'双源组合':'')+(x.m.idea.flip?(x.split?' + ':'')+'变异':'');
 const mint='#70ecd1',purple='#b59bff',amber='#ffc37f',blue='#81b6f3',dim='#92aac3';
 // One vertex per inscription. Leaf ordering keeps entire daughter
 // branches together. Horizontal position is always the actual round.
 function draw(x,report){
  const fit=ConflictView.stars.fit($('gkTree'));if(!fit||!x)return [];
  const {w,h,c}=fit,{m,line}=x,compact=w<410;
  function text(a,b,s,col=dim,size=11,align='center'){
   c.fillStyle=col;c.font='500 '+size+'px system-ui,sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillText(s,a,b)
  }
  function circle(a,b,r,col,fill=false){
   c.beginPath();c.arc(a,b,r,0,Math.PI*2);
   if(fill){c.fillStyle=col;c.fill()}else{c.strokeStyle=col;c.lineWidth=1;c.stroke()}
  }
  function edge(a,b,u,v,col,width=1){
   c.beginPath();c.moveTo(a,b);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=width;c.stroke()
  }
  function seal(a,b,code,R,emphasis){
   const grad=c.createRadialGradient(a,b,0,a,b,R*1.27);
   grad.addColorStop(0,'#4c658673');grad.addColorStop(1,'#17244200');
   circle(a,b,R*1.27,grad,true);
   for(let i=0;i<8;i++){
    const selected=emphasis<0||Math.floor(i/4)===emphasis;
    const pos=code&(128>>i),col=pos?mint:purple;
    const r=pos?R*.92:R*.62;
    c.save();c.translate(a,b);c.rotate(Math.PI*i/4-Math.PI/2);
    c.globalAlpha=selected?1:.24;
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(r*.52,-r*.52,r,0);
    c.quadraticCurveTo(r*.52,r*.38,0,0);
    c.fillStyle=col+'32';c.fill();c.strokeStyle=col;c.lineWidth=1.2;c.stroke();
    circle(r,0,1.85,col,true);c.restore()
   }
   circle(a,b,R,'#394a6a');circle(a,b,3,amber,true)
  }
  const rad=compact?Math.min(26,w*.089):33,cy=compact?48:55;
  const left=m.idea.sources.map(id=>report.byMark.get(id));
  if(left.length){
   for(let i=0;i<2;i++){
    const a=w*(.15+.28*i),v=left[i].m;
    text(a,15,(i?'后段':'前段')+' · '+v.id,dim,compact?10:11);
    seal(a,cy+3,v.idea.code,rad,i);text(a,cy+rad+19,name(v.idea.code),blue);
   }
   text(.29*w,cy+3,'+',dim,17);
   const a=w*.58,b=w*.695;
   edge(a,cy+3,b,cy+3,amber);edge(b-5,cy-1,b,cy+3,amber);edge(b-5,cy+7,b,cy+3,amber);
   if(m.idea.flip)text((a+b)/2,cy-11,'变异',amber,10)
  }else{
   text(.31*w,cy-8,'内部经验',purple,14);text(.31*w,cy+16,'没有读入旧形态');
   text(.64*w,cy+3,'→',amber,19)
  }
  const out=w*.835;
  text(out,15,'写入 · '+m.id,amber,compact?10:11);
  seal(out,cy+3,m.idea.code,rad,-1);
  text(out,cy+rad+19,name(m.idea.code),mint,12);
  const top=cy+rad+38,base=h-28;
  edge(13,top,w-13,top,'#283951');
  text(15,top+19,'谱系 '+line.root.id+'  ·  '+line.hosts.size+' 个生命','#d5e4fa',12,'left');
  text(w-15,top+19,'共 '+line.nodes.length+' 份',dim,11,'right');
  const lo=line.root.t,hi=Math.max(lo+1,line.last);
  const time=t=>25+(w-50)*(t-lo)/(hi-lo);
  const begin=top+44,height=base-begin;
  for(let i=0;i<=4;i++){
   const t=Math.round(lo+(hi-lo)*i/4);
   if(i&&t===Math.round(lo+(hi-lo)*(i-1)/4))continue;
   edge(time(t),begin-5,time(t),base,'#1d3045');text(time(t),base+15,'T'+t,dim,10)
  }
  if(line.death&&line.death<=hi){
   c.setLineDash([3,3]);edge(time(line.death),begin-5,time(line.death),base,'#e6a767b5');c.setLineDash([])
  }
  const y=new Map();let leaves=0;
  function sort(node){
   const v=node.children.map(sort);
   const row=v.length?(v[0]+v.at(-1))/2:leaves++;
   y.set(node,row);return row
  }
  sort(line.nodes[0]);
  const dots=line.nodes.map(node=>({node,x:time(node.m.t),y:begin+height*((y.get(node)+.5)/leaves)}));
  const points=new Map(dots.map(p=>[p.node,p]));
  const path=new Set();
  for(let n=x;n;n=n.parent)path.add(n);
  for(const active of [false,true])for(const p of dots){
   if(!p.node.parent||path.has(p.node)!==active)continue;
   const prev=points.get(p.node.parent),mid=(prev.x+p.x)/2;
   c.beginPath();c.moveTo(prev.x,prev.y);c.bezierCurveTo(mid,prev.y,mid,p.y,p.x,p.y);
   c.strokeStyle=active?amber:p.node.late?'#58bda780':'#9282d580';c.lineWidth=active?1.7:1;c.stroke()
  }
  for(const p of dots)circle(p.x,p.y,leaves<22?2.8:1.75,path.has(p.node)?amber:p.node.late?mint:purple,true);
  const focus=points.get(x);
  circle(focus.x,focus.y,6,amber);circle(focus.x,focus.y,3,'#ffdd9e',true);
  return dots
 }
 globalThis.installIdeaPanel=function({analysis,config,downloadCSV,icon}){
  const std=Object.keys(GenesisModel.defaults).every(k=>config[k]===GenesisModel.defaults[k]);
  const origins=GenesisSelection.origins(std?analysis.history[24]:undefined),root=$('gkPanel');
  const pages={
   line:['思想谱系','每个点都是一次写入。点选分支，或沿时间轴回看同一份思想怎样换了一个又一个宿主。',
    {lines:'跨宿主数排行',surviving:'仍有记录',extinct:'已经消亡',beyond:'越过首位宿主'}],
   mix:['复制与变异','先争夺前后两个位置，再发生位点翻转。可以沿来源返回，查清两个片段各自从哪里来。',
    {novel:'产生新组合',mixed:'双源组合',flipped:'写入时变异',copies:'原样复制',cross:'更换宿主',bridges:'跨代复制',items:'全部写入'}],
   race:['思想竞争','比较同一次接收。先让读者的内部状态影响两个位置，再只按时间衰减和局部波动分配。',
    {shifted:'内容改变结果',races:'不同形态竞争',effects:'全部接收'}],
   host:['反向塑造','只撤掉这次接收对内波的作用，保留地表旧读数、邻居信号和本次接收的内容。随后各自演化。',
    {afterCost:'少取后仍传播',changed:'宿主改选',costs:'少取材料',again:'少取后再遇',probes:'固定窗口',effects:'全部接收'}],
   group:['群体响应','只配对同一轮、不同起源组、从他人那里接收同一谱系的生命。分别撤掉这次作用，比较两者的材料请求主轴。',
    {shared:'全部配对',together:'从分歧到一致',apart:'从一致到分歧'}],
   test:['传播与求真','如果所有生命都经历相同的历史，思想还能走向不同的分布吗？再看流传的形态能否帮助预测下一轮。',
    {tested:'后半场盲测',excess:'优于基线',errors:'低于基线'}]
  };
  const fields={seed:['种子',1,9999,1],duration:['留存轮数',1,120,1],resonance:['内容共振',0,1,.05],
   bitFlip:['变异概率',0,1,.005],influence:['反向作用',0,1.5,.05]};
  root.innerHTML='<div id="gkHead"><div id="gkPages">'+Object.entries(pages).map(([k,v])=>'<button data-page="'+k+'">'+v[0]+'</button>').join('')+
   '</div><div id="gkNav"><select id="gkFilter" aria-label="观察范围"></select>'+
   '<button id="gkBack" aria-label="上一例">'+icon('prev')+'</button><input id="gkIndex" type="number" min="1" aria-label="样本序号"><span id="gkCount"></span>'+
   '<button id="gkNext" aria-label="下一例">'+icon('step')+'</button></div></div>'+
   '<div id="gkIntro"></div><div id="gkBusy" role="status"></div>'+
   '<div id="gkGrid" hidden><div id="gkLeft"><div id="gkFocus"></div>'+
   '<canvas id="gkTree" role="img" aria-label="片段来源与原样复制谱系"></canvas>'+
   '<div id="gkTimeline"><button id="gkPlay" aria-label="沿谱系播放">▶</button><span id="gkTime"></span>'+
   '<input id="gkRange" type="range" min="0" aria-label="谱系中的写入序号"><span id="gkAuthor"></span></div>'+
   '<div id="gkLegend">金线为所选路径，虚线为首位宿主消失。青点表示此后才出生且不在其直系后代中的宿主。</div></div><div id="gkRight"></div></div>'+
   '<div id="gkBase"><div id="gkConfig">'+Object.entries(fields).map(([k,[s,min,max,step]])=>'<label>'+s+
   '<input id="gk-'+k+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'"></label>').join('')+'</div>'+
   '<button id="gkReset">恢复默认</button><button id="gkSave" disabled>导出谱系</button></div>'+
   '<details id="gkMethod"><summary>什么可以算作思想？怎样辨认神话、信仰、宗教与科学？</summary>'+
   note('思想是对八个正负位的工作称呼，不含预设词义。没有来源时，非零的内部经验可以留下形态。每格只有一份当前记录，写入后下一轮可读。生命接触原地和四邻的旧版，读不到编号、宿主身份、传播次数或预测结果。')+
   note('两个四位片段分别争用写入位置。读数随时间衰减，局部波动由种子、轮次和位置固定。方向与当前内波越吻合，振幅越强。每段取振幅最大的一份，接收后可影响本轮内波与选择。写入时每一位独立翻转。没有传播指令和奖励。')+
   note('只把同一来源、零翻转的写入接在原谱系上。同形重现、双源组合和变异另起谱系。最后一份记录被覆盖或失效才算这一支消亡，实验结束仍可见的分支不判消亡。Φ 后的十六进制数仅为形态编号，00 代表八位全负。')+
   note('少取后仍传播要求这次可取材料减少、仍原样写出，且后来被另一宿主原样复制。再遇按同一宿主上次接收到相同形态时是否少取统计。固定窗口取第 24–53、72–101 轮各首次可比较的接收。一次改选不代表长期得失。')+
   note('用宿主起源组和当前四邻材料主轴作基线，实验组再看接收形态。第 1–59 轮训练，第 61–119 轮冻结检验，预测下一轮末原址东西或南北哪一轴的材料更多。两组各至少 4 个训练样本且多数唯一，排除平局。')+
   note('跨宿主流传不能证明神话叙事，反复接收不能证明信仰，群体共享也不能证明宗教组织。预测由观察者检验。要谈科学，还需看到生命自己提出可检验的解释，并因反例而修订。')+'</details>';
  const right=$('gkRight'),filter=$('gkFilter');
  let opts,report,x,list=[],item,page='line',index=0,task,timer,dots=[],branch,control,stack=[];
  const lookup=id=>report.byMark.get(id);
  const source=(id,tag='')=>mark(id,tag+id+' · #'+lookup(id).m.author);
  const raceOf=e=>report.effects.find(v=>v.r.id===e.r.id&&v.r.t===e.r.t);
  function pause(){clearInterval(timer);timer=null;$('gkPlay').textContent='▶'}
  const repaint=()=>{dots=draw(x,report)};
  const observer=new ResizeObserver(repaint);
  observer.observe($('gkTree'));
  function lineView(){
   const {root:lastRoot,hosts,depth,death,late,last,nodes}=x.line;
   const m=x.m;
   return head('谱系 '+lastRoot.id+' · '+name(m.idea.code)+'　'+bits(m.idea.code))+
    stats([hosts.size,'不同宿主'],[depth,'最长复制步数'],[late,'跨代写入'])+
    note('第 '+lastRoot.t+' 轮，#'+lastRoot.author+' 留下这一支的第一份记录。'+
     (death?'它在第 '+death+' 轮消失。':'它持续到本场结束。')+(last<opts.rounds?'第 '+(last+1)+' 轮末，这一支已无记录。':'第 '+last+' 轮末仍留有这一支的记录。'))+
    table(['写入','轮次','宿主','直传份数'],[...new Set([nodes[0],x.parent,x,nodes.at(-1)])].filter(Boolean).map(v=>
     [mark(v.m.id,v.m.id),v.m.t,flag('#'+v.m.author,x===v),v.children.length]))+
    tools(btn('origin','查看所选写入')+(late?btn('bridge','首个跨代副本'):'')+btn('end','最后一次写入'))+
    note('本场共 '+report.sizes.size+' 种形态，'+report.lines.length+' 条独立谱系，已有 '+report.extinct.length+' 条消亡。相同形态可由不同谱系独立产生。')
  }
  function mix(){
   const {m,children}=x,a=m.idea,[l,h]=a.sources;
   const rows=l?[[source(l,'前 '),bits(lookup(l).m.idea.code)],[source(h,'后 '),bits(lookup(h).m.idea.code)],['翻转前',bits(a.code^a.flip)]]:[];
   return head('记录 '+m.id+' · '+describe(x))+table(['来源 · 宿主','前四位　 后四位'],[...rows,['最终写入',bits(a.code,a.flip)]])+
    note((a.flip?'金色位在写入时发生了翻转。':'这一次写入没有翻转。')+(x.novel?'组合结果与两份输入都不同。':'')+'此版随后被原样复制 '+children.length+' 次。')+
    tools(children.slice(0,3).map(v=>source(v.m.id)).join('')+btn('tree','定位谱系'))+
    stats([report.copies.length,'原样复制'],[report.mixed.length,'双源组合'],[report.flipped.length,'发生翻转'])+
    note('本场双源组合中有 '+report.novel.length+' 次在翻转前就不同于两份来源。组合与变异可同时发生。')
  }
  function race(){
   const {r,a}=item,[l,h]=a.sources;
   return head('第 '+r.t+' 轮 · #'+r.id+' 接收 '+name(a.code))+
    table(['候选记录','形态','前段振幅','后段振幅'],a.candidates.map((id,i)=>[
     mark(id,id),name(lookup(id).m.idea.code),...a.scores[i].map((s,j)=>flag(s.toFixed(3),id===a.sources[j]))]))+
    note('记录 '+l+' 提供前段，记录 '+h+' 提供后段。关闭内容共振会取记录 '+a.blind+' 的两段，得到 '+name(lookup(a.blind).m.idea.code)+'。')+
    tools(btn('host','追踪宿主')+(item.item?btn('origin','查看写入'):''))+
    stats([report.races.length,'不同形态竞争'],[report.shifted.length,'接收形态不同'])+
    note('表中只比较同一时刻的两段来源。想看多轮累积的差异，可在「传播与求真」运行同一批宿主的对照。')
  }
  function host(){
   const {r,a,delta,previous}=item;
   const passed=item.item?.parent?item.item.children.find(v=>v.m.author!==r.id):null;
   let s=head('第 '+r.t+' 轮 · #'+r.id+' 接收 '+name(a.code))+
    stats([letter(r.winner),'实际选择'],[letter(a.off),'撤掉作用'],[(delta>0?'+':'')+delta+' 粒','可取量之差'])+
    note((previous?'同一宿主上次在第 '+previous+' 轮遇到这一形态时少取了材料。':'')+
     (passed?'它把原样副本留在记录 '+item.item.m.id+' 中，#'+passed.m.author+' 在第 '+passed.m.t+' 轮又原样写出。':'')+
     (filter.value==='probes'?'取自预先固定的时间窗口。':'按结果或接收顺序选例，不能代表全部样本。'))+
    tools((!branch?btn('fork',task==='fork'?'正在重放…':'撤掉一次 · 对照后果'):'')+btn('race','回看竞争')+(passed?source(passed.m.id,'下游 '):''));
   if(!branch)return s+note('本场 '+report.effects.length+' 次可重赛的接收中有 '+report.changed.length+' 次改选，'+report.costs.length+' 次少取，其中 '+report.afterCost.length+' 次仍把原样副本传到其他宿主。可取量按各方向请求与游离材料的较小值求和。');
   const lane=(title,key,alive)=>'<div><b>'+title+'</b>'+branch.map(v=>'<span class="'+(v[key]==null?'empty':v[key]?'hit':'')+'">'+
    (v[key]==null?'—':alive?v[key]?'在':'亡':v[key]?'异':'同')+'</span>').join('')+'</div>';
   return s+'<div id="gkBranch" style="--n:'+branch.length+'"><div><b>轮次</b>'+branch.map(v=>'<span>'+v.t+'</span>').join('')+'</div>'+
    lane('原世界','base',true)+lane('撤掉后','alt',true)+lane('行动','action')+lane('内波','field')+lane('内部连接','mesh')+lane('修改法则','rule')+'</div>'+
    note('在与亡按轮末计算。下四行比较同一宿主，两边缺少可比记录时显示横线。后续差异也可能通过环境传递。')
  }
  function group(){
   const {left,right,actual,quiet,donor}=item;
   const direction=v=>v>0?'东西':'南北';
   return head('第 '+left.r.t+' 轮 · 同一谱系 '+donor.line.root.id+' · '+name(left.a.code))+
    table(['宿主','来源记录','撤掉作用','实际'],[left,right].map((v,k)=>[
     btn('member'+k,'#'+v.r.id),mark(v.a.sources[0],v.a.sources[0]),direction(quiet[k]),flag(direction(actual[k]),quiet[k]!==actual[k])]))+
    note('点宿主查看它的选择过程，点来源记录追查它们的共同来处。图中选中第二位宿主读取的记录。')+
    stats([report.shared.length,'全部配对'],[report.together.length,'分歧变一致'],[report.apart.length,'一致变分歧'])+
    note('只计入两段来自同一份记录、两侧请求主轴都明确的接收。两位宿主读到的副本可以不同。'+
     (report.shared.length<10?'本场样本很少。':'')+'配对可能重复涉及同一个体。行动趋同也可能源于相似的物理刺激，无法据此认定共同信仰或宗教。')+
    tools(btn('tree','定位共同谱系'))
  }
  function test(){
   const vs=report.tested,hits=k=>vs.filter(v=>v[k]===v.truth).length;
   let s=head('宿主不变，思想会分化吗？');
   if(control){
    s+=table(['最后 40 轮','写入数','形态数','同形概率'],[control.first,control.second].map((a,i)=>
     [i?'无共振':'当前共振',a.n,a.forms,pct(a.match)]))+
     note((control.same?'两边宿主行动与生死记录一致。':'两边宿主历史不一致，不能归因。')+'从各自最后 40 轮的写入中不放回抽两份，比较同形概率。')
   }else s+=note('两边都关闭思想对宿主的反馈，一边保留当前共振，另一边设为零。比较后 40 轮写入的形态分布。')+
    tools(btn('control',task==='control'?'正在演化两个世界…':'运行同宿主对照'));
   s+=head('哪一轴的材料会更多？')+
    stats([vs.length,'可比预测'],[pct(hits('guess'),vs.length),'加入思想'],[pct(hits('base'),vs.length),'只看基线']);
   if(item)s+=note('第 '+item.r.t+' 轮，#'+item.r.id+' 接收 '+name(item.code)+'。加入形态预测'+axis(item.guess)+'，只用基线预测'+axis(item.base)+'，下一轮实际为'+axis(item.truth)+'。')+
    tools(btn('host','追踪这次接收'));
   else s+=note('此范围没有可比的盲测样本。');
   return s+note('基线只看宿主起源组和当前材料主轴。观察者能否预测，与生命是否形成可检验的知识，仍有距离。')
  }
  function focus(node){
   x=node;
   $('gkLeft').hidden=!x;
   if(!x){dots=[];return}
   const {m,line}=x;
   const timeline=$('gkRange');
   timeline.max=line.nodes.length-1;timeline.value=line.nodes.indexOf(x);
   const onLine=page==='line';
   timeline.disabled=$('gkPlay').disabled=!onLine||line.nodes.length<2;
   $('gkFocus').innerHTML='<strong>'+(onLine||page==='mix'?'记录':page==='group'?'第二位的来源':(item.item||page==='test'&&raceOf(item)?.item)?'宿主写入':'前段来源')+
    ' '+m.id+'　'+name(m.idea.code)+'</strong><span>'+describe(x)+'</span>';
   $('gkTime').textContent='第 '+m.t+' 轮';
   $('gkAuthor').textContent='#'+m.author;
   $('gkTree').setAttribute('aria-label','谱系 '+line.root.id+'，记录 '+m.id+'，写入者 '+m.author+'，'+binary(m.idea.code));
   repaint();
   if(onLine)right.innerHTML=lineView()+(stack.length?tools(btn('return','返回上一步')):'')
  }
  function show(){
   item=list[index];
   $('gkIndex').value=item?index+1:'';$('gkIndex').disabled=!item;
   $('gkIndex').max=Math.max(1,list.length);$('gkCount').textContent='/ '+list.length;
   $('gkBack').disabled=!index;$('gkNext').disabled=index+1>=list.length;
   $('gkGrid').classList.toggle('gkEmpty',!item);
   const e=page==='test'&&item?raceOf(item):item;
   focus(!item?null:page==='line'?item.nodes.at(-1):page==='mix'?item:page==='group'?item.donor:e.item||lookup(e.a.sources[0]));
   if(!item&&page!=='test')right.innerHTML=note('本场没有这类记录。可以切换筛选范围或恢复默认。');
   else if(page!=='line')right.innerHTML=({mix,race,host,group,test})[page]();
   if(stack.length&&page!=='line')right.insertAdjacentHTML('beforeend',tools(btn('return','返回上一步')))
  }
  function select(i){
   pause();branch=null;index=Math.max(0,Math.min(list.length-1,i));show()
  }
  function pick(key,target){
   filter.value=key;list=report[key];select(target?list.indexOf(target):0)
  }
  function visit(k,scope,target){
   page=k;
   for(const b of $('gkPages').children)b.setAttribute('aria-pressed',b.dataset.page===page);
   $('gkIntro').textContent=pages[page][1];
   const groups=Object.entries(pages[page][2]);
   filter.innerHTML=groups.map(([key,s])=>'<option value="'+key+'">'+s+'</option>').join('');
   pick(scope||groups.find(([key])=>report[key].length)?.[0]||groups[0][0],target)
  }
  function complete(data){
   const operation=task;task=null;
   if(operation==='run'){
    report=data;
    report.surviving=report.lines.filter(v=>v.last===opts.rounds);
    report.beyond=report.lines.filter(v=>v.late);
    report.excess=report.tested.filter(v=>v.guess===v.truth&&v.base!==v.truth);
    report.errors=report.tested.filter(v=>v.guess!==v.truth&&v.base===v.truth);
    $('gkBusy').hidden=true;$('gkGrid').hidden=false;$('gkSave').disabled=false;
    $('gkHead').hidden=$('gkHead').inert=false;visit(page)
   }else{
    if(operation==='control')control=data;
    else branch=data;
    $('gkHead').inert=$('gkGrid').inert=false;show()
   }
  }
  const calc=calculator(complete,message=>{
   task=null;$('gkBusy').hidden=false;$('gkBusy').textContent='计算中断，请恢复默认后重试。'+(message||'')
  });
  function compute(values){
   pause();stack=[];x=null;opts={...values};control=branch=report=null;
   for(const k in fields)$('gk-'+k).value=opts[k];
   $('gkHead').hidden=true;$('gkIntro').textContent=pages[page][1];$('gkBusy').textContent='正在演化 '+opts.rounds+' 轮，追踪每一次写入…';
   $('gkBusy').hidden=false;$('gkGrid').inert=false;$('gkHead').inert=$('gkGrid').hidden=$('gkSave').disabled=true;
   task='run';calc.send({kind:task,origins,settings:opts})
  }
  function jump(k,scope,target,node){
   pause();stack.push({page,scope:filter.value,item,x,branch});
   visit(k,scope,target);
   if(node)focus(node)
  }
  $('gkPages').onclick=e=>{if(report&&e.target.dataset.page){stack=[];visit(e.target.dataset.page)}};
  $('gkIndex').onchange=e=>select(Math.trunc(+e.target.value)-1);
  filter.onchange=()=>{stack=[];pick(filter.value)};
  $('gkNext').onclick=()=>select(index+1);$('gkBack').onclick=()=>select(index-1);
  $('gkRange').oninput=e=>{pause();focus(x.line.nodes[+e.target.value])};
  $('gkPlay').onclick=()=>{
   if(timer){pause();return}
   const nodes=x.line.nodes;
   if(x===nodes.at(-1))focus(nodes[0]);
   $('gkPlay').textContent='Ⅱ';
   timer=setInterval(()=>{
    focus(nodes[+$('gkRange').value+1]);if(x===nodes.at(-1))pause()
   },Math.max(120,Math.min(700,14000/nodes.length)))
  };
  $('gkTree').onclick=e=>{
   if(!dots.length)return;
   const box=e.currentTarget.getBoundingClientRect();
   const dist=p=>Math.hypot(p.x-e.clientX+box.left,p.y-e.clientY+box.top);
   const p=dots.reduce((best,v)=>dist(v)<dist(best)?v:best);
   if(dist(p)>16)return;
   pause();
   if(page==='line')focus(p.node);else jump('line','lines',p.node.line,p.node)
  };
  right.onclick=e=>{
   const b=e.target.closest('button');if(!b||task)return;
   pause();const cmd=b.dataset.do;
   if(b.dataset.mark)jump('mix','items',lookup(+b.dataset.mark));
   if(cmd==='origin')jump('mix','items',x);
   if(cmd==='tree')jump('line','lines',x.line,x);
   if(cmd==='bridge')focus(x.line.nodes.find(v=>v.late));
   if(cmd==='end')focus(x.line.nodes.at(-1));
   if(cmd==='host')jump('host','effects',page==='test'?raceOf(item):item);
   if(cmd==='member0'||cmd==='member1')jump('host','effects',cmd==='member0'?item.left:item.right);
   if(cmd==='race')jump('race','effects',item);
   if(cmd==='return'){
    const saved=stack.pop();visit(saved.page,saved.scope,saved.item);
    if(saved.branch){branch=saved.branch;show()}
    if(page==='line')focus(saved.x)
   }
   if(cmd==='fork'||cmd==='control'){
    task=cmd;$('gkHead').inert=$('gkGrid').inert=true;show();
    calc.send({kind:cmd,index:item?.index})
   }
  };
  for(const k in fields)$('gk-'+k).onchange=e=>{
   const b=e.target;
   if(!b.value||!b.validity.valid){b.value=opts[k];return}
   compute({...opts,[k]:+b.value})
  };
  $('gkReset').onclick=()=>{page='line';compute(GenesisIdea.defaults)};
  $('gkSave').onclick=()=>{
   const data=[['种子','留存轮数','内容共振','变异概率','反向作用','轮次','记录','位置','宿主','出生','起源组','形态','来源前','来源后','翻转掩码','谱系','复制步数','首位宿主消失','越过首位宿主','直传份数','候选记录','关闭共振来源','实际','撤掉反向作用','可取量差']];
   const byOutput=new Map(report.effects.filter(e=>e.item).map(e=>[e.item,e]));
   for(const v of report.items){
    const {m,line}=v,a=m.idea,e=byOutput.get(v);
    data.push([opts.seed,opts.duration,opts.resonance,opts.bitFlip,opts.influence,m.t,m.id,m.cell,m.author,v.born,m.family,
     name(a.code),a.sources[0],a.sources[1],name(a.flip),line.root.id,v.depth,line.death,+v.late,v.children.length,
     a.candidates?.join('/'),a.blind,e?letter(e.r.winner):null,e?letter(e.a.off):null,e?.delta])
   }
   downloadCSV('Genesis-Ideas-'+opts.seed+'.csv',data)
  };
  compute(GenesisIdea.defaults);
  return {pause,dispose(){pause();observer.disconnect();calc.stop()}}
 }
})();
