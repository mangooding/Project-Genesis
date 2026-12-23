(function(){
 'use strict';
 const {fit}=ConflictView.stars;
 const V=GenesisCulture,{glyph}=GenesisCultureStudy,$=id=>document.getElementById(id);
 const mint='#75efd5',violet='#ba9eff',gold='#ffc074',dim='#96aec6';
 const dir='东南西北',letter=i=>i<0?'并列':'ABCD'[i];


 const pages={
  trace:['前人遗迹','金框标出记录位置，青圈标出读者。生命先读取，再写入。点时间轴上的「读取记录」可回看读取前一轮末的地表。'],
  edit:['改写与组合','每格只容纳一个版本。生命可读取脚下和邻格的痕迹，结合自身内波重新写入。点选来源，沿时间倒查。'],
  code:['符号与文字','观察者把四个方向的正负分成 16 种纹样。只用前 60 轮学习，再看这些纹样能否透露后来作者的行动。'],
  relay:['跨代传授','只对这个读者遮住一份旧记录一次。再把它改写的版本单独带回原世界，检验影响能否传给第三个生命。'],
  wisdom:['知识积累','把同一次竞争重放三遍，分别保留所有记录、只保留自己的记录、再加入他人上一轮的记录。比较当下能取得多少材料。']
 };
 const btn=(id,s)=>'<button id="'+id+'">'+s+'</button>';
 const head=s=>'<h3>'+s+'</h3>',note=s=>'<p>'+s+'</p>';
 const tools=s=>'<div class="gvTools">'+s+'</div>';
 const stats=(...pairs)=>'<div class="gvStats">'+pairs.map(([v,s])=>'<div><strong>'+v+'</strong>'+s+'</div>').join('')+'</div>';
 const table=(header,rows)=>'<table><thead><tr>'+header.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const sum=v=>v.reduce((a,b)=>a+b,0);
 const fmt=x=>x==null?'—':(x>0?'+':'')+x.toFixed(3);

 const {width:W,height:H}=GenesisSelection;
 const pct=(v,n)=>n?(100*v/n).toFixed(1)+'%':'—';

 const axis=k=>k==='NS'?'南北':'东西';
 const signed=x=>x>0?'+'+x:String(x);
 const take=(r,i)=>sum(r.decision.options[i].map((v,d)=>Math.min(v,r.available[d])));
 const average=(a,k)=>a.length?signed(Number((sum(a.map(x=>x[k]))/a.length).toFixed(3))):'—';
 const polar=(x,y,r,a)=>[x+r*Math.cos(a),y+r*Math.sin(a)];
 function drawRecord(trial,m,r,t){
  const z=fit($('gvTrace'));if(!z)return;
  const {w,h,c}=z;
  function text(x,y,s,col=dim,size=11,align='center'){
   c.font='500 '+size+'px system-ui,sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y)
  }
  function dot(x,y,r,col){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill()}
  function circle(x,y,r,col,width=1){
   c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.strokeStyle=col;c.lineWidth=width;c.stroke()
  }
  function line(a,b,col,width=1){
   c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=col;c.lineWidth=width;c.stroke()
  }
  if(!m){text(w/2,h/2,'没有符合条件的版本');return}
  const wide=w>=458,section=wide?w*.39:0;
  const scale=Math.min((w-section-20)/W,(h-58)/H),x0=section+(w-section-W*scale)/2,y0=(h-H*scale)/2;
  const pos=i=>[x0+(i%W+.5)*scale,y0+(Math.floor(i/W)+.5)*scale];
  function stamp(x,y,R,ink,detail=false){
   for(let k=0;k<4;k++){
    const v=ink[k],angle=k*Math.PI/2,col=v>=0?mint:violet;
    const length=R*(.27+.73*Math.abs(v)),tilt=Math.sign(v)*.27;
    const base=polar(x,y,R*.09,angle),tip=polar(x,y,length,angle);
    c.beginPath();c.moveTo(...base);
    c.quadraticCurveTo(...polar(x,y,length*.65,angle+tilt+.39),...tip);
    c.quadraticCurveTo(...polar(x,y,length*.65,angle+tilt-.39),...base);
    c.fillStyle=col+(detail?'57':'cc');c.fill();
    if(detail){
     c.save();c.shadowBlur=6;c.shadowColor=col;c.strokeStyle=col;c.lineWidth=1.35;c.stroke();c.restore();
     line(base,tip,col+'a8');circle(...tip,2.1,col);
     text(...polar(x,y,R+12,angle),dir[k],dim)
    }
   }
   dot(x,y,detail?4:1,detail?gold:'#d5e6fb')
  }
  if(wide){
   const x=section/2,y=h/2,R=Math.min(x-29,y-53);
   for(const v of [.32,.61,1])circle(x,y,v*R,'#30475d');
   for(let i=0;i<40;i++){
    const a=i*Math.PI/20;
    line(polar(x,y,R*.95,a),polar(x,y,R,a),'#66819b',.8)
   }
   text(x,22,'记录 '+m.id+'  ·  第 '+m.t+' 轮',gold,12);
   stamp(x,y,R,m.ink,true);text(x,h-23,glyph(m.ink).split('').join('   '),'#cfc2ff',15);
   line([section,16],[section,h-16],'#29394c')
  }
  const snapshot=trial.archive[t],agents=trial.frames[t].agents;
  const active=snapshot[m.cell]===m.id;
  const occupied=new Set(agents.map(a=>a.cell));
  text(section+(w-section)/2,15,'第 '+t+' 轮末  ·  '+snapshot.filter(Boolean).length+' 份记录',dim,12);
  for(let i=0;i<snapshot.length;i++){
   const [x,y]=pos(i),half=scale*.45,entry=trial.marks[snapshot[i]-1];
   c.fillStyle=occupied.has(i)?'#254258':'#102131';c.fillRect(x-half,y-half,half*2,half*2);
   if(entry){
    c.save();c.globalAlpha=2**(-(t-entry.t)/trial.settings.duration);
    stamp(x,y,half*.99,entry.ink);c.restore()
   }else dot(x,y,1,'#2a4558')
  }
  const author=agents.some(a=>a.id===m.author),reader=r&&agents.some(a=>a.id===r.id);
  const [x,y]=pos(m.cell);
  c.strokeStyle=active?gold:'#96784b';c.lineWidth=2;
  c.strokeRect(x-scale*.49,y-scale*.49,scale*.98,scale*.98);
  if(reader)circle(...pos(r.cell),scale*.34,mint,2);
  const life=(id,present)=>present?'在场':t<trial.ancestry.get(id).born?'尚未出生':'已消失';
  text(section+(w-section)/2,h-14,'作者'+life(m.author,author)+'  ·  '+(r?'读者'+life(r.id,reader)+'  ·  ':'')+
   (active?'此版仍在':t<m.t?'尚未写入':'此版已消失'),active?gold:dim,11);
  return {x0,y0,scale}
 }
 globalThis.installCulturePanel=function({analysis,config,downloadCSV,icon}){
  const std=Object.keys(GenesisModel.defaults).every(k=>config[k]===GenesisModel.defaults[k]);
  const cohort=GenesisSelection.origins(std?analysis.history[24]:undefined),root=$('gvPanel');
  const fields={seed:['种子',1,9999,1],stock:['每格材料',0,96,1],haze:['遮光强度',0,8,.5],
   access:['读写强度',0,1.5,.05],duration:['留存轮数',1,120,1]};
  root.innerHTML='<div id="gvHead"><div id="gvPages">'+Object.entries(pages).map(([k,[s]])=>
   '<button data-page="'+k+'">'+s+'</button>').join('')+'</div>'+
   '<div id="gvNav"><select id="gvFilter" aria-label="记录范围"></select><button id="gvBack" aria-label="上一例">'+icon('prev')+'</button>'+
   '<input type="number" min="1" id="gvIndex" aria-label="样本编号"><span id="gvCount"></span><button id="gvMore" aria-label="下一例">'+icon('step')+'</button></div></div>'+
   '<div id="gvIntro"></div><div id="gvGrid"><div id="gvLeft"><div id="gvTop"><b id="gvFocus"></b><span id="gvResult"></span></div>'+
   '<canvas id="gvTrace" role="img" aria-label="记录纹样和随时间变化的地表痕迹"></canvas>'+
   '<div id="gvSite"><button id="gvPlay" aria-label="回放时间轴">▶</button><button id="gvPrev" aria-label="上一轮">'+icon('prev')+'</button><span id="gvNumber"></span>'+
   '<input type="range" id="gvRange" min="1" aria-label="地表历史"><button id="gvNext" aria-label="下一轮">'+icon('step')+'</button></div>'+
   '<div id="gvMoves"></div></div><div id="gvRight"></div></div>'+
   '<div id="gvBase"><div id="gvConfig">'+Object.entries(fields).map(([k,[name,min,max,step]])=>
   '<label>'+name+'<input id="gv-'+k+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'"></label>').join('')+'</div>'+
   btn('gvReset','恢复默认')+btn('gvSave','导出记录')+'</div>'+



   '<details id="gvMethod"><summary>记录怎样写入？何时可以说经验得到了积累？</summary>'+
   note('世界有 16 × 12 格，每格同时只保留一个四向印记。存续者在结算后，将各方向的混合内波和竞争残留与旧读数一起写回脚下。新版本下一轮才可读。空地上的记录随时间衰减，到期失效，被覆盖的版本只留在观察档案。')+
   note('个体读取脚下和四邻的数值，不能获知作者、年代、血缘或纹样名称。作者和读者的生存期严格错开才算跨代，作者消失轮必须小于读者出生轮。各次遮蔽都从相同的原有内波、规则、地表和候选出发。读写强度为零时，行动恢复到「彼此与群体」。')+
   note('纹样由观察者依东、南、西、北将正值记 1，其余记 0。前 60 轮按起源组和纹样统计请求主轴，与只看起源组的多数对照。各组至少六次且有唯一多数，空记录、无竞争和轴向平局不计。后 60 轮只检验，不再更新。')+
   note('学习检验只统计读到他人非空记录的竞争，每次只算一次。可取量按当时各方向的请求与邻格游离材料较小值求和。正差值说明读到后本次可多取材料，不代表长期生存优势。没有人为奖励或教学指令。')+
   note('跨代传授只遮住一次。随后让两侧自主演化，后续差异可经环境传递。第二项检验回到原世界，仅将读者当轮写出的新版本替换成分支版本一轮。固定窗口分别取第 24 至 53、72 至 101 轮首次严格跨代读取，不按后果挑选。')+
   note('金色方框指向所选版本的位置。亮底为当时有生命的格子，青、紫刻纹表示正、负值。可点选地图上的记录追溯来源。保存和改写痕迹是给定能力，符号意义、传授与文明是否形成仍要看对照结果。')+'</details>';
  const right=$('gvRight'),filter=$('gvFilter');
  let trial,opts,report,branch,list=[],page='trace',index=0,item,m,r,t,geo,timer=null;
  let stack=[],events,versions;
  const draw=()=>{geo=drawRecord(trial,m,r,t)};
  const observer=new ResizeObserver(draw);observer.observe($('gvTrace'));
  function pause(){clearInterval(timer);timer=null;$('gvPlay').textContent='▶'}
  function dispose(){pause();observer.disconnect()}
  const record=id=>trial.marks[id-1];
  const link=id=>'<button data-mark="'+id+'">'+id+' · #'+record(id).author+'</button>';
  const glyphCell=v=>'<span class="gvGlyph">'+[...glyph(v.ink)].map(k=>'<b style="color:'+(k==='1'?mint:violet)+'">'+k+'</b>').join('')+'</span>';
  function trace(e){
   const d=r.decision,apart=e.death!=null&&e.death<e.born;
   const history=[[m.t,'#'+m.author+' 写下记录 '+m.id],[e.born,'#'+r.id+' 诞生'],[r.t,'#'+r.id+' 读取记录']];
   if(e.death!=null&&e.death<=r.t)history.push([e.death,'#'+m.author+' 消失']);
   history.sort((a,b)=>a[0]-b[0]);
   const chain=filter.value==='chain';
   return head(chain?'跨代读写 · 第 '+(index+1)+' / '+list.length+' 段':apart?'他们从未同时活着':'两条生命的交会')+
    (chain?'<div class="gvTools gvLinks">'+list.map((step,i)=>'<button data-step="'+i+'" aria-pressed="'+(index===i)+'">#'+step.m.author+' → #'+step.r.id+'</button>').join('')+'</div>':'')+
    '<div id="gvHistory">'+history.map(([k,s])=>'<button data-t="'+(k===r.t?Math.max(0,k-1):k)+'"><b>第 '+k+' 轮</b>'+s+'</button>').join('')+'</div>'+
    note(e.ancestor?'作者是读者的祖先。':'作者不在读者的直系祖先链上。')+
    stats([letter(d.winner),'实际选择'],[letter(e.muted),'仅遮此版'],[letter(d.unread),'全部遮蔽'])+
    tools(btn('gvRun','只遮这一次 · 追踪后果')+btn('gvOrigin','查看来源')+
     (!chain&&report.chain.length?btn('gvChain','最长读写链') : ''))+
    (chain?note('#'+r.id+' 把记录 '+m.id+' 的读数融入记录 '+d.written+'。每段的作者都在读者出生前消失。读写相继，含义是否延续仍未知。'):
     note('本场 '+report.legacy.length+' 次严格跨代读取，'+report.shifts.length+' 次因遮蔽单份记录而改选。默认定位第一例改选，统计包含没有改选的记录。'))
  }
  function edit(v){
   const parents=v.parents.map(record),authors=new Set(parents.map(x=>x.author));
   authors.delete(v.author);
   const next=versions.get(v.id)||[];
   return head('记录 '+v.id+' · 第 '+v.t+' 轮写入')+
    stats([parents.length,'读入旧版'],[authors.size,'其他作者'],[next.length,'后续写入引用'])+
    (v.previous?note('此格上一版由 #'+record(v.previous).author+' 留下。'):'')+
    (parents.length?table(['来源 · 作者','写入轮','纹样'],parents.map(x=>[link(x.id),x.t,glyphCell(x)])):note('没有非零旧读数参与这次写入。'))+
    (next.length?tools(next.slice(0,3).map(x=>'<button data-mark="'+x.id+'">去往 '+x.id+'</button>').join('')):'')+
    tools((stack.length?btn('gvReturn','返回上一步'):'')+(events.get(v.id)?.length?btn('gvReaders','谁读过它？'):''))+
    note('本场 '+report.combined.length+' 份记录合并了至少两名其他作者的输入，'+report.revised.length+' 次在原处改写了另一作者的记录。引用只表示数值参与写入。')
  }
  function code(s){
   const a=report.decoded;
   const hits=k=>a.filter(x=>x[k]===x.truth).length;
   return head('纹样 '+glyph(m.ink)+' · 作者 #'+m.author)+
    table(['行动',...dir],[['请求束数',...m.action]])+
    table(['观察端解码','预测','实际'],[['起源组与纹样',s.guess],['只看起源组',s.base]].map(([n,v])=>[n,axis(v),axis(s.truth)]))+
    head('后 60 轮 · '+a.length+' 次可比写入')+
    stats([pct(hits('guess'),a.length),'读纹样'],[pct(hits('base'),a.length),'不读纹样'])+
    note('连续数值由观察者归为十六类。反复出现相似纹样，并不说明读写双方已约定相同的含义。')+tools(btn('gvOrigin','追溯此版'))
  }
  function relay(e){
   const b=branch;
   let s=head('作者 #'+m.author+' → 读者 #'+r.id)+
    note('第 '+r.t+' 轮只向读者遮住记录 '+m.id+'，当轮其余信息不变。'+(filter.value==='probes'?'当前样本来自固定窗口。':'这是自由选样。'));
   if(!b)return s+tools(btn('gvFork','遮住一轮 · 追踪读者'));
   const lane=(title,f)=>'<div class="gvLane"><span>'+title+'</span>'+b.steps.map(x=>{
    const v=f(x);
    return '<i class="'+(v==null?'absent':v?'on':'')+'">'+(v==null?'·':typeof v==='boolean'?(v?'异':'同'):v)+'</i>'
   }).join('')+'</div>';
   s+='<div id="gvBranch" style="--n:'+b.steps.length+'">'+lane('轮次',x=>x.t)+lane('行动',x=>x.changed)+'</div>'+
    note('圆点表示缺少可比请求。到第 '+b.end+' 轮，原世界的读者'+(b.steps.at(-1).baseAlive?'仍在':'已消失')+'，另一侧'+(b.steps.at(-1).altAlive?'仍在。':'已消失。'))+
    head('新版本能继续影响第三方吗？');
   if(!b.relay)return s+note('没有两侧都写出的版本，或原世界下一轮没有第三方据此参与竞争。');
   const {main,modified,recipients}=b.relay;
   const changed=recipients.filter(x=>x.changed);
   const affected=recipients.filter(x=>x.r.decision.field.some((v,k)=>Math.abs(v-x.other.decision.field[k])>1e-10));
   return s+table(['读者写入',...dir],[['原版',...main.ink.map(fmt)],['分支版',...modified.ink.map(fmt)]])+
    note('第 '+(r.t+1)+' 轮回到原世界，只替换 #'+r.id+' 的这份新记录。'+recipients.length+' 名第三方中，'+affected.length+' 名内波发生变化，'+changed.length+' 名最终改选。')+
    tools(link(main.id)+recipients.map(x=>'<button data-reader="'+x.r.id+'">查看 #'+x.r.id+'</button>').join(''))
  }
  function wisdom(s){
   const d=r.decision;
   return head('这次经验有用吗？')+
    table(['可读范围','胜者','可取量'],[['所有记录',d.winner],['自己与他人最新一轮',d.fresh],['只留自己',d.alone]].map(([k,i])=>[k,letter(i),take(r,i)]))+
    note('差值按可取的游离材料计算。全部他人记录贡献 '+signed(s.delta)+' 粒，其中早于上一轮的旧记录贡献 '+signed(s.oldDelta)+' 粒。')+
    head('每次竞争平均多取多少粒？')+
    table(['轮次','竞争数','他人记录','其中旧版'],[0,1,2].map(i=>{
     const a=report.benefit.filter(v=>v.period===i);
     return [(i*40+1)+'–'+(i+1)*40,a.length,average(a,'delta'),average(a,'oldDelta')]
    }))+
    note('分段只统计读过他人记录的竞争。群体组成和资源也在变化。单次收益或某一段的上升无法证明智慧持续积累。')
  }
  function seek(k){
   t=Math.max(+$('gvRange').min,Math.min(+$('gvRange').max,k));
   $('gvRange').value=t;$('gvNumber').textContent='第 '+t+' 轮';
   $('gvPrev').disabled=t===+$('gvRange').min;$('gvNext').disabled=t===+$('gvRange').max;
   $('gvTrace').setAttribute('aria-label','第 '+t+' 轮的地表，选中记录 '+m.id+'，纹样 '+glyph(m.ink));
   draw()
  }
  function show(){
   item=list[index];
   r=item?.r||null;
   m=item?.m||(page==='edit'?item:page==='wisdom'&&r?eventsByRow.get(r)?.m:null);
   $('gvIndex').value=list.length?index+1:'';$('gvIndex').max=Math.max(1,list.length);
   $('gvCount').textContent='/ '+list.length;$('gvIndex').disabled=!item;
   $('gvBack').disabled=index===0;$('gvMore').disabled=index+1>=list.length;
   $('gvSite').hidden=!item;
   if(!item){
    $('gvFocus').textContent='没有符合条件的记录';$('gvMoves').innerHTML=$('gvResult').textContent='';
    right.innerHTML=note('本场没有此类样本。可以更换筛选范围、延长留存或恢复默认。');draw();return
   }
   $('gvFocus').textContent='记录 '+m.id+'  ·  #'+m.author+(r?' → #'+r.id:'');
   $('gvResult').textContent=r?'第 '+r.t+' 轮读取':'第 '+m.t+' 轮写入';
   $('gvRange').min=0;$('gvRange').max=opts.rounds;
   seek(r?r.t-1:m.t);
   $('gvMoves').innerHTML=table(['记录纹样',...dir],[[glyphCell(m),...m.ink.map(fmt)]]);
   right.innerHTML={trace,edit,code,relay,wisdom}[page](item)
  }
  function select(i){
   pause();index=Math.min(Math.max(0,i),Math.max(0,list.length-1));branch=null;show()
  }
  function pick(k,focus){
   filter.value=k;list=report[k];select(focus?list.indexOf(focus):0)
  }
  function visit(k,scope,focus){
   page=k;
   for(const b of $('gvPages').children)b.setAttribute('aria-pressed',b.dataset.page===page);
   $('gvIntro').textContent=pages[page][1];
   const groups={trace:{legacy:'跨代读取',shifts:'跨代改选',unrelated:'非直系跨代',chain:'最长读写链',reads:'他人记录'},
    edit:{combined:'多源组合',revised:'跨作者改写',marks:'全部写入'},code:{decoded:'后半场检验'},
    relay:{probes:'固定窗口',legacy:'跨代读取',reads:'自由选样'},wisdom:{benefit:'全部可比',gains:'多取材料',losses:'少取材料'}}[page];
   filter.innerHTML=Object.entries(groups).map(([key,s])=>'<option value="'+key+'">'+s+'</option>').join('');
   filter.disabled=filter.children.length===1;
   pick(scope||filter.value,focus||(page==='trace'?report.shifts[0]:null))
  }
  let eventsByRow;
  function compute(values){
   opts={...values};stack=[];
   for(const k in fields)$('gv-'+k).value=opts[k];
   trial=V.run(cohort,opts);report=V.inspect(trial);
   report.marks=trial.marks;
   report.gains=report.benefit.filter(x=>x.delta>0);
   report.losses=report.benefit.filter(x=>x.delta<0);
   events=new Map();versions=new Map();eventsByRow=new Map();
   for(const e of report.reads){
    if(!events.has(e.m.id))events.set(e.m.id,[]);
    events.get(e.m.id).push(e);
    if(!eventsByRow.has(e.r))eventsByRow.set(e.r,e)
   }
   for(const v of trial.marks)for(const id of v.parents){
    if(!versions.has(id))versions.set(id,[]);
    versions.get(id).push(v)
   }
   visit(page)
  }
  $('gvPages').onclick=e=>{if(e.target.dataset.page){stack=[];visit(e.target.dataset.page)}};
  filter.onchange=()=>{stack=[];pick(filter.value)};
  $('gvIndex').onchange=e=>select(Math.trunc(+e.target.value)-1);
  $('gvBack').onclick=()=>select(index-1);$('gvMore').onclick=()=>select(index+1);
  $('gvPrev').onclick=()=>{pause();seek(t-1)};$('gvNext').onclick=()=>{pause();seek(t+1)};
  $('gvRange').oninput=e=>{pause();seek(+e.target.value)};
  $('gvPlay').onclick=()=>{
   if(timer){pause();return}
   const end=r?r.t-1:Math.min(opts.rounds,m.t+opts.duration);
   if(t>=end||t<m.t)seek(Math.max(0,m.t-1));
   $('gvPlay').textContent='Ⅱ';
   timer=setInterval(()=>{seek(t+1);if(t>=end)pause()},570)
  };
  function open(id){
   if(!id)return;
   stack.push({page,scope:filter.value,item,t,branch});
   visit('edit','marks',record(id))
  }
  $('gvTrace').onclick=e=>{
   if(!geo)return;
   const rect=e.currentTarget.getBoundingClientRect(),{x0,y0,scale}=geo;
   const x=Math.floor((e.clientX-rect.left-x0)/scale),y=Math.floor((e.clientY-rect.top-y0)/scale);
   if(x>=0&&x<W&&y>=0&&y<H)open(trial.archive[t][x+W*y])
  };
  right.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   pause();
   if(b.dataset.t!==undefined)seek(+b.dataset.t);
   if(b.dataset.step!==undefined)select(+b.dataset.step);
   if(b.id==='gvChain'){stack=[];pick('chain')}
   if(b.dataset.mark)open(+b.dataset.mark);
   if(b.id==='gvOrigin')open(m.id);
   if(b.id==='gvReturn'){
    const saved=stack.pop();visit(saved.page,saved.scope,saved.item);
    if(saved.branch){branch=saved.branch;show()}
    seek(saved.t)
   }
   if(b.id==='gvReaders')visit('trace','reads',events.get(m.id)[0]);
   if(b.id==='gvRun')visit('relay',report.legacy.includes(item)?'legacy':'reads',item);
   if(b.id==='gvRun'||b.id==='gvFork'){branch=V.fork(cohort,trial,item);show()}
   if(b.dataset.reader){
    const event=events.get(branch.relay.main.id).find(x=>x.r.id===+b.dataset.reader&&x.r.t===r.t+1);
    if(event)visit('trace','reads',event)
   }
  };
  for(const k in fields)$('gv-'+k).onchange=e=>{
   const b=e.target;if(!b.value||!b.validity.valid){b.value=opts[k];return}
   compute({...opts,[k]:+b.value})
  };
  $('gvReset').onclick=()=>{page='trace';compute(V.defaults)};
  $('gvSave').onclick=()=>{
   const data=[['种子','每格材料','遮光','读写强度','留存轮数','版本','位置','作者','写入轮','起源组','东','南','西','北','观察码','上版','输入版本','读取者','读取轮','作者消失','读者出生','直系祖先','严格跨代','实际','遮此版','只留自己','保留近期','后续写出','分支行动差','传播检验改选者']];
   for(const v of trial.marks){
    for(const e of events.get(v.id)||[null]){
     const x=e?.r,d=x?.decision,b=e===item?branch:null;
     data.push([opts.seed,opts.stock,opts.haze,opts.access,opts.duration,v.id,v.cell,v.author,v.t,v.family,
      ...v.ink,'码 '+glyph(v.ink),v.previous,v.parents.join('/'),x?.id,x?.t,e?.death,e?.born,e?+e.ancestor:null,
      e?+(e.death!=null&&e.death<e.born):null,d?letter(d.winner):null,d?letter(e.muted):null,d?letter(d.alone):null,
      d?letter(d.fresh):null,d?.written,b?.steps.map(s=>s.changed==null?'—':+s.changed).join('/'),
      b?.relay?.recipients.filter(x=>x.changed).map(x=>x.r.id).join('/')])
    }
   }
   downloadCSV('Genesis-Culture-'+opts.seed+'.csv',data)
  };
  compute(V.defaults);return {pause,dispose}
 }
})();
