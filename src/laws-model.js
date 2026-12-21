(() => {
  'use strict';
  const COPY=1, MAGNITUDE=2, ONCE=4, bits=[COPY,MAGNITUDE,ONCE];
  const beats=12, source=0, target=6;
  const zeros=()=>Array(beats).fill(0);

  function prepare({edges,gain=.9,mask=0,goal='light'}){
    if(!Number.isInteger(mask)||mask<0||mask>7||!['light','self','quiet'].includes(goal)){
      throw new RangeError('Expected a law mask 0 through 7 and a known goal');
    }
    // Use the same validation, neighbor order and reference physics as dimension 06.
    const base=RelationModel.simulate({edges,gain,source,target,t:0});
    const neighbors=base.degree.map(()=>[]);
    for(const [a,b,s] of edges){
      neighbors[a].push([b,s]);neighbors[b].push([a,s]);
    }
    return {base,neighbors,gain,goal};
  }

  function propagate({base,neighbors,gain},mask){
    if(mask===0)return base.frames.slice(0,beats+1);
    const frames=[base.frames[0].slice()],used=new Set([source]);
    for(let k=1;k<=beats;k++){
      const prev=frames[k-1],next=neighbors.map(()=>0),scale=next.slice();
      for(let a=0;a<neighbors.length;a++){
        if(!prev[a]||!neighbors[a].length)continue;
        const share=prev[a]*gain/((mask&COPY)?1:neighbors[a].length);
        for(const [b,sign] of neighbors[a]){
          if((mask&ONCE)&&used.has(b))continue;
          next[b]+=(mask&MAGNITUDE)?Math.abs(share):share*sign;
          scale[b]+=Math.abs(share);
        }
      }
      // All arrivals on this beat interact before clipping or consuming a node.
      for(let b=0;b<next.length;b++){
        if(Math.abs(next[b])<=32*Number.EPSILON*scale[b])next[b]=0;
        else{
          next[b]=Math.max(-1,Math.min(1,next[b]));
          used.add(b);
        }
      }
      frames.push(next);
    }
    return frames;
  }

  function evaluate(world,mask){
    const plusFrames=propagate(world,mask);
    // A reversed pulse remains the exact opposite under odd clipping. With
    // absolute contributions the two runs coincide after the first hop.
    const minusFrames=plusFrames.map((row,k)=>k&&(mask&MAGNITUDE)?row.slice():row.map(x=>x===0?0:-x));
    const read=frames=>frames.slice(1).map(row=>row[target]);
    const positive=read(plusFrames),negative=read(minusFrames);
    const {self,ambient}=AwarenessModel.infer({prediction:zeros(),positive,negative});
    const strengths=positive.map(Math.abs),peak=Math.max(...strengths);
    const beat=peak?strengths.indexOf(peak)+1:null;
    const signal=world.goal==='light'?positive:self;
    let score=100*Math.max(...signal.map((v,i)=>Math.abs(v)/(i+1)));
    if(world.goal==='quiet'){
      const echoes=strengths.reduce((sum,v,i)=>i+1===beat?sum:sum+v,0);
      score/=1+echoes;
    }
    return {mask,positive,negative,self,ambient,score,plusFrames,minusFrames,peak,beat};
  }

  function simulate(options={}){
    return evaluate(prepare(options),options.mask??0);
  }

  const above=(a,b)=>a-b>32*Number.EPSILON*Math.max(Math.abs(a),Math.abs(b));
  function step({cost=0,...options}={}){
    if(!Number.isFinite(cost)||cost<0||cost>100)throw new RangeError('Expected a cost from 0 to 100');
    const world=prepare(options),mask=options.mask??0;
    const before=evaluate(world,mask),candidates=bits.map(bit=>evaluate(world,mask^bit));
    const best=candidates.reduce((leader,val)=>above(val.score,leader.score)?val:leader);
    const improvement=best.score-before.score,accepted=above(best.score,before.score+cost);
    const after=accepted?best:before;
    return {before,after,candidates,accepted,bit:mask^after.mask,improvement};
  }
  globalThis.LawsModel={simulate,step};
})();
