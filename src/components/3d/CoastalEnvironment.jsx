import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useSceneFx } from './sceneContext';
import { fbm, mulberry32, noise2, patchSway } from './proc';
import Ocean from './drive/Ocean';
import { makePoolTexture, makeRoadTextures, ROAD_W, TILE_LEN } from './drive/roadTextures';
import { PERIOD, ROAD, Z_MAX, Z_MIN, shoreX, smooth, terrainHeight, useDrive } from './drive/driveState';

/* ───────────────────────── geometry helpers ───────────────────────── */

/** Everything merged must share the same attribute set: position, normal, color. */
function prep(geo, colorFn) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  g.deleteAttribute('uv');
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    colorFn(c, pos.getX(i), pos.getY(i), pos.getZ(i));
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const solid = (hex) => {
  const k = new THREE.Color(hex);
  return (c) => c.copy(k);
};
const place = (g, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(sx, sy, sz),
  );
  g.applyMatrix4(m);
  return g;
};
const disposeAll = (...items) => items.forEach((i) => i?.dispose?.());

/** Content is generated for [0, PERIOD) and replicated across the scrolling range. */
function* chunks() {
  for (let c = -1; c <= 2; c++) {
    const o = c * PERIOD;
    if (o + PERIOD < Z_MIN || o > Z_MAX) continue;
    yield o;
  }
}

/* ───────────────────────── terrain (hills, road bed, beach) ───────────────────────── */
function buildTerrain() {
  const xs = [];
  for (let x = -124; x < -45; x += 6) xs.push(x);
  for (let x = -45; x < -12; x += 3) xs.push(x);
  for (let x = -12; x < -3.5; x += 1.2) xs.push(x);
  xs.push(-3.4, -2.6, 0, 3, 6.2);
  for (let x = 7; x <= 28; x += 1) xs.push(x);
  for (let x = 30.5; x <= 45; x += 2.5) xs.push(x);
  const zs = [];
  for (let z = Z_MIN; z <= Z_MAX + 0.01; z += 2) zs.push(z);
  const nx = xs.length;
  const nz = zs.length;
  const pos = new Float32Array(nx * nz * 3);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const o = (j * nx + i) * 3;
      pos[o] = xs[i];
      pos[o + 1] = terrainHeight(xs[i], zs[j]);
      pos[o + 2] = zs[j];
    }
  }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
  let k = 0;
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i;
      const b = a + 1;
      const c = a + nx;
      const d = c + 1;
      idx[k++] = a;
      idx[k++] = c;
      idx[k++] = b;
      idx[k++] = b;
      idx[k++] = c;
      idx[k++] = d;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();

  const nor = g.attributes.normal;
  const col = new Float32Array(nx * nz * 3);
  const c = new THREE.Color();
  const grassA = new THREE.Color('#5f9a36');
  const grassB = new THREE.Color('#a8a63e');
  const grassC = new THREE.Color('#3f6f33');
  const rock = new THREE.Color('#6c5d4d');
  const gravel = new THREE.Color('#8f8473');
  const bed = new THREE.Color('#6d665c');
  const sand = new THREE.Color('#efd5a8');
  const wet = new THREE.Color('#b99a72');
  const under = new THREE.Color('#7db3a8');
  const ice = new THREE.Color('#8d9a4c');
  for (let v = 0; v < nx * nz; v++) {
    const x = pos[v * 3];
    const y = pos[v * 3 + 1];
    const z = pos[v * 3 + 2];
    const ny = nor.getY(v);
    if (x < -3.45) {
      const d = -x - 3.4;
      const n = noise2(x * 0.06 + 9, z * 0.06);
      c.copy(grassA).lerp(grassB, smooth(0.35, 0.75, n)).lerp(grassC, smooth(0.5, 0.15, noise2(x * 0.11, z * 0.11 + 4)) * 0.8);
      c.lerp(grassC, smooth(6, 40, y) * 0.35);
      c.multiplyScalar(0.8 + 0.4 * noise2(x * 0.45 + 3, z * 0.45));
      c.lerp(grassB, smooth(0.62, 0.8, noise2(x * 0.19, z * 0.19 + 8)) * 0.5);
      c.lerp(rock.clone().multiplyScalar(0.8 + 0.3 * Math.sin(y * 6 + noise2(x * 0.3, z * 0.3) * 6)), smooth(0.78, 0.55, ny) * 0.85);
      c.lerp(gravel, smooth(1.6, 0.2, d) * 0.9);
    } else if (x <= 6.25) {
      c.copy(x < -2.5 ? gravel : bed);
    } else {
      const dx = x - shoreX(z);
      if (dx >= 0) c.copy(under);
      else {
        c.copy(sand).lerp(wet, smooth(-3.2, -0.2, dx));
        const verge = smooth(11.5, 7.0, x);
        c.lerp(ice, verge * (0.55 + 0.45 * noise2(x * 0.5, z * 0.3)));
        c.lerp(gravel, smooth(7.6, 6.3, x) * 0.7);
      }
    }
    col[v * 3] = c.r;
    col[v * 3 + 1] = c.g;
    col[v * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/* ───────────────────────── guard rail ───────────────────────── */
function buildRail() {
  const len = Z_MAX - Z_MIN;
  const outer = [];
  const inner = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = 0.46 + 0.3 * t;
    const x = -0.032 * Math.sin(t * Math.PI * 2) + 0.012;
    outer.push(new THREE.Vector2(x, y));
    inner.push(new THREE.Vector2(x - 0.026, y));
  }
  const shape = new THREE.Shape([...outer, ...inner.reverse()]);
  const rail = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false, steps: 1 });
  rail.translate(ROAD.right + 0.2, 0, Z_MIN);
  const parts = [prep(rail, solid('#c4cbd0'))];
  const post = new THREE.BoxGeometry(0.1, 0.9, 0.07);
  for (let z = Z_MIN + 1.5; z < Z_MAX; z += 3) {
    const g = post.clone();
    place(g, ROAD.right + 0.34, 0.12, z);
    parts.push(prep(g, (c, x, y) => c.set('#8d949a').multiplyScalar(0.7 + y * 0.35)));
    // reflector
    const r = new THREE.BoxGeometry(0.03, 0.07, 0.1);
    place(r, ROAD.right + 0.17, 0.62, z);
    parts.push(prep(r, solid(Math.round(z / 3) % 4 === 0 ? '#ffd24a' : '#c4cbd0')));
  }
  post.dispose();
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

