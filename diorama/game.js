// Postmark (섬 우편부): drawing and play. The rules are in logic.js, the islands in levels.js.
import * as THREE from 'three';
import { LEVELS } from './levels.js';
import { build, surface, path, pull, standH } from './logic.js';
import { Account } from '../account.js';
import { makeRecords } from '../records.js';

const N = 6, V = 1 / N; // six voxels to a cell, each way and per step of height
const SAVE = 'diorama.v1';
const PART = [0xf2a541, 0x3fb8af, 0xe56b8a, 0x8e7cf0]; // the colours that tie a lever to its parts
const C = {
  grass: [0x5cbc49, 0x53b142, 0x66c650, 0x4ea83f], moss: [0x419a3a, 0x3b9035, 0x48a33e], light: [0x7ed35c, 0x8bdb66, 0x74cc55],
  sand: [0xe9cf98, 0xe2c68c, 0xefd7a4], dirt: [0x8b5b3a, 0x7f5135, 0x956441], soil: [0x5e412d, 0x553a29],
  stone: [0x92918a, 0x87867f, 0x9d9c95], path: [0xd9c49a, 0xcfb98d, 0xe2cfa7], wood: [0xb57d4a, 0xa5703f, 0xc08753],
  plank: [0xc4935d, 0xb9874f], trunk: [0x7a5232, 0x6c482c, 0x84593a], metal: [0x7f8996, 0x737d8a, 0x8a94a1],
  pine: [0x2e7d3e, 0x2a7339, 0x348844, 0x3a9149], leaf: [0x4aa63f, 0x56b447, 0x3f9637, 0x62bf4f], leafTop: [0x7bcf57, 0x88d863],
  bloom: [0xf7f6f1, 0xeeeeea, 0xffffff, 0xe6ebe8], water: [0x2f8d97, 0x2b8690, 0x34949d], shallow: [0x4fb0ae, 0x48a8a7, 0x58b8b3],
  foam: [0xe3f5f0, 0xd3eee9], band: [0xdcc08f, 0xd3b683],
};
const FLOWER = [0xfff6e6, 0xf6cf4a, 0xf08aa6, 0xb7a6f2, 0xffffff];

// ------------------------------------------------------------------ voxels
const rnd = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const pick = (arr, x, y, z) => arr[Math.floor(rnd(x, y, z) * arr.length) % arr.length];
// smooth patches across the island (light and dark grass, sand by the water)
function noise(x, z, s) {
  const fx = x / s, fz = z / s, x0 = Math.floor(fx), z0 = Math.floor(fz), tx = fx - x0, tz = fz - z0;
  const u = tx * tx * (3 - 2 * tx), v = tz * tz * (3 - 2 * tz), r = (a, b) => rnd(a, 9.1, b);
  return (r(x0, z0) * (1 - u) + r(x0 + 1, z0) * u) * (1 - v) + (r(x0, z0 + 1) * (1 - u) + r(x0 + 1, z0 + 1) * u) * v;
}
const cube = new THREE.BoxGeometry(V, V, V);
// every face of a block gets a faint bevel, so the blocks read one by one up close and as a surface from afar
function edgeTex() {
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const x = c.getContext('2d');
  x.fillStyle = '#c9c9c9'; x.fillRect(0, 0, 16, 16);
  x.fillStyle = '#ececec'; x.fillRect(1, 1, 15, 15);
  x.fillStyle = '#ffffff'; x.fillRect(1, 1, 14, 14);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.anisotropy = 4;
  return t;
}
const EDGE = edgeTex();
const voxMat = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, map: EDGE });
const solid = (color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness, map: EDGE });
const shade = (hex, f) => { const c = new THREE.Color(hex); c.multiplyScalar(f); return c.getHex(); };

/* A block of voxels on whole-number places (voxel ix covers x from ix*V to (ix+1)*V). Only the ones with an
   open face are drawn, and each is darkened by what sits around and above it (ambient occlusion), which is
   what gives the little blocks their depth. */
class Grid {
  constructor() { this.m = new Map(); }
  static k(x, y, z) { return (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512); }
  set(x, y, z, c, meta = null, kind = 0) { this.m.set(Grid.k(x, y, z), { x, y, z, c, meta, kind }); }
  has(x, y, z) { return this.m.has(Grid.k(x, y, z)); }
  get(x, y, z) { return this.m.get(Grid.k(x, y, z)); }
  // the instances of one kind: [{x, y, z, c, meta}], open faces only, colours shaded
  list(kind = 0, floor = -Infinity) {
    const out = [];
    for (const v of this.m.values()) {
      if (v.kind !== kind) continue;
      const { x, y, z } = v;
      const open = !this.has(x, y + 1, z) || (y > floor && !this.has(x, y - 1, z)) || !this.has(x + 1, y, z) || !this.has(x - 1, y, z) || !this.has(x, y, z + 1) || !this.has(x, y, z - 1);
      if (!open) continue;
      let n = 0;
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (this.has(x + dx, y + 1, z + dz)) n += dx && dz ? 0.5 : 1;
      const side = (this.has(x + 1, y, z) ? 0 : 1) + (this.has(x - 1, y, z) ? 0 : 1) + (this.has(x, y, z + 1) ? 0 : 1) + (this.has(x, y, z - 1) ? 0 : 1);
      const ao = this.has(x, y + 1, z) ? 0.84 - Math.min(0.2, n * 0.025) + side * 0.02 : 1 - Math.min(0.3, n * 0.06);
      out.push({ x, y, z, c: shade(v.c, ao), meta: v.meta });
    }
    return out;
  }
  mesh(kind = 0, mat = voxMat, at = [0, 0, 0], floor) {
    const vs = this.list(kind, floor), n = vs.length, m = new THREE.InstancedMesh(cube, mat, Math.max(1, n)), o = new THREE.Object3D(), col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const v = vs[i];
      o.position.set((v.x + 0.5) * V + at[0], (v.y + 0.5) * V + at[1], (v.z + 0.5) * V + at[2]); o.updateMatrix();
      m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.setHex(v.c));
    }
    m.count = n; m.castShadow = true; m.receiveShadow = true; m.userData.meta = vs.map((v) => v.meta); m.userData.vox = vs;
    return m;
  }
}

/* ------------------------------------------------------------------ the island on its block
   The block's floor is SLAB voxels deep; water fills it to WATER voxels; a column of height h tops out at h*N. */
