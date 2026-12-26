'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-shared');
const S=globalThis.GenesisShared;
const values=[0,1,2,3];
const fits=(a,b,flip)=>((a&1)^flip)===(b>>1);

// Keep a reading only if it has a witness on each side in the previous round.
function prune(masks,flips){
 const n=masks.length;
 let rows=masks.map(m=>values.filter(v=>m&(1<<v)));
 while(true){
  const next=rows.map((row,i)=>{
   const p=(i+n-1)%n;
   return row.filter(v=>rows[p].some(u=>fits(u,v,flips[p])) &&
    rows[(i+1)%n].some(w=>fits(v,w,flips[i])));
  });
  if(next.every((row,i)=>row.length===rows[i].length))
   return next.map(row=>row.reduce((m,v)=>m|(1<<v),0));
  rows=next;
 }
}

// Enumerate complete tuples, including those that violate more than one seam.
function check(net,masks,flips=masks.map(()=>0)){
 const n=masks.length, bins=()=>Array(n+1).fill(0);
 const hist=bins(), incoming=masks.map(bins), by=masks.map(()=>values.map(bins));
 const local=prune(masks,flips), tuple=[];
 function visit(i){
  if(i<n){
   for(const v of values)if(masks[i]&(1<<v)){
    tuple[i]=v;
    visit(i+1);
   }
   return;
  }
  const broken=tuple.map((v,j)=>!fits(v,tuple[(j+1)%n],flips[j]));
  const d=broken.filter(Boolean).length;
  hist[d]++;
  for(let j=0;j<n;j++){
   by[j][tuple[j]][d]++;
   if(broken[j])incoming[(j+1)%n][d]++;
  }
 }
 visit(0);
 const answers=masks.map((_,i)=>net.ask(i));
 answers.forEach((a,i)=>{
  const supported=values.reduce((m,v)=>by[i][v][0]?m|(1<<v):m,0);
  assert.deepEqual([...a.hist],hist);
  assert.deepEqual(Array.from(a.by,row=>[...row]),by[i]);
  assert.deepEqual([...a.incoming],incoming[i]);
  assert.equal(a.min,hist.findIndex(x=>x>0));
  assert.equal(a.supported,supported);
  assert.equal(a.local,local[i]);
 });
 hist.forEach((count,d)=>assert.equal(answers.reduce((s,a)=>s+a.incoming[d],0),d*count));
 return answers;
}

test('an odd reversal survives both local checks and shares the minimum conflict equally',()=>{
 const masks=[9,9,9], net=S.ring(masks.slice());
 assert.equal(check(net,masks)[0].hist[0],2);
 net.flip(2);
 for(const a of check(net,masks,[0,0,1])){
  assert.deepEqual([...a.hist],[0,6,0,2]);
  assert.equal(a.incoming[1],2);
  assert.equal(a.local,9);
  assert.equal(a.supported,0);
 }
 net.edit(0,6);
 assert.equal(check(net,[6,9,9],[0,0,1])[0].hist[0],2);
});

test('an edit can force a unique world or propagate a contradiction around the ring',()=>{
 const masks=[1,9,9,9,9,9,9,9], net=S.ring(masks.slice());
 for(const a of check(net,masks)){
  assert.equal(a.hist[0],1);
  assert.equal(a.local,1);
 }
 net.edit(4,8);
 masks[4]=8;
 for(const a of check(net,masks)){
  assert.equal(a.min,2);
  assert.equal(a.local,0);
 }
});

test('asymmetric translations and unrestricted tables agree with full enumeration',()=>{
 for(const [masks,flips] of [
  [[3,14,5,11],[1,0,1,1]],
  [[7,9,13,6,10,12],[1,1,0,1,0,0]],
  [[2,8,4,1,2,8,4],[1,0,0,1,0,0,1]],
  [Array(8).fill(15),[1,0,0,0,1,1,0,1]]
 ])check(S.ring(masks,flips),masks,flips);
});

test('renaming an endpoint complements its two bits and both translations, preserving costs',()=>{
 const masks=[7,13,14,11,9], flips=[1,0,1,1,0];
 const net=S.ring(masks.slice(),flips.slice());
 const initial=check(net,masks,flips).map(a=>[...a.incoming]);
 for(const i of [0,4,0,4]){
  net.rename(i);
  masks[i]=values.reduce((m,v)=>m|(((masks[i]>>v)&1)<<(3-v)),0);
  flips[i]^=1;
  flips[(i+4)%5]^=1;
  const after=check(net,masks,flips);
  assert.deepEqual(after.map(a=>[...a.incoming]),initial);
 }
});

test('the other four can force a reading while two worlds remain, even if the missing witness would disagree',()=>{
 const net=S.ring([9,9,3,5,9]);
 for(const mask of [9,15,1,6,8]){
  net.edit(0,mask);
  assert.deepEqual(net.blind(0),[2,0,0,0]);
  assert.equal(net.ask(0).hist[0],mask&1?2:0);
 }
 net.rename(0);
 assert.deepEqual(net.blind(0),[0,0,0,2]);
 net.flip(0);
 assert.deepEqual(net.blind(0),[0,0,2,0]);
});

test('blind prediction respects the local bit order and omits the entire selected table',()=>{
 const masks=[9,7,11,14,3,6],flips=[1,0,0,1,1,0];
 const net=S.ring(masks,flips);
 for(let i=0;i<masks.length;i++){
  const unobserved=masks.slice();
  unobserved[i]=15;
  const expected=check(S.ring(unobserved,flips),unobserved,flips)[i].by.map(row=>row[0]);
  assert.deepEqual(net.blind(i),expected);
 }
});

test('survey counts every ordered table sequence once, including hidden contradictions',()=>{
 for(const n of [3,4]){
  // For zero cost each seam has a single shared bit. Try all 2^n assignments.
  const worlds=Array.from({length:2**n},(_,s)=>Array.from({length:n},(_,i)=>{
   const left=(s>>i)&1, right=(s>>((i+1)%n))&1;
   return 1<<(2*left+right);
  }));
  const counts={total:15**n,zero:0,one:0,many:0,hidden:0}, flips=Array(n).fill(0);
  for(let k=0;k<counts.total;k++){
   const masks=flips.map((_,i)=>1+Math.floor(k/15**i)%15);
   const solutions=worlds.filter(w=>masks.every((m,i)=>m&w[i])).length;
   counts[solutions===0?'zero':solutions===1?'one':'many']++;
   if(!solutions&&prune(masks,flips).every(Boolean))counts.hidden++;
  }
  if(n===3)assert.deepEqual(counts,{total:3375,zero:978,one:1296,many:1101,hidden:4});
  const actual=S.survey(n);
  for(const key of Object.keys(counts))assert.equal(actual[key],counts[key],`n=${n} ${key}`);
 }
});
