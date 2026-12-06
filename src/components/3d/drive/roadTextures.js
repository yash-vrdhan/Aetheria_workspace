import * as THREE from 'three';
import { mulberry32 } from '../proc';
import { ROAD } from './driveState';

/** Road mesh footprint: x from ROAD.left to ROAD.right (8.8 m), one texture tile = 9 m of road. */
export const ROAD_W = ROAD.right - ROAD.left;
export const TILE_LEN = 9;

const px = (x, W) => ((x - ROAD.left) / ROAD_W) * W;

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * Procedural asphalt: colour map (worn tarmac, wheel paths, edge + dashed centre lines),
 * roughness map (polished wheel paths, rough blotches) and a fine-grain bump map.
 */
export function makeRoadTextures(anisotropy = 8) {
  const W = 512;
  const H = 512;
  const rnd = mulberry32(2024);

  const color = canvas(W, H);
  const cx = color.getContext('2d');
  cx.fillStyle = '#2d2f35';
  cx.fillRect(0, 0, W, H);
  // shoulders a touch lighter / older
  cx.fillStyle = 'rgba(120,115,105,0.10)';
  cx.fillRect(0, 0, px(ROAD.laneEdgeL, W), H);
  cx.fillRect(px(ROAD.laneEdgeR, W), 0, W - px(ROAD.laneEdgeR, W), H);
  // large soft blotches
  for (let i = 0; i < 90; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = 25 + rnd() * 70;
    const g = cx.createRadialGradient(x, y, 0, x, y, r);
    const dark = rnd() < 0.5;
    g.addColorStop(0, dark ? 'rgba(0,0,0,0.05)' : 'rgba(150,150,160,0.03)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    cx.fillStyle = g;
    for (const oy of [-H, 0, H]) {
      cx.save();
      cx.translate(0, oy);
      cx.fillRect(x - r, y - r, r * 2, r * 2);
      cx.restore();
    }
  }
  // darker wheel paths (both lanes)
  for (const lane of [0, 3.6]) {
    for (const off of [-0.82, 0.82]) {
      const x = px(lane + off, W);
      const g = cx.createLinearGradient(x - 22, 0, x + 22, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, 'rgba(8,8,12,0.28)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      cx.fillStyle = g;
      cx.fillRect(x - 22, 0, 44, H);
    }
  }
  // aggregate speckle
  for (let i = 0; i < 16000; i++) {
    const v = rnd();
    const s = rnd() < 0.1 ? 2 : 1;
    cx.fillStyle = v < 0.5 ? `rgba(0,0,0,${0.15 + rnd() * 0.2})` : `rgba(190,190,200,${0.05 + rnd() * 0.12})`;
    cx.fillRect(rnd() * W, rnd() * H, s, s);
  }
  // tar crack seams
  cx.strokeStyle = 'rgba(8,8,10,0.55)';
  cx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    let x = rnd() * W;
    let y = rnd() * H;
    cx.beginPath();
    cx.moveTo(x, y);
    for (let j = 0; j < 8; j++) {
      x += (rnd() - 0.5) * 40;
      y += 10 + rnd() * 22;
      cx.lineTo(x, y);
    }
    cx.stroke();
  }
  // lane markings (kept in a separate pass so wear can be added after)
  const lw = (0.16 / ROAD_W) * W;
  const paintLine = (x0, w, y0, y1, style) => {
    cx.fillStyle = style;
    cx.fillRect(px(x0, W), y0, w, y1 - y0);
  };
  const white = 'rgba(232,232,222,0.94)';
  const yellow = 'rgba(244,196,48,0.95)';
  paintLine(ROAD.laneEdgeL + 0.12, lw, 0, H, white);
  paintLine(ROAD.laneEdgeR - 0.28, lw, 0, H, white);
  const dash = (3 / TILE_LEN) * H;
  paintLine(ROAD.centre - 0.08, lw, 20, 20 + dash, yellow);
  // paint wear: speckle the markings with asphalt
  for (let i = 0; i < 2600; i++) {
    cx.fillStyle = `rgba(45,47,53,${0.35 + rnd() * 0.5})`;
    const s = 1 + rnd() * 2;
    cx.fillRect(rnd() * W, rnd() * H, s, s);
  }
  // keep wheel paths over the lines subtle but present
  const map = new THREE.CanvasTexture(color);
  map.colorSpace = THREE.SRGBColorSpace;

  // roughness (G channel): polished wheel paths, rough patches
  const rough = canvas(W, H);
  const rx = rough.getContext('2d');
  rx.fillStyle = 'rgb(224,224,224)';
  rx.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = 20 + rnd() * 80;
    const g = rx.createRadialGradient(x, y, 0, x, y, r);
    const l = rnd() < 0.55;
    g.addColorStop(0, l ? 'rgba(120,120,120,0.55)' : 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    rx.fillStyle = g;
    for (const oy of [-H, 0, H]) {
      rx.save();
      rx.translate(0, oy);
      rx.fillRect(x - r, y - r, r * 2, r * 2);
      rx.restore();
    }
  }
  for (const lane of [0, 3.6]) {
    for (const off of [-0.82, 0.82]) {
      const x = px(lane + off, W);
      const g = rx.createLinearGradient(x - 24, 0, x + 24, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, 'rgba(90,90,90,0.55)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      rx.fillStyle = g;
      rx.fillRect(x - 24, 0, 48, H);
    }
  }
  rx.fillStyle = 'rgb(255,255,255)';
  rx.fillRect(px(ROAD.laneEdgeL + 0.12, W), 0, lw, H);
  rx.fillRect(px(ROAD.laneEdgeR - 0.28, W), 0, lw, H);
  rx.fillRect(px(ROAD.centre - 0.08, W), 20, lw, dash);
  const roughness = new THREE.CanvasTexture(rough);

  // fine bump grain
  const bump = canvas(256, 256);
  const bx = bump.getContext('2d');
  bx.fillStyle = 'rgb(128,128,128)';
  bx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 14000; i++) {
    const v = (rnd() * 255) | 0;
    bx.fillStyle = `rgba(${v},${v},${v},0.55)`;
    bx.fillRect(rnd() * 256, rnd() * 256, 1 + (rnd() < 0.3 ? 1 : 0), 1 + (rnd() < 0.3 ? 1 : 0));
  }
  const bumpTex = new THREE.CanvasTexture(bump);

  for (const t of [map, roughness]) {
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = anisotropy;
  }
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;
  bumpTex.anisotropy = anisotropy;
  // bump tile repeats so that it also divides the 9 m period: 4.4 m wide, 4.5 m long
  bumpTex.repeat.set(2, 2);
  return { map, roughness, bump: bumpTex };
}

/** Soft radial light pool (additive decal under street lamps). */
export function makePoolTexture() {
  const c = canvas(128, 128);
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.32)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
