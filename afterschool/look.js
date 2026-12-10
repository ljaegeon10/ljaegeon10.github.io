// Afterbell: how things look. The island (half-metre voxels, merged into a few meshes so a tablet keeps up),
// the bell tower and the buildings, the sea, the storm, the five classes and what lies on the ground.
// game.js runs the round; this file only builds things to draw.
import * as THREE from 'three';

const C = new THREE.Color();
const col = (h) => C.setHex(h);
export function rand(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ------------------------------------------------------------------------------------------ voxel builder
// boxes become one geometry with a colour per vertex (no bottom faces unless asked: nobody looks there)
const FACES = [
  [[1, 0, 0], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], 0.86],
  [[-1, 0, 0], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], 0.86],
  [[0, 1, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], 1.0],
  [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], 0.93],
  [[0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], 0.93],
  [[0, -1, 0], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]], 0.7],
];
export class Vox {
  constructor() { this.p = []; this.n = []; this.c = []; }
  /** a box centred at x,y,z; ry turns it about the vertical; rx tilts it about x (after ry) */
  box(x, y, z, w, h, d, hex, ry = 0, bottom = false, rx = 0) {
    col(hex);
    const r = C.r, g = C.g, b = C.b;
    const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
    const T = (px, py, pz) => { // tilt about x, then turn about y
      const y2 = py * cx - pz * sx, z2 = py * sx + pz * cx;
      return [px * cy + z2 * sy, y2, -px * sy + z2 * cy];
    };
    for (let f = 0; f < (bottom ? 6 : 5); f++) {
      const [nl, cs, shade] = FACES[f];
      const n = T(nl[0], nl[1], nl[2]);
      const q = cs.map(([a, bb, cc]) => { const v = T(a * w / 2, bb * h / 2, cc * d / 2); return [v[0] + x, v[1] + y, v[2] + z]; });
      for (const i of [0, 1, 2, 0, 2, 3]) {
        this.p.push(q[i][0], q[i][1], q[i][2]);
        this.n.push(n[0], n[1], n[2]);
        this.c.push(r * shade, g * shade, b * shade);
      }
    }
    return this;
  }
  /** a flat quad from four corners (for the ground) */
  quad(a, b2, c2, d2, nrm, hex, shade = 1) {
    col(hex);
    const pts = [a, b2, c2, a, c2, d2];
    for (const q of pts) { this.p.push(q[0], q[1], q[2]); this.n.push(nrm[0], nrm[1], nrm[2]); this.c.push(C.r * shade, C.g * shade, C.b * shade); }
  }
  get empty() { return this.p.length === 0; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    return g;
  }
}
export const SOLID = new THREE.MeshLambertMaterial({ vertexColors: true });
export const GLOW = new THREE.MeshBasicMaterial({ vertexColors: true });
const mix = (a, b, k) => { const ca = new THREE.Color(a), cb = new THREE.Color(b); return ca.lerp(cb, k).getHex(); };
const vary = (hex, rnd, amt = 0.06) => { const c = new THREE.Color(hex); const k = 1 + (rnd() - 0.5) * 2 * amt; c.r *= k; c.g *= k; c.b *= k; return c.getHex(); };

// ------------------------------------------------------------------------------------------ palette
export const PAL = {
  grass: [0x5f7b40, 0x57733b, 0x678346, 0x71864a], path: 0x857058, stone: [0xa7a091, 0x989183], grout: 0x6d685e,
  concrete: [0x9e9b94, 0x93908a], sand: [0xd6c08f, 0xcbb482], wetsand: 0xa8956c, dirt: 0x6e5641, rock: 0x625d57,
  bronze: 0x9c6a34, verdigris: 0x4f9a8b, sky: 0x4c6788, horizon: 0xe2bf95, fog: 0xb4ada3,
};

// a smooth noise for the ground
function noise2(seed) {
  const h = (i, j) => { let n = (i * 374761393 + j * 668265263 + seed * 1442695041) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const s = (t) => t * t * (3 - 2 * t);
  return (x, z) => {
    const i = Math.floor(x), j = Math.floor(z), fx = s(x - i), fz = s(z - j);
    const a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), d = h(i + 1, j + 1);
    return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
  };
}

