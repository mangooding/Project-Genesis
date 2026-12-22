(() => {
  'use strict';
  const last=12,retention=.86,goals=['light','quiet','self',null];
  const beatValid=k=>Number.isInteger(k)&&k>=0&&k<=last;
  const actorValid=i=>i===0||i===1;
  const readingValid=s=>Number.isFinite(s?.sense)&&Number.isFinite(s.memory)&&Number.isFinite(s.will);

  // Both halves inherit records measured against the same clock, even when
  // the newest entry was handed to only one of them in dimension 12.
  function seed(snapshot){
    const worlds=[snapshot?.a,snapshot?.b];
    let latest=0;
    for(const world of worlds){
      if(!Array.isArray(world?.memory)||!goals.includes(world.will)){
        throw new RangeError('Expected two identity states with memories and goals');
      }
      const seen=new Set();
      for(const pair of world.memory){
        if(!Array.isArray(pair)||pair.length!==2||!beatValid(pair[0])||seen.has(pair[0])||!Number.isFinite(pair[1])){
          throw new RangeError('Expected unique [beat, reading] records');
        }
        seen.add(pair[0]);
        latest=Math.max(latest,pair[0]);
      }
    }
    return worlds.map(world=>{
      const memory=world.memory.reduce((sum,[k,v])=>sum+v*retention**(latest-k),0);
      if(!Number.isFinite(memory))throw new RangeError('Memory overflow');
      return {memory,goal:world.will};
    });
  }

  function mix([a,b],share){
    if(!share||a===b)return [a,b];
    if(share===1){
      const mean=a*.5+b*.5;
      return [mean,mean];
    }
    const w=share*.5;
    return [(1-w)*a+w*b,(1-w)*b+w*a];
  }
  function drive(goal,sense,memory){
    if(goal==='light')return memory;
    if(goal==='quiet')return memory===0?0:-memory;
    if(goal==='self')return sense-memory;
    return 0;
  }

  function simulate({initial=[{memory:0,goal:'light'},{memory:0,goal:'light'}],
    share=[0,1,0],cut=2,actor=0,common=false}={}){
    if(!Array.isArray(initial)||initial.length!==2||
       ![...initial].every(s=>Number.isFinite(s?.memory)&&goals.includes(s.goal))){
      throw new RangeError('Expected two initial memories and goals');
    }
    if(!Array.isArray(share)||share.length!==3||![...share].every(v=>Number.isFinite(v)&&v>=0&&v<=1)||
       !beatValid(cut)||!actorValid(actor)||typeof common!=='boolean'){
      throw new RangeError('Expected three shares in [0,1], a cut beat, actor 0 or 1 and a boolean common input');
    }
    function run(probes){
      const frames=[initial.map(({memory,goal})=>({sense:0,memory,will:drive(goal,0,memory)}))];
      for(let k=1;k<=last;k++){
        const env=common ? (k===1||k===10 ? .5 : k===5 ? -.5 : 0) : 0;
        const local=[env,env];
        if(k===2&&probes>=1)local[actor]+=1;
        if(k===8&&probes===2)local[actor]-=1;
        // Each layer reads both local values before sharing at that layer.
        const open=k<=cut;
        const sense=mix(local,open?share[0]:0);
        const memory=mix(sense.map((s,i)=>retention*frames[k-1][i].memory+s),open?share[1]:0);
        const will=mix(initial.map((s,i)=>drive(s.goal,sense[i],memory[i])),open?share[2]:0);
        const row=sense.map((s,i)=>({sense:s,memory:memory[i],will:will[i]}));
        if(!row.every(readingValid))throw new RangeError('State overflow');
        frames.push(row);
      }
      return frames;
    }
    return {base:run(0),first:run(1),both:run(2)};
  }

  // Subtract matched histories, not a past reading. The first probe's
  // decaying memory is present on both sides of the late comparison.
  function effects(result,actor=0){
    if(!actorValid(actor))throw new RangeError('Expected actor 0 or 1');
    const receiver=1-actor;
    const diff=(a,b)=>Math.abs(a-b)<=32*Number.EPSILON*Math.max(Math.abs(a),Math.abs(b))?0:a-b;
    for(const key of ['base','first','both']){
      const frames=result?.[key];
      if(!Array.isArray(frames)||frames.length!==last+1||
         ![...frames].every(row=>Array.isArray(row)&&row.length===2&&readingValid(row[0])&&readingValid(row[1]))){
        throw new RangeError('Expected three 13-beat histories of paired readings');
      }
    }
    const compare=(withProbe,without)=>withProbe.map((row,k)=>{
      const a=row[receiver],b=without[k][receiver];
      return {sense:diff(a.sense,b.sense),memory:diff(a.memory,b.memory),will:diff(a.will,b.will)};
    });
    return {early:compare(result.first,result.base),late:compare(result.both,result.first)};
  }

  globalThis.BoundaryModel={simulate,seed,effects};
})();
