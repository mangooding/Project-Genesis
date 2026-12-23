'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['dao-model','genesis-model','genesis-metrics','genesis-trace','genesis-relay',
 'genesis-loop','genesis-selection','genesis-ecosystem','genesis-habitat-events'])require('../src/'+name);
const {scan}=GenesisHabitatEvents;
const check=(series,observations=[])=>scan({observations,frames:series.map((v,t)=>({
 t,counts:Array.isArray(v)?v:[v,0,0,0]
}))});

function transfer(t,prey,hunter,taken=3){
 return {t,
  a:{id:hunter,family:hunter%4,n:12,taken,actual:{mass:12,birth:true},cut:{birth:false}},
  b:{id:prey,family:prey%4,impact:taken,actual:{broken:true},cut:{live:true}}}
}

test('chains use the most recent earlier capture by the exact same individual',()=>{
 const events=[transfer(3,2,3,6),transfer(1,4,2),transfer(2,1,2,5),transfer(3,2,5)];
 const before=structuredClone(events);
 const {chains}=check([20,19,18,17],events);
 assert.equal(chains.length,1);
 const {from,to,a,b,c,first,second,distinct}=chains[0];
 assert.deepEqual([from,to,a.id,b.id,c.id,first,second,distinct],[2,3,1,2,3,5,6,true]);
 assert.deepEqual(events,before);
 assert.equal(check([20,19,18],events).chains.length,0);
 const related=check([20,19,18],[transfer(1,1,2),transfer(2,2,5)]).chains;
 assert.equal(related.length,1);assert.equal(related[0].distinct,false)
});

test('colour matches, simultaneous transfers, circular IDs and scavenging are not chains',()=>{
 const start=transfer(1,1,2);
 for(const end of [transfer(2,6,3),transfer(1,2,3),transfer(2,2,1),transfer(2,2,2)]){
  assert.equal(check([20,19,18],[start,end]).chains.length,0)
 }
 const scavenge=transfer(2,2,3);
 scavenge.b.cut.live=false;
 assert.equal(check([20,19,18],[start,scavenge]).chains.length,0)
});

test('one low period counts once, and recovery requires six consecutive observed rounds',()=>{
 const series=[20,8,9,6,15,16,16,15,16,16,16,16,16,16,8];
 const first={start:0,low:3,recovered:null,peak:20,bottom:6};
 assert.deepEqual(check(series.slice(0,13)).crashes,[first]);
 assert.deepEqual(check(series).crashes,[
  {...first,recovered:13},{start:13,low:14,recovered:null,peak:16,bottom:8}
 ]);
 assert.deepEqual(check([15,0]).crashes,[]);
 const edge=[16,...Array(11).fill(15),8];
 assert.equal(check(edge).crashes[0].low,12);
 assert.deepEqual(check([16,...Array(12).fill(15),8]).crashes,[])
});

test('population can recover despite permanent loss of lineages',()=>{
 const sample=check([[5,5,5,5],[6,0,4,0],...Array(6).fill([10,0,10,0])]);
 assert.deepEqual(sample.extinctions,[{start:0,end:1,lost:[1,3]}]);
 assert.equal(sample.crashes[0].recovered,7);
 assert.deepEqual(check([[8,8,0,0],[0,0,0,0]]).extinctions,[]);
 assert.deepEqual(check([[5,5,5,0],[5,5,0,0],[1,0,0,0]]).extinctions,
  [{start:0,end:2,lost:[1,2]}]);
 const gone=check([[4,4,4,4],[0,0,0,0]]);
 assert.deepEqual(gone.extinctions,[{start:0,end:1,lost:[0,1,2,3]}]);
 assert.equal(gone.crashes[0].recovered,null)
});

test('temporary absences, short histories and slow losses do not imply a mass extinction',()=>{
 const first=[4,4,4,4],second=[4,0,4,4],third=[4,0,0,4];
 assert.deepEqual(check([first,third,first]).extinctions,[]);
 assert.deepEqual(check([first,...Array(12).fill(second),third]).extinctions,[]);
 assert.deepEqual(check([first,...Array(11).fill(second),third]).extinctions,
  [{start:0,end:12,lost:[1,2]}]);
 assert.deepEqual(check([first]).extinctions,[]);
 assert.deepEqual(check([]),{chains:[],crashes:[],extinctions:[]})
});
