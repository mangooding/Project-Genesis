(function(){
 'use strict';
 const S=GenesisWe,$=id=>document.getElementById('wex'+id);
 const sea='#81efd4',ice='#e1eeff',sun='#ffcd88',iris='#cab4ff',dim='#9eb4cf';
 const id=i=>'ABCDEFGH'[i],seq=n=>Array.from({length:n},(_,i)=>i);
 const bits=S.bits,names=m=>bits(m).map(id).join('')||'∅';
 const pick=(k,s,on=false,disabled=false)=>'<button data-act="'+k+'"'+(on?' aria-pressed="true"':'')+(disabled?' disabled':'')+'>'+s+'</button>';
 const p=s=>'<p>'+s+'</p>',em=s=>'<em>'+s+'</em>',title=s=>'<h3>'+s+'</h3>',tools=s=>'<div class="wexTools">'+s+'</div>';
 const stats=(...a)=>'<div class="wexStats">'+a.map(([n,s])=>'<div><b>'+n+'</b>'+s+'</div>').join('')+'</div>';
 const menu=(k,label,options,v)=>'<label>'+label+' <select id="wex'+k+'">'+options.map(([i,s])=>'<option value="'+i+'"'+(i===v?' selected':'')+'>'+s+'</option>').join('')+'</select></label>';
 const table=(cols,rows)=>'<table><thead><tr>'+cols.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const txt=(x,y,s,c=ice,z=15)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" font-size="'+z+'" fill="'+c+'">'+s+'</text>';
 const dot=(x,y,r,c,d=1,fill='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+c+'" stroke-width="'+d+'" fill="'+fill+'"/>';
 const box=(x,y,w,h,c,r=5)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+r+'"/>';
 const sky=seq(165).map(i=>dot(i*137.71%510,i*i*31.273%284,i%6?.57:1,'none',0,'#c4d8fd55')).join('');
 function svg(s){return '<svg focusable="false" viewBox="0 0 510 284">'+sky+s+'</svg>'}
 const palette=[sea,iris,'#ff9fbc','#87c6ff','#84f1fa','#adf08d','#ed9efe','#fff7b3'];
 const tint=j=>palette[j%palette.length],ink=(s,c)=>'<span style="color:'+c+'">'+s+'</span>';
 const badge=(j,m)=>ink('◆ '+names(m),tint(j));
 const steps=(m,i)=>(m>>i)&1;
 const presets={
  voice:['共享一刻',[142,13,11,119,104,88,56,1]],
  twin:['对称双生',[14,13,11,119,104,88,56,0]],
  bridge:['边界合拢',[142,13,27,119,108,88,56,1]],
  scale:['两种尺度',[14,13,59,55,44,28]],
  ring:['无主之环',[130,5,10,20,40,80,160,65]],
  empty:['空白',[]]
 };
 // Layout is a display option only. Input and all tests use the bit rows.
 function positions(n,circular){
  if(n===8&&!circular)return [[93,142],[159,54],[159,230],[255,142],[351,230],[417,142],[351,54],[36,51]];
  if(n===6&&!circular)return [[76,88],[76,196],[255,59],[255,225],[434,196],[434,88]];
  return seq(n).map(i=>{
   const a=2*Math.PI*i/n-Math.PI/2;
   return [255+198*Math.cos(a),142+108*Math.sin(a)]
  })
 }
 function link(a,b,c,w=1,dash=''){
  return '<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+c+'" stroke-linecap="round" stroke-width="'+w+'" stroke-dasharray="'+dash+'"/>'
 }
 function graph(g,focus,circular,plain,round,ghost){
  if(!g.n)return svg(txt(255,122,'∅',sea,37)+txt(255,173,'没有体验，也没有视角',dim,17));
  const xy=positions(g.n,circular),refined=round!==null;
  let field='',edges='',nodes='';
  for(const [i,m] of g.rows.entries()){
   for(const j of bits(m))if(j>i){
    const witness=g.families.findIndex(f=>f.some(mask=>steps(mask,i)&&steps(mask,j)));
    const color=witness<0||plain||refined?dim:tint(witness);
    const strong=!(plain||refined||witness<0);
    if(strong)field+=link(xy[i],xy[j],color+'0a',51)+link(xy[i],xy[j],color+'18',12);
    edges+=link(xy[i],xy[j],strong?color+'b2':'#88afd0a6',strong?1.8:1.35,!strong&&!plain&&!refined?'5 6':'')
   }
  }
  xy.forEach(([x,y],i)=>{
   const homes=g.views[i].homes,marked=i===focus;
   const c=refined?tint(g.colors[round][i]):plain?ice:homes.length>1?sun:homes.length?tint(homes[0]):dim;
   if(!plain&&!refined&&homes.length)field+=dot(x,y,37,'none',0,c+'0c')+dot(x,y,29,'none',0,c+'15');
   nodes+='<g class="wexPoint" role="button" tabindex="0" aria-label="选择体验 '+id(i)+'" aria-pressed="'+marked+'" data-node="'+i+'">'+
    '<title>体验 '+id(i)+' · 与 '+names(g.rows[i])+' 重叠</title>'+dot(x,y,26,'none',0,'transparent')+
    (marked?'<circle cx="'+x+'" cy="'+y+'" r="25" fill="none" stroke="#fff2cb" stroke-width="1.6" stroke-dasharray="4 4"/>':'')+
    dot(x,y,19,c,1.6,'#0d1a2a')+dot(x,y,16,c+'60',.7,c+'16')+txt(x,y,id(i),c,17)+
    (refined?dot(x+15,y-14,9,'#0b192b',1,c)+txt(x+15,y-14,g.colors[round][i]+1,'#0d1929',12):'')+
    (i===ghost?link([x-16,y+16],[x+16,y-16],sun,2):'')+'</g>'
  });
  return svg(field+edges+nodes)
 }
 function surveyChart(data){
  const total=data.reduce((s,r)=>s+r.total,0);
  let a=txt(255,28,'无标号的重叠结构 · '+total+' 种',ice,18);
  for(const [i,r] of data.entries()){
   let x=94;
   const y=57+i*25;
   a+=txt(47,y,r.n+' 段',dim,14);
   for(const [v,c] of [[r.zero,'#65849f'],[r.one,sea],[r.many,iris]]){
    const w=330*v/r.total;
    if(w)a+=box(x,y-7,w,14,c,1);
    x+=w
   }
   a+=txt(466,y,r.total,ice,14)
  }
  return svg(a+txt(108,265,'没有视角',dim)+txt(255,265,'一个视角',sea)+txt(395,265,'多个视角',iris))
 }
 function jobs(){return ()=>GenesisWe.study()}

 globalThis.installWePanel=function({downloadCSV}){
  const root=document.getElementById('gxWePanel');
  const pages={self:'谁是我',other:'谁是你',edit:'改变重叠',loss:'边界检验',survey:'穷举'};
  const entry=new URLSearchParams(location.search).get('we');
  let page=Object.hasOwn(pages,entry)?entry:'self',g,focus,k,circular=false,raw=false,cut=false,
   sample,round,pair,prev=null,data,note='',size=8;
  root.innerHTML='<div id="wexHead"><div id="wexPages">'+Object.entries(pages).map(([key,label])=>
   '<button data-page="'+key+'">'+label+'</button>').join('')+'</div><div id="wexNav"></div></div>'+
   '<div id="wexStatus" role="status"></div><div id="wexGrid"><div id="wexLeft"><div id="wexFocus"></div>'+
   '<div id="wexMap"></div><div id="wexControls"></div><div id="wexKey"></div></div>'+
   '<div id="wexRight"></div></div><div id="wexBase"></div>'+
   '<details id="wexMethod"><summary>什么算一个视角？哪些条件仍由我们指定？</summary>'+
   p('输入只有 0 至 8 段可以相互重叠的体验。字母供查阅，连线表示两段体验有重叠。没有预先分配主人、人数、时间顺序或共同中心。图上距离不参与计算。')+
   p('采用团渗流方法。任选 k 段体验，若每两段都有重叠，它们就能互相印证。每次只替换其中一段，仍旧两两重叠，就把这两种组合连起来。能这样一路替换的所有组合，合起来称为一个候选视角。门槛 k 默认是 3，可改成 4 至 8。')+
   p('一个视角能否与另一个区分，另用邻居信息检验。每段体验起初都拿到同一个标记。每一轮只看原标记和邻居标记的种类、数量，完全相同的仍用同一标记。直到没有哪一类能再细分。两组标记分布相同，只表示这项检验无法分辨。')+
   p('“我”和“你”是选中体验之后的条件读法。拿掉某段体验后重新寻找全部视角，检验余下成员能否恰好再成一组。即使通过，也不能据此断言出现了主观感受或跨时刻持续的自我。')+'</details>';
  function compute(rows){
   g=S.inspect(rows,k);round=0;pair=0;raw=cut=false;
   focus=g.n?Math.max(0,Math.min(focus,g.n-1)):-1
  }
  function load(key){
   const rows=presets[key][1];
   sample=key;size=rows.length;focus=3;k=3;prev=null;circular=key==='ring';note='';
   compute(rows)
  }
  const sum=key=>data.reduce((s,r)=>s+r[key],0);
  const voice=s=>'<div class="wexVoice">'+s+'</div>';
  const bands=(a,fn)=>'<div class="wexBands">'+a.map(fn).join('')+'</div>';
  function toggle(i,j){
   const m=g.rows.slice();
   m[i]^=1<<j;m[j]^=1<<i;
   return m
  }
  function revise(rows,msg){
   const old=g.groups.length;
   prev={rows:g.rows,focus,sample};sample='';compute(rows);
   note=msg+'。视角数 '+old+' → '+g.groups.length+'。'
  }
  function offer(i,j){
   return pick('edge-'+i+'-'+j,(steps(g.rows[i],j)?'断开 ':'连接 ')+id(i)+'—'+id(j))
  }
  function shortcuts(){
   return g.n===8?offer(0,7)+offer(2,4):''
  }
  function drawing(model=g){
   const refine=page==='other';
   $('Focus').innerHTML='<span>'+(refine?'第 '+round+' 轮 · '+new Set(g.colors[round]).size+' 类标记':
    cut?'暂时移去 '+id(focus):raw?'原始重叠关系':model.cells.length+' 个互相印证的组合')+'</span><span>'+
    (refine?'标记只取决于邻居信息':model.groups.length+' 个候选视角')+'</span>';
   $('Map').innerHTML=graph(model,focus,circular,raw,refine?round:null,cut?focus:-1);
   const layout=pick('layout',circular?'恢复排布':'换成圆排',circular);
   const toggle=pick('raw',raw?'显示视角':'只看重叠',raw);
   $('Controls').innerHTML=tools(refine?pick('back','上一轮',false,!round)+
    pick('step','下一轮',false,round===g.colors.length-1)+pick('end','看到稳定',false,round===g.colors.length-1):
    page==='loss'?pick('cut',cut?'放回 '+id(focus):'暂时移去 '+id(focus),cut)+layout:
    (model.n?toggle+layout+(page==='self'?pick('change','编辑连线'):''):''));
   $('Key').innerHTML=refine?'小数字是本轮标记。同号表示这轮收到的信息相同。编号不跨轮比较。':
    !model.n?'从空白开始，可以在「改变重叠」中逐段加入体验。':
    raw?'每个点是一段体验，每条线表示两段体验重叠。换位置不会改变结果。':
    '点选字母进入一段体验。'+em('同色实线')+' 属于同一视角，'+ink('金色点',sun)+' 由多个视角共享，灰色点暂无归属。'
  }
  function self(){
   drawing();
   const v=g.views[focus],n=v?.homes.length||0;
   const intro=!g.n?'没有可供发问的体验':n>1?'从 '+id(focus)+' 出发，谁是「我」？':
    n?'从 '+id(focus)+' 出发，我的边界在哪里？':id(focus)+' 能独自构成一个「我」吗？';
   const others=g.groups.filter(m=>!steps(m,focus)&&(m&v.inside));
   const answer=!n?(g.n?'这段体验没有落入任何候选视角。允许它保留无主状态。':'此处没有默认的观察者。'):
    n>1?'我能确定的只有 '+names(v.inside)+'。'+names(v.maybe)+' 是否属于我，取决于沿哪一个视角读下去。':
    '从这里读，'+names(v.inside)+' 可以称为「我」。'+(others.length?'经由 '+names(others.reduce((m,x)=>m|x,0)&v.inside)+
     ' 还能接触另一个视角。':'这里没有与我共享体验的其他视角。');
   $('Right').innerHTML=title(intro)+stats([g.groups.length,'候选视角'],[g.shared,'共享体验'],[g.free,'无主体验'])+
    (g.groups.length?'<div class="wexScroll">'+table(['视角所含体验','印证组合',id(focus)+' 在其中？'],
     g.groups.map((m,j)=>[badge(j,m),g.families[j].length,steps(m,focus)?'是':'否']))+'</div>':
     p('要有至少 '+k+' 段体验两两重叠，才有第一组相互印证的证据。'))+
    voice(answer)+
    (v&&n?bands([['一定在内',v.inside],['归属未定',v.maybe],['一定在外',v.outside]],([s,m])=>'<div>'+s+'<b>'+names(m)+'</b></div>'):'')+
    (g.n===8?tools(shortcuts()):'')
  }
  function other(){
   drawing();
   const pairs=g.pairs,pairing=pairs[pair];
   const menuPair=pairs.length>1?menu('Pair','比较',pairs.map(({a,b},i)=>[i,names(g.groups[a])+' / '+names(g.groups[b])]),pair):'';
   const start=p('所有体验起初都用同一个标记。每轮只比较原标记和邻居送来的标记。看这两个视角的标记分布会不会出现差异。');
   if(!pairing){
    $('Right').innerHTML=title('这里没有两个视角可以比较')+start+tools(pick('twins','试试对称双生'));return
   }
   const {a,b,shared,split}=pairing,visible=split>=0&&round>=split;
   const result=visible?split===0?'两个视角包含的体验数量已不同。':'到第 '+split+' 轮，两个视角的标记分布第一次不同。':
    round===g.colors.length-1?'标记已经稳定。两组体验有不同成员，靠这种信息仍分不出彼此。':'这一轮，两组的标记分布仍相同。继续传递邻居信息试试。';
   $('Right').innerHTML=title('抹掉名字，还能分清彼此吗？')+menuPair+start+
    table(['视角','本轮标记分布'],[a,b].map(j=>[badge(j,g.groups[j]),g.signs[j][round].split(',').map(x=>Number(x)+1).join(' · ')]))+
    voice(result)+p((shared?'两边共享 '+names(shared):'两边没有共享体验')+'。两边各自独有 '+
     names(g.groups[a]^shared)+' 和 '+names(g.groups[b]^shared)+'。')+
    (g.n===8?tools(offer(0,7))+p('只改 A 与 H 的重叠，再点「看到稳定」。'): '')
  }
  function edit(){
   drawing();
   const v=g.views[focus];
   const evidence=v?g.cells.filter(m=>steps(m,focus)).map(names):[];
   $('Right').innerHTML=title(v?'哪些体验和 '+id(focus)+' 重叠？':'先加入一段体验')+
    (v?p('点图上的字母选中体验。下方亮起的字母与它有重叠，点一次就能连上或断开。')+
    '<div id="wexEdges">'+seq(g.n).filter(i=>i!==focus).map(i=>pick('wire-'+i,id(i),steps(g.rows[focus],i))).join('')+'</div>':
     p('只加入一段体验不会自动产生视角。'))+
    tools(pick('append','加一段体验',false,g.n===8)+pick('undo','撤销上次修改',false,!prev))+
    (v?title('包含 '+id(focus)+' 的印证组合')+voice(evidence.length?evidence.join('　'):'尚无组合。'):'')+
    p('每一组里的 '+k+' 段体验都两两重叠。如果两组只换了一段，就能接续。把所有能接续的组合连起来，读出视角。')+
    tools(menu('Size','随机抽取',seq(9).map(i=>[i,i+' 段']),size)+pick('draw','独立抽取重叠'))+
    p('每对体验独立地以一半机会重叠，保留第一次抽取的结果。')
  }
  function loss(){
   if(!g.n){drawing();$('Right').innerHTML=title('没有可以移去的体验');return}
   const bit=1<<focus;
   const after=S.inspect(g.rows.map((m,i)=>i===focus?0:m&~bit),k),kept=S.loss(g.rows,k);
   drawing(cut?after:g);
   const affected=g.views[focus].homes;
   $('Right').innerHTML=title('少了 '+id(focus)+'，边界还能维持吗？')+
    p('逐一断开每段体验与其余体验的全部重叠，再重新计算。如果留下的成员恰好仍是一个完整视角，记一次通过。')+
    (g.groups.length?'<div class="wexScroll">'+table(['原视角','移去哪段能通过','通过次数'],g.groups.map((m,j)=>
     [badge(j,m),names(kept[j]),bits(kept[j]).length+' / '+bits(m).length]))+'</div>':'')+
    voice((cut?'移去后':'若移去 '+id(focus))+'，视角数 '+g.groups.length+' → '+after.groups.length+'。'+
     (affected.length?'涉及的 '+affected.length+' 个视角中，'+affected.filter(i=>kept[i]&bit).length+' 个通过。':'该体验原本没有归属。'))+
    p('同一份原始记录，提高互相印证的门槛会怎样？')+
    '<div id="wexScale">'+seq(6).map(i=>pick('k-'+(i+3),(i+3)+' 段<b>'+S.inspect(g.rows,i+3).groups.length+' 组</b>',k===i+3)).join('')+'</div>'
  }
  function survey(){
   $('Focus').textContent='每种重叠结构只计一次 · 门槛固定为 3 段';
   $('Controls').innerHTML='';
   $('Key').textContent='横条是同一规模下的比例。右侧为这一规模的结构总数。字母互换后相同的重叠结构合为一种。';
   if(!data){$('Map').textContent='正在核对全部匿名结构…';$('Right').innerHTML='';return}
   $('Map').innerHTML=surveyChart(data);
   $('Right').innerHTML=title('从空白到七段体验')+
    stats([sum('zero'),'没有视角'],[sum('one'),'单一视角'],[sum('many'),'多个视角'])+
    table(['全部 '+sum('total')+' 种结构中','结构数'],[
     ['有体验落在多个视角内',sum('shared')],['有两个视角可由标记区分',sum('distinct')],['有视角可承受任一成员缺失',sum('robust')]])+
    p('上表三项可重叠。最后一项要求每次只移去一段，余下成员每次都能恰好组成完整视角。')+
    voice('最早出现两个视角的规模是 '+data.find(r=>r.many).n+' 段体验。统计反映这个有限模型中的结构种类，不能解释成意识诞生的概率。')
  }
  function show(){
   const census=page==='survey';
   for(const b of $('Pages').children)b.setAttribute('aria-pressed',b.dataset.page===page);
   $('Nav').innerHTML=census?'':(g.n?menu('Anchor','体验',seq(g.n).map(i=>[i,id(i)]),focus):'')+
    menu('K','印证门槛',seq(6).map(i=>[i+3,(i+3)+' 段']),k);
   const hint={self:'点不同的体验，看看从哪里能说出「我」。',other:'不使用字母或视角归属来生成标记。',edit:'只改重叠关系，所有归属重新计算。',loss:'检验时保留原始记录，可随时放回。'};
   $('Status').innerHTML=census?'使用「静止宇宙」的匿名结构目录，重新寻找视角。':
    '<span>'+g.n+' 段体验 · '+g.rows.reduce((s,m)=>s+bits(m).length,0)/2+' 处重叠</span><span>'+(note||hint[page])+'</span>';
   $('Base').innerHTML='示例 '+Object.entries(presets).map(([key,[label]])=>pick(key,label,!census&&sample===key)).join('')+
    '<button id="wexSave"'+(census&&!data?' disabled':'')+'>'+(census?'导出统计':'导出记录')+'</button>';
   ({self,other,edit,loss,survey})[page]()
  }
  function go(key){
   page=key;raw=cut=false;round=pair=0;note='';show()
  }
  function choose(i){
   focus=i;note='';show()
  }
  function scale(value){
   k=value;const old=g.groups.length;
   compute(g.rows);
   note='保持重叠不变，门槛设为 '+k+' 段。视角数 '+old+' → '+g.groups.length+'。'
  }
  function save(){
   if(page==='survey'){
    downloadCSV('Genesis-We-Census.csv',[['体验数','无标号结构','没有视角','单一视角','多个视角','有共享体验','有可区分视角','有耐受单次缺失的视角'],
     ...data.map(r=>[r.n,r.total,r.zero,r.one,r.many,r.shared,r.distinct,r.robust])]);return
   }
   const core=S.loss(g.rows,k);
   const lines=[['体验数量','印证门槛','体验','重叠位掩码','重叠对象','候选视角','一定在内','归属未定','一定在外','标记演变']];
   if(!g.n)lines.push([0,k]);
   g.views.forEach((v,i)=>lines.push([g.n,k,id(i),g.rows[i],names(g.rows[i]),v.homes.map(j=>names(g.groups[j])).join('/'),
    ...[v.inside,v.maybe,v.outside].map(x=>v.homes.length?names(x):''),g.colors.map(c=>c[i]+1).join(' → ')]));
   lines.push([],['视角成员','印证组合','移去仍通过的成员']);
   g.groups.forEach((m,j)=>lines.push([names(m),g.families[j].map(names).join(' '),names(core[j])]));
   lines.push([],['视角一','视角二','共享体验','首次区分轮次']);
   for(const {a,b,shared,split} of g.pairs)lines.push([names(g.groups[a]),names(g.groups[b]),names(shared),split<0?'未区分':split]);
   downloadCSV('Genesis-We.csv',lines)
  }
  root.onchange=e=>{
   const t=e.target,value=Number(t.value);
   if(t.id==='wexAnchor')choose(value);
   if(t.id==='wexK'){scale(value);show()}
   if(t.id==='wexPair'){pair=value;show()}
   if(t.id==='wexSize')size=value;
   document.getElementById(t.id)?.focus({preventScroll:true})
  };
  root.onkeydown=e=>{
   const b=e.target.closest('[data-node]');
   if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();b.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
  };
  root.onclick=e=>{
   const b=e.target.closest('button,[data-node]');
   if(!b||b.disabled)return;
   const {node,act:k0,page:key}=b.dataset;
   if(node!==undefined){choose(Number(node));root.querySelector('[data-node="'+node+'"]')?.focus({preventScroll:true});return}
   if(key){go(key);return}
   if(b.id==='wexSave'){save();return}
   if(!k0)return;
   if(Object.hasOwn(presets,k0)){load(k0);go(k0==='empty'?'edit':'self');return}
   if(k0==='twins'){load('twin');go('other');return}
   if(k0==='change'){go('edit');return}
   const [action,i,j]=k0.split('-');
   note='';
   if(action==='layout')circular=!circular;
   if(action==='raw')raw=!raw;
   if(action==='cut')cut=!cut;
   if(action==='back')round--;
   if(action==='step')round++;
   if(action==='end')round=g.colors.length-1;
   if(action==='k')scale(Number(i));
   if(action==='edge'||action==='wire'){
    const a=action==='wire'?focus:+i,b=action==='wire'?+i:+j;
    revise(toggle(a,b),(steps(g.rows[a],b)?'断开 ':'接通 ')+id(a)+'—'+id(b))
   }
   if(action==='append'){
    revise([...g.rows,0],'加入一段没有重叠的体验');focus=g.n-1;size=g.n
   }
   if(action==='draw'){
    const m=seq(size).map(()=>0);
    for(let a=0;a<size;a++)for(let b=0;b<a;b++)if(Math.random()<.5){m[a]|=1<<b;m[b]|=1<<a}
    revise(m,'重新抽取重叠');circular=true
   }
   if(action==='undo'&&prev){
    focus=prev.focus;sample=prev.sample;size=prev.rows.length;compute(prev.rows);prev=null;note='已恢复上一次修改前的重叠关系。'
   }
   show();
   root.querySelector('[data-act="'+k0+'"]')?.focus({preventScroll:true})
  };
  function done(r){data=r;if(page==='survey')show()}
  const calc=genesisCalculator(done,()=>done(jobs()()),jobs);
  load(Object.hasOwn(presets,entry)?entry:'voice');
  if(entry==='empty')page='edit';
  show();calc.send({kind:'run'});
  return {pause(){},dispose(){calc.stop();root.onclick=root.onchange=root.onkeydown=null}}
 }
})();
