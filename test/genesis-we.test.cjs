'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-reality');
require('../src/genesis-we');
const S=globalThis.GenesisWe;
const sorted=values=>[...values].sort((a,b)=>a-b);

// Each list adds all edges between its vertices. A two-item list adds one edge.
function graph(n,...lists){
 const rows=Array(n).fill(0);
 for(const list of lists)for(const i of list)for(const j of list)if(i!==j)rows[i]|=1<<j;
 return Object.freeze(rows);
}

function checkView(g,i,homes,inside,maybe,outside){
 const v=g.views[i];
 assert.deepEqual(sorted(v.homes.map(h=>g.groups[h])),sorted(homes));
 assert.deepEqual([v.inside,v.maybe,v.outside],[inside,maybe,outside]);
}

// Compare equivalence classes without fixing the numbering of colors.
function partition(colors){
 const classes=new Map();
 colors.forEach((c,i)=>classes.set(c,(classes.get(c)||0)|(1<<i)));
 return sorted(classes.values());
}

test('empty input, an open path and a scale larger than the graph leave no homes',()=>{
 for(const [rows,k] of [[[],3],[[0],3],[graph(3,[0,1],[1,2]),3],[graph(3,[0,1,2]),4]]){
  const g=S.inspect(rows,k);
  assert.deepEqual(g.cells,[]);
  assert.deepEqual(g.groups,[]);
  assert.deepEqual(g.pairs,[]);
  assert.deepEqual(g.colors[0],rows.map(()=>0));
  assert.equal(g.views.length,rows.length);
  rows.forEach((_,i)=>checkView(g,i,[],0,0,0));
  assert.deepEqual(S.loss(rows,k),[]);
 }
});

test('triangles meeting at one vertex have two homes there and no distinguishing round',()=>{
 const rows=graph(6,[0,1,2],[0,3,4]),g=S.inspect(rows);
 assert.deepEqual(sorted(g.cells),[7,25]);
 assert.deepEqual(sorted(g.groups),[7,25]);
 checkView(g,0,[7,25],1,30,32);
 checkView(g,1,[7],7,0,56);
 checkView(g,4,[25],25,0,38);
 checkView(g,5,[],0,0,0);
 assert.deepEqual(g.pairs.map(p=>p.split),[-1]);
 assert.deepEqual(S.loss(rows),[0,0]);
});

test('pendants distinguish equal triangles first by degree, then by a neighbor’s degree',()=>{
 const triangles=[[0,1,2],[0,3,4]];
 assert.equal(S.inspect(graph(6,...triangles,[1,5])).pairs[0].split,1);
 const g=S.inspect(graph(8,...triangles,[1,5],[3,6],[6,7]));
 assert.deepEqual(g.pairs.map(p=>p.split),[2]);
 assert.deepEqual(g.colors[0],Array(8).fill(0));
 assert.deepEqual(partition(g.colors[1]),[1,10,84,160]);
 assert.deepEqual(partition(g.colors[2]),[1,2,8,20,32,64,128]);
 assert.deepEqual(partition(g.colors[3]),[1,2,4,8,16,32,64,128]);
});

test('two K4s sharing an edge merge at k=3 and separate at k=4',()=>{
 const rows=graph(6,[0,1,2,3],[0,1,4,5]),small=S.inspect(rows),large=S.inspect(rows,4);
 assert.deepEqual(sorted(small.cells),[7,11,13,14,19,35,49,50]);
 assert.deepEqual(small.groups,[63]);
 assert.deepEqual(small.pairs,[]);
 // Losing either endpoint leaves two triangles sharing only one vertex.
 assert.deepEqual(S.loss(rows),[60]);
 assert.deepEqual(sorted(large.cells),[15,51]);
 assert.deepEqual(sorted(large.groups),[15,51]);
 checkView(large,1,[15,51],3,60,0);
 assert.deepEqual(S.loss(rows,4),[0,0]);
});

test('all unordered pairs and loss masks follow the group indices under relabeling',()=>{
 for(const ids of [[0,1,2,3,4,5,6,7],[7,3,1,5,6,2,4,0]]){
  const [a,b,c,d,e,f,h,i]=ids;
  const rows=graph(8,[a,b,c,d],[a,e,f],[a,h,i]),g=S.inspect(rows);
  const mask=vertices=>vertices.reduce((m,v)=>m|(1<<v),0);
  const big=mask([a,b,c,d]),left=mask([a,e,f]),right=mask([a,h,i]);
  const homes=[big,left,right];
  assert.deepEqual(sorted(g.groups),sorted(homes));
  checkView(g,a,homes,1<<a,255^(1<<a),0);
  assert.deepEqual(S.loss(rows),g.groups.map(m=>m===big?big:0));
  const pairs=g.pairs.map(({a,b,split})=>[...sorted([g.groups[a],g.groups[b]]),split]);
  assert.equal(pairs.length,3);
  for(const [x,y,split] of [[big,left,0],[big,right,0],[left,right,-1]]){
   assert.ok(pairs.some(([u,v,s])=>u===Math.min(x,y)&&v===Math.max(x,y)&&s===split));
  }
 }
});

test('a complete eight-vertex graph includes every clique at each supported scale',()=>{
 const rows=graph(8,[0,1,2,3,4,5,6,7]);
 for(let k=3;k<=8;k++){
  const g=S.inspect(rows,k);
  const expected=Array.from({length:256},(_,i)=>i).filter(m=>m.toString(2).replace(/0/g,'').length===k);
  assert.deepEqual(sorted(g.cells),expected);
  assert.deepEqual(g.groups,[255]);
  assert.deepEqual(S.loss(rows,k),[k===8?0:255]);
 }
});

test('invalid adjacency masks, sizes and scales are rejected by both operations',()=>{
 for(const run of [S.inspect,S.loss]){
  for(const rows of [null,{},Array(9).fill(0),[1],[2,0],[2],[-1],[0.5],['0'],[NaN],[2**32]]){
   assert.throws(()=>run(rows));
  }
  for(const k of [2,9,3.5,'3',NaN,null])assert.throws(()=>run([0],k));
 }
});

// Reference construction using triples and pairwise comparisons, without
// growing cliques or indexing faces as the live implementation does.
function triangleGroups(rows){
 const n=rows.length,components=[];
 for(let i=0;i<n;i++)for(let j=0;j<i;j++)for(let l=0;l<j;l++){
  if((rows[i]>>j&1)&&(rows[i]>>l&1)&&(rows[j]>>l&1))components.push([[i,j,l]]);
 }
 for(let i=0;i<components.length;i++){
  for(let j=i+1;j<components.length;j++){
   if(components[i].some(t=>components[j].some(u=>t.filter(x=>u.includes(x)).length===2))){
    components[i].push(...components.splice(j,1)[0]);
    j=i;
   }
  }
 }
 return sorted(components.map(c=>c.flat().reduce((mask,i)=>mask|(1<<i),0)));
}

test('all 1,253 unlabeled overlap graphs agree with triangle merging and the published census',()=>{
 const data=S.study();
 for(const r of data){
  const graphs=GenesisReality.catalog(r.n,false);
  assert.equal(r.total,graphs.length);
  assert.equal(r.zero+r.one+r.many,r.total);
  for(const rows of graphs)assert.deepEqual(sorted(S.inspect(rows).groups),triangleGroups(rows));
 }
 const totals=['total','zero','one','many','shared','distinct','robust'].map(k=>data.reduce((s,r)=>s+r[k],0));
 assert.deepEqual(totals,[1253,173,919,161,125,118,160]);
});
