(() => {
  'use strict';

  const beats = 64;
  function unit(degrees) {
    // Exact quarter turns keep i² = -1 and k = ±1 singularities exact.
    const a = degrees % 360;
    if (a % 90 === 0) {
      const q = (a / 90 + 4) % 4;
      return {re:[1,0,-1,0][q], im:[0,1,0,-1][q]};
    }
    const rad = a * Math.PI / 180;
    return {re:Math.cos(rad), im:Math.sin(rad)};
  }

  function simulate({events = [], mode = 'forward', phase = 90, gain = .8,
                     delay = 4, angle = 0, omit = null} = {}) {
    if (!['forward','reverse','loop'].includes(mode)) throw new RangeError('Unknown causal mode');
    if (!Number.isSafeInteger(delay) || delay < 1) throw new RangeError('Expected a positive whole delay');
    if (![gain,phase,angle].every(Number.isFinite) || gain < 0 || gain > 1) {
      throw new RangeError('Expected finite angles and gain in [0,1]');
    }
    const loop = mode === 'loop';
    const dAB = mode === 'forward' ? delay : -delay, dBA = mode === 'reverse' ? -delay : delay;
    const rotation = unit(phase), axis = unit(angle);
    const k = {re:gain * rotation.re, im:gain * rotation.im};
    // 1 − k². Factoring the real part preserves precision very close to resonance.
    const denominator = {re:(1-gain)*(1+gain) + 2*k.im*k.im, im:-2*k.re*k.im + 0};
    const norm = Math.hypot(denominator.re, denominator.im);
    const a = Array.from({length:beats}, () => []), b = Array.from({length:beats}, () => []);
    for (const source of events) {
      if (source.id === omit) continue;
      const side = source.side === 'A' ? a : b;
      const pulse = source.kind === 'pulse';
      // Memory acts at emission only. Propagation and loop coefficients stay unchanged.
      const amplitude = source.amplitude ?? 1;
      if (!Number.isFinite(amplitude)) throw new RangeError('Expected a finite source amplitude');
      side[source.t].push({source, hops:0, re:pulse ? amplitude : 0, im:pulse ? 0 : amplitude});
    }
    function hop({source,hops,re,im}) {
      return {source, hops:hops+1, re:k.re*re-k.im*im, im:k.im*re+k.re*im};
    }
    if (loop) {
      // A(t) and B(t-delay) form one pair. Both numerators must use the
      // original sources, before either signal is fed back to the other.
      for (let t=delay; t<beats && gain; t++) {
        const left = a[t], right = b[t-delay];
        a[t] = left.concat(right.map(hop));
        b[t-delay] = right.concat(left.map(hop));
      }
    } else {
      // Sweep in causal order. Samples beyond the finite window are zero.
      for (let i=delay; i<beats && gain; i++) {
        const t = mode === 'forward' ? i : beats-1-i;
        a[t].push(...b[t-dBA].map(hop));
        b[t].push(...a[t-dAB].map(hop));
      }
    }
    function read(terms, paired) {
      let re = 0, im = 0, scale = 0;
      for (const term of terms) {
        if (paired && norm) {
          const x = denominator.re / norm, y = denominator.im / norm;
          const r = (term.re*x + term.im*y) / norm;
          term.im = (term.im*x - term.re*y) / norm;
          term.re = r;
        }
        re += term.re;
        im += term.im;
        scale += Math.hypot(term.re, term.im);
      }
      // At a singularity terms describe the forcing numerator only.
      if (paired && !norm) {
        const status = re === 0 && im === 0 ? 'free' : 'inconsistent';
        return {re:null, im:null, abs:null, projection:null, status, terms};
      }
      // Relative roundoff bound: a weak, isolated signal must survive even
      // after many hops, unlike cancellation between large opposing terms.
      const tolerance = scale * 64 * Number.EPSILON;
      if (Math.abs(re) <= tolerance) re = 0;
      if (Math.abs(im) <= tolerance) im = 0;
      let projection = re*axis.re + im*axis.im;
      if (Math.abs(projection) <= Math.hypot(re, im)*64*Number.EPSILON) projection = 0;
      return {re, im, abs:Math.hypot(re,im), projection, status:'ok', terms};
    }
    return {
      a:a.map((terms,t)=>read(terms, loop && t >= delay)),
      b:b.map((terms,t)=>read(terms, loop && t+delay < beats)),
      dAB, dBA, k, denominator
    };
  }

  // Choose one member of the solution family, preserving any external
  // injection on the partner side even when the two sources cancel.
  function resolveFree(result, side, t, re, im) {
    if (!['A','B'].includes(side) || !Number.isInteger(t) ||
        !Number.isFinite(re) || !Number.isFinite(im)) return null;
    const {a,b,k,dAB,dBA} = result, left = side === 'A';
    if ((left ? a : b)[t]?.status !== 'free') return null;
    const chosen = {t,re,im}, u = t + (left ? dAB : dBA);
    const partner = {t:u, re:k.re*re-k.im*im, im:k.im*re+k.re*im};
    for (const term of (left ? b : a)[u].terms) {
      if (term.hops !== 0) continue;
      partner.re += term.re;
      partner.im += term.im;
    }
    return left ? {a:chosen,b:partner} : {a:partner,b:chosen};
  }

  globalThis.ImaginaryModel = {simulate,resolveFree};
})();
