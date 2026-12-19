(() => {
  'use strict';
  const nodes = 12, beats = 64;
  const valid = i => Number.isInteger(i) && i >= 0 && i < nodes;
  const zeros = () => Array(nodes).fill(0);

  // Topological distance is independent of signs, attenuation and the time window.
  function shortest(graph,source,target) {
    const parent = Array(nodes).fill(-1), queue = [source];
    parent[source] = source;
    for (const a of queue) {
      if (a === target) break;
      for (const b of graph[a].keys()) if (parent[b] === -1) {
        parent[b] = a;
        queue.push(b);
      }
    }
    if (parent[target] === -1) return [];
    const path = [target];
    for (let i=target; i!==source; i=parent[i]) path.push(parent[i]);
    return path.reverse();
  }

  function simulate({edges,source=0,target=6,t=16,gain=.9,amplitude=1} = {}) {
    if (!Array.isArray(edges) || !valid(source) || !valid(target)) {
      throw new RangeError('Expected an edge list and nodes 0 through 11');
    }
    if (!Number.isInteger(t) || t<0 || t>=beats || !Number.isFinite(amplitude) ||
        !Number.isFinite(gain) || gain<0 || gain>1) {
      throw new RangeError('Expected a beat 0 through 63, finite amplitude and gain in [0,1]');
    }
    const graph = Array.from({length:nodes},()=>new Map());
    for (const edge of edges) {
      if (!Array.isArray(edge) || edge.length!==3) throw new RangeError('Expected [a,b,sign]');
      const [a,b,sign] = edge;
      if (!valid(a) || !valid(b) || a===b || graph[a].has(b) || (sign!==1 && sign!==-1)) {
        throw new RangeError('Expected a unique undirected edge between distinct nodes with sign ±1');
      }
      graph[a].set(b,sign);
      graph[b].set(a,sign);
    }
    const degree = graph.map(neighbors=>neighbors.size), path = shortest(graph,source,target);
    const frames = Array.from({length:beats},zeros);
    frames[t][source] = amplitude;
    for (let k=t+1; k<beats; k++) {
      const prev = frames[k-1], next = frames[k], scale = zeros();
      for (let a=0; a<nodes; a++) {
        if (!prev[a] || !degree[a]) continue;
        const share = prev[a]*gain/degree[a];
        for (const [b,sign] of graph[a]) {
          next[b] += sign*share;
          scale[b] += Math.abs(share);
        }
      }
      // Cancel local roundoff without erasing a weak but isolated pulse.
      for (let b=0; b<nodes; b++) {
        if (Math.abs(next[b]) <= 32*Number.EPSILON*scale[b]) next[b] = 0;
      }
    }
    const first = frames.findIndex(row=>row[target]!==0);
    return {frames,distance:path.length ? path.length-1 : null,path,first:first<0 ? null : first,degree};
  }
  globalThis.RelationModel = {simulate};
})();
