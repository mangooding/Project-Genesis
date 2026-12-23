(function(){
 'use strict';
 const {fit,random}=ConflictView.stars;
 const {run,defaults}=GenesisSense,{study,probe}=GenesisSenseStudy;
 const {width:W,height:H}=GenesisSelection;
 const $=id=>document.getElementById(id);
 const dirs=['东','南','西','北'],tau=Math.PI*2;
 const mint='#71f2d2',amber='#ffc079',dim='#92aac3',ice='#d8f9ff';
 const sum=v=>v.reduce((a,b)=>a+b,0);
 const pc=v=>Math.round(v*100)+'%';
 const signed=v=>(v>0?'+':'')+v;
 const pages={sense:'感知',learn:'学习',future:'预测',self:'意识探针'};
 const desc={
  sense:'保留真实地表，只遮住一个回路读到的孔隙和透光差异。它会改变取材方向吗？',
  learn:'在同一时刻重放取材。清空或打乱这个回路过去的经历，能取到的游离材料会改变吗？',
  future:'回路照旧取材，单独记录端口受痕迹影响后的方向。用这份未执行的请求猜下一轮的材料分布。',
  self:'只遮住一轮，再恢复输入。后来的差异留在个体内部，还是留在它改变过的环境里？'
 };
 const star=random(823),stars=Array.from({length:220},()=>[star(),star(),star()]);
 function dot(c,x,y,r,tint){
  c.fillStyle=tint;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 function label(c,x,y,str,color,size=12,bold=false){
  c.font=(bold?'600 ':'')+size+'px system-ui, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(str,x,y)
 }
 function glow(c,x,y,r,col){
  const glow=c.createRadialGradient(x,y,0,x,y,r);
  glow.addColorStop(0,col);glow.addColorStop(1,'transparent');
  c.fillStyle=glow;c.fillRect(x-r,y-r,r*2,r*2)
 }
 function closeup(c,w,h,r,b,forecast,reveal){
  const x=w/2,y=h/2,R=Math.min(w*.148,h*.181),small=w<400;
  const long=x-(small?39:64),short=y-27;
  const weights=forecast?r.action.map(n=>n/sum(r.action)):r.action;
  const values=forecast&&reveal?r.forecast.next.map(n=>n/sum(r.forecast.next)):b;
  const shown=v=>forecast?pc(v):v;
  for(const [u,v,s] of stars)dot(c,u*w,v*h,s*.9,'#aedaff50');
  glow(c,x,y,R*3.4,'#10576786');
  c.save();c.translate(x,y);
  for(let i=1;i<4;i++){
   c.beginPath();c.ellipse(0,0,(long-16)*i/3,(short-8)*i/3,0,0,tau);
   c.setLineDash([2,5]);c.lineWidth=1;c.strokeStyle='#36707f75';c.stroke()
  }
  c.setLineDash([]);
  for(let d=0;d<4;d++){
   const a=tau*d/4,end=d%2?short:long,L=end-(d%2?23:small?32:47);
   c.save();c.rotate(a);
   // Outer arcs show the accumulated deformation of each individual port.
   c.beginPath();c.arc(0,0,R*1.21,-.67,.67);c.strokeStyle='#1d3c50';c.lineWidth=4;c.stroke();
   c.beginPath();c.arc(0,0,R*1.21,-.67,-.67+1.34*r.memory[d]);c.strokeStyle='#9c9dff';c.stroke();
   const amp=r.pore[d]/(1+r.pore[d]),curves=Math.min(18,r.action[d]);
   c.beginPath();c.moveTo(R,0);c.lineTo(L,0);c.lineWidth=1;c.strokeStyle='#34616d';c.stroke();
   if(curves){
    const spread=R*(.17+.25*amp);
    for(let j=0;j<curves;j++){
     const phase=curves===1?0:2*j/(curves-1)-1;
     c.beginPath();c.moveTo(R*.82,phase*spread);
     c.bezierCurveTo(R+(L-R)*.25,phase*spread*1.7,R+(L-R)*.65,-phase*spread*.66,L,0);
     c.strokeStyle=j%2?'#52e6c796':'#84eff980';c.lineWidth=.9;c.stroke()
    }
    glow(c,L,0,12,'#57f2da8c');dot(c,L,0,2.5,mint)
   }
   c.restore();
   const dx=Math.cos(a)*end,dy=Math.sin(a)*end;
   const wide=d%2||!small,delta=wide?22:forecast?19:14;
   label(c,dx,dy-(wide?10:12),dirs[d],dim,11);
   label(c,dx-delta,dy+7,shown(weights[d]),mint,small?(forecast?10:12):14,true);
   label(c,dx,dy+6,'/',dim,10);
   label(c,dx+delta,dy+7,forecast&&!reveal?'?':shown(values[d]),amber,small?(forecast?10:12):14,true)
  }
  dot(c,0,0,R,'#091e2e');glow(c,0,0,R*1.55,'#18605e66');
  for(let k=0;k<4;k++){
   c.beginPath();
   for(let i=0;i<=128;i++){
    const a=tau*i/128,radius=R*(.9+.06*Math.cos(4*a+k*1.5)+.045*Math.sin(9*a+k*.72+r.id));
    c.lineTo(Math.cos(a)*radius,Math.sin(a)*radius)
   }
   c.closePath();c.lineWidth=1.3;c.strokeStyle=k%2?'#7bdff3bb':'#61f4bb94';c.stroke()
  }
  for(let i=0;i<32;i++){const a=tau*i/32;dot(c,R*1.053*Math.cos(a),R*1.053*Math.sin(a),i%4?1:2,i%4?'#519896':ice)}
  label(c,0,-6,'#'+r.id,ice,Math.min(17,R*.3),true);label(c,0,12,sum(r.action)+' 束',mint,11);c.restore()
 }
 function terrain(c,w,h,frame,visible,r){
  const u=w/W,v=h/H;
  for(let i=0;i<W*H;i++){
   const x=i%W*u,y=Math.floor(i/W)*v;
   c.fillStyle='rgba(30, 141, 143,'+(.08+.65*frame.pore[i]/(1+frame.pore[i]))+')';c.fillRect(x+.5,y+.5,u-1,v-1)
  }
  for(const a of frame.agents){
   const x=(a.cell%W+.5)*u,y=(Math.floor(a.cell/W)+.5)*v;
   dot(c,x,y,Math.min(u,v)*.14,'#4b617c')
  }
  for(const q of visible){
   const i=q.cell,x=(i%W+.5)*u,y=(Math.floor(i/W)+.5)*v;
   const sel=r.id===q.id;
   if(sel){c.strokeStyle=amber;c.lineWidth=2;c.strokeRect(x-u/2+1,y-v/2+1,u-2,v-2)}
   dot(c,x,y,Math.min(u,v)*.24,sel?amber:mint);dot(c,x,y,Math.min(u,v)*.12,'#10283c')
  }
 }
 const text=s=>'<p>'+s+'</p>';
 const table=(heading,rows)=>'<table><thead><tr>'+heading.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(row=>'<tr>'+row.map(n=>'<td>'+n+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const numbers=(a,b,c)=>'<div class="giStats">'+[a,b,c].map(([n,s])=>'<div><strong>'+n+'</strong>'+s+'</div>').join('')+'</div>';
 const flag=s=>'<h3>'+s+'</h3>';
 const btn=(id,label)=>'<button id="'+id+'">'+label+'</button>';
 const key=(s,t)=>'<span style="color:'+t+'">● '+s+'</span>';
 const keys=(a,b)=>key(a,mint)+key(b,amber)+key('端口残留','#aeaeff');
 globalThis.installSensePanel=function({analysis,config,downloadCSV,icon}){
  const root=$('giPanel');
  const standard=Object.keys(GenesisModel.defaults).every(k=>config[k]===GenesisModel.defaults[k]);
  const cohort=GenesisSelection.origins(standard?analysis.history[24]:undefined);
  const names=cohort.map(a=>String(a.region).padStart(2,'0')+' 区');
  root.innerHTML=
   '<div id="giNav"><div id="giPages">'+Object.entries(pages).map(([k,v])=>'<button data-page="'+k+'">'+v+'</button>').join('')+'</div>'+
   '<span id="giMode"></span></div><div id="giIntro"></div>'+
   '<div id="giGrid"><div id="giLeft"><div id="giHead"><b id="giFocus"></b><button id="giMap"></button></div>'+
   '<canvas id="giView" role="img"></canvas><div id="giKey"></div>'+
   '<div id="giPlayer"><button id="giPlay"></button><button id="giPrev" aria-label="上次接触">'+icon('prev')+'</button>'+
   '<input aria-label="回放该个体的接触记录" id="giTime" type="range" min="0" value="0">'+
   '<button id="giNext" aria-label="下次接触">'+icon('step')+'</button><span id="giCount"></span></div>'+
   '<div id="giCases"><button id="giBack">上一例</button><span id="giCase"></span><button id="giMore">下一例</button></div>'+
   '</div><div id="giRight"></div></div>'+
   '<div id="giBase"><div id="giConfig">'+
    '<label>种子<input id="giSeed" type="number" min="1" max="9999"></label>'+
    '<label>每格材料<input id="giStock" type="number" min="0" max="96"></label>'+
    '<label>遮光强度<input id="giHaze" type="number" min="0" max="8" step=".5"></label>'+
    '<label>每轮保留<select id="giMemory"><option value="0">0%</option><option value="0.25">25%</option><option value="0.5">50%</option><option value="0.75">75%</option><option value="0.95">95%</option></select></label>'+
   '</div>'+btn('giReset','恢复默认')+btn('giSave','导出 CSV')+'</div>'+
   '<details id="giMethod"><summary>回路能读到什么？怎样排除假象？</summary>'+
   text('沿用环境记忆的四种回路和材料守恒。每次先取本格，剩余请求仍沿原有取材方向发出。各方向原有束数乘以孔隙、透光和自身残留带来的传导系数，再按比例分配整数束。没有开放的方向始终关闭。回路不知道邻格库存，不接收得分或未来输入。')+
   text('每个端口被材料流过后，残留从 m 变成 m + (1 − m) × 流量 / (4 + 流量)，每轮再乘保留率。流量包含游离和从其他回路转移的材料。新个体从零开始，未取材的轮次照常衰减。传导与残留是本次新增的物理假设。')+
   text('默认优先展示转向且比清空、打乱都多取到材料的存活样本。汇总包含持平和失利。单条遗迹只扣除早于本个体出生、且能改变本次方向的最早一笔孔隙读数，不抹去历史。导出中的四向数据依次为东、南、西、北。')+
   text('感知对照把相邻四格的孔隙读数归零，透光读数设为全透，实际材料和天气不变。学习对照只清空当前个体残留，或打乱它从首次接触至上一轮的流量顺序再重算残留。每次只重放这一步，以此刻能取到的邻格游离材料计分，排除后续争夺。')+
   text('检验只用第 61 至 120 轮、此前已对外取材至少 4 次且本轮至少有两个开放方向的记录。预测时另跑同种子的原生态，记录试探但不执行，取材沿原方向。比较四向请求占比与下一轮采集前四邻材料占比，误差为四个方向差值的平方和再取平均。排除末轮及两轮中有一轮四邻总供给为零的记录。')+
   text('意识探针只在所选时刻遮住一个个体的感知，完整重跑世界。同时另做固定输入回放，从下一轮起给两个端口状态相同的原场请求、环境读数和实际流量，只追踪双方都还活着的个体。残留可以由四个独立的物理变量解释，无法用来判定主观体验。')+'</details>';
  const fields={seed:'giSeed',stock:'giStock',haze:'giHaze',retention:'giMemory'};
  const view=$('giView'),right=$('giRight');
  let main,passive,source,page='sense',mapped=false,reveal=false,scrambled=false;
  let options,row,track,pool,visible,index=0,caseNo=0,timer=0,perturb=null,legacy=null,single=false;
  const pause=()=>{
   clearTimeout(timer);timer=0;
   if(!root.isConnected)return;
   $('giPlay').innerHTML=icon('play');$('giPlay').setAttribute('aria-label','播放个人经历')
  };
  const dispose=()=>{pause();observer.disconnect()};
  function draw(){
   if(!root.isConnected||root.hidden)return;
   const size=fit(view);if(!size)return;
   const {c,w,h}=size;
   if(!row){label(c,w/2,h/2,'当前条件下没有可比较的接触',dim);return}
   if(mapped)terrain(c,w,h,source.trial.frames[row.t-1],visible,row);
   else closeup(c,w,h,row,page==='learn'?(scrambled?row.shuffle:row.reset):single?legacy.masked:row.blind,page==='future',reveal)
  }
  const observer=new ResizeObserver(draw);observer.observe(view);
  function sense(r,s){
   const count=s.seen?pc(s.changed/s.seen):'—';
   const alt=single?legacy.masked:r.blind;
   return flag('遮住地表读数，方向变了吗？')+
    numbers([s.seen,'多向接触'],[s.changed,'出现转向'],[count,'响应比例'])+
    table(['端口','孔隙','透光','残留','原场','遮住'],dirs.map((name,d)=>[name,r.pore[d].toFixed(2),pc(r.light[d]),pc(r.memory[d]),r.action[d],alt[d]]))+
    (legacy?'<div class="giTools">'+btn('giTrace',single?'改回遮住全部读数':'只遮住 #'+legacy.writer+' 的遗迹')+'</div>':'')+
    (single?text('#'+legacy.writer+' 第 '+legacy.at+' 轮消失，#'+r.id+' 第 '+legacy.birth+' 轮才出生。只从'+dirs[legacy.d]+'侧读数中扣去前者留下的 '+legacy.part.toFixed(3)+' 单位孔隙，可取游离材料从 '+r.got.action+' 粒变为 '+legacy.got+' 粒。'):
     text('同一回路、同一库存。遮住全部地表读数后，'+(r.n?r.n+' 束取材请求改变了方向。':'这次取材方向没有改变。')+
     '可取游离材料从 '+r.got.action+' 粒变为 '+r.got.blind+' 粒。'))+
    text('顶部统计覆盖全部 120 轮，按遮住全部读数计算。')
  }
  function learn(r,s){
   const l=s.learn,k=scrambled?'shuffle':'reset',g=l.action-l[k];
   const compare=[['action','保留经历'],['reset','清空残留'],['shuffle','打乱经历']];
   return flag('过去的经历有帮助吗？')+
    (l.n?numbers([l.n,'检验次数'],[signed(l.action-l.reset),'比清空多取 · 粒'],[signed(l.action-l.shuffle),'比打乱多取 · 粒']):text('没有满足检验条件的记录。'))+
    table(['对照','这次取得','检验合计'],compare.map(([key,label])=>[label,r.got[key]+' 粒',l.n?l[key]+' 粒':'—']))+
    '<div class="giTools"><button data-pick="reset" aria-pressed="'+!scrambled+'">清空残留</button><button data-pick="shuffle" aria-pressed="'+scrambled+'">打乱经历</button>'+
    (s.losses?btn('giLoss','看失利样本'):'')+'</div>'+
    text((r.test?'本次计入检验。':'本次只回放，未计入检验。')+'与清空相比，'+s.wins+' 次多取，'+s.losses+' 次少取，其余持平。')+
    (l.n?text(l.action>l.reset&&l.action>l.shuffle?'本世界出现了经验带来的短期收益。流过端口的材料会改变传导，这已足以解释这种适应。':
     g===0?'当前对照下没有净收益。':'本世界没有同时胜过两种对照，经验可能也会误导取材。'):'')
  }
  function future(r,s){
   const f=s.forecast,p=r.forecast;
   const ratings=[['action','按取材方向'],['reset','清空残留'],['shuffle','打乱经历'],['raw','原始方向'],['hold','沿用本轮分布']];
   const best=ratings.slice(1).every(([k])=>f.action<f[k]);
   return flag('第 '+r.t+' 轮 → 第 '+(r.t+1)+' 轮')+
    text('青色是本轮试探方向占比。下一轮的四邻供给会落在哪里？')+
    '<div class="giTools">'+btn('giReveal',reveal?'隐藏答案':'揭晓下一轮')+'</div>'+
    (reveal?table(['分布误差 ↓','本次','全部 '+f.n+' 次'],ratings.map(([k,name])=>[name,p.scores[k].toFixed(3),f[k].toFixed(3)]))+
     text(best?'本次世界的试探误差低于全部对照，仍需换世界复验。':'试探没有胜过全部对照，未获得可靠的提前预测证据。'):
     text('试探方向只在记录中出现。四邻库存没有传给回路。'))+
    text('误差越小越好。沿用本轮分布是给观察者的强对照，它能直接读取真实库存。')
  }
  function self(r){
   let out=flag('一次干预之后，还剩下什么？');
   if(!r.n)return out+text('本轮遮住地表读数后取材方向不变。换一个有响应的样本再试。');
   if(!perturb)return out+text('只在第 '+r.t+' 轮切断 #'+r.id+' 的地表读数，下一轮立即接回。')+
    '<div class="giTools">'+btn('giCut','遮住一轮并重跑')+'</div>'+
    text('第一组完整重跑两个世界，比较地表材料。第二组固定后续输入，检查这个个体自身能否留下行为差异。')+
    text('即使出现持续响应，也无法从中判定主观体验。');
   const a=perturb.steps,last=a.at(-1),matched=a.slice(1).filter(x=>x.echo!==null),echo=matched.filter(x=>x.echo);
   const sample=a.filter((x,i)=>i<3||i===6||i===a.length-1||x.echo>0).slice(0,6);
   return out+numbers([r.n,'当轮转向 · 束'],[matched.length?echo.length:'—','后续响应 · 次'],[last.altered,'末次差异 · 格'])+
    table(['轮次','材料不同','固定输入时转向'],sample.map(x=>[x.t,x.altered+' 格',x.echo===null?'—':x.echo+' 束']))+
    text('至第 '+last.t+' 轮。左列比较两个世界的游离与沉积材料。右列只换最初那次经历，之后输入完全相同。横线表示没有可比接触。')+
    text((!matched.length?'缺少后续可比接触。':echo.length?'个体的残留影响了后续行为。':'未发现个体在后续接触中继续转向。')+'四个端口各自的物理残留就能解释读数，无法判定主观意识。')
  }
  function paint(){
   const s=source.report,r=row;
   $('giMap').textContent=mapped?'四向近景':'环境全景';
   $('giPlayer').hidden=$('giCases').hidden=!r;
   $('giMap').disabled=!r;
   if(!r){
    $('giFocus').textContent='观测结束';$('giKey').textContent='';
    right.innerHTML=flag('样本不足')+text(page==='future'?'没有满足预测检验条件的记录。':'当前环境中没有可比较的外部取材。')+
     text('第 120 轮剩余 '+source.trial.frames.at(-1).agents.length+' 个回路。试着调整每格材料或遮光强度。');
    draw();return
   }
   visible=source.report.rows.filter(q=>q.t===r.t&&(page!=='future'||q.forecast));
   $('giHead').firstElementChild.textContent='#'+r.id+' · '+names[r.family]+' · 第 '+r.t+' 轮';
   $('giKey').innerHTML=mapped?key('可选回路',mint)+key('当前回路',amber)+'<span>底色越亮，孔隙越多</span>':
    keys(page==='future'?'试探占比':'取材束数',page==='future'?'下轮分布':page==='learn'?(scrambled?'打乱经历':'清空残留'):single?'遮住 #'+legacy.writer:'遮住痕迹');
   view.setAttribute('aria-label',mapped?'选择同轮回路':'东南西北取材束数分别为 '+r.action.join('、'));
   view.classList.toggle('map',mapped);
   $('giCount').textContent=(index+1)+' / '+track.length+' 次';
   $('giTime').max=track.length-1;$('giTime').value=index;
   for(const id of ['giTime','giPlay','giNext','giPrev'])$(id).disabled=track.length===1;
   $('giCase').textContent=caseNo<0?'个人经历回放':(page==='future'?'预测记录':page==='learn'?(s.learn.n?'检验记录':'接触记录'):s.changed?'转向记录':'接触记录')+' · '+(caseNo+1)+' / '+pool.length;
   $('giMore').disabled=$('giBack').disabled=pool.length<=1;
   right.innerHTML=({sense,learn,future,self})[page](r,s);draw()
  }
  function select(r){
   pause();perturb=null;reveal=false;row=r;single=false;
   legacy=r&&page==='sense'?GenesisSenseStudy.legacy(main.trial,r):null;
   if(r){
    track=source.report.rows.filter(v=>v.id===r.id&&(page!=='future'||v.forecast));
    index=track.indexOf(r);caseNo=pool.indexOf(r)
   }
   paint()
  }
  function choose(k,keep){
   pause();page=k;mapped=false;scrambled=false;
   for(const b of $('giPages').children)b.setAttribute('aria-pressed',b.dataset.page===page);
   $('giIntro').textContent=desc[page];
   $('giMode').textContent=k==='future'?'旁观世界 · 试探不执行':'互动世界 · 120 轮';
   if(k==='future'&&!passive)passive=world(false);
   source=k==='future'?passive:main;
   const rows=source.report.rows;
   pool=rows.filter(r=>k==='future'?r.forecast:k==='learn'?r.test:r.n);
   if(!pool.length&&k!=='future')pool=rows;
   // Start on a demonstrative contact if one exists. Never filter the
   // numerical report by success, failure or the selected contact.
   const example=k==='future'?null:pool.find(r=>r.test&&r.n&&r.m&&r.live&&r.gain>0&&r.got.action>r.got.shuffle);
   select(keep&&pool.includes(row)?row:example||pool[0])
  }
  function world(apply){
   const trial=run(cohort,{...options,apply});
   return {trial,report:study(trial)}
  }
  function compute(opts){
   options=opts;pause();main=null;passive=null;
   for(const [k,id] of Object.entries(fields))$(id).value=opts[k];
   main=world(true);choose(page,false)
  }
  function step(i){
   index=(i+track.length)%track.length;row=track[index];
   caseNo=pool.indexOf(row);reveal=false;perturb=null;single=false;
   legacy=page==='sense'?GenesisSenseStudy.legacy(main.trial,row):null;paint()
  }
  function play(){
   step(index+1);
   if(index+1===track.length)return pause();
   $('giPlay').innerHTML=icon('pause');$('giPlay').setAttribute('aria-label','暂停回放');
   timer=setTimeout(play,750)
  }
  $('giPages').onclick=e=>{
   const b=e.target.closest('[data-page]');if(b)choose(b.dataset.page,true)
  };
  right.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   pause();
   if(b.id==='giLoss')return select(pool.find(r=>r.gain<0));
   if(b.id==='giCut')perturb=probe(cohort,main.trial,row);
   if(b.id==='giTrace')single=!single;
   if(b.id==='giReveal')reveal=!reveal;
   if(b.dataset.pick)scrambled=b.dataset.pick==='shuffle';
   mapped=false;paint()
  };
  view.onclick=e=>{
   if(!mapped||!row)return;
   const rect=view.getBoundingClientRect();
   const cell=Math.floor((e.clientX-rect.left)*W/rect.width)+W*Math.floor((e.clientY-rect.top)*H/rect.height);
   const next=visible.find(r=>r.cell===cell);
   if(next){mapped=false;select(next)}
  };
  $('giMap').onclick=()=>{pause();mapped=!mapped;paint()};
  $('giTime').oninput=e=>{pause();step(+e.target.value)};
  $('giPlay').onclick=()=>timer?pause():play();
  $('giNext').onclick=()=>{pause();step(index+1)};
  $('giPrev').onclick=()=>{pause();step(index-1)};
  $('giBack').onclick=()=>select(pool[caseNo<0?pool.length-1:(caseNo+pool.length-1)%pool.length]);
  $('giMore').onclick=()=>select(pool[(caseNo+1)%pool.length]);
  $('giReset').onclick=()=>compute(defaults);
  for(const [k,id] of Object.entries(fields))$(id).onchange=e=>{
   const b=e.target;
   if(!b.value||!b.validity.valid){b.value=options[k];return}
   compute({...options,[k]:+b.value})
  };
  $('giSave').onclick=()=>{
   const list=[['种子','每格材料','遮光强度','保留率','世界','轮次','回路','原型','地块编号','计入检验','原方向','孔隙','透光','残留','试探方向','遮住','清空','打乱','可取游离','实际流入','试探所得','遮住所得','清空所得','打乱所得','本轮供给','下一轮供给','试探误差','沿用误差','干预后材料差异格','固定输入转向束数']];
   const {seed,stock,haze,retention}=options;
   const tuple=a=>a?.join(' / ');
   for(const r of source.report.rows){
    const f=r.forecast,p=perturb&&perturb.id===r.id?perturb.steps.find(x=>x.t===r.t):null;
    list.push([seed,stock,haze,retention,source===main?'互动':'旁观',r.t,r.id,names[r.family],r.cell,+(source===main?r.test:!!f),
     ...[r.raw,r.pore,r.light,r.memory,r.action,r.blind,r.reset,r.shuffle,r.available,r.flow].map(tuple),
     r.got.action,r.got.blind,r.got.reset,r.got.shuffle,tuple(f?.now),tuple(f?.next),f?.scores.action,f?.scores.hold,p?.altered,p?.echo])
   }
   downloadCSV('Genesis-Sense-'+seed+'-'+page+'.csv',list)
  };
  compute(defaults);
  return {pause,dispose}
 }
})();