// ------------------------------------------------------------------------------------------ the island
const CELL = 0.5;
export function buildIsland(map, scene) {
  const R = map.R;
  const rnd = rand(20261210);
  const n1 = noise2(3), n2 = noise2(11);
  const span = Math.ceil((R + 3) / CELL);
  const N = span * 2;
  const H = new Float32Array(N * N).fill(-9);   // top of each cell (-9: sea)
  const K = new Array(N * N);                     // what it is: its colour
  const q8 = (v) => Math.round(v * 8) / 8;
  const near = (x, z, pad) => map.b.some(([bx, bz, hw, hd]) => Math.abs(x - bx) < hw + pad && Math.abs(z - bz) < hd + pad);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = (i - span + 0.5) * CELL, z = (j - span + 0.5) * CELL, d = Math.hypot(x, z);
    if (d > R + 2.6) continue;
    const n = n1(x / 6, z / 6), m = n2(x * 0.9, z * 0.9);
    let h = 0, c;
    if (d > R - 2.0) {                       // the beach going down into the sea
      h = -0.125 * Math.floor((d - (R - 2.0)) / 0.55 + 1);
      c = h < -0.3 ? PAL.wetsand : PAL.sand[m > 0.5 ? 0 : 1];
    } else if (Math.hypot(x, z - 3) < 5.6) { // flagstones round the bell tower
      const tx = Math.floor(x + 0.25), tz = Math.floor(z - 3 + 0.25);
      c = ((tx + tz) & 1) ? PAL.stone[0] : PAL.stone[1];
      if (Math.abs(((x + 0.25) % 1 + 1) % 1 - 0.5) > 0.49 || m > 0.86) c = PAL.grout;
      h = 0.0625;
    } else if (Math.abs(x) < 9.6 && z < -10 && z > -19.6) { // the archive's forecourt
      c = PAL.concrete[(Math.floor(x / 2) + Math.floor(z / 2)) & 1];
    } else if (Math.abs(Math.hypot(x, z) - 19) < 0.95 || (Math.abs(x) < 0.95 && z > -10 && z < -2) || (Math.abs(x) < 0.95 && z > 8) || (Math.abs(z - 7) < 0.95 && Math.abs(x) > 5.2)) {
      c = mix(PAL.path, PAL.dirt, m * 0.5); h = -0.0625;
    } else {
      const hill = near(x, z, 2.2) ? 0 : Math.max(0, n - 0.45) * 0.9;
      h = q8(hill);
      c = n > 0.62 ? PAL.grass[3] : PAL.grass[m < 0.33 ? 1 : m < 0.66 ? 0 : 2];
      if (d > R - 4.5 && m > 0.78) c = PAL.rock;
    }
    H[i * N + j] = h; K[i * N + j] = vary(c, rnd, 0.022);
  }
  const at = (i, j) => (i < 0 || j < 0 || i >= N || j >= N) ? -9 : H[i * N + j];
  const ground = new Vox();
  const BOT = -3.2;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const h = H[i * N + j];
    if (h === -9) continue;
    const x0 = (i - span) * CELL, z0 = (j - span) * CELL, x1 = x0 + CELL, z1 = z0 + CELL, c = K[i * N + j];
    ground.quad([x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], [0, 1, 0], c);
    for (const [di, dj, a, b2, nrm] of [[1, 0, [x1, z1], [x1, z0], [1, 0, 0]], [-1, 0, [x0, z0], [x0, z1], [-1, 0, 0]], [0, 1, [x0, z1], [x1, z1], [0, 0, 1]], [0, -1, [x1, z0], [x0, z0], [0, 0, -1]]]) {
      let lo = at(i + di, j + dj);
      if (lo === -9) lo = BOT;
      if (lo >= h) continue;
      // the side: the top colour for a step, earth and then rock further down
      const mid = Math.max(lo, h - 0.25);
      ground.quad([a[0], mid, a[1]], [b2[0], mid, b2[1]], [b2[0], h, b2[1]], [a[0], h, a[1]], nrm, c, 0.82);
      if (mid > lo) {
        const m2 = Math.max(lo, mid - 0.9);
        ground.quad([a[0], m2, a[1]], [b2[0], m2, b2[1]], [b2[0], mid, b2[1]], [a[0], mid, a[1]], nrm, PAL.dirt, 0.8);
        if (m2 > lo) ground.quad([a[0], lo, a[1]], [b2[0], lo, b2[1]], [b2[0], m2, b2[1]], [a[0], m2, a[1]], nrm, PAL.rock, 0.75);
      }
    }
  }
  const groundMesh = new THREE.Mesh(ground.geometry(), SOLID);
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  const groundH = (x, z) => {
    const i = Math.floor(x / CELL + span), j = Math.floor(z / CELL + span);
    const h = at(i, j);
    return h === -9 ? -0.35 : Math.max(-0.3, h);
  };

  // everything standing on it, in one solid mesh and one glowing one
  const V = new Vox(), L = new Vox();
  // grass tufts, flowers, pebbles
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const h = H[i * N + j], c = K[i * N + j];
    if (h === -9) continue;
    const x = (i - span + 0.5) * CELL, z = (j - span + 0.5) * CELL;
    const isGrass = PAL.grass.some((g) => Math.abs(((c >> 8) & 255) - ((g >> 8) & 255)) < 20 && ((c >> 8) & 255) > 110 && (c & 255) < 90);
    const r1 = rnd();
    if (isGrass && r1 < 0.11 && !near(x, z, 0.4)) {
      for (let k = 0; k < 3; k++) {
        const bh = 0.05 + rnd() * 0.11;
        V.box(x + (rnd() - 0.5) * 0.4, h + bh / 2, z + (rnd() - 0.5) * 0.4, 0.05, bh, 0.05, vary(rnd() > 0.5 ? 0x506f36 : 0x6c8a47, rnd, 0.1));
      }
      if (rnd() < 0.08) V.box(x, h + 0.2, z, 0.07, 0.07, 0.07, rnd() > 0.5 ? 0xe8e2cf : 0xd9b84a);
    } else if (h < 0 && h > -0.3 && r1 < 0.05) {
      V.box(x + (rnd() - 0.5) * 0.3, h + 0.03, z + (rnd() - 0.5) * 0.3, 0.1, 0.06, 0.08, vary(0x8c857a, rnd, 0.1), rnd() * 3);
    }
  }
  for (const [x, z, r, kind] of map.c) {
    const y = groundH(x, z);
    if (kind === 'tree') (rnd() < 0.6 ? pine : oak)(V, x, y, z, r, rnd);
    else boulder(V, x, y, z, r, rnd);
  }
  for (const [x, z, hw, hd, h, kind] of map.b) building(V, L, x, z, hw, hd, h, kind, rnd);
  const props = new THREE.Mesh(V.geometry(), SOLID);
  props.castShadow = true; props.receiveShadow = true;
  const glow = new THREE.Mesh(L.geometry(), GLOW);
  scene.add(props, glow);

  // the sea, the sky, the storm
  const sea = makeSea(R);
  scene.add(sea, makeSky());
  const zone = makeZone(R);
  scene.add(zone.wall, zone.next, zone.shade);
  return { groundH, zone, sea, animate(t) { sea.material.uniforms.t.value = t; zone.wall.material.uniforms.t.value = t; zone.shade.material.uniforms.t.value = t; } };
}

