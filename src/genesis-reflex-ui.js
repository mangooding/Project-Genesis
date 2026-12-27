(function(){
 'use strict';
 const S=GenesisReflex,$=id=>document.getElementById('rfx'+id);
 const sea='#81efd4',ice='#e1eeff',sun='#ffcd88',iris='#cab4ff',dim='#9eb4cf';
 const id=i=>'ABCDEFGH'[i],seq=n=>Array.from({length:n},(_,i)=>i);
 const bit=S.bit,fmt=n=>n.toLocaleString('en-US');
 const pick=(k,s,on=false,disabled=false)=>'<button data-act="'+k+'"'+(on?' aria-pressed="true"':'')+(disabled?' disabled':'')+'>'+s+'</button>';
 const p=s=>'<p>'+s+'</p>',em=s=>'<em>'+s+'</em>',title=s=>'<h3>'+s+'</h3>',tools=s=>'<div class="rfxTools">'+s+'</div>';
 const stats=(...a)=>'<div class="rfxStats">'+a.map(([n,s])=>'<div><b>'+n+'</b>'+s+'</div>').join('')+'</div>';
 const menu=(k,label,options,v)=>'<label>'+label+' <select id="rfx'+k+'">'+options.map(([i,s])=>'<option value="'+i+'"'+(i===v?' selected':'')+'>'+s+'</option>').join('')+'</select></label>';
 const table=(cols,rows)=>'<table><thead><tr>'+cols.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const txt=(x,y,s,c=ice,z=15)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" font-size="'+z+'" fill="'+c+'">'+s+'</text>';
 const dot=(x,y,r,c,d=1,fill='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+c+'" stroke-width="'+d+'" fill="'+fill+'"/>';
 const box=(x,y,w,h,c,r=5)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+r+'"/>';
 const sky=seq(165).map(i=>dot(i*137.71%510,i*i*31.273%284,i%6?.57:1,'none',0,'#c4d8fd55')).join('');
 function svg(s){return '<svg focusable="false" viewBox="0 0 510 284">'+sky+s+'</svg>'}

 const warn=s=>'<span class="rfxWarn">'+s+'</span>';
 const voice=s=>'<div class="rfxVoice">'+s+'</div>';
 const set=(suffix,value)=>{$(suffix).innerHTML=value};

 const sites=seq(6),glyph=n=>n?'●':'○',answer=n=>n?'响应':'不响应';
 const stages=['未响应','一阶响应','区分读取','形成记录','反馈生效','切断与恢复'];
 const examples={flash:['一闪而过',218,22,1],cycle:['周期反馈',250,22,1],inverse:['反向记录',678,17,0],still:['原地不动',992,22,0]};
 const branches=['自然演化','只翻转记录','阻断传递','只恢复记录'];
 const line=(x,y,u,v,c,w=1,d='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-dasharray="'+d+'"/>';
 const node=(x,y,v,c,mark=false)=>{
  let a=mark?dot(x,y,22,c+'65',1,c+'12'):'';
  a+=dot(x,y,15,c,1.2,'#0a1524')+dot(x,y,11,c+'55',1,v?c:c+'14');
  return a+txt(x,y,v,v?'#081527':c,14)
 };
 const series=(state,y,x=124,dx=63,colour=()=>dim,mark=()=>false)=>
  sites.map(i=>node(x+dx*i,y,bit(state,i),colour(i),mark(i))).join('');
 function trajectory(q,at,plain){
  const {a,b,c,s,x,y,rule}=q,states=[s,x,y,S.step(rule,y)];
  const px=i=>110+68*i,py=j=>54+65*j;
  let g='';
  for(const i of sites)g+=txt(px(i),19,id(i),dim,15);
  for(const t of [0,1,2]){
   const state=states[t],next=states[t+1];
   for(const i of sites){
    const delta=next^S.step(rule,S.toggle(state,i));
    for(const j of sites)if(bit(delta,j))g+=line(px(i),py(t),px(j),py(t+1),'#7397c83d',1.1)
   }
  }
  if(!plain){
   for(const [t,i,j,col,active] of [[0,a,b,sea,q.level>=1],[1,b,c,iris,bit(q.y^q.cut,c)],[2,a,b,sun,q.trials[0].r]]){
    const shade=active?col:'#75839b';
    if(active)g+=line(px(i),py(t),px(j),py(t+1),shade+'1c',11);
    g+=line(px(i),py(t),px(j),py(t+1),shade,2.6,active?'':'4 5')
   }
  }
  const accent=[[a],[b],[a,c],[b]];
  states.forEach((state,t)=>{
   g+=txt(46,py(t),'第 '+(at+t)+' 步',dim,14);
   g+=series(state,py(t),110,68,i=>plain?(bit(state,i)?sea:dim):accent[t].includes(i)?(i===c?iris:t<2?sea:sun):dim,i=>!plain&&accent[t].includes(i))
  });
  return svg(g)
 }
 // The two backgrounds retain identical outputs for the current input
 // in a qualifying example. Individual counterfactuals are not dynamics.
 function grid(q){
  const [a,b,c,h]=[q.a,q.b,q.c,q.h].map(id);
  let g=txt(255,24,'把 '+a+' 分别置为 0 和 1，比较 '+b+' 的下一次输出',ice,16);
  for(const i of [0,1]){
   const row=q.cells.slice(i*2,i*2+2).sort((p,v)=>p.source-v.source),x=132+246*i;
   const same=row[0].record===row[1].record;
   g+=box(x-112,50,224,210,'#142538',10)+txt(x,74,'背景 '+h+' = '+row[0].context,ice,16);
   row.forEach((r,j)=>{
    const u=x-50+100*j;
    g+=txt(u,109,a+' = '+r.source,dim,14)+node(u,143,r.out,sea)+txt(u+27,143,b,dim,13)
   });
   g+=txt(x,184,b+' 对 '+a+answer(row[0].r),row[0].r?sea:sun,16)+
    line(x-87,204,x+87,204,'#405475')+txt(x,231,'再一步，'+c+' = '+(same?row[0].record:row[0].record+' 或 '+row[1].record),iris,16)
  }
  return svg(g)
 }
 function experiment(q,branch){
  const {s,x,blocked,a,b,c}=q,u=q.trials[branch],first=branch>=2?blocked:x;
  let g=sites.map(i=>txt(110+i*68,20,id(i),dim,15)).join('');
  for(const [j,t] of [s,first,u.state].entries()){
   const y=54+j*65,changed=j===1&&branch>=2?b:j===2&&branch%2?c:-1;
   g+=txt(44,y,['开始','一步后','两步后'][j],dim,14)+
    series(t,y,110,68,i=>i===changed?sun:i===b?sea:i===c?iris:dim,i=>i===changed)
  }
  const left=id(a)+' = 0 时，'+id(b)+' → '+u.off,right=id(a)+' = 1 时，'+id(b)+' → '+u.on;
  g+=box(26,221,458,45,'#14283a')+txt(127,243,left,ice,15)+txt(300,243,right,ice,15)+
   txt(436,243,answer(u.r),u.r?sea:sun,15);
  return svg(g)
 }
 function network(state,chosen){
  const order=[0,1,2,5,4,3],xy=sites.map(i=>{
   const a=order.indexOf(i)*Math.PI/3-Math.PI/2;
   return [255+186*Math.cos(a),142+105*Math.sin(a)]
  });
  let g='';
  for(const i of sites)for(const j of S.neighbors[i])if(j<i){
   const selected=i===chosen||j===chosen;
   g+=line(...xy[i],...xy[j],selected?sea:'#6688ad70',selected?2.5:1.3)
  }
  xy.forEach(([x,y],i)=>{
   const c=i===chosen?sun:S.neighbors[chosen].includes(i)?sea:dim;
   g+=node(x,y,bit(state,i),c,i===chosen)+txt(x+(x<255?-32:32),y,id(i),c,17)
  });
  return svg(g)
 }
 function chart(data){
  let g=txt(255,22,'起始时通过各项检验的组合数',ice,16);
  data.counts.forEach((x,i)=>{
   const y=58+i*37;
   g+=txt(70,y,i?stages[i]:'全部组合',i===5?sea:ice,14)+box(132,y-7,263,14,'#152537')+
    box(132,y-7,263*x/data.counts[0],14,i===5?sea:iris,0)+txt(454,y,fmt(x),i===5?sea:ice)
  });
  return svg(g+txt(255,269,'条长按实际比例绘制',dim,13))
 }
 function jobs(){return ()=>GenesisReflex.study()}
 globalThis.installReflexPanel=function({downloadCSV}){
  const root=document.getElementById('gxReflexPanel');
  const pages={flow:'内部演化',probe:'读取的痕迹',cut:'切断与恢复',rule:'改规则',survey:'穷举'};
  const entry=new URLSearchParams(location.search).get('reflex');
  let rule,seed,at,selected,page='flow',path,ranks,q,choice,branch=0,chosen=0,plain=false,timer,data,hit=0;
  root.innerHTML='<div id="rfxHead"><div id="rfxPages">'+Object.entries(pages).map(([k,s])=>'<button data-page="'+k+'">'+s+'</button>').join('')+
   '</div><div id="rfxNav"></div></div><div id="rfxStatus" role="status"></div>'+
   '<div id="rfxGrid"><div id="rfxLeft"><div id="rfxFocus"></div><div id="rfxMap"></div><div id="rfxControls"></div><div id="rfxKey"></div></div>'+
   '<div id="rfxRight"></div></div><div id="rfxBase"></div>'+
   '<details id="rfxMethod"><summary>谁在读取？规则、对照与证据边界</summary>'+
   p('只给四个匿名位置之间的六对关系各一个亮暗值。两对关系共享端点就彼此相邻。A 至 F 是六处差异的显示名，对面的 A 与 F、B 与 E、C 与 D 互不相邻。初态编号从 A 的最低位算起。')+
   p('每处只按自己的值和四个邻居的亮点数更新。十种输入各可输出 0 或 1，穷举 1,024 张表。每张表在六处相同、全程固定。规定了二值、邻接与同步更新。没有输入输出分工，也不把“它读到了什么”的判断送回系统。')+
   p('内部演化只用原规则。观察时再穷举 48 种位置取法。以下用默认例说明。把 A 分别设为 0 和 1，若下一步 B 不同，称 B 对 A 有响应。F 与 A 互不相邻。D 是 B 的另一个邻居。')+
   p('同时比较两种 A 与两种 D。要求原背景下有响应，换 D 后无响应。固定原来的 A，换 D 后第一步 B 和 F 均保持相同。两步后的 F 却能在四种情况下区分有无响应，允许正反两种对应。')+
   p('还要求 B、F 先后确实改变，且阻止 B 的这次改变能改变随后 F 的值。若单翻 F 能改变下一次 B 对 A 的响应，就有反馈。最后，阻止 B 改变须使这次响应也不同，再只把 F 放回自然值，响应须恢复。')+
   p('角色、响应、切断和恢复是事后检验。四种情况下的对应不排除共同背景的影响。恢复的是下一次响应能力，不要求整条轨迹复原。没有证明结构理解了“存在”或具有意识。')+'</details>';
  function pause(){
   clearInterval(timer);timer=null;
   const b=root.querySelector('[data-act="play"]');
   if(b)b.textContent='自动推演'
  }
  function inspect(auto=true){
   if(auto)choice=ranks[at].choice;
   q=S.audit(rule,path.states[at],...choice);branch=0
  }
  function reset(r,s,i=0,key=''){
   pause();rule=r;seed=s;selected=key;at=i;chosen=0;plain=false;
   path=S.orbit(rule,seed);
   ranks=path.states.map(t=>S.scan(rule,t));inspect()
  }
  function sample(key){
   const [,r,s,i]=examples[key];
   reset(r,s,i,key)
  }
  function go(k){pause();plain=false;page=k;show()}
  const lab=()=>[q.a,q.b,q.c,q.h].map(id);
  const route=()=>lab().slice(0,3).join(' → ');
  function roleMenu(){
   return menu('Role','检验',S.probes.map(([a,b,h],i)=>[i,id(a)+' → '+id(b)+' → '+id(S.opposite(a))+' · '+id(h)+' 背景']),
    S.probes.findIndex(([a,b,h])=>a===q.a&&b===q.b&&h===q.h))
  }
  function progress(){
   return '<div id="rfxRail">'+path.states.map((s,i)=>pick('step-'+i,
    '第 '+i+' 步<b>'+s+'</b>'+(plain?'':ranks[i].best===5?'◆':ranks[i].best===4?'◇':''),i===at)).join('')+'</div>'
  }
  function flow(){
   const [a,b,c]=lab(),best=ranks[at].best,record=q.level>=2;
   set('Focus','<span>从第 '+at+' 步看后续三步</span><span>周期 '+path.period+' · 返回第 '+path.start+' 步</span>');
   set('Map',trajectory(q,at,plain));
   set('Controls',progress()+tools(pick('restart','从头')+pick('prev','上一步',false,!at)+pick('play',timer?'暂停':'自动推演')+
    pick('next','下一步')+pick('raw',plain?'恢复检验':'隐藏检验',plain)));
   set('Key',plain?'只显示原始的亮暗值。每一行只由上一行和同一张规则表决定。':
    '细线表示只翻转起点会改变终点。◆ 通过全部检验，◇ 有反馈但未通过恢复检验。');
   if(plain){
    set('Right',title('只保留六处差异的自然变化')+
     p('每处只接收自身和四个邻居的值。标注、角色分配和切断试验都不参与下一步计算。')+
     table(['步','状态','亮着的位置'],path.states.map((s,i)=>[i,s,sites.filter(v=>bit(s,v)).map(id).join(' ')||'无']))+
     voice('再次遇到状态 '+path.states[path.start]+' 时，往后每 '+path.period+' 步重复一次。'));return
   }
   const repeat=at>=path.start;
   const note=q.level===5?'切断传递，响应随之改变。只恢复 '+c+'，原来的响应就回来。':
    q.level===4?'单独翻转 '+c+' 能改变后续响应，但切断与恢复没有同时通过。':
    q.level===3?'第二处变化留下了痕迹，却未能改变原先的响应关系。':
    q.level===2?'只在四种对照中对应，传递证据仍不足。':
    q.level===1?'这里能找到影响，但没有通过更高一级的记录检验。':'在这个状态，单独翻动任一邻居都不改变下一步的输出。';
   set('Right',title('第 '+at+' 步 · '+stages[q.level])+
    stats([q.s,'当前状态'],[ranks[at].counts[best]+' / 48','最强结果的取法'],[repeat?'周期内':'过渡中','轨迹位置'])+
    table(['本步检验',route()],[
     [b+' 是否响应 '+a,q.level>=1?em('是'):'否'],
     [c+' 能否区分有无响应',record?em('通过'):'未通过'],
     ['阻止 '+b+' 改变，'+c+' 随之不同',q.level>=3?em('通过'):'未通过'],
     [c+' 反过来影响这份响应',q.level>=4?em('通过'):'未通过']])+
    voice(note)+tools(pick('detail','看四组对照')+pick('surgery','试着切断'))+
    p('先按同一张表算出轨迹，再查哪些位置可能承担这些作用。'))
  }
  function probe(){
   const [a,b,c,h]=lab(),coverage=S.coverage(rule,q.a,q.b);
   const direct=q.cells[0].record===q.cells[0].r;
   const agree=direct?coverage.direct:coverage.inverse,miss=direct?coverage.inverse:coverage.direct;
   set('Focus','<span>'+route()+'</span><span>背景差异 '+h+'</span>');
   set('Map',grid(q));
   set('Controls',tools(roleMenu()+pick('best','自动选择')));
   set('Key','每次只改 '+a+' 和 '+h+' 的初值。若同一背景中两列的 '+b+' 不同，就说 '+b+' 响应了 '+a+'。');
   set('Right',title(c+' 区分的是值，还是响应关系？')+
    table([h,a,b+' 一步后',c+' 一步后','有响应',c+' 两步后'],
     q.cells.map(x=>[x.context,x.source,x.out,x.prior,x.r?em('有'):'无',x.record]))+
    voice(q.level>=2?'第一行与第三行的 '+b+' 值都是 '+q.cells[0].out+'。两步后的 '+c+' 却能在四种情况下区分是否有响应，'+(direct?'1':'0')+' 对应有响应。':
     '这四组对照没有同时满足响应、记录相同和后续可区分的条件。')+
    p('按原状态的对应方式检查全部 64 种状态，有 '+em(agree.length+' 种')+' 一致。'+
     (miss.length?'状态 '+miss[0]+' 就是反例。':'')+' 背景也可能造成这种对应，继续切断传递做检验。')+
    tools(pick('surgery','进入切断试验')+(miss.length?pick('exception','载入反例'):''))
   )
  }
  function cut(){
   const [a,b,c]=lab(),t=q.trials;
   set('Focus','<span>'+branches[branch]+'</span><span>再试 '+a+' → '+b+'</span>');
   set('Map',experiment(q,branch));
   set('Controls',tools(branches.map((s,i)=>pick('trial-'+i,s,i===branch)).join('')));
   set('Key','金色圈是干预处。阻断时只改第一步的 '+b+'，恢复时只把第二步的 '+c+' 设回自然值。');
   const dif=t[2].r!==t[0].r,recovered=t[3].r===t[0].r;
   set('Right',title('记录能改变下一次读取吗？')+
    p('两步后，再分别令 '+a+' 为 0 和 1。表中两列 '+b+' 是再下一步的输出。')+
    table(['干预',c,a+'=0 时 '+b,a+'=1 时 '+b,'响应'],t.map((u,i)=>[
     i===branch?em(branches[i]):branches[i],u.signal,u.off,u.on,answer(u.r)]))+
    voice(q.level===5?'自然状态下'+answer(t[0].r)+'。阻断后变为'+answer(t[2].r)+'，只恢复 '+c+' 后又回到'+answer(t[3].r)+'。':
     !dif?'阻断后响应没有改变，不能把反馈归因于这条传递路径。':
     !recovered?'单独恢复记录没有找回原来的响应。':'局部响应虽然恢复，前面的因果检验尚未全部通过。')+
    p('这里恢复的是 '+b+' 是否对 '+a+' 敏感。两列的具体输出可以和原先不同。对照不会改写原轨迹。'))
  }
  function rules(){
   const t=bit(seed,chosen),m=S.neighbors[chosen].reduce((s,j)=>s+bit(seed,j),0),next=S.step(rule,seed);
   set('Focus','<span>初态 '+seed+' · 六处差异</span><span>同一规则用于所有位置</span>');
   set('Map',network(seed,chosen));
   set('Controls',tools(menu('Chosen','查看',sites.map(i=>[i,id(i)]),chosen)+pick('shuffle','随机规则与初态')));
   set('Key','金色为所选位置，绿色为它的四个邻居。另一处不直接影响它。字母只是查阅用的编号。');
   set('Right',title('改一格输出，整条轨迹会怎样？')+
    '<div id="rfxEdit"><label>规则 <input id="rfxRule" type="number" min="0" max="1023" value="'+rule+'"></label>'+
    '<label>初态 <input id="rfxSeed" type="number" min="0" max="63" value="'+seed+'"></label>'+pick('apply','载入')+'</div>'+
    '<div id="rfxBits">'+sites.map(i=>pick('bit-'+i,id(i)+' '+bit(seed,i),!!bit(seed,i))).join('')+'</div>'+
    table(['自身 ＼ 亮邻居',0,1,2,3,4],[0,1].map(v=>[v,...seq(5).map(n=>pick('rule-'+(v*5+n),bit(rule,v*5+n),t===v&&m===n))]))+
    voice(id(chosen)+' 初值为 '+t+'，四个邻居里有 '+m+' 个亮点。下一步输出 '+bit(next,chosen)+'。')+
    tools(pick('run','从初态开始')+pick('peak','查看最强结果'))+
    p('点字母切换初值，点表格切换输出。规则编号从上排左端的最低位算起。'))
  }
  function survey(){
   set('Focus','<span>1,024 张规则表 × 64 个初态</span><span>每组 48 种取法</span>');
   set('Key','每组按能通过的最高一级计数，也计入所有前级。置换字母或交换亮暗后的组合保留。');
   if(!data){set('Map','正在枚举规则、状态与全部轨迹…');set('Controls','');set('Right','');return}
   set('Map',chart(data));
   set('Controls',tools(menu('Hit','实例',data.hits.map((r,i)=>[i,'规则 '+r.rule+' · 状态 '+r.s+' · '+(r.level===5?'可恢复':r.cycle?'周期反馈':'有反馈')]),hit)+pick('open','载入实例')));
   set('Right',title('有多少闭环能一直重现？')+
    table(['至少达到','当步','曾达到','周期内','规则数'],stages.slice(1).map((s,i)=>[s,...['counts','ever','onCycle','rules'].map(k=>fmt(data[k][i+1]))]))+
    p('“曾达到”包含从初态继续推演才出现的结果。“周期内”要求初态本身会再次出现。规则数按不同规则表统计。')+
    voice('通过全部检验的 '+data.counts[5]+' 组中，能在周期内重现的有 '+data.onCycle[5]+' 组。另有 '+(data.ever[5]-data.counts[5])+' 个起点会在后续进入通过状态。')+
    p('放宽到只要求反馈，有 '+data.onCycle[4]+' 组会重现。若要求同一位置在全部 64 种状态下都能标记有无响应，并且有、无都出现，则有 '+data.universal+' 张规则表通过。'))
  }
  function show(){
   const census=page==='survey';
   for(const b of $('Pages').children)b.setAttribute('aria-pressed',b.dataset.page===page);
   set('Nav',census?'':em('规则 '+rule)+'<span>初态 '+seed+'</span>'+(page==='rule'?'':pick('edit','编辑')));
   set('Status',census?'扫描全部 65,536 组，不筛掉静止或无响应的组合。':
    page==='rule'?'规则只看自身与亮邻居的个数。编辑后从初态重新计算。':
    '<span>第 '+at+' 步 · 状态 '+q.s+'</span><span>'+(plain&&page==='flow'?'关闭全部判读标注':page==='flow'?'每一步都按相同的局部规则更新，检验只在事后进行。':'检验 '+route()+' · 以 '+id(q.h)+' 为背景')+'</span>');
   set('Base','示例 '+Object.entries(examples).map(([k,[name]])=>pick(k,name,selected===k&&!census)).join('')+
    '<button id="rfxSave"'+(census&&!data?' disabled':'')+'>'+(census?'导出统计':'导出轨迹')+'</button>');
   ({flow,probe,cut,rule:rules,survey})[page]()
  }
  function move(i){
   at=i;inspect();show()
  }
  function advance(){move(at+1===path.states.length?path.start:at+1)}
  function peak(){
   const highest=Math.max(...ranks.map(r=>r.best));
   at=ranks.findIndex(r=>r.best===highest);page='flow';inspect();show()
  }
  function save(){
   if(page==='survey'){
    downloadCSV('Genesis-Reflex-Census.csv',[
     ['检验','当步通过','曾达到','周期内','规则数'],...stages.map((s,i)=>[s,data.counts[i],data.ever[i],data.onCycle[i],data.rules[i]]),
     [],['规则','初态','最高级别','周期内'],...data.hits.map(u=>[u.rule,u.s,stages[u.level],u.cycle?'是':'否'])]);return
   }
   const [a,b,c,h]=lab();
   const out=[['规则','初态','步','状态',...sites.map(id),'周期起点','周期长度','最高级别','取法数'],
    ...path.states.map((s,i)=>[rule,seed,i,s,...sites.map(j=>bit(s,j)),path.start,path.period,stages[ranks[i].best],ranks[i].counts[ranks[i].best]]),
    [],['当前步','试验状态',h,a,b+' 一步后',c+' 一步后','有无响应',c+' 两步后'],
    ...q.cells.map(u=>[at,u.s,u.context,u.source,u.out,u.prior,u.r,u.record]),
    [],['试验','两步后状态',c,a+'=0 时 '+b,a+'=1 时 '+b,'响应'],
    ...q.trials.map((u,i)=>[branches[i],u.state,u.signal,u.off,u.on,u.r])];
   downloadCSV('Genesis-Reflex.csv',out)
  }
  function apply(){
   for(const [key,max] of [['Rule',1023],['Seed',63]]){
    const field=$(key),v=field.valueAsNumber;
    if(!Number.isInteger(v)||v<0||v>max){
     field.value=key==='Rule'?rule:seed;set('Status','请输入 0 至 '+max+' 之间的整数。');return
    }
   }
   reset($('Rule').valueAsNumber,$('Seed').valueAsNumber);show()
  }
  root.onkeydown=e=>{if(e.key==='Enter'&&e.target.type==='number'){e.preventDefault();apply()}};
  root.onchange=e=>{
   const t=e.target,v=Number(t.value);
   if(t.tagName!=='SELECT')return;
   if(t.id==='rfxHit'){hit=v;return}
   if(t.id==='rfxRole'){choice=S.probes[v];inspect(false)}
   if(t.id==='rfxChosen')chosen=v;
   show();document.getElementById(t.id)?.focus({preventScroll:true})
  };
  root.onclick=e=>{
   const b=e.target.closest('button');
   if(!b||b.disabled)return;
   const k=b.dataset.act;
   if(b.id==='rfxSave'){save();return}
   if(k==='play'){
    if(timer)pause();
    else{timer=setInterval(advance,1250);b.textContent='暂停'}
    return
   }
   pause();
   if(b.dataset.page){
    if(b.dataset.page==='flow')inspect();
    go(b.dataset.page);return
   }
   if(!k)return;
   if(Object.hasOwn(examples,k)){sample(k);go('flow');return}
   const [action,index]=k.split('-'),i=Number(index);
   if(action==='step'){move(i);return}
   if(action==='trial'){branch=i;show();return}
   if(action==='bit'||action==='rule'){
    const pos=chosen;
    reset(action==='rule'?S.toggle(rule,i):rule,action==='bit'?S.toggle(seed,i):seed);chosen=pos;show()
   }
   if(k==='restart'||k==='run'){page='flow';move(0);return}
   if(k==='next'){advance();return}
   if(k==='prev'){move(at-1);return}
   if(k==='raw'){plain=!plain;show()}
   if(k==='detail')go('probe');
   if(k==='surgery')go('cut');
   if(k==='edit')go('rule');
   if(k==='best'){inspect();show()}
   if(k==='exception'){
    const {direct,inverse}=S.coverage(rule,q.a,q.b),counter=q.cells[0].record===q.cells[0].r?inverse[0]:direct[0];
    const old=choice;reset(rule,counter);choice=old;inspect(false);show()
   }
   if(k==='shuffle'){reset(Math.floor(Math.random()*1024),Math.floor(Math.random()*64));show()}
   if(k==='peak')peak();
   if(k==='apply')apply();
   if(k==='open'){const r=data.hits[hit];reset(r.rule,r.s);go('flow')}
   root.querySelector('[data-act="'+k+'"]')?.focus({preventScroll:true})
  };
  function done(result){data=result;if(page==='survey')show()}
  const calc=genesisCalculator(done,()=>done(jobs()()),jobs);
  sample(Object.hasOwn(examples,entry)?entry:'flash');
  if(Object.hasOwn(pages,entry))page=entry;
  show();calc.send({kind:'run'});
  return {pause,dispose(){pause();calc.stop();root.onchange=root.onclick=root.onkeydown=null}}
 }
})();
