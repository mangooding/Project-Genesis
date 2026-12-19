globalThis.installMemory=function(options,getEvents){
'use strict';
const {icon,open,close,downloadCSV,badge,names,palette}=options;
const $=id=>document.getElementById(id),graph=$('memGraph'),modal=$('dialog');
const M=MemoryModel,view=new MemoryView.Scene($('memScene'));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const f=v=>Math.abs(v)>0&&Math.abs(v)<.005?v.toExponential(1):v.toFixed(2);
const signed=v=>(v>0?'+':'')+f(v);
const flip=s=>s==='A'?'B':'A';
const preset=(retention=.96,coupling=1)=>({retention,coupling,marks:[{side:'A',t:8,value:1},{side:'B',t:8,value:-1}]});
const cases=[
 ['同一束光，两种命运','第 8 拍留下相反记忆。先熄灯，再探测，最后交换两边的历史。',()=>preset()],
 ['一束光被过去吞没','让记忆永不衰减。给世界 B 同样的光，看看它还能不能发出信号。',()=>preset(1)],
 ['光的反面','把记忆影响力推到 200%。追踪世界 B 的光，看负振幅如何把相位翻转半圈。',()=>preset(1,2)],
 ['保留过去，切断影响','两边仍记得不同的事。慢慢提高影响力，观察两种未来如何分开。',()=>preset(.96,0)]
];
let cfg=preset(),data=M.simulate(cfg),side='A',t=16,lit=true,linked=false;
let active=false,playing=false,frame,clock=0,last=0,elapsed=0,pick;
const history=[];
const selected=()=>data[side][t];
function snapshot(){
 history.push({cfg,t,side,lit});
 if(history.length>64)history.shift()
}
function setTime(n){
 t=Math.min(63,Math.max(0,n));render()
}
function update(next){
 cfg=next;data=M.simulate(cfg);render()
}
function draw(){
 if(active)view.draw(data.A[t].gain,data.B[t].gain,lit,clock)
}
function plot(){
 if(active)pick=MemoryView.graph(graph,data,t)
}
function run(on){
 playing=on;elapsed=0;
 const text=playing?'暂停':'播放记忆轨迹';
 $('memPlay').innerHTML=icon(playing?'pause':'play');
 $('memPlay').setAttribute('aria-label',text);$('memPlay').title=text
}
function tick(now){
 if(!active)return;
 frame=requestAnimationFrame(tick);
 if(document.hidden||modal.open||reduced.matches&&!playing){last=now;return}
 if(now-last<40)return;
 const dt=Math.min(.15,(now-last)/1000);last=now;
 if(!reduced.matches)clock+=dt;
 if(playing&&(elapsed+=dt)>.42){
  elapsed=0;setTime(t+1);if(t===63)run(false)
 }else if(!reduced.matches)draw()
}
function insight(a,b){
 const delta=Math.abs(a.gain-b.gain);
 if(!lit)return ['熄灯后，两边都没有输出','现在两边都读作 0。记忆仍保留在各自的世界中，点「同光探测」让差异显现。'];
 if(a.memory===b.memory)return ['相同的记忆，相同的响应','试着只给一个世界写入记忆。它的影响会延续到后面的时刻。'];
 if(cfg.coupling===0)return ['有记忆，却不影响光','两边记得不同的事，响应仍然相同。把记忆影响力从 0 往上调，观察差值。'];
 if(a.gain<0||b.gain<0)return ['过去让光反相','负号表示相位翻转半圈。把负振幅送进虚数空间，观察它在下一跳转向哪边。'];
 if(a.gain===0||b.gain===0)return ['记忆抵消了入射光',`世界 ${a.gain===0?'A':'B'} 的记忆恰好抵消单位输入。降低记忆影响力，消失的光就会回来。`];
 return ['相同的入射光，不同的结果',`两个世界都接收 1，响应相差 ${f(delta)}。点「交换历史」，看哪一边变亮。再把这束光送进虚数空间。`]
}
function render(){
 const a=data.A[t],b=data.B[t],cur=selected();
 $('memClock').textContent=`第 ${t} 拍 · ${lit?'入射振幅 1':'探测光已关闭'}`;
 for(const s of ['A','B']){
  $('memOrb'+s).querySelector('b').textContent=f(lit?data[s][t].gain:0);
  $('mem'+s).textContent=signed(data[s][t].memory)
 }
 $('memDelta').textContent=f(lit?Math.abs(a.gain-b.gain):0);
 $('memDark').textContent=lit?'熄灯':'同光探测';
 $('memPrev').disabled=t===0;$('memNext').disabled=t===63;
 $('memWhere').textContent=`改写第 ${t} 拍`;
 for(const b of $('memSides').children)b.setAttribute('aria-pressed',side===b.dataset.side);
 $('memMark').textContent=side+' · '+(cur.write?'本拍已写入 '+(cur.write>0?'+':'')+cur.write:'本拍无净写入');
 const here=cfg.marks.filter(mark=>mark.side===side&&mark.t===t);
 for(const b of $('memWrites').children)b.disabled=+b.dataset.write===0?!here.length:here.length===1&&here[0].value===+b.dataset.write;
 $('memUndo').disabled=!history.length;
 $('memRetention').value=Math.round(cfg.retention*100);$('memR').textContent=$('memRetention').value+'%';
 $('memCoupling').value=Math.round(cfg.coupling*100);$('memK').textContent=$('memCoupling').value+'%';
 const [title,detail]=insight(a,b);
 $('memInsight').querySelector('strong').textContent=title;$('memInsight').querySelector('p').textContent=detail;
 $('memLink').textContent=linked?'已接入 · 断开':'接入虚数空间';
 $('memLink').setAttribute('aria-pressed',linked);
 $('memSend').innerHTML='追踪 '+side+' 的光'+icon('right');$('memSend').disabled=!lit;
 $('memSend').title=lit?`接入记忆，在虚数空间追踪 ${side} 第 ${t} 拍的振幅 ${f(cur.gain)}`:'先打开探测光';
 graph.setAttribute('aria-valuenow',t);graph.setAttribute('aria-valuetext',`第 ${t} 拍，A ${signed(a.memory)}，B ${signed(b.memory)}`);
 draw();plot()
}
function zoom(){
 const on=document.body.classList.toggle('memFull');
 $('memZoom').innerHTML=icon(on?'shrink':'expand');
 $('memZoom').setAttribute('aria-label',on?'还原同光实验':'放大同光实验')
}
function activate(on){
 if(!on&&document.body.classList.contains('memFull'))zoom();
 active=on;$('memoryLab').hidden=!on;cancelAnimationFrame(frame);run(false);
 if(!on)return;
 render();last=performance.now();frame=requestAnimationFrame(tick)
}
$('memZoom').onclick=zoom;
$('memPrev').onclick=()=>{run(false);setTime(t-1)};
$('memNext').onclick=()=>{run(false);setTime(t+1)};
$('memPlay').onclick=()=>{if(!playing&&t===63)setTime(0);run(!playing)};
$('memDark').onclick=()=>{lit=!lit;render()};
$('memSwap').onclick=()=>{
 run(false);snapshot();update({...cfg,marks:cfg.marks.map(m=>({...m,side:flip(m.side)}))})
};
$('memSides').onclick=e=>{if(e.target.dataset.side){side=e.target.dataset.side;render()}};
$('memWrites').onclick=e=>{
 if(e.target.dataset.write==null)return;
 run(false);snapshot();
 const value=+e.target.dataset.write,marks=cfg.marks.filter(m=>m.t!==t||m.side!==side);
 if(value)marks.push({side,t,value});
 update({...cfg,marks})
};
$('memUndo').onclick=()=>{
 if(!history.length)return;
 run(false);const old=history.pop();t=old.t;side=old.side;lit=old.lit;update(old.cfg)
};
for(const [id,key] of [['memRetention','retention'],['memCoupling','coupling']]){
 let dragging=false;
 $(id).oninput=e=>{
  run(false);if(!dragging)snapshot();dragging=true;
  update({...cfg,[key]:+e.target.value/100})
 };
 $(id).onchange=$(id).onblur=()=>{dragging=false}
}
function load(n,reset=false){
 run(false);snapshot();if(reset)linked=false;
 t=16;lit=true;side=n===2?'B':'A';update(cases[n][2]())
}
$('memReset').onclick=()=>load(0,true);
$('memLink').onclick=()=>{linked=!linked;render()};
function send(){run(false);linked=true;return {side,t}}
function seek(e){run(false);setTime(pick(e.clientX-graph.getBoundingClientRect().left))}
graph.onpointerdown=e=>{graph.setPointerCapture(e.pointerId);seek(e)};
graph.onpointermove=e=>{if(graph.hasPointerCapture(e.pointerId))seek(e)};
graph.onkeydown=e=>{
 const keys={ArrowLeft:t-1,ArrowRight:t+1,Home:0,End:63};
 if(Object.hasOwn(keys,e.key)){e.preventDefault();run(false);setTime(keys[e.key])}
};
document.addEventListener('keydown',e=>{
 if(!active||modal.open)return;
 if(e.key==='Escape'&&document.body.classList.contains('memFull'))zoom();
 if(e.code==='Space'&&!['BUTTON','INPUT','SELECT'].includes(e.target.tagName)){e.preventDefault();$('memPlay').click()}
});
new ResizeObserver(draw).observe($('memScene'));new ResizeObserver(plot).observe(graph);
$('memCases').onclick=()=>{
 open('记忆维度 · 思想实验','memory',`<p class="desc">选择一个起点。可以撤销，也可以在图上选中一拍，亲手改写它。</p><div id="memIdeas">${cases.map(([title,text],i)=>`<button data-memory="${i}"><b>0${i+1}</b><span><strong>${title}</strong><small>${text}</small></span>${icon('right')}</button>`).join('')}</div>`,520);
 $('memIdeas').onclick=e=>{const b=e.target.closest('button');if(b){close();load(+b.dataset.memory)}}
};
$('memBook').onclick=()=>{
 const events=getEvents(),marks=M.fromEvents(events);
 open('把事件变成记忆','log',`<p class="desc">读取悖论宇宙当前的 ${marks.length} 条记录。脉冲写入 +1，观测写入 −1。用它们替换此页的写入记录，可以撤销。原事件簿保持不变。</p>
 <div class="scroller">${marks.map(m=>`<div class="pEntry"><span>世界 ${m.side} · 第 ${m.t} 拍</span><b>${m.value>0?'脉冲　+1':'观测　−1'}</b></div>`).join('')}</div>
 <div class="btns"><button class="secondary" id="memVisit">去悖论宇宙</button><button id="memRead" class="gold" ${marks.length?'':'disabled'}>载入这段历史</button></div>`,465);
 $('memVisit').onclick=()=>{close();location.hash='paradox'};
 $('memRead').onclick=()=>{
  close();run(false);snapshot();
  const first=marks.reduce((a,b)=>a.t<b.t?a:b);t=first.t;side=first.side;lit=true;update({...cfg,marks})
 }
};
$('memTeam').onclick=()=>{
 const {memory,write,gain}=selected(),before=t?data[side][t-1].memory:0;
 const lastMark=data[side].slice(0,t+1).reverse().find(p=>p.write);
 const delta=Math.abs(data.A[t].gain-data.B[t].gain);
 const rows=[
  ['逐拍演算',`上一拍记忆 ${f(before)}，乘以 ${f(cfg.retention)}，再加 ${write}。限制在 −1 到 1 之间得到 ${f(memory)}。`],
  ['对照实验',`把记忆影响力调为零，两边对单位光的响应都应为 1。现在的单位光响应差为 ${f(delta)}。`],
  ['反推记忆',!lit||!cfg.coupling?'探测光关闭或耦合为零时，读数无法区分不同记忆。':`若已知影响力，可由 (${f(gain)} − 1) / ${f(cfg.coupling)} 反推记忆约为 ${f(memory)}。相同的记忆可以来自不同经历。`],
  ['遗忘速度',cfg.retention===1?'不再写入时，记忆会永久保留。':cfg.retention===0?'没有新写入，下一拍记忆就会归零。':`若不再写入，大约 ${Math.ceil(Math.log(.5)/Math.log(cfg.retention))} 拍后，剩下的记忆将不超过现在的一半。`],
  ['追溯来源',lastMark?`最后一次净写入在第 ${lastMark.t} 拍。移除它，再回到第 ${t} 拍复验。`:'到目前为止没有净写入，改变保留率不会改变这一拍。']
 ];
 open('五位研究者 · 世界 '+side,'group',rows.map(([title,text],i)=>`<div class="iReview" style="--tone:${palette[i]}">${badge(i)}<div><b>${names[i]} · ${title}</b><p>${text}</p></div></div>`).join(''),545)
};
function help(){
 open('记忆维度 · 虚构法则','memory',`<div class="noticebox">先熄灯，两边的输出都为 0。点「同光探测」，再交换历史。响应跟着经历一起换了位置。</div>
 <h3>世界比此刻多记得一件事</h3><p>每个世界都有一项隐藏状态 M，起点是 0。每拍先保留上一拍的一部分，再加上当拍写入值，将结果限制在 −1 至 +1。方点表示净写入，线条连接整数拍的记忆。</p>
 <div class="dMath">M(t) = clamp(r × M(t−1) + u(t), −1, 1)<br>输出振幅 = 输入振幅 × (1 + κ × M(t))</div>
 <p>r 是每拍保留率，κ 是记忆影响力。图中亮度示意响应的绝对值。负振幅让光的相位翻转半圈。熄灯只关闭本页的探测光，探测永远不会写入记忆。</p>
 <h3>改写一段历史</h3><p>点轨迹选时间，选择世界并写入。写入会替换该侧该拍的记录。「移除本拍」保留更早的记忆。「读取事件簿」把现有的脉冲和观测复制为正负写入。同拍输入先求和。交换历史会互换两条完整时间线。</p>
 <h3>让其他实验也记得</h3><p>「接入虚数空间」让事件簿的每个源在发射时乘以当地的响应系数。「追踪」会自动接入，并按默认顺因果规则，单独发送此拍的单位脉冲。再去四维投影取虚数空间信号，观察记忆怎样改变影子。</p>
 <p class="fine">记忆按拍数递增演化，逆向传播不重写它。虚数空间的独立思想实验不叠加记忆。切换实验会保留本页状态，刷新页面会重置。</p>`,555)
}
function save(){
 const rows=[['世界','拍','净写入','记忆','单位光响应','当前探测光输出','每拍保留率','记忆影响力','探测光开启','接入虚数空间','选中拍','选中世界']];
 for(const s of ['A','B'])for(const p of data[s])rows.push([s,p.t,p.write,p.memory,p.gain,lit?p.gain:0,cfg.retention,cfg.coupling,lit,linked,t,side]);
 downloadCSV('Genesis-Memory.csv',rows)
}
return {activate,save,help,send,read:(side,t)=>data[side][t].memory,gain:(side,t)=>data[side][t].gain,get field(){return linked?data:null}}
};
