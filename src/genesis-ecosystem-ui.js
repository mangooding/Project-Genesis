(function(){
 'use strict';
 const {width:W,height:H}=GenesisSelection;
 const {run,classify}=GenesisEcosystem;
 const {fit,ink,glow,text,random}=ConflictView.stars;
 const $=id=>document.getElementById(id);
 const colors=['#ffb558','#cf9aff','#57f2c1','#70bcff'];
 const modes={open:'自由交互',dark:'隔绝散射能',rigid:'隔绝取材压力',sealed:'两者都隔绝'};
 const kinds={predation:'捕食',parasitism:'寄生',cooperation:'合作',symbiosis:'互利共生'};
 const summary={predation:'次',parasitism:'对',cooperation:'次',symbiosis:'组'};
 const status=o=>o.broken?'断裂':!o.live?'解体':o.birth?'繁衍':'存活';
 const tag=a=>'#'+a.id;
 const roundLimit=72;
 const keyButton=(k,name)=>'<button data-key="'+k+'">'+name+'</button>';
 const mark=k=>'<i style="background:'+colors[k]+'"></i>';
 function stroke(c,x,y,a,b,col,t=1){
  c.strokeStyle=col;c.lineWidth=t;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
 }
 function arrow(c,x,y,a,b,col,r){
  const q=Math.atan2(b-y,a-x),j=Math.cos(q),k=Math.sin(q);
  stroke(c,x,y,a,b,col,r*.32);
  c.fillStyle=col;c.beginPath();c.moveTo(a,b);
  c.lineTo(a-r*j+.6*r*k,b-r*k-.6*r*j);c.lineTo(a-r*j-.6*r*k,b-r*k+.6*r*j);c.fill()
 }
 function glyph(points){
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  const span=v=>Math.max(...v)-Math.min(...v);
  const z=2/Math.max(span(xs),span(ys));
  const mx=Math.min(...xs)+span(xs)/2,my=Math.min(...ys)+span(ys)/2;
  const p=new Path2D();
  for(const a of points)p.lineTo((a.x-mx)*z,(a.y-my)*z);
  p.closePath();return p
 }
 function paint(canvas,cohort){
  const glyphs=cohort.map(a=>glyph(a.ring)),rand=random(1171);
  const grains=Array.from({length:W*H},()=>Array.from({length:14},()=>[rand(),rand()]));
  return function(f,events,focus,cell){
   const size=fit(canvas);if(!size)return;
   const {w,h,c}=size,u=w/W,v=h/H,r=Math.min(u,v);
   const xy=i=>[(i%W+.5)*u,(Math.floor(i/W)+.5)*v];
   c.fillStyle='#050d1b';c.fillRect(0,0,w,h);
   for(let i=0;i<W*H;i++){
    const [x,y]=xy(i),matter=f.land[i],silt=f.silt[i];
    c.fillStyle='rgba(15,105,143,'+Math.min(.5,.03+matter/190)+')';
    c.fillRect(x-u/2+.5,y-v/2+.5,u-1,v-1);
    if(matter>22)glow(c,x,y,r*1.1,'#04b1dd33');
    if(silt)glow(c,x,y,r*1.24,silt>35?'#fb78488e':'#bc663e58');
    for(const [a,b] of grains[i].slice(0,Math.ceil(matter/5))){
     ink(c,x+(a-.5)*u,y+(b-.5)*v,.8,'#a9e6ffa5')
    }
   }
   c.lineCap='round';
   function link(a,b,color,wide=false){
    const [x,y]=xy(a.cell),[xx,yy]=xy(b.cell);
    const wrapX=Math.abs(xx-x)>w/2,wrapY=Math.abs(yy-y)>h/2;
    const sx=wrapX?Math.sign(x-xx)*w:0,sy=wrapY?Math.sign(y-yy)*h:0;
    const d=wide?3:1.35;
    stroke(c,x,y,xx+sx,yy+sy,color,d);
    if(sx||sy)stroke(c,x-sx,y-sy,xx,yy,color,d)
   }
   for(const {a,b} of events){
    if(a.heat||b.heat)link(a,b,'#f8df7f8a');
    if(a.taken||b.taken)link(a,b,'#fc8a678c')
   }
   if(focus)link(focus.a,focus.b,'#fff5ce',true);
   for(const a of f.agents){
    const [x,y]=xy(a.cell),color=colors[a.family],g=glyphs[a.family];
    glow(c,x,y,r*.83,color+'54');
    c.save();c.translate(x,y);c.scale(r*.353,r*.353);
    c.lineJoin='round';c.fillStyle='#060e18';c.fill(g);c.strokeStyle='#04131a';c.lineWidth=8/r;c.stroke(g);
    c.fillStyle=color+'65';c.fill(g);c.strokeStyle=color;c.lineWidth=4.8/r;c.stroke(g);c.restore()
   }
   if(focus){
    for(const [j,a] of [focus.a,focus.b].entries()){
     const [x,y]=xy(a.cell);
     const color=a.actual.broken?'#ff9173':'#ffe5a0';
     glow(c,x,y,r*1.3,color+'9f');ink(c,x,y,r*.52,color);ink(c,x,y,r*.45,'#0f1931');
     text(c,j?'B':'A',x,y,Math.min(14,r*.72),color,true)
    }
   }
   if(cell!==null){
    const [x,y]=xy(cell);c.strokeStyle='#eefaff';c.lineWidth=1.4;
    c.strokeRect(x-u/2+1,y-v/2+1,u-2,v-2)
   }
  }
 }
 function linkPanel(canvas,e,cohort){
  const size=fit(canvas);if(!size)return;
  const {w,h,c}=size;
  c.fillStyle='#070e1c';c.fillRect(0,0,w,h);
  if(!e){text(c,'本组没有符合条件的记录',w/2,h/2,12,'#97b1c6');return}
  const y=h/2-6,r=Math.min(24,w*.067),margin=Math.max(43,w*.15);
  const {a,b}=e;
  for(const [j,p] of [a,b].entries()){
   const x=j?w-margin:margin,col=colors[p.family];
   glow(c,x,y,r*2,col+'65');
   c.save();c.translate(x,y);c.scale(r,r);
   const path=glyph(cohort[p.family].ring);
   c.fillStyle=col+'3c';c.fill(path);c.strokeStyle=col;c.lineWidth=2/r;c.stroke(path);c.restore();
   text(c,(j?'B ':'A ')+tag(p),x,h-10,11,col,true)
  }
  const flow=(p,from,to,base,col)=>{
   const label=[];
   if(p.heat)label.push(p.heat+' 能量');
   if(p.taken)label.push(p.taken+((p===a?b:a).actual.broken?' 结构粒':' 库存粒'));
   if(label.length){
    arrow(c,from,base,to,base,col,6);
    text(c,label.join(' · '),w/2,base-12,11,col)
   }
  };
  const l=margin+r+8;
  flow(b,l,w-l,h*.36,'#ffdc97');flow(a,w-l,l,h*.78,'#90ecd9')
 }
 globalThis.installEcosystemPanel=function({analysis,config,downloadCSV,icon}){
  const standard=Object.keys(GenesisModel.defaults).every(k=>config[k]===GenesisModel.defaults[k]);
  const cohort=GenesisSelection.origins(standard?analysis.history[24]:undefined);
  const names=cohort.map(o=>String(o.region).padStart(2,'0')+' 区');
  const root=$('gePanel');
  root.innerHTML=
   '<div id="geIntro">四种回路共用一片地表。散出的能量可以帮邻居繁衍，取材落空产生的压力也可能让邻居失去材料。</div>'+
   '<div id="geHead"><div id="geModes">'+Object.entries(modes).map(([k,n])=>keyButton(k,n)).join('')+'</div>'+
    '<button class="smallbtn" id="geReset">恢复默认</button></div>'+
   '<div id="geGrid"><div id="geLeft">'+
    '<div id="geCounts"></div>'+
    '<canvas id="geMap" tabindex="0" role="img" aria-label="回路与环境交换"></canvas>'+
    '<div id="geKey"><span>蓝点 · 游离材料</span><span>橙色 · 沉积</span><span>金线 · 散能</span><span>红线 · 取材</span></div>'+
    '<div id="geSpot"></div>'+
    '<div id="gePlayer"><button id="gePlay" aria-label="播放生态演化">'+icon('play')+'</button><button id="geBack" aria-label="上一轮">'+icon('prev')+'</button>'+
    '<input type="range" id="geTime" min="0" max="72" value="0" aria-label="生态轮次">'+
    '<button id="geNext" aria-label="下一轮">'+icon('step')+'</button><b id="geTick"></b>'+
    '<button class="smallbtn" id="geReplay">从头回看</button></div>'+
    '<div id="geConfig"><label>世界种子<input id="geSeed" type="number" min="1" max="9999" value="37"></label>'+
    '<label>每格材料<input id="geStock" type="number" min="0" max="96" value="40"></label>'+
    '<label>断裂阈值<input id="geLimit" type="number" min="1" max="80" value="10"></label>'+
    '<label>散射比例<select id="geShare"><option value="0.25">1/4</option><option value="0.3333333333333333">1/3</option><option selected value="0.375">3/8</option><option value="0.4">2/5</option><option value="0.4166666666666667">5/12</option></select></label>'+
    '<label>变异率 ‰<input id="geRate" type="number" min="0" max="1000" value="12"></label></div>'+
   '</div><div id="geLab"><div id="geTitle"><b>72 轮关系候选</b><label><input id="geCross" type="checkbox"> 只看跨谱系</label></div>'+
    '<div id="geKinds">'+Object.entries(kinds).map(([k,n])=>keyButton(k,'<span>'+n+'</span><b></b>')).join('')+'</div>'+
    '<div id="geNav"><button id="gePrev" aria-label="上一例">'+icon('prev')+'</button><span id="geIndex"></span>'+
     '<button id="geAfter" aria-label="下一例">'+icon('step')+'</button><button id="geJump" class="smallbtn">定位此轮</button></div>'+
    '<canvas id="geFlow" role="img" aria-label="两者交换的能量和材料"></canvas>'+
    '<div id="geCase"></div><div id="geReason"></div><div id="geBranch">'+
    '<span>从本轮开始重跑</span><button data-side="a">移除 A</button><button data-side="b">移除 B</button></div>'+
    '<div id="geChange" role="status"></div></div></div>'+
   '<div id="geBottom"><div id="geStudy"><span id="geBalance"></span><button class="smallbtn" id="geRepeat">复验 16 个世界</button>'+
    '<button class="smallbtn" id="geSave">导出记录</button></div><div id="geResult" role="status"></div>'+
    '<details id="geMethod"><summary>怎样区分相互作用、竞争和巧合？</summary>'+
    '<p>种子 37 的第 24 拍提供四种原型，每种各 4 个。世界种子决定落点、取材和空位争用顺序、扩散和变异。延续信息回路的取材、蓄能和续波端口。每轮各读一圈，每格至多一环，周边相接。回声可能改变接线，谱系颜色不决定行为。</p>'+
    '<p>每轮沉积释放四分之一，向上取整，游离材料的五分之一向随机邻格迁移，向下取整。回路先取本格，再沿取材口方向取相邻地块。邻格也缺料时，每个未满足的请求增加一点压力。低压可带走库存，高压达到阈值会扯断结构并释放结构材料。散出的能量沿端口方向传到邻格，未吸收的部分耗散。</p>'+
    '<p>接收者要保持完整，材料与能量各至少达到环长四分之一。两者各达到一圈所需且抢到空位，才建成一条新环。余料回到当地沉积，余能耗散。地图显示每轮结算后的存量，A、B 标出事件发生处，包括本轮已解体的回路。点击地块或用方向键查看库存。</p>'+
    '<p>局部断开固定本轮普通取材、空位和其他邻居的输入，只去掉 A 与 B 之间的压力、定向取材和散能，重新计算双方状态。另可点击移除按钮，把指定回路在该轮开始前还原为当地沉积，再让整个世界重新演化到第 72 轮。</p>'+
    '<p>捕食要求一方的压力使另一方从可存活变为断裂，取回的结构材料对当轮繁衍必不可少。寄生要求同一对个体至少两轮出现同向的必要取材，受损方仍存活且本可繁衍。合作要求双方都靠对方的散能才繁衍。互利共生还要求同一对跨谱系个体至少两次合作，此后各自的直接子代之间也合作。归类只发生在演化完成之后。</p>'+
    '<p>统计涵盖整段 72 轮。寄生按个体对计数，互利共生按符合条件的子代组合计数，合作和捕食按事件计数。共生会与合作重叠。只看跨谱系会过滤观察记录，不会改写世界。四个开关组合始终保留普通资源竞争。</p></details></div>';
  const map=paint($('geMap'),cohort);
  const keys=['geSeed','geStock','geLimit','geShare','geRate'];
  const settings=()=>Object.fromEntries(['seed','stock','hardness','radiance','mutation'].map((k,i)=>[k,+$(keys[i]).value]));
  const batch=new Map();
  let mode='open',kind='predation',trial,opts,groups,lists,event,choice=0,t=0,selected=null,timer,job,byTime;
  const cross=p=>p.a.family!==p.b.family;
  const inView=p=>!$('geCross').checked||cross(p);
  function pause(){
   clearTimeout(timer);timer=0;if(!root.isConnected)return;
   $('gePlay').innerHTML=icon('play');$('gePlay').setAttribute('aria-label','播放生态演化')
  }
  function draw(){
   if(!trial||root.hidden||!root.isConnected)return;
   map(trial.frames[t],byTime[t],event?.t===t?event:null,selected);
   linkPanel($('geFlow'),event,cohort)
  }
  const observer=new ResizeObserver(draw);observer.observe($('geMap'));observer.observe($('geFlow'));
  function dispose(){pause();cancelAnimationFrame(job);observer.disconnect()}
  function spot(){
   const f=trial.frames[t],i=selected,a=f.agents.find(p=>p.cell===i);
   $('geSpot').textContent=i===null?'本轮传递 '+f.light+' 份能量　转移库存 '+f.loose+' 粒　取自断环 '+f.shell+' 粒':
    '地块 '+(1+i%W)+' × '+(1+Math.floor(i/W))+'　游离 '+f.land[i]+'　沉积 '+f.silt[i]+'　'+(a?names[a.family]+' '+tag(a)+' · G'+a.g:'无回路')
  }
  function display(){
   const f=trial.frames[t];
   $('geCounts').innerHTML=f.counts.map((n,i)=>'<span>'+mark(i)+names[i]+' <b style="color:'+colors[i]+'">'+n+'</b></span>').join('');
   $('geTime').value=t;$('geTick').textContent='第 '+t+' 轮';
   $('geJump').disabled=!event||event.t===t;
   $('geMap').setAttribute('aria-label','第 '+t+' 轮，存活 '+f.agents.length+' 个，'+(event?.t===t?'已标出 A 与 B。':'')+'用方向键查看地块');
   $('geBack').disabled=!t;$('geNext').disabled=t===roundLimit;
   $('geBalance').textContent='游离 '+f.free+'　环上 '+f.bound+'　沉积 '+f.buried+'　合计 '+trial.total;
   draw();spot()
  }
  function seek(n){pause();t=Math.max(0,Math.min(roundLimit,n));display()}
  function play(n){
   seek(n);
   $('gePlay').innerHTML=icon('pause');$('gePlay').setAttribute('aria-label','暂停生态演化');
   function step(){
    if(!root.isConnected||root.hidden||document.hidden||t===roundLimit){pause();return}
    t++;display();
    if(t===roundLimit)pause();else timer=setTimeout(step,270)
   }
   timer=setTimeout(step,240)
  }
  function detail(item){
   const {a,b}=event;
   $('geCase').innerHTML='<table><thead><tr><th>回路</th><th>需各</th><th>材料</th><th>能量</th><th>实际</th><th>局部断开</th></tr></thead><tbody>'+
    [a,b].map((p,i)=>'<tr><td>'+mark(p.family)+(i?'B ':'A ')+names[p.family]+'</td><td>'+p.n+'</td><td>'+p.actual.mass+'</td><td>'+p.actual.power+'</td><td>'+status(p.actual)+'</td><td>'+status(p.cut)+'</td></tr>').join('')+'</tbody></table>';
   const notes={
    predation:'B 承受的压力是 '+b.actual.pressure+'，断开后降至 '+b.cut.pressure+'，低于断裂阈值 '+opts.hardness+'。少了 B 的 '+a.taken+' 粒结构材料，A 不能繁衍。',
    parasitism:'同一对回路有 '+item.events?.length+' 轮出现这种取材。A 取走 B 的 '+a.taken+' 粒库存才得以繁衍。B 存活，却失去这轮繁衍机会。',
    cooperation:'少了对方散出的能量，A 只剩 '+(a.actual.power-a.heat)+' 份，B 只剩 '+(b.actual.power-b.heat)+' 份，都无法繁衍。一次互惠还不足以证明共生。',
    symbiosis:'亲代在不同轮次相互补足能量，子代也出现双向依赖。这是跨代互利候选。'
   };
   $('geReason').textContent=notes[kind];
   if(item.events){
    const row=document.createElement('div');row.id='geHistory';
    for(const p of item.events){
     const b=document.createElement('button');b.textContent='第 '+p.t+' 轮';b.setAttribute('aria-pressed',event===p);
     b.onclick=()=>choose(choice,p);row.append(b)
    }
    $('geReason').append(row)
   }
   $('geFlow').setAttribute('aria-label','A '+tag(a)+' 获得 '+a.taken+' 粒材料和 '+a.heat+' 份能量，B '+tag(b)+' 获得 '+b.taken+' 粒材料和 '+b.heat+' 份能量')
  }
  function choose(index=0,point){
   const list=lists[kind];
   choice=list.length?(index+list.length)%list.length:0;
   const item=list[choice];
   event=point||item;selected=null;
   for(const b of $('geKinds').children){
    const k=b.dataset.key;b.setAttribute('aria-pressed',k===kind);
    b.querySelector('b').textContent=lists[k].length+' '+summary[k]
   }
   $('gePrev').disabled=$('geAfter').disabled=list.length<2;
   $('geIndex').textContent=event?'第 '+event.t+' 轮　·　'+(choice+1)+' / '+list.length+'　'+(cross(event)?'跨谱系':'同谱系'):'未观察到';
   $('geChange').textContent='';
   $('geBranch').hidden=!event;
   if(event)detail(item);
   else{
    $('geCase').replaceChildren();$('geFlow').setAttribute('aria-label','没有符合条件的记录');
    $('geReason').textContent=kind==='symbiosis'?'还没有找到同一对跨谱系亲代至少两次互惠，双方子代又继续互惠的证据。': '当前条件下，没有符合检验要求的'+kinds[kind]+'记录。'
   }
   seek(event?event.t:roundLimit)
  }
  function filter(){
   lists=Object.fromEntries(Object.keys(kinds).map(k=>[k,groups[k].filter(inView)]));
   choose()
  }
  function branch(side){
   if(!event)return;
   pause();
   const who=event[side],remove={id:who.id,t:event.t};
   const alternate=run(cohort,{...opts,remove});
   const before=trial.frames.at(-1),after=alternate.frames.at(-1);
   const changes=after.counts.map((n,i)=>n-before.counts[i]);
   $('geChange').textContent='第 '+event.t+' 轮移除 '+side.toUpperCase()+'。终点存活 '+before.agents.length+' → '+after.agents.length+
    '，按谱系顺序变化 '+changes.map(d=>(d>0?'+':'')+d).join(' / ')+'。'
  }
  function repeat(){
   const key=JSON.stringify(opts);
   $('geRepeat').disabled=true;
   let i=0;
   const stats=Object.keys(kinds).map(()=>({hits:0,sum:0,cross:0,first:null}));
   function show(list){
    $('geResult').textContent='种子 '+opts.seed+' 至 '+(opts.seed+15)+'，16 个世界中出现候选的世界数　'+
     Object.values(kinds).map((k,j)=>k+' '+list[j].hits).join('　')+'。按全部谱系统计。';
    const links=document.createElement('div');links.id='geExamples';
    for(const [j,k] of Object.keys(kinds).entries()){
     const data=list[j],b=document.createElement('button');
     b.textContent=kinds[k]+'　跨谱系 '+data.cross+' / '+data.sum+' '+summary[k]+(data.first?'　查看第一个 ›':'');
     b.disabled=!data.first;b.dataset.example=k;
     b.onclick=()=>{
      const input=$('geSeed');
      input.max=Math.max(9999,data.first);input.dataset.valid=input.value=data.first;
      kind=k;$('geCross').checked=true;compute();$('geTitle').scrollIntoView({block:'nearest'})
     };
     links.append(b)
    }
    $('geResult').append(links);
    $('geRepeat').disabled=false
   }
   if(batch.has(key)){show(batch.get(key));return}
   function step(){
    if(!root.isConnected)return;
    const g=i?classify(run(cohort,{...opts,seed:opts.seed+i,record:false}).observations):groups;
    for(const [j,items] of Object.values(g).entries()){
     const n=items.filter(cross).length;
     stats[j].hits+=+!!items.length;stats[j].sum+=items.length;stats[j].cross+=n;
     if(n&&!stats[j].first)stats[j].first=opts.seed+i
    }
    i++;$('geResult').textContent='正在复验 '+i+' / 16';
    if(i<16)job=requestAnimationFrame(step);
    else{batch.set(key,stats);show(stats)}
   }
   job=requestAnimationFrame(step)
  }
  function compute(){
   pause();cancelAnimationFrame(job);
   $('geRepeat').disabled=false;$('geResult').textContent='';
   opts={...settings(),mode};
   for(const b of $('geModes').children)b.setAttribute('aria-pressed',b.dataset.key===mode);
   trial=run(cohort,opts);groups=classify(trial.observations);
   byTime=trial.frames.map(()=>[]);
   for(const p of trial.observations)byTime[p.t].push(p);
   if(!groups[kind].some(inView))kind=Object.keys(kinds).find(k=>groups[k].some(inView))||'predation';
   filter()
  }
  function inspect(i){selected=i;spot();draw()}
  for(const id of keys)$(id).onchange=()=>{
   if(!$(id).value||!$(id).validity.valid){$(id).value=$(id).dataset.valid;return}
   $(id).dataset.valid=$(id).value;compute()
  };
  function reset(){
   mode='open';kind='predation';$('geCross').checked=false;
   keys.forEach((id,i)=>$(id).dataset.valid=$(id).value=[37,40,10,0.375,12][i]);
   compute()
  }
  $('geModes').onclick=e=>{const b=e.target.closest('button');if(b){mode=b.dataset.key;compute()}};
  $('geKinds').onclick=e=>{const b=e.target.closest('button');if(b){kind=b.dataset.key;choose()}};
  $('geReset').onclick=reset;$('geCross').onchange=filter;
  $('gePrev').onclick=()=>choose(choice-1);$('geAfter').onclick=()=>choose(choice+1);
  $('geJump').onclick=()=>{if(event)seek(event.t)};
  $('geBranch').onclick=e=>{if(e.target.dataset.side)branch(e.target.dataset.side)};
  $('geTime').oninput=e=>seek(+e.target.value);
  $('geBack').onclick=()=>seek(t-1);$('geNext').onclick=()=>seek(t+1);
  $('gePlay').onclick=()=>timer?pause():play(t===roundLimit?0:t);
  $('geReplay').onclick=()=>play(0);
  $('geMap').onclick=e=>{
   const v=$('geMap'),i=Math.floor(e.offsetX/v.clientWidth*W)+Math.floor(e.offsetY/v.clientHeight*H)*W;
   inspect(i===selected||i>=W*H?null:i)
  };
  $('geMap').onkeydown=e=>{
   const dx={ArrowUp:-W,ArrowDown:W,ArrowLeft:-1,ArrowRight:1};
   if(e.key==='Escape'&&selected!==null){e.preventDefault();inspect(null)}
   if(Object.hasOwn(dx,e.key)){e.preventDefault();inspect(selected===null?0:(selected+dx[e.key]+W*H)%(W*H))}
  };
  $('geRepeat').onclick=repeat;
  $('geSave').onclick=()=>{
   const columns=['回路编号','祖先亮区','直接亲代','材料需求','获得材料','获得能量','其中来自对方的材料','其中来自对方的能量','压力','状态','断开后材料','断开后能量','断开后压力','断开后状态'];
   const data=[['模式','种子','每格材料','断裂阈值','散射比例','变异率‰','轮次','候选','对应轮次',...['甲','乙'].flatMap(s=>columns.map(col=>s+col))]];
   const values=p=>[p.id,names[p.family],p.parent??'',p.n,p.actual.mass,p.actual.power,p.taken,p.heat,p.actual.pressure,status(p.actual),p.cut.mass,p.cut.power,p.cut.pressure,status(p.cut)];
   const match=new Map();
   const key=p=>p.t+'-'+Math.min(p.a.id,p.b.id)+'-'+Math.max(p.a.id,p.b.id);
   for(const [k,list] of Object.entries(groups))for(const item of list){
    for(const p of item.events||[item])match.set(key(p),[kinds[k],(item.events||[item]).map(q=>q.t).join('、')])
   }
   for(const p of trial.observations){
    if(!inView(p))continue;
    data.push([modes[mode],opts.seed,opts.stock,opts.hardness,opts.radiance,opts.mutation,p.t,...(match.get(key(p))||['','']),...values(p.a),...values(p.b)])
   }
   downloadCSV('Genesis-Ecosystem-'+opts.seed+'-'+mode+'.csv',data)
  };
  reset();return {pause,dispose}
 }
})();
