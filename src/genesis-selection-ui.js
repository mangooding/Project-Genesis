(function(){
 'use strict';
 const {fit,ink,glow,text,random}=ConflictView.stars;
 const {origins,run,width:W,height:H,beats}=GenesisSelection;
 const $=id=>document.getElementById(id);
 const colors=['#ffb558','#cf9aff','#57f2c1','#70bcff'];
 const label=n=>'第 '+String(n).padStart(2,'0')+' 区';
 const modes={shared:'共享资源',stable:'关随机变异',split:'分区供给',instant:'立即回收'};
 const percent=x=>(100*x).toFixed(1)+'%';
 const sum=a=>a.reduce((x,y)=>x+y,0);
 const frames=96,repeats=16;
 function outline(ring){
  const xs=ring.map(p=>p.x),ys=ring.map(p=>p.y);
  const extent=v=>Math.max(...v)-Math.min(...v);
  const scale=2/Math.max(extent(xs),extent(ys));
  const a=Math.min(...xs)+extent(xs)/2,b=Math.min(...ys)+extent(ys)/2;
  const path=new Path2D();
  for(const s of ring)path.lineTo((s.x-a)*scale,(s.y-b)*scale);
  path.closePath();return path
 }
 function stroke(c,a,b,x,y,color,width=1){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke()
 }
 function landscape(canvas,cohort){
  const paths=cohort.map(s=>outline(s.ring));
  const rand=random(482),dust=Array.from({length:W*H},()=>Array.from({length:18},()=>[rand(),rand()]));
  return (f,mode,selected)=>{
   const size=fit(canvas);if(!size)return;
   const {c,w,h}=size,u=w/W,v=h/H,r=Math.min(u,v);
   c.fillStyle='#040b15';c.fillRect(0,0,w,h);
   const groups=Array.from({length:W*H},()=>[]);
   for(const a of f.agents)groups[a.cell].push(a);
   for(let i=0;i<W*H;i++){
    const x=i%W*u,y=Math.floor(i/W)*v,q=f.land[i],buried=f.sediment[i];
    const cx=x+u/2,cy=y+v/2;
    const amount=Math.min(1,q/85);
    c.fillStyle='rgba(14,111,135,'+(.04+.32*amount)+')';
    c.fillRect(x+.5,y+.5,u-1,v-1);
    if(q)glow(c,cx,cy,r*1.05,q<20?'#236cc51a':q<50?'#149ad23d':'#16c3d654');
    if(buried){
     glow(c,cx,cy,r*1.18,buried>34?'#fa79448a':'#bd62395b');
     const length=Math.min(1,buried/90);
     stroke(c,x+2,y+v-2,x+2+length*(u-4),y+v-2,'#ff955caa',1.6)
    }
    for(let j=0;j<Math.min(18,Math.ceil(q/5));j++){
     const p=dust[i][j];
     ink(c,x+u*p[0],y+v*p[1],j%3 ? .68:1,j%4?'#8bcbed58':'#9df8fb9e')
    }
   }
   for(const [i,list] of groups.entries()){
    if(!list.length)continue;
    const cols=Math.ceil(Math.sqrt(list.length)),rows=Math.ceil(list.length/cols);
    const radius=Math.max(2.1,r*(cols===1 ? .385:.425/cols));
    for(const [j,a] of list.entries()){
     const x=(i%W+(j%cols+.5)/cols)*u,y=(Math.floor(i/W)+(Math.floor(j/cols)+.5)/rows)*v;
     const col=colors[a.family];
     glow(c,x,y,radius*2.4,col+'6c');
     c.save();c.translate(x,y);c.scale(radius,radius);
     const shape=paths[a.family];
     c.lineJoin='round';c.fillStyle='#030b1b';c.fill(shape);
     c.strokeStyle='#020a12';c.lineWidth=4/radius;c.stroke(shape);
     c.fillStyle=col+'4f';c.fill(shape);
     c.strokeStyle=col;c.lineWidth=Math.max(.18,1.7/radius);c.stroke(shape);c.restore();
     if(a.edits)ink(c,x,y,Math.min(2.1,radius*.32),'#ffffff')
    }
   }
   if(mode==='split'){
    c.setLineDash([5,4]);
    stroke(c,w/2,0,w/2,h,'#fff1a4b0',1.5);stroke(c,0,h/2,w,h/2,'#fff1a4b0',1.5);
    c.setLineDash([])
   }
   if(selected!==null){
    c.lineWidth=1.5;c.strokeStyle='#ffe7af';
    c.strokeRect((selected%W)*u+1,Math.floor(selected/W)*v+1,u-2,v-2)
   }
  }
 }
 function graph(canvas,trial,t){
  const size=fit(canvas);if(!size)return;
  const {w,h,c}=size,series=trial.frames;
  const max=Math.max(10,Math.ceil(Math.max(...series.map(f=>Math.max(...f.counts)))/10)*10);
  const X=i=>23+i*(w-36)/frames,Y=n=>h-20-n*(h-32)/max;
  for(const n of [0,max/2,max]){
   stroke(c,23,Y(n),w-12,Y(n),'#40526a69');text(c,n,10,Y(n),10,'#819cb2')
  }
  for(const n of [0,24,48,72,96])text(c,n,X(n),h-7,10,'#9ab1c4');
  c.lineJoin='round';
  for(let k=0;k<4;k++){
   c.strokeStyle=colors[k];c.lineWidth=1.75;c.beginPath();
   for(const f of series)c.lineTo(X(f.t),Y(f.counts[k]));
   c.stroke()
  }
  if(t<frames){c.fillStyle='#04081589';c.fillRect(X(t),0,w-X(t),h-15)}
  stroke(c,X(t),7,X(t),h-16,'#e4f6ffe0');
  series[t].counts.forEach((v,i)=>ink(c,X(t),Y(v),3.1,colors[i]))
 }
 globalThis.installSelectionPanel=function({analysis,config,downloadCSV,icon}){
  const standard=Object.keys(GenesisModel.defaults).every(k=>config[k]===GenesisModel.defaults[k]);
  const cohort=origins(standard?analysis.history[24]:undefined);
  const initial=cohort.map(o=>label(o.region));
  const dot=i=>'<i style="background:'+colors[i]+'"></i>';
  const names=cohort.map((o,i)=>dot(i)+initial[i]);
  rootMarkup();
  function rootMarkup(){
   $('gsPanel').innerHTML=
    '<div id="gsIntro">从种子 37 的第 24 拍取出四种能连续闭合的回路，每种放入 4 个。材料有限，新的回路能否接续，取决于它实际采到了什么。</div>'+
    '<div id="gsMenu"><div id="gsModes">'+Object.entries(modes).map(([k,name])=>'<button data-key="'+k+'">'+name+'</button>').join('')+'</div>'+
     '<button id="gsReset" class="smallbtn">恢复默认</button></div>'+
    '<div id="gsGrid"><div id="gsView">'+
     '<canvas id="gsMap" role="img" tabindex="0" aria-label="资源与回路分布，用方向键查看地块"></canvas>'+
     '<div id="gsKey"><span>蓝点 · 游离材料</span><span>橙色 · 沉积</span><span>白心 · 本次出生有变异</span></div>'+
     '<div id="gsSpot"></div>'+
     '<div id="gsPlayer"><button id="gsPlay" aria-label="播放竞争">'+icon('play')+'</button>'+
     '<button id="gsBack" aria-label="上一轮">'+icon('prev')+'</button>'+
     '<input id="gsTime" type="range" aria-label="演化轮次" min="0" max="96" value="96">'+
     '<button id="gsNext" aria-label="下一轮">'+icon('step')+'</button><b id="gsTick"></b>'+
     '<button class="smallbtn" id="gsReplay">从头回看</button></div></div>'+
     '<div id="gsLab"><table id="gsTable"><thead><tr><th>谱系</th><th>环长</th><th>新生</th><th>解体</th><th>存活</th></tr></thead>'+
      '<tbody>'+cohort.map((o,i)=>'<tr><th>'+names[i]+'</th><td>'+o.ring.length+'</td><td></td><td></td><td style="color:'+colors[i]+'"></td></tr>').join('')+'</tbody></table>'+
     '<canvas id="gsPlot" aria-label="四个谱系的存活数量随时间变化，点击跳转"></canvas>'+
     '<div id="gsReport"></div><div id="gsMutation"></div>'+
     '<div id="gsConfig"><label>世界种子<input id="gsSeed" type="number" value="37" min="1" max="9999"></label>'+
     '<label>每格材料<input id="gsStock" type="number" value="40" min="0" max="96" step="4"></label>'+
     '<label>供能间隔<select id="gsPeriod"><option value="1">1 微拍</option><option value="2" selected>2 微拍</option><option value="3">3 微拍</option><option value="4">4 微拍</option><option value="0">关供能</option></select></label>'+
     '<label>变异率 ‰<input id="gsRate" type="number" value="12" min="0" max="100"></label></div>'+
     '</div></div>'+
    '<div id="gsRepeat"><div id="gsHeading"><b>重复实验 · 16 个世界</b><span id="gsStatus" role="status"></span>'+
     '<button id="gsSave" class="smallbtn">导出数据</button></div>'+
     '<div id="gsMeans"></div><div id="gsVerdict"></div></div>'+
    '<details id="gsMethod"><summary>怎样区分自然选择和随机波动？</summary>'+
    '<p>起始轮廓固定取自上一实验的默认原场，世界种子只改变本次落点、材料迁移、争用顺序和信号误差。四种颜色表示祖先，子代沿用祖先的颜色。颜色和存活数都不参与共享环境中的演化决策。</p>'+
    '<p>每轮有 '+beats+' 个微拍。每节按原回路的转向决定停留时间。取材口每隔 2 个微拍先取本格，再尝试朝向的相邻格。多人争用时顺序随机。能量来自外部，按所选间隔到达。每条回路按自己的节奏读完整圈。</p>'+
    '<p>这次允许两代同时存在。每搭一节消耗一粒材料和一份能量。完整子环在随机相邻格启动。建成后仍有余能，旧环才可再发一束波，余料退回、余能耗散。传波中断、资源不够或无余能时旧环解体。没有按名次淘汰，也没有指定种群总数。</p>'+
    '<p>回声决定取材、蓄能、续波或空接点。发射时每节以所设概率随机改接到另外三种状态之一，转向不变。后代仍靠实际活动产生回声。再传数统计变异接点至少一次无新误差地传给下一代，包括空接点。关随机变异后，没采到资源的端口仍可能失去回声。</p>'+
    '<p>解体产生沉积。每轮每格释放现有沉积的八分之一，向上取整。随后游离材料的五分之一向随机邻格移动，向下取整。立即回收取消沉积等待。分区供给让每个谱系独占一个 8 × 6 的环形区域，总面积与材料相同，落点和边界也随之改变。</p>'+
    '<p>重复实验从当前种子开始连续取 16 个种子。比较第 96 轮的存活份额，每个未全灭的世界权重相同。对照组在同一世界给四种标签完全相同的初始接线，按世界轮换四种原型。对照用于评估随机位置和繁衍波动。</p>'+
    '<p>检验统计量是四个平均份额中最大与最小的差。每个世界保留 16 个创始家族的终点人数，随机重排标签 999 次，计算差值至少同样大的比例，加一校正得到 p。分区时标签与位置绑定，只报告份额。结果支持与否只针对这组规则和参数，不判定某次变异一定有利。</p></details>'
  }
  const root=$('gsPanel'),map=landscape($('gsMap'),cohort);
  const inputs=['gsSeed','gsStock','gsPeriod','gsRate'];
  const cache=new Map();
  let mode='shared',active,trial,t=frames,selected=null,timer,job,results;
  function pause(){
   clearTimeout(timer);timer=0;
   if(!root.isConnected)return;
   $('gsPlay').innerHTML=icon('play');$('gsPlay').setAttribute('aria-label','播放竞争')
  }
  function redraw(){
   if(!trial||root.hidden||!root.isConnected)return;
   map(trial.frames[t],mode,selected);graph($('gsPlot'),trial,t)
  }
  const watch=new ResizeObserver(redraw);
  watch.observe($('gsMap'));watch.observe($('gsPlot'));
  function dispose(){pause();cancelAnimationFrame(job);watch.disconnect()}
  function spot(){
   const f=trial.frames[t],i=selected;
   if(i===null){
    $('gsSpot').textContent='游离 '+f.free+'　沉积 '+f.buried+'　环上 '+f.bound+'　携带 '+f.held+'　·　合计 '+trial.total;
    return
   }
   const list=f.agents.filter(a=>a.cell===i);
   $('gsSpot').textContent='地块 '+(i%W+1)+' × '+(Math.floor(i/W)+1)+'　游离 '+f.land[i]+'　沉积 '+f.sediment[i]+'　'+
    (list.length?list.map(a=>initial[a.family]+' G'+a.g).join('、'):'无回路')
  }
  function display(){
   const f=trial.frames[t],pop=f.agents.length;
   $('gsTick').textContent='第 '+t+' 轮';$('gsTime').value=t;
   $('gsTime').setAttribute('aria-valuetext','第 '+t+' 轮');
   $('gsBack').disabled=t===0;$('gsNext').disabled=t===frames;
   for(const [i,tr] of Array.from($('gsTable').tBodies[0].rows).entries()){
    tr.cells[2].textContent=f.births[i];tr.cells[3].textContent=f.deaths[i];tr.cells[4].textContent=f.counts[i]
   }
   const high=Math.max(...f.counts),who=initial.filter((n,k)=>f.counts[k]===high);
   $('gsReport').textContent=pop?'共 '+pop+' 个回路。'+(who.length===4?'四个谱系数量相同。':who.join('、')+(who.length===1?'占':'各占')+percent(high/pop)+'。'):'四个谱系已全部消失。沉积物仍会回到环境。';
   $('gsMutation').textContent='变异 '+f.mutations+' 处　再传 '+f.passed+' 处　最远 '+Math.max(0,...f.agents.map(a=>a.g))+' 代';
   $('gsMap').setAttribute('aria-label','第 '+t+' 轮，存活 '+pop+' 个回路，游离材料 '+f.free+' 粒，用方向键查看各地块');
   redraw();spot()
  }
  function seek(n){pause();t=Math.min(frames,Math.max(0,n));display()}
  function play(n){
   seek(n);
   $('gsPlay').innerHTML=icon('pause');$('gsPlay').setAttribute('aria-label','暂停竞争');
   function step(){
    if(!root.isConnected||root.hidden||document.hidden||t===frames){pause();return}
    t++;display();
    if(t===frames)pause();else timer=setTimeout(step,155)
   }
   timer=setTimeout(step,250)
  }
  function report(out){
   results=out;
   const {mixed,control}=out,split=mode==='split';
   const avg=(test,i)=>test?.used?percent(test.means[i]):'—';
   $('gsStatus').textContent='种子 '+active.seed+' 至 '+(active.seed+repeats-1)+' · 全灭 '+mixed.extinct+' 组';
   $('gsMeans').innerHTML=names.map((name,i)=>'<div>'+name+'<b style="color:'+colors[i]+'">'+avg(mixed,i)+'</b>'+
    (split?'':'<span>同构 '+avg(control,i)+'</span>')+'</div>').join('');
   const note=split?'分区绑定了谱系和位置，不能用随机重排标签来检验。':
    '标签置换 p = '+(mixed.p??'—')+'，同构对照 p = '+(control.p??'—')+'。'+
    (mixed.p<.05&&control.p!==null&&control.p>=.05?'不同接线的谱系反复出现份额差异，支持自然选择。':'仅凭这组数据还不能排除随机波动。');
   $('gsVerdict').textContent=mixed.used?'第 96 轮平均份额，初始各占 25%。'+note:'所有世界都已全灭，没有可比较的终点份额。';
   $('gsSave').disabled=false
  }
  function repeat(){
   cancelAnimationFrame(job);
   const key=JSON.stringify(active);
   if(cache.has(key)){report(cache.get(key));return}
   results=null;$('gsSave').disabled=true;
   $('gsMeans').replaceChildren();
   $('gsVerdict').textContent=mode==='split'?'各谱系独占等大的区域。':'同时运行同构对照，在每个世界里让四种标签使用同一种回路。';
   const rows=[],neutral=[];
   const pending=()=>$('gsStatus').textContent='正在复验 '+rows.length+' / '+repeats;
   pending();
   let same=false;
   function step(){
    if(!root.isConnected)return;
    const i=rows.length-(same?1:0);
    const options={...active,seed:active.seed+i,record:false};
    if(same)neutral.push(run(Array(4).fill(cohort[i%4]),options).families);
    else rows.push(i?run(cohort,options).families:trial.families);
    same=mode!=='split'&&!same;
    pending();
    if(same||rows.length<repeats){job=requestAnimationFrame(step);return}
    const {compare}=GenesisSelectionStats;
    const out={rows,neutral,mixed:compare(rows),control:neutral.length?compare(neutral):null};
    if(cache.size>=12)cache.delete(cache.keys().next().value);
    cache.set(key,out);report(out)
   }
   job=requestAnimationFrame(step)
  }
  function resetTrial(){
   pause();selected=null;
   for(const b of $('gsModes').children)b.setAttribute('aria-pressed',b.dataset.key===mode);
   const [seed,stock,period,rate]=inputs.map(id=>+$(id).value);
   active={seed,stock,period,mutation:mode==='stable'?0:rate,mode:mode==='stable'?'shared':mode};
   trial=run(cohort,active);
   seek(frames);repeat()
  }
  function select(k){
   const input=$('gsRate');
   if(mode==='stable')input.value=input.dataset.last;
   input.dataset.last=input.value;input.disabled=k==='stable';
   if(k==='stable')input.value=0;
   mode=k;resetTrial()
  }
  for(const id of inputs){
   const input=$(id);
   input.onchange=()=>{
    if(!input.value||!input.validity.valid){
     input.value=({gsSeed:active.seed,gsStock:active.stock,gsPeriod:active.period,gsRate:active.mutation})[id];return
    }
    resetTrial()
   }
  }
  $('gsReset').onclick=()=>{
   mode='shared';inputs.forEach((id,i)=>$(id).value=[37,40,2,12][i]);select('shared')
  };
  $('gsModes').onclick=e=>{const b=e.target.closest('button');if(b)select(b.dataset.key)};
  $('gsPlay').onclick=()=>timer?pause():play(t===frames?0:t);
  $('gsReplay').onclick=()=>play(0);
  $('gsBack').onclick=()=>seek(t-1);$('gsNext').onclick=()=>seek(t+1);
  $('gsTime').oninput=e=>seek(+e.target.value);
  $('gsPlot').onclick=e=>seek(Math.round((e.offsetX-23)/($('gsPlot').clientWidth-36)*frames));
  function inspect(i){
   selected=i;
   map(trial.frames[t],mode,selected);spot()
  }
  $('gsMap').onclick=e=>{
   const canvas=$('gsMap'),i=Math.floor(e.offsetX/canvas.clientWidth*W)+Math.floor(e.offsetY/canvas.clientHeight*H)*W;
   inspect(i===selected||i>=W*H?null:i)
  };
  $('gsMap').onkeydown=e=>{
   const dx={ArrowUp:-W,ArrowDown:W,ArrowLeft:-1,ArrowRight:1};
   if(e.key==='Escape'&&selected!==null){e.preventDefault();inspect(null)}
   if(Object.hasOwn(dx,e.key)){
    e.preventDefault();inspect(selected===null?0:(selected+dx[e.key]+W*H)%(W*H))
   }
  };
  $('gsSave').onclick=()=>{
   if(!results)return;
   const header=['实验','种子','每格材料','供能间隔','变异率‰','轮次',...initial,'在场','游离','携带','环上','沉积','累计随机变异','至少再传一次','累计获能','耗能','蓄能',
    ...initial.map(n=>n+'新生'),...initial.map(n=>n+'解体'),...Array.from({length:16},(_,i)=>'家族'+(i+1))];
   const rows=[header];
   const key=(tag,i)=>[tag,active.seed+i,active.stock,active.period,active.mutation];
   for(const f of trial.frames)rows.push([...key(modes[mode],0),f.t,...f.counts,f.agents.length,f.free,f.held,f.bound,f.buried,f.mutations,f.passed,f.energy,f.spent,f.charge,...f.births,...f.deaths,...Array(16).fill('')]);
   for(const [name,set] of [['重复',results.rows],['同构',results.neutral]]){
    set.forEach((row,i)=>{
     const counts=initial.map((n,k)=>sum(row.slice(k*4,k*4+4)));
     const group=name==='同构'?'同构 · '+initial[i%4]:modes[mode]+' · 重复';
     rows.push([...key(group,i),frames,...counts,sum(counts),...Array(17).fill(''),...row])
    })
   }
   downloadCSV('Genesis-Selection-'+active.seed+'-'+mode+'.csv',rows)
  };
  resetTrial();return {pause,dispose}
 }
})();
