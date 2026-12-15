(() => {
  'use strict';

  const beats = 64;
  const other = side => side === 'A' ? 'B' : 'A';

  // Fictional brightness laws. Recompute the complete history on every edit,
  // including responses whose onset precedes the event that produces them.
  function simulate({events = [], ghosts = [], rules = {}, custom = {}} = {}) {
    const causes = Array.from({length:beats}, () => []);
    const baseA = causes.map((_, t) => 10 + 2 * Math.sin(t / 6));
    const baseB = causes.map((_, t) => 10 + 2 * Math.cos(t / 7));
    const a = baseA.slice(), b = baseB.slice();

    function emit(source, type, side, onset, strength, duration = 12) {
      // A negative onset clips the front of the shock, preserving its age.
      const end = Math.min(beats, onset + duration);
      for (let t = Math.max(0, onset); t < end; t++) {
        const age = t - onset;
        const value = duration === Infinity ? strength : strength * Math.exp(-age / 3);
        causes[t].push({type, side, source, age, value});
        (side === 'A' ? a : b)[t] += value;
        if (type === 'pulse') (side === 'A' ? baseA : baseB)[t] += value;
      }
    }

    // Only user events can trigger rules. An echo cannot start its own chain.
    for (const event of events) {
      const {kind, side, t} = event;
      const pulse = kind === 'pulse';
      if (pulse) {
        emit(event, 'pulse', side, t, 42);
        if (rules.future) emit(event, 'future', side, t - 8, 25, 8);
      } else if (rules.look) {
        emit(event, 'look', side, t, 12, Infinity);
      }

      if (rules.echo && (pulse || rules.look)) {
        for (let n = 1; t + 5 * n < beats; n++) {
          emit(event, 'echo', n % 2 ? other(side) : side, t + 5 * n, (pulse ? 42 : 12) * .64 ** n);
        }
      }
      if (custom.on && custom.when === kind) {
        const sides = custom.where === 'both' ? [side, other(side)]
          : [custom.where === 'other' ? other(side) : side];
        for (const target of sides) {
          if (custom.what === 'star') emit(event, 'custom', target, t + custom.delta, 12, Infinity);
          else emit(event, 'custom', target, t + custom.delta, custom.what === 'dark' ? -40 : 40);
        }
      }
    }
    if (rules.ghost) {
      for (const event of ghosts) emit(event, 'ghost', event.side, event.t, 9, Infinity);
    }
    // Negative custom flashes can cancel contributions, never create negative light.
    for (let t = 0; t < beats; t++) {
      a[t] = Math.max(0, a[t]);
      b[t] = Math.max(0, b[t]);
    }
    return {a, b, baseA, baseB, events, causes};
  }

  globalThis.ParadoxModel = {simulate};
})();
