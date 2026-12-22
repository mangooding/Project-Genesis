(function(){
'use strict';
const $=id=>document.getElementById(id);
const paths={
 catalog:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M9 9v11"/>',
 laws:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5v5l-9 5v-5l9-5"/>',
 will:'<circle cx="12" cy="12" r="9.5"/><path d="m16.5 6-2.9 7.6L7 18l3.2-7.8z"/><circle cx="12" cy="12" r=".6"/>',
 meaning:'<path d="M12 3v18m-4 0h8M3 7l18-2M5 7l-4 8h8L5 7Zm14-2-4 8h8l-4-8Z"/><circle cx="12" cy="6" r="1.6"/>',
 existence:'<path d="M12 2a10 10 0 0 1 0 20"/><path d="M12 22a10 10 0 0 1 0-20" stroke-dasharray="2 4"/><path d="M12 6q.6 5.4 6 6-5.4.6-6 6-.6-5.4-6-6 5.4-.6 6-6Z" fill="currentColor"/>',
 identity:'<circle cx="8.5" cy="12" r="7"/><circle cx="15.5" cy="12" r="7"/><path d="M12 8v8M10.5 12h3"/>',
 boundary:'<path d="M12 2v4m0 4v4m0 4v4M8 5a7.5 7.5 0 0 0 0 14m8-14a7.5 7.5 0 0 1 0 14M5 12h3m8 0h3"/>',
 emergence:'<path d="M21 11a9 9 0 1 0-9 10 7 7 0 1 0-7-7 5 5 0 1 0 5-5 3 3 0 1 0 3 3"/>',
 life:'<path d="M12 21C6 21 3 17 3 12S6 4 12 3s9 3 9 9-4 9-9 9ZM6 17l5-5"/><circle cx="13" cy="11" r="3"/><path d="M7 9h.1m9 7h.1"/>',
 evolution:'<path d="M12 22v-8L5 7V5m7 9 7-7V5m-7 9V8"/><circle cx="5" cy="3.5" r="1.6"/><circle cx="19" cy="3.5" r="1.6"/><circle cx="12" cy="6" r="1.6"/>',
 symbiosis:'<path d="M12 12C7 3 2 6 2 12s5 9 10 0S22 6 22 12s-5 9-10 0Z"/><circle cx="6" cy="12" r="1"/><circle cx="18" cy="12" r="1"/>',
 conflict:'<path d="M12.5 2 6 13h5l-1 9 8-13h-5zM2 6l3 2m17 10-3-2M2 19l3-2M22 4l-3 2"/>',
 trust:'<path d="M9 15l6-6m-4-2 2-2a4.25 4.25 0 0 1 6 6l-3 3m-3 3-2 2a4.25 4.25 0 0 1-6-6l3-3"/>',
 deception:'<path d="M2 12Q12-3 22 12Q12 27 2 12ZM12 4v16M9 2l3 2 3-2M9 22l3-2 3 2"/><path d="M12 8a4 4 0 0 1 0 8" fill="currentColor"/>',
 relation:'<circle cx="5" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8 11 7.5-4.5M8 13l7.5 4.5M18 8v8"/>',
 paths:'<path d="M2 12c5 0 5-8 10-8s5 8 10 8M2 12c5 0 5 8 10 8s5-8 10-8M2 12h7m6 0h7"/><circle cx="12" cy="12" r="3"/>',
 memory:'<path d="M3 12a9 9 0 1 1 13 8M6 19a9 9 0 0 1-2-3M7 12a5 5 0 1 1 5 5H9m3 4h-2M12 12a1 1 0 0 1 1-1" stroke-linecap="round"/>',
 cube:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/><path opacity=".65" stroke-dasharray="2 2" d="M12 2v10m-9 5 9-5 9 5"/>',
 plane:'<path d="M2 15h20M9 22V2m-3 3 3-3 3 3m7 7 3 3-3 3M9 15l8-9m-5 0h5v5"/><path stroke-dasharray="2 3" d="M17 7v8"/>',
 prev:'<path d="M18.5 5.5 8 12l10.5 6.5z" fill="currentColor" stroke-width="1.3"/><path d="M5 5v14" stroke-width="2.3"/>',
 paradox:'<path d="M12 12C6-1 1 7.4 1 12s5 13 11 0C18-1 23 7.4 23 12s-5 13-11 0Z" transform="rotate(-19 12 12) scale(.96)" />',
 dice:'<rect x="3" y="3" width="18" height="18" rx="4"/><path stroke-width="3" d="M8 8h.01M12 12h.01M16 16h.01"/>',
 star:'<path d="M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3ZM19 2v6m-3-3h6"/>',
 ghost:'<path d="M5 20V9a7 7 0 0 1 14 0v11l-4-3-3 4-3-4zM9 9v2m6-2v2"/>',
 clock:'<path d="M5 6V2M5 6h4M5 6a9 9 0 1 1-2 7M12 7v5l4 2"/>',
 waves:'<path d="M3 7q4-4 9 0t9 0M3 12q4-4 9 0t9 0M3 17q4-4 9 0t9 0"/>',
 atom:'<ellipse rx="10.5" ry="4" cx="12" cy="12" transform="rotate(-40 12 12)"/><ellipse rx="10.5" ry="4" cx="12" cy="12" transform="rotate(40 12 12)"/><circle r="1.5" cx="12" cy="12" fill="currentColor"/>',
 tune:'<path d="M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
 branch:'<path d="M4 12h5c4 0 3-7 7-7h5m-4-3 4 3-4 3M9 12c4 0 3 7 7 7h5m-4-3 4 3-4 3"/><circle cx="4" cy="12" r="1.6"/>',
 guide:'<path d="M12 6C9 3 5 3 2 4v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-3-1-7-1-10 2v15"/>',
 eye:'<path d="M1.5 12S5 4.7 12 4.7 22.5 12 22.5 12 19 19.3 12 19.3 1.5 12 1.5 12Z"/><circle cx="12" cy="12" r="3.3"/>',
 orbit:'<circle cx="12" cy="12" r="7.8"/><ellipse rx="12" ry="3.2" cx="12" cy="12" transform="rotate(-32 12 12)"/>',
 track:'<circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/><ellipse cx="12" cy="12" rx="10.5" ry="5.1" transform="rotate(-37 12 12)"/><circle cx="8" cy="9" r="1.7" fill="currentColor"/>',
 expand:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
 shrink:'<path d="M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4"/>',
 reset:'<path d="M3 4v6h6M3.7 10a8.5 8.5 0 1 1 .7 6"/>',
 play:'<path d="M7 4.5v15L20 12Z" fill="currentColor" stroke-width="1.5"/>',
 pause:'<rect x="5.5" y="4" width="4.5" height="16" rx="1.1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4.5" height="16" rx="1.1" fill="currentColor" stroke="none"/>',
 step:'<path d="m5.5 5.5 10 6.5-10 6.5z" fill="currentColor" stroke-width="1.3"/><path d="M19 5v14" stroke-width="2.3"/>',
 group:'<circle cx="9" cy="7" r="3.6"/><path d="M2 20v-1a6.7 5.2 0 0 1 13.4 0v1M16 3.8a3.6 3.6 0 0 1 0 6.8m2 3.7q4 1 4 5.7"/>',
 right:'<path d="m9 5 7 7-7 7"/>',
 chart:'<path d="M3.5 3.5v17h17M7 15l4-5 4 3 6-8"/>',
 log:'<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8.5 8h7M8.5 12h7M8.5 16H13"/>',
 x:'<path d="m6 6 12 12M6 18 18 6"/>',
 save:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>'
};
const icon=k=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${paths[k]}</svg>`;
document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i));
const names=['牛顿','波普尔','贝叶斯','工程师','F4SD'],palette=['#6daaff','#f9b25e','#b494ff','#50d5b0','#ff7c88'];
const methods=['全局拟合','反证优先','概率更新','短窗预测','四态证据'];
const descriptions=[
 '轮换探测半径。对所有历史读数做对数线性拟合，按测量次数与距离跨度加权。旧数据越多，新证据改变估计的速度越慢。',
 '保留当前猜想，主动寻找反例。标准化残差达到 2.6 后扩大测量间距，连续两次偏差方向一致才推翻旧解，用这两轮重新拟合。',
 '在 n 和 ln G 上分别进行高斯序贯更新。每轮允许参数小幅漂移，依据观测精度和先验方差分配权重。初期不确定时会增加实验次数。',
 '只保留近四轮的观测，较早一轮的权重衰减到后一轮的 70%。根据近期表现快速调整，容易跟随短期噪声波动。',
 '演示版将最近三轮的支持与反证分开判断。标准化残差小于 1.7 视为支持，大于 2.8 视为反证。两者可并存，也可都没有。遇到当前反证就复验。连续同向偏差出现后，只有估算收益超过切换成本才归档旧解、采用新解。'
];
function badge(i){
 const imgs=[
  [0,60,120].map(a=>`<ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(${a} 24 24)"/>`).join('')+'<circle cx="24" cy="24" r="3" fill="currentColor" stroke="none"/>',
  '<path d="m24 6 17 31H7ZM24 6v20L7 37m34 0L24 26M15 22l9 4 9-4M15 22l9 15 9-15"/><path d="M7 37l26-15M41 37 15 22" opacity=".55"/>',
  Array.from({length:7},(_,k)=>`<path d="M6 ${30+k}C17 ${30+k} 16 ${9+k*2} 24 ${9+k*2} S31 ${30+k} 42 ${30+k}" transform="translate(${(k-3)*.65} 0)"/>`).join('')+'<path d="M22 9v27M16 17l2 19m11-19 2 19" opacity=".6"/>',
  '<path d="m24 5 16 9v19l-16 9-16-9V14Zm0 37V23L8 14m16 9 16-9M8 33l16-9 16 9M24 5v19" /><path d="m16 9 16 10v18M32 9l-16 10v18M8 23l16 9 16-9" opacity=".62"/>',
  [0,90,180,270].map(a=>`<g transform="rotate(${a} 24 24)"><path d="m24 4 8 8-8 9-8-9Z" fill="currentColor" fill-opacity=".13"/><path d="m24 5-2 7 2 8 2-8Z" opacity=".8" fill="currentColor"/></g>`).join('')+'<circle cx="24" cy="24" r="1.5" fill="currentColor"/>'
 ];
 return `<span class="avatar"><svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="${i===2?1.05:1.35}" stroke-linejoin="round" stroke-linecap="round">${imgs[i]}</svg></span>`
}
const fmt=(x,d=2)=>x==null?'—':x.toFixed(d);
const tick=t=>String(t).padStart(3,'0');
const lawNames={power:'幂律',exp:'指数衰减',soft:'软化幂律'};
const equations={power:'G / r<sup>n</sup>',exp:'G e<sup>−n(r−1)</sup>',soft:'G [2 / (1+r²)]<sup>n/2</sup>'};
const kindName=k=>lawNames[k]||'幂律';
const eq=(law,values=false)=>{
 const s=equations[law.kind]||equations.power;
 return values?s.replace('G',fmt(law.g)).replace('n',fmt(law.n)):s;
};
function kindChoices(id,kind){
 return `<div class="kinds" id="${id}">${Object.keys(lawNames).map(k=>`<button data-kind="${k}" aria-pressed="${kind===k}"><b>${kindName(k)}</b><em>${equations[k]}</em></button>`).join('')}</div>`;
}
const measurement=x=>x==null?'—':x<.001?x.toExponential(3):fmt(x,4);
function downloadCSV(filename,rows){
 const csv=rows.map(row=>row.map(x=>x==null?'':'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
 a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2500)
}
const methods2=[
 '使用全部历史三点读数。在每个候选公式下分别回归，比较累积拟合误差。保留完整历史有助于抑制噪声，也会令旧数据持续影响判断。',
 '优先检查当前假说能否解释新观测。单次异常会触发复验，持续的反例促使研究者重新选择模型。',
 '用连续的观测更新对不同公式的判断，让较可信的候选获得更高权重。',
 '用最近几轮的三点观测重新评估每个候选模型，强调近期的预测表现。',
 '演示规则分别追踪支持与反证。发现冲突时增加验证，再根据复验结果和剩余预算决定是否归档旧假设。'
];
const baseSeed=42;
let lab=new GenesisEngine(baseSeed,{discovery:true}),running=!matchMedia('(prefers-reduced-motion: reduce)').matches,speed=1,param='n',reveal=false,frac=0,focusPlanet=-1;
const hidden=new Set(), modal=$('dialog');
const targets=Array.from({length:4},(_,i)=>{
 const b=document.createElement('button');b.className='planet';b.innerHTML=`<span>P-0${i+1}</span>`;b.setAttribute('aria-label',`查看行星 P-0${i+1}`);
 b.onclick=()=>{focusPlanet=focusPlanet===i?-1:i;planetInfo()};$('targets').appendChild(b);return b;
});
const cosmos=new Cosmos($('world'),targets);
let zoomFactor=1;
function setZoom(factor){
 zoomFactor=Math.round(Math.max(.65,Math.min(1.65,factor))*100)/100;
 $('scale').textContent=Math.round(zoomFactor*100)+'%';
 $('minus').disabled=zoomFactor<=.65;$('plus').disabled=zoomFactor>=1.65;
 cosmos.setZoom(zoomFactor);planetInfo();
}
$('plus').onclick=()=>setZoom(zoomFactor+.15);$('minus').onclick=()=>setZoom(zoomFactor-.15);
$('scale').onclick=()=>setZoom(1);
$('sky').addEventListener('wheel',e=>{
 if(!document.body.classList.contains('zoomed')&&window.innerWidth<=940)return;
 if(e.ctrlKey||e.metaKey)return;
 e.preventDefault();setZoom(zoomFactor-.1*Math.sign(e.deltaY));
},{passive:false});
function planetInfo(){
 const i=focusPlanet;
 targets.forEach((b,j)=>b.classList.toggle('active',j===i));
 $('planetTip').hidden=i<0;if(i<0||!cosmos.positions[i])return;
 const {d,speed:v,a,offscreen}=cosmos.positions[i];
 $('planetTip').innerHTML=`<b>P-0${i+1} · ${offscreen?'视野外':'实时轨迹'}</b><br>半径　 ${fmt(d,3)}<br>速度　 ${fmt(v,3)}<br>加速度 ${measurement(a)}<br><span style="color:#96a5bc">归一化单位 · 物理模拟</span>`;
}
$('sky').onclick=e=>{if(e.target===$('sky')){focusPlanet=-1;planetInfo()}};
let lastFrame=0;
const done=()=>lab.agents.every(a=>!a.budget);
function controls(){
 document.body.classList.toggle('paused',!running);
 $('clock').textContent='T + '+tick(lab.t);
 $('status').textContent=done()?'已结束':running?'运行中':'已暂停';
 $('play').innerHTML=icon(running?'pause':done()?'reset':'play');
 $('play').title=done()?'重新开始':running?'暂停实验':'继续实验';
 $('play').setAttribute('aria-label',$('play').title);
 $('step').disabled=done();
 for(const b of $('speeds').children){b.classList.toggle('on',+b.dataset.speed===speed);b.setAttribute('aria-pressed',+b.dataset.speed===speed)}
}
function render(){
 if(done())running=false;controls();
 $('mode').innerHTML=(lab.discovery?'公式探索':'参数反演')+' <span>⌄</span>';
 $('mode').title='切换研究模式';$('familyChart').hidden=!lab.discovery;
 $('equation').innerHTML=reveal?'<span class="reveal">a = '+eq(lab.law,true)+'</span>':lab.discovery?'a(r) = ?':'a = G / r<sup>n</sup>';
 $('equation').classList.toggle('show',reveal);
 $('inferred').textContent=lab.discovery?'假说 · '+(param==='g'?'G':'n'):'推断 '+(param==='g'?'G':'n');
 $('params').querySelectorAll('button').forEach(b=>{b.classList.toggle('on',b.dataset.param===param);b.setAttribute('aria-pressed',b.dataset.param===param)});
 lab.agents.forEach((a,i)=>{
  const b=$('mem'+i);
  b.querySelector('.val').innerHTML=fmt(a[param==='g'?'g':'n'],3)+(lab.discovery?'<small>'+kindName(a.kind)+'</small>':'');
  b.querySelector('.budget b').textContent=a.budget;
  b.querySelector('.meter i').style.width=a.budget/2+'%';
  b.querySelector('small').textContent=a.budget?methods[i]:'已停测';
  b.title=`${names[i]} · ${a.state} · 点击查看观测记录`;
 });
 planetInfo();stream();drawPlot();
}
$('members').innerHTML=names.map((n,i)=>`<button class="member" id="mem${i}" style="--tone:${palette[i]}"><span class="person">${badge(i)}<span><b>${n}</b><small>${methods[i]}</small></span></span><span class="val"></span><span class="budget"><b></b><small> / 200</small><span class="meter"><i></i></span></span>${icon('right')}</button>`).join('');
names.forEach((n,i)=>$('mem'+i).onclick=()=>detail(i));
function prepLegend(){
 $('legend').innerHTML=names.map((n,i)=>`<button data-id="${i}" style="--tone:${palette[i]}" title="显示或隐藏${n}曲线" aria-pressed="${!hidden.has(i)}" class="${hidden.has(i)?'off':''}"><span class="key"></span>${n}</button>`).join('')+(reveal?'<span style="font-size:12px;color:#dee6f5">┄ 真值</span>':'');
}
$('legend').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.id;if(hidden.has(i))hidden.delete(i);else if(hidden.size<4)hidden.add(i);else hidden.clear();prepLegend();drawPlot()};
function shorthand(i,a){
 if(!a.t)return '登记起始假设，等待首次观测';
 if(lab.discovery&&a.budget>0)return a.state+' · '+kindName(a.kind)+'　n = '+fmt(a.n,2);
 if(a.budget===0)return '预算耗尽，已封存最后估计';
 if(i===0)return `合并 ${a.t} 轮观测，n = ${fmt(a.n,3)}`;
 if(i===1)return a.state==='未推翻'?`反证未达阈值，保留 n = ${fmt(a.n,3)}`:a.state==='重拟合'?`推翻旧解，改估 n = ${fmt(a.n,3)}`:'发现异常，扩大半径间距复验';
 if(i===2)return `更新后验均值，n = ${fmt(a.n,3)}`;
 if(i===3)return `按近 ${Math.min(a.t,4)} 轮校准，n = ${fmt(a.n,3)}`;
 return ({'支持假设':'支持成立，维持常规观测','证据冲突':'支持与反证并存，保留旧解','复验中':'出现反证，增加测量次数','切换假设':`归档旧解，改估 n = ${fmt(a.n,3)}`,'暂缓切换':'切换成本偏高，暂缓更改','证据不足':'证据不足，继续观测','保留假设':'反证未能复现，保留旧解'})[a.state]||a.note;
}
const feed=(t,i,txt)=>`<div class="feedrow" style="--tone:${palette[i]||'#f7c475'}"><span class="time">T+${tick(t)}</span><b>${names[i]||'系统'}</b><span>${txt}</span></div>`;
function entries(short=false,filter=-1){
 const rows=[];
 for(let t=lab.t;t>=0;t--){
  if(filter===-1)for(const e of lab.changes.filter(v=>v.t===t).reverse()) rows.push(feed(t,5,`定律已改写，第 ${t+1} 轮生效`));
  for(let k=0;k<5;k++){
   const i=(k+t)%5, a=lab.agents[i].history[t];
   if((filter===-1||filter===i)&&(a.cost||!t))rows.push(feed(t,i,short?shorthand(i,a):a.note+(a.t?'　消耗 '+a.cost+' 点':'')));
  }
  if(short&&rows.length>=5)break;
 }
 return rows;
}
function stream(){
 const max=$('stream').clientHeight<165?4:5;
 $('stream').innerHTML=entries(true).slice(0,max).join('');
}
function trueAt(t,key){
 for(const event of lab.changes)if(event.t>=t)return event.before[key];
 return lab.law[key]
}
let hoverX=null;
function plotFamilies(c,w,h){
 const kinds=['power','exp','soft'],lo=Math.max(0,lab.t-48),hi=Math.max(lab.t,5),l=w<460?57:68,r=w-14;
 const x=k=>l+(k-lo)/(hi-lo)*(r-l),dy=(h-58)/2,y=k=>15+dy*kinds.indexOf(k);
 c.font='12px "Microsoft YaHei",sans-serif';c.lineJoin='round';c.lineWidth=1.4;
 c.textBaseline='middle';c.textAlign='right';c.fillStyle='#acb9cd';
 for(const k of kinds){
  c.fillText(kindName(k),l-8,y(k));c.beginPath();c.moveTo(l,y(k));c.lineTo(r,y(k));c.setLineDash([4,5]);c.strokeStyle='#344054';c.stroke();
 }
 c.textAlign='center';c.font='12px Consolas,monospace';
 for(let j=hi;j>=lo;j-=Math.max(1,Math.ceil((hi-lo)/(w<450?5:10))))c.fillText(j,x(j),h-8);
 for(const e of lab.changes)if(e.t>=lo){
  c.strokeStyle='#f7c475';c.beginPath();c.moveTo(x(e.t),2);c.lineTo(x(e.t),h-25);c.stroke();
 }
 for(let i=0;i<(reveal?6:5);i++){
  if(hidden.has(i))continue;
  c.strokeStyle=c.fillStyle=palette[i]||'#edf5ff';c.setLineDash(i===5?[5,4]:[]);c.beginPath();
  const shift=i===5?0:(i-2)*Math.min(3.8,dy/7);
  let yy;
  for(let t=lo;t<=lab.t;t++){
   const vy=y(i===5?trueAt(t,'kind'):lab.agents[i].history[t].kind)+shift;
   if(t===lo)c.moveTo(x(t),vy);
   else{const xx=x(t)-(i===5?0:i*1.1);c.lineTo(xx,yy);c.lineTo(xx,vy);c.lineTo(x(t),vy)}
   yy=vy;
  }
  c.stroke();
  if(i!==5){c.beginPath();c.arc(x(lab.t),yy,2.3,0,Math.PI*2);c.fill()}
 }
 const box=$('readout');box.hidden=hoverX==null;
 if(hoverX!=null){
  const t=Math.max(lo,Math.min(lab.t,Math.round(lo+(hoverX-l)/(r-l)*(hi-lo))));
  box.innerHTML=`<b>第 ${t} 轮 · 公式</b>`+lab.agents.map((a,i)=>hidden.has(i)?'':`<div class="spread"><span style="color:${palette[i]}">${names[i]}</span><b>${kindName(a.history[t].kind)}</b></div>`).join('')+(reveal?`<div class="spread">真值<b>${kindName(trueAt(t,'kind'))}</b></div>`:'');
  box.style.left=Math.max(0,Math.min(w-box.offsetWidth,x(t)+(x(t)<w*.55?12:-box.offsetWidth-12)))+'px';
  box.style.top=Math.min(0,h-box.offsetHeight)+'px';
 }
}
function drawPlot(){
 const cv=$('chart'),w=cv.clientWidth,h=cv.clientHeight;if(w<40||h<40)return;
 const c=cv.getContext('2d'),dpr=Math.min(2,devicePixelRatio||1);
 cv.width=w*dpr;cv.height=h*dpr;c.scale(dpr,dpr);if(param==='kind')return plotFamilies(c,w,h);
 const l=43,r=w-16,top=12,btm=h-26, t=lab.t;
 const start=t<8?0:Math.max(3,t-48),end=Math.max(5,t);
 const lines=lab.agents.map(a=>a.history.slice(start).map(v=>v[param]));
 const truth=Array.from({length:t-start+1},(_,k)=>trueAt(k+start,param));
 const values=lines.filter((x,i)=>!hidden.has(i)).flat().concat(reveal?truth:[]);
 let lo=Math.min(...values),hi=Math.max(...values);
 const intervals=h>162?4:3;
 const step=[.005,.01,.02,.025,.04,.05,.06,.08,.1,.15,.2,.25,.3,.4,.5,.6,.75,1,1.5,2,3,4].find(x=>(hi-lo)*1.1<=x*intervals)||4;
 const digits=step<.01||step===.025?3:2;
 const precision=step<.01?.001:step<.1?.01:.05;
 lo=Math.round(((lo+hi)/2-step*intervals/2)/precision)*precision;
 if(lo>Math.min(...values))lo=Math.min(...values);
 if(lo+step*intervals<hi)lo=hi-step*intervals;
 const x=k=>l+(k-start)/(end-start)*(r-l),y=v=>btm-(v-lo)/(step*intervals)*(btm-top);
 c.font='12px Consolas,monospace';c.fillStyle='#8795aa';c.textAlign='right';c.textBaseline='middle';
 for(let j=0;j<=intervals;j++){
  const val=lo+step*j, yy=Math.round(y(val))+.5;c.fillText(fmt(val,digits),l-10,yy);
  c.beginPath();c.setLineDash([3,4]);c.strokeStyle='#2a3547';c.moveTo(l,yy);c.lineTo(r,yy);c.stroke();
 }
 c.textAlign='center';
 const stride=Math.max(1,Math.ceil((end-start)/(w<440?5:10)));
 for(let k=end;k>=start;k-=stride)c.fillText(k,x(k),h-8);
 c.save();c.beginPath();c.rect(l-5,top-6,r-l+10,btm-top+12);c.clip();
 for(const e of lab.changes){
  if(e.t<start)continue;
  const xx=x(e.t);
  c.strokeStyle='#f7c475bc';c.setLineDash([4,4]);c.beginPath();c.moveTo(xx,top);c.lineTo(xx,btm);c.stroke();
  c.fillStyle='#f7c475';c.beginPath();c.moveTo(xx-4,top-4);c.lineTo(xx+4,top-4);c.lineTo(xx,top+2);c.fill();
 }
 const plot=(vals,col,dash=false)=>{
  c.beginPath();c.setLineDash(dash?[6,4]:[]);c.strokeStyle=col;c.lineJoin='round';c.lineCap='round';c.lineWidth=dash?1.1:1.85;
  vals.forEach((v,j)=>{
   const xx=x(start+j);if(!j)c.moveTo(xx,y(v));else{if(dash)c.lineTo(xx,y(vals[j-1]));c.lineTo(xx,y(v))}
  });c.stroke();c.setLineDash([]);
  if(!dash){
   c.fillStyle=col;
   vals.forEach((v,j)=>{
    if(j===vals.length-1||vals.length<=20){
     c.beginPath();c.arc(x(start+j),y(v),j===vals.length-1?3.2:1.85,0,2*Math.PI);c.fill();
    }
   });
  }
 };
 if(reveal)plot(truth,'#eee',true);
 lines.forEach((arr,i)=>{if(!hidden.has(i))plot(arr,palette[i])});
 c.restore();
 const box=$('readout');box.hidden=hoverX==null;
 if(hoverX!=null){
  const k=Math.max(start,Math.min(t,Math.round(start+(hoverX-l)/(r-l)*(end-start))));
  c.strokeStyle='#b1c2da88';c.setLineDash([2,3]);c.beginPath();c.moveTo(x(k),top);c.lineTo(x(k),btm);c.stroke();
  box.innerHTML=`<b>第 ${k} 轮 · ${param==='n'?'n':'G'}</b>`+lines.map((arr,i)=>hidden.has(i)?'':`<div class="spread"><span style="color:${palette[i]}">${names[i]}</span><b>${fmt(arr[k-start],4)}</b></div>`).join('')+(reveal?`<div class="spread">真值<b>${fmt(truth[k-start],3)}</b></div>`:'');
  box.style.left=Math.max(0,Math.min(w-box.offsetWidth,x(k)+(x(k)<w*.55?12:-box.offsetWidth-12)))+'px';
  box.style.top=(box.offsetHeight>h?h-box.offsetHeight:0)+'px';
 }
}
$('chart').onpointermove=e=>{hoverX=e.clientX-$('chart').getBoundingClientRect().left;drawPlot()};
$('chart').onpointerleave=()=>{hoverX=null;drawPlot()};
$('chart').onpointerdown=$('chart').onpointermove;
$('params').onclick=e=>{if(e.target.dataset.param){param=e.target.dataset.param;render()}};
function toast(txt){
 $('notice').textContent=txt;$('notice').hidden=false;
 clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('notice').hidden=true,3000)
}
function advance(v){
 const delta=Math.min(v,200-lab.t-frac);frac+=delta;cosmos.advance(delta,lab.law);
 if(frac>=1-1e-7){frac=Math.max(0,frac-1);lab.step();render();if(done())toast('预算已用尽 · 可查看对比结果')}
}
function run(ts){
 if(!lastFrame)lastFrame=ts;
 if(ts-lastFrame>=1000/32){
   if(running&&!modal.open&&!document.hidden&&!$('gravityLab').hidden){
   advance(Math.min(120,ts-lastFrame)*speed/3000);cosmos.draw();if(focusPlanet>=0)planetInfo();
  }
  lastFrame=ts;
 }
 requestAnimationFrame(run);
}
function setRun(v){running=v;controls()}
$('play').onclick=()=>done()?reset():setRun(!running);
$('step').onclick=()=>{if(done())return;setRun(false);advance(1-frac);cosmos.draw();planetInfo()};
$('speeds').onclick=e=>{if(e.target.dataset.speed){speed=+e.target.dataset.speed;controls()}};
$('tracks').onclick=()=>{
 cosmos.tracks=!cosmos.tracks;$('sky').classList.toggle('noTracks',!cosmos.tracks);
 $('tracks').setAttribute('aria-pressed',cosmos.tracks);cosmos.draw()
};
function zoom(){
 const on=document.body.classList.toggle('zoomed');$('expand').innerHTML=icon(on?'shrink':'expand');
 $('expand').title=on?'还原观测场':'放大观测场';$('expand').setAttribute('aria-label',$('expand').title);
 if(on)$('expand').focus();
}
$('expand').onclick=zoom;
document.addEventListener('keydown',e=>{
 if(modal.open||$('gravityLab').hidden)return;
 if(e.key==='Escape'&&document.body.classList.contains('zoomed'))zoom();
 if(e.code==='Space'&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();$('play').click()}
});
function open(title,symbol,html,width=520){
 $('dialogTitle').innerHTML=icon(symbol)+title;$('body').innerHTML=html;
 modal.style.width=`min(${width}px,94vw)`;
 modal.classList.remove('parallel');if(!modal.open)modal.showModal();$('body').scrollTop=0;
}
function close(){modal.close()}
$('close').onclick=close;
modal.addEventListener('click',e=>{
 if(e.target!==modal)return;const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()
});
function restart(t,discovery){
 lab=new GenesisEngine(baseSeed,{discovery});for(let j=0;j<t;j++)lab.step();
 running=false;frac=0;focusPlanet=-1;speed=1;param='n';reveal=false;hidden.clear();cosmos.reset(lab.law);setZoom(1);prepLegend();render();close();toast('已复位 · 点击播放或单步观测');
}
function reset(){
 open('重启实验','reset',`<p>当前模式为${lab.discovery?'公式探索':'参数反演'}。重启会清空本次观测、干预和预算记录，种子仍为 ${baseSeed}。</p>
 <div class="btns"><button class="secondary" id="fromZero">从第 0 轮开始</button><button class="gold" id="fromDemo">回到第 12 轮</button></div>`);
 $('fromZero').onclick=()=>restart(0,lab.discovery);$('fromDemo').onclick=()=>restart(12,lab.discovery);
}
$('mode').onclick=()=>{
 open('切换研究模式','orbit',`<div class="modeChoices"><button data-v="1" aria-pressed="${lab.discovery}"><b>公式探索</b><span>每轮探测三个距离。五位研究者从三条候选公式中选择假说，再估计 n 和 G。</span></button><button data-v="0" aria-pressed="${!lab.discovery}"><b>参数反演 · 经典版</b><span>研究者已知幂律形式，每轮测量两个距离，仅估计 n 和 G。</span></button></div>
 <p class="fine">切换会重新开始实验。若需保留当下的记录，请先导出 CSV。</p>
 <div class="btns"><button class="secondary" id="save">导出当前记录</button><button id="switchMode" class="gold" disabled>切换并从零开始</button></div>`);
 $('save').onclick=save;
 $('body').querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{
  const disc=!!+b.dataset.v;
  $('body').querySelectorAll('[data-v]').forEach(q=>q.setAttribute('aria-pressed',b===q));
  $('switchMode').disabled=disc===lab.discovery;
  $('switchMode').onclick=()=>restart(0,disc);
 });
};
$('reset').onclick=reset;
const pct=x=> +(x*100).toFixed(1)+'%';
function showGod(){
 const {n,g,noise}=lab.law;let kind=lab.law.kind;
 const range=(id,name,val,min,max,inc)=>`<label class="input"><span class="spread"><b>${name}</b><output class="output" id="out${id}"></output></span><input aria-label="${name}" id="${id}" type="range" value="${val}" min="${min}" max="${max}" step="${inc}"><span class="spread fine"><span>${id==='noise'?pct(min):min}</span><span>${id==='noise'?pct(max):max}</span></span></label>`;
 open('上帝面板','eye',`<div class="law"><div><div class="fine">当前 · ${kindName(kind)}</div><em>a = ${eq(lab.law,true)}</em></div><div style="text-align:right"><div class="fine">观测噪声</div><span class="level">${pct(noise)}</span></div></div>
 ${lab.discovery?kindChoices('truthKind',kind):''}
 <div class="presets"><button id="strong">逆立方引力</button><button id="heavy">G 设为 2</button><button id="storm">高噪声</button><button id="original">初始定律</button></div>
 ${range('n','衰减指数 n',n,1,3.5,.05)}
 ${range('g','引力系数 G',g,.5,2,.05)}
 ${range('noise','观测噪声 σ',noise,0,.15,.005)}
 <label class="truth"><input type="checkbox" id="truth" ${reveal?'checked':''}>在观测场和曲线图上显示真值</label>
 <p class="fine" id="effect" style="margin-top:12px"></p>
 <div class="btns"><button id="cancel" class="secondary">取消</button><button id="apply" class="gold"></button></div>`,560);
 const read=()=>({kind,n:+$('n').value,g:+$('g').value,noise:+$('noise').value});
 const diff=()=>kind!==lab.law.kind||['n','g','noise'].some(k=>Math.abs(read()[k]-lab.law[k])>1e-8);
 function display(){
  const d=read();$('outn').textContent=fmt(d.n);$('outg').textContent=fmt(d.g);$('outnoise').textContent=pct(d.noise);
  $('body').querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind===kind));
  $('apply').textContent=diff()?'改写并运行':'确认';
  $('apply').disabled=diff()&&done();
  $('effect').innerHTML=done()?'实验已结束。可切换真值显示，或重启实验后再干预。':diff()?`第 ${lab.t+1} 轮起　<strong>a = ${eq(d,true)}</strong>。研究者只收到新的读数。`:`当前第 ${lab.t} 轮。改写保留行星当前位置、速度和研究者已用预算。`;
 }
 function preset(nn,gg,ss,k=kind){kind=k;$('n').value=nn;$('g').value=gg;$('noise').value=ss;display()}
 $('strong').onclick=()=>preset(3,1,.035,'power');
 $('heavy').onclick=()=>preset(read().n,2,read().noise);
 $('storm').onclick=()=>preset(read().n,read().g,.14);
 $('original').onclick=()=>preset(2,1,.035,'power');
 $('body').querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{ kind=b.dataset.kind;display() });
 for(const id of ['n','g','noise'])$(id).oninput=display;
 display();
 $('cancel').onclick=close;
 $('apply').onclick=()=>{
  reveal=$('truth').checked;
  if(diff()&&!done()){
   lab.change(read());cosmos.setLaw(lab.law);running=true;frac=0;
   if(lab.discovery&&kind!==lab.changes.at(-1).before.kind)param='kind';
   toast(`已改写定律 · 第 ${lab.t+1} 轮生效`);
  }
  close();prepLegend();render();
 }
}
$('god').onclick=showGod;
$('help').onclick=()=>{
 open('实验指南','guide',`<div class="noticebox">试试「平行宇宙」。让 A 保持定律，B ${lab.discovery?'换成指数衰减':'改为逆立方引力'}。同步观察 24 轮，再比较两边有多少次能连续认对三轮。</div>
 <h3>你能修改什么？</h3><p>在「上帝面板」设置指数 n、强度 G 和测量噪声。改变公式时，行星保留原速度和位置。研究者不会收到通知。打开真值可看到实际公式和参考虚线。</p>
 <h3>公式探索与参数反演</h3><p>默认模式以幂律、指数衰减、软化幂律为候选，三种公式在 r = 1 时都有 a = G。每点预算购买一组三个距离的加速度读数。研究者通过各公式的对数线性关系独立拟合。面板限定了可设置的真值范围，估计值可以超出范围。经典模式固定为幂律，只测量两个距离。顶栏可切换模式。</p>
 <p>五组初始预算各 200 点，每轮测量 1 至 3 组，合并重复读数时取几何平均。σ 为对数读数的高斯噪声标准差。策略由本地算法模拟，F4SD 采用演示阈值。配对复验可以比较干预的影响，不能证明某一策略普遍更好。</p>
 <h3>怎样复盘？</h3><p>T 表示已完成轮数。默认从第 12 轮开始，可重启至第 0 轮。1× 时每轮约 3 秒。图例可显隐曲线，金色竖线标记干预。公式图中相同判断的线条略微错开。点击研究者查读数，完整日志可导出 CSV。刷新将重置状态。</p>
 <h3>星系观测</h3><p>点击行星查看速度和加速度，滚轮或加减键可缩放。初始圆轨道采用解析解，改变引力后用速度 Verlet 法积分，忽略行星间的引力。半径小于 0.24 时改用线性中心力。星体大小、空间和时间比例为演示设定，实验探针独立采样。</p>
 <div class="btns"><button class="secondary" id="goPair">${icon('branch')}平行宇宙</button><button class="gold" id="goGod">${icon('eye')}上帝面板</button></div>`,590);
 $('goGod').onclick=showGod;$('goPair').onclick=showPairs;
};
function showPairs(){
 GenesisParallel({lab,open,icon,fmt,eq,kindName,kindChoices,baseSeed,downloadCSV,names,palette,pct});
}
$('parallel').onclick=showPairs;
function detail(i){
 const a=lab.agents[i],h=a.history,record=h.findLast(x=>x.cost)||h[0];
 const facts=(name,val)=>`<div>${name}<b>${val}</b></div>`;
 const trig=a.archive?.length?`<p class="fine">归档过的旧解（n, G）　${a.archive.map(x=>`${kindName(x.kind)} (${fmt(x.n,3)}, ${fmt(x.g,3)})`).join('　')}</p>`:'';
 open(`${names[i]}的实验室`,'orbit',`<div class="infohead" style="--tone:${palette[i]}">${badge(i)}<div><b>${methods[i]} · ${a.state}</b><p class="desc">T+${tick(lab.t)}　${a.note}</p></div></div>
 <p>${lab.discovery?methods2[i]:descriptions[i]}</p>
 ${lab.discovery?'<div class="subeq">'+kindName(a.kind)+'　a = '+eq(a,true)+'</div>':''}
 <div class="facts">${facts('估计指数 n',fmt(a.n,4))}${facts('估计系数 G',fmt(a.g,4))}${facts('已用预算',(200-a.budget)+' / 200')}</div>${trig}
 ${record.cost&&lab.discovery?`<h3>第 ${record.t} 轮的三点探测</h3><p class="desc">半径 ${fmt(record.r1,4)}、1、${fmt(record.r2,4)}，对应加速度 ${measurement(record.a1)}、${measurement(record.a0)}、${measurement(record.a2)}。以${kindName(record.kind)}为假说，单轮拟合 n = ${fmt(record.obsN,4)}，G = ${fmt(record.obsG,4)}。</p>`:record.cost?`<h3>第 ${record.t} 轮的两次探测</h3><p class="desc">半径 ${fmt(record.r1,4)} 和 ${fmt(record.r2,4)}，对应读数 ${fmt(record.a1,4)} 和 ${fmt(record.a2,4)}。单轮推算 n 为 ${fmt(record.obsN,4)}，G 为 ${fmt(record.obsG,4)}。</p><p class="fine">单轮计算采用 n = ln(a₁ / a₂) / ln(r₂ / r₁)，G = √(a₁a₂)。策略结合历史数据后得到下方估计。</p>`:''}
 <h3>观测记录</h3>
 <div class="scroller"><table><thead><tr><th>轮次</th>${lab.discovery?'<th>公式</th>':''}<th>单轮 n</th><th>单轮 G</th><th>估计 n</th><th>估计 G</th><th>花费</th><th>判断</th></tr></thead><tbody>${h.slice().reverse().filter(x=>x.cost||x.t===0).map(x=>`<tr><td>${x.t}</td>${lab.discovery?`<td>${kindName(x.kind)}</td>`:""}<td>${fmt(x.obsN,3)}</td><td>${fmt(x.obsG,3)}</td><td style="color:${palette[i]}">${fmt(x.n,3)}</td><td>${fmt(x.g,3)}</td><td>${x.cost}</td><td>${x.state}</td></tr>`).join('')}</tbody></table></div>
 <div class="btns"><button class="secondary" id="solo">查看个人日志</button><button class="gold" id="back">返回观测场</button></div>`,650);
 $('back').onclick=close;$('solo').onclick=()=>logs(i);
}
function save(){
 const rows=[['轮次','研究者','种子','模式','真实公式','真实n','真实G','噪声σ','半径1','半径2','加速度1','中心读数(r=1)','加速度2','观测n','观测G','估计公式','估计n','估计G','本轮费用','剩余预算','状态','记录','轮后干预']];
 for(let t=0;t<=lab.t;t++){
  const mods=lab.changes.filter(z=>z.t===t).map(({after:a})=>`${a.kind} n=${a.n} G=${a.g} σ=${a.noise}`).join(' → ');
  lab.agents.forEach((a,i)=>{
   const x=a.history[t];
   rows.push([t,names[i],baseSeed,lab.discovery?'公式探索':'参数反演',trueAt(t,'kind'),trueAt(t,'n'),trueAt(t,'g'),trueAt(t,'noise'),x.r1,x.r2,x.a1,x.a0,x.a2,x.obsN,x.obsG,x.kind,x.n,x.g,x.cost,x.budget,x.state,x.note,mods]);
  })
 }
 downloadCSV(`Genesis-${baseSeed}-T${tick(lab.t)}.csv`,rows);
}
function logs(i=-1){
 open('全部实验日志','log',`<div class="spread"><select id="which" aria-label="筛选研究者"><option value="-1">全部研究者</option>${names.map((n,j)=>`<option value="${j}" ${i===j?'selected':''}>${n}</option>`).join('')}</select><button class="secondary" id="save">${icon('save')}导出 CSV</button></div><p class="fine" style="margin-top:10px">逆序展示。导出文件包含所有研究者的原始数据、真值与干预。</p><div id="timeline" class="timeline"></div><button class="smallbtn morelog" id="more">加载更早的记录</button>`,620);
 $('which').onchange=()=>logs(+$('which').value);$('save').onclick=save;
 const list=entries(false,i);let offset=0;
 $('more').onclick=()=>{$('timeline').insertAdjacentHTML('beforeend',list.slice(offset,offset+40).join(''));offset+=40;$('more').hidden=offset>=list.length};
 $('more').click()
}
$('all').onclick=()=>logs();
function compare(){
 const {n,g}=lab.law,a0=lab.changes.at(-1)?.t||0;
 const rows=lab.agents.map((a,i)=>{
  let first=null,hit=null,streak=0;
  for(const z of a.history.slice(a0+1)){
   const ok=z.cost&&z.kind===lab.law.kind&&Math.abs(z.n-n)<=.08+1e-12&&Math.abs(z.g/g-1)<=.06+1e-12;
   if(ok&&!first)first=z.t-a0;
   streak=ok?streak+1:0;
   if(streak===3){hit=z.t-a0;break}
  }
  const paid=a.history[a0].budget-(hit?a.history[a0+hit].budget:a.budget);
  const error=100*Math.max(...[.5,1,2].map(r=>Math.abs(GenesisEngine.acceleration(a,r)/GenesisEngine.acceleration(lab.law,r)-1)));
  return {i,first,hit,paid,error};
 });
 const wins=rows.filter(r=>r.hit).sort((a,b)=>a.hit-b.hit||a.paid-b.paid);
 const first=wins[0],leaders=first?wins.filter(x=>x.hit===first.hit).map(x=>names[x.i]).join('、'):'';
 const prior=lab.changes.length>0;
 const title=first?`最先连续达标的是 ${leaders}，用了 ${first.hit} 轮。`:lab.t-a0<3?'再观测 '+(3-lab.t+a0)+' 轮，才有可能确认连续达标。':'本阶段尚无研究者连续三轮达标。';
 open('对比结果','chart',`<div class="noticebox">${title}</div>
 <h3>${prior?'最近一次改写后':'初始定律下'} · 已观测 ${lab.t-a0} 轮</h3>
 <p class="desc">首次达标要求公式类型正确、n 的绝对误差 ≤ 0.08 且 G 的相对误差 ≤ 6%。连续三次实际测量达标后，记下确认轮次与累计花费。每次改写后重新计数。</p>
 <div class="scroller"><table><thead><tr><th>研究者</th><th>首次达标</th><th>确认用时</th><th>花费</th><th>当前误差</th></tr></thead><tbody>
 ${rows.map(r=>`<tr><td style="color:${palette[r.i]}">${names[r.i]}</td><td>${r.first?r.first+' 轮':'—'}</td><td>${r.hit?r.hit+' 轮':'—'}</td><td>${r.paid} 点</td><td>${fmt(r.error,1)}%</td></tr>`).join('')}</tbody></table></div>
 <p class="fine">花费统计到确认时，未确认的统计到当前轮。当前误差取半径 0.5、1、2 处的最大加速度相对误差。确认记录不随之后的波动撤销。</p>
 <h3>干预记录</h3>
 ${prior?lab.changes.slice().reverse().map(e=>`<p class="desc">第 ${e.t} 轮后　${['kind','n','g','noise'].filter(k=>e.before[k]!==e.after[k]).map(k=>k==='kind'?kindName(e.before[k])+' → '+kindName(e.after[k]):`${k==='noise'?'σ':k==='g'?'G':'n'}　${k==='noise'?pct(e.before[k]):fmt(e.before[k])} → ${k==='noise'?pct(e.after[k]):fmt(e.after[k])}`).join('　')}</p>`).join(''):'<p class="desc">还没有改写定律。可以尝试突然改变引力指数，观察各策略的适应速度。</p>'}
 <div class="btns"><button class="secondary" id="save">${icon('save')}导出 CSV</button><button class="gold" id="goGod">${icon('eye')}上帝面板</button></div>`,630);
 $('save').onclick=save;$('goGod').onclick=showGod;
}
$('compare').onclick=compare;

new ResizeObserver(()=>{cosmos.resize();drawPlot();stream()}).observe($('sky'));
new ResizeObserver(()=>{drawPlot();stream()}).observe($('plot'));
for(let j=0;j<12;j++)lab.step();
cosmos.reset(lab.law);cosmos.resize();setZoom(1);prepLegend();render();requestAnimationFrame(run);
installMicro({icon,open,close,downloadCSV,names,palette,badge});
})();