const SLAB = 5, WATER = 3, SEA_Y = WATER * V;
function landAt(B) {
  if (!B.land) B.land = new Map(B.ground.map((g) => [g.x + ',' + g.z, g]));
  return (x, z) => B.land.get(x + ',' + z);
}
// a column of ground: grass on top (hanging over the edges), then earth, then stone, then the block's layers
function column(gd, B, g) {
  const at = landAt(B), top = g.h * N - 1, meta = { k: 'cell', x: g.x, z: g.z };
  const low = [0, 1, 2, 3].map((d) => { const [dx, dz] = [[1, 0], [0, 1], [-1, 0], [0, -1]][d]; const n = at(g.x + dx, g.z + dz); return n ? n.h : 0; });
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const X = g.x * N + i, Z = g.z * N + j;
    // how close this voxel is to an edge that drops down (and how far it drops)
    const drops = [[N - 1 - i, low[0]], [N - 1 - j, low[1]], [i, low[2]], [j, low[3]]].filter(([, h]) => h < g.h);
    const toEdge = drops.length ? Math.min(...drops.map(([d]) => d)) : 9, wet = drops.some(([, h]) => h === 0);
    const patch = noise(X, Z, 7), r = rnd(X, 3, Z);
    for (let y = -SLAB; y <= top; y++) {
      if (y < top - 1 && i > 0 && i < N - 1 && j > 0 && j < N - 1) continue; // inside: never seen
      let c;
      if (y === top) {
        if (g.h === 1 && wet && (toEdge === 0 && noise(X, Z, 3) < 0.55 || toEdge === 1 && noise(X, Z, 3) < 0.3)) c = pick(C.sand, X, y, Z);
        else c = patch > 0.68 ? pick(C.light, X, y, Z) : patch < 0.3 ? pick(C.moss, X, y, Z) : pick(C.grass, X, y, Z);
      } else if (toEdge === 0 && y >= top - 1 - Math.floor(r * 2)) c = shade(pick(C.grass, X, y, Z), 0.85); // grass over the edge
      else if (y >= Math.max(0, top - N * 2 + 1) || y >= 0 && g.h === 1) c = pick(C.dirt, X, y, Z);
      else if (y >= 0) c = pick(C.stone, X, y, Z);
      else c = y === -1 ? pick(C.band, X, y, Z) : y >= -3 ? pick(C.dirt, X, y, Z) : pick(C.soil, X, y, Z);
      if (y < top) c = shade(c, 0.78 + 0.22 * Math.min(1, (y + SLAB) / (top + SLAB)));
      gd.set(X, y, Z, c, meta);
    }
  }
}
// the bank round the block: scenery only, lower than any ground you can walk on, with bushes in flower
// voxels from (i, j) of cell (x, z) to the nearest cell of land, up to 9
function shoreDist(at, x, z, i, j) {
  let d = 9;
  for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
    if (!at(x + dx, z + dz)) continue;
    const gx = dx < 0 ? i + 1 + (-dx - 1) * N : dx > 0 ? N - i + (dx - 1) * N : 0, gz = dz < 0 ? j + 1 + (-dz - 1) * N : dz > 0 ? N - j + (dz - 1) * N : 0;
    d = Math.min(d, Math.max(gx, gz));
  }
  return d;
}
// the bank sits low, one voxel above the water, with a strip of water between it and the land you walk on
function bankCell(gd, B, x, z) {
  const at = landAt(B), tops = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const X = x * N + i, Z = z * N + j, n = noise(X, Z, 4), d = shoreDist(at, x, z, i, j);
    if (d <= 3) { // the strip of water
      for (let y = -SLAB; y < 0; y++) gd.set(X, y, Z, y === -1 ? pick(C.band, X, y, Z) : y >= -3 ? pick(C.dirt, X, y, Z) : pick(C.soil, X, y, Z), null);
      for (let y = 0; y < WATER; y++) {
        const top = y === WATER - 1, c = top && d === 1 && rnd(X, y, Z) < 0.5 ? pick(C.foam, X, y, Z) : pick(C.shallow, X, y, Z);
        gd.set(X, y, Z, top ? c : shade(c, 0.86), null, 1);
      }
      tops[i * N + j] = -1;
      continue;
    }
    const top = WATER;
    tops[i * N + j] = top;
    for (let y = -SLAB; y <= top; y++) {
      let c = y === top ? shade(n > 0.6 ? pick(C.grass, X, y, Z) : pick(C.moss, X, y, Z), 0.86)
        : y >= top - 1 ? shade(pick(C.grass, X, y, Z), 0.85) : y >= 0 ? pick(C.dirt, X, y, Z) : y === -1 ? pick(C.band, X, y, Z) : y >= -3 ? pick(C.dirt, X, y, Z) : pick(C.soil, X, y, Z);
      if (y < top) c = shade(c, 0.8 + 0.2 * (y + SLAB) / (top + SLAB));
      gd.set(X, y, Z, c, null);
    }
  }
  // a bush or two: green, or white in flower
  const r = rnd(x, 4, z);
  const bush = (cx, cz, rx, ry, pal, top) => {
    for (let i = -1; i <= N; i++) for (let j = -1; j <= N; j++) for (let y = 0; y <= Math.min(1, Math.ceil(ry * 2)); y++) {
      const d = ((i + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - ry * 0.8) / ry) ** 2 + ((j + 0.5 - cz) / rx) ** 2;
      const X = x * N + i, Z = z * N + j, Y = WATER + 1 + y;
      if (d > 1 + (rnd(X, Y, Z) - 0.5) * 0.4 || gd.has(X, Y, Z)) continue;
      if (i < 0 || j < 0 || i >= N || j >= N ? !gd.has(X, WATER, Z) : tops[i * N + j] < 0) continue; // never over the water
      gd.set(X, Y, Z, shade(top && y > 0 ? pick(top, X, Y, Z) : pick(pal, X, Y, Z), 0.92), null);
    }
  };
  if (r < 0.55) bush(1.5 + rnd(x, 1, z) * 3, 1.5 + rnd(x, 2, z) * 3, 1.6 + rnd(x, 3, z) * 1.2, 1.4 + rnd(z, 3, x), C.leaf, C.leafTop);
  else if (r < 0.75) bush(2 + rnd(x, 1, z) * 2, 2 + rnd(x, 2, z) * 2, 2, 1.7, C.bloom, null);
  if (r > 0.4 && r < 0.6) bush(1 + rnd(x, 5, z) * 4, 1 + rnd(x, 6, z) * 4, 1.2, 1, C.moss, C.leaf);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const X = x * N + i, Z = z * N + j, top = tops[i * N + j], q = rnd(X, 8, Z);
    if (top < 0 || gd.has(X, top + 1, Z)) continue;
    if (q < 0.05) gd.set(X, top + 1, Z, pick(FLOWER, X, 1, Z), null);
    else if (q < 0.14) gd.set(X, top + 1, Z, pick(C.light, X, 2, Z), null);
  }
}
// the water and the floor of the block where there is no land
function waterCell(gd, B, x, z) {
  const land = landAt(B), at = (a, b) => land(a, b) || a < 0 || b < 0 || a >= B.W || b >= B.H;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const X = x * N + i, Z = z * N + j;
    // voxels to the nearest shore, up to 9
    let d = 9;
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      if (!at(x + dx, z + dz)) continue;
      const gx = dx < 0 ? i + 1 + (-dx - 1) * N : dx > 0 ? N - i + (dx - 1) * N : 0, gz = dz < 0 ? j + 1 + (-dz - 1) * N : dz > 0 ? N - j + (dz - 1) * N : 0;
      d = Math.min(d, Math.max(gx, gz));
    }
    for (let y = -SLAB; y < 0; y++) gd.set(X, y, Z, y === -1 ? pick(C.band, X, y, Z) : y >= -3 ? pick(C.dirt, X, y, Z) : pick(C.soil, X, y, Z), null);
    for (let y = 0; y < WATER; y++) {
      const r = rnd(X, y, Z), top = y === WATER - 1, n = noise(X, Z, 5);
      let c;
      if (top && d === 1 && r < 0.55) c = pick(C.foam, X, y, Z);
      else if (d <= 2 || d <= 4 && r < 0.5 - d * 0.08) c = pick(C.shallow, X, y, Z);
      else c = shade(pick(C.water, X, y, Z), 0.94 + n * 0.1);
      gd.set(X, y, Z, top ? c : shade(c, 0.86), null, 1);
    }
  }
}
// little things on the grass: tufts, flowers and pebbles, kept low so the ground stays easy to read
function bits(gd, B, g) {
  const y = g.h * N, meta = { k: 'cell', x: g.x, z: g.z }, at = landAt(B);
  // not on the island's outer edge: there the bare earth shows, so the land reads apart from the bank
  const lower = (dx, dz) => { const x = g.x + dx, z = g.z + dz, n = at(x, z); return x >= 0 && z >= 0 && x < B.W && z < B.H && (!n || n.h < g.h); };
  const open = [lower(1, 0), lower(0, 1), lower(-1, 0), lower(0, -1)];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const X = g.x * N + i, Z = g.z * N + j, r = rnd(X, y, Z);
    const under = gd.get(X, y - 1, Z);
    if (!under || C.sand.includes(under.c)) { if (r < 0.03) gd.set(X, y, Z, 0xb9ad98, meta); continue; }
    // a bushy rim where the ground drops away
    const rim = (i === N - 1 && open[0]) || (j === N - 1 && open[1]) || (i === 0 && open[2]) || (j === 0 && open[3]);
    if (rim && noise(X, Z, 2.5) > 0.45) {
      gd.set(X, y, Z, pick(C.leaf, X, y, Z), meta);
      if (r < 0.35) gd.set(X, y + 1, Z, pick(C.leafTop, X, y + 1, Z), meta);
      continue;
    }
    if (r < 0.07) gd.set(X, y, Z, pick(C.light, X, y, Z), meta);
    else if (r < 0.085) { gd.set(X, y, Z, pick(C.grass, X, y + 1, Z), meta); gd.set(X, y + 1, Z, pick(C.light, X, y, Z), meta); }
    else if (r < 0.105) gd.set(X, y, Z, pick(FLOWER, X, y, Z), meta);
  }
}
function ramp(gd, g) {
  const meta = { k: 'cell', x: g.x, z: g.z }, b = g.h * N;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const r = [i, j, N - 1 - i, N - 1 - j][g.ramp];
    for (let k = 0; k <= r; k++) gd.set(g.x * N + i, b + k, g.z * N + j, k === r ? pick(C.path, i, k, j) : shade(pick(C.path, j, k, i), 0.88), meta);
  }
}
// three kinds of tree, picked by place: a layered pine, a round broadleaf, a white flowering bush
// near is how close (in cells) the start, the mailbox or a lever is: the tall ones stay away so they hide nothing
function tree(gd, g, near = 9) {
  const meta = { k: 'cell', x: g.x, z: g.z }, b = g.h * N, ox = g.x * N, oz = g.z * N;
  const r = near <= 1 ? 0.9 : near <= 2 ? 0.5 + rnd(g.x, 7, g.z) * 0.35 : rnd(g.x, 7, g.z);
  const put = (i, y, j, c) => { if (i >= 0 && i < N && j >= 0 && j < N) gd.set(ox + i, b + y, oz + j, c, meta); };
  const ball = (cx, cy, cz, rx, ry, pal, top) => {
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      const d = ((i + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 + ((j + 0.5 - cz) / rx) ** 2;
      if (d > 1 + (rnd(ox + i, y, oz + j) - 0.5) * 0.35) continue;
      put(i, y, j, top && y + 0.5 > cy + ry * 0.45 ? pick(top, ox + i, y, oz + j) : pick(pal, ox + i, y, oz + j));
    }
  };
  if (r < 0.45) { // pine: a trunk and four tiers, each smaller
    for (let y = 0; y < 3; y++) for (const [i, j] of [[2, 2], [3, 2], [2, 3], [3, 3]]) put(i, y, j, pick(C.trunk, i, y, j));
    [[3, 2], [5, 2.4], [7, 1.8], [9, 1.25], [11, 0.7]].forEach(([y0, rad]) => {
      for (let y = y0; y < y0 + 2; y++) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const rr = rad - (y - y0) * 0.45, d = Math.hypot(i + 0.5 - 3, j + 0.5 - 3);
        if (d <= rr + 0.35) put(i, y, j, y === y0 + 1 && d > rr - 0.7 ? shade(pick(C.pine, i, y, j), 1.15) : pick(C.pine, ox + i, y, oz + j));
      }
    });
    put(2, 13, 2, C.pine[3]); put(3, 13, 3, C.pine[3]);
  } else if (r < 0.85) { // broadleaf: a trunk with a branch and a round crown
    for (let y = 0; y < 4; y++) { put(2, y, 3, pick(C.trunk, 0, y, 0)); put(3, y, 3, pick(C.trunk, 1, y, 0)); }
    put(4, 4, 3, C.trunk[0]);
    ball(3, 7.2, 3, 3.1, 3.2, C.leaf, C.leafTop);
  } else { // a low white bush in flower
    ball(3, 2.3, 3, 3, 2.5, C.bloom, null);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (let y = 0; y < 2; y++) if (rnd(ox + i, y, oz + j) < 0.55) put(i, y, j, pick(C.leaf, ox + i, y, oz + j));
  }
}

