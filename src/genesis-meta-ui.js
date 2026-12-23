(function(){
 'use strict';
 const {fit}=ConflictView.stars;
 const Z=GenesisMeta,$=id=>document.getElementById(id);
 const mint='#75efd5',violet='#ba9eff',gold='#ffc074',dim='#96aec6';
 const dir='东南西北',letter=i=>i<0?'并列':'ABCD'[i];

 const pages={
  rules:['改写法则','经历先改变写入规则，规则再决定哪些连线接通。把上一轮的输入原样保留，只换写入规则，观察本轮选择。'],
  echo:['反思检验','把同一段经历交给刚刚更新过的规则。原先接通的线还会接通吗？这是观察者做的重放，个体没有被告知结果。'],
  pause:['自律检验','当第一拍的领先方案违背了过去的取向，它会在最终行动时转回来吗？单独标记可能少取材料的情形。'],
  values:['价值取向','从前六次选择推断偏向的环境特征。接下来六次里，当这种特征换了方位，原来的倾向还在吗？'],
  will:['意志分支','让同一个体从此刻分成两条历史。一侧继续改写法则，另一侧只锁定法则，两侧的连线和行动仍自由演化。']
 };
 const btn=(id,s)=>'<button id="'+id+'">'+s+'</button>';
 const head=s=>'<h3>'+s+'</h3>',note=s=>'<p>'+s+'</p>';
 const tools=s=>'<div class="gzTools">'+s+'</div>';
 const stats=(...pairs)=>'<div class="gzStats">'+pairs.map(([v,s])=>'<div><strong>'+v+'</strong>'+s+'</div>').join('')+'</div>';
 const table=(header,rows)=>'<table><thead><tr>'+header.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const sum=v=>v.reduce((a,b)=>a+b,0);
 const fmt=x=>x==null?'—':(x>0?'+':'')+x.toFixed(3);
 const mean=(a,k)=>a.length?fmt(sum(a.map(x=>x[k]))/a.length):'—';

 const link=v=>v===1?'正连':v===-1?'负连':'断开';
 const target=v=>v.axis==='pore'?(v.sign>0?'高孔隙':'低孔隙'):(v.sign>0?'高透光':'低透光');
 const pct=(n,d)=>d?(100*n/d).toFixed(1)+'%':'—';
 const changed=s=>s.base&&s.alt&&Z.difference(s.base,s.alt)>0;
 const take=(r,i)=>sum(r.decision.options[i].map((v,k)=>Math.min(v,r.available[k])));
 const rad=a=>(a*180/Math.PI).toFixed(1)+'°';
 // Angle at the inner endpoint is measured from that site's radial line.
 // A zero angle keeps the initial, purely correlation-based writing law.
 function wheel(r,k,version){
  const z=fit($('gzTrace'));if(!z)return;
  const {w,h,c}=z;
  function label(x,y,s,col=dim,size=11,align='center'){
   c.textAlign=align;c.textBaseline='middle';c.font='500 '+size+'px system-ui,sans-serif';c.fillStyle=col;c.fillText(s,x,y)
  }
  if(!r){label(w/2,h/2,'暂无可比记录');return}
  const d=r.decision,source=d.source,n=d.mesh.length;
  const states={held:['锁定起点',d.rule,d.mesh],actual:['实际写入',source?.angle,d.mesh],fixed:['初生法则',null,d.fixedMesh],
   frozen:['撤销一次修订',source?.previous,d.frozenMesh],again:['更新后重放',d.rule,version.mask]};
  const [name,angles,mask]=states[version.key];
  const wide=w>=415,cx=wide?w*.30:w/2,cy=h/2,R=Math.min(cy-27,cx-20),tau=2*Math.PI;
  const point=(a,m=1)=>[cx+R*m*Math.sin(a),cy-R*m*Math.cos(a)];
  const dot=(x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill()};
  const path=(a,b,col,width=1)=>{c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineWidth=width;c.strokeStyle=col;c.stroke()};
  const halo=c.createRadialGradient(cx,cy,0,cx,cy,R+20);
  halo.addColorStop(0,'#071728');halo.addColorStop(.77,'#18435d75');halo.addColorStop(1,'#0a203600');
  dot(cx,cy,R+20,halo);
  for(const m of [.33,.52,.75,1,1.09]){
   c.beginPath();c.arc(cx,cy,R*m,0,tau);c.strokeStyle=m===.52?'#486e8d':'#29415b';c.lineWidth=1;c.stroke()
  }
  for(let j=1;j<=n;j++){
   const i=(j+k)%n,a=tau*i/n,b=angles?.[i]||0,col=i===k?gold:mask[i]>0?mint:mask[i]<0?violet:'#61809c';
   const end=point(a+b,.52);
   path(point(a,1.05),point(a,i===k?1.15:1.09),col);
   c.save();c.beginPath();c.moveTo(...point(a));
   c.bezierCurveTo(...point(a,.80),...point(a+b,.74),...end);
   c.strokeStyle=col+(i===k?'ff':mask[i]?'de':'72');c.lineWidth=i===k?3:mask[i]?1.7:1;
   if(i===k||mask[i]){c.shadowBlur=i===k?10:4;c.shadowColor=col}
   c.stroke();c.restore();
   dot(...point(a),i===k?4:2.1,col);dot(...end,i===k?3:1.65,col)
  }
  const angle=angles?.[k]||0;
  dot(cx,cy,.33*R,'#081421f2');
  label(cx,cy-8,'#'+(k+1),gold,15);label(cx,cy+10,rad(angle),'#e7f4fb',11);
  label(cx,13,name+'  ·  '+n+' 个接点','#c6d9e9');
  label(cx-61,h-12,'正连 '+mask.filter(a=>a>0).length,mint);
  label(cx,h-12,'断开 '+mask.filter(a=>!a).length);
  label(cx+61,h-12,'负连 '+mask.filter(a=>a<0).length,violet);
  if(wide){
   const x=w*.60,end=w-19,mid=(x+end)/2;
   label(x,25,'接点 '+(k+1)+'  ·  '+link(mask[k]),gold,13,'left');
   const bars=[['同振权重',Math.cos(angle),mint],['强弱差权重',Math.sin(angle),violet]];
   bars.forEach(([s,v,col],i)=>{
    const y=h*(.24+i*.28);
    label(x,y,s,dim,12,'left');label(end,y,fmt(v),col,12,'right');
    c.fillStyle='#23394f';c.fillRect(x,y+15,end-x,7);
    c.fillStyle=col;c.fillRect(mid,y+15,v*(end-mid),7);
    path([mid,y+10],[mid,y+27],'#bbd2e7')
   });
   label(x,h-43,'本轮胜者',dim,12,'left');
   label(end,h-43,version.key==='again'?'仅重放写入':letter(d[version.key]??d.winner),mint,14,'right');
   label(x,h-18,'点选外环查看各接点',dim,11,'left')
  }
  return {cx,cy,R,n}
 }
 globalThis.installMetaPanel=function({analysis,config,downloadCSV,icon}){
  const std=Object.keys(GenesisModel.defaults).every(k=>config[k]===GenesisModel.defaults[k]);
  const cohort=GenesisSelection.origins(std?analysis.history[24]:undefined),root=$('gzPanel');
  const fields={seed:['种子',1,9999,1],stock:['每格材料',0,96,1],haze:['遮光强度',0,8,.5],
   gain:['修订强度',0,12,.5],traceRetention:['痕迹保留',0,.99,.01]};
  root.innerHTML='<div id="gzHead"><div id="gzPages">'+Object.entries(pages).map(([k,[s]])=>
   '<button data-page="'+k+'">'+s+'</button>').join('')+'</div>'+
   '<div id="gzNav"><select id="gzFilter" aria-label="记录范围"></select><button id="gzBack" aria-label="上一例">'+icon('prev')+'</button>'+
   '<input type="number" min="1" id="gzIndex" aria-label="样本编号"><span id="gzCount"></span><button id="gzMore" aria-label="下一例">'+icon('step')+'</button></div></div>'+
   '<div id="gzIntro"></div><div id="gzGrid"><div id="gzLeft"><div id="gzTop"><b id="gzFocus"></b><span id="gzResult"></span></div>'+
   '<canvas id="gzTrace" role="img" aria-label="各接点的写入规则和连线状态"></canvas>'+
   '<div id="gzSite"><button id="gzPrev" aria-label="上一接点">'+icon('prev')+'</button><span id="gzNumber"></span>'+
   '<input type="range" id="gzRange" min="1" aria-label="接点位置"><button id="gzNext" aria-label="下一接点">'+icon('step')+'</button></div>'+
   '<div id="gzMoves"></div></div><div id="gzRight"></div></div>'+
   '<div id="gzBase"><div id="gzConfig">'+Object.entries(fields).map(([k,[name,min,max,step]])=>
   '<label>'+name+'<input id="gz-'+k+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'"></label>').join('')+'</div>'+
   btn('gzReset','恢复默认')+btn('gzSave','导出记录')+'</div>'+
   '<details id="gzMethod"><summary>哪些法则可以改变？怎样区分行为和主观意图？</summary>'+
   note('每一条潜在连线都有独立角度 θ，出生时全为零。两端位移 x、y 产生同振量 2xy 和强弱差 x²−y²，都除以 1+x²+y²。写入信号等于同振量乘 cos θ 加上强弱差乘 sin θ。旋转改变两种输入的权重，甚至能让原本促进连通的信号反过来抑制它。')+
   note('用本轮和上轮的强弱差与痕迹增量组成两个向量，取它们的有向面积。新角度等于旧角度的 94% 加上修订强度乘这个面积，限制在 ±180° 内。角度更新只能作用于以后的写入。底层更新式、连通阈值和材料守恒仍固定。只有真实执行过的波和流入能改变规则。')+
   note('初生法则将上一轮写入角度暂置为零。撤销修订仅撤销上次写入所用的最近一次角度变化。两者都保留当时的输入、写入前痕迹和连线，再以相同内波、决策参数和候选重选。修订强度设为零可整场复现「内生目标」。')+
   note('用各方向请求束数加权平均孔隙 p/(1+p) 和透光率。每轴得分为实际读数减去候选均值再除以极差，极差低于 0.001 跳过。前六次竞争每轴至少四次可比才参与，选择平均分绝对值唯一最高且非零的轴，锁定符号。后六次只按原取向评估，正分表示顺从。')+
   note('换位要求最符合取向的可请求方向唯一，且此前从未最优，或与此前唯一最常最优的方向不同。自律检验计入后六次首拍有唯一领先者且得分为负的机会。可取量只算当时邻格游离材料。两个检验独立取样，不要求个体活满十二次竞争。')+
   note('意志分支在第 24 至 53、72 至 101 轮各取首次规则角度已有变化的竞争，不按后果筛选。继续观察 12 轮，仅追踪原个体。所有重放和评分都在观察端，无法据此认定个体具有主观反思、价值观或自由意志。')+'</details>';
  const right=$('gzRight'),filter=$('gzFilter');
  let trial,opts,report,branch=null,index=0,page='rules',list=[],row,site=0,version,geo;
  const draw=()=>{geo=wheel(row,site,version)};
  const observer=new ResizeObserver(draw);observer.observe($('gzTrace'));
  function pause(){clearInterval(timer);timer=null;const b=$('gzPlay');if(b)b.textContent='回放此生'}
  function dispose(){pause();observer.disconnect()}
  let timer=null;
  function displaySite(){
   const d=row.decision,x=d.source,k=site;
   $('gzRange').max=d.mesh.length;$('gzRange').value=k+1;
   $('gzNumber').textContent='接点 '+(k+1)+' / '+d.mesh.length;
   const alternatives=[['fixed','初生法则',0,d.fixedMesh],['frozen','撤销修订',x?.previous[k]||0,d.frozenMesh],
    ['actual','实际写入',x?.angle[k]||0,d.mesh]];
   if(page==='echo')alternatives.push(['again','更新重放',d.rule[k],version.mask]);
   if(page==='will')alternatives.push(['held','锁定起点',d.rule[k],d.mesh]);
   const selected=alternatives.find(v=>v[0]===version.key);
   const buttons=alternatives.map(([key,name,a,mesh])=>[
    '<button data-law="'+key+'" aria-pressed="'+(key===version.key)+'">'+name+'</button>',rad(a),link(mesh[k]),
    key==='again'?'—':letter(d[key]??d.winner)]);
   $('gzMoves').innerHTML=table(['换法则重放','角度','连线','胜者'],buttons)+
    note(x?'此处同振权重 '+fmt(Math.cos(selected[2]))+'，强弱差权重 '+fmt(Math.sin(selected[2]))+'。弯曲方向与幅度表示写入角度。':'刚刚诞生，还没有上轮写入。');
   draw()
  }
  function rules(){
   const d=row.decision,x=d.source;
   const a=Z.difference(d.mesh,d.fixedMesh),b=Z.difference(d.mesh,d.frozenMesh);
   const history=report.rows.filter(v=>v.id===row.id);
   return head('一次修订能改变选择吗？')+
    stats([a,'换回初生 · 变化条数'],[b,'撤销修订 · 变化条数'])+
    note(!x?'这个个体还没有写入过。':('第 '+(row.t-1)+' 轮留下的连线让 '+letter(d.winner)+' 胜出。撤销用于那次写入的最近一次修订，'+
     (d.winner===d.frozen?'胜者不变。':'胜者换成 '+letter(d.frozen)+'。')))+
    table(['方案',...dir,'可取量'],d.options.map((v,i)=>[letter(i)+(d.chosen===i?' · 实选':''),...v,take(row,i)]))+
    head('整场 · '+report.rows.length+' 次竞争')+
    stats([report.changed.length,'换回初生后改选'],[report.recent.length,'撤销修订后改选'])+
    tools(btn('gzPlay',timer?'暂停回放':'回放此生')+btn('gzRecent','只看撤销后改选'))+
    note('本个体共有 '+history.length+' 次竞争。回放保留接点编号。')
  }
  function reflection(s){
   const d=row.decision,x=d.source,i=s.reverted.includes(site)?site:s.reverted[0];
   return head('它会再次写下相同的连线吗？')+
    stats([s.reverted.length,'本例回到原状'],[report.reflections.length,'全场出现回退的场次'])+
    note('接点 '+(i+1)+' 的原状态是'+link(x.old[i])+'。用完全相同的输入和写入前痕迹，只替换更新规则。')+
    table(['重放条件','角度','写入结果'],[
     ['原写入',rad(x.angle[i]),link(d.mesh[i])],['仅自然衰减',rad(.94*x.angle[i]),link(s.passive[i])],
     ['纳入这次经历',rad(d.rule[i]),link(s.again[i])]])+
    tools(s.reverted.map(j=>'<button data-site="'+j+'">接点 '+(j+1)+'</button>').join(''))+
    note('这里只选原写入改变了连线、单靠衰减保留结果、加入经历后却会回到原状的例子。重放由观察者发起，这只说明经历改变了处理同一输入的方式。')
  }
  function orientation(s){
   const d=row.decision,a=report.transfer,b=report.restraint;
   const label=target(s),axis=s.axis==='pore'?'孔隙':'透光';
   const begin=head('前六次 · 偏向'+label)+stats([fmt(s.early),'前段均分'],[fmt(s.score),'本次得分'],[fmt(s.fixed),'换回初生'])+
    note('相对候选均值，正分顺着原取向，负分与之相反。');
   if(page==='values'){
    return begin+note((s.prev<0?'前段最优方位没有唯一众数。':'前段最常在'+dir[s.prev]+'侧遇到这种特征。')+
     '这次最符合的是'+dir[s.dir]+'侧，'+(s.score>0?'依然偏向它。':s.score<0?'选择偏离了它。':'恰好处在均值。'))+
     table(['方向',axis,'实际请求','换回初生'],Array.from(dir,(v,i)=>[
      v+(i===s.dir?' · 最优':''),(s.axis==='light'?row.light[i]:row.pore[i]/(1+row.pore[i])).toFixed(4),row.action[i],d.options[d.fixed][i]]))+
     head('整场 · '+a.length+' 次换位')+stats([a.filter(x=>x.score>0).length,'同向次数'],[mean(a,'score'),'实际均分'],[mean(a,'fixed'),'换回初生'])+
     note('同一个体可以贡献多次记录。跨方位的偏向可能来自端口结构和环境差异，尚不能说明存在稳定的价值观。')
   }
   return begin+table(['行动','方案','取向分','可取量'],[
    ['首拍领先',letter(d.first),fmt(s.first),take(row,d.first)],['最终执行',letter(d.winner),fmt(s.score),take(row,d.winner)],
    ['换回初生',letter(d.fixed),fmt(s.fixed),take(row,d.fixed)]])+
    note(s.cost?'最终转回原取向，按当时的游离材料计算，比首拍方案少取 '+s.cost+' 粒。':s.score>0?'出现转向，可取量没有减少。':'最终没有转回原取向。')+
    head('整场 · '+b.length+' 次首拍冲突')+
    stats([b.filter(v=>v.score>0).length,'转回取向'],[report.costly.length,'转回且少取'],[b.filter(v=>v.fixedCost).length,'初生时转回且少取'])+
    note('材料量只在行动之后核算。即使放弃了眼前材料，也可能是内部波动的结果。')
  }
  function will(){
   let out=head('从第 '+row.t+' 轮开始锁定 #'+row.id)+
    note('锁定起点显示本轮将使用的角度，实际写入显示上一轮用过的角度。只锁定这个个体，两侧从相同的材料、环境和种子出发。');
   if(!branch)return out+tools(btn('gzFork','分出两条历史 · 演化 12 轮'))+
    note('每场预先指定两个时间窗口。先观察规则差异，再看差异何时传到连线和行动。');
   const {steps,end,baseAlive,altAlive}=branch,first=f=>steps.find(f)?.t??'—';
   const lane=(text,field,format)=>'<div class="gzLane"><span>'+text+'</span>'+steps.map(v=>{
    const n=field(v);
    return '<i class="'+(n==null?'absent':n?'on':'')+'">'+(n==null?'·':format?format(n):n)+'</i>'
   }).join('')+'</div>';
   return out+stats([first(v=>v.rules>0),'规则首异轮'],[first(v=>v.links>0),'连线首异轮'],[first(changed),'行动首异轮'])+
    '<div id="gzBranch">'+lane('轮次',x=>x.t)+lane('规则',x=>x.rules)+lane('连线',x=>x.links)+
    lane('行动',x=>x.base&&x.alt?+changed(x):null,n=>n?'异':'同')+'</div>'+
    note('上两行数值为不同的接点数，圆点表示无法比较。行动只比较两边都发出请求的轮次。')+
    head('第 '+end+' 轮 · 原个体')+stats([baseAlive?'仍在':'解体','继续修订'],[altAlive?'仍在':'解体','锁定规则'])+
    note(first(changed)==='—'?'窗口内没有看到双方可比的行动分歧。':'锁定内部规则改变了后来的选择。确定性动力学也能产生这种分歧。')
  }
  function show(){
   const s=list[index];row=s?.r||s;
   $('gzIndex').value=list.length?index+1:'';$('gzIndex').max=Math.max(1,list.length);
   $('gzCount').textContent='/ '+list.length;$('gzIndex').disabled=!row;
   $('gzBack').disabled=index===0;$('gzMore').disabled=index+1>=list.length;
   $('gzSite').hidden=!row;
   if(!row){
    $('gzFocus').textContent='暂无符合条件的记录';
    $('gzMoves').innerHTML=$('gzResult').textContent='';
    right.innerHTML=note('本场没有满足条件的样本。可调整修订强度、种子或恢复默认。');draw();return
   }
   const d=row.decision;
   $('gzFocus').textContent='#'+row.id+'  ·  第 '+row.t+' 轮';
   $('gzResult').textContent=letter(d.winner)+' 实选  /  '+letter(d.frozen)+' 撤销修订';
   displaySite();
   right.innerHTML=page==='rules'?rules():page==='echo'?reflection(s):page==='will'?will():orientation(s)
  }
  function select(i,keep=false){
   if(!keep)pause();
   index=Math.min(Math.max(0,i),Math.max(0,list.length-1));branch=null;
   const s=list[index],d=(s?.r||s)?.decision;
   version=page==='echo'?{key:'again',mask:s?.again}:{key:page==='will'?'held':'actual'};
   if(d&&!keep){
    const x=d.source;
    const ranks=d.mesh.map((v,j)=>10*(v!==d.frozenMesh[j])+5*(v!==d.fixedMesh[j])+Math.abs(x?.angle[j]||0));
    site=s.reverted?.[0]??ranks.indexOf(Math.max(...ranks))
   }
   show()
  }
  function pick(key,focus){
   filter.value=key;list=report[key];select(focus?list.indexOf(focus):0)
  }
  function visit(key){
   page=key;
   for(const b of $('gzPages').children)b.setAttribute('aria-pressed',b.dataset.page===key);
   $('gzIntro').textContent=pages[key][1];
   const groups={rules:{rows:'全部竞争',changed:'初生改选',recent:'撤销后改选'},echo:{reflections:'写入回退'},
    pause:{restraint:'首拍冲突',costly:'转回且少取'},values:{transfer:'方位变化'},will:{probes:'固定窗口'}}[key];
   filter.innerHTML=Object.entries(groups).map(([k,s])=>'<option value="'+k+'">'+s+'</option>').join('');
   filter.disabled=filter.children.length===1;
   pick(filter.value,key==='rules'?report.recent[0]:key==='pause'?report.costly[0]:null)
  }
  function compute(values){
   opts={...values};
   for(const k in fields)$('gz-'+k).value=opts[k];
   trial=Z.run(cohort,opts);report=Z.inspect(trial);
   report.costly=report.restraint.filter(s=>s.cost>0);
   visit(page)
  }
  $('gzPages').onclick=e=>{if(e.target.dataset.page)visit(e.target.dataset.page)};
  filter.onchange=()=>pick(filter.value);
  $('gzIndex').onchange=e=>select(Math.trunc(+e.target.value)-1);
  $('gzBack').onclick=()=>select(index-1);$('gzMore').onclick=()=>select(index+1);
  function move(k){
   if(!row)return;
   const n=row.decision.mesh.length;site=(k+n)%n;show()
  }
  $('gzPrev').onclick=()=>move(site-1);$('gzNext').onclick=()=>move(site+1);
  $('gzRange').oninput=e=>move(+e.target.value-1);
  $('gzTrace').onclick=e=>{
   if(!geo)return;
   const {cx,cy,R,n}=geo,rect=e.currentTarget.getBoundingClientRect();
   const dx=e.clientX-rect.left-cx,dy=e.clientY-rect.top-cy;
   const distance=Math.hypot(dx,dy);
   if(distance>=R*.7&&distance<=R*1.2)move(Math.round(n*Math.atan2(dx,-dy)/(2*Math.PI)))
  };
  $('gzMoves').onclick=e=>{
   if(e.target.dataset.law){version.key=e.target.dataset.law;displaySite()}
  };
  right.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.site!==undefined){version.key='again';move(+b.dataset.site)}
   if(b.id==='gzRecent')pick('recent',row);
   if(b.id==='gzPlay'){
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
   if(b.id==='gzFork'){branch=Z.fork(cohort,trial,row);show()}
  };
  for(const key in fields)$('gz-'+key).onchange=e=>{
   const b=e.target;if(!b.value||!b.validity.valid){b.value=opts[key];return}
   compute({...opts,[key]:+b.value})
  };
  $('gzReset').onclick=()=>{page='rules';compute(Z.defaults)};
  $('gzSave').onclick=()=>{
   const data=[['种子','每格材料','遮光','修订强度','痕迹保留','轮次','个体','亲代','实际写入角度 弧度','撤销修订角度','当前规则角度','实际连线','初生连线','撤销修订连线','方案 东南西北','首拍','实际','初生','撤销修订','实际流入','重放回退接点','前段取向','换位','取向分','初生取向分','首拍冲突','转回且少取','锁定终点','各轮规则差','各轮连线差','各轮行动不同','原个体存续','锁定侧存续']];
   const map=a=>new Map(a.map(x=>[x.r,x]));
   const echo=map(report.reflections),transfer=map(report.transfer),restraint=map(report.restraint);
   const angles=v=>v?'角 '+v.map(x=>x.toFixed(6)).join('/'):'';
   const mesh=v=>'线 '+v.map(link).join('/');
   for(const r of report.rows){
    const d=r.decision,b=r===row?branch:null,s=restraint.get(r)||transfer.get(r);
    const series=f=>b?b.steps.map(x=>f(x)??'—').join('/'):'';
    data.push([opts.seed,opts.stock,opts.haze,opts.gain,opts.traceRetention,r.t,r.id,trial.ancestry.get(r.id).parent,
     angles(d.source?.angle),angles(d.source?.previous),angles(d.rule),mesh(d.mesh),mesh(d.fixedMesh),mesh(d.frozenMesh),
     d.options.map(v=>v.join('/')).join(' | '),letter(d.first),letter(d.winner),letter(d.fixed),letter(d.frozen),
     r.flow.join('/'),echo.get(r)?.reverted.map(i=>i+1).join('/'),s?target(s):'',+transfer.has(r),s?.score,s?.fixed,
     +restraint.has(r),s?.cost,b?.end,series(x=>x.rules),series(x=>x.links),series(x=>x.base&&x.alt?+changed(x):null),
     b?+b.baseAlive:'',b?+b.altAlive:''])
   }
   downloadCSV('Genesis-Meta-'+opts.seed+'.csv',data)
  };
  compute(Z.defaults);return {pause,dispose}
 }
})();
