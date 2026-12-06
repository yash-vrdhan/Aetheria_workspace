import * as THREE from 'three';

// uniform Catmull-Rom through p1..p2
const cr = (p0, p1, p2, p3, t) => {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
};

/**
 * Lofts a smooth closed body from cross-section stations.
 * stations: [[z, yBottom, yTop, halfWidth, exponent], ...]; every cross-section is a superellipse
 * (exponent 2 = ellipse, higher = boxier). Ends are closed with fans.
 * classify(zCentre, angleDeg) -> material group index per quad (default 0).
 * colorFn(x, y, z, c) optionally bakes vertex colours.
 */
export function loft(stations, { samples = 72, ring = 56, classify, colorFn } = {}) {
  const N = stations.length;
  const prof = [];
  for (let s = 0; s <= samples; s++) {
    const u = (s / samples) * (N - 1);
    const i = Math.min(N - 2, Math.floor(u));
    const f = u - i;
    const P = (k) => stations[Math.max(0, Math.min(N - 1, k))];
    const ch = [];
    for (let c = 0; c < 5; c++) ch.push(cr(P(i - 1)[c], P(i)[c], P(i + 1)[c], P(i + 2)[c], f));
    prof.push({ z: ch[0], yb: ch[1], yt: Math.max(ch[2], ch[1] + 0.005), hw: Math.max(ch[3], 0.001), n: Math.max(ch[4], 2) });
  }
  const R = ring;
  const pos = [];
  const col = [];
  const c = new THREE.Color();
  for (const p of prof) {
    const yc = (p.yb + p.yt) / 2;
    const hh = (p.yt - p.yb) / 2;
    for (let k = 0; k < R; k++) {
      const th = (k / R) * Math.PI * 2;
      const co = Math.cos(th);
      const si = Math.sin(th);
      const x = p.hw * Math.sign(co) * Math.pow(Math.abs(co), 2 / p.n);
      const y = yc + hh * Math.sign(si) * Math.pow(Math.abs(si), 2 / p.n);
      pos.push(x, y, p.z);
      if (colorFn) {
        colorFn(x, y, p.z, c);
        col.push(c.r, c.g, c.b);
      }
    }
  }
  const first = prof[0];
  const last = prof[prof.length - 1];
  const centre = (p) => [0, (p.yb + p.yt) / 2, p.z];
  const iRear = pos.length / 3;
  pos.push(...centre(first));
  const iFront = pos.length / 3;
  pos.push(...centre(last));
  if (colorFn) {
    colorFn(0, (first.yb + first.yt) / 2, first.z, c);
    col.push(c.r, c.g, c.b);
    colorFn(0, (last.yb + last.yt) / 2, last.z, c);
    col.push(c.r, c.g, c.b);
  }

  const buckets = new Map();
  const push = (g, a, b, d) => {
    if (!buckets.has(g)) buckets.set(g, []);
    buckets.get(g).push(a, b, d);
  };
  for (let s = 0; s < prof.length - 1; s++) {
    const zc = (prof[s].z + prof[s + 1].z) / 2;
    for (let k = 0; k < R; k++) {
      const k2 = (k + 1) % R;
      const a = s * R + k;
      const b = s * R + k2;
      const cc = (s + 1) * R + k;
      const d = (s + 1) * R + k2;
      const g = classify ? classify(zc, ((k + 0.5) / R) * 360) : 0;
      push(g, a, b, cc);
      push(g, b, d, cc);
    }
  }
  const capG = classify ? classify(-99, 270) : 0;
  const lastBase = (prof.length - 1) * R;
  for (let k = 0; k < R; k++) {
    const k2 = (k + 1) % R;
    push(capG, iFront, lastBase + k, lastBase + k2);
    push(capG, iRear, k2, k);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (colorFn) geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const idx = [];
  const groups = [...buckets.keys()].sort((a, b) => a - b);
  for (const g of groups) {
    const start = idx.length;
    idx.push(...buckets.get(g));
    geo.addGroup(start, idx.length - start, g);
  }
  geo.setIndex(idx);
  geo.computeVertexNormals();

  /** z of the outer surface at (x, y), scanning from the front (dir = 1) or rear (dir = -1). */
  const surfaceZ = (x, y, dir = 1) => {
    const list = dir > 0 ? [...prof].reverse() : prof;
    for (let i = 0; i < list.length - 1; i++) {
      const p = list[i];
      const yc = (p.yb + p.yt) / 2;
      const hh = (p.yt - p.yb) / 2;
      const v = Math.pow(Math.abs(x) / p.hw, p.n) + Math.pow(Math.abs(y - yc) / hh, p.n);
      if (v <= 1) return p.z;
    }
    return list[list.length - 1].z;
  };
  /** Half width at z (for the arch discs). */
  const halfWidthAt = (z) => {
    let best = prof[0];
    for (const p of prof) if (Math.abs(p.z - z) < Math.abs(best.z - z)) best = p;
    return best.hw;
  };
  return { geo, surfaceZ, halfWidthAt };
}

/** Side-profile (z, y) polygon extruded across the car width, with soft bevels. */
export function profileExtrude(points, width, bevel = 0.015) {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: width - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 6,
  });
  g.translate(0, 0, bevel);
  g.rotateY(-Math.PI / 2); // (u, v, w) -> (x = -w, y = v, z = u)
  g.translate(width / 2, 0, 0);
  g.computeVertexNormals();
  return g;
}