/* ───────────────────────── palm tree ───────────────────────── */
function makePalmGeometry() {
  const parts = [];
  const H = 7.2;
  const bend = 1.1;
  const trunkPt = (t) => new THREE.Vector3(bend * t * t, H * t, 0.25 * t * t);
  const segs = 9;
  const tA = new THREE.Color('#8a6a49');
  const tB = new THREE.Color('#5d452d');
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const p0 = trunkPt(t0);
    const p1 = trunkPt(t1);
    const len = p0.distanceTo(p1);
    const g = new THREE.CylinderGeometry(0.17 - 0.07 * t1, 0.19 - 0.07 * t0, len, 7, 1, true);
    g.translate(0, len / 2, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
    g.applyQuaternion(q);
    g.translate(p0.x, p0.y, p0.z);
    parts.push(prep(g, (c) => c.copy(i % 2 ? tB : tA)));
  }
  const top = trunkPt(1);
  const rnd = mulberry32(5);
  const base = new THREE.Color('#2c6a2e');
  const tip = new THREE.Color('#9bc443');
  const n = 13;
  for (let f = 0; f < n; f++) {
    const L = 3.1 + rnd() * 0.9;
    const rows = 8;
    const pos = [];
    const colr = [];
    const idx = [];
    for (let r = 0; r <= rows; r++) {
      const s = r / rows;
      const x = L * s;
      const y = 1.35 * s - 2.9 * s * s;
      const wd = 0.5 * Math.pow(Math.sin(Math.PI * (s * 0.92 + 0.04)), 0.75);
      pos.push(x, y, -wd, x, y + wd * 0.22, 0, x, y, wd);
      const cc = base.clone().lerp(tip, Math.pow(s, 0.8));
      for (let k = 0; k < 3; k++) colr.push(cc.r, cc.g, cc.b);
      if (r < rows) {
        const a = r * 3;
        const b = a + 3;
        idx.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const ng = g.toNonIndexed();
    g.dispose();
    const yaw = (f / n) * Math.PI * 2 + rnd() * 0.3;
    const lift = -0.15 + rnd() * 0.6;
    place(ng, top.x, top.y + 0.1, top.z, 0, yaw, lift);
    parts.push(ng);
  }
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

/* ───────────────────────── street lamp / telephone pole ───────────────────────── */
function makeLampGeometry() {
  const parts = [];
  const metal = '#5e676f';
  const pole = new THREE.CylinderGeometry(0.07, 0.11, 6.6, 8);
  place(pole, 0, 3.3, 0);
  parts.push(prep(pole, solid(metal)));
  const arm = new THREE.BoxGeometry(2.1, 0.09, 0.09);
  place(arm, 1.0, 6.55, 0, 0, 0, -0.06);
  parts.push(prep(arm, solid(metal)));
  const head = new THREE.BoxGeometry(0.85, 0.12, 0.34);
  place(head, 2.05, 6.55, 0);
  parts.push(prep(head, solid('#3d444b')));
  const foot = new THREE.CylinderGeometry(0.16, 0.2, 0.3, 8);
  place(foot, 0, 0.15, 0);
  parts.push(prep(foot, solid('#48515a')));
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

const LAMP_X = ROAD.left - 0.55;
const LAMP_HEAD_X = LAMP_X + 2.05;
const LAMP_SPACING = 48;
const POLE_X = -5.3;
const POLE_H = 8.4;

function makePoleGeometry() {
  const parts = [];
  const wood = '#5b4632';
  const pole = new THREE.CylinderGeometry(0.1, 0.15, POLE_H, 7);
  place(pole, 0, POLE_H / 2, 0);
  parts.push(prep(pole, solid(wood)));
  const arm = new THREE.BoxGeometry(2.3, 0.1, 0.1);
  place(arm, 0, POLE_H - 0.5, 0);
  parts.push(prep(arm, solid(wood)));
  const arm2 = new THREE.BoxGeometry(1.7, 0.09, 0.09);
  place(arm2, 0, POLE_H - 1.35, 0);
  parts.push(prep(arm2, solid(wood)));
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

function buildWires() {
  const parts = [];
  const zs = [];
  for (let z = 36 - PERIOD; z < Z_MAX + LAMP_SPACING; z += LAMP_SPACING) zs.push(z);
  const offs = [-1.0, 0, 1.0];
  for (let i = 0; i < zs.length - 1; i++) {
    const y0 = terrainHeight(POLE_X, zs[i]) - 0.3 + POLE_H - 0.5;
    const y1 = terrainHeight(POLE_X, zs[i + 1]) - 0.3 + POLE_H - 0.5;
    for (const ox of offs) {
      const a = new THREE.Vector3(POLE_X + ox, y0, zs[i]);
      const b = new THREE.Vector3(POLE_X + ox, y1, zs[i + 1]);
      const mid = a.clone().lerp(b, 0.5);
      mid.y -= 1.1;
      const curve = new THREE.CatmullRomCurve3([a, mid, b]);
      const tube = new THREE.TubeGeometry(curve, 8, 0.016, 4, false);
      parts.push(prep(tube, solid('#1d2126')));
    }
  }
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged;
}

/* ───────────────────────── the scrolling world ───────────────────────── */
function RoadWorld() {
  const ds = useDrive();
  const fx = useSceneFx();
  const gl = useThree((s) => s.gl);
  const group = useRef();

  const stuff = useMemo(() => {
    const aniso = Math.min(16, gl.capabilities.getMaxAnisotropy());
    const tex = makeRoadTextures(aniso);
    const pool = makePoolTexture();

    const road = (() => {
      const w = ROAD_W;
      const g = new THREE.BufferGeometry();
      const v0 = Z_MIN / TILE_LEN;
      const v1 = Z_MAX / TILE_LEN;
      g.setAttribute(
        'position',
        new THREE.Float32BufferAttribute([ROAD.left, 0, Z_MIN, ROAD.right, 0, Z_MIN, ROAD.left, 0, Z_MAX, ROAD.right, 0, Z_MAX], 3),
      );
      g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, v0, 1, v0, 0, v1, 1, v1], 2));
      g.setIndex([0, 2, 1, 1, 2, 3]);
      void w;
      const mat = new THREE.MeshStandardMaterial({
        map: tex.map,
        roughnessMap: tex.roughness,
        bumpMap: tex.bump,
        bumpScale: 0.9,
        roughness: 1,
        metalness: 0,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      return { g, mat };
    })();

    const terrain = (() => {
      const g = buildTerrain();
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
      return { g, mat };
    })();

    const rail = (() => {
      const g = buildRail();
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.7, roughness: 0.38 });
      return { g, mat };
    })();

    const windU = { uTime: { value: 0 }, uWind: { value: 1 } };

    // palms: grouped in small groves along the beach, a few on the land side
    const palms = (() => {
      const g = makePalmGeometry();
      const mat = patchSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), windU, 0.0042);
      const items = [];
      const rnd = mulberry32(31);
      for (let grove = 0; grove < 11; grove++) {
        const gz = rnd() * PERIOD;
        const beachSide = grove < 8;
        const cnt = 2 + ((rnd() * 3) | 0);
        for (let i = 0; i < cnt; i++) {
          const z = gz + (rnd() - 0.5) * 16;
          let x;
          if (beachSide) {
            const sx = shoreX(z);
            x = 10.4 + rnd() * Math.max(1, sx - 6 - 10.4);
          } else x = -6.5 - rnd() * 5;
          items.push({ x, z, s: 0.8 + rnd() * 0.55, ry: rnd() * 6.28, lean: (rnd() - 0.5) * 0.12 });
        }
      }
      const total = items.length * 3;
      const im = new THREE.InstancedMesh(g, mat, total);
      const d = new THREE.Object3D();
      let n = 0;
      for (const o of chunks()) {
        for (const it of items) {
          const z = it.z + o;
          if (z < Z_MIN - 10 || z > Z_MAX + 10) continue;
          d.position.set(it.x, terrainHeight(it.x, it.z) - 0.2, z);
          d.rotation.set(it.lean, it.ry, 0);
          d.scale.setScalar(it.s);
          d.updateMatrix();
          im.setMatrixAt(n++, d.matrix);
        }
      }
      im.count = n;
      im.instanceMatrix.needsUpdate = true;
      im.castShadow = false;
      return { im, g, mat };
    })();

    // bushes and rocks
    const bushes = (() => {
      const base = new THREE.IcosahedronGeometry(1, 1);
      const g = prep(base, (c, x, y, z) => c.set('#35592f').lerp(new THREE.Color('#9cb04a'), smooth(-0.6, 1.0, y) * 0.7 + noise2(x * 3, z * 3) * 0.15));
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true });
      const rnd = mulberry32(77);
      const items = [];
      for (let i = 0; i < 110; i++) {
        const z = rnd() * PERIOD;
        const side = rnd();
        let x;
        if (side < 0.55) x = -4.4 - rnd() * 16;
        else {
          const sx = shoreX(z);
          x = 7.2 + rnd() * Math.max(1, (sx - 3 - 7.2) * 0.8);
        }
        items.push({ x, z, s: 0.5 + rnd() * rnd() * 1.6, ry: rnd() * 6, k: rnd() });
      }
      const im = new THREE.InstancedMesh(g, mat, items.length * 3);
      const d = new THREE.Object3D();
      const col = new THREE.Color();
      let n = 0;
      for (const o of chunks()) {
        for (const it of items) {
          const z = it.z + o;
          if (z < Z_MIN - 10 || z > Z_MAX + 10) continue;
          d.position.set(it.x, terrainHeight(it.x, it.z) + it.s * 0.15, z);
          d.rotation.set(0, it.ry, 0);
          d.scale.set(it.s * 1.3, it.s * 0.75, it.s * 1.1);
          d.updateMatrix();
          im.setMatrixAt(n, d.matrix);
          col.setHSL(0.2 + it.k * 0.06, 0.38, 0.55 + it.k * 0.35);
          im.setColorAt(n, col);
          n++;
        }
      }
      im.count = n;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      return { im, g, mat };
    })();

    const rocks = (() => {
      const g = prep(new THREE.IcosahedronGeometry(1, 0), (c, x, y) => c.set('#8d8378').multiplyScalar(0.7 + y * 0.25));
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true });
      const rnd = mulberry32(99);
      const items = [];
      for (let i = 0; i < 40; i++) {
        const z = rnd() * PERIOD;
        const x = rnd() < 0.5 ? -3.9 - rnd() * 9 : 7.4 + rnd() * 5;
        items.push({ x, z, s: 0.25 + rnd() * rnd() * 1.3, r: [rnd() * 3, rnd() * 3, rnd() * 3] });
      }
      const im = new THREE.InstancedMesh(g, mat, items.length * 3);
      const d = new THREE.Object3D();
      let n = 0;
      for (const o of chunks()) {
        for (const it of items) {
          const z = it.z + o;
          if (z < Z_MIN - 10 || z > Z_MAX + 10) continue;
          d.position.set(it.x, terrainHeight(it.x, it.z) + it.s * 0.1, z);
          d.rotation.set(...it.r);
          d.scale.set(it.s * 1.4, it.s * 0.8, it.s);
          d.updateMatrix();
          im.setMatrixAt(n++, d.matrix);
        }
      }
      im.count = n;
      im.instanceMatrix.needsUpdate = true;
      return { im, g, mat };
    })();

    // golden grass tufts on the hills (gives the slopes texture up close)
    const tufts = (() => {
      const blade = new THREE.ConeGeometry(0.045, 0.42, 4, 1);
      blade.translate(0, 0.21, 0);
      const parts = [];
      for (let i = 0; i < 5; i++) {
        const b = blade.clone();
        place(b, Math.cos(i * 2.4) * 0.1, 0, Math.sin(i * 2.4) * 0.1, (i - 2) * 0.12, i, (i % 2 ? 0.16 : -0.16));
        parts.push(prep(b, (c, x, y) => c.set('#8a7a35').lerp(new THREE.Color('#d9c565'), smooth(0, 0.42, y))));
      }
      blade.dispose();
      const g = mergeGeometries(parts);
      parts.forEach((p) => p.dispose());
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });
      const rnd = mulberry32(123);
      const items = [];
      for (let i = 0; i < 900; i++) {
        const z = rnd() * PERIOD;
        const x = rnd() < 0.9 ? -3.9 - Math.pow(rnd(), 1.5) * 34 : 7.2 + rnd() * 2.2;
        items.push({ x, z, s: 0.7 + rnd() * 1.1, ry: rnd() * 6 });
      }
      const im = new THREE.InstancedMesh(g, mat, items.length * 3);
      const d = new THREE.Object3D();
      const col = new THREE.Color();
      let n = 0;
      for (const o of chunks()) {
        for (const it of items) {
          const z = it.z + o;
          if (z < Z_MIN - 10 || z > Z_MAX + 10) continue;
          d.position.set(it.x, terrainHeight(it.x, it.z) - 0.05, z);
          d.rotation.set(0, it.ry, 0);
          d.scale.setScalar(it.s);
          d.updateMatrix();
          im.setMatrixAt(n, d.matrix);
          col.setHSL(0.13 + rnd() * 0.07, 0.4, 0.5 + rnd() * 0.35);
          im.setColorAt(n, col);
          n++;
        }
      }
      im.count = n;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      return { im, g, mat };
    })();

    // street lamps (body + emissive lens + light pool on the asphalt)
    const lamps = (() => {
      const g = makeLampGeometry();
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.5, roughness: 0.55 });
      const lensG = new THREE.BoxGeometry(0.7, 0.03, 0.26);
      const lensM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.48, 0.42), toneMapped: false });
      const poolG = new THREE.PlaneGeometry(1, 1);
      poolG.rotateX(-Math.PI / 2);
      const poolM = new THREE.MeshBasicMaterial({
        map: pool,
        color: new THREE.Color(1.0, 0.84, 0.6),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      });
      const zs = [];
      for (let z = 12 - PERIOD; z < Z_MAX; z += LAMP_SPACING) if (z > Z_MIN - 20) zs.push(z);
      const body = new THREE.InstancedMesh(g, mat, zs.length);
      const lens = new THREE.InstancedMesh(lensG, lensM, zs.length);
      const pools = new THREE.InstancedMesh(poolG, poolM, zs.length);
      const d = new THREE.Object3D();
      zs.forEach((z, i) => {
        d.position.set(LAMP_X, terrainHeight(LAMP_X, z) + 0.12, z);
        d.rotation.set(0, 0, 0);
        d.scale.set(1, 1, 1);
        d.updateMatrix();
        body.setMatrixAt(i, d.matrix);
        d.position.set(LAMP_HEAD_X, 6.47, z);
        d.updateMatrix();
        lens.setMatrixAt(i, d.matrix);
        d.position.set(LAMP_HEAD_X + 0.2, 0.03, z);
        d.scale.set(11, 1, 11);
        d.updateMatrix();
        pools.setMatrixAt(i, d.matrix);
      });
      return { body, lens, pools, g, mat, lensG, lensM, poolG, poolM };
    })();

    const poles = (() => {
      const g = makePoleGeometry();
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
      const zs = [];
      for (let z = 36 - PERIOD; z < Z_MAX + LAMP_SPACING; z += LAMP_SPACING) zs.push(z);
      const im = new THREE.InstancedMesh(g, mat, zs.length);
      const d = new THREE.Object3D();
      zs.forEach((z, i) => {
        d.position.set(POLE_X, terrainHeight(POLE_X, z) - 0.3, z);
        d.updateMatrix();
        im.setMatrixAt(i, d.matrix);
      });
      const wg = buildWires();
      const wm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 });
      return { im, g, mat, wg, wm };
    })();

    return { tex, pool, road, terrain, rail, palms, bushes, rocks, tufts, lamps, poles, windU };
  }, [gl]);

  useEffect(
    () => () => {
      const s = stuff;
      disposeAll(s.tex.map, s.tex.roughness, s.tex.bump, s.pool);
      disposeAll(s.road.g, s.road.mat, s.terrain.g, s.terrain.mat, s.rail.g, s.rail.mat);
      disposeAll(s.palms.g, s.palms.mat, s.bushes.g, s.bushes.mat, s.rocks.g, s.rocks.mat, s.tufts.g, s.tufts.mat);
      disposeAll(s.lamps.g, s.lamps.mat, s.lamps.lensG, s.lamps.lensM, s.lamps.poolG, s.lamps.poolM);
      disposeAll(s.poles.g, s.poles.mat, s.poles.wg, s.poles.wm);
      [s.palms.im, s.bushes.im, s.rocks.im, s.tufts.im, s.lamps.body, s.lamps.lens, s.lamps.pools, s.poles.im].forEach((m) => m.dispose());
    },
    [stuff],
  );

  const wetCol = useMemo(() => new THREE.Color(), []);
  const SNOW = useMemo(() => new THREE.Color('#bcd0e6'), []);
  useFrame((state) => {
    const g = group.current;
    if (g) g.position.z = -ds.scroll;
    const s = stuff;
    const wet = ds.wet;
    // wet asphalt: darker, much glossier
    s.road.mat.color.setScalar(1 - 0.42 * wet);
    s.road.mat.roughness = 1 - 0.8 * wet;
    s.road.mat.bumpScale = 0.9 * (1 - 0.7 * wet);
    s.road.mat.emissive.copy(SNOW).multiplyScalar(fx.snow * 0.2);
    s.terrain.mat.color.setScalar(1 - 0.28 * wet);
    s.terrain.mat.roughness = 1 - 0.3 * wet;
    s.terrain.mat.emissive.copy(SNOW).multiplyScalar(fx.snow * 0.22);
    s.windU.uTime.value = state.clock.elapsedTime;
    s.windU.uWind.value = (0.7 + fx.wind * 0.8) * (fx.reduced ? 0.4 : 1);
    // lamps
    const l = ds.lamps;
    wetCol.setRGB(0.5 + l * 5.5, 0.48 + l * 4.0, 0.42 + l * 2.2);
    s.lamps.lensM.color.copy(wetCol);
    s.lamps.poolM.opacity = l * 0.34;
    s.lamps.pools.visible = l > 0.01;
  });

  return (
    <group ref={group}>
      <mesh geometry={stuff.terrain.g} material={stuff.terrain.mat} />
      <mesh geometry={stuff.road.g} material={stuff.road.mat} receiveShadow />
      <mesh geometry={stuff.rail.g} material={stuff.rail.mat} />
      <primitive object={stuff.palms.im} />
      <primitive object={stuff.bushes.im} />
      <primitive object={stuff.rocks.im} />
      <primitive object={stuff.tufts.im} />
      <primitive object={stuff.lamps.body} />
      <primitive object={stuff.lamps.lens} />
      <primitive object={stuff.lamps.pools} />
      <primitive object={stuff.poles.im} />
      <mesh geometry={stuff.poles.wg} material={stuff.poles.wm} />
    </group>
  );
}

