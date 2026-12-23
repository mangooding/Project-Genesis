(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const {width:W,height:H}=GenesisModel;
 const {distance}=GenesisShape;
 const fmt=n=>n==null?'—':n.toFixed(3),name=i=>i?'乙':'甲';
 const gapText=(x,y)=>fmt(distance(x.center,y.center));
 const kind=b=>b.passed?'跨次延续':b.echo.some(Boolean)?'间断重现':b.variant?'稳定改变':b.similar?'形态相近':b.steady?'中间状态':'未稳定';
 // Clip directly from the measured field, using the same scale for all three images.
 function crop(node,wrap){
  const anchor=node.cells[0],x=anchor%W,y=Math.floor(anchor/W);
  const delta=(v,size)=>wrap?(v+1.5*size)%size-size/2:v;
  let l=0,r=0,u=0,d=0;
  for(const i of node.cells){
   const a=delta(i%W-x,W),b=delta(Math.floor(i/W)-y,H);
   l=Math.min(l,a);r=Math.max(r,a);u=Math.min(u,b);d=Math.max(d,b)
  }
  return {x:x+(l+r)/2,y:y+(u+d)/2,h:Math.max(19,d-u+10,Math.ceil((r-l+10)*2/3))}
 }
 function traitsText({a,b}){
  const q=Math.hypot(a,b),angle=Math.round(Math.atan2(b,a)*90/Math.PI);
  return '细长 '+q.toFixed(2)+'　'+(q<.08?'近圆':(angle+180)%180+'°')
 }
 globalThis.installTraitPanel=function({events,world,config,microscope,downloadCSV,demo,toggleSample,replay}){
  const r=GenesisTraits.classify(events,world.wrap),root=$('gtPanel');
  const pairs=r.families.flatMap(f=>f.branches.map((b,i)=>({f,b,i})));
  let pair,stamp=1;
  const stats=[['全部子支',r.total],['稳定改变',r.variants],['改变后再分裂',r.followed],['跨次延续',r.passed]];
  const option=({f,b,i},j)=>'<option value="'+j+'">第 '+f.t+' 拍 · 事件 '+(f.id+1)+' · '+name(i)+'支　'+kind(b)+'</option>';
  const fig=(k,title)=>'<figure><figcaption><b>'+title+'</b><span id="gtTime'+k+'"></span></figcaption><canvas id="gtImage'+k+'" aria-label="'+title+'的亮区"></canvas><div id="gtValue'+k+'"></div></figure>';
  root.innerHTML=
   '<div id="gtCounts">'+stats.map(([label,n])=>'<div>'+label+' <b>'+n+'</b></div>').join('')+'</div>'+
   '<div id="gtMenu"><select id="gtPick" aria-label="选择实际分裂分支">'+pairs.map(option).join('')+'</select>'+
   '<select id="gtPeer" aria-label="更换前身作对照"></select>'+
   '<select id="gtNext" aria-label="选择再次分裂后的分支"></select>'+
   '<button id="gtSample">'+(demo?'回到当前世界':'查看分枝样本 · 65‰')+'</button></div>'+
   '<div id="gtEmpty" hidden>这次推演没有通过筛选的分裂事件，无法比较前后形态。可以更换种子，或打开分枝样本。</div>'+
   '<div id="gtResults">'+
    '<div id="gtImages">'+fig(0,'前身')+fig(1,'分支')+fig(2,'再分裂后')+'</div>'+
    '<div id="gtTools"><div id="gtFrames" class="segments" role="group" aria-label="切换三拍取样图"><button>首拍</button><button>中拍</button><button>末拍</button></div><span>轮廓标出观测范围 · 三图同尺度</span>'+
     '<button id="gtReplay" class="smallbtn"></button><button id="gtLater" class="smallbtn"></button></div>'+
    '<div id="gtFindings"><div><h3 id="gtHeadline"></h3><p id="gtDetail"></p></div><div id="gtTest"></div></div>'+
   '</div>'+
   '<div id="gtFoot"><span>这里追踪形态的延续。位置、环境和分裂时的几何变化都能产生相似性，尚不能据此确认遗传。</span><button id="gtSave" class="smallbtn">导出对照 CSV</button></div>'+
   '<details id="gtMethod"><summary>取样、判据与对照</summary>'+
   '<p>只读创世网格，没有向下一支写入形态或注入随机变异。采用「追踪分裂」中通过筛选的事件，每次记录甲乙两支。再次分裂须沿未中断的同一分支追到下一次合格事件。默认先显示跨次延续的记录，依次回退到间断重现、改变后再分裂、任一分支。</p>'+
   '<p>在分裂前第 4、3、2 拍和分裂后第 2、3、4 拍各取三张快照。再分裂后也取第 2、3、4 拍。图下读数对应当前快照，比较使用三拍平均。角度从画面右方顺时针起算，半圈等价。近圆时不标方向。</p>'+
   '<p>按格子位置的协方差计算形态向量 (xx−yy, 2xy) / (xx+yy)。向量长度表示细长程度，越接近 1 越细长。两个向量的欧氏距离除以 2 得到形态距离，0 最相近，1 最远。它忽略位置、大小和亮度，形状不同也可能得到近似读数。</p>'+
   '<p>连续三拍各自与均值的距离都不超过 0.10 记为稳定。前身和分支均稳定，分支每一拍与前身均值的距离都至少 0.20 记为稳定改变，都不超过 0.12 记为相近。这些是本实验选用的观察阈值。</p>'+
   '<p>改变后，从首个取样拍直至再次分裂前，形态须始终距分支均值不超过 0.12、距前身均值至少 0.20。若再分裂后至少一支稳定且三拍都满足同样要求，记为跨次延续。若中途偏离后重现，只记为间断重现。尚未观察到再分裂的分支不会被算作传递失败。两支各自的距离、重叠和判定都会写入 CSV。</p>'+
   '<p>错配前身取同世界内分裂时刻相差不超过 4 拍、且追踪链起点不同的全部事件。先对每支的所有错配取平均，再对有对照的子支等权平均。换前身预览只改变第一幅图和局部比较，全场统计沿用真实追踪链。</p>'+
   '<p>对再次分裂的稳定改变，另将同时段其他链的子支代入末端，检验它们能否满足末端条件。位置重叠用两组中拍比较。这些分支可能共享环境，次数不能直接解释为遗传概率。</p></details>';
  $('gtSample').onclick=toggleSample;
  if(!pairs.length){
   for(const id of ['gtPick','gtPeer','gtNext','gtResults','gtSave'])$(id).hidden=true;
   $('gtEmpty').hidden=false;return
  }
  const summary=r.paired?
   '<h3>全场对照 · '+r.paired+' / '+r.total+' 支可比较</h3><p>平均形态距离，越小越相似</p><div id="gtScores">实际 <b>'+fmt(r.actual)+'</b>错配 <b>'+fmt(r.control)+'</b></div>':
   '<h3>全场对照</h3><p>没有时间相近且来自其他追踪链的事件，无法估计错配距离。</p>';
  $('gtTest').innerHTML=summary;
  function draw(){
   const {f,b,i}=pair,peer=+$('gtPeer').value,ref=peer<0?f:r.families[peer];
   const k=+$('gtNext').value,g=b.next?.branches[k],m=b.matches[k];
   const samples=[ref.parent,b,g];
   const bounds=samples.map(s=>s&&crop(s.nodes[stamp],world.wrap));
   const h=Math.min(H,Math.max(...bounds.map(z=>z?.h||0))),w=Math.floor(1.5*h);
   samples.forEach((s,j)=>{
    const canvas=$('gtImage'+j),desc=$('gtValue'+j),date=$('gtTime'+j);
    canvas.hidden=!s;desc.classList.toggle('gtMissing',!s);
    if(!s){desc.textContent='到第 '+GenesisModel.limit+' 拍未追到再次分裂';date.textContent='';return}
    const node=s.nodes[stamp],box=bounds[j];
    let x=Math.round(box.x-w/2),y=Math.round(box.y-h/2);
    if(!world.wrap){x=Math.max(0,Math.min(W-w,x));y=Math.max(0,Math.min(H-h,y))}
    microscope(canvas,{x,y,w,h},world.wrap)(world.frames[node.t],[node],false);
    date.textContent='第 '+node.t+' 拍';
    desc.textContent=traitsText(s.values[stamp])
   });
   for(const [j,button] of Array.from($('gtFrames').children).entries()){
    button.classList.toggle('on',stamp===j);button.setAttribute('aria-pressed',stamp===j)
   }
   const stage='事件 '+(f.id+1)+' · '+name(i)+'支';
   let headline=stage+'　'+kind(b);
   let detail='前身与分支的形态距离为 '+gapText(ref.parent,b)+'。';
   if(peer>=0){
    headline='错配预览 · 改用事件 '+(ref.id+1)+' 的前身';
    detail+='实际前身的距离为 '+fmt(b.gap)+'。后两幅图仍来自'+stage+'。'
   }else if(g){
    detail+='再分裂后，'+name(k)+'支与上一次分支的形态距离为 '+gapText(b,g)+'。';
    if(m){
     const kept=b.matches.flatMap((v,j)=>v.echo?[name(j)]:[]);
     detail+=(kept.length===2?'两支都':kept.length?'仅'+kept[0]+'支':'两支都未')+'呈现新形态。中拍有 '+m.hit+' / '+m.area+' 格重叠。';
     if(b.alternatives)detail+='其他链的 '+b.alternatives+' 支中有 '+b.hits+' 支符合末端条件。';
     else detail+='末端没有可用错配。'
    }
   }else detail+='目前只能比较一次分裂，无法检验新形态能否延续。';
   $('gtHeadline').textContent=headline;$('gtDetail').textContent=detail;
   $('gtReplay').textContent='回看第 '+f.t+' 拍';
   $('gtLater').hidden=!g;if(g)$('gtLater').textContent='回看第 '+b.next.t+' 拍'
  }
  function select(index){
   pair=pairs[index];$('gtPick').value=index;
   const {f,b}=pair;
   $('gtPeer').innerHTML='<option value="-1">'+(f.controls.length?'实际前身 · 换成错配':'实际前身 · 无错配')+'</option>'+
    f.controls.map(c=>'<option value="'+c.id+'">错配 · 事件 '+(c.id+1)+' · 第 '+c.t+' 拍</option>').join('');
   $('gtPeer').disabled=!f.controls.length;
   $('gtNext').innerHTML=b.next?[0,1].map(i=>'<option value="'+i+'">再分裂 · '+name(i)+'支</option>').join(''):'<option value="0">未再分裂</option>';
   $('gtNext').disabled=!b.next;
   $('gtNext').value=b.echo[1]&&!b.echo[0]?'1':'0';
   draw()
  }
  $('gtPick').onchange=e=>select(+e.target.value);
  $('gtPeer').onchange=$('gtNext').onchange=draw;
  for(const [i,b] of Array.from($('gtFrames').children).entries())b.onclick=()=>{stamp=i;draw()};
  $('gtReplay').onclick=()=>replay(pair.f.event);
  $('gtLater').onclick=()=>replay(pair.b.next.event);
  $('gtSave').onclick=()=>{
   const off=Dao.order.filter(k=>!config[k]).map(k=>Dao.models[k].title).join('、');
   const cols=['甲支','乙支'].flatMap(label=>['形态距离','中拍重叠格','中拍面积','符合末端条件'].map(k=>'再分裂后'+label+k));
   const rows=[['种子','回流‰','额外耗散‰','关闭法则','事件','分裂拍','分支','前身a','前身b','分支a','分支b','实际距离','错配事件','错配平均距离','稳定改变','分类','再次分裂拍',...cols,'末端错配符合','末端错配总数','全程延续']];
   for(const {f,b,i} of pairs){
    const p=f.parent.center,q=b.center;
    const base=[config.seed,config.feed,config.fade,off,f.id+1,f.t,name(i),p.a,p.b,q.a,q.b,b.gap,f.controls.map(c=>c.id+1).join('、'),b.control,+b.variant,kind(b),b.next?.t];
    const next=[0,1].flatMap(j=>{
     if(!b.next)return ['','','',''];
     const m=b.matches[j],g=b.next.branches[j];
     return [distance(b.center,g.center),b.positions[j].hit,b.positions[j].area,m?+m.echo:'']
    });
    rows.push([...base,...next,b.hits,b.alternatives,b.variant&&b.next?+b.passed:''])
   }
   downloadCSV('Genesis-Traits-'+config.seed+'-'+config.fade+'.csv',rows)
  };
  const initial=pairs.find(p=>p.b.passed)||pairs.find(p=>p.b.echo.some(Boolean))||pairs.find(p=>p.b.variant&&p.b.next)||pairs[0];
  select(pairs.indexOf(initial))
 }
})();