function pine(V, x, y, z, r, rnd) {
  const trunk = 0x5b4636;
  V.box(x, y + 0.6, z, 0.26, 1.2, 0.26, trunk);
  const tiers = [[2.5, 0.5], [2.0, 0.5], [1.5, 0.48], [1.0, 0.46], [0.55, 0.4]];
  let yy = y + 1.0;
  tiers.forEach(([s, th], k) => {
    const w = s * r * 1.05;
    const c = vary(k % 2 ? 0x34553a : 0x3c6141, rnd, 0.06);
    V.box(x, yy + th / 2, z, w, th, w, c, k % 2 ? 0.785 : 0);
    // a few needles sticking out
    for (let n = 0; n < 3; n++) { const a = rnd() * Math.PI * 2; V.box(x + Math.cos(a) * w * 0.52, yy + th * 0.3, z + Math.sin(a) * w * 0.52, 0.18, 0.16, 0.18, vary(0x2f4d34, rnd, 0.1)); }
    yy += th * 0.82;
  });
  V.box(x, yy + 0.2, z, 0.2, 0.4, 0.2, 0x2f4d34);
}
function oak(V, x, y, z, r, rnd) {
  V.box(x, y + 0.75, z, 0.3, 1.5, 0.3, 0x5e4a38);
  V.box(x + 0.25, y + 1.3, z, 0.5, 0.14, 0.14, 0x5e4a38);
  const n = 11;
  for (let k = 0; k < n; k++) {
    const a = rnd() * Math.PI * 2, d = rnd() * r * 0.9, s = 0.55 + rnd() * 0.55;
    V.box(x + Math.cos(a) * d, y + 1.75 + rnd() * 0.9, z + Math.sin(a) * d, s, s * 0.85, s, vary(rnd() > 0.5 ? 0x5b7d3c : 0x6a8c43, rnd, 0.08), rnd() * 0.6);
  }
  V.box(x, y + 2.15, z, r * 1.7, 0.9, r * 1.7, 0x587a3a, 0.3);
}
function boulder(V, x, y, z, r, rnd) {
  const n = 3 + Math.floor(rnd() * 3);
  for (let k = 0; k < n; k++) {
    const s = r * (0.7 + rnd() * 0.6);
    const a = rnd() * Math.PI * 2, d = k ? r * 0.45 : 0;
    V.box(x + Math.cos(a) * d, y + s * 0.4, z + Math.sin(a) * d, s * 1.3, s * 0.8, s * 1.1, vary(k ? 0x7b766e : 0x868077, rnd, 0.07), rnd() * 3);
  }
  V.box(x, y + r * 0.82, z, r * 0.9, 0.08, r * 0.8, 0x5f7f3e, rnd() * 3);
}

