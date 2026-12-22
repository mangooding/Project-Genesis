(function(){
 'use strict';
 const {limit,order,models}=Dao,{byKey,number}=WorldAtlas;
 const $=id=>document.getElementById(id);
 const art={
  void:'<circle cx="12" cy="12" r="8.5"/><path d="M2 12h4m12 0h4"/>',
  infinity:'<path d="M12 12C9 5 2 5 2 12s7 7 10 0 10-7 10 0-7 7-10 0Z"/>',
  symmetry:'<path d="M12 2v20M9 5 2 12l7 7ZM15 5l7 7-7 7Z"/>',
  conservation:'<path d="M3 6h18M12 3v18m-4 0h8M5 6l-4 9q4 4 8 0ZM19 6l-4 9q4 4 8 0Z"/>',
  recursion:'<path d="M3 3h18v18H3zM7 7h10v10H7zM11 11h2v2h-2z"/>',
  nonlocality:'<circle cx="6" cy="12" r="4"/><circle cx="18" cy="12" r="4"/><path d="M6 12h12M5 5Q12 0 19 5M5 19q7 5 14 0"/>',
  chance:'<path d="M3 12h4c6 0 5-7 10-7h4m-5 7h5M7 12c6 0 5 7 10 7h4M18 2l3 3-3 3M18 16l3 3-3 3"/>',
  irreversibility:'<path d="M5 3h14M5 21h14M6 3c0 7 5 7 5 9s-5 2-5 9M18 3c0 7-5 7-5 9s5 2 5 9M9 6h6M10 18h4"/>',
  selfReference:'<path d="M20 11a8 8 0 1 0-2 6l-5-5m1 5-1-5 5 1"/>',
  transcendence:'<path d="M3 21 4 6l14 14ZM10 3h11v11M21 3 10 14"/>'
 };
 const experiments={
  void:['停止生成',8,0,8],
  infinity:['把保留率调至 81%',15,81,5],
  symmetry:['从偏移 1‰ 开始',12,1,32],
  conservation:['扩大观测半径',9,4,92],
  recursion:['只允许分三层',3,4,3],
  nonlocality:['将距离缩至 4 格',6,4,2],
  chance:['抽样 1024 束',14,1024,37],
  irreversibility:['完整保留刻度',16,7,0],
  selfReference:['增加第二个取反开关',12,6,2],
  transcendence:['只增加方向',6,6,1]
 };
 function renderer(canvas){
  const {fit,sky,glow,ink,random}=ConflictView.stars;
  let stamp,bg;
  return (model,result,phase)=>{
   const dim=fit(canvas);if(!dim)return;
   const {c,w,h,d}=dim,key=[w,h,d].join('/');
   if(stamp!==key){stamp=key;bg=sky(w,h,d)}
   c.drawImage(bg,0,0,w,h);
   const compact=w<665;
   const upper=compact?42:56,lower=compact?69:75;
   const y=(h+upper-lower)/2;
   const scale=Math.max(.1,Math.min(w*.235,(h-upper-lower)*.48)/100);
   const divider=c.createLinearGradient(0,0,0,h);
   divider.addColorStop(0,'#95b5eb00');divider.addColorStop(.5,'#95b5eb44');divider.addColorStop(1,'#95b5eb00');
   c.fillStyle=divider;c.fillRect(w/2-.5,0,1,h);
   for(let b=0;b<2;b++){
    const tone=b?'#ffb979':'#68d9ff',pale=b?'#fff3d9':'#ddfbff';
    c.save();
    c.beginPath();c.rect(b*w/2+1,0,w/2-2,h);c.clip();
    c.translate(w*(b ? .75 : .25),y);c.scale(scale,scale);
    glow(c,0,0,154,tone+'12');
    const line=(points,color,width=1)=>{
     c.beginPath();for(const p of points)c.lineTo(p[0],p[1]);c.lineWidth=width;c.strokeStyle=color;c.stroke()
    };
    model.draw({c,tone,pale,rnd:random(305),line,ink:(...args)=>ink(c,...args),glow:(...args)=>glow(c,...args)},result.states[b],b,phase);
    c.restore()
   }
  }
 }
 globalThis.installDao=function(options,atlas){
  const {icon,open,close,downloadCSV,names,palette,badge}=options;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const canvas=$('daoField'),draw=renderer(canvas),cache=new Map();
  let key,model,view,running=false,frame,previous,painted;
  const result=()=>view.output;
  const describe=r=>'甲 '+r.readings[0]+'，乙 '+r.readings[1];
  const params=values=>model.controls.map((c,i)=>c.label+' '+values[i]+c.unit).join(' · ');
  $('daoLaws').innerHTML=order.map(k=>`<button data-realm="${k}"><svg viewBox="0 0 24 24" class="ico" aria-hidden="true">${art[k]}</svg>${models[k].title}</button>`).join('');
  $('daoLaws').onclick=e=>{
   const b=e.target.closest('button');if(b)atlas.route(b.dataset.realm)
  };
  function playLabel(){
   $('daoPlay').setAttribute('aria-label',running?'暂停推演':view?.t===limit?'从头播放':'播放推演');
   $('daoPlay').innerHTML=icon(running?'pause':'play')
  }
  function stop(){
   running=false;cancelAnimationFrame(frame);playLabel()
  }
  function redraw(){
   if(key)draw(model,result(),view.t)
  }
  function render(){
   const {t,values,backup}=view;
   const r=view.output=model.run(t,values);
   $('daoReadA').textContent=r.readings[0];$('daoReadB').textContent=r.readings[1];
   $('daoFinding').textContent=r.finding;$('daoDetail').textContent=r.detail;
   canvas.setAttribute('aria-label','第 '+t+' 拍，'+model.metric+'，'+describe(r)+'。'+r.detail);
   $('daoBeat').textContent='第 '+t+' 拍';$('daoSlider').value=t;
   $('daoBack').disabled=!t;$('daoNext').disabled=t===limit;
   $('daoEnd').innerHTML=t===limit?icon('prev')+'回起点':'看终局'+icon('right');
   for(const [i,control] of model.controls.entries()){
    $('daoParam'+i).value=values[i];$('daoValue'+i).textContent=values[i]+control.unit
   }
   $('daoTrial').textContent=backup?'还原试验前的设置':experiments[key][0];
   $('daoTrial').setAttribute('aria-pressed',!!backup);
   playLabel();redraw()
  }
  function tick(now){
   if(!key||!running)return;
   if(document.hidden||$('dialog').open){stop();redraw();return}
   const ms=reduced.matches?1100:850,dt=now-previous;
   if(dt>=ms){
    previous=now;view.t++;if(view.t===limit)stop();render()
   }else if(!reduced.matches&&now-painted>=40){
    painted=now;draw(model,result(),view.t+dt/ms)
   }
   if(running)frame=requestAnimationFrame(tick)
  }
  function start(){
   stop();if(view.t===limit)view.t=0;
   running=true;previous=painted=performance.now();render();frame=requestAnimationFrame(tick)
  }
  function seek(n){stop();view.t=Math.max(0,Math.min(n,limit));render()}
  function fresh(){return {t:model.start,values:model.controls.map(c=>c.value),backup:null}}
  function zoom(){
   const full=document.body.classList.toggle('daoFull');
   $('daoZoom').setAttribute('aria-label',full?'退出放大':'放大对照实验');
   $('daoZoom').innerHTML=icon(full?'shrink':'expand')
  }
  $('daoZoom').onclick=zoom;
  $('daoPlay').onclick=()=>{if(running){stop();redraw()}else start()};
  $('daoRestart').onclick=()=>{view.t=0;start()};
  $('daoBack').onclick=()=>seek(view.t-1);
  $('daoNext').onclick=()=>seek(view.t+1);
  $('daoEnd').onclick=()=>seek(view.t===limit?0:limit);
  $('daoSlider').oninput=e=>seek(+e.target.value);
  $('daoReset').onclick=()=>{stop();view=fresh();cache.set(key,view);render()};
  $('daoTrial').onclick=()=>{
   stop();
   if(view.backup){
    Object.assign(view,view.backup);view.backup=null
   }else{
    const [,t,...values]=experiments[key];
    view.backup={t:view.t,values:view.values};view.values=values;view.t=t
   }
   render();
   if($('daoStage').getBoundingClientRect().bottom<120)$('daoStage').scrollIntoView({block:'start'})
  };
  $('daoParams').oninput=e=>{
   const i=e.target.dataset.index;if(i===undefined)return;
   stop();view.values[i]=+e.target.value;render()
  };
  document.addEventListener('keydown',e=>{
   if(!key||$('dialog').open||e.metaKey||e.ctrlKey||e.altKey)return;
   if(e.key==='Escape'&&document.body.classList.contains('daoFull'))zoom();
   if(e.target.closest('input,select,button'))return;
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();seek(view.t+(e.key==='ArrowRight'?1:-1))}
   if(e.code==='Space'){e.preventDefault();$('daoPlay').click()}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&running){stop();redraw()}});
  new ResizeObserver(redraw).observe(canvas);
  function series(){return Array.from({length:limit+1},(_,i)=>model.run(i,view.values))}
  function pause(){stop();redraw()}
  function help(){
   pause();
   open('大道十问 · '+model.title,'guide',`<div class="noticebox">${model.question}</div>
    <h3>甲 · ${model.worlds[0]}　乙 · ${model.worlds[1]}</h3><p>${model.method}</p>
    <h3>亲手试一次</h3><p>${model.guide}</p>
    <p>点「${experiments[key][0]}」会载入一组对照条件，再按同一按钮就能还原。拖动拍号或用左右方向键观察变化，按空格播放。逐拍记录可以回到任一拍。</p>
    <p>从上方切换十个实验。离开时暂停，回来后保留进度。打开关联实验后，点「大道十问」即可回到刚才的问题。世界总表将所有实验归入五层，编号只表示创建顺序。</p>
    <p class="fine">这些实验是在给定公理下进行的有限推演。画面与读数用于比较假设，不能证明真实宇宙遵循这些规则。</p>`,575)
  }
  $('daoMethod').onclick=()=>{
   pause();
   open(model.title+' · 推演规则','laws',`<h3>${model.question}</h3><p>${model.method}</p>
    <div class="dMath">${params(view.values)}<br>第 ${view.t} 拍 · ${model.metric}　${describe(result())}</div>
    <p class="fine">只比较给定规则下的结果。画面是模型示意，拍号是推演步数。</p>`,545)
  };
  $('daoRecord').onclick=()=>{
   pause();
   const rows=series().map((r,t)=>`<tr class="${view.t===t?'on':''}"><th><button data-beat="${t}" aria-label="跳到第 ${t} 拍">${t}</button></th><td>${r.readings[0]}</td><td>${r.readings[1]}</td><td>${r.finding}</td></tr>`).join('');
   open(model.title+' · 逐拍记录','chart',`<p>${params(view.values)}。点拍号回看当时的对照。</p><div class="trRecords" id="daoRows"><table><thead><tr><th>拍</th><th>甲 · ${model.metric}</th><th>乙 · ${model.metric}</th><th>观察</th></tr></thead><tbody>${rows}</tbody></table></div>`,680);
   $('daoRows').onclick=e=>{const b=e.target.closest('button');if(b){close();seek(+b.dataset.beat)}}
  };
  $('daoTeam').onclick=()=>{
   pause();
   const rows=series(),first=rows.findIndex(r=>r.readings[0]!==r.readings[1]),now=view.t;
   const altered=model.controls.map((c,i)=>{
    const values=view.values.slice();
    values[i]=values[i]===c.min?c.max:c.min;
    return '只把'+c.label+'调至 '+values[i]+c.unit+'，同一拍的读数为'+describe(model.run(now,values))+'。'
   });
   const comments=[
    ['两种规则','以'+model.metric+'为指标。第 0 拍，'+describe(rows[0])+'。第 '+now+' 拍，'+describe(rows[now])+'。'],
    ['寻找分歧',first<0?'两侧的读数在这 17 个时刻始终相同。换一组条件，再检验这个结论。':'第 '+first+' 拍是两侧显示的读数首次不同的时刻。'+rows[first].detail],
    ['改变初始条件',altered[0]],
    ['单独调整参数',altered[1]],
    ['推演边界','第 16 拍，'+describe(rows[limit])+'。这项比较仅覆盖当前的两组规则与选定参数。']
   ];
   open('五位研究者 · '+model.title,'group',comments.map(([k,v],i)=>`<div class="iReview" style="--tone:${palette[i]}">${badge(i)}<div><b>${names[i]} · ${k}</b><p>${v}</p></div></div>`).join(''),560)
  };
  function save(){
   pause();
   const rows=[['编号','层级','实验','拍',...model.controls.map(c=>c.label+c.unit),'甲规则','乙规则','指标','甲读数','乙读数','观察','说明']];
   series().forEach((r,t)=>rows.push([byKey.get(key).id,byKey.get(key).layer,model.title,t,...view.values,...model.worlds,model.metric,...r.readings,r.finding,r.detail]));
   downloadCSV('Genesis-'+key+'.csv',rows)
  }
  function activate(next){
   if(!next&&!key)return;
   stop();if(document.body.classList.contains('daoFull'))zoom();
   key=next;$('daoLab').hidden=!key;
   if(!key)return;
   model=models[key];
   if(!cache.has(key))cache.set(key,fresh());
   view=cache.get(key);
   const item=byKey.get(key),related=byKey.get(model.link);
   for(const b of $('daoLaws').children)b.setAttribute('aria-pressed',b.dataset.realm===key);
   $('daoIndex').textContent=number(item.id)+'　'+item.layer+'  /  '+item.title;
   $('daoTitle').textContent=model.question;
   $('daoSideA').textContent='甲 · '+model.worlds[0];
   $('daoSideB').textContent='乙 · '+model.worlds[1];
   for(const span of $('daoSides').querySelectorAll('.daoMetric'))span.textContent=model.metric;
   $('daoParams').innerHTML=model.controls.map((p,i)=>`<label for="daoParam${i}"><span>${p.label}</span><output for="daoParam${i}" id="daoValue${i}"></output><input id="daoParam${i}" data-index="${i}" type="range" min="${p.min}" max="${p.max}" value="${view.values[i]}"></label>`).join('');
   $('daoGuide').textContent=model.guide;
   $('daoLayer').textContent='关联实验 · '+related.layer;
   $('daoRelated').innerHTML=number(related.id)+' '+related.title+icon('right');
   $('daoBridge').textContent=model.bridge;
   $('daoRelated').onclick=()=>{atlas.route(model.link);window.scrollTo(0,0)};
   render()
  }
  return {activate,help,save}
 }
})();
