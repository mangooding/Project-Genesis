globalThis.installMicro=function(options){
'use strict';
const {icon,open,close,downloadCSV,names,palette,badge}=options;
const $=id=>document.getElementById(id),P=MicroPhysics,A=MicroAnalysis,PI=Math.PI;
const degree=PI/180,blue='#6dd9ff',purple='#bd9aff',gold='#ffca7d',pink='#fe829e';
const pretty=(v,d=2)=>Number(v.toFixed(d)).toString(),number=n=>n.toLocaleString('en-US');
const dialog=$('dialog'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const paradox=installParadox(options);
const memory=installMemory(options,paradox.events);
const imaginary=installImaginary(options,paradox.events,memory);
const projection=installProjection(options,imaginary.sample);
const possibility=installPossibility(options,{paradox,imaginary,memory});
const relation=installRelation(options,{paradox,imaginary,memory});
const awareness=installAwareness(options,relation);
const laws=installLaws(options,{relation,awareness});
const will=installWill(options,laws);
const meaning=installMeaning(options,{laws,will});
const existence=installExistence(options,{laws,meaning});
const identity=installIdentity(options,{existence,will});
const boundary=installBoundary(options,{identity,will});
const emergence=installEmergence(options,boundary);
const life=installLife(options,emergence);
const evolution=installEvolution(options,life);
const symbiosis=installSymbiosis(options,evolution);
const conflict=installConflict(options,symbiosis);
const trust=installTrust(options,conflict);
const deception=installDeception(options,trust);
const atlas=installAtlas(options),dao=installDao(options,atlas);
const genesis=installGenesis(options,atlas);
const labs={paradox,imaginary,projection,memory,possibility,relation,awareness,laws,will,meaning,existence,identity,boundary,emergence,life,evolution,symbiosis,conflict,trust,deception,genesis};
$('rInspect').onclick=()=>{awareness.importNetwork();location.hash='awareness'};
$('memSend').onclick=()=>{imaginary.probe(memory.send());location.hash='imaginary'};
const before={energy:100,spacing:100,width:20,phase:0,slits:'both',marker:0};
let current='',view,time=0,prevTS=0,dirty=true,clock=0,hover=null,points=[],takes=[];
const electron={settings:{...before},seed:42,rate:80,running:!reduced,wave:true,reference:null,credit:0,flash:0};
const proton={E:20,theta:24*degree,x:.3,inside:true,layer:'all',progress:1,running:!reduced,scanning:false,seed:42};
const layers={all:['完整结构','质子有两个上价夸克和一个下价夸克。图中位置、大小和颜色均为示意。'],valence:['价夸克','两个上夸克各带 +⅔ e，一个下夸克带 −⅓ e，净电荷为 +1 e。'],gluon:['胶子','胶子参与传递强相互作用，也可以彼此作用。发光丝线是场的示意。'],sea:['海夸克','质子中还有夸克与反夸克的海。画面中的配对数不代表实际数目。']};
const isWave=()=>current==='electron';
const disabledEvent=()=>A.category(proton.event)==='未达阈值';
const drawScene=()=>{
 if(isWave())view.draw({...electron,time});
 else view.draw({...proton,time,forbidden:disabledEvent()});
};
function add(count){
 const e=electron,n=Math.min(count,20000-e.hits.length);
 for(let i=0;i<n;i++){const hit=e.next();e.hits.push(hit);e.bins[hit.bin]++}
 if(n>0)e.flash=1;
 if(e.hits.length===20000)e.running=false;
 dirty=true
}
function fresh(n=0){
 const e=electron,s=e.settings;
 e.cfg={...s,visibility:Math.sqrt(Math.max(0,1-s.marker**2))};
 Object.assign(e,P.distribution(e.cfg));e.bins=e.pdf.map(()=>0);
 e.next=P.sampler(e.pdf,e.seed);e.hits=[];e.credit=0;e.flash=0;add(n);
}
fresh(2400);
function eventAt(v){
 const p=proton;
 p.event=v;p.E=v.E;p.theta=v.theta;p.x=v.x;p.progress=1;p.scanning=false;dirty=true
}
function scan(){
 const p=proton;
 p.set=P.scan(p.E,p.seed,180);p.index=0;
}
eventAt(P.scatter(proton));scan();
const btn=(id,label,title,cls='')=>`<button id="${id}" class="${cls}" aria-label="${title}" title="${title}">${label}</button>`;
const seg=(id,options,selected)=>`<div class="segments" id="${id}">${options.map(([v,name])=>`<button data-v="${v}" class="${v===selected?'on':''}" aria-pressed="${v===selected}">${name}</button>`).join('')}</div>`;
function activate(id,v){
 for(const b of $(id).children){const yes=b.dataset.v===String(v);b.classList.toggle('on',yes);b.setAttribute('aria-pressed',yes)}
}
function choose(id,fn){
 $(id).onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;activate(id,b.dataset.v);fn(b.dataset.v)};
}
const range=(id,title,start,end,step,value)=>`<label class="knob"><span>${title}</span><input type="range" id="${id}" aria-label="${title}" min="${start}" max="${end}" step="${step}" value="${value}"><output id="${id}Value"></output></label>`;
const head=(title)=>`<div class="heading"><h2>${icon('tune')}${title}</h2>${btn('defaultMicro','恢复默认','恢复默认参数','smallbtn')}</div>`;
const stat=(key,name)=>`<div><small>${name}</small><b id="${key}"></b></div>`;
const swatch=(col,label)=>`<span style="--tone:${col}">${label}</span>`;
function playUI(){
 const e=electron,p=proton,w=isWave(),run=w?e.running:p.running;
 const end=w&&e.hits.length>=20000;
 $('mRun').innerHTML=icon(end?'reset':run?'pause':'play');
 $('mRun').title=end?'从零重新发射':run?'暂停模拟':'继续模拟';
 $('mRun').setAttribute('aria-label',$('mRun').title);
 if(w){
  for(const id of ['mOne','mLot'])$(id).disabled=end;
  $('pin').disabled=!e.hits.length&&!e.reference;
  $('overlayToggle').innerHTML=icon('waves')+(e.wave?'隐藏波纹':'显示波纹');
  $('overlayToggle').setAttribute('aria-pressed',e.wave);
 }else{
  $('overlayToggle').innerHTML=icon(p.inside?'orbit':'atom')+(p.inside?'散射全景':'透视结构');
  $('overlayToggle').setAttribute('aria-pressed',p.inside);
  $('mShot').disabled=disabledEvent();$('mRun').disabled=!p.inside&&disabledEvent();
  $('mSeries').classList.toggle('on',p.scanning);
  $('mSeries').textContent=p.scanning?'停止扫描':'连续扫描';
  for(const b of $('layers').children)b.setAttribute('aria-pressed',p.inside&&b.dataset.v===p.layer);
 }
 dirty=true
}
function experiment(){
 const e=electron,s=e.settings;
 $('microTitle').innerHTML=icon('waves')+'单电子干涉';
 $('instrumentBar').innerHTML=btn('mClear',icon('reset'),'清空探测屏','sq')+btn('mRun','','暂停模拟','sq play')+
  btn('mOne','发射 1 个','暂停并发射一个电子','barText')+btn('mLot','+1,000','追加一千个电子','barText')+
  '<span class="sep"></span>'+seg('flux',[[10,'10/s'],[80,'80/s'],[400,'400/s']],e.rate);
 $('instruments').innerHTML=head('双缝装置')+
  `<div class="metrics">${stat('numHits','累计电子')}${stat('wl','波长 λ')}${stat('period','条纹间距')}</div>`+
  `<div class="spread"><b>狭缝设置</b>${seg('slits',[['both','双缝'],['single','单缝']],s.slits)}</div>`+
  range('energy','电子能量',20,500,5,s.energy)+range('spacing','缝间距',60,200,5,s.spacing)+range('width','单缝宽度',8,50,1,s.width)+
  range('phase','相位差',-180,180,15,Math.round(s.phase/degree))+
  `<div class="markerBox">${range('marker','路径可辨度 D',0,100,1,Math.round(s.marker*100))}
  <div class="spread">${seg('markerSet',[[0,'未标记'],[80,'部分标记'],[100,'完全标记']],Math.round(s.marker*100))}<span id="visibility"></span></div></div>`;
 $('measurementTitle').innerHTML=`<h2>${icon('chart')}落点分布</h2><div class="chartActions">${btn('pin',e.reference?'移除对照':'保留对照','锁定当前样本作对照','smallbtn')}${btn('demo','路径对照','切换标记并采集等量电子','compareBtn')}</div>`;
 $('evidenceNote').textContent='只看落点估计 V';
 $('mClear').onclick=()=>{e.running=false;fresh();playUI();refresh()};
 $('mRun').onclick=()=>{if(e.hits.length===20000)fresh();e.running=!e.running;playUI()};
 $('mOne').onclick=()=>{e.running=false;add(1);playUI();refresh()};
 $('mLot').onclick=()=>{e.running=false;add(1000);playUI();refresh()};
 $('overlayToggle').onclick=()=>{e.wave=!e.wave;playUI();refresh()};
 choose('flux',v=>{e.rate=+v;if(e.hits.length<20000)e.running=true;playUI()});
 function apply(change){
  Object.assign(s,change);const count=e.hits.length;fresh(count);playUI();refresh();
 }
 choose('slits',v=>apply({slits:v}));
 choose('markerSet',v=>{ $('marker').value=v;apply({marker:+v/100}) });
 ['energy','spacing','width','phase','marker'].forEach(id=>{
  $(id).oninput=()=>apply({[id]:+$(id).value*(id==='marker'?.01:id==='phase'?degree:1)})
 });
 $('defaultMicro').onclick=()=>{Object.assign(e,{settings:{...before},rate:80,reference:null,running:!reduced,wave:true});fresh(2400);experiment()};
 function pin(){
  return {hits:e.hits.slice(),bins:e.bins.slice(),cfg:{...e.cfg},pdf:e.pdf.slice(),seed:e.seed};
 }
 $('pin').onclick=()=>{e.reference=e.reference?null:pin();refresh()};
 $('demo').onclick=()=>{
  e.running=false;
  if(s.slits==='single'){s.slits='both';s.marker=0;fresh(e.hits.length)}
  if(!e.hits.length)add(2400);
  e.reference=pin();s.marker=s.marker<.5?1:0;$('marker').value=s.marker*100;fresh(e.reference.hits.length);playUI();refresh()
 };
 playUI();refresh()
}
function waveData(){
 const e=electron,s=e.settings,both=s.slits==='both';
 $('microNote').textContent=`${both?'双缝':'单缝'} · 屏距 1 m · ${e.running?'发射中':e.hits.length>=20000?'采集完成':'已暂停'}`;
 $('numHits').textContent=number(e.hits.length);
 $('wl').textContent=e.lambda.toFixed(3)+' nm';
 $('period').textContent=both&&s.marker<1?e.fringe.toFixed(2)+' mm':'—';
 for(const z of ['energy','spacing','width','phase','marker']){
  $(z+'Value').textContent=z==='phase'?Math.round(s.phase/degree)+'°':z==='marker'?Math.round(s.marker*100)+'%':s[z]+(z==='energy'?' eV':' nm');
  $(z).disabled=!both&&!['energy','width'].includes(z);
 }
 activate('slits',s.slits);activate('markerSet',Math.round(s.marker*100));
 for(const b of $('markerSet').children)b.disabled=!both;
 $('visibility').textContent=both?'V = '+e.cfg.visibility.toFixed(2):'单缝';
 $('instruments').querySelector('.markerBox').classList.toggle('inactive',!both);
 $('chartLegend').innerHTML=swatch(blue,'模拟频率')+swatch(purple,'理论概率')+(e.reference?swatch(gold,'对照 · '+number(e.reference.hits.length)+' 个'):'');
 $('pin').textContent=e.reference?'移除对照':'保留对照';$('pin').disabled=!e.hits.length&&!e.reference;
 $('plotFooter').textContent=e.reference?`对照为${e.reference.cfg.slits==='both'?'双缝，D = '+Math.round(e.reference.cfg.marker*100)+'%':'单缝'} · ${e.reference.cfg.energy} eV · 缝宽 ${e.reference.cfg.width} nm。`:'调整参数会按相同种子与粒子数重新采样。点「路径对照」可比较标记前后。';
 takes=A.estimate(s,e.hits);
}
function showStructure(v){
 const p=proton;p.inside=v;
 if(v){p.scanning=false;p.progress=1}
 else if(p.progress>=1)p.running=false;
 playUI();refresh();
}
function fire(series=false){
 const p=proton;
 if(!series&&disabledEvent())return;
 if(series){eventAt(p.set[p.index++%p.set.length]);syncEvent()}
 Object.assign(p,{inside:false,running:true,scanning:series,progress:0});playUI();refresh();
}
function syncEvent(){
 const p=proton;
 $('beam').value=p.E;$('theta').value=p.theta/degree;$('bjorken').value=p.x;
}
function protonUI(){
 const p=proton;
 $('instrumentBar').innerHTML=btn('mRun','','暂停模拟','sq play')+btn('mShot','单次碰撞','按当前参数发射电子','barText')+
 btn('mSeries','连续扫描','重放散射图中的事件','barText')+'<span class="sep"></span>'+btn('mNext',icon('step'),'下一个事件','sq');
 $('instruments').innerHTML=head('电子 · 质子散射')+
  `<div class="metrics">${stat('momentum','Q² · GeV²')}${stat('mass','W · GeV')}${stat('resolve','分辨尺度')}</div>`+
  `<div class="spread"><b>事件类型</b>${seg('eventKind',[['elastic','弹性'],['inelastic','非弹性']],p.event.elastic?'elastic':'inelastic')}</div>`+
  range('beam','入射能量',2,80,1,p.E)+range('theta','散射角 θ',3,130,.1,p.theta/degree)+range('bjorken','Bjorken x',.05,1,.001,p.x)+
  `<div class="markerBox protonBox">${seg('layers',Object.keys(layers).map(k=>[k,layers[k][0]]),p.layer)}<div id="matter"></div></div>`;
 $('measurementTitle').innerHTML=`<h2>${icon('chart')}散射事件图</h2><div class="chartActions">${btn('events','事件表','查看全部散射事件','smallbtn')}${btn('rescan','重新采样','按当前能量重新抽取 180 个事件','compareBtn')}</div>`;
 $('chartLegend').innerHTML=swatch(blue,'弹性')+swatch(gold,'非弹性')+swatch(pink,'深度非弹性')+swatch('#f8fbff','当前')+'<small>Q² / GeV²</small>';
 $('evidenceNote').textContent='由出射电子反推';
 $('overlayToggle').onclick=()=>showStructure(!p.inside);
 $('mRun').onclick=()=>{
  if(!p.inside&&p.progress>=1&&!p.running&&!disabledEvent()){fire();return}
  p.running=!p.running;playUI();refresh()
 };
 $('mShot').onclick=()=>fire();
 $('mSeries').onclick=()=>{if(p.scanning){p.scanning=false;p.running=false;playUI();refresh()}else fire(true)};
 $('mNext').onclick=()=>{eventAt(p.set[p.index++%p.set.length]);syncEvent();fire()};
 choose('layers',v=>{p.layer=v;showStructure(true)});
 function change(data){
  eventAt(P.scatter({...p,...data}));if(data.E)scan();
  syncEvent();if(!p.inside)p.running=false;playUI();refresh()
 }
 choose('eventKind',v=>change({x:v==='elastic'?1:.3}));
 $('theta').oninput=()=>change({theta:+$('theta').value*degree});
 $('beam').oninput=()=>change({E:+$('beam').value});
 $('bjorken').oninput=()=>change({x:+$('bjorken').value});
 $('rescan').onclick=()=>{p.seed++;p.scanning=false;scan();playUI();refresh()};
 $('events').onclick=table;
 $('defaultMicro').onclick=()=>{Object.assign(p,{seed:42,layer:'all',running:!reduced,inside:true});eventAt(P.scatter({E:20,x:.3,theta:24*degree}));scan();protonUI()};
 playUI();refresh()
}
function protonData(){
 const p=proton,e=p.event,cat=A.category(e);
 $('microTitle').innerHTML=icon('atom')+(p.inside?'质子内部':'电子散射');
 $('microNote').textContent=p.inside?'组分示意 · '+layers[p.layer][0]:cat+' · 轨迹示意';
 $('momentum').textContent=e.q2.toFixed(2);$('mass').textContent=e.W.toFixed(3);$('resolve').textContent=e.resolution.toFixed(3)+' fm';
 $('beamValue').textContent=e.E+' GeV';$('thetaValue').textContent=pretty(e.theta/degree,1)+'°';$('bjorkenValue').textContent=e.x.toFixed(3);
 activate('eventKind',e.elastic?'elastic':'inelastic');activate('layers',p.inside?p.layer:'');
 $('matter').textContent=disabledEvent()?'该点低于新强子产生阈值。请减小 x、增大散射角或改用弹性散射。':p.inside?layers[p.layer][1]:`出射电子 E′ = ${e.Ep.toFixed(3)} GeV，质子获得 ${e.nu.toFixed(3)} GeV 能量。点击上方组分可看内部示意。`;
 $('plotFooter').textContent=`${cat}　E′ = ${e.Ep.toFixed(3)} GeV　·　${p.set.length} 个合成事件，可点选。分布不代表截面。`;
 takes=disabledEvent()?names.map(()=>['运动学检验','未达阈值','当前组合不能产生新的强子末态，已禁止发射。']):A.proton(e)
}

function plot(){
 const cv=$('spectrum'),w=cv.clientWidth,h=cv.clientHeight,c=cv.getContext('2d'),k=Math.min(2,devicePixelRatio||1);
 if(!w||!h)return;
 cv.width=w*k;cv.height=h*k;c.scale(k,k);c.font='11px Consolas,monospace';c.lineWidth=1;
 const L=42,R=w-15,T=12,B=h-23,W=R-L,H=B-T;
 function label(s,x,y,align='center'){c.fillStyle='#95a5bd';c.textBaseline='middle';c.textAlign=align;c.fillText(s,x,y)}
 function grid(y,s){c.setLineDash([3,4]);c.strokeStyle='#2c3a50';c.beginPath();c.moveTo(L,y);c.lineTo(R,y);c.stroke();c.setLineDash([]);label(s,L-7,y,'right')}
 const tip=$('sampleTip');tip.hidden=!hover;
 if(isWave()){
  const e=electron,n=e.hits.length,total=P.bins,ref=e.reference,step=W/total;
  const raw=e.bins.map(a=>a/(n||1)),r=ref?.bins.map(a=>a/ref.hits.length)||[];
  const peak=Math.max(...e.pdf,...raw,...r)*1.05;
  const y=q=>B-H*q/peak,x=i=>L+(i+.5)*step;
  for(let j=0;j<=3;j++)grid(y(peak*j/3),pretty(100*peak*j/3,peak<.03?2:1)+'%');
  const g=c.createLinearGradient(0,B,0,T);g.addColorStop(0,'#2165a4a1');g.addColorStop(1,'#74eeff');c.fillStyle=g;
  raw.forEach((q,i)=>c.fillRect(x(i)-step*.4,y(q),Math.max(.7,step*.8),B-y(q)));
  for(const [data,col] of [[r,gold],[e.pdf,purple]]){
   c.beginPath();c.strokeStyle=col;c.lineWidth=1.7;data.forEach((z,i)=>i?c.lineTo(x(i),y(z)):c.moveTo(x(i),y(z)));c.stroke();
  }
  for(let j=0;j<=6;j++)label(j===6?'+6 mm':String(j*2-6),L+j*W/6,h-8,j===6?'right':'center');
  if(hover){
   const i=Math.max(0,Math.min(total-1,Math.floor((hover[0]-L)/step)));
   c.strokeStyle='#c0e8ff88';c.lineWidth=1;c.beginPath();c.moveTo(x(i),T);c.lineTo(x(i),B);c.stroke();
   tip.innerHTML=`<b>${((i+.5)/total*12-6).toFixed(2)} mm</b>　${e.bins[i]} 个<br>频率 ${(100*raw[i]).toFixed(2)}%<br>理论 ${(100*e.pdf[i]).toFixed(2)}%`+(ref?`<br>对照 ${(100*r[i]).toFixed(2)}%`:'')
  }
 }else{
  const p=proton,maxExp=Math.max(1,Math.ceil(Math.log10(2*P.M*p.E))),minExp=Math.min(-1,Math.floor(Math.log10(Math.min(...p.set.map(z=>z.q2),p.event.q2))));
  const x=z=>L+z*W,y=z=>B-H*(Math.log10(z)-minExp)/(maxExp-minExp);
  for(let j=minExp;j<=maxExp;j++)if(h>150||j%2===0||j===minExp)grid(y(10**j),pretty(10**j,4));
  for(let j=0;j<=5;j++)label(j===5?'1 · x':pretty(j/5,1),x(j/5),h-8,j===5?'right':'center');
  c.lineWidth=1.15;c.strokeStyle='#8c97b788';c.setLineDash([4,4]);c.beginPath();
  for(let j=1;j<=100;j++){
   const xx=j/101,yy=Math.max(1,(4-P.M**2)*xx/(1-xx));
   if(y(yy)>=T)c.lineTo(x(xx),y(yy))
  }
  c.stroke();c.setLineDash([]);
  function dot(z,selected){
   const col=selected?'white':z.elastic?blue:A.category(z)==='深度非弹性'?pink:gold;
   c.beginPath();c.arc(x(z.x),y(z.q2),selected?5.7:2.2,0,2*PI);c.fillStyle=selected?'#111b2e':col+'c4';c.fill();
   if(selected){c.strokeStyle=col;c.lineWidth=1.8;c.stroke()}
  }
  points=p.set.map(z=>{dot(z,false);return [x(z.x),y(z.q2)]});
  dot(p.event,true);points.push([x(p.event.x),y(p.event.q2)]);
  if(hover){
   const index=nearest(hover);
   if(index<0){tip.hidden=true;return}
   const z=p.set[index]||p.event;
   tip.innerHTML=`<b>${A.category(z)}</b><br>Q² = ${z.q2.toFixed(2)} GeV²<br>x = ${z.x.toFixed(3)}　θ = ${pretty(z.theta/degree,1)}°`
  }
 }
 if(hover){
  tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,hover[0]+(hover[0]<w*.48?15:-tip.offsetWidth-14)))+'px';
  tip.style.top=Math.max(-32,Math.min(h-tip.offsetHeight,hover[1]-38))+'px'
 }
}
function nearest([x,y]){
 let d=14**2,idx=-1;
 points.forEach(([u,v],i)=>{const dist=(u-x)**2+(v-y)**2;if(dist<d){idx=i;d=dist}});
 return idx
}
function selectEvent(i){
 if(i<0)return;
 if(i===proton.set.length){fire();return}
 eventAt(proton.set[i]);proton.index=i+1;syncEvent();fire()
}
function xy(e){
 const b=$('spectrum').getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]
}
$('spectrum').onpointermove=e=>{hover=xy(e);plot()};
$('spectrum').onpointerleave=()=>{hover=null;plot()};
$('spectrum').onclick=e=>{if(!isWave())selectEvent(nearest(xy(e)))};
function table(){
 const p=proton;
 open('散射事件表','log',`<p class="desc">合成样本 · 种子 ${p.seed} · 入射能量 ${p.E} GeV。点选一行可回放该事件。</p><div class="scroller"><table class="events"><thead><tr><th>序号</th><th>θ</th><th>E′ / GeV</th><th>x</th><th>Q² / GeV²</th><th>W / GeV</th><th>分类</th></tr></thead><tbody>${p.set.map((z,i)=>`<tr data-event="${i}"><td><button>${i+1}</button></td><td>${pretty(z.theta/degree,1)}°</td><td>${z.Ep.toFixed(3)}</td><td>${z.x.toFixed(3)}</td><td>${z.q2.toFixed(3)}</td><td>${z.W.toFixed(3)}</td><td>${A.category(z)}</td></tr>`).join('')}</tbody></table></div>`,690);
 $('body').querySelectorAll('[data-event]').forEach(row=>row.onclick=()=>{close();selectEvent(+row.dataset.event)})
}
$('microSave').onclick=()=>{
 if(Dao.order.includes(current))return dao.save();
 if(labs[current])return labs[current].save();
 if(isWave()){
  const rows=[['组别','序号','横坐标_mm','屏幕纵向示意_比例','箱序号','箱概率','能量_eV','缝间距_nm','缝宽_nm','相位差_rad','狭缝','路径可辨度','种子']];
  for(const [run,name] of [[electron,'当前'],[electron.reference,'对照']]){
   if(!run)continue;
   const z=run.cfg;run.hits.forEach(({x,y,bin},i)=>rows.push([name,i+1,x*12-6,y,bin,run.pdf[bin],z.energy,z.spacing,z.width,z.phase,z.slits,z.slits==='both'?z.marker:null,run.seed]))
  }
  downloadCSV('Genesis-Electrons-'+electron.hits.length+'.csv',rows)
 }else{
  const data=(z,i)=>[i,z.E,z.Ep,z.theta/degree,z.x,z.q2,z.W,z.resolution,z.nu,z.y,A.category(z),i==='当前'?null:proton.seed];
  downloadCSV('Genesis-Proton-'+proton.seed+'.csv',[['事件','E_GeV','Ep_GeV','角度_deg','x','Q2_GeV2','W_GeV','特征长度_fm','能量转移_GeV','y','分类','采样种子'], data(proton.event,'当前'),...proton.set.map((z,i)=>data(z,i+1))])
 }
};
$('microHelp').onclick=()=>{
 if(Dao.order.includes(current))return dao.help();
 if(labs[current])return labs[current].help();
 const wave=isWave();
 open(wave?'单电子双缝实验':'电子探测质子','guide',wave?`
 <div class="noticebox">先按左下方的重置键清空探测屏，逐个发射，再按「+1,000」。点「路径对照」，看记录路径前后，同样多的电子如何形成不同的分布。</div>
 <h3>哪些是测量，哪些是示意？</h3><p>屏上的每个亮点来自一次独立抽样。横坐标来自理论概率，另一个方向只用来分散亮点。波纹表示概率幅，器件比例与传播速度经过放大，没有为电子指定一条可见的经典路径。</p>
 <h3>改变路径可辨度</h3><p>在理想的平衡双缝模型中，可见度 V = √(1 − D²)。路径标记越容易区分，干涉项越弱。完全标记仍有单缝衍射包络。这里的标记指物理装置和路径之间的关联，与是否有人查看无关。</p>
 <h3>计算与对照</h3><p>屏距固定为 1 m，宽度 12 mm，划成 301 个区间。电子波长 λ ≈ 1.22643 / √E nm。远场强度正比于 sinc²(πa sin θ / λ) × [1 + V cos(2πd sin θ / λ + φ)]，a 是缝宽，d 是缝间距。单缝不含余弦项。概率在屏内归一化，图中不比较总通量。</p>
 <p>默认以种子 42 预采集 2,400 个落点。最多累积 20,000 个。改参数会按原数量重新采样。保留对照可锁定一组读数，「路径对照」则自动暂停并建立等样本量对比。研究者已知几何和相位，只从落点估计 V。</p>
 <p class="fine">延伸阅读　<a href="https://doi.org/10.1103/PhysRevLett.77.2154" target="_blank" rel="noopener noreferrer">Englert · 路径信息和干涉可见度</a></p>`:`
 <div class="noticebox">先点「价夸克」「胶子」和「海夸克」查看各组分，再点「单次碰撞」切换到散射全景。试着改变入射能量、角度或 x，观察分辨尺度。</div>
 <h3>怎样探测质子的内部？</h3><p>电子打到静止的质子上。由入射能量 E、出射能量 E′ 和散射角 θ 可重建动量转移 Q²、末态强子系统的不变质量 W 与 Bjorken x。特征长度 ℏc / √Q² 越小，能探测的结构越细。</p>
 <p>忽略电子静质量，Q² = 4EE′ sin²(θ/2)，ν = E − E′，x = Q² / (2Mν)，W² = M² + 2Mν − Q²。固定 E、θ 和 x 后，E′ 由这些关系确定。实际实验往往由测得的 E′ 反推 x。</p>
 <h3>如何读图？</h3><p>横轴是 x，纵轴为对数刻度的 Q²（GeV²）。虚线表示 Q² ≥ 1 GeV² 且 W ≥ 2 GeV 的教学筛选下界。x = 1 为弹性极限。非弹性强子末态低于质子与中性 π 介子的质量和时，暂停该事件的发射。</p>
 <p>180 个散射样本为分层生成的教学数据，不能解释成真实截面。轨迹、喷射线、质子内部的颜色和位置均为示意。一次碰撞不能定位某一颗夸克。本实验没有求解量子色动力学。</p>
 <p class="fine">延伸阅读　<a href="https://pdg.lbl.gov/2025/reviews/rpp2025-rev-structure-functions.pdf" target="_blank" rel="noopener noreferrer">PDG · 结构函数</a>　<a href="https://www.energy.gov/science/doe-explainsprotons" target="_blank" rel="noopener noreferrer">DOE · 质子</a></p>`,590)
};
function refresh(){
 if(current==='gravity')return;
 dirty=false;if(isWave())waveData();else protonData();
 takes.forEach(([label,result],i)=>{
  const row=$('take'+i);row.querySelector('.microMethod').textContent=label;row.querySelector('.conclusion').textContent=result
 });
 $('microSave').disabled=isWave()&&!electron.hits.length&&!electron.reference;
 drawScene();plot()
}
$('takes').innerHTML=names.map((n,i)=>`<button id="take${i}" style="--tone:${palette[i]}">${badge(i)}<b>${n}</b><span class="microMethod"></span><span class="conclusion"></span>${icon('right')}</button>`).join('');
names.forEach((name,i)=>$('take'+i).onclick=()=>{
 const [method,result,detail]=takes[i];open(`${name} · ${method}`,'group',`<div class="infohead" style="--tone:${palette[i]}">${badge(i)}<div><b>${result}</b><p class="fine">${isWave()?number(electron.hits.length)+' 个落点':A.category(proton.event)}</p></div></div><p>${detail}</p><div class="line"></div><p class="fine">这些结论来自五种本地分析方法。${isWave()?'它们知道能量、狭缝和相位设置，但没有读取路径可辨度。':'研究者仅依据入射能量、出射能量和角度计算。'} F4SD 使用演示规则。</p>`,480)
});
function expand(){
 const on=document.body.classList.toggle('microFull');
 $('microZoom').innerHTML=icon(on?'shrink':'expand');
 $('microZoom').setAttribute('aria-label',on?'还原画面':'放大实验画面')
}
$('microZoom').onclick=expand;
function switchLab(name){
 if(current===name)return;
 if(dialog.open)close();
 if(document.body.classList.contains('zoomed'))$('expand').click();
 if(document.body.classList.contains('microFull'))expand();
 current=name;const gravity=name==='gravity',w=isWave(),micro=w||name==='proton';
 document.body.dataset.realm=name;
 $('microLab').hidden=!micro;$('microActions').hidden=gravity;
 $('microSave').disabled=false;
 for(const [key,lab] of Object.entries(labs))lab.activate(name===key);
 dao.activate(Dao.order.includes(name)?name:null);
 $('gravityLab').hidden=!gravity;$('mode').hidden=!gravity;document.querySelector('.barRight').hidden=!gravity;
 atlas.mark(name);
 hover=null;
 if(micro){
  view=w?new WaveView($('apparatus')):new ProtonView($('apparatus'));
  if(w)experiment();else protonUI()
 }
}
let dialogHash='';
dialog.addEventListener('close',()=>{
 if(dialog.open)return;
 if(dialogHash&&dialogHash===location.hash)history.replaceState(null,'','#'+current);
 dialogHash=''
});
function fromHash(){
 const x=location.hash.slice(1);
 dialogHash=['dimensions','genesis-life','genesis-traits','genesis-variation','genesis-copy','genesis-relay','genesis-loop','genesis-selection','genesis-ecosystem','genesis-habitat','genesis-sense','genesis-inner','genesis-agency','genesis-choice','genesis-motive','genesis-meta','genesis-subject','genesis-other','genesis-culture','genesis-idea','genesis-inquiry','genesis-unseen','genesis-nested','genesis-causal','genesis-lawbirth','genesis-reality','genesis-first','genesis-logic','genesis-horizon','genesis-still','genesis-shared','genesis-we','genesis-spark','genesis-reflex','genesis-persist','genesis-fork','genesis-past','genesis-now','genesis-locality'].includes(x)?location.hash:'';
 if(x==='dimensions'){if(!current)switchLab('genesis');atlas.show();return}
 if(x==='genesis-life'){switchLab('genesis');genesis.trace();return}
 if(x==='genesis-copy'){switchLab('genesis');genesis.trace(2,'repeat');return}
 if(x==='genesis-relay'){switchLab('genesis');genesis.trace(3);return}
 if(x==='genesis-loop'){switchLab('genesis');genesis.trace(4);return}
 if(x==='genesis-selection'){switchLab('genesis');genesis.trace(5);return}
 if(x==='genesis-ecosystem'){switchLab('genesis');genesis.trace(6);return}
 if(x==='genesis-habitat'){switchLab('genesis');genesis.trace(7);return}
 if(x==='genesis-sense'){switchLab('genesis');genesis.trace(8);return}
 if(x==='genesis-inner'){switchLab('genesis');genesis.trace(9);return}
 if(x==='genesis-agency'){switchLab('genesis');genesis.trace(10);return}
 if(x==='genesis-choice'){switchLab('genesis');genesis.trace(11);return}
 if(x==='genesis-motive'){switchLab('genesis');genesis.trace(12);return}
 if(x==='genesis-meta'){switchLab('genesis');genesis.trace(13);return}
 if(x==='genesis-subject'){switchLab('genesis');genesis.trace(14);return}
 if(x==='genesis-other'){switchLab('genesis');genesis.trace(15);return}
 if(x==='genesis-culture'){switchLab('genesis');genesis.trace(16);return}
 if(x==='genesis-idea'){switchLab('genesis');genesis.trace(17);return}
 if(x==='genesis-inquiry'){switchLab('genesis');genesis.trace(18);return}
 if(x==='genesis-unseen'){switchLab('genesis');genesis.trace(19);return}
 if(x==='genesis-nested'){switchLab('genesis');genesis.trace(20);return}
 if(x==='genesis-causal'){switchLab('genesis');genesis.trace(21);return}
 if(x==='genesis-lawbirth'){switchLab('genesis');genesis.trace(22);return}
 if(x==='genesis-reality'){switchLab('genesis');genesis.trace(23);return}
 if(x==='genesis-first'){switchLab('genesis');genesis.trace(24);return}
 if(x==='genesis-logic'){switchLab('genesis');genesis.trace(25);return}
 if(x==='genesis-horizon'){switchLab('genesis');genesis.trace(26);return}
 if(x==='genesis-still'){switchLab('genesis');genesis.trace(27);return}
 if(x==='genesis-shared'){switchLab('genesis');genesis.trace(28);return}
 if(x==='genesis-we'){switchLab('genesis');genesis.trace(29);return}
 if(x==='genesis-spark'){switchLab('genesis');genesis.trace(30);return}
 if(x==='genesis-reflex'){switchLab('genesis');genesis.trace(31);return}
 if(x==='genesis-persist'){switchLab('genesis');genesis.trace(32);return}
 if(x==='genesis-fork'){switchLab('genesis');genesis.trace(33);return}
 if(x==='genesis-past'){switchLab('genesis');genesis.trace(34);return}
 if(x==='genesis-now'){switchLab('genesis');genesis.trace(35);return}
 if(x==='genesis-locality'){switchLab('genesis');genesis.trace(36);return}
 if(x==='genesis-traits'||x==='genesis-variation'){
  switchLab('genesis');genesis.trace(1,x==='genesis-variation');return
 }
 if(dialog.open&&$('gxWatch'))close();
 if(dialog.open&&$('dimTable'))close();
 switchLab(WorldAtlas.find(x)?x:'genesis')
}
window.addEventListener('hashchange',fromHash);
document.addEventListener('keydown',e=>{
 if(dialog.open||$('microLab').hidden)return;
 if(e.key==='Escape'&&document.body.classList.contains('microFull'))expand();
 if(e.code==='Space'&&!['BUTTON','INPUT','SELECT'].includes(document.activeElement.tagName)){e.preventDefault();$('mRun').click()}
});
new ResizeObserver(()=>{if(!$('microLab').hidden){drawScene();plot()}}).observe($('microScene'));
new ResizeObserver(()=>{if(!$('microLab').hidden)plot()}).observe($('microPlot'));
fromHash();
function animate(ts){
 requestAnimationFrame(animate);
 const dt=Math.min(.12,(ts-prevTS)/1000);
 if($('microLab').hidden||document.hidden||dialog.open){prevTS=ts;return}
 if(dt<.031)return;
 prevTS=ts;
 const wave=isWave(),s=wave?electron:proton;
 if(!s.running&&(!wave||s.flash<=0)&&!dirty)return;
 if(s.running)time+=dt;
 if(wave){
  if(s.running){
   s.credit+=dt*s.rate;
   const n=Math.floor(s.credit);
   if(n){s.credit-=n;add(n);if(!s.running)playUI()}
  }
  s.flash=Math.max(0,s.flash-dt*2.8)
 }else if(!s.inside&&s.running&&!disabledEvent()){
  s.progress=Math.min(1,s.progress+dt*.54);
  if(s.progress===1){
   if(s.scanning){fire(true);return}
   s.running=false;playUI()
  }
 }
 if(dirty&&ts-clock>170){refresh();clock=ts}else drawScene()
}
requestAnimationFrame(animate);

};
