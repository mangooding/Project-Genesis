(() => {
  'use strict';
  const axes = [0,1,2,3];
  const planes = [['xw',0,3],['yw',1,3],['zw',2,3],['xy',0,1]];
  const eps = 1e-9;

  function solid(kind) {
    const vertices = [], edges = [], faces = [];
    if (kind === 'cube') {
      // Each bit fixes a sign. Toggle one for an edge or two for a square.
      for (let i=0;i<16;i++) {
        vertices.push(axes.map(a => i & (1<<a) ? 1 : -1));
        for (let a=1;a<=8;a*=2) if (!(i & a)) {
          edges.push([i,i+a]);
          for (let b=2*a;b<=8;b*=2) if (!(i & b)) faces.push([i,i+a,i+a+b,i+b]);
        }
      }
    } else {
      if (kind !== 'cross' && kind !== 'cell24') throw new RangeError('Unknown 4D solid');
      for (const a of axes) for (const x of [-1,1]) {
        if (kind === 'cross') vertices.push(axes.map(i => i === a ? 2*x : 0));
        else for (let b=a+1;b<4;b++) for (const y of [-1,1]) {
          vertices.push(axes.map(i => i === a ? x : i === b ? y : 0));
        }
      }
      // Both have triangular faces. Each triple of nearest neighbours forms one.
      const edgeSquared = kind === 'cross' ? 8 : 2;
      const adjacent = vertices.map(p => vertices.map(q =>
        axes.reduce((d,a) => d+(p[a]-q[a])**2,0) === edgeSquared));
      for (let i=0;i<vertices.length;i++) for (let j=0;j<i;j++) if (adjacent[i][j]) {
        edges.push([j,i]);
        for (let k=0;k<j;k++) if (adjacent[i][k] && adjacent[j][k]) faces.push([k,j,i]);
      }
    }
    return {vertices,edges,faces};
  }

  function rotate(point,angles = {}) {
    const p = point.slice();
    for (const [name,i,j] of planes) {
      const angle = (angles[name] ?? 0) % 360;
      if (!angle) continue;
      const rad = angle*Math.PI/180;
      const c = Math.abs(angle%180) === 90 ? 0 : Math.cos(rad);
      const s = angle%180 === 0 ? 0 : Math.sin(rad);
      const x = p[i], y = p[j];
      p[i] = x*c-y*s;
      p[j] = x*s+y*c;
    }
    return p;
  }

  const shadow = vertices => vertices.map(p => p.slice(0,3));

  function cutPoints(vertices,edges,w) {
    const points = [];
    const add = p => {
      if (!points.some(q => Math.abs(p[0]-q[0]) < eps && Math.abs(p[1]-q[1]) < eps &&
                            Math.abs(p[2]-q[2]) < eps)) points.push(p);
    };
    // Add on-plane vertices once, including the ends of any coplanar edge.
    const heights = vertices.map(p => p[3]-w);
    heights.forEach((h,i) => { if (Math.abs(h) <= eps) add(vertices[i].slice(0,3)); });
    for (const [i,j] of edges) {
      const a = heights[i], b = heights[j];
      if ((a > eps && b < -eps) || (b > eps && a < -eps)) {
        const t = a/(a-b), p = vertices[i], q = vertices[j];
        add([0,1,2].map(k => p[k]+t*(q[k]-p[k])));
      }
    }
    return points;
  }

  const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

  function slice(points,links,w) {
    const vertices = cutPoints(points,links,w), edges = [], faces = [];
    const n = vertices.length, seen = new Set(), drawn = new Set();
    if (n === 2) edges.push([0,1]);
    // A supporting plane has all vertices on one side. Collect the entire
    // coplanar polygon so that a square never gets a spurious diagonal.
    for (let i=0;i<n-2;i++) for (let j=i+1;j<n-1;j++) {
      const origin = vertices[i], u = sub(vertices[j],origin);
      for (let k=j+1;k<n;k++) {
        const normal = cross(u,sub(vertices[k],origin));
        const length = Math.sqrt(dot(normal,normal));
        if (length <= eps*Math.sqrt(dot(u,u))) continue;
        const offset = dot(normal,origin), tolerance = eps*length;
        const face = [];
        let side = 0, valid = true;
        for (let l=0;l<n;l++) {
          const d = dot(normal,vertices[l])-offset;
          if (Math.abs(d) <= tolerance) face.push(l);
          else if (side*d < 0) { valid = false; break; }
          else side = Math.sign(d);
        }
        if (!valid || seen.has(face.join())) continue;
        seen.add(face.join());
        const center = [0,1,2].map(a => face.reduce((sum,l) => sum+vertices[l][a],0)/face.length);
        const v = cross(normal,u).map(t => (side > 0 ? -t : t)/length);
        const angle = l => {
          const delta = sub(vertices[l],center);
          return Math.atan2(dot(v,delta),dot(u,delta));
        };
        face.sort((a,b) => angle(a)-angle(b));
        faces.push(face);
        face.forEach((a,l) => {
          const b = face[(l+1)%face.length], key = Math.min(a,b)*n+Math.max(a,b);
          if (!drawn.has(key)) { drawn.add(key); edges.push([a,b]); }
        });
      }
    }
    return {vertices,edges,faces};
  }

  globalThis.ProjectionModel = {solid,rotate,slice,shadow,cutPoints};
})();
