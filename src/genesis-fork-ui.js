(function(){
 'use strict';
 const F=GenesisFork,seq=n=>Array.from({length:n},(_,i)=>i),sites=seq(7);
 const pages={path:'我还是我吗',split:'独立延续',join:'共同后继',return:'消亡与重现',survey:'64 张接触表'};
 const cases={
  natural:'自然演化',sourceErase:'擦除源记录',sourceCut:'阻断源响应',sourceRescue:'补回源记录',
  leftOnly:'只留上支',rightOnly:'只留下支',neither:'两支都清空',
  leftErase:'擦除 2 号',leftCut:'阻断 2 号',leftRescue:'补回 2 号',rightErase:'擦除 3 号',rightCut:'阻断 3 号',rightRescue:'补回 3 号',
  soloLeftErase:'只留上支 · 擦除',soloLeftCut:'只留上支 · 阻断',soloLeftRescue:'只留上支 · 补回',
  soloRightErase:'只留下支 · 擦除',soloRightCut:'只留下支 · 阻断',soloRightRescue:'只留下支 · 补回',
  variantLeft:'只改 2 号 D',variantRight:'只改 3 号 K',variantBoth:'两边都改',
  echoOff:'清空第 8 步的 1 号环',jointErase:'擦除汇合记录',jointCut:'阻断汇合响应',jointRescue:'补回汇合记录'
 };
 const sea='#7ef0d2',amber='#ffd293',purple='#c5afff',soft='#90acc9',ice='#e5efff';
 const points=[[58,152],[187,62],[187,242],[273,152],[359,62],[359,242],[488,152]];
 const route=p=>p.slice(0,3).map(i=>'ABCDEFGHIJK'[i]).join(' → ');
 const group=s=>'<div class="fkTools">'+s+'</div>',para=s=>'<p>'+s+'</p>',head=s=>'<h3>'+s+'</h3>';
 const dot=(x,y,r,c,b='none',w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+b+'" stroke-width="'+w+'" fill="'+c+'"/>';
 const text=(x,y,s,c,size)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" fill="'+c+'" font-size="'+size+'">'+s+'</text>';
 const sky=seq(174).map(i=>dot(i*131.3%546,i*i*31.267%304,i%6?.52:.92,'#c4dafa60')).join('');
 function picture(row,active){
  let g=sky;
  F.links.forEach((ns,i)=>ns.forEach(j=>{
   if(i>=j)return;
   const [x,y]=points[i],[a,b]=points[j];
   g+='<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="'+(active[i]||active[j]?'#6bb9bd98':'#3a506b')+'" stroke-width="1.7"/>';
   g+=dot((x+a)/2,(y+b)/2,2.6,'#5a7897')
  }));
  points.forEach(([x,y],i)=>{
   const v=row[i],c=active[i]?(i===6?amber:i===1||i===4?sea:i===2||i===5?purple:ice):v?soft:'#57708f';
   g+='<g><title>'+ (i+1)+' 号环 · '+v+(active[i]?' · 完整自读':'')+'</title>';
   if(active[i])g+=dot(x,y,52,c+'0a')+dot(x,y,46,c+'11',c+'4a');
   g+=dot(x,y,38,'#081527',c+'6e',1.6)+dot(x,y,30,c+'0d',c+'4a');
   for(let j=0;j<11;j++){
    const theta=2*Math.PI*j/11,X=x+38*Math.sin(theta),Y=y-38*Math.cos(theta),on=(v>>j)&1;
    if(on)g+=dot(X,Y,7,c+'26');
    g+=dot(X,Y,on?4.3:3.5,on?c:'#0a1827',on?'#e8f8ff':'#4d617d',1)
   }
   g+=text(x,y-10,i+1+' 号',c,13)+text(x,y+10,v,v?ice:soft,17)+'</g>'
  });
  const list=sites.filter(i=>active[i]).map(i=>i+1);
  return '<svg viewBox="0 0 546 304" role="img" aria-label="七环当前状态 '+row.join('、')+'，完整自读位置 '+(list.join('、')||'无')+'">'+g+'</svg>'
 }
 const button=(key,text,sel=false)=>'<button data-fk="'+key+'"'+(sel?' aria-pressed="true"':'')+'>'+text+'</button>';
 const flag=b=>b?'<em>通过</em>':'<strong>未通过</strong>';
 const coords=r=>sites.filter(i=>r[i]).map(i=>i+1).join('、')||'无';
 const timeline=[0,4,8,12,16,20,24];
 globalThis.installForkPanel=function({downloadCSV}){
  const root=document.getElementById('gxForkPanel'),$=s=>document.getElementById('fk'+s);
  const basic=F.create(),base=basic.run(),track=basic.at,entry=new URLSearchParams(location.search).get('fork');
  let page='path',arm='natural',time=4,code=46,model=basic,path=base,timer,rows,variants;
  root.innerHTML='<div id="fkHead"><div id="fkPages">'+Object.keys(pages).map(k=>button('page-'+k,pages[k])).join('')+
   '</div><button id="fkSave" data-fk="save">导出轨迹</button></div>'+
   '<div id="fkGrid"><section id="fkStage"><div id="fkStatus"></div><div id="fkMap"></div>'+
   '<div id="fkNow"></div><div id="fkTimes">'+timeline.map(t=>button('time-'+t,t+' 步')).join('')+'</div>'+
   '<input type="range" id="fkSlider" min="0" max="24" value="4" aria-label="查看步数">'+
   '<div id="fkControls">'+button('previous','上一步')+button('play','播放')+button('next','下一步')+button('jump','下一次接触')+button('end','看最终周期')+'</div>'+
   '<p id="fkFoot"></p></section><section id="fkInfo"></section></div>'+
   '<details id="fkMethod"><summary>哪些是预设，哪些是测出来的？</summary>'+
   para('每个环沿用「我还在」的 11 处差异、跨距 3 和规则 172。七个位置按图连通。只有 1 号环由状态 1359 开始。每步先在各环内同步更新，每四步再让相邻环的同一位接触。图上的线仅代表可接触的邻居。')+
   para('接触时原本亮的位熄灭。暗位在恰好一位或两位邻居亮时查表，其余情况保持暗。按邻居总数 2、3、4 分组，每组依次对应亮一位、亮两位，共六个开关。编号是从低到高六位的数值。默认用表 46。位置、表和节律是人为设定的，更新过程没有身份、亲缘、目标或复制指令。')+
   para('从当前状态放手推演三步，按「差异自读」的五项检验查每个环内的响应、记录和反馈。若遇到接触，一并计算外环的输入。擦除翻转第二步的一位记录，阻断取消第一步的一位响应，补回只在阻断后恢复记录。单独保留一支是在第 4 步把另一环清零一次。干预后沿原规则继续。')+
   para('周期要求七环的 77 位和接触相位都相同。从最后一次干预后才开始判重。4096 步内未重复就保留未知。终止要求最终周期每一步、每一环均无完整环内自读。此处只检验环内探针，不能认定主观体验、同一主体或死后复生。')+'</details>';
  function pause(){
   clearInterval(timer);timer=null;
   const b=$('Controls').querySelector('[data-fk="play"]');b.textContent='播放'
  }
  const which=(key,t)=>basic.at(basic.run(key),t);
  const buttons=keys=>group(keys.map(k=>button('arm-'+k,cases[k],k===arm)).join(''));
  const actions=p=>p.actions.map(a=>'第 '+a.t+' 步'+(a.b===null?'清空':'翻转')+(a.i+1)+' 号环'+(a.b===null?'':'的 '+'ABCDEFGHIJK'[a.b]+' 位')).join('，');
  function render(){
   const x=track(path,time),active=x.map((_,i)=>model.active(x,time,i)),list=sites.filter(i=>active[i]);
   $('Status').innerHTML='<b>第 '+time+' 步</b><span>表 '+model.code+'　·　'+cases[arm]+'</span>';
   $('Map').innerHTML=picture(x,active);
   $('Now').innerHTML=(list.length?'<em>'+list.map(i=>i+1).join('、')+' 号环自读</em>':'这一步没有完整自读')+
    '<span>'+(list.length===1&&time%4===0?route(model.events(x[list[0]])[0]):'距下次接触 '+(4-time%4)+' 步')+'</span>';
   $('Slider').value=time;
   for(const b of $('Times').children)b.setAttribute('aria-pressed',+b.dataset.fk.slice(5)===time);
   $('Controls').querySelector('[data-fk="previous"]').disabled=!time;
   $('Controls').querySelector('[data-fk="end"]').disabled=!path.period;
   $('Foot').textContent=(actions(path)||'每个圆周上的 11 个点从顶部顺时针对应 A 至 K。数字为环状态')+'。'+
    (path.period?'从第 '+path.start+' 步起，每 '+path.period+' 步重复一次。'+(model.live(path)?'周期内有自读。':'最终周期无自读。'):'尚未找到周期。');
   root.querySelectorAll('[data-moment]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.moment===time))
  }
  function story(){
   const notes=['起点只有一个自读','两支互为镜像','原位置再次自读','汇到新的位置','再次分开','四处同时自读','整个世界回到起点'];
   return head('哪一支继承了最初的「我」？')+
    para('试着交换 2 和 3 号环，再交换 5 和 6 号环。连线、初态和以后的每一帧都保持不变。仅凭这段历史，挑不出唯一的继承者。')+
    '<div id="fkStory">'+timeline.map((t,j)=>'<button data-moment="'+t+'" data-fk="moment-'+t+'"><span>'+t+' 步</span><b>'+coords(track(base,t))+' 号</b><span>'+notes[j]+'</span></button>').join('')+'</div>'+
    para('第 8 步，原来的位置和图样都回来了。直到第 24 步，七个环才一起回到最初状态。')+
    group(button('page-split','试着只留一支 ›')+button('page-return','追踪重现'))
  }
  function split(){
   return head('拿走另一支，它还能继续吗？')+
    buttons(['natural','leftOnly','rightOnly','neither'])+
    para('第 4 步，两支都有 A → I → J 的自读。只留上支，会在 2、5 号之间往返。只留下支，会在 3、6 号之间往返。两个周期各长 8 步，经过的位置完全分开。')+
    '<div class="fkPair"><div>上支单独延续<b>2　⇄　5</b></div><div>下支单独延续<b>3　⇄　6</b></div></div>'+
    head('两支真的都依赖源头吗？')+buttons(['sourceErase','sourceCut','sourceRescue'])+
    para('对第 0 步的自读单独做干预。擦掉 C，或者阻断 D，两支都无法如期自读。阻断后只补回 C，两支一起回来。')+
    '<details'+(arm.startsWith('solo')?' open':'')+'><summary>对单独留下的分支再做一次检验</summary>'+
    buttons(['soloLeftErase','soloLeftCut','soloLeftRescue','soloRightErase','soloRightCut','soloRightRescue'])+
    para('取走另一支后，单支仍经得起相同检验。阻断 I 或擦除 J 都使最终周期没有自读，只补回 J 即可复原。')+'</details>'
  }
  function join(){
   variants??=basic.variants();
   const samples=['natural','variantLeft','variantRight','variantBoth'];
   return head('第 12 步，两条来路汇入 7 号环')+
    buttons(['natural','leftErase','leftCut','leftRescue','rightErase','rightCut','rightRescue'])+
    para('干预任一支，7 号环在第 12 步都没能自读。补回那一支的 J 位，7 号环恢复自读。两边都对这次汇合有用。')+
    head('如果两支带来不同的痕迹呢？')+
    '<div class="fkCompare">'+samples.map(k=>{
     const s=which(k,12)[6],e=basic.events(s)[0];
     return '<button data-fk="arm-'+k+'" aria-pressed="'+(arm===k)+'"><span>'+cases[k]+'</span><b>'+s+'</b><span>'+(e?route(e):'无自读')+'</span></button>'
    }).join('')+'</div>'+
    para('两个改动都发生在第 4 步。单改任一边，7 号环的自读都消失了。一起改，它却走出第三条路径 G → H → I。此时其他环仍有活动。')+
    para('每边可不动或翻一位，共 '+variants.length+' 对。'+variants.filter(v=>v.novel).length+' 对产生了与自然组和两个单改组都不同的完整自读状态。')+
    group(button('trace','追踪新路径的结局 ›'))
  }
  function fate(){
   return head('哪一种消失，才算结束？')+
    buttons(['natural','echoOff','jointErase','jointCut','jointRescue','variantBoth'])+
    para('第 8 步的 1 号环与起点完全相同。此时清空它，第 12 步的 7 号环仍能自读，但整个世界要到第 32 步才回到原点。')+
    para('在第 12 步的 7 号环上阻断 I 或擦除 J，亮暗仍在变化，最终周期却再也找不到完整自读。只补回 J，自读又能按时返回。')+
    '<div class="fkCompare">'+['natural','echoOff','jointErase','jointRescue','variantBoth'].map(k=>{
     const p=basic.run(k);
     return '<button data-fk="arm-'+k+'" aria-pressed="'+(arm===k)+'"><span>'+cases[k]+'</span><b>'+p.start+' 步起</b><span>'+(basic.live(p)?'仍有自读':'自读终止')+'</span></button>'
    }).join('')+'</div>'+
    para('两边都改后，第 1083 步才进入没有自读的周期。这里的「轮回」只指结构重现。没有证据表明一个已终止的主体重新醒来。')
  }
  function survey(){
   rows??=F.survey();
   const r=rows[code],keys=['twin','source','split','merged','back'];
   const names=['第 4 步出现相同的两支','源记录对两支都必要','两支可各自独立自续','第 12 步共同形成后继','第 24 步回返且依赖汇合记录'];
   return head('如果换一条接触法则')+
    para('保持同一个起点和同一张网。下表每个开关决定接触时，暗位在对应条件下能否点亮。')+
    '<div id="fkBits"><span>相邻环数</span><span>一位亮</span><span>两位亮</span>'+
    seq(3).map(i=>'<b>'+(i+2)+'</b>'+[2*i,2*i+1].map(j=>button('bit-'+j,code>>j&1?'开':'关',!!(code>>j&1))).join('')).join('')+'</div>'+
    group([0,4,6,38,46,63].map(k=>button('code-'+k,'表 '+k,k===code)).join(''))+
    '<div id="fkCounts"><span>逐级检验</span><span>64 张中</span><span>表 '+code+'</span>'+
    keys.map((k,i)=>'<span>'+names[i]+'</span><b>'+rows.filter(x=>x[k]).length+'</b><span>'+flag(r[k])+'</span>').join('')+'</div>'+
    para('全部通过的表号为 '+rows.filter(x=>x.back).map(x=>x.code).join('、')+'。没有通过只表示这条路没走通。这里固定了网络、时刻和探针，结果不能外推到所有宇宙。')
  }
  function show(){
   pause();model=page==='survey'&&code!==46?F.create(code):basic;path=model.run(arm);
   $('Save').textContent=page==='survey'?'导出 64 张表':'导出轨迹';
   for(const b of $('Pages').children)b.setAttribute('aria-pressed',b.dataset.fk==='page-'+page);
   $('Info').innerHTML=({path:story,split,join,return:fate,survey})[page]();
   $('Slider').max=Math.max(24,path.states.length);render()
  }
  function go(k){
   page=k;arm='natural';time=({path:4,split:4,join:12,return:24,survey:12})[k];
   show()
  }
  function choose(k){
   arm=k;
   time=page==='return'?(k==='echoOff'?32:k==='variantBoth'?12:24):page==='join'?12:k.startsWith('solo')?12:['leftOnly','rightOnly'].includes(k)?8:4;
   show()
  }
  function save(){
   if(page==='survey'){
    downloadCSV('Genesis-Fork-Laws.csv',[['接触表','成对','源必要','独立','重聚','回返','最终周期'],...rows.map(r=>[r.code,+r.twin,+r.source,+r.split,+r.merged,+r.back,r.period])]);return
   }
   const data=[['接触表','实验','步','接触相位',...sites.map(i=>'环'+(i+1)),'本步干预','完整环内自读位置','周期起点','周期长度']];
   path.states.forEach((x,t)=>{
    const active=sites.filter(i=>model.active(x,t,i)).map(i=>i+1);
    data.push([model.code,cases[arm],t,t%4,...x,actions({actions:path.actions.filter(a=>a.t===t)}),active.join('、'),path.start??'',path.period??''])
   });
   downloadCSV('Genesis-Fork-'+arm+'.csv',data)
  }
  function move(t){
   const max=+$('Slider').max;
   time=Math.min(max,Math.max(0,t));render()
  }
  $('Slider').oninput=e=>{pause();move(+e.target.value)};
  root.onclick=e=>{
   const el=e.target.closest('[data-fk]');
   if(!el)return;
   const key=el.dataset.fk,[action,k]=key.split('-');
   if(action==='play'){
    if(timer){pause();return}
    if(time>=+$('Slider').max)move(0);
    el.textContent='暂停';
    timer=setInterval(()=>{move(time+1);if(time>=+$('Slider').max)pause()},630);return
   }
   pause();
   if(action==='page')go(k);
   else if(action==='arm')choose(k);
   else if(action==='time'||action==='moment')move(+k);
   else if(action==='trace'){page='return';choose('variantBoth');move(path.start)}
   else if(action==='next')move(time>=+$('Slider').max?0:time+1);
   else if(action==='previous')move(time-1);
   else if(action==='jump')move(time>=+$('Slider').max?0:time+4-time%4);
   else if(action==='end')move(path.start+path.period);
   else if(action==='save')save();
   else if(action==='code'||action==='bit'){
    code=action==='bit'?code^(1<<+k):+k;show()
   }
   if(!el.isConnected)root.querySelector('[data-fk="'+key+'"]')?.focus({preventScroll:true})
  };
  if(entry==='variant'){page='join';choose('variantBoth')}
  else if(entry==='death'){page='return';choose('jointErase')}
  else go(Object.hasOwn(pages,entry)?entry:'path');
  return {pause,dispose(){pause();root.onclick=$('Slider').oninput=null}}
 }
})();