// the water's top layer moves a little
const seaMat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.05, map: EDGE, emissive: 0x0e3a40 });
const sea = { mesh: null, n: 0, base: [], ph: [] };
function waves(t) {
  if (!sea.mesh) return;
  const a = sea.mesh.instanceMatrix.array, s = t / 700;
  for (let i = 0; i < sea.n; i++) if (sea.ph[i] !== null) a[i * 16 + 13] = sea.base[i] + Math.sin(s + sea.ph[i]) * 0.012 - 0.012;
  sea.mesh.instanceMatrix.needsUpdate = true;
}

// ------------------------------------------------------------------ the scene
const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 200);
scene.add(new THREE.HemisphereLight(0xfff3df, 0x5d8798, 1.15));
const sun = new THREE.DirectionalLight(0xfff1d6, 1.9);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012;
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 60 });
scene.add(sun, sun.target);
// the table the block stands on: only its shadow shows
const table = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ color: 0x1d3b30, opacity: 0.28 }));
table.rotation.x = -Math.PI / 2; table.position.y = -SLAB * V - 0.002; table.receiveShadow = true; scene.add(table);


let world = null; // everything of the open island
const G = { li: 0, B: null, at: [], pos: [0, 0], pulls: 0, hist: [], busy: false, won: false, view: 0, az: Math.PI / 4,
  mechGroups: [], levers: [], pickables: [], char: null, mailbox: null, center: new THREE.Vector3() };

