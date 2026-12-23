(function(){
 'use strict';
 const {fit,random}=ConflictView.stars;
 const {age,collect,controls,survey,wake,defaults}=GenesisInner;
 const $=id=>document.getElementById(id);
 const sum=a=>a.reduce((x,y)=>x+y,0),share=a=>a.map(v=>v/(sum(a)||1));
 const pc=x=>(100*x).toFixed(1)+'%',fmt=x=>x==null?'—':x.toFixed(3);
 const names=['东','南','西','北'],inks=['#72e8d5','#ffb872','#bd9dff','#77b6ff'];
 const tau=Math.PI*2,rand=random(863);
 const dust=Array.from({length:300},()=>[rand(),rand(),rand()]);
 const pages={dream:'梦境与想象',past:'重现过去',future:'推演未来',self:'醒来与自我'};
 function disk(c,x,y,r,col){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 function glow(c,x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function txt(c,x,y,s,px,color='#afc4dc',bold=false){
  c.font=(bold?'600 ':'')+px+'px system-ui, sans-serif';
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y)
 }
 function scope(frame,ring,title,detail){
  const z=fit($('gnWave'));if(!z)return;
  const {c,w,h}=z;
  const R=Math.min(w*.31,h*.316),n=ring.length;
  for(const [u,v,k] of dust)disk(c,u*w,v*h,.16+k*.8,'#aac9f257');
  c.save();c.translate(w/2,h/2);
  glow(c,-.65*R,.34*R,1.66*R,'#1767706b');
  glow(c,.7*R,-.4*R,1.55*R,'#61338461');
  for(let j=0;j<4;j++){
   c.beginPath();c.ellipse(0,0,R*(1.25+.28*j),R*(1.21-.12*j),.13*(j-1.5),0,tau);
   c.setLineDash([2,6]);c.strokeStyle='#4e699b60';c.stroke()
  }
  c.setLineDash([]);
  const sx=v=>R*Math.cos(v),sy=v=>R*Math.sin(v);
  const point=(i,r)=>[r*sx(tau*i/n-Math.PI/2),r*sy(tau*i/n-Math.PI/2)];
  const base=Math.max(frame.total,1e-15);
  // Every dot is a real segment. Smooth only between successive positions.
  c.globalCompositeOperation='lighter';
  for(let i=0;i<n;i++){
   const k=Math.sqrt(frame.cells[i]/base),col=inks[ring[i].dir],r=.99+.32*k;
   const [x,y]=point(i,r);
   glow(c,x,y,R*(.11+.55*k),col+'9f');
   const [a,b]=point(i,r+.04+.4*k);
   c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=1.3;c.strokeStyle=col+'ab';c.stroke();
   disk(c,x,y,1+5*k,col);disk(c,a,b,.7+1.9*k,col)
  }
  for(const [key,col,dir] of [['a','#5ae2da',1],['b','#a787ff',-1]]){
   for(let k=0;k<5;k++){
    c.beginPath();
    for(let m=0;m<=n*10;m++){
     const j=m/10,i=Math.floor(j)%n,q=(1-Math.cos(Math.PI*(j%1)))/2;
     const v=(frame[key][i]*(1-q)+frame[key][(i+1)%n]*q)/Math.sqrt(base);
     const [x,y]=point(j,.87+dir*(.06+k*.017)+(.54+.09*k)*v);
     c.lineTo(x,y)
    }
    c.strokeStyle=col+(k?'51':'c8');c.lineWidth=k?.85:1.6;c.stroke()
   }
  }
  c.globalCompositeOperation='source-over';
  disk(c,0,0,R*.59,'#071626eb');
  txt(c,0,-7,title,Math.min(17,R*.19),'#e4fcff',true);
  txt(c,0,14,detail,11,'#8bdacb');c.restore()
 }
 function tape(all,at){
  const z=fit($('gnTape'));if(!z)return;
  const {c,w,h}=z,u=w/all.length;
  all.forEach((f,i)=>{
   const h0=(h-17)/f.cells.length;
   f.cells.forEach((v,j)=>{
    const k=Math.min(1,Math.sqrt(v/(f.total||1)*f.cells.length)*.6);
    c.fillStyle=i<age?'rgba(255,182,107,'+k+')':'rgba(90,211,213,'+k+')';
    c.fillRect(i*u,j*h0,u+.14,h0+.15)
   })
  });
  c.fillStyle='#e5c6a4';c.fillRect(u*age-1,0,1,h-16);
  c.strokeStyle='#f4fcff';c.lineWidth=1.4;c.strokeRect(at*u+.6,.7,Math.max(1,u-1),h-18);
  txt(c,Math.max(18,age*u/2),h-6,'输入',10,'#ffc07d');
  txt(c,(age*u+w)/2,h-6,'断流 · 无新输入',10,'#8adddd')
 }
 const note=s=>'<p>'+s+'</p>';
 const btn=(id,s)=>'<button id="'+id+'">'+s+'</button>';
 const tag=d=>'<b style="color:'+inks[d]+'">'+names[d]+'</b>';
 const title=s=>'<h3>'+s+'</h3>';
 const stats=(...items)=>'<div class="gnStats">'+items.map(([v,s])=>'<div><strong>'+v+'</strong>'+s+'</div>').join('')+'</div>';
 const table=(head,items)=>'<table><thead><tr>'+head.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+
  items.map(a=>'<tr>'+a.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const tools=s=>'<div class="gnTools">'+s+'</div>';
 function bands(a,b,first,k){
  const stack=v=>'<span>'+share(v).map((n,d)=>'<i style="height:'+pc(n)+';background:'+inks[d]+'"></i>').join('')+'</span>';
  return '<div class="gnBands">'+a.map((v,i)=>'<button data-at="'+(first+i)+'" aria-pressed="'+(k===first+i)+'">'+stack(v)+
   (b?stack(b[i]):'<em>?</em>')+'<small>'+(first+i+1)+'</small></button>').join('')+'</div>'
 }
 globalThis.installInnerPanel=function({analysis,config,downloadCSV,icon}){
  const standard=Object.keys(GenesisModel.defaults).every(k=>config[k]===GenesisModel.defaults[k]);
  const cohort=GenesisSelection.origins(standard?analysis.history[24]:undefined),root=$('gnPanel');
  root.innerHTML=
   '<div id="gnHead"><div id="gnPages">'+Object.entries(pages).map(([k,s])=>'<button data-page="'+k+'">'+s+'</button>').join('')+'</div>'+
   '<div id="gnSelect"><button id="gnBack" aria-label="上一回路">'+icon('prev')+'</button><select id="gnWho" aria-label="观察回路"></select><button id="gnMore" aria-label="下一回路">'+icon('step')+'</button></div></div>'+
   '<div id="gnIntro">取材激起两列反向传播的波。第 12 轮经历结束后，单独取出环内状态，切断所有输入，让波再走两圈。</div>'+
   '<div id="gnGrid"><div id="gnLeft"><div id="gnFocus"></div>'+
    '<canvas id="gnWave" role="img" aria-label="实际环段上的双向波与振幅"></canvas>'+
    '<div id="gnLegend">'+names.map((s,d)=>'<span style="color:'+inks[d]+'">● '+s+'</span>').join('')+'<span>环段朝向</span></div>'+
    '<canvas id="gnTape" role="img" aria-label="逐拍环段强度，点击跳转"></canvas>'+
    '<div id="gnPlayer"><button id="gnPlay"></button><button id="gnPrev" aria-label="上一拍">'+icon('prev')+'</button>'+
    '<input id="gnTime" type="range" min="0" value="0" aria-label="回放经历与断流">'+
    '<button id="gnNext" aria-label="下一拍">'+icon('step')+'</button>'+btn('gnFrom','从头回放')+'</div>'+
   '</div><div id="gnRight"></div></div>'+
   '<div id="gnBase"><div id="gnConfig">'+
    '<label>种子<input type="number" min="1" max="9999" id="gnSeed"></label>'+
    '<label>每格材料<input type="number" min="0" max="96" id="gnStock"></label>'+
    '<label>遮光强度<input type="number" min="0" max="8" step=".5" id="gnHaze"></label>'+
    '<label>振幅保留<select id="gnDecay"><option value="0.9">90%</option><option value="0.98">98%</option><option value="1">100%</option></select></label>'+
    '<label>非线性<select id="gnTwist"><option value="0">关闭</option><option value="0.3">弱</option><option value="0.65">中</option><option value="1.2">强</option></select></label>'+
   '</div>'+btn('gnReset','恢复默认')+btn('gnSave','导出本例')+'</div>'+
   '<details id="gnMethod"><summary>断流后发生了什么？这些检验能说明什么？</summary>'+
   note('沿用「感知与学习」的真实接触。每个个体只在出生后第 12 轮末取样一次，要求仍存活且最近 6 轮都有外部流入。样本优先展示重现候选中离过去最远的一例，统计包括所有符合条件的个体。')+
   note('新增物理假设是环段可以振动。四向材料流经过对应取材端口，激发两列反向波。每拍在各环段作局部旋转，再衰减、传给相邻环段。无输入时总强度每拍乘以振幅保留率的平方。断流阶段只计算取出的内部状态，原世界照常推进，不代表个体可以脱离资源存活。')+
   note('圆点沿真实环段顺序排列，青紫线是双向振幅。下方横轴为时间，纵轴为环段。亮度和波形在每拍内归一，中心标出相对断流前的总强度。把朝同一方向的环段强度相加，取四向占比与真实材料流入占比比较。两种量的对应是观察假设。')+
   note('重现检验对最近 6 轮的全部 720 种顺序各自搜索误差最小的连续 6 拍。误差为四向占比差的平方和，再对各拍取平均。不劣于真实顺序的排列至多 5%，且优于重复末轮才标为候选。多次查找可能偶合。预测只允许前 4 拍，对照是末轮及过去全部非静默轮的平均占比。缺少后续 4 轮流入就不计分。')+
   note('新颖度取当前占比与各次非静默流入占比之间最小的总变差距离，即四向绝对差之和的一半。把奇偶两组经历分别驱动，再将双向振幅相加，检查与完整驱动的相对差异。线性介质也可能出现新组合。')+
   note('接回时只改变下一轮一次传导，各方向原权重乘以 1 + 强度 / (1 + 强度)。重新计算整个世界，材料差异按游离或沉积数量变化的格子计。断流与接回都由实验者触发。模型不含睡眠、意图或自我标签。')+'</details>';
  const panel=$('gnRight'),select=$('gnWho');
  const fields={seed:'gnSeed',stock:'gnStock',haze:'gnHaze',decay:'gnDecay',twist:'gnTwist'};
  let page='dream',opts,world,report,r,all=[],comparison,k=0,timer=0,revealed=false,branch=null;
  function draw(){
   if(!root.isConnected||root.hidden)return;
   if(!r){
    for(const id of ['gnWave','gnTape'])fit($(id));
    const z=fit($('gnWave'));if(z)txt(z.c,z.w/2,z.h/2,'没有满足条件的个体',14);
    return
   }
   const f=all[age+k],fed=k<0;
   scope(f,r.life.ring,(fed?'输入 '+(age+k+1):'断流 '+(k+1)),
    fed?'第 '+(r.life.t+k+1)+' 轮':'剩余 '+pc(f.total/r.awake.at(-1).total));
   tape(all,age+k)
  }
  function pause(){
   clearTimeout(timer);timer=0;
   if(!root.isConnected)return;
   $('gnPlay').innerHTML=icon('play');$('gnPlay').setAttribute('aria-label','播放内部演化')
  }
  const observer=new ResizeObserver(draw);observer.observe($('gnWave'));observer.observe($('gnTape'));
  function dispose(){pause();observer.disconnect()}
  function reference(){
   const {life}=r,flow=life.past[age+k];
   return title('真实经历 · 第 '+(life.t+k+1)+' 轮')+
    stats([sum(flow),'外部流入 · 粒'],[-k,'距断流 · 轮'])+
    table(['方向','实际流入','环内强度占比'],names.map((v,d)=>[tag(d),flow[d],pc(share(all[age+k].power)[d])]))+
    note('材料经过取材端口，激起新的振动。开始断流后，原世界的下一轮数据不会进入环内。')+
    tools(btn('gnOff','切断输入'))
  }
  function dream(){
   const {life,novelty}=r;
   const current=share(r.dream[k].power),past=life.past.map(share);
   const bounds=names.map((_,d)=>Math.max(...past.map(v=>v[d])));
   const d=current.map((n,j)=>n-bounds[j]),j=d.indexOf(Math.max(...d));
   return title('第 '+(k+1)+' 拍 · 出现了没经历过的组合吗？')+
    stats([pc(novelty.series[k]),'距最近经历'],[fmt(comparison[k].residual),'拆开再叠加的偏差'])+
    table(['朝向','历史最高占比','当前振动占比'],names.map((s,i)=>[tag(i),pc(bounds[i]),pc(current[i])]))+
    note((d[j]>.001?names[j]+'向振动超过该方向历史流入上限 '+(d[j]*100).toFixed(1)+' 个百分点。':'各方向都未超过历史流入上限。')+
     '波会传到没有取材的环段。出现新组合，仍不能据此推断梦境体验。')+
    tools(btn('gnNovel','最陌生的一拍')+btn('gnLinear',opts.twist?'关闭非线性':'恢复非线性'))+
    note('把奇偶轮的输入拆开演化再叠加。关闭非线性后，叠加偏差应归零。')
  }
  function past(){
   const p=r.replay;
   if(!p)return title('没有完整的六拍可比窗口');
   const first=p.start;
   return title('最近六轮，能否按原顺序再现？')+
    stats([report.hits+' / '+report.compared,'重现候选'],[Math.round(p.rank*720)+' / 720','不劣于原序的排列'])+
    bands(r.life.past.slice(-6),r.dream.slice(first,first+6).map(v=>v.power),first,k)+
    note('每对左柱为真实流入，右柱为断流后的振动。数字为内部拍次，点击查看。')+
    note('最佳连续窗口为第 '+(first+1)+' 至 '+(first+6)+' 拍。误差 '+fmt(p.loss)+'，重复末轮的误差为 '+fmt(p.hold)+'。')+
    note((p.hit?'本例达到候选门槛。':'本例未达到候选门槛。')+'所有排列都可以挑选最佳窗口，少数相似片段可能来自偶合。')+
    tools(btn('gnMatch','定位最佳窗口')+(report.hits?btn('gnHit','下一候选'):''))
  }
  function future(){
   const f=r.forecast;
   const rows=[['断流后 1–4 拍',fmt(f?.loss),fmt(report.loss)],['沿用末轮',fmt(f?.hold),fmt(report.hold)],
    ['历史平均',fmt(f?.mean),fmt(report.mean)]];
   return title('用断流后的四拍，预测随后四轮')+
    bands(r.dream.slice(0,4).map(v=>v.power),revealed&&f?r.life.future:null,0,k)+
    note(f?'左柱为环内振动。右柱为原世界继续运行时，这个个体实际收到的材料。':'这个个体缺少连续四轮的后续流入，无法计分。')+
    (revealed?table(['方向误差 ↓','本例','全体'],rows)+
     note(report.n?report.n+' 例可检验，其中 '+report.wins+' 例同时胜过两个对照。'+
      (report.loss<Math.min(report.hold,report.mean)?'本世界平均误差更小，仍需换种子复验。':'总体没有胜过两种对照，未发现可靠的提前预测。'):'本世界没有完整的预测样本。'):
     note('真实未来不会送回波动模型。检验前固定起点和四拍长度，不允许向后寻找更相似的窗口。'))+
    tools(btn('gnReveal',revealed?'隐藏未来':'揭晓未来')+(report.n?btn('gnOther','下一可比个体'):''))
  }
  function self(){
   const {life}=r,c=comparison[k];
   const intro=title('把第 '+(k+1)+' 拍接回真实取材')+
    note('只让这次振动改变下一轮端口传导。其他条件保持一致，重跑整个世界。');
   const why=note('相同输入换成外部回放，振幅差为 '+fmt(c.twin)+'。模型只接收流量，无法辨别信号是不是自己造成的。行为受内部影响，仍不足以判定自我意识。');
   if(!life.next)return intro+note('原世界下一轮没有外部取材请求，无法接回。')+tools(btn('gnOther','换一个体'))+why;
   let body=note('原世界第 '+life.next.t+' 轮，#'+life.id+' 向外发出 '+sum(life.next.raw)+' 束请求。');
   if(branch)body=stats([branch.moved,'转向 · 束'],[branch.altered,'材料不同 · 格'])+
    table(['第 '+branch.t+' 轮',...names.map((s,d)=>tag(d))],
     [['原场',...branch.before.action],['接回',...branch.after.action]])+
    note('到第 '+branch.end+' 轮，原场存活 '+branch.base+' 个，接回后存活 '+branch.branch+' 个。两边都没有额外获得材料。');
   return intro+body+tools(btn('gnWake','接回世界')+btn('gnShift','找能转向的一拍'))+
    '<div id="gnNotice" role="status"></div>'+why
  }
  function paint(){
   draw();
   if(!r){
    $('gnFocus').textContent='本轮未取得样本';
    panel.innerHTML=title('没有满足断流条件的回路')+
     note('需存活至出生后第 12 轮末，且最后 6 轮都有外部材料流入。可以改变种子、每格材料或遮光强度。');
    return
   }
   const {life}=r;
   $('gnFocus').textContent='#'+life.id+' · '+String(cohort[life.family].region).padStart(2,'0')+' 区 · '+life.ring.length+' 环段 · 第 '+life.t+' 轮末断流';
   $('gnTime').value=k+age;
   panel.innerHTML=k<0?reference():({dream,past,future,self})[page]()
  }
  function step(at){
   branch=null;k=Math.min(r.dream.length-1,Math.max(-age,at));paint()
  }
  function seek(at){pause();step(at)}
  function play(at){
   clearTimeout(timer);step(at);
   if(k===r.dream.length-1)return pause();
   $('gnPlay').innerHTML=icon('pause');$('gnPlay').setAttribute('aria-label','暂停内部演化');
   timer=setTimeout(()=>play(k+1),k<0?310:140)
  }
  function show(key){
   pause();page=key;revealed=false;
   for(const b of $('gnPages').children)b.setAttribute('aria-pressed',b.dataset.page===key);
   if(!r){paint();return}
   step(key==='dream'?r.novelty.index:key==='past'?r.replay?.start||0:0)
  }
  function choose(i){
   r=report.results[i];select.selectedIndex=r?i:-1;
   if(r){
    comparison=controls(r,opts);all=r.awake.concat(r.dream);$('gnTime').max=all.length-1
   }else {comparison=null;all=[]}
   for(const id of ['gnWho','gnBack','gnMore','gnTime','gnPlay','gnFrom','gnPrev','gnNext','gnSave'])$(id).disabled=!r;
   show(page)
  }
  function compute(next){
   pause();
   const same=opts&&['seed','stock','haze'].every(key=>next[key]===opts[key]);
   const old=same&&r?.life.id;opts=next;
   for(const [key,id] of Object.entries(fields))$(id).value=next[key];
   if(!same)world=collect(cohort,opts);
   report=survey(world,opts);
   select.innerHTML=report.results.map(({life,replay},i)=>'<option value="'+i+'">#'+life.id+' · '+(i+1)+' / '+report.results.length+(replay?.hit?' · 候选':'')+'</option>').join('');
   let best=report.results.findIndex(x=>x.life.id===old);
   if(best<0){
    let score=-1;
    for(const [i,q] of report.results.entries()){
     const priority=(q.replay?.hit?2:0)+q.novelty.distance;
     if(priority>score){best=i;score=priority}
    }
   }
   choose(best)
  }
  function nextExample(filter){
   const rows=report.results;
   for(let i=1;i<=rows.length;i++){
    const j=(select.selectedIndex+i)%rows.length;
    if(filter(rows[j])){choose(j);return}
   }
  }
  $('gnPages').onclick=e=>{const b=e.target.closest('[data-page]');if(b)show(b.dataset.page)};
  select.onchange=()=>choose(select.selectedIndex);
  $('gnMore').onclick=()=>nextExample(()=>true);
  $('gnBack').onclick=()=>choose((select.selectedIndex-1+select.length)%select.length);
  $('gnTime').oninput=e=>seek(+e.target.value-age);
  $('gnTape').onclick=e=>{
   if(!r)return;
   const box=e.currentTarget.getBoundingClientRect();seek(Math.floor(all.length*(e.clientX-box.left)/box.width)-age)
  };
  $('gnNext').onclick=()=>seek(k+1);$('gnPrev').onclick=()=>seek(k-1);
  $('gnPlay').onclick=()=>timer?pause():play(k===r.dream.length-1?-age:k+1);
  $('gnFrom').onclick=()=>play(-age);
  panel.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   pause();
   if(b.dataset.at!==undefined)return seek(+b.dataset.at);
   if(b.id==='gnOff')seek(0);
   if(b.id==='gnNovel')seek(r.novelty.index);
   if(b.id==='gnLinear')compute({...opts,twist:opts.twist?0:defaults.twist});
   if(b.id==='gnMatch')seek(r.replay.start);
   if(b.id==='gnHit')nextExample(q=>q.replay?.hit);
   if(b.id==='gnReveal'){revealed=!revealed;paint()}
   if(b.id==='gnOther')nextExample(q=>page==='future'?q.forecast:q.life.next);
   if(b.id==='gnWake'){branch=wake(cohort,world,r,k);paint()}
   if(b.id==='gnShift'){
    const a=r.life.next;
    for(let j=1;j<=r.dream.length;j++){
     const at=(k+j)%r.dream.length;
     const reply=GenesisSense.route(a.raw,a.pore,a.light,a.memory,r.dream[at].power);
     if(reply.some((n,d)=>n!==a.action[d]))return seek(at)
    }
    $('gnNotice').textContent='两圈内没有一拍改变取材方向。'
   }
  };
  for(const [key,id] of Object.entries(fields))$(id).onchange=e=>{
   const b=e.target;if(!b.value||!b.validity.valid){b.value=opts[key];return}
   compute({...opts,[key]:+b.value})
  };
  $('gnReset').onclick=()=>{page='dream';opts=null;compute(defaults)};
  $('gnSave').onclick=()=>{
   const {life,replay,forecast,novelty}=r;
   const data=[['种子','每格材料','遮光强度','振幅保留','非线性','个体','断流轮','阶段','拍','实际流入 东南西北','原场后续流入 东南西北',
    '东强度','南强度','西强度','北强度','总强度','最近距离','叠加偏差','相同输入差','逆序输入差','最佳窗口起拍','原序误差','不劣重排比例','预测误差',
    '正向振幅','反向振幅','环段方向','接回转向束数','材料不同格数']];
   const join=a=>a?.join(' / ');
   all.forEach((f,i)=>{
    const j=i-age,at=j===k?branch:null;
    data.push([opts.seed,opts.stock,opts.haze,opts.decay,opts.twist,life.id,life.t,j<0?'输入':'断流',j<0?i+1:j+1,join(life.past[i]),join(life.future[j]),
     ...f.power,f.total,novelty.series[j],comparison[j]?.residual,comparison[j]?.twin,comparison[j]?.order,replay?replay.start+1:null,replay?.loss,replay?.rank,forecast?.loss,
     join(f.a),join(f.b),join(life.ring.map(p=>p.dir)),at?.moved,at?.altered])
   });
   downloadCSV('Genesis-Inner-'+opts.seed+'-'+life.id+'.csv',data)
  };
  compute(defaults);
  return {pause,dispose}
 }
})();
