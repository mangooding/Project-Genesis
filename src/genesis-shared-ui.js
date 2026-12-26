(function(){
 'use strict';
 const S=GenesisShared,$=id=>document.getElementById('shx'+id);
 const sea='#81efd4',ice='#e1eeff',sun='#ffcd88',iris='#cab4ff',dim='#9eb4cf';
 const id=i=>'ABCDEFGH'[i],seq=n=>Array.from({length:n},(_,i)=>i),digits=['○','●'];
 const pair=v=>digits[v>>1]+' '+digits[v&1],values=m=>[0,1,2,3].filter(v=>m>>v&1);
 const count=m=>values(m).length,fmt=n=>n.toLocaleString('en-US');
 const pick=(k,s,on=false,disabled=false)=>'<button data-act="'+k+'"'+(on?' aria-pressed="true"':'')+(disabled?' disabled':'')+'>'+s+'</button>';
 const p=s=>'<p>'+s+'</p>',em=s=>'<em>'+s+'</em>',title=s=>'<h3>'+s+'</h3>',tools=s=>'<div class="shxTools">'+s+'</div>';
 const stats=(...a)=>'<div class="shxStats">'+a.map(([n,s])=>'<div><b>'+n+'</b>'+s+'</div>').join('')+'</div>';
 const menu=(k,label,options,v)=>'<label>'+label+' <select id="shx'+k+'">'+options.map(([i,s])=>'<option value="'+i+'"'+(i===v?' selected':'')+'>'+s+'</option>').join('')+'</select></label>';
 const table=(cols,rows)=>'<table><thead><tr>'+cols.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const txt=(x,y,s,c=ice,z=15)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" font-size="'+z+'" fill="'+c+'">'+s+'</text>';
 const dot=(x,y,r,c,d=1,fill='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+c+'" stroke-width="'+d+'" fill="'+fill+'"/>';
 const box=(x,y,w,h,c,r=5)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+r+'"/>';
 const sky=seq(165).map(i=>dot(i*137.71%510,i*i*31.273%284,i%6?.57:1,'none',0,'#c4d8fd55')).join('');
 function svg(s){return '<svg aria-hidden="true" viewBox="0 0 510 284">'+sky+s+'</svg>'}
 function lens(x,y,r,c){
  return dot(x,y,r+8,c+'16')+dot(x,y,r,c+'66',1,c+'08')+dot(x,y,r-10,c+'21')+
   seq(48).map(i=>{
    const a=i*Math.PI/24;
    return dot(x+r*Math.cos(a),y+r*Math.sin(a),i%6?.95:2,'none',0,c+'90')
   }).join('')
 }
 function reading(x,y,b,c){
  return dot(x,y,21,c+'30',1,'#0b1c2b')+dot(x,y,16,c,1,c+'1c')+dot(x,y,7,c,2,b?c:'none')
 }
 // One private table at a time. Left and right are the local observer's
 // symbols even when a neighbor uses the opposite dictionary.
 function sight(q,me,left,right){
  let g=lens(255,142,115,sea)+lens(21,142,157,iris)+lens(489,142,157,iris);
  g+=txt(46,132,left,iris,22)+txt(464,132,right,iris,22)+txt(46,162,'邻居',dim)+txt(464,162,'邻居',dim);
  g+=txt(255,55,me+' 的视野',ice,17)+txt(148,56,'左',dim)+txt(362,56,'右',dim);
  const rows=[96,188],ports=S.ports(q.supported),possible=S.ports(q.mask);
  for(const v of values(q.mask)){
   const y=rows[v>>1],end=rows[v&1],wins=q.by[v][0]>0;
   const c=wins?sea:q.local>>v&1?sun:'#68819c';
   const d='M148 '+y+' C 238 '+y+' 272 '+end+' 362 '+end;
   if(wins)g+='<path d="'+d+'" stroke="'+sea+'16" stroke-width="12" fill="none"/>';
   g+='<path d="'+d+'" stroke="'+c+'" stroke-width="'+(wins?3:2)+'" fill="none" '+(wins?'':'stroke-dasharray="6 5"')+'/>';
  }
  for(const b of [0,1])for(const side of ['left','right']){
   const c=ports[side]>>b&1?sea:possible[side]>>b&1?sun:'#486079';
   g+=reading(side==='left'?148:362,rows[b],b,c)
  }
  return svg(g+txt(255,232,q.hist[0]?'共同读法 '+count(q.supported)+' 种':'无法共同成立',q.hist[0]?sea:sun,16))
 }
 function relay(q,who,step){
  const packet=q.trace[step],x=j=>45+j*(420/q.n),last=step===q.n-1;
  let g=txt(255,25,who(step)+'  →  '+who(step+1)+(last?'   回到我这里':'   送出计数'),sea,18);
  g+=box(45,64,420,2,'#33465f')+box(45,64,x(step+1)-45,2,sea);
  for(const j of seq(q.n+1)){
   const c=j===step+1?sea:j<=step?ice:dim;
   g+=dot(x(j),65,16,c,1.3,'#0c1c30')+txt(x(j),65,who(j),c)
  }
  g+=txt(118,118,'我试发',iris)+txt(258,118,'收到 ○',dim)+txt(380,118,'收到 ●',dim);
  for(const a of [0,1]){
   g+=reading(118,159+a*57,a,iris);
   for(const b of [0,1]){
    const n=packet[a*2+b],x=258+b*122,y=159+a*57;
    g+=box(x-54,y-23,108,46,n?'#17413f':'#152235',8)+txt(x,y,n,n?sea:dim,21)
   }
  }
  return svg(g+txt(255,263,'只显示沿途零冲突的计数',dim,14))
 }
 function prediction(forecast,own){
  let g=txt(255,28,'只用其他人的记录推断我的两端',ice,17);
  forecast.forEach((n,v)=>{
   const x=145+220*(v&1),y=93+109*(v>>1),c=n?sea:dim;
   g+=box(x-103,y-47,206,95,n?'#103137':'#111f30',10);
   g+=reading(x-58,y-12,v>>1,c)+reading(x-5,y-12,v&1,c)+txt(x+58,y-12,n+' 种',c,17);
   const ok=own&&own.mask>>v&1;
   g+=txt(x,y+24,own?(ok?'我允许':'我排除'):(n?'可能读到':'无法推出这组读数'),own?(ok?sea:sun):c,14)
  });
  return svg(g+txt(255,267,'左端在前，右端在后',dim,14))
 }
 function histogram(q){
  let g=txt(255,25,'全部组合中的冲突分布',ice,17);
  const w=434/q.hist.length,max=Math.max(...q.hist);
  for(const j of seq(q.hist.length)){
   const x=38+j*w+w/2,y=217-138*q.hist[j]/max,c=j===0?sea:j===q.min?sun:iris;
   g+=box(x-w*.31,y,w*.62,Math.max(2,218-y),c+'ad')+txt(x,y-17,fmt(q.hist[j]),c,q.n>6?12:15)+txt(x,237,j,dim)
  }
  return svg(g+box(36,218,438,1,'#91abc3')+txt(255,264,'不相符的交界数',ice))
 }
 function census(data){
  let g=txt(255,27,'每一张非空记录表都试一次',ice,17);
  data.forEach((r,i)=>{
   const y=72+i*104;
   g+=txt(78,y,r.n+' 人环',ice,16)+txt(376,y,fmt(r.total)+' 组输入',dim);
   let x=53;
   for(const [v,c] of [[r.one,sea],[r.many,iris],[r.zero,sun]]){
    const w=404*v/r.total;
    g+=box(x,y+20,w-2,42,c+'df',4)+txt(x+w/2,y+40,(100*v/r.total).toFixed(1)+'%','#081327',16);
    x+=w
   }
  });
  return svg(g+txt(112,263,'唯一',sea)+txt(255,263,'多解',iris)+txt(398,263,'无解',sun))
 }
 function jobs(){return ()=>[3,4].map(n=>GenesisShared.survey(n))}
 globalThis.installSharedPanel=function({downloadCSV}){
  const root=document.getElementById('gxSharedPanel');
  const pages={local:'局部视野',blind:'盲测',talk:'传一圈',cost:'矛盾检验',census:'小环穷举'};
  const cases={partial:['共同片段',[6,7,14]],one:['唯一世界',[9,9,7]],many:['两种世界',[9,9,9]],conflict:['无法拼合',[9,9,6]]};
  const entry=new URLSearchParams(location.search).get('shared');
  let page=Object.hasOwn(pages,entry)?entry:'local',selected,net,home=0,q,step=0,timer,data,note='',size=3,forecast;
  root.innerHTML='<div id="shxHead"><div id="shxPages">'+Object.entries(pages).map(([k,s])=>'<button data-page="'+k+'">'+s+'</button>').join('')+
   '</div><div id="shxNav"></div></div><div id="shxStatus" role="status"></div>'+
   '<div id="shxGrid"><div id="shxLeft"><div id="shxFocus"></div><div id="shxMap"></div><div id="shxControls"></div><div id="shxKey"></div></div>'+
   '<div id="shxRight"></div></div><div id="shxBase"></div>'+
   '<details id="shxMethod"><summary>拿掉了什么？还保留了哪些假设？</summary>'+
   p('没有预先生成的世界、正确答案、公共坐标或裁判。每人有左、右两处体验，各用自己的 ○ 或 ● 记录。按左、右顺序，○ ● 和 ● ○ 是两种不同的读法。勾选的读法都是自己允许的可能，实际拼合时每人只取一种。')+
   p('假定 3 至 8 人连成环，各自的右端与下一人的左端重叠，两边按约定同译或反译。按约定全部吻合的一组选择算一个共同世界。固定记录和翻译后，所有解都保留的本地读数称为共同事实。零解时不推断任何共同事实。')+
   p('先只交换各端能取哪些值，反复删除任一端找不到邻居支持的读法。再用原记录传一圈，保留两端的关联。消息按试发符号、下一位应读的符号和已冲突的交界数分类累加。查询者只拿回计数，再与自己的两端核对。')+
   p('字母、左右、传递步骤和图形位置方便查阅。模型仍假定局部记录、重叠关系、翻译及经典计数规则。计数可能透露他人的信息。这里检验共同描述的存在性和唯一性，无法证明体验之外有独立实体。')+'</details>';
  const who=j=>id((home+j+net.n)%net.n);
  function sample(key){
   selected=key;home=0;step=0;note='';
   if(key==='random'){
    net=S.ring(seq(size).map(()=>1+Math.floor(15*Math.random())),seq(size).map(()=>Math.floor(Math.random()*2)))
   }else{
    net=S.ring(key==='blind'?[9,9,3,5,9]:cases[key][1]);size=net.n
   }
   q=null
  }
  function pause(){
   clearInterval(timer);timer=null;
   const b=root.querySelector('[data-act="play"]');
   if(b)b.textContent=step===net.n-1?'再传一圈':'自动传递'
  }
  function fact(){
   if(!q.hist[0])return q.local?'两端分别都能对上。可任取一种，绕回来都与我冲突。':'只交换邻居可接受的符号，就能发现矛盾。';
   const fixed=S.ports(q.supported),list=[];
   if(fixed.left!==3)list.push('左端为 '+digits[fixed.left-1]);
   if(fixed.right!==3)list.push('右端为 '+digits[fixed.right-1]);
   if(list.length)return (q.hist[0]===1?'唯一的拼法要求我':'每一种拼法都要求我')+list.join('，')+'。'+
    (q.hist[0]>1?(list.length===2?'分歧留在我的视野之外。':'另一端仍有两种可能。'):'');
   if(q.supported===9)return '两端一定相同。至于同为 ○ 还是同为 ●，没有证据能选定。';
   if(q.supported===6)return '两端一定相反。至于哪一端是 ●，没有证据能选定。';
   return '我的左右两端都没有唯一读数。保留下来的组合有 '+count(q.supported)+' 种。'
  }
  function local(){
   $('Focus').innerHTML='<span>只看 '+who(0)+' 的左右两端</span><span>右端传给 '+who(1)+' · '+(q.flip?'反译':'同译')+'</span>';
   $('Map').innerHTML=sight(q,who(0),who(-1),who(1));
   $('Controls').innerHTML='<div class="shxTools">'+pick('prev','← 去 '+who(-1))+pick('rename','互换我的符号')+pick('flip','切换右侧翻译')+pick('next','去 '+who(1)+' →')+'</div>';
   $('Key').innerHTML=em('实线')+' 能拼合整圈，<span class="shxWarn">橙色虚线</span> 只通过了相邻核对，灰线在相邻核对时就被排除。';
   const list=values(q.mask);
   $('Right').innerHTML=title('我允许哪些体验同时出现？')+
    '<div id="shxEdit">'+seq(4).map(v=>'<label><input type="checkbox" value="'+v+'" '+(q.mask>>v&1?'checked ':'')+
     (q.mask===1<<v?'disabled ':'')+'aria-label="左'+digits[v>>1]+'右'+digits[v&1]+'"> '+pair(v)+'</label>').join('')+'</div>'+
    p('每项先左后右，至少保留一种。改变勾选，只改 '+who(0)+' 的记录。')+
    stats([list.length,'我的读法'],[count(q.local),'相邻核对后'],[fmt(q.hist[0]),'共同世界'])+
    table(['我的读法','相邻核对','整圈吻合'],list.map(v=>[pair(v),q.local>>v&1?'保留':'排除',q.by[v][0]?em(q.by[v][0]+' 种'):'0 种']))+
    '<div class="shxVoice">'+fact()+'</div>'
  }
  function blind(){
   const total=forecast.reduce((a,b)=>a+b,0),n=forecast.filter(Boolean).length;
   const only=forecast.findIndex(Boolean);
   $('Focus').innerHTML='<span>缺席的观察者 · '+who(0)+'</span><span>其余 '+(net.n-1)+' 人提供证据</span>';
   $('Map').innerHTML=prediction(forecast,q);
   $('Controls').innerHTML=tools(pick('reveal',q?'重新遮住':'揭开 '+who(0)+' 的记录')+pick('next','换下一人盲测 →'));
   $('Key').innerHTML='每格数字表示其他人的记录有几种接法，能在两端留下这对符号。遮住整张表时仍保留两侧的翻译约定。';
   $('Right').innerHTML=title('不听我的证词，别人能预见什么？')+
    stats([total,'其余人的接法'],[n,'预测的读法'],[q?q.hist[0]:'？','核对后世界数'])+
    p(n===1?'其余人只允许我读到 '+em(pair(only))+'。'+(total>1?'他们之间仍有分歧，却对我的两端给出相同的预测。':''):
     n?'其余人允许我读到 '+n+' 种组合，无法单凭他们的记录唯一确定我会看到什么。':'即使拿走我的记录，其他人也无法彼此相容。')+
    (q?table(['来自其他人','我的记录','共同读法'],values(q.mask).map(v=>[forecast[v]+' 种',pair(v),q.by[v][0]+' 种']))+
     '<div class="shxVoice">'+(!q.hist[0]&&n?'我的记录排除了全部预测。没有人被自动判错。':fact())+'</div>':
     '<div class="shxVoice">先把预测写下，再揭开我的记录。即使记录与预测冲突，也保留双方的原始证据。</div>')+
    tools(pick('blind','重做五人盲测'))
  }
  function talk(){
   const last=step===q.n-1;
   $('Focus').innerHTML='<span>从 '+who(0)+' 的右端试发 ○ 和 ●</span><span>第 '+(step+1)+' / '+q.n+' 段</span>';
   $('Map').innerHTML=relay(q,who,step);
   $('Controls').innerHTML=tools(pick('back','上一段',false,!step)+pick('play',timer?'暂停':last?'再传一圈':'自动传递')+pick('forward','下一段',false,last));
   $('Key').innerHTML='每一行是一种试发符号。每一列是 '+who(step+1)+' 左端应读到的符号。数字表示一路相符的接法数。';
   $('Right').innerHTML=title(last?'带着计数回到 '+who(0):who(step)+' 只交出计数')+
    p(step?'把收到的符号与本地左端比较，再按本地右端和翻译约定分类，接法相同的计数相加。':'先分别探问两种右端符号，按约定翻译给邻居。自己的左右组合留到最后核对。')+
    (last?table(['我的左、右','右端试发','左端须收','可接回'],values(q.mask).map(v=>[pair(v),digits[v&1],digits[v>>1],em(q.by[v][0])]))+
     p('逐行相加，共有 '+em(q.hist[0])+' 种整圈读法。换一个人发问，完整接法的总数不变。')+
     '<div class="shxVoice">'+fact()+'</div>':
     p('这里展示逐段传递的消息。接收者只处理自己的记录和收到的数字。沿途即使能一路对上，回到我这里也未必闭合。')+
     tools(pick('last','直接看回信')))
  }
  function cost(){
   const min=q.min,a=q.hist[min],b=q.incoming[min],seam=who(-1)+' → '+who(0);
   $('Focus').innerHTML='<span>检查 '+seam+'</span><span>原始组合 '+fmt(q.hist.reduce((x,y)=>x+y))+' 种</span>';
   $('Map').innerHTML=histogram(q);
   $('Controls').innerHTML=tools(pick('prev','← 上一处')+pick('next','下一处 →'));
   $('Key').innerHTML='每人从自己的原始记录中选一种。横轴数有几处交界对不上，柱高数这样的组合有多少种。';
   $('Right').innerHTML=title(min?q.local?'相邻都能接受，整圈仍冲突':'相邻核对已经暴露矛盾':'至少有一种共同读法')+
    stats([min,'最少冲突处'],[fmt(a),'达到最少的组合'],[fmt(b),'其中此处冲突'])+
    p(min?'在冲突最少的 '+a+' 种组合中，'+seam+' 有 '+b+' 种对不上。'+(b===a?'此处在这些组合中都冲突。':'不能单凭这些记录把矛盾归给这一处。'):'共同读法都满足此处的约定。下方可以试着放宽它。')+
    title('如果暂不核对 '+seam+' 呢？')+
    table(['条件','相符的组合'],[['保留每处核对',q.hist[0]],['只放开此处',em(q.hist[0]+q.incoming[1])]])+
    p('新增的 '+q.incoming[1]+' 种只在此处冲突。这是假设检验，原记录和翻译都保留。')
  }
  function overview(){
   $('Focus').innerHTML='<span>穷举同译记录 · 按座次区分</span>';
   $('Controls').innerHTML='';
   $('Key').innerHTML='每人有 15 张非空记录表可选。座次和符号固定，翻译全为同译。统计的是输入的种数，每组输入只记一次。';
   if(!data){
    $('Map').textContent='正在核对三人和四人的全部记录…';$('Right').innerHTML='';return
   }
   $('Map').innerHTML=census(data);
   $('Right').innerHTML=title('有多少组体验能拼在一起？')+
    table(['结果','三人环','四人环'],[['输入','total'],['唯一世界','one'],['多个世界','many'],['无法拼合','zero'],['无解中相邻核对通过','hidden']].map(([s,k])=>[s,...data.map(r=>fmt(r[k]))]))+
    p('最隐蔽的矛盾在最后一行。即使反复核对相邻读数，直到没有哪一项还能被排除，也发现不了它。')+
    tools(pick('hidden','亲自检查一个反例'))+
    p('这里只穷举指定规模和约定的记录表。各类所占比例取决于取样范围，不能当作真实宇宙的概率。')
  }
  function show(){
   const survey=page==='census',sealed=page==='blind'&&!q;
   if(!survey&&!sealed&&!q)q=net.ask(home);
   for(const b of $('Pages').children)b.setAttribute('aria-pressed',b.dataset.page===page);
   $('Nav').innerHTML=survey?'':menu('User','视角',seq(net.n).map(i=>[i,id(i)]),home)+
    menu('Size','抽取',seq(6).map(i=>[i+3,(i+3)+' 人']),size)+pick('random','随机记录');
   const hint=selected==='random'?'各自独立抽取记录和翻译，保留第一次结果。':
    selected==='blind'?'五人环 · 尝试分别遮住 A 和 C 的记录。':
    selected==='partial'?'试着换到 B，看看哪些读数仍有分歧。':
    selected?'后三个示例仅 C 的记录不同，A 和 B 都只接受两端相同。':'';
   $('Status').innerHTML=survey?'这份统计独立于你正在编辑的记录。':sealed?'<span>'+who(0)+' 的原记录已遮住</span><span>两种符号分别试发，独立计算回信。</span>':
    '<span>'+q.n+' 人环 · '+(q.hist[0]?em(q.hist[0]===1?'唯一世界':q.hist[0]+' 个共同世界'):'<span class="shxWarn">无法拼合</span>')+'</span><span>'+(note||hint)+'</span>';
   $('Base').innerHTML='示例 '+Object.entries(cases).map(([k,[label]])=>pick(k,label,k===selected&&!survey)).join('')+
    '<button id="shxSave"'+(survey&&!data?' disabled':'')+'>'+(survey?'导出统计':sealed?'导出预测':'导出本地记录')+'</button>';
   ({local,blind,talk,cost,census:overview})[page]()
  }
  function refresh(){
   step=0;q=null;
   if(page==='blind')forecast=net.blind(home);
   show()
  }
  function jump(to){
   pause();page=to;note='';refresh()
  }
  function send(){
   if(step===q.n-1)step=0;
   timer=setInterval(()=>{
    step++;
    if(step>=q.n-1)pause();
    talk()
   },1150);
   talk()
  }
  root.onclick=e=>{
   const b=e.target.closest('button');
   if(!b||b.disabled)return;
   const k=b.dataset.act;
   if(b.dataset.page){jump(b.dataset.page);return}
   if(b.id==='shxSave'){
    if(page==='blind'&&!q){
     downloadCSV('Genesis-Shared-Prediction-'+who(0)+'.csv',[['遮住的视角','人数','预测读法','其他人的接法数'],
      ...forecast.map((x,v)=>[who(0),net.n,pair(v),x])])
    }else if(page==='census'){
     downloadCSV('Genesis-Shared-Survey.csv',[['人数','输入总数','无解','唯一','多解','无解但相邻核对通过'],
      ...data.map(r=>[r.n,r.total,r.zero,r.one,r.many,r.hidden])])
    }else{
     downloadCSV('Genesis-Shared-'+who(0)+'.csv',[['视角','人数','右侧翻译','冲突处数','组合数','其中左侧冲突','左○右○','左○右●','左●右○','左●右●','原记录','让相邻反复核对后','整圈支持'],
      ...q.hist.map((x,d)=>[who(0),q.n,q.flip?'反译':'同译',d,x,q.incoming[d],...q.by.map(row=>row[d]),
       ...[q.mask,q.local,q.supported].map(m=>values(m).map(pair).join(' / '))])])
    }
    return
   }
   if(k==='play'){
    if(timer){pause();talk()}else send();
    return
   }
   if(!k)return;
   pause();note='';
   if(k==='reveal'){q=q?null:net.ask(home);show();return}
   if(k==='blind'){sample('blind');jump('blind');return}
   if(k==='hidden'){sample('conflict');jump('cost');return}
   if(Object.hasOwn(cases,k)||k==='random'){sample(k);jump('local')}
   else if(k==='prev'||k==='next'){home=(home+net.n+(k==='prev'?-1:1))%net.n;refresh()}
   else if(k==='rename'||k==='flip'){
    selected='';
    if(k==='rename'){
     net.rename(home);note='我的 ○ 和 ● 互换，两侧翻译同步调整。共同世界数保持 '+q.hist[0]+'。'
    }else{
     net.flip(home);note='只改 '+who(0)+' → '+who(1)+' 的翻译。原来有 '+q.hist[0]+' 个共同世界。'
    }
    refresh()
   }else{
    step=k==='last'?q.n-1:step+(k==='forward'?1:-1);talk()
   }
   root.querySelector('[data-act="'+k+'"]')?.focus({preventScroll:true})
  };
  root.onchange=e=>{
   const t=e.target;
   if(t.id==='shxSize'){size=+t.value;return}
   note='';pause();
   if(t.id==='shxUser'){
    home=+t.value;refresh();$('User').focus({preventScroll:true})
   }else if(t.type==='checkbox'){
    const mask=q.mask^(1<<Number(t.value));
    if(!mask){t.checked=true;return}
    net.edit(home,mask);selected='';note='只改了 '+who(0)+' 的记录。原来有 '+q.hist[0]+' 个共同世界。';
    refresh();$('Edit').children[t.value].firstChild.focus({preventScroll:true})
   }
  };
  function done(rows){data=rows;if(page==='census')show()}
  const calc=genesisCalculator(done,()=>done(jobs()()),jobs);
  sample(entry==='blind'||Object.hasOwn(cases,entry)?entry:'partial');
  refresh();calc.send({kind:'run'});
  return {pause,dispose(){pause();calc.stop()}}
 }
})();
