(function(){
 'use strict';
 const {x,y,source,run,limit}=GenesisRelay;
 const {fit,sky,text}=ConflictView.stars;
 const $=id=>document.getElementById(id);
 const modes={isolate:'只留一支',free:'自由传播',cut:'截断信号',shuffle:'等量打散',scatter:'拆散亮格'};
 const signalMode=k=>k==='cut'||k==='shuffle';
 const num=n=>String(n).padStart(2,'0');
 function rect(list,edge=false){
  let l=Infinity,r=-Infinity,u=Infinity,b=-Infinity;
  for(const n of list){
   const i=edge?n>>1:n,px=x(i)+(edge&&n%2===0 ? .5:0),py=y(i)+(edge&&n%2===1 ? .5:0);
   l=Math.min(l,px);r=Math.max(r,px);u=Math.min(u,py);b=Math.max(b,py)
  }
  return {cx:(l+r)/2,cy:(u+b)/2,w:r-l+1,h:b-u+1}
 }
 function lamp(color){
  const s=document.createElement('canvas');s.width=s.height=96;
  const c=s.getContext('2d'),g=c.createRadialGradient(48,48,0,48,48,48);
  g.addColorStop(0,color+'65');g.addColorStop(.4,color+'20');g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(0,0,96,96);return s
 }
 function scope(canvas){
  let bg,key;
  const gold='#ffad51',blue='#68cbff',mint='#54efcf';
  const lamps=[gold,mint,blue].map(lamp);
  return (frame,signal)=>{
   const size=fit(canvas);if(!size)return;
   const {c,w,h,d}=size,stamp=[w,h,d].join('/');
   if(key!==stamp){bg=sky(w,h,d);key=stamp}
   c.drawImage(bg,0,0,w,h);
   const list=signal?frame.edges:frame.sites;
   if(!list.length){
    text(c,signal?'没有在途信号':'没有亮格',w/2,h/2,15,'#b1c7d8');return
   }
   const box=rect(list,signal),z=Math.min(20,(w-28)/(box.w+4),(h-28)/(box.h+4));
   const cx=w/2-box.cx*z,cy=h/2-box.cy*z;
   const marks=signal?[]:frame.copies,matched=new Set();
   for(const group of marks)for(const i of group)matched.add(i);
   if(z>5){
    c.fillStyle='#94b1d914';
    for(let i=cx%z;i<w;i+=z)for(let j=cy%z;j<h;j+=z)c.fillRect(i-.6,j-.6,1.2,1.2)
   }
   c.globalCompositeOperation='lighter';
   for(const n of list){
    const i=signal?n>>1:n,k=signal?2:matched.has(i)?1:0;
    const a=cx+x(i)*z+(signal&&n%2===0?z/2:0),b=cy+y(i)*z+(signal&&n%2?z/2:0);
    const radius=Math.max(2.2,z*1.65);
    if(list.length<3400)c.drawImage(lamps[k],a-radius,b-radius,radius*2,radius*2)
   }
   c.globalCompositeOperation='source-over';
   for(const n of list){
    const i=signal?n>>1:n,a=cx+x(i)*z,b=cy+y(i)*z;
    if(signal){
     const p=Math.max(1,z*.2),q=Math.max(1,z*.8);
     c.fillStyle='#88dcff';
     if(n%2)c.fillRect(a-q/2,b+z/2-p/2,q,p);
     else c.fillRect(a+z/2-p/2,b-q/2,p,q)
    }else{
     const exact=matched.has(i),p=Math.max(1,z*.84);
     c.fillStyle=exact?mint:gold;
     c.fillRect(a-p/2,b-p/2,p,p);
     if(z>4){c.fillStyle=exact?'#c1fff1':'#ffe5b0';c.fillRect(a-.23*z,b-.22*z,.46*z,.44*z)}
    }
   }
   if(frame.kept&&!signal&&frame.t<limit){
    const r=rect(frame.kept),left=cx+(r.cx-r.w/2)*z-5,top=cy+(r.cy-r.h/2)*z-5;
    c.lineWidth=1.5;c.strokeStyle='#fff6c9';
    c.strokeRect(left,top,r.w*z+10,r.h*z+10)
   }
  }
 }
 globalThis.installRelayPanel=function({analysis,world,config,microscope,downloadCSV,icon}){
  const root=$('grPanel'),frames=world.frames;
  let beat=24,nodes,initial,choice,tests={},mode='isolate',tick=0,job,timer,interrupt=0;
  root.innerHTML=
   '<div id="grIntro">从原场取一团亮格，放入新的波动介质。每半步旧体完全熄灭，只剩格子之间的信号。</div>'+
   '<div id="grGrid"><div id="grLeft">'+
    '<div id="grStage"><canvas id="grField" role="img" aria-label="局部发射与重建"></canvas>'+
    '<div id="grBusy" role="status">正在推演…</div></div>'+
    '<div id="grFacts"><span id="grPhase"></span><span id="grAmount"></span></div>'+
    '<div id="grPlayer"><button id="grPlay" aria-label="播放接力">'+icon('play')+'</button><button id="grBack" aria-label="上半步">'+icon('prev')+'</button>'+
     '<input id="grTime" type="range" aria-label="步数，含半步" min="0" max="'+limit*2+'" value="0">'+
     '<button id="grForward" aria-label="下半步">'+icon('step')+'</button><button class="smallbtn" id="grRestart">从头回看</button></div>'+
    '<div id="grMarks"></div><div id="grNote"></div>'+
   '</div><div id="grRight">'+
    '<div id="grSource"><canvas id="grSourceMap" aria-label="原场中的取样轮廓"></canvas><div>'+
     '<label>原场第 <input id="grBeat" type="number" min="0" max="80" value="24" aria-label="取样拍号"> 拍</label>'+
     '<select id="grPick" aria-label="选择取样亮区"></select></div></div>'+
    '<div id="grShortcuts"><button id="grEqual" class="smallbtn"></button><button id="grReset" class="smallbtn">恢复取样</button></div>'+
    '<div id="grModes">'+Object.entries(modes).map(([k,label])=>'<button data-relay="'+k+'"><span>'+label+'</span><b>…</b></button>').join('')+'</div>'+
    '<label id="grWhen">截断或打散发生在第 <input id="grInterrupt" type="number" value="0" min="0" max="63" aria-label="干预步号"> 步发射后</label>'+
    '<div id="grCompare"></div></div></div>'+
   '<div id="grBottom"><span>本实验新增了局部波动规则。重现的是亮格排列，未复制原场的亮度、暗质或全部动力学。</span><button id="grSave" class="smallbtn">导出 CSV</button></div>'+
   '<details id="grMethod"><summary>信息怎样传递？怎样检验下一代？</summary>'+
    '<p>取样范围为原场这一拍符合面积、紧致度和周转条件的亮区，按扫描顺序编号。只读取亮格位置，跨边界的亮区先展开。默认展示种子 37、回流 36‰、额外耗散 62‰ 下第 24 拍的第 4 区。这是选出的成功样本，可以换区复验。</p>'+
    '<p>新介质是一片均匀的方格，每格都可就地提供新的发光材料。亮格周围八格中有同伴时，才会向上下左右四条边发出脉冲。同一条边上的两束脉冲相消。</p>'+
    '<p>半步时亮格全部消失，信号由格子之间的边承载。下一步，只要某格四条边上的脉冲数为奇数，该格便会点亮，随后全部边信号清空。没有预设接收站，接收过程不读取原图、位置清单、代次或计时器。</p>'+
    '<p>观察者逐步检查八邻域连通块。只有全部格子与参照形态平移后完全一致，且与参照占地没有重叠，才计为一份。出现至少两份记一次重现。允许平移，不允许缩放、旋转或额外连接。画面自动居中和缩放。</p>'+
    '<p>自由传播不干预，始终与最初的亮团比较。只留一支是人为隔离检验，每次重现后只让最右一份继续发射，舍弃其他亮格。新的一轮与刚刚留下的那份比较。隔离只删除格子，不移动、不补画任何格子。最后一步只计数。</p>'+
    '<p>截断和打散都基于自由传播。截断抹去指定半步的全部信号。等量打散在信号所在矩形内重新分配边，条数不变。拆散亮格则在起点把相同数量的格子隔开放置，让它们都失去相邻同伴。</p>'+
    '<p>奇偶相消容易产生周期性重现。结果同时依赖形态、介质规则和就地供给，不等同于信息脱离一切物质，也不能证明原有十道已自行产生这种机制。</p></details>';
  const draw=scope($('grField'));
  function pause(){
   clearTimeout(timer);timer=0;
   if(!root.isConnected)return;
   $('grPlay').innerHTML=icon('play');$('grPlay').setAttribute('aria-label','播放接力')
  }
  function dispose(){pause();cancelAnimationFrame(job);observer.disconnect()}
  function redraw(){
   const frame=tests[mode]?.frames[Math.floor(tick/2)];
   if(frame&&!root.hidden)draw(frame,tick%2)
  }
  const observer=new ResizeObserver(redraw);
  observer.observe($('grField'));
  function display(){
   const test=tests[mode];if(!test)return;
   const f=test.frames[Math.floor(tick/2)],signal=tick%2,cut=signalMode(mode)&&f.t===interrupt;
   $('grTime').value=tick;$('grTime').setAttribute('aria-valuetext',tick/2+' 步');
   $('grPhase').textContent='第 '+tick/2+' 步 · '+(signal?'信号在途':tick?'本地重建':'起始形态');
   $('grAmount').textContent=signal?'亮格 0　脉冲 '+f.edges.length:'亮格 '+f.sites.length+'　同形 '+f.copies.length+' 份';
   $('grBack').disabled=!tick;$('grForward').disabled=tick===limit*2;
   for(const b of $('grMarks').children)b.setAttribute('aria-pressed',+b.dataset.tick===tick);
   let note;
   if(signal){
    note=cut?(mode==='cut'?'刚擦除了 '+f.sent+' 条脉冲，接收处没有信号。':'重新排列了 '+f.sent+' 条脉冲，信号总数不变。'):
     f.edges.length?'蓝线是此刻唯一的信息载体。下一步只读取这些边上的脉冲。':'没有信号抵达，下一步不会形成亮格。'
   }else if(f.copies.length>=2){
    const i=test.hits.indexOf(f.t)+1;
    note=(mode==='isolate'?'第 '+i+' 轮接力':'第 '+i+' 次重现')+'，出现 '+f.copies.length+' 份完整轮廓，每份 '+initial.length+' 格。'+
     (f.kept&&f.t<limit?'白框内的一份将单独发射。':f.t===limit?'观察到此结束。':'所有亮格继续参与演化。')
   }else if(!f.sites.length)note='所有亮格已熄灭，没有新载体出现。';
   else if(mode==='scatter'&&!tick)note='亮格总数不变，相邻的格子已经分开。';
   else note='橙色为亮格，青色为与参照完全同形的新载体。出现两份才计一次重现。';
   $('grNote').textContent=note;
   $('grField').setAttribute('aria-label',[$('grPhase').textContent,$('grAmount').textContent,note].join('，'));
   redraw()
  }
  function seek(t){pause();tick=Math.min(limit*2,Math.max(0,t));display()}
  function play(t){
   if(!tests[mode])return;
   seek(t);
   $('grPlay').innerHTML=icon('pause');$('grPlay').setAttribute('aria-label','暂停接力');
   function step(){
    if(!root.isConnected||root.hidden||document.hidden||tick===limit*2){pause();return}
    tick++;display();
    const hit=!(tick%2)&&tests[mode].frames[tick/2].copies.length>=2;
    if(tick<limit*2)timer=setTimeout(step,hit?850:155);else pause()
   }
   timer=setTimeout(step,250)
  }
  function highlights(){
   const {hits}=tests[mode],marks=[[0,'起点'],[1,'离体']];
   if(signalMode(mode)&&interrupt)marks.push([2*interrupt+1,'干预']);
   for(const n of hits)marks.push([n*2,n+' 步']);
   if(hits.at(-1)!==limit)marks.push([limit*2,'终点']);
   marks.sort((a,b)=>a[0]-b[0]);
   $('grMarks').innerHTML=marks.map(([t,label])=>'<button data-tick="'+t+'">'+label+'</button>').join('')
  }
  function select(k){
   if(!tests[k])return;
   mode=k;
   for(const b of $('grModes').children)b.setAttribute('aria-pressed',b.dataset.relay===mode);
   highlights();
   const first=tests[k].hits[0];
   seek(signalMode(k)?2*interrupt+1:k==='scatter'?0:first?2*first:limit*2)
  }
  function stats(){
   $('grPlayer').inert=!tests[mode];
   let ready=true;
   for(const b of $('grModes').children){
    const k=b.dataset.relay,test=tests[k];
    b.disabled=!test;ready=ready&&!!test;
    const count=test?.hits.filter(t=>!signalMode(k)||t>interrupt).length;
    b.querySelector('b').textContent=!test?'…':k==='isolate'?count+' 轮':signalMode(k)?'干预后 '+count+' 次':count+' 次重现'
   }
   $('grSave').disabled=!ready;
   $('grCompare').textContent=!ready?'正在计算各组对照…':
    '共 '+limit+' 步。自由传播在第 '+interrupt+' 步发射后还有 '+tests.free.hits.filter(t=>t>interrupt).length+' 次重现，截断和打散后分别有 '+tests.cut.hits.filter(t=>t>interrupt).length+' 次、'+tests.shuffle.hits.filter(t=>t>interrupt).length+' 次。'
  }
  function compute(keys,opening){
   pause();cancelAnimationFrame(job);
   const wanted=keys.filter(k=>!tests[k]);
   const lock=!tests[opening];
   if(lock){
    $('grBusy').textContent='正在推演…';$('grBusy').hidden=false;
    $('grPanel').setAttribute('aria-busy','true');
    $('grNote').textContent='';$('grMarks').replaceChildren();
    $('grPhase').textContent='重新推演';$('grAmount').textContent='';
    const canvas=$('grField');canvas.width=canvas.width
   }
   stats();
   function step(){
    if(!root.isConnected)return;
    const k=wanted.shift();
    if(!k)return;
    tests[k]=run(initial,{mode:k,seed:config.seed,interrupt});
    if(k===opening){
     $('grPanel').removeAttribute('aria-busy');$('grBusy').hidden=true;select(k)
    }
    stats();
    if(wanted.length)job=requestAnimationFrame(step)
   }
   job=requestAnimationFrame(step)
  }
  function choose(index){
   choice=index;$('grPick').value=index;
   const node=nodes[index];initial=source(node,world.wrap);
   const pic=$('grSourceMap'),cell=node.cells[0],w=GenesisModel.width,h=GenesisModel.height;
   const ox=cell%w,oy=Math.floor(cell/w);
   const box=rect(initial),size=Math.min(h,Math.max(box.w,box.h)+7);
   // Anchor the preview to the source, including across periodic seams.
   const delta=(v,n)=>world.wrap?(v+1.5*n)%n-n/2:v;
   let l=0,r=0,u=0,b=0;
   for(const i of node.cells){
    const a=delta(i%w-ox,w),v=delta(Math.floor(i/w)-oy,h);
    l=Math.min(l,a);r=Math.max(r,a);u=Math.min(u,v);b=Math.max(b,v)
   }
   const edge=(v,n)=>world.wrap?v:Math.max(0,Math.min(n-size,v));
   microscope(pic,{w:size,h:size,x:edge(ox+Math.round((l+r-size)/2),w),y:edge(oy+Math.round((u+b-size)/2),h)},world.wrap)(frames[beat],[node],false);
   const other=nodes.findIndex((p,i)=>i!==index&&p.area===node.area);
   $('grEqual').hidden=other<0;
   $('grEqual').textContent='换同面积的第 '+num(other+1)+' 区';
   $('grEqual').onclick=()=>choose(other);
   tests={};mode='isolate';compute(Object.keys(modes),mode)
  }
  function sample(n){
   pause();cancelAnimationFrame(job);tests={};
   beat=n;$('grBeat').value=n;
   nodes=analysis.history[n].filter(u=>u.live);
   $('grPick').innerHTML=nodes.length?nodes.map((u,i)=>'<option value="'+i+'">第 '+num(i+1)+' 区 · '+u.area+' 格</option>').join(''):'<option>无可用亮区</option>';
   $('grPick').disabled=!nodes.length;
   if(nodes.length){choose(n===24&&nodes[3]?.area===71?3:0);return}
   $('grEqual').hidden=true;$('grBusy').hidden=false;
   $('grBusy').textContent='这一拍没有符合条件的亮区';
   $('grPanel').setAttribute('aria-busy','true');
   for(const id of ['grSourceMap','grField'])$(id).width=$(id).width;
   for(const id of ['grPhase','grAmount','grMarks','grNote'])$(id).replaceChildren();
   stats();$('grCompare').textContent='请切换取样拍号，或回到原场调整法则。'
  }
  $('grBeat').onchange=e=>{
   if(e.target.value&&e.target.validity.valid)sample(+e.target.value);else e.target.value=beat
  };
  $('grPick').onchange=e=>choose(+e.target.value);
  $('grReset').onclick=()=>{interrupt=0;$('grInterrupt').value=0;sample(24)};
  $('grInterrupt').onchange=e=>{
   if(!e.target.value||!e.target.validity.valid){e.target.value=interrupt;return}
   interrupt=+e.target.value;
   if(!nodes.length)return;
   delete tests.cut;delete tests.shuffle;
   compute([mode,...Object.keys(modes).filter(k=>k!==mode)],mode)
  };
  $('grModes').onclick=e=>{
   const b=e.target.closest('button');if(b&&!b.disabled)select(b.dataset.relay)
  };
  $('grMarks').onclick=e=>{if(e.target.dataset.tick)seek(+e.target.dataset.tick)};
  $('grTime').oninput=e=>seek(+e.target.value);
  $('grBack').onclick=()=>seek(tick-1);$('grForward').onclick=()=>seek(tick+1);
  $('grPlay').onclick=()=>timer?pause():play(tick===limit*2?0:tick);
  $('grRestart').onclick=()=>play(0);
  $('grSave').onclick=()=>{
   const off=Dao.order.filter(k=>!config[k]).map(k=>Dao.models[k].title).join('、');
   const rows=[['种子','回流‰','额外耗散‰','关闭法则','原场拍号','亮区','原团面积','组别','干预步','步','已结合亮格','完整同形份数','是否重现','单独保留格数','原脉冲数','实际在途脉冲数','在途亮格','同形体首格坐标']];
   for(const [key,label] of Object.entries(modes))for(const f of tests[key].frames){
    const more=f.t<limit;
    rows.push([config.seed,config.feed,config.fade,off,beat,choice+1,initial.length,label,signalMode(key)?interrupt:'',f.t,f.sites.length,
     f.copies.length,+(f.copies.length>=2),more?f.kept?.length:'',more?f.sent:'',more?f.edges.length:'',more?0:'',
     f.copies.map(g=>'('+x(g[0])+','+y(g[0])+')').join(' ')])
   }
   downloadCSV('Genesis-Relay-'+config.seed+'-'+beat+'-'+(choice+1)+'.csv',rows)
  };
  sample(24);
  return {pause,dispose}
 }
})();
