(function(){
 'use strict';
 const {width:W,height:H}=GenesisSelection;
 const {run,analyze,defaults,witness,span}=GenesisHabitat;
 const {fit,text,ink,glow,random}=ConflictView.stars;
 const $=id=>document.getElementById(id);
 const labels=['底土','森林','荒漠','绿洲'],tints=['#8a9db0','#70ebb5','#ffbb70','#61e4ff'];
 const colors=['#ffb558','#cf9aff','#57f2c1','#70bcff'];
 const pages={terrain:'地貌',trace:'消失的回路',niche:'生态位',chain:'食物链',crash:'灭绝与复苏'};
 const layers={terrain:'地貌',pore:'孔隙',light:'透光率'};
 const choices={single:'去掉一条遗迹',erase:'抹平整片地表',clear:'关闭尘幕遮光',bare:'全程不留痕'};
 const options=items=>Object.entries(items).map(([k,s])=>'<option value="'+k+'">'+s+'</option>').join('');
 const buttons=items=>Object.entries(items).map(([k,s])=>'<button data-key="'+k+'">'+s+'</button>').join('');
 const tone=(color,n)=>'<span style="color:'+color+'">'+n+'</span>';
 const badge=i=>tone(colors[i],'● ');
 const at=i=>'('+((i%W)+1)+'，'+(Math.floor(i/W)+1)+')';
 const pct=x=>Math.round(100*x)+'%';
 const meanLight=f=>f.transmission.reduce((n,v)=>n+v,0)/(W*H);
 const population=f=>f.agents.length;
 const line=(c,x,y,u,v,col,w=1)=>{
  c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
 };
 // Terrain is an observation layer. Only classified cells receive trees,
 // dune lines or water. Fine texture is static and uses a separate stream.
 function landscape(canvas){
  const rand=random(1401);
  const texture=Array.from({length:W*H},()=>Array.from({length:12},()=>[rand(),rand(),rand()]));
  function pine(c,x,y,size,k){
   c.fillStyle='#042c29';c.fillRect(x-size*.05,y-size*.32,size*.1,size*.35);
   for(let j=0;j<3;j++){
    const r=size*(.31-j*.05),b=y-size*(.12+j*.215);
    c.fillStyle=k?['#0b674e','#108762','#3fc68a'][j]:['#13553d','#2a9468','#82df92'][j];
    c.beginPath();c.moveTo(x-r,b);c.lineTo(x,b-size*.48);c.lineTo(x+r,b);c.fill();
    c.fillStyle='#001c3355';c.beginPath();c.moveTo(x,b);c.lineTo(x,b-size*.48);c.lineTo(x+r,b);c.fill()
   }
  }
  return (f,obs,layer,pins,cell)=>{
   const size=fit(canvas);if(!size)return;
   const {c,w,h}=size,u=w/W,v=h/H,r=Math.min(u,v);
   const pos=i=>[(i%W+.5)*u,(Math.floor(i/W)+.5)*v];
   c.fillStyle='#081423';c.fillRect(0,0,w,h);
   // Paint the substrate first so a halo never masks a neighbouring glyph.
   for(let i=0;i<W*H;i++){
    const [x,y]=pos(i),zone=obs.zones[i];
    const color=layer==='light'?'#ffbc67':layer==='pore'?'#b6a1ff':['#428fa6','#25bd78','#e1984c','#14cbe4'][zone];
    const amount=layer==='light'?f.transmission[i]:layer==='pore'?1-Math.exp(-f.pore[i]):zone ? .95:Math.min(.58,(f.supply[i]+f.silt[i]/4)/170);
    c.globalAlpha=.06+.55*amount;c.fillStyle=color;c.fillRect(x-u/2,y-v/2,u+.4,v+.4);
    c.globalAlpha=amount*.68;glow(c,x,y,r*1.15,color+'ae');c.globalAlpha=1
   }
   c.lineCap='round';
   for(let i=0;i<W*H;i++){
    const [x,y]=pos(i),z=obs.zones[i];
    for(const [a,b,s] of texture[i])ink(c,x+u*(a-.5),y+v*(b-.5),.25+.85*s,'#e1fbff45');
    if(layer==='terrain'&&z===1){
     pine(c,x-u*.24,y+v*.15,r*.58,true);
     pine(c,x+u*.2,y+v*.4,r*.82,false);
     pine(c,x-u*.16,y+v*.45,r*.52,false)
    }else if(layer==='terrain'&&(z===2||z===3)){
     c.lineWidth=1.15;
     for(let j=0;j<3;j++){
      const a=x-u*(.37-.055*j),b=y+v*(j-1)*.19;
      c.strokeStyle=z===2?'#ffdd95ad':'#a6fcffd0';c.beginPath();c.moveTo(a,b+2);
      c.quadraticCurveTo(x-u*.06,b-r*(z===2 ? .31:.17),x+u*.35,b+1);c.stroke()
     }
    }
   }
   for(let i=1;i<W;i++)line(c,u*i,0,u*i,h,'#06172540');
   for(let j=1;j<H;j++)line(c,0,j*v,w,j*v,'#06172540');
   for(const a of f.agents){
    const [x,y]=pos(a.cell),col=colors[a.family],s=Math.min(4,r*.17);
    glow(c,x,y,3.1*s,col+'77');ink(c,x,y,s+1.5,'#03131f');ink(c,x,y,s,col);ink(c,x,y,s*.48,'#043244')
   }
   const focus=(i,letter,color)=>{
    const [x,y]=pos(i);glow(c,x,y,r,color+'86');ink(c,x,y,.5*r,color);ink(c,x,y,.44*r,'#0a1727');
    text(c,letter,x,y,Math.min(13,.6*r),color,true)
   };
   for(const p of pins)focus(...p);
   if(cell!==null){
    const [x,y]=pos(cell);c.strokeStyle='#fffae4';c.lineWidth=1.8;
    c.strokeRect(x-u/2+1,y-v/2+1,u-2,v-2)
   }
  }
 }
 function chart(canvas,trial,alt,t){
  const size=fit(canvas);if(!size)return;
  const {w,h,c}=size,series=trial.frames;
  const top=20*Math.ceil(Math.max(...series.map(population),...(alt?alt.frames.map(population):[]))/20);
  const X=n=>26+(w-38)*n/(series.length-1),Y=n=>h-16-n*(h-25)/top;
  for(const n of [0,top/2,top]){
   line(c,26,Y(n),w-12,Y(n),'#3852698a');text(c,n,11,Y(n),10,'#90abc5')
  }
  for(let i=0;i<=120;i+=30)text(c,i,X(i),h-5,10,'#8ca9c4');
  const curve=(rows,get,col)=>{
   c.strokeStyle=col;c.lineWidth=1.8;c.lineJoin='round';c.beginPath();
   for(const f of rows)c.lineTo(X(f.t),Y(get(f)));
   c.stroke()
  };
  if(alt){
   c.setLineDash([4,3]);curve(alt.frames,population,'#ffb665');c.setLineDash([])
  }
  curve(series,population,'#6aedd2');
  line(c,X(t),4,X(t),h-16,'#defcffbe');ink(c,X(t),Y(population(series[t])),3.3,'#bcfff0');
  if(alt)ink(c,X(t),Y(population(alt.frames[t])),2.7,'#ffb665')
 }
 globalThis.installHabitatPanel=function({analysis,config,downloadCSV,icon}){
  const root=$('ghPanel');
  const standard=Object.keys(GenesisModel.defaults).every(k=>config[k]===GenesisModel.defaults[k]);
  const cohort=GenesisSelection.origins(standard?analysis.history[24]:undefined);
  const names=cohort.map(p=>String(p.region).padStart(2,'0')+' 区');
  const samples=[defaults,{...defaults,seed:37,stock:40,haze:2},{...defaults,seed:37,stock:48,haze:2,radiance:.25}];
  root.innerHTML=
   '<div id="ghIntro">回路消失后留下孔隙，材料会向那里汇集。取材与建造扬起的尘粒会遮光，随后逐渐沉降。</div>'+
   '<div id="ghMenu"><div id="ghPages">'+buttons(pages)+'</div><label>观测样本 <select id="ghSample" aria-label="观测样本">'+
   '<option value="0">01 · 尘幕与复苏</option><option value="1">02 · 干旱地带</option><option value="2">03 · 捕食链</option><option value="3" disabled>自定条件</option></select></label></div>'+
   '<div id="ghGrid"><div id="ghLeft">'+
    '<div id="ghBar"><div id="ghLayers">'+buttons(layers)+'</div><span id="ghSignal"></span></div>'+
    '<canvas id="ghMap" role="img" tabindex="0" aria-label="环境与回路分布"></canvas>'+
    '<div id="ghKey"></div><div id="ghPlayer">'+
    '<button id="ghPlay" aria-label="播放演化">'+icon('play')+'</button><button id="ghPrev" aria-label="上一轮">'+icon('prev')+'</button>'+
    '<input id="ghTime" type="range" min="0" max="120" aria-label="演化轮次">'+
    '<button id="ghNext" aria-label="下一轮">'+icon('step')+'</button><b id="ghTick"></b>'+
    '<button id="ghReplay" class="smallbtn">从头回看</button></div>'+
    '<div id="ghScale"></div><canvas id="ghPlot" role="img" aria-label="存活数量与轮次，点击定位"></canvas></div>'+
    '<div id="ghRight"><div id="ghText"></div><div id="ghSpot"></div></div></div>'+
   '<div id="ghBase"><div id="ghConfig"><label>种子<input type="number" min="1" max="9999" id="ghSeed"></label>'+
   '<label>每格材料<input type="number" min="0" max="96" id="ghStock"></label>'+
   '<label>孔隙半衰期<input type="number" min="1" max="180" id="ghHalf"></label>'+
   '<label>遮光强度<input type="number" min="0" max="8" step="0.5" id="ghHaze"></label>'+
   '<label>散射比例<select id="ghSpread"><option value="0.25">1/4</option><option value="0.375">3/8</option></select></label></div>'+
   '<button class="smallbtn" id="ghReset">恢复默认</button><button id="ghSave" class="smallbtn">导出 CSV</button></div>'+
   '<details id="ghMethod"><summary>环境怎样记住过去？如何判定这些现象？</summary>'+
    '<p>四种原型仍来自原场种子 37 的第 24 拍。地图共 16 × 12 格，边缘相接。每轮先更新环境，再按生态系统的规则采集、传波和组装，最后记录结果。样本是从试验中挑出的可复现场景，按钮只改起始条件。没有预排的灾变、地形或复活事件。</p>'+
    '<p>解体后，留在当地的结构每 32 粒增加一个单位孔隙，按半衰期衰减。孔隙增加沉积释放比例，降低材料流失并使相邻材料更易流入。记忆本身不提供材料。扬尘与取材量的四分之一、建造用料之和成正比。每轮四分之一待扬尘进入空气，空中尘粒沉降 17%，其余按全局、当地、四邻混合。遮光是连续的非线性响应。</p>'+
    '<p>地貌只观察最近 12 轮，按上下左右连片。至少 6 轮有回路的格子组成一片且发生过繁衍，连片达到 6 格算森林。至多 1 轮有回路、平均采集前材料不足 24 粒且连片达到 6 格算荒漠。绿洲是 1 至 4 格的活跃繁衍小片，至少一格平均供给达到 32 粒，周围八邻接边缘至少一半的格子至多 2 轮有回路且平均供给不足 32 粒。名称是模拟中的类比。</p>'+
    '<p>生态位按取材前材料 32 粒、透光率 60% 分组，每个回路每活过一个轮初贡献一次样本。食物链要求同一编号先通过捕食获得繁衍必需的结构材料，之后又被第三个个体捕食，不能据此断言同一粒材料走完链条。</p>'+
    '<p>数量暴跌指至少 16 个回路的峰值在 12 轮内减半。连续 6 轮达到原峰值的 80% 后确认数量复苏。大规模谱系消失要求原有至少 3 个谱系，其中至少一半在 12 轮内消失，至观察结束未再出现。只有存活者可以繁衍。上述判据均在模拟后使用。</p>'+
    '<p>单条遗迹对照只消去指定回路解体时写入的孔隙，不删除其材料或活动历史。整体抹除在指定轮开始前清空孔隙、待扬尘和空中尘粒，后续继续积累。关闭遮光仅让透光率恒为 100%。两边共用按轮次与地块确定的随机扰动。</p></details>';
  const map=landscape($('ghMap'));
  const fields={seed:'ghSeed',stock:'ghStock',halfLife:'ghHalf',haze:'ghHaze',radiance:'ghSpread'};
  const pagesNode=$('ghText'),buttonsOn=(id,key)=>{
   for(const b of $(id).children)b.setAttribute('aria-pressed',b.dataset.key===key)
  };
  let opts,base,study,page='terrain',layer='terrain',t=0,timer,selected=null;
  let alternative,branch,compare='single',traceIndex=0,erase=8,diff,chainIndex=0,pins=[],mapAlt=false;
  const frame=()=>base.frames[t],shown=()=>mapAlt&&alternative?alternative.frames[t]:frame();
  const jumpto=(n,caption)=>'<button data-round="'+n+'">'+caption+' · '+n+'</button>';
  const title=s=>'<h3>'+s+'</h3>';
  const note=s=>'<p>'+s+'</p>';
  const nav=s=>'<div class="ghButtons">'+s+'</div>';
  function pause(){
   clearTimeout(timer);timer=0;
   if(!root.isConnected)return;
   $('ghPlay').innerHTML=icon('play');$('ghPlay').setAttribute('aria-label','播放演化')
  }
  function draw(){
   if(!root.isConnected||root.hidden||!base)return;
   map(shown(),(mapAlt&&branch?branch:study).areas[t],layer,pins,selected);
   chart($('ghPlot'),base,alternative,t)
  }
  const observer=new ResizeObserver(draw);observer.observe($('ghMap'));observer.observe($('ghPlot'));
  function dispose(){pause();observer.disconnect()}
  function spot(){
   const f=shown(),i=selected;
   if(i===null){
    $('ghSpot').textContent='点击地块查看孔隙、透光率、材料和最后一条遗迹。';return
   }
   const tr=mapAlt&&alternative?alternative:base;
   const last=tr.imprints.findLast(a=>a.cell===i&&a.t<=t);
   const occupant=f.agents.find(a=>a.cell===i);
   $('ghSpot').innerHTML='<b>地块 '+at(i)+'</b>　'+(occupant?badge(occupant.family)+'#'+occupant.id:'无回路')+
    '　孔隙 '+f.pore[i].toFixed(2)+'　透光 '+pct(f.transmission[i])+'<br>游离 '+f.land[i]+'　沉积 '+f.silt[i]+
    (last?'　遗迹 #'+last.id+' · 第 '+last.t+' 轮':'　暂无遗迹')
  }
  function display(){
   const f=shown();
   $('ghTime').value=t;$('ghTick').textContent='第 '+t+' 轮';
   $('ghPrev').disabled=!t;$('ghNext').disabled=t===opts.rounds;
   $('ghSignal').textContent=(mapAlt?'对照 · ':'')+'透光 '+pct(meanLight(f));
   $('ghScale').innerHTML=tone('#7ef1ce','存活 '+population(frame()))+(alternative?tone('#ffb665','对照 '+population(alternative.frames[t])):'')+
    '<span>材料总量 '+(f.free+f.bound+f.buried)+'</span>';
   $('ghKey').innerHTML=names.map((n,i)=>'<span>'+badge(i)+n+' <b>'+f.counts[i]+'</b></span>').join('');
   $('ghMap').setAttribute('aria-label','第 '+t+' 轮，存活 '+f.agents.length+' 个，平均透光率 '+pct(meanLight(f))+'，方向键查看地块');
   if(page==='terrain')regions();
   if($('ghNow'))$('ghNow').textContent='第 '+t+' 轮，原场存活 '+population(frame())+' 个，对照 '+population(alternative.frames[t])+' 个。';
   for(const b of pagesNode.querySelectorAll('[data-round]'))b.setAttribute('aria-pressed',+b.dataset.round===t);
   spot();draw()
  }
  function seek(n){pause();t=Math.max(0,Math.min(opts.rounds,n));display()}
  function play(n){
   seek(n);$('ghPlay').innerHTML=icon('pause');$('ghPlay').setAttribute('aria-label','暂停演化');
   function next(){
    if(document.hidden||root.hidden||!root.isConnected||t===opts.rounds){pause();return}
    t++;display();if(t===opts.rounds)pause();else timer=setTimeout(next,160)
   }
   timer=setTimeout(next,220)
  }
  function regions(){
   const z=study.areas[t];
   const lines=['forest','desert','oasis'].map((k,i)=>{
    const patches=z.patches.filter(p=>p.kind===k),largest=patches.sort((a,b)=>b.cells.length-a.cells.length)[0];
    return '<tr><td>'+tone(tints[i+1],'● '+labels[i+1])+'</td><td>'+z[k]+'</td><td>'+patches.length+'</td><td>'+(
     largest?'<button data-locate="'+largest.cells[0]+'">定位 '+largest.cells.length+' 格</button>':'—')+'</td></tr>'
   });
   const pocket=z.patches.find(p=>p.kind==='oasis');
   pagesNode.innerHTML=title('第 '+t+' 轮 · 地貌分布')+
    '<table><thead><tr><th>地貌</th><th>格数</th><th>片数</th><th>最大片区</th></tr></thead><tbody>'+lines.join('')+'</tbody></table>'+
    note(t<span?'需积累 '+span+' 轮记录才能判定地貌。':'按最近 '+span+' 轮的取材前供给、占据和繁衍记录划分。树、沙丘、水纹分别标出三种地貌。')+
    (pocket?note('一处绿洲只有 '+pocket.cells.length+' 格。周围 '+pocket.border+' 格中，'+pocket.dry+' 格长期缺料且很少有回路。'):'')+
    nav(jumpto(study.focus,'地貌观察')+jumpto(opts.rounds,'终点'))+
    note('看过去怎样改变后来者，点「消失的回路」。')
  }
  function niche(){
   const data=study.niches;
   const table=data.map((cells,i)=>'<tr><td>'+badge(i)+names[i]+'</td>'+cells.map(n=>{
    if(!n.visits)return '<td>—</td>';
    const ratio=n.visits/n.expected;
    return '<td>'+n.births+'/'+n.visits+'<small style="color:'+(ratio>=1?'#80dfce':'#a3b2c7')+'">'+ratio.toFixed(1)+' 倍</small></td>'
   }).join('')+'</tr>');
   pagesNode.innerHTML=title('不同环境里的繁衍记录')+
    '<table id="ghNiches"><thead><tr><th>原型</th><th>明·贫</th><th>明·丰</th><th>暗·贫</th><th>暗·丰</th></tr></thead><tbody>'+table.join('')+'</tbody></table>'+
    note('每格上行是新生数 / 回路在场轮次。下行是实际占用次数与同轮随机分布期望值之比。')+
    note('透光率达到 60% 算明，采集前有 32 粒材料算丰。统计整段 120 轮。分布差异可能来自扩散和竞争，不能单凭占用推断偏好。')
  }
  function chain(){
   const list=study.chains;
   const mixed=list.filter(q=>new Set([q.a.family,q.b.family,q.c.family]).size>1).length;
   let body=title('连续捕食 · '+list.length+' 条')+note('其中 '+mixed+' 条跨谱系，'+list.filter(p=>p.distinct).length+' 条涉及三种不同谱系。箭头从被取材者指向取材者。');
   if(list.length){
    const p=list[chainIndex];
    const trio=[p.a,p.b,p.c];
    pins=trio.map((q,i)=>[q.cell,'ABC'[i],colors[q.family]]);
    body+='<div id="ghLinks">'+trio.map((q,i)=>'<div>'+tone(colors[q.family],'ABC'[i]+' #'+q.id)+'<small>'+names[q.family]+'</small></div>').join(' → ')+'</div>'+
     note('第 '+p.from+' 轮，B 依靠 A 的 '+p.first+' 粒结构材料繁衍。第 '+p.to+' 轮，C 又依靠同一个 B 的 '+p.second+' 粒结构材料繁衍。')+
     nav(jumpto(p.from,'A → B')+jumpto(p.to,'B → C'))+
     '<div class="ghButtons"><button data-chain="-1">上一条</button><span>'+(chainIndex+1)+' / '+list.length+'</span><button data-chain="1">下一条</button></div>'+
     note('地图标记两次捕食的发生地。此处追踪同一回路的去向，未逐粒追踪材料。')
   }else body+=note('没有找到同一编号先取食、后被取食的完整证据。')
   pagesNode.innerHTML=body
  }
  function compareMap(){
   return '<div id="ghCompare"><span id="ghNow"></span><button id="ghSwap">看对照地图</button></div>'
  }
  function fork(overrides){
   alternative=run(cohort,{...opts,...overrides});branch=analyze(alternative);mapAlt=false;
   diff=witness(base,alternative)
  }
  function traces(){
   const list=base.imprints;
   if(!list.length&&compare==='single')compare='erase';
   const p=list[traceIndex],single=compare==='single';
   fork(single?{omit:p.id}:compare==='erase'?{erase}:compare==='clear'?{haze:0}:{remember:false});
   let body=title('同一起点，改变一项条件')+
    '<select id="ghCompareType" aria-label="对照方式">'+options(choices)+'</select>';
   if(single){
    body+='<select id="ghWriter" aria-label="选择消失的回路">'+list.map((v,i)=>'<option value="'+i+'">#'+v.id+' · 第 '+v.t+' 轮 · '+names[v.family]+' '+at(v.cell)+'</option>').join('')+'</select>'+
     note('A · #'+p.id+' 在第 '+p.t+' 轮消失，对照只去掉它在 '+at(p.cell)+' 留下的孔隙，材料照常归还。');
    pins=[[p.cell,'A','#e3c1ff']]
   }else if(compare==='erase'){
    body+='<label id="ghClear">第 <input id="ghErase" type="number" min="1" max="120" value="'+erase+'"> 轮开始前抹去全部痕迹</label>'+
     note('孔隙和两层尘粒同时清空一次。库存、沉积、回路和已有接线全部保留。')
   }else body+=note(compare==='clear'?'保留孔隙和尘粒，让全部光线都能到达地表。':'从起点停写孔隙和尘粒。沉积与普通材料循环照常运行。');
   const namesOf=['解体','存活','繁衍'];
   if(diff){
    const d=diff;
    pins.push([d.cell,'B','#ffcf81']);
    body+=note('B · #'+d.id+' 在第 '+d.born+' 轮出现。第 '+d.t+' 轮首次观察到个体命运不同。原场'+namesOf[d.actual]+'，对照'+namesOf[d.other]+'。'+
     (d.pressure===d.contrast?'':'承受的压力从 '+d.pressure+' 变为 '+d.contrast+'。'))+
     nav((single?jumpto(p.t,'遗迹形成'):'')+jumpto(d.t,'首次分歧'))
   }else body+=note('观察期内没有检测到存活或繁衍结果的差异。');
   pagesNode.innerHTML=body+compareMap();
   $('ghCompareType').value=compare;
   if(!list.length)$('ghCompareType').options[0].disabled=true;
   if(single)$('ghWriter').value=traceIndex
  }
  function losses(){
   fork({haze:0});
   const {crashes,extinctions}=study;
   const e=crashes.find(c=>c.recovered!==null)||crashes[0];
   let body=title('数量与谱系 · 120 轮');
   if(e){
    const n=e.recovered;
    body+='<div id="ghCrash">'+[[e.start,e.peak,'峰值'],[e.low,e.bottom,'低谷'],[n,n===null?'—':population(base.frames[n]),'复苏确认']].map(([t,v,label])=>
     '<button '+(t===null?'disabled':'data-round="'+t+'"')+'>'+label+'<b>'+v+'</b>'+(t===null?'未确认':'第 '+t+' 轮')+'</button>').join('')+'</div>'+
     note('数量下降 '+pct(1-e.bottom/e.peak)+'。'+(n===null?'未满足连续 6 轮恢复到原峰值 80% 的条件。':'第 '+n+' 轮确认连续 6 轮达到原峰值的 80%。'))
   }else body+=note('未观察到从 16 个或更多回路开始、12 轮内数量减半的事件。');
   if(extinctions.length)for(const x of extinctions)body+=note('第 '+x.start+' 至 '+x.end+' 轮，'+x.lost.map(i=>names[i]).join('、')+' 谱系消失，直到终点未再出现。');
   else body+=note('没有达到 12 轮内至少一半谱系消失的判据。');
   body+=note('橙色虚线只关闭尘幕遮光。该对照出现 '+branch.crashes.length+' 次数量暴跌。')+compareMap();
   pagesNode.innerHTML=body
  }
  function show(k){
   pause();page=k;alternative=null;branch=null;diff=null;mapAlt=false;selected=null;pins=[];
   layer=k==='trace'?'pore':k==='crash'?'light':'terrain';
   buttonsOn('ghPages',k);buttonsOn('ghLayers',layer);
   let target=study.focus;
   if(k==='trace'){traces();target=diff?.t??(compare==='erase'?erase:opts.rounds)}
   if(k==='niche'){niche();target=t}
   if(k==='chain'){chain();target=study.chains[chainIndex]?.to??opts.rounds}
   if(k==='crash'){
    losses();
    target=(study.crashes.find(e=>e.recovered!==null)||study.crashes[0])?.low??study.extinctions[0]?.end??opts.rounds
   }
   seek(target)
  }
  function compute(params,k){
   opts={...params};base=run(cohort,opts);study=analyze(base);
   traceIndex=0;chainIndex=Math.max(0,study.chains.findIndex(p=>p.a.family!==p.b.family||p.b.family!==p.c.family));
   for(const [key,id] of Object.entries(fields))$(id).value=opts[key];
   show(k)
  }
  function sample(i){
   $('ghSample').value=i;compare='single';erase=8;
   compute(samples[i],i===2?'chain':'terrain')
  }
  $('ghPages').onclick=e=>{const b=e.target.closest('button');if(b)show(b.dataset.key)};
  $('ghLayers').onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   layer=b.dataset.key;buttonsOn('ghLayers',layer);draw()
  };
  pagesNode.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.round!==undefined)seek(+b.dataset.round);
   if(b.dataset.locate!==undefined){selected=+b.dataset.locate;spot();draw()}
   if(b.dataset.chain){
    chainIndex=(chainIndex+study.chains.length+Number(b.dataset.chain))%study.chains.length;
    show('chain')
   }
   if(b.id==='ghSwap'){
    mapAlt=!mapAlt;b.textContent=mapAlt?'看原场地图':'看对照地图';
    selected=null;display()
   }
  };
  pagesNode.onchange=e=>{
   const el=e.target;
   if(el.id==='ghWriter')traceIndex=+el.value;
   else if(el.id==='ghCompareType')compare=el.value;
   else if(el.id==='ghErase'){
    if(!el.value||!el.validity.valid){el.value=erase;return}
    erase=+el.value
   }else return;
   show('trace')
  };
  $('ghMap').onclick=e=>{
   const v=$('ghMap'),i=Math.floor(e.offsetX*W/v.clientWidth)+W*Math.floor(e.offsetY*H/v.clientHeight);
   selected=i===selected||i>=W*H?null:i;spot();draw()
  };
  $('ghMap').onkeydown=e=>{
   if(e.key==='Escape'&&selected!==null){e.preventDefault();selected=null}
   else{
    const moves={ArrowUp:-W,ArrowDown:W,ArrowLeft:-1,ArrowRight:1};
    if(!Object.hasOwn(moves,e.key))return;
    e.preventDefault();selected=selected===null?0:(selected+moves[e.key]+W*H)%(W*H)
   }
   spot();draw()
  };
  $('ghTime').oninput=e=>seek(+e.target.value);
  $('ghPlot').onclick=e=>seek(Math.round((e.offsetX-26)*opts.rounds/($('ghPlot').clientWidth-38)));
  $('ghPlay').onclick=()=>timer?pause():play(t===opts.rounds?0:t);
  $('ghReplay').onclick=()=>play(0);
  $('ghNext').onclick=()=>seek(t+1);$('ghPrev').onclick=()=>seek(t-1);
  $('ghSample').onchange=e=>sample(+e.target.value);
  $('ghReset').onclick=()=>sample(0);
  for(const [key,id] of Object.entries(fields))$(id).onchange=e=>{
   const b=e.target;if(!b.value||!b.validity.valid){b.value=opts[key];return}
   $('ghSample').value='3';compute({...opts,[key]:+b.value},page)
  };
  $('ghSave').onclick=()=>{
   const data=[['种子','每格材料','孔隙半衰期','遮光强度','散射比例','对照条件','轮次',...names,'存活总数','游离','环上','沉积','平均透光率','孔隙总和','森林格','荒漠格','绿洲格','解体写入者编号','捕食链编号顺序','消失谱系','数量低谷','复苏确认']];
   function append(trial,obs,setting){
    for(const f of trial.frames){
     const z=obs.areas[f.t];
     data.push([opts.seed,opts.stock,opts.halfLife,opts.haze,opts.radiance,setting,f.t,...f.counts,population(f),
      f.free,f.bound,f.buried,meanLight(f).toFixed(5),f.pore.reduce((a,v)=>a+v,0).toFixed(5),z.forest,z.desert,z.oasis,
      trial.imprints.filter(p=>p.t===f.t).map(p=>p.id).join('、'),
      obs.chains.filter(p=>p.to===f.t).map(p=>p.a.id+'→'+p.b.id+'→'+p.c.id).join('、'),
      obs.extinctions.filter(e=>e.end===f.t).flatMap(e=>e.lost.map(k=>names[k])).join('、'),
      +obs.crashes.some(e=>e.low===f.t),+obs.crashes.some(e=>e.recovered===f.t)])
    }
   }
   append(base,study,'原场');
   if(alternative)append(alternative,branch,page==='crash'?choices.clear:choices[compare]+
    (compare==='erase'?' 第'+erase+'轮':compare==='single'?' #'+base.imprints[traceIndex].id:''));
   downloadCSV('Genesis-Habitat-'+opts.seed+'-'+page+'.csv',data)
  };
  sample(0);return {pause,dispose}
 }
})();
