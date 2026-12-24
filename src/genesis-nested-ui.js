(function(){
 'use strict';
 function jobs(){
  const N=GenesisNested;
  return ({kind,origins,settings,event,rounds})=>kind==='run'?N.root(origins,settings):
   N.spawn(event,{rounds,control:kind==='control'})
 }
 const N=GenesisNested,$=id=>document.getElementById(id);
 const mint='#79efd1',lilac='#bca6ff',gold='#ffcd89',blue='#8fccff',white='#e0edff',dim='#93accb';
 const last=w=>w.frames.at(-1),sum=a=>a.reduce((x,y)=>x+y,0);
 const pop=w=>last(w).agents.length,fmt=v=>v.toFixed(3);
 const hue=w=>!pop(w)?lilac:w.events.length?mint:blue;
 const status=w=>!w.frames[0].agents.length?'未形成生命':!pop(w)?'生命已灭绝':w.events.length?'已触发创生':'无新创生';
 const button=(k,s,disabled=false)=>'<button data-do="'+k+'"'+(disabled?' disabled':'')+'>'+s+'</button>';
 const note=s=>'<p>'+s+'</p>';
 const group=s=>'<div class="nxTools">'+s+'</div>';
 const stats=(...vs)=>'<div class="nxStats">'+vs.map(([n,s])=>'<div><b>'+n+'</b>'+s+'</div>').join('')+'</div>';
 function dot(c,x,y,r,col,outline=0){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);
  if(outline){c.lineWidth=outline;c.strokeStyle=col;c.stroke()}
  else{c.fillStyle=col;c.fill()}
 }
 function label(c,x,y,s,col=dim,size=12,bold=500){
  c.fillStyle=col;c.font=bold+' '+size+'px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y)
 }
 function sky(c,w,h){
  for(let i=1;i<w*h/525;i++){
   dot(c,w*(.618034*i%1),h*(.31342*i*i%1),.3+i%7*.11,i%3?'#86b4ff45':'#99f5ef50')
  }
 }
 // Columns show nesting depth. Give each leaf its own row and centre a
 // parent between its outermost children. The viewport pans at larger depths.
 function layout(tree){
  let rows=0;
  const pos=[],stack=[0],order=[];
  while(stack.length){
   const id=stack.pop();order.push(id);
   for(const i of tree[id].children.values())stack.push(i)
  }
  for(const id of order.reverse()){
   const n=tree[id],kids=[...n.children.values()];
   const row=kids.length?(pos[kids[0]].row+pos[kids.at(-1)].row)/2:rows++;
   pos[id]={row,col:n.depth}
  }
  return {rows,pos}
 }
 function graph(tree,active){
  const box=$('nxViewport'),stage=$('nxStage');
  const {rows,pos}=layout(tree),depth=N.summarize(tree).depth;
  const W=Math.max(box.clientWidth,(depth+1)*94),H=Math.max(box.clientHeight,rows*115+32);
  stage.style.width=W+'px';stage.style.height=H+'px';
  const dx=W/(depth+1),dy=(H-30)/rows;
  const path=new Set();
  for(let i=active;i!=null;i=tree[i].slot?.parent)path.add(i);
  let edges='',nodes='';
  for(const node of tree){
   const {world:w,slot,id}=node,p=pos[id],color=hue(w),hot=id===active;
   p.x=(p.col+.5)*dx;p.y=25+(p.row+.5)*dy-5;
   if(slot){
    const a=pos[slot.parent],mx=(a.x+p.x)/2;
    edges+='<path d="M'+a.x+' '+a.y+' C'+mx+' '+a.y+' '+mx+' '+p.y+' '+p.x+' '+p.y+'" stroke="'+(path.has(id)?gold:'#405b78')+'" stroke-width="'+(path.has(id)?1.7:1.1)+'"/>'
   }
   nodes+='<button class="nxNode" data-id="'+id+'" aria-pressed="'+hot+'" aria-label="U'+id+'，第 '+node.depth+' 层，'+status(w)+'，存活 '+pop(w)+'" style="left:'+p.x+'px;top:'+p.y+'px;--tone:'+color+'">'+
    '<canvas aria-hidden="true" width="144" height="144"></canvas><b>U'+id+'</b><span>'+pop(w)+' 生命</span></button>'
  }
  stage.innerHTML='<svg width="'+W+'" height="'+H+'" fill="none" aria-hidden="true">'+edges+'</svg>'+nodes+
   Array.from({length:depth+1},(_,k)=>'<small style="left:'+((k+.5)*dx)+'px">'+(k?'第 '+k+' 层':'根宇宙')+'</small>').join('');
  for(const el of stage.querySelectorAll('button')){
   const id=+el.dataset.id,w=tree[id].world,tone=hue(w),hot=id===active;
   const c=el.firstChild.getContext('2d');
   c.translate(72,72);c.scale(2,2);
   const g=c.createRadialGradient(-5,-8,1,0,0,35);
   g.addColorStop(0,tone+'60');g.addColorStop(.66,tone+'16');g.addColorStop(1,tone+'00');
   dot(c,0,0,25,'#071422');dot(c,0,0,35,g);dot(c,0,0,24,tone+'96',1);
   const seq=w.physical?.state||last(w).counts;
   for(let i=0;i<48;i++){
    const a=Math.PI*i/24,r=20+3*Math.sin(3*a+seq[i%seq.length]);
    dot(c,r*Math.cos(a),r*Math.sin(a),i%4?.58:1.1,tone+'b0')
   }
   if(hot)dot(c,0,0,29,gold,1.6)
  }
  const p=pos[active];
  box.scrollLeft=p.x-box.clientWidth/2;
  box.scrollTop=p.y-box.clientHeight/2
 }
 function field(c,f,x,y,w,h){
  const dx=w/144,dy=h/96;
  c.fillStyle='#081425';c.fillRect(x,y,w,h);
  for(let i=0;i<f.light.length;i++){
   const k=Math.min(1,f.light[i]*2.8);
   if(k<.012)continue;
   c.fillStyle='rgb('+Math.floor(14+170*k*k)+','+Math.floor(28+216*k)+','+Math.floor(48+180*k)+')';
   c.fillRect(x+i%144*dx,y+Math.floor(i/144)*dy,dx+.25,dy+.25)
  }
 }
 function habitat(c,f,x,y,w,h,highlight){
  const dx=w/16,dy=h/12;
  for(let i=0;i<192;i++){
   const k=Math.min(1,Math.sqrt(f.land[i]/96));
   c.fillStyle='rgb(13,'+Math.floor(26+55*k)+','+Math.floor(43+57*k)+')';
   c.fillRect(x+i%16*dx,y+Math.floor(i/16)*dy,dx-1,dy-1)
  }
  for(const a of f.agents){
   const u=x+(a.cell%16+.5)*dx,v=y+(Math.floor(a.cell/16)+.5)*dy,r=Math.min(dx,dy)*.27;
   dot(c,u,v,r,[mint,lilac,gold,blue][a.family]);
   if(highlight===a.id)dot(c,u,v,r*1.65,white,1.8)
  }
 }
 function playFrame(w,k,target){
  const view=ConflictView.stars.fit($('nxMap'));if(!view)return;
  const {c,w:width,h}=view,frames=w.physical?.frames||[],pre=k<frames.length;
  sky(c,width,h);
  const f=pre?frames[k]:w.frames[k-frames.length],replay=target?.t===f.t&&!pre;
  const a=pre?1.5:4/3,W=Math.min(width-24,(h-63)*a),H=W/a,x=(width-W)/2,y=(h-H)/2;
  if(pre)field(c,f,x,y,W,H);else habitat(c,f,x,y,W,H,replay?target.id:null);
  label(c,width/2,16,pre?'物理场  ·  第 '+f.t+' 拍':'生态场  ·  第 '+f.t+' 轮',mint);
  label(c,width/2,h-16,pre?'144 × 96  ·  亮度分布':replay?'白环  ·  写入者 #'+target.id:
   '存活 '+f.agents.length+'    累计出生 '+sum(f.births)+'    消失 '+sum(f.deaths),replay?gold:dim)
 }
 function pair(w,other){
  const view=ConflictView.stars.fit($('nxMap'));if(!view)return;
  const {c,w:b,h}=view,W=Math.min((b-32)/2,(h-102)*.69);
  sky(c,b,h);
  [w,other].forEach((r,i)=>{
   const mid=b*(.25+.5*i),x=mid-W/2,tone=i?lilac:mint;
   label(c,mid,21,i?'基础法则':'生命生成的法则',tone,12,600);
   field(c,r.physical.frames.at(-1),x,43,W,W*2/3);
   label(c,mid,53+W*2/3,'第 24 拍',dim,11);
   habitat(c,last(r),x,h-34-W*.75,W,W*.75);
   label(c,mid,h-16,'第 '+r.settings.rounds+' 轮',tone,11)
  })
 }
 globalThis.installNestedPanel=function({analysis,config,downloadCSV,icon}){
  const std=Object.keys(GenesisModel.defaults).every(k=>config[k]===GenesisModel.defaults[k]);
  const origins=GenesisSelection.origins(std?analysis.history[24]:undefined);
  const fields={seed:['根种子',1,999,1],stock:['每格资源',0,96,1],rounds:['生态轮数',1,60,1],barrier:['创生阈值',0,1,.01]};
  const pages={tree:'宇宙族谱',time:'演化回放',law:'法则对照'};
  const panel=$('gxNestedPanel');
  panel.innerHTML='<div id="nxHead"><div id="nxPages">'+Object.entries(pages).map(([k,s])=>'<button data-page="'+k+'">'+s+'</button>').join('')+
   '</div><div id="nxNav"><select id="nxPick" aria-label="定位宇宙"></select><button id="nxGrow">继续衍生 +5</button><button id="nxAuto" title="连续展开，最多 30 个世界后暂停">自动衍生</button></div></div>'+
   '<div id="nxStatus" role="status"></div><div id="nxGrid" hidden><div id="nxLeft"><div id="nxFocus"></div>'+
   '<div id="nxViewport" tabindex="0" aria-label="选择宇宙，可滚动查看深层分支"><div id="nxStage"></div></div>'+
   '<canvas id="nxMap" role="img" aria-label="本地演化"></canvas>'+
   '<div id="nxPlayer"><button id="nxPlay" aria-label="播放或暂停">▶</button><button id="nxBefore" aria-label="上一帧">'+icon('prev')+'</button>'+
   '<input id="nxRange" aria-label="本地时间" type="range" min="0"><button id="nxAfter" aria-label="下一帧">'+icon('step')+'</button><span id="nxTime"></span></div>'+
   '<div id="nxKey"></div></div><div id="nxRight"></div></div>'+
   '<div id="nxBase"><div id="nxConfig">'+Object.entries(fields).map(([k,[s,min,max,step]])=>'<label>'+s+'<input id="nx-'+k+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'"></label>').join('')+'</div>'+
   '<button id="nxReset">恢复默认</button><button id="nxSave" disabled>导出族谱</button></div>'+
   '<details id="nxMethod"><summary>创生如何触发？哪些条件是预设的？</summary>'+
   note('根宇宙 U0 沿用「未见之物」的参考起点。生命存活并留下刻痕时，将四向刻痕与两个内部世界第 12 步的四向振幅变化分别做点积，取绝对值除以 8。较大者在本格从阈值以下或相等升至阈值以上时，留下起点与法则。空拍算零。门槛设为 1 可封闭所有出口，母宇宙的演化不受影响。')+
   note('每个出口只带走一组八维起点、4 × 4 矩阵和由写入现场决定的种子。模拟器为各世界分配同规格的独立资源，物质账本分开核算。法则先调节物理场的回流和衰减，再影响生态中的光照与物质迁移。第 24 拍通过八轮闭环检验的前四个亮区各落地一条生命，零个就保持空场。')+
   note('首批最多运行 5 个新世界，自动衍生每 30 个暂停一次。先看最新展开的世界，按其写入顺序逐个展开，走到末端再回溯。首批优先展示首个由子宇宙后代触发的已运行世界。可以手选其他出口。后代触发指子宇宙中第 0 轮之后出生的生命留下的出口。独立续演只重算所选世界并核对旧记录，最多 60 轮。各世界不共享时钟。')+
   note('创生通道、物理映射和观察窗口由实验设定。生命无法读取出口、子宇宙或族谱，也不获得额外资源。本实验能检验有限递归，无法据此推断生命有创世意图，或宇宙可以无限延续。')+'</details>';
  const right=$('nxRight'),tree=[],calc=genesisCalculator(finish,fail,jobs);
  let opts,page='tree',id=0,task=null,left=0,step=0,timer=null,target=null,follow=true;
  const selected=()=>tree[id],source=n=>n.slot&&tree[n.slot.parent].world.events[n.slot.index];
  // The worker has no use for the author's identity, lifetime or signals.
  const initial=({origin,law,seed,barrier,stock})=>({origin,law,seed,barrier,stock});
  function pause(){clearInterval(timer);timer=null;$('nxPlay').textContent='▶'}
  function fail(msg){
   left=0;task=null;calc.stop();
   display();$('nxStatus').textContent='计算中断，已保留完成的世界。'+msg
  }
  function run(options){
   pause();opts={...options};id=0;tree.length=0;page='tree';left=5;follow='first';target=null;
   for(const k in fields)$('nx-'+k).value=opts[k];
   task={kind:'run'};display();
   calc.send({...task,origins,settings:opts})
  }
  function send(slot,kind='spawn'){
   task={kind,slot};display();
   calc.send({kind,event:initial(tree[slot.parent].world.events[slot.index]),rounds:opts.rounds})
  }
  function more(){
   const slot=N.next(tree);
   if(left&&slot){left--;send(slot)}
   else{left=0;display()}
  }
  function finish(w){
   const op=task;task=null;
   if(op.kind==='run'||op.kind==='spawn'||op.kind==='manual'){
    const n=N.attach(tree,w,op.slot);
    if(op.kind==='manual'){choose(n.id);return}
    if(follow){
     const witness=follow==='first'&&tree.find(v=>v.slot?.parent&&source(v).born);
     id=witness?.id??n.id
    }
    more();return
   }
   const n=tree[op.id];
   if(op.kind==='extend'){
    if(!N.prefix(n.world,w))return fail('续演与已有记录不一致，原记录已保留。');
    n.previous=n.world.settings.rounds;n.world=w;n.alt=null;
    if(id===op.id){page='time';step=endOf(w);target=null}
   }else n.alt=w;
   display()
  }
  function replay(kind){
   if(task||!id)return;
   pause();task={kind,id};display();
   const k=selected().world.settings.rounds;
   const e=source(selected()),event=initial(e);
   if(kind==='control')event.baseLaw=e.baseLaw;
   calc.send({kind,event,rounds:kind==='extend'?Math.min(k+12,60):k})
  }
  function choose(k,mode='tree',mark=null){
   pause();follow=false;id=k;target=mark;
   const n=selected(),w=n.world;
   page=mode==='law'&&!id?'tree':mode;
   step=mark?mark.t+pre(w):endOf(w);
   if(page==='law'&&!n.alt&&!task)replay('control');else display()
  }
  function branch(n){
   const w=n.world;
   if(!w.events.length)return note(w.attempts?'最高信号 '+fmt(w.peak)+'，没有越过阈值 '+opts.barrier+'。':'本地未产生带有内部推演的写入。');
   const options=w.events.map((e,i)=>'<option value="'+i+'">第 '+e.t+' 轮 · #'+e.id+' · '+
    (n.children.has(i)?'U'+n.children.get(i):'待展开')+'</option>').join('');
   return group('<select id="nxEvent" aria-label="选择本地创生记录">'+options+'</select>'+button('spawn','展开此支',!!task))+
    '<div id="nxSignal"></div>'
  }
  function signal(){
   if(!$('nxEvent'))return;
   const i=+$('nxEvent').value,n=selected(),w=n.world,e=w.events[i];
   right.querySelector('[data-do=spawn]').textContent=n.children.has(i)?'进入 U'+n.children.get(i):'展开此支';
   $('nxSignal').textContent='刻痕 '+e.mark+' · '+(e.born?'第 '+e.born+' 轮出生':'初始生命')+' · 信号 '+fmt(e.signal)+' · 种子 '+e.seed
  }
  function evidence(n){
   const w=n.world,e=source(n),f=w.physical,at=n.slot?.parent;
   const title='<h3>U'+id+' <span>·</span> '+status(w)+' <small>种子 '+w.settings.seed+'</small></h3>';
   const parents=e?note('U'+at+' 的 <em>#'+e.id+'</em> '+(e.born?'在第 '+e.born+' 轮出生':'是初始生命')+'，第 '+e.t+' 轮写下刻痕 '+e.mark+'，让内部世界'+
    '甲乙'[e.branch]+'的法则进入 U'+id+'。'+(e.death?'它在母宇宙第 '+e.death+' 轮消失。':'观察结束时它仍存活。'))+
    group(button('parent','返回 U'+at)+button('writer','回看写入者')+button('extend',w.settings.rounds===60?'已到 60 轮':'独立续演 +'+Math.min(12,60-w.settings.rounds),!!task||w.settings.rounds===60)):
    note('根宇宙由参考场的四个闭环起步。所有生命沿用「未见之物」的选择与写入机制。');
   const desc=f?'第 24 拍有 '+f.active+' 个活跃亮区，'+f.viable+' 个通过闭环检验，'+w.frames[0].agents.length+' 个进入生态。':'参考场的四个闭环各有四个初始落点。';
   return title+parents+stats([pop(w),'第 '+w.settings.rounds+' 轮存活'],[sum(last(w).births),'本地出生'],[w.events.length,'创生记录'])+
    note(desc+'本地写入 '+w.attempts+' 次，'+w.events.filter(a=>a.born).length+' 次创生来自后来出生的生命。')+
    (n.previous?note('<em>独立续演通过</em> · 前 '+n.previous+' 轮的生态帧和创生记录逐项一致，母宇宙保持原样。'):'')+branch(n)
  }
  const pre=w=>w.physical?.frames.length||0,endOf=w=>pre(w)+w.settings.rounds;
  function compare(n){
   const w=n.world,b=n.alt,e=source(n);
   if(!b)return note('正在从相同起点重算基础法则下的世界…');
   const rows=[['第 24 拍活跃区',r=>r.physical.active],['通过闭环检验',r=>r.physical.viable],
    ['初始生命',r=>r.frames[0].agents.length],['累计出生',r=>sum(last(r).births)],['末轮存活',pop],['创生记录',r=>r.events.length]];
   return '<h3>只替换生成的法则</h3>'+note('保持八维起点、种子 '+e.seed+' 和资源相同，右侧换回 #'+e.id+' 在这次想象之前的基础矩阵。对照结果不加入族谱。')+
    '<table><thead><tr><th>观察项</th><th>生成法则</th><th>基础法则</th></tr></thead><tbody>'+
    rows.map(([s,f])=>'<tr><td>'+s+'</td><td>'+(f(w)!==f(b)?'<em>'+f(w)+'</em>':f(w))+'</td><td>'+f(b)+'</td></tr>').join('')+'</tbody></table>'+
    '<details><summary>查看两套 4 × 4 矩阵</summary><div class="nxMatrices">'+[e.law,e.baseLaw].map(m=>'<div>'+
     m.map(x=>'<span style="background:'+(x>=0?'#14433d':'#352f56')+'">'+x.toFixed(2)+'</span>').join('')+'</div>').join('')+'</div></details>'
  }
  function seek(k){
   if(!tree.length||page!=='time')return;
   const w=selected().world,max=endOf(w);
   step=Math.min(max,Math.max(0,k));$('nxRange').max=max;$('nxRange').value=step;
   $('nxBefore').disabled=!step;$('nxAfter').disabled=step===max;
   const time=step<pre(w)?'第 '+w.physical.frames[step].t+' 拍':'第 '+(step-pre(w))+' 轮';
   $('nxTime').textContent=time;$('nxMap').setAttribute('aria-label','U'+id+' '+time);
   playFrame(w,step,target)
  }
  function draw(){
   if(!tree.length||panel.hidden)return;
   const n=selected();
   if(page==='tree')graph(tree,id);
   else if(page==='time')seek(step);
   else if(n.alt)pair(n.world,n.alt)
  }
  const observer=new ResizeObserver(draw);observer.observe($('nxLeft'));
  function display(){
   const busy=!!task,n=selected(),total=N.summarize(tree);
   $('nxSave').disabled=!n||busy;$('nxGrid').hidden=!n;
   $('nxPick').disabled=!n;
   $('nxPick').innerHTML=tree.map(a=>'<option value="'+a.id+'">U'+a.id+' · '+(a.depth?'第 '+a.depth+' 层':'根宇宙')+'</option>').join('');
   $('nxPick').value=id;
   $('nxGrow').textContent=task?.kind==='spawn'?'停止衍生':'继续衍生 +5';
   $('nxGrow').disabled=busy?task.kind!=='spawn':!total.pending;
   $('nxAuto').disabled=busy||!total.pending;
   for(const b of $('nxPages').children){
    b.setAttribute('aria-pressed',b.dataset.page===page);
    b.disabled=!n||b.dataset.page==='law'&&(!id||busy)
   }
   const statusText=task?.kind==='control'?'正在对照法则':task?.kind==='extend'?'正在核对续演记录':busy?'正在展开 U'+tree.length+' · 本批还剩 '+(left+1)+' 个':'';
   $('nxStatus').innerHTML=n?'<span>已运行 <b>'+tree.length+'</b> 个宇宙　最深 <b>'+total.depth+'</b> 层　待展开 <b>'+total.pending+'</b> 支</span>'+
    '<span>'+(statusText||'子宇宙后代触发并展开 '+total.local+' 支 · 无生命 '+total.empty+' · 灭绝 '+total.extinct)+'</span>':'正在重演根宇宙的内部世界与地表写入…';
   if(!n)return;
   const w=n.world,e=source(n);
   $('nxFocus').innerHTML='<b>'+(e?'U'+n.slot.parent+'　→　U'+id:'U0 · 根宇宙')+'</b><span>'+
    (page==='time'&&target?'写入者 #'+target.id+' · 第 '+target.t+' 轮':e?'信号 '+fmt(e.signal)+' ＞ '+opts.barrier:'创生阈值 '+opts.barrier)+'</span>';
   $('nxViewport').hidden=page!=='tree';$('nxMap').hidden=page==='tree'||page==='law'&&!n.alt;
   $('nxPlayer').hidden=page!=='time';
   $('nxKey').innerHTML=page==='tree'?'<em>● 有创生</em>　<span>● 无新创生</span>　<i>● 空场或灭绝</i>　金线标出所选宇宙的来路。':
    page==='law'?'上图为物理场末拍，下图为生态末轮。对照宇宙只供检验。':
     (id?'前五帧采样物理场。':'')+'生态场底色越亮，游离资源越多。圆点颜色区分本地谱系。';
   right.innerHTML=page==='law'?compare(n):evidence(n);
   if($('nxEvent')){
    let k=w.events.findIndex((a,i)=>!n.children.has(i));
    if(target)k=w.events.indexOf(target);
    $('nxEvent').value=Math.max(0,k);$('nxEvent').onchange=signal;signal()
   }
   draw()
  }
  $('nxStage').onclick=ev=>{
   const b=ev.target.closest('button');
   if(b)choose(+b.dataset.id)
  };
  $('nxPick').onchange=ev=>choose(+ev.target.value);
  $('nxPages').onclick=ev=>{const key=ev.target.dataset.page;if(key)choose(id,key)};
  $('nxGrow').onclick=$('nxAuto').onclick=ev=>{
   pause();follow=true;
   if(task){calc.stop();task=null;left=0;display();return}
   page='tree';target=null;left=ev.currentTarget.id==='nxAuto'?30:5;more()
  };
  right.onclick=ev=>{
   const cmd=ev.target.dataset.do;if(!cmd)return;
   const n=selected();
   if(cmd==='extend')replay('extend');
   if(cmd==='parent')choose(n.slot.parent);
   if(cmd==='writer')choose(n.slot.parent,'time',source(n));
   if(cmd==='spawn'&&!task){
    const index=+$('nxEvent').value;
    if(n.children.has(index))return choose(n.children.get(index));
    pause();follow=false;page='tree';target=null;
    send({parent:id,index},'manual')
   }
  };
  $('nxBefore').onclick=()=>{pause();seek(step-1)};$('nxAfter').onclick=()=>{pause();seek(step+1)};
  $('nxRange').oninput=ev=>{pause();seek(+ev.target.value)};
  $('nxPlay').onclick=()=>{
   if(timer)return pause();
   const max=endOf(selected().world);
   if(step===max)seek(0);
   $('nxPlay').textContent='Ⅱ';timer=setInterval(()=>{seek(step+1);if(step===max)pause()},350)
  };
  for(const k in fields)$('nx-'+k).onchange=ev=>{
   const v=ev.target;if(!v.value||!v.validity.valid){v.value=opts[k];return}
   if(+v.value!==opts[k])run({...opts,[k]:+v.value})
  };
  $('nxReset').onclick=()=>run(N.defaults);
  $('nxSave').onclick=()=>{
   const data=[['根种子','资源','阈值','宇宙','母宇宙','深度','种子','轮数','活跃区','通过闭环','初始生命','累计出生','末轮存活','写入数','创生数','写入轮','作者','出生','消失','位置','刻痕','内部世界','信号','子种子','展开为','起点','生成法则','基础法则']];
   for(const n of tree){
    const w=n.world,f=w.physical;
    const base=[opts.seed,opts.stock,opts.barrier,n.id,n.slot?.parent,n.depth,w.settings.seed,w.settings.rounds,f?.active,f?.viable,
     w.frames[0].agents.length,sum(last(w).births),pop(w),w.attempts,w.events.length];
    if(!w.events.length)data.push(base.concat(Array(data[0].length-base.length).fill('')));
    w.events.forEach((e,i)=>data.push([...base,e.t,e.id,e.born,e.death,e.cell,e.mark,e.branch,e.signal,e.seed,n.children.get(i),
     JSON.stringify(e.origin),JSON.stringify(e.law),JSON.stringify(e.baseLaw)]))
   }
   downloadCSV('Genesis-Nested-'+opts.seed+'.csv',data)
  };
  run(N.defaults);
  return {pause,dispose(){pause();observer.disconnect();calc.stop()}}
 }
})();