/* ───────────────────────── far hills + islands (static, fogged) ───────────────────────── */
function FarLand() {
  const { hills, islands } = useMemo(() => {
    const xs = [];
    for (let x = -126; x >= -760; x -= 22) xs.push(x);
    const zs = [];
    for (let z = -80; z <= 900; z += 28) zs.push(z);
    const nx = xs.length;
    const nz = zs.length;
    const pos = new Float32Array(nx * nz * 3);
    const col = new Float32Array(nx * nz * 3);
    const cA = new THREE.Color('#7b8e48');
    const cB = new THREE.Color('#5d7544');
    const c = new THREE.Color();
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const x = xs[i];
        const z = zs[j];
        const d = -x - 3.4;
        const base = ROAD.bed + 2.2 + 0.085 * Math.min(d, 140);
        const far = smooth(120, 330, d);
        const y = base + far * (60 + 70 * (fbm(x * 0.006, z * 0.006, 3) + 0.4)) + fbm(x * 0.02, z * 0.02, 3) * 14 * far;
        const o = (j * nx + i) * 3;
        pos[o] = x;
        pos[o + 1] = y;
        pos[o + 2] = z;
        c.copy(cA).lerp(cB, smooth(0.3, 0.7, noise2(x * 0.012, z * 0.012)));
        col[o] = c.r;
        col[o + 1] = c.g;
        col[o + 2] = c.b;
      }
    }
    const idx = [];
    for (let j = 0; j < nz - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const a = j * nx + i;
        idx.push(a, a + 1, a + nx, a + 1, a + nx + 1, a + nx);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: false });

    const ig = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    const im = new THREE.MeshStandardMaterial({ color: '#4d6a5a', roughness: 1, flatShading: true });
    return { hills: { g, mat }, islands: { g: ig, mat: im } };
  }, []);
  useEffect(
    () => () => {
      hills.g.dispose();
      hills.mat.dispose();
      islands.g.dispose();
      islands.mat.dispose();
    },
    [hills, islands],
  );
  return (
    <group>
      <mesh geometry={hills.g} material={hills.mat} />
      <mesh geometry={islands.g} material={islands.mat} position={[520, WATER_Y_ISLAND, 640]} scale={[190, 26, 80]} />
      <mesh geometry={islands.g} material={islands.mat} position={[760, WATER_Y_ISLAND, 380]} scale={[150, 38, 100]} />
      <mesh geometry={islands.g} material={islands.mat} position={[380, WATER_Y_ISLAND, 820]} scale={[120, 16, 60]} />
    </group>
  );
}
const WATER_Y_ISLAND = -1.5;

