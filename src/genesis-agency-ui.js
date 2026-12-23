(function(){
 'use strict';
 const {fit,random}=ConflictView.stars;
 const {defaults,collect,survey,evaluate,after,fork}=GenesisAgency;
 const {width:W,height:H}=GenesisSelection;
 const $=id=>document.getElementById(id);
 const names=['东','南','西','北'],mint='#74f0d3',gold='#ffbe7b',gray='#adc3dd';
 const colors=[mint,gold],tau=2*Math.PI,rand=random(817);
 const stars=Array.from({length:270},()=>[rand(),rand(),rand()]);
 const sum=a=>a.reduce((x,y)=>x+y,0),fmt=n=>n.toFixed(2);
 const pages={act:'另一种行动',link:'反馈来源',next:'下一次取材',world:'平行世界'};
 const cases={normal:'保留经历',empty:'清空经历',mute:'切断动作副本'};
 const desc={
  act:'先在同一个回路里试两种分配。只看动作引起的振动，能猜到哪种分配会取到更多游离材料吗？',
  link:'保留两份动作和两份反馈，交换它们的对应关系。比较两次接收后的振动总强度。',
  next:'固定原动作和真实库存，只把反馈的振动换成另一份记录。下一轮会有几束请求转向？',
  world:'从同一时刻分出两个世界。只在一个回路上交换一次请求方向，随后让两个世界各自演化。'
 };
 function dot(c,x,y,r,fill){
  c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 function glow(c,x,y,r,col){
  const brush=c.createRadialGradient(x,y,0,x,y,r);brush.addColorStop(0,col);brush.addColorStop(1,'transparent');
  c.fillStyle=brush;c.fillRect(x-r,y-r,r*2,r*2)
 }
 function label(c,x,y,s,color=gray,size=12,bold=false){
  c.font=(bold?'600 ':'')+size+'px system-ui, sans-serif';c.fillStyle=color;
  c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y)
 }
 function rings(c,w,h,actions,waves,labels){
  const side=w/2,small=w<420,R=Math.min(side*.31,(h-62)*.38),max=Math.max(1,...actions.flat());
  for(const [i,counts] of actions.entries()){
   const col=colors[i],wave=waves?.[i],x=side*(.5+i),y=h/2+5;
   label(c,x,18,labels[i],col,small?12:13,true);
   c.save();c.translate(x,y);
   glow(c,0,0,R*1.8,col+'28');
   for(let z=1;z<=3;z++){
    c.strokeStyle=col+'48';c.setLineDash(z===3?[]:[2,4]);c.beginPath();c.arc(0,0,R*(.4+z*.2),0,tau);c.stroke()
   }
   c.setLineDash([]);
   for(let d=0;d<4;d++){
    const a=d*tau/4,v=counts[d],r=R*(.43+.59*Math.sqrt(v/max));
    c.save();c.rotate(a);c.strokeStyle=col+'57';c.lineWidth=1;c.beginPath();c.moveTo(0,0);c.lineTo(R,0);c.stroke();
    if(v){
     const gradient=c.createLinearGradient(0,0,r,0);
     gradient.addColorStop(0,col+'11');gradient.addColorStop(1,col+'a8');
     c.fillStyle=gradient;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(.45*r,-.31*r,.78*r,-.27*r,r,0);
     c.bezierCurveTo(.78*r,.27*r,.45*r,.31*r,0,0);c.fill();
     dot(c,r,0,2.5,col);glow(c,r,0,R*.17,col+'bf')
    }
    c.restore();
    const u=R+(small?10:17);
    label(c,u*Math.cos(a),u*Math.sin(a),names[d]+v,v?col:gray,small?10:12,!!v)
   }
   dot(c,0,0,R*.44,'#081725');
   if(wave){
    const n=wave.cells.length;
    for(let j=0;j<n;j++){
     const a=tau*j/n-Math.PI/2,b=.44*R,r=b+R*.42*Math.sqrt(wave.cells[j]/(wave.total||1));
     c.beginPath();c.moveTo(b*Math.cos(a),b*Math.sin(a));c.lineTo(r*Math.cos(a),r*Math.sin(a));
     c.lineWidth=1.35;c.strokeStyle=col;c.stroke()
    }
   }
   label(c,0,0,sum(counts)+' 束','#e1f0ff',small?10:13,true);c.restore();
   label(c,x,h-15,wave?'振动 '+fmt(wave.total):'下一轮请求',col,small?11:12)
  }
 }
 function links(c,w,h,r,crossed,ctrl){
  const small=w<400,left=w*.2,right=w*.8;
  for(let i=0;i<2;i++){
   const j=crossed?1-i:i,y=h*(i?.73:.27),v=h*(j?.73:.27),color=colors[i];
   c.beginPath();c.moveTo(left,y);c.bezierCurveTo(w*.45,y,w*.55,v,right,v);
   c.strokeStyle='#091423';c.lineWidth=8;c.stroke();
   c.strokeStyle=color;c.lineWidth=2;c.stroke();
   for(let q=0;q<2;q++){
    const x=q?right:left,z=q?v:y;
    glow(c,x,z,small?32:43,color+'44');dot(c,x,z,small?21:27,'#0e2031');
    c.strokeStyle=q?colors[j]:color;c.lineWidth=1;c.stroke();
    label(c,x,z,(q?'反馈 ':'动作 ')+((q?j:i)?'B':'A'),color,small?10:12,true)
   }
   label(c,left,y+41,sum(r.actions[i])+' 束');label(c,right,v+41,sum(r.feedback[j])+' 粒');
   label(c,w/2,i?h-18:18,(i?'B':'A')+' → '+(j?'B':'A')+'   '+fmt(r[ctrl].matrix[i][j]),color,12,true)
  }
 }
 function maps(c,w,h,frame,cell){
  const side=w/2,u=Math.min((side-8)/W,(h-48)/H),changed=new Set(frame.delta);
  [frame.a,frame.b].forEach((f,i)=>{
   const x0=side*i+(side-u*W)/2,y0=(h-u*H)/2+2;
   const at=k=>[x0+k%W*u,y0+Math.floor(k/W)*u];
   label(c,side*(i+.5),14,(i?'B · 换向':'A · 原场')+'   '+f.agents.length+' 个',colors[i],12,true);
   for(let k=0;k<W*H;k++){
    const [x,y]=at(k);
    c.fillStyle=changed.has(k)?'#98486f':'#194758';
    c.fillRect(x,y,u-.6,u-.6);
    c.fillStyle='rgba(109,233,205,'+Math.min(.72,f.land[k]/120)+')';c.fillRect(x+.6,y+.6,u-1.8,u-1.8);
    if(k===cell){c.strokeStyle='#ffeab8';c.lineWidth=1.5;c.strokeRect(x+.5,y+.5,u-1,u-1)}
   }
   for(const p of f.agents){
    const [x,y]=at(p.cell);dot(c,x+u/2,y+u/2,u*.23,'#e5f5ff')
   }
  });
  label(c,w/2,h-12,'粉色格的游离或沉积材料不同', '#f1aed5',11)
 }
 const button=(id,txt)=>'<button id="'+id+'">'+txt+'</button>';
 const note=s=>'<p>'+s+'</p>',title=s=>'<h3>'+s+'</h3>';
 const actions=s=>'<div class="gjTools">'+s+'</div>';
 const table=(cols,rows)=>'<table><thead><tr>'+cols.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(a=>'<tr>'+a.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const stats=(...pairs)=>'<div class="gjStats">'+pairs.map(([n,s])=>'<div><strong>'+n+'</strong>'+s+'</div>').join('')+'</div>';
 const buttons=(dict,attr)=>Object.entries(dict).map(([k,s])=>'<button data-'+attr+'="'+k+'">'+s+'</button>').join('');
 const winner=x=>x>0?'A':x<0?'B':'持平';
 const fate=r=>r.birth?'繁衍':r.live?'存活':'解体';
 const only=r=>r.after?.normal.moved&&!r.after.mute.moved;
 globalThis.installAgencyPanel=function({analysis,config,downloadCSV,icon}){
  const standard=Object.keys(GenesisModel.defaults).every(k=>config[k]===GenesisModel.defaults[k]);
  const cohort=GenesisSelection.origins(standard?analysis.history[24]:undefined),root=$('gjPanel');
  root.innerHTML=
   '<div id="gjHead"><div id="gjPages">'+buttons(pages,'page')+'</div><div id="gjSelect">'+
    '<button id="gjBack" aria-label="上一回路">'+icon('prev')+'</button><select id="gjWho" aria-label="选择回路"></select>'+
    '<button id="gjMore" aria-label="下一回路">'+icon('step')+'</button></div></div>'+
   '<div id="gjIntro"></div>'+
   '<div id="gjGrid"><div id="gjLeft"><div id="gjTop"><b id="gjFocus"></b><select id="gjPair" aria-label="交换方向"></select></div>'+
    '<canvas id="gjView" role="img"></canvas><div id="gjDetail"></div></div><div id="gjRight"></div></div>'+
   '<div id="gjBase"><div id="gjConfig">'+
    '<label>种子<input type="number" min="1" max="9999" id="gjSeed"></label>'+
    '<label>每格材料<input type="number" min="0" max="96" id="gjStock"></label>'+
    '<label>遮光强度<input type="number" min="0" max="8" step=".5" id="gjHaze"></label>'+
    '<label>延迟<select id="gjDelay">'+[1,2,4,8,16].map(n=>'<option value="'+n+'">'+n+' 拍</option>').join('')+'</select></label>'+
    '<label>动作副本<select id="gjCopy"><option value="0">关</option><option value="0.5">半强</option><option value="1">原强</option><option value="2">倍强</option></select></label>'+
   '</div>'+button('gjReset','恢复默认')+button('gjSave','导出全场')+'</div>'+
   '<details id="gjMethod"><summary>如何检验动作与反馈的关系？哪些结论还不能下？</summary>'+
    note('沿用内部世界。取出生后 12 轮真实经历，要求个体仍在场、最后六轮有外部流入且下一轮至少两个开放方向的请求数不同。每个回路只取一次。A 是原动作，B 默认交换请求数相差最大的两个开放方向。所有全场统计及导出都使用默认交换，手选方向只改变当前个例。优先展示只有保留动作副本时才会转向的一例。')+
    note('新增物理假设是取材时，发出的脉冲也在体内激起波，称为动作副本。两份内部状态接收不同的动作副本，在反馈到达前分别演化。没有提供邻格库存或未来值。把振动较强的一侧当作能取到更多材料的猜测，是观察者选择的检验方法，回路没有被要求追求收益。')+
    note('只计邻格当时能直接取得的游离材料，排除后来从其他回路取得的材料。观察者在动作产生后按各方向请求和库存的较小值核算。平行世界再完整执行 B，与两次真实取材核对。交换方向不改变请求总数。')+
    note('真实配对为 A 接收 A 的反馈、B 接收 B 的反馈。交叉配对交换这两份反馈。比较接收后两次振动强度之和，排除反馈完全相同的情况。清空经历保留原有环形结构。切断动作副本只取消取材信号对波的激发。默认延迟四拍是从几种延迟中选出的演示条件。')+
    note('下一次取材始终在 A 的历史上局部重放。把两种反馈各自造成的振动按内部世界的接回规则影响下一轮各方向传导。只统计有下一轮外部请求且两份反馈不同的回路。原样重放与原信号完全相同时，模型没有区分来源的额外信息。')+
    note('平行世界只在选中个体的这一轮换向，后续照常竞争、变异和繁衍。统计至多追踪 12 轮。分叉后按地块和总数比较，避免把同编号的新生回路当作同一个体。')+'</details>';
  const right=$('gjRight'),detail=$('gjDetail'),view=$('gjView'),who=$('gjWho');
  const fields={seed:'gjSeed',stock:'gjStock',haze:'gjHaze',delay:'gjDelay',copy:'gjCopy'};
  let opts,world,report,row,page='act',control='normal',crossed=false,guess=null,branch=null,frame=0,timer=0,muted=false;
  const pause=()=>{
   clearTimeout(timer);timer=0;
   if(root.isConnected&&$('gjPlay')){$('gjPlay').innerHTML=icon('play');$('gjPlay').setAttribute('aria-label','播放两个世界')}
  };
  function draw(){
   if(!root.isConnected||root.hidden)return;
   const area=fit(view);if(!area)return;
   const {c,w,h}=area;
   if(!row){label(c,w/2,h/2,'无可比动作');return}
   for(const [x,y,v] of stars)dot(c,x*w,y*h,v*.95,'#bccde952');
   if(page==='world')maps(c,w,h,branch.frames[frame],row.life.cell);
   else if(page==='link')links(c,w,h,row,crossed,control);
   else if(page==='next'&&row.after){
    const out=muted?row.after.mute:row.after.normal;
    rings(c,w,h,[out.own,out.swap],null,['收到原反馈','收到替换反馈'])
   }else rings(c,w,h,row.actions,row.waves,['A · 原动作','B · 交换方向'])
  }
  const observer=new ResizeObserver(draw);observer.observe(view);
  function dispose(){pause();observer.disconnect()}
  function experiment(){
   const v=row.normal.choice,actual=row.actual;
   detail.innerHTML=table(['请求',...names,'合计'],row.actions.map((a,i)=>[i?'B':'A',...a,sum(a)]));
   const g=report.byKey.normal;
   const pop=stats([g.wins+' / '+report.unequal,'振动较强一侧胜出'],[report.original+' / '+report.unequal,'坚持原动作胜出']);
   right.innerHTML=title('换个方向，能取到更多吗？')+
    note((v?'反馈到达前，'+winner(v)+' 的振动更强。':'反馈到达前，两次振动同样强。')+'两种动作使用相同数量的请求。')+
    (guess===null?actions(button('gjA','我猜 A')+button('gjB','我猜 B')+button('gjShow','直接揭晓')):
     table(['取得游离材料',...names,'合计'],row.feedback.map((a,i)=>[i?'B':'A',...a,sum(a)]))+
     note((guess?'你选择了 '+winner(guess)+'。':'')+(actual?winner(actual)+' 多取得 '+Math.abs(sum(row.feedback[0])-sum(row.feedback[1]))+' 粒。':'两边取得的数量相同。')+
      (actual&&v?(actual===v?'这次振动强弱与收益一致。':'这次振动更强的一侧反而少取了材料。'):'') )+
     actions(button('gjBranch','看两个世界')+button('gjAgain','再猜一例')))+
    title('全场 · '+report.rows.length+' 个回路')+pop+
    note('只计游离材料收益不同的个体。振动持平 '+g.abstain+' 例。'+
     (report.unequal?g.wins>report.original?'本次振动较强一侧胜出更多，仍需换种子复验。':'按振动强弱推演，没有胜过坚持原动作。':'没有可计分样本。'))
  }
  function linkage(){
   const q=row[control],summary=report.byKey;
   detail.innerHTML=actions(button('gjFlip',crossed?'恢复真实配对':'交换两份反馈')+'<span>'+(crossed?'交叉':'真实')+'合计 '+fmt(crossed?q.cross:q.same)+'</span>')+
    actions(buttons(cases,'ctrl'));
   for(const b of detail.querySelectorAll('[data-ctrl]'))b.setAttribute('aria-pressed',b.dataset.ctrl===control);
   right.innerHTML=title('动作不变，只换反馈')+
    stats([fmt(q.same),'真实配对强度'],[fmt(q.cross),'交叉配对强度'])+
    note(cases[control]+'。'+(!row.distinct?'两种动作实际取得的游离材料完全相同，本例不计入比较。':
     q.direction?'真实配对比交叉配对'+(q.direction>0?'强':'弱')+' '+fmt(Math.abs(q.gap))+'。':'两种配对的总强度没有差异。'))+
    title('全场 · '+report.distinct+' 组不同反馈')+
    table(['内部条件','真实较弱','相同','真实较强'],Object.keys(cases).map(k=>[cases[k],summary[k].crossed,summary[k].ties,summary[k].aligned]))+
    note('清空经历后，强弱关系改变的有 '+report.changed+' 组。环内波的传播和干涉也能造成差异，不能仅凭强弱认定回路知道反馈属于自己。')+
    actions(button('gjAfter','观察下一次取材'))
  }
  function next(){
   const a=row.after,ex=report.rows.find(only);
   if(a){
    const p=muted?a.mute:a.normal;
    detail.innerHTML=actions(button('gjMute',muted?'接通动作副本':'切断动作副本')+'<span>第 '+a.t+' 轮 · '+p.moved+' 束转向</span>')+
     note('两边都执行 A。左侧接收自己的反馈，右侧只把环内反馈换成 B 的记录。')
   }else detail.innerHTML=note('上图为上一次的两个候选动作，下一轮没有外部请求可比较。');
   right.innerHTML=title('能区分自己和外来的信号吗？')+
    (a?table(['第 '+a.t+' 轮','转向束数'],[['原样外部回放',a.twin],['换成 B 的反馈',a.normal.moved],['切断动作副本后再换',a.mute.moved]])+
    note('完全相同的波无论来自哪里，都会激起相同的响应。模型没有接收来源标签。'):note('此回路缺少下一次取材。'))+
    title('全场 · '+report.paired+' 次可比接触')+
    stats([report.moved,'替换后转向'],[report.quiet,'切断后转向'])+
    note('对照两组，'+report.only+' 例只在有动作副本时转向。'+(report.only?'动作信号能影响后续行为，尚不足以证明自我意识。':'本世界没有找到依赖动作副本才转向的样本。'))+
    (ex?actions(button('gjOnly','定位依赖动作副本的个例')):'')
  }
  function updateFrame(){
   const f=branch.frames[frame];
   $('gjTime').value=frame;$('gjTick').textContent='第 '+f.t+' 轮';
   $('gjChanged').textContent=f.delta.length;$('gjPeople').textContent=f.a.agents.length+' / '+f.b.agents.length;
   draw()
  }
  function worlds(){
   if(!branch)branch=fork(cohort,world,row);
   const {one,two,frames}=branch;
   frame=frames.length-1;
   detail.innerHTML='<div id="gjPlayer"><button id="gjPlay"></button><button id="gjPrev" aria-label="前一轮">'+icon('prev')+'</button>'+
    '<input id="gjTime" aria-label="平行世界轮次" type="range" min="0" max="'+frame+'">'+
    '<button id="gjNext" aria-label="后一轮">'+icon('step')+'</button><b id="gjTick"></b></div>'+
    note('浅黄框是干预地点，白点是存活回路。亮度表示游离材料数量。');
   right.innerHTML=title('第 '+one.t+' 轮 · 只改变一次取材方向')+
    table(['动作','游离材料','含回路转移','结果'],[one,two].map((a,i)=>[i?'B · 换向':'A · 原场',sum(a.free),sum(a.flow),fate(a)]))+
    note('已分别执行两个世界，游离材料数量与单步核算一致。两侧分叉后独立演化。')+
    title('当前对照')+stats(['<span id="gjChanged"></span>','材料不同的格数'],['<span id="gjPeople"></span>','存活数量 A / B'])+
    actions(button('gjStart','从干预前播放')+button('gjJump','回到干预时刻'))+
    note('模拟器替换了这次行动。后果可验证，生命是否预见了后果要另看「另一种行动」。');
   pause();updateFrame()
  }
  function seek(i){
   pause();frame=Math.max(0,Math.min(branch.frames.length-1,i));updateFrame()
  }
  function play(i){
   clearTimeout(timer);frame=i;updateFrame();
   if(i>=branch.frames.length-1)return pause();
   $('gjPlay').innerHTML=icon('pause');$('gjPlay').setAttribute('aria-label','暂停对照');
   timer=setTimeout(()=>play(i+1),450)
  }
  function show(k){
   pause();page=k;
   for(const b of $('gjPages').children)b.setAttribute('aria-pressed',b.dataset.page===page);
   $('gjIntro').textContent=desc[k];
   view.setAttribute('aria-label',desc[k]);
   if(!row){
    $('gjFocus').textContent='未找到可交换方向的回路';detail.innerHTML='';
    right.innerHTML=title('没有可比样本')+note('需要经历 12 轮、最近六轮均有流入，而且下一轮至少两个开放方向的请求量不同。可调整材料量或遮光强度。');
   }else{
    const {life}=row;
    $('gjFocus').textContent='#'+life.id+' · '+String(cohort[life.family].region).padStart(2,'0')+' 区 · 第 '+life.next.t+' 轮';
    ({act:experiment,link:linkage,next,world:worlds})[page]()
   }
   draw()
  }
  function choose(i,pair=0){
   const first=report.rows[i];
   who.selectedIndex=i;
   row=first;
   if(pair&&first){
    row=evaluate(first.life,opts,pair);row.after=first.after?after(row,world.trial.log.find(q=>q.id===first.life.id&&q.t===first.after.t),opts):null
   }
   branch=null;guess=null;crossed=false;control='normal';muted=false;
   $('gjPair').innerHTML=row?row.choices.map(([a,b],j)=>'<option value="'+j+'">交换 '+names[a]+' ↔ '+names[b]+'</option>').join(''):'';
   $('gjPair').value=pair;
   for(const id of ['gjBack','gjWho','gjMore','gjPair','gjSave'])$(id).disabled=!row;
   show(page)
  }
  function compute(next){
   pause();
   const same=opts&&['seed','stock','haze'].every(k=>opts[k]===next[k]),old=same&&row?.life.id;
   opts=next;
   for(const [key,id] of Object.entries(fields))$(id).value=opts[key];
   if(!same)world=collect(cohort,opts);
   report=survey(world,opts);
   who.innerHTML=report.rows.map(({life},i)=>'<option value="'+i+'">#'+life.id+' · '+(i+1)+' / '+report.rows.length+'</option>').join('');
   let best=report.rows.findIndex(r=>r.life.id===old);
   if(best<0)best=report.rows.findIndex(only);
   choose(best<0?0:best)
  }
  $('gjPages').onclick=e=>{const b=e.target.closest('[data-page]');if(b)show(b.dataset.page)};
  who.onchange=()=>choose(who.selectedIndex);
  $('gjPair').onchange=e=>choose(who.selectedIndex,+e.target.value);
  const move=d=>choose((who.selectedIndex+d+who.length)%who.length);
  $('gjBack').onclick=()=>move(-1);$('gjMore').onclick=()=>move(1);
  for(const [k,id] of Object.entries(fields))$(id).onchange=e=>{
   const el=e.target;if(!el.value||!el.validity.valid){el.value=opts[k];return}
   compute({...opts,[k]:+el.value})
  };
  $('gjReset').onclick=()=>{page='act';opts=null;compute(defaults)};
  detail.oninput=e=>{if(e.target.id==='gjTime')seek(+e.target.value)};
  detail.onclick=right.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.ctrl){control=b.dataset.ctrl;show('link')}
   if(['gjA','gjB','gjShow'].includes(b.id)){guess=b.id==='gjA'?1:b.id==='gjB'?-1:0;experiment()}
   if(b.id==='gjAgain')move(1);
   if(b.id==='gjBranch')show('world');
   if(b.id==='gjFlip'){crossed=!crossed;show('link')}
   if(b.id==='gjAfter')show('next');
   if(b.id==='gjMute'){muted=!muted;show('next')}
   if(b.id==='gjOnly'){
    for(let i=1;i<=who.length;i++){
     const j=(who.selectedIndex+i)%who.length;
     if(only(report.rows[j])){choose(j);break}
    }
   }
   if(b.id==='gjStart')play(0);
   if(b.id==='gjJump')seek(1);
   if(b.id==='gjPrev')seek(frame-1);
   if(b.id==='gjNext')seek(frame+1);
   if(b.id==='gjPlay')timer?pause():play((frame+1)%branch.frames.length)
  };
  $('gjSave').onclick=()=>{
   const data=[['种子','每格材料','遮光强度','动作副本','延迟','回路','轮次','地块','A请求','B请求','A反馈','B反馈','A振动','B振动','收益更高','振动较强',
    'AA','AB','BA','BB','真实减交叉','清空经历差值','切断副本差值','原样回放转向','换反馈转向','切断后换反馈转向']];
   for(const r of report.rows)data.push([opts.seed,opts.stock,opts.haze,opts.copy,opts.delay,r.life.id,r.life.next.t,r.life.cell,
    ...r.actions.map(a=>a.join(' / ')),...r.feedback.map(a=>a.join(' / ')),...r.waves.map(v=>v.total),winner(r.actual),winner(r.normal.choice),
    ...r.normal.matrix.flat(),r.normal.gap,r.empty.gap,r.mute.gap,r.after?.twin,r.after?.normal.moved,r.after?.mute.moved]);
   downloadCSV('Genesis-Agency-'+opts.seed+'.csv',data)
  };
  compute(defaults);return {pause,dispose}
 }
})();