// the postman: navy coat, red cap, a yellow bag of letters
function postman() {
  const g = new THREE.Group(), part = (w, h, d, c, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), solid(c, 0.85));
    m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;
  };
  g.userData.legs = [part(0.07, 0.12, 0.08, 0x23365c, -0.05, 0.06, 0), part(0.07, 0.12, 0.08, 0x23365c, 0.05, 0.06, 0)];
  part(0.21, 0.18, 0.15, 0x2f4b7c, 0, 0.21, 0);
  part(0.06, 0.11, 0.17, 0xf2c14e, 0.13, 0.2, 0);
  part(0.2, 0.025, 0.155, 0xf2c14e, 0, 0.27, 0).rotation.z = -0.5;
  part(0.18, 0.16, 0.16, 0xf6d5b3, 0, 0.38, 0);
  part(0.035, 0.035, 0.02, 0x2a2430, -0.045, 0.39, 0.081); part(0.035, 0.035, 0.02, 0x2a2430, 0.045, 0.39, 0.081);
  part(0.2, 0.06, 0.18, 0xd9453b, 0, 0.48, 0); part(0.2, 0.02, 0.07, 0x2f4b7c, 0, 0.455, 0.11);
  return g;
}
function mailbox() {
  const g = new THREE.Group(), part = (w, h, d, c, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), solid(c, 0.7));
    m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;
  };
  part(0.08, 0.34, 0.08, 0x4a3a2e, 0, 0.17, 0);
  part(0.3, 0.22, 0.24, 0xd9453b, 0, 0.44, 0);
  part(0.3, 0.06, 0.24, 0xb83a31, 0, 0.58, 0);
  part(0.16, 0.025, 0.01, 0x2a2430, 0, 0.48, 0.125);
  const flag = new THREE.Group(); flag.position.set(0.16, 0.42, 0);
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.2, 0.025), solid(0x3a3a40));
  pole.position.y = 0.1; const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 0.1), solid(0xf2c14e));
  cloth.position.set(0, 0.17, 0.06); flag.add(pole, cloth); flag.rotation.x = Math.PI / 2; g.add(flag);
  g.userData.flag = flag;
  return g;
}

const marker = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.86), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }));
marker.rotation.x = -Math.PI / 2; marker.visible = false; scene.add(marker);

function lever(x, z, h, mechs, idx) {
  const g = new THREE.Group(); g.position.set(x + 0.5, h, z + 0.5);
  const mat = (c) => solid(c, 0.8);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.26), mat(0x5b4636)); base.position.y = 0.07;
  const arm = new THREE.Group(); arm.position.y = 0.12;
  const stick = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.05), mat(0x3d3a3f)); stick.position.y = 0.21;
  const knob = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), mat(PART[B_color(mechs[0])])); knob.position.y = 0.44;
  arm.add(stick, knob);
  if (mechs[1] !== undefined) { const k2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.1), mat(PART[B_color(mechs[1])])); k2.position.y = 0.33; arm.add(k2); }
  arm.rotation.x = -0.55;
  // a bigger, unseen target, so a finger can find it
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.8, 0.95), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  pad.position.y = 0.4;
  g.add(base, arm, pad);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = o !== pad; o.userData.meta = { k: 'lever', l: idx }; G.pickables.push(o); } });
  g.userData.arm = arm;
  return g;
}
const B_color = (mi) => G.B.L.mechs[mi].color ?? mi;

// the moving parts, built where they stand at their first position; their group moves them
function mechGroup(m, mi) {
  const gd = new Grid(), col = PART[m.color ?? mi], g = new THREE.Group(), deep = shade(col, 0.78);
  const meta = (idx) => ({ k: 'mech', m: mi, idx });
  if (m.type === 'lift') { // a metal pillar banded in its colour, a coloured rim round the top
    const tall = Math.max(...m.heights) + 1;
    m.cells.forEach(([x, z], idx) => {
      for (let y = -tall * N; y < 0; y++) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const ring = i === 0 || j === 0 || i === N - 1 || j === N - 1;
        if (y < -1 && !ring) continue;
        const band = ((y % N) + N) % N;
        const c = y === -1 ? (ring ? col : pick(C.metal, i, y, j)) : band === 0 ? deep : band === N - 1 ? shade(pick(C.metal, x * N + i, y, z * N + j), 0.8) : pick(C.metal, x * N + i, y, z * N + j);
        gd.set(x * N + i, y, z * N + j, c, meta(idx));
      }
    });
  } else if (m.type === 'slide') { // a raft of planks on a coloured keel
    m.cells.forEach(([x, z], idx) => {
      for (let y = -3; y < 0; y++) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const c = y === -1 ? (j % 2 ? pick(C.plank, i, 0, j) : shade(pick(C.plank, i, 1, j), 0.9)) : y === -2 ? col : pick(C.wood, x * N + i, y, z * N + j);
        gd.set(x * N + i, y, z * N + j, c, meta(idx));
      }
    });
  } else { // turn: a stone pivot and plank arms with coloured sides, built around (0, 0)
    const cell = (dx, dz, idx, pivot) => {
      const bottom = pivot ? -(m.h + 1) * N : -3;
      for (let y = bottom; y < 0; y++) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const ring = i === 0 || j === 0 || i === N - 1 || j === N - 1;
        if (pivot && y < -1 && !ring) continue;
        let c;
        if (pivot) c = y === -1 ? (i > 1 && i < 4 && j > 1 && j < 4 ? col : pick(C.stone, i, y, j)) : pick(y < -m.h * N ? C.soil : C.stone, i, y, j);
        else {
          const across = dx !== 0 ? j : i; // planks run along the arm
          c = y === -1 ? (across === 0 || across === N - 1 ? col : across % 2 ? pick(C.plank, i, 0, j) : shade(pick(C.plank, j, 0, i), 0.9)) : y === -2 ? deep : pick(C.wood, i, y, j);
        }
        gd.set(dx * N - N / 2 + i, y, dz * N - N / 2 + j, c, meta(idx));
      }
    };
    cell(0, 0, 0, true);
    m.arms.forEach(([dx, dz], a) => cell(dx, dz, a + 1, false));
    g.userData.pivot = m.pivot;
  }
  const mesh = gd.mesh(); g.add(mesh); G.pickables.push(mesh);
  return g;
}
function placeMech(mi, k) {
  const m = G.B.L.mechs[mi], g = G.mechGroups[mi];
  if (m.type === 'lift') g.position.set(0, m.heights[k], 0);
  else if (m.type === 'slide') g.position.set(m.offsets[k][0], m.h, m.offsets[k][1]);
  else { g.position.set(m.pivot[0] + 0.5, m.h, m.pivot[1] + 0.5); g.rotation.y = -m.turns[k] * Math.PI / 2; }
}

