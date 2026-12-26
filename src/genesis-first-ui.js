(function(){
 'use strict';
 const F=GenesisFirst,$=id=>document.getElementById('fx'+id);
 const sea='#81ecd4',sun='#ffd08b',iris='#c8b0ff',ice='#dceeff',dim='#98b3cf';
 const colors=[sea,sun,iris,'#87c0ff'];
 const letter=i=>'ABCDEFGHIJKLMNOP'[i],number=n=>n.toLocaleString('en-US');
 const items=n=>Array.from({length:n},(_,i)=>i);
 const classes=p=>new Set(p).size;
 const btn=(a,s,active=false,disabled=false)=>'<button data-act="'+a+'"'+(active?' aria-pressed="true"':'')+(disabled?' disabled':'')+'>'+s+'</button>';
 const opt=(i,s)=>'<option value="'+i+'">'+s+'</option>';
 const menu=(id,name,opts)=>'<label>'+name+' <select id="fx'+id+'">'+opts+'</select></label>';
 const p=s=>'<p>'+s+'</p>',em=s=>'<em>'+s+'</em>',title=s=>'<h3>'+s+'</h3>';
 const tools=s=>'<div class="fxTools">'+s+'</div>';
 const stats=(...a)=>'<div class="fxStats">'+a.map(([v,s])=>'<div><b>'+v+'</b>'+s+'</div>').join('')+'</div>';
 const table=(cols,body)=>'<table><thead><tr>'+cols.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+
  body.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const switches=['可空造','可包裹','可合并','空缺作证'];
 const describe=mask=>switches.filter((_,i)=>mask>>i&1).join('、')||'全部撤掉';
 const phases=['没有构造','允许空构造','可以再包一层','允许空缺作证'];
 const detail=[
  '没有给定对象，也没有产生对象的操作。连一个空容器都无从得到。这里的 0 是实验者的记录，世界内部没有这个数字。',
  '第一次引入操作，允许不用材料就形成一个空壳。再做一次仍得到同一种空壳。它已经是一个构造，不能等同于彻底的无。',
  '允许把已有构造包入一层。现在能画出空壳和套壳。若不把缺少回应当证据，从全同的读法出发，仍然分不开它们。',
  '套壳能交出里面的空壳，空壳交不出任何东西。一边能回应，另一边不能。称它们“有”和“无”是事后命名，指内部有无内容。'
 ];
 const path=[0,1,3,11];
 function jobs(){return ()=>[0,1,2,3,4].map(n=>GenesisFirst.census(n))}
 // All coordinates, letters and pigments belong to the external display.
 function svg(w,h,s){
  return '<svg viewBox="0 0 '+w+' '+h+'" aria-hidden="true">'+s+'</svg>'
 }
 function circle(x,y,r,col,w=1,fill='none'){
  return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+col+'" stroke-width="'+w+'" fill="'+fill+'"/>'
 }
 function text(x,y,s,col=ice,sz=13){
  return '<text x="'+x+'" y="'+y+'" fill="'+col+'" font-size="'+sz+'" text-anchor="middle" dominant-baseline="central">'+s+'</text>'
 }
 function shell(rows,i,x,y,r,col){
  const children=rows[i],n=children.length;
  const pen=Math.min(2,r*.22);
  let s=circle(x,y,r,col,pen,col+'10')+circle(x,y,r*.9,col+'45',pen*.6);
  const size=n===1?.56:n===2?.36:.305;
  for(let j=0;j<n;j++){
   const a=j*2*Math.PI/n+(n>2?-Math.PI/4:0);
   const d=n===1?0:n===2?.425:.48;
   s+=shell(rows,children[j],x+r*d*Math.cos(a),y+r*d*Math.sin(a),r*size,col)
  }
  return s
 }
 function setup(mask,rounds){
  const settings={empty:!!(mask&1),wrap:!!(mask&2),merge:!!(mask&4),vacancy:!!(mask&8),rounds};
  const {rows,counts}=F.build(settings),{frames}=F.observe(rows,settings);
  return {rows,counts,frames,levels:frames.map(classes),mask}
 }
 const starts=path.map(mask=>setup(mask,2));
 function card(k){
  const {rows,frames}=starts[k],last=frames.at(-1);
  let picture=rows.length?'':text(110,49,'没有可画的项',dim);
  for(let i=0;i<rows.length;i++)picture+=shell(rows,i,rows.length===1?110:62+96*i,48,33,colors[last[i]]);
  return svg(220,96,picture)
 }
 function marks(probe,a,b,depth,swap){
  const {rows,frames}=probe;
  if(!rows.length)return '<div class="fxBlank">没有构造可供比较</div>';
  const read=frames[depth],different=read[a]!==read[b];
  const single=rows.length===1,words=swap?['有','无']:['无','有'];
  let s='';
  for(const [k,i] of (single?[a]:[a,b]).entries()){
   const x=single?240:123+234*k,col=k&&different?sun:sea;
   s+=circle(x,133,93,col+'21')+circle(x,133,100,col+'0d');
   s+=text(x,20,'构造 '+letter(i),ice,16)+shell(rows,i,x,133,78,col);
   const lab=rows[i].length?rows[i].map(letter).join(' '):'空';
   s+=text(x,252,'内部 · '+lab,col,15);
   if(depth>0)s+=text(x,278,'取名「'+words[+!!rows[i].length]+'」',dim,14)
  }
  if(!single)s+=text(240,133,different?'≠':'∼',different?sun:sea,26);
  return svg(480,302,s)
 }
 function graph(rows,groups,caption,cx){
  const n=rows.length;
  const xy=items(n).map(i=>{
   const a=i*2*Math.PI/n+(n===2?0:Math.PI*.75);
   return [cx+Math.cos(a)*(n===1?0:69),143+Math.sin(a)*(n===1?0:69)]
  });
  let s=text(cx,23,caption,ice,15);
  for(let i=0;i<n;i++)for(const j of rows[i]){
   const [x,y]=xy[i],[u,v]=xy[j];
   let d;
   if(i===j){
    const a=Math.atan2(y-143,x-cx);
    const q=(r,t)=>[x+r*Math.cos(a+t),y+r*Math.sin(a+t)].join(' ');
    d='M'+q(16,-.63)+' C'+q(49,-.67)+' '+q(49,.67)+' '+q(18,.63)
   }else{
    const a=Math.atan2(v-y,u-x),b=rows[j].includes(i)?.31:0;
    const dx=17*Math.cos(a+b),dy=17*Math.sin(a+b);
    d='M'+(x+dx)+' '+(y+dy)+' Q'+((x+u)/2-(v-y)*b*.6)+' '+((y+v)/2+(u-x)*b*.6)+' '+
     (u-21*Math.cos(a-b))+' '+(v-21*Math.sin(a-b))
   }
   s+='<path d="'+d+'" fill="none" stroke="#87aaca" stroke-width="1.5" marker-end="url(#fxArrow)"/>'
  }
  for(const [i,[x,y]] of xy.entries()){
   const col=colors[groups[i]];
   s+=circle(x,y,21,col+'37',1,col+'0d')+circle(x,y,16,col,1.7,'#102033')+text(x,y,letter(i),col,15)
  }
  return s+text(cx,266,classes(groups)+' 类',sea,16)
 }
 function twin(rows,left,right){
  const defs='<defs><marker id="fxArrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="#87aaca"/></marker></defs>';
  return svg(480,292,defs+graph(rows,left,'从全同出发',120)+graph(rows,right,'一种自洽假设',360))
 }
 function account(tree){
  const {from,to,move,answers}=tree;
  const line=letter(from)+' 能交出 '+letter(move)+'，'+letter(to);
  return '<li>'+line+(answers.length?' 的每个回答都能继续分开。<ul>'+answers.map(account).join('')+'</ul>':
   em(' 没有回应。'))+'</li>'
 }
 globalThis.installFirstPanel=function({downloadCSV}){
  const root=document.getElementById('gxFirstPanel');
  const pages={origin:'从无开始',trace:'差异溯源',loop:'循环自洽',study:'穷举检验'};
  const audit=F.audit(),minimal=audit.find(x=>x.minimal).mask;
  const params=new URLSearchParams(location.search);
  let phase=0,page='origin',mask=minimal,rounds=2,a=0,b=1,depth=1,swap=false;
  let probe=setup(mask,rounds),rows=items(4).map(i=>[i]),which=-1,mode='loops';
  let report,error='',started=false;
  const groups=p=>p.map(v=>v+1).join('');
  root.innerHTML='<div id="fxHead"><div id="fxPages">'+Object.entries(pages).map(([k,s])=>'<button data-page="'+k+'">'+s+'</button>').join('')+
   '</div><div id="fxNav"></div></div><div id="fxStatus" role="status"></div>'+
   '<div id="fxGrid"><div id="fxLeft"><div id="fxFocus"></div><div id="fxMap"></div><div id="fxControls"></div><div id="fxKey"></div></div>'+
   '<div id="fxRight"></div></div><div id="fxBase">'+btn('zero','撤掉全部')+btn('min','最小条件')+btn('deep','最深追问')+
   btn('cycles','四个自环')+'<button id="fxSave">导出记录</button></div>'+
   '<details id="fxMethod"><summary>第一道差异从哪里来？哪些东西仍由实验者给出？</summary>'+
   p('零条件只给出一张没有记录的清单，不运行任何产生项的操作。程序自身仍有逻辑、存储和显示。空清单只是对“无输入”的外部记述，绝对的无不能作为一个可计算对象送进程序。')+
   p('构造试验从零项开始。每层保留旧项，按开关允许把零项、单项或多个不同旧项包成新的一项，忽略次序并去重。深度只限制搜索。没有给定粒子、时钟、种子或随机扰动。')+
   p('观察试验起初把全部项归在一类。每次追问，任一方能交出一个内部项，而另一方的每个回答在上一层都与它可区分，双方就能分开。若根本没有回答，是否接受这份证据由“空缺作证”控制。关闭时，必须有实际回答可逐个排除。')+
   p('循环试验另给出最多四行的引用表，允许指向自身。穷举所有划分，同类当且仅当两行指向的类别集合相同，重复指向同类只记一次。满足等式的划分可能有多个。从全同出发能推出的划分单独列出。计数对照额外记录各类的出现次数，因此也能读出零次。')+
   p('所有统计均在有限的构造语言和读法内成立。表中行号用于编辑与枚举，改名后的表也计数。自洽只能说明假设能维持，不能说明它从无中自行发生。')+'</details>';
  function top(status,left,right,nav=''){
   $('Status').innerHTML=status;$('Focus').innerHTML='<b>'+left+'</b>'+em(right);$('Nav').innerHTML=nav
  }
  function origin(){
   const v=starts[phase];
   top('起始材料 '+em('0 项')+'　·　各组独立计算两层　·　比较之前不设任何类别差异',
    '依次放开条件','对照 '+(phase+1)+' / 4',btn('prev','上一步',false,phase===0)+btn('next','下一步',false,phase===3));
   $('Map').innerHTML='<div id="fxCards">'+starts.map((c,i)=>
    '<button data-act="phase-'+i+'" aria-pressed="'+(phase===i)+'"><span>'+phases[i]+'</span>'+card(i)+
    '<small>'+c.rows.length+' 项　·　'+c.levels.at(-1)+' 类</small></button>').join('')+'</div>';
   $('Controls').innerHTML=tools(btn('phase-3','看第一处区分')+btn('inspect','逐层检查这组'));
   $('Key').textContent='轮廓由实验者画出。同色表示这套读法分不开。四格是独立对照，不代表宇宙经历了四个时刻。';
   $('Right').innerHTML=title(phases[phase])+stats([v.counts[0],'初始项'],[v.rows.length,'构造项'],[v.levels.at(-1),'可辨类别'])+
    p(detail[phase])+title('哪一步多了什么？')+
    table(['依次加入','构造数','可辨类'],starts.map((w,i)=>[phase===i?em(phases[i]):phases[i],w.rows.length,w.levels.at(-1)]))+
    p('即使两种形状已画在纸上，追问也要有判据才能读出差异。这一步可以在「差异溯源」里单独关闭。')
  }
  function setProbe(next,limit=rounds){
   mask=next;rounds=limit;probe=setup(mask,rounds);depth=probe.frames.length-1;
   swap=false;a=0;b=probe.rows.length>1?1:0;
   if(depth){
    const last=probe.frames[depth],prior=probe.frames[depth-1];
    outer:for(const i of items(last.length))for(let j=i+1;j<last.length;j++)if(last[i]!==last[j]&&prior[i]===prior[j]){
     a=i;b=j;break outer
    }
   }
  }
  function trace(){
   const {frames,levels,rows:r,counts}=probe,last=frames.length-1;
   const tree=r.length>1?F.proof(r,a,b,frames):null;
   const read=frames[depth],distinct=tree&&depth>=tree.depth;
   top('各层保留的构造数　'+em(counts.join(' → '))+'　　各次追问的类别数　'+em(levels.join(' → ')),
    '从同一类开始',r.length<2?'材料不足':distinct?'已经可辨':'尚不可辨',
    menu('Limit','构造上限',items(5).map(i=>opt(i,i+' 层')).join('')));
   $('Limit').value=rounds;
   $('Map').innerHTML=marks(probe,a,b,depth,swap);
   const opts=r.map((_,i)=>opt(i,letter(i))).join('');
   $('Controls').innerHTML=tools((r.length>1?menu('A','左',opts)+menu('B','右',opts):'')+
    btn('back','少问一层',false,depth===0)+btn('forward','多问一层',false,depth===last)+btn('swap','互换叫法',swap,!depth));
   if($('A')){$('A').value=a;$('B').value=b}
   $('Key').textContent='字母只用来指认构造。内圈表示包入的内容。称呼可以互换，不参与分类。';
   const current=!r.length?'没有输入，也没有产生第一项。':r.length===1?'只有一个构造，无法比较两项。':
    a===b?'两侧选中了同一项。':!tree?'在当前读法下，继续追问也不会把它们分开。':
    distinct?'第 '+tree.depth+' 次追问已足以区分两侧。':'当前回答仍能互相匹配。再追问 '+(tree.depth-depth)+' 层可以分开。';
   $('Right').innerHTML=title('逐一撤掉假设')+'<div id="fxSwitch">'+switches.map((s,i)=>btn('switch-'+i,((mask>>i&1)?'✓ ':'○ ')+s,!!(mask>>i&1))).join('')+'</div>'+
    p('前三项决定能包入零个、一个或多个旧项。最后一项决定对方无法回应能否作证。')+
    stats([r.length,'构造项'],[depth,'已追问层数'],[classes(read),'当前类别'])+
    title('哪一层能分开？')+p(current)+
    (tree&&distinct?'<ul class="fxProof">'+account(tree)+'</ul>':p('比较从全同出发。如果一方交出一项，对方必须交出一项同类的内容才能匹配。'))+
    (!depth?'':p('这里只按有无内部项命名。两侧也可能都有内容，要再看里面才能分清。'))
  }
  function loop(){
   const n=rows.length,partitions=F.fixed(rows);
   const forced=F.observe(rows).frames.at(-1),counted=F.observe(rows,{count:true}).frames.at(-1);
   if(which<0||which>=partitions.length)which=partitions.length-1;
   const choice=partitions[which],actual=classes(forced),assumed=classes(choice);
   const closed=rows.every(r=>r.length);
   top('额外给定一张引用表　·　'+em(closed?'每一行都有回答':'至少有一行无回答')+'　·　忽略重复类别',
    '同一张表，两种推理',actual===assumed?'类别数相同':'假设额外区分了 '+(assumed-actual)+' 类',
    menu('N','行数',[1,2,3,4].map(i=>opt(i,i)).join(''))+btn('self','各指自身')+btn('none','清空引用'));
   $('N').value=n;$('Map').innerHTML=twin(rows,forced,choice);
   $('Controls').innerHTML=tools(menu('Part','自洽分法',partitions.map((z,i)=>opt(i,(i+1)+' · '+groups(z))).join(''))+btn('other','下一种',false,partitions.length===1));
   $('Part').value=which;
   $('Key').textContent='箭头表示一行可以交出哪一项。两边独立着色。相同数字或同色表示同类。比如 1122 表示前两项同类，后两项另成一类。';
   $('Right').innerHTML=title('自己支撑的差别，从哪里来？')+
    stats([actual,'从全同推出的类'],[partitions.length,'自洽分法'],[classes(counted),'允许计数的类'])+
    p(assumed>actual?'右图的区分依靠同一套区分来维持。从左图出发，任意多次追问也推不出这些额外差别。':
     '当前假设与从全同出发的结果一致。'+(partitions.length>1?'可以切换到另一种自洽划分。':'没有其他自洽划分。'))+
    '<div id="fxMatrix" style="--cols:'+n+'"><span></span>'+items(n).map(i=>'<span>'+letter(i)+'</span>').join('')+
    rows.map((r,i)=>'<span>'+letter(i)+'</span>'+items(n).map(j=>'<button data-act="cell-'+i+'-'+j+'" aria-label="'+letter(i)+' 指向 '+letter(j)+'" aria-pressed="'+r.includes(j)+'">'+(r.includes(j)?'●':'·')+'</button>').join('')).join('')+'</div>'+
    p('点格子增删引用，行指向列。计数对照允许分辨“指向同类一次”和“指向同类两次”。')+
    tools(btn('sample-0','只留一行空白')+btn('sample-1','计数揭示差异'))
  }
  const calc=genesisCalculator(x=>{report=x;if(page==='study')show()},msg=>{
   error=msg;started=false;if(page==='study')show()
  },jobs);
  function study(){
   const cases=audit.filter(x=>x.classes>1);
   const rules=mode==='rules';
   top('构造开关 '+em('16 组')+'　·　引用表允许自环，逐项枚举，行号不同的表分别统计',
    rules?'四层构造的所有条件':'每行都有回应的表',rules?'点格子复验':'按表的行数分组',
    btn('loops','引用表',!rules)+btn('rules','构造开关',rules));
   if(rules){
    $('Map').innerHTML='<div id="fxAudit">'+audit.map(v=>'<button data-act="case-'+v.mask+'" aria-pressed="'+(v.classes>1)+'"><b>'+
     items(4).map(i=>v.mask>>i&1?'●':'○').join(' ')+'</b><span>'+v.counts.at(-1)+' 项 · '+v.classes+' 类</span></button>').join('')+'</div>';
    $('Controls').innerHTML=tools(btn('case-'+minimal,'复验最小条件')+btn('case-15','复验全部开启'));
    $('Key').textContent='四个圆依次对应可空造、可包裹、可合并、空缺作证。实心表示开启。绿色格子能推出差异。';
    $('Right').innerHTML=title('最少需要哪些条件？')+
     stats([audit.length,'开关组合'],[cases.length,'可推出差异'],[cases.filter(x=>x.minimal).length,'最小组合'])+
     p('这套语言的最小组合为 '+em(describe(minimal))+'。再去掉其中任何一项，就读不出两类。')+
     table(['撤掉一项','构造数','可辨类'],items(4).filter(i=>minimal>>i&1).map(i=>{
      const c=audit[minimal^(1<<i)];return [switches[i],c.counts.at(-1),c.classes]
     }))+
     p('可合并增加了能构造的样式，却不影响第一道差异是否出现。最小性只针对这里列出的四种开关。');
    return
   }
   if(!report){
    $('Map').innerHTML='<div class="fxBlank">'+(error?'枚举中断':'正在穷举 0 至 4 行的引用表…')+'</div>';
    $('Controls').innerHTML=error?tools(btn('retry','重新计算')):'';
    $('Key').textContent=error;$('Right').innerHTML='';
    if(!started&&!error){started=true;calc.send({kind:'run'})}
    return
   }
   const c=report[4],bars=[['每行都有回应',c.serial,ice],['能自洽地维持多类',c.serialOptional,iris],
    ['允许计数后能分开',c.serialCounted,sun],['仅靠逐层追问能分开',c.serialForced,sea]];
   $('Map').innerHTML='<div id="fxBars">'+bars.map(([k,n,col])=>'<div style="--tone:'+col+'"><div>'+k+'<b>'+number(n)+'</b></div><span><i style="width:'+100*n/c.serial+'%"></i></span></div>').join('')+'</div>';
   $('Controls').innerHTML=tools(btn('example-loop','能自洽的例子')+btn('example-only','只能同类的例子')+btn('example-count','计数的例子'));
   $('Key').textContent='图中后三项均以四行且每行非空的表为范围，可能重叠。允许计数等于加入更强的读法。';
   $('Right').innerHTML=title('没有尽头的追问能分出差异吗？')+
    p('四行表共 '+em(number(c.total))+' 张。有空行的表中，'+number(c.forced-c.serialForced)+' 张能分出至少两类。每行都能继续回答时，结果如下。')+
    table(['行数','每行非空','追问可分','自洽多类','计数可分'],report.slice(1).map(v=>[v.n,number(v.serial),number(v.serialForced),number(v.serialOptional),number(v.serialCounted)]))+
    p('只要每行都有回答，起初所有回答又都同类，每次追问就总能找到匹配。继续问多少层，分类都不会变。')+
    p('同一张表可以容许多种自洽解释。让它们成立，与从全同起点推出它们，是两个问题。')
  }
  function show(){
   for(const b of $('Pages').children)b.setAttribute('aria-pressed',b.dataset.page===page);
   ({origin,trace,loop,study})[page]();
   $('Save').disabled=page==='study'&&mode==='loops'&&!report
  }
  function openRows(r){page='loop';rows=r;which=-1}
  function self(n){openRows(items(n).map(i=>[i]))}
  function action(op,k,j){
   if(op==='zero'){page='origin';phase=0;setProbe(0,2)}
   if(op==='min'||op==='deep'){page='trace';setProbe(op==='min'?minimal:15,op==='min'?2:4)}
   if(op==='cycles')self(4);
   if(op==='prev')phase--;
   if(op==='next')phase++;
   if(op==='phase')phase=k;
   if(op==='inspect'){page='trace';setProbe(path[phase],2)}
   if(op==='switch'){
    const before=[a,b];setProbe(mask^(1<<k));
    if(k===3)[a,b]=before
   }
   if(op==='back')depth--;
   if(op==='forward')depth++;
   if(op==='swap')swap=!swap;
   if(op==='cell'){
    const r=rows[k];
    rows[k]=r.includes(j)?r.filter(x=>x!==j):[...r,j].sort((x,y)=>x-y);which=-1
   }
   if(op==='self')self(rows.length);
   if(op==='none')openRows(rows.map(()=>[]));
   if(op==='other')which=(which+1)%F.fixed(rows).length;
   if(op==='sample')openRows(k?[[0],[0,1],[2],[3]]:[[],[0],[1],[2]]);
   if(op==='rules'||op==='loops')mode=op;
   if(op==='case'){page='trace';setProbe(k,4)}
   if(op==='retry')error='';
   show()
  }
  root.onclick=e=>{
   const b=e.target.closest('button');
   if(!b||b.disabled)return;
   if(b.dataset.page){page=b.dataset.page;show();return}
   if(!b.dataset.act)return;
   const [op,k,j]=b.dataset.act.split('-');
   if(op==='example'){openRows(F.decode(4,report[4].examples[k]));show();return}
   action(op,+k,+j)
  };
  root.onchange=e=>{
   const key=e.target.id.slice(2),v=+e.target.value;
   if(key==='N')self(v);
   if(key==='Part')which=v;
   if(key==='Limit')setProbe(mask,v);
   if(key==='A')a=v;
   if(key==='B')b=v;
   show();$(key)?.focus()
  };
  $('Save').onclick=()=>{
   let result;
   if(page==='study'&&mode==='loops'){
    result=[['行数','有标号表数','每行都有回答','全部表中追问可分','非空行组追问可分','非空行组自洽多类','非空行组计数可分'],
     ...report.map(c=>[c.n,c.total,c.serial,c.forced,c.serialForced,c.serialOptional,c.serialCounted])]
   }else if(page==='study'){
    result=[[...switches,'构造数序列','可辨类','最小条件'],...audit.map(v=>[...items(4).map(i=>v.mask>>i&1),v.counts.join(' / '),v.classes,+v.minimal])]
   }else if(page==='loop'){
    const plain=F.observe(rows).frames.at(-1),counted=F.observe(rows,{count:true}).frames.at(-1);
    result=[['行号','引用','从全同推出','允许计数','自洽方案','假设类别','当前选择'],...F.fixed(rows).flatMap((part,k)=>
     rows.map((r,i)=>[letter(i),r.map(letter).join(' '),plain[i]+1,counted[i]+1,k+1,part[i]+1,+(k===which)]))]
   }else{
    const samples=page==='origin'?starts:[probe];
    result=[['条件','各层构造数','追问深度','可辨类','依次列出各项内容','依次列出各项分类'],...samples.flatMap(c=>c.frames.map((f,i)=>
     [describe(c.mask),c.counts.join(' / '),i,c.levels[i],c.rows.map(r=>'['+r.map(letter).join(' ')+']').join(' '),f.map(x=>x+1).join(' ')]))]
   }
   downloadCSV('Genesis-First-'+page+(page==='study'?'-'+mode:'')+'.csv',result)
  };
  const entry=params.get('first');
  if(entry==='loop')page='loop';
  if(entry==='proof'){page='trace';setProbe(15,4)}
  if(entry==='study')page='study';
  show();
  return {pause(){},dispose(){calc.stop()}}
 }
})();
