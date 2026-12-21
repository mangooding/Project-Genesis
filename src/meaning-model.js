(() => {
  'use strict';
  const count=12;
  const clean=x=>Math.abs(x)<1e-12?0:x;
  const compare=(a,b)=>a.map((x,i)=>clean(x-b[i]));

  function simulate({seed,states,config,actor=0}={}){
    if((actor!==0&&actor!==1)||!Array.isArray(states)||states.length!==2||!states[0]||!states[1]){
      throw new RangeError('Expected two will states and an opening speaker of 0 or 1');
    }
    const decide=state=>WillModel.step({...seed,...config,state});
    const opening=states.map(decide);
    // Both judges keep their opening goals even when their later wishes change.
    const scores=new Map();
    function assess(mask){
      if(!scores.has(mask)){
        scores.set(mask,opening.map(({state})=>LawsModel.simulate({...seed,mask,goal:state.goal}).score));
      }
      return scores.get(mask).slice();
    }
    // Withhold only the opening change. Both worlds remember making the choice.
    function branch(mask){
      let pair=opening;
      return (speaker,turn)=>{
        if(turn){
          pair=pair.map(({state})=>decide({...state,mask}));
          mask=pair[speaker].state.mask;
        }
        return {mask,goal:pair[speaker].state.goal,scores:assess(mask)};
      };
    }
    const {before,after}=opening[actor].trial;
    const adopt=branch(after.mask),withhold=branch(before.mask);
    const rounds=Array.from({length:count},(_,i)=>{
      const speaker=(actor+i)%2;
      const taken=adopt(speaker,i),skipped=withhold(speaker,i);
      return {speaker,taken,skipped,delta:compare(taken.scores,skipped.scores)};
    });
    return {opening,rounds};
  }

  function value(rounds,horizon,weight=.5){
    if(!Array.isArray(rounds)||!Number.isInteger(horizon)||horizon<1||horizon>Math.min(count,rounds.length)||
       !Number.isFinite(weight)||weight<0||weight>1){
      throw new RangeError('Expected 1 to 12 available rounds and a weight in [0,1]');
    }
    const part=rounds.slice(0,horizon);
    const mean=key=>[0,1].map(i=>part.reduce((sum,r)=>sum+r[key].scores[i],0)/horizon);
    const taken=mean('taken'),skipped=mean('skipped'),delta=compare(taken,skipped);
    const net=clean((1-weight)*delta[0]+weight*delta[1]);
    return {taken,skipped,delta,net};
  }

  // Commit just the first intervention, not every decision in a forecast.
  function advance({opening,rounds},horizon,weight){
    const {net}=value(rounds,horizon,weight);
    const first=rounds[0],mask=net>0?first.taken.mask:first.skipped.mask;
    const states=opening.map(({state})=>({...state,mask,memory:state.memory.slice()}));
    return {actor:1-first.speaker,states};
  }

  globalThis.MeaningModel={simulate,value,advance};
})();