// ------------------------------------------------------------------------------------------ buildings
function building(V, L, x, z, hw, hd, h, kind, rnd) {
  const W = hw * 2, D = hd * 2;
  if (kind === 'school') archive(V, L, x, z, W, D, h, rnd);
  else if (kind === 'gym') hangar(V, L, x, z, W, D, h);
  else if (kind === 'shop') relay(V, L, x, z, W, D, h);
  else if (kind === 'wall') barrier(V, x, z, W, D, h);
  else if (kind === 'slide') bellTower(V, L, x, z, W, D);
  else crates(V, L, x, z, W, D, h, rnd);
}
function archive(V, L, x, z, W, D, h, rnd) {
  const wall = 0xb3ad9f, trim = 0x8d887d, dark = 0x1f2a35;
  V.box(x, 0.25, z, W + 0.3, 0.5, D + 0.3, 0x6c685f);
  V.box(x, h / 2, z, W, h, D, wall);
  V.box(x, h + 0.15, z, W + 0.4, 0.3, D + 0.4, trim);
  V.box(x, h + 0.45, z, W + 0.2, 0.3, D + 0.2, wall);
  V.box(x, h + 0.62, z, W - 0.2, 0.04, D - 0.2, 0x55534d);
  // pilasters and two rows of windows on the long sides
  const n = Math.round(W / 1.4);
  for (const side of [1, -1]) {
    const fz = z + side * (D / 2 + 0.04);
    for (let k = 0; k <= n; k++) V.box(x - W / 2 + k * (W / n), h / 2, fz, 0.26, h, 0.1, trim);
    for (let k = 0; k < n; k++) for (let row = 0; row < 2; row++) {
      const wx = x - W / 2 + (k + 0.5) * (W / n), wy = 1.5 + row * 1.9;
      if (side === 1 && row === 0 && Math.abs(wx - x) < 1.2) continue;
      V.box(wx, wy - 0.55, fz, W / n - 0.3, 0.1, 0.16, trim);
      if (rnd() < 0.3) { L.box(wx, wy, fz, W / n - 0.5, 0.9, 0.06, rnd() < 0.6 ? 0xe08f3c : 0xd8a25a); V.box(wx, wy, fz + Math.sign(fz - z) * 0.02, 0.06, 0.9, 0.07, 0x3b3833); V.box(wx, wy + 0.1, fz + Math.sign(fz - z) * 0.02, W / n - 0.5, 0.05, 0.07, 0x3b3833); }
      else V.box(wx, wy, fz, W / n - 0.5, 0.9, 0.06, dark);
    }
  }
  // the entrance (facing the bell tower) under a canopy
  const fz = z + D / 2;
  V.box(x, 1.1, fz + 0.04, 1.7, 2.2, 0.1, 0x3a3f45);
  L.box(x, 2.32, fz + 0.1, 1.5, 0.06, 0.04, 0xffd9a0);
  V.box(x, 2.6, fz + 0.55, 2.8, 0.14, 1.1, trim);
  V.box(x - 1.3, 1.3, fz + 1.0, 0.14, 2.6, 0.14, 0x55534d);
  V.box(x + 1.3, 1.3, fz + 1.0, 0.14, 2.6, 0.14, 0x55534d);
  // on the roof: plant, vents, a mast with a light
  V.box(x - 3.5, h + 1.05, z - 0.3, 1.6, 0.9, 1.2, 0x7e7b74);
  V.box(x - 3.5, h + 1.55, z - 0.3, 1.2, 0.1, 0.8, 0x5c5a55);
  for (let k = 0; k < 3; k++) V.box(x + 0.5 + k * 0.9, h + 0.85, z + 0.6, 0.5, 0.5, 0.5, 0x8a877f);
  V.box(x + 4.2, h + 2.2, z - 0.5, 0.12, 3.2, 0.12, 0x4a4b4d);
  V.box(x + 4.2, h + 1.4, z - 0.5, 0.7, 0.06, 0.06, 0x4a4b4d);
  L.box(x + 4.2, h + 3.85, z - 0.5, 0.16, 0.16, 0.16, 0xff5a3c);
}
function hangar(V, L, x, z, W, D, h) {
  const a = 0x6f7880, b = 0x626b73;
  V.box(x, h / 2, z, W, h, D, a);
  for (let k = 0; k * 0.4 < W; k++) {   // ribs along the long walls
    V.box(x - W / 2 + k * 0.4 + 0.2, h / 2, z + D / 2 + 0.04, 0.12, h, 0.08, k % 2 ? a : b);
    V.box(x - W / 2 + k * 0.4 + 0.2, h / 2, z - D / 2 - 0.04, 0.12, h, 0.08, k % 2 ? a : b);
  }
  // an arched roof in steps
  for (let k = 0; k < 4; k++) V.box(x, h + 0.15 + k * 0.28, z, W + 0.3, 0.3, D + 0.3 - k * 1.25, k % 2 ? 0x8b939b : 0x7d858d);
  // the big door, facing the middle
  const dx = x - W / 2 - 0.05;
  V.box(dx, 1.6, z, 0.1, 3.2, D * 0.62, 0x4c5258);
  for (let k = 1; k < 5; k++) V.box(dx - 0.02, k * 0.64, z, 0.06, 0.05, D * 0.62, 0x3c4146);
  for (let k = 0; k < 8; k++) V.box(dx - 0.03, 0.15, z - D * 0.31 + (k + 0.5) * D * 0.62 / 8, 0.06, 0.3, D * 0.62 / 8, k % 2 ? 0x2a2a2a : 0xd9a13a);
  L.box(dx - 0.1, 3.5, z, 0.1, 0.12, 1.2, 0xffd9a0);
}
function relay(V, L, x, z, W, D, h) {
  const c = 0x8b877f;
  V.box(x, h / 2, z, W, h, D, c);
  V.box(x, h + 0.12, z, W + 0.2, 0.24, D + 0.2, 0x6f6b64);
  V.box(x, 1.0, z + D / 2 + 0.03, 0.9, 2.0, 0.06, 0x3a3f45);
  L.box(x, 2.15, z + D / 2 + 0.06, 0.6, 0.05, 0.03, 0x7fe0d0);
  V.box(x + 0.6, h + 0.45, z - 0.2, 1.6, 0.06, 1.0, 0x26324a, 0, false, -0.35);
  V.box(x - 0.9, h + 2.2, z + 0.4, 0.12, 4.2, 0.12, 0x4a4b4d);
  V.box(x - 0.9, h + 3.4, z + 0.75, 0.9, 0.9, 0.08, 0xc9c6bf, 0.3, false, -0.5);
  L.box(x - 0.9, h + 4.35, z + 0.4, 0.16, 0.16, 0.16, 0xff5a3c);
}
function barrier(V, x, z, W, D, h) {
  const alongX = W >= D, len = alongX ? W : D, thick = alongX ? D : W;
  const n = Math.max(1, Math.round(len / 1.2)), seg = len / n;
  for (let k = 0; k < n; k++) {
    const o = -len / 2 + (k + 0.5) * seg;
    const px = alongX ? x + o : x, pz = alongX ? z : z + o;
    const sw = alongX ? seg - 0.06 : thick, sd = alongX ? thick : seg - 0.06;
    V.box(px, 0.2, pz, alongX ? sw : sw + 0.24, 0.4, alongX ? sd + 0.24 : sd, 0x9d988e);
    V.box(px, 0.4 + (h - 0.4) / 2, pz, sw, h - 0.4, sd, 0xa7a297);
    V.box(px, h - 0.18, pz, alongX ? sw + 0.01 : sw + 0.02, 0.12, alongX ? sd + 0.02 : sd + 0.01, k % 2 ? 0xd29a35 : 0x2d2d2d);
  }
}
function bellTower(V, L, x, z, W, D) {
  const s1 = 0x9c968a, s2 = 0x8a8478, bronze = 0x9c6a34, verd = 0x4f9a8b;
  V.box(x, 0.08, z, W + 1.6, 0.16, D + 1.6, 0x7c776d);
  V.box(x, 0.3, z, W + 0.6, 0.3, D + 0.6, s2);
  for (let k = 0; k < 4; k++) V.box(x, 0.6 + k * 0.32, z, W - (k % 2) * 0.06, 0.3, D - ((k + 1) % 2) * 0.06, k % 2 ? s1 : s2);
  V.box(x, 1.95, z, W + 0.2, 0.2, D + 0.2, 0x77726a);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (let k = 0; k < 6; k++) V.box(x + sx * (W / 2 - 0.25), 2.25 + k * 0.5, z + sz * (D / 2 - 0.25), 0.5 - (k % 2) * 0.06, 0.5, 0.5 - ((k + 1) % 2) * 0.06, k % 2 ? s1 : s2);
  }
  // the bell
  const by = 4.6;
  V.box(x, by + 0.35, z, 0.18, 0.3, 0.18, 0x5b4a33);
  V.box(x, by + 0.12, z, 0.5, 0.2, 0.5, bronze);
  V.box(x, by - 0.12, z, 0.72, 0.3, 0.72, bronze);
  V.box(x, by - 0.45, z, 0.9, 0.36, 0.9, mix(bronze, verd, 0.25));
  V.box(x, by - 0.75, z, 1.06, 0.28, 1.06, bronze);
  V.box(x, by - 0.94, z, 1.22, 0.12, 1.22, mix(bronze, verd, 0.5));
  V.box(x + 0.2, by - 0.3, z + 0.46, 0.3, 0.2, 0.02, verd);
  V.box(x, by - 1.05, z, 0.16, 0.25, 0.16, 0x4a3a28);
  L.box(x, by - 1.0, z, 0.9, 0.02, 0.9, 0x6fd3c0);
  // the roof
  // the beam the bell hangs from, and a lintel all round under the roof
  V.box(x, 5.0, z, W - 0.4, 0.22, 0.24, 0x5b4a33);
  for (const s of [-1, 1]) { V.box(x, 5.15, z + s * (D / 2 - 0.25), W + 0.1, 0.3, 0.5, s2); V.box(x + s * (W / 2 - 0.25), 5.15, z, 0.5, 0.3, D + 0.1, s1); }
  for (let k = 0; k < 5; k++) V.box(x, 5.43 + k * 0.26, z, W + 0.7 - k * 0.72, 0.26, D + 0.7 - k * 0.72, k % 2 ? 0x5b5f5a : 0x4c504b);
  V.box(x, 6.83, z, 0.14, 0.5, 0.14, bronze);
  V.box(x, 7.13, z, 0.24, 0.12, 0.24, bronze);
}
function crates(V, L, x, z, W, D, h, rnd) {
  const body = 0x58604c, edge = 0x7c846c;
  V.box(x, h / 2, z, W, h, D, body);
  for (const [ex, ez] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) V.box(x + ex * (W / 2), h / 2, z + ez * (D / 2), 0.12, h + 0.02, 0.12, edge);
  for (const ey of [0.06, h - 0.06]) { V.box(x, ey, z + D / 2, W + 0.02, 0.1, 0.12, edge); V.box(x, ey, z - D / 2, W + 0.02, 0.1, 0.12, edge); V.box(x + W / 2, ey, z, 0.12, 0.1, D + 0.02, edge); V.box(x - W / 2, ey, z, 0.12, 0.1, D + 0.02, edge); }
  V.box(x, h * 0.55, z + D / 2 + 0.02, W * 0.6, 0.16, 0.04, 0xc98f2e);
  V.box(x, h * 0.55, z - D / 2 - 0.02, W * 0.6, 0.16, 0.04, 0xc98f2e);
  V.box(x + 0.15, h + 0.3, z - 0.1, 0.9, 0.6, 0.7, 0x6a7158, rnd() * 0.6);
}

