(function(){
 'use strict';
 const S=GenesisPersist,$=id=>document.getElementById('ptx'+id);
 const sea='#81efd4',ice='#e1eeff',sun='#ffcd88',iris='#cab4ff',dim='#9eb4cf';
 const id=i=>'ABCDEFGHIJK'[i],seq=n=>Array.from({length:n},(_,i)=>i);
 const bit=GenesisReflex.bit,fmt=n=>n.toLocaleString('en-US');
 const pick=(k,s,on=false,disabled=false)=>'<button data-act="'+k+'"'+(on?' aria-pressed="true"':'')+(disabled?' disabled':'')+'>'+s+'</button>';
 const p=s=>'<p>'+s+'</p>',em=s=>'<em>'+s+'</em>',title=s=>'<h3>'+s+'</h3>',tools=s=>'<div class="ptxTools">'+s+'</div>';
 const stats=(...a)=>'<div class="ptxStats">'+a.map(([n,s])=>'<div><b>'+n+'</b>'+s+'</div>').join('')+'</div>';
 const menu=(k,label,options,v)=>'<label>'+label+' <select id="ptx'+k+'">'+options.map(([i,s])=>'<option value="'+i+'"'+(i===v?' selected':'')+'>'+s+'</option>').join('')+'</select></label>';
 const table=(cols,rows)=>'<table><thead><tr>'+cols.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const txt=(x,y,s,c=ice,z=15)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" font-size="'+z+'" fill="'+c+'">'+s+'</text>';
 const dot=(x,y,r,c,d=1,fill='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+c+'" stroke-width="'+d+'" fill="'+fill+'"/>';
 const box=(x,y,w,h,c,r=5)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+r+'"/>';
 const sky=seq(165).map(i=>dot(i*137.71%510,i*i*31.273%284,i%6?.57:1,'none',0,'#c4d8fd55')).join('');
 function svg(s){return '<svg focusable="false" viewBox="0 0 510 284">'+sky+s+'</svg>'}

 const warn=s=>'<span class="ptxWarn">'+s+'</span>';
 const voice=s=>'<div class="ptxVoice">'+s+'</div>';
 const set=(suffix,value)=>{$(suffix).innerHTML=value};


 const experiments={
  pair:['交替维持',11,3,172,155,'orbit'],
  rescue:['绕路复原',8,2,116,55,'cut'],
  scale:['跨尺度',10,2,390,48,'scale'],
  repeat:['仅仅重复',7,2,302,3,'cut'],
  flash:['一闪而过',6,2,218,22,'orbit']
 };
 const arms=['自然演化','擦除记录','阻断传递','阻断后补回'];
 const colors=[sea,sun,'#fc9ca6',iris];
 const route=p=>p.slice(0,3).map(id).join(' → ');
 const steps=(path,i)=>path.states[i<path.start?i:path.start+(i-path.start)%path.period];
 const formatLoop=x=>x.length>7?x.slice(0,3).join(' → ')+' … '+x[x.length-1]:x.join(' → ');
 const dims=[];
 for(let n=6;n<=11;n++)for(let d=2;d<n/2;d++)dims.push([n,d]);
 const jobs=()=>({n,d})=>GenesisPersist.survey(n,d);
 const located=(x,y,r,c,m,sel=false)=>dot(x,y,r+5,c+'36',1,c+'0c')+
  (sel?dot(x,y,r+8,sun,1.7):'')+dot(x,y,r,c,1.5,'#0b1d2c')+
  dot(x,y,r-3,c+'30',1,c+'11')+txt(x,y,m,c,Math.min(16,r*.7));
 const label=(x,y,m,c=dim)=>'<g>'+box(x-62,y-13,124,26,'#0f1e32',8)+txt(x,y,m,c,13)+'</g>';
 const arrow=(x,y,r,c)=>'<path d="M-5 -5 L2 0 L-5 5" stroke-linejoin="round" transform="translate('+x+' '+y+') rotate('+r+')" fill="none" stroke-width="2.6" stroke="'+c+'"/>';
 const bits=(s,n,y,changed=-1)=>seq(n).map(i=>{
  const x=255+(i-(n-1)/2)*18,c=changed===i?sun:bit(s,i)?sea:'#60718b';
  return dot(x,y,6,c,1.2,bit(s,i)?c:'#0a1726')+txt(x,y+19,id(i),c,11)
 }).join('');
 function wheel(m,path,at,byState){
  const state=steps(path,at),loop=path.states.slice(path.start),n=loop.length;
  let g='<ellipse cx="255" cy="141" rx="195" ry="104" fill="none" stroke="#6c96ad36" stroke-width="11"/>'+
   '<ellipse cx="255" cy="141" rx="195" ry="104" fill="none" stroke="#75b8bc9e" stroke-width="1.6"/>';
  for(let j=0;j<8;j++){
   const a=(j+.5)*Math.PI/4;
   g+=arrow(255+195*Math.cos(a),141+104*Math.sin(a),Math.atan2(104*Math.cos(a),-195*Math.sin(a))*180/Math.PI,dim)
  }
  const xy=j=>[255+195*Math.cos(j*2*Math.PI/n),141+104*Math.sin(j*2*Math.PI/n)];
  const marks=loop.filter(t=>byState.get(t)?.kept);
  loop.forEach((t,j)=>{
   const [x,y]=xy(j),r=byState.get(t);
   const c=marks.includes(t)?(marks.indexOf(t)%2?sea:iris):r?sun:dim;
   const marker=n<=14?located(x,y,n<11?22:17,c,t,t===state):
    dot(x,y,t===state?8:3.3,c,1.3,t===state?sun:c);
   g+='<g tabindex="0" role="button" data-time="'+(path.start+j)+'" aria-label="跳至状态 '+t+'"><title>状态 '+t+'</title>'+marker+'</g>'
  });
  const here=byState.get(state);
  g+=txt(255,91,at<path.start?'进入周期前':'第 '+at+' 步',dim,15)+txt(255,120,'状态 '+state,ice,20)+
   bits(state,m.n,151)+txt(255,198,here?route(here.p):'此步无完整自读',here?sea:dim,15);
  return svg(g)
 }
 function branchChart(t,arm){
  let g=txt(255,21,'一次干预后，沿原规则走到重复为止',ice,16);
  t.paths.forEach((o,i)=>{
   const y=65+57*i,c=colors[i],a=o.states;
   if(arm===i)g+=box(5,y-24,500,48,c+'11',9);
   g+=txt(61,y,arms[i],arm===i?c:dim,15);
   const indices=a.length<=6?seq(a.length):[0,1,-1,a.length-3,a.length-2,a.length-1];
   indices.forEach((j,k)=>{
    const x=139+k*56;
    if(k)g+=txt(x-28,y,'›',dim,17);
    if(j===-1){g+=txt(x,y,'…',dim);return}
    g+=box(x-22,y-15,44,30,j<o.start?'#21324a':c+'26')+txt(x,y,a[j],j<o.start?dim:c,14);
    if(j===o.start)g+=box(x-20,y+16,40,2,c)
   });
   g+=txt(463,y,o.returns?'回原环':o.live?'换环':'无自读',o.returns?sea:o.live?iris:sun,14)
  });
  return svg(g)
 }
 function relayChart(t,partner,blocked){
  const other=partner.other,p=t.paths[0].period,gap=partner.gap;
  let g='';
  for(const j of [0,1]){
   const c=blocked===j?sun:j?iris:sea,lo=j?387:123,hi=j?123:387,y=j?194:88;
   g+='<path d="M'+lo+' '+y+' Q255 '+(j?284:-2)+' '+hi+' '+y+'" fill="none" stroke="'+c+
    '" stroke-width="2.3" stroke-dasharray="'+(blocked===j?'5 5':'none')+'"/>'+
    arrow(j?333:177,j?223:59,j?158:-22,c)+label(255,j?241:42,blocked===j?'干预后未出现':(j?p-gap:gap)+' 步后',c)
  }
  for(const [j,e] of [t,other].entries()){
   const x=j?388:122,c=j?iris:sea;
   g+=located(x,141,49,c,route(e.p))+txt(x,111,j?'乙':'甲',c,14)+txt(x,172,e.s,c,15)
  }
  return svg(g+txt(255,129,'一个周期',dim,14)+txt(255,155,p+' 步',ice,20))
 }
 function layerChart(t,layer,stride){
  const p=t.period,scale=i=>39+i*432/(2*stride);
  let g=txt(255,25,'一个大步 = '+stride+' 次原规则更新',ice,16);
  g+=box(39,77,432,2,iris);
  for(const j of [0,stride,2*stride]){
   g+=dot(scale(j),78,8,iris,1.2,'#473768')+txt(scale(j),53,steps(t,j),iris,14)
  }
  g+=txt(255,112,layer?'外层　'+route(layer.outer):'未通过外层干预检验',iris,15);
  for(let i=0;i<=2*stride;i++){
   const c=layer&&i>=layer.offset&&i<=layer.offset+2?sea:dim;
   if(i)g+=box(scale(i-1),158,scale(i)-scale(i-1),1.5,'#5e809b',0);
   g+=dot(scale(i),159,i%p?4:7,c,1,i%p?'#142c42':c)+txt(scale(i),182,i,c,13)
  }
  if(layer){
   const start=scale(layer.offset),end=scale(layer.offset+2);
   g+=box(start,137,end-start,3,sea)+txt(255,213,'内层　'+route(layer.inner.p)+' · 第 '+layer.offset+' 至 '+(layer.offset+2)+' 步',sea,16)
  }
  return svg(g+txt(255,255,'大圆点标出原周期起点 · 每 '+p+' 步回到原处',dim,14))
 }
 globalThis.installPersistPanel=function({downloadCSV}){
  const root=document.getElementById('gxPersistPanel');
  const pages={orbit:'我还在',cut:'擦除与补回',pair:'相互维持',scale:'嵌套检验',survey:'穷举'};
  const entry=new URLSearchParams(location.search).get('persist');
  let m,seed,path,all,byState,pickIndex,t,partner,at,arm,stride,phase,timer,selected,page='orbit',busy=false;
  const data=[];
  root.innerHTML='<div id="ptxHead"><div id="ptxPages">'+Object.entries(pages).map(([key,s])=>'<button data-page="'+key+'">'+s+'</button>').join('')+
   '</div><div id="ptxNav"></div></div><div id="ptxStatus" role="status"></div>'+
   '<div id="ptxGrid"><div id="ptxLeft"><div id="ptxFocus"></div><div id="ptxMap"></div><div id="ptxControls"></div><div id="ptxKey"></div></div><div id="ptxRight"></div></div>'+
   '<div id="ptxBase"></div><details id="ptxEdit"><summary>自己设定邻接、规则和初态</summary>'+
   '<div class="ptxTools">'+menu('Dims','环与间距',dims.map(([n,d],i)=>[i,n+' 处 · 跨 '+d]),0)+
   '<label>规则 <input type="number" id="ptxRule" min="0" max="1023"></label><label>初态 <input id="ptxSeed" type="number" min="0"></label>'+
   pick('apply','载入')+pick('random','随机抽取')+'</div><p id="ptxHelp"></p></details>'+
   '<details id="ptxMethod"><summary>怎样检验一次自读对下一次有用？</summary>'+
   p('每处只有一个当前亮暗值，读取圆环上左右各距 1 和距 d 的四个邻居。所有位置沿用「差异自读」的同一张十格规则表，自身亮暗和四邻的亮点数决定下一步。每次同步更新。没有另外的记忆单元、奖励或生存条件。历史只用于事后核对。')+
   p('保留上一轮五项检验。先找相邻的输入和响应处，再找与响应处相邻、与输入不直接相邻的记录处，另取一个邻居作背景。变动输入与背景做四组对照。要求记录能区分有无响应，阻断传递能改变记录，翻动记录能改变下一次响应。阻断后响应要不同，只恢复记录就能找回原响应。')+
   p('通过这些检验才算一次完整自读。先算完自然轨迹，找到重复的完整状态。擦除只翻转第二步的记录，阻断只阻止第一步响应处的改变，补回只在阻断后把记录一位放回自然值。此后全部由原规则演化到重复。')+
   p('自续要求事件在周期中出现，擦除和阻断后最终周期中任何位置都没有完整自读，补回后回到原周期。相互维持还要求两次事件的记录处不同、相隔至少三步，并且干预甲能使乙在预期时刻消失，补回又出现。反向同样成立。')+
   p('嵌套检验把 2 至 8 次更新合成一个大步，仍在相同四邻位置取样。外层要通过同样的五项检验。内层须在两大步内完整发生、能够自续，擦除或阻断它都要改变外层窗口末尾的响应能力，补回则恢复。若窗口已跨过原周期，就保留重复取样的解释。')+
   p('“我还在”是对因果延续的提问。周期内再次出现同一个结构，不能证明同一个主体在体验时间。')+'</details>';
  function pause(){
   clearInterval(timer);timer=null;
   const b=root.querySelector('[data-act="play"]');if(b)b.textContent='沿环推演'
  }
  function choose(i){
   pickIndex=i;t=all[i];arm=0;
   partner=t?m.partner(t):null;
   at=t?path.states.indexOf(t.s):0
  }
  function initialize(n,d,rule,s,key=''){
   pause();selected=key;seed=s;m=S.create(n,d,rule);path=m.orbit(seed);
   byState=new Map();all=[];phase=path.start;stride=8;
   for(const state of path.states)for(const p of m.events(state)){
    const e=m.test(state,p);all.push(e);
    if(!byState.has(state)||(!byState.get(state).kept&&e.kept))byState.set(state,e)
   }
   const mutual=all.findIndex(e=>e.kept&&m.partner(e));
   choose(mutual>=0?mutual:Math.max(0,all.findIndex(e=>e.kept)));
   const slow=m.slower(seed).reverse().find(row=>row.phases.some(s=>m.layers(s,row.stride)));
   if(slow){stride=slow.stride;phase=path.states.indexOf(slow.phases.find(s=>m.layers(s,stride)))}
   $('Dims').value=dims.findIndex(([a,b])=>a===n&&b===d);
   $('Rule').value=rule;$('Seed').value=seed;guide()
  }
  function guide(){
   const n=dims[+$('Dims').value][0];
   $('Seed').max=(1<<n)-1;
   set('Help','规则编号 0 至 1023，初态 0 至 '+$('Seed').max+'。按圆环顺序以 A 为最低位。随机抽取会保留所选邻接，直接抽取规则和初态。')
  }
  function sample(key){
   const [,n,d,r,s,k]=experiments[key];
   initialize(n,d,r,s,key);page=k
  }
  function eventMenu(){
   return all.length>1?menu('Event','自读',all.map(({s,p},i)=>[i,s+' · '+route(p)+' / '+id(p[3])]),pickIndex):''
  }
  function orbitPage(){
   const state=path.states[at],current=byState.get(state),loop=path.states.slice(path.start);
   set('Focus','<span>初态 '+seed+' · 第 '+at+' 步</span><span>周期 '+path.period+' 步</span>');
   set('Map',wheel(m,path,at,byState));
   set('Controls',tools(pick('first','从头')+pick('play',timer?'暂停':'沿环推演')+pick('next','下一步')+pick('jump','下一次自读',false,!all.length)));
   set('Key','环上列出重复出现的状态。'+em('青色')+' 和 <span class="ptxPurple">紫色</span> 通过自续检验，橙色只通过自读检验。中心显示当前亮暗值。');
   const has=loop.some(s=>byState.get(s)?.kept),count=loop.filter(m.active).length;
   const first=path.states.findIndex(m.active);
   set('Right',title(partner?'两个闭环轮流维持彼此':has?'一次自读改变了下一次的条件':count?'自读反复出现，却未通过自续检验':first<0?'没有检测到完整自读':'自读只出现于过渡阶段')+
    stats([first<0?'无':first,'首次自读步数'],[count+' / '+path.period,'周期内有自读'],[loop.filter(s=>byState.get(s)?.kept).length,'其中通过自续'])+
    p('规则只看眼前的亮暗值。沿轨迹走到重复为止，检验擦除一处记录能否让后续自读消失。')+
    (byState.size?'<div class="ptxScroll">'+table(['状态','自读取法','能否自续'],[...byState].map(([s,e])=>
     [s===state?em(s):s,m.events(s).length,e.kept?'通过':e.repeat?'未通过':'不在周期'] ))+'</div>':'')+
    voice(current?'此刻 '+route(current.p)+' 形成自读。'+(current.kept?'擦除记录后，自读最终消失。只补回这一位，就能找回原周期。':current.repeat?'它会重现，但没有证据说明这条记录维持了它。':'这次自读不会在周期内重现。'):
     at<path.start?'还没有进入周期。下一步只由当前状态和原规则决定。':count?'这一刻没有自读。其他位置的亮暗关系仍能让它再次出现。':'进入这个周期后，不会再出现完整自读。')+
    tools((current?pick('inspect','干预这一刻'):'')+(partner?pick('follow','看双向证据'):'')+pick('setup','编辑初态')))
  }
  function cutPage(){
   if(!t){
    set('Focus','这条轨迹没有完整自读');set('Map',wheel(m,path,at,byState));set('Controls','');
    set('Key','没有找到可以干预的自读事件。');set('Right',title('没有记录可以补回')+p('只检验实际发生的完整自读。')+tools(pick('rescue','查看绕路复原')));return
   }
   const o=t.paths[arm],c=id(t.p[2]);
   set('Focus','<span>状态 '+t.s+' · '+route(t.p)+'</span><span>记录处 '+c+'</span>');
   set('Map',branchChart(t,arm));
   set('Controls',tools(arms.map((name,i)=>pick('arm-'+i,name,i===arm)).join(''))+tools(eventMenu()));
   set('Key','数字从第二步开始。下划线表示周期起点，后续不再干预。无自读指最终周期里没有任何完整自读。');
   set('Right',title(t.kept?'只补回一位，就能回到原周期':'重复与自续要分开检验')+
    table(['一次干预','第二步','周期','最终还有自读'],t.paths.map((o,i)=>[i===arm?em(arms[i]):arms[i],o.states[0],o.period,o.live?'有':'无']))+
    p(['沿原规则从 '+t.s+' 经 '+t.x+' 到达 '+t.y+'。','在 '+t.y+' 只翻动 '+c+'，得到 '+t.erase+'。','第一步只阻止 '+id(t.p[1])+' 的变化，让其余各处照常更新。','阻断后，在 '+t.cut+' 只恢复 '+c+'，得到 '+t.rescue+'。'][arm])+
    voice('最终周期　'+formatLoop(o.loop)+'。'+(o.returns?'原事件所在的状态再次出现。':o.live?'另一个自读周期仍在延续。':'这个周期里没有完整自读。'))+
    p(!t.repeat?'源事件只出现于过渡阶段。':t.kept?(t.rescue===t.y?'这次单独补回记录就恢复了自然状态。':'补回后的状态与自然状态不同。接下来的回归由规则本身完成。'):'原周期中的自读会重复，擦除、阻断和补回三项条件没有同时成立。'))
  }
  function pairPage(){
   if(!partner){
    set('Focus','当前轨迹 · 未找到双向维持');set('Map',wheel(m,path,at,byState));
    set('Controls',tools(eventMenu()));set('Key','两处记录必须不同，两个检验窗口都要完整结束后，下一次自读才能开始。');
    set('Right',title('这一组没有通过双向检验')+p('两次自读要分别能通过自续检验。任意一次被阻断，都要使另一次在原定时刻消失，单独补回记录后重新出现。')+
     tools(pick('demo','查看双向实例')));return
   }
   const q=partner.other,gap=partner.gap;
   const arrival=(e,v,dist,i)=>{
    const o=e.paths[i],s=steps(o,dist-2);
    const present=m.events(s).some(p=>p.every((x,i)=>x===v.p[i]));
    return {s,present}
   };
   const target=arrival(t,q,gap,arm);
   set('Focus','<span>甲　'+route(t.p)+'</span><span>乙　'+route(q.p)+'</span>');
   set('Map',relayChart(t,partner,target.present?-1:0));
   set('Controls',tools(arms.map((name,i)=>pick('arm-'+i,name,i===arm)).join(''))+tools(pick('exchange','互换甲乙')));
   set('Key','图中只干预甲。点「互换甲乙」，可对另一方向独立重复试验。记录分别在 '+id(t.p[2])+' 和 '+id(q.p[2])+'。');
   const cell=(e,v,d,i)=>{const z=arrival(e,v,d,i);return z.s+' · '+(z.present?em('出现'):'未出现')};
   set('Right',title('甲和乙都能改变对方的下一次出现')+
    p('下表每列分别做一次试验。按自然轨迹的间隔检查原来的位置组合，另一个位置上的自读不算通过。')+
    table(['干预起点','甲 → 乙 · '+gap+' 步','乙 → 甲 · '+(path.period-gap)+' 步'],arms.map((label,i)=>{
     return [i===arm?em(label):label,cell(t,q,gap,i),cell(q,t,path.period-gap,i)]
    }))+
    voice('对甲做「'+arms[arm]+'」，'+gap+' 步后到达 '+target.s+'。乙'+(target.present?'如期出现。':'未能如期出现。'))+
    p('两次局部自读通过更长的因果回路相连。它们仍然共享同一组底层差异。'))
  }
  function scalePage(){
   const state=path.states[phase],outer=m.events(state,stride),x=m.layers(state,stride);
   const ordered={...path,states:path.states.slice(phase).concat(path.states.slice(path.start,phase)),start:0};
   set('Focus','<span>从周期状态 '+state+' 开始</span><span>窗口 '+(2*stride)+' 步</span>');
   set('Map',layerChart(ordered,x,stride));
   set('Controls',tools(menu('Phase','起点',path.states.slice(path.start).map((s,i)=>[i+path.start,s]),phase)+
    menu('Stride','每大步',seq(7).map(i=>[i+2,(i+2)+' 步']),stride)));
   set('Key','不增加新规则。将原规则连续应用若干次，作为外层的一步。内层仍每次只走一步。');
   if(!x){
    set('Right',title(outer.length?'内层干预未通过':'没有找到外层自读')+
     p('先要求合并步长后的外层通过完整自读检验。在外层两大步之间，寻找一次能靠自己延续的内层事件。擦除或阻断它，外层响应都应改变，补回则恢复。')+
     voice('当前起点和步长下，外层有 '+outer.length+' 种完整自读取法。没有一组满足全部跨尺度要求。')+
     tools(pick('coarse','查看跨尺度实例')));return
   }
   set('Right',title('内层记录能改变外层的响应')+
    p('第 '+x.offset+' 步，内层 '+route(x.inner.p)+' 开始。只在它的两步中干预。走到第 '+(2*stride)+' 步，再试 '+id(x.outer[1])+' 是否仍响应 '+id(x.outer[0])+'。')+
    table(['对内层的操作','窗口末状态','外层响应'],arms.map((s,i)=>[s,x.ends[i],x.responses[i]?em('有'):'无']))+
    voice(x.wrap?'窗口有 '+(2*stride)+' 步，原周期只有 '+path.period+' 步。同一段轨迹被多次取样，尚不能确认存在独立外层。':'窗口比原周期短，仍需检验其他解释。'))
  }
  function totals(){
   const keys=['total','hit','repeat','kept','mutual','slow','unwrapped'];
   const sum=rows=>Object.fromEntries(keys.map(k=>[k,rows.reduce((v,r)=>v+r[k],0)]));
   return {list:seq(6).map(i=>({n:i+6,...sum(data.filter(r=>r.n===i+6))})),all:sum(data)}
  }
  function surveyPage(){
   const {list,all}=totals(),complete=data.length===dims.length;
   set('Focus','<span>每种邻接穷举所有规则与初态</span><span>'+data.length+' / '+dims.length+' 组邻接</span>');
   const max=Math.max(1,...list.map(r=>r.kept));
   let plot=txt(255,26,'通过自续检验的组合数',ice,17);
   list.forEach((r,i)=>{
    const y=63+i*34;
    plot+=txt(45,y,r.n+' 处',dim)+box(90,y-8,325,15,'#1a3246');
    if(r.kept)plot+=box(90,y-8,325*r.kept/max,15,sea);
    plot+=txt(460,y,r.total?r.kept:'…',ice)
   });
   set('Map',svg(plot+txt(255,265,complete?'含重命名及旋转后等价的组合':'正在计算，仅显示已完成部分',dim,14)));
   set('Controls','');set('Key','每行合并不同跨距。统计每组初态本身的事件，未把将来才到达的事件算进去。');
   set('Right',title('在 '+fmt(all.total)+' 组中逐层核对')+
    table(['位置','有自读','周期重现','自续','互持'],list.map(r=>[r.n,...['hit','repeat','kept','mutual'].map(k=>r.total?fmt(r[k]):'…')]))+
    (complete?voice(fmt(all.hit)+' 组当步有自读。'+fmt(all.repeat)+' 组在周期内重现，'+all.kept+' 组通过自续检验，其中 '+all.mutual+' 组能相互维持。')+
     p('另从自续状态所在的周期搜索，每 2 至 8 步合成一大步。'+all.slow+' 组出现跨尺度影响，其中窗口短于原周期的有 '+all.unwrapped+' 组。'):''))
  }
  function show(){
   const census=page==='survey';
   for(const b of $('Pages').children)b.setAttribute('aria-pressed',b.dataset.page===page);
   set('Nav',census?'':em(m.n+' 处 · 跨 '+m.d)+'<span>规则 '+m.rule+' · 初态 '+seed+'</span>');
   set('Status',census?'穷举 6 至 11 处的圆环。固定四邻，改变邻接间距，不增加记忆位。':
    '<span>每处只看自身和左右各距 1、距 '+m.d+' 的四个邻居。</span><span>没有保存过去状态的额外位置。</span>');
   set('Base',Object.entries(experiments).map(([k,[s]])=>pick(k,s,!census&&k===selected)).join('')+
    '<button id="ptxSave"'+(census&&data.length!==dims.length?' disabled':'')+'>'+(census?'导出统计':'导出证据')+'</button>');
   ({orbit:orbitPage,cut:cutPage,pair:pairPage,scale:scalePage,survey:surveyPage})[page]();
   if(census&&!busy&&data.length<dims.length)request()
  }
  function go(next){pause();arm=0;page=next;show()}
  function advance(){
   at=at===path.states.length-1?path.start:at+1;
   orbitPage()
  }
  function guideToEvent(){
   const after=path.states.findIndex((s,i)=>i>at&&byState.has(s));
   at=after<0?path.states.findIndex(m.active):after;
   orbitPage()
  }
  function apply(random){
   const [n,d]=dims[+$('Dims').value];
   const r=random?Math.floor(Math.random()*1024):$('Rule').valueAsNumber;
   const seedValue=random?Math.floor(Math.random()*(1<<n)):$('Seed').valueAsNumber;
   if(!Number.isInteger(r)||r<0||r>1023||!Number.isInteger(seedValue)||seedValue<0||seedValue>=1<<n){
    set('Help',warn('规则须为 0 至 1023 的整数，初态须为 0 至 '+((1<<n)-1)+' 的整数。'));return
   }
   initialize(n,d,r,seedValue);$('Edit').open=false;go('orbit')
  }
  function save(){
   if(page==='survey'){
    const keys=['n','d','total','hit','repeat','kept','mutual','slow','unwrapped'];
    downloadCSV('Genesis-Persist-Census.csv',[['位置数','跨距','全部','有自读','周期重现','自续','互持','跨尺度影响','窗口短于原周期'],...data.map(r=>keys.map(k=>r[k]))]);return
   }
   const rows=[['位置数','跨距','规则','初态','步数','状态','周期起点','周期长度','完整自读数'],
    ...path.states.map((s,i)=>[m.n,m.d,m.rule,seed,i,s,path.start,path.period,m.events(s).length])];
   rows.push([],['状态','输入','响应','记录','背景','自续','伙伴状态','间隔','干预','干预后第二步','最终周期','周期内有自读','回到原周期']);
   for(const e of all){
    const mate=m.partner(e);
    e.paths.forEach((o,j)=>rows.push([e.s,...e.p.map(id),+e.kept,mate?.other.s??'',mate?.gap??'',arms[j],o.states[0],o.loop.join(' '),+o.live,+o.returns]))
   }
   rows.push([],['外层起点','大步长度','外层','内层起步','内层','干预','窗口末状态','外层响应','已跨原周期']);
   for(const row of m.slower(seed))for(const s of row.phases){
    const x=m.layers(s,row.stride);
    if(x)arms.forEach((name,i)=>rows.push([s,row.stride,route(x.outer),x.offset,route(x.inner.p),name,x.ends[i],x.responses[i],+x.wrap]))
   }
   downloadCSV('Genesis-Persist.csv',rows)
  }
  function request(){
   const [n,d]=dims[data.length];
   busy=true;calc.send({kind:data.length?'more':'run',n,d})
  }
  function done(result){
   data.push(result);busy=false;
   if(page==='survey')show()
  }
  const calc=genesisCalculator(done,()=>{
   busy=false;
   set('Key',warn('后台扫描中断。切回穷举页可接着计算，其他实验不受影响。'))
  },jobs);
  root.onchange=e=>{
   const x=e.target,v=Number(x.value);
   if(x.id==='ptxDims'){guide();return}
   if(x.id==='ptxEvent')choose(v);
   else if(x.id==='ptxPhase')phase=v;
   else if(x.id==='ptxStride')stride=v;
   else return;
   show();document.getElementById(x.id)?.focus({preventScroll:true})
  };
  root.onkeydown=e=>{
   if(e.target.type==='number'&&e.key==='Enter'){e.preventDefault();apply(false)}
   if(e.target.closest('[data-time]')&&(e.key==='Enter'||e.key===' ')){
    e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))
   }
  };
  root.onclick=e=>{
   const b=e.target.closest('button,[data-time]');
   if(!b||b.disabled)return;
   const {page:tab,act:k,time}=b.dataset;
   if(b.id==='ptxSave'){save();return}
   if(tab){go(tab);return}
   if(k==='play'){
    if(timer)pause();else{timer=setInterval(advance,1200);b.textContent='暂停'}
    return
   }
   pause();
   if(time!==undefined){at=+time;orbitPage();return}
   if(!k)return;
   if(Object.hasOwn(experiments,k)){sample(k);show();return}
   if(k==='setup'){$('Edit').open=true;$('Edit').scrollIntoView({block:'nearest'});return}
   if(k==='apply'||k==='random'){apply(k==='random');return}
   if(k==='first'){at=0;orbitPage();return}
   if(k==='next'){advance();return}
   if(k==='jump'){guideToEvent();return}
   if(k==='inspect'){choose(all.indexOf(byState.get(path.states[at])));go('cut');return}
   if(k==='follow'){go('pair');return}
   if(k==='demo'){sample('pair');go('pair');return}
   if(k==='coarse'){sample('scale');show();return}
   if(k==='exchange'){choose(all.findIndex(e=>e.s===partner.other.s&&e.p.every((v,j)=>v===partner.other.p[j])));show();return}
   if(k.startsWith('arm-')){arm=+k.slice(4);show()}
   root.querySelector('[data-act="'+k+'"]')?.focus({preventScroll:true})
  };
  sample(Object.hasOwn(experiments,entry)?entry:'pair');
  if(entry==='mutual')page='pair';
  if(entry==='survey'||entry==='cut')page=entry;
  show();
  return {pause,dispose(){pause();calc.stop();root.onclick=root.onchange=root.onkeydown=null}}
 }
})();
