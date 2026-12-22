(() => {
  'use strict';
  const validObserver=i=>Number.isInteger(i)&&i>=1&&i<=11;

  function simulate({edges,gain=.9,mask=5,node=1,cut=2,observer=6}={}){
    if(!validObserver(observer)||node===observer)throw new RangeError('Expected a distinct observer from 1 to 11');
    const world={edges,gain,mask};
    return {
      stay:LawsModel.pulse(world),
      gone:LawsModel.pulse(world,{node,cut}),
      never:LawsModel.pulse(world,{node,cut:0})
    };
  }

  // Forgetting changes only which readings may serve as evidence.
  function inspect(sim,{observer=6,from=0,until=12}={}){
    if(!validObserver(observer)||!Number.isInteger(from)||!Number.isInteger(until)||from<0||from>until||until>12){
      throw new RangeError('Expected an observer from 1 to 11 and an inclusive window within beats 0 to 12');
    }
    function compare(a,b){
      let first=null,peak=0;
      for(let k=from;k<=until;k++){
        const x=a[k][observer],y=b[k][observer],d=Math.abs(x-y);
        if(d<=32*Number.EPSILON*Math.max(Math.abs(x),Math.abs(y)))continue;
        if(first===null)first=k;
        peak=Math.max(peak,d);
      }
      return {first,peak};
    }
    return {
      trace:compare(sim.gone,sim.never),
      presence:compare(sim.stay,sim.gone),
      total:compare(sim.stay,sim.never)
    };
  }

  globalThis.ExistenceModel={simulate,inspect};
})();
