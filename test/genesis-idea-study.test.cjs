'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-relay',
 'genesis-loop','genesis-selection','genesis-ecosystem','genesis-idea-study'])require('../src/'+name);
const {survey}=GenesisIdeaStudy;
const EW=[3,4,2,0],NS=[4,3,0,2],tie=[2,1,2,3];

test('paired responses require concurrent outside sources from the same line across origins',()=>{
 const line={root:{id:5}};
 const byMark=new Map([[5,{m:{author:3},line}],[6,{m:{author:4},line}],[7,{m:{author:3},line:{root:{id:7}}}]]);
 const read=(id,source,winner,off,t=4,family=id)=>({
  r:{id,t,family,decision:{winner,options:[EW,NS,tie]}},a:{sources:[source,source],off}
 });
 const first=read(1,5,0,0);
 const compare=x=>GenesisIdeaStudy.pairs({byMark,effects:[first,x]});
 assert.equal(compare(read(2,6,0,1)).together.length,1);
 assert.equal(compare(read(2,6,1,0)).apart.length,1);
 for(const other of [read(2,7,1,0),read(2,6,1,0,3),read(2,6,1,0,4,1),read(4,6,1,0),read(2,6,1,2),
  {...read(2,6,1,0),a:{sources:[5,6],off:0}}])assert.equal(compare(other).shared.length,0)
});

function world(){
 const frames=[],log=[];
 function add(t,code,target,available=EW,family=0){
  const r={id:t,t,cell:0,family,available,live:false,decision:{idea:{code}}};
  log.push(r);
  if(target){
   const land=new Int32Array(192);
   // Cell zero wraps to 15 to the west and 176 to the north.
   [1,16,15,176].forEach((i,d)=>land[i]=target[d]);
   frames[t+1]={t:t+1,land}
  }
  return r
 }
 return {frames,log,add}
}

test('forecast pairs full received codes with a family and current-axis baseline at the original site',()=>{
 const w=world();
 for(let i=1;i<=4;i++)w.add(i,0,NS);
 for(let i=5;i<=10;i++)w.add(i,255,EW);
 for(let i=11;i<=18;i++)w.add(i,0,NS,EW,1);
 for(let i=19;i<=27;i++)w.add(i,0,NS,NS);
 const zero=w.add(61,0,EW),other=w.add(62,255,NS),last=w.add(119,0,NS);
 assert.deepEqual(survey(w),[
  {r:zero,code:0,guess:'NS',base:'EW',truth:'EW'},
  {r:other,code:255,guess:'EW',base:'EW',truth:'NS'},
  {r:last,code:0,guess:'NS',base:'EW',truth:'NS'}
 ])
});

test('no training across the split, no learning from test outcomes and no right-censored labels',()=>{
 const w=world();
 for(let i=1;i<=3;i++)w.add(i,8,NS);
 for(let i=56;i<=59;i++)w.add(i,9,EW);
 w.add(60,8,NS);
 for(let i=61;i<=70;i++)w.add(i,8,NS);
 for(let i=71;i<=81;i++)w.add(i,9,NS);
 w.add(82,9,null);
 w.add(120,9,EW);
 const rows=survey(w);
 assert.equal(rows.length,11);
 assert.ok(rows.every(x=>x.code===9&&x.base==='EW'&&x.guess==='EW'&&x.truth==='NS'))
});

test('both methods must have a unique majority and both axes must be observable',()=>{
 const w=world();
 for(let i=1;i<=4;i++){
  w.add(i,16,EW);w.add(i+4,17,NS);
  w.add(i+8,18,i<3?EW:NS,NS);w.add(i+12,19,NS,NS)
 }
 w.add(61,16,EW); // pooled tie
 w.add(62,18,EW,NS); // same-code tie
 w.add(63,19,NS,tie);w.add(64,19,tie,NS);
 w.add(65,19,EW,NS,2);w.add(66,21,NS,NS);
 w.add(67,19,NS,NS).decision=null;
 assert.deepEqual(survey(w),[])
});
