'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-reality');
const {catalog,identify}=globalThis.GenesisReality;

function permutations(points){
 if(!points.length)return [[]];
 return points.flatMap(i=>permutations(points.filter(j=>j!==i)).map(rest=>[i,...rest]))
}

// Read the upper triangle in a chosen order. Every labeled graph has one such bit string.
function triangle(rows,order){
 let bits=0;
 for(let i=0;i<order.length;i++)for(let j=i+1;j<order.length;j++){
  bits=(bits<<1)|((rows[order[i]]>>order[j])&1)
 }
 return bits
}

function checkRoles(roles,orbits){
 assert.equal(roles.length,orbits.length);
 for(let i=0;i<roles.length;i++)for(let j=0;j<i;j++){
  assert.equal(roles[i]===roles[j],orbits[i]===orbits[j],`positions ${i} and ${j}`)
 }
}

test('zero positions give one empty world and no roles',()=>{
 assert.deepEqual(catalog(0),[[]]);
 assert.deepEqual(identify([]).roles,[]);
 assert.deepEqual(catalog(0,true),[[]]);
 assert.deepEqual(identify([],true).roles,[])
});

for(const dual of [false,true]){
 const counts=dual?[1,1,1,2,6,18,78]:[1,1,2,4,11,34,156];
 test(`worlds partition every labeled graph through size six and have exact roles (dual=${dual})`,()=>{
  for(let n=0;n<=6;n++){
   const worlds=catalog(n,dual),points=Array.from({length:n},(_,i)=>i);
   const orders=permutations(points),all=(1<<(n*(n-1)/2))-1;
   const owner=new Map(),keys=new Set();
   assert.equal(worlds.length,counts[n],`size ${n}`);
   let rigid=0;
   for(const rows of worlds){
    assert.equal(rows.length,n);
    for(let i=0;i<n;i++){
     assert.ok(Number.isInteger(rows[i]) && rows[i]>=0 && rows[i]<(1<<n));
     assert.equal(rows[i]&(1<<i),0);
     for(let j=0;j<i;j++)assert.equal((rows[i]>>j)&1,(rows[j]>>i)&1)
    }
    const {key,roles}=identify(rows,dual);
    assert.ok(!keys.has(key),'distinct worlds must have distinct keys');
    keys.add(key);
    const original=triangle(rows,points),images=new Set(),orbits=points.map(()=>0);
    for(const order of orders){
     const bits=triangle(rows,order);
     images.add(bits);
     if(dual)images.add(bits^all);
     if(bits===original || (dual && (bits^all)===original)){
      for(let i=0;i<n;i++)orbits[i]|=1<<order[i]
     }
    }
    for(const bits of images){
     assert.ok(!owner.has(bits),'two representatives describe the same world');
     owner.set(bits,key)
    }
    checkRoles(roles,orbits);
    if(new Set(roles).size===n)rigid++;
    const order=orders[Math.floor(orders.length/2)];
    const renamed=order.map(i=>order.reduce((row,j,k)=>row|(((rows[i]>>j)&1)<<k),0));
    const other=identify(renamed,dual);
    assert.equal(other.key,key);
    checkRoles(other.roles,order.map(i=>orbits[i]))
   }
   assert.equal(owner.size,all+1,`all labeled graphs of size ${n} must appear`);
   for(const rows of worlds){
    const flipped=rows.map((row,i)=>row^((1<<n)-1)^(1<<i));
    assert.equal(identify(flipped,dual).key,owner.get(triangle(flipped,points)))
   }
   if(!dual && n>1)assert.equal(rigid,n===6?8:0,`fully distinguishable worlds of size ${n}`)
  }
 })
}

test('a four-point path permits an endpoint to exchange with an interior point only under reversal of the relation',()=>{
 const path=[2,5,10,4];
 checkRoles(identify(path).roles,[0,1,1,0]);
 checkRoles(identify(path,true).roles,[0,0,0,0])
});