function openLevel(li) {
  if (world) { scene.remove(world); world.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); }
  world = new THREE.Group(); scene.add(world);
  G.li = li; G.B = build(LEVELS[li]); G.pickables = []; G.mechGroups = []; G.levers = [];
  const B = G.B, L = B.L;
  G.at = B.mechs.map((m) => m.at || 0); G.pos = B.start.slice(); G.pulls = 0; G.hist = []; G.won = false; G.busy = false;
  G.zoom = 1; G.fx = 0; G.fz = 0; zoomUi(); // all in view, nothing panned
  // the block: every cell of the island and one cell of water round it
  const gd = new Grid(), at = landAt(B), posts = new Set();
  B.mechs.forEach((m) => { if (m.type === 'lift') m.cells.forEach(([x, z]) => posts.add(x + ',' + z)); if (m.type === 'turn') posts.add(m.pivot.join(',')); });
  for (let z = -1; z <= B.H; z++) for (let x = -1; x <= B.W; x++) {
    const g = at(x, z);
    if (g) column(gd, B, g);
    else if (x < 0 || z < 0 || x >= B.W || z >= B.H) bankCell(gd, B, x, z);
    else if (!posts.has(x + ',' + z)) waterCell(gd, B, x, z); // a pillar stands there: it fills its own place
  }
  for (const g of B.ground) {
    if (g.ramp >= 0) ramp(gd, g);
    if (g.tree) {
      const near = Math.min(...[B.start, B.goal, ...B.levers.map((l) => [l.x, l.z])].map(([x, z]) => Math.max(Math.abs(x - g.x), Math.abs(z - g.z))));
      tree(gd, g, near);
    }
  }
  const busy = new Set([B.goal.join(','), B.start.join(','), ...B.levers.map((l) => l.x + ',' + l.z)]);
  for (const g of B.ground) if (!g.tree && g.ramp < 0 && !busy.has(g.x + ',' + g.z)) bits(gd, B, g);
  const ground = gd.mesh(0, voxMat, [0, 0, 0], -SLAB); world.add(ground); G.pickables.push(ground);
  if (sea.mesh) sea.mesh.dispose();
  sea.mesh = gd.mesh(1, seaMat, [0, 0, 0], -SLAB); sea.mesh.castShadow = false; world.add(sea.mesh);
  const vs = sea.mesh.userData.vox;
  sea.n = vs.length; sea.base = vs.map((v) => (v.y + 0.5) * V); sea.ph = vs.map((v) => (v.y === WATER - 1 ? v.x * 0.09 + v.z * 0.06 : null));
  B.mechs.forEach((m, mi) => { const g = mechGroup(L.mechs[mi], mi); G.mechGroups.push(g); world.add(g); placeMech(mi, G.at[mi]); });
  B.levers.forEach((lv, i) => { const g0 = B.ground.find((g) => g.x === lv.x && g.z === lv.z); const g = lever(lv.x, lv.z, g0.h, lv.mechs, i); G.levers.push(g); world.add(g); });
  const goal = surface(B, G.at).get(B.goal.join(','));
  G.mailbox = mailbox(); G.mailbox.position.set(B.goal[0] + 0.78, goal ? goal.h : 1, B.goal[1] + 0.24); world.add(G.mailbox);
  G.char = postman(); world.add(G.char); placeChar();
  G.char.rotation.y = 0;
  G.center.set(B.W / 2, Math.max(...B.ground.map((g) => g.h)) / 2 + 0.3, B.H / 2);
  // start with the postman on the near side, so nothing hides him
  const sx = B.start[0] + 0.5 - B.W / 2, sz = B.start[1] + 0.5 - B.H / 2;
  let best = 0, bestDot = -Infinity;
  for (let v = 0; v < 4; v++) { const az = Math.PI / 4 + v * Math.PI / 2, d = sx * Math.sin(az) + sz * Math.cos(az); if (d > bestDot + 1e-6) { bestDot = d; best = v; } }
  G.view = best; G.az = Math.PI / 4 + best * Math.PI / 2;
  sun.position.copy(G.center).add(new THREE.Vector3(-6, 14, 8)); sun.target.position.copy(G.center);
  const reach = Math.max(B.W, B.H) / 2 + 2.5;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach }); sun.shadow.camera.updateProjectionMatrix();
  fit();
  hud();
}

function cellOf(pos, at = G.at) { return surface(G.B, at).get(pos.join(',')); }
function placeChar() { const c = cellOf(G.pos); G.char.position.set(G.pos[0] + 0.5, c ? standH(c) : 1, G.pos[1] + 0.5); }

