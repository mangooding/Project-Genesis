'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/genesis-reflex');
const S=globalThis.GenesisReflex;

const sites=[0,1,2,3,4,5],states=Array.from({length:64},(_,s)=>s);
const neighbours=sites.map(i=>sites.filter(j=>i!==j&&i+j!==5));
const bit=(s,i)=>s>>i&1;
function next(rule,s){
 return sites.reduce((out,i)=>{
  const m=neighbours[i].reduce((sum,j)=>sum+bit(s,j),0);
  return out+(bit(rule,5*bit(s,i)+m)<<i)
 },0)
}

// Every choice of (a,b,h) is a relabelling of (0,1,3) preserving opposite pairs.
const permutations=[];
for(const a of sites)for(const b of neighbours[a])for(const h of neighbours[b]){
 if(h!==a&&h!==5-a)permutations.push([a,b,5-h,h,5-b,5-a])
}
const rename=(s,p)=>sites.reduce((out,i)=>out+(bit(s,i)<<p[i]),0);

// Use the four corners in order (s, s^a, z, z^a) with c at site 5.
function expectedLevel(table,s){
 const x=[s,s^1,s^8,s^9].map(t=>table[t]);
 const response=t=>bit(table[t]^table[t^1],1);
 if(!response(s))return 0;
 const y=x.map(t=>table[t]),code=y.map(t=>bit(t,5)).join('');
 if(response(s^8)||((x[0]^x[2])&34)||!['1100','0011'].includes(code))return 1;
 const cut=table[x[0]^2];
 if(!bit(s^x[0],1)||!bit(x[0]^y[0],5)||!bit(cut^y[0],5))return 2;
 const r=response(y[0]);
 if(response(y[0]^32)===r)return 3;
 return response(cut)!==r&&response(cut^32)===r?5:4
}

test('a cut must change the response and restoring c alone must recover it',()=>{
 for(const [rule,s,expected,level] of [
  [218,55,[0,1,1,0],5],
  [250,55,[1,0,1,0],4], // The cut leaves the response intact.
  [554,46,[0,1,1,1],4]  // Restoring c fails to recover the response.
 ]){
  const X=t=>S.step(rule,t),R=t=>bit(X(t)^X(t^1),1);
  const y=X(X(s)),cut=X(X(s)^2);
  assert.deepEqual([y,y^32,cut,cut^32].map(R),expected);
  assert.equal(S.audit(rule,s,0,1,3).level,level)
 }
});

test('orbits exclude the first repeat and retain any transient prefix',()=>{
 for(const [rule,s,path,start,period] of [
  [218,55,[55,8,51,63,0],4,1],
  [250,55,[55,8,59,4],0,4],
  [333,55,[55,51,0,63],2,2],
  [0,0,[0],0,1]
 ]){
  const orbit=S.orbit(rule,s);
  assert.deepEqual(orbit.states,path);
  assert.equal(orbit.start,start);
  assert.equal(orbit.period,period);
  assert.equal(S.step(rule,path.at(-1)),path[start])
 }
});

test('renaming opposite pairs or exchanging light and dark preserves every level',()=>{
 assert.equal(permutations.length,48);
 for(const [rule,s,level] of [[0,0,0],[1,0,1],[12,33,2],[84,51,3],[250,55,4],[218,55,5],[618,46,5]]){
  // Complement the output and reverse the ten input classes (own bit, neighbour count).
  const dual=1023-parseInt(rule.toString(2).padStart(10,'0').split('').reverse().join(''),2);
  for(const p of permutations){
   const t=rename(s,p),x=rename(S.step(rule,s),p);
   assert.equal(S.step(rule,t),x);
   assert.equal(S.step(dual,t^63),x^63);
   for(const [r,u] of [[rule,t],[dual,t^63]]){
    assert.equal(S.audit(r,u,p[0],p[1],p[3]).level,level)
   }
  }
 }
});

test('all 65,536 transitions and canonical audits agree, counting each rule and seed once',()=>{
 const counts=Array(6).fill(0),complete=[];
 const images=states.map(s=>[...new Set(permutations.map(p=>rename(s,p)))]);
 for(let rule=0;rule<1024;rule++){
  const table=states.map(s=>next(rule,s)),best=new Uint8Array(64);
  for(const s of states){
   const level=expectedLevel(table,s);
   assert.equal(S.step(rule,s),table[s],`step(${rule}, ${s})`);
   assert.equal(S.audit(rule,s,0,1,3).level,level,`audit(${rule}, ${s})`);
   for(const t of images[s])best[t]=Math.max(best[t],level)
  }
  for(const level of best)for(let i=0;i<=level;i++)counts[i]++;
  if(best.includes(5))complete.push(rule)
 }
 assert.deepEqual(complete,[218,618,659,678]);
 assert.deepEqual(counts,[65536,60736,1056,156,84,36]);
 const survey=S.study();
 assert.deepEqual(Array.from(survey.counts),counts);
 assert.equal(survey.universal,0);
 const recurring=survey.hits.filter(h=>h.cycle);
 assert.equal(recurring.length,12);
 assert.ok(recurring.every(h=>h.level===4));
 assert.equal(survey.ever[5],60);
 assert.equal(survey.rules[5],4);
});

test('a verified local record can fail on another state of the same law',()=>{
 const profile=S.coverage(218,0,1);
 assert.equal(profile.direct.length,42);
 assert.ok(profile.inverse.includes(0));
 const event=S.audit(218,55,0,1,3);
 assert.ok(event.cells.every(t=>profile.direct.includes(t.s)));
 assert.deepEqual(event.trials.map(t=>t.r),[0,1,1,0]);
 const path=S.orbit(218,22);
 assert.deepEqual(path.states.map(s=>S.scan(218,s).best),[1,5,1,1,0,1]);
 assert.equal(S.coverage(0,0,1).universal,false)
});
