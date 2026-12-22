'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/emergence-model.js');
const {width,height,defaults,seed,step,stats,neighbors}=EmergenceModel;

test('a probe sees exactly the firing sites within squared distance five, clipped at the edge',()=>{
  const cells=seed('empty').fill(1);
  assert.equal(neighbors(cells,2,2),20);
  assert.equal(neighbors(cells,0,0),7);
  assert.equal(neighbors(cells,width-1,height-1),7);
  cells.fill(0);
  cells[0]=cells[2*width+2]=cells[width-1]=cells[(height-1)*width]=1;
  cells[1]=2;
  assert.equal(neighbors(cells,0,0),0);
  cells[2*width+1]=1;
  assert.equal(neighbors(cells,0,0),1);
  assert.throws(()=>neighbors(cells,width,0),RangeError);
});

test('a beat reads only the previous state, with an inclusive threshold and a cooling interval',()=>{
  const cells=seed('empty'),i=10*width+10;
  cells[i-1]=cells[i-width]=cells[i+width]=1;
  const initial=cells.slice(),next=step(cells);
  assert.deepEqual(cells,initial);
  assert.equal(next[i],1);
  assert.equal(step(cells,{threshold:4})[i],0);
  assert.equal(step(cells,{connected:false})[i],0);
  for(let j=0;j<cells.length;j++){
    assert.equal(next[j],cells[j]===1?2:Number(neighbors(cells,j%width,Math.floor(j/width))>=defaults.threshold));
  }
  cells[i]=5;
  assert.equal(step(cells,{recovery:6})[i],6);
  assert.equal(step(cells,{recovery:5})[i],0);
  assert.equal(step(cells,{recovery:4})[i],0);
});

test('a finite straight pulse develops persistent opposite phase windings without external inputs',()=>{
  let cells=seed('pair');
  assert.deepEqual(stats(cells),{active:216,cooling:432,cores:[]});
  for(let t=1;t<=240;t++){
    cells=step(cells);
    const {active,cores}=stats(cells);
    assert.ok(active>0);
    if(t<5){
      assert.equal(cores.length,0);
    }else{
      assert.equal(cores.length,2);
      assert.ok(cores.some(({x,sign})=>x<width/2&&sign===1));
      assert.ok(cores.some(({x,sign})=>x>width/2&&sign===-1));
    }
  }
});

test('cutting all links stops transmission, lets the same pulse cool and leaves no spontaneous restart',()=>{
  let cells=seed('pair');
  for(let t=0;t<54;t++)cells=step(cells);
  assert.ok(stats(step(cells)).active>0);
  cells=step(cells,{connected:false});
  assert.equal(stats(cells).active,0);
  assert.ok(stats(cells).cooling>0);
  for(let t=1;t<defaults.recovery;t++)cells=step(cells,{connected:false});
  assert.deepEqual(cells,seed('empty'));
  assert.deepEqual(step(cells),cells);
});

test('a circular pulse fades at the edges, while repeated scatter trials agree',()=>{
  let cells=seed('dot');
  for(let t=0;t<80;t++)cells=step(cells);
  assert.deepEqual(cells,seed('empty'));
  const a=seed('scatter'),b=seed('scatter');
  assert.notEqual(a,b);
  assert.deepEqual(a,b);
  cells=a;
  for(let t=0;t<54;t++)cells=step(cells);
  assert.ok(stats(cells).cores.length>2);
  assert.throws(()=>seed('unknown'),RangeError);
  assert.throws(()=>step(cells,{threshold:0}),RangeError);
  assert.throws(()=>step(cells,{recovery:256}),RangeError);
});
