(function(){
 'use strict';
 const {measure,average,distance}=GenesisShape;
 const close=.12,far=.20,stable=.10,lag=4;
 const mean=list=>list.length?list.reduce((a,b)=>a+b,0)/list.length:null;
 function sample(nodes,wrap){
  const values=nodes.map(node=>measure(node,wrap)),center=average(values);
  return {nodes,values,center,stable:values.every(v=>distance(v,center)<=stable)}
 }
 function compare(parent,child){
  const distances=child.values.map(v=>distance(v,parent.center));
  const steady=parent.stable&&child.stable;
  const similar=steady&&distances.every(d=>d<=close);
  const variant=steady&&distances.every(d=>d>=far);
  return {gap:distance(parent.center,child.center),similar,variant,steady}
 }
 function overlap(first,second){
  const original=new Set(first.nodes[1].cells),cells=second.nodes[1].cells;
  let hit=0;
  for(const i of cells)if(original.has(i))hit++;
  return {hit,area:cells.length}
 }
 function classify(events,wrap=true){
  // Measure the three frames on either side, leaving a gap around the split.
  const families=events.map((e,id)=>({
   id,event:e,t:e.t,parent:sample(e.parents.slice(-4,-1),wrap),
   branches:[e.left,e.right].map(path=>({path,...sample(path.slice(2,5),wrap)}))
  }));
  const byEvent=new Map(families.map(f=>[f.event,f]));
  const parentOf=new Map();
  for(const e of events)for(const child of e.children)parentOf.set(child,e);
  for(const family of families){
   let root=family.event;
   while(parentOf.has(root))root=parentOf.get(root);
   family.root=root;
   for(const b of family.branches){
    Object.assign(b,compare(family.parent,b));
    b.next=byEvent.get(family.event.children.find(e=>e.parents[0]===b.path[0]));
    b.echo=[];b.retained=false;b.passed=false;b.matches=[];
    if(!b.next)continue;
    b.positions=b.next.branches.map(g=>overlap(b,g));
    if(!b.variant)continue;
    // Keep transient changes distinct from sustained changes seen a split later.
    const holds=v=>distance(v,b.center)<=close&&distance(v,family.parent.center)>=far;
    b.retained=b.path.slice(2).every(n=>holds(measure(n,wrap)));
    b.matches=b.next.branches.map((g,j)=>({
     echo:g.stable&&g.values.every(holds),gap:distance(b.center,g.center),...b.positions[j]
    }));
    b.echo=b.matches.map(m=>m.echo);
    b.passed=b.retained&&b.echo.some(Boolean)
   }
  }
  // Compare all eligible false matches, weighting each observed branch equally.
  const all=[],paired=[];
  for(const family of families){
   family.controls=families.filter(f=>f.root!==family.root&&Math.abs(f.t-family.t)<=lag);
   family.controls.sort((a,b)=>Math.abs(a.t-family.t)-Math.abs(b.t-family.t)||a.id-b.id);
   for(const b of family.branches){
    all.push(b);
    b.control=mean(family.controls.map(f=>distance(f.parent.center,b.center)));
    if(b.control!==null)paired.push(b)
   }
  }
  // A second control asks how often a different family at the same stage
  // would also have matched the new shape. These are not independent trials.
  for(const {parent,branches} of families)for(const b of branches){
   if(!b.matches.length)continue;
   const others=b.next.controls.flatMap(f=>f.branches);
   b.alternatives=others.length;
   b.hits=others.filter(g=>g.stable&&g.values.every(v=>
    distance(v,b.center)<=close&&distance(v,parent.center)>=far)).length
  }
  const variants=all.filter(b=>b.variant);
  return {families,total:all.length,similar:all.filter(b=>b.similar).length,
   variants:variants.length,followed:variants.filter(b=>b.next).length,
   echoes:variants.filter(b=>b.echo.some(Boolean)).length,passed:variants.filter(b=>b.passed).length,
   paired:paired.length,actual:mean(paired.map(b=>b.gap)),control:mean(paired.map(b=>b.control))}
 }
 globalThis.GenesisTraits={classify,compare,close,far,stable,lag}
})();