// ------------------------------------------------------------------------------------------ sea, sky, storm
function makeSea(R) {
  const m = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, R: { value: R }, fogC: { value: new THREE.Color(PAL.fog) }, deep: { value: new THREE.Color(0x1d4256) }, shallow: { value: new THREE.Color(0x3f8f93) } },
    vertexShader: 'varying vec2 vW; varying float vD; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xz; vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float t; uniform float R; uniform vec3 fogC, deep, shallow; varying vec2 vW; varying float vD;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      void main(){
        float d = length(vW);
        float sh = smoothstep(R + 9.0, R + 1.0, d);
        vec3 c = mix(deep, shallow, sh);
        vec2 cell = floor(vW * 2.0);
        float sp = step(0.985, h(cell + floor(t * 1.5)));
        float band = sin(d * 2.2 - t * 1.6 + h(floor(vW * 0.5)) * 2.0);
        c += vec3(0.025) * smoothstep(0.75, 1.0, band) * (1.0 - sh * 0.5);
        float foam = smoothstep(R + 2.6, R + 1.2, d) * step(0.35, sin(d * 5.0 - t * 2.2) * 0.5 + 0.5 + (h(cell) - 0.5) * 0.6);
        c = mix(c, vec3(0.8, 0.85, 0.82), foam * 0.45 + sp * 0.15);
        float f = smoothstep(70.0, 150.0, vD);
        gl_FragColor = vec4(mix(c, fogC, f), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), m);
  sea.rotation.x = -Math.PI / 2; sea.position.y = -0.36;
  return sea;
}
function makeSky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(PAL.sky) }, hor: { value: new THREE.Color(PAL.horizon) }, fogC: { value: new THREE.Color(PAL.fog) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top, hor, fogC; varying vec3 vP; void main(){ float y = vP.y; vec3 c = mix(hor, top, smoothstep(0.0, 0.55, y)); c = mix(fogC, c, smoothstep(-0.05, 0.08, y)); gl_FragColor = vec4(c,1.0); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }',
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(190, 32, 16), m);
  s.renderOrder = -1;
  s.frustumCulled = false;
  s.onBeforeRender = (r, sc, cam) => s.position.copy(cam.position);
  return s;
}
function makeZone(R) {
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 12, 160, 1, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float t; varying vec2 vU;
      void main(){
        float base = pow(1.0 - vU.y, 2.2) * 0.55;
        float lines = step(0.92, fract(vU.y * 14.0 - t * 0.6)) * (1.0 - vU.y) * 0.4;
        float ribs = step(0.96, fract(vU.x * 160.0)) * 0.18 * (1.0 - vU.y);
        vec3 c = mix(vec3(0.55, 0.28, 0.95), vec3(0.95, 0.45, 0.65), vU.y);
        gl_FragColor = vec4(c, base + lines + ribs);
      }`,
  }));
  wall.position.y = 5;
  const next = new THREE.Mesh(new THREE.RingGeometry(0.988, 1, 160), new THREE.MeshBasicMaterial({ color: 0xf3e3c3, transparent: true, opacity: 0.8, depthWrite: false }));
  next.rotation.x = -Math.PI / 2; next.position.y = 0.12;
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { c: { value: new THREE.Vector2() }, r: { value: 99 }, t: { value: 0 }, R: { value: R } },
    vertexShader: 'varying vec2 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec2 c; uniform float r; uniform float t; uniform float R; varying vec2 vW;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3,289.1))) * 23758.5453); }
      void main(){ float d = distance(vW, c); if (d < r) discard;
        float n = h(floor(vW * 1.5) + floor(t * 3.0)) * 0.08;
        float edge = 1.0 - smoothstep(0.0, 1.2, d - r);
        float far = 1.0 - smoothstep(R + 1.0, R + 9.0, length(vW));
        gl_FragColor = vec4(0.2, 0.08, 0.32, (0.4 + n + edge * 0.25) * far); }`,
  }));
  shade.rotation.x = -Math.PI / 2; shade.position.y = 0.11;
  wall.visible = next.visible = shade.visible = false;
  return { wall, next, shade };
}

