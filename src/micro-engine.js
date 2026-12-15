(() => {
  'use strict';

  const bins = 301;
  const M = 0.93827208943;           // proton rest energy, GeV
  const hbarc = 0.1973269804;        // GeV fm
  const threshold = M + 0.1349768;  // lightest p + neutral pion final state, GeV
  const minTheta = 3 * Math.PI / 180, maxTheta = 130 * Math.PI / 180;
  const minX = .05;

  function check(name, value, min, max) {
    if (!Number.isFinite(value) || value < min || value > max) {
      throw new RangeError(name + ' must be finite and in [' + min + ', ' + max + ']');
    }
  }

  // Separate deterministic streams for the screen and each event scan.
  function random(seed) {
    if (!Number.isSafeInteger(seed)) throw new TypeError('Expected an integer seed');
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6D2B79F5) >>> 0;
      let k = Math.imul(state ^ (state >>> 15), state | 1);
      k ^= k + Math.imul(k ^ (k >>> 7), k | 61);
      return ((k ^ (k >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Conditional distribution of detected electrons on a 12 mm screen 1 m
  // downstream. Intensities are normalized separately, not absolute fluxes.
  function distribution({
    energy = 100, spacing = 100, width = 20, visibility = 1, phase = 0, slits = 'both'
  } = {}) {
    check('energy', energy, 20, 500);
    check('spacing', spacing, 60, 200);
    check('width', width, 8, 50);
    check('visibility', visibility, 0, 1);
    if (!Number.isFinite(phase)) throw new RangeError('Expected a finite phase in radians');
    if (slits !== 'both' && slits !== 'single') throw new RangeError('Unknown slit setting');
    const lambda = 1.22643 / Math.sqrt(energy); // nm, nonrelativistic electron
    const fringe = 1000 * lambda / spacing;    // mm, paraxial two-slit spacing
    const coherence = slits === 'both' ? visibility : 0;
    const pdf = new Array(bins);
    let total = 0;
    for (let i = 0; i < bins; i++) {
      const x = (i + .5) / bins * 12 - 6;
      const u = Math.PI * Math.sin(Math.atan(x / 1000)) / lambda;
      const alpha = width * u;
      const envelope = alpha === 0 ? 1 : (Math.sin(alpha) / alpha) ** 2;
      pdf[i] = envelope * (1 + coherence * Math.cos(2 * spacing * u + phase));
      total += pdf[i];
    }
    for (let i = 0; i < bins; i++) pdf[i] /= total;
    return { pdf, lambda, fringe };
  }

  function sampler(pdf, seed = 42) {
    if (!pdf || !pdf.length) throw new RangeError('Empty probability array');
    const rand = random(seed), cdf = new Float64Array(pdf.length);
    let total = 0;
    for (let i = 0; i < pdf.length; i++) {
      if (!(pdf[i] >= 0) || !Number.isFinite(pdf[i])) throw new RangeError('Invalid probability');
      cdf[i] = total += pdf[i];
    }
    if (!(total > 0) || !Number.isFinite(total)) throw new RangeError('Invalid total probability');
    return () => {
      const target = rand() * total;
      let lo = 0, hi = cdf.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (target < cdf[mid]) hi = mid;
        else lo = mid + 1;
      }
      // Vertical spread is illustrative, independent of the 1D diffraction law.
      return { x:(lo + rand()) / cdf.length, y:(rand() + rand() + rand() + rand()) / 4, bin:lo };
    };
  }

  // Rest-frame e-p kinematics, neglecting electron mass. For x below 1 and
  // W < threshold this is a formal kinematic point, not a hadron-production event.
  function scatter({ E, theta, x }) {
    check('E', E, 2, 80);
    check('theta', theta, minTheta, maxTheta);
    check('x', x, minX, 1);
    const ratio = 2 * E * Math.sin(theta / 2) ** 2 / (M * x);
    const Ep = E / (1 + ratio);
    const nu = Ep * ratio;
    const q2 = 2 * M * x * nu;
    const W = Math.sqrt(M * M + 2 * M * nu * (1 - x));
    return { E, Ep, theta, q2, x, W, resolution:hbarc / Math.sqrt(q2), elastic:x === 1, nu, y:nu / E };
  }

  // Synthetic stratified examples, NOT a cross section or event-rate model.
  // Cycle through elastic, pion threshold <= W < 2, and W >= 2 GeV.
  // For the last stratum require Q² >= 1 GeV² if the beam permits it.
  function scan(E, seed = 42, count = 300) {
    check('E', E, 2, 80);
    if (!Number.isSafeInteger(count) || count < 0) throw new RangeError('Invalid event count');
    const rand = random(seed);
    const S = 2 * M * E;
    // A = 4 E² sin²(θ/2), D = W² - M²; Q² = A(S-D)/(S+A).
    const minA = (2 * E * Math.sin(minTheta / 2)) ** 2;
    const maxA = (2 * E * Math.sin(maxTheta / 2)) ** 2;
    const pionD = threshold ** 2 - M ** 2, highD = 4 - M ** 2;
    const disA = S > highD + 1 ? S / (S - highD - 1) : Infinity;
    return Array.from({length:count}, (_, i) => {
      const elastic = i % 3 === 0, high = i % 3 === 2;
      const dis = high && disA < maxA;
      const floor = elastic ? 0 : high ? highD : pionD;
      // Solve the lower bounds on A before drawing an angle. This avoids
      // rejected events and unbounded retries near the low-energy boundary.
      const lower = Math.max(minA, floor * minX / (1 - minX - floor / S), dis ? disA : 0);
      const A = lower * (maxA / lower) ** rand();
      const theta = Math.max(minTheta, Math.min(maxTheta, 2 * Math.asin(Math.sqrt(A) / (2 * E))));
      if (elastic) return scatter({ E, theta, x:1 });
      const upper = Math.min(A * (1 - minX) / (minX + A / S),
        high ? Infinity : highD, dis ? S - 1 - S / A : Infinity);
      const D = floor + (upper - floor) * rand();
      const q2 = A * (S - D) / (S + A);
      return scatter({ E, theta, x:Math.max(minX, q2 / (D + q2)) });
    });
  }

  globalThis.MicroPhysics = Object.freeze({ bins, M, hbarc, threshold, distribution, sampler, scatter, scan });
})();
