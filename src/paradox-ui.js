globalThis.installParadox=function(options){
'use strict';
const {icon,badge,names,palette,open,close,downloadCSV}=options;
const $=id=>document.getElementById(id),dialog=$('dialog'),canvas=$('dreamSky'),chart=$('pChart');
const {DreamView,timeline,beatAt}=ParadoxView,view=new DreamView(canvas);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const labels={pulse:'脉冲',look:'观测造星',echo:'跨界回声',future:'未来预兆',ghost:'真空记忆',custom:'自造法则'};
const eventName=e=>`${e.side} ${e.kind==='look'?'观测':'脉冲'}`;
const when={look:'观测',pulse:'脉冲'},where={same:'本宇宙',other:'另一宇宙',both:'两个宇宙'},what={flare:'闪耀',dark:'变暗',star:'诞生恒星'};
const laws=[
 ['future','clock','倒置因果','爆发前 8 拍，光就到了。'],
 ['look','eye','观测创世','每看一眼，宇宙就多一颗恒星。'],
 ['echo','paradox','互为梦境','每隔 5 拍，波动传入另一个宇宙。'],
 ['ghost','ghost','真空记忆','抹去事件，仍在原处留下余光。'],
 ['custom','star','自造法则','']
];
const initial=()=>({
 t:8,side:'A',rules:{future:true,look:true,echo:true,ghost:true},
 events:[{id:1,t:16,side:'A',kind:'pulse'},{id:2,t:24,side:'B',kind:'look'},
         {id:3,t:35,side:'B',kind:'pulse'},{id:4,t:47,side:'A',kind:'look'}],
 ghosts:[],next:5,custom:{on:false,when:'look',delta:-4,where:'other',what:'dark'}
});
const history=[];
let state=initial(),data,active=false,running=!reduce,clock=0,elapsed=0,last=0,frame=0,flash=null,notice,details;
const delayText=n=>!n?'同时':`${n<0?'前':'后'} ${Math.abs(n)} 拍`;
const sentence=k=>`${when[k.when]}${delayText(k.delta)}，${where[k.where]}${what[k.what]}。`;
const time=n=>String(n).padStart(2,'0');
const signed=v=>(v>=0?'+':'')+v.toFixed(1);
const enabled=k=>k==='custom'?state.custom.on:state.rules[k];
function notify(str){
 clearTimeout(notice);$('pNotice').hidden=!str;$('pNotice').textContent=str;
 if(str)notice=setTimeout(()=>{$('pNotice').hidden=true},3200)
}
function renderControls(){
 const run=$('pRun');
 run.innerHTML=icon(running?'pause':'play');run.title=running?'暂停时间线':'播放时间线';run.setAttribute('aria-label',run.title);
 $('pUndo').disabled=!history.length;
 $('pFire').disabled=state.t>55;
 $('pFire').title=state.t>55?'请回到第 55 拍或更早':`在第 ${state.t+8} 拍向 ${state.side} 发出脉冲`;
 $('pLook').title=`现在观测 ${state.side} 宇宙`;
 for(const b of $('pSides').children)b.setAttribute('aria-pressed',b.dataset.side===state.side)
}
function draw(){view.draw(data,state,clock,flash)}
function topCauses(){
 return data.causes[state.t].slice().sort((a,b)=>Math.abs(b.value)-Math.abs(a.value))
}
function read(){
 const t=state.t;
 $('beat').textContent=`第 ${time(t)} 拍`;
 $('lumA').querySelector('b').textContent=data.a[t].toFixed(1);
 $('lumB').querySelector('b').textContent=data.b[t].toFixed(1);
 $('pEvents').textContent=`事件簿 · ${state.events.length}`;
 const cause=topCauses()[0];
 const note=cause?`${cause.side} ${labels[cause.type]} ${signed(cause.value)}　← 第 ${cause.source.t} 拍 ${eventName(cause.source)}`:
 (t<=55?'此刻仅有背景光。试着在 8 拍后引爆。':'此刻仅有背景光。拖动时间线回溯。');
 $('pExplain').innerHTML=`<span>第 ${time(t)} 拍</span><b>${note}</b>${icon('right')}`;
 details=paradoxObservers(data,t);
 details.forEach(([method,result],i)=>{
  const el=$('pWho'+i);el.querySelector('small').textContent=method;el.querySelector('strong').textContent=result
 });
 renderControls();timeline(chart,data,state);draw()
}
function compute(){
 data=ParadoxModel.simulate(state);
 for(const [key] of laws)$('law-'+key).setAttribute('aria-checked',enabled(key));
 $('pEdit').querySelector('small').textContent=sentence(state.custom);
 read()
}
function stop(){running=false;elapsed=0;flash=null;notify('')}
function change(fn,msg){
 history.push(JSON.stringify(state));if(history.length>48)history.shift();
 stop();fn();if(active)compute();
 if(msg)notify(msg)
}
function seek(t){
 stop();state.t=Math.max(0,Math.min(63,t));read()
}
function tick(ts){
 if(!active)return;
 frame=requestAnimationFrame(tick);
 if(dialog.open||document.hidden||(!running&&!flash)){last=ts;return}
 if(ts-last<33)return;
 const dt=Math.min(.15,(ts-last)/1000);last=ts;
 if(flash&&(flash.age+=dt*1.6)>=1)flash=null;
 if(running){
  if(!reduce)clock+=dt;
  elapsed+=dt;
  if(elapsed>=.83){
   elapsed-=.83;state.t=(state.t+1)%64;read();return
  }
 }
 if(!reduce)draw()
}
function zoom(){
 const full=document.body.classList.toggle('dreamFull');
 $('dreamZoom').innerHTML=icon(full?'shrink':'expand');
 $('dreamZoom').setAttribute('aria-label',full?'还原双生宇宙':'放大双生宇宙')
}
function activate(on){
 if(!on&&document.body.classList.contains('dreamFull'))zoom();
 active=on;$('paradoxLab').hidden=!on;
 if(frame)cancelAnimationFrame(frame);
 if(!on){notify('');return}
 compute();last=performance.now();frame=requestAnimationFrame(tick)
}
const maxEvents=32;
function recordPulse(side,t){
 if(state.events.length>=maxEvents)return null;
 const pulse={side,t,kind:'pulse',id:state.next};
 change(()=>{
  state.side=side;state.t=t;state.next++;state.events.push(pulse)
 });
 return {...pulse}
}
function create(kind,side=state.side){
 const t=state.t+(kind==='pulse'?8:0);
 if(t>63)return;
 if(state.events.length>=maxEvents){notify('事件已满，请在事件簿里抹去一些事件');return}
 const old=data.a[state.t]+data.b[state.t];
 change(()=>{
  state.side=side;state.events.push({t,side,kind,id:state.next++});
  if(!reduce)flash={side,age:0}
 });
 const diff=data.a[state.t]+data.b[state.t]-old;
 notify(`${kind==='look'?`观测了 ${side}`:`第 ${t} 拍将引爆 ${side}`} · 此刻总光度${Math.abs(diff)<.001?'不变':' '+signed(diff)}`)
}
$('pLook').onclick=()=>create('look');
$('pFire').onclick=()=>create('pulse');
canvas.onclick=e=>create('look',e.clientX-canvas.getBoundingClientRect().left<canvas.clientWidth/2?'A':'B');
$('pSides').onclick=e=>{
 const b=e.target.closest('button');if(b){state.side=b.dataset.side;renderControls()}
};
$('dreamZoom').onclick=zoom;
$('pRun').onclick=()=>{running=!running;notify('');renderControls()};
$('pRewind').onclick=()=>seek(0);
$('pStep').onclick=()=>seek((state.t+1)%64);
$('pUndo').onclick=()=>{
 if(!history.length)return;
 stop();state=JSON.parse(history.pop());compute();notify('已撤销上次改写')
};
$('pReset').onclick=()=>change(()=>{state=initial()},'已恢复初始法则和四个事件');
function scrub(e){seek(beatAt(chart,e.clientX))}
chart.onpointerdown=e=>{chart.setPointerCapture(e.pointerId);scrub(e)};
chart.onpointermove=e=>{if(chart.hasPointerCapture(e.pointerId))scrub(e)};
chart.onkeydown=e=>{
 const t=state.t,keys={Home:0,End:63,ArrowLeft:t-1,ArrowRight:t+1,ArrowUp:t+1,ArrowDown:t-1};
 if(Object.hasOwn(keys,e.key)){e.preventDefault();seek(keys[e.key])}
};
document.addEventListener('keydown',e=>{
 if(!active||dialog.open)return;
 if(e.key==='Escape'&&document.body.classList.contains('dreamFull'))zoom();
 if(e.code==='Space'&&!['BUTTON','INPUT','SELECT'].includes(e.target.tagName)){e.preventDefault();$('pRun').click()}
});
new ResizeObserver(()=>{if(active)draw()}).observe(canvas);
new ResizeObserver(()=>{if(active)timeline(chart,data,state)}).observe(chart);
$('pLaws').innerHTML=laws.map(([key,symbol,title,description])=>{
 const sw=`<button class="pSwitch" role="switch" aria-label="${title}" id="law-${key}"><i></i></button>`;
 const copy=`<span class="pGlyph">${icon(symbol)}</span><span class="pText"><b>${title}${key==='custom'?` <em>编辑 ${icon('right')}</em>`:''}</b><small>${description}</small></span>`;
 return `<div class="pLaw" data-key="${key}">${key==='custom'?`<button id="pEdit">${copy}</button>`:`<label for="law-${key}">${copy}</label>`}${sw}</div>`
}).join('');
for(const [key] of laws)$('law-'+key).onclick=()=>change(()=>{
 if(key==='custom')state.custom.on=!state.custom.on;else state.rules[key]=!state.rules[key]
});
const pick=list=>list[Math.floor(Math.random()*list.length)];
$('pDice').onclick=()=>change(()=>{
 for(const k of Object.keys(state.rules))state.rules[k]=Math.random()>.42;
 let k;
 do{k={on:true,when:pick(Object.keys(when)),delta:pick([-12,-8,-5,-3,0,3,5,8]),where:pick(Object.keys(where)),what:pick(Object.keys(what))}}
 while(sentence(k)===sentence(state.custom));
 state.custom=k
},'事件不变，已按新法则重算 64 拍');
$('pEdit').onclick=()=>{
 const k={...state.custom};
 function field(id,label,list){
  return `<label>${label}<select id="${id}">${Object.entries(list).map(([a,b])=>`<option value="${a}">${b}</option>`).join('')}</select></label>`
 }
 open('自造一条法则','star',`<div id="pPreview"></div>
 <div id="pFields">${field('pWhen','触发事件',when)}${field('pWhere','作用范围',where)}${field('pWhat','发生什么',what)}</div>
 <label class="pDelta">时间偏移 <input type="range" id="pDelta" min="-12" max="12" step="1" value="${k.delta}"><output id="pDelay"></output></label>
 <p class="fine">向左拉，让结果先于原因出现。闪耀与变暗分别增加或减去 40 点光度，随后衰减。恒星从诞生那一拍起持续增加 12 点光度。只计算第 0 至 63 拍内的部分。</p>
 <div class="btns"><button class="secondary" id="pCancel">取消</button><button class="gold" id="pApply">写入宇宙</button></div>`,518);
 function preview(){$('pPreview').textContent=sentence(k);$('pDelay').textContent=delayText(k.delta)}
 for(const [key,id] of [['when','pWhen'],['where','pWhere'],['what','pWhat'],['delta','pDelta']]){
  $(id).value=k[key];$(id).oninput=()=>{k[key]=key==='delta'?Number($(id).value):$(id).value;preview()}
 }
 $('pCancel').onclick=close;
 $('pApply').onclick=()=>{close();change(()=>{state.custom={...k,on:true}},sentence(k))};preview()
};
function eventBook(){
 const list=[...state.events,...state.ghosts].sort((a,b)=>a.t-b.t||a.id-b.id);
 const line=e=>{
  const ghost=state.ghosts.includes(e);
  return `<div class="pEntry"><button data-jump="${e.t}">第 ${time(e.t)} 拍</button><span>${eventName(e)}${ghost?' · 已抹去':''}</span><button data-remove="${e.id}">${ghost?'遗忘':'抹去'}</button></div>`
 };
 open('事件簿','log',`<p class="desc">点拍数跳到事件发生时。「抹去」会移除事件和它的回声。「遗忘」会连同真空中的余光一起删除。</p>
 <div class="scroller">${list.map(line).join('')||'<p>现在没有事件。点击星海进行第一次观测。</p>'}</div>
 <p class="fine">真空记忆${state.rules.ghost?'已开启':'已关闭，重新开启会唤回余光'}。保留最近 32 条抹除记录。</p>
 <div class="btns"><button class="secondary" id="pClear" ${list.length?'':'disabled'}>清空事件和记忆</button><button class="gold" id="pBack">返回宇宙</button></div>`,480);
 $('pBack').onclick=close;
 $('pClear').onclick=()=>{close();change(()=>{state.events=[];state.ghosts=[];state.t=0},'事件和记忆已清空，可撤销')};
 for(const b of $('body').querySelectorAll('[data-jump]'))b.onclick=()=>{close();seek(+b.dataset.jump)};
 for(const b of $('body').querySelectorAll('[data-remove]'))b.onclick=()=>{
  const id=+b.dataset.remove,ent=state.events.find(e=>e.id===id);
  close();change(()=>{
   if(ent){
    state.events=state.events.filter(e=>e.id!==id);
    state.ghosts=[...state.ghosts,ent].slice(-32)
   }else state.ghosts=state.ghosts.filter(e=>e.id!==id)
  },ent?(state.rules.ghost?`已抹去事件，第 ${ent.t} 拍起仍有余光`:'已抹去事件'):'真空已遗忘这次干预')
 }
}
$('pEvents').onclick=eventBook;
$('pExplain').onclick=()=>{
 const causes=topCauses(),t=state.t;
 const line=f=>`<div class="pEntry"><b>${f.side} ${labels[f.type]}</b><span>${signed(f.value)}</span><button data-at="${f.source.t}">第 ${f.source.t} 拍 · ${eventName(f.source)}</button></div>`;
 open(`第 ${t} 拍的光从哪里来？`,'chart',`<p>光度　A ${data.a[t].toFixed(1)}　B ${data.b[t].toFixed(1)}</p>
 <p class="fine">以下列出背景光之外的贡献，按绝对值排序。点击右侧的源事件可跳到对应时刻。</p>
 <div class="scroller">${causes.map(line).join('')||'只有背景光。'}</div>
 <p class="fine">光度最低为 0。你能看到完整因果关系，五位研究者只能看到截至这一拍的光度、常规对照和有效事件日程。</p>`,530);
 for(const b of $('body').querySelectorAll('[data-at]'))b.onclick=()=>{close();seek(+b.dataset.at)}
};
$('pObservers').innerHTML=names.map((name,i)=>`<button id="pWho${i}" style="--tone:${palette[i]}">${badge(i)}<b>${name}</b><small></small><strong></strong>${icon('right')}</button>`).join('');
names.forEach((name,i)=>$('pWho'+i).onclick=()=>{
 const [method,result,text]=details[i];
 open(`${name} · ${method}`,'group',`<div class="infohead" style="--tone:${palette[i]}">${badge(i)}<div><b>${result}</b><p class="fine">第 0 至 ${state.t} 拍</p></div></div>
 <p>${text}</p><div class="line"></div><p class="fine">研究者知道有效事件的日程和截至当前的两组光度。自造法则、抹除记录、未来光度及因果明细对他们保密。所有判断均由本地算法生成。</p>`,480)
});
function save(){
 const {events,ghosts,custom:k,rules:r}=state;
 const ids=(list,t)=>list.filter(e=>e.t===t).map(e=>`${e.id} ${eventName(e)}`).join(' / ');
 const table=[['拍','A光度','B光度','A对照','B对照','有效事件','抹除记录','倒置因果','观测创世','互为梦境','真空记忆','自造启用','自造内容','贡献及源事件编号']];
 data.causes.forEach((list,t)=>table.push([t,data.a[t],data.b[t],data.baseA[t],data.baseB[t],ids(events,t),ids(ghosts,t),r.future,r.look,r.echo,r.ghost,k.on,sentence(k),
  list.map(f=>`${f.side} ${labels[f.type]} ${f.value.toFixed(4)} #${f.source.id}`).join(' / ')]));
 downloadCSV('Genesis-Paradox.csv',table)
}
function help(){
 open('悖论宇宙 · 虚构实验','paradox',`<div class="noticebox">先试一次改写过去。点「恢复初始」，在第 8 拍关闭再开启「倒置因果」。第 16 拍才会发生的爆发，为什么现在就有了光？</div>
 <h3>给宇宙一双眼睛</h3><p>点击左右星海，或选 A、B 后点「观测」。观测创世开启时，每次观测都产生一颗金色恒星，从这一拍起光度增加 12。点「8 拍后引爆」安排一次未来脉冲，最后 8 拍须先往回拖。每个宇宙共享一份最多 32 个有效事件的日程。</p>
 <h3>从时间线追查原因</h3><p>实线画出双生宇宙的光度，虚线是同一日程下只保留背景和直接脉冲的对照。三角表示脉冲，圆圈表示观测。拖动图表回溯，或用方向键逐拍查看。点图表下方的读数，能追溯每一点额外的光。播完 64 拍会从头循环。</p>
 <h3>让历史发生矛盾</h3><p>脉冲初始光度为 42。倒置因果会在它之前 8 拍产生强度为 25 的预兆。互为梦境会让脉冲和观测生成的恒星每隔 5 拍向对方传递回声，每次保留上一次的 64%。瞬时波动每 3 拍衰减至约 37%，持续 12 拍，预兆在脉冲发生时截止。</p>
 <p>在「事件簿」里抹去一个事件。开启真空记忆后，它从原定时刻起留下 9 点余光，直到你让宇宙遗忘。自造法则只由日程中的事件触发。改写会重算整段历史，撤销可恢复上次改写之前的状态。</p>
 <h3>虚构的边界</h3><p>这里的拍和光度都是故事中的单位。星海、光桥与星点帮助辨认效应，精确值请读时间线。五位研究者分析的是这个虚构模型的输出。切换实验保留进度，刷新会重置。</p>`,585)
}
return {activate,help,save,recordPulse,events:()=>state.events.map(e=>({...e}))}
};