// ------------------------------------------------------------------------------------------ the five classes
// colour: armour, trim, glow (visor, weapon lines, effects)
export const CLASS = [
  { armor: 0xd5d8da, trim: 0x8a929b, suit: 0x3b434d, glow: 0x62d6ff },   // Aster
  { armor: 0x434852, trim: 0x8d95a1, suit: 0x31363e, glow: 0xa58dff },   // Onyx
  { armor: 0xe3d7bb, trim: 0xa8946a, suit: 0x454a50, glow: 0xffcf6b },   // Sol
  { armor: 0x6e5c49, trim: 0x9c8466, suit: 0x3d3a35, glow: 0xff8f3f },   // Kestrel
  { armor: 0x7f8670, trim: 0x55604c, suit: 0x3e4639, glow: 0x45e0a4 },   // Marshal
];
/** a figure facing +z, about 1.9 tall: { g, pose, legL, legR, armR, armL, mat, parts } */
export function makeFigure(ch, teamHex) {
  const K = CLASS[ch] || CLASS[0];
  const big = ch === 1, slim = ch === 3 || ch === 0;
  const bw = big ? 1.14 : slim ? 0.94 : 1;
  const mat = SOLID.clone();
  const g = new THREE.Group(), pose = new THREE.Group();
  g.add(pose);
  const part = (build, px, py, pz) => {
    const v = new Vox(), l = new Vox();
    build(v, l);
    const grp = new THREE.Group();
    grp.position.set(px, py, pz);
    const m = new THREE.Mesh(v.geometry(), mat); m.castShadow = true;
    grp.add(m);
    if (!l.empty) grp.add(new THREE.Mesh(l.geometry(), GLOW));
    pose.add(grp);
    return grp;
  };
  const hipY = 0.92;
  const leg = (side) => part((v) => {
    v.box(0, -0.2, 0, 0.2 * bw, 0.42, 0.22, K.suit);
    v.box(0, -0.42, 0.11, 0.2 * bw, 0.12, 0.05, K.armor);
    v.box(0, -0.62, 0.01, 0.19 * bw, 0.36, 0.21, K.armor);
    v.box(0, -0.62, -0.1, 0.12, 0.26, 0.03, K.trim);
    v.box(0, -0.85, 0.04, 0.22 * bw, 0.14, 0.3, 0x1d2024, 0, true);
  }, side * 0.12 * bw, hipY, 0);
  const legL = leg(-1), legR = leg(1);
  // body: hips to helmet
  part((v, l) => {
    v.box(0, hipY + 0.04, 0, 0.44 * bw, 0.18, 0.26, K.suit);
    v.box(0, hipY + 0.06, 0.135, 0.1, 0.08, 0.02, teamHex);
    v.box(0, hipY + 0.24, 0, 0.4 * bw, 0.22, 0.24, K.suit);
    v.box(0, hipY + 0.47, 0.01, 0.5 * bw, 0.34, 0.3, K.armor);
    v.box(0, hipY + 0.47, 0.16, 0.3 * bw, 0.2, 0.02, K.trim);
    v.box(0, hipY + 0.57, 0, 0.51 * bw, 0.06, 0.31, teamHex);
    for (const s of [-1, 1]) {
      v.box(s * 0.33 * bw, hipY + 0.6, 0, 0.2 * bw, 0.14, 0.27, K.armor);
      v.box(s * 0.33 * bw, hipY + 0.53, 0, 0.21 * bw, 0.04, 0.28, teamHex);
    }
    v.box(0, hipY + 0.69, 0, 0.16, 0.08, 0.16, K.suit);
    // helmet and visor
    const hy = hipY + 0.88;
    v.box(0, hy, 0, 0.32, 0.3, 0.32, K.armor);
    v.box(0, hy + 0.17, -0.02, 0.26, 0.05, 0.26, K.trim);
    v.box(0, hy - 0.02, 0.15, 0.27, 0.13, 0.04, 0x15181c);
    l.box(0, hy - 0.01, 0.172, 0.22, 0.045, 0.01, K.glow);
    if (ch === 0) { v.box(0.17, hy + 0.02, 0.02, 0.04, 0.16, 0.2, K.trim); l.box(0.19, hy + 0.06, 0.08, 0.01, 0.03, 0.1, K.glow); }
    if (ch === 1) { v.box(0, hy + 0.2, 0, 0.08, 0.12, 0.34, K.trim); }
    if (ch === 3) { v.box(0, hy + 0.08, -0.06, 0.36, 0.24, 0.3, K.armor); v.box(0, hipY + 0.68, -0.14, 0.22, 0.08, 0.34, teamHex, 0, false, -0.7); v.box(0.06, hipY + 0.42, -0.36, 0.14, 0.05, 0.36, teamHex, 0.2, false, -1.1); }
    if (ch === 4) { v.box(0, hy + 0.16, 0.12, 0.36, 0.04, 0.16, K.trim); v.box(0, hipY - 0.12, 0.14, 0.44 * bw, 0.4, 0.04, K.suit); v.box(0, hipY - 0.12, -0.14, 0.44 * bw, 0.4, 0.04, K.suit); }
    // the pack on the back
    if (ch === 0) { v.box(0, hipY + 0.45, -0.21, 0.3, 0.3, 0.12, K.trim); l.box(0, hipY + 0.45, -0.275, 0.04, 0.22, 0.01, K.glow); }
    if (ch === 1) { v.box(0, hipY + 0.45, -0.24, 0.44, 0.4, 0.18, K.trim); v.box(0, hipY + 0.68, -0.24, 0.3, 0.08, 0.12, K.armor); }
    if (ch === 2) { v.box(0, hipY + 0.42, -0.23, 0.34, 0.4, 0.16, K.armor); for (let k = -1; k <= 1; k++) l.box(k * 0.09, hipY + 0.44, -0.315, 0.05, 0.22, 0.02, 0x5fe0c0); }
    if (ch === 3) { v.box(-0.12, hipY + 0.45, -0.2, 0.12, 0.46, 0.1, K.trim, 0, false, 0.15); for (let k = 0; k < 3; k++) l.box(-0.12 + (k - 1) * 0.035, hipY + 0.72, -0.24, 0.02, 0.1, 0.06, K.glow); }
    if (ch === 4) { v.box(0, hipY + 0.42, -0.23, 0.36, 0.36, 0.16, K.trim); v.box(0.12, hipY + 0.85, -0.25, 0.02, 0.5, 0.02, 0x3a3a3a); l.box(0.12, hipY + 1.11, -0.25, 0.05, 0.05, 0.05, 0xff5a3c); }
  }, 0, 0, 0);
  // the left arm (Onyx carries the shield on it)
  const armL = part((v, l) => {
    v.box(0, -0.14, 0, 0.14, 0.28, 0.15, K.suit);
    v.box(0, -0.4, 0.02, 0.15, 0.26, 0.16, K.armor);
    v.box(0, -0.56, 0.03, 0.12, 0.1, 0.12, 0x1d2024);
    if (ch === 1) {
      v.box(-0.1, -0.4, 0.2, 0.09, 0.9, 0.6, K.armor);
      v.box(-0.15, -0.4, 0.2, 0.02, 0.84, 0.5, K.trim);
      v.box(-0.16, -0.2, 0.2, 0.02, 0.08, 0.5, teamHex);
      l.box(-0.165, -0.55, 0.2, 0.01, 0.03, 0.44, K.glow);
    }
  }, -0.35 * bw, hipY + 0.6, 0);
  // the right arm and weapon, held forward
  const armR = part((v, l) => {
    v.box(0, -0.14, 0, 0.14, 0.28, 0.15, K.suit);
    v.box(0, -0.3, 0.15, 0.15, 0.15, 0.3, K.armor);
    v.box(0, -0.3, 0.32, 0.12, 0.12, 0.08, 0x1d2024);
    if (ch === 0) {
      v.box(-0.06, -0.24, 0.48, 0.1, 0.14, 0.78, 0x2b2f36);
      v.box(-0.06, -0.24, 0.98, 0.05, 0.05, 0.3, 0x1b1e22);
      v.box(-0.06, -0.13, 0.42, 0.06, 0.07, 0.22, 0x3d434b);
      l.box(-0.115, -0.24, 0.5, 0.01, 0.03, 0.62, K.glow);
    } else if (ch === 1) {
      v.box(0, -0.3, 0.4, 0.17, 0.17, 0.12, K.trim);
      v.box(0.03, -0.3, 0.7, 0.05, 0.1, 0.5, 0x8f98a4);
      l.box(0.06, -0.3, 0.7, 0.01, 0.04, 0.48, K.glow);
    } else if (ch === 2) {
      v.box(-0.04, -0.25, 0.46, 0.09, 0.12, 0.34, K.armor);
      v.box(-0.04, -0.33, 0.38, 0.07, 0.12, 0.07, K.trim);
      l.box(-0.04, -0.25, 0.64, 0.04, 0.04, 0.03, K.glow);
    } else if (ch === 3) {
      for (let k = -1; k <= 1; k++) { v.box(0.02, -0.28, 0.48, 0.16, 0.02, 0.32, 0x9da3a8, k * 0.35); l.box(0.02, -0.268, 0.48 + 0.15, 0.04, 0.01, 0.04, K.glow, k * 0.35); }
    } else {
      v.box(-0.06, -0.22, 0.42, 0.2, 0.22, 0.7, K.trim);
      v.box(-0.06, -0.22, 0.84, 0.24, 0.26, 0.14, K.armor);
      v.box(-0.06, -0.38, 0.3, 0.14, 0.16, 0.18, 0x3b3f36);
      l.box(-0.06, -0.22, 0.915, 0.14, 0.14, 0.01, K.glow);
    }
  }, 0.35 * bw, hipY + 0.6, 0);
  return { g, pose, legL, legR, armL, armR, mat };
}

