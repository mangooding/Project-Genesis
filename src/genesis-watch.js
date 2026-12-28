(function(){
 'use strict';
 const {width:W,height:H,limit}=GenesisModel;
 const {section,scan,fork,before,after,overlap}=GenesisTrace;
 const $=id=>document.getElementById(id);
 const modes={original:'原场',half:'擦去一半',remove:'移除整团',alone:'仅留这团'};
 const dec=n=>n.toFixed(2);
 const mod=(v,size)=>(v%size+size)%size;

 // Use a fixed window for the whole clip. Unwrap a seam-crossing family locally.
 function windowFor(event,wrap,wide,line){
  if(!event||wide)return {x:0,y:0,w:W,h:H};
  const anchor=event.parents.at(-1).cells[0],ax=anchor%W,ay=Math.floor(anchor/W);
  const delta=(x,size)=>wrap?mod(x+size/2,size)-size/2:x;
  let l=ax,r=ax,u=ay,b=ay;
  const end=line?line.end:event.t+after-1;
  for(let t=event.t-before;t<=end;t++)for(const node of line?line.rows.get(t):section(event,t)){
   for(const i of node.cells){
    const x=ax+delta(i%W-ax,W),y=ay+delta(Math.floor(i/W)-ay,H);
    l=Math.min(x,l);r=Math.max(x,r);u=Math.min(y,u);b=Math.max(y,b)
   }
  }
  const h=Math.min(H,Math.max(22,b-u+10,Math.ceil((r-l+10)*2/3))),w=Math.floor(1.5*h);
  let x=Math.round((l+r+1-w)/2),y=Math.round((u+b+1-h)/2);
  if(!wrap){x=Math.max(0,Math.min(W-w,x));y=Math.max(0,Math.min(H-h,y))}
  return {x,y,w,h}
 }
 function microscope(canvas,window,wrap){
  const {x,y,w,h}=window,scale=Math.min(24,Math.max(6,Math.ceil(930/w)));
  const render=GenesisView.surface(scale,w,h),values=new Float32Array(w*h);
  const labels=new Uint8Array(W*H),ctx=canvas.getContext('2d');
  canvas.width=w*scale;canvas.height=h*scale;
  const index=(a,b)=>mod(b+y,H)*W+mod(a+x,W);
  return (f,nodes,ghost)=>{
   labels.fill(0);
   nodes.forEach((node,k)=>{for(const i of node.cells)labels[i]=k+1});
   for(let b=0;b<h;b++)for(let a=0;a<w;a++)values[b*w+a]=f.light[index(a,b)];
   ctx.drawImage(render(values,wrap&&w===W),0,0);
   if(!nodes.length)return;
   ctx.save();ctx.scale(scale,scale);
   // Only annotate observed masks. Dashed outlines in a control are reference positions.
   for(let j=1;j<=nodes.length;j++){
    ctx.beginPath();
    const edge=(a,b,dx,dy)=>{ctx.moveTo(a,b);ctx.lineTo(a+dx,b+dy)};
    for(let b=0;b<h;b++)for(let a=0;a<w;a++){
     if(labels[index(a,b)]!==j)continue;
     if(labels[index(a-1,b)]!==j||a===0)edge(a,b,0,1);
     if(labels[index(a+1,b)]!==j||a===w-1)edge(a+1,b,0,1);
     if(labels[index(a,b-1)]!==j||b===0)edge(a,b,1,0);
     if(labels[index(a,b+1)]!==j||b===h-1)edge(a,b+1,1,0)
    }
    ctx.strokeStyle=ghost?'#e5efffcc':j===1?'#d1fff4':'#ffcc83';
    if(ghost)ctx.setLineDash([.55,.45]);
    ctx.lineWidth=Math.max(2.4/scale,.11);ctx.stroke()
   }
   ctx.restore()
  }
 }

 globalThis.installGenesisWatch=function({open,close,icon,downloadCSV}){
  let active;
  function show(config,world,refresh,jump,page,demo,visit){
   if(active)active();
   const off=Dao.order.filter(k=>!config[k]).map(k=>Dao.models[k].title);
   const settings='种子 '+config.seed+'　回流 '+config.feed+'‰　额外耗散 '+config.fade+'‰';
   open('寻生 · 追踪自发分裂','eye',
    '<div id="gxWatch"><div id="gwWait" role="status">正在追踪第 0 至 80 拍的亮区…</div></div>',1030);
   const root=$('gxWatch');
   let running=0,pending=0,analysis,event,branch,t,mode='original',start,end;
   let wide=false,paint,compare,aloneReport,line,copies,relay,loop,selection,ecosystem,habitat,sense,inner,agency,choice,motive,meta,subject,other,culture,idea,inquiry,unseen,nested,causal,lawbirth,reality,first,logic,horizon,still,shared,we,spark,reflex,persist,forkPanel,pastPanel,nowPanel,localityPanel;
   const maskAt=n=>line?line.rows.get(n):event?section(event,n):[];
   const again=()=>root.isConnected&&$('dialog').open&&active===cleanup;
   function stop(){
    clearTimeout(running);running=0;
    if($('gwPlay')){$('gwPlay').innerHTML=icon('play');$('gwPlay').setAttribute('aria-label','播放记录')}
   }
   function cleanup(e){
    // A queued close event may belong to the previous use of this dialog.
    if(active!==cleanup||(e&&$('dialog').open))return;
    stop();cancelAnimationFrame(pending);$('dialog').removeEventListener('close',cleanup);
    copies?.dispose();relay?.dispose();loop?.dispose();selection?.dispose();ecosystem?.dispose();habitat?.dispose();sense?.dispose();inner?.dispose();agency?.dispose();choice?.dispose();motive?.dispose();meta?.dispose();subject?.dispose();other?.dispose();culture?.dispose();idea?.dispose();inquiry?.dispose();unseen?.dispose();nested?.dispose();causal?.dispose();lawbirth?.dispose();reality?.dispose();first?.dispose();logic?.dispose();horizon?.dispose();still?.dispose();shared?.dispose();we?.dispose();spark?.dispose();reflex?.dispose();persist?.dispose();forkPanel?.dispose();pastPanel?.dispose();nowPanel?.dispose();localityPanel?.dispose();active=null;root.replaceChildren()
   }
   active=cleanup;$('dialog').addEventListener('close',cleanup);
   function compute(step,done){
    cancelAnimationFrame(pending);
    function batch(){
     if(!again())return;
     const deadline=performance.now()+14;
     do{
      if(step()){pending=0;done();return}
     }while(performance.now()<deadline);
     pending=requestAnimationFrame(batch)
    }
    pending=requestAnimationFrame(batch)
   }
   function build(){
    refresh();
    analysis=scan(world.frames,world.wrap);
    const {events,splits}=analysis;
    const depth=Math.max(0,...events.map(e=>e.depth));
    const choices=events.map((e,i)=>'<option value="'+i+'">事件 '+(i+1)+'　·　第 '+e.t+' 拍　·　连续 '+e.depth+' 次</option>');
    root.innerHTML=
     '<div id="gwTop"><div class="segments" id="gwTabs" role="group" aria-label="研究视角"><button>追踪分裂</button><button>遗传与变异</button><button>自我复制</button><button>信息接力</button><button>因果闭环</button><button>自然选择</button><button>生态系统</button><button>环境记忆</button><button>感知与学习</button><button>内部世界</button><button>自我与非我</button><button>自主选择</button><button>内生目标</button><button>自改法则</button><button>主体涌现</button><button>彼此与群体</button><button>跨代文明</button><button>思想演化</button><button>思想与真理</button><button>未见之物</button><button>嵌套宇宙</button><button>跨界因果</button><button>大道自生</button><button>现实涌现</button><button>第一道差异</button><button>逻辑涌现</button><button>可能性涌现</button><button>静止宇宙</button><button>共同世界</button><button>你我初现</button><button>觉知之初</button><button>差异自读</button><button>我还在</button><button>分身与重聚</button><button>多重过去</button><button>多重现在</button><button>各自的现实</button></div><span>'+(demo==='repeat'?'再分裂样本':demo?'分枝样本':'原场')+' · '+settings+'</span><span>'+(off.length?'关闭了'+off.join('、'):'十道全开')+'</span></div>'+
     '<div id="gxLocalityPanel" hidden></div><div id="gxNowPanel" hidden></div><div id="gxPastPanel" hidden></div><div id="gxForkPanel" hidden></div><div id="gxPersistPanel" hidden></div><div id="gxReflexPanel" hidden></div><div id="gxSparkPanel" hidden></div><div id="gxWePanel" hidden></div><div id="gxSharedPanel" hidden></div><div id="gxStillPanel" hidden></div><div id="gxHorizonPanel" hidden></div><div id="gxLogicPanel" hidden></div><div id="gxFirstPanel" hidden></div><div id="gxRealityPanel" hidden></div><div id="gxLawbirthPanel" hidden></div><div id="gxCausalPanel" hidden></div><div id="gxNestedPanel" hidden></div><div id="gxUnseenPanel" hidden></div><div id="gqPanel" hidden></div><div id="gkPanel" hidden></div><div id="gvPanel" hidden></div><div id="gyPanel" hidden></div><div id="guPanel" hidden></div><div id="gzPanel" hidden></div><div id="gmPanel" hidden></div><div id="gcPanel" hidden></div><div id="gjPanel" hidden></div><div id="gnPanel" hidden></div><div id="giPanel" hidden></div><div id="ghPanel" hidden></div><div id="gePanel" hidden></div><div id="gsPanel" hidden></div><div id="glPanel" hidden></div><div id="grPanel" hidden></div><div id="gpPanel" hidden></div><div id="gtPanel" hidden></div><div id="gwExperiment">'+
     '<div id="gwSummary"><div>一分为二 <b>'+splits+'</b> 次</div><div>通过筛选 <b>'+events.length+'</b> 次</div><div>最长连续分裂 <b>'+depth+'</b> 次</div></div>'+
     '<div id="gwGrid"><div id="gwLeft">'+
     '<div id="gwTools"><div id="gwModes" class="segments" role="group" aria-label="干预方式">'+Object.entries(modes).map(([key,label])=>'<button data-trial="'+key+'">'+label+'</button>').join('')+'</div>'+
     '<button class="smallbtn" id="gwWide"></button></div>'+
     '<div id="gwViews"><figure><canvas id="gwCanvas" aria-label="原场亮区"></canvas><figcaption id="gwLabel"></figcaption></figure>'+
     '<figure hidden><canvas id="gwCompare" aria-label="对照世界"></canvas><figcaption id="gwLabelB"></figcaption></figure>'+
     '<div hidden id="gwBusy" role="status">从同一种子重新推演…</div></div>'+
     '<div id="gwPlayer"><button id="gwPlay" aria-label="播放记录"></button><output id="gwBeat" for="gwTime"></output><input type="range" id="gwTime" aria-label="回看分裂过程"><button class="smallbtn" id="gwReplay">从头回看</button></div>'+
     '<div id="gwSteps"></div></div>'+
     '<div id="gwRight"><select id="gwPick" aria-label="选择分裂事件">'+choices.join('')+'</select>'+
     '<div id="gwStory"></div><div id="gwReadout"></div><button id="gwChain"></button><div id="gwChildren"></div>'+
     '<div id="gwLinks"><button class="smallbtn" id="gwJump">回到原场'+icon('right')+'</button><button class="smallbtn" id="gwSave">'+icon('chart')+'导出记录</button></div></div></div>'+
     '<p class="fine">这里观察的是虚构网格中的亮度模式。持续分裂可作为类生命迹象，尚不能证明遗传或自主进化。</p>'+
     '<details id="gwMethod"><summary>判据、干预与局限</summary>'+
     '<p>原场沿用十道规则。程序只在每拍结束后读数，无法看到两拍之间的短暂分合。亮度达到 0.20 的格子按上下左右相连，至少 4 格算一个亮区。</p>'+
     '<p>一次分开要求原团只连向两个亮区，两支都没有其他来源。每支至少一半面积与原团重叠，且各自保留原团至少 20% 的格子，合计至少 60%。</p>'+
     '<p>通过筛选还要求分开前连续 4 拍、分开起两支各连续 5 拍，每拍保持独立，面积在 12 到 345 格之间，紧致度 4π × 面积 / 周长² 至少为 0.18。连续跟踪时须一对一衔接，重叠不少于双方各自面积的一半。</p>'+
     '<p>周转倍数用当拍末亮区内累计转化量与耗散量的较小值除以此刻区内总亮度，逐拍须达到 0.5。边界是亮度等值线。周转描述格子里的流量，不能证明存在膜或个体代谢。</p>'+
     '<p>连续次数取从一条分支能追到的最长分裂链，遇到合并或断档就停止。形状分开也可能来自亮度跌破阈值，筛选没有检验遗传信息。</p>'+
     '<p>干预发生在分开前 4 拍。擦去一半按局部横坐标从左到右取整团格数的一半，移除整团清零其光，虚线标记原场位置。仅留这团会清空其余光，保留全场暗质。移走的光在守恒开启时进入储池，否则计入离场。全场反馈也会跟着改变。</p></details></div>';
    if(demo)$('gwJump').textContent='载入这个世界';
    const tabs=$('gwTabs').children;
    function tab(index){
     stop();copies?.pause();relay?.pause();loop?.pause();selection?.pause();ecosystem?.pause();habitat?.pause();sense?.pause();inner?.pause();agency?.pause();choice?.pause();motive?.pause();meta?.pause();subject?.pause();other?.pause();culture?.pause();idea?.pause();inquiry?.pause();unseen?.pause();nested?.pause();causal?.pause();lawbirth?.pause();reality?.pause();first?.pause();logic?.pause();horizon?.pause();still?.pause();shared?.pause();we?.pause();spark?.pause();reflex?.pause();persist?.pause();forkPanel?.pause();pastPanel?.pause();nowPanel?.pause();localityPanel?.pause();
     $('dialogTitle').innerHTML=icon('eye')+'寻生 · '+(index===0?'追踪自发分裂':tabs[index].textContent);
     $('gxLocalityPanel').hidden=index!==36;
     $('gxNowPanel').hidden=index!==35;
     $('gxPastPanel').hidden=index!==34;
     $('gxForkPanel').hidden=index!==33;
     $('gxPersistPanel').hidden=index!==32;
     $('gxReflexPanel').hidden=index!==31;
     $('gxSparkPanel').hidden=index!==30;
     $('gxWePanel').hidden=index!==29;
     $('gxSharedPanel').hidden=index!==28;
     $('gxStillPanel').hidden=index!==27;
     $('gxHorizonPanel').hidden=index!==26;
     $('gxLogicPanel').hidden=index!==25;
     $('gxFirstPanel').hidden=index!==24;
     $('gxRealityPanel').hidden=index!==23;
     $('gxLawbirthPanel').hidden=index!==22;
     $('gxCausalPanel').hidden=index!==21;
     $('gxNestedPanel').hidden=index!==20;
     $('gxUnseenPanel').hidden=index!==19;
     $('gqPanel').hidden=index!==18;
     $('gkPanel').hidden=index!==17;
     $('gvPanel').hidden=index!==16;
     $('gyPanel').hidden=index!==15;
     $('guPanel').hidden=index!==14;
     $('gzPanel').hidden=index!==13;
     $('gmPanel').hidden=index!==12;
     $('gcPanel').hidden=index!==11;
     $('gjPanel').hidden=index!==10;
     $('gnPanel').hidden=index!==9;
     $('giPanel').hidden=index!==8;
     $('ghPanel').hidden=index!==7;
     $('gePanel').hidden=index!==6;
     $('gsPanel').hidden=index!==5;
     $('glPanel').hidden=index!==4;
     $('grPanel').hidden=index!==3;
     $('gwExperiment').hidden=index!==0;$('gtPanel').hidden=index!==1;$('gpPanel').hidden=index!==2;
     for(const [i,b] of Array.from(tabs).entries()){
      b.classList.toggle('on',i===index);b.setAttribute('aria-pressed',i===index)
     }
     function replay(item){tab(0);choose(item);play(start)}
     if(index===1&&!$('gtPanel').children.length)
      installTraitPanel({events,world,config,microscope,downloadCSV,demo,toggleSample:()=>visit(1,!demo),replay});
     if(index===2&&!copies)
      copies=installCopyPanel({analysis,world,config,microscope,downloadCSV,demo,visit,replay,icon});
     if(index===3&&!relay)
      relay=installRelayPanel({analysis,world,config,microscope,downloadCSV,icon});
     if(index===4&&!loop)
      loop=installLoopPanel({analysis,world,config,microscope,downloadCSV,icon});
     if(index===5&&!selection)
      selection=installSelectionPanel({analysis,world,config,downloadCSV,icon});
     if(index===6&&!ecosystem)
      ecosystem=installEcosystemPanel({analysis,world,config,downloadCSV,icon});
     if(index===7&&!habitat)
      habitat=installHabitatPanel({analysis,world,config,downloadCSV,icon});
     if(index===8&&!sense)
      sense=installSensePanel({analysis,config,downloadCSV,icon});
     if(index===9&&!inner)
      inner=installInnerPanel({analysis,config,downloadCSV,icon});
     if(index===10&&!agency)
      agency=installAgencyPanel({analysis,config,downloadCSV,icon});
     if(index===11&&!choice)
      choice=installChoicePanel({analysis,config,downloadCSV,icon});
     if(index===12&&!motive)
      motive=installMotivePanel({analysis,config,downloadCSV,icon});
     if(index===13&&!meta)
      meta=installMetaPanel({analysis,config,downloadCSV,icon});
     if(index===14&&!subject)
      subject=installSubjectPanel({analysis,config,downloadCSV,icon});
     if(index===15&&!other)
      other=installOtherPanel({analysis,config,downloadCSV,icon});
     if(index===16&&!culture)
      culture=installCulturePanel({analysis,config,downloadCSV,icon});
     if(index===17&&!idea)
      idea=installIdeaPanel({analysis,config,downloadCSV,icon});
     if(index===18&&!inquiry)
      inquiry=installInquiryPanel({analysis,config,downloadCSV,icon});
     if(index===19&&!unseen)
      unseen=installUnseenPanel({analysis,config,downloadCSV,icon});
     if(index===20&&!nested)
      nested=installNestedPanel({analysis,config,downloadCSV,icon});
     if(index===21&&!causal)
      causal=installCausalPanel({analysis,config,downloadCSV,icon});
     if(index===22&&!lawbirth)
      lawbirth=installLawbirthPanel({analysis,config,downloadCSV,icon});
     if(index===23&&!reality)
      reality=installRealityPanel({analysis,config,downloadCSV,icon});
     if(index===24&&!first)
      first=installFirstPanel({analysis,config,downloadCSV,icon});
     if(index===25&&!logic)
      logic=installLogicPanel({analysis,config,downloadCSV,icon});
     if(index===26&&!horizon)
      horizon=installHorizonPanel({analysis,config,downloadCSV,icon});
     if(index===27&&!still)
      still=installStillPanel({analysis,config,downloadCSV,icon});
     if(index===28&&!shared)
      shared=installSharedPanel({analysis,config,downloadCSV,icon});
     if(index===29&&!we)
      we=installWePanel({analysis,config,downloadCSV,icon});
     if(index===30&&!spark)
      spark=installSparkPanel({analysis,config,downloadCSV,icon});
     if(index===31&&!reflex)
      reflex=installReflexPanel({analysis,config,downloadCSV,icon});
     if(index===32&&!persist)
      persist=installPersistPanel({analysis,config,downloadCSV,icon});
     if(index===33&&!forkPanel)
      forkPanel=installForkPanel({analysis,config,downloadCSV,icon});
     if(index===34&&!pastPanel)
      pastPanel=installPastPanel({analysis,config,downloadCSV,icon});
     if(index===35&&!nowPanel)
      nowPanel=installNowPanel({analysis,config,downloadCSV,icon});
     if(index===36&&!localityPanel)
      localityPanel=installLocalityPanel({analysis,config,downloadCSV,icon});
     $('body').scrollTop=0
    }
    for(const [i,b] of Array.from(tabs).entries())b.onclick=()=>tab(i);
    $('gwPick').hidden=!events.length;$('gwTools').hidden=!events.length;
    $('gwPick').onchange=e=>choose(events[+e.target.value]);
    $('gwModes').onclick=e=>{if(e.target.dataset.trial)run(e.target.dataset.trial)};
    $('gwChain').onclick=()=>{run('original',!line);if(line)play(start)};
    $('gwWide').onclick=()=>{wide=!wide;setup();display()};
    $('gwTime').oninput=e=>seek(+e.target.value);
    $('gwPlay').onclick=()=>running?stop():play(t===end?start:t);
    $('gwReplay').onclick=()=>play(start);
    $('gwJump').onclick=()=>{stop();close();jump(t)};
    $('gwSave').onclick=save;
    choose(events.find(e=>e.depth===depth));tab(page)
   }
   function choose(item){
    event=item;wide=false;
    if(event)$('gwPick').value=analysis.events.indexOf(event);
    $('gwChildren').innerHTML=(event?.children||[]).map((child,i)=>
     '<button data-link="'+i+'">追踪'+(child.parents[0]===event.left[0]?'甲':'乙')+'支 · 第 '+child.t+' 拍再分裂'+icon('right')+'</button>').join('');
    $('gwChildren').onclick=e=>{
     const b=e.target.closest('button');if(b)choose(event.children[+b.dataset.link])
    };
    run('original')
   }
   function run(next,continuous=false){
    stop();cancelAnimationFrame(pending);mode=next;branch=null;aloneReport=null;
    line=continuous?GenesisTrace.lineage(event):null;
    $('gwChildren').hidden=mode!=='original'||!!line;
    $('gwChain').hidden=mode!=='original'||!event||event.depth<2;
    $('gwChain').innerHTML=line?'回到单次分裂':icon('play')+'连看 '+(event?.depth||0)+' 次分裂';
    for(const b of $('gwModes').children){
     const selected=b.dataset.trial===mode;
     b.classList.toggle('on',selected);b.setAttribute('aria-pressed',selected)
    }
    start=event?event.t-before:0;
    end=line?line.end:event&&mode!=='alone'?event.t+after-1:limit;
    function ready(){
     $('gwBusy').hidden=true;root.removeAttribute('aria-busy');
     $('gwTime').min=start;$('gwTime').max=end;
     const marks=line?[[start,'起点'],...line.path.map(e=>[e.t,'分开']),[end,'结果']]:
      event?[[start,'起点'],[event.t,'原场分开'],[end,'结果']]:[[0,'起点'],[24,'第 24 拍'],[end,'结果']];
     $('gwSteps').innerHTML=marks.map(([i,label])=>'<button data-beat="'+i+'">'+label+' · '+i+'</button>').join('');
     $('gwSteps').onclick=e=>{if(e.target.dataset.beat)seek(+e.target.dataset.beat)};
     setup();seek(end)
    }
    if(mode==='original'){ready();return}
    root.setAttribute('aria-busy','true');$('gwBusy').hidden=false;
    const engine=fork(config,event,mode);
    branch=[];
    compute(()=>{
     const f=engine.advance();
     if(f.t>=start)branch[f.t]=f;
     return f.t===end
    },()=>{
     if(mode==='alone')aloneReport=scan(branch.slice(start),world.wrap);
     ready()
    })
   }
   function setup(){
    const split=mode==='half'||mode==='remove';
    $('gwCompare').parentElement.hidden=!split;
    $('gwViews').classList.toggle('compare',split);
    $('gwWide').hidden=mode==='alone';
    $('gwWide').textContent=wide?'看局部':'看全图';
    const bounds=windowFor(event,world.wrap,wide||mode==='alone',line);
    paint=microscope($('gwCanvas'),bounds,world.wrap);
    compare=split?microscope($('gwCompare'),bounds,world.wrap):null
   }
   function display(){
    if(!again()||root.hasAttribute('aria-busy'))return;
    const f=world.frames[t],nodes=maskAt(t),alone=mode==='alone';
    const label=line&&t>=event.t?'跟踪分支':'原团';
    $('gwTime').value=t;$('gwBeat').value='第 '+t+' 拍';
    for(const b of $('gwSteps').children)b.setAttribute('aria-pressed',+b.dataset.beat===t);
    paint(alone?branch[t]:f,alone?[]:nodes,false);
    $('gwLabel').textContent=alone?'仅留这团 · 全场 '+branch[t].count+' 个亮区':!event?'原场 · '+f.count+' 个亮区':
     nodes.length===1?label+' · '+nodes[0].area+' 格':'甲 '+nodes[0].area+' 格　乙 '+nodes[1].area+' 格';
    let title,story,detail;
    if(!event){
     title='未找到符合条件的分裂';
     story='当前设定下，80 拍内没有亮区通过全部筛选。可返回原场换个种子，或在世界样本里试试「分枝」。';
     const stat=analysis.stats[t];
     detail='第 '+t+' 拍，共 '+stat.count+' 个亮区。符合面积和紧致度的有 '+stat.bounded+' 个，同时达到周转门槛的有 '+stat.active+' 个。'
    }else if(alone){
     title='一团光，后来怎样了？';
     story='第 '+start+' 拍清空其他光，保留全场暗质。第 '+end+' 拍有 '+branch[end].count+' 个亮区。干预后的记录中，有 '+aloneReport.events.length+' 次分裂通过筛选。';
     detail='此刻有 '+branch[t].active+' 个亮格，最大亮区 '+branch[t].largest+' 格。全场反馈随光量改变，不能把所有亮区都算作后代。'
    }else if(compare){
     compare(branch[t],nodes,true);
     $('gwLabelB').textContent=modes[mode]+' · 原位置';
     const score=overlap(event,branch[t]);
     title=modes[mode]+'后，原处还亮吗？';
     story='第 '+start+' 拍擦去 '+(mode==='half'?Math.floor(event.parents.at(-before).area/2):event.parents.at(-before).area)+' 格的光。虚线标出原场同一拍的亮区，统计其中仍亮的格子。';
     detail=score.map(({hit,area},i)=>(score.length===1?'原团':i?'乙支':'甲支')+'　<b>'+hit+' / '+area+'</b> 格').join('<br>')+'<br>位置重合不代表同一个体。'
    }else{
     const p=event.parents.at(-before),a=event.left[0],b=event.right[0];
     title='第 '+event.t+' 拍，一团分成两支';
     story='第 '+start+' 拍原团占 '+p.area+' 格，分开前占 '+event.parents.at(-1).area+' 格。分开时两支各占 '+a.area+' 和 '+b.area+' 格，随后独立维持至少 '+after+' 拍（含分开当拍）。';
     if(line){
      title='同一条分支，连续分裂 '+line.path.length+' 次';
      story='分裂发生在第 '+line.path.map(e=>e.t).join('、')+' 拍。每次同时标出两支 5 拍，随后跟随能继续分裂的一支，直到下一次分开。'
     }
     detail=nodes.map((u,i)=>(nodes.length===1?label:i?'乙支':'甲支')+'　<b>'+u.area+' 格</b>　周转 '+dec(u.turnover)+' 倍').join('<br>')+
      '<br>本拍区内暗转亮 '+dec(nodes.reduce((s,u)=>s+u.converted,0))+'，耗散 '+dec(nodes.reduce((s,u)=>s+u.spent,0))+'。'
    }
    $('gwStory').innerHTML='<h3>'+title+'</h3><p>'+story+'</p>';
    $('gwReadout').innerHTML=detail
   }
   function seek(n){if(root.hasAttribute('aria-busy'))return;stop();t=n;display()}
   function play(n){
    if(root.hasAttribute('aria-busy'))return;
    seek(n);
    $('gwPlay').innerHTML=icon('pause');$('gwPlay').setAttribute('aria-label','暂停记录');
    const delay=mode==='alone'||!event?170:line?300:620;
    function step(){
     if(!again()||document.hidden||t>=end){stop();return}
     t++;display();
     if(t===end)stop();else running=setTimeout(step,delay)
    }
    running=setTimeout(step,delay)
   }
   function save(){
    if(root.hasAttribute('aria-busy'))return;
    const rows=[['种子','回流‰','额外耗散‰','关闭法则','分开拍','干预','干预拍','观察拍','原场亮区','原场目标','面积','暗转亮','耗散','周转倍数','对照亮区','原位亮格','全场亮格','账本误差']];
    for(let n=start;n<=end;n++){
     const f=world.frames[n],g=branch?.[n],nodes=maskAt(n);
     const splits=line?line.path.map(e=>e.t).join('、'):event?.t;
     const label=line&&n>=event.t?'跟踪分支':'原团';
     const hits=g&&event?overlap(event,g):[];
     (nodes.length?nodes:[null]).forEach((node,i)=>rows.push([config.seed,config.feed,config.fade,off.join('、'),splits,modes[mode],branch?start:'',n,f.count,node?(nodes.length===1?label:i?'乙':'甲'):'',node?.area,node?.converted,node?.spent,node?.turnover,g?.count,hits[i]?.hit,(g||f).active,(g||f).error]))
    }
    downloadCSV('Genesis-Trace-'+config.seed+'-'+mode+'.csv',rows)
   }
   compute(()=>{
    if(world.frames.length<=limit)world.frames.push(world.engine.advance());
    return world.frames.length>limit
   },build)
  }
  return {show}
 }
})();