// ------------------------------------------------------------------ camera
const EL = 0.66;
// how far the island reaches from its middle, on screen, seen from this side
function extent(B, az) {
  if (!B.cols) { // each column's top and bottom (trees and the tallest place a part goes count too)
    B.cols = B.ground.map((g) => [g.x, g.z, g.h + (g.tree ? 2.4 : 0.6), 0.3]);
    B.mechs.forEach((m) => m.states.flat().forEach((c) => B.cols.push([c.x, c.z, c.h + 0.6, 0.3])));
    for (const [x, z] of [[-1, -1], [B.W, -1], [-1, B.H], [B.W, B.H]]) B.cols.push([x, z, SEA_Y + 0.9, -SLAB * V]); // the block's corners and its bank
  }
  const s = Math.sin(az), c = Math.cos(az), se = Math.sin(EL), ce = Math.cos(EL);
  const r = [Infinity, -Infinity, Infinity, -Infinity]; // left, right, bottom, top on screen
  for (const [cx, cz, top, bot] of B.cols) for (const x of [cx, cx + 1]) for (const z of [cz, cz + 1]) for (const y of [bot, top]) {
    const px = x - G.center.x, py = y - G.center.y, pz = z - G.center.z;
    const sx = px * c - pz * s, sy = -se * s * px + ce * py - se * c * pz;
    r[0] = Math.min(r[0], sx); r[1] = Math.max(r[1], sx); r[2] = Math.min(r[2], sy); r[3] = Math.max(r[3], sy);
  }
  return r;
}
function frame3d() {
  const w = innerWidth, h = innerHeight, a = w / h, B = G.B;
  if (!B) return;
  // fit the island between the bars at the top and bottom, with a little sea around it
  const [l, rt, b, t] = extent(B, G.az), barTop = w < 560 ? 76 : 70, barBot = w < 560 ? 120 : 80;
  const k = Math.max((rt - l) * 1.12 / w, (t - b) * 1.1 / Math.max(120, h - barTop - barBot)); // world units per pixel
  const mx = (l + rt) / 2, my = (b + t) / 2 - k * (barBot - barTop) / 2;
  // zoomed in, the view centres on a spot of the island (fx, fz from its middle), so turning keeps it;
  // the spot stays where the zoomed view still lies inside the whole island's frame
  const z = G.zoom || 1, kz = k / z, lx = (k * w / 2) * (1 - 1 / z), ly = (k * h / 2) * (1 - 1 / z);
  let [cx, cy] = toScreen(G.fx || 0, G.fz || 0);
  cx = Math.max(mx - lx, Math.min(mx + lx, cx)); cy = Math.max(my - ly, Math.min(my + ly, cy));
  [G.fx, G.fz] = toWorld(cx, cy); G.kfit = k; G.kz = kz;
  camera.left = cx - (kz * w) / 2; camera.right = cx + (kz * w) / 2;
  camera.bottom = cy - (kz * h) / 2; camera.top = cy + (kz * h) / 2;
  camera.updateProjectionMatrix();
}
// a flat step on the island to where it shows on screen (in world units), and back
function toScreen(px, pz) { const s = Math.sin(G.az), c = Math.cos(G.az), se = Math.sin(EL); return [px * c - pz * s, -se * (s * px + c * pz)]; }
function toWorld(sx, sy) { const s = Math.sin(G.az), c = Math.cos(G.az), t = -sy / Math.sin(EL); return [c * sx + s * t, -s * sx + c * t]; }
const ZMAX = 4;
// zoom to z, keeping what is under the page point (px, py) where it is
function zoomTo(z, px = innerWidth / 2, py = innerHeight / 2) {
  if (!G.B) return;
  z = Math.max(1, Math.min(ZMAX, z));
  const [ox, oy] = toScreen(G.fx, G.fz), was = G.kz, now = G.kfit / z, dx = px - innerWidth / 2, dy = innerHeight / 2 - py;
  G.zoom = z; [G.fx, G.fz] = toWorld(ox + dx * (was - now), oy + dy * (was - now));
  aim(); zoomUi();
}
// move the view as if the island were dragged by (dx, dy) pixels
function panBy(dx, dy) {
  if (!G.B || G.zoom <= 1) return;
  const [ox, oy] = toScreen(G.fx, G.fz);
  [G.fx, G.fz] = toWorld(ox - dx * G.kz, oy + dy * G.kz);
  aim();
}
function zoomUi() {
  $('#zoom-in').disabled = G.zoom >= ZMAX - 1e-3;
  $('#zoom-out').disabled = G.zoom <= 1 + 1e-3;
}
function fit() {
  renderer.setSize(innerWidth, innerHeight, false);
  aim();
}
function aim() {
  const el = EL, d = 40;
  camera.position.set(G.center.x + Math.sin(G.az) * Math.cos(el) * d, G.center.y + Math.sin(el) * d, G.center.z + Math.cos(G.az) * Math.cos(el) * d);
  camera.lookAt(G.center);
  frame3d();
}
function turnView(dir) {
  G.view += dir;
  const from = G.az, to = Math.PI / 4 + G.view * Math.PI / 2;
  tween(380, (k) => { G.az = from + (to - from) * ease(k); aim(); });
}
addEventListener('resize', fit);

// ------------------------------------------------------------------ time
const tweens = [];
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
function tween(ms, fn) { return new Promise((res) => tweens.push({ t0: performance.now(), ms, fn, res })); }
function frame(t) {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i], k = Math.min(1, (t - tw.t0) / tw.ms);
    tw.fn(k);
    if (k >= 1) { tweens.splice(i, 1); tw.res(); }
  }
  waves(t);
  if (G.char && !G.busy) G.char.children[2].scale.y = 1 + Math.sin(t / 380) * 0.02; // breathing
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ------------------------------------------------------------------ playing
const snap = () => ({ at: G.at.slice(), pos: G.pos.slice(), pulls: G.pulls });

async function walkTo(x, z) {
  if (G.busy || G.won) return;
  const s = surface(G.B, G.at), p = path(s, G.pos, [x, z]);
  if (!p) { nope(x, z); return; }
  if (p.length < 2) return;
  G.hist.push(snap());
  G.busy = true;
  for (let i = 1; i < p.length; i++) {
    const a = s.get(p[i - 1].join(',')), b = s.get(p[i].join(','));
    const ax = a.x + 0.5, az = a.z + 0.5, ay = standH(a), bx = b.x + 0.5, bz = b.z + 0.5, by = standH(b);
    G.char.rotation.y = Math.atan2(bx - ax, bz - az);
    const legs = G.char.userData.legs;
    await tween(170, (k) => {
      G.char.position.set(ax + (bx - ax) * k, ay + (by - ay) * k + Math.sin(k * Math.PI) * 0.09, az + (bz - az) * k);
      legs[0].position.z = Math.sin(k * Math.PI * 2) * 0.04; legs[1].position.z = -legs[0].position.z;
    });
    G.pos = p[i];
  }
  G.busy = false;
  arrived();
}

