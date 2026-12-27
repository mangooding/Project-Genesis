(function(){
 'use strict';
 const N=GenesisNow,base=N.create(),cores=base.cores,labels='ABCDEFGHIJK';
 const seq=n=>Array.from({length:n},(_,i)=>i),pins=seq(11).filter(i=>base.full>>i&1);
 const ink='#e6f2ff',muted='#9eb4ce',sea='#79efd1',purple='#c2abff',gold='#ffcf86',rust='#ff9f9d';
 const tabs={shared:'矛盾共存',test:'干涉检验',sense:'相互感知',choose:'现实选择',one:'只看见一个'};
 const examples=[['只接 I',6,256],['五种留一',12,1291],['仍然并存',16,1291],['反复切换',6,1291],['没有静态解',10,1291]];
 const describe=k=>base.detail(k).ids.map(i=>cores[i]).join('、')||'空集';
 const high=x=>seq(11).filter(i=>x>>i&1).map(i=>labels[i]).join('、')||'无';
 const btn=(key,label,on=false)=>'<button data-now="'+key+'" aria-pressed="'+on+'">'+label+'</button>';
 const menu=(id,label,items,val)=>'<label>'+label+' <select id="nw'+id+'">'+items.map(([k,t])=>'<option value="'+k+'"'+(k===val?' selected':'')+'>'+t+'</option>').join('')+'</select></label>';
 const group=s=>'<div class="nwTools">'+s+'</div>',h=s=>'<h3>'+s+'</h3>',p=s=>'<p>'+s+'</p>';
 const em=s=>'<em>'+s+'</em>',strong=s=>'<strong>'+s+'</strong>';
 const stats=items=>'<div class="nwStats">'+items.map(([v,t])=>'<div><b>'+v+'</b>'+t+'</div>').join('')+'</div>';
 const roots=s=>s.roots.map(k=>'〔'+describe(k)+'〕').join(' 或 ')||'无静态解';
 const circle=(x,y,r,fill,stroke='none',w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
 const text=(x,y,t,c=muted,z=14)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" fill="'+c+'" font-size="'+z+'">'+t+'</text>';
 const line=(d,c,w=1,dash='')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+dash+'"/>';
 const star=seq(162).map(i=>circle(i*137.2%546,i*i*33.48%292,i%7?.6:1,'#b4cfe962')).join('');
 const svg=(s,alt)=>'<svg viewBox="0 0 546 292" role="img" aria-label="'+alt+'">'+star+s+'</svg>';
 function orb(x,y,v,c,r,caption){
  let g=circle(x,y,r+10,c+'0b',c+'34')+circle(x,y,r,'#081425',c+'8a',1.5)+circle(x,y,r-7,c+'0e',c+'25');
  for(let i=0;i<11;i++){
   const a=2*Math.PI*i/11,X=x+r*Math.sin(a),Y=y-r*Math.cos(a),on=v>>i&1;
   if(on)g+=circle(X,Y,8,c+'27');
   g+=circle(X,Y,on?4.2:3.4,on?c:'#0e1a28',on?ink:'#5d7492',.9)
  }
  return g+text(x,y-9,v,c,19)+text(x,y+13,caption,ink,13)
 }
 function scene(a,b,mask){
  const entry=base.detail(mask),ra=base.detail(1<<a),rb=base.detail(1<<b);
  let g='';
  for(const [i,r,y,col] of [[a,ra,76,sea],[b,rb,216,purple]]){
   const on=mask>>i&1,c=on?col:'#52647d';
   const d='M118 '+y+' C210 '+y+' 174 146 260 146';
   g+=line(d,c+'1e',9)+line(d,c,1.8,on?'':'5 5');
   g+=orb(73,y,cores[i],c,44,'C = '+base.records[i]);
   g+=text(187,y===76?54:239,on?'送出 '+r.joined:'断开送出',c,15)
  }
  g+=line('M302 146 H389',gold+'22',10)+line('M302 146 H389',gold,2)+line('M378 140 l10 6 -10 6',gold,2);
  g+=circle(272,146,35,'#12253a','#6b819c')+text(272,136,'合并',muted,14)+text(272,157,entry.joined,ink,17);
  g+=text(347,122,'两层',muted,14)+text(347,171,'规则 172',muted,13);
  g+=orb(450,146,entry.read,gold,58,'共同读数')+text(450,49,'同一条读取电路',ink,15);
  g+=text(451,246,'中间值 '+entry.first,muted,14);
  return svg(g,'输入 '+describe(mask)+'，合并 '+entry.joined+'，读数 '+entry.read)
 }
 function strip(value,color=sea){
  return '<div class="nwBits" style="--channel:'+color+'">'+seq(11).map(i=>
   '<span class="'+(value>>i&1?'on':'')+'">'+labels[i]+'<b>'+(value>>i&1)+'</b></span>').join('')+'</div>'
 }
 function matrix(compare,trial){
  let g='';
  for(let j=0;j<11;j++)g+=text(133+j*35,26,labels[j],ink,15);
  const values=compare.trials.map(t=>t.read).concat(compare.separate);
  values.forEach((v,i)=>{
   const y=61+i*47,color=[muted,sea,purple,gold,muted][i];
   if(trial===i)g+='<rect x="8" width="530" y="'+(y-20)+'" height="40" rx="9" fill="'+color+'16" stroke="'+color+'66"/>';
   g+=text(60,y,['都断开','只接甲','只接乙','一起读','分开读'][i],color,15);
   for(let j=0;j<11;j++){
    const x=133+j*35,on=v>>j&1;
    if(i===3&&((compare.added|compare.lost)>>j&1))g+=circle(x,y,13,'none',on?sea:rust,2);
    g+=circle(x,y,8,on?color:'#0a1627',on?color:'#3c526f')
   }
  });
  return svg(g,'两种输入分别读取与共同读取的逐位比较')
 }
 function steps(model,s,at){
  const row=s.trace[s.walk[at]],next=row.next;
  let g=text(115,25,'这一轮相容',ink,16)+text(431,25,'回传后相容',ink,16);
  for(const [i,x] of cores.entries()){
   const y=65+i*45,c=model.records[i]?purple:sea;
   for(const [k,u,sign] of [[row.k,104,1],[next,442,-1]]){
    const on=k>>i&1,col=on?c:'#52677f';
    if(on)g+=line('M'+(u+sign*68)+' '+y+' Q'+(u+sign*90)+' '+y+' '+(273-sign*48)+' 150',c+'99',1.7);
    g+='<rect x="'+(u-68)+'" y="'+(y-17)+'" width="136" height="34" rx="9" fill="'+col+(on?'26':'0b')+'" stroke="'+col+(on?'ab':'44')+'"/>';
    g+=text(u-22,y,x,col,17)+text(u+36,y,'C '+model.records[i],col,14)
   }
  }
  g+=text(273,79,'实际回传',gold,15)+orb(273,150,row.q,gold,46,'反馈')+text(273,221,'读数 '+row.read,muted,14);
  return svg(g,'从 '+describe(row.k)+' 回传 '+row.q+' 得到 '+describe(next))
 }
 globalThis.installNowPanel=function({downloadCSV}){
  const root=document.getElementById('gxNowPanel'),$=id=>document.getElementById('nw'+id);
  const entry=new URLSearchParams(location.search).get('now');
  let page=Object.hasOwn(tabs,entry)?entry:'shared',n=6,w=256,a=1,b=2,trial=3,mute=0,at=0,variant=0,scan;
  root.innerHTML='<div id="nwHead"><div id="nwPages">'+Object.keys(tabs).map(k=>btn('tab-'+k,tabs[k])).join('')+'</div>'+
   '<button data-now="save" id="nwSave">导出对照</button></div>'+
   '<div id="nwGrid"><section id="nwStage"><div id="nwTitle"></div><div id="nwMap"></div><div id="nwActions"></div>'+
   '<div id="nwDetails"></div></section><section id="nwInfo"></section></div>'+
   '<details id="nwMethod"><summary>这里预设了什么？什么才算一次选择？</summary>'+
   p('沿用「多重过去」的无向约束环和局部规则 T。遍历 2,048 个输入，找出通过 A → D → C、背景 E 五项自读检验的状态。只用一种接线，同一个现在端口允许保留多个相容的值。互相矛盾指它们在同一 C 位给出相反记录。允许多值是模型的假设，实际共存哪些值由约束决定。')+
   p('各值送出上一轮的响应差异 R。每一位只要有一路亮，公共输入就亮。共用一条两层规则 172 电路，读数为 T(T(公共输入))。没有振幅、复数、概率抽样或指定胜者。干涉指共同读取与分开读取的结果不同。')+
   p('翻转 A 只会影响 A、B、D、I、K 五处。接通其中任意几条，把读数相应的位组成 q。只有观察点的两邻异或改为 R ⊕ q。其他点沿用原方程。每个值若能闭合至少一条历史就保留，历史条数不会给它加权。')+
   p('逐一检查五种值的所有子集，找出回传后恰好保留原集合的静态解。另做迭代对照，从断开反馈时的集合开始反复回传，直到集合重复。只有起点的 C 有冲突、全局恰有一个自洽集合、它只含一个原有值，且迭代确实抵达它，才计入单一选择。迭代次序是实验步骤。')+'</details>';
  function draw(title,graphic,actions,details,info){
   $('Title').innerHTML=title;$('Map').innerHTML=graphic;$('Actions').innerHTML=actions;
   $('Details').innerHTML=details;$('Info').innerHTML=info
  }
  function shared(){
   const s=base.solve(1025),k=s.walk[0],z=s.trace[k],m=base.detail(k);
   const alternatives=m.ids.flatMap(i=>base.paths(i,z.q));
   const path=alternatives[variant];
   draw('<b>同一处自读</b><span>环长 6　·　接回 A、K</span>',scene(1,2,k),
    group(alternatives.map((v,j)=>btn('path-'+j,'历史 '+(j+1)+' · '+v[0],j===variant)).join('')),
    '<div class="nwTrace">'+path.map((x,i)=>i?'<span>'+x+'</span>':em(x)).join('')+'</div>'+
    p('一条闭合历史，最左端与最右端相接。切换历史只移动观察窗口，两个现在仍共同参与读取。'),
    h('同一个「我」，C 位既是 0 又是 1？')+
    p('把上一轮的 2,048 个局部状态逐个送入同一套自读检验，有 5 个通过。这里的一个自洽解同时容纳了两种相反记录。')+
    '<div class="nwPair">'+m.ids.map(i=>'<div>'+cores[i]+'<b>C = '+base.records[i]+'</b>'+base.paths(i,z.q).length+' 条历史</div>').join('')+'</div>'+
    p('两者共用一个读数 '+em(z.read)+'。接回的 A、K 都为 0，两种状态一起满足了回传后的约束。')+
    strip(z.read,gold)+
    p('同样的接线还允许 807 单独成立。从断开反馈开始，反复读取会停在图中这对状态。')+
    group(btn('tab-test','拆开看干涉 ›')+btn('tab-sense','断开其中一路')))
  }
  function interference(){
   const c=base.compare(a,b),t=c.trials[trial],names=['都断开','只接甲','只接乙','一起读','分开读再合并'];
   const opts=i=>cores.flatMap((x,j)=>i===j?[]:[[j,x]]);
   draw('<b>同一输入，两种读法</b><span>甲 '+cores[a]+'　乙 '+cores[b]+'</span>',matrix(c,trial),
    group(names.map((k,i)=>btn('trial-'+i,k,trial===i)).join('')),
    '<div class="nwRow">'+names[trial]+'<b>读数 '+(t?t.read:c.separate)+'</b></div>'+strip(t?t.read:c.separate,gold)+
    p(t?'合并输入 '+t.joined+'，经第一层得到 '+t.first+'，第二层得到 '+t.read+'。':'两路各自经过同样的两层电路，最后将亮位合并。'),
    h('哪一位只在共同读取时亮起？')+
    group(menu('A','甲',opts(b),a)+menu('B','乙',opts(a),b))+
    p('先断开反馈，固定输入组合。上面四行都经过同一条读取电路。最后一行把两路分开读取，用作对照。')+
    stats([[c.trials[3].read,'一起读'],[c.separate,'分开读再合并']])+
    p('两路单独都暗，合在一起才亮　'+em(high(c.added)))+
    p('两路单独都亮，合在一起熄灭　'+strong(high(c.lost)))+
    p('可以更换甲、乙试全部十种组合。这里的增强和抵消来自读取电路的非线性，不能据此认定出现了量子干涉。'))
  }
  function sense(){
   const s=base.solve(1025,mute),k=base.support(0),row=s.trace[k];
   const id=i=>'<b>'+cores[i]+'</b><span>'+base.paths(i,0).length+' 条</span><span>'+base.paths(i,row.q).length+' 条</span>';
   draw('<b>只切断送出，仍能接收</b><span>环长 6　·　A、K</span>',scene(1,2,k&~mute),
    group([[0,'恢复两路'],[2,'断开 1005'],[4,'断开 1359'],[6,'全部断开']].map(([v,t])=>btn('mute-'+v,t,mute===v)).join('')),
    '<div class="nwRow">第一次回传 · '+high(row.q)+'<b>q = '+row.q+'</b></div>'+strip(row.q)+
    p('第一次回传后，相容的状态有 '+describe(row.next)+'。'),
    h('一边沉默，另一边会变吗？')+
    p('只断开发送端，不禁止任何状态出现。下面比较第一次回传前后，各自还能容纳几条历史。')+
    '<div id="nwImpact"><b>现在</b><span>回传前</span><span>回传后</span>'+id(1)+id(2)+'</div>'+
    p(!mute?'以两路同时送出为基线。接着逐一断开，观察另一路的变化。':mute===2?'1005 停止送出，1359 唯一能闭合的历史消失了。':mute===4?'1359 停止送出，1005 可容纳的历史从两条变为三条。':'两路都不送出时，回传全暗。这个结果与两路同时送出的回传相同。')+
    h('把后续影响也算进去')+p('全部静态解　'+em(roots(s)))+
    p(s.period===1?'反复读取会停在〔'+describe(s.walk[s.start])+'〕。':'反复读取进入 '+s.period+' 轮循环，没有抵达静态解。')+
    p('这里用相容历史的变化检验相互影响。它无法证明两个主体能感受到彼此。'))
  }
  function choose(){
   const m=N.create(n),s=m.solve(w),end=s.walk[s.start],current=s.trace[s.walk[at]];
   const outcome=s.period>1?'进入 '+s.period+' 轮循环':s.selected?'只剩一个原有的现在':m.detail(end).ids.length===1?'停在一个现在':'多种现在继续共存';
   const solo=s.period===1&&m.detail(end).ids.length===1;
   const controls=pins.map(i=>btn('wire-'+i,labels[i],!!(w>>i&1))).join('');
   draw('<b>第 '+(at+1)+' 次读取</b><span>环长 '+n+'　·　回传 '+(w?high(w):'已断开')+'</span>',
    steps(m,s,at),group(s.walk.map((_,i)=>btn('step-'+i,'第 '+(i+1)+' 次',at===i)).join('')+
     btn('next',at===s.walk.length-1?'回到重复处':'下一次读取')),
    p('读取集合〔'+describe(current.k)+'〕后，得到〔'+describe(current.next)+'〕。')+
    '<div class="nwRow">反馈位<b>'+high(current.q)+'</b></div>'+strip(current.q),
    h(outcome)+group(examples.map(([t,len,mask],i)=>btn('example-'+i,t,n===len&&w===mask)).join(''))+
    group(menu('Size','环长',N.lengths.map(len=>[len,len]),n)+controls+btn('open','全断',!w))+
    p('点字母切换反馈线。每次更改都从断开反馈的相容集合开始，算到第一次重复。')+
    stats([[m.detail(s.walk[0]).ids.length,'接线前的现在'],[s.roots.length,'静态解数量'],[s.period,'重复周期']])+
    p('全部静态解　'+em(roots(s)))+
    p(s.period>1?'实际往返　'+strong(s.walk.slice(s.start).map(k=>'〔'+describe(k)+'〕').join(' → ')):'反复读取停在　'+em('〔'+describe(end)+'〕'))+
    p(solo?'这一个现在仍与 '+em(m.paths(m.detail(end).ids[0],s.trace[end].q).length)+' 条历史相容。断开反馈可复原最初的集合。':
     s.period>1?'静态方程和反复读取给出了不同的信息。即使方程只有一个解，反复读取也可能到不了它。':'有相容的现在能共同留下。接通反馈不会自动迫使世界只剩一种。'))
  }
  function one(){
   scan??=N.survey();
   const count=f=>scan.filter(f).length;
   const options=[6,16],read=base.detail(6).read;
   const aliases=seq(32).filter(k=>base.detail(k).read===read);
   const k=options[variant],v=base.detail(k);
   const g=orb(135,146,v.joined,variant?purple:sea,66,'合并输入')+
    orb(411,146,v.read,gold,66,'同一读数')+line('M213 146 H331 M323 138 L331 146 L323 154',gold,2)+
    text(273,117,'两层读取',ink,15)+text(273,174,'规则 172',muted,14)+
    text(273,32,'送入　'+describe(k),ink,18)+text(273,260,'只看右端，能分辨左端的来源吗？',ink,15);
   draw('<b>一个读数，多个来源</b><span>断开反馈的输入对照</span>',svg(g,describe(k)+' 读作 '+read),
    group(options.map((v,i)=>btn('alias-'+i,describe(v),variant===i)).join('')),
    strip(read,gold)+p('任意接入五种信号的子集，共 32 种接法。其中 '+aliases.length+' 种读成 '+read+'。这些是输入对照，并非全都能在同一组反馈条件下闭合。'),
    h('只看见一个，能证明只有一个吗？')+
    p('单独送入 1671，和同时送入 1005、1359，合并后完全相同。只保留读数的电路已经丢失了区分来源的信息。')+
    h('遍历 '+scan.length+' 组反馈条件')+
    p('15 种环长 × 32 种反馈接线。每组都核对 32 个候选集合，并独立跟踪反复读取。')+
    '<div id="nwReport">'+[
     ['起点有相反记录',count(x=>x.conflict)],['没有静态解',count(x=>!x.roots.length)],
     ['唯一静态解只含一个值',count(x=>x.singleton)],['反复读取没有停稳',count(x=>x.period>1)],
     ['从相反记录收敛到唯一原有值',count(x=>x.selected)]
    ].map(([t,c])=>'<span>'+t+'</span><b>'+c+'</b>').join('')+'</div>'+
    p('各项可重叠。这些计数只覆盖此模型，不能当作概率。单一读数和单一相容状态也都不能证明主观体验已经出现。'))
  }
  function show(){
   for(const el of $('Pages').children)el.setAttribute('aria-pressed',el.dataset.now==='tab-'+page);
   $('Save').textContent=page==='one'?'导出 480 组':'导出对照';
   ({shared,test:interference,sense,choose,one})[page]()
  }
  function save(){
   let rows;
   if(page==='one'){
    rows=[['环长','反馈掩码','接回','起点冲突','静态解','迭代至重复前','循环起点索引','周期','唯一单值','单一选择'],
     ...scan.map(s=>[s.n,s.wiring,high(s.wiring),+s.conflict,roots(s),s.walk.map(describe).join(' → '),s.start,s.period,+s.singleton,+s.selected])]
   }else if(page==='test'){
    const c=base.compare(a,b);
    rows=[['甲','乙','输入集合','合并','第一层','读数','分开读取再合并','共同新增','共同熄灭'],
     ...c.trials.map(t=>[cores[a],cores[b],describe(t.mask),t.joined,t.first,t.read,c.separate,high(c.added),high(c.lost)])]
   }else if(page==='shared'){
    rows=[['环长','接回','自洽集合','状态','C','共同读数','反馈值','闭合历史']];
    const s=base.solve(1025);
    for(const k of s.roots)for(const i of base.detail(k).ids)for(const path of base.paths(i,s.trace[k].q))
     rows.push([6,'A、K',describe(k),cores[i],base.records[i],s.trace[k].read,s.trace[k].q,path.join(' · ')])
   }else{
    const m=N.create(page==='sense'?6:n),s=page==='sense'?m.solve(1025,mute):m.solve(w);
    rows=[['环长','反馈掩码','断开发送','输入集合','读数','回传','所得集合','静态解','迭代索引','周期'],
     ...s.trace.map(z=>[s.n,s.wiring,describe(s.mute),describe(z.k),z.read,z.q,describe(z.next),+(z.k===z.next),s.walk.indexOf(z.k),s.period])]
   }
   downloadCSV('Genesis-Now-'+page+'.csv',rows)
  }
  root.onchange=e=>{
   const id=e.target.id,z=+e.target.value;
   if(id==='nwSize'){n=z;at=0}
   else if(id==='nwA')a=z;
   else if(id==='nwB')b=z;
   else return;
   show();document.getElementById(id)?.focus({preventScroll:true})
  };
  root.onclick=e=>{
   const el=e.target.closest('[data-now]');
   if(!el)return;
   const key=el.dataset.now,[action,val]=key.split('-');
   if(action==='save'){save();return}
   if(action==='tab'){page=val;variant=0}
   if(action==='path'||action==='alias')variant=+val;
   if(action==='trial')trial=+val;
   if(action==='mute')mute=+val;
   if(action==='wire'){w^=1<<+val;at=0}
   if(action==='open'){w=0;at=0}
   if(action==='step')at=+val;
   if(action==='next'){
    const s=N.create(n).solve(w);at=at+1===s.walk.length?s.start:at+1
   }
   if(action==='example'){n=examples[val][1];w=examples[val][2];at=0}
   show();
   if(!el.isConnected)root.querySelector('[data-now="'+key+'"]')?.focus({preventScroll:true})
  };
  show();
  return {pause(){},dispose(){root.onclick=root.onchange=null}}
 }
})();
