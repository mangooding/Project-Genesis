'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../src/genesis-first');
const F = globalThis.GenesisFirst;

// Compare partitions without assuming any particular choice of class IDs.
function key(labels) {
  const ids = [...new Set(labels)];
  return labels.map(x=>ids.indexOf(x)).join('');
}
const frames = (rows,options={vacancy:true,count:false})=>F.observe(rows,options).frames.map(key);

test('starting with nothing requires the empty set, then a singleton, before merging',()=>{
  const build = changes=>F.build({empty:true,wrap:true,merge:true,rounds:4,...changes});
  assert.deepEqual(build({empty:false}).counts,[0,0,0,0,0]);
  assert.deepEqual(build({wrap:false}).counts,[0,1,1,1,1]);
  assert.deepEqual(build({merge:false}).counts,[0,1,2,3,4]);
  const {rows,counts} = build({});
  assert.deepEqual(counts,[0,1,2,4,16]);
  assert.deepEqual(rows.map(row=>row.reduce((mask,i)=>mask | (1<<i),0)).sort((a,b)=>a-b),
    Array.from({length:16},(_,i)=>i));
  assert.ok(rows.every((row,i)=>new Set(row).size===row.length && row.every(j=>j>=0 && j<i)));
});

test('a vacancy propagates one step per frame and survives relabeling',()=>{
  const chain = [[],[0],[1],[2]];
  assert.deepEqual(frames(chain),['0000','0111','0122','0123']);
  assert.deepEqual(frames(chain,{vacancy:false,count:false}),['0000']);
  const order = [2,0,3,1];
  const renamed = order.map(i=>chain[i].map(j=>order.indexOf(j)));
  assert.deepEqual(frames(renamed),['0000','0100','0102','0123']);
});

test('cycles can support distinctions that observation cannot derive without counting',()=>{
  const rows = [[0],[1],[0,1],[2]];
  assert.deepEqual(F.fixed(rows).map(key).sort(),['0000','0123']);
  assert.deepEqual(frames(rows),['0000']);
  assert.deepEqual(frames(rows,{vacancy:true,count:true}),['0000','0010','0012']);
  assert.deepEqual(F.fixed([[0],[1],[0],[2,1]]).map(key).sort(),['0000','0102']);
});

// Up to three vertices there are only five possible partitions. Check each
// directly by matching children in both directions, without refinement.
const candidates = [[''],['0'],['00','01'],['000','001','010','011','012']];
function consistent(rows,p) {
  const covers = (a,b)=>a.every(i=>b.some(j=>p[i]===p[j]));
  return rows.every((a,i)=>rows.every((b,j)=>
    (p[i]===p[j]) === (covers(a,b) && covers(b,a))));
}

function checkCensus(n,expected) {
  const actual = F.census(n);
  for (const field of Object.keys(expected)) assert.equal(actual[field],expected[field],`n=${n} ${field}`);
}

test('small censuses agree with direct child matching and degree comparisons',()=>{
  for (let n=0;n<=3;n++) {
    const vertices = Array.from({length:n},(_,i)=>i);
    const total = 2**(n*n), serial = (2**n-1)**n;
    let serialOptional = 0, serialCounted = 0;
    for (let m=0;m<total;m++) {
      const rows = vertices.map(i=>vertices.filter(j=>m & (1<<(i*n+j))));
      const fixed = candidates[n].filter(p=>consistent(rows,p));
      assert.deepEqual(F.fixed(rows).map(key).sort(),fixed,JSON.stringify(rows));
      if (rows.some(row=>!row.length)) continue;
      if (fixed.some(p=>p.includes('1'))) serialOptional++;
      if (new Set(rows.map(row=>row.length)).size>1) serialCounted++;
    }
    // A first split needs both an empty and a nonempty row.
    checkCensus(n,{total,serial,forced:total-serial-Number(n>0),serialForced:0,serialOptional,serialCounted});
  }
});

test('the four-vertex census covers all 65,536 labeled tables with self-loops allowed',()=>{
  checkCensus(4,{total:65536,serial:50625,forced:14910,serialForced:0,serialOptional:48078,serialCounted:48816});
});

test('only empty construction, wrapping and the missing reply are needed within the four switches',()=>{
  const cases=F.audit();
  assert.equal(cases.length,16);
  assert.deepEqual(cases.filter(c=>c.minimal).map(c=>c.mask),[11]);
  assert.deepEqual(cases.filter(c=>c.classes>1).map(c=>[c.mask,c.classes]),[[11,4],[15,16]]);
  assert.deepEqual(F.build().rows,[]);
  assert.deepEqual(F.build({rounds:0,empty:true}).counts,[0]);
  assert.throws(()=>F.build({rounds:5}),RangeError);
  for(const c of cases){
    const {rows}=F.build(c.settings);
    if(!c.settings.vacancy)assert.equal(F.observe(rows,c.settings).frames.length,1);
    assert.equal(c.classes,c.settings.vacancy?rows.length:Math.min(1,rows.length));
  }
});

test('all finite distinctions trace every reply back to an empty response',()=>{
  const {rows}=F.build({empty:true,wrap:true,merge:true});
  const {frames:f}=F.observe(rows);
  assert.deepEqual(f.map(p=>new Set(p).size),[1,2,4,16]);
  function check(i,j,t){
    const {from,to,move,depth,answers}=t;
    assert.deepEqual(new Set([from,to]),new Set([i,j]));
    assert.equal(depth,f.findIndex(p=>p[i]!==p[j]));
    assert.ok(rows[from].includes(move));
    assert.equal(answers.length,rows[to].length);
    assert.equal(depth===1,answers.length===0);
    answers.forEach((answer,k)=>{
      assert.ok(answer.depth<depth);
      check(move,rows[to][k],answer);
    });
  }
  for(const i of rows.keys())for(const j of rows.keys()){
    const t=F.proof(rows,i,j);
    if(i===j)assert.equal(t,null);
    else check(i,j,t);
  }
  assert.equal(F.proof([[0],[1]],0,1),null);
  assert.equal(F.fixed([[0],[1],[2],[3]]).length,15);
});
