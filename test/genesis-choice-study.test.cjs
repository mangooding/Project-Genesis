'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-choice-study');
const {summarize,compare}=GenesisChoiceStudy;

const E=[5,1,0,0],S=[1,5,0,0],pair=[E,S];
function pick(id,t,options,winner,params={}){
 const decision={options,winner,first:winner,leaders:[winner],timeout:false,
  changes:0,blank:winner,chosen:winner,...params};
 return {id,t,decision,action:options[decision.chosen]}
}
test('race counts follow winners while preference follows executed allocations per individual',()=>{
 const log=[
  pick(1,1,[E,[4,2,0,0],[1,0,0,5]],0,{first:1,leaders:[1,-1,0,1,0],changes:3,blank:2}),
  pick(2,1,pair,1,{first:-1,leaders:[-1,1],timeout:true}),
  {id:1,t:2,action:S,decision:null},
  pick(1,3,pair,1,{chosen:0}),
  pick(2,3,pair,1,{first:0,leaders:[0,1],changes:1,chosen:0})
 ];
 // First pair has two east-leading options out of three and one out of
 // two. Its chance of a repeat is 1/3; the other pair gives 1/2.
 assert.deepEqual(summarize({log}),{
  n:4,hesitant:1,reversed:2,timeout:1,internal:1,
  preference:{n:2,repeat:1,expected:1/3+1/2,blank:1}
 })
});
test('ties in direction break adjacency instead of skipping ahead to the next unique peak',()=>{
 const tied=[[3,3,0,0],[0,3,3,0]];
 const log=[pick(1,1,pair,0),pick(1,2,tied,0),pick(1,3,pair,0)];
 assert.deepEqual(summarize({log}).preference,{n:0,repeat:0,expected:0,blank:0});
 assert.equal(summarize({log:[]}).n,0)
});

const root={id:1,parent:null};
const frame=(...agents)=>({agents});
function world(actions,death=Infinity){
 const frames=actions.map((_,t)=>t<death?frame(root):frame());
 const log=[];
 actions.forEach((action,t)=>{if(action)log.push({id:1,t,action})});
 return {log,frames}
}
test('response gap accumulates by direction until the death round and recovery takes two live rounds',()=>{
 const a=world([null,[4,0,0,0],null,[0,3,0,0],null,[2,0,0,0],E,S]);
 const b=world([null,[0,4,0,0],[2,0,0,0],[1,0,0,0],null,[0,2,0,0],null],5);
 a.log.push({id:3,t:3,action:E});
 const r=compare(a,b,a.log[0]);
 assert.equal(r.end,6);
 assert.deepEqual(r.steps.map(v=>[v.t,v.gap,v.both]),[
  [1,4,true],[2,3,true],[3,1,true],[4,1,true],[5,3,false],[6,null,false]
 ]);
 assert.equal(r.recovered,4);
 assert.deepEqual([r.base,r.alt],[1,0]);
 assert.equal(compare(a,b,a.log[0],2).recovered,null)
});
test('neither unilateral compensation, identical starts nor a dead second round proves recovery',()=>{
 const a=world([null,E,null,S,null]),b=world([null,S,E,null,null]);
 assert.equal(compare(a,b,a.log[0]).steps.at(-1).gap,0);
 assert.equal(compare(a,b,a.log[0]).recovered,null);
 assert.equal(compare(a,a,a.log[0]).recovered,null);
 const c=world([null,E,S,null]),d=world([null,S,E,null],3);
 assert.equal(compare(c,d,c.log[0]).recovered,null)
});
test('a second divergence resets the streak, with exact halving accepted and the first confirmation kept',()=>{
 const half=[3,3,0,0];
 const a=world([null,E,half,E,half,E,S]),b=world([null,S,E,half,E,E,S]);
 const r=compare(a,b,a.log[0]);
 assert.deepEqual(r.steps.map(v=>v.gap),[4,2,4,2,2,2]);
 assert.equal(r.recovered,5)
});
test('survivors count only new branches, independently tracing reused IDs through dead ancestors',()=>{
 const old={id:2,parent:1},newborn={id:3,parent:1},cousin={id:3,parent:2};
 const child={id:4,parent:3},grandchild={id:5,parent:4},other={id:6,parent:2};
 const a={log:[{id:1,t:1,action:E}],frames:[
  frame(root,old),frame(root,old,newborn),frame(old,newborn,child,other),frame(old,child,grandchild,other)
 ]};
 const b={log:[{id:1,t:1,action:S}],frames:[
  frame(root,old),frame(root,old,cousin),frame(root,old,cousin,child),frame(root,child,grandchild)
 ]};
 const first=compare(a,b,a.log[0],0);
 assert.deepEqual([first.end,first.base,first.alt],[1,2,1]);
 const last=compare(a,b,a.log[0]);
 assert.deepEqual([last.end,last.base,last.alt],[3,2,1]);
 assert.throws(()=>compare(a,b,a.log[0],-1),RangeError)
});
