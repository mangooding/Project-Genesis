(function(){
 'use strict';
 const L=GenesisLocality,base=L.create(),link=base.pair(),three=base.trio(),chars='ABCDEFGHIJK';
 const tabs={pair:'两种现实',replay:'互读与回放',order:'谁先读取',third:'第三位',quiet:'无人读取',scan:'全部接线'};
 const colors=['#7cf1d2','#c3b1ff','#ffc887'],[sea,iris,gold]=colors,dim='#99b1ca',ice='#e7f1ff',red='#ffa09f';
 const range=n=>Array.from({length:n},(_,i)=>i),letters=q=>range(11).filter(i=>q>>i&1).map(i=>chars[i]).join('、')||'无';
 const tag=k=>({'0':'0','1':'1',both:'0 与 1',empty:'空'})[base.mark[k]];
 const short=k=>({'0':'0','1':'1',both:'双值',empty:'空'})[base.mark[k]];
 const names=k=>base.m.detail(k).ids.map(i=>base.m.cores[i]).join('、')||'空集';
 const compact=k=>base.m.detail(k).ids.length>3?base.m.detail(k).ids.length+' 种现在':names(k);
 const rowName=row=>row.map(k=>'〔'+names(k)+'〕').join(' / ');
 const em=t=>'<em>'+t+'</em>',warn=t=>'<strong>'+t+'</strong>',h=t=>'<h3>'+t+'</h3>',p=t=>'<p>'+t+'</p>';
 const btn=(key,t,on=false)=>'<button data-loc="'+key+'" aria-pressed="'+on+'">'+t+'</button>';
 const bar=t=>'<div class="lyTools">'+t+'</div>';
 const stats=list=>'<div class="lyStats">'+list.map(([x,t])=>'<div><b>'+x+'</b>'+t+'</div>').join('')+'</div>';
 const menu=(id,label,items,v)=>'<label>'+label+' <select id="ly'+id+'">'+items.map(([k,s])=>'<option value="'+k+'"'+(v===k?' selected':'')+'>'+s+'</option>').join('')+'</select></label>';
 const dot=(x,y,r,c,stroke='none',w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
 const text=(x,y,t,c=dim,z=15)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" fill="'+c+'" font-size="'+z+'">'+t+'</text>';
 const line=(d,c,w=1,dash='')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-dasharray="'+dash+'"/>';
 const stars=range(226).map(i=>dot(i*113.41%560,i*i*31.273%300,i%6?.53:1,'#c3d9ef77')).join('');
 const svg=(body,title)=>'<svg viewBox="0 0 560 300" role="img" aria-label="'+title+'">'+stars+body+'</svg>';
 function eye(x,y,r,i,k){
  const color=colors[i],out=base.read[k];
  let t=dot(x,y,r+13,color+'09',color+'38')+dot(x,y,r,'#071525',color+'9f',1.6)+dot(x,y,r-9,color+'0e',color+'46');
  for(let b=0;b<11;b++){
   const a=b*Math.PI*2/11,X=x+r*Math.sin(a),Y=y-r*Math.cos(a),on=out>>b&1;
   if(on)t+=dot(X,Y,8,color+'28');
   t+=dot(X,Y,on?4.3:3.6,on?color:'#102139',on?ice:'#58728e')
  }
  return t+text(x,y-14,'甲乙丙'[i]+' · C 位',color,14)+text(x,y+12,tag(k),ice,r>55?26:18)
 }
 function duo(model,pair,a,b,heading){
  const [x,y]=pair,points=[110,450];
  let g=text(280,24,heading,ice,17);
  for(const i of [0,1]){
   const mask=i?a:b,k=pair[i],color=colors[i],c=mask?color:'#576882';
   const d=i?'M392 187 Q280 277 168 187':'M168 113 Q280 23 392 113';
   g+=line(d,c+'1a',9)+line(d,c,1.8,mask?'':'6 6');
   if(mask)g+=line(i?'M169 199 L168 187 L180 186':'M391 101 L392 113 L380 114',color,2);
   g+=text(280,i?208:92,mask?'传回 '+(model.read[k]&mask):'已断开',c,15);
   g+=eye(points[i],150,67,i,k)+text(points[i],254,compact(k),color,16)+text(points[i],278,'读数 '+model.read[k],dim,14)
  }
  g+=text(280,139,'甲收 '+letters(a),sea,14)+text(280,163,'乙收 '+letters(b),iris,14);
  return svg(g,'甲记录 '+tag(x)+'，乙记录 '+tag(y)+'，'+heading)
 }
 function triangle(row,live){
  const pos=[[280,72],[119,212],[441,212]];
  let g='';
  for(let i=0;i<3;i++){
   const [x,y]=pos[i],[u,v]=pos[(i+1)%3];
   const clash=!live&&row[i]===row[(i+1)%3];
   g+=line('M'+x+' '+y+' L'+u+' '+v,clash?red:'#6b9cb0',clash?3:1.7,clash?'6 5':'');
   g+=text((x+u)/2+(i===0?-18:i===2?18:0),(y+v)/2+(i===1?23:-11),clash?'冲突':live?'互读':'相反',clash?red:dim,15)
  }
  row.forEach((k,i)=>{g+=eye(...pos[i],48,i,k)});
  return svg(g+text(280,174,live?'共同重算':'沿用两两约束',ice,16),'甲乙丙的 C 记录为 '+row.map(tag).join('，'))
 }
 function ring(item){
  const values=item.row,n=values.length;
  let g='';
  const pos=i=>[280+219*Math.sin(2*Math.PI*i/n),150-112*Math.cos(2*Math.PI*i/n)];
  for(let i=0;i<n;i++)g+=line('M'+pos(i).join(' ')+' L'+pos((i+1)%n).join(' '),'#4e7992',1.6);
  values.forEach((v,i)=>{
   const [x,y]=pos(i),color=item.sites.includes(i)?gold:sea;
   g+=dot(x,y,23,'#0a1929',color+'9c',1.2)+dot(x,y,19,color+'12')+text(x,y,v,color,14)
  });
  g+=text(280,122,'最短重复长度 '+item.period,dim,16)+text(280,151,item.sites.length?item.sites.length+' 处完整自读':'没有完整自读',item.sites.length?gold:sea,21)+text(280,181,'14 处方程同时成立',ice,15);
  return svg(g,'状态环 '+values.join('、'))
 }
 globalThis.installLocalityPanel=function({downloadCSV}){
  const root=document.getElementById('gxLocalityPanel'),$=id=>document.getElementById('ly'+id);
  const entry=new URLSearchParams(location.search).get('locality');
  let page=Object.hasOwn(tabs,entry)?entry:'pair',wire=0,variant=0,replay=false,choice=1,order='together',at=0;
  let live=false,third=0,silent,index=0,kind='full',survey,n=14,w=258;
  const settings=[['双向互读',258,258],['甲不再接收',0,258],['乙不再接收',258,0],['都不接收',0,0],['再接 D',266,266]];
  root.innerHTML='<div id="lyHeader"><div id="lyPages">'+Object.keys(tabs).map(k=>btn('tab-'+k,tabs[k])).join('')+'</div>'+
   '<button data-loc="save" id="lySave">导出对照</button></div>'+
   '<div id="lyGrid"><section id="lyStage"><div id="lyTitle"></div><div id="lyMap"></div><div id="lyActions"></div>'+
   '<div id="lyNotes"></div></section><section id="lyInfo"></section></div>'+
   '<details id="lyMethod"><summary>怎样判定分歧、关联和无人读取？</summary>'+
   p('甲、乙各用一套「多重现在」的局部环，各自保留能闭合的状态集合。状态 807、1005、1524、1671 的 C 为 0，1359 的 C 为 1。一个集合可包含两种记录，也可为空。图上每个圆周的点表示该集合读数的 11 位，从顶部顺时针对应 A 至 K。')+
   p('另一端的读数经过接通的线形成回传值 q。接收端根据自己的整环方程重新找出所有相容状态。两端都满足这一条件才是静态解。没有额外的共同读数，也没有指定谁先读。同步、先甲或先乙是另做的迭代检验。')+
   p('独立回放保留各自能出现的集合，忘记原来谁与谁配对。若回放多出组合，就记为配对有关联。这里有直接的信息通道，检验不涉及量子非定域性。记录的分歧描述局部状态，不表示同一外部事实既真又假。')+
   p('无人读取页移除这两套端口和反馈，枚举「多重过去」的所有闭合环。只在求解后检查每处是否有任一探针通过五项自读检验。底层仍保留规则 172 的响应约束，完整自读只是模型中识别观察者的一个判据。')+'</details>';
  function draw(title,graph,actions,notes,info){
   $('Title').innerHTML=title;$('Map').innerHTML=graph;$('Actions').innerHTML=actions;
   $('Notes').innerHTML=notes;$('Info').innerHTML=info
  }
  function pairs(){
   const [label,a,b]=settings[wire],s=base.pair(a,b),values=s.pairs[variant];
   const facts=values.map((k,i)=>{
    const q=base.read[values[1-i]]&(i?b:a);
    const paths=base.m.detail(k).ids.reduce((z,j)=>z+base.m.paths(j,q).length,0);
    return '<div><b>'+'甲乙'[i]+'收到 '+q+'</b><span>'+names(k)+'</span><span>'+paths+' 条历史</span></div>'
   }).join('');
   draw('<b>相同的局部法则</b><span>环长 14　·　'+label+'</span>',duo(base,values,a,b,'静态解 '+(variant+1)+' / '+s.pairs.length),
    bar(s.pairs.map((v,i)=>btn('solution-'+i,'甲 '+short(v[0])+'　乙 '+short(v[1]),variant===i)).join('')),
    '<div class="lyFacts">'+facts+'</div>'+
    p('每一行都由接收端独立求解。圆周显示送出的读数，两条弧线表示接通后真正传到另一端的数值。'),
    h(wire===0?'没有谁必须让步':wire===4?'多接一条线，旧结论还成立吗？':'断开连接后，各自还看见什么？')+
    bar(settings.map(([name],i)=>btn('wire-'+i,name,wire===i)).join(''))+
    p(wire===0?'只接 B 和 I，甲、乙各自都可以得到 0 或 1。把两边放回同一组互读关系，能同时成立的只有两种配对。':
     wire===4?'原来的两种配对都还在。多接 D 以后，双方同时容纳 0 和 1 也可成立。':
     wire===3?'两边都不再接收，五种现在都能保留。断开互读并没有移除各自内部的自读。':
     '没有收到信号的一方容纳五种现在。仍能收到信号的一方，只剩 1359。')+
    stats([[s.pairs.length,'互读配对'],[s.replay.length,'独立组合'],[s.replay.length-s.pairs.length,'被排除']])+
    p('这里问的是「1359 能在我的环中成立吗？」两边可以给出相反答案。'+(s.opposed?em('交换甲乙，记录相反这一关系依然成立。'):'这组接线不要求双方始终相反。'))+
    bar(btn('tab-replay','试着让两边同意 ›')+btn('tab-third','加入第三位')))
  }
  function compare(){
   const v=link.replay[choice],ok=link.pairs.some(([a,b])=>a===v[0]&&b===v[1]);
   const newPair=v.map((_,i)=>base.m.support(base.read[v[1-i]]&258));
   const matrix=link.replay.map(([a,b],i)=>btn('choice-'+i,'<b>甲 '+tag(a)+'　乙 '+tag(b)+'</b>'+
    (replay||a!==b?em('可出现'):warn('互读不成立')),i===choice)).join('');
   draw('<b>配对检验</b><span>固定 B、I　·　环长 14</span>',duo(base,v,replay?0:258,replay?0:258,replay?'只看独立存档':ok?'能同时成立':'候选配对不成立'),
    bar(btn('replay-0','实时互读',!replay)+btn('replay-1','独立回放',replay)),
    p(replay?'回放只拼接两端存下的记录，不再要求它们能共同产生彼此。':'将候选读数互送一次，甲得到 '+em(tag(newPair[0]))+'，乙得到 '+em(tag(newPair[1]))+'。'+(ok?'两边都保持原样。':'两边都变了，候选配对无法维持。')),
    h('单独都可能，一起却不行')+
    p('保留各自出现过的记录，打散配对。点一个格子，再在实时互读与独立回放之间切换。')+
    '<div id="lyMatrix">'+matrix+'</div>'+
    p('独立回放共有四种组合，互读只允许两种。只知道甲的确定记录，就能推出乙的记录与它相反。')+
    p('这种关联来自直接反馈。独立回放只用来检验配对约束，和断开通道后重新求解是两个实验。')+bar(btn('tab-order','哪一个结果会被读到？ ›')))
  }
  function sequence(){
   const s=link[order],v=s.walk[at],next=at+1===s.walk.length?s.start:at+1;
   draw('<b>第 '+at+' 轮</b><span>从双值开始</span>',duo(base,v,258,258,order==='together'?'双方同时更新':order==='leftFirst'?'先甲后乙':'先乙后甲'),
    bar(s.walk.map((v,i)=>btn('step-'+i,'第 '+i+' 轮',at===i)).join('')+btn('next','下一轮')),
    p('下一轮　甲 '+tag(s.walk[next][0])+'　乙 '+tag(s.walk[next][1])+'。'+(s.period>1?'第 1 轮起每两轮重复。':'第 1 轮起保持不变。')),
    h('对称的起点，谁得到 1？')+
    bar([['together','同步读取'],['leftFirst','甲先读'],['rightFirst','乙先读']].map(([k,t])=>btn('order-'+k,t,k===order)).join(''))+
    '<div class="lyFacts">'+s.walk.map(([x,y],i)=>'<div><b>第 '+i+' 轮</b><span>甲 '+tag(x)+'</span><span>乙 '+tag(y)+'</span></div>').join('')+'</div>'+
    p(order==='together'?'虽然有两个静态解，从完全对称的起点同步更新，两边始终相同，在 1 和 0 之间来回切换。两个静态解都到不了。':
     '先读的一方根据旧读数更新。后读的一方已经能看到对方的新读数。结果停在'+em('甲 '+tag(s.walk[1][0])+'、乙 '+tag(s.walk[1][1]))+'。')+
    p('先后顺序是外加的操作条件。这里没有凭空选出一个胜者。改变顺序就能交换结果。'))
  }
  function thirdParty(){
   const v=live?three.live[third]:[3,4,link.left[third]];
   const table=v.map((k,i)=>{
    const q=(base.read[v[(i+1)%3]]|base.read[v[(i+2)%3]])&258;
    return '<div><b>'+'甲乙丙'[i]+'收到 '+q+'</b><span>'+names(k)+'</span><span>C = '+tag(k)+'</span></div>'
   }).join('');
   draw('<b>把两人实验扩到三人</b><span>可行三元组 '+(live?three.live:three.frozen).length+' 个</span>',
    triangle(v,live),bar((live?three.live:link.left).map((k,i)=>btn('third-'+i,live?'解 '+(i+1):'丙记 '+tag(k),i===third)).join('')),
    live?'<div class="lyFacts">'+table+'</div>':p('丙记录 '+tag(v[2])+'，与'+(third?'乙':'甲')+'相同。红色虚线标出无法满足原来两人关系的那条边。'),
    h(live?'加入一位，原来两位也变了':'能把三份两人记录拼起来吗？')+
    bar(btn('live-0','沿用两两约束',!live)+btn('live-1','三方实际互读',live))+
    p(live?'每一位接收其余两位的信号。每一位上只要有一路亮就传回亮，再用原来的闭合条件独立求解。':
     '假定三人中的每一对都必须保留原先的结果。甲、乙已经相反，丙无论记 0 还是 1，都会与其中一位相同。')+
    stats([[three.frozen.length,'沿用旧关系'],[three.live.length,'共同重算']])+
    p('真的接入第三位后，每个静态解中有一位只记 1，另两位同时容纳 0 和 1。三种解可以交换位置，没有谁天生特殊。')+
    p('共同解能否存在，取决于实际参与读取的关系。原来的两两记录不能直接当作三方世界的事实。'))
  }
  function quiet(){
   silent??=L.silence();
   const pool=kind==='other'?silent.worlds.filter(x=>x.sites.length):silent[kind];
   const item=pool[index];
   draw('<b>撤去两个读取端</b><span>样本 '+(index+1)+' / '+pool.length+'</span>',ring(item),
    bar(btn('prev','上一条')+btn('more','下一条')+btn('reset','回到第一条')),
    p('每个数代表 11 位局部状态。'+(item.sites.length?'金色标出通过完整自读检验的位置。':'这条环没有一处通过完整自读检验。')+'位置沿环排列，没有时间先后。'),
    h('没有完整自读，什么还成立？')+
    p('撤去两个端口、接线和状态筛选。只保留「多重过去」的 14 处无向约束，对 4,194,304 个相邻状态对求解，最后才检查是否发生自读。')+
    stats([[silent.total.toLocaleString('en-US'),'有编号的闭合解'],[silent.worlds.length,'合并转动和镜像'],[silent.silent.length,'没有完整自读']])+
    bar(btn('kind-full','不可缩短的环',kind==='full')+btn('kind-silent','全部无自读',kind==='silent')+btn('kind-other','有自读的对照',kind==='other'))+
    p('其中 '+em(silent.full.length)+' 条没有完整自读的环，要用足 14 个位置才重复。这个结果排除了只剩空白或简单交替的解释。')+
    p('这里能确认的是底层关系不要求完整自读。局部响应法则仍然存在。实验无法判定这些结构是否有感受，也不能替现实世界定义存在。'))
  }
  function census(){
   survey??=L.survey();
   const m=L.create(n),s=m.pair(w),t=m.trio(w),count=k=>survey.filter(x=>x[k]).length;
   const sample=s.pairs[variant];
   const note=!sample?'没有静态配对':s.opposed?'确定记录始终相反':s.disjoint?'集合互不相交':s.unequal?'集合一定不同':s.linked?'部分配对受限':'配对可独立组合';
   draw('<b>两端使用相同接线</b><span>'+s.pairs.length+' 个静态解</span>',
    sample?duo(m,sample,w,w,note):svg(text(280,135,'没有静态配对',gold,22)+text(280,173,'不把无解计为分歧'),'无解'),
    bar(s.pairs.map((x,i)=>btn('solution-'+i,'解 '+(i+1),i===variant)).join('')),
    p('全部互读配对 '+s.pairs.length+'，独立回放 '+s.replay.length+'。保留旧关系有 '+t.frozen.length+' 种三方解，真正互读有 '+t.live.length+' 种。'),
    h('480 组条件，哪些必然分歧？')+
    bar(menu('Length','环长',GenesisNow.lengths.map(k=>[k,k]),n)+[0,1,3,8,10].map(i=>btn('bit-'+i,chars[i],!!(w>>i&1))).join(''))+
    bar(btn('default','14 处 · B、I')+btn('none','全断')+btn('all','全接'))+
    '<div id="lyReport">'+[
     ['无静态配对',survey.filter(x=>!x.pairs.length).length],
     ['独立回放多出组合',count('linked')],
     ['每个解的两侧集合都不相同',count('unequal')],
     ['两侧集合非空且互不相交',count('disjoint')],
     ['双方记录都确定且必定相反',count('opposed')]
    ].map(([t,c])=>'<span>'+t+'</span><b>'+c+'</b>').join('')+'</div>'+
    p('15 种环长，每种测试 32 种对称接线。各项有重叠，计数不能当作概率。切换上方字母，查看具体配对。'))
  }
  function show(){
   for(const b of $('Pages').children)b.setAttribute('aria-pressed',b.dataset.loc==='tab-'+page);
   $('Save').textContent=page==='scan'?'导出 480 组':page==='quiet'?'导出 506 条':'导出对照';
   ({pair:pairs,replay:compare,order:sequence,third:thirdParty,quiet,scan:census})[page]()
  }
  function save(){
   let rows;
   if(page==='scan')rows=[['环长','接线掩码','互读配对','独立回放数','有关联','强制不同','不相交','确定相反','同步周期','沿用两两关系','三方互读'],
    ...survey.map(r=>[r.n,r.w,r.pairs.map(rowName).join(' 或 ')||'无解',r.replay,+r.linked,+r.unequal,+r.disjoint,+r.opposed,r.period,r.frozen,r.live])];
   else if(page==='quiet')rows=[['最短重复长度','完整自读处数',...range(14).map(i=>'环位'+i)],...silent.worlds.map(r=>[r.period,r.sites.length,...r.row])];
   else if(page==='third')rows=[['检验方式','甲','乙','丙','甲记录','乙记录','丙记录'],['沿用两两约束','无解'],...three.live.map(v=>['三方互读',...v.map(names),...v.map(tag)])];
   else if(page==='order')rows=[['顺序','轮次','甲','乙','甲记录','乙记录','周期起点','周期'],...['together','leftFirst','rightFirst'].flatMap(k=>
    link[k].walk.map(([x,y],i)=>[k,i,names(x),names(y),tag(x),tag(y),link[k].start,link[k].period]))];
   else rows=[['条件','甲接线','乙接线','甲','乙','甲记录','乙记录','互读成立'],...settings.flatMap(([name,a,b])=>{
    const r=base.pair(a,b);
    return r.replay.map(([x,y])=>[name,a,b,names(x),names(y),tag(x),tag(y),+r.pairs.some(([u,v])=>x===u&&y===v)])
   })];
   downloadCSV('Genesis-Locality-'+page+'.csv',rows)
  }
  root.onchange=e=>{
   if(e.target.id!=='lyLength')return;
   n=+e.target.value;variant=0;show();$('Length').focus({preventScroll:true})
  };
  root.onclick=e=>{
   const el=e.target.closest('[data-loc]');
   if(!el)return;
   const key=el.dataset.loc,[op,val]=key.split('-');
   if(op==='save'){save();return}
   if(op==='tab'){page=val;variant=0}
   if(op==='solution')variant=+val;
   if(op==='wire'){wire=+val;variant=0}
   if(op==='replay')replay=!!+val;
   if(op==='choice')choice=+val;
   if(op==='order'){order=val;at=0}
   if(op==='step')at=+val;
   if(op==='next')at=at+1===link[order].walk.length?link[order].start:at+1;
   if(op==='live'){live=!!+val;third=0}
   if(op==='third')third=+val;
   if(op==='kind'){kind=val;index=0}
   if(op==='reset')index=0;
   if(op==='prev'||op==='more'){
    const size=kind==='other'?silent.worlds.length-silent.silent.length:silent[kind].length;
    index=(index+size+(op==='prev'?-1:1))%size
   }
   if(op==='bit'){w^=1<<+val;variant=0}
   if(op==='default'){w=258;n=14;variant=0}
   if(op==='none'||op==='all'){w=op==='none'?0:base.m.full;variant=0}
   show();
   if(!el.isConnected)root.querySelector('[data-loc="'+key+'"]')?.focus({preventScroll:true})
  };
  show();
  return {pause(){},dispose(){root.onclick=root.onchange=null}}
 }
})();
