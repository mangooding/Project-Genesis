(function(){
 'use strict';
 const F=GenesisLogic,$=id=>document.getElementById('lgx'+id);
 const range=n=>Array.from({length:n},(_,i)=>i);
 const letter=i=>'ABCDE'[i],fmt=n=>n.toLocaleString('en-US'),hex=i=>i.toString(16).toUpperCase();
 const bits=i=>i.toString(2).padStart(4,'0');
 const hue=['#a5b9d3','#7aead0','#ffbd86','#d2a8ff'];
 const status=['沉默','仅支持','仅反对','冲突'],mark=['·','＋','−','±'];
 const names=['常 0','与','x 且非 y','x','y 且非 x','y','异或','或','或非','同值','非 y','y 蕴含 x','非 x','x 蕴含 y','与非','常 1'];
 const tone=(i,s)=>'<span style="color:'+hue[i]+'">'+s+'</span>';
 const btn=(k,s,on=false,off=false)=>'<button data-act="'+k+'"'+(on?' aria-pressed="true"':'')+(off?' disabled':'')+'>'+s+'</button>';
 const opt=(i,s)=>'<option value="'+i+'">'+s+'</option>';
 const menu=(key,title,s)=>'<label>'+title+' <select id="lgx'+key+'">'+s+'</select></label>';
 const line=s=>'<div class="lgxTools">'+s+'</div>',p=s=>'<p>'+s+'</p>',em=s=>'<em>'+s+'</em>',title=s=>'<h3>'+s+'</h3>';
 const stats=(...a)=>'<div class="lgxStats">'+a.map(([n,s])=>'<div><b>'+n+'</b>'+s+'</div>').join('')+'</div>';
 const table=(head,rows)=>'<table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const wrap=s=>'<div class="lgxInset">'+s+'</div>';
 function jobs(){return ()=>[GenesisLogic.survey(2),GenesisLogic.survey(3)]}
 function formula(g,id){
  const lines=[],refs=new Map([[0,'x'],[1,'y']]);
  function read(k){
   if(refs.has(k))return refs.get(k);
   const {left,right,values,depth}=g.nodes[k],l=read(left),r=read(right);
   const ref='t'+(lines.length+1);
   lines.push([ref,l+' ⋄ '+r,values.map(letter).join(' '),depth]);refs.set(k,ref);return ref
  }
  const last=read(id);return {last,lines}
 }
 globalThis.installLogicPanel=function({downloadCSV}){
  const root=document.getElementById('gxLogicPanel');
  const pages={raw:'冲突现场',lang:'表达边界',make:'运算生成',test:'推理检验',all:'穷举'};
  let w,ids,seed,origin,edited,page='raw',selected=3,l=0,r=1,a,b,g,check,code=1,law=0;
  let reports,waiting=false,err='',scale=3;
  root.innerHTML='<div id="lgxHead"><div id="lgxPages">'+Object.entries(pages).map(([k,s])=>'<button data-page="'+k+'">'+s+'</button>').join('')+
   '</div><div id="lgxNav"></div></div><div id="lgxStatus" role="status"></div>'+
   '<div id="lgxGrid"><div id="lgxLeft"><div id="lgxFocus"></div><div id="lgxMap"></div><div id="lgxControls"></div><div id="lgxKey"></div></div>'+
   '<div id="lgxRight"></div></div><div id="lgxBase">'+btn('reset','恢复示例')+btn('silent','沉默的两态')+
   btn('indirect','借道第三态')+btn('broken','看一条反例')+'<button id="lgxSave">导出记录</button></div>'+
   '<details id="lgxMethod"><summary>逻辑从哪里来？哪些条件是人给的？</summary>'+
   p('实验保留有限状态、一次确定的二元组合、两路独立的信号和初始词汇。组合时不查看信号，不删除冲突、沉默或说不出的状态。把两个通道解释成支持与反对是外部约定。示例种子 8071 是为同时展示四种信号、无法命名和无法区分而挑选的。可自行换种子、改表、改读数。')+
   p('表达试验只允许用初始名字和组合表造词。辨认试验中未知项出现一次，其他位置必须是能造出的词。广度优先搜索两态在相同追问下的全部可达配对。如果信号始终相同，就没有这种语言能实施的有限区分试验。这个结论只针对该语言。')+
   p('运算试验另由实验者提供两个变量 x、y，各输入两个备选状态。反复用已有表达式左右组合，以四次试验的输出向量去重，直到再没有新向量。中途可经过任何状态。达到闭包后才给仅返回所选两态的模式标注传统运算名。变量由外面送入，能运算不等于能在内部说出所有输入。')+
   p('推理试验为每种模式取首个最浅表达式。如果每当一个表达式得到支持，另一个也得到支持，就记录这条推理。前提至少要有一次获得支持。同时受到反对也保留这份支持。先检验四组局部输入，再扩大到全部输入。相同局部模式的其他表达式在外部可能不同。')+
   p('穷举覆盖二、三状态的全部有标号确定组合表，未按重命名去重。只统计输出模式，完全不用信号。有限枚举、等价判据、信号解释和外部推理仍由人设定，结果不能证明无条件的逻辑创生。')+'</details>';
  const output=i=>tone(w.signals[i],letter(i)+' · '+status[w.signals[i]]);
  const pick=(key,name,v)=>menu(key,name,ids.map(i=>'<option value="'+i+'"'+(i===v?' selected':'')+'>'+letter(i)+'</option>').join(''));
  const source=()=>origin+(edited?' · 已改动':'');
  function top(label,value,nav='',info=''){
   $('Nav').innerHTML=nav;$('Status').innerHTML=info||source()+'　·　'+w.n+' 个状态　·　'+em('所有状态均保留');
   $('Focus').innerHTML='<b>'+label+'</b>'+em(value);
   $('Controls').innerHTML='';$('Key').innerHTML='';
   $('Map').className='lgx-'+page
  }
  function refresh(){
   g=F.generate(w,a,b);check=F.infer(w,g);
   if(g.patterns[code]<0)code=g.patterns.findIndex(i=>i>=0);
   law=Math.max(0,check.laws.findIndex(t=>t.fail))
  }
  function loadWorld(next,tag,pair){
   w=next;ids=range(w.n);origin=tag;edited=false;
   selected=Math.max(0,w.signals.indexOf(3));l=0;r=1;
   if(!pair){
    const x=w.signals.indexOf(2),y=w.signals.indexOf(1);
    pair=x>=0&&y>=0?[x,y]:[0,1]
   }
   [a,b]=pair;code=1;refresh()
  }
  function roll(s){
   seed=s;loadWorld(F.world(5,s),'五态 · 种子 '+s)
  }
  function example(n,{key,pair}){
   seed=null;
   const z=F.decode(n,key);
   z.signals[pair[0]]=2;z.signals[pair[1]]=1;
   loadWorld(z,n+' 态 · 表号 '+key,pair);page='make'
  }
  function board(){
   return '<div id="lgxTable" style="--n:'+w.n+'"><span>⋄</span>'+ids.map(i=>'<span>'+letter(i)+'</span>').join('')+
    ids.map(i=>'<span>'+letter(i)+'</span>'+ids.map(j=>{
     const k=i*w.n+j,v=w.table[k];
     return '<button style="--tone:'+hue[w.signals[v]]+'" data-act="cell-'+k+'" aria-label="'+letter(i)+' 组合 '+letter(j)+' 得 '+letter(v)+'">'+letter(v)+'</button>'
    }).join('')).join('')+'</div>'
  }
  function raw(){
   const nav='<label>种子 <input id="lgxSeed" type="number" min="0" max="999999" step="1" value="'+(seed??'')+'"></label>'+btn('next','下一张表');
   const dual=w.signals.indexOf(3),quiet=w.signals.indexOf(0),no=w.signals.findIndex(x=>!(x&1));
   top('原始组合表','行 ⋄ 列 → 结果',nav);
   $('Map').innerHTML=board();
   $('Controls').innerHTML=line(status.map((s,i)=>tone(i,mark[i]+' '+s)).join('　'));
   $('Key').textContent='点格子可以轮换组合结果。字母是状态，颜色是该状态的信号。改动信号不会重写组合表。';
   const buttons=ids.map(i=>btn('sel-'+i,letter(i)+' '+tone(w.signals[i],mark[w.signals[i]]),selected===i)).join('');
   const s=w.signals[selected];
   $('Right').innerHTML=title('允许同时支持和反对')+
    stats([w.signals.filter(v=>v===3).length,'冲突'],[w.signals.filter(v=>!v).length,'沉默'],[F.express(w).steps.filter(v=>!v).length,'无法表达'])+
    line(buttons)+line(btn('flag-1','支持 '+(s&1?'开':'关'),!!(s&1))+btn('flag-2','反对 '+(s&2?'开':'关'),!!(s&2)))+
    p(output(selected)+'。'+['两路都没有回应。目前没有证据判断。','只有支持的信号。','只有反对的信号。','两种相反对告同时保留，不互相抵消。'][s])+
    title('矛盾会传给一切吗？')+
    p(dual<0?'当前没有冲突样本。不能据此断言任何结论。':no<0?'当前所有状态都得到支持。可以关闭一个状态的支持信号再试。':
     output(dual)+' 可以和 '+output(no)+' 同时作为一次试验的两个输入。前者有冲突，后者却没有获得支持。因此在这张表里，有矛盾也推不出任意结论。')+
    p(quiet<0?'当前没有沉默状态。':'沉默只说明这次没读到。能否再追问分清它，取决于可用的词。')+line(btn('lang','检查表达边界')+btn('make','从这张表生成运算'))
  }
  function lang(){
   const {mask,steps}=F.express(w),hidden=ids.filter(i=>!(mask>>i&1));
   const path=F.compare(w,l,r),together=path===null;
   const nameable=k=>steps[k]?(steps[k].depth?letter(steps[k].left)+' ⋄ '+letter(steps[k].right):'直接命名'):'无法表达';
   let pairs=0;
   for(const i of ids)for(let j=i+1;j<w.n;j++)if(!F.compare(w,i,j))pairs++;
   const extra=hidden.find(i=>F.compare({...w,names:w.names|1<<i},l,r)!==null);
   top('在当前语言里造词',hidden.length?'无法表达 '+hidden.map(letter).join('、'):'都能表达',pick('L','比较',l)+pick('R','与',r));
   $('Map').innerHTML=wrap(table(['状态','构造方式','深度','信号'],ids.map(i=>[letter(i),nameable(i),steps[i]?.depth??'—',tone(w.signals[i],status[w.signals[i]])])));
   $('Controls').innerHTML=line('初始词汇 '+ids.map(i=>btn('name-'+i,letter(i),!!(w.names>>i&1))).join(''));
   $('Key').textContent='点字母增删语言里的名字。所有组合都试到不再出现新状态。表中能引用的字母均可替换为它们的造法。';
   const route=path?.map(({t,left,x,y},k)=>[k+1,left?letter(t)+' ⋄ □':'□ ⋄ '+letter(t),output(x),output(y)]);
   $('Right').innerHTML=title('沉默能否被打破？')+
    stats([w.n-hidden.length,'能表达的状态'],[pairs,'无法分辨的对数'],[l===r?'—':together?'无':path.length,'最少追问次数'])+
    p('初始读数　'+output(l)+'　'+output(r))+
    (l===r?p('请选两个不同的状态。'):together?
     p('用当前词汇做任意多次左右组合，两个状态的信号始终相同。只给其中一个，这套语言无法判定它是哪一个。每次试验只用一次未知输入。'):
     path.length?table(['步','对两边都做','左侧','右侧'],route)+p('□ 是前一步的结果。两侧的信号首次不同。'):p('两侧的信号已经不同，无须再组合。'))+
    (l!==r&&together&&extra!==undefined?line(btn('name-'+extra,'给 '+letter(extra)+' 一个名字再试')):'')+
    p('名字决定能否把一个状态造出来。追问决定未知输入能否被辨认。沉默、无法表达、无法分辨是三件不同的事。')
  }
  function pairNav(){
   return pick('A','0 读作',a)+pick('B','1 读作',b)+btn('flip','对调')
  }
  function derived(c){
   const id=g.patterns[c],node=g.nodes[id],f=formula(g,id);
   const start=[['x','输入',g.nodes[0].values.map(letter).join(' '),0],['y','输入',g.nodes[1].values.map(letter).join(' '),0]];
   return title(names[c]+'　·　'+bits(c))+
    p('四列依次输入 '+[a,a,b,b].map((v,i)=>letter(v)+letter(i%2?b:a)).join('、')+'。末行 '+em(f.last)+' 给出所选模式。')+
    '<div class="lgxScroll">'+table(['项','构造','四次输出','层'],id<=1?[start[id]]:[...start,...f.lines])+'</div>'+
    p('最少组合 '+node.depth+' 层。'+(f.lines.some(row=>row[2].split(' ').some(x=>x!==letter(a)&&x!==letter(b)))?'这条路径中途离开了输入的两个状态。':'这条路径始终留在两个状态之内。'))
  }
  function make(){
   const inside=F.closed(w,a,b);
   top('闭包中能表达的模式',g.size+' / 16',pairNav());
   $('Map').innerHTML='<div id="lgxPatterns">'+g.patterns.map((id,c)=>btn('code-'+c,
    '<b>'+bits(c)+'</b><span>'+names[c]+'</span><small>'+(id<0?'未生成':g.nodes[id].depth+' 层')+'</small>',c===code,id<0)).join('')+'</div>';
   $('Controls').innerHTML=line(btn('raw','看原始表')+btn('test','检验这些表达式'));
   $('Key').textContent='每种模式有四个输出位。只使用 x、y 和一次次查表。闭包完成后才把所选状态读成 0 与 1，并为模式起名。';
   $('Right').innerHTML=derived(code)+
    p('共得到 '+em(g.nodes.length)+' 种四次输出向量，'+g.size+' 种只输出 '+letter(a)+'、'+letter(b)+'。'+
     (inside?'原始操作在这两态上封闭。':'原始操作有时会给出第三种状态。'))+
    p('0 和 1 是这一页的外部读法。信号不会参与生成。')
  }
  function test(){
   const {laws,trials}=check,kept=laws.filter(t=>!t.fail).length;
   const pickLaw=laws[law],failed=laws.findIndex(v=>v.fail),passed=laws.findIndex(v=>!v.fail);
   top('从四组输入扩大到 '+w.n*w.n+' 组',letter(a)+' / '+letter(b)+' → 全部',pairNav());
   const sample=pickLaw?.fail||trials.find(t=>pickLaw&&(w.signals[t.outputs[pickLaw.p]]&1));
   const classify=t=>{
    if(!pickLaw)return 0;
    const x=w.signals[t.outputs[pickLaw.p]],y=w.signals[t.outputs[pickLaw.q]];
    return !(x&1)?0:y&1?1:2
   };
   $('Map').innerHTML='<div id="lgxTrial" style="--n:'+w.n+'"><span>x / y</span>'+ids.map(i=>'<span>'+letter(i)+'</span>').join('')+
    ids.map(i=>'<span>'+letter(i)+'</span>'+trials.filter(t=>t.x===i).map(t=>{
     const k=classify(t);
     return '<div class="lgxC'+k+(t.local?' lgxLocal':'')+(t===sample?' lgxSample':'')+'">'+['·','✓','×'][k]+'</div>'
    }).join('')).join('')+'</div>';
   $('Controls').innerHTML=line('细框为原四组　'+tone(1,'✓ 都有支持')+'　'+tone(2,'× 反例')+'　· 前提无支持');
   $('Key').textContent='只检验每个模式的一种最浅造法。前提获得支持时，结论也要获得支持。即使有冲突，支持仍然有效。排除从未获得支持的前提及自身推出自身的情形。';
   $('Right').innerHTML=title('哪些推理走得出局部？')+
    stats([laws.length,'局部成立'],[kept,'扩大后仍成立'],[laws.length-kept,'出现反例'])+
    (!pickLaw?p('这对输入没有符合条件的推理。试试改变信号或更换输入对。')+line(btn('raw','看原始表')) :
     line(menu('Law','前提 → 结论',laws.map(({p,q,fail},i)=>opt(i,(i+1)+' · '+names[p]+' → '+names[q]+(fail?' ×':' ✓'))).join('')))+
     p('前提在原四组中有 '+pickLaw.here+' 次获得支持，扩大后有 '+pickLaw.there+' 次。'+(pickLaw.fail?'其中有一次或更多次，结论未获支持。':'这些输入的结论也都获得了支持。'))+
     title((pickLaw.fail?'反例':'通过的例子')+'　x = '+letter(sample.x)+'　y = '+letter(sample.y))+
     p('前提「'+names[pickLaw.p]+'」得到 '+output(sample.outputs[pickLaw.p])+'。结论「'+names[pickLaw.q]+'」得到 '+output(sample.outputs[pickLaw.q])+'。')+
     line(btn('law-'+failed,'看失效的',false,failed<0)+btn('law-'+passed,'看保留的',false,passed<0))+
     line(btn('term-'+pickLaw.p,'前提造法')+btn('term-'+pickLaw.q,'结论造法')));
   if($('Law'))$('Law').value=law
  }
  const calc=genesisCalculator(x=>{reports=x;waiting=false;if(page==='all')show()},msg=>{
   err=msg;waiting=false;if(page==='all')show()
  },jobs);
  function all(){
   top('按能生成的模式数分组','取每张表最丰富的一对',btn('scale-2','两状态',scale===2)+btn('scale-3','三状态',scale===3),
    '完全枚举　·　不给定信号和词汇　·　不丢弃任一张表');
   if(!reports){
    $('Map').innerHTML=wrap(err?'枚举中断':'正在枚举三状态组合表，逐对求闭包…');
    $('Key').textContent=err;$('Right').innerHTML=err?btn('retry','重新计算'):'';
    if(!waiting&&!err){waiting=true;calc.send({kind:'run'})}
    return
   }
   const data=reports[scale-2],max=Math.max(...data.hist);
   $('Map').innerHTML='<div id="lgxBars">'+data.hist.map((n,k)=>!n?'':btn('bucket-'+k,
    '<b>'+k+' 种</b><span><i style="width:'+100*n/max+'%"></i></span><b>'+fmt(n)+'</b>',k===16)).join('')+'</div>';
   $('Controls').innerHTML=line(btn('bucket-2','看最少的一组')+btn('bucket-16','看齐全的一组'));
   $('Key').textContent='条长代表表的数量。点任意一行，可查看该组按表号排序的首个例子。进入示例后才给选中的两态分别标为仅反对、仅支持。';
   $('Right').innerHTML=title(scale+' 个状态能生成什么？')+
    stats([fmt(data.total),'原始表'],[fmt(data.full),'能生成 16 种'],[fmt(data.indirect),'必须借道第三态'])+
    p('逐张检查每一对状态。允许中间结果越出这两态，最后一步回到这对状态。任何二元布尔函数都对应四位输出，最多 '+em('16 种')+'。')+
    p('能集齐全部模式的表中，'+fmt(data.full-data.indirect)+' 张至少有一对能始终只用这两态完成。'+
     (scale===3?'另有 '+em(fmt(data.indirect))+' 张必须用到第三态。':'这里没有第三态。'))+
    line(btn('indirect','看借道第三态的造法'))+p('这检验的是表达能力。能构造某个运算，不代表世界必然使用它，更不能保证其推理适用于所有状态。')
  }
  function show(){
   for(const el of $('Pages').children)el.setAttribute('aria-pressed',el.dataset.page===page);
   ({raw,lang,make,test,all})[page]();
   $('Save').disabled=page==='all'&&!reports
  }
  function visit(k){
   if(k==='reset'||k==='silent'||k==='broken'){
    roll(8071);page=({reset:'raw',silent:'lang',broken:'test'})[k]
   }else if(k==='indirect'){
    // The first such table by the same base-three enumeration used by survey.
    example(3,{key:7,pair:[0,1]})
   }else page=k
  }
  root.onclick=e=>{
   const button=e.target.closest('button');
   if(!button||button.disabled)return;
   if(button.dataset.page){page=button.dataset.page;show();return}
   if(!button.dataset.act)return;
   const [op,num]=button.dataset.act.split('-'),k=+num;
   if(pages[op]||['reset','silent','broken','indirect'].includes(op))visit(op);
   if(op==='next'){roll(((seed??0)+1)%1000000)}
   if(op==='sel')selected=k;
   if(op==='flag'){w.signals[selected]^=k;edited=true;refresh()}
   if(op==='cell'){w.table[k]=(w.table[k]+1)%w.n;edited=true;refresh()}
   if(op==='name'){w.names^=1<<k;edited=true}
   if(op==='flip'){[a,b]=[b,a];refresh()}
   if(op==='code'||op==='term'){page='make';code=k}
   if(op==='law')law=k;
   if(op==='scale')scale=k;
   if(op==='retry')err='';
   if(op==='bucket')example(scale,reports[scale-2].examples[k]);
   show()
  };
  root.onchange=e=>{
   const key=e.target.id.slice(3),v=+e.target.value;
   if(key==='Seed'){
    if(!e.target.value||!e.target.validity.valid){e.target.value=seed??'';return}
    roll(v)
   }
   if(key==='A'){if(b===v)b=a;a=v;refresh()}
   if(key==='B'){if(a===v)a=b;b=v;refresh()}
   if(key==='L')l=v;
   if(key==='R')r=v;
   if(key==='Law')law=v;
   show();$(key)?.focus()
  };
  $('Save').onclick=()=>{
   const meta=[source(),w.table.map(letter).join(''),w.signals.join(''),ids.filter(i=>w.names>>i&1).map(letter).join(''),letter(a),letter(b)];
   let data;
   if(page==='all'){
    data=[['状态数','总表数','最高模式数','本组表数','首张表号','其中必须借道第三态'],...reports.flatMap(t=>
     t.hist.flatMap((n,k)=>n?[[t.n,t.total,k,n,t.examples[k].key,k===16?t.indirect:0]]:[]))]
   }else if(page==='raw'){
    data=[['状态','支持','反对','初始可命名',...ids.map(i=>'右侧 '+letter(i))],
     ...ids.map(i=>[letter(i),w.signals[i]&1,w.signals[i]>>1,w.names>>i&1,...w.table.slice(i*w.n,(i+1)*w.n).map(letter)])]
   }else if(page==='lang'){
    const {steps}=F.express(w);
    data=[['状态','另一态','本态造法','另一态造法','最短区分次数','逐次向左右组合'],
     ...ids.flatMap(i=>ids.filter(j=>i<j).map(j=>{
      const path=F.compare(w,i,j),term=t=>!t?'不可表达':t.depth?letter(t.left)+' ⋄ '+letter(t.right):'初始名';
      return [letter(i),letter(j),term(steps[i]),term(steps[j]),path?.length??'无法区分',
       path?.map(z=>z.left?letter(z.t)+' ⋄ □':'□ ⋄ '+letter(z.t)).join(' / ')]
     }))]
   }else if(page==='make'){
    data=[['节点号','左项','右项','深度','四次输出','二元模式'],...g.nodes.map((v,i)=>[i,i<2?['x','y'][i]:v.left,i<2?'':v.right,v.depth,v.values.map(letter).join(''),g.patterns.includes(i)?bits(g.patterns.indexOf(i)):'越出两态'])]
   }else{
    data=[['前提模式','结论模式','局部支持次数','全域支持次数','全域通过','反例 x','反例 y'],
     ...check.laws.map(t=>[bits(t.p),bits(t.q),t.here,t.there,+!t.fail,t.fail?letter(t.fail.x):'',t.fail?letter(t.fail.y):''])]
   }
   if(page!=='all')data=data.map((v,i)=>[...(i?meta:['表来源','行序组合表','信号编码','初始词汇','零态','一态']),...v]);
   downloadCSV('Genesis-Logic-'+page+'.csv',data)
  };
  roll(8071);
  const entry=new URLSearchParams(location.search).get('logic');
  if(['silent','broken','indirect','all'].includes(entry))visit(entry);
  show();
  return {pause(){},dispose(){calc.stop()}}
 }
})();
