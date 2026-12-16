(() => {
  'use strict';
  const n = 8;
  const zeros = () => Array(n).fill(0);
  const clean = v => Math.abs(v) < 32*Number.EPSILON ? 0 : v;
  function eight(values,valid) {
    return Array.isArray(values) && values.length === n && Array.from(values).every(valid);
  }

  function simulate({open = Array(n).fill(true), phases = zeros(), step = 0,
                     coherence = 1, memory = zeros()} = {}) {
    if (!eight(open,x => typeof x === 'boolean') || !open.includes(true)) {
      throw new RangeError('Expected eight switches and at least one open history');
    }
    if (!Number.isFinite(step) || !eight(phases,Number.isFinite) ||
        !eight(memory,x => Number.isFinite(x) && Math.abs(x)<=1) ||
        !Number.isFinite(coherence) || coherence<0 || coherence>1) {
      throw new RangeError('Expected finite angles, memories in [-1,1] and coherence in [0,1]');
    }
    const count = open.filter(Boolean).length;
    const angles = phases.map((phase,k) => step*k + phase + 90*memory[k]);
    if (!angles.every(Number.isFinite)) throw new RangeError('Phase overflow');
    // Each active input has amplitude 1/sqrt(count). The unitary Fourier
    // transform distributes it over all eight exits, including dark ones.
    const scale = 1/Math.sqrt(n*count);
    const outputs = angles.map((_,j) => {
      let re = 0, im = 0;
      const terms = angles.map((angle,k) => {
        if (!open[k]) return {re:0,im:0};
        const rad = ((angle%360 - 360*j*k/n)%360)*Math.PI/180;
        const x = scale*clean(Math.cos(rad)), y = scale*clean(Math.sin(rad));
        re += x;
        im += y;
        return {re:x,im:y};
      });
      re = clean(re);
      im = clean(im);
      const p = count===1 ? 1/n : coherence*(re*re+im*im) + (1-coherence)/n;
      return {re,im,p,terms};
    });
    // Correct only the largest bin, leaving exact zeros and weak exits intact.
    const peak = outputs.reduce((a,b) => a.p>=b.p ? a : b);
    const rest = outputs.reduce((sum,out) => out===peak ? sum : sum+out.p,0);
    peak.p = 1-rest;
    return {count,angles,outputs};
  }

  function draw(outputs,u) {
    if (!Number.isFinite(u) || u<0 || u>=1 ||
        !eight(outputs,o => Number.isFinite(o?.p) && o.p>=0 && o.p<=1)) {
      throw new RangeError('Expected eight probabilities and a draw in [0,1)');
    }
    let total = 0, last = -1, selected = -1;
    for (let j=0;j<n;j++) {
      const {p} = outputs[j];
      if (!p) continue;
      last = j;
      total += p;
      if (selected<0 && u<total) selected = j;
    }
    if (Math.abs(total-1)>1e-12) throw new RangeError('Probabilities must sum to one');
    return selected<0 ? last : selected;
  }

  globalThis.PossibilityModel = {simulate,draw};
})();