/* ───────────────────────── seagulls over the surf ───────────────────────── */
function Seagulls({ count = 7 }) {
  const ds = useDrive();
  const fx = useSceneFx();
  const group = useRef();
  const { geo, mat, birds } = useMemo(() => {
    const wing = new THREE.PlaneGeometry(0.7, 0.2, 2, 1);
    wing.rotateX(-Math.PI / 2);
    wing.translate(0.35, 0, 0);
    const mat = new THREE.MeshBasicMaterial({ color: '#f3efe6', side: THREE.DoubleSide, toneMapped: true });
    const rnd = mulberry32(8);
    const birds = Array.from({ length: count }, (_, i) => ({
      ph: rnd() * 6.28,
      r: 22 + rnd() * 30,
      h: 7 + rnd() * 9,
      sp: 0.08 + rnd() * 0.06,
      cz: 40 + i * 25,
      cx: 30 + rnd() * 25,
    }));
    return { geo: wing, mat, birds };
  }, [count]);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  useFrame((state) => {
    const g = group.current;
    if (!g) return;
    const vis = (1 - ds.night) * (1 - fx.skyMix) > 0.2;
    g.visible = vis;
    if (!vis) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      const bird = g.children[i];
      const a = t * b.sp + b.ph;
      bird.position.set(b.cx + Math.sin(a) * b.r, b.h + Math.sin(t * 1.3 + b.ph) * 0.6, b.cz + Math.cos(a) * b.r * 0.8);
      bird.rotation.y = -a + Math.PI;
      const flap = Math.sin(t * 5 + b.ph) * 0.5;
      bird.children[0].rotation.z = flap;
      bird.children[1].rotation.z = -flap;
    }
  });
  return (
    <group ref={group}>
      {birds.map((b, i) => (
        <group key={i} scale={1.5}>
          <mesh geometry={geo} material={mat} />
          <mesh geometry={geo} material={mat} scale={[-1, 1, 1]} />
        </group>
      ))}
    </group>
  );
}

export default function CoastalEnvironment() {
  return (
    <>
      <RoadWorld />
      <FarLand />
      <Ocean />
      <Seagulls />
    </>
  );
}

