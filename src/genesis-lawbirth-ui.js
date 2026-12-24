(function(){
 'use strict';
 function jobs(){
  const L=GenesisLawbirth,T=GenesisLawbirthStudy;
  return ({kind,settings})=>{
   if(kind==='study'){
    const results=['transport','echo','orbit'].map(mode=>T.survey({...settings,mode}));
    for(const r of results)for(const item of r.cases)item.track=T.follow(item);
    return results
   }
   const world=L.run(settings),p=L.inspect(world),paths=[],seen=new Set();
   // Keep the first verified path per starting edit. The count of paths
   // may be much larger: different paths can share a causal link.
   for(const c of p.chains){
    const key=c.edits[0];
    if(!seen.has(key)){seen.add(key);paths.push(c)}
   }
   return {world,paths,events:p.events,counts:p.counts,rows:p.rows,total:p.chains.length}
  }
 }
 const $=id=>document.getElementById(id),L=GenesisLawbirth,W=L.width,H=L.height;
 const sea='#78edd2',ice='#ddeeff',sun='#ffd08b',iris='#c5adff',dim='#96b0ce',blue='#80bcf4';
 const palette=['#101f35','#26566a','#234473','#39769d','#394277','#72588e','#6b8cc6','#92b9ea',
  '#146361','#288981','#3cb4a3','#7cdfc2','#996878','#d28c72','#edb979','#fff0bc'];
 const types={create:'诞生',change:'改写',remove:'淘汰',same:'延续'};
 const keys={quiet:'空格静默',mass:'位数守恒',rotate:'旋转等变',opposite:'反相等变',invertible:'可逆映射'};
 const hex=n=>n.toString(16).toUpperCase(),bits=n=>n.toString(2).padStart(4,'0');
 const name=k=>({transport:'单次查表',echo:'二次查表',orbit:'递归查表'})[k];
 const pick=(i,s)=>'<option value="'+i+'">'+s+'</option>';
 const cmd=(k,s,off=false)=>'<button data-do="'+k+'"'+(off?' disabled':'')+'>'+s+'</button>';
 const note=s=>'<p>'+s+'</p>',tools=s=>'<div class="lxTools">'+s+'</div>';
 const stats=(...vs)=>'<div class="lxStats">'+vs.map(([v,s])=>'<div><b>'+v+'</b>'+s+'</div>').join('')+'</div>';
 const table=rows=>'<table>'+rows.map(r=>'<tr>'+r.map(s=>'<td>'+s+'</td>').join('')+'</tr>').join('')+'</table>';
 const seq=e=>hex(e.index)+' → '+hex(e.value);
 const address=o=>(o.layout==='cluster'?'集中':'分散')+' · '+(o.geometry==='cross'?'正交':'斜向');
 function label(c,x,y,s,col=dim,n=11,bold=500,align='center'){
  c.textAlign=align;c.textBaseline='middle';c.font=bold+' '+n+'px system-ui,sans-serif';c.fillStyle=col;c.fillText(s,x,y)
 }
 function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function outline(c,x,y,w,h,col,d=1){c.strokeStyle=col;c.lineWidth=d;c.strokeRect(x,y,w,h)}
 function field(c,f,x,y,w,h,focus=null){
  const dx=w/W,dy=h/H;
  for(let i=0;i<f.field.length;i++){
   const u=x+i%W*dx,v=y+Math.floor(i/W)*dy;
   rect(c,u,v,dx+.3,dy+.3,palette[f.field[i]])
  }
  outline(c,x,y,w,h,'#527190');
  if(focus===null)return;
  const positions=f.slots.map(i=>({x:x+(i%W+.5)*dx,y:y+(Math.floor(i/W)+.5)*dy}));
  positions.forEach(p=>outline(c,p.x-dx/2,p.y-dy/2,dx,dy,ice,1.15));
  const p=positions[focus];
  c.beginPath();c.arc(p.x,p.y,9,0,Math.PI*2);c.lineWidth=4;c.strokeStyle='#07101f';c.stroke();
  c.lineWidth=2;c.strokeStyle=sun;c.stroke();
  return positions
 }
 function tape(c,frames,x,y,w,h,t,focus=null){
  for(const [i,f] of frames.entries()){
   const dx=w/frames.length;
   for(let j=0;j<16;j++)rect(c,x+i*dx,y+j*h/16,dx+.3,h/16+.1,palette[f.book[j]])
  }
  if(focus!==null)outline(c,x,y+focus*h/16,w,h/16,'#e3f2ffaa');
  const dx=w/frames.length;
  outline(c,x+dx*t,y-1,Math.max(2,dx),h+2,sun,1.6)
 }
 function live(view,w,t,index){
  const {c,w:b,h}=view,y=h-79;
  const bw=Math.min((y-26)*1.5,b-32),x=(b-bw)/2,bh=bw/1.5;
  const positions=field(c,w.frames[t],x,(y-bh)/2,bw,bh,index);
  tape(c,w.frames,16,y,b-32,54,t,index);
  label(c,16,h-12,'0',dim,10,500,'left');
  label(c,b/2,h-12,'每行一条规则  ·  每列一拍');
  label(c,b-16,h-12,w.settings.steps,dim,10,500,'right');
  return {positions,y}
 }
 function chain(view,path,leg){
  const {c,w,h}=view,dy=(h-55)/3;
  const x=w*.19,base=w*.54,other=w*.82;
  label(c,x,16,'被改写的规则');label(c,base,16,'实际输出',sea);label(c,other,16,'干预输出',iris);
  path.edits.forEach((e,i)=>{
   const y=30+i*dy;
   c.beginPath();c.roundRect(11,y,w-22,dy-14,8);
   c.fillStyle=i===leg?'#183438':'#101f32';c.fill();
   c.strokeStyle=i===leg?'#66cdb8':'#2a425c';c.lineWidth=1;c.stroke();
   const cy=y+(dy-14)/2;
   label(c,x,cy-9,'第 '+e.t+' 拍',dim);
   label(c,x,cy+10,'输入 '+hex(e.index),i===leg?sun:ice,13,650);
   for(const [k,v] of [e.value,path.alternate[i]].entries()){
    const xc=k?other:base,col=k?iris:sea;
    label(c,xc,cy-9,hex(v),col,16,650);
    const d=Math.min(12,w*.042);
    for(let j=0;j<4;j++)rect(c,xc+(j-2)*d+1,cy+6,d-2,9,v&(8>>j)?col:'#31455e')
   }
   label(c,w/2,y+dy-7,'↓',sun,13)
  });
  label(c,w/2,h-12,'最后一条规则使 '+path.outside+' 个普通格出现差异',sun)
 }
 function twin(view,w,alt,t){
  const {c,w:b,h}=view,d=Math.min((b-36)/2,(h-124)*1.5),bh=d/1.5;
  [w,alt].forEach((v,i)=>{
   const x=b*(i ? .75 : .25);
   label(c,x,19,i?'干预世界':'自然演化',i?iris:sea,12,650);
   field(c,v.frames[t],x-d/2,35+(h-124-bh)/2,d,bh)
  });
  const a=w.frames.map((v,i)=>L.difference(v.field,alt.frames[i].field)),dx=(b-30)/a.length;
  label(c,b/2,h-74,'两侧不同的格子数  ·  '+a[t]+' / '+W*H,ice);
  a.forEach((k,i)=>{
   const height=2+42*k/(W*H);
   rect(c,15+i*dx,h-21-height,Math.max(1,dx-1),height,i===t?sun:'#418983')
  });
  label(c,b/2,h-10,'第 '+t+' 拍',sun);
  return {y:h-65}
 }
 const total=(r,k)=>r.groups.reduce((s,g)=>s+g.train[k]+g.blind[k],0);
 function sample(view,v){
  const {c,w,h}=view,dx=(w-28)/129;
  const {base,other,block,since,until}=v.track;
  const end=v.settings.steps,mid=h*.5;
  [base,other].forEach((series,i)=>{
   if(!series)return;
   const y=mid*i+35;
   label(c,14,y-18,i?'仅撤回第 '+block.t+' 拍的输入 '+hex(block.index)+' 更新':'自然演化 · '+keys[v.property],i?iris:sea,12,600,'left');
   tape(c,series,14,y,w-28,mid-79,end,v.property==='quiet'?0:null);
   for(let k=0;k<128;k++)rect(c,14+k*dx,y+mid-72,dx+.2,8,series[k].ok?sea:'#2d425a');
   const tick=(n,s,col,align='center')=>label(c,14+n*dx,y+mid-51,s,col,10,500,align);
   tick(0,'0',dim,'left');tick(end,'检验边界 '+end,sun);tick(128,'128',dim,'right')
  });
  if(!other)label(c,w/2,h*.75,'该性质从初始状态就已成立，没有可撤回的改写。',dim,11);
  return {since,until}
 }
 function matrix(view,results){
  const {c,w,h}=view,dx=(w-110)/8,dy=(h-114)/12;
  results.forEach((r,k)=>{
   const top=28+k*(4*dy+30);
   label(c,12,top-12,name(r.mode),sea,12,600,'left');
   label(c,99+2*dx,top-12,'探索组',dim);
   label(c,99+6*dx,top-12,'留出组',iris);
   r.groups.forEach((g,i)=>{
    const y=top+i*dy;
    label(c,12,y+dy/2,address(g),dim,11,500,'left');
    for(const [j,s] of [g.train,g.blind].entries()){
     const x=99+j*dx*4;
     s.states.forEach((state,a)=>rect(c,x+a*dx,y+1.5,dx-4,dy-3,
      {active:'#4cc2ac',collapsed:'#806cac',extinct:'#34445b'}[state]))
    }
   })
  });
  label(c,w/2,h-14,'青 · 非平凡    紫 · 坍缩    灰 · 空场',dim)
 }
 globalThis.installLawbirthPanel=function({downloadCSV,icon}){
  const root=$('gxLawbirthPanel'),pages={live:'法则现场',chain:'改写链',fork:'分叉重演',study:'大道检验'};
  const menu=(id,title,values)=>'<select id="lx'+id+'" aria-label="'+title+'">'+
   Object.entries(values).map(([k,s])=>pick(k,s)).join('')+'</select>';
  root.innerHTML='<div id="lxHead"><div id="lxPages">'+Object.entries(pages).map(([k,s])=>'<button data-page="'+k+'">'+s+'</button>').join('')+'</div>'+
   '<div id="lxNav">'+menu('Mode','执行方式',{orbit:'递归查表',echo:'二次查表',transport:'单次查表'})+menu('Source','初始场',{noise:'原初光场',b3:'B3 的第 24 拍',empty:'完全空场'})+
   '<button id="lxPrev" aria-label="上一条">'+icon('prev')+'</button><span id="lxCounter"></span><button id="lxNext" aria-label="下一条">'+icon('step')+'</button>'+
   '<select id="lxPick" aria-label="选择检验样本"></select></div></div>'+
   '<div id="lxStatus" role="status"></div><div id="lxGrid" hidden><div id="lxLeft"><div id="lxFocus"></div>'+
   '<canvas id="lxMap" role="img" aria-label="法则与物质场"></canvas>'+
   '<div id="lxPlayer"><button id="lxPlay" aria-label="播放或暂停">▶</button><button id="lxBefore" aria-label="上一拍">'+icon('prev')+'</button>'+
   '<input id="lxRange" type="range" min="0" aria-label="时间"><button id="lxAfter" aria-label="下一拍">'+icon('step')+'</button><span id="lxTime"></span></div>'+
   '<div id="lxKey"></div></div><div id="lxRight"></div></div>'+
   '<div id="lxBase"><div id="lxConfig"><label>种子<input id="lxSeed" type="number" min="1" max="999"></label>'+
   menu('Layout','取样位置',{spread:'分散取样',cluster:'集中取样'})+menu('Geometry','传播方向',{cross:'正交传播',diagonal:'斜向传播'})+
   menu('Mobile','位置变化',{0:'位置固定',1:'位置随场移动'})+'</div><button id="lxReset">恢复默认</button><button id="lxSave" disabled>导出记录</button></div>'+
   '<details id="lxMethod"><summary>哪些法则可以改写？哪些条件仍由模拟器指定？</summary>'+
   note('把原初光场第 1 拍或三位通道 B3 的第 24 拍按 2 × 2 分块，亮度高于全场均值的格记为 1，按左上、右上、右下、左下依次放入四位。之后独立运行，不再调用原物理场。完全空场没有外来扰动。')+
   note('从 72 × 48 环形网格上的 16 个普通格读取规则。每格的四位数 x 决定读哪一项，输出 R(x) 的 1、2、4、8 位向东、南、西、北发送，斜向时各转 45°。四邻发来的位拼成入射值。0 至 F 是十六进制的 0 至 15。输出 0 表示不发射，空格仍可查表。')+
   note('单次查表时，下一拍直接采用入射值。二次查表时，输出又是一个输入，用 R(R(x)) 和入射值依次翻转 x 的相应位。递归查表时，沿引用走到第一个重复值，用它代替 R(R(x))。所有格子同时更新，16 个规则格也一样。可选移动取样，按这 16 格发射的合方向，每轴最多平移一格。')+
   note('输出由零转为非零计为诞生，非零之间切换计为改写，归零计为淘汰。同一条规则能反复出现。改写链逐段检验指定输出的影响，分叉重演则从一次干预起放开所有后续变化。冻结对照只固定读出的规则，格子继续演化。')+
   note('大道检验另用连续 8 个原初光场种子，在两种布局与两种传播方向中配对测试。每组前 4 个探索，后 4 个留出。终点不算执行拍。最后 8 次执行中，去掉空场、全场同值和整张规则表同值的样本。逐项检查 16 个输入的空格静默、置位数守恒、旋转与反相等变、映射可逆。它们检验的是发射表，不能直接外推到全宇宙。')+
   note('固定条件仍有网格、四位容量、更新次序、取样和查表方式。实验不为规则打生存分，也不奖励任何检验结果。在有限窗口里持续的规律，仍可能在更长时间或另一种底层结构里失效。')+'</details>';
  const right=$('lxRight'),calc=genesisCalculator(done,fail,jobs);
  let opts,page='live',busy=null,data,w,t,index,route,leg,block,alt,other,results,examples=[],which=0,timer,geo,depths;
  const path=()=>data.paths[route],here=()=>data.rows[t].edits[index];
  function pause(){clearInterval(timer);timer=null;$('lxPlay').textContent='▶'}
  function lock(k){
   busy=k;$('lxHead').inert=$('lxConfig').inert=$('lxGrid').hidden=$('lxSave').disabled=!!k
  }
  function fail(msg){lock(null);calc.stop();$('lxGrid').hidden=$('lxSave').disabled=true;$('lxStatus').textContent='计算中断。'+msg}
  function compute(o){
   pause();page='live';opts={...o};results=null;which=0;alt=null;block=null;
   for(const k of ['Seed','Mode','Source','Layout','Mobile','Geometry']){
    const v=opts[k[0].toLowerCase()+k.slice(1)];
    $('lx'+k).value=typeof v==='boolean'?+v:v
   }
   lock('run');$('lxStatus').textContent='正在逐段核对改写的因果关系…';calc.send({kind:'run',settings:opts})
  }
  function done(value){
   const kind=busy;lock(null);
   if(kind==='run'){
    data=value;w=data.world;
    depths=w.frames[0].book.map((_,i)=>{
     const samples=w.frames.slice(0,-1).filter(f=>f.field.includes(i));
     const values=samples.map(f=>L.orbit(f.book,i).path.length);
     return [Math.min(...values),Math.max(...values)].map(n=>samples[values.indexOf(n)]?.t)
    });
    route=Math.max(0,data.paths.findIndex(p=>p.edits[0].type==='create'));
    const e=path()?.edits[0]||data.events.find(v=>v.hits);
    t=e?.t??0;index=e?.index??0;leg=0
   }else{
    results=value;examples=results.flatMap(x=>x.cases);which=0;
    $('lxPick').innerHTML=pick(0,'全部样本')+examples.map((v,i)=>pick(i+1,v.settings.seed+' · '+keys[v.property]+' · '+(v.subset==='train'?'探索':'留出'))).join('')
   }
   show()
  }
  function fork(e){
   pause();
   block=e?{t:e.t,index:e.index}:null;
   alt=L.replay(w,block?{block}:{freeze:true});
   other=w.frames.map((f,i)=>({field:L.difference(f.field,alt.frames[i].field),book:L.difference(f.book,alt.frames[i].book)}));
   if(block){index=block.index;t=Math.min(opts.steps,block.t+3)}
   else t=opts.steps;
   page='fork';show()
  }
  function visit(k){
   pause();
   if(k==='fork')return fork(page==='chain'?path()?.edits[0]:page==='live'&&here()?.hits?here():null);
   if(k==='chain'&&!data.paths.length)return;
   if(k==='chain'){
    const found=data.paths.findIndex(p=>p.edits[0].t===t&&p.edits[0].index===index);
    if(found>=0)route=found;
    leg=0;t=path().edits[0].t;index=path().edits[0].index
   }
   page=k;
   if(k==='study'&&!results){
    lock('study');$('lxStatus').textContent='正在分组重演 96 个样本，续演检验通过的候选…';calc.send({kind:'study',settings:{...opts,steps:64}});return
   }
   show()
  }
  function book(){
   const f=w.frames[t],e=here(),value=f.book[index],use=data.rows[t].uses[index];
   const names=opts.geometry==='cross'?['东','南','西','北']:['东南','西南','西北','东北'];
   const directions=names.filter((_,i)=>value&(1<<i)).join('、')||'不发射';
   const start=data.paths.findIndex(v=>v.edits[0]===e);
   const tag=e?types[e.type]+' · '+hex(e.old)+' → '+hex(value):t?'与上拍相同':'初始取样';
   const cell=f.slots[index];
   const ref=opts.mode==='orbit'&&L.orbit(f.book,index);
   const incoming=t&&w.frames[t-1],local=t&&incoming.field[cell];
   return '<h3>当前规则表 <small>输入 → 输出</small></h3><div id="lxBook">'+f.book.map((v,i)=>
    '<button data-index="'+i+'" aria-pressed="'+(i===index)+'" style="--tone:'+palette[v]+'">'+hex(i)+' <span>→</span> '+hex(v)+'</button>').join('')+'</div>'+
    note('输入 <em>'+hex(index)+'</em>　'+tag+'　输出 '+bits(value)+' · '+directions+'。'+
     (t===opts.steps?'观察到此结束，末表尚未执行。':'本拍查到这一项 '+use+' 次。'))+
    (ref?'<div class="lxRoute">'+ref.path.length+' 次引用　'+ref.path.map(hex).join(' → ')+' → <em>'+hex(ref.repeat)+'</em>'+
     (depths[index][0]!==depths[index][1]?'<span>'+cmd('short','最短')+cmd('long','最长')+'</span>':'')+'</div>':'')+
    note('取自格 ('+cell%W+', '+Math.floor(cell/W)+')。'+(e?.hits?'只撤回这项更新，下一拍有 '+e.affects+' 个表项和 '+e.outside+' 个普通格不同。':'可从时间带追踪它的变化。'))+
    tools(cmd('one','仅撤回这次更新',!e?.hits)+cmd('path','追踪改写链',start<0)+cmd('freeze','冻结初始表'))+
    (t?'<details><summary>这四位从哪里来？</summary>'+table([['传入位','来源格','使用规则','传入值'],...L.sources(w,t,index).map((s,i)=>[1<<i,s.cell%W+', '+Math.floor(s.cell/W),hex(s.address)+' → '+hex(s.value),s.bit])])+
    (opts.mode==='transport'?'':note('接收格原值 '+hex(local)+' 与'+(ref?'首次重复值 '+hex(L.orbit(incoming.book,local).repeat):'二次查表值 '+hex(incoming.book[incoming.book[local]]))+' 也参与逐位翻转。'))+'</details>':'')
  }
  function explain(){
   const p=path(),e=p.edits[leg],v=p.alternate[leg];
   const next=p.edits[leg+1];
   return '<h3>一条规则如何改写下一条？</h3><div id="lxLegs">'+p.edits.map((m,i)=>'<button data-leg="'+i+'" aria-pressed="'+(i===leg)+'">'+(i+1)+' · '+seq(m)+'</button>').join('')+'</div>'+
    note('第 '+e.t+' 拍，输入 '+hex(e.index)+' 的输出由 '+hex(e.old)+' 变为 <em>'+hex(e.value)+'</em>，这一拍被查询 '+e.hits+' 次。')+
    note('保留这一拍的场和其余 15 项，仅让输入 '+hex(e.index)+' 返回 '+hex(v)+'。'+
     (next?'下一拍输入 '+hex(next.index)+' 的输出就从 '+hex(next.value)+' 变为 '+hex(p.alternate[leg+1])+'。':'下一拍有 '+p.outside+' 个普通格因此不同。'))+
    tools(cmd('block','只撤回第一步')+cmd('locate','查看这一拍'))+
    note('每一段都单独重算。后一段只替换从上一段得到的那个值。全程放开其他变化的结果可在分叉重演中查看。')
  }
  function branch(){
   const prev=block?w.frames[block.t-1].book[block.index]:null,a=other[t];
   const first=k=>{const i=other.findIndex(x=>x[k]);return i<0?'未发现':'第 '+i+' 拍'};
   return '<h3>'+(block?'只干预一次读取':'只冻结初始规则表')+'</h3>'+
    note(block?'第 '+block.t+' 拍，输入 '+hex(block.index)+' 暂时使用旧输出 '+hex(prev)+'，之后按各自的新场继续演化。':'两边从相同的物质场出发。右侧的物质仍能演化，但执行时始终读取第 0 拍的规则。')+
    stats([a.field+' / '+W*H,'不同的格子'],[a.book+' / 16','不同的规则'])+
    table([['观察项','首次出现差异','第 '+opts.steps+' 拍差异'],['物质场',first('field'),other.at(-1).field],['执行表',first('book'),other.at(-1).book]])+
    tools((block?cmd('origin','回到干预拍')+cmd('freeze','冻结初始表'):cmd('block','撤回链首更新',!path()))+cmd('home','查看现场'))
  }
  function study(){
   const v=examples[which-1];
   if(v){
    const {track:a,settings:o,property}=v;
    const end=a.until-1;
    const changed=a.base.slice(a.since+1,a.until).reduce((s,f)=>s+f.edits,0);
    return '<h3>'+keys[property]+' · 种子 '+o.seed+'</h3>'+
     note(name(o.mode)+'，'+address(o)+'，'+(v.subset==='train'?'探索组':'留出组')+'。从第 '+a.since+' 拍到第 '+end+' 拍持续满足检验，期间整张表仍有 '+changed+' 次变动。')+
     (a.block?note('只在第 '+a.since+' 拍把输入 '+hex(a.block.index)+' 的输出改回 '+hex(a.base[a.since-1].book[a.block.index])+'，再放开演化。')+
      table([['第 128 拍','自然','干预'],['输入 '+hex(a.block.index)+' 的输出',hex(a.base[128].book[a.block.index]),hex(a.other[128].book[a.block.index])],
       [keys[property],a.base[128].ok?'符合':'未通过',a.other[128].ok?'符合':'未通过']])+
      note('两边有 '+a.delta[128]+' 个格子不同。'):'')+tools(cmd('all','返回全部样本')+cmd('open','进入这个世界'))
   }
   const stable=(r,k)=>r.groups.reduce((n,g)=>n+g.train.stable[k]+g.blind.stable[k],0);
   const count=results.reduce((n,r)=>n+r.rules.length,0);
   return '<h3>同一起点，三种执行方式</h3>'+
    table([['每组 32 个','单次','二次','递归'],['非平凡',...results.map(v=>total(v,'active'))],
     ['同值坍缩',...results.map(v=>total(v,'collapsed'))],['全空',...results.map(v=>total(v,'extinct'))],
     ...Object.keys(keys).map(k=>[keys[k],...results.map(r=>stable(r,k))])])+
    note('五项性质分别检验，需在最后 8 次执行中持续成立。'+(examples.length?'选取候选，续演到第 128 拍。':'本次没有持续成立的非平凡样本。'))+
    (examples.length?tools(cmd('example','查看首个候选')+cmd('blind','查看留出组',!examples.some(v=>v.subset==='blind'))):'')+
    '<details><summary>另有 '+count+' 条具体映射通过探索筛选</summary>'+note('在集中正交布局的前四个样本中，至少两个非平凡世界的同一项在末八次执行中不变，且各有至少两拍实际查到。排除 0 → 0。下表只计满足同样条件的世界。')+
    (count?table([['方式','映射','探索 / 4','同布局留出 / 4','异构留出 / 12'],...results.flatMap(r=>r.rules.map(m=>[name(r.mode),seq({index:m.input,value:m.output}),m.groups[0].train.held,m.groups[0].blind.held,m.groups.slice(1).reduce((s,g)=>s+g.blind.held,0)]))]):'')+'</details>'
  }
  function draw(){
   if(busy||!w||root.hidden)return;
   const v=ConflictView.stars.fit($('lxMap'));if(!v)return;
   geo=null;
   if(page==='live')geo=live(v,w,t,index);
   if(page==='chain')chain(v,path(),leg);
   if(page==='fork')geo=twin(v,w,alt,t);
   if(page==='study')which?sample(v,examples[which-1]):matrix(v,results)
  }
  const observer=new ResizeObserver(draw);observer.observe($('lxMap'));
  function show(){
   const a=page==='study',b=page==='chain',c=page==='fork',v=a&&examples[which-1];
   for(const el of $('lxPages').children){
    el.setAttribute('aria-pressed',el.dataset.page===page);
    el.disabled=el.dataset.page==='chain'&&!data.paths.length
   }
   $('lxPrev').hidden=$('lxNext').hidden=$('lxCounter').hidden=!b;
   $('lxCounter').textContent=(route+1)+' / '+data.paths.length;
   $('lxMode').hidden=$('lxSource').hidden=b||a;
   $('lxNav').hidden=a&&!examples.length;
   $('lxLayout').hidden=$('lxGeometry').hidden=a;
   $('lxPick').hidden=!a;$('lxPick').value=which;
   $('lxPlayer').hidden=a||b;
   const n=data.counts;
   $('lxStatus').textContent=a?'独立检验 · 原初光场　8 个种子 × 4 种空间 × 3 种执行方式':
    b?'共检出 '+data.total+' 条三步路径，按起始改写去重后保留 '+data.paths.length+' 条。':
    '全程 '+opts.steps+' 拍　诞生 '+n.create+' 次　改写 '+n.change+' 次　淘汰 '+n.remove+' 次　首次出现的非零映射 '+data.events.filter(e=>e.fresh).length+' 条';
   $('lxFocus').innerHTML='<b>'+(a?v?'候选规律的延续':'跨世界对照':c?'相同起点 · 两条历史':b?'逐段切断':'物质场 · 72 × 48')+'</b><span>'+
    (a?v?'种子 '+v.settings.seed:'种子 '+opts.seed+' 起':b?'第 '+path().edits[0].t+' 拍起':c?'第 '+t+' 拍':address(opts)+' · 第 '+t+' 拍')+'</span>';
   $('lxMap').setAttribute('aria-label',$('lxFocus').textContent);
   $('lxKey').textContent=a?v?'每条色带有 16 行，金线是第 64 拍。下方青条表示通过该项检验。':'每格一个世界。同一列使用同一个种子，按种子编号从左到右排列。':
    b?'从上到下逐次查表。每组小格由左至右是 8、4、2、1 四个位。':
    c?'柱高表示两边物质场不同的格子数。金柱标出当前拍。':
    '白框是 16 个取样位置，金环标出所选规则。点选位置或下方色带可换规则和时间。';
   $('lxTime').textContent='第 '+t+' 拍';$('lxRange').max=opts.steps;$('lxRange').value=t;
   $('lxBefore').disabled=t===0;$('lxAfter').disabled=t===opts.steps;
   const opened=right.querySelector('details')?.open,prior=right.dataset.page;
   right.innerHTML=a?study():b?explain():c?branch():book();
   if(opened&&prior===page&&right.querySelector('details'))right.querySelector('details').open=true;
   right.dataset.page=page;
   draw()
  }
  function seek(k){t=Math.min(opts.steps,Math.max(0,k));show()}
  function jump(i){pause();which=i;show()}
  function chooseLeg(i){leg=i;const e=path().edits[i];t=e.t;index=e.index;show()}
  function cycle(d){route=(route+d+data.paths.length)%data.paths.length;chooseLeg(0)}
  $('lxPrev').onclick=()=>cycle(-1);$('lxNext').onclick=()=>cycle(1);
  $('lxPages').onclick=ev=>{const k=ev.target.dataset.page;if(k)visit(k)};
  $('lxPick').onchange=ev=>jump(+ev.target.value);
  $('lxBefore').onclick=()=>{pause();seek(t-1)};$('lxAfter').onclick=()=>{pause();seek(t+1)};
  $('lxRange').oninput=ev=>{pause();seek(+ev.target.value)};
  $('lxPlay').onclick=()=>{
   if(timer)return pause();
   if(t===opts.steps)seek(0);
   $('lxPlay').textContent='Ⅱ';timer=setInterval(()=>{seek(t+1);if(t===opts.steps)pause()},235)
  };
  $('lxMap').onclick=ev=>{
   const b=ev.currentTarget.getBoundingClientRect(),x=ev.clientX-b.left,y=ev.clientY-b.top;
   pause();
   if(page==='chain')return chooseLeg(Math.max(0,Math.min(2,Math.floor((y-30)*3/(b.height-55)))));
   if(!geo)return;
   if(y>=geo.y){
    if(page==='live')index=Math.min(15,Math.floor((y-geo.y)*16/54));
    return seek(Math.floor((x-16)*(opts.steps+1)/(b.width-32)))
   }
   if(geo.positions){
    const d=geo.positions.map(p=>Math.hypot(p.x-x,p.y-y)),k=d.indexOf(Math.min(...d));
    if(d[k]<17){index=k;show()}
   }
  };
  right.onclick=ev=>{
   const b=ev.target.closest('button');if(!b)return;
   pause();
   if(b.dataset.index!=null){index=+b.dataset.index;show();return}
   if(b.dataset.leg!=null)return chooseLeg(+b.dataset.leg);
   switch(b.dataset.do){
    case 'short':return seek(depths[index][0]);
    case 'long':return seek(depths[index][1]);
    case 'one':return fork(here());
    case 'block':return fork(path().edits[0]);
    case 'freeze':return fork(null);
    case 'path':return visit('chain');
    case 'origin':return seek(block.t);
    case 'home':case 'locate':return visit('live');
    case 'example':return jump(1);
    case 'blind':return jump(1+examples.findIndex(v=>v.subset==='blind'));
    case 'all':return jump(0);
    case 'open':return compute({...examples[which-1].settings,steps:128})
   }
  };
  $('lxConfig').onchange=$('lxNav').onchange=ev=>{
   const el=ev.target;if(el.id==='lxPick')return;
   const key=el.id[2].toLowerCase()+el.id.slice(3);
   if(!el.value||!el.validity.valid){el.value=opts[key];return}
   const value=key==='seed'?+el.value:key==='mobile'?!!+el.value:el.value;
   if(value!==opts[key])compute({...opts,[key]:value})
  };
  $('lxReset').onclick=()=>reset();
  $('lxSave').onclick=()=>{
   const rows=page==='study'?[['起始种子','观察拍数','取样移动','执行方式','布局','方向','组别','种子','非平凡','坍缩','全空',...Object.values(keys)],
    ...results.flatMap(r=>r.groups.flatMap(g=>['train','blind'].map(k=>{
     const s=g[k];return [r.seed,r.steps,+r.mobile,name(r.mode),g.layout,g.geometry,k,s.seeds.join('/'),s.active,s.collapsed,s.extinct,...Object.keys(keys).map(key=>s.stable[key])]
    })))]:[['种子','来源','布局','方向','执行方式','取样移动','拍','输入','输出','取样格','变化','查询次数','首次非零映射','分叉场差','分叉表差'],
    ...w.frames.flatMap(f=>f.book.map((v,i)=>{
     const row=data.rows[f.t],e=row.edits[i];
     return [opts.seed,opts.source,opts.layout,opts.geometry,opts.mode,+opts.mobile,f.t,i,v,f.slots[i],e?types[e.type]:f.t?'延续':'初始',
      f.t===opts.steps?null:row.uses[i],+(e?.fresh||false),page==='fork'?other[f.t].field:null,page==='fork'?other[f.t].book:null]
    }))];
   downloadCSV('Genesis-Lawbirth-'+page+'-'+opts.seed+'.csv',rows)
  };
  function reset(){compute({...L.defaults,mode:'orbit'})}
  reset();
  return {pause,dispose(){pause();observer.disconnect();calc.stop()}}
 }
})();
