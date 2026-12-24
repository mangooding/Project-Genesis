'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-causal-study');
const {compare,cycles}=GenesisCausalStudy;
const agent=(id,cell,parent=null)=>({id,cell,parent,family:0});
const world=(rows,events=[])=>({
 frames:rows.map((agents,t)=>({agents,t,land:Int32Array.of(2,5)})),events
});
const a=agent(1,4),b=agent(2,8),p=agent(3,9,a.id),c=agent(4,10,p.id);
const launch={id:c.id,born:2,t:3,seed:37,origin:Array(8).fill(.1),law:Array(16).fill(.2)};
const actual=world([[a,b],[p,b],[p,c],[c]],[launch]);

test('local ID changes, agent order and cloned buffers leave the same birth history',()=>{
 const x=agent(2,4),y=agent(1,8),u=agent(8,9,x.id),v=agent(9,10,u.id);
 const cut=world([[y,x],[y,u],[v,u],[v]],[{...structuredClone(launch),id:v.id}]);
 assert.deepEqual(compare(actual,cut,launch),{
  field:null,life:null,loss:0,gain:0,
  creator:{born:2,absent:false,strict:false,lawLost:false,alternate:v.id}
 })
});

test('matching numeric IDs, sites and times do not repair a different ancestral path',()=>{
 const other=agent(p.id,p.cell,b.id);
 const cut=world([[a,b],[other,b],[other,c],[c]]);
 const diff=compare(actual,cut,launch);
 assert.deepEqual(diff,{field:null,life:1,loss:2,gain:2,
  creator:{born:2,absent:true,strict:false,lawLost:true,alternate:null}})
});

test('an absent birth can be strict when its parent was present just before that round',()=>{
 const cut=world([[a,b],[p,b],[],[]]);
 cut.frames[1].land[1]--;
 assert.deepEqual(compare(actual,cut,launch),{field:1,life:2,loss:1,gain:0,
  creator:{born:2,absent:true,strict:true,lawLost:true,alternate:null}});
 const survivor=world([[a,b],[p,b],[p,c],[p,c]]);
 assert.deepEqual(compare(actual,survivor),{field:null,life:3,loss:0,gain:0,creator:null})
});

test('a delayed sibling, an already dead parent or an identical launch defeats strict attribution',()=>{
 const late=world([[a,b],[p,b],[p],[p,c]]);
 const diff=compare(actual,late,launch);
 assert.equal(diff.loss,1);
 assert.equal(diff.gain,1);
 assert.ok(diff.creator.absent&&!diff.creator.strict);
 const later=world([[a,b],[p,b],[p],[c],[c]]);
 const dead=world([[a,b],[p,b],[],[],[]]);
 const event={...launch,t:4,born:3};
 later.events.push(event);
 assert.equal(compare(later,dead,event).creator.strict,false);
 const echo={...structuredClone(launch),id:b.id,t:2,born:0};
 const cut=world([[a,b],[p,b],[b],[b]],[echo]);
 assert.deepEqual(compare(actual,cut,launch).creator,
  {born:2,absent:true,strict:false,lawLost:false,alternate:null});
 echo.law[15]+=.01;
 assert.equal(compare(actual,cut,launch).creator.strict,true)
});

test('only cycles with a complete return path count, including explicit self-loops',()=>{
 const edges=[[0,1],[1,0],[1,2],[2,4],[4,3],[3,2],[3,5],[5,6],[6,6],[6,6]]
  .map(([from,to])=>({from,to}));
 assert.deepEqual(cycles(8,edges),[[0,1],[2,3,4],[6]]);
 assert.deepEqual(cycles(8,edges.filter(e=>e.from<3)),[[0,1]]);
 assert.deepEqual(cycles(0,[]),[]);
 assert.throws(()=>cycles(2,[{from:0,to:2}]),RangeError)
});
