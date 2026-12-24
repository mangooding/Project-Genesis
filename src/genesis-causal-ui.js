(function(){
 'use strict';
 function jobs(){
  return ({kind,origins,options,route})=>kind==='run'?GenesisCausal.experiment(origins,options):
   kind==='spectrum'?GenesisCausalSpectrum.run(options):GenesisCausal.replay(options,route)
 }
 const C=GenesisCausal,S=GenesisCausalSpectrum,$=id=>document.getElementById(id);
 const mint='#7aefd2',blue='#8ec7ff',gold='#ffce85',lilac='#baabff',dim='#92acc8',white='#e1edff';
 const note=s=>'<p>'+s+'</p>',pick=(i,t)=>'<option value="'+i+'">'+t+'</option>';
 const stats=(...items)=>'<div class="cxStats">'+items.map(([v,s])=>'<div><b>'+v+'</b>'+s+'</div>').join('')+'</div>';
 const table=rows=>'<table>'+rows.map(r=>'<tr>'+r.map(s=>'<td>'+s+'</td>').join('')+'</tr>').join('')+'</table>';
 const cmd=(k,s,off=false)=>'<button data-do="'+k+'"'+(off?' disabled':'')+'>'+s+'</button>';
 const mark=i=>'U'+i,band=i=>'B'+i;
 const chord=(e,f=mark)=>f(e.from)+' → '+f(e.to);
 const multi=groups=>groups.filter(a=>a.length>1);
 const number=t=>t===null?'未观察到':'第 '+t+' 轮';
 function text(c,x,y,s,col=dim,size=12,bold=500){
  c.fillStyle=col;c.font=bold+' '+size+'px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y)
 }
 function dot(c,x,y,r,col,line=0){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);
  if(line){c.strokeStyle=col;c.lineWidth=line;c.stroke()}else{c.fillStyle=col;c.fill()}
 }
 function edge(c,a,b,r,color,width,bend,dash=false){
  c.save();c.strokeStyle=c.fillStyle=color;c.lineWidth=width;
  if(dash)c.setLineDash([4,4]);
  let x,y,angle;
  c.beginPath();
  if(a===b){
   const q=Math.max(12,.75*r),v=a.y-r;
   c.arc(a.x,v-q*.5,q,Math.PI*.8,Math.PI*2.2);
   x=a.x+q*.81;y=v+q*.09;angle=Math.PI*.7
  }else{
   const theta=Math.atan2(b.y-a.y,b.x-a.x),d=Math.hypot(a.x-b.x,a.y-b.y);
   const u=(a.x+b.x)/2-Math.sin(theta)*bend,v=(a.y+b.y)/2+Math.cos(theta)*bend;
   const start=theta+Math.atan2(bend,d/2);
   angle=theta-Math.atan2(bend,d/2);
   x=b.x-(r+3)*Math.cos(angle);y=b.y-(r+3)*Math.sin(angle);
   c.moveTo(a.x+(r+2)*Math.cos(start),a.y+(r+2)*Math.sin(start));c.quadraticCurveTo(u,v,x,y)
  }
  c.stroke();c.translate(x,y);c.rotate(angle);c.beginPath();
  c.moveTo(1,0);c.lineTo(-7,-4);c.lineTo(-7,4);c.closePath();c.fill();c.restore()
 }
 function network(view,nodes,edges,route,group=null){
  const {c,w,h}=view,n=nodes.length,small=!!group;
  const r=small?(n>8?12:16):Math.min(24,w/12);
  const positions=nodes.map((v,i)=>{
   const a=2*Math.PI*i/n-Math.PI/2+(n===4?Math.PI/4:n===2?Math.PI/2:0);
   return {x:w/2+Math.cos(a)*(w*.5-r-35),y:h/2+Math.sin(a)*(h*.5-r-33)}
  });
  const link=(e,color,width,bend,dashed)=>edge(c,positions[e.from],positions[e.to],r,color,width,bend,dashed);
  if(!small){
   for(const v of nodes)if(v.parent!=null)link({from:v.parent,to:v.id},'#8093b3a6',1,0,true)
  }
  const pairs=new Set();
  for(const e of edges){
   if(route.includes(e)||pairs.has(e.from+':'+e.to))continue;
   pairs.add(e.from+':'+e.to);
   link(e,small?'#6695be64':e.life===null?'#897bb7a1':'#56dbc3ac',1.2,small?10:31)
  }
  for(const [i,e] of route.entries())link(e,i?mint:gold,i?2:2.7,small?10:31);
  positions.forEach(({x,y},i)=>{
   const from=route[0]?.from===i,to=route.some(e=>e.to===i);
   const color=from?gold:to?mint:small&&!group.survivors.includes(i)?'#677687':blue;
   const g=c.createRadialGradient(x,y,1,x,y,r*1.8);
   g.addColorStop(0,color+'5a');g.addColorStop(1,color+'00');dot(c,x,y,r*1.8,g);
   dot(c,x,y,r,'#091729');dot(c,x,y,r-3,color+'44',1);dot(c,x,y,r,color,from||to?2:1);
   text(c,x,y,small?band(i):mark(i),color,small?(n>8?10:12):15,650);
   if(!small)text(c,x,y+(y<h/2?-1:1)*(r+14),nodes[i].alive+' 存活',white,11)
  });
  return positions
 }
 function frames(view,test,k,writer){
  const {c,w,h}=view,W=Math.min((w-34)/2,(h-119)*4/3),H=W*.75;
  const left=test.frames[0][k],right=test.frames[1][k];
  [left,right].forEach((f,j)=>{
   const center=w*(.25+j*.5),x=center-W/2,y=40+(h-119-H)/2,d=W/16;
   const cells=new Set(f.sites),other=new Set((j?left:right).sites);
   text(c,center,19,j?'只切断这条联系':'保留全部联系',j?lilac:mint,12,600);
   for(let i=0;i<192;i++){
    const u=x+i%16*d,v=y+Math.floor(i/16)*d;
    const light=Math.min(1,Math.sqrt(f.land[i]/96));
    c.fillStyle='rgb(12,'+Math.floor(27+49*light)+','+Math.floor(45+68*light)+')';
    c.fillRect(u,v,d-1,d-1);
    if(cells.has(i))dot(c,u+d/2,v+d/2,d*.26,other.has(i)?(j?lilac:mint):gold);
    if(writer?.cell===i&&k>=writer.born){
     const end=j?test.creator.otherDeath:writer.death;
     if((!j||!test.creator.absent)&&(end===null||k<end))dot(c,u+d/2,v+d/2,d*.47,white,1.8)
    }
   }
   text(c,center,y+H+14,f.sites.length+' 存活',white)
  });
  const delta=test.frames[0].map((f,i)=>Math.abs(f.sites.length-test.frames[1][i].sites.length));
  const m=Math.max(...delta,1),dx=(w-32)/delta.length;
  for(const [i,n] of delta.entries()){
   c.fillStyle=i===k?gold:i===test.at?lilac:'#409b9c';
   const bh=2+22*n/m;
   c.fillRect(17+i*dx,h-25-bh,dx-2,bh)
  }
  text(c,w/2,h-11,'存活数之差的绝对值  ·  第 '+k+' 轮相差 '+delta[k],dim,11)
 }
 globalThis.installCausalPanel=function({analysis,config,downloadCSV,icon}){
  const std=Object.keys(GenesisModel.defaults).every(k=>config[k]===GenesisModel.defaults[k]);
  const origins=GenesisSelection.origins(std?analysis.history[24]:undefined);
  const panel=$('gxCausalPanel'),pages={net:'跨界回声',cut:'切断重演',ring:'无根检验'};
  const fields={seed:['种子',1,999,1],barrier:['创生阈值',0,1,.01],strength:['跨界强度',0,1,.05],shift:['相位',0,15,1]};
  panel.innerHTML='<div id="cxHead"><div id="cxPages">'+Object.entries(pages).map(([k,s])=>'<button data-page="'+k+'">'+s+'</button>').join('')+
   '</div><div id="cxNav"><select id="cxClock" aria-label="时间规则">'+pick(0,'独立时钟')+pick(1,'仅顺时传递')+'</select>'+
   '<select id="cxBits" aria-label="信号精度">'+pick(3,'3 位 · 8 种')+pick(4,'4 位 · 16 种')+'</select>'+
   '<select id="cxRule" aria-label="保留的发射">'+pick('all','全部发射')+pick('local','仅后代发射')+pick('exact','完整状态相同')+'</select>'+
   '<select id="cxPick" aria-label="选择联系"></select></div></div>'+
   '<div id="cxStatus" role="status"></div><div id="cxGrid" hidden><div id="cxLeft">'+
   '<div id="cxFocus"></div><canvas id="cxMap" role="img" aria-label="跨宇宙联系"></canvas>'+
   '<div id="cxPlayer"><button id="cxPlay" aria-label="播放或暂停">▶</button><button id="cxBefore" aria-label="上一轮">'+icon('prev')+'</button>'+
   '<input id="cxRange" type="range" min="0" aria-label="接收世界的轮次"><button id="cxAfter" aria-label="下一轮">'+icon('step')+'</button><span id="cxTime"></span></div>'+
   '<div id="cxKey"></div></div><div id="cxRight"></div></div>'+
   '<div id="cxBase"><div id="cxConfig">'+Object.entries(fields).map(([k,[s,min,max,step]])=>'<label>'+s+'<input id="cx-'+k+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'"></label>').join('')+'</div>'+
   '<button id="cxReset">恢复默认</button><button id="cxSave" disabled>导出记录</button></div>'+
   '<details id="cxMethod"><summary>怎样区分相互影响、创生闭环和第一因？</summary>'+
   note('跨界回声沿用嵌套宇宙的起点和矩阵。每个世界最多观察 16 轮，按原族谱顺序展开前 4 个世界。取第一道任一方向绝对值达到 0.25 的生命刻痕。最强方向的正负决定频段，其他世界只接收与自己种子奇偶匹配的波。相位取决于写入格、方向、写入轮、接收种子和相位旋钮。波只改变当轮半数条带的透光和物质留存。')+
   note('独立时钟允许信号落到接收者较早的历史。仅顺时传递将各代创生轮次相加作为起点，只接收严格晚于发送时刻的波。每遍从根重新构建所有分支，上一遍只提供边界波。连续两遍波源和信号逐项相同才检验因果。八遍未稳定就报告未解。默认相位 4 是种子 37 的相位扫描中首个稳定样本。')+
   note('切断重演只移除一条输入，固定其他输入，重新计算接收世界。按创始位置和逐代出生的轮次、位置匹配个体。要把造物者的出生归因于这条波，还要看到其父代仍在、同源同格没有替代出生、原样创生输出消失。不同宇宙互相影响也可能只改变后来的经历。')+
   note('无根检验是独立的有限精度实验。各候选均由相同的解码规则启动，只把真实创生记录中前三或四个方向的起点差和矩阵响应合成符号。不断剔除没有内部来源的类型，剩余者可能只由环供给。沿环重演逐次重新计算刻痕和下一站，并核对返回的全部生态帧和创生记录。')+
   note('“仅后代发射”排除第 0 轮已存在的生命。“完整状态相同”还要求发射的种子、八维起点和十六项矩阵与候选世界完全相同。非空解依赖模拟器、资源和有限精度。空集也能自洽，不能据此推断从无到有或没有第一因。')+'</details>';
  const right=$('cxRight'),calc=genesisCalculator(done,fail,jobs);
  let opts,page='net',bits=3,rule='all',report,spectrum,busy,selected=0,step=0,timer,positions=[],replayed=null,removed=null;
  const ring=()=>page==='ring';
  const edges=()=>ring()?spectrum.edges.filter(e=>rule==='all'||(rule==='local'?e.born:e.exact)):report.tests;
  const mode=()=>({bits,seed:opts.seed,stock:opts.stock,rounds:opts.rounds,barrier:opts.barrier});
  const edgeAt=()=>edges()[selected];
  function pause(){clearInterval(timer);timer=null;$('cxPlay').textContent='▶'}
  function fail(msg){$('cxHead').inert=$('cxConfig').inert=false;busy=null;calc.stop();$('cxGrid').hidden=true;$('cxStatus').textContent='计算中断，请恢复默认重试。'+msg;$('cxReset').disabled=false}
  function send(kind,route){
   pause();busy=kind;$('cxHead').inert=$('cxConfig').inert=true;
   $('cxGrid').hidden=$('cxSave').disabled=true;
   $('cxStatus').textContent=kind==='run'?'正在重建各代宇宙，并逐条切断跨界信号…':kind==='spectrum'?'正在独立演化全部 '+2**bits+' 种边界信号…':'正在沿实际刻痕逐次创生并核对返回记录…';
   calc.send({kind,options:kind==='run'?opts:mode(),origins:kind==='run'?origins:null,route})
  }
  function done(result){
   const kind=busy;busy=null;$('cxHead').inert=$('cxConfig').inert=false;
   if(kind==='run')report=result;
   else if(kind==='spectrum')spectrum=result;
   else{replayed=result;display();return}
   selectDefault()
  }
  function selectDefault(){
   const a=edges();
   let i=ring()?a.findIndex(e=>e.born&&C.path(a,e).length>1):a.findIndex(e=>e.creator?.strict);
   if(i<0)i=ring()?a.findIndex(e=>C.path(a,e).length>1):a.findIndex(e=>e.creator&&e.life!==null);
   choose(Math.max(i,0))
  }
  function choose(i){
   pause();selected=i;removed=null;replayed=null;
   step=ring()?0:edgeAt()?.life??edgeAt()?.at??0;
   display()
  }
  function visit(k,refresh=false){
   pause();page=k;
   for(const b of $('cxPages').children)b.setAttribute('aria-pressed',b.dataset.page===k);
   $('cxClock').hidden=ring();
   $('cxBits').hidden=$('cxRule').hidden=!ring();
   for(const id of ['strength','shift'])$('cx-'+id).parentElement.hidden=ring();
   $('cxPick').hidden=true;
   if(refresh||!(ring()?spectrum:report))send(ring()?'spectrum':'run');
   else if(!ring()&&report.tests[selected]&&k==='cut')choose(selected);
   else selectDefault()
  }
  function reset(){
   if(busy){calc.stop();busy=null}
   opts={...C.defaults};report=spectrum=null;bits=3;rule='all';
   for(const k in fields)$('cx-'+k).value=opts[k];
   $('cxClock').value=0;$('cxBits').value=bits;$('cxRule').value=rule;
   visit('net')
  }
  function outcome(e){
   const r=report;
   if(!r.stable)return '<h3>暂时没有自洽历史</h3>'+note(r.period?'边界信号每 '+r.period+' 遍重复一次。重复的计算过程不能作为世界自我创造的证据。':'在八遍重建中，边界信号仍未稳定。')+
    table([['重建','收到的波','候选种子'],...r.trace.map(a=>[a.at,a.links,a.frontier.map(n=>n.seed).join(' · ')])])+note('本次保留最后一遍候选族谱，暂停因果判断。');
   if(!e)return '<h3>没有跨界输入</h3>'+note('本次历史已稳定。没有可切断的联系。');
   const dest=r.nodes[e.to],src=r.nodes[e.from],x=e.creator;
   const label=x?'子宇宙传回母宇宙':dest.parent===e.from?'母宇宙传入子宇宙':'其他宇宙间传递';
   const stepTime=e.start+e.t,other=dest.start+e.at;
   const info=note('U'+e.from+' 的 <em>#'+e.id+'</em> 在第 '+e.t+' 轮留下刻痕 '+e.mark+'。信号进入 U'+e.to+' 的第 '+e.at+' 轮。按创生轮次对齐，发送与接收时刻分别为 '+stepTime+' 和 '+other+'。');
   const effect=e.life!==null?'第 '+e.life+' 轮起，两侧的存活个体不同。':e.field!==null?'只观察到资源差异，存活个体相同。':'未观察到资源或存活个体的差异。';
   const born=x&&src.event;
   const line=x?note('U'+e.to+' 的 #'+born.id+(x.born?' 在第 '+x.born+' 轮出生':' 是初始生命')+'，第 '+born.t+' 轮触发 U'+e.from+'。'+
    (x.strict?'<em>切断后，它的出生和原样创生都消失了，父代仍在。</em>':x.absent?'这次出生消失了，尚未通过全部归因条件。':'切断后仍找到同源生命。'+
    (x.death!==x.otherDeath?(x.death?'原来在第 '+x.death+' 轮消失，':'原来一直存活，')+(x.otherDeath?'切断后在第 '+x.otherDeath+' 轮消失。':'切断后存活至第 '+opts.rounds+' 轮。'):''))):'';
   if(page==='cut')return '<h3>U'+e.to+' · 保持其余输入不变</h3>'+
    table([['观察项','完整历史','切断之后'],['末轮存活',e.actual.alive,e.cut.alive],['累计出生',e.actual.births,e.cut.births],['创生记录',e.actual.open,e.cut.open]])+
    note(effect+'仅完整历史有 '+e.loss+' 次出生，仅切断后有 '+e.gain+' 次。')+line+
    cmd('back','返回网络')+' '+cmd('arrive','跳到接收轮')+(x&&x.death!==x.otherDeath?' '+cmd('fate','看造物者存亡'):'');
   return '<h3>'+label+'</h3>'+info+
    stats([e.actual.alive,'原末轮存活'],[e.cut.alive,'切断后存活'],[e.life??'—','首次存亡分歧'])+line+
    note(effect+(e.changed?'输出的跨界信号也发生改变。':'输出的跨界信号未变。'))+
    cmd('cut','切断这条联系')+
    '<details><summary>查看各遍历史与信号依赖</summary>'+table([['遍次','波数','各世界末轮存活'],...r.trace.map(v=>[v.at,v.links,v.frontier.map(a=>a.alive).join(' · ')])])+
    note('相互改变个体存亡的组有 '+r.cycles.length+' 个。仅保留切断后会改变下一次输出的联系，剩余 '+r.dependencies.length+' 个循环组。严格依赖子宇宙才出生的造物者有 '+r.tests.filter(v=>v.creator?.strict).length+' 个。')+'</details>'
  }
  function support(a,g,e,route){
   const comps=multi(g.cycles);
   const summary=stats([g.survivors.length+'/'+spectrum.nodes.length,'仍有来源'],[comps.length,'多世界循环组'],[a.filter(v=>v.from===v.to).length,'指回本类的发射']);
   const evidence=note('逐轮剔除没有来源的世界。'+(g.layers.length?'各轮依次剔除 '+g.layers.map(v=>v.length).join('、')+' 个。':'本次没有世界被剔除。')+
    (g.survivors.length?'有些世界可能只靠环供给。':'没有留下可自我维持的集合。'));
   if(!e)return '<h3>没有符合判据的发射</h3>'+summary+evidence+
    note(rule==='exact'?'在枚举的候选中，没有保留原种子、八维起点和整套矩阵的发射。':'本次没有可追踪的记录。');
   const line=route.length?[band(e.from),...route.map(v=>band(v.to))].join(' → '):chord(e,band);
   return '<h3>'+line+'</h3>'+summary+
    note(band(e.from)+' 的 <em>#'+e.id+'</em> '+(e.born?'在第 '+e.born+' 轮出生':'是初始生命')+'，第 '+e.t+' 轮留下刻痕 '+e.mark+'，经 '+bits+' 位通道生成 '+band(e.to)+'。'+(route.length?'':'这条边没有返回路径。'))+
    (replayed?note(replayed.equal?'<em>返回记录一致</em> · 再次得到同一类型，核对了 '+replayed.rounds+' 轮生态和 '+replayed.events+' 次创生。':'返回后记录不同。'):'')+
    (removed?note('撤掉刻痕 '+e.mark+' 后，仍有来源的类型从 '+removed.before+' 个变为 '+g.survivors.length+' 个。'+
     (removed.returned?'同一对类型间还有其他发射。':'这条发射已从网络中移除。')):'')+
    '<div class="cxTools">'+cmd('replay','沿环重演',!route.length||!!removed)+cmd('remove',removed?'恢复刻痕':'撤掉这次发射')+'</div>'+
    evidence+'<details><summary>查看每次发射与类型编号</summary>'+
    (route.length?table([['路径','作者','出生轮','发射轮'],...route.map(v=>[chord(v,band),'#'+v.id,v.born,v.t])]):'')+
    note('B 后的数字是信号的十进制编号。这些候选中，完整状态匹配的循环组有 '+spectrum.exactCycles.length+' 个。只有后来出生的生命可以发射时，循环组有 '+spectrum.localCycles.length+' 个。')+'</details>'
  }
  function viewState(){
   const a=edges(),e=a[selected];
   if(!ring())return {nodes:report.nodes,a,e,route:e?[e]:[]};
   const kept=removed?a.filter(v=>v!==e):a;
   return {nodes:spectrum.nodes,a:kept,e,group:S.analyze(spectrum.nodes.length,kept),route:e&&!removed?C.path(kept,e):[]}
  }
  function draw(){
   if(panel.hidden||$('cxGrid').hidden||busy)return;
   const view=ConflictView.stars.fit($('cxMap'));if(!view)return;
   const {c,w,h}=view;
   for(let i=1;i<w*h/580;i++)dot(c,w*(.618034*i%1),h*(.31342*i*i%1),.3+i%7*.11,'#86b4ff55');
   const v=viewState();
   if(page==='cut'&&v.e){positions=[];frames(view,v.e,step,v.e.creator&&report.nodes[v.e.from].event)}
   else positions=network(view,v.nodes,v.a,v.e&&!removed&&!v.route.length?[v.e]:v.route,v.group)
  }
  function seek(n){
   step=Math.min(opts.rounds,Math.max(0,n));
   $('cxRange').value=step;$('cxTime').textContent='第 '+step+' 轮';
   $('cxBefore').disabled=step===0;$('cxAfter').disabled=step===opts.rounds;draw()
  }
  const observer=new ResizeObserver(draw);observer.observe($('cxMap'));
  function display(){
   const a=edges(),{e,route,group}=viewState(),s=ring(),cut=page==='cut';
   $('cxGrid').hidden=$('cxSave').disabled=false;
   $('cxPick').innerHTML=a.map((v,i)=>pick(i,(i+1)+' · '+chord(v,s?band:mark))).join('');
   $('cxPick').hidden=!a.length;$('cxPick').value=selected;
   $('cxStatus').textContent=s?'无指定根宇宙　独立演化 '+spectrum.nodes.length+' 种候选　'+(a.length-Number(!!removed))+' 次符合判据的发射':
    '重建 '+report.trace.length+' 遍 · '+(report.stable?'边界已稳定　'+a.length+' 条联系　'+a.filter(v=>v.life!==null).length+' 条改变个体存亡　'+a.filter(v=>v.creator&&v.life!==null).length+' 条影响母宇宙内的生命':'未稳定 · 仅展示最后一遍候选');
   $('cxFocus').innerHTML='<b>'+(e?chord(e,s?band:mark):s?'全部候选类型':'候选族谱')+'</b><span>'+
    (s?bits+' 位 · '+$('cxRule').selectedOptions[0].textContent:e?cut?'接收世界 U'+e.to:'接收于第 '+e.at+' 轮':'未检出可审计的波')+'</span>';
   $('cxMap').setAttribute('aria-label',$('cxFocus').textContent);
   $('cxPlayer').hidden=!cut||!e;$('cxRange').max=opts.rounds;
   $('cxKey').textContent=s?'金线标出所选发射，青线标出一条返回路径。灰暗节点缺少持续来源。':cut&&e?
    (e.creator?'白环标出造物者。':'')+'金点仅在该侧占据此格。下方金柱标出当前轮，紫柱标出接收轮。':
    '虚线表示创生方向，金线表示所选波。青线改变个体存亡，紫线未检出这类变化。点选节点查看它发出的波。';
   right.innerHTML=s?support(a,group,e,route):outcome(e);
   if(cut&&e)seek(step);else draw()
  }
  $('cxMap').onclick=ev=>{
   const box=ev.currentTarget.getBoundingClientRect(),v=positions.findIndex(p=>Math.hypot(p.x-ev.clientX+box.left,p.y-ev.clientY+box.top)<23);
   if(v<0)return;
   const list=edges(),i=list.findIndex(a=>a.from===v);
   if(i>=0)choose(i)
  };
  $('cxPages').onclick=ev=>{
   const k=ev.target.dataset.page;
   if(!k||busy)return;
   if(!ring()&&k!=='ring'){
    pause();page=k;
    for(const b of $('cxPages').children)b.setAttribute('aria-pressed',b.dataset.page===k);
    display()
   }else visit(k)
  };
  $('cxPick').onchange=ev=>choose(+ev.target.value);
  $('cxClock').onchange=ev=>{opts.forward=!!+ev.target.value;visit(page,true)};
  $('cxBits').onchange=ev=>{bits=+ev.target.value;visit('ring',true)};
  $('cxRule').onchange=ev=>{rule=ev.target.value;selectDefault()};
  right.onclick=ev=>{
   const k=ev.target.dataset.do;if(!k||busy)return;
   pause();
   if(k==='cut'||k==='back')return $('cxPages').querySelector('[data-page="'+(k==='cut'?'cut':'net')+'"]').click();
   if(k==='arrive')return seek(edgeAt().at);
   if(k==='fate'){const x=edgeAt().creator;return seek(Math.min(x.death??opts.rounds,x.otherDeath??opts.rounds))}
   const {e,group,route,a}=viewState();
   if(k==='replay')send('replay',route);
   if(k==='remove'){
    replayed=null;
    removed=removed?null:{before:group.survivors.length,returned:a.some(v=>v!==e&&e.from===v.from&&e.to===v.to)};
    display()
   }
  };
  $('cxBefore').onclick=()=>{pause();seek(step-1)};$('cxAfter').onclick=()=>{pause();seek(step+1)};
  $('cxRange').oninput=ev=>{pause();seek(+ev.target.value)};
  $('cxPlay').onclick=()=>{
   if(timer)return pause();
   if(step===opts.rounds)seek(0);
   $('cxPlay').textContent='Ⅱ';timer=setInterval(()=>{seek(step+1);if(step===opts.rounds)pause()},400)
  };
  for(const k in fields)$('cx-'+k).onchange=ev=>{
   const v=ev.target;
   if(!v.value||!v.validity.valid){v.value=opts[k];return}
   if(+v.value===opts[k])return;
   opts[k]=+v.value;
   if(k==='seed'||k==='barrier'){report=null;spectrum=null}
   visit(page,true)
  };
  $('cxReset').onclick=reset;
  $('cxSave').onclick=()=>{
   const a=viewState().a;
   const data=ring()?[['种子','阈值','位数','判据','来源','目标','作者','出生','发射','刻痕','信号','完整匹配'],...a.map(v=>[
    opts.seed,opts.barrier,bits,rule,v.from,v.to,v.id,v.born,v.t,v.mark,v.signal,+v.exact])]:
    [['种子','阈值','强度','相位','仅顺时','来源','目标','发送者','发送','刻痕','接收','强度系数','首次材料差','首次存亡分歧','独有出生','切断独有出生','完整存活','切断存活','母宇宙造物者','出生缺失','原样发射消失','严格成立'],
    ...a.map(v=>[opts.seed,opts.barrier,opts.strength,opts.shift,+opts.forward,v.from,v.to,v.id,v.t,v.mark,v.at,v.amount,
     v.field,v.life,v.loss,v.gain,v.actual.alive,v.cut.alive,v.creator?report.nodes[v.from].event.id:null,v.creator?.absent,v.creator?.lawLost,v.creator?.strict])];
   downloadCSV('Genesis-Causal-'+page+'-'+opts.seed+'.csv',data)
  };
  reset();
  return {pause,dispose(){pause();observer.disconnect();calc.stop()}}
 }
})();
