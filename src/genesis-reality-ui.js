(function(){
 'use strict';
 function jobs(){
  const cache=new Map();
  return ({n,dual,rows})=>{
   const groups=Array.from({length:Math.max(n,6)+1},(_,i)=>{
    const id=dual+'-'+i;
    if(!cache.has(id))cache.set(id,GenesisRealityStudy.survey(i,dual));
    return cache.get(id)
   });
   return {n,dual,worlds:groups[n].worlds,summaries:groups.map(g=>g.summary),
    selected:rows?GenesisReality.identify(rows,dual).key:null}
  }
 }
 const $=id=>document.getElementById('rx'+id),S=GenesisRealityStudy,M=GenesisReality;
 const sea='#81efd5',ice='#dfedff',sun='#ffcd86',iris='#c9b2ff',grey='#9fb7d3';
 const tones=[sea,iris,sun,'#88c5ff','#ff9cae','#b4e48a','#fbadf3'];
 const letter=i=>'ABCDEFG'[i],pair=([i,j])=>letter(i)+letter(j);
 const button=(a,label,off=false)=>'<button data-act="'+a+'"'+(off?' disabled':'')+'>'+label+'</button>';
 const option=(k,v)=>'<option value="'+k+'">'+v+'</option>';
 const row=s=>'<div class="rxTools">'+s+'</div>';
 const p=s=>'<p>'+s+'</p>',em=s=>'<em>'+s+'</em>',title=s=>'<h3>'+s+'</h3>';
 const stats=(...a)=>'<div class="rxStats">'+a.map(([n,s])=>'<div><b>'+n+'</b>'+s+'</div>').join('')+'</div>';
 const table=(head,body)=>'<table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+
  body.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const list=(all,mask)=>all.filter((_,k)=>mask>>k&1).map(pair).join('、')||'无';
 const same=(roles,i)=>roles.map((v,j)=>v===roles[i]?letter(j):'').filter(Boolean).join('、');
 function drawText(c,x,y,s,color=grey,px=12,weight=500,align='center'){
  c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;
  c.font=weight+' '+px+'px system-ui,sans-serif';c.fillText(s,x,y)
 }
 function disc(c,x,y,r,stroke,fill,width=1){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
 }
 function glow(c,x,y,r,col){
  const paint=c.createRadialGradient(x,y,0,x,y,r);
  paint.addColorStop(0,col+'54');paint.addColorStop(1,col+'00');disc(c,x,y,r,null,paint)
 }
 // Coordinates, stars and temporary letters are display-only. Changing the
 // layout cannot alter equivalence tests, distances, or counterfactuals.
 function diagram(c,cx,cy,r,rows,roles,{select=-1,turn=0,reverse=false,edit,small=false,visible=-1}={}){
  const n=rows.length,sz=small?Math.min(14,r*.28):17;
  if(!n){
   c.setLineDash([2,5]);disc(c,cx,cy,r*.76,'#65869a');c.setLineDash([]);
   drawText(c,cx,cy-10,'∅',sea,32);drawText(c,cx,cy+24,'空解仍然成立');return []
  }
  const pos=rows.map((_,i)=>{
   const a=Math.PI*2*(i*(turn%2?-1:1)/n+turn*.19)-Math.PI/2;
   return [cx+Math.cos(a)*(n===1?0:r),cy+Math.sin(a)*(n===1?0:r)]
  });
  if(!small){
   c.setLineDash([1,5]);disc(c,cx,cy,r+21,'#5e819580');disc(c,cx,cy,r*.69,'#5e819556');c.setLineDash([]);
   disc(c,cx,cy,r,'#435e7450')
  }
  for(const [i,j] of S.pairs(n)){
   const [x,y]=pos[i],[u,v]=pos[j],hot=edit&&edit.i===i&&edit.j===j;
   const faded=!(visible>>i&1)||!(visible>>j&1),rel=!!(rows[i]>>j&1)!==reverse,focus=i===select||j===select;
   if(faded)continue;
   c.beginPath();c.moveTo(x,y);
   c.quadraticCurveTo((x+u)/2+(y-v)*.075,(y+v)/2+(u-x)*.075,u,v);
   c.lineWidth=hot?2.8:rel?(focus?2:1.4):1;
   c.strokeStyle=hot?sun:rel?(focus?sea:'#87bde3cc'):'#748ba678';
   c.setLineDash(rel?[]:[3,5]);c.stroke();c.setLineDash([])
  }
  for(const [i,[x,y]] of pos.entries()){
   const absent=!(visible>>i&1);
   const col=absent?'#7891ab':tones[roles.indexOf(roles[i])],here=i===select;
   glow(c,x,y,sz*2.4,col);
   if(here)disc(c,x,y,sz+5,col,null,1.5);
   disc(c,x,y,sz,col,'#0a1a2b',1.4);
   disc(c,x,y,sz-1,null,col+'20');
   drawText(c,x,y,absent?'×':letter(i),col,small?11:14,650)
  }
  return pos
 }
 function matrix(c,w,h,world,point){
  const n=world.rows.length,d=Math.min((h-52)/(n+1),(w-22)/(n+1),54);
  const x=(w-(n+1)*d)/2,y=(h-22-(n+1)*d)/2;
  const colors=['#263347','#204d58','#26706f','#338e86','#57bca5','#98ecd1'];
  const positions=[];
  for(let i=0;i<n;i++){
   const u=x+d*(i+1.5),v=y+d*(i+1.5),col=i===point?sun:ice;
   positions.push([x+d/2,v]);drawText(c,u,y+d/2,letter(i),col);drawText(c,x+d/2,v,letter(i),col);
   for(let j=0;j<n;j++){
    const t=world.dist[i][j],a=x+d*(j+1),b=y+d*(i+1);
    c.fillStyle=i===j?'#131f30':colors[t];c.fillRect(a+1,b+1,d-2,d-2);
    if(i===point){c.strokeStyle=sun;c.lineWidth=1.2;c.strokeRect(a+1,b+1,d-2,d-2)}
    drawText(c,a+d/2,b+d/2,i===j?'·':t,t>3?'#07222e':ice,13)
   }
  }
  drawText(c,w/2,h-16,'颜色越浅，回答不同的旁观位置越多',grey,11);
  return positions
 }
 globalThis.installRealityPanel=function({downloadCSV,icon}){
  const root=document.getElementById('gxRealityPanel');
  const pages={being:'存在',space:'空间与信息',time:'变化与时间',cause:'因果与真实',real:'自洽世界'};
  const sizes=Array.from({length:8},(_,i)=>option(i,i?i+' 个位置':'空解')).join('');
  root.innerHTML='<div id="rxHead"><div id="rxPages">'+Object.entries(pages).map(([k,s])=>'<button data-page="'+k+'">'+s+'</button>').join('')+'</div>'+
   '<div id="rxNav"><select id="rxSize" aria-label="位置数">'+sizes+'</select>'+
   '<button id="rxPrev" aria-label="上一种结构">'+icon('prev')+'</button><select id="rxPick" aria-label="选择结构"></select>'+
   '<button id="rxNext" aria-label="下一种结构">'+icon('step')+'</button></div></div>'+
   '<div id="rxStatus" role="status"></div><div id="rxGrid" hidden><div id="rxLeft"><div id="rxFocus"></div>'+
   '<canvas id="rxMap" role="img" aria-label="匿名关系"></canvas><div id="rxControls"></div><div id="rxKey"></div></div>'+
   '<div id="rxRight"></div></div><div id="rxBase"><select aria-label="两种回答的地位" id="rxDual">'+
   option(1,'两种回答可互换')+option(0,'区分两种回答')+'</select>'+
   button('empty','空解')+button('uniform','完全对称')+button('first','首个全可辨')+button('most','最大分歧')+
   '<button id="rxReset">恢复默认</button><button id="rxSave" disabled>导出记录</button></div>'+
   '<details id="rxMethod"><summary>撤掉了什么？这次还假设了什么？</summary>'+
   p('不导入十道、网格、粒子、上一场的种子或时钟。这里没有创世步骤。搜索器分别假设 0 到 7 个匿名位置，每对位置给出同一种或另一种回答，不分方向，不问自身。位置数是枚举规模。空解与非空解同时保留。')+
   p('穷举全部重命名。默认把全体回答一起翻转也视为同一结构，可在下方取消。两个位置若能在维持结构等价时互换，就属于同一类。不能被任何其他位置替换时，称它拥有独立身份。孤立的单个位置不计入“全可辨”的首次出现。编号只用于浏览，默认展示按内部编号排序的首个非平凡全可辨样本。')+
   p('距离取其余位置对这两者给出不同回答的次数。逐个位置统计各距离上的其他位置数，再穷举保留哪几列能让原本不同的统计仍然不同。多解取列掩码最小者。比较世界时用所有位置的完整距离分布，不用临时名字。')+
   p('每次仅反转一对回答，两边可以互相还原。比较时沿用同一组位置。保留全部旧区分并新增区分时，称为严格细分。只在这些比较中寻找最长链。遮去位置则连同它的回答一起删除，重新穷举较小结构的对称性。稳健的区分要经受所有单处反转，逐次都从原结构出发。')+
   p('自洽世界检验所有位置子集。只靠子集内部关系，所有成员仍有独立身份就保留。空集和单点也保留。另比较至少两个位置、且任何更大包含集都未通过检验的方案。称为极大方案。极大方案的内部结构在重命名及当前反读条件下等价时，只算一种。')+
   p('有限集合、二值对称关系、等价原则、干预方式和观察判据仍由人指定。这里检验哪些现象允许出现，无法解释为何必有存在、时间为何向前，或哪一种可能必然成为现实。')+'</details>';
  let data,world,all,point=0,edit=0,page='being',turn=0,reverse=false,backwards=false,positions=[],busy=false;
  let reading=0,seekSplit=false;
  const members=mask=>world.roles.map((_,j)=>mask>>j&1?letter(j):'').join('')||'∅';
  const index=k=>data.worlds.findIndex(w=>w.key===k);
  const id=k=>'#'+(index(k)+1);
  const fields=w=>w.fields.map(d=>'距 '+d).join('、')||'无';
  const label=w=>w.rows.length<2?(w.rows.length?'单点':'空解'):w.unique===w.rows.length?'全可辨':w.types===1?'完全对称':w.types+' 类身份';
  function lock(flag){
   busy=flag;$('Head').inert=$('Base').inert=$('Save').disabled=$('Grid').hidden=flag
  }
  function fail(msg){
   lock(false);calc.stop();$('Grid').hidden=$('Save').disabled=true;$('Status').textContent='计算中断。'+msg
  }
  function compute(n,dual,rows=null){
   lock(true);$('Dual').value=+dual;$('Size').value=n;
   $('Status').textContent='正在穷举匿名结构与所有重命名，检验每一处改动…';
   calc.send({kind:'survey',n,dual,rows})
  }
  function done(value){
   data=value;lock(false);
   $('Pick').innerHTML=data.worlds.map((w,i)=>option(i,'#'+(i+1)+' · '+label(w))).join('');
   const i=seekSplit?most():
    data.selected===null?data.worlds.findIndex(w=>w.unique===data.n):index(data.selected);
   seekSplit=false;
   choose(i<0?0:i)
  }
  const calc=genesisCalculator(done,fail,jobs);
  function most(){
   const maximum=Math.max(...data.worlds.map(w=>w.readings.types));
   return data.worlds.findIndex(w=>w.readings.types===maximum)
  }
  function explore(){
   page='real';
   if(data?.n===7){choose(most());return}
   seekSplit=true;compute(7,data?.dual??true)
  }
  function choose(i){
   const {n,worlds}=data;
   world=worlds[i];all=S.pairs(n);point=0;turn=0;reverse=false;reading=0;
   edit=Math.max(0,world.edits.findIndex(e=>e.loss&&!e.gain&&worlds[index(e.key)].depth===world.depth-1));
   $('Pick').value=i;$('Prev').disabled=$('Next').disabled=worlds.length===1;
   show()
  }
  function being(){
   const {n,summaries}=data;
   const first=summaries.find(s=>s.full),c=world.roles.filter(v=>v===world.roles[point]).length;
   $('Focus').innerHTML='<b>匿名关系</b><span>'+label(world)+' · '+(reverse?'反读':'正读')+'</span>';
   $('Key').innerHTML='实线和虚线代表两种回答。同色位置可互换。字母与图上坐标只用于指认。';
   $('Right').innerHTML=title('抹去名字，还能认出谁？')+
    stats([world.types,'身份类别'],[world.unique,'独立身份'],[S.count(world.diff)+' / '+all.length,'可辨位置对'])+
    p(!n?'空解没有内部位置，任何关系也无从谈起。这里没有规则要求从空解走向非空解。':
     c>1?em(same(world.roles,point))+' 可以相互替换。只看内部关系，无法指定哪一个是 '+letter(point)+'。':
     '穷举所有等价读法，'+em(letter(point))+' 始终只能对应自身。'+(n===1?'单个位置没有其他参照。':'它有了无需外部名字的身份。'))+
    table(['规模','不同结构','全可辨','有稳健区分','最长细分'],summaries.map(s=>[s.n===n?em(s.n):s.n,s.total,s.full,s.robust,s.longest]))+
    p('至少两个位置时，全可辨首次出现在 '+em(first.n+' 个位置')+'。共 '+first.total+' 种，只有 '+first.full+' 种满足。'+(n<7?'选 7 个位置可继续穷举。':''))
  }
  function space(){
   const {n,worlds}=data,w=world;
   const other=w.matches.find(k=>k!==w.key);
   const example=worlds.find(x=>x.matches.length>1);
   $('Focus').innerHTML='<b>关系距离</b><span>没有预设坐标</span>';
   $('Key').textContent='数一数其余位置中，有几个对这两个位置给出不同回答。不同位置也可能相距 0。';
   $('Right').innerHTML=title('只凭远近，能复原世界吗？')+
    stats([w.types,'身份类别'],[new Set(w.codes).size,'不同读数'],[w.matches.length,'相同观测的结构'])+
    (n?p('把每种距离上的位置数写成一行。保留最少的列，仍能分清所有不同的行。此处保留 '+em(fields(w))+'。')+
     table(['位置','到其余位置的距离','压缩读数'],w.codes.map((v,i)=>[i===point?em(letter(i)):letter(i),w.dist[i].filter((_,j)=>i!==j).sort().join(' · ')||'—',v||'∅'])):
     p('空解没有测距的双方。'))+
    p('这个规模有 '+worlds.length+' 种结构，能读到 '+data.summaries[n].shadows+' 种不同的完整距离分布。'+
     (other!==undefined?'另一个世界也能给出本页相同的分布。':'当前分布只对应这一种结构。'))+
    (example?row(other!==undefined?button('go-'+index(other),'看同分布的 '+id(other)):button('go-'+index(example.key),'找一对无法分清的世界')):'')
  }
  function time(){
   const {n,worlds,summaries}=data,e=world.edits[edit];
   $('Focus').innerHTML='<b>只翻转一对回答</b><span>'+(e?pair(all[edit])+' · '+id(world.key)+' ⇄ '+id(e.key):'没有可改动的位置对')+'</span>';
   $('Key').textContent='金色标出改动。两图沿用同一组临时字母，进入另一种结构后会重新编号。';
   if(!e){
    $('Right').innerHTML=title('能有什么变化？')+p('至少需要两个位置才能翻转一对回答。这里没有下一拍，也没有顺序。');return
   }
   let step=world;
   const chain=[step];
   while(step.depth){
    const lower=step.edits.find(x=>x.loss&&!x.gain&&worlds[index(x.key)].depth===step.depth-1);
    step=worlds[index(lower.key)];chain.push(step)
   }
   if(!backwards)chain.reverse();
   const deepest=summaries[n].longest;
   const meaning=e.key===world.key?'改动之后，仍是同一种匿名结构。':
    e.gain&&e.loss?'有些区分消失，也有新的区分出现。按细分无法排序。':
    e.gain?'右图保留左图全部区分，又增加了新区分。':e.loss?'左图保留右图全部区分，又增加了新区分。':'结构不同，能分清的位置对完全相同。';
   $('Right').innerHTML=title('有了差别，就有先后吗？')+
    stats([new Set(world.edits.map(a=>a.key).filter(k=>k!==world.key)).size,'其他结构'],[S.count(e.gain),'右图新增区分'],[S.count(e.loss),'右图失去区分'])+
    p(meaning)+p('新增 '+em(list(all,e.gain))+'　失去 '+em(list(all,e.loss)))+
    row(button('go-'+index(e.key),'进入右图 '+id(e.key),e.key===world.key)+button('direction',backwards?'按区分增加读':'倒读这条链',!world.depth))+
    title('沿着区分'+(backwards?'减少':'增加')+'的方向读')+
    '<div class="rxChain">'+chain.map(w=>button('go-'+index(w.key),id(w.key)+' · '+S.count(w.diff),w===world)).join(' → ')+'</div>'+
    p('数字为可辨对数。每步只准'+(backwards?'减少':'增加')+'区分，当前结构为端点的细分链长 '+world.depth+' 步。每次翻转都可逆，两个方向同样成立。')+
    (world.depth<deepest?row(button('go-'+worlds.findIndex(w=>w.depth===deepest),'看本规模最长链 · '+deepest+' 步')):'')
  }
  function cause(){
   const {n,worlds}=data,w=world;
   const lost=(i,one=false)=>w.depends[i].map((v,j)=>v&&(!one||!w.depends[j][i])?letter(j):'').filter(Boolean).join('、')||'无';
   $('Focus').innerHTML='<b>遮去一个位置</b><span>'+(n?'遮去 '+letter(point)+' · 重新辨认':'无位置可遮去')+'</span>';
   $('Key').textContent='左图保留全部关系，右图去掉所选位置与相关回答。两侧独立分色，分别看哪些字母同色。';
   const best=Math.max(...worlds.map(v=>S.count(v.stable)));
   const fragile=w.diff&~w.stable;
   const k=w.edits.findIndex(e=>e.loss);
   $('Right').innerHTML=title('谁的身份依赖谁？')+
    stats([w.oneWay,'单向依赖'],[w.mutual,'双向依赖'],[S.count(w.stable)+' / '+S.count(w.diff),'稳健区分'])+
    (n?p('遮去 '+em(letter(point))+' 后，失去独立身份的位置有 '+em(lost(point))+'。其中依赖只在这个方向成立的有 '+em(lost(point,true))+'。'):
     p('没有可以遮去的位置，也就测不出依赖。'))+
    p('单向依赖只说明身份对遮挡的敏感性。这里没有观察到谁先发生。')+
    title('哪些差别经得住改动？')+
    p('逐一翻转 '+all.length+' 对回答，每次只改一对。始终可辨的有 '+em(list(all,w.stable))+'。')+
    (fragile?p('至少一次变得无法区分的有 '+list(all,fragile)+'。'):'')+
    row(button('damage','查看一次失去区分的改动',k<0)+button('go-'+worlds.findIndex(v=>S.count(v.stable)===best),'看最稳样本 · '+best+' 对',!best))
  }
  function real(){
   const {n,worlds}=data,{valid,maximal,types,shared}=world.readings;
   const split=worlds.filter(w=>w.readings.types>1),here=valid[reading];
   const classes=[...new Set(maximal.map(x=>x.type))];
   const which=x=>classes.indexOf(x.type)+1;
   const different=types>1?classes[which(here)%types]:null;
   $('Focus').innerHTML='<b>谁可以共同存在？</b><span>保留 '+members(here.mask)+'</span>';
   $('Controls').innerHTML='<label>自洽方案 <select id="rxRead">'+valid.map((x,i)=>option(i,members(x.mask)+(which(x)?' · 结构 '+which(x):''))).join('')+'</select></label>'+
    (types>1?button('read-'+valid.findIndex(v=>v.type===different),'换一种内部结构'):'');
   $('Read').value=reading;
   $('Key').textContent='左边是候选位置，右边只保留选中的部分。叉号标出未采用的位置，它们的关系完全不参与辨认。';
   $('Right').innerHTML=title('不借助外面的参照，谁还能被认出？')+
    stats([valid.length+' / '+(1<<n),'自洽子集'],[maximal.length,'极大方案'],[types,'不同内部结构'])+
    p('逐一尝试哪些位置可以出现。只看留下的关系，每个位置都能被认出就保留这个方案。空解和单点也计入。')+
    p(maximal.length?'只比较至少有两个位置、又无法再扩大的方案。它们共有的位置是 '+em(members(shared))+'。'+
     (types>1?'即使抹去名字，仍有多种内部结构。它们合在一起，反而会失去可辨性。':'抹去名字之后，只剩一种内部结构。'):
     '这里没有至少两个位置能只凭彼此的关系全部获得独立身份。')+
    (maximal.length?row(maximal.map(x=>button('read-'+valid.findIndex(v=>v.mask===x.mask),members(x.mask)+' · '+which(x),x.mask===here.mask)).join('')):'')+
    p('本规模 '+worlds.length+' 种可能中，'+em(split.length+' 种')+' 包含多种不同的极大内部结构。')+
    row(button('split',n<7?'去 7 个位置寻找分歧':'查看另一处分歧',n===7&&!split.length))
  }
  function draw(){
   if(busy||!world||root.hidden)return;
   const fit=ConflictView.stars.fit($('Map'));if(!fit)return;
   const {w,h,c}=fit,n=data.n,e=world.edits[edit];
   c.save();
   const r=Math.min(w,h)/2-38;
   positions=[];
   if(page==='space'&&n){
    positions=matrix(c,w,h,world,point)
   }else{
    for(let i=1;i<125;i++)disc(c,(i*81.373%1)*w,(i*i*29.8437%1)*h,i%5===0?1:.6,null,'#aecbe243');
    if((page==='cause'&&n)||(page==='time'&&e)||(page==='real'&&n)){
     const hide=page==='cause',sub=page==='real',a=w*.25,b=w*.75,y=h*.5,rad=Math.min(w/4-22,h/2-52);
     const visible=sub?world.readings.valid[reading].mask:hide?~(1<<point):-1;
     const roles=sub?world.rows.map((_,i)=>i):hide?world.hidden[point]:e.roles;
     drawText(c,a,24,sub?'所有候选':'原结构',sea);drawText(c,b,24,sub?'仅看内部':hide?'遮去 '+letter(point):'翻转 '+pair(all[edit]),sun);
     const params={small:true,edit:hide||sub?null:e,select:hide?point:-1};
     positions=diagram(c,a,y,rad,world.rows,world.roles,params);
     diagram(c,b,y,rad,hide||sub?world.rows:M.flip(world.rows,e.i,e.j),roles,{...params,select:-1,visible});
     drawText(c,w/2,y,hide||sub?'·':'⇄',grey,16);
     drawText(c,a,h-23,world.types+' 类身份',ice);
     drawText(c,b,h-23,new Set(roles.filter((_,i)=>visible>>i&1)).size+' 类身份',ice)
    }else positions=diagram(c,w/2,h/2,r,world.rows,world.roles,{select:point,turn,reverse})
   }
   c.restore()
  }
  function show(){
   const {n,summaries,worlds,dual}=data;
   for(const b of $('Pages').children)b.setAttribute('aria-pressed',b.dataset.page===page);
   $('Status').innerHTML='<span>穷举 '+em('0 至 '+(summaries.length-1)+' 个位置')+'　共 '+summaries.reduce((s,g)=>s+g.total,0)+' 种可能　含空解</span>'+
    '<span>本规模 '+worlds.length+' 种 · '+(dual?'不指定哪种回答代表连接':'两种回答含义固定')+'</span>';
   $('Map').setAttribute('aria-label',pages[page]+' · '+label(world));
   $('Controls').innerHTML=page==='time'?(all.length?
    '<label>位置对 <select id="rxEdit">'+world.edits.map((e,i)=>option(i,pair(all[i])+'　+'+S.count(e.gain)+' / −'+S.count(e.loss))).join('')+'</select></label>'+
     button('nextEdit','下一对'):''):
    world.roles.map((_,i)=>'<button aria-pressed="'+(i===point)+'" data-act="pt-'+i+'">'+letter(i)+'</button>').join('')+
    (page==='being'&&n>1?button('turn','重排画面')+(dual?button('reverse','翻转读法'):''):'');
   if($('Edit'))$('Edit').value=edit;
   ({being,space,time,cause,real})[page]();
   draw()
  }
  root.onclick=e=>{
   if(busy)return;
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.page){page=b.dataset.page;show();return}
   const act=b.dataset.act;
   if(!act)return;
   const [op,k]=act.split('-');
   if(op==='go'){choose(+k);return}
   if(op==='most'){explore();return}
   if(op==='read')reading=+k;
   if(op==='split'){
    if(data.n<7){explore();return}
    const group=data.worlds.filter(w=>w.readings.types>1);
    choose(index(group[(group.indexOf(world)+1)%group.length].key));return
   }
   if(op==='first'||op==='empty'){
    page='being';compute(op==='empty'?0:data.summaries.find(s=>s.full).n,data.dual);return
   }
   if(op==='uniform'){page='being';choose(0);return}
   if(op==='pt')point=+k;
   if(op==='turn')turn++;
   if(op==='reverse')reverse=!reverse;
   if(op==='direction')backwards=!backwards;
   if(op==='nextEdit')edit=(edit+1)%all.length;
   if(op==='damage'){page='time';edit=world.edits.findIndex(a=>a.loss)}
   show()
  };
  $('Controls').onchange=e=>{
   const id=e.target.id;
   if(id==='rxEdit')edit=+e.target.value;
   if(id==='rxRead')reading=+e.target.value;
   show();document.getElementById(id).focus()
  };
  $('Size').onchange=e=>compute(+e.target.value,data.dual);
  $('Dual').onchange=e=>compute(data.n,!!+e.target.value,world.rows);
  $('Pick').onchange=e=>choose(+e.target.value);
  const move=d=>choose((+$('Pick').value+d+data.worlds.length)%data.worlds.length);
  $('Prev').onclick=()=>move(-1);$('Next').onclick=()=>move(1);
  $('Map').onclick=e=>{
   if(page==='time'||page==='real')return;
   const rect=$('Map').getBoundingClientRect();
   const i=positions.findIndex(([x,y])=>Math.hypot(e.clientX-rect.left-x,e.clientY-rect.top-y)<21);
   if(i>=0){point=i;show()}
  };
  $('Save').onclick=()=>{
   const rows=[['规模','整体可反读','结构号','各位置的实线邻居','等价身份组','独立身份数','可辨对','稳健对','测距保留列','压缩读数','同分布结构号','最长细分步数','单向依赖数','双向依赖对数','遮去后失去独立身份','逐对反转后的结构号与增减数']];
   rows[0].push('自洽子集','极大方案与内部结构标识','极大方案共有位置');
   for(const [i,w] of data.worlds.entries()){
    const group=(fn)=>w.roles.map((_,j)=>letter(j)+'('+fn(j)+')').join(' ');
    rows.push([data.n,+data.dual,i+1,group(j=>w.rows.map((_,k)=>w.rows[j]>>k&1?letter(k):'').join('')),
     group(j=>same(w.roles,j)),w.unique,list(all,w.diff),list(all,w.stable),fields(w),group(j=>w.codes[j]),w.matches.map(id).join(' '),
     w.depth,w.oneWay,w.mutual,group(j=>w.depends[j].map((v,k)=>v?letter(k):'').join('')),
     w.edits.map((e,k)=>pair(all[k])+' '+id(e.key)+' +'+S.count(e.gain)+' -'+S.count(e.loss)).join(' / '),
     w.readings.valid.map(x=>members(x.mask)).join(' '),w.readings.maximal.map(x=>members(x.mask)+' ('+x.type+')').join(' '),members(w.readings.shared)])
   }
   downloadCSV('Genesis-Reality-'+data.n+'-'+(data.dual?'dual':'fixed')+'.csv',rows)
  };
  function reset(){page='being';backwards=false;seekSplit=false;compute(6,true)}
  $('Reset').onclick=reset;
  const observer=new ResizeObserver(draw);observer.observe($('Map'));
  if(new URLSearchParams(location.search).get('reality')==='split')explore();
  else reset();
  return {pause(){},dispose(){observer.disconnect();calc.stop()}}
 }
})();
