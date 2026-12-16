(() => {
  'use strict';
  const beats = 64;
  function checkSlot(side,t) {
    if ((side !== 'A' && side !== 'B') || !Number.isInteger(t) || t<0 || t>=beats) {
      throw new RangeError('Expected side A or B and a beat from 0 to 63');
    }
  }

  function fromEvents(events) {
    if (!Array.isArray(events)) throw new TypeError('Expected an event list');
    return events.map(({side,t,kind}) => {
      checkSlot(side,t);
      if (kind !== 'pulse' && kind !== 'look') throw new RangeError('Unknown event kind');
      return {side,t,value:kind === 'pulse' ? 1 : -1};
    });
  }

  // Round cancellation noise to zero without clipping faint, decaying memories.
  const add = (x,y) => Math.abs(x+y) <= 8*Number.EPSILON*Math.abs(y) ? 0 : x+y;
  function simulate({marks=[],retention=.96,coupling=1} = {}) {
    if (!Number.isFinite(retention) || retention<0 || retention>1 ||
        !Number.isFinite(coupling) || coupling<0 || coupling>2) {
      throw new RangeError('Expected retention in [0,1] and coupling in [0,2]');
    }
    if (!Array.isArray(marks)) throw new TypeError('Expected a mark list');
    const writes = {A:Array(beats).fill(0),B:Array(beats).fill(0)};
    // Aggregate simultaneous writes before applying the saturation limit.
    for (const {side,t,value} of marks) {
      checkSlot(side,t);
      if (value !== 1 && value !== -1) throw new RangeError('Expected a +1 or -1 mark');
      writes[side][t] += value;
    }
    function track(inputs) {
      let memory = 0;
      return inputs.map((write,t) => {
        memory = Math.max(-1,Math.min(1,add(retention*memory,write)));
        return {t,write,memory,gain:add(coupling*memory,1)};
      });
    }
    return {A:track(writes.A),B:track(writes.B)};
  }
  // Signal sources read a frozen history once, before any causal propagation.
  function modulate(events,field) {
    return events.map(e=>({...e,amplitude:field[e.side][e.t].gain}));
  }
  globalThis.MemoryModel = {simulate,fromEvents,modulate};
})();
