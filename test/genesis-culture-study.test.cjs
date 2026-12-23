'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-culture-study');
const {survey,glyph}=GenesisCultureStudy;
const neg=[-1,-1,-1,-1],alt=[-.3,.2,0,.8],blank=[0,0,0,0];
const EW=[3,4,2,0],NS=[4,3,0,2],tie=[2,1,2,3];
const mark=(id,t,ink,action=null,family=0,author=id)=>({id,t,ink,action,family,author,cell:0,parents:[]});
function train(offset,n,ink,action,family=0){
 return Array.from({length:n},(_,i)=>mark(offset+i,61-n+i,ink,action,family))
}
const decode=marks=>survey({marks,frames:[],log:[],ancestry:new Map()}).decoded;

test('all sixteen ink sign patterns follow east, south, west, north, with zero bits for nonpositive values',()=>{
 for(let i=0;i<16;i++){
  const code=i.toString(2).padStart(4,'0');
  const ink=Float64Array.from(code,c=>c==='1'?.1:-.7);
  assert.equal(glyph(ink),code)
 }
 assert.equal(glyph(alt),'0101')
});

test('the two frozen votes count distinct marks and accept nonblank all-negative ink',()=>{
 const history=[
  ...train(1,6,neg,NS),...train(11,7,alt,EW),...train(21,6,neg,EW,1),...train(31,7,alt,NS,1),
  ...train(41,8,blank,NS),...train(51,8,neg,tie),...train(61,8,neg,null)
 ];
 const a=mark(71,61,neg,NS),b=mark(72,61,neg,EW,1),c=mark(73,62,alt,NS);
 const held=[a,b,c,{...c},mark(74,63,blank,NS),mark(75,64,neg,tie),mark(76,65,neg)];
 const out=decode(history.concat(held));
 assert.deepEqual(out,[
  {m:a,code:'0000',guess:'NS',base:'EW',truth:'NS'},
  {m:b,code:'0000',guess:'EW',base:'NS',truth:'EW'},
  {m:c,code:'0101',guess:'EW',base:'EW',truth:'NS'}
 ]);
 assert.equal(out[0].m,a);
 const later=Array.from({length:12},(_,i)=>mark(80+i,66+i,neg,EW));
 assert.ok(decode(history.concat(later)).every(x=>x.guess==='NS'&&x.base==='EW'));
 assert.deepEqual(decode(history),[])
});

test('both the family and its observed glyph need enough training votes and a unique majority',()=>{
 const five=train(1,5,neg,NS);
 const marks=[
  ...five,{...five[0]},...train(11,7,alt,EW),
  ...train(21,3,neg,EW,1),...train(31,3,neg,NS,1),...train(41,7,alt,EW,1),
  ...train(51,6,neg,EW,2),...train(61,6,alt,NS,2)
 ];
 assert.deepEqual(decode(marks.concat([0,1,2,3].map(f=>mark(80+f,61,neg,EW,f)))),[])
});

const frame=(t,...ids)=>({t,agents:ids.map(id=>({id}))});
const read=(mark,dir,muted=0)=>({mark,dir,muted});
const east=[6,0,0,0],south=[0,6,0,0];
function compete(t,reads,available=east,unread=1){
 return {id:9,t,cell:0,available,action:east,decision:{options:[east,south],winner:0,unread,reads}}
}
test('strictly earlier death and ancestry are independent, including on-site, unrelated and unchanged reads',()=>{
 const ancestry=new Map([[9,{born:5,parent:5}],[5,{born:1,parent:1}],[1,{born:0,parent:null}]]);
 const frames=[frame(1,1,2,3,4,5),frame(2,1,2,3,5),frame(3,2,3,5),
  frame(4,2,3,5),frame(5,3,5,9),frame(6,3,5,9)];
 const marks=[1,2,3,4,5].map(a=>mark(a+10,1,neg,null,0,a));
 const r=compete(6,[read(11,-1,1),read(12,0),read(13,1,1),read(14,2),read(15,3)]);
 const {reads,legacy,benefit}=survey({ancestry,frames,marks,log:[r]});
 assert.deepEqual(reads.map(e=>[e.m.author,e.death,e.born,e.ancestor,e.changed]),[
  [1,3,5,true,true],[2,5,5,false,false],[3,null,5,false,true],[4,2,5,false,false],[5,null,5,true,false]
 ]);
 assert.equal(reads[0].dir,-1);assert.equal(reads[0].muted,1);
 assert.deepEqual(legacy,[reads[0],reads[3]]);
 assert.equal(legacy[0],reads[0]);
 assert.deepEqual(benefit,[{r,delta:6,oldDelta:0,period:0}])
});

test('material comparisons are signed and counted once per eligible competition at fixed period boundaries',()=>{
 const marks=[mark(1,1,alt),mark(2,1,neg),mark(3,1,blank),mark(4,1,alt,null,0,9),mark(5,99,alt)];
 const heard=[read(1,-1),read(2,2)];
 const log=[compete(40,heard,[4,1,0,0]),compete(41,heard,south),compete(80,heard,east,0),
  compete(81,heard,[7,7,0,0]),compete(120,heard,east),compete(121,heard,east)];
 const excluded=[{id:9,t:2,decision:null},compete(3,[read(3,0),read(4,1),read(5,2)]),compete(4,[])];
 const trial={marks,log:excluded.concat(log),frames:[],ancestry:new Map([[9,{born:1,parent:null}]])};
 const before=structuredClone(trial);
 const {benefit,reads}=survey(trial);
 assert.deepEqual(benefit.map(x=>[x.r.t,x.delta,x.period]),[
  [40,3,0],[41,-6,1],[80,0,1],[81,0,2],[120,6,2]
 ]);
 assert.equal(reads.length,12);
 assert.deepEqual(trial,before)
});
