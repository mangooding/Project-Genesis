'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../src/genesis-logic');
const F = globalThis.GenesisLogic;
const world = (digits,signals,names=1)=>({
  n:signals.length,table:Array.from(digits,Number),signals,names
});
const indirect = world('120000000',[0,3,2]);

test('a new name resolves a silent pair without changing the underlying operation',()=>{
  const w=F.world(5,8071);
  assert.deepEqual(w.signals,[0,0,2,3,1]);
  assert.equal(F.express(w).mask,3);
  assert.equal(F.compare(w,0,1),null);
  const named={...w,names:5};
  assert.equal(F.express(named).mask,23);
  assert.deepEqual(F.compare(named,0,1),[{t:2,left:false,x:0,y:4}]);
  const g=F.generate(w,2,4),{laws}=F.infer(w,g);
  assert.equal(laws.length,50);
  assert.equal(laws.filter(z=>!z.fail).length,28);
  const t=laws.find(z=>z.p===1&&z.q===3).fail;
  assert.deepEqual([t.x,t.y,t.outputs[1],t.outputs[3]],[0,3,4,0]);
  assert.deepEqual(F.generate({...w,signals:[0,0,0,0,0]},2,4),g);
  assert.equal(F.infer({...w,signals:[0,0,0,0,0]},g).laws.length,0)
});

test('a context can use derived constants, but cannot invent names',()=>{
  const w = world('100121222',[0,0,2]);
  const {mask,steps} = F.express(w);
  assert.equal(mask,7);
  assert.deepEqual(steps.map(s=>s.depth),[0,1,2]);
  for(const k of [1,2]){
    const {left,right} = steps[k];
    assert.equal(w.table[left*w.n+right],k);
  }
  // Neither side of the named 0 can separate 0 and 1 in one step.
  const path = F.compare(w,0,1);
  assert.equal(path.length,1);
  assert.equal(path[0].t,1);
  const unnamed = {...w,names:0};
  assert.equal(F.express(unnamed).mask,0);
  assert.equal(F.compare(unnamed,0,1),null);
  assert.deepEqual(F.compare(unnamed,0,2),[]);
  assert.equal(F.compare(w,2,2),null);
});

test('shortest distinguishing paths replay on either side of a noncommutative table',()=>{
  for(const left of [false,true]){
    // Only constant 0 advances the other argument, by at most one level.
    const table = Array.from({length:25},(_,k)=>{
      const i = Math.floor(k/5), j = k%5;
      const [t,x] = left?[i,j]:[j,i];
      return t===0?Math.min(4,x+1):x;
    });
    const w = {n:5,table,signals:[1,1,1,1,3],names:1};
    const path = F.compare(w,1,2);
    assert.equal(path.length,2);
    let a=1,b=2;
    for(const s of path){
      assert.equal(s.left,left);
      assert.equal(s.t,0);
      const apply = z=>table[left?s.t*5+z:z*5+s.t];
      a=apply(a); b=apply(b);
      assert.deepEqual([s.x,s.y],[a,b]);
    }
    assert.notEqual(w.signals[a],w.signals[b]);
    assert.equal(F.compare({...w,names:2},1,2),null);
    assert.equal(F.compare({...w,signals:[1,1,1,1,1]},1,2),null);
  }
});