async function pullLever(l) {
  if (G.busy || G.won) return;
  const lv = G.B.levers[l], before = snap(), on = cellOf(G.pos);
  const r = pull(G.B, G.at, G.pos, lv);
  G.hist.push(before);
  G.busy = true; marker.visible = false;
  const arm = G.levers[l].userData.arm, a0 = arm.rotation.x;
  tween(220, (k) => { arm.rotation.x = a0 + (-a0 - a0) * ease(k); });
  const riding = on && on.mech >= 0 && lv.mechs.includes(on.mech) ? G.mechGroups[on.mech] : null;
  if (riding) riding.attach(G.char);
  await Promise.all(lv.mechs.map((mi) => {
    const m = G.B.L.mechs[mi], g = G.mechGroups[mi], k0 = G.at[mi], k1 = r.at[mi];
    if (m.type === 'turn') {
      let d = (((m.turns[k1] - m.turns[k0]) % 4) + 4) % 4; if (d === 3) d = -1;
      const from = -m.turns[k0] * Math.PI / 2, to = from - d * Math.PI / 2;
      return tween(650, (k) => { g.rotation.y = from + (to - from) * ease(k); });
    }
    const p0 = g.position.clone(); placeMech(mi, k1); const p1 = g.position.clone(); g.position.copy(p0);
    return tween(600, (k) => { g.position.lerpVectors(p0, p1, ease(k)); });
  }));
  if (riding) world.attach(G.char);
  G.at = r.at; G.pos = r.pos; G.pulls++;
  lv.mechs.forEach((mi) => placeMech(mi, G.at[mi]));
  placeChar();
  G.busy = false;
  hud();
  arrived();
}

function undo() {
  if (G.busy || G.won || !G.hist.length) return;
  const s = G.hist.pop();
  G.at = s.at; G.pos = s.pos; G.pulls = s.pulls;
  G.mechGroups.forEach((_, mi) => placeMech(mi, G.at[mi]));
  placeChar(); hud();
}

async function arrived() {
  if (G.won || G.pos[0] !== G.B.goal[0] || G.pos[1] !== G.B.goal[1]) return;
  G.won = true; G.busy = true; marker.visible = false;
  G.char.rotation.y = Math.atan2(0.28, -0.26);
  const f = G.mailbox.userData.flag;
  const letter = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.11), solid(0xfffaf0));
  world.add(letter);
  const s = G.char.position.clone().add(new THREE.Vector3(0, 0.3, 0)), e = G.mailbox.position.clone().add(new THREE.Vector3(0, 0.5, 0.1));
  await tween(520, (k) => { letter.position.lerpVectors(s, e, k); letter.position.y += Math.sin(k * Math.PI) * 0.35; letter.rotation.y = k * 6; });
  world.remove(letter);
  await tween(300, (k) => { f.rotation.x = Math.PI / 2 * (1 - ease(k)); });
  await tween(260, (k) => { G.char.position.y = standH(cellOf(G.pos)) + Math.sin(k * Math.PI) * 0.22; });
  const par = G.B.L.par, stars = G.pulls <= par ? 3 : G.pulls <= par + 2 ? 2 : 1;
  const sv = load(); sv.stars[G.li] = Math.max(sv.stars[G.li] || 0, stars); store(sv);
  showWin(stars);
  if (Account.signedIn) {
    const total = totalStars(sv);
    Account.submit('diorama', 'stars', total, { islands: Object.keys(sv.stars).length }).then((r) => {
      if (r && r.mine && !$('#win').hidden) $('#win-rank').textContent = `별 ${total}개로 전체 ${r.mine.rank}위예요.`;
    });
  }
}

// ------------------------------------------------------------------ pointer: tap to walk or pull, drag to turn the island
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function hit(ev) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const h = ray.intersectObjects(G.pickables, false)[0];
  if (!h) return null;
  const meta = h.object.userData.meta;
  const m = Array.isArray(meta) ? meta[h.instanceId] : meta;
  if (!m) return null;
  if (m.k === 'mech') { const c = G.B.mechs[m.m].states[G.at[m.m]][m.idx]; return { k: 'cell', x: c.x, z: c.z }; }
  if (m.k === 'cell') { const l = G.B.levers.findIndex((lv) => lv.x === m.x && lv.z === m.z); if (l >= 0) return { k: 'lever', l }; }
  return m;
}
// zoomed in, a drag moves the view instead; two fingers spread to zoom and move to slide the view
let down = null, pinch = null;
const pts = new Map();
const spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
const middle = () => { const [a, b] = [...pts.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
canvas.addEventListener('pointerdown', (e) => {
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* a pointer that is already gone */ }
  if (pts.size === 1) down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, drag: false, pan: false };
  else if (pts.size === 2) { down = null; pinch = { d: spread(), m: middle() }; marker.visible = false; }
});
canvas.addEventListener('pointermove', (e) => {
  if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch) {
    if (pts.size < 2) return;
    const d = spread(), m = middle();
    if (pinch.d > 0 && d > 0) zoomTo(G.zoom * d / pinch.d, m.x, m.y);
    panBy(m.x - pinch.m.x, m.y - pinch.m.y);
    pinch = { d, m };
    return;
  }
  if (down) {
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) down.drag = true;
    if (down.drag && (G.zoom > 1.001 || down.pan)) { panBy(e.clientX - down.lx, e.clientY - down.ly); down.pan = true; }
    down.lx = e.clientX; down.ly = e.clientY;
    return;
  }
  if (e.pointerType !== 'mouse' || G.busy || G.won || !G.B) return;
  hover(hit(e));
});
const lift = (e) => { pts.delete(e.pointerId); if (pinch && pts.size < 2) { pinch = null; down = null; } };
canvas.addEventListener('pointercancel', (e) => { lift(e); down = null; });
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (!$('#hud').hidden) zoomTo(G.zoom * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : e.ctrlKey ? 0.01 : 0.0015)), e.clientX, e.clientY);
}, { passive: false });
// Safari zooms the whole page on its own pinch gestures; the island takes them instead
for (const t of ['gesturestart', 'gesturechange', 'gestureend']) addEventListener(t, (e) => e.preventDefault(), { passive: false });
canvas.addEventListener('pointerup', (e) => {
  const wasPinch = !!pinch; lift(e);
  if (!down || wasPinch) return;
  const d = down; down = null;
  if (d.drag) { const dx = e.clientX - d.x; if (!d.pan && Math.abs(dx) > 50) turnView(dx > 0 ? -1 : 1); return; }
  const t = hit(e);
  if (!t || !G.B) return;
  if (t.k === 'lever') pullLever(t.l);
  else walkTo(t.x, t.z);
});
canvas.addEventListener('pointerleave', () => { marker.visible = false; });
function hover(t) {
  const c = t && t.k === 'cell' ? cellOf([t.x, t.z]) : null;
  if (!c) { marker.visible = false; canvas.style.cursor = t && t.k === 'lever' ? 'pointer' : 'default'; return; }
  const ok = !!path(surface(G.B, G.at), G.pos, [c.x, c.z]);
  marker.material.color.set(ok ? 0xffffff : 0xff8a7a);
  marker.position.set(c.x + 0.5, standH(c) + 0.02, c.z + 0.5);
  marker.visible = true;
  canvas.style.cursor = ok ? 'pointer' : 'not-allowed';
}
async function nope(x, z) {
  const c = cellOf([x, z]);
  if (!c) return;
  marker.material.color.set(0xff8a7a); marker.position.set(c.x + 0.5, standH(c) + 0.02, c.z + 0.5); marker.visible = true;
  await tween(500, (k) => { marker.material.opacity = 0.5 * (1 - k); });
  marker.visible = false; marker.material.opacity = 0.35;
}

