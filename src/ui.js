(function(){
'use strict';
const $=id=>document.getElementById(id);
const paths={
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
let lab=new GenesisEngine(42), running=!matchMedia('(prefers-reduced-motion: reduce)').matches, speed=1,param='n',reveal=false, frac=0,focusPlanet=-1;
const hidden=new Set(), modal=$('dialog');
const targets=Array.from({length:4},(_,i)=>{
 const b=document.createElement('button');b.className='planet';b.innerHTML=`<span>P-0${i+1}</span>`;b.setAttribute('aria-label',`查看行星 P-0${i+1}`);
 b.onclick=()=>{focusPlanet=focusPlanet===i?-1:i;planetInfo()};$('targets').appendChild(b);return b;
});
const cosmos=new Cosmos($('world'),targets);
function planetInfo(){
 const i=focusPlanet;
 targets.forEach((b,j)=>b.classList.toggle('active',j===i));
 $('planetTip').hidden=i<0;if(i<0||!cosmos.positions[i])return;
 const r=cosmos.positions[i].d,a=lab.law.g/r**lab.law.n;
 $('planetTip').innerHTML=`<b>P-0${i+1} · 圆轨道</b><br>半径　 ${r.toFixed(2)}<br>速度　 ${fmt(Math.sqrt(a*r),3)}<br>加速度 ${fmt(a,3)}<br>周期　 ${fmt(2*Math.PI*Math.sqrt(r/a))}<br><span style="color:#8292a9">归一化单位 · 示意</span>`;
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
 $('equation').innerHTML=reveal?`<span class="reveal">a = ${fmt(lab.law.g)} / r<sup>${fmt(lab.law.n)}</sup></span>`:'a = G / r<sup>n</sup>';
 $('equation').classList.toggle('show',reveal);
 $('inferred').textContent='推断 '+(param==='n'?'n':'G');
 $('params').querySelectorAll('button').forEach(b=>{b.classList.toggle('on',b.dataset.param===param);b.setAttribute('aria-pressed',b.dataset.param===param)});
 lab.agents.forEach((a,i)=>{
  const b=$('mem'+i);
  b.querySelector('.val').textContent=fmt(a[param],3);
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
function drawPlot(){
 const cv=$('chart'),w=cv.clientWidth,h=cv.clientHeight;if(w<40||h<40)return;
 const c=cv.getContext('2d'),dpr=Math.min(2,devicePixelRatio||1);
 cv.width=w*dpr;cv.height=h*dpr;c.scale(dpr,dpr);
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
  if(running&&!modal.open&&!document.hidden){
   advance(Math.min(120,ts-lastFrame)*speed/3000);cosmos.draw();
  }
  lastFrame=ts;
 }
 requestAnimationFrame(run);
}
function setRun(v){running=v;controls()}
$('play').onclick=()=>done()?reset():setRun(!running);
$('step').onclick=()=>{if(done())return;setRun(false);advance(1-frac);cosmos.draw()};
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
 if(modal.open)return;
 if(e.key==='Escape'&&document.body.classList.contains('zoomed'))zoom();
 if(e.code==='Space'&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();$('play').click()}
});
function open(title,symbol,html,width=520){
 $('dialogTitle').innerHTML=icon(symbol)+title;$('body').innerHTML=html;
 modal.style.width=`min(${width}px,94vw)`;
 if(!modal.open)modal.showModal();$('body').scrollTop=0;
}
function close(){modal.close()}
$('close').onclick=close;
modal.addEventListener('click',e=>{
 if(e.target!==modal)return;const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()
});
function reset(){
 open('重启实验','reset',`<p>本次的观测、干预和预算记录将清空。相同种子与相同轮次的操作可复现读数。</p>
 <div class="btns"><button class="secondary" id="fromZero">从第 0 轮开始</button><button class="gold" id="fromDemo">回到第 12 轮</button></div>`);
 const again=t=>{
  lab=new GenesisEngine(42);for(let j=0;j<t;j++)lab.step();
  running=false;frac=0;focusPlanet=-1;speed=1;param='n';reveal=false;hidden.clear();cosmos.reset();prepLegend();cosmos.draw();render();close();toast('已复位 · 点击播放或单步观测')
 };
 $('fromZero').onclick=()=>again(0);$('fromDemo').onclick=()=>again(12);
}
$('reset').onclick=reset;

const pct=x=> +(x*100).toFixed(1)+'%';
function showGod(){
 const {n,g,noise}=lab.law;
 const range=(id,name,val,min,max,inc)=>`<label class="input"><span class="spread"><b>${name}</b><output class="output" id="out${id}"></output></span><input id="${id}" type="range" value="${val}" min="${min}" max="${max}" step="${inc}"><span class="spread fine"><span>${id==='noise'?pct(min):min}</span><span>${id==='noise'?pct(max):max}</span></span></label>`;
 open('上帝面板','eye',`<div class="law"><div><div class="fine">当前真实定律</div><em>a = ${fmt(g)} / r<sup>${fmt(n)}</sup></em></div><div style="text-align:right"><div class="fine">观测噪声</div><span class="level">${pct(noise)}</span></div></div>
 <div class="presets"><button id="strong">逆立方引力</button><button id="heavy">引力加倍</button><button id="storm">高噪声</button><button id="original">初始定律</button></div>
 ${range('n','引力指数 n',n,1,3.5,.05)}
 ${range('g','引力系数 G',g,.5,2,.05)}
 ${range('noise','观测噪声 σ',noise,0,.15,.005)}
 <div class="line"></div>
 <label class="truth"><input type="checkbox" id="truth" ${reveal?'checked':''}>在观测场和曲线图上显示真值</label>
 <p class="fine" id="effect" style="margin-top:12px"></p>
 <div class="btns"><button id="cancel" class="secondary">取消</button><button id="apply" class="gold"></button></div>`);
 const read=()=>({n:+$('n').value,g:+$('g').value,noise:+$('noise').value});
 const diff=()=>Object.entries(read()).some(([key,v])=>Math.abs(v-lab.law[key])>1e-8);
 function display(){
  const d=read();$('outn').textContent=fmt(d.n);$('outg').textContent=fmt(d.g);$('outnoise').textContent=pct(d.noise);
  $('apply').textContent=diff()?'改写并运行':'确认';
  $('apply').disabled=diff()&&done();
  $('effect').textContent=done()?'实验已结束。可切换真值显示，或重启实验后再干预。':`模拟在第 ${lab.t} 轮后暂停。${diff()?'新参数将从第 '+(lab.t+1)+' 轮开始生效。':''}研究者只能看到读数，已花费的预算不会恢复。`;
 }
 function preset(nn,gg,ss){$('n').value=nn;$('g').value=gg;$('noise').value=ss;display()}
 $('strong').onclick=()=>preset(3,1,.035);
 $('heavy').onclick=()=>preset(n,2,noise);
 $('storm').onclick=()=>preset(n,g,.14);
 $('original').onclick=()=>preset(2,1,.035);
 for(const id of ['n','g','noise'])$(id).oninput=display;
 display();
 $('cancel').onclick=close;
 $('apply').onclick=()=>{
  reveal=$('truth').checked;
  if(diff()&&!done()){
   lab.change(read());running=true;frac=0;
   toast(`已改写定律 · 第 ${lab.t+1} 轮生效`);
  }
  close();prepLegend();render();
 }
}
$('god').onclick=showGod;
$('help').onclick=()=>open('实验指南','guide',`<div class="noticebox">先打开「上帝面板」，选「逆立方引力」，勾选显示真值，再点「改写并运行」。看五条线如何追赶新定律，随后查看「对比结果」。</div>
 <h3>观察什么？</h3><p>四颗行星围绕同一颗恒星运动。真实加速度遵循 <strong>a = G / rⁿ</strong>。距离越远，引力指数 n 的作用越明显。G 决定整体强度。五种策略知道公式的形式，只能从实验中估计 n 与 G。</p>
 <h3>如何操作？</h3><p>页面从已观测 12 轮的示例开始。T 表示已完成轮数。1× 下每轮约 3 秒。按暂停键后可单步推进。点击行星查看轨道参数，点击研究者查看测量记录。重启时可以回到第 0 轮。</p>
 <p>切换指数或系数可同时更新研究团队和曲线。点击图例显隐曲线，移到图上可查数值。运行到第 8 轮后，图表略去最初的猜想和前两轮，最多展示最近 49 轮。金色竖线标出干预时刻。对话框打开时暂停计时。</p>
 <h3>每次实验花费多少？</h3><p>每组初始有 200 点预算。每点购买一对半径互为倒数的加速度读数，单轮可重复 1 至 3 次，取几何平均。噪声 σ 是对数读数的高斯标准差。研究者按各自策略选择半径、次数与更新规则，均不知道干预时刻和实际噪声。</p>
 <h3>模拟边界</h3><p>五位研究者由本地算法模拟，称呼代表方法灵感。F4SD 使用演示性阈值。各组起始猜想、测量与预算消耗不同，结果不能证明某种方法普遍更优。</p>
 <p>观测场按归一化圆轨道角速度 √(G / rⁿ⁺¹) 演示。改写后按原半径重设圆轨道速度。行星大小与时间经过缩放，探针独立取样。行星查看器展示理想值。</p>
 <p class="fine">种子 42 · 离线运行 · 刷新会重置。完整日志可导出含真值的 CSV。</p>
 <div class="btns"><button class="gold" id="goGod">${icon('eye')}打开上帝面板</button></div>`,570);
$('help').addEventListener('click',()=>{$('goGod').onclick=showGod});
function detail(i){
 const a=lab.agents[i],h=a.history,record=h.findLast(x=>x.cost)||h[0];
 const facts=(name,val)=>`<div>${name}<b>${val}</b></div>`;
 const trig=a.archive?.length?`<p class="fine">归档过的旧解（n, G）　${a.archive.map(x=>`(${fmt(x.n,3)}, ${fmt(x.g,3)})`).join('　')}</p>`:'';
 open(`${names[i]}的实验室`,'orbit',`<div class="infohead" style="--tone:${palette[i]}">${badge(i)}<div><b>${methods[i]} · ${a.state}</b><p class="desc">T+${tick(lab.t)}　${a.note}</p></div></div>
 <p>${descriptions[i]}</p>
 <div class="facts">${facts('估计指数 n',fmt(a.n,4))}${facts('估计系数 G',fmt(a.g,4))}${facts('已用预算',(200-a.budget)+' / 200')}</div>${trig}
 ${record.cost?`<h3>第 ${record.t} 轮的两次探测</h3><p class="desc">半径 ${fmt(record.r1,4)} 和 ${fmt(record.r2,4)}，对应读数 ${fmt(record.a1,4)} 和 ${fmt(record.a2,4)}。单轮推算 n 为 ${fmt(record.obsN,4)}，G 为 ${fmt(record.obsG,4)}。</p><p class="fine">单轮计算采用 n = ln(a₁ / a₂) / ln(r₂ / r₁)，G = √(a₁a₂)。策略结合历史数据后得到下方估计。</p>`:''}
 <h3>观测记录</h3>
 <div class="scroller"><table><thead><tr><th>轮次</th><th>实测 n</th><th>实测 G</th><th>估计 n</th><th>估计 G</th><th>花费</th><th>判断</th></tr></thead><tbody>${h.slice().reverse().filter(x=>x.cost||x.t===0).map(x=>`<tr><td>${x.t}</td><td>${fmt(x.obsN,3)}</td><td>${fmt(x.obsG,3)}</td><td style="color:${palette[i]}">${fmt(x.n,3)}</td><td>${fmt(x.g,3)}</td><td>${x.cost}</td><td>${x.state}</td></tr>`).join('')}</tbody></table></div>
 <div class="btns"><button class="secondary" id="solo">查看个人日志</button><button class="gold" id="back">返回观测场</button></div>`,650);
 $('back').onclick=close;$('solo').onclick=()=>logs(i);
}
function save(){
 const q=['轮次,研究者,种子,真实n,真实G,噪声σ,半径1,半径2,加速度1,加速度2,观测n,观测G,估计n,估计G,本轮费用,剩余预算,状态,记录,轮后干预'];
 for(let t=0;t<=lab.t;t++){
  const mods=lab.changes.filter(z=>z.t===t).map(({after:a})=>`n=${a.n} G=${a.g} σ=${a.noise}`).join(' → ');
  lab.agents.forEach((a,i)=>{
   const x=a.history[t];
   q.push([t,names[i],42,trueAt(t,'n'),trueAt(t,'g'),trueAt(t,'noise'),x.r1,x.r2,x.a1,x.a2,x.obsN,x.obsG,x.n,x.g,x.cost,x.budget,x.state,x.note,mods].join(','));
  })
 }
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+q.join('\r\n')],{type:'text/csv;charset=utf-8'}));
 a.download=`Genesis-42-T${tick(lab.t)}.csv`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2500);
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
   const ok=z.cost&&Math.abs(z.n-n)<=.08&&Math.abs(z.g/g-1)<=.06;
   if(ok&&!first)first=z.t-a0;
   streak=ok?streak+1:0;
   if(streak===3){hit=z.t-a0;break}
  }
  const paid=a.history[a0].budget-(hit?a.history[a0+hit].budget:a.budget);
  const error=100*Math.max(...[.5,1,2].map(r=>Math.abs((a.g/g)*r**(n-a.n)-1)));
  return {i,first,hit,paid,error};
 });
 const wins=rows.filter(r=>r.hit).sort((a,b)=>a.hit-b.hit||a.paid-b.paid);
 const first=wins[0],leaders=first?wins.filter(x=>x.hit===first.hit).map(x=>names[x.i]).join('、'):'';
 const prior=lab.changes.length>0;
 const title=first?`最先连续达标的是 ${leaders}，用了 ${first.hit} 轮。`:lab.t-a0<3?'再观测 '+(3-lab.t+a0)+' 轮，才有可能确认连续达标。':'本阶段尚无研究者连续三轮达标。';
 open('对比结果','chart',`<div class="noticebox">${title}</div>
 <h3>${prior?'最近一次改写后':'初始定律下'} · 已观测 ${lab.t-a0} 轮</h3>
 <p class="desc">首次达标要求 n 的绝对误差 ≤ 0.08 且 G 的相对误差 ≤ 6%。连续三次实际测量达标后，记下确认轮次与累计花费。每次改写后重新计数。</p>
 <div class="scroller"><table><thead><tr><th>研究者</th><th>首次达标</th><th>确认用时</th><th>花费</th><th>当前误差</th></tr></thead><tbody>
 ${rows.map(r=>`<tr><td style="color:${palette[r.i]}">${names[r.i]}</td><td>${r.first?r.first+' 轮':'—'}</td><td>${r.hit?r.hit+' 轮':'—'}</td><td>${r.paid} 点</td><td>${fmt(r.error,1)}%</td></tr>`).join('')}</tbody></table></div>
 <p class="fine">花费统计到确认时，未确认的统计到当前轮。当前误差取半径 0.5、1、2 处的最大加速度相对误差。确认记录不随之后的波动撤销。</p>
 <h3>干预记录</h3>
 ${prior?lab.changes.slice().reverse().map(e=>`<p class="desc">第 ${e.t} 轮后　${['n','g','noise'].filter(k=>e.before[k]!==e.after[k]).map(k=>`${k==='noise'?'σ':k==='g'?'G':'n'}　${k==='noise'?pct(e.before[k]):fmt(e.before[k])} → ${k==='noise'?pct(e.after[k]):fmt(e.after[k])}`).join('　')}</p>`).join(''):'<p class="desc">还没有改写定律。可以尝试突然改变引力指数，观察各策略的适应速度。</p>'}
 <div class="btns"><button class="secondary" id="save">${icon('save')}导出 CSV</button><button class="gold" id="goGod">${icon('eye')}上帝面板</button></div>`,630);
 $('save').onclick=save;$('goGod').onclick=showGod;
}
$('compare').onclick=compare;

new ResizeObserver(()=>{cosmos.resize();drawPlot();stream()}).observe($('sky'));
new ResizeObserver(()=>{drawPlot();stream()}).observe($('plot'));
for(let j=0;j<12;j++)lab.step();
cosmos.resize();prepLegend();render();requestAnimationFrame(run);
})();