function checkClosure(w,a,b){
  const {nodes,patterns,size} = F.generate(w,a,b);
  const depth = new Map(), expected = Array(16).fill(-1);
  const product = (u,v)=>u.values.map((x,k)=>w.table[x*w.n+v.values[k]]);
  const input = [[a,a,b,b],[a,b,a,b]];
  for(const [i,node] of nodes.entries()){
    const {values,left,right} = node;
    if(i<2){
      assert.equal(node.depth,0);
      assert.deepEqual(values,input[i]);
    }else{
      assert.ok(left>=0 && left<i && right>=0 && right<i);
      assert.deepEqual(values,product(nodes[left],nodes[right]));
      assert.equal(node.depth,1+Math.max(nodes[left].depth,nodes[right].depth));
    }
    assert.ok(!depth.has(values.join()));
    depth.set(values.join(),node.depth);
    if(values.every(x=>x===a || x===b)){
      expected[parseInt(values.map(x=>x===a?'0':'1').join(''),2)]=i;
    }
  }
  // Every result has a witness above. Closure under every product with this
  // depth bound rules out a missing or shorter term by structural induction.
  for(const u of nodes)for(const v of nodes){
    assert.ok(depth.get(product(u,v).join())<=1+Math.max(u.depth,v.depth));
  }
  assert.deepEqual(patterns,expected);
  assert.equal(size,expected.filter(id=>id>=0).length);
  assert.equal(F.generate(w,a,b,true),size);
  return size;
}

test('all four-trial vectors have minimal witnesses, including excursions outside the pair',()=>{
  for(let k=0;k<16;k++)checkClosure(world(k.toString(2).padStart(4,'0'),[0,0]),0,1);
  const partial = world('212100000',[0,1,2]);
  assert.equal(checkClosure(partial,0,1),8);
  assert.equal(checkClosure(partial,2,0),4);
  assert.equal(F.closed(indirect,0,1),false);
  assert.equal(checkClosure(indirect,0,1),16);
  assert.equal(checkClosure(indirect,2,1),16);
  assert.throws(()=>F.generate(indirect,1,1),RangeError);
});

test('survey counts each labeled table once by its best pair',()=>{
  // Independently enumerated by adjoining both ordered products of each
  // new vector with all earlier ones, without tracking expression depths.
  for(const [n,total,full,indirectCount,bins] of [
    [2,16,2,0,{2:2,3:4,4:4,6:4,16:2}],
    [3,19683,9270,7812,{2:63,3:1463,4:1768,6:4530,8:2589,16:9270}]
  ]){
    const s = F.survey(n);
    assert.deepEqual([s.total,s.full,s.indirect],[total,full,indirectCount]);
    assert.deepEqual(s.hist,Array.from({length:17},(_,i)=>bins[i]||0));
  }
});

test('inference needs a local positive premise and replays the chosen terms on outside inputs',()=>{
  const w = indirect, g = F.generate(w,0,1);
  const {laws,trials} = F.infer(w,g);
  assert.equal(F.infer({...w,signals:[0,2,3]},g).laws.length,0);
  assert.equal(trials.length,9);
  assert.equal(new Set(trials.map(t=>t.x*3+t.y)).size,9);
  for(const {x,y,local,outputs} of trials){
    const evaluate = i=>{
      if(i<2)return i===0?x:y;
      const {left,right} = g.nodes[i];
      return w.table[3*evaluate(left)+evaluate(right)];
    };
    assert.equal(local,x<2 && y<2);
    assert.deepEqual(outputs,g.patterns.map(evaluate));
  }
  // Only state 1 carries positive evidence here, together with a negative.
  // The local implications are exactly the strict nonempty bit inclusions.
  const pairs = [];
  for(let p=1;p<16;p++)for(let q=1;q<16;q++)if(p!==q && (p&q)===p)pairs.push(p*16+q);
  assert.deepEqual(laws.map(l=>l.p*16+l.q).sort((a,b)=>a-b),pairs);
  assert.ok(laws.some(l=>l.fail));
  for(const {p,q,here,there,fail} of laws){
    const premise = trials.filter(t=>t.outputs[p]===1);
    assert.equal(here,premise.filter(t=>t.local).length);
    assert.equal(there,premise.length);
    const failures = premise.filter(t=>t.outputs[q]!==1);
    assert.ok(failures.every(t=>!t.local));
    if(failures.length)assert.ok(failures.some(t=>t.x===fail.x && t.y===fail.y));
    else assert.equal(fail,null);
  }
});
