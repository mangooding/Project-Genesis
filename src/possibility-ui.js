globalThis.installPossibility=function(options,labs){
'use strict';
const {paradox,imaginary,memory}=labs;
const {icon,open,close,downloadCSV,names,badge,palette}=options;
const $=id=>document.getElementById(id),canvas=$('qScene'),chart=$('qGraph'),modal=$('dialog');
const {Scene,graph,polygon,pct}=PossibilityView,M=PossibilityModel;
const scene=new Scene(canvas),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const eight=fn=>Array.from({length:8},(_,i)=>fn(i));
const initial=()=>({open:eight(()=>true),phases:eight(()=>0),step:0,coherence:1,start:16,read:false});
const f=v=>(+v.toFixed(4)).toString();
const spot=(i,offset=4)=>({side:i%2?'B':'A',t:cfg.start+offset+Math.floor(i/2)});
const tag=({side,t})=>side+t;
let cfg=initial(),index=3,selected=1,trial=null,record=null,full=false;
let hits=eight(()=>0),total=0,active=false,frame,last=0,clock=0,pick;
let model,ref,state;
const stories=[
 ['少一条路，多七个结局','八路同相。封闭任意一路，观察七个原先不可能出现的结局。'],
 ['让明天推迟一拍','把相邻相移设为 90°，八条路将一起指向 A 的下一拍。'],
 ['两个同样真实的未来','让偶数路径转过 90°，两个结局各占一半。抽一次，或推演一千次。'],
 ['当路径可以区分','把相干度降到零，八种结局等可能。此时再改动相位会怎样？'],
 ['过去替未来选路','让记忆维度中的 A、B 给每条路附加相位。交换那边的历史，再回来比较。']
];
function clearDraw(){
 trial=null;record=null;full=false;total=0;hits=eight(()=>0)
}
function memories(){
 return eight(i=>{const {side,t}=spot(i,0);return cfg.read?memory.read(side,t):0})
}
function calculate(){
 clearDraw();
 cfg.memory=memories();
 model=M.simulate(cfg);ref=M.simulate({...cfg,open:eight(()=>true)});
 render()
}
function load(i){
 cfg=initial();index=3;selected=1;
 if(i===1){cfg.step=90;selected=2}
 if(i===2){cfg.phases=eight(k=>k%2?90:0);selected=4}
 if(i===3)cfg.coherence=0;
 if(i===4){cfg.read=true;selected=4}
 calculate()
}
function draw(){
 if(!active)return;
 scene.draw(state,clock);pick=graph(chart,state);polygon($('qPolygon'),model.outputs[selected])
}
function tick(now){
 if(!active)return;
 frame=requestAnimationFrame(tick);
 if(document.hidden||modal.open||reduce.matches){last=now;return}
 if(now-last<40)return;
 clock+=Math.min(.12,(now-last)/1000);last=now;
 scene.draw(state,clock)
}
function note(){
 const out=model.outputs[selected],other=ref.outputs[selected],j=state.labels[selected];
 if(record&&trial.j===selected)return ['已写入 '+tag(record),`事件 #${record.id} 已经成为脉冲。可在悖论宇宙撤销这次写入，或去虚数空间追踪。`];
 if(full)return ['事件簿已满','请先到悖论宇宙移走一条事件，再写入这次抽取的结局。'];
 if(trial&&trial.j===selected)return [`抽中了 ${j} · ${pct(out.p)}`,'可以把这次结局写成一次脉冲。只记录落点，不指定哪条路径曾经发生。'];
 if(!cfg.coherence)return ['相位不再改变概率','现在只相加各路的概率，每个结局都占 12.5%。左图保留振幅相加的对照。'];
 if(!out.p&&model.count===8&&cfg.step===0&&cfg.phases.every(x=>!x)&&!cfg.read)
  return ['八条路，只有一个结局',`在 ${j}，八段振幅恰好围成闭环。封闭第 ${index+1} 路，这个结局就有机会出现。`];
 if(!out.p)return ['所有贡献恰好相消',`各路振幅首尾相接回到原点。改变第 ${index+1} 路的相位，再看末端会移到哪里。`];
 if(!other.p&&out.p>0)return ['原本不可能的结局',`全部开放时 ${j} 的概率为零。现在振幅不再相消，它出现的概率升到 ${pct(out.p)}。`];
 if(model.count===1)return ['只剩一条路','没有第二条路参与干涉，每个结局都分到 1/8 的概率。'];
 if(out.p===1)return ['所有路径都指向这里',`各路振幅同向叠加，${j} 是唯一可达的结局。试着改变其中一路的相位。`];
 return [cfg.read?'记忆改变了路径的相位':'多条路通向同一处',`振幅之和的模长为 ${f(Math.hypot(out.re,out.im))}。${total?`在 ${total} 次推演中，${j} 出现了 ${hits[selected]} 次。`:'调整相干度，比较振幅相加和概率相加的区别。'}`]
}
function render(){
 const labels=eight(i=>tag(spot(i))),n=model.outputs.filter(z=>z.p>0).length;
 state={cfg,model,ref,index,selected,labels,hits,total,result:trial?.j};
 $('qCaption').textContent=`第 ${cfg.start}–${cfg.start+3} 拍 → 第 ${cfg.start+4}–${cfg.start+7} 拍`;
 $('qCount').textContent=model.count+' / 8';$('qReach').textContent=n+' / 8';
 $('qMax').textContent=pct(Math.max(...model.outputs.map(z=>z.p)));
 [...$('qPaths').children].forEach((b,i)=>{
  b.setAttribute('aria-pressed',i===index);
  b.classList.toggle('closed',!cfg.open[i]);
  b.title=`第 ${i+1} 路 · ${tag(spot(i,0))} · ${cfg.open[i]?'开放':'已封闭'}`;
  b.setAttribute('aria-label',b.title)
 });
 const locked=cfg.open[index]&&model.count===1;
 $('qCut').disabled=locked;
 $('qCut').textContent=locked?'至少留一路':`${cfg.open[index]?'封闭':'重开'}第 ${index+1} 路`;
 $('qPhaseLabel').textContent=`第 ${index+1} 路相位`;
 $('qPhase').disabled=!cfg.open[index];
 for(const [id,v] of [['qPhase',cfg.phases[index]],['qStep',cfg.step],['qCoherence',Math.round(cfg.coherence*100)]]){
  $(id).value=v;$(id+'Val').textContent=v+(id==='qCoherence'?'%':'°')
 }
 $('qStart').value=cfg.start;$('qMemory').setAttribute('aria-pressed',cfg.read);
 $('qMemory').innerHTML=icon('memory')+(cfg.read?'记忆已接入':'读取记忆');
 $('qRef').textContent=total?'推演频率':'全部开放';
 $('qLegend').classList.toggle('sampled',!!total);
 $('qNote').textContent=total?`${total.toLocaleString('en-US')} 次 · ${labels[selected]} 命中 ${hits[selected]} 次`:'点选结局查看振幅';
 const detail=labels[selected]+' · '+pct(model.outputs[selected].p);
 $('qResult').textContent=detail;
 chart.setAttribute('aria-valuenow',selected+1);chart.setAttribute('aria-valuetext',detail);
 const [title,body]=note();
 $('qHeadline').textContent=title;$('qText').textContent=body;
 $('qCommit').textContent=record?(selected===trial.j?'追踪这束光':'追踪 '+tag(record)):trial?'写入 '+labels[trial.j]+' 脉冲':'写入事件簿';
 $('qCommit').disabled=!trial;
 $('qCommit').title=record?'去虚数空间追踪脉冲':trial?'将本轮抽中的结局写成脉冲':'请先抽取结局';
 $('qVisit').hidden=!record&&!full;
 draw()
}
function activate(on){
 if(!on&&document.body.classList.contains('qFull'))zoom();
 active=on;$('possibilityLab').hidden=!on;cancelAnimationFrame(frame);
 if(!active)return;
 if(record&&!paradox.events().some(e=>e.id===record.id&&e.side===record.side&&e.t===record.t&&e.kind==='pulse'))record=null;
 if(!model||memories().some((v,i)=>cfg.memory[i]!==v))calculate();else render();
 last=performance.now();frame=requestAnimationFrame(tick)
}
function zoom(){
 const on=document.body.classList.toggle('qFull');
 $('qZoom').innerHTML=icon(on?'shrink':'expand');
 $('qZoom').setAttribute('aria-label',on?'还原未选之路':'放大未选之路')
}
$('qPaths').innerHTML=eight(i=>`<button data-path="${i}">${i+1}</button>`).join('');
$('qPaths').onclick=e=>{if(e.target.dataset.path!=null){index=+e.target.dataset.path;render()}};
$('qZoom').onclick=zoom;
$('qReset').onclick=()=>load(0);
$('qCut').onclick=()=>{cfg.open[index]=!cfg.open[index];calculate()};
$('qPhase').oninput=e=>{cfg.phases[index]=+e.target.value;calculate()};
$('qStep').oninput=e=>{cfg.step=+e.target.value;calculate()};
$('qCoherence').oninput=e=>{cfg.coherence=+e.target.value/100;calculate()};
$('qMemory').onclick=()=>{cfg.read=!cfg.read;calculate()};
$('qStart').innerHTML=Array.from({length:14},(_,i)=>`<option value="${4*i}">第 ${4*i} 拍</option>`).join('');
$('qStart').onchange=e=>{cfg.start=+e.target.value;calculate()};
$('qCases').onclick=()=>{
 open('可能性维度 · 思想实验','paths',`<div class="qStories">${stories.map(([name,text],i)=>`<button data-possibility="${i}"><b>0${i+1}</b><span><strong>${name}</strong><small>${text}</small></span>${icon('right')}</button>`).join('')}</div>`,535);
 document.querySelector('.qStories').onclick=e=>{const b=e.target.closest('button');if(b){close();load(+b.dataset.possibility)}}
};
canvas.onpointermove=e=>{canvas.style.cursor=scene.hit(e)?'pointer':'default'};
canvas.onclick=e=>{
 const hit=scene.hit(e);if(!hit)return;
 if(hit.kind==='path')index=hit.i;else selected=hit.i;
 render()
};
chart.onclick=e=>{selected=pick(e.clientX-chart.getBoundingClientRect().left);render()};
chart.onkeydown=e=>{
 const keys={ArrowLeft:selected-1,ArrowRight:selected+1,Home:0,End:7};
 if(Object.hasOwn(keys,e.key)){e.preventDefault();selected=Math.max(0,Math.min(7,keys[e.key]));render()}
};
document.addEventListener('keydown',e=>{
 if(active&&e.key==='Escape'&&!modal.open&&document.body.classList.contains('qFull'))zoom()
});
new ResizeObserver(draw).observe(canvas);new ResizeObserver(draw).observe(chart);
$('qDraw').onclick=()=>{
 const u=Math.random(),j=M.draw(model.outputs,u);
 trial={u,j};selected=j;record=null;full=false;render()
};
$('qMany').onclick=()=>{
 for(let i=0;i<1000;i++)hits[M.draw(model.outputs,Math.random())]++;
 total+=1000;render()
};
$('qVisit').onclick=()=>{location.hash='paradox'};
$('qCommit').onclick=()=>{
 if(record){imaginary.followPulse(record.id);location.hash='imaginary';return}
 if(!trial)return;
 const {side,t}=spot(trial.j);
 record=paradox.recordPulse(side,t);full=!record;selected=trial.j;render()
};
$('qProof').onclick=()=>{
 const z=model.outputs[selected],p=z.re*z.re+z.im*z.im;
 const terms=z.terms.map((q,i)=>`<tr><td>${i+1} · ${tag(spot(i,0))}</td><td>${cfg.open[i]?f(model.angles[i])+'°':'封闭'}</td><td>${f(q.re)}</td><td>${f(q.im)}</td></tr>`).join('');
 open('振幅推导 · '+state.labels[selected],'paths',`<div class="noticebox">每段线代表一条路径的复振幅。白圈是起点，金点是终点。金点回到白圈时，相干部分恰好抵消。</div>
 <p>路径 k 和结局 j 从 0 计数，当前 j = ${selected}。开放的每一路贡献长度 1/√(8 × ${model.count})。从表中相位减去 45° × j × k，得到这一路在该结局的方向。</p>
 <div class="scroller"><table><thead><tr><th>路径</th><th>初相位</th><th>实部</th><th>虚部</th></tr></thead><tbody>${terms}</tbody></table></div>
 <div class="dMath">Z = (${f(z.re)}) + (${f(z.im)}) i<br>|Z|² = ${f(p)}<br>P = ${f(cfg.coherence)} × |Z|² + ${f(1-cfg.coherence)} / 8 = ${pct(z.p)}</div>
 <p class="fine">初相位 = 单路相位 + k × 相邻相移${cfg.read?' + 90° × 这一拍的记忆':''}。各项显示时取整到小数点后四位。${trial?`本次抽样数为 ${trial.u.toFixed(6)}，按 A、B 交替的时间顺序累加概率，抽中 ${state.labels[trial.j]}。`:''}</p>`,535)
};
$('qTeam').onclick=()=>{
 const z=model.outputs[selected],sum=model.outputs.reduce((s,o)=>s+o.p,0);
 const check=cfg.open[index]&&model.count===1?null:M.simulate({...cfg,open:cfg.open.map((v,i)=>i===index?!v:v)});
 const label=state.labels[selected],p=z.p;
 const rows=[
  ['复振幅',`在 ${label} 处，所有路径相加得到实部 ${f(z.re)}、虚部 ${f(z.im)}。只对相干部分取模长平方。`],
  ['反事实检验',check?`${cfg.open[index]?'封闭':'重开'}第 ${index+1} 路，其余参数不变，${label} 的概率会从 ${pct(p)} 变成 ${pct(check.outputs[selected].p)}。`:'只剩最后一路，选中一条已封闭的路再检验。'],
  ['抽样与先验',total?`把命中 ${label} 视为一次成功。均匀先验下，后验均值为 (${hits[selected]} + 1) / (${total} + 2) = ${pct((hits[selected]+1)/(total+2))}。`:`先推演 1,000 次。即使一次也没抽中 ${label}，仅凭样本也未必能断定它不可能。`],
  ['可辨路径',`相干度降至 0 时，每个结局都得到 12.5%。当前 ${label} 比这一基准${p>=.125?'高':'低'} ${f(Math.abs(p-.125)*100)} 个百分点。`],
  ['独立复核',`八种概率之和为 ${f(sum)}。全部开放时 ${label} 的概率为 ${pct(ref.outputs[selected].p)}，当前为 ${pct(p)}。`]
 ];
 open('五位研究者 · 可能性','group',rows.map(([title,text],i)=>`<div class="iReview" style="--tone:${palette[i]}">${badge(i)}<div><b>${names[i]} · ${title}</b><p>${text}</p></div></div>`).join(''),540)
};
function help(){
 open('可能性维度 · 虚构法则','paths',`<div class="noticebox">试试「少一条路，多七个结局」。八路全部开放时，只有 A20 能出现。封闭一路，另外七种结局会同时获得机会。再推演 1,000 次，看看它们各自出现了几次。</div>
 <h3>可能性如何变成结局</h3><p>起点之后的四拍，A、B 两个世界各提供四条候选历史。接下来四拍有八个脉冲落点。左边的编号表示路径，右边的 A20 表示世界 A 的第 20 拍。点编号选择路径，点右边或图表查看结局。线条只示意输入与输出，所有开放路径都向每个结局贡献振幅。</p>
 <h3>让可能性相遇</h3><p>全相干时先叠加复振幅，再计算模长平方。相干度为 0 时将各路的概率相加。中间值按比例混合两者。封闭路径后，余下路径平分输入。启用记忆会读取每条路径对应的记忆 M，额外旋转 90° × M。改变记忆后再回来，会按新值重算。</p>
 <h3>哪一件事真正发生？</h3><p>抽取只决定结局，无法反推出走过哪条路。点「写入」后，该脉冲才进入悖论宇宙，可以在那里撤销。再点「追踪这束光」，进入虚数空间，或去记忆维度读取事件簿。批量推演不会写入事件。</p>
 <p class="fine">调整法则会清空本页抽样，写入的事件仍保留。刷新重置全部实验。这是基于离散傅里叶变换设计的虚构世界。</p>`,545)
}
function save(){
 const rows=[['路径','源宇宙','源拍','开放','单路相位_deg','相邻相移_deg','使用记忆','记忆','初相位_deg','相干度','结局宇宙','落点拍','贡献实部','贡献虚部','总实部','总虚部','结局概率','全开概率','推演总数','结局命中','抽样数','本轮抽中','写入事件编号']];
 model.outputs.forEach(({re,im,p,terms},j)=>{
  const out=spot(j);
  terms.forEach((z,i)=>{
   const source=spot(i,0);
   rows.push([i+1,source.side,source.t,cfg.open[i],cfg.phases[i],cfg.step,cfg.read,cfg.memory[i],model.angles[i],cfg.coherence,out.side,out.t,z.re,z.im,re,im,p,ref.outputs[j].p,total,hits[j],trial?.u,trial?.j===j,trial?.j===j?record?.id:null])
  })
 });
 downloadCSV('Genesis-Possibility.csv',rows)
}
return {activate,help,save}
};
