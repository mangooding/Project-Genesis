(function(){
 'use strict';
 function jobs(){
  const Q=GenesisInquiry;
  let cohort,w,p;
  return function work({kind,origins,settings,index,disabled,field,clamp}){
   if(kind==='fork')return Q.fork(cohort,w,p.all[index],disabled,field,8,clamp);
   cohort=origins;w=Q.run(cohort,settings);p=Q.inspect(w);
   return p
  }
 }
 const Q=GenesisInquiry,$=id=>document.getElementById(id);
 const mint='#76efd2',gold='#ffca7b',violet='#ba9cff',dim='#91abc9',ice='#e1efff';
 const phi=n=>'Φ '+n.toString(16).toUpperCase().padStart(2,'0');
 const choice=x=>'ABCD'[x],axis=x=>x>0?'东西':'南北';
 const note=s=>'<p>'+s+'</p>',head=s=>'<h3>'+s+'</h3>';
 const tools=s=>'<div class="gqTools">'+s+'</div>';
 const btn=(k,s)=>'<button data-do="'+k+'">'+s+'</button>';
 const highlight=(v,b)=>b?'<em>'+v+'</em>':v;
 const stats=(...a)=>'<div class="gqStats">'+a.map(([v,k])=>'<div><strong>'+v+'</strong>'+k+'</div>').join('')+'</div>';
 const table=(cols,rows)=>'<table><thead><tr>'+cols.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(r=>'<tr>'+r.map(s=>'<td>'+s+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const pct=(n,d)=>d?(100*n/d).toFixed(1)+'%':'—';
 const signed=v=>(v>0?'+':'')+v.toFixed(2);
 const title=k=>({gain:'当前规则',old:'回退一次',reset:'清空矩阵'})[k];
 const pages={
  chain:['推导检验','保留两条作用，再逐条撤去。观察同一形态需要哪些条件才能产生。金线标出选中路径，圆心是当前重放结果。',
   {chains:'双重依赖',mediated:'经由中间项',fresh:'出现新形态',critical:'单路可改判',both:'全部相遇'}],
  force:['支持与否定','固定全部输入，只撤去一条作用。若目标少占一个位置，称原作用为支持。若多占一个，称原作用为抑制。',
   {conflict:'同一目标受力相反',support:'存在支持',oppose:'存在抑制',actions:'引起行动改变',probes:'固定窗口',both:'全部相遇'}],
  doubt:['怀疑与反思','每次接收都让同一批形态相互影响三次。观察先改变、随后又回到先前形态的情形。重复出现也可能只是振荡。',
   {doubts:'离开后又返回',shifts:'最终形态改变',both:'全部相遇'}],
  rule:['判断法则','同一生命下一次接收时，单独回退它最近一次规则修改。输入、位置和波动都保持不变。',
   {revised:'回退引起改选',ruled:'回退改变形态',reversed:'作用符号也反转',moving:'有过规则修改机会'}],
  views:['世界观','将同轮另一位生命的判断矩阵放到当前读者身上，仍由当前读者面对原来的思想。观察同一组输入能否得到不同结果。',
   {different:'换入后形态不同',compared:'全部可比',exceptions:'同形作用反转',tests:'同形跨宿主复验'}],
  world:['宇宙自述','把所有接收者的回响合起来，能提前一轮读出整个世界的变化吗？只用前半场选择读出方向，后半场不再修正。',
   {tested:'后半场盲测',wins:'优于无作用',miss:'落后于无作用',turns:'全场方向改变'}]
 };
 function canvasPaint(e,context){
  const view=ConflictView.stars.fit($('gqMap'));if(!view||!e)return [];
  const {c,w,h}=view,small=w<390;
  function text(x,y,s,col=dim,n=11,align='center'){
   c.font='500 '+n+'px system-ui,sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y)
  }
  function disc(x,y,r,col,fill=false){
   c.beginPath();c.arc(x,y,r,0,2*Math.PI);
   if(fill){c.fillStyle=col;c.fill()}else{c.strokeStyle=col;c.lineWidth=1;c.stroke()}
  }
  function line(x,y,X,Y,col,weight=1){
   c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=weight;c.strokeStyle=col;c.stroke()
  }
  const {report,field,disabled,clamp,selected,current,page}=context;
  if(page==='world'){
   const rows=report.tested,x=t=>22+(t-61)*(w-44)/58;
   const bottom=h-40,step=(bottom-37)/3;
   text(14,18,'上方为东西，下方为南北',ice,11,'left');
   text(w-14,18,'第 '+e.t+' 轮',gold,11,'right');
   c.fillStyle='#ffc5721a';c.fillRect(x(e.t)-5,30,10,bottom-22);
   for(let i=0;i<3;i++){
    const key=['guess','base','truth'][i],col=[mint,violet,gold][i],mid=50+i*step+step*.44;
    text(15,mid-25,['回响预测','无作用预测','下一轮实际'][i],col,11,'left');
    line(22,mid,w-22,mid,'#2d435e');
    for(let j=0;j<rows.length;j++){
     const a=rows[j],b=rows[j-1],y=mid-a[key]*12;
     if(b&&b.t===a.t-1)line(x(b.t),mid-b[key]*12,x(a.t),y,col+'83',1.4);
     disc(x(a.t),y,a===e?3.7:1.65,col,true)
    }
   }
   for(const t of [61,75,90,105,119])text(x(t),h-16,'T'+t,dim,10);
   return []
  }
  const {q}=e,half=w/2,mid=h*.49;
  const path=page==='chain'&&e.path?[e.path.a,e.path.b]:
   page==='force'&&e.contest?[e.contest.yes,e.contest.no]:[];
  const order=[...new Set([...path.flatMap(k=>[q.edges[k].i,q.edges[k].j]),...q.ids.map((_,k)=>k)])];
  const pts=[];
  const n=order.length,r=small?17:21;
  const positions=n===2?[[.19,.48],[.81,.48]]:n===3?[[.17,.66],[.50,.19],[.83,.66]]:
   n===4?[[.15,.47],[.5,.17],[.85,.47],[.5,.75]]:[[.16,.35],[.50,.17],[.84,.35],[.72,.74],[.28,.74]];
  order.forEach((k,i)=>{pts[k]=[positions[i][0]*w,positions[i][1]*h]});
  if(n===1)pts[0]=[.18*w,.48*h];
  const hits=[];
  function edge(k){
   const edge=q.edges[k],{i,j}=edge,[x,y]=pts[i],[a,b]=pts[j];
   const angle=Math.atan2(b-y,a-x),u=Math.cos(angle),v=Math.sin(angle);
   const cx=(x+a)/2-v*23,cy=(y+b)/2+u*23;
   const muted=disabled.includes(k);
   const active=k===selected||path.includes(k);
   const delta=e.changes[k].delta;
   const col=muted?'#677791':clamp===k?violet:active?gold:delta>0?mint:delta<0?violet:'#45607a';
   const point=(x,y,d)=>{
    const a=Math.atan2(cy-y,cx-x);
    return [x+Math.cos(a)*d,y+Math.sin(a)*d]
   };
   const [sx,sy]=point(x,y,r+2),[tx,ty]=point(a,b,r+4);
   c.save();c.lineWidth=active?2:1;c.strokeStyle=col;
   if(muted)c.setLineDash([4,4]);
   c.globalAlpha=active?1:delta ? .78 : .36;
   c.beginPath();c.moveTo(sx,sy);c.quadraticCurveTo(cx,cy,tx,ty);c.stroke();
   c.setLineDash([]);
   const dir=Math.atan2(cy-ty,cx-tx);
   for(const s of [-.48,.48])line(tx,ty,tx+Math.cos(dir+s)*7,ty+Math.sin(dir+s)*7,col,active?2:1);
   const mx=(sx+2*cx+tx)/4,my=(sy+2*cy+ty)/4;
   if(active){disc(mx,my,7,'#102135',true);disc(mx,my,7,col);text(mx,my,muted?'×':clamp===k?'锁':path.includes(k)?String(path.indexOf(k)+1):'•',col,10)}
   hits.push({x:mx,y:my,k});c.restore()
  }
  const indexes=q.edges.map((_,i)=>i);
  indexes.filter(i=>!path.includes(i)&&i!==selected).forEach(edge);
  path.filter(i=>i!==selected).forEach(edge);if(q.edges[selected])edge(selected);
  for(let i=0;i<n;i++){
   const [x,y]=pts[i],code=q.codes[i];
   disc(x,y,r,'#0a1728',true);disc(x,y,r,'#3b526d');
   for(let k=0;k<8;k++){
    const a=k*Math.PI/4-Math.PI/2,on=code&(128>>k);
    const f=on?r-3:r-7;
    line(x+Math.cos(a)*4,y+Math.sin(a)*4,x+Math.cos(a)*f,y+Math.sin(a)*f,on?mint:violet,1.4);
    disc(x+Math.cos(a)*f,y+Math.sin(a)*f,1.7,on?mint:violet,true)
   }
   const s=q.ids[i]+' · '+phi(code);
   const ty=y<h*.3?y-r-11:y+r+12;
   text(x,ty,s,ice,small?10:11)
  }
  const cy=mid-1;
  disc(half,cy,small?23:27,'#0a1728',true);disc(half,cy,small?23:27,gold);
  text(half,cy,phi(current.code),gold,small?12:14);
  return hits
 }
 globalThis.installInquiryPanel=function({analysis,config,downloadCSV,icon}){
  const std=Object.keys(GenesisModel.defaults).every(k=>config[k]===GenesisModel.defaults[k]);
  const origins=GenesisSelection.origins(std?analysis.history[24]:undefined),root=$('gqPanel');
  const fields={seed:['种子',1,9999,1],duration:['留存轮数',1,120,1],interaction:['思想作用',0,2,.05],
   plasticity:['规则可塑性',0,1,.05],influence:['反向作用',0,1.5,.05]};
  root.innerHTML='<div id="gqHead"><div id="gqPages">'+Object.entries(pages).map(([k,v])=>'<button data-page="'+k+'">'+v[0]+'</button>').join('')+
   '</div><div id="gqNav"><select id="gqFilter" aria-label="观察范围"></select><button id="gqBack" aria-label="上一例">'+icon('prev')+'</button>'+
   '<input id="gqIndex" type="number" min="1" aria-label="样本序号"><span id="gqCount"></span><button id="gqNext" aria-label="下一例">'+icon('step')+'</button></div></div>'+
   '<div id="gqIntro"></div><div id="gqBusy" role="status"></div><div id="gqGrid" hidden><div id="gqLeft"><div id="gqFocus"></div>'+
   '<canvas id="gqMap" role="img" aria-label="思想之间的有向作用"></canvas>'+
   '<div id="gqEdit"><select id="gqLink" aria-label="选择有向作用"></select><button id="gqCut">撤去此路</button><button id="gqClear">全部撤去</button><button id="gqUndo">还原</button></div>'+
   '<div id="gqPhase"></div><p id="gqStatus"></p></div><div id="gqRight"></div></div>'+
   '<div id="gqBase"><div id="gqConfig">'+Object.entries(fields).map(([k,[s,min,max,step]])=>'<label>'+s+
   '<input id="gq-'+k+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'"></label>').join('')+'</div>'+
   '<button id="gqReset">恢复默认</button><button id="gqSave" disabled>导出记录</button></div>'+
   '<details id="gqMethod"><summary>如何检验推导、判断法则和宇宙对自身的预测？</summary>'+
   note('Φ 后的编号来自原有八位形态。每次有多份记录相遇时，各自的前后段经过当前宿主矩阵与内波调制，分别作用于其他记录。每轮同步更新三次振幅，再沿用原有竞争、写入与变异。没有真假位、逻辑门、词典、标准答案或预测奖励。')+
   note('宿主的 4 × 4 矩阵起初全零。存续者通过接收形态、内波、写入值与矩阵自身的交叉作用修改它。回退一次只换回最近一次写入前的矩阵。清空矩阵仍保留固定的方向耦合。思想作用设为零可复现「思想演化」。')+
   note('双重依赖要求三种不同形态，两条作用构成一条路径。完整网络中逐一去掉任一条，或在只留两条后再去掉任一条，结果都必须改变。两条一起保留时须还原完整结果，且撤去第一条要改变终点的占位。每次相遇取首条满足条件的路径。')+
   note('在这两条作用中，再将中间项发往终点的振幅固定在相遇之初。若结果仍变，说明中间项的变化起了作用。这样的依赖没有逻辑必然性，支持与抑制也只按前后两个位置的占用来定义。')+
   note('盲测将当轮所有接收者的实际四向回响相加，另在同一输入下撤掉思想间作用。观察者分别以第 1–59 轮决定同向或反向读出，平手取同向。第 61–119 轮预测全世界下一轮东西与南北哪一轴的总请求更多。两路回响、本轮与下一轮主轴均须明确。读出规则不进入世界。')+
   note('固定窗口分别取第 24–53、72–101 轮首次多份相遇。其他筛选允许事后选例。导出按一次接收一行，包含来源、判断矩阵、路径与单路撤去结果。')+'</details>';
  const filter=$('gqFilter'),right=$('gqRight'),link=$('gqLink');
  let page='chain',list=[],index=0,item,q,report,opts,task,branch,current,hits=[],selected=0,disabled=[],field='gain',clamp=null,comparison;
  const describe=k=>q.edges[k].from+' → '+q.edges[k].to;
  const indexes=()=>q.edges.map((_,i)=>i);
  const count=(v,k)=>v.filter(e=>e[k]===e.truth).length;
  const repaint=()=>{hits=canvasPaint(item,{report,page,field,disabled,selected,current,clamp})};
  const observer=new ResizeObserver(repaint);observer.observe($('gqMap'));
  const outcome=(s,n)=>[s,highlight(phi(n),n!==q.code)];
  const study=()=>stats([report.chains.length,'双重依赖'],[report.mediated.length,'中间变化必要'],[report.fresh.length,'出现新形态']);
  function chain(){
   const p=item.path;
   if(!p)return head('第 '+item.t+' 轮 · #'+item.id)+
    stats([phi(q.plain),'无相互作用'],[phi(q.code),'完整网络'],[item.links.length,'撤去会改判'])+
    note('这一例没有满足全部条件的两步路径。可以撤去单条作用，观察结果怎样变化。')+study();
   const a=q.edges[p.a],b=q.edges[p.b];
   return head(phi(q.codes[a.i])+' → '+phi(q.codes[a.j])+' → '+phi(q.codes[b.j]))+
    table(['路径上的干预','最终形态'],[
     outcome('保留完整网络',q.code),outcome(btn('pair','只留这两条'),q.code),
     outcome(btn('one','只留 ①　'+describe(p.a)),p.first),
     outcome(btn('two','只留 ②　'+describe(p.b)),p.second),
     outcome(btn('clamp','留两条，锁定中间项'),p.clamp)])+
    note((q.codes.includes(q.code)?'结果与已有输入同形。':'结果 '+phi(q.code)+' 在输入中没有出现。')+
     (p.clamp!==q.code?'锁定中间项发出的信号后，原结果消失。':'锁定中间项也得到原结果，暂不能确认传递。'))+study()+
    note('统计覆盖 '+report.both.length+' 次多份相遇。新形态指完整网络的结果与无作用结果不同，且不同于所有当前输入。')
  }
  function force(){
   const k=selected,c=item.changes[k],s=q.edges[k],v=item.contest;
   const show=i=>[btn('pick'+i,describe(i)),signed(item.changes[i].delta),phi(item.changes[i].code)];
   const a=[...new Set([k,...(v?[v.yes,v.no]:[]),...item.links])].slice(0,4);
   return head('记录 '+s.from+' 对 '+s.to+' 的作用')+
    table(['点选作用','占位差','单独撤去后'],a.map(show))+
    note('占位差 = 原本占位数 − 单独撤去后占位数。选中这条作用'+(c.delta>0?'提高了':c.delta<0?'降低了':'没有改变')+'目标的占位数。')+
    stats([report.support.length,'有支持'],[report.oppose.length,'有抑制'],[report.conflict.length,'同一目标兼有'])+
    note('以上均按相遇计数，可重叠。全部撤去时，宿主选择为 '+choice(q.without)+'，原选择为 '+choice(item.winner)+'。本场共有 '+report.actions.length+' 次因全部撤去而改选。')
  }
  function doubt(){
   const rows=item.sequence.map((code,i)=>[i?'第 '+i+' 次作用':'作用前',phi(code),phi(current.steps[i]?.code??q.plain)]);
   return head('形态是否回到了先前的状态？')+table(['阶段','原世界','重放'],rows)+
    note(item.flip?'在原世界中，曾经离开的形态再次出现。':'原世界没有出现先离开、后返回的变化。')+
    stats([report.doubts.length,'离开后返回'],[report.shifts.length,'最终改变'],[report.actions.length,'改变行动'])+
    note('三次更新是设定的观察范围。反复不等于怀疑。可撤去选中作用，再检验振荡有没有消失。')
  }
  function matrix(s,values){
   return '<div><div class="gqMatrix">'+values.map(v=>'<span style="background:rgba('+(v>=0?'76,213,182':'165,111,243')+','+
    (.08+Math.abs(v)*.65)+')">'+v.toFixed(1)+'</span>').join('')+'</div>'+s+'</div>'
  }
  function rule(){
   return head('#'+item.id+' 上次写入记录 '+q.last+' 前后')+
    '<div class="gqLenses">'+matrix('修改前',q.oldLens)+matrix('修改后',q.lens)+'</div>'+
    table(['判别方式','接收形态','宿主选择'],[
     ['保留修改',phi(q.code),choice(item.winner)],['回退一次',phi(q.prior),choice(q.previous)]])+
    tools(btn('old','回退一次')+btn('reset','清空矩阵'))+
    note('仅把规则换回上次写入之前，'+report.moving.length+' 次可比相遇中，有 '+report.ruled.length+' 次形态改变，'+report.revised.length+' 次宿主改选。青色为正值，紫色为负值。')
  }
  function views(){
   if(comparison){
    const v=comparison,describeEffect=n=>n>0?'支持':n<0?'抑制':'占位不变';
    const row=(e,d,key)=>[btn(key,'第 '+e.t+' 轮'),highlight('#'+e.id,e===item),signed(d),describeEffect(d)];
    return head('同一对形态　'+phi(v.a)+' → '+phi(v.b))+
     table(['切换现场','宿主','占位差','作用'],[row(v.first,v.delta,'first'),row(v.second,v.result,'second')])+
     note('占位差是目标原本占据的位置数减去撤掉这条作用后的数量。每一对只取首次非零作用，再取后续另一宿主的首次可比相遇，保留零结果。')+
     stats([report.tests.length,'复验对数'],[report.tests.filter(x=>x.delta*x.result>0).length,'方向相同'],[report.exceptions.length,'方向反转'])+
     note('要求两种形态在各自现场都只出现一次。宿主与其他输入可以同时变化。反例能否定这对形态总是同向作用的猜想，不能单独归因于宿主。')
   }
   const s=item.swap,other=report.all[s.index];
   return head('同一组输入，两套判断方式')+
    '<div class="gqLenses">'+matrix('#'+item.id+' 本人',q.lens)+matrix('#'+s.id+' 同轮他者',other.q.lens)+'</div>'+
    stats([phi(q.code),'本人矩阵'],[phi(s.code),'他者矩阵'],[phi(q.fixed),'清空矩阵'])+
    note('对每个有过修改的读者，取同轮首个有过修改的多份相遇者作参照，跳过自身。只换入矩阵，其他输入照旧。')+
    note('共 '+report.compared.length+' 次配对，'+report.different.length+' 次得出不同形态。判断差异只是世界观的一条弱线索，尚未显示连贯的解释体系。')
  }
  function world(){
   const r=report.tested,score=k=>pct(count(r,k),r.length),f=report.forecast;
   return head('第 '+item.t+' 轮 · '+item.n+' 次接收')+
    table(['读出方法','预测下一轮','全场盲测'],[['有相互作用',axis(item.guess),score('guess')],['无相互作用',axis(item.base),score('base')],['沿用本轮方向',axis(item.now),score('now')]])+
    stats([axis(item.truth),'下一轮实际'],[r.length,'可比轮次'],[report.turns.length,'方向改变'])+
    note('校准使用 '+f.trained+' 轮。有作用时'+(f.polarity>0?'同向':'反向')+'读出，无作用时'+(f.plainPolarity>0?'同向':'反向')+'读出。')+
    note('全局方向可能长期不变。即使准确率很高，也要和沿用本轮方向比较。预测由观察者读出，不能证明生命已提出理论。')
  }
  function branchView(){
   const lane=(label,key,live=false)=>'<b>'+label+'</b>'+branch.steps.map(v=>'<span class="'+(v[key]?live?'live':'hot':'')+'">'+
    (v[key]==null?'—':live?v[key]?'在':'亡':v[key]?'异':'同')+'</span>').join('');
   return head('只改第 '+item.t+' 轮 · #'+item.id)+
    stats([phi(branch.code),'重放形态'],[choice(item.winner),'原选择'],[choice(branch.winner),'重放选择'])+
    '<div id="gqBranch" style="--n:'+branch.steps.length+'"><b>轮次</b>'+branch.steps.map(s=>'<span>'+s.t+'</span>').join('')+
    lane('原世界','base',true)+lane('重放后','alt',true)+lane('形态','code')+lane('行动','choice')+lane('矩阵','lens')+'</div>'+
    note('只干预这次接收，随后按各自的环境继续运行。横线代表两边缺少可比记录，存亡按轮末计算。后续变化也可能通过环境传递。')+tools(btn('closeBranch','返回检验'))
  }
  function render(){
   $('gqBack').disabled=!index;$('gqNext').disabled=index+1>=list.length;
   $('gqIndex').value=item?index+1:'';$('gqIndex').disabled=!item;
   $('gqIndex').max=Math.max(1,list.length);$('gqCount').textContent='/ '+list.length;
   $('gqLeft').hidden=!item;
   if(!item){
    hits=[];right.innerHTML=note('本场没有这类样本。请选择其他观察范围或恢复默认。');return
   }
   const global=page==='world';$('gqEdit').hidden=global;
   const focus=$('gqFocus'),phases=$('gqPhase'),status=$('gqStatus');
   if(global){
    focus.innerHTML='第 61–119 轮 · 冻结盲测<span>点击切换轮次</span>';
    phases.innerHTML=[['作用回响',signed(item.signal)],['无作用回响',signed(item.plain)],['本轮主轴',axis(item.now)]].map(([s,v])=>'<div>'+s+'<b>'+v+'</b></div>').join('');
    status.textContent='纵向只区分主轴。圆点标出所选轮次。';
    $('gqMap').setAttribute('aria-label','回响预测、无作用预测和下一轮实际材料请求方向');
    right.innerHTML=world();repaint();return
   }
   current=Q.replay(q,disabled,field,clamp);
   focus.innerHTML='第 '+item.t+' 轮 · #'+item.id+'<span>'+phi(q.code)+' → '+phi(current.code)+'</span>';
   link.innerHTML=q.edges.map((s,k)=>'<option value="'+k+'">'+(disabled.includes(k)?'× ':'')+describe(k)+'</option>').join('');
   link.value=selected;
   $('gqCut').textContent=disabled.includes(selected)?'接回此路':'撤去此路';
   $('gqClear').disabled=disabled.length===q.edges.length;
   const changed=disabled.length||field!=='gain'||clamp!=null;
   $('gqUndo').disabled=!changed;
   phases.innerHTML=Array.from({length:4},(_,k)=>'<div>'+(k?'第 '+k+' 次':'初始')+'<b>'+phi(current.steps[k]?.code??q.plain)+'</b></div>').join('');
   const s=q.edges[selected],coeff=s[field];
   status.textContent=title(field)+' · 保留 '+(q.edges.length-disabled.length)+' / '+q.edges.length+' 条'+
    (clamp!=null?' · 中间项已锁定':'')+'。'+describe(selected)+' 的前后段系数为 '+coeff.map(signed).join('、')+'。';
   $('gqMap').setAttribute('aria-label','第 '+item.t+' 轮，宿主 '+item.id+'，重放结果 '+phi(current.code)+'，选中 '+describe(selected));
   right.innerHTML=branch?branchView():({chain,force,doubt,rule,views})[page]()+tools(
    btn('fork',task==='fork'?'正在追踪…':changed?'按当前设置追踪后果':'撤去全部 · 追踪后果'));
   repaint()
  }
  function restore(){
   branch=null;disabled=[];field='gain';clamp=null
  }
  function select(i){
   index=Math.max(0,Math.min(list.length-1,i));
   comparison=['tests','exceptions'].includes(filter.value)?list[index]:null;
   item=comparison?.second||list[index];q=item?.q;restore();
   selected=comparison?.other??(page==='chain'?item?.path?.a:page==='force'?item?.contest?.yes:null)??item?.links?.[0]??0;
   render()
  }
  function pick(k){filter.value=k;list=report[k];select(0)}
  function visit(k){
   page=k;
   for(const b of $('gqPages').children)b.setAttribute('aria-pressed',b.dataset.page===page);
   $('gqIntro').textContent=pages[page][1];
   const groups=Object.entries(pages[page][2]);
   filter.innerHTML=groups.map(([key,s])=>'<option value="'+key+'">'+s+'</option>').join('');
   pick(k==='chain'&&report.mediated.length?'mediated':groups.find(([key])=>report[key].length)?.[0]||groups[0][0])
  }
  const calc=genesisCalculator(data=>{
   const action=task;task=null;
   $('gqGrid').inert=$('gqHead').inert=false;
   if(action==='fork'){
    branch=data;render();return
   }
   report=data;
   report.moving=report.both.filter(e=>e.q.last);
   report.compared=report.both.filter(e=>e.swap);
   report.tests=report.transfer;
   report.exceptions=report.tests.filter(v=>v.delta*v.result<0);
   report.tested=report.forecast.rows;
   report.wins=report.tested.filter(v=>v.guess===v.truth&&v.base!==v.truth);
   report.miss=report.tested.filter(v=>v.guess!==v.truth&&v.base===v.truth);
   report.turns=report.tested.filter(v=>v.now!==v.truth);
   $('gqBusy').hidden=true;$('gqHead').hidden=$('gqGrid').hidden=$('gqSave').disabled=false;visit(page)
  },message=>{
   task=null;$('gqBusy').hidden=false;$('gqBusy').textContent='计算中断，可恢复默认后重试。'+(message||'')
  },jobs);
  function compute(values){
   opts={...values};report=item=q=branch=null;task='run';
   for(const k in fields)$('gq-'+k).value=opts[k];
   $('gqIntro').textContent=pages[page][1];$('gqBusy').textContent='正在演化 '+opts.rounds+' 轮，逐路检验思想之间的作用…';
   $('gqBusy').hidden=false;$('gqGrid').hidden=$('gqHead').hidden=$('gqSave').disabled=true;
   calc.send({kind:'run',origins,settings:opts})
  }
  $('gqPages').onclick=e=>{if(report&&e.target.dataset.page)visit(e.target.dataset.page)};
  $('gqIndex').onchange=e=>select(Math.trunc(+e.target.value)-1);
  filter.onchange=()=>pick(filter.value);
  $('gqNext').onclick=()=>select(index+1);$('gqBack').onclick=()=>select(index-1);
  function choose(k){selected=k;branch=null;render()}
  link.onchange=()=>choose(+link.value);
  $('gqMap').onclick=e=>{
   const b=e.currentTarget.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
   if(page==='world'){
    const t=61+58*(x-22)/(b.width-44);
    select(list.reduce((best,row,i)=>Math.abs(row.t-t)<Math.abs(list[best].t-t)?i:best,0));return
   }
   for(const p of hits.slice().reverse())if(Math.hypot(p.x-x,p.y-y)<15){choose(p.k);return}
  };
  $('gqCut').onclick=()=>{
   branch=null;if(clamp===selected)clamp=null;
   disabled=disabled.includes(selected)?disabled.filter(i=>i!==selected):[...disabled,selected];
   render()
  };
  $('gqClear').onclick=()=>{restore();disabled=indexes();render()};
  $('gqUndo').onclick=()=>{restore();render()};
  right.onclick=e=>{
   const cmd=e.target.closest('button')?.dataset.do;if(!cmd||task)return;
   if(cmd.startsWith('pick'))return choose(+cmd.slice(4));
   if(cmd==='first'||cmd==='second'){
    item=comparison[cmd];q=item.q;restore();
    return choose(cmd==='first'?comparison.k:comparison.other)
   }
   branch=null;
   if(['pair','one','two','clamp'].includes(cmd)){
    restore();const {a,b}=item.path;
    const keep=cmd==='one'?[a]:cmd==='two'?[b]:[a,b];
    selected=keep[0];disabled=indexes().filter(i=>!keep.includes(i));
    if(cmd==='clamp')clamp=b
   }
   if(cmd==='reset'||cmd==='old'){restore();field=cmd}
   if(cmd==='fork'){
    if(!disabled.length&&field==='gain'&&clamp==null)disabled=indexes();
    task='fork';$('gqHead').inert=$('gqGrid').inert=true;
    calc.send({kind:task,index:item.index,disabled,field,clamp})
   }
   render()
  };
  for(const k in fields)$('gq-'+k).onchange=e=>{
   const b=e.target;
   if(!b.value||!b.validity.valid){b.value=opts[k];return}
   compute({...opts,[k]:+b.value})
  };
  $('gqReset').onclick=()=>{page='chain';compute(Q.defaults)};
  $('gqSave').onclick=()=>{
   const data=[['种子','留存轮数','思想作用','规则可塑性','反向作用','轮次','宿主','输入记录','输入形态','初始','三步变化','实际','回退一次','清空矩阵','实际选择','撤去全部后选择','回退后选择','上次写入','当前矩阵','前次矩阵','单路撤去后形态','路径','锁定中继','互换对象','互换后形态','新写入']];
   for(const v of report.all){
    const {q,changes,path}=v;
    const edges=q.edges.map((s,i)=>s.from+'>'+s.to+' '+phi(changes[i].code));
    data.push([opts.seed,opts.duration,opts.interaction,opts.plasticity,opts.influence,v.t,v.id,q.ids.join('/'),q.codes.map(phi).join('/'),
     phi(q.plain),v.sequence.slice(1).map(phi).join('/'),phi(q.code),phi(q.prior),phi(q.fixed),choice(v.winner),choice(q.without),choice(q.previous),q.last,
     q.lens.join(' '),q.oldLens.join(' '),edges.join('/'),path?[q.edges[path.a].from,q.edges[path.a].to,q.edges[path.b].to].join('>'):null,
     path?phi(path.clamp):null,v.swap?.id,v.swap?phi(v.swap.code):null,v.written])
   }
   downloadCSV('Genesis-Inquiry-'+opts.seed+'.csv',data)
  };
  compute(Q.defaults);
  return {pause(){},dispose(){observer.disconnect();calc.stop()}}
 }
})();