// ------------------------------------------------------------------ screens
const $ = (s) => document.querySelector(s);
// the stars go to the account's file on the server (records.js); an account's and this browser's
// put together keep the best of each island
const cleanStars = (st) => {
  const out = {};
  for (const [k, v] of Object.entries(st || {})) { const n = Math.max(0, Math.min(3, v | 0)); if (n && +k >= 0 && +k < LEVELS.length) out[k] = n; }
  return out;
};
const REC = makeRecords('diorama', {
  empty: () => ({ stars: {} }),
  legacyKey: SAVE,
  merge: (cloud, here) => {
    const a = cleanStars(cloud && cloud.stars), b = cleanStars(here && here.stars);
    for (const [k, v] of Object.entries(b)) a[k] = Math.max(a[k] || 0, v);
    return { stars: a };
  },
  onLoad: () => { if (!$('#menu').hidden) showMenu(); },
});
function load() { return { stars: { ...REC.data.stars } }; }
function store(v) { REC.save({ stars: { ...v.stars } }); }
const starStr = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
const starHtml = (n) => '<em>' + '★'.repeat(n) + '</em>' + '★'.repeat(3 - n);

function hud() {
  const L = G.B.L;
  $('#lv-no').textContent = `섬 ${G.li + 1}`;
  $('#lv-name').textContent = L.name;
  $('#pulls').textContent = L.levers ? `레버 ${G.pulls}번 (최소 ${L.par}번)` : '';
  $('#hint').textContent = L.hint;
  $('#undo').disabled = !G.hist.length;
}
function showMenu() {
  const sv = load();
  $('#levels').innerHTML = LEVELS.map((L, i) => {
    const open = i === 0 || sv.stars[i - 1];
    return `<button class="lv" data-i="${i}" ${open ? '' : 'disabled'}><b>${i + 1}</b><span>${L.name}</span><i>${open ? starHtml(sv.stars[i] || 0) : '잠김'}</i></button>`;
  }).join('');
  document.querySelectorAll('.lv').forEach((b) => b.addEventListener('click', () => play(+b.dataset.i)));
  $('#menu').hidden = false; $('#hud').hidden = true; $('#win').hidden = true;
}
function play(i) {
  $('#menu').hidden = true; $('#win').hidden = true; $('#hud').hidden = false;
  openLevel(i);
}
function showWin(stars) {
  const L = G.B.L, last = G.li === LEVELS.length - 1;
  $('#win-rank').textContent = Account.signedIn ? '' : '로그인하면 모은 별이 순위에 올라가요.';
  $('#win-stars').textContent = starStr(stars);
  $('#win-text').textContent = L.levers ? `레버를 ${G.pulls}번 당겼어요. 가장 적게는 ${L.par}번이에요.` : '편지를 무사히 넣었어요.';
  $('#win-title').textContent = last ? '모든 섬에 배달했어요' : '배달 완료';
  $('#next').hidden = last;
  $('#win').hidden = false;
}
// ------------------------------------------------------------------ the account (the STEMRUSH account, for every game here)
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const totalStars = (sv) => Object.values(sv.stars).reduce((a, b) => a + (b || 0), 0);
// the ranking gets the total once the account's stars are in
async function syncAccount() {
  await REC.ready;
  const sv = load();
  if (Account.signedIn && totalStars(sv)) Account.submit('diorama', 'stars', totalStars(sv), { islands: Object.keys(sv.stars).length });
}
function renderAccount() {
  const el = $('#acct');
  if (Account.signedIn) el.innerHTML = `<span><b>${esc(Account.name)}</b> 계정의 기록 파일에 저장하고 있어요</span>`;
  else el.innerHTML = '<span>로그인하면 별이 계정 파일로 저장되고, 순위에 올라가고, 다른 기기에서도 이어서 할 수 있어요.</span><button class="btn" id="acct-in">로그인</button>';
  $('#acct-in')?.addEventListener('click', () => Account.open());
}
Account.onChange(() => { renderAccount(); syncAccount(); });
renderAccount();
Account.check().then(() => { renderAccount(); syncAccount(); });

$('#next').addEventListener('click', () => play(G.li + 1));
$('#again').addEventListener('click', () => play(G.li));
$('#to-menu').addEventListener('click', showMenu);
$('#back').addEventListener('click', showMenu);
$('#reset').addEventListener('click', () => { if (!G.busy) play(G.li); });
$('#undo').addEventListener('click', undo);
$('#rot-l').addEventListener('click', () => turnView(-1));
$('#rot-r').addEventListener('click', () => turnView(1));
$('#zoom-in').addEventListener('click', () => zoomTo(G.zoom * 1.5));
$('#zoom-out').addEventListener('click', () => zoomTo(G.zoom / 1.5));
addEventListener('keydown', (e) => {
  if ($('#hud').hidden) return;
  if (e.key === 'q' || e.key === 'Q') turnView(-1);
  else if (e.key === 'e' || e.key === 'E') turnView(1);
  else if (e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') undo();
  else if (e.key === 'r' || e.key === 'R') { if (!G.busy) play(G.li); }
  else if (e.key === '+' || e.key === '=') zoomTo(G.zoom * 1.5);
  else if (e.key === '-' || e.key === '_') zoomTo(G.zoom / 1.5);
  else if (e.key === '0') zoomTo(1);
  else if (e.key === 'Escape') showMenu();
});

if (matchMedia('(pointer: coarse)').matches) $('#turn-tip').textContent = '섬 돌리기: 화면을 옆으로 밀기 · 확대: 두 손가락';
// the menu floats over the first island
openLevel(0);
showMenu();
window.GAME = { G, play, walkTo, pullLever, undo, turnView, LEVELS,
  // for tests: what a tap at a point of the page lands on, and where a cell's top is on the page
  hitAt: (x, y) => hit({ clientX: x, clientY: y }),
  setView: (v) => { G.view = v; G.az = Math.PI / 4 + v * Math.PI / 2; aim(); },
  screenOf: (x, z, h) => { const v = new THREE.Vector3(x + 0.5, h, z + 0.5).project(camera), r = canvas.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
  snap: (type, q) => { renderer.render(scene, camera); return canvas.toDataURL(type, q); } };