// ------------------------------------------------------------------------------------------ things on the ground
export const LOOT = [
  { name: 'Alloy', ko: '합금', color: 0xb7c0ca },
  { name: 'Coolant', ko: '냉각제', color: 0x4fd1e8 },
  { name: 'Weave', ko: '섬유', color: 0xc49a76 },
  { name: 'Gel', ko: '젤', color: 0x9be37a },
  { name: 'Coil', ko: '코일', color: 0xd98a4a },
  { name: 'Core', ko: '코어', color: 0xf2c14e },
  { name: 'Medkit', ko: '치료 키트', color: 0x6fd8c0 },
];
const lootGeo = [];
function lootBuild(kind) {
  const v = new Vox(), l = new Vox();
  if (kind === 0) { v.box(0, 0, 0, 0.42, 0.14, 0.22, 0x9aa3ad); v.box(0, 0.09, 0, 0.34, 0.05, 0.16, 0xc5ccd4); }
  else if (kind === 1) { v.box(0, 0, 0, 0.2, 0.36, 0.2, 0x2f3a44); l.box(0, 0, 0, 0.21, 0.2, 0.12, 0x4fd1e8); l.box(0, 0, 0, 0.12, 0.2, 0.21, 0x4fd1e8); v.box(0, 0.21, 0, 0.14, 0.06, 0.14, 0x9aa3ad); }
  else if (kind === 2) { v.box(0, 0, 0, 0.4, 0.18, 0.18, 0xb98a6a); for (const o of [-0.12, 0.12]) v.box(o, 0, 0, 0.05, 0.19, 0.19, 0x7a5a44); }
  else if (kind === 3) { v.box(0, 0, 0, 0.3, 0.3, 0.3, 0x2b3330); l.box(0, 0, 0, 0.31, 0.2, 0.2, 0x9be37a); l.box(0, 0, 0, 0.2, 0.2, 0.31, 0x9be37a); }
  else if (kind === 4) { for (let k = 0; k < 4; k++) v.box(0, -0.12 + k * 0.08, 0, 0.3, 0.05, 0.3, k % 2 ? 0xb06a35 : 0xd98a4a, k * 0.2); v.box(0, 0, 0, 0.1, 0.3, 0.1, 0x3a3a3a); }
  else if (kind === 5) { v.box(0, 0, 0, 0.32, 0.06, 0.32, 0x3a3630, 0.785); l.box(0, 0.07, 0, 0.2, 0.2, 0.2, 0xf2c14e, 0.785, false, 0.6); }
  else { v.box(0, 0, 0, 0.42, 0.24, 0.3, 0xdedcd4); v.box(0, 0.15, 0, 0.18, 0.05, 0.05, 0x55534d); l.box(0, 0, 0.152, 0.16, 0.05, 0.01, 0x6fd8c0); l.box(0, 0, 0.152, 0.05, 0.16, 0.01, 0x6fd8c0); }
  return [v.geometry(), l.empty ? null : l.geometry()];
}
let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}
const lootMat = new Map();
export function lootModel(kind) {
  if (!lootGeo[kind]) lootGeo[kind] = lootBuild(kind);
  const [sg, lg] = lootGeo[kind];
  const g = new THREE.Group();
  const item = new THREE.Group();
  const m = new THREE.Mesh(sg, SOLID); m.castShadow = true;
  item.add(m);
  if (lg) item.add(new THREE.Mesh(lg, GLOW));
  g.add(item);
  if (!lootMat.has(kind)) lootMat.set(kind, new THREE.MeshBasicMaterial({ map: glowTexture(), color: LOOT[kind].color, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), lootMat.get(kind));
  halo.rotation.x = -Math.PI / 2; halo.position.y = 0.04;
  g.add(halo);
  return { g, item };
}

// small line icons for the HUD, one per material
const ICON_PATH = [
  '<path d="M10 2.5 16.5 6.2v7.6L10 17.5 3.5 13.8V6.2z"/><path d="M6.5 8h7M6.5 12h7"/>',
  '<path d="M7 3h6M8 3v4.2L4.8 14a2 2 0 0 0 1.8 3h6.8a2 2 0 0 0 1.8-3L12 7.2V3"/><path d="M6 12h8"/>',
  '<path d="M3.5 3.5h13v13h-13z"/><path d="M3.5 8h13M3.5 12h13M8 3.5v13M12 3.5v13"/>',
  '<path d="M10 2.8C7 7 5 9.6 5 12.4a5 5 0 0 0 10 0C15 9.6 13 7 10 2.8z"/>',
  '<path d="M4 4.5h12M4 15.5h12M5 4.5 15 8 5 11.5 15 15.5"/>',
  '<path d="M10 2.5 16 10l-6 7.5L4 10z"/><circle cx="10" cy="10" r="1.6"/>',
  '<path d="M3.5 5.5h13v10h-13z"/><path d="M10 7.8v5.4M7.3 10.5h5.4"/>',
];
export function icon(kind) {
  return `<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="${'#' + LOOT[kind].color.toString(16).padStart(6, '0')}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${ICON_PATH[kind]}</svg>`;
}
