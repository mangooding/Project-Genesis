(function(){
 'use strict';
 const H=GenesisHorizon,$=id=>document.getElementById('hzx'+id);
 const sea='#80edd3',ice='#d9ebff',sun='#ffd18a',iris='#c8acff',dim='#96b1ce',rose='#ffa8a3';
 const seq=n=>Array.from({length:n},(_,i)=>i);
 const id=i=>i<26?String.fromCharCode(65+i):'Q'+(i-25);
 const fmt=n=>n.toLocaleString('en-US'),amount=r=>r>16?'2^'+r:fmt(2**r);
 const list=v=>v.map(id).join('、')||'无';
 const pair=(i,j)=>id(i)+'、'+id(j);
 const b=(k,s,on=false,off=false)=>'<button data-act="'+k+'"'+(on?' aria-pressed="true"':'')+(off?' disabled':'')+'>'+s+'</button>';
 const p=s=>'<p>'+s+'</p>',em=s=>'<em>'+s+'</em>',title=s=>'<h3>'+s+'</h3>';
 const tools=s=>'<div class="hzxTools">'+s+'</div>';
 const stats=(...a)=>'<div class="hzxStats">'+a.map(([n,s])=>'<div><b>'+n+'</b>'+s+'</div>').join('')+'</div>';
 const menu=(key,name,ids,v,label=id)=>'<label>'+name+' <select id="hzx'+key+'">'+ids.map(i=>'<option value="'+i+'"'+(i===v?' selected':'')+'>'+label(i)+'</option>').join('')+'</select></label>';
 const table=(cols,body)=>'<table><thead><tr>'+cols.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+
  body.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const describe=(w,k)=>id(k)+(w.parts[k]?' = ⟨'+w.parts[k].map(id).join(', ')+'⟩':' · 素点');
 const cases=['一枚素点','没有素点','禁用接触','禁止自接触','两枚素点 · 禁止自接触'];
 function jobs(){
  return ()=>[{limit:6},{n:0},{contacts:false},{self:false},{n:2,self:false}].map(x=>GenesisHorizon.survey(x))
 }
 const word={expand:'打开新可能',shrink:'可能性消失',shortcut:'已有路径',redundant:'仍可绕行',cancel:'两次翻转抵消',fire:'激发已有结构'};
 const kind=e=>!e?'初始状态':e.nowDelta<0&&!e.delta?'操作暂时隐去':word[e.type];
 const color=e=>!e?ice:e.delta>0?sea:e.delta<0?rose:e.type==='shortcut'?sun:e.nowDelta<0?iris:dim;
 const svg=(h,body,cls='')=>'<svg class="'+cls+'" aria-hidden="true" viewBox="0 0 500 '+h+'">'+body+'</svg>';
 const circ=(x,y,r,c,d=1,fill='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+c+'" stroke-width="'+d+'" fill="'+fill+'"/>';
 const txt=(x,y,s,c=ice,sz=13,align='middle')=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+sz+'" text-anchor="'+align+'" dominant-baseline="central">'+s+'</text>';
 const line=(x,y,u,v,c,w=1,dash='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+dash+'"/>';
 // Stop painting below pixel scale. The model never truncates a structure.
 function draw(parts,k,x,y,r,tint,vertical=false){
  if(!parts[k])return circ(x,y,r*.75,tint+'3a',1,tint+'14')+circ(x,y,r*.46,tint,1.8,tint+'66')+
   circ(x-r*.12,y-r*.14,r*.14,'none',0,ice);
  let out=circ(x,y,r,tint,1.6,tint+'0f')+circ(x,y,r*.92,tint+'40');
  if(r<4)return out;
  for(let t=0;t<2;t++){
   const offset=(t?1:-1)*r*.44;
   out+=draw(parts,parts[k][t],x+(vertical?0:offset),y+(vertical?offset:0),r*.41,tint,!vertical)
  }
  return out
 }
 function scene(w,e){
  if(!e){
   if(!w.live.length)return svg(184,txt(250,91,'没有在场结构，也没有下一次接触',dim,16));
   return svg(184,w.live.map((k,i)=>{
    const x=250+(i-(w.live.length-1)/2)*140;
    return draw(w.parts,k,x,86,48,sea)+txt(x,155,describe(w,k))
   }).join(''))
  }
  const adding=e.kind==='contact',tint=adding&&!e.added?rose:sea;
  let s=txt(133,21,adding?'接触的两端':'翻转的两端',dim)+txt(387,21,adding?(e.added?'形成':'解开'):'激发',tint);
  for(const [x,k] of [[75,e.i],[192,e.j],[387,e.k]]){
   const col=x===387?tint:x===75?iris:sun;
   s+=circ(x,91,x===387?55:44,col+'2b')+draw(w.parts,k,x,91,x===387?48:38,col)+txt(x,163,id(k),col,16)
  }
  s+=txt(133,91,adding?'＋':'↕',dim,18)+txt(281,91,adding?'⟶':'⟵',ice,27);
  return svg(184,s)
 }
 function timeline(track,t){
  const max=Math.max(1,...track.map(f=>f.info.rank)),n=track.length-1;
  const x=i=>20+i*460/Math.max(1,n),y=k=>75-52*k/max;
  let out=txt(16,7,'独立翻转数',dim,11,'start')+txt(485,7,'全部可唤醒  /  当前在场',dim,11,'end');
  for(const v of [0,max])out+=line(20,y(v),480,y(v),'#3c5366',1,'3 4')+txt(10,y(v),v,dim,10);
  for(const [key,c] of [['rank',sea],['now',iris]]){
   const points=track.map((f,i)=>x(i)+','+y(f.info[key])).join(' ');
   out+='<polyline fill="none" stroke="'+c+'" stroke-width="2" stroke-dasharray="'+(key==='now'?'3 4':'')+'" points="'+points+'"/>'
  }
  out+=line(x(t),18,x(t),84,sun,1.2);
  track.forEach((f,i)=>{
   out+=circ(x(i),y(f.info.rank),i===t?5:3,i===t?sun:'#0d1f32',1.1,color(f.event));
   if(!i||i===n)out+=txt(x(i),91,i,dim,11)
  });
  return svg(102,out,'hzxChart')
 }
 function graph(w,info,i,j,plan){
  const n=w.parts.length;
  if(!n)return svg(300,txt(250,150,'空解',sea,20));
  const pos=w.parts.map((_,k)=>{
   const a=k*2*Math.PI/n-Math.PI/2+.24;
   return n===1?[250,149]:n===2?[140+k*220,149]:[250+Math.cos(a)*193,149+Math.sin(a)*121]
  });
  const size=n>24?10:n>15?13:17;
  let s='';
  for(const k of info.usable){
   const [a,b]=w.parts[k],[x,y]=pos[a],[u,v]=pos[b];
   const on=info.available.includes(k),hit=plan?.includes(k);
   s+=line(x,y,u,v,hit?sun:on?'#6abbb4':'#a98bda',hit?3:1.6,on?'':'6 4')
  }
  for(const [k,[x,y]] of pos.entries()){
   const selected=k===i||k===j,live=w.live.includes(k);
   const col=selected?sun:live?sea:dim;
   if(selected)s+=circ(x,y,size+4,col,1);
   s+=circ(x,y,size,col,1.4,live?'#123d40':'#0c1728')+txt(x,y,id(k),col,n>24?10:13)
  }
  return svg(300,s)
 }
 globalThis.installHorizonPanel=function({downloadCSV}){
  const root=document.getElementById('gxHorizonPanel');
  const pages={live:'生成现场',proof:'可能性检验',edit:'自由试验',survey:'全部历史'};
  const params=new URLSearchParams(location.search),limit=36;
  let page='live',seed=496,t=0,track=[],timer,custom=false,before=false,left=0,right=1,leg=0;
  let u=0,v=0,target=null,results,group=0,loading=false,error='';
  root.innerHTML='<div id="hzxHead"><div id="hzxPages">'+Object.entries(pages).map(([k,s])=>'<button data-page="'+k+'">'+s+'</button>').join('')+
   '</div><div id="hzxNav"></div></div><div id="hzxStatus" role="status"></div>'+
   '<div id="hzxGrid"><div id="hzxLeft"><div id="hzxFocus"></div><div id="hzxMap"></div><div id="hzxControls"></div><div id="hzxKey"></div></div>'+
   '<div id="hzxRight"></div></div><div id="hzxBase">'+b('reset','恢复示例')+b('birth','首次打开')+b('loss','消失')+b('wake','隐藏操作')+
   b('short','新捷径')+'<button id="hzxSave">导出记录</button></div>'+
   '<details id="hzxMethod"><summary>究竟创造了什么？为什么能断言旧操作永远做不到？</summary>'+
   p('零输入对照没有物质和接触。主试验只放一枚素点。没有预先列出所有结构、操作或世界。每次接触两项，按无序对子形成一个结，若已在场则解开。首次形成时才分配编号。同一项可以与自身接触。结构保留两个组成部分，哪怕它们后来不在场。')+
   p('每个在场的结都可被激发。它把两个组成部分的在场状态各翻转一次，重复的两端抵消。翻转可以让其他结重新出现或暂时消失。翻转后不需要消耗这个结。每步在有可选项的接触与激发两类间等概率抽取，再在类内等概率抽取。不按结果打分。默认种子 496 用于同时展示开启、失去、隐藏和捷径。')+
   p('“可达”指暂停新接触，从此刻起只靠任意多次激发能到达的在场组合，包含原状。把可激发的结画成连接两端的线。沿非重复的两端递归查找，得到所有能唤醒的结。要用隐藏的结，可以先激发上层结构，使用后按逆序恢复。内层碰不到外层，因此准备动作可以撤回。')+
   p('每条线恰好翻转同一连通块内两项，所以每块内的在场数奇偶不变。沿任意路径逐边翻转，路中各项翻两次而复原，只剩两个端点改变。由此每块有 m 项时能独立选择 m − 1 项，最后一项的在场状态由奇偶决定。全部组合数是 2 的独立翻转数次方。这个结论不限激发次数。')+
   p('本实验仍预设在场与缺席、配对、翻转、抽样以及计算规则。新的能力相对于接触前的内部操作而言。若把未来接触也算进外部规则，它仍是模型允许的结果。不能据此从绝对无中推出可能性。')+'</details>';
  const frame=(w,event=null)=>({w,event,info:H.inspect(w)});
  function setFrames(frames){
   track=frames.map(({w,event})=>frame(w,event));custom=false
  }
  function pause(){clearInterval(timer);timer=null;if($('Play'))$('Play').textContent='播放'}
  function locate(k){
   return track.findIndex(f=>k==='birth'?f.event?.delta>0:k==='loss'?f.event?.delta<0:
    k==='wake'?f.info.now<f.info.rank:f.event?.type==='shortcut')
  }
  function focus(at){
   t=Math.min(track.length-1,Math.max(0,at));leg=0;before=false;
   const {w,event:e,info}=track[t],hidden=info.usable.find(k=>!w.live.includes(k));
   const pair=e?.kind==='contact'&&e.i!==e.j?[e.i,e.j]:hidden!==undefined?w.parts[hidden]:e&&e.i!==e.j?[e.i,e.j]:[0,Math.min(1,w.parts.length-1)];
   [left,right]=pair;
   u=w.live[0];v=w.live[1]??u;target=info.available[0]??w.live.find(i=>w.parts[i])
  }
  function load(s,spot='birth'){
   pause();seed=s;setFrames(H.run({seed}));page='live';focus(Math.max(0,locate(spot)))
  }
  function top(label,value,nav='',info=''){
   $('Nav').innerHTML=nav;
   $('Status').innerHTML=info||'<span>'+(custom?'手动分支':'种子 '+seed)+'　·　第 '+t+' / '+(track.length-1)+' 步</span><span>暂停新接触，只靠激发计算可达组合，包含原状</span>';
   $('Focus').innerHTML='<b>'+label+'</b>'+em(value);$('Key').innerHTML='';
   $('Map').className='hzx-'+page
  }
  const cmp=(x,y)=>amount(x)+' → '+amount(y);
  function live(sliding=false){
   const {w,info,event:e}=track[t],old=track[Math.max(0,t-1)],n=track.length-1;
   const label=!e?'没有预置操作':e.kind==='fire'?'激发 '+id(e.k):(e.added?'形成 ':'解开 ')+describe(w,e.k);
   top(label,kind(e),'<label>种子 <input id="hzxSeed" type="number" min="0" max="999999" step="1" value="'+seed+'"></label>'+b('next','换个种子'));
   $('Map').innerHTML=scene(w,e)+timeline(track,t);
   if(sliding){
    $('Controls').firstElementChild.disabled=t===0;
    $('Controls').lastElementChild.disabled=t===n
   }else $('Controls').innerHTML=b('back','上一步',false,t===0)+'<button id="hzxPlay" data-act="play"'+(!n?' disabled':'')+'>'+(timer?'暂停':'播放')+'</button>'+
    '<input id="hzxRange" type="range" min="0" max="'+n+'" value="'+t+'" aria-label="第几步">'+b('forward','下一步',false,t===n);
   $('Key').innerHTML='点曲线或拖动滑块。'+em('实线')+' 包含可唤醒的操作，紫色虚线只用当前在场的结计算。字母在结构首次形成时分配。';
   let message,verdict;
   if(!e){
    message=w.live.length?'素点本身没有可激发的内部结构。接触还没有开始。':'没有任何结构，就没有能拿来接触的材料。这个起点会一直停在这里。'
   }else if(e.type==='cancel'){
    message=id(e.k)+' 的两端都是 '+id(e.i)+'。激发它会把同一项翻转两次，结果回到原样。'+(e.added?'它可以作为新材料继续参与接触。':'')
   }else if(e.kind==='fire'){
    message='翻转 '+pair(e.i,e.j)+' 的在场状态。'+(info.now<info.rank?'有些操作暂时不在场，仍可通过别的结唤醒。':'这次变化本来就在可达范围里。')
   }else if(e.delta>0){
    message='此前无论怎样激发，都不能只翻转 '+pair(e.i,e.j)+'。现在激发 '+id(e.k)+' 一次就能做到。';
    verdict='多出 '+fmt(2**info.rank-2**old.info.rank)+' 种可达组合。'
   }else if(e.delta<0){
    message='失去了单独翻转 '+pair(e.i,e.j)+' 的能力。即使允许把隐藏的结全部唤醒，也无法补回这条路径。'
   }else{
    const plan=H.plan(e.added?old.w:w,e.i,e.j);
    message='只翻转 '+pair(e.i,e.j)+'，'+(e.added?'原来':'现在')+'可依次激发 '+plan.map(id).join(' → ')+'。'+(e.added?'新结给了另一种做法。':'少了一种做法。')+'可达组合数没有改变。'
   }
   $('Right').innerHTML=title('从这一刻起，还能发生什么？')+
    stats([w.live.length,'在场结构'],[info.available.length,'在场有效操作'],[amount(info.rank),'可达组合'])+
    '<div class="hzxDelta">'+cmp(old.info.rank,info.rank)+' <small>种可达组合</small></div>'+
    p(message+(verdict?em(verdict):''))+
    tools(b('compare','核验前后',true,!t)+b('edit','从这里分叉'))+
    title('这一刻的结构')+p('在场　'+list(w.live))+p('可唤醒的隐藏操作　'+em(list(info.usable.filter(k=>!w.live.includes(k)))))+
    p('素点不能激发。结会翻转它的两个组成部分。两端相同则抵消。')
  }
  function proof(){
   const at=before&&t?t-1:t,{w,info}=track[at],ids=seq(w.parts.length);
   if(!ids.includes(left)||!ids.includes(right)){left=0;right=ids.at(-1)??0}
   const plan=ids.length?H.plan(w,left,right):null;
   leg=Math.min(leg,plan?.length||0);
   let temp=w;
   for(const k of (plan||[]).slice(0,leg))temp=H.fire(temp,k);
   const view=H.inspect(temp);
   top('第 '+at+' 步 · 暂停接触',!ids.length?'没有材料':!plan?'不可达':plan.length?'可以实现':'两次抵消',
    b('before','前一步',before,!t)+b('after','当前步',!before));
   $('Map').innerHTML=graph(temp,view,left,right,plan);
   $('Controls').innerHTML=ids.length?menu('L','只翻转',ids,left)+menu('R','和',ids,right):'';
   $('Key').textContent='圆点是曾出现的结构。绿色底表示在场。实线为在场的有效操作，虚线表示需要先唤醒。金色标出选择的两端和方案用到的边。';
   const same=ids.filter(k=>info.root[k]===info.root[left]);
   let why;
   if(!ids.length)why=p('没有端点可以选择。');
   else if(!plan)why=title('无限次激发也到不了')+p(id(left)+' 所在的一组只有 '+em(list(same))+'。任何操作要么不碰这组，要么同时翻转组内两项。')+
    p('单独翻转 '+pair(left,right)+' 会让这组的在场数改变奇偶性，因此做不到。');
   else if(!plan.length)why=p('同一项翻转两次等于不动。原状已经满足这个要求。');
   else why=title('逐次激发验证')+'<div class="hzxRoute">'+plan.map((k,i)=>b('leg-'+(i+1),id(k),leg===i+1)).join(' → ')+'</div>'+
    p(leg?'已激发 '+leg+' / '+plan.length+' 次。刚才用 '+describe(w,plan[leg-1])+'。':'找到一条 '+plan.length+' 步路径。可以逐步执行。')+
    tools(b('leg-0','还原',false,!leg)+b('leg-'+(leg+1),'激发一步',false,leg===plan.length)+b('end','验到终点',true,leg===plan.length))+
    p(leg?'相对起点，改变了 '+em(list(ids.filter(k=>w.live.includes(k)!==temp.live.includes(k))))+'。'+(leg===plan.length?'其余结构全部复原。':''):'尚未激发，所有结构仍在原来的状态。');
   $('Right').innerHTML=title('只改变两端，其他一切还原')+
    stats([view.now,'当前独立翻转'],[view.rank,'含隐藏操作'],[amount(view.rank),'可达组合'])+why+
    p('当前在场　'+list(temp.live))
  }
  function edit(){
   const {w,info}=track[t],fires=w.live.filter(k=>w.parts[k]);
   const capped=t>=limit,withPair=w.live.length>0;
   const preview=withPair?H.step(w,{kind:'contact',i:u,j:v}):null;
   top('自己决定下一次接触',capped?'已达显示上限':'第 '+t+' 步',b('blank','无输入')+b('one','一枚素点')+b('two','两枚素点'));
   const display=w.parts.map((_,i)=>[describe(w,i),w.live.includes(i)?em('在场'):'缺席',
    !w.parts[i]?'素点':w.parts[i][0]===w.parts[i][1]?'抵消':info.available.includes(i)?'可激发':info.usable.includes(i)?'可唤醒':'不可用']);
   $('Map').innerHTML=display.length?'<div class="hzxScroll">'+table(['结构','在场性','作用'],display)+'</div>':'<div>没有材料，也没有操作。</div>';
   $('Controls').innerHTML=tools(b('undo','退回一步',false,!t)+b('redo','前进一步',false,t===track.length-1)+b('live','看这一条历史'));
   $('Key').textContent='从中途操作会改走新分支。「恢复示例」可回到最初的种子。手动分支显示到第 '+limit+' 步。';
   $('Right').innerHTML=title('接触 · 形成或解开结构')+
    (preview?tools(menu('U','取',w.live,u)+menu('V','和',w.live,v)+b('join','接触',true,capped))+
     p('将'+(preview.event.added?'形成 ':'解开 ')+describe(preview.w,preview.event.k)+'。可达组合数 '+em(cmp(info.rank,H.inspect(preview.w).rank))+'。'):
     p('空起点没有任何下一步。选择上方的素点按钮可另开一次试验。'))+
    title('激发 · 使用内部能力')+
    (fires.length?tools(menu('Fire','结',fires,target,k=>describe(w,k))+b('fire','激发',false,capped))+
     p('将翻转 '+pair(...w.parts[target])+'。两端相同则抵消。'):
     p('还没有可激发的结。'))+
    stats([info.now,'在场独立翻转'],[info.rank,'含隐藏操作'],[amount(info.rank),'可达组合'])+
    tools(b('proof','检验指定变化',false,!withPair))
  }
  const calc=genesisCalculator(data=>{results=data;loading=false;if(page==='survey')show()},msg=>{
   error=msg;loading=false;if(page==='survey')show()
  },jobs);
  function survey(){
   top('逐条展开历史','不抽样',menu('Group','条件',seq(cases.length),group,i=>cases[i]),'每次都尝试全部合法接触和激发　·　计历史条数，不按结局去重');
   $('Controls').innerHTML=tools(b('case-0','允许自接触',group===0)+b('case-3','禁止自接触',group===3)+b('case-1','空起点',group===1));
   if(!results){
    $('Map').textContent=error||'正在穷举每一种走法…';
    $('Right').innerHTML=error?b('retry','重新计算'):'';
    if(!loading&&!error){loading=true;calc.send({kind:'run'})}
    return
   }
   const rows=results[group],last=rows.at(-1),first=rows.find(r=>r.first);
   $('Map').innerHTML='<div class="hzxScroll">'+table(['步','全部历史','有选择','首次有','有隐藏'],rows.map(s=>[s.t,fmt(s.histories),em(fmt(s.open)),fmt(s.first),fmt(s.latent)]))+'</div>';
   $('Key').textContent='“有选择”指停止接触后，至少有两种可达组合。“有隐藏”指唤醒后比仅用当前在场操作能做到更多。卡住的历史没有下一步。';
   $('Right').innerHTML=title(cases[group])+
    stats([first?first.t:'无','最早出现选择'],[fmt(last.histories),'第 '+last.t+' 步历史'],[amount(last.peak),'该步最多组合'])+
    p(first?'第 '+first.t+' 步的 '+fmt(first.histories)+' 条历史里，'+em(fmt(first.first)+' 条')+' 第一次出现了能改变在场组合的操作。':
     '这组条件没有任何合法的第一步。搜索停在原状，后续历史数为零。')+
    p('主试验到第 6 步共 '+fmt(results[0].at(-1).histories)+' 条历史。其他条件对照到第 5 步。相同终点可能有多条来路，条数不代表抽样概率。')+
    p('新结出现由接触规则允许。内部能做的事会改变，但这仍然依赖外部的配对和翻转规则。')
  }
  function show(){
   $('Controls').innerHTML='';
   for(const el of $('Pages').children)el.setAttribute('aria-pressed',el.dataset.page===page);
   for(const k of ['birth','loss','wake','short'])$('Base').querySelector('[data-act="'+k+'"]').disabled=locate(k)<0;
   ({live,proof,edit,survey})[page]();
   $('Save').disabled=page==='survey'&&!results
  }
  function go(at){
   focus(at);show()
  }
  function advance(move){
   if(t>=limit)return;
   const next=H.step(track[t].w,move);
   track=track.slice(0,t+1);track.push(frame(next.w,next.event));custom=true;
   go(t+1)
  }
  function play(){
   if(timer){pause();return}
   if(t===track.length-1)focus(0);
   timer=setInterval(()=>{
    focus(t+1);if(t===track.length-1)pause();show()
   },1000);show()
  }
  root.onclick=e=>{
   const el=e.target.closest('button');
   if(!el||el.disabled)return;
   const action=el.dataset.act;
   if(action==='play'){play();return}
   pause();
   if(el.dataset.page){page=el.dataset.page;show();return}
   if(!action)return;
   const [op,num]=action.split('-');
   if(op==='reset'||op==='next')load(op==='reset'?496:(seed+1)%1000000);
   if(op==='live'||op==='proof'||op==='edit')page=op;
   if(op==='back'||op==='undo')focus(t-1);
   if(op==='forward'||op==='redo')focus(t+1);
   if(op==='compare'){page='proof';before=!!track[t].event?.added;leg=0}
   if(op==='before'||op==='after'){before=op==='before';leg=0}
   if(op==='leg')leg=+num;
   if(op==='end')leg=Infinity;
   if(['birth','wake','loss','short'].includes(op)){focus(locate(op));page=op==='wake'?'proof':'live'}
   if(['blank','one','two'].includes(op)){
    custom=true;track=[frame(H.initial(['blank','one','two'].indexOf(op)))];focus(0)
   }
   if(op==='join')return advance({kind:'contact',i:u,j:v});
   if(op==='fire')return advance({kind:'fire',k:target});
   if(op==='case')group=+num;
   if(op==='retry')error='';
   show()
  };
  root.onchange=e=>{
   const k=e.target.id.slice(3),value=+e.target.value;
   if(k==='Range')return;
   pause();
   if(k==='Seed'){
    if(!e.target.value||!e.target.validity.valid){e.target.value=seed;return}
    load(value)
   }
   if(k==='L')left=value;
   if(k==='R')right=value;
   if(k==='U')u=value;
   if(k==='V')v=value;
   if(k==='Fire')target=value;
   if(k==='Group')group=value;
   leg=0;show();$(k)?.focus()
  };
  root.oninput=e=>{
   if(e.target.id!=='hzxRange')return;
   pause();focus(+e.target.value);
   live(true)
  };
  $('Map').onclick=e=>{
   const chart=e.target.closest('.hzxChart');if(!chart)return;
   pause();const rect=chart.getBoundingClientRect();
   go(Math.round(((e.clientX-rect.left)*500/rect.width-20)/460*(track.length-1)))
  };
  $('Save').onclick=()=>{
   let rows;
   if(page==='survey')rows=[['条件','步','历史数','有选择','首次有选择','有隐藏','最大独立翻转数','停止'],
    ...results.flatMap((data,i)=>data.map(v=>[cases[i],v.t,v.histories,v.open,v.first,v.latent,v.peak,v.stalled]))];
   else if(page==='proof'){
    const at=before&&t?t-1:t,{w}=track[at],ids=seq(w.parts.length);
    rows=[['步','在场','第一项','第二项','可达','依次激发'],...ids.flatMap(i=>ids.slice(i+1).map(j=>{
     const route=H.plan(w,i,j);
     return [at,list(w.live),id(i),id(j),+!!route,route?list(route):'无']
    }))]
   }else rows=[['来源','步','动作','结构','类别','在场','在场独立翻转数','独立翻转总数','可达组合','可唤醒的操作'],
    ...track.map(({w,event:e,info},k)=>[custom?'手动':seed,k,!e?'初始':e.kind==='fire'?'激发':e.added?'形成':'解开',
     e?describe(w,e.k):'',kind(e),list(w.live),info.now,info.rank,2**info.rank,list(info.usable.filter(x=>!w.live.includes(x)))])];
   downloadCSV('Genesis-Horizon-'+page+'.csv',rows)
  };
  const entry=params.get('horizon');
  load(496,['wake','loss','short'].includes(entry)?entry:'birth');
  if(entry==='wake')page='proof';
  if(entry==='survey')page='survey';
  show();
  return {pause,dispose(){pause();calc.stop()}}
 }
})();
