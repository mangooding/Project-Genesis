(() => {
  'use strict';
  const beats = 12;
  function check(trace) {
    if (!Array.isArray(trace) || trace.length!==beats) throw new RangeError('Expected a 12-beat trace');
    for (const x of trace) if (!Number.isFinite(x)) throw new RangeError('Expected finite amplitudes');
  }

  function response({edges,gain,source=0,target=6} = {}) {
    const {frames} = RelationModel.simulate({edges,gain,source,target,t:0,amplitude:1});
    return frames.slice(1,beats+1).map(row=>row[target]);
  }

  // Compare at each beat's own scale so even an isolated faint echo counts.
  const close = (a,b) => Math.abs(a-b)<=8*Number.EPSILON*Math.max(Math.abs(a),Math.abs(b));
  function observe({own,external,action,mirror=false} = {}) {
    check(own); check(external);
    if ((action!==1 && action!==-1) || typeof mirror!=='boolean') {
      throw new RangeError('Expected a ±1 action and a boolean mirror flag');
    }
    return own.map((x,i)=>{
      const a = x*action, b = external[i]*(mirror ? action : 1);
      if (!Number.isFinite(a+b)) throw new RangeError('Observation overflow');
      return close(a,-b) ? 0 : a+b;
    });
  }

  function mean(a,b) {
    if (close(a,-b)) return 0;
    return Number.isFinite(a+b) ? (a+b)/2 : a/2+b/2;
  }

  // The observer sees only its prediction and measurements. A perfect mimic
  // also follows the action, so "self" measures dependence, not identity.
  function infer({prediction,positive,negative=null} = {}) {
    check(prediction); check(positive);
    const error = Math.max(...positive.map((x,i)=>Math.abs(x-prediction[i])));
    if (negative===null) {
      const match = positive.every((x,i)=>close(x,prediction[i]));
      const kind = !positive.some(Boolean) ? 'silent' : match ? 'match' : 'mismatch';
      return {kind,self:null,ambient:null,error};
    }
    check(negative);
    const self = positive.map((x,i)=>mean(x,-negative[i]));
    const ambient = positive.map((x,i)=>mean(x,negative[i]));
    const kind = self.some(Boolean) ? (ambient.some(Boolean) ? 'mixed' : 'self')
                                   : (ambient.some(Boolean) ? 'external' : 'silent');
    return {kind,self,ambient,error};
  }

  globalThis.AwarenessModel = {response,observe,infer};
})();
