(() => {
  'use strict';
  const goals=['light','self','quiet'];
  const inUnit=x=>Number.isFinite(x)&&x>=0&&x<=1;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const total=row=>row.reduce((sum,x)=>sum+Math.abs(x),0);

  function transform(row,name){
    if(name==='eclipse')return row.map(x=>x*.05);
    if(name==='echo'){
      let last=0;
      return row.map(x=>last=Math.max(-1,Math.min(1,x+.85*last)));
    }
    return row.slice();
  }

  // Experience changes the two readings used to pick a goal, not the network.
  function experience({positive,negative}={},name='normal'){
    if(!['normal','eclipse','mirror','echo'].includes(name))throw new RangeError('Unknown experience');
    for(const row of [positive,negative]){
      if(!Array.isArray(row)||row.length!==12)throw new RangeError('Expected two 12-beat traces');
      for(const x of row)if(!Number.isFinite(x)||Math.abs(x)>1)throw new RangeError('Expected amplitudes in [-1,1]');
    }
    positive=transform(positive,name);
    negative=name==='mirror'?positive.slice():transform(negative,name);
    const {self}=AwarenessModel.infer({prediction:Array(12).fill(0),positive,negative});
    const peak=Math.max(...positive.map(Math.abs)),strength=total(positive);
    const both=strength+total(negative);
    // Silence contains no evidence of an action-independent signal.
    const needs=[1-peak,both?1-2*total(self)/both:0,(strength-peak)/6].map(clamp);
    return {positive,negative,needs};
  }

  function start({edges,gain=.9,mask=1,past='eclipse'}={}){
    const {needs}=experience(LawsModel.simulate({edges,gain,mask}),past);
    return {mask,memory:needs,goal:null};
  }

  function step({edges,gain=.9,state,experience:name='normal',retention=.75,inertia=.06,cost=0}={}){
    if(!Number.isInteger(state?.mask)||!Array.isArray(state.memory)||state.memory.length!==3||
       state.goal!==null&&!goals.includes(state.goal))throw new RangeError('Invalid will state');
    for(const v of state.memory)if(!inUnit(v))throw new RangeError('Invalid memory');
    if(!inUnit(retention)||!inUnit(inertia))throw new RangeError('Expected retention and inertia in [0,1]');
    const world={edges,gain,mask:state.mask};
    const sensed=experience(LawsModel.simulate(world),name);
    const memory=sensed.needs.map((v,i)=>retention*state.memory[i]+(1-retention)*v);
    // Inertia favors the previous goal for this decision only. It never enters memory.
    const priorities=memory.map((v,i)=>v+(goals[i]===state.goal?inertia:0));
    const goal=goals[priorities.indexOf(Math.max(...priorities))];
    const trial=LawsModel.step({...world,goal,cost});
    return {state:{mask:trial.after.mask,memory,goal},...sensed,priorities,trial};
  }
  globalThis.WillModel={start,step,experience};
})();
