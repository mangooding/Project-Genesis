(function(){
  'use strict';
  const limit=24,scarcity=12,capacity=8,ringCapacity=16,need=4;
  const defaults=Object.freeze({a:'grab',b:'reply',priority:'alternate',supply:7,truce:limit});
  const strategies=['share','grab','reply'];
  const whole=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
  // Imported light is measured in hundredths. An equal split can halve that unit.
  const round=x=>Math.round(x*1000)/1000;
  const available=(v,max,scale=100)=>Number.isFinite(v)&&v>=0&&v<=max&&Math.round(scale*v)/scale===v;

  function seed(snapshot=SymbiosisModel.simulate()[12]){
    const units=snapshot.units.map(({id,root,trait,alive,gold,blue})=>({
      id,root,trait,alive,stock:alive?Math.min(gold,blue):0
    }));
    const ring=units.length===2&&units.every(u=>u.alive)?Math.min(snapshot.ring.gold,snapshot.ring.blue):0;
    return {units,ring};
  }

  function frame(t,previous,peace){
    const units=previous.units.map(u=>({...u,action:'none',taken:0}));
    const alive=units.filter(u=>u.alive).length,ring=previous.ring;
    return {t,units,ring,alive,priority:null,clash:false,peace,
      income:0,loss:0,spent:0,waste:0,total:round(units.reduce((v,u)=>v+u.stock,ring))};
  }

  function validate(initial,{supply,priority},stockScale=100){
    if(!['a','b','alternate'].includes(priority)||!whole(supply,12))throw new RangeError('Invalid light supply or priority');
    if(!Array.isArray(initial?.units)||![0,2].includes(initial.units.length)||
       !available(initial.ring,ringCapacity)||new Set(initial.units.map(u=>u?.id)).size!==initial.units.length||
       initial.units.some(u=>!Number.isSafeInteger(u?.id)||u.id<1||typeof u.alive!=='boolean'||
         !available(u.stock,capacity,stockScale)||(!u.alive&&u.stock!==0))||
       (initial.ring&&initial.units.filter(u=>u.alive).length!==2))throw new RangeError('Invalid star reserves');
  }

  // Both dimensions use the same light budget. Only the decisions differ.
  function evolve(initial,{supply,priority,truce=limit},decide){
    const history=[frame(0,initial,false)];
    for(let t=1;t<=limit;t++){
      const previous=history[t-1],f=frame(t,previous,t>truce),units=f.units;
      f.income=(t<=scarcity?supply:12)*f.alive/2;
      let pool=round(f.income+f.ring);
      decide(f,previous);
      const first=units.findIndex(u=>u.action==='grab');
      if(first<0){
        if(f.alive){
          const share=Math.min(need,pool/f.alive);
          for(const u of units)if(u.alive)u.taken=round(share);
          pool=round(pool-share*f.alive);
        }
      }else{
        f.clash=units.every(u=>u.action==='grab');
        f.priority=first;
        if(f.clash){
          f.loss=Math.min(2,pool);pool=round(pool-f.loss);
          f.priority=priority==='alternate'?(t-1)%2:priority==='a'?0:1;
        }
        for(const i of [f.priority,1-f.priority]){
          const u=units[i];
          u.taken=Math.min(u.action==='grab'?6:need,pool);
          pool=round(pool-u.taken);
        }
      }
      // Only unclaimed light can return to the shared ring. Hoarded excess is lost.
      for(const u of units){
        if(!u.alive)continue;
        const balance=round(u.stock+u.taken);
        if(balance<need){
          u.alive=false;u.stock=0;f.alive--;f.waste+=balance;
        }else{
          f.spent+=need;
          u.stock=Math.min(capacity,round(balance-need));
          f.waste+=Math.max(0,balance-need-capacity);
        }
      }
      f.ring=f.alive===2?Math.min(ringCapacity,pool):0;
      f.waste=round(f.waste+pool-f.ring);
      f.total=round(units.reduce((sum,u)=>sum+u.stock,f.ring));
      history.push(f);
    }
    return history;
  }
  function simulate(initial=seed(),options={}){
    const rule={...defaults,...options};
    const {a,b,truce}=rule;
    if(!strategies.includes(a)||!strategies.includes(b)||!whole(truce,limit))throw new RangeError('Invalid conflict settings');
    validate(initial,rule);
    return evolve(initial,rule,(f,previous)=>{
      // Decide simultaneously. A response uses only the last observed move.
      f.units.forEach((u,i)=>{
        if(!u.alive)return;
        const policy=i?b:a;
        const grab=policy==='grab'||(policy==='reply'&&previous.units[1-i].action==='grab');
        u.action=f.alive===2&&!f.peace&&grab?'grab':'share';
      });
    });
  }
  globalThis.ConflictModel={limit,scarcity,capacity,ringCapacity,need,defaults,seed,simulate,validate,evolve};
})();
