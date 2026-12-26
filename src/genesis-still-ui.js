(function(){
 'use strict';
 const S=GenesisStill,$=id=>document.getElementById('stx'+id);
 const sea='#81efd4',ice='#deedff',sun='#ffd18a',iris='#c9b3ff',dim='#98aecb';
 const id=i=>'ABCDEFG'[i],seq=n=>Array.from({length:n},(_,i)=>i),route=a=>a.map(id).join(' → ');
 const pick=(k,s,on=false,off=false)=>'<button data-act="'+k+'"'+(on?' aria-pressed="true"':'')+(off?' disabled':'')+'>'+s+'</button>';
 const p=s=>'<p>'+s+'</p>',em=s=>'<em>'+s+'</em>',title=s=>'<h3>'+s+'</h3>',tools=s=>'<div class="stxTools">'+s+'</div>';
 const stats=(...a)=>'<div class="stxStats">'+a.map(([n,s])=>'<div><b>'+n+'</b>'+s+'</div>').join('')+'</div>';
 const menu=(k,label,options,v)=>'<label>'+label+' <select id="stx'+k+'">'+options.map(([i,s])=>'<option value="'+i+'"'+(i===v?' selected':'')+'>'+s+'</option>').join('')+'</select></label>';
 const table=(cols,rows)=>'<table><thead><tr>'+cols.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const svg=s=>'<svg aria-hidden="true" viewBox="0 0 510 300">'+s+'</svg>';
 const txt=(x,y,s,c=ice,z=13)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" font-size="'+z+'" fill="'+c+'">'+s+'</text>';
 const dot=(x,y,r,c,d=1,fill='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+c+'" stroke-width="'+d+'" fill="'+fill+'"/>';
 const edge=(x,y,u,v,c,d=1,dash='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke-width="'+d+'" stroke="'+c+'" stroke-dasharray="'+dash+'"/>';
 const sky=seq(135).map(i=>dot(i*137.71%510,i*i*31.273%300,i%5?.58:1,'none',0,'#b5d1ed52')).join('');
 function jobs(){
  return ()=>{const data=GenesisStill.study();return {...data,examples:GenesisStill.examples(data)}}
 }
 function point(x,y,label,color,small,selected=false){
  const r=small?10:16;
  return dot(x,y,r+10,'none',0,color+'0b')+dot(x,y,r+5,selected?color:color+'30',1,color+'0e')+
   dot(x,y,r,color,1.4,'#08192b')+dot(x,y,r-1,'none',0,color+'20')+txt(x,y,label,color,small?11:14)
 }
 // Screen coordinates and letters are external annotations. The overview
 // layout depends only on the graph. A local comparison is canonicalized
 // separately so outside labels or a different layout cannot leak identity.
 function skyView(g,u,{whole=false,blind=false,small=false,cx=255,cy=150}={}){
  if(!u)return txt(255,129,'∅',sea,32)+txt(255,174,'空解 · 没有视角',dim,15);
  const n=g.rows.length,central=whole?g.views.find(v=>v.points.length===g.maxSize).v:u.v;
  const ring=whole?seq(n).filter(i=>i!==central):S.layout(g,u.v,blind);
  const pos=[],angles=[];
  pos[central]=[cx,cy];
  const radius=small?71:97,spread=small?1.04:1.57;
  ring.forEach((v,k)=>{
   const angle=k*Math.PI*2/ring.length-Math.PI/2+.21;
   pos[v]=[cx+Math.cos(angle)*radius*spread,cy+Math.sin(angle)*radius];angles[v]=angle
  });
  let s='<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+radius*spread+'" ry="'+radius+'" stroke="#7398bd42" fill="none" stroke-dasharray="2 5"/>';
  const shown=whole?seq(n):u.points;
  for(const i of shown)for(const j of shown)if(j<i&&(g.rows[i]>>j&1)){
   const seen=u.points.includes(i)&&u.points.includes(j),here=i===u.v||j===u.v;
   const [x,y]=pos[i],[a,b]=pos[j],color=!seen?'#506683':here?'#8bdccf':'#849ece';
   const wide=here?1.7:1,dash=seen?'':'3 4';
   // A diameter would visually merge three separate edges at the centre.
   if(Math.abs(x+a-2*cx)+Math.abs(y+b-2*cy)<.01){
    const offset=(small?43:74)/Math.hypot(b-y,a-x);
    s+='<path d="M'+x+' '+y+' Q'+(cx+(y-b)*offset)+' '+(cy+(a-x)*offset)+' '+a+' '+b+
     '" fill="none" stroke="'+color+'" stroke-width="'+wide+'" stroke-dasharray="'+dash+'"/>'
   }else s+=edge(x,y,a,b,color,wide,dash)
  }
  if(!whole&&!blind)for(const i of ring){
   const [x,y]=pos[i],angle=angles[i],k=u.stubs[i];
   for(let j=0;j<k;j++){
    const a=angle+(j-(k-1)/2)*.32,l=small?25:39;
    const tx=x+l*Math.cos(a),ty=y+l*Math.sin(a);
    s+=edge(x,y,tx,ty,iris,1.4,'2 2')+dot(tx,ty,small?1.8:2.4,iris,1,'#292746')
   }
  }
  for(const i of shown){
   const active=i===u.v;
   const color=active?sun:!u.points.includes(i)?'#7c91ab':whole&&u.past.includes(i)?sea:ice;
   const label=whole?id(i):active?'我':'';
   s+=point(...pos[i],label,color,small,active)
  }
  return s
 }
 function archive(g,chain){
  let s=sky;
  if(!g.max)return svg(s+txt(255,150,'空解中没有观察位置',dim));
  const pos=[];
  for(let depth=1;depth<=g.max;depth++){
   const level=g.views.filter(u=>u.depth===depth);
   const x=g.max===1?255:52+406*(depth-1)/(g.max-1);
   s+=txt(x,18,'层 '+depth,dim,12);
   for(const [i,v] of level.entries())pos[v.v]=[x,35+(i+.5)*250/level.length]
  }
  for(const v of g.views)for(const i of v.parents){
   const hot=chain.includes(v.v)&&chain.includes(i);
   const [x,y]=pos[i],[u,z]=pos[v.v],a=Math.atan2(z-y,u-x);
   const col=hot?sea:'#6381a3';
   s+=edge(x,y,u,z,col,hot?2.3:1.2);
   for(const sign of [-1,1])s+=edge(u-23*Math.cos(a),z-23*Math.sin(a),
    u-31*Math.cos(a+sign*.14),z-31*Math.sin(a+sign*.14),col,1.7)
  }
  for(const u of g.views)s+=point(...pos[u.v],id(u.v),u.v===chain.at(-1)?sun:chain.includes(u.v)?sea:dim,false);
  return svg(s)
 }
 function read(rows){
  const g=S.inspect(rows);g.maxSize=Math.max(0,...g.views.map(u=>u.points.length));return g
 }
 globalThis.installStillPanel=function({downloadCSV}){
  const root=document.getElementById('gxStillPanel');
  const pages={inner:'此刻之内',history:'历史分岔',twins:'同一此刻',census:'全部静态图'};
  const entry=new URLSearchParams(location.search).get('still');
  let data,key,g,centre,chain=[],at=0,index=0,page='inner',whole=false,blind=false,open=false,reverse=false,timer;
  root.innerHTML='<div id="stxHead"><div id="stxPages">'+Object.entries(pages).map(([k,s])=>'<button data-page="'+k+'">'+s+'</button>').join('')+
   '</div><div id="stxNav"></div></div><div id="stxStatus" role="status">正在枚举静态关系，核对每一个局部视角…</div>'+
   '<div id="stxGrid" hidden><div id="stxLeft"><div id="stxFocus"></div><div id="stxMap"></div><div id="stxControls"></div><div id="stxKey"></div></div>'+
   '<div id="stxRight"></div></div><div id="stxBase">'+pick('reset','恢复示例')+pick('birth','最早记忆')+pick('branch','三种开端')+pick('sealed','遮去边界')+
   pick('empty','空解')+'<button id="stxSave" disabled>导出记录</button></div>'+
   '<details id="stxMethod"><summary>没有时钟和过程，如何读出一段历史？</summary>'+
   p('本实验直接枚举 0 到 7 个匿名位置的无向关系。不设初态、演化规则、时间坐标或观察者身份。重命名后相同的图只保留一份，空图也保留。编号、字母、颜色、画面位置和翻阅速度均由界面提供。')+
   p('把每个位置都试作视角。它能读到自己、所有直接相连的位置、眼前的全部连线，以及每个可见位置通往视野外的线头数。它不知道线头在外面接到了谁。')+
   p('若甲的视野被乙严格包含，乙能重建甲的完整视野和边界。此时把甲称为乙的候选记忆。两份视野一样大时不定先后。只保留中间无法再插入视角的相邻层，枚举从最小视角通往当前视角的全部路径。')+
   p('每幅局部画面都抹去外部名字，保留中心、内部连线和各位置的线头数。逐幅外观相同的路径合为一种读法。至少三层只是一项研究统计标准。把包含看成记忆、把层次增加读成向前，是观察者判据。内部独白根据这些读数生成。')+
   p('切换读法不会触发关系更新。最早画面表示找不到更小的完整记录。有限的严格包含链本来就有起点，不能据此证明宇宙真的诞生过、时间真的流逝，或这些视角拥有意识。')+'</details>';
  function pause(){clearInterval(timer);timer=null;if($('Play'))$('Play').textContent=reverse?'倒序翻阅':'顺序翻阅'}
  function path(i){
   index=i;chain=g.views[centre]?.stories[i]||[];at=Math.max(0,chain.length-1);reverse=false
  }
  function select(k,v){
   key=k;g=read(data.worlds[k].rows);
   centre=v??g.views.find(u=>u.depth===g.max)?.v;
   path(0)
  }
  function reset(){
   const x=data.examples.base;select(x.key,x.centre);page='inner';whole=false;open=false;blind=false;
   at=Math.min(1,chain.length-1)
  }
  function done(result){
   data=result;reset();
   if(entry==='birth')at=0;
   if(entry==='history')page='history';
   if(entry==='twins'||entry==='sealed'){page='twins';blind=entry==='sealed'}
   if(entry==='empty')select(0);
   if(entry==='census')page='census';
   $('Grid').hidden=$('Save').disabled=$('Head').inert=false;show()
  }
  function fail(msg){
   calc.stop();$('Status').textContent='枚举中断。'+msg
  }
  const calc=genesisCalculator(done,fail,jobs);
  function top(label,sub,extra=''){
   const w=data.worlds[key];
   const sets=data.worlds.map((x,i)=>[i,x]).filter(([,v])=>v.n===w.n);
   $('Nav').innerHTML=extra||menu('N','规模',seq(8).map(i=>[i,i]),w.n)+menu('World','结构',sets.map(([k,v])=>[k,'#'+(v.index+1)+' · '+v.max+' 层']),key);
   $('Status').innerHTML='<span>全部关系固定　·　'+em('没有演化步骤')+'</span><span>翻阅只切换观察位置</span>';
   $('Focus').innerHTML='<b>'+label+'</b>'+em(sub);$('Key').innerHTML='';$('Controls').innerHTML=''
  }
  function inner(){
   const u=g.views[chain[at]],n=chain.length;
   top(whole?'同一个静态整体':'视野之内',u?'画面 '+(at+1)+' / '+n:'无记录');
   $('Map').innerHTML=svg(sky+skyView(g,u,{whole}));
   if(!u){
    $('Right').innerHTML=title('空解也保留')+p('没有位置，没有关系，也没有能够读出记忆的局部。这里既无第一幅画面，也无需从它跳到另一个世界。')+
     tools(pick('reset','回到有记录的样本'));return
   }
   $('Controls').innerHTML=pick('prev','上一幅',false,!at)+'<button id="stxPlay" data-act="play"'+(n<2?' disabled':'')+'>'+(timer?'暂停':reverse?'倒序翻阅':'顺序翻阅')+'</button>'+
    pick('next','下一幅',false,at===n-1)+pick('reverse','倒读',reverse,n<2)+pick('whole',whole?'只看内部':'展开全景',whole);
   $('Key').textContent=whole?'字母是外部索引。金色为当前中心，绿色为完整收录的其他视角。灰色点线也一直存在，只是超出眼前所见。':
    '金色是当前视角，白点是眼前其他位置，紫色线头通向看不见的地方。每幅图都从中心重新排布。';
   const previous=g.views[chain[at-1]];
   const story=!previous?'我找不到一幅比眼前更小、又能完整读出的画面。这就是我能追溯到的开端。':
    '沿这条记忆回看，上一幅里有 '+previous.points.length+' 处，眼前有 '+u.points.length+' 处。'+
    (u.starts>1?'我还能找出 '+u.starts+' 种不同的开端。':'当时有 '+previous.outside+' 个线头伸向看不见的地方，现在'+(u.outside?'有 '+u.outside+' 个。':'所有连线都在眼前。'));
   $('Right').innerHTML=title('我能从此刻读到什么？')+
    stats([u.points.length,'眼前位置'],[u.past.length,'收录的视角'],[u.outside,'边界线头'])+
    '<div class="stxVoice">'+story+'<small>根据局部记录重述</small></div>'+
    title('这一条读法')+'<div class="stxPath">'+(reverse?seq(n).reverse():seq(n)).map(i=>
     pick('at-'+i,(whole?id(chain[i])+' · ':'')+g.views[chain[i]].points.length+' 处',i===at)).join(' → ')+'</div>'+
    p(n>1?'沿选定的包含关系翻阅。越大的视野能完整保留较小的画面。倒读仍是同一组记录。':'没有更小的完整记录。单独这一幅不足以构成一段历史。')+
    tools(pick('history','查看所有来路')+pick('first','这条读法的开端',false,!at))
  }
  function history(){
   const u=g.views[centre];
   top('完整视角的包含关系',u?'终点 '+id(centre):'无终点');
   $('Map').innerHTML=archive(g,chain);
   if(!u){$('Right').innerHTML=title('没有可回溯的视角')+p('空解没有记录。');return}
   $('Controls').innerHTML=menu('Centre','把谁当作此刻',g.views.map(v=>[v.v,id(v.v)+' · '+v.depth+' 层']),centre)+pick('read','进入这条读法',true);
   $('Key').textContent='箭头从小视野指向完整包含它的大视野。这里只画相邻层的包含关系。绿色标出所选路径，金色为终点。';
   const paths=u.stories.map((r,i)=>[pick('path-'+i,route(r),index===i),r.length,g.views[r[0]].points.length+' 处']);
   $('Right').innerHTML=title('同一份现在，有几种过去？')+
    stats([u.paths.length,'按位置计的路径'],[u.stories.length,'不同读法'],[u.starts,'不同开端'])+
    '<div class="stxScroll">'+table(['选一条路径','层数','开端所见'],paths)+'</div>'+
    p('去掉字母，逐幅画面相同的路径只算一种。'+(u.paths.length>u.stories.length?'这里有 '+(u.paths.length-u.stories.length)+' 条路径与其他路径外观重复。':''))+
    p('开端只代表沿这条路径再也读不到更早的完整视角。多个开端可以一起保存在眼前。')
  }
  function twins(){
   const group=data.examples[blind?'cut':'twins'];
   const [a,b]=group.map(x=>{
    const w=data.worlds[x.key],z=read(w.rows);
    return {w,g:z,u:z.views[x.centre]}
   });
   top(blind?'忽略边界的代价':'相同的眼前所见',open?'展开两个整体':'隐藏外界',pick('same','保留线头',!blind)+pick('blind','遮去线头',blind));
   const draw=({g,u,w},cx)=>skyView(g,u,{small:true,whole:open,blind,cx,cy:145})+
    txt(cx,25,w.n+' 个位置 · #'+(w.index+1),ice,14)+txt(cx,267,
     !open?(blind?'线头未读':u.outside+' 个边界线头'):blind?u.past.length+' 个完整旧视角':'最多再接 '+u.ahead+' 层',sea,14);
   $('Map').innerHTML=svg(sky+edge(255,20,255,280,'#47566d',1,'3 5')+draw(a,126)+draw(b,384));
   $('Controls').innerHTML=pick('open',open?'只看内部':'展开两个全景',true)+pick('left','进入左图')+pick('right','进入右图');
   $('Key').textContent='两幅图来自枚举结果。内部图抹去字母后按相同规则排布。上方编号属于实验者，内部视角读不到。';
   $('Right').innerHTML=blind?
    title('看不见外界，会多出记忆吗？')+
    p('不看边界时，两个中心都只看到两条分开的线。若误以为外面再没有东西，就会把左图的 '+em(a.u.falsePast.length)+' 个残缺视角当成完整记忆。')+
    table(['恢复边界后','左图','右图'],[['通往外界的线头',a.u.outside,b.u.outside],['真正完整的旧视角',a.u.past.length,b.u.past.length]])+
    p('左图两端还有看不见的联系。右图两端的全部联系都能在眼前复原。缺少记录不能直接当作记录了空无。'):
    title('同样的现在能决定未来吗？')+
    p('连每个可见位置通向外界的线头数都相同。两边的观察者无法凭眼前的资料判断自己属于哪一幅整体。')+
    table(['外部核对','左图','右图'],[['所见位置',a.u.points.length,b.u.points.length],['完整旧视角',a.u.past.length,b.u.past.length],
     ['最长后续层数',em(a.u.ahead),em(b.u.ahead)]])+
    p('后续指更大的视角还能把这一幅收录多少层。它描述静态关系能容纳的延续，没有预测哪件事将来会发生。')
  }
  function census(){
   const totals=data.totals,all=data.worlds.length,last=totals.at(-1);
   top('按位置数穷举',all+' 个整体',pick('empty','空解')+pick('uniform','完全对称'));
   $('Map').innerHTML='<div class="stxCensus">'+table(['位置','全部','≥ 2 层','≥ 3 层','≥ 4 层','多开端'],
    totals.map(s=>[s.n,s.all,s.pair,s.chain,s.four,s.many]))+'</div>';
   $('Key').textContent='按重命名去重。只要有一个视角满足条件，整张图就计一次。多开端表示同一个视角含至少两种外观不同的最早画面。各列可以重叠。';
   $('Controls').innerHTML=pick('reset','看最长的一组')+pick('branch','看多种开端');
   $('Right').innerHTML=title('静止的整体一定有历史吗？')+
    stats([totals.find(x=>x.chain).n,'三层最少位置'],[last.four,'七位置有四层'],[last.max,'最长层数'])+
    p('七位置共有 '+last.all+' 种整体，其中 '+em(last.chain)+' 种至少包含三层完整视角。完全相同的视野没有严格先后。空解中连观察位置也没有。')+
    p('每增加一层都要多出至少一个位置。包含链上的所有中心也必须彼此相连。因此 k 层至少要有 k 个共同中心和 k − 1 个额外位置。')+
    p('这里统计的是容纳记录的结构。没有给定意识、真实经历或物理时间。')
  }
  function show(){
   for(const el of $('Pages').children)el.setAttribute('aria-pressed',el.dataset.page===page);
   ({inner,history,twins,census})[page]()
  }
  function play(){
   if(timer){pause();return}
   const end=reverse?0:chain.length-1;
   if(at===end)at=reverse?chain.length-1:0;
   timer=setInterval(()=>{at+=reverse?-1:1;if(at===end)pause();show()},1400);show()
  }
  root.onclick=e=>{
   const b=e.target.closest('button');if(!data||!b||b.disabled)return;
   const action=b.dataset.act;
   if(action==='play'){play();return}
   pause();
   if(b.dataset.page){page=b.dataset.page;show();return}
   if(!action)return;
   const [op,k]=action.split('-');
   if(op==='reset'||op==='birth'||op==='branch'){
    reset();if(op==='birth')at=0;if(op==='branch')page='history'
   }
   if(op==='empty'||op==='uniform'){
    select(op==='empty'?0:data.worlds.length-1);page='inner';whole=op==='uniform'
   }
   if(op==='sealed'||op==='same'||op==='blind'){page='twins';blind=op!=='same';open=false}
   if(op==='open')open=!open;
   if(op==='left'||op==='right'){
    const x=data.examples[blind?'cut':'twins'][op==='left'?0:1];
    select(x.key,x.centre);
    // Open at the matched view, keeping a longest continuation available.
    const choices=g.views.flatMap(v=>v.stories.map((r,i)=>({end:v.v,r,i})))
     .filter(c=>c.r.includes(x.centre)).sort((a,b)=>b.r.length-a.r.length);
    if(choices.length){
     centre=choices[0].end;path(choices[0].i);at=chain.indexOf(x.centre)
    }
    page='inner';whole=true
   }
   if(op==='path')path(+k);
   if(op==='read'){page='inner';at=0;whole=false}
   if(op==='history')page='history';
   if(op==='first')at=0;
   if(op==='prev')at--;
   if(op==='next')at++;
   if(op==='whole')whole=!whole;
   if(op==='at')at=+k;
   if(op==='reverse')reverse=!reverse;
   show()
  };
  root.onchange=e=>{
   pause();const k=e.target.id.slice(3),v=+e.target.value;
   if(k==='N'){
    const best=data.totals[v].max;
    select(data.worlds.findIndex(w=>w.n===v&&w.max===best))
   }
   if(k==='World')select(v);
   if(k==='Centre'){centre=v;path(0)}
   show();$(k)?.focus()
  };
  $('Save').onclick=()=>{
   if(!data)return;
   const rows=[['规模','结构号','关系表位掩码','视角','可见位置','外部线头数','完整旧视角','直接前史','最长层数','最长后续层数','位置路径数','不同开端','按外观去重的读法']];
   for(const w of data.worlds){
    if(!w.n)rows.push([0,1,'','','','','','',0,0,0,0,'']);
    for(const u of S.inspect(w.rows).views)rows.push([w.n,w.index+1,w.rows.join(' '),id(u.v),u.points.map(id).join(' '),
     u.outside,u.past.map(id).join(' '),u.parents.map(id).join(' '),u.depth,u.ahead,u.paths.length,u.starts,u.stories.map(route).join(' / ')])
   }
   downloadCSV('Genesis-Still.csv',rows)
  };
  $('Head').inert=true;calc.send({kind:'run'});
  return {pause,dispose(){pause();calc.stop()}}
 }
})();
