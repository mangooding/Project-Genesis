(function(){
 'use strict';
 const {fit,sky,glow,text,ink}=ConflictView.stars;
 const {seed,run}=GenesisLoop;
 const $=id=>document.getElementById(id),mint='#88f4cf',aqua='#75d4ff',gold='#ffbe67',red='#ff9481';
 const tones={'-1':aqua,0:mint,1:gold,null:red},tau=2*Math.PI;
 const modes={normal:'完整循环',deafen:'抹去取材回声',mute:'抹去续波回声',bend:'改动一次转向',dark:'切断外部供能',drain:'停止材料回收'};
 const results={limit:'到达上限',wave:'波消散',open:'未闭合',energy:'缺能',matter:'缺料'};
 const phases={read:'沿环采集',flight:'信号离体',build:'逐节组装',closed:'新环闭合'};
 const num=n=>String(n).padStart(2,'0');
 const portCount=(a,k)=>a.filter(p=>p.port===k).length;
 function plot(canvas){
  let bg,key;
  return (f,origin)=>{
   const size=fit(canvas);if(!size)return;
   const {c,w,h,d}=size,stamp=[w,h,d].join('/');
   if(key!==stamp){bg=sky(w,h,d);key=stamp}
   c.drawImage(bg,0,0,w,h);
   const small=w<430,cx=w/2,cy=h*.48,R=Math.min((w-103)/2.16,(h-77)/2.16),s=small?11:12;
   const head=f.phase==='read',flying=f.phase==='flight',closed=f.phase==='closed';
   const ring=f.ring,n=origin.length;
   function line(a,b,x,y,col,t){
    c.strokeStyle=col;c.lineWidth=t;c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke()
   }
   c.lineCap='round';c.lineJoin='round';
   function arc(r,a,b,col,t){
    c.strokeStyle=col;c.lineWidth=t;c.beginPath();c.arc(cx,cy,r,a,b);c.stroke()
   }
   function gem(x,y,k,r){
    const col=tones[k];
    glow(c,x,y,r*3,col+'52');
    c.save();c.translate(x,y);
    if(k===0){
     ink(c,0,0,r*1.08,col);ink(c,0,0,r*.52,'#0b3841')
    }else if(k===null){
     ink(c,0,0,r*1.3,'#291827');
     line(-r,-r,r,r,red,1.6);line(-r,r,r,-r,red,1.6)
    }else{
     if(k===1)c.rotate(Math.PI/4);
     c.fillStyle=col;c.fillRect(-r*.9,-r*.9,r*1.8,r*1.8);
     ink(c,0,0,r*.38,'#ffffffe0')
    }
    c.restore()
   }
   glow(c,cx,cy,R*1.85,'#0a54764a');
   for(const r of [.87,1,1.075])arc(R*r,0,tau,'#47698a49',1);
   // The two gauges use the cost of a complete circuit as their scale.
   for(const [r,value,color,start] of [[R,f.held,aqua,-Math.PI/2],[R*1.075,f.charge,gold,Math.PI/2]]){
    const a=tau*Math.min(1,value/n);
    arc(r,start,start+a,color+'ab',2);
    for(let i=0;i<n;i++){
     const u=start+tau*i/n;
     ink(c,cx+r*Math.cos(u),cy+r*Math.sin(u),1.5,i<value?color:'#50607a9a')
    }
   }
   const available=origin.map(p=>p.x),levels=origin.map(p=>p.y);
   // Frame the actual wire, including a diverted tip. No old wire is drawn in flight.
   const points=ring.concat(f.front?[f.front]:[]);
   if(points.length){
    // Keep the camera fixed during assembly. The envelope is visual only.
    const anchor=ring[0]||f.front;
    const box=origin.map(p=>({x:anchor.x+p.x-origin[0].x,y:anchor.y+p.y-origin[0].y})).concat(points);
    const xs=box.map(p=>p.x),ys=box.map(p=>p.y);
    const mid=a=>(Math.min(...a)+Math.max(...a))*.5,span=a=>Math.max(...a)-Math.min(...a);
    const ox=mid(xs),oy=mid(ys),distance=Math.max(...box.map(p=>Math.hypot(p.x-ox,p.y-oy)));
    const z=Math.min(R*.815/Math.max(1,distance),R*1.55/Math.max(span(available),span(levels),1));
    const at=p=>[cx+z*(p.x-ox),cy+z*(p.y-oy)];
    const r=Math.min(5.6,z*.31);
    for(let i=0;i<ring.length;i++){
     const v=ring[i],p=ring[i+1]||f.front||ring[0],xy=at(v),end=at(p);
     const lit=!head||i<=f.index;
     line(...xy,...end,lit?'#51dec43b':'#35597850',r*2.4);
     line(...xy,...end,lit?mint:'#527697',Math.max(1,r*.51))
    }
    for(const [i,p] of ring.entries()){
     c.globalAlpha=head&&i>f.index ? .64:1;
     gem(...at(p),p.port,r)
    }
    c.globalAlpha=1;
    const tip=head?ring[Math.max(f.index,0)]:f.front;
    if(tip&&!closed){
     const [a,b]=at(tip);glow(c,a,b,18,'#caffffbc');ink(c,a,b,3,'white');
     c.strokeStyle='white';c.lineWidth=1;c.beginPath();c.arc(a,b,r+4,0,tau);c.stroke()
    }
   }else if(flying){
    // Spatially separate the serial pulses so the turn and echo are visible.
    const pitch=Math.min(16,R*1.56/Math.ceil(Math.sqrt(n))),cols=Math.ceil(Math.sqrt(n));
    for(const [i,p] of f.packets.entries()){
     const x=cx+(i%cols-(cols-1)/2)*pitch,y=cy+(Math.floor(i/cols)-(Math.ceil(n/cols)-1)/2)*pitch;
     const col=[mint,aqua,gold][p.echo]||red;
     glow(c,x,y,pitch,col+'50');line(x-3,y,x+3,y+p.turn*4,col,2)
    }
   }
   function gauge(x,title,value,color){
    text(c,title,x,cy-17,s,'#aec1d6');text(c,String(value),x,cy+6,small?17:23,color,true);
    text(c,'需 '+n,x,cy+28,s-1,'#879db6')
   }
   const pad=Math.min(w*.175,(w/2-1.08*R)/2);
   if(pad>24){gauge(pad,'已取材',f.held,aqua);gauge(w-pad,'已蓄能',f.charge,gold)}
   text(c,'G'+f.g+' → G'+(f.g+1),44,18,12,mint,true);
   text(c,ring.length+' 节在场',w-50,18,s,'#bed3e8');
   const pitch=Math.min(12,(w-30)/n);
   for(let i=0;i<n;i++){
    const x=cx+(i-(n-1)/2)*pitch,y=h-21,packet=f.packets[i];
    const col=packet?[mint,aqua,gold][packet.echo]||red:'#36435a';
    const used=closed||f.phase==='build'&&i<=f.index;
    c.globalAlpha=used ? .33:1;
    line(x,y-4,x,y+4,col,Math.max(1,pitch*.44));
    if(packet&&packet.turn)ink(c,x,y-packet.turn*8,Math.min(1.7,pitch*.25),col)
   }
   c.globalAlpha=1
  }
 }
 globalThis.installLoopPanel=function({analysis,world,config,icon,downloadCSV}){
  const root=$('glPanel');
  let beat=24,index=0,mode='normal',subjects,origin,trial,tick=0,timer,limits;
  const labels=o=>Object.entries(o).map(([k,label])=>'<button data-key="'+k+'">'+label+'</button>').join('');
  root.innerHTML=
   '<div id="glIntro">让信号重建一整圈能取材、蓄能和传波的线路。旧环拆散后，新环能独自造出下一代吗？</div>'+
   '<div id="glGrid"><div id="glView">'+
   '<div id="glLegend"><span>■ 取材</span><span>◆ 蓄能</span><span>● 续波</span><span>× 失效</span></div>'+
   '<canvas id="glField" role="img" aria-label="构造回路"></canvas>'+
   '<div id="glFacts"><b id="glStage"></b><span id="glBalance"></span></div>'+
   '<div id="glPlayer"><button id="glPlay" aria-label="播放闭环">'+icon('play')+'</button>'+
   '<button id="glBack" aria-label="上一帧">'+icon('prev')+'</button>'+
   '<input id="glTime" type="range" aria-label="闭环进程" min="0" value="0">'+
   '<button id="glForward" aria-label="下一帧">'+icon('step')+'</button>'+
   '<button class="smallbtn" id="glRestart">从头回看</button></div>'+
   '<div id="glSteps"><select id="glGeneration" aria-label="选择代次"></select><div id="glPhases">'+labels(phases)+'</div></div>'+
   '<div id="glNote" aria-live="polite"></div></div>'+
   '<div id="glTools"><div id="glSource"><label>第 <input id="glBeat" type="number" min="0" max="80" value="24" aria-label="原场拍号"> 拍</label><select id="glPick" aria-label="选择原场亮区"></select></div>'+
   '<div id="glSettings"><label>游离材料 <input id="glStock" type="number" min="0" max="512" value="96" aria-label="初始游离材料"></label>'+
   '<label>供能间隔 <select id="glPeriod" aria-label="供能间隔">'+Array.from({length:8},(_,i)=>'<option value="'+(i+1)+'"'+(i===1?' selected':'')+'>'+(i+1)+' 微拍</option>').join('')+'</select></label></div>'+
   '<div id="glActions"><button id="glTight" class="smallbtn">材料刚好够一圈</button><button id="glReset" class="smallbtn">恢复默认</button></div>'+
   '<label id="glWhen">从第 <input id="glAt" type="number" min="0" max="7" value="2" aria-label="干预代次"> 代发出信号时干预</label>'+
   '<div id="glModes">'+Object.entries(modes).map(([k,name])=>'<button data-key="'+k+'"><span>'+name+'</span><b></b></button>').join('')+'</div>'+
   '<div id="glResult"></div></div></div>'+
   '<div id="glBottom"><span id="glSummary"></span><button id="glSave" class="smallbtn">导出 CSV</button></div>'+
   '<details id="glAudit"><summary></summary><p role="status"></p></details>'+
   '<details id="glMethod"><summary>回路怎样构造自身？</summary>'+
   '<p>原场只提供起始轮廓。取「信息接力」的边界脉冲，只接受一条无分叉的简单闭环。第 0 代由实验赋予初始接线，顺时针凸角蓄能，凹角取材，直段续波。默认展示种子 37 下第 24 拍的第 4 区，属于筛选出的成功样本。</p>'+
   '<p>波从接点出发。续波口把传播距离恢复到 6 节，若下一节无法再传波，读取就会停止。每个转角停留 8 个微拍，直段 1 个微拍。材料每 2 个微拍经过一粒，外部能流按所选间隔到达，只有相应端口在工作时才可接收。圆弧以一圈所需的数量为满刻度。</p>'+
   '<p>下方色条逐节记录信号，小点朝上为右转，朝下为左转。续波、取到材料、收到能量分别产生同步、延迟一拍、延迟两拍的回声，决定新接点如何接线。没有回声时只有导线。旧环解散后，只剩转向、回声、起始朝向和刚收集的资源。</p>'+
   '<p>每装一节消耗一粒材料和一份能量。接回起点且朝向一致，接触才会触发下一轮。材料有独立编号，旧环拆散的材料最早隔代使用。余料回池，余能耗散。切断供能或回收一直生效，删回声和改向只在指定一代干预一次。</p>'+
   '<p>结果按实际闭合次数统计，最多观察 8 代。即使缺少端口也可能闭合，能否继续要看下一轮。局部接线、传波、资源流和接触激发是额外假设。这里观察一条谱系的延续，无法据此推断十道单独产生了生命，或系统能脱离外界能流。</p></details>';
  const draw=plot($('glField'));
  const buttons=Array.from($('glModes').children);
  function pause(){
   clearTimeout(timer);timer=0;
   if(!root.isConnected)return;
   $('glPlay').innerHTML=icon('play');$('glPlay').setAttribute('aria-label','播放闭环')
  }
  function redraw(){
   if(!root.hidden&&trial&&root.isConnected)draw(trial.frames[tick],origin)
  }
  const observer=new ResizeObserver(redraw);observer.observe($('glField'));
  function dispose(){pause();observer.disconnect()}
  function say(f){
   const n=origin.length,j=f.index+1,next=f.g+1;
   if(tick===trial.frames.length-1&&trial.reason!=='limit'){
    return {matter:'没有可用于组装的材料。本轮只能用旧环在解散前采到的材料。',energy:'蓄能耗尽，装配停在第 '+f.ring.length+' 节。',open:'信号改变了行进方向，线路没能按原朝向接回起点。',wave:'传波中断。未读完回路，无法发出完整的构造信号。'}[trial.reason]
   }
   if(f.phase==='closed'){
    const missing=portCount(f.ring,null);
    return '第 '+next+' 代闭合，'+portCount(f.ring,-1)+' 个取材口、'+portCount(f.ring,1)+' 个蓄能口、'+portCount(f.ring,0)+' 个续波口。'+
     (missing?missing+' 个接点没有回声，只形成了导线。':next===8?'已到观察上限。':'余料回池，下一轮从零库存开始。')
   }
   if(f.phase==='flight')return '旧环已解散。'+n+' 条信号将引导组装，携带 '+f.held+' 粒材料和 '+f.charge+' 份能量。';
   if(f.phase==='build')return '新环已装 '+j+' / '+n+' 节。每节消耗一粒材料和一份能量。'+(f.ring.at(-1).port===null?'此处没有回声，只留下导线。':'');
   if(!j)return '第 '+f.g+' 代从零库存出发，外界仍有 '+f.free+' 粒游离材料。';
   return '已读 '+j+' / '+n+' 节。'+({'-1':'凹角从材料流中取材。',1:'凸角从外部能流中蓄能。',0:'直段把信号的传播距离恢复到 6 节。',null:'这个接点没有功能端口。'}[f.ring[f.index].port])+
    (f.packets.at(-1).echo===null?'这一节没有传出功能回声。':'下方色条记录已发出的回声。')
  }
  function display(){
   const f=trial.frames[tick],label='第 '+(f.phase==='closed'?f.g+1:f.g)+' 代 · '+phases[f.phase];
   $('glStage').textContent=label;
   $('glBalance').textContent='池中 '+f.free+'　携带 '+f.held+'　环上 '+f.ring.length+'　流失 '+f.lost;
   $('glNote').textContent=say(f);$('glTime').value=tick;
   $('glTime').setAttribute('aria-valuetext',label+'，第 '+f.clock+' 微拍');
   $('glField').setAttribute('aria-label',label+'，已取材 '+f.held+'，已蓄能 '+f.charge+'。'+$('glNote').textContent);
   $('glBack').disabled=!tick;$('glForward').disabled=tick===trial.frames.length-1;
   $('glGeneration').value=f.g;
   for(const b of $('glPhases').children){
    b.disabled=limits[f.g][b.dataset.key]===undefined;
    b.setAttribute('aria-pressed',b.dataset.key===f.phase)
   }
   redraw()
  }
  function seek(i){
   pause();if(!trial)return;
   tick=Math.max(0,Math.min(i,trial.frames.length-1));display()
  }
  function play(i){
   if(!trial)return;
   seek(i);$('glPlay').innerHTML=icon('pause');$('glPlay').setAttribute('aria-label','暂停闭环');
   function step(){
    if(!root.isConnected||root.hidden||document.hidden||tick===trial.frames.length-1){pause();return}
    tick++;display();
    const f=trial.frames[tick];
    if(tick===trial.frames.length-1)pause();
    else timer=setTimeout(step,f.phase==='closed'||f.phase==='flight'?940:Math.max(26,1600/origin.length))
   }
   timer=setTimeout(step,230)
  }
  function explain(at){
   const r=trial.rows[at],first=trial.rows[0],last=trial.rows.at(-1);
   if(mode!=='normal'&&!r)return '到达干预代次前，循环已经停止。';
   if((mode==='deafen'||mode==='mute')&&r?.same){
    const what=mode==='deafen'?'取材':'续波';
    return '第 '+(at+1)+' 代外形完整，'+(r.ports?'没有可擦除的回声。':'失去了'+what+'口。')+
     (trial.reason==='limit'?'已到观察上限。':'下一轮'+results[trial.reason]+'，接力停止。')
   }
   if(mode==='drain')return '旧材料流失 '+last.lost+' 粒。'+(trial.reason==='limit'?'本次观察中仍有余量。':'最后一轮只取到 '+last.matter+' 粒材料。');
   if(mode==='dark')return '材料仍在流动，停供后本轮蓄能为 '+last.power+'。能量不会从上一代结转。';
   if(mode==='bend'&&trial.reason==='open')return '只改一个凸角的转向，几何连接被打断，下一代无法启动。';
   if(trial.reason==='wave')return '波走不到下一个续波口，无法读完整圈。';
   if(first.status==='closed'&&!first.ports){
    const child=trial.frames[first.end].ring;
    return '第 1 代取材口从 '+portCount(origin,-1)+' 个降到 '+portCount(child,-1)+' 个。没有取到材料的端口没留下回声。'
   }
   return '首轮采到 '+first.matter+' 粒材料、'+first.power+' 份能量。每圈各需 '+origin.length+'。'+
    (trial.reason==='limit'?'':'第 '+last.g+' 代因'+results[trial.reason]+'停止。')
  }
  function settings(){
   return {stock:+$('glStock').value,period:+$('glPeriod').value,at:+$('glAt').value}
  }
  // Both trials start without the old stream, charge, clock or intervention.
  $('glAudit').ontoggle=()=>{
   if(!$('glAudit').open||!trial?.completed)return;
   const child=trial.frames[trial.rows[trial.completed-1].end].ring;
   const stock=Math.max(96,child.length);
   const isolate=ring=>run(ring,{stock,period:2,generations:512,record:false});
   const a=isolate(origin),b=isolate(child);
   $('glAudit').querySelector('p').textContent='把初代和第 '+trial.completed+' 代分别放入新环境，各有 '+stock+
    ' 粒游离材料，每 2 个微拍供能一次。清空库存和在途信号，取消干预。初代又闭合 '+a.completed+
    ' 次，后代又闭合 '+b.completed+' 次'+(b.reason==='limit'?'，达到观察上限。':'，因'+results[b.reason]+'停止。')+
    '两者的取材口分别有 '+portCount(origin,-1)+' 和 '+portCount(child,-1)+' 个，续波口分别有 '+portCount(origin,0)+' 和 '+portCount(child,0)+' 个。'
  };
  function compute(){
   pause();
   $('glAudit').open=false;$('glAudit').hidden=true;$('glAudit').querySelector('p').textContent='';
   const opts=settings(),empty=!origin?.length;
   $('glView').inert=empty;$('glSave').disabled=empty;$('glTight').disabled=empty;
   for(const b of buttons){
    b.disabled=empty;
    const k=b.dataset.key;
    b.setAttribute('aria-pressed',!empty&&mode===k);
    const test=empty?null:run(origin,{...opts,mode:k,record:k===mode});
    b.querySelector('b').textContent=empty?'—':test.completed+' 代 · '+results[test.reason];
    if(k===mode)trial=test
   }
   if(empty){
    $('glField').width=$('glField').width;
    $('glStage').textContent='无可用回路';$('glBalance').textContent='';
    $('glResult').textContent='请换一个亮区或拍号。';$('glSummary').textContent='未进行干预';
    $('glNote').textContent=subjects.length?'边界存在分支或多个环，无法作为单一回路。':'这一拍没有可取样的亮区。';
    $('glGeneration').replaceChildren();$('glTime').value=0;
    $('glField').setAttribute('aria-label',$('glNote').textContent);
    return
   }
   const {rows,frames}=trial;
   $('glTime').max=frames.length-1;
   $('glGeneration').innerHTML=rows.map(r=>'<option value="'+r.g+'">第 '+r.g+' → '+(r.g+1)+' 代</option>').join('');
   limits=rows.map(()=>({}));
   for(const [i,f] of frames.entries()){
    const steps=limits[f.g];
    if(f.phase==='build')steps.build??=i;
    else steps[f.phase]=i
   }
   for(const [i,m] of limits.entries())if(m.build!==undefined)m.build=Math.floor((m.build+rows[i].end-(m.closed===undefined?0:1))/2);
   $('glResult').textContent=explain(opts.at);
   $('glAudit').hidden=!trial.completed;
   $('glAudit').querySelector('summary').textContent='取出第 '+trial.completed+' 代，在新环境独立复验 512 轮';
   const matches=rows.filter(r=>r.ports).length;
   $('glSummary').textContent='闭合 '+trial.completed+' 次，形状与端口均相同 '+matches+' 次。初始材料共 '+(origin.length+opts.stock)+' 粒，能量由外界提供。';
   const fault=limits[opts.at];
   if(mode==='normal')seek(trial.completed?(rows[0].ports?limits[0].read:limits[0].closed):frames.length-1);
   else if((mode==='mute'||mode==='deafen')&&fault?.closed!==undefined)seek(fault.closed);
   else seek(frames.length-1)
  }
  function choose(n){
   index=n;$('glPick').value=index;
   origin=subjects[n]?seed(GenesisRelay.emit(GenesisRelay.source(subjects[n],world.wrap))):[];
   mode='normal';compute()
  }
  function sample(n){
   beat=n;$('glBeat').value=n;
   subjects=analysis.history[n].filter(node=>node.live);
   $('glPick').innerHTML=subjects.length?subjects.map((node,i)=>'<option value="'+i+'">第 '+num(i+1)+' 区 · '+node.area+' 格</option>').join(''):'<option value="0">无可用亮区</option>';
   $('glPick').disabled=!subjects.length;
   choose(n===24&&subjects[3]?.area===71?3:0)
  }
  for(const id of ['glBeat','glStock','glPeriod','glAt']){
   $(id).onchange=e=>{
    const v=e.target;
    if(!v.value||!v.validity.valid){v.value=v.defaultValue; if(id!=='glBeat')compute();else sample(+v.value);return}
    if(id==='glBeat')sample(+v.value);else compute()
   }
  }
  $('glPick').onchange=e=>choose(+e.target.value);
  $('glTight').onclick=()=>{mode='normal';$('glStock').value=origin.length;compute()};
  $('glReset').onclick=()=>{$('glStock').value=96;$('glAt').value=2;$('glPeriod').value=2;sample(24)};
  $('glModes').onclick=e=>{
   const b=e.target.closest('button');if(b&&!b.disabled){mode=b.dataset.key;compute()}
  };
  $('glTime').oninput=e=>seek(+e.target.value);
  $('glBack').onclick=()=>seek(tick-1);$('glForward').onclick=()=>seek(tick+1);
  $('glPlay').onclick=()=>timer?pause():play(tick===trial.frames.length-1?0:tick);
  $('glRestart').onclick=()=>play(0);
  $('glPhases').onclick=e=>{
   const b=e.target.closest('button');if(b&&!b.disabled)seek(limits[trial.frames[tick].g][b.dataset.key])
  };
  $('glGeneration').onchange=e=>{
   const m=limits[+e.target.value];seek(m[trial.frames[tick].phase]??m.read)
  };
  $('glSave').onclick=()=>{
   const opts=settings(),off=Dao.order.filter(k=>!config[k]).map(k=>Dao.models[k].title).join('、');
   const data=[['种子','回流‰','耗散‰','关闭法则','原场拍号','亮区','起始环长','游离材料','供能间隔','组别','干预母代','母代','取材数','蓄能数','续波次数','组装节数','回收后池中余量','累计流失','闭合','同形','端口也一致','停止原因']];
   for(const [k,name] of Object.entries(modes)){
    for(const r of run(origin,{...opts,mode:k,record:false}).rows){
     data.push([config.seed,config.feed,config.fade,off,beat,index+1,origin.length,opts.stock,opts.period,name,k==='normal'?'':opts.at,
      r.g,r.matter,r.power,r.renewals,r.made,r.free,r.lost,+(r.status==='closed'),+!!r.same,+!!r.ports,results[r.status]||''])
    }
   }
   downloadCSV('Genesis-Loop-'+config.seed+'-'+beat+'-'+(index+1)+'.csv',data)
  };
  sample(24);
  return {pause,dispose}
 }
})();
