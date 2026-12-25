'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-reality');
require('../src/genesis-reality-study');
const {identify,flip,omit}=globalThis.GenesisReality;
const {inspect,survey}=globalThis.GenesisRealityStudy;
const {worlds,summary}=survey(6);
const pairs=[];
for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)pairs.push([i,j]);

test('the empty world has neither witnesses nor counterfactual edits',()=>{
 const zero=survey(0),[w]=zero.worlds;
 assert.deepEqual(zero.summary,{n:0,total:1,full:0,robust:0,asymmetric:0,shadows:1,longest:0});
 for(const field of ['roles','edits','hidden','depends','dist','fields','codes'])assert.deepEqual(w[field],[]);
 assert.equal(w.diff,0);
 assert.equal(w.stable,0);
 assert.deepEqual(w.matches,[w.key])
});

test('the default reading identifies complementary worlds',()=>{
 assert.deepEqual(summary,{n:6,total:78,full:4,robust:66,asymmetric:42,shadows:68,longest:4});
 const seven=survey(7);
 assert.equal(seven.summary.total,522);
 assert.equal(seven.summary.full,76);
 assert.equal(seven.worlds.filter(w=>w.readings.types>1).length,7);
 assert.equal(seven.worlds.filter(w=>w.readings.types===3).length,1);
 assert.equal(survey(7,false).summary.total,1044)
});

test('self-contained readings use no ambient witnesses and can be incompatible',()=>{
 const w=inspect([84,44,27,22,13,2,1]),r=w.readings;
 const valid=[];
 for(let mask=0;mask<128;mask++){
  const slots=[0,1,2,3,4,5,6].filter(i=>mask>>i&1);
  const rows=slots.map(i=>slots.reduce((v,j,k)=>v|((w.rows[i]>>j&1)<<k),0));
  if(new Set(identify(rows,true).roles).size===rows.length)valid.push(mask)
 }
 assert.deepEqual(r.valid.map(x=>x.mask).sort((a,b)=>a-b),valid);
 assert.deepEqual(valid,[0,1,2,4,8,16,32,63,64,95,111,119]);
 assert.deepEqual(r.maximal.map(x=>x.mask).sort((a,b)=>a-b),[63,95,111,119]);
 assert.equal(r.types,2);
 assert.equal(r.shared,7);
 for(const a of r.maximal)for(const b of r.maximal){
  if(a.type!==b.type)assert.ok(!valid.includes(a.mask|b.mask))
 }
 assert.deepEqual(inspect([]).readings.valid.map(x=>x.mask),[0]);
 assert.equal(inspect([0,0,0]).readings.maximal.length,0);
 assert.equal(inspect([44,20,11,5,2,1]).readings.shared,63)
});

test('each edit reports the exact changed pairs and stable keeps their full intersection',()=>{
 for(const w of worlds){
  assert.deepEqual(w.edits.map(e=>[e.i,e.j]),pairs);
  const before=identify(w.rows,true).roles;
  const after=w.edits.map(e=>{
   const changed=w.rows.slice();
   changed[e.i]^=1<<e.j;
   changed[e.j]^=1<<e.i;
   assert.deepEqual(flip(changed,e.i,e.j),w.rows);
   const alt=identify(changed,true);
   assert.equal(e.key,alt.key);
   assert.deepEqual(e.roles,alt.roles);
   return alt.roles
  });
  for(const [k,[i,j]] of pairs.entries()){
   const distinct=before[i]!==before[j],survives=after.map(r=>r[i]!==r[j]);
   assert.equal(!!(w.diff&(1<<k)),distinct);
   assert.equal(!!(w.stable&(1<<k)),distinct && survives.every(Boolean));
   w.edits.forEach((e,t)=>{
    assert.equal(!!(e.gain&(1<<k)),!distinct && survives[t]);
    assert.equal(!!(e.loss&(1<<k)),distinct && !survives[t])
   })
  }
 }
});

test('hiding either leaf of a two-edge star removes the unique centre, with no reverse dependency',()=>{
 const w=inspect([6,1,1,0,0,0]);
 assert.deepEqual(omit(w.rows,1),[2,1,0,0,0]);
 assert.equal(w.unique,1);
 assert.equal(w.hidden[1][1],null);
 assert.equal(w.hidden[1][0],w.hidden[1][2]);
 assert.equal(w.depends[1][0],true);
 assert.equal(w.depends[2][0],true);
 assert.equal(w.depends[0][1],false);
 assert.equal(w.oneWay,2);
 assert.equal(w.mutual,0)
});

test('a shortest subset of witness-distance counts recovers the complete histogram partition',()=>{
 for(const w of worlds){
  const hist=w.rows.map((_,i)=>{
   const bins=[0,0,0,0,0];
   for(let j=0;j<6;j++){
    let d=0;
    w.rows.forEach((row,k)=>{
     if(k!==i && k!==j && ((row>>i)&1)!==((row>>j)&1))d++
    });
    assert.equal(w.dist[i][j],d);
    if(i!==j)bins[d]++
   }
   return bins
  });
  const full=hist.map(r=>r.join('.'));
  assert.equal(w.shadow,full.slice().sort().join('/'));
  assert.deepEqual(new Set(w.matches),new Set(worlds.filter(v=>v.shadow===w.shadow).map(v=>v.key)));
  assert.deepEqual(w.codes,hist.map(r=>w.fields.map(k=>r[k]).join('·')));
  for(const [i,j] of pairs)assert.equal(w.codes[i]===w.codes[j],full[i]===full[j]);
  for(let mask=0;mask<32;mask++){
   const take=(_,k)=>mask&(1<<k);
   if(hist[0].filter(take).length>=w.fields.length)continue;
   const fewer=new Set(hist.map(r=>r.filter(take).join('.')));
   assert.ok(fewer.size<new Set(full).size)
  }
 }
});

test('renaming and reversing the relation preserve readings and transport directional dependencies',()=>{
 const order=[3,0,5,4,1,2];
 for(const w of worlds){
  const renamed=order.map(i=>order.reduce((x,j,k)=>x|(((w.rows[i]>>j)&1)<<k),0));
  const reversed=w.rows.map((row,i)=>63^row^(1<<i));
  for(const [rows,p] of [[renamed,order],[reversed,[0,1,2,3,4,5]]]){
   const v=inspect(rows);
   for(const k of ['key','types','unique','oneWay','mutual','shadow','fields'])assert.deepEqual(v[k],w[k]);
   assert.deepEqual(v.codes,p.map(i=>w.codes[i]));
   for(const k of ['dist','depends'])assert.deepEqual(v[k],p.map(i=>p.map(j=>w[k][i][j])))
  }
 }
});

test('every strict refinement reverses to a strict coarsening of the same chain length',()=>{
 const byKey=new Map(worlds.map(w=>[w.key,w]));
 for(const w of worlds)for(const e of w.edits){
  const back=byKey.get(e.key).edits;
  assert.ok(back.some(b=>b.key===w.key && !!b.gain===!!e.loss && !!b.loss===!!e.gain))
 }
 // Walk every path from both ends without using the survey's depth ordering.
 function length(w,up){
  const next=w.edits.filter(e=>up?e.gain&&!e.loss:e.loss&&!e.gain);
  return Math.max(0,...next.map(e=>1+length(byKey.get(e.key),up)))
 }
 for(const w of worlds)assert.equal(w.depth,length(w,false));
 assert.equal(Math.max(...worlds.map(w=>length(w,true))),summary.longest)
});
