'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/paradox-observers.js');
const observe=globalThis.paradoxObservers;
function world(events=[]){
 const series=()=>Array(64).fill(10);
 return {a:series(),b:series(),baseA:series(),baseB:series(),events}
}
test('observers respect the playhead while using scheduled future events',()=>{
 const z=world([{kind:'pulse',side:'A',t:12}]);
 z.b[4]=7;
 for(const x of [z.a,z.b,z.baseA,z.baseB]){
  Object.defineProperty(x,5,{get(){throw Error('future reading')}})
 }
 const before=observe(z,3.9),after=observe(z,4.9);
 assert.equal(before[0][1],'符合对照');
 assert.equal(before[1][1],'暂无反例');
 assert.equal(after[0][1],'B 偏暗');
 assert.equal(after[1][1],'提前 8 拍');
 assert.equal(after[2][1],'28.6%');
 assert.equal(after[3][1],'等待脉冲')
});
test('cross-side changes subtract baseline and exclude mixed interventions',()=>{
 const z=world([1,2,3].map(t=>({t,kind:'pulse',side:t===2?'B':'A'})));
 z.events.push({t:3,kind:'look',side:'B'});
 z.a[1]=z.baseA[1]=52;z.b[1]=17;z.b[2]=z.baseB[2]=52;
 const rows=observe(z,63);
 assert.equal(rows[3][1],'1 / 2');
 assert.equal(rows[4][1],'证据不足');
 assert.equal(rows.length,5);
 assert.ok(rows.every(([label,result,detail])=>label.length<=5&&result.length<=8&&detail))
});
test('observation evidence distinguishes no data, support, counterexample and conflict',()=>{
 const z=world([0,1,2].map(t=>({t,side:'A',kind:'look'})));
 const status=t=>observe(z,t)[4][1];
 assert.equal(status(0),'证据不足');
 assert.equal(status(1),'有反例');
 z.b[1]=z.b[2]=28;
 assert.equal(status(1),'有支持');
 assert.equal(status(2),'证据冲突')
});
