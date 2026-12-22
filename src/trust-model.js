(function(){
  'use strict';
  const C=ConflictModel,{limit,scarcity}=C,threshold=50;
  const defaults=Object.freeze({start:60,gain:10,penalty:50,breaker:'a',breach:3,pledge:'both',after:5,duration:0});
  const integer=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
  const validPair=pair=>Array.isArray(pair)&&pair.length===2&&
    [0,1].every(i=>pair[i]==='share'||pair[i]==='grab');

  function seed(snapshot){
    if(snapshot===undefined)return {...C.seed(),supply:C.defaults.supply,priority:C.defaults.priority,past:[]};
    const {history,supply,priority}=snapshot||{};
    if(!Array.isArray(history)||!integer(history.length,1,limit+1))throw new RangeError('Invalid conflict history');
    const last=history.at(-1);
    C.validate(last,{supply,priority},1000);
    const units=last.units.map(({id,root,trait,stock,alive})=>({id,root,trait,stock,alive}));
    const past=[];
    for(const row of history){
      if(!Array.isArray(row?.units)||row.units.length!==units.length||
         row.units.some((u,i)=>u?.id!==units[i].id||!['none','grab','share'].includes(u.action))){
        throw new RangeError('Invalid conflict observations');
      }
      const pair=row.units.map(u=>u.action);
      if(validPair(pair))past.push(pair);
    }
    return {units,ring:last.ring,supply,priority,past};
  }

  function simulate(initial=seed(),options={}){
    const {start,gain,penalty,breaker,breach,pledge,after,duration}={...defaults,...options};
    if(!integer(start,0,100)||!integer(gain,1,30)||!integer(penalty,1,100)||
       !['a','b','none'].includes(breaker)||!integer(breach,1,scarcity)||
       !['a','b','both'].includes(pledge)||!integer(after,0,scarcity)||!integer(duration,0,5)){
      throw new RangeError('Invalid trust settings');
    }
    C.validate(initial,initial||{},1000);
    const {supply,priority,ring,past}=initial;
    if(!Array.isArray(past)||past.length>limit||!past.every(validPair))throw new RangeError('Invalid trust observations');
    const observe=(trust,action)=>action==='share'?Math.min(100,trust+gain):Math.max(0,trust-penalty);
    const units=initial.units.map((u,i)=>({...u,reason:'initial',
      trust:past.reduce((score,pair)=>observe(score,pair[1-i]),start)}));
    return C.evolve({ring,units},{supply,priority},f=>{
      const promised=f.t>after&&f.t<=after+duration;
      f.units.forEach((u,i)=>{
        const side=i?'b':'a';
        if(!u.alive){u.reason='none';return}
        if(f.alive<2){u.reason='alone';u.action='share'}
        else if(f.t===breach&&breaker===side){u.reason='breach';u.action='grab'}
        else if(promised&&(pledge==='both'||pledge===side)){u.reason='pledge';u.action='share'}
        else{u.reason='auto';u.action=u.trust>=threshold?'share':'grab'}
      });
      // Only after both choices are fixed does either star learn the other's move.
      if(f.alive===2)f.units.forEach((u,i)=>{u.trust=observe(u.trust,f.units[1-i].action)});
    });
  }
  globalThis.TrustModel={limit,threshold,defaults,seed,simulate};
})();
