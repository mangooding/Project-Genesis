(function(){
 'use strict';
 const {fit}=ConflictView.stars;
 const M=GenesisMotive,$=id=>document.getElementById(id);
 const mint='#75efd5',violet='#ba9eff',gold='#ffc074',dim='#96aec6';
 const dir='东南西北',letter=i=>'ABCD'[i];
 const pages={
  mesh:['自我改造','每次行动结束，振动会改写回路。保留上轮内波和眼前的环境，临时断开后天连线，看看同一次竞争会选谁。'],
  bias:['欲望与厌恶','前六次竞争锁定一个方向，后六次才检验。它还会趋近或避开同一方向吗？即使这样会少拿材料？'],
  novel:['好奇心','只用这个个体过去接触过的环境，找出眼下最陌生的方向。观察它有没有额外分配请求。'],
  goal:['动机','先从过去六次选择推断趋向，再让它错过一次。随后恢复自主选择，观察它会不会补回那次缺口。'],
  life:['自我维护','只改一次行动，随后让两个世界各自演化。12 轮后，原来的个体还在吗？后代不替它计数。']
 };
 const btn=(id,s)=>'<button id="'+id+'">'+s+'</button>';
 const head=s=>'<h3>'+s+'</h3>',note=s=>'<p>'+s+'</p>';
 const tools=s=>'<div class="gmTools">'+s+'</div>';
 const stats=(...pairs)=>'<div class="gmStats">'+pairs.map(([v,s])=>'<div><strong>'+v+'</strong>'+s+'</div>').join('')+'</div>';
 const table=(header,rows)=>'<table><thead><tr>'+header.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const sum=v=>v.reduce((a,b)=>a+b,0);
 const fmt=x=>x==null?'—':(x>0?'+':'')+x.toFixed(3);
 const mean=(a,k)=>a.length?fmt(sum(a.map(x=>x[k]))/a.length):'—';
 const different=r=>r.decision.winner!==r.decision.plain;
 const count=v=>v.filter(Boolean).length;
 const take=(r,v)=>sum(v.map((x,i)=>Math.min(x,r.available[i])));
 const links=v=>'环 '+v.map(k=>k>0?'+':k<0?'−':'·').join('');
 function drawRing(r,after){
  const z=fit($('gmTrace'));if(!z)return;
  const {w,h,c}=z;
  function label(x,y,s,color=dim,size=11,align='center'){
   c.textAlign=align;c.textBaseline='middle';c.font='500 '+size+'px system-ui,sans-serif';c.fillStyle=color;c.fillText(s,x,y)
  }
  if(!r){label(w/2,h/2,'暂无可比记录');return}
  const {mesh,after:post,options,chosen,plain}=r.decision,net=after&&post?post:mesh;
  const wide=w>=392,n=net.length,skip=M.span(n),cx=wide?w*.284:w/2,cy=h/2;
  const R=Math.min(cx-20,cy-33),pi=Math.PI;
  const pos=(i,d=R)=>[cx+d*Math.sin(i*2*pi/n),cy-d*Math.cos(i*2*pi/n)];
  const dot=(x,y,d,col)=>{c.beginPath();c.arc(x,y,d,0,2*pi);c.fillStyle=col;c.fill()};
  const path=(a,b,col,width=1)=>{c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineWidth=width;c.strokeStyle=col;c.stroke()};
  const halo=c.createRadialGradient(cx,cy,0,cx,cy,R+14);
  halo.addColorStop(0,'#21406128');halo.addColorStop(.85,'#448fbd22');halo.addColorStop(1,'#448fbd00');
  dot(cx,cy,R+14,halo);
  for(const d of [.36,.72,1,1.105]){
   c.beginPath();c.arc(cx,cy,R*d,0,pi*2);c.strokeStyle=d===1?'#486b87':'#243e55';c.lineWidth=1;c.stroke()
  }
  for(let i=0;i<n;i++){
   path(pos(i,R+7),pos(i,R+(i%4?10:14)),i%4?'#324968':'#7293ae');
   if(!net[i])continue;
   const color=net[i]>0?mint:violet,hot=post&&after&&post[i]!==mesh[i];
   c.save();c.shadowColor=color;c.shadowBlur=hot?12:5;
   c.beginPath();c.moveTo(...pos(i));c.quadraticCurveTo(...pos(i+skip/2,-.44*R),...pos(i+skip));
   c.strokeStyle=hot?gold:color+'cb';c.lineWidth=hot?2.5:1.45;c.stroke();c.restore()
  }
  for(let i=0;i<n;i++){
   const [x,y]=pos(i),color=net[i]>0?mint:net[i]<0?violet:'#66839e';
   dot(x,y,net[i]?5:3,color+'35');dot(x,y,net[i]?2.8:1.75,color)
  }
  dot(cx,cy,17,'#091727df');label(cx,cy,count(net),'#ecf9ff',15);
  label(cx,16,(after&&post?'行动后':'行动前')+'  ·  '+n+' 环段',dim);
  label(cx-33,h-14,'+ '+net.filter(x=>x>0).length,mint,12);
  label(cx+33,h-14,'− '+net.filter(x=>x<0).length,violet,12);
  if(!wide)return;
  const x=w*.60,end=w-24,g=(h-58)/4,max=Math.max(...options.flat());
  label(x,18,'本轮请求  /  束',dim,11,'left');
  for(let i=0;i<4;i++){
   const y=36+g*i;
   label(x,y+g*.38,dir[i],'#d8e9f8',12,'left');
   for(const [j,k,color] of [[0,chosen,mint],[1,plain,violet]]){
    const v=options[k][i],top=y+g*(j?.54:.22);
    c.fillStyle='#20364b';c.fillRect(x+22,top-3,end-x-28,6);
    c.fillStyle=color;c.fillRect(x+22,top-3,(end-x-28)*v/max,6);
    label(w-9,top,v,color,10,'right')
   }
  }
  label(x,h-15,'实选 '+letter(chosen),mint,11,'left');
  label(w-11,h-15,'断线 '+letter(plain),violet,11,'right')
 }
 globalThis.installMotivePanel=function({analysis,config,downloadCSV,icon}){
  const std=Object.keys(GenesisModel.defaults).every(k=>config[k]===GenesisModel.defaults[k]);
  const cohort=GenesisSelection.origins(std?analysis.history[24]:undefined),root=$('gmPanel');
  const fields={seed:['种子',1,9999,1],stock:['每格材料',0,96,1],haze:['遮光强度',0,8,.5],
   strength:['连线强度',0,1.5,.05],traceRetention:['痕迹保留',0,.99,.01]};
  root.innerHTML='<div id="gmHead"><div id="gmPages">'+Object.entries(pages).map(([k,[s]])=>
   '<button data-page="'+k+'">'+s+'</button>').join('')+'</div>'+
   '<div id="gmNav"><select id="gmFilter" aria-label="记录范围"></select><button id="gmBack" aria-label="上一例">'+icon('prev')+'</button>'+
   '<input type="number" min="1" id="gmIndex" aria-label="样本编号"><span id="gmCount"></span><button id="gmMore" aria-label="下一例">'+icon('step')+'</button></div></div>'+
   '<div id="gmIntro"></div><div id="gmGrid"><div id="gmLeft"><div id="gmTop"><b id="gmFocus"></b><span id="gmResult"></span></div>'+
   '<canvas id="gmTrace" role="img" aria-label="内部连线和本轮请求"></canvas>'+
   '<div id="gmPlayer"><button id="gmPlay"></button><button id="gmPrev" aria-label="上一次竞争">'+icon('prev')+'</button>'+
   '<input id="gmTime" type="range" min="0" value="0" aria-label="同一个体的竞争回放"><button id="gmNext" aria-label="下一次竞争">'+icon('step')+'</button>'+
   btn('gmReplay','从头回放')+'</div><div id="gmMoves"></div></div><div id="gmRight"></div></div>'+
   '<div id="gmBase"><div id="gmConfig">'+Object.entries(fields).map(([k,[name,min,max,step]])=>
   '<label>'+name+'<input id="gm-'+k+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'"></label>').join('')+'</div>'+
   btn('gmReset','恢复默认')+btn('gmSave','导出记录')+'</div>'+
   '<details id="gmMethod"><summary>连线怎样生长？怎样检验目标和自我维护？</summary>'+
   note('新生回路继承决策参数和环段，内波和后天连线从零开始。每轮完成取材后，每对相距五段的节点读取本地双向振幅之和 x、y。保留部分旧痕迹，其余用 2xy / (1 + x² + y²) 更新。绝对值达到 0.12 连通，沿原符号的强度低于 0.06 断开。正负连线向相反方向旋转两股波，保持总强度。连线强度以弧度计，设为 0 会从出生关闭改写。')+
   note('只有实际执行的方案与真实流入写入痕迹。候选、存活判定和遗传变异沿用「自主选择」。每个方案的请求总量相同。表中可取量按此刻邻格游离材料估算，不含回路间转移。断线重选只改变本次竞争，整场关闭则会改变以后的环境、个体和样本。')+
   note('偏向分为某方向的实际请求减去各方案平均请求，再除以极差。没有差异就跳过。前后各六次竞争中都要有至少四次可比，前段取唯一最高正向或最低负向，后段沿用。样本要求活到第十二次竞争，不能代表早逝个体。代价指顺着原倾向选时，有另一个更少顺从倾向的方案可以多拿游离材料。')+
   note('新异度用孔隙 p / (1 + p) 和透光率，与自己曾发出请求时见过的读数求最近距离。第七次竞争起，在能发出请求的方向中，最远者须领先至少 0.02 且束数可变。方向、距离与得分由观察者事后计算。')+
   note('动机检验选每个个体前六次之后第一次正向追随的行动。自我维护检验在第 24 至 53 轮和第 72 至 101 轮各取第一次因断线改选的行动。两种实验都只干预一次，保留内部改写，随后继续 12 轮，不以未来存活筛选。所有指标只能描述行为，不能证明主观体验。')+'</details>';
  const right=$('gmRight'),filter=$('gmFilter');
  let opts,trial,report,control,branch,after=false,page='mesh',list=[],index=0,history=[],k=0,row=null,timer=null;
  const draw=()=>drawRing(row,after);
  const observer=new ResizeObserver(draw);observer.observe($('gmTrace'));
  function pause(){
   clearTimeout(timer);timer=null;
   $('gmPlay').innerHTML=icon('play');$('gmPlay').setAttribute('aria-label','播放竞争')
  }
  function dispose(){pause();observer.disconnect()}
  function remodel(){
   const {mesh,after:post}=row.decision,actor=trial.ancestry.get(row.id);
   const diff=(a,b)=>a.filter((x,i)=>x&&x!==b[i]).length;
   return head('这次经历留下了什么？')+
    stats([count(mesh),'原有连线'],[post?diff(post,mesh):'—','新连通'],[post?diff(mesh,post):'—','已断开'])+
    note('第 '+actor.g+' 代，第 '+actor.born+' 轮诞生。'+(post?'实际流入 '+sum(row.flow)+' 粒，回路现有 '+count(post)+' 条连线。':'本轮解体，内部结构不再更新。'))+
    tools('<button id="gmBefore" aria-pressed="'+!after+'">行动前</button><button id="gmAfter" aria-pressed="'+after+'" '+(post?'':'disabled')+'>行动后</button>')+
    note('青、紫代表两种相反的旋转方向。行动后，金色标出新连线。'+
     (history.length>1?'拖动时间轴回看该个体的 '+history.length+(filter.value==='changed'?' 次改选。':' 次竞争。'):''))+
    head('整场 · '+opts.rounds+' 轮')+
    stats([report.rows.length,'竞争次数'],[report.changed.length,'断线改选'],[trial.edits.formed,'连通次数'])+
    tools(btn('gmChanges','只看改选')+btn('gmOrigin','追踪此个体'))
  }
  function comparison(){
   const bias=page==='bias',key=bias?filter.value:'novel',a=report[key],key2=bias?'late':'score';
   const test=control?.[key];
   return head('整场对照 · '+(bias?(key==='approach'?'趋近':'回避')+'的后段均分':'对陌生方向的均分'))+
    table(['条件',bias?'个体数':'机会数','偏向分'],[
     ['实际选择',a.length,mean(a,key2)],['本次断线',a.length,mean(a,'plain')],
     ...(test?[['整场关闭',test.length,mean(test,key2)]]:[])])+
    (test?note('整场关闭会改变后来的环境和样本，无法逐个配对。'):
     tools(btn('gmControl','同种子 · 整场关闭改写')))+
    note('零分对应各方案等概率。正值表示多分，负值表示少分。'+(bias?'后段沿用前段选出的方向。':'分配给新异方向的请求也可能受当地材料和环段朝向影响。'))
  }
  function bias(s){
   const v=s.trace[k],match=s.early*s.late>0;
   return head('向'+dir[s.d]+' · '+(match?'后段仍同向':s.late===0?'后段持平':'后段反向'))+
    stats([fmt(s.early),'前六次均分'],[fmt(s.late),'后六次均分'],[s.costly+'/'+s.n,'后段有代价'])+
    '<div id="gmLeads">'+s.trace.map((v,i)=>'<button data-step="'+i+'" aria-pressed="'+(i===k)+'" title="第 '+v.r.t+' 轮">'+
     (v.score==null?'·':v.score>0?'+':v.score<0?'−':'0')+(v.costly?'*':'')+'</button>').join('')+'</div>'+
    note('前六次推断，后六次检验。点选符号回看。星号表示存在可多取材料、又较少追随原倾向的方案。')+
    note('第 '+row.t+' 轮向'+dir[s.d]+(v.score==null?'没有可比分配。':'偏向分 '+fmt(v.score)+'，断线后 '+fmt(v.plain)+'。'))+comparison()
  }
  function novel(s){
   return head('最陌生的方向 · '+dir[s.d])+
    stats([s.distance.toFixed(3),'最近历史距离'],[fmt(s.score),'实际偏向'],[fmt(s.plain),'断线偏向'])+
    note('此处孔隙读数 '+row.pore[s.d].toFixed(3)+'，透光率 '+row.light[s.d].toFixed(3)+'。'+
     '各方案平均给这里 '+(sum(row.decision.options.map(v=>v[s.d]))/row.decision.options.length).toFixed(1)+' 束，实际 '+row.action[s.d]+' 束。')+comparison()
  }
  function experiment(s){
   const goal=page==='goal',d=row.decision,i=goal?s.option:d.plain;
   let out=goal?head('打断一次向'+dir[s.d]+'的趋向')+
    note('前六次向'+dir[s.d]+'平均偏向 '+fmt(s.early)+'。这一次把 '+letter(d.chosen)+' 换成 '+letter(i)+'，向'+dir[s.d]+'的请求从 '+row.action[s.d]+' 束降到 '+d.options[i][s.d]+' 束。'):
    head('如果执行断线时的选择呢？')+
    note('第 '+row.t+' 轮只把 '+letter(d.chosen)+' 换成 '+letter(i)+'，连线依然存在。两侧都按实际流入更新，往后恢复自主竞争。');
   if(!branch)return out+tools(btn('gmFork','分出另一个世界 · 推演 12 轮'))+
    note(goal?'如果两边都活着，且连续两轮都有行动，累计方向差距缩至起点的一半以内，才记作一次补偿。':'只取两个固定窗口中首次断线改选的个体。无论后来是否消失都保留。');
   const b=branch,alive=x=>x?'仍在':'解体',recovery=goal?M.restored(b,s.d):null;
   out+=stats([alive(b.baseAlive),'第 '+b.end+' 轮 · 原选择'],[alive(b.altAlive),'第 '+b.end+' 轮 · 干预'])+
    head(goal?'向'+dir[s.d]+'的累计请求差':'四个方向的累计请求差')+
    '<div id="gmGap">'+b.steps.map(q=>{
     const v=q.both?(goal?Math.abs(q.delta[s.d]):q.gap):null;
     return '<div '+(v==null?'class="lost"':q.t===recovery?'class="hit"':'')+'><span>'+q.t+'</span>'+(v??'—')+'</div>'
    }).join('')+'</div>'+
    note('上排为轮次，下排为'+(goal?'该方向累计请求的绝对差。':'各方向累计请求的绝对差之和的一半。')+'一侧解体就停止比较。'+(goal?(recovery?'第 '+recovery+' 轮确认连续两轮差距至少减半。仍可能是环境反馈。':'没有观察到连续两轮的补偿。'):
     b.baseAlive===b.altAlive?'这对个体在终点的存续结果相同。':'单次行动改变了存续结果。无法据此推断自保意图。'));
   return out
  }
  function show(){
   const s=list[index];row=history[k]||null;
   const disabled=!row;
   $('gmIndex').value=list.length?index+1:'';$('gmIndex').max=Math.max(1,list.length);
   $('gmCount').textContent='/ '+list.length;$('gmIndex').disabled=disabled;
   $('gmBack').disabled=index<=0;$('gmMore').disabled=index+1>=list.length;
   $('gmPlayer').hidden=history.length<2;
   $('gmTime').max=Math.max(0,history.length-1);$('gmTime').value=k;
   $('gmPrev').disabled=k===0;$('gmNext').disabled=k+1>=history.length;
   draw();
   if(!row){
    $('gmFocus').textContent='暂无符合条件的记录';
    $('gmMoves').innerHTML=$('gmResult').textContent='';
    right.innerHTML=note('这一场没有满足检验条件的样本。可改变种子、增加材料或恢复默认。')+
     (['bias','novel'].includes(page)?comparison():'');
    return
   }
   const d=row.decision;
   $('gmFocus').textContent='#'+row.id+'  ·  第 '+row.t+' 轮'+(history.length>1?'  ·  '+(k+1)+' / '+history.length:'');
   $('gmResult').textContent=letter(d.chosen)+' → '+letter(d.plain)+(different(row)?'  断线改选':'  选择不变');
   $('gmTrace').setAttribute('aria-label','第 '+row.t+' 轮，'+(after?'行动后':'行动前')+count(after?d.after:d.mesh)+' 条连线，实选 '+letter(d.chosen)+'，断线 '+letter(d.plain));
   $('gmMoves').innerHTML=table(['方案',...dir,'可取量'],d.options.map((v,i)=>[
    letter(i)+(d.chosen===i?' <b>实选</b>':'')+(d.plain===i?' <em>断线</em>':'')+(branch?.option===i?' 干预':''),
    ...v,take(row,v)]));
   right.innerHTML=page==='mesh'?remodel():page==='bias'?bias(s):page==='novel'?novel(s):experiment(s)
  }
  function seek(i){
   k=Math.min(Math.max(0,i),Math.max(0,history.length-1));
   if(page==='mesh'&&history.length)index=list.indexOf(history[k]);
   after=false;show()
  }
  function select(i){
   pause();branch=null;
   index=Math.min(Math.max(0,i),Math.max(0,list.length-1));
   const s=list[index],v=s?.r||s;
   history=!s?[]:page==='mesh'?list.filter(r=>r.id===v.id):page==='bias'?s.trace.map(x=>x.r):[v];
   seek(!s?0:page==='bias'?6:history.indexOf(v))
  }
  function pick(key,first=null){
   filter.value=key;list=report[key];
   select(first?list.indexOf(first):0)
  }
  function visit(key){
   page=key;
   for(const b of $('gmPages').children)b.setAttribute('aria-pressed',b.dataset.page===key);
   $('gmIntro').textContent=pages[key][1];
   const selections={mesh:{rows:'全部竞争',changed:'断线改选'},bias:{approach:'趋近',avoid:'回避'},
    novel:{novel:'陌生方向'},goal:{challenges:'首次追随'},life:{probes:'固定窗口'}}[key];
   filter.innerHTML=Object.entries(selections).map(([k,s])=>'<option value="'+k+'">'+s+'</option>').join('');
   filter.disabled=filter.children.length===1;
   pick(filter.value,page==='mesh'?(report.probes[0]||report.changed[0]):null)
  }
  function compute(values){
   opts={...values};control=null;
   for(const k in fields)$('gm-'+k).value=opts[k];
   trial=M.run(cohort,opts);report=M.inspect(trial);visit(page)
  }
  function play(i){
   seek(i);
   if(k+1>=history.length){pause();return}
   $('gmPlay').innerHTML=icon('pause');$('gmPlay').setAttribute('aria-label','暂停竞争');
   timer=setTimeout(()=>play(k+1),850)
  }
  $('gmPages').onclick=e=>{if(e.target.dataset.page)visit(e.target.dataset.page)};
  filter.onchange=()=>pick(filter.value);
  $('gmIndex').onchange=e=>select(Math.trunc(+e.target.value)-1);
  $('gmBack').onclick=()=>select(index-1);$('gmMore').onclick=()=>select(index+1);
  $('gmPlay').onclick=()=>timer?pause():play(k===history.length-1?0:k);
  $('gmReplay').onclick=()=>{pause();play(0)};
  $('gmPrev').onclick=()=>{pause();seek(k-1)};$('gmNext').onclick=()=>{pause();seek(k+1)};
  $('gmTime').oninput=e=>{pause();seek(+e.target.value)};
  right.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   pause();
   if(b.dataset.step!==undefined)seek(+b.dataset.step);
   if(b.id==='gmBefore'||b.id==='gmAfter'){after=b.id==='gmAfter';show()}
   if(b.id==='gmChanges')pick('changed',row);
   if(b.id==='gmOrigin')pick('rows',report.rows.find(r=>r.id===row.id));
   if(b.id==='gmControl'){
    control=opts.strength?M.inspect(M.run(cohort,{...opts,strength:0})):report;
    show()
   }
   if(b.id==='gmFork'){
    branch=M.fork(cohort,trial,row,page==='goal'?list[index].option:row.decision.plain);
    show()
   }
  };
  for(const key in fields)$('gm-'+key).onchange=e=>{
   const b=e.target;if(!b.value||!b.validity.valid){b.value=opts[key];return}
   compute({...opts,[key]:+b.value})
  };
  $('gmReset').onclick=()=>{page='mesh';compute(M.defaults)};
  $('gmSave').onclick=()=>{
   const data=[['种子','每格材料','遮光强度','连线强度','痕迹保留','轮次','个体','亲代','代数','决策参数','行动前连线','行动后连线','候选分配 东南西北','实选','断线重选','游离材料','实际流入','存活','趋近方向','偏向分','趋近有代价','回避方向','偏向分','回避有代价','最陌生方向','距离','新异偏向','干预检验','干预方案','终点轮次','原个体仍在','干预后仍在','差距','补偿确认轮次']];
   const group=a=>new Map(a.flatMap(s=>s.trace.map(x=>[x.r,[dir[s.d],x.score,+x.costly]])));
   const pos=group(report.approach),neg=group(report.avoid),nov=new Map(report.novel.map(x=>[x.r,[dir[x.d],x.distance,x.score]]));
   const blank=['','',''];
   for(const r of report.rows){
    const a=trial.ancestry.get(r.id),d=r.decision,b=r===row?branch:null,g=page==='goal'?list[index]:null;
    data.push([opts.seed,opts.stock,opts.haze,opts.strength,opts.traceRetention,r.t,r.id,a.parent,a.g,a.code.join('/'),
     links(d.mesh),d.after?links(d.after):'解体',d.options.map(x=>x.join('/')).join(' | '),letter(d.chosen),letter(d.plain),
     r.free.join('/'),r.flow.join('/'),+r.live,...(pos.get(r)||blank),...(neg.get(r)||blank),...(nov.get(r)||blank),
     b?(g?'动机·'+dir[g.d]:'自我维护'):'',b?letter(b.option):'',b?.end,b?+b.baseAlive:'',b?+b.altAlive:'',
     b?.steps.map(x=>x.both?(g?Math.abs(x.delta[g.d]):x.gap):'—').join('/'),b&&g?M.restored(b,g.d):null])
   }
   downloadCSV('Genesis-Motive-'+opts.seed+'.csv',data)
  };
  compute(M.defaults);return {pause,dispose}
 }
})();
