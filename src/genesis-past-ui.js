(function(){
 'use strict';
 const P=GenesisPast,sea='#7fedcf',gold='#ffd08a',frost='#ddecff',dim='#94afc9',lilac='#c7b3ff';
 const seq=n=>Array.from({length:n},(_,i)=>i),letters='ABCDEFGHIJK';
 const positions=x=>seq(11).filter(i=>x>>i&1).map(i=>letters[i]).join('、')||'无';
 const tabs={pair:'两个此刻',memory:'记忆核对',rewire:'改动现在',fate:'平行与命运',all:'全部解'};
 const names={natural:'自然接线',wire:'只断 C 到 D',erase:'擦除 C',cut:'阻断 D',rescue:'补回 C'};
 const btn=(k,s,on=false)=>'<button data-past="'+k+'" aria-pressed="'+on+'">'+s+'</button>';
 const h=s=>'<h3>'+s+'</h3>',p=s=>'<p>'+s+'</p>',tools=s=>'<div class="pstTools">'+s+'</div>';
 const em=s=>'<em>'+s+'</em>',warn=s=>'<strong>'+s+'</strong>';
 const stats=items=>'<div class="pstStats">'+items.map(([x,s])=>'<div><b>'+x+'</b>'+s+'</div>').join('')+'</div>';
 const fmt=n=>n.toLocaleString('en-US');
 const text=(x,y,s,c=dim,z=14)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" fill="'+c+'" font-size="'+z+'">'+s+'</text>';
 const dot=(x,y,r,c,b='none',w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+b+'" stroke-width="'+w+'"/>';
 const line=(d,c,w=1)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>';
 const stars=seq(172).map(i=>dot(i*147.51%570,i*i*31.27%300,i%7?.57:1,'#bde6ff66')).join('');
 const paired=v=>v[1]+'、'+v.at(-1);
 const pick=(key,label,items,val)=>'<label>'+label+' <select id="pst'+key+'">'+items.map(([k,s])=>'<option value="'+k+'"'+(k===val?' selected':'')+'>'+s+'</option>').join('')+'</select></label>';
 const pathName=(v,i)=>'解 '+(i+1)+'　'+paired(v);
 const dist=(i,n)=>Math.min(i,n-i);
 function graph(v,info,focus,now,mode){
  const caption='本地状态 '+v[0]+'，相邻两处 '+paired(v)+'，对面 '+v[v.length/2];
  const n=v.length,k=n/2,d=info.direction;
  let g=stars;
  // A closed necklace drawn flat. Only the off-centre record comparison
  // can highlight one side. Both sides remain visible in a tie.
  const at=i=>{
   const j=dist(i,n);
   if(!j)return [45,150];
   if(j===k)return [525,150];
   const u=k===2?.5:(j-1)/(k-2);
   return [68+434*u,(i<k?1:-1)*(Math.pow(2*u-1,2)*23-112)+150]
  };
  for(const sign of [1,-1]){
   let D='';
   for(let j=0;j<=k;j++)D+=(j?' L':'M')+at((n+j*sign)%n).join(' ');
   const c=sign===d?sea:'#486482';
   g+=line(D,c+'14',9)+line(D,c,1.65)
  }
  for(let i=0;i<n;i++){
   const [x,y]=at(i),vivid=v[i]===now,edge=!i||i===k,highlight=i===focus;
   const color=highlight?gold:vivid?lilac:i===k?frost:((i<k?1:-1)===d?sea:dim);
   const r=edge?32:k<=8?14:k<12?10:7;
   const label=(i===0?'此刻':i===k?'对面':(i<k?'上侧':'下侧')+dist(i,n))+' · '+v[i];
   g+='<g data-index="'+i+'" tabindex="0" role="button" aria-label="'+label+'"><title>'+label+'</title>';
   if(edge||vivid||highlight)g+=dot(x,y,r+7,color+'12',color+'66');
   g+=dot(x,y,r,'#0a1729',color,highlight?2:1.3)+dot(x,y,r-3,color+'12');
   if(edge)g+=text(x,y-10,i?'对面':'此刻',color,13)+text(x,y+10,v[i],frost,17);
   else{
    if(k<12)g+=text(x,y,dist(i,n),color,k<=8?14:11);
    if(k<=10)g+=text(x,y+(i<k?-24:24),v[i],(vivid||highlight)?color:frost,14);
    else g+=dot(x,y,2.8,color)
   }
   g+='</g>'
  }
  let title='同一条环上的观察位置',value=v[0],bottom='相邻两处　'+paired(v),color=lilac;
  if(mode==='memory'){
   title='相同的 C 位记录　·　'+info.marks[0];
   value=d?('邻处响应 '+info.signals[d>0?1:n-1]):'不选方向';
   color=d?(info.match?sea:gold):frost;
   bottom=d?(info.match?'记录与邻处吻合':'记录与邻处相反'):'两边得分相同'
  }else if(mode==='rewire'){
   title='现在两边的差异';value=v[1]+' ⊕ '+v[n-1]+' = '+(v[1]^v[n-1]);color=gold;
   bottom='只有满足全部约束的环才会出现'
  }else if(mode==='fate'){
   title='两条路径首次出现相同状态';value='距离 '+info.meet+'　·　'+v[info.meet];color=sea;
   bottom=info.meet<k?'在抵达对面之前相遇':'直到对面才相遇'
  }else if(mode==='all'){
   title='最短重复长度';value=info.period;bottom='整环长度 '+n+'　·　相邻 '+paired(v);color=sea
  }
  g+=text(285,92,d>0?'上侧较吻合':d<0?'下侧较吻合':'两侧相同',d?sea:dim,13)+text(285,119,title,frost,15)+
   text(285,150,value,color,mode==='rewire'?20:25)+text(285,181,bottom,frost,15)+
   text(285,207,'上侧 '+info.plus+'　·　下侧 '+info.minus+'　/　各比较 '+info.tested+' 处',dim,13);
  return '<svg viewBox="0 0 570 300" role="group" aria-label="'+caption+'">'+g+'</svg>'
 }
 globalThis.installPastPanel=function({downloadCSV}){
  const root=document.getElementById('gxPastPanel'),$=k=>document.getElementById('pst'+k);
  const reference=P.create(),pair=reference.solve('natural',78),report=reference.report();
  const entry=new URLSearchParams(location.search).get('past');
  let mode=Object.hasOwn(tabs,entry)?entry:'pair',arm='natural',n=16,pin=78,index=0,focus=0,flip=false;
  let m,v,info,list,scan;
  const sizes=seq(15).map(i=>4+2*i);
  root.innerHTML='<div id="pstHead"><div id="pstPages">'+Object.keys(tabs).map(k=>btn('tab-'+k,tabs[k])).join('')+
   '</div><button data-past="save" id="pstSave">导出全部解</button></div>'+
   '<div id="pstGrid"><div id="pstStage"><div id="pstTitle"></div><div id="pstMap"></div><div id="pstActions"></div>'+
   '<div id="pstDetails"></div></div><div id="pstInfo"></div></div>'+
   '<details id="pstMethod"><summary>这个宇宙预设了什么？怎样检验记忆和逆向因果？</summary>'+
   p('所有位置首尾相连，既没有第一帧，也没有推进世界的时钟。每处有 11 位状态 X。内部电路沿用「我还在」的规则 172、跨距 3，以 T 表示。两层计算得到 Y = T(T(X))。将 Y 的 A 位翻转，对比两次输出，得到响应差异 R(X) = T(Y) ⊕ T(Y ⊕ 1)。电路有计算依赖，环没有指定的时间方向。')+
   p('每一处都要求两个邻居逐位异或等于自己的 R(X)。任取两个相邻状态就能求出整条候选环。首尾两处也要满足方程。标记 1359 是为观察上一轮的自读闭环。对面为 78 是选中的对照案例。可在「全部解」取消限制。镜像合并，重复图样保留。')+
   p('局部检验沿用 A → D → C，背景为 E。C 位能区分当前的两种响应情境。我们另外检验把它当作邻处 A 能否影响 D 的线索是否可靠。逐处比较 C 和两侧邻居的响应，排除所有状态为 1359 的记录端，以较多吻合的一侧作候选过去，平手就不选。其他位置的 C 只是候选线索，未必通过自读检验。评分和标记都不参与求解。')+
   p('检验接线时只改观察点的方程，其他位置不动。只断一根线让响应输出 D 使用未写入前的 C。擦除则让所有输出都使用旧 C。阻断取消第一层的 D 变化。补回只恢复第二层 C。改线后重新求全部解，没有在一条已发生的时间线上改写事件。')+'</details>';
  function calc(){
   m=n===16?reference:P.create(n);
   list=m.solve(arm,pin);
   if(index>=list.length)index=0;
   v=list[index]||null;
   if(flip&&v)v=[v[0],...v.slice(1).reverse()];
   info=v?m.inspect(v,arm):null
  }
  function inspect(){
   const map=$('Map');
   if(!v){
    map.innerHTML='<div class="pstEmpty">没有闭合解<small>这组条件不能同时满足</small></div>';
    $('Details').innerHTML=p('没有符合条件的整体，无法指定某个过去。可以取消对面限制或恢复接线。');return
   }
   map.innerHTML=graph(v,info,focus,m.now,mode);
   const x=v[focus],l=v[(focus+n-1)%n],r=v[(focus+1)%n],loc=focus===0?'此刻':focus===n/2?'对面':(focus<n/2?'上侧':'下侧')+'第 '+dist(focus,n)+' 处';
   const detail=m.detail(x);
   $('Details').innerHTML='<div class="pstRow"><b>'+loc+'　'+x+'</b><span>'+l+' ⊕ '+r+' = '+(l^r)+'</span></div>'+
    '<div class="pstBits">'+seq(11).map(j=>'<span class="'+(x>>j&1?'lit':'')+'">'+letters[j]+'<b>'+(x>>j&1)+'</b></span>').join('')+'</div>'+
    p('此处 C 记录为 '+info.marks[focus]+'，A 对 D 的响应为 '+detail.response+'。'+
     (focus?('此处的两邻差在 '+positions(l^r)+' 位。'):'点选环上的圆点，查看这一处及两侧如何互相约束。'))
  }
  function chooser(){
   let controls='';
   if(list.length>1)controls+=pick('Choice','观察位置',list.map((row,i)=>[i,pathName(row,i)]),index);
   if(v)controls+=btn('mirror','镜像翻转',flip);
   if(mode==='pair'||mode==='memory')controls+=btn('swap','换一个此刻');
   if(mode==='rewire')controls+=btn('pin',pin===null?'固定对面为 78':'取消对面限制');
   return tools(controls)
  }
  function first(){
   return h('两个「我」能有不同的过去吗？')+
    p('在同一个静态环里，状态 1359 出现了两次。它们的 11 位完全一样，内部的自读记录也一样。')+
    '<div class="pstCases">'+pair.map((a,i)=>btn('case-'+i,'<b>此刻'+(i?'乙':'甲')+'</b><span>'+paired(a)+'</span><small>两邻异或 '+(a[1]^a.at(-1))+'</small>',i===index)).join('')+'</div>'+
    p('相邻的两处在 '+em(positions(v[1]^v.at(-1)))+' 位相反。两边一起满足这个现在的约束。换到另一个 1359，周围的事实已经不同。')+
    p('点击「换一个此刻」相当于把同一条环转过四格。翻转整幅图，方程仍然成立。')+
    stats([[report.paths.length,'观察位置与邻域'],[report.worlds,'去重后的整环'],[report.paths.filter(x=>x[8]===78).length,'对面为 78']])+
    tools(btn('tab-memory','这份记忆可靠吗？ ›'))
  }
  function memory(){
   const a=info.direction>0?1:n-1;
   return h('同一份记录，一次对，一次错')+
    p('两处的 C 位都为 1。把它当作对邻处的回忆，它暗示「翻转 A 会改变 D」。先用其余 '+info.tested+' 处判断哪一侧更像过去，再核对这句话。')+
    '<div class="pstCases">'+pair.map((row,i)=>{
     const test=m.inspect(row);
     return btn('case-'+i,'<b>此刻'+(i?'乙':'甲')+'</b><span>记录 1　实测 '+test.signals[1]+'</span>'+(test.match?em('吻合'):warn('相反')),i===index)
    }).join('')+'</div>'+
    p('当前核对的是状态 '+em(v[a])+'。'+(info.match?'翻转 A，D 确实改变。':'翻转 A，D 保持不变。')+'这次对照即使换到另一侧，结果也相同。')+
    stats([[report.oriented,'可分出方向'],[report.paths.length-report.oriented,'两侧打平'],[report.hits+' / '+report.oriented,'有方向且吻合']])+
    p('34 种自然解中有 20 种无法区分方向。C 原本记录本地响应，用它推断邻处有时会出错。这只是一种可检验的记忆类比。')
  }
  function rewire(){
   const prev=m.solve('natural',pin),fresh=list.filter(q=>!m.valid(q));
   return h('只改此刻的一根线，过去还成立吗？')+
    p('保持 1359 不变。'+(pin===null?'对面不设限。':'对面仍固定为 78。')+'只在这里让 D 使用写入前的 C，其他位置保留原来的方程。')+
    '<div class="pstArms"><div><b>接线</b><span>两邻异或</span><span>可行解</span></div>'+P.arms.map(k=>
     btn('arm-'+k,'<b>'+names[k]+'</b><span>'+m.outlet(k)+'</span><span>'+m.solve(k,pin).length+'</span>',arm===k)).join('')+'</div>'+
    stats([[prev.length,'自然解'],[list.length-fresh.length,'仍可保留'],[fresh.length,'新出现']])+
    p(arm==='natural'?'点「只断 C 到 D」，比较新解和自然解。':!list.length?'当前条件无解。取消对面限制，就能看到哪些远处状态允许这次干预。':
     arm==='rescue'?'阻断后只恢复 C，原来的解集完整返回。':
     '这种接线下，'+em(paired(v))+' 可以与此刻共存。把这组数代回原方程，等式不成立。')+
    p('这是整条环的相容条件改变了。它能产生原先没有的解，仍不足以证明信号能传回真实的过去。')
  }
  function fate(){
   const j=info.meet,q=v[j],after=j<n/2?'再往外一格，又分成 '+v[j+1]+' 和 '+v[n-j-1]+'。':'两侧在对面相接。';
   return h('走过不同的路，会回到同一处吗？')+
    p('从同一个 1359 沿两边读。两处的数值相同只表示局部重合。观察它们的邻居，还能看见两条路的差别。')+
    '<div class="pstCompare">'+seq(n/2).map(i=>{
     const k=i+1;
     return btn('distance-'+k,'<span>距 '+k+'</span><b>'+v[k]+'</b><span>'+(v[k]===v[n-k]?em('相同'):'≠')+'</span><b>'+v[n-k]+'</b>',dist(focus,n)===k)
    }).join('')+'</div>'+
    p('距离 '+j+' 时，两边首次同为 '+em(q)+'。'+after)+
    p('34 个观察解里有 '+report.early+' 个在抵达对面之前重合。距离 2 处有 '+report.forced[2].values.length+' 种状态，'+positions(report.forced[2].on|report.forced[2].off)+' 六位没有例外。能确定部分结果，无法据此推出唯一一生。')
  }
  const census=new Map();
  function all(){
   const r=n===16?report:m.report(),at=scan?.n===n?scan:null;
   const natural=r.paths,options=[...new Set(natural.map(a=>a[n/2]))].sort((x,y)=>x-y);
   return h('先求所有解，再看自己在哪里')+
    tools(pick('Size','环长',sizes.map(j=>[j,j]),n)+pick('Pin','对面',[[null,'不限'],...options.map(x=>[x,x])],pin))+
    stats([[natural.length,'固定 1359'],[r.worlds,'整环去重'],[list.length,'筛选后']])+
    p('先固定观察状态，逐一试遍 2,048 种相邻状态。闭合后合并镜像，再将转过位置的相同整环另行去重。')+
    tools(btn('census',at?'已核对全部相邻对':'不指定 1359，穷举全部相邻对'))+
    (at?p('遍历 4,194,304 个有序相邻对，有 '+em(fmt(at.total))+' 个闭合，包含 '+fmt(at.states)+' 种局部状态。其中 '+at.observed+' 个以 1359 为观察位置，镜像合并后为 '+natural.length+' 个。')+
     p('能闭合且通过 A → D → C、背景 E 五项自读检验的状态有 '+(at.cores.join('、')||'零个')+'。'):
     p('也可以去掉观察点限制。这里保留方向和编号来核对数量，不代表有那么多个独立宇宙。'))+
    (v?p('本解最短重复长度为 '+info.period+'。上下翻转后依旧满足同一组方程。'):warn('当前环长容不下这个观察状态。'))
  }
  function show(){
   calc();
   for(const b of $('Pages').children)b.setAttribute('aria-pressed',b.dataset.past==='tab-'+mode);
   $('Title').innerHTML='<b>环长 '+n+'</b><span>'+names[arm]+'　·　'+list.length+' 个解</span>';
   $('Actions').innerHTML=chooser();
   $('Info').innerHTML=({pair:first,memory,rewire,fate,all})[mode]();
   inspect()
  }
  function open(tab){
   const selected=(mode==='pair'||mode==='memory')&&index===1;
   mode=tab;focus=0;n=16;flip=false;index=0;pin=78;arm='natural';
   if(mode==='memory'||mode==='pair')index=selected?1:0;
   if(mode==='rewire')arm='wire';
   if(mode==='fate'){pin=null;index=report.views.findIndex(t=>t.meet===4&&t.period===16);focus=report.views[index].meet}
   if(mode==='all')pin=null;
   show()
  }
  function save(){
   const data=[['环长','接线','对面限制','解','最短重复','上侧吻合','下侧吻合','计分数','候选过去','记录吻合','首次相同距离',...seq(n).map(j=>'位置'+j)]];
   list.forEach((q,i)=>{
    const a=m.inspect(q,arm);
    data.push([n,names[arm],pin??'不限',i+1,a.period,a.plus,a.minus,a.tested,a.direction>0?'上':a.direction<0?'下':'平手',a.match===null?'未知':+a.match,a.meet,...q])
   });
   if(!list.length)data.push([n,names[arm],pin??'不限','无解']);
   downloadCSV('Genesis-Past-'+n+'-'+arm+'.csv',data)
  }
  root.onchange=e=>{
   const id=e.target.id,z=e.target.value;
   if(id==='pstChoice')index=+z;
   else if(id==='pstSize'){n=+z;pin=null;index=0;scan=census.get(n)}
   else if(id==='pstPin'){pin=z==='null'?null:+z;index=0}
   else return;
   focus=0;flip=false;show();document.getElementById(id)?.focus({preventScroll:true})
  };
  root.onkeydown=e=>{
   if((e.key==='Enter'||e.key===' ')&&e.target.closest('[data-index]')){
    e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))
   }
  };
  root.onclick=e=>{
   const el=e.target.closest('[data-index],[data-past]');
   if(!el)return;
   if(el.dataset.index!==undefined){
    focus=+el.dataset.index;inspect();
    $('Map').querySelector('[data-index="'+focus+'"]').focus({preventScroll:true});
    if(mode==='fate')root.querySelectorAll('[data-past^="distance-"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.past==='distance-'+dist(focus,n)));
    return
   }
   const key=el.dataset.past,[action,val]=key.split('-');
   if(action==='save'){save();return}
   if(action==='tab'){open(val);return}
   if(action==='mirror'){flip=!flip;focus=(n-focus)%n}
   if(action==='arm'){arm=val;focus=index=0;flip=false}
   if(action==='pin'){pin=pin===null?78:null;index=focus=0;flip=false}
   if(action==='case'||action==='swap'){index=action==='case'?+val:1-index;focus=0}
   if(action==='distance')focus=+val;
   if(action==='census'){
    if(!census.has(n))census.set(n,m.census());
    scan=census.get(n)
   }
   show();
   root.querySelector('[data-past="'+key+'"]')?.focus({preventScroll:true})
  };
  open(mode);
  return {pause(){},dispose(){root.onclick=root.onchange=root.onkeydown=null}}
 }
})();
