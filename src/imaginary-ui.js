globalThis.installImaginary=function(options,getEvents,memory){
'use strict';
const {icon,open,close,downloadCSV,badge,names,palette}=options;
const $=id=>document.getElementById(id),canvas=$('iPlane'),graph=$('iGraph'),modal=$('dialog');
const scope=new ImaginaryPlane(canvas),M=ImaginaryModel;
const rad=Math.PI/180,eps=1e-9;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const namesOf={forward:'顺因果',reverse:'逆因果',loop:'时间闭环'};
const plain=()=>({phase:90,gain:.8,angle:0,delay:4,mode:'forward'});
const demo=[{id:-1,t:16,side:'A',kind:'pulse'},{id:-2,t:24,side:'B',kind:'look'}];
const eventName=e=>`${e.side} · ${e.t} 拍${e.kind==='pulse'?'脉冲':'观测'}`;
const sideKey=s=>s==='A'?'a':'b',flip=s=>s==='A'?'B':'A';
const same=(a,b)=>a.side===b.side&&a.t===b.t;
const f=(x,d=2)=>x===null?'—':x!==0&&Math.abs(x)<.5*10**-d?x.toExponential(1):(+x.toFixed(d)).toFixed(d);
const signed=x=>(x>=0?'+':'')+x;
function complex(z){
 if(z.status==='inconsistent')return '无解';
 if(z.re===null)return '多解';
 if(z.im===0)return f(z.re);
 if(z.re===0)return f(z.im)+'i';
 return `${f(z.re)} ${z.im<0?'−':'+'} ${f(Math.abs(z.im))}i`
}
let cfg=plain(),events=[],source,stack=false,cut=false,example=false,bookKey;
let data,reference,route=[],cursor={},choice=null,resolved=null;
let active=false,running=false,frame,last=0,clock=0,elapsed=0,scene;
let usedField=null;
const field=()=>example===true||example==='relation'?null:memory.field;
const originLabel=()=>example==='relation'?'关系网':example==='probe'?'记忆探针':example?'示例':'事件簿';
function currentInputs(){
 const inputs=stack?events:[source];
 return usedField?MemoryModel.modulate(inputs,usedField):inputs
}
function at(pos=cursor){
 const key=sideKey(pos.side),v=resolved?.[key];
 return v?.t===pos.t?v:data[key][pos.t]
}
function base(){return data[sideKey(cursor.side)][cursor.t]}
function before(){return reference?.[sideKey(cursor.side)][cursor.t]}
function index(){return route.findIndex(p=>same(p,cursor))}
function previous(pos){
 const s=flip(pos.side),t=pos.t-(s==='A'?data.dAB:data.dBA);
 return t>=0&&t<64?{side:s,t}:null
}
function priorAt(pos){
 const p=previous(pos);return p?at(p):null
}
function projectChoice(){
 resolved=choice?M.resolveFree(data,choice.side,choice.t,choice.re,choice.im):null;
 if(!resolved)return;
 for(const key of ['a','b']){
  const z=resolved[key];
  z.abs=Math.hypot(z.re,z.im);z.projection=z.re*Math.cos(cfg.angle*rad)+z.im*Math.sin(cfg.angle*rad);
  if(Math.abs(z.projection)<eps*z.abs)z.projection=0;
  z.status='chosen'
 }
}
function recompute(hop=null){
 usedField=field();
 const args={...cfg,events:currentInputs()};
 data=M.simulate({...args,omit:cut?source.id:null});
 reference=cut?M.simulate(args):null;
 route=[{side:source.side,t:source.t}];
 while(route.length<64){
  const p=route.at(-1),t=p.t+(p.side==='A'?data.dAB:data.dBA);
  if(t<0||t>=64||cfg.mode==='loop'&&route.length===2)break;
  route.push({side:flip(p.side),t})
 }
 if(hop!==null)cursor=route[Math.min(hop,route.length-1)];
 projectChoice();render()
}
function loadInputs(list,isExample){
 example=isExample;events=list;source=list[0];stack=cut=false;choice=null;
 $('iSource').innerHTML=list.map(e=>`<option value="${e.id}">${eventName(e)}</option>`).join('')
}
function loadBook(){
 const list=getEvents();
 bookKey=JSON.stringify(list);
 loadInputs(list.length?list:demo,!list.length)
}
function stop(){running=false;elapsed=0}
function reset(){
 stop();cfg=plain();loadBook();recompute(1)
}
function enter(pos){
 stop();cursor=pos;render()
}
function move(dir){
 const old=index();
 const next=old<0?0:(old+dir+route.length)%route.length;
 cursor=route[next];render()
}
function draw(){
 if(active&&scene)scope.draw(scene,clock)
}
function drawTimeline(){
 if(!active||!data)return;
 ImaginaryChart.draw(graph,{data,reference,...cursor,source,resolved});
 graph.setAttribute('aria-valuenow',cursor.t);
 graph.setAttribute('aria-valuetext',`${cursor.side} 宇宙，第 ${cursor.t} 拍`)
}
function tick(ts){
 if(!active)return;
 frame=requestAnimationFrame(tick);
 if(document.hidden||modal.open||reduce&&!running){last=ts;return}
 if(ts-last<40)return;
 const dt=Math.min(.15,(ts-last)/1000);last=ts;
 if(!reduce)clock+=dt;
 if(running&&(elapsed+=dt)>1.2){
  elapsed=0;move(1)
 }else if(!reduce)draw()
}
function zoom(){
 const on=document.body.classList.toggle('iFull');
 $('iZoom').innerHTML=icon(on?'shrink':'expand');
 $('iZoom').setAttribute('aria-label',on?'还原复平面':'放大复平面')
}
function activate(on){
 if(!on&&document.body.classList.contains('iFull'))zoom();
 active=on;$('imaginaryLab').hidden=!on;
 if(frame)cancelAnimationFrame(frame);
 if(!on)return;
 if(!syncInputs())render();
 last=performance.now();frame=requestAnimationFrame(tick)
}
const knobs=[
 ['phase','每跳相移 φ',-180,180,1],['gain','振幅保留率',0,100,1],
 ['delay','跨越拍数',1,12,1],['angle','探测轴 θ',-180,180,1]
];
$('iKnobs').innerHTML=knobs.map(([key,label,min,max,step])=>
 `<label class="knob"><span>${label}</span><input type="range" id="i-${key}" min="${min}" max="${max}" step="${step}" aria-label="${label}"><output id="iv-${key}"></output></label>`
).join('');
function tune(key,v){
 stop();
 if(key!=='angle')choice=null;
 cfg[key]=v;
 recompute(key==='mode'||key==='delay'?(index()<0?1:index()):null)
}
for(const [key] of knobs)$('i-'+key).oninput=e=>tune(key,+e.target.value/(key==='gain'?100:1));
$('iModes').onclick=e=>{const b=e.target.closest('button');if(b)tune('mode',b.dataset.regime)};
$('iDefault').onclick=reset;
$('iSource').onchange=e=>{
 stop();source=events.find(s=>s.id===+e.target.value);choice=null;cut=false;recompute(1)
};
$('iMix').onclick=()=>{stop();stack=!stack;choice=null;recompute()};
$('iCut').onclick=()=>{stop();cut=!cut;choice=null;recompute()};
$('iZoom').onclick=zoom;
$('iAxis').onclick=()=>tune('angle',cfg.angle===90?0:90);
$('iPlay').onclick=()=>{running=!running;elapsed=0;render()};
$('iPrev').onclick=()=>{stop();move(-1)};
$('iNext').onclick=()=>{stop();move(1)};
function rotate(e){const v=scope.angle(e);if(v!==null&&cfg.angle!==v)tune('angle',v)}
function scrub(e){enter(ImaginaryChart.pick(graph,e.clientX,e.clientY))}
for(const [el,fn] of [[canvas,rotate],[graph,scrub]]){
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);fn(e)};
 el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))fn(e)}
}
graph.onkeydown=e=>{
 const {side,t}=cursor;
 const keys={ArrowLeft:t-1,ArrowRight:t+1,Home:0,End:63,ArrowUp:t,ArrowDown:t};
 if(Object.hasOwn(keys,e.key)){
  e.preventDefault();enter({side:e.key==='ArrowUp'?'A':e.key==='ArrowDown'?'B':side,t:Math.min(63,Math.max(0,keys[e.key]))})
 }
};
document.addEventListener('keydown',e=>{
 if(!active||modal.open)return;
 if(e.key==='Escape'&&document.body.classList.contains('iFull'))zoom();
 if(e.code==='Space'&&!['BUTTON','INPUT','SELECT'].includes(e.target.tagName)){e.preventDefault();$('iPlay').click()}
});
new ResizeObserver(draw).observe(canvas);new ResizeObserver(drawTimeline).observe(graph);
function renderPath(){
 const path=$('iPath'),j=index(),loop=cfg.mode==='loop'&&route.length===2;
 const chip=(p,n)=>`<button data-hop="${n}" class="${p.side}" aria-pressed="${same(p,cursor)}">${p.side} · ${p.t} 拍</button>`;
 if(j<0){
  path.innerHTML=chip(route[0],0)+`<span>当前拍在所选路径之外</span>`;return
 }
 const start=Math.max(0,Math.min(route.length-3,j-1));
 const nodes=route.slice(start,start+3).map((p,i)=>chip(p,i+start));
 if(loop)nodes.push(chip(route[0],0));
 path.innerHTML=nodes.join('<span>→</span>')
}
$('iPath').onclick=e=>{const b=e.target.closest('button');if(b)enter(route[+b.dataset.hop])};
function insight(z){
 const h=index(),ref=before(),loop=cfg.mode==='loop';
 if(z.status==='inconsistent')return ['因果矛盾 · 无解','一圈回来，信号必须等于自己加上非零输入。试试移走源事件，或把保留率拉低。'];
 if(z.status==='free')return ['这对时刻有无穷多解','回到原点，方程只剩 z = z。点「选一个解」，给这对时刻指定一束光。'];
 if(z.status==='chosen')return ['你选定了一条历史',`${cursor.side} 的振幅为 ${complex(z)}，配对端为 ${complex(priorAt(cursor))}。这一对解成立，换一组也可能成立。`];
 if(ref){
  if(ref.status!=='ok')return ['闭环条件已改变',`移走源事件前为${complex(ref)}，现在振幅为 ${complex(z)}。`];
  const diff=Math.hypot(z.re-ref.re,z.im-ref.im);
  return [diff===0?'这次干预没有改变当前振幅':'移走源事件后的世界',`振幅由 ${complex(ref)} 变为 ${complex(z)}，探测读数从 ${f(ref.projection)} 变为 ${f(z.projection)}。`]
 }
 if(z.abs===0){
  if(!stack&&!cut&&h>=0&&usedField?.[source.side][source.t].gain===0)return ['记忆抵消了源信号','光在发出时已被记忆抵消。点左上角的记忆系数，回去降低记忆影响力再看。'];
  if(z.terms.some(q=>Math.hypot(q.re,q.im)>eps))return ['信号相消','各路贡献相加后恰好归零。移走一个源，原本消失的信号可能重新出现。'];
  return ['此刻没有信号',h<0?'当前拍未收到输入。点上方源事件，沿着箭头追踪它。':'当前振幅为零。试着提高每跳的振幅保留率。']
 }
 if(h<0)return ['另一路信号到达了这里','当前拍不在所选源的路径上。打开「查看推导」追查这束光的来路。'];
 if(loop&&route.length===2)return ['闭环找到了唯一解',`绕行一圈乘以 k²。此时 1 − k² = ${complex(data.denominator)}，两端可以同时满足方程。`];
 if(h>0&&cursor.t<source.t)return [`结果早于原因 ${source.t-cursor.t} 拍`,`${eventName(source)} 沿逆向时间传至此处。移走源事件，检验这段过去会不会改变。`];
 if(z.terms.length>1)return ['多路信号在此相遇',`${z.terms.length} 路复振幅相加得到 ${complex(z)}。先相加，再投影到探测轴。`];
 if(h===2&&source.kind==='pulse'&&Math.abs(cfg.phase)===90)return ['两次转身，相位翻转',`i² = −1。相位转过半圈，原本的 ${f(usedField?.[source.side][source.t].gain??source.amplitude??1)} 变成了 ${complex(z)}。`];
 if(Math.abs(z.projection)<eps*z.abs)return ['读数为零，信号还在',`振幅 ${complex(z)} 与探测轴垂直。拖动金色探测轴，让这束信号显现。`];
 if(h===0&&example==='relation')return ['来自关系网的首束光',`接收振幅 ${complex(z)} 已作为新输入。这里不再重复施加记忆。`];
 if(h===0)return ['从这里出发',`${usedField?'记忆已调制源振幅':'脉冲注入 1，观测注入 i'}。点「下一跳」，看看 ${complex(z)} 越过两个宇宙的边界后会转向哪里。`];
 return [`第 ${h} 跳 · ${complex(z)}`,`沿 ${cfg.angle}° 的方向读到 ${f(z.projection)}。转动探测轴，只会改变读数，模长仍为 ${f(z.abs)}。`]
}
function render(){
 const z=at(),j=index(),loop=cfg.mode==='loop',raw=base(),solved=z.status==='chosen';
 const isNull=z.re===null,angle=z.abs>0?Math.atan2(z.im,z.re)/rad:null;
 const prior=priorAt(cursor);
 scene={z,prior:z.status==='ok'&&raw.terms.length===1&&raw.terms[0].hops>0&&!loop?prior:null,angle:cfg.angle,phase:cfg.phase,side:cursor.side};
 $('iPos').textContent=`${cursor.side} · 第 ${cursor.t} 拍`;
 $('iStatus').textContent=isNull?'闭环自洽性检验':`z = ${complex(z)}`;
 for(const [id,x] of [['iReal',z.re],['iImag',z.im]]){
  const el=$(id).querySelector('b');el.textContent=f(x);el.classList.toggle('compact',el.textContent.length>5)
 }
 $('iMagnitude').textContent=f(z.abs);
 $('iArg').textContent=angle===null?'—':f(angle,1)+'°';
 $('iProjection').textContent=f(z.projection);
 $('iAxis').textContent=cfg.angle===90?'看实部':'看虚部';
 $('iAxis').disabled=isNull;
 const play=$('iPlay');
 play.innerHTML=icon(running?'pause':'play');
 play.title=running?'暂停':'沿因果路径播放';play.setAttribute('aria-label',play.title);
 for(const el of [$('iPrev'),play,$('iNext')])el.disabled=route.length===1&&j===0;
 for(const [key] of knobs){
  const v=key==='gain'?Math.round(cfg.gain*100):cfg[key];
  $('i-'+key).value=v;$('iv-'+key).textContent=v+(key==='gain'?'%':key==='delay'?' 拍':'°')
 }
 for(const b of $('iModes').children)b.setAttribute('aria-pressed',cfg.mode===b.dataset.regime);
 $('iDelays').textContent=`A → B　${signed(data.dAB)} 拍　　 B → A　${signed(data.dBA)} 拍`;
 $('iEq').textContent=loop?`闭环系数　1 − k² = ${complex(data.denominator)}`:`每跳乘以　k = ${complex(data.k)}`;
 $('iMix').setAttribute('aria-pressed',stack);$('iMix').disabled=events.length<2;
 $('iRefKey').hidden=!cut;$('iMarks').textContent=loop?'× 无解　◇ 多解':'点击任一拍查因果';
 const conflicts=data.a.filter(q=>q.status==='inconsistent').length;
 $('iOrigin').textContent=`${originLabel()} · ${stack?'叠加 '+currentInputs().filter(q=>!cut||q.id!==source.id).length+' 个事件':'单独追踪'}${cut?' · 已移走源':''}${conflicts?' · '+conflicts+' 对无解':''}`;
 $('iMemory').hidden=!usedField;
 if(usedField)$('iMemory').textContent=stack?'记忆已接入 ›':`记忆系数 × ${f(usedField[source.side][source.t].gain)} ›`;
 $('iCut').textContent=cut?'恢复源事件':'移走源事件';
 $('iResolve').hidden=raw.status!=='free';
 $('iResolve').textContent=solved?'换一个解':'选一个解';
 $('iTrace').dataset.verdict=z.status;
 const [headline,detail]=insight(z);
 $('iReport').querySelector('strong').textContent=headline;
 $('iReport').querySelector('p').textContent=detail;
 renderPath();draw();drawTimeline()
}
function resolve(){
 const v=resolved?.[sideKey(cursor.side)];
 const val=v?.t===cursor.t?v:{re:1,im:0};
 open('选择一条自洽历史','plane',`<p>指定 ${cursor.side} 宇宙第 ${cursor.t} 拍的复振幅，另一端由闭环方程确定。这个选择只作用于这一对时刻。</p>
 <div class="iChoice">${['re','im'].map((k,i)=>`<label class="knob"><span>${i?'虚部 Im':'实部 Re'}</span><input id="iFree${k}" type="range" min="-2" max="2" step=".1" value="${val[k]}"><output id="iOut${k}"></output></label>`).join('')}</div>
 <div id="iCheck"></div><div class="btns"><button class="secondary" id="iCancel">取消</button><button class="gold" id="iAccept">采用此解</button></div>`,500);
 function proposal(){return {...cursor,re:+$('iFreere').value,im:+$('iFreeim').value}}
 function preview(){
  const p=proposal(),pair=M.resolveFree(data,p.side,p.t,p.re,p.im);
  for(const k of ['re','im'])$('iOut'+k).textContent=f(p[k]);
  $('iCheck').textContent=`A · ${pair.a.t} 拍　${complex(pair.a)}　　 B · ${pair.b.t} 拍　${complex(pair.b)}`
 }
 $('iFreere').oninput=$('iFreeim').oninput=preview;preview();
 $('iCancel').onclick=close;
 $('iAccept').onclick=()=>{choice=proposal();close();stop();projectChoice();render()}
}
$('iResolve').onclick=resolve;
const stories=[
 ['看不见的信号','实轴读数为零。把探测轴转到虚部，看看藏起来的 0.80i。',{}],
 ['来自未来的回声','第 16 拍的 A 脉冲，先在第 12 拍的 B 出现。试着移走源事件。',{mode:'reverse',angle:90}],
 ['两束光合成黑暗','让 A 的脉冲遇到 B 的观测。两束非零信号可以刚好相消。',{phase:-90,delay:8,gain:1,angle:90}],
 ['没有解的宇宙','一个脉冲绕回出发时刻，要求 z = z + 1。拿走源，看看会发生什么。',{mode:'loop',phase:0,gain:1}],
 ['没有源头的光','拿走唯一的输入，闭环仍允许任意振幅。为它选一个解。',{mode:'loop',phase:0,gain:1}]
];
function loadStory(i){
 stop();loadInputs(demo,true);cfg={...plain(),...stories[i][2]};stack=i===2;cut=i===4;
 recompute(i===3?0:1)
}
$('iStories').onclick=()=>{
 open('虚数空间 · 思想实验','star',`<p class="desc">使用独立示例，不会改动悖论宇宙的历史。点「恢复初始」可重新读取事件簿。</p>
 <div id="iExperiments">${stories.map(([title,text],i)=>`<button data-story="${i}"><b>0${i+1}</b><span><strong>${title}</strong><small>${text}</small></span>${icon('right')}</button>`).join('')}</div>`,570);
 $('iExperiments').onclick=e=>{const b=e.target.closest('button');if(b){close();loadStory(+b.dataset.story)}}
};
$('iBook').onclick=()=>{
 const list=getEvents();
 open('从悖论宇宙读取事件','log',`<p class="desc">只借用仍在事件簿里的时刻和事件。脉冲注入 1，观测注入 i。这里移走源事件不会删除原记录。</p>
 <div class="scroller">${list.length?list.map((e,i)=>`<div class="pEntry"><span>#${e.id}　${eventName(e)}</span><button data-source="${i}">单独追踪</button></div>`).join(''):'事件簿为空，可以先在悖论宇宙安排一次观测。'}</div>
 <div class="btns"><button class="secondary" id="iVisit">去悖论宇宙</button><button class="gold" id="iReadAll" ${list.length?'':'disabled'}>叠加全部事件</button></div>`,465);
 $('iVisit').onclick=()=>{close();location.hash='paradox'};
 function importList(n){
  close();stop();loadBook();stack=n===null;source=events[n??0];$('iSource').value=source.id;recompute(1)
 }
 $('iReadAll').onclick=()=>importList(null);
 for(const b of $('body').querySelectorAll('[data-source]'))b.onclick=()=>importList(+b.dataset.source)
};
function derivation(){
 const z=at(),raw=base(),{side,t}=cursor,k=complex(data.k),incoming=priorAt(cursor);
 const u=t-(side==='A'?data.dBA:data.dAB),paired=cfg.mode==='loop'&&u>=0&&u<64;
 const input={re:0,im:0};
 for(const term of raw.terms)if(term.hops===0)input[term.source.kind==='pulse'?'re':'im']+=term.source.amplitude??1;
 const rhs=raw.terms.reduce((s,q)=>({re:s.re+q.re,im:s.im+q.im}),{re:0,im:0});
 const entry=paired?'闭环':'传播';
 const eq=paired?`（1 − k²）z = S + kS′，其中 S′ 是配对端的直接输入。1 − k² = ${complex(data.denominator)}。`:'每一跳把前一端的信号乘以 k，再加上这一拍的直接输入。窗口之外的信号为零。';
 const result=raw.status==='inconsistent'?`0 × z = ${complex(rhs)}。等式右边非零，无法自洽。`:
  raw.status==='free'?`0 × z = 0，存在无穷多解。${z.status==='chosen'?`此处选取 ${complex(z)}，配对端为 ${complex(incoming)}。`:''}`:
  `z = ${complex(z)}。探测读数为 Re(z) cos θ + Im(z) sin θ = ${f(z.projection)}。`;
 open(`第 ${t} 拍 · ${side} 的${entry}方程`,'plane',`<div class="noticebox">${result}</div>
 <h3>沿着信号找输入</h3><p>本拍输入 S = ${complex(input)}。${incoming?`入射端是 ${flip(side)} 宇宙第 ${u} 拍，振幅为 ${complex(incoming)}。`:'入射端在时间窗之外。'}每跳 k = ${k}。</p>
 <p>${eq}</p>${usedField?'<p>记忆只在发射时起作用。每个脉冲或观测都乘以该侧、该拍的响应系数。下列各项已计入记忆。</p>':''}<h3>${raw.status==='ok'?'各源对 z 的贡献':'闭环方程右边的各项'}</h3>
 <div class="scroller">${raw.terms.map(q=>`<div class="pEntry"><span>#${q.source.id}　${eventName(q.source)}</span><span>${paired?'最短 ':''}${q.hops} 跳</span><b>${complex(q)}</b></div>`).join('')||'没有外部贡献。'}</div>
 <p class="fine">保留率 ${Math.round(cfg.gain*100)}%，相移 ${cfg.phase}°，探测轴 ${cfg.angle}°。数值按显示精度取整。${cut?'当前已移走所选源。':''}</p>`,530)
}
$('iBreakdown').onclick=derivation;
$('iTeam').onclick=()=>{
 const z=at(),baseZ=base();
 const ref=reference||M.simulate({...cfg,events:currentInputs(),omit:source.id});
 const other=ref[sideKey(cursor.side)][cursor.t];
 const refLabel=cut?'恢复':'移走';
 const readings=[...data.a,...data.b],known=readings.filter(q=>q.status==='ok'&&q.abs>0);
 const count=known.filter(q=>Math.abs(q.projection)<eps*q.abs).length;
 const prior=priorAt(cursor);
 const rows=[
  ['传播方程',z.re===null?'当前拍没有唯一值，无法代入数值。':`当前信号为 ${complex(z)}。${prior?.re!=null?`前一端的信号是 ${complex(prior)}，传播时要乘以 ${complex(data.k)}。`:'配对端超出了 64 拍时间窗。'}`],
  ['反事实检验',`${refLabel}所选源，这一拍的结果会从 ${complex(z)} 变成 ${complex(other)}。比较这两个世界时，其他事件与参数保持相同。`],
  ['零读数的歧义',`两端共 ${known.length} 个有唯一非零振幅的时刻，其中 ${count} 个在当前轴上读作零。零读数本身不足以证明信号消失。`],
  ['探测方向',z.abs>0?`把轴对准 ${f(Math.atan2(z.im,z.re)/rad,1)}°，当前信号的正向投影可达 ${f(z.abs)}。`:'先找到一个非零的确定振幅，再调整探测轴。'],
  ['自洽性',baseZ.status==='free'?'方程允许多种历史。挑中一种，并不能排除其他解。':baseZ.status==='inconsistent'?'这一对时刻的约束互相矛盾。调低保留率再检验。':'当前拍有唯一解。判断是否隐身还要分别查看模长与探测投影。']
 ];
 open('五位研究者 · 复数实验','group',`<p class="desc">研究团队可复核整个模型的输入、参数和时间线。以下是五种本地分析视角。</p>${rows.map(([h,text],i)=>`<div class="iReview" style="--tone:${palette[i]}">${badge(i)}<div><b>${names[i]} · ${h}</b><p>${text}</p></div></div>`).join('')}`,550)
};
function save(){
 const rows=[['宇宙','拍','解状态','实部','虚部','模长','探测读数','移除前状态','移除前读数','源编号','源类型','叠加全部','移走源','输入事件','模式','A到B拍差','B到A拍差','相移_deg','保留率','探测轴_deg']];
 const status={ok:'唯一解',chosen:'多解中选定',free:'无穷多解',inconsistent:'无解'};
 const inputs=currentInputs();
 rows[0].push('记忆联动','本地记忆','本地源系数');
 for(let t=0;t<64;t++)for(const side of ['A','B']){
  const z=at({side,t}),ref=reference?.[sideKey(side)][t];
  const e=inputs.filter(q=>q.t===t&&q.side===side).map(q=>`#${q.id} ${q.kind}`).join(' / ');
  const local=usedField?.[side][t];
  rows.push([side,t,status[z.status],z.re,z.im,z.abs,z.projection,ref?status[ref.status]:null,ref?.projection,source.id,originLabel(),stack,cut,e,namesOf[cfg.mode],data.dAB,data.dBA,cfg.phase,cfg.gain,cfg.angle,!!local,local?.memory,local?.gain])
 }
 downloadCSV('Genesis-Imaginary.csv',rows)
}
function help(){
 open('虚数空间 · 虚构实验','plane',`<div class="noticebox">从「思想实验」选「看不见的信号」。第 16 拍 A 发出 1，到第 20 拍 B 收到 0.80i。实轴上读数为零，点「看虚部」就能看见它。再点「下一跳」，两次乘 i 后信号指向负实轴。</div>
 <h3>一束光，两种坐标</h3><p>横轴表示实部，纵轴表示虚部。发光箭头是复振幅 z。上一跳只有一路贡献时，虚线与扇形提示它的旋转。拖动圆盘上的金色探测轴，金色空心圆标出投影。投影有正负，模长 |z| 始终非负。</p>
 <h3>顺行、逆行和闭环</h3><p>每跳乘 k = g(cos φ + i sin φ)。顺因果向未来走，逆因果向过去走。闭环中 A 传到较早的 B，再回到同一拍的 A。联立两个方程得到 (1 − k²)A = Sₐ + kSᵦ。若 k² = 1，右侧非零时无解，为零时有无穷多解。此时可以给一对时刻选定一个解。</p>
 <h3>找出光来自哪里</h3><p>下图有 A、B 两条轨道，柱为投影，圆为模长，金色三角标出源事件。点选或拖动查看任一拍。播放键沿所选源的路径逐跳循环。箭头键可换拍或切换宇宙。点「移走源事件」做对照，金色轮廓保留原投影。「查看推导」逐项列出贡献。</p>
 <p>从悖论宇宙借用事件日程，脉冲注入 1，观测注入 i。接入记忆后，每个源还会乘以当地的记忆系数。初始单独追踪第一个事件，叠加后可让多路振幅彼此抵消。思想实验使用独立示例，不叠加记忆。移走源只作用于本页计算，不影响原事件簿。刷新重置。</p>
 <p class="fine">复数运算采用通常的数学定义，两个宇宙、逆时信号及观测规则均为虚构。本实验只计算第 0 至 63 拍，窗口外输入为零。图上数值按显示精度取整。</p>`,580)
}
$('iMemory').onclick=()=>{location.hash='memory'};
function syncInputs(){
 if(!source||bookKey!==JSON.stringify(getEvents())){loadBook();recompute(1);return true}
 if(usedField!==field()){choice=null;recompute();return true}
 return false
}
function probe({side,t,amplitude}){
 stop();cfg=plain();bookKey=JSON.stringify(getEvents());
 loadInputs([{side,t,id:-3,kind:'pulse',amplitude}],amplitude===undefined?'probe':'relation');recompute(1)
}
function sample(){
 syncInputs();
 const origin=previous(cursor),prev=origin&&at(origin),now=at();
 if(!prev||prev.re===null||now.re===null)return null;
 return {point:[prev.re,prev.im,now.re,now.im],label:`${origin.side}${origin.t} → ${cursor.side}${cursor.t}`}
}
function followPulse(id){
 stop();cfg=plain();loadBook();
 source=events.find(e=>e.id===id)||source;
 $('iSource').value=source.id;recompute(1)
}
return {activate,save,help,sample,probe,followPulse}
};
