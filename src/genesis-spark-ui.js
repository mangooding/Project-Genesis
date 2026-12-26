(function(){
 'use strict';
 const S=GenesisSpark,$=id=>document.getElementById('spx'+id);
 const sea='#81efd4',ice='#e1eeff',sun='#ffcd88',iris='#cab4ff',dim='#9eb4cf';
 const id=i=>'ABCDEFGH'[i],seq=n=>Array.from({length:n},(_,i)=>i);
 const bits=S.bits,fmt=n=>n.toLocaleString('en-US');
 const pick=(k,s,on=false,disabled=false)=>'<button data-act="'+k+'"'+(on?' aria-pressed="true"':'')+(disabled?' disabled':'')+'>'+s+'</button>';
 const p=s=>'<p>'+s+'</p>',em=s=>'<em>'+s+'</em>',title=s=>'<h3>'+s+'</h3>',tools=s=>'<div class="spxTools">'+s+'</div>';
 const stats=(...a)=>'<div class="spxStats">'+a.map(([n,s])=>'<div><b>'+n+'</b>'+s+'</div>').join('')+'</div>';
 const menu=(k,label,options,v)=>'<label>'+label+' <select id="spx'+k+'">'+options.map(([i,s])=>'<option value="'+i+'"'+(i===v?' selected':'')+'>'+s+'</option>').join('')+'</select></label>';
 const table=(cols,rows)=>'<table><thead><tr>'+cols.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const txt=(x,y,s,c=ice,z=15)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" font-size="'+z+'" fill="'+c+'">'+s+'</text>';
 const dot=(x,y,r,c,d=1,fill='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+c+'" stroke-width="'+d+'" fill="'+fill+'"/>';
 const box=(x,y,w,h,c,r=5)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+r+'"/>';
 const sky=seq(165).map(i=>dot(i*137.71%510,i*i*31.273%284,i%6?.57:1,'none',0,'#c4d8fd55')).join('');
 function svg(s){return '<svg focusable="false" viewBox="0 0 510 284">'+sky+s+'</svg>'}

 const warn=s=>'<span class="spxWarn">'+s+'</span>';
 const voice=s=>'<div class="spxVoice">'+s+'</div>';
 const set=(suffix,value)=>{$(suffix).innerHTML=value};
 const station=(t,L)=>t.slice(2,L+1).join(' · ');
 const line=(a,b,c,w=1,d='')=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-dasharray="'+d+'"/>';
 const eq=(a,b,x,y)=>a===x&&b===y||a===y&&b===x;
 const positions=n=>n===5?[[255,142],[92,59],[418,225],[418,59],[92,225]]:
  n===7?[[52,44],[458,44],[255,238],[86,156],[424,156],[166,220],[344,220]]:
  seq(n).map(i=>[255+187*Math.cos(2*Math.PI*i/n-1.57),142+104*Math.sin(2*Math.PI*i/n-1.57)]);
 function map(rows,{focus=-1,other=-1,edge,route,cursor,extra=false}={}){
  if(!rows.length)return svg(txt(255,119,'∅',sea,35)+txt(255,168,'没有可供检验的位置',dim,17));
  const xy=positions(rows.length-(extra?1:0));
  if(extra){
   const [x,y]=xy[focus];
   const options=[[36,32],[474,32],[36,252],[474,252],[142,34],[361,250],[255,145]];
   const score=([u,v])=>Math.min(...xy.map(([i,j])=>Math.hypot(u-i,v-j)),92)-.22*Math.hypot(u-x,v-y);
   xy.push(options.sort((a,b)=>score(b)-score(a))[0])
  }
  let g='';
  if(edge&&!(rows[edge[0]]>>edge[1]&1))g+=line(xy[edge[0]],xy[edge[1]],sun,1.6,'4 6');
  rows.forEach((m,i)=>{
   for(const j of bits(m))if(j<i){
    const c=edge&&eq(i,j,...edge)?sun:extra&&i===rows.length-1?iris:'#729fc5';
    g+=line(xy[i],xy[j],c+'18',9)+line(xy[i],xy[j],c,1.6)
   }
  });
  if(route)for(let i=1;i<=cursor;i++){
   const a=xy[route[i-1]],b=xy[route[i]],c=edge&&eq(route[i-1],route[i],...edge)?sun:sea;
   g+=line(a,b,c+'1c',19)+line(a,b,c,2.8);
   const r=Math.atan2(b[1]-a[1],b[0]-a[0]);
   g+='<path d="M-6 -5 L3 0 L-6 5" fill="none" stroke="'+c+'" stroke-width="3" stroke-linejoin="round" transform="translate('+
    (.45*a[0]+.55*b[0])+' '+(.45*a[1]+.55*b[1])+') rotate('+r*180/Math.PI+')"/>'
  }
  xy.forEach(([x,y],i)=>{
   const mark=focus===i||other===i,c=focus===i?sea:other===i||extra&&i===rows.length-1?iris:ice;
   if(mark)g+=dot(x,y,39,c+'24',1,c+'06')+dot(x,y,32,c+'56')+dot(x,y,26,c+'94');
   if(route&&route[cursor]===i)g+=dot(x,y,24,sun,1.8,sun+'31');
   g+=dot(x,y,19,c,1.5,'#0a1828')+dot(x,y,16,c+'41',1,c+'17')+txt(x,y,id(i),c,17)
  });
  return svg(g)
 }
 function bars(trace,L){
  const span=432/(L-1),max=Math.max(1,...trace.slice(2,L+1));
  let g=txt(255,27,'只给出回返计数 · 隐去结构和位置',ice,16);
  for(let d=2;d<=L;d++){
   const x=39+(d-1.5)*span,h=133*trace[d]/max,w=Math.min(55,span*.6);
   const s=trace[d]>9999?trace[d].toExponential(1).replace('+',''):trace[d];
   g+=box(x-w/2,212-h,w,Math.max(h,2),sea+'c0',4)+txt(x,197-h,s,sea,L>9?11:14)+txt(x,232,d,dim,14)
  }
  return svg(g+box(30,214,450,1,'#4d647e')+txt(255,263,'路径长度',dim))
 }
 function series(lines,L){
  return '<div class="spxRead">'+table(['步数',...seq(L-1).map(d=>d+2)],lines.map(([label,t])=>[label,...t.slice(2,L+1).map((x,i)=>
   x!==lines[0][1][i+2]?warn(x):x)]))+'</div>'
 }
 function jobs(){return ()=>[GenesisSpark.catalog(false),GenesisSpark.catalog(true)]}
 const twin=[30,17,9,5,3],book=[126,125,3,3,3,3,3];
 const examples={
  echo:['一条差异',twin,4,8,'trace'],split:['同源分化',twin,4,8,'split'],
  blind:['预测回返',twin,4,8,'blind'],unique:['认出所在',book,2,6,'blind'],
  leaf:['沉默的分枝',book,2,6,'limit'],tree:['无回声',[2,5,10,4],0,8,'trace'],empty:['空白',[],-1,8,'trace']
 };
 globalThis.installSparkPanel=function({downloadCSV}){
  const root=document.getElementById('gxSparkPanel');
  const pages={trace:'第一丝痕迹',split:'视角分化',blind:'盲测',limit:'看不见的差异',survey:'穷举'};
  const entry=new URLSearchParams(location.search).get('spark');
  let selected,page,rows,focus,L,edge,back,switched,reveal,isolated,atlas,pair,timer,route,cursor,f,g,guess,size;
  root.innerHTML='<div id="spxHead"><div id="spxPages">'+Object.entries(pages).map(([k,s])=>'<button data-page="'+k+'">'+s+'</button>').join('')+
   '</div><div id="spxNav"></div></div><div id="spxStatus" role="status"></div>'+
   '<div id="spxGrid"><div id="spxLeft"><div id="spxFocus"></div><div id="spxMap"></div><div id="spxControls"></div><div id="spxKey"></div></div>'+
   '<div id="spxRight"></div></div><div id="spxBase"></div>'+
   '<details id="spxMethod"><summary>回到原处，就有了感受吗？</summary>'+
   p('没有人负责接收信号。起点、字母、画面位置与播放顺序都是查阅工具。模型只输入一张匿名的对称关系表，连线表示两处有差异。它不赋予差异颜色、快感、痛感、主人或意义。')+
   p('每个位置都算一遍。沿差异关系走 d 步，最后回到原处，算一条回返路径。方向和顺序不同分开计数，允许重访。默认不许连续两步沿同一条边立即折返。路径长度不是时间，动画只展示一条可核对的路径。')+
   p('改变一条不碰起点的连线，检查局部计数是否变化。再找两个原来读数相同的位置，要求这次改动没有直接碰到它们、两处计数都改变且改变后彼此有别。这里的“视角”仅指对同一处差异的不同反应。')+
   p('盲测由外部程序执行。把一处计数与 0 到 7 个位置的所有匿名结构比较，交换名称后相同的结构只计一次。同一结构内能靠重命名互换的位置也只计一类。空结构没有可匹配的位置。只有检验中才使用目录。')+
   p('回返、可区分和可预测都是人为选择的检验。没有证据表明计数被谁读到，或它产生了主观感受。“唯一”只在指定目录和读法内成立。')+'</details>';

  const tag=()=>edge.map(id).join('—');
  const linkOn=()=>edge&&Boolean(rows[edge[0]]>>edge[1]&1);
  const action=()=>edge?(linkOn()?'断开 ':'接通 ')+tag():'';
  const changeMenu=()=>{
   const options=[];
   for(let i=0;i<g.n;i++)for(let j=i+1;j<g.n;j++)options.push([i+''+j,(rows[i]>>j&1?'断开 ':'接通 ')+id(i)+'—'+id(j)]);
   return edge?menu('Edge','试验',options,edge.join('')):''
  };
  function pause(){
   clearInterval(timer);timer=null;
   const b=root.querySelector('[data-act="play"]');if(b)b.textContent='走一遍'
  }
  function recalc(){
   pause();reveal=switched=false;pair=0;route=null;guess=null;
   f=edge?S.flip(rows,...edge,back):null;
   g=f?f.before:S.inspect(rows,back)
  }
  function load(key){
   const [,input,v,len,where]=examples[key];
   selected=key;rows=input.slice();focus=v;L=len;page=where;size=rows.length;
   back=isolated=false;edge=size>1?[0,1]:null;recalc()
  }
  function controls(){
   const hide=page==='survey'||page==='blind'&&!reveal;
   const anchor=!hide&&rows.length&&page!=='split'?menu('Site','位置',seq(g.n).map(i=>[i,id(i)]),focus):'';
   set('Nav',anchor+menu('L','读到',seq(11).map(i=>[i+2,(i+2)+' 步']),L)+menu('Mode','',[[0,'禁止立即折返'],[1,'允许立即折返']],+back));
   set('Status','<span>'+(hide?'在 0 至 7 个位置的匿名结构中检验':g.n+' 个位置 · '+rows.reduce((s,m)=>s+bits(m).length,0)/2+' 处差异')+
    '</span><span>'+({trace:'数一数从原处出发，又能回到原处的走法。',split:'同一处改动，能否让两份相同的记录分开？',
     blind:'先封存下一项读数，再根据已知部分推断。',limit:'如果能认出自己的结构，加入一处差异后还能吗？',survey:'每种结构只计一次，不给位置安排主人。'})[page]+'</span>');
   set('Base',Object.entries(examples).map(([k,[s]])=>pick(k,s,selected===k&&page===examples[k][4])).join('')+
    '<button id="spxSave"'+(hide&&!atlas?' disabled':'')+'>'+(page==='survey'?'导出统计':page==='blind'&&!reveal?'导出预测':'导出记录')+'</button>')
  }
  function frame(){
   set('Map',map(switched?f.after.rows:rows,{edge,focus,route,cursor}));
   set('Key',route?'一条回返路径　'+route.map((v,i)=>i===cursor?em(id(v)):id(v)).join(' → '):
    '读到第 '+L+' 步，找不到能回到 '+id(focus)+' 的走法。')
  }
  function trace(){
   const t=g.traces[focus],u=f?.after.traces[focus],source=switched?u:t;
   const first=source.findIndex((x,d)=>d<=L&&x>0);
   const delta=f?S.firstDiff(t,u,L):-1,via=delta>=0&&(switched!==linkOn());
   // Prefer a path using the altered link if the displayed graph has it.
   route=via?S.path(switched?f.after.rows:rows,focus,delta,back,edge):
    first<0?null:S.path(switched?f.after.rows:rows,focus,first,back);
   cursor=route?route.length-1:0;
   set('Focus','<span>'+id(focus)+' · '+(switched?'改动后':'原结构')+'</span><span>'+(edge?warn(action()):'')+'</span>');
   frame();
   set('Controls',tools(pick('play','走一遍',false,!route)+(edge?pick('switch',switched?'看原结构':'看改动后',switched):'')+pick('toBlind','遮住结构')));
   const remote=edge&&!edge.includes(focus);
   set('Right',title('一处差异能留下痕迹吗？')+
    stats([first<0?'无':first+' 步','最短回返'],[first<0?0:source[first],'最短走法'],[delta<0?'无':delta+' 步','首次变化'])+
    series(u?[['原来',t],['改后',u]]:[['原来',t]],L)+
    tools(changeMenu()+(edge?pick('apply','保留改动'):'')+pick('draw','随机生成'))+
    voice(!edge?'这里只有一处，尚无可比较的差异。':(remote?'没有碰 '+id(focus)+' 的任何连线。':'这次改动直接碰到了 '+id(focus)+'。')+
     (delta<0?'在所选范围内，回返计数没有变化。':action()+' 后，第 '+delta+' 步的走法从 '+t[delta]+' 种变成 '+u[delta]+' 种。'))+
    p('橙色数值表示与原记录有别。这里只量出对差异的响应，无法判断有没有谁感到了它。'))
  }
  function split(){
   const list=f?f.pairs.filter(x=>x.start<=L&&(x.prior<0||x.prior>L)):[];
   const active=list[pair];
   set('Focus','<span>'+action()+'</span><span>通过检验的配对 '+list.length+' 组</span>');
   set('Map',map(switched?f.after.rows:rows,{focus:active?.a,other:active?.b,edge}));
   set('Controls',tools(changeMenu()+(edge?pick('switch',switched?'看原结构':'看改动后',switched):'')));
   set('Key','两处都不直接接触改动，改动前的整段计数相同，改动后两边都要有变化，且结果不同。');
   if(!active){
    set('Right',title('没有找到这样的两处')+p('原记录可能已经不同，或差异还没有反映到两处。可以延长读取范围，也可以换一条连线。')+tools(pick('demoSplit','试试同源分化')));return
   }
   const {a,b,split}=active;
   set('Right',title('原本相同的记录在第 '+split+' 步分开')+
    (list.length>1?tools(menu('Pair','比较',list.map((p,i)=>[i,id(p.a)+' 和 '+id(p.b)]),pair)):'')+
    series([['原来',g.traces[a]],[id(a),f.after.traces[a]],[id(b),f.after.traces[b]]],L)+
    stats([f.first[a]+' 步',id(a)+' 首次响应'],[f.first[b]+' 步',id(b)+' 首次响应'])+
    voice('同样是'+action()+'，'+id(a)+' 和 '+id(b)+' 自己的连线都没变。两处留下的痕迹却不同。')+
    p('这个差别来自各自所处的关系。它提供了区分位置的依据，不能说明出现了两位体验者。'))
  }
  function blind(){
   const t=g.traces[focus],r=guess=S.blind(atlas[+back],t.slice(0,L+1),L);
   const certain=r.next.length===1,where=atlas[+back].find(w=>w.rows.length===rows.length&&w.rows.every((x,i)=>x===rows[i]));
   set('Focus','<span>'+(reveal?'实际记录 · '+id(focus):'封存第 '+(L+1)+' 步')+'</span><span>检验范围 2 至 '+L+' 步</span>');
   set('Map',reveal?map(rows,{focus}):bars(t,L));
   set('Controls',tools(pick('reveal',reveal?'重新遮住':'揭开第 '+(L+1)+' 步',reveal)+pick('longer','多读一步',false,L===S.limit)));
   set('Key',reveal?'这次的结构有 '+rows.length+' 个位置。'+(where?'它在同规模目录中排第 '+where.index+'。':'')+'图中字母只作标记。':'输入只有从短到长的计数。不给出大小、起点、连线和下一项的实际数值。');
   const pred=fmt(r.next[0]);
   set('Right',title(r.roots===1?'目录里只剩一类位置':r.worlds===1?'结构已确定，位置仍有歧义':'能预测，却能认出自己吗？')+
    stats([fmt(r.worlds),'相符结构'],[fmt(r.roots),'位置类别'],[r.next.length,'下项可能数'])+
    series([['已知',t]],L)+
    p('第 '+(L+1)+' 步'+(certain?'只可能有 '+em(pred)+' 种走法。':'仍有 '+r.next.length+' 种读数，从 '+fmt(r.next[0])+' 到 '+fmt(r.next[r.next.length-1])+'。'))+
    voice(reveal?'实际有 '+fmt(t[L+1])+' 种走法。'+(certain?'预测吻合。':'现有证据不足以提前选中这个值。'):
     certain?(r.roots>1?'有多种解释，却对下一项给出相同的预测。':'在这个有限目录内，计数限定了结构和位置类别。对称位置仍不可区分。'):'没有唯一的预测。可以多读一步，再试着预测下一项。')+
    tools(pick('toLimit','试着打破这个推断'))+p('筛选由外部程序完成。这里没有给任何位置安装识别器。'))
  }
  function limit(){
   const next=isolated?[...rows,0]:S.leaf(rows,focus);
   const t=g.traces[focus],u=S.inspect(next,back).traces[focus],d=S.firstDiff(t,u,L);
   set('Focus','<span>原有 '+rows.length+' 处 · 新增 '+id(g.n)+'</span><span>从 '+id(focus)+' 读</span>');
   set('Map',map(next,{focus,extra:true}));
   set('Controls',tools(pick('leafOn','接上分枝',!isolated)+pick('isolate','断成孤岛',isolated)));
   set('Key','紫色点是新增的位置。其余位置之间的关系保持不变。'+(g.n===7?'新增后有 8 个位置，已经超出七位置目录。':''));
   set('Right',title(d<0?'不同的结构，完全相同的读数':'第 '+d+' 步暴露了新分枝')+
    series([['原来',t],['新增',u]],L)+
    voice(isolated?'新增的位置与原结构断开，任何从这里出发的路径都到不了它。即使允许立即折返，也无法发现它。':
     back?'沿新边走出去，再原路返回。仅两步就多出一条走法。':
     '进入新分枝后，唯一的出路就是立即折返。禁止这一步，任何从旧位置出发又返回的路径都不可能经过它。')+
    tools(pick('reverse',back?'禁止立即折返':'允许立即折返'))+
    p('即便盲测只剩一个答案，也不能断言回返计数包含了全部现实。换一种读法或扩大目录，就可能出现别的解释。'))
  }
  function survey(){
   const statsByN=S.census(atlas[+back],L),sum=k=>statsByN.reduce((s,r)=>s+r[k],0);
   let chart=txt(255,25,'每种规模中，至少有一处能定位的比例',ice,16);
   statsByN.forEach((r,i)=>{
    const y=58+i*26,ratio=r.unique/r.total;
    chart+=txt(44,y,r.n+' 处',dim,14)+box(86,y-7,299,14,'#1c3048')+
     (ratio?box(86,y-7,299*ratio,14,sea,4):'')+txt(442,y,r.unique+' / '+r.total,ice,14)
   });
   set('Focus','<span>匿名结构 · 共 '+fmt(sum('total'))+' 种</span><span>读到第 '+L+' 步</span>');
   set('Map',svg(chart+txt(255,267,'仅在七个位置以内比较',dim,14)));
   set('Key','定位要求匹配目录中唯一的结构和位置类别。可经重命名互换的位置合并。空结构没有记录。');set('Controls','');
   set('Right',title('有多少结构留下了可分辨的痕迹？')+
    stats([fmt(sum('signal')),'出现回返'],[fmt(sum('apart')),'同度可分'],[fmt(sum('unique')),'可定位'])+
    p('出现回返表示至少有一处的计数不全为零。同度可分表示有两处直接连线数相同，回返计数却不同。三项分别计数，可相互重叠。')+
    p('候选结构最多七个位置。禁止立即折返时，给任一位置接一条无出口的分枝，不会改变旧位置的回返计数。因此较小的结构无法靠这种读法排除更大的结构。')+
    tools(pick('leaf','查看反例'))+voice('这些数字统计的是结构和读法。它们没有衡量意识，也不是感受诞生的概率。'))
  }
  function show(){
   controls();
   for(const b of $('Pages').children)b.setAttribute('aria-pressed',b.dataset.page===page);
   if(!g.n&&page!=='survey'){
    set('Focus','空关系');set('Map',map([]));set('Controls','');set('Key','空结构没有起点，不能把它当成一条全为零的记录。');
    set('Right',title('连沉默的记录也没有')+p('没有任何位置，无法提出从哪里返回的问题。试着与「无回声」的无环结构比较。')+tools(pick('draw','生成差异')));return
   }
   if(!atlas&&(page==='survey'||page==='blind')){
    set('Map','正在核对全部匿名结构…');
    for(const k of ['Focus','Key','Controls','Right'])set(k,'');
    return
   }
   ({trace,split,blind,limit,survey})[page]()
  }
  function go(key){
   page=key;recalc();show()
  }
  function animate(){
   if(timer){pause();return}
   cursor=0;frame();
   root.querySelector('[data-act="play"]').textContent='暂停';
   timer=setInterval(()=>{
    cursor++;frame();
    if(cursor>=route.length-1)pause()
   },530)
  }
  function save(){
   const mode=back?'允许立即折返':'禁止立即折返';
   if(page==='survey'){
    downloadCSV('Genesis-Spark-Census.csv',[['读法','步数','位置数','结构数','出现回返','同度可分','可定位'],
     ...S.census(atlas[+back],L).map(r=>[mode,L,r.n,r.total,r.signal,r.apart,r.unique])]);return
   }
   if(g.n&&page==='blind'){
    downloadCSV('Genesis-Spark-Blind.csv',[['读法','步数','已知计数','匹配结构数','位置类别','下一项可能读数','实际下一项'],
     [mode,L,station(g.traces[focus],L),guess.worlds,guess.roots,guess.next.join(' / '),reveal?g.traces[focus][L+1]:'未揭开']]);return
   }
   const list=[['条件','读法','位置数','差异关系位掩码','位置',...seq(L-1).map(i=>(i+2)+' 步')]];
   function part(name,model){
    if(!model.n)list.push([name,mode,0]);
    model.traces.forEach((t,i)=>list.push([name,mode,model.n,model.rows.join(' '),id(i),...t.slice(2,L+1)]))
   }
   part('原来',g);
   if(g.n&&page==='limit')part(isolated?'增加孤岛':'挂在 '+id(focus),S.inspect(isolated?[...rows,0]:S.leaf(rows,focus),back));
   else if(f)part(action(),f.after);
   downloadCSV('Genesis-Spark.csv',list)
  }
  root.onchange=e=>{
   const t=e.target,v=Number(t.value);
   pause();
   if(t.id==='spxPair')pair=v;
   else{
    if(t.id==='spxMode')back=Boolean(v);
    if(t.id==='spxSite')focus=v;
    if(t.id==='spxL')L=v;
    if(t.id==='spxEdge')edge=t.value.split('').map(Number);
    recalc()
   }
   show();document.getElementById(t.id)?.focus({preventScroll:true})
  };
  root.onclick=e=>{
   const b=e.target.closest('button');
   if(!b||b.disabled)return;
   const k=b.dataset.act;
   if(b.id==='spxSave'){save();return}
   if(b.dataset.page){go(b.dataset.page);return}
   if(k==='play'){animate();return}
   pause();
   if(Object.hasOwn(examples,k)){load(k);show();return}
   if(k==='demoSplit'){load('split');show();return}
   if(k==='toBlind'){go('blind');return}
   if(k==='toLimit'){go('limit');return}
   if(k==='reveal')reveal=!reveal;
   if(k==='longer'){L++;recalc()}
   if(k==='switch')switched=!switched;
   if(k==='apply'){rows=f.after.rows;selected='';recalc()}
   if(k==='leafOn'||k==='isolate')isolated=k==='isolate';
   if(k==='reverse'){back=!back;recalc()}
   if(k==='draw'){
    size=3+Math.floor(Math.random()*5);
    rows=seq(size).map(()=>0);
    for(let i=0;i<size;i++)for(let j=0;j<i;j++)if(Math.random()<.5){rows[i]|=1<<j;rows[j]|=1<<i}
    edge=[0,1];focus=2;selected='';go('trace');return
   }
   show();root.querySelector('[data-act="'+k+'"]')?.focus({preventScroll:true})
  };
  function done(result){atlas=result;if(page==='blind'||page==='survey')show()}
  const calc=genesisCalculator(done,()=>done(jobs()()),jobs);
  load(Object.hasOwn(examples,entry)?entry:'echo');
  if(entry==='survey')page='survey';
  show();calc.send({kind:'run'});
  return {pause,dispose(){pause();calc.stop();root.onclick=root.onchange=null}}
 }
})();
