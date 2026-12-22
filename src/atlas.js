(function(){
 'use strict';
 // Numbers follow the order of creation. A layer is independent of the number.
 const legacy=[
  ["projection","空间","事物在哪里？","用坐标描述位置，观察不同维度的投影与切片。","四维投影"],
  ["paradox","时间与因果","事件按什么顺序相互影响？","改变传播方向，检验时间闭环能否自洽。","悖论宇宙"],
  ["imaginary","虚数","看不见的相位如何影响读数？","追踪复振幅、相消和不同探测轴上的投影。","虚数空间"],
  ["memory","记忆","过去留下什么？","写入的痕迹逐拍衰减，改变下一束光的响应。","记忆维度"],
  ["possibility","可能性","哪些未来可以发生？","候选历史相互干涉，抽中的结局可写入事件簿。","可能性"],
  ["relation","关系","谁能影响谁？","连接决定可达性，路径上的正负号决定信号相加还是相消。","关系"],
  ["awareness","意识","世界能否认出自己的行动？","反转发射相位，检验自我判断能否区分自身和外界。","意识"],
  ["laws","法则","世界能否改写自己的规则？","在三条传播法则中逐代试改，按目标和门槛决定是否保留。","法则改写"],
  ["will","意志","世界如何决定要追求什么？","两个世界根据经历选择目标，再用选择改变下一轮法则。","意志"],
  ["meaning","意义","一次选择，究竟对谁值得？","对照采纳与跳过的两条未来，衡量双方得失，再作决定。","意义"],
  ["existence","存在","无人记得，还算存在过吗？","对比始终在、中途消失和从未存在的三段历史，寻找仍在传播的证据。","存在"],
  ["identity","同一性","一切都换过，还是原来的自己吗？","逐颗替换甲，用原粒子重建乙，比较材料、记忆、关系、意志与连续性。","同一性"],
  ["boundary","边界","我的经历，能在你心里留下什么？","分开控制感知、记忆和意志的共享，用两次试探分辨新影响与旧回声。","边界"],
  ["emergence","涌现","没有一颗星在转，旋涡从何而来？","让星群只回应身边的信号。在同一拍切断联系，看看旋涡还能维持多久。","涌现"],
  ["life","生命","一个旋涡能养活自己，还能留下后代吗？","用有限的星光维持、修复和繁衍，追踪断供后每个家族的命运。","生命"],
  ["evolution","进化","星光变了，谁的后代能适应？","给亲代不同的繁衍机会，追溯色阶的遗传与变异，和关闭变异的世界对照。","进化"],
  ["symbiosis","共生","独自活不下去的两颗星，能一起活多久？","交换互补的星光，把余光存进共生环。用一次日蚀检验它们的共同储备。","共生"],
  ["conflict","冲突","两颗星都想先拿光，谁能活到天亮？","改变抢占和反制的规则，逐拍寻找还能救下双方的停战时机。","冲突"],
  ["trust","信任","一次失约之后，谁愿意先放下戒心？","让两颗星记住彼此的选择，试验约定到期后能否自愿合作。","信任"],
  ["deception","欺骗","当抢占看起来像守约，信任还可靠吗？","对照实际行动与收到的信号，选择核查时机，观察真相能改变什么。","欺骗"]
 ];
 const layers=[
  ["dao","道","世界何以可能","考察存在之前需要哪些条件，以及什么让一件事物仍是它自己。",[21,11,5,22,12]],
  ["law","法则","世界如何运行","规定事件如何发生、传播、变换，以及规则本身能否改变。",[2,23,24,26,27,28,8,30]],
  ["structure","结构","万物如何组织","描述状态如何表示、彼此相连、保留痕迹或包含自身。",[1,3,6,13,4,25,29]],
  ["emergent","涌现","整体怎样获得新能力","研究局部互动如何产生生命、意识、目标和价值判断。",[14,15,16,7,9,10]],
  ["phenomenon","现象","个体相遇后会发生什么","这些行为依赖已有的个体、边界与资源条件，可以追问它们背后的法则。",[17,18,19,20]]
 ].map(([key,name,question,description,ids])=>({key,name,question,description,ids}));
 const dao=globalThis.Dao;
 const added=dao.order.map(key=>{
  const m=dao.models[key];
  return [key,m.title,m.question,m.worlds.join(' 与 '),m.title]
 });
 const entries=[...legacy,...added].map(([key,title,question,summary,label],i)=>{
  const id=i+1,group=layers.find(l=>l.ids.includes(id));
  return {id,key,title,question,summary,label,group:group.key,layer:group.name}
 });
 const instruments=[
  ['gravity','星系引力','改变引力规则，观察星系轨道。'],
  ['electron','电子双缝','逐个发射电子，观察干涉条纹。'],
  ['proton','质子内部','从散射事件推断质子的内部结构。']
 ].map(([key,title,question])=>({key,title,label:title,question,layer:'观测台',group:'scope',summary:''}));
 const byKey=new Map([...entries,...instruments].map(e=>[e.key,e]));
 const synthesis={key:'genesis',label:'创世 · 万象初生'};
 const find=key=>key===synthesis.key?synthesis:byKey.get(key);
 const number=id=>String(id).padStart(2,'0');
 globalThis.WorldAtlas={entries,layers,byKey,instruments,number,find};

 globalThis.installAtlas=function({open,close,icon}){
  const $=id=>document.getElementById(id);
  const bar=$('realms');
  let current;
  function route(key){
   if(!find(key))return;
   if($('dialog').open)close();
   location.hash=key
  }
  function mark(key){
   current=key;
   const item=find(key);
   document.title='造物主计划 · '+(key==='gravity'?'引力实验室':item.label);
   for(const b of bar.querySelectorAll('[data-group]')){
    const active=b.dataset.group===item.group;
    b.classList.toggle('here',active);
    b.setAttribute('aria-label',b.textContent+(active?'，当前为'+item.label:'')+'，打开分类')
   }
   $('tenLaws').setAttribute('aria-pressed',dao.order.includes(key));
   $('worldLaunch').setAttribute('aria-pressed',key==='genesis');
   if(dao.order.includes(key))$('tenLaws').dataset.realm=key
  }

  const groups=[
   {key:'all',name:'全部',question:'五个层级',description:'按世界从成立到演化的层次归类。编号保留每个实验的创建顺序。'},
   ...layers,
   {key:'scope',name:'观测台',question:'研究对象',description:'星系、电子与质子是观察规则的三个入口，单独列出。'}
  ];
  function display(group){
   const info=groups.find(g=>g.key===group);
   const rows=group==='scope'?instruments:layers.filter(l=>group==='all'||l.key===group).flatMap(l=>l.ids.map(id=>entries[id-1]));
   for(const b of $('atlasFilter').children)b.setAttribute('aria-pressed',b.dataset.layer===group);
   $('atlasIntro').textContent=info.question+' · '+rows.length+' 项';
   $('atlasWhy').textContent=info.description;
   $('atlasRows').innerHTML=rows.map(e=>`<tr data-layer="${e.group}" ${e.key===current?'aria-current="page"':''}>
    <th scope="row"><span>${e.id?number(e.id):'—'}</span>${e.title}</th>
    <td>${e.question}${e.summary?'<small>'+e.summary+'</small>':''}</td>
    <td>${e.layer}</td>
    <td><button data-go="${e.key}" aria-label="进入${e.label}">${e.label}${icon('right')}</button></td>
   </tr>`).join('');
   $('body').scrollTop=0
  }
  function show(group='all'){
   open('世界总表','catalog',`<div id="atlasFilter" role="group" aria-label="按层级筛选">${groups.map(g=>'<button data-layer="'+g.key+'">'+g.name+'</button>').join('')}</div>
    <div id="atlasSummary"><button id="atlasGenesis">创世 · 十道联动${icon('right')}</button><b id="atlasIntro"></b><p class="dimIntro" id="atlasWhy"></p></div>
    <table id="dimTable" aria-label="世界分层与实验入口">
      <thead><tr><th>编号与主题</th><th>核心问题</th><th>层级</th><th>实验入口</th></tr></thead>
      <tbody id="atlasRows"></tbody>
    </table><p class="dimFoot">「大道十问」串起十个基础问题，可以在不同层级之间来回探索。</p>`,845);
   display(group);
   $('atlasGenesis').onclick=()=>route('genesis');
   $('atlasFilter').onclick=e=>{const b=e.target.closest('button');if(b)display(b.dataset.layer)};
   $('dimTable').onclick=e=>{const b=e.target.closest('button[data-go]');if(b)route(b.dataset.go)}
  }
  bar.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.realm)route(b.dataset.realm);else show(b.dataset.group||'all')
  };
  return {show,mark,route}
 }
})();
