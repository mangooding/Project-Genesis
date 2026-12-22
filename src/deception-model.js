(function(){
  'use strict';
  const C=ConflictModel,T=TrustModel,{limit,threshold}=T;
  const defaults=Object.freeze({actor:'a',start:3,length:6,mask:true,audit:0});
  const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;

  function validate(frame,settings){
    C.validate(frame,settings||{},1000);
    if(!integer(settings.gain,1,30)||!integer(settings.penalty,1,100)||
       frame.units.some(u=>!integer(u.trust,0,100)))throw new RangeError('Invalid trust state');
  }
  function seed(snapshot){
    if(snapshot===undefined)snapshot={frame:T.simulate()[0],supply:C.defaults.supply,
      priority:C.defaults.priority,gain:T.defaults.gain,penalty:T.defaults.penalty};
    const {frame,supply,priority,gain,penalty}=snapshot||{};
    validate(frame,snapshot);
    const units=frame.units.map(({id,root,trait,alive,stock,trust})=>({id,root,trait,alive,stock,trust}));
    return {units,ring:frame.ring,supply,priority,gain,penalty};
  }

  function simulate(initial=seed(),options={}){
    const {actor,start,length,mask,audit}={...defaults,...options};
    if(!['a','b'].includes(actor)||!integer(start,1,C.scarcity)||!integer(length,1,C.scarcity)||
       typeof mask!=='boolean'||!integer(audit,0,limit))throw new RangeError('Invalid deception settings');
    validate(initial,initial);
    const {ring,supply,priority,gain,penalty}=initial,side=actor==='a'?0:1;
    const observe=(score,action)=>action==='share'?Math.min(100,score+gain):Math.max(0,score-penalty);
    const units=initial.units.map(u=>({...u,reason:'initial',signal:'none',informed:u.trust}));
    let lies=0,caught=0;
    const history=C.evolve({ring,units},{supply,priority},f=>{
      const pair=f.alive===2;
      f.units.forEach((u,i)=>{
        u.signal='none';
        if(!u.alive){u.reason='none';return}
        if(!pair){u.reason='alone';u.action='share';return}
        const scheme=i===side&&f.t>=start&&f.t<start+length;
        u.reason=scheme?'scheme':'auto';
        u.action=scheme||u.trust<threshold?'grab':'share';
        u.signal=scheme&&mask&&!caught?'share':u.action;
        if(u.action!==u.signal)lies++;
      });
      // Both scores follow the same physical history. An audit can correct
      // beliefs after today's decisions, never the actions used for settlement.
      f.audit=pair&&f.t===audit;
      if(f.audit&&lies)caught=f.t;
      if(pair)f.units.forEach((u,i)=>{
        const other=f.units[1-i];
        u.informed=observe(u.informed,other.action);
        u.trust=caught?u.informed:observe(u.trust,other.signal);
      });
      f.lies=lies;f.caught=caught;
    });
    Object.assign(history[0],{lies:0,caught:0,audit:false});
    return history;
  }
  globalThis.DeceptionModel={limit,threshold,defaults,seed,simulate};
})();
