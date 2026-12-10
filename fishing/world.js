// Ripplecast: the island, the fisher and everything that moves on screen. The rules are in game.js.
import * as THREE from 'three';
import { FISH, getSprite, SW, SH } from './fish.js';
import { Grid, meshGrid, voxelMaterial } from './voxels.js';

export const V = 1 / 3;                // the fisher, boats and caught fish are built from voxels a third of a cell
const N = 6, FV = 1 / N;               // the island is finer: six voxels to a cell
export const SEA_TOP = 4 * FV, FRESH_TOP = 10 * FV;
const rnd = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const pick = (a, x, y, z) => a[Math.floor(rnd(x, y, z) * a.length) % a.length];
const rand = (a, b) => a + Math.random() * (b - a);
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
const shade = (hex, f) => new THREE.Color(hex).multiplyScalar(f).getHex();
const mix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k).getHex();
// smooth noise, for patches of colour bigger than one voxel
const vnoise = (x, z, s) => {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = rnd(i, s, j), b = rnd(i + 1, s, j), c = rnd(i, s, j + 1), d = rnd(i + 1, s, j + 1);
  const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
};
const C = {
  grass: [0x5dbb4f, 0x57b54a, 0x63c254, 0x52ae45], meadow: [0x7ccf5c, 0x86d464, 0x74c656], shadeGrass: [0x3f9a40, 0x44a043],
  sand: [0xeed9a2, 0xe6d095, 0xf3e0ad], wetSand: [0xd6c48c, 0xcdbb84], shoal: [0x8ccaa4, 0x82c19b, 0x95d0aa], seabed: [0x4d9188, 0x46887f, 0x55998f],
  dirt: [0x8a6440, 0x7d5a39, 0x96704a], stone: [0x8f8c84, 0x85827a, 0x9a978e], bed: [0x7d8a5a, 0x758052, 0x8a9466],
  slab: [0x3d6b4f, 0x376448, 0x416f52], slabLow: [0x2c5240, 0x284c3b],
  plank: [0xc89a64, 0xbd8f5a, 0xd2a56e], post: [0x6b4e36, 0x5e442f],
  leaf: [[0x2f9a48, 0x37a751, 0x28903f, 0x3fb259], [0x55b84a, 0x62c455, 0x4aa843, 0x6fcd5e], [0x3aa59a, 0x46b3a6, 0x329288, 0x5cc2b4]],
  pine: [0x1f7a45, 0x258650, 0x1a6c3d, 0x2c9257], trunk: [0x7a5232, 0x6d4a2d, 0x86603c],
  wall: [0xdcc57e, 0xd2bb72], roof: [0x5a9bb0, 0x4f8ea3, 0x66a7bb], moss: [0x4caf50, 0x5cbc5a, 0x3f9f47],
  rock: [0x9a9890, 0x8c8a82, 0xa8a69e, 0x7f7d76], blossom: [0xfdf8f2, 0xf9e6ee, 0xf6c8d6],
  flower: [0xfff4e0, 0xf6cf4a, 0xf08aa6, 0xb7a6f2, 0xff9a6a], weed: [0x4aa848, 0x3f9a3f, 0x5cbc54, 0x6ac85c, 0x8fd16a], reed: [0x6aa84a, 0x7db456, 0x5e9a42],
  sea: [0x2c9db3, 0x2896ac, 0x33a6bb], fresh: [0x45b2c2, 0x3fabbb, 0x4cbaca], foam: [0xf2fbfa, 0xe4f5f3],
};

// ------------------------------------------------------------------ the island
// ~ sea, s sand, g grass, f flowers, t tree, G hill, p pond, r river, b bridge over the river, h shop, D/d pier
export const MAP = [
  '~~~~~~~~~~~~~~~~~~',
  '~~ssgggggggggsss~~',
  '~sgggtgggtgGGggss~',
  '~sgtgpppgggGGtgss~',
  '~sggpppppggggggss~',
  '~sgfgpppgggghhgss~',
  '~sggtgrggfgghhggs~',
  '~sgfggrgggggggtgs~',
  '~sgtggbgggtgggggs~',
  '~ssgggrggggggggss~',
  '~~ssss~ssssssDss~~',
  '~~~~~~~~~~~~~d~~~~',
  '~~~~~~~~~~~~~d~~~~',
  '~~~~~~~~~~~~~d~~~~',
];
export const MW = 18, MH = 14;
if (MAP.some((r) => r.length !== MW) || MAP.length !== MH) throw new Error('map rows must be ' + MW + ' wide');
export const cellAt = (x, z) => (x >= 0 && z >= 0 && x < MW && z < MH ? MAP[z][x] : '~');
const GROUND = { s: 1, D: 1, g: 2, f: 2, t: 2, h: 2, G: 3, p: 1, r: 1, b: 1 };
const FEET = { s: 1, D: 8 * FV, d: 8 * FV, g: 2, f: 2, G: 3, b: 14 * FV };
export const SPOTS = {
  pond: { name: '연못', stand: [9, 4], water: 'p' },
  river: { name: '강', stand: [7, 7], water: 'r' },
  sea: { name: '바다', stand: [13, 13], water: '~' },
};
// the island sits on a square of sea, like a model on a table
const TILE = { x0: 0, x1: 18, z0: 0, z1: 17 }, LB = -6;

// ------------------------------------------------------------------ materials
function edgeTex(rim, low) {
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const x = c.getContext('2d');
  x.fillStyle = rim; x.fillRect(0, 0, 16, 16);
  x.fillStyle = low; x.fillRect(1, 1, 14, 14);
  x.fillStyle = '#ffffff'; x.fillRect(1, 1, 14, 13);
  x.fillStyle = '#f4f4f4'; x.fillRect(2, 2, 13, 12);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.anisotropy = 4;
  return t;
}
const EDGE = edgeTex('#b4b4b4', '#d6d6d6'), SOFT = edgeTex('#e2e2e2', '#eeeeee');
const cube = new THREE.BoxGeometry(V, V, V), fine = new THREE.BoxGeometry(FV, FV, FV), unit = new THREE.BoxGeometry(1, 1, 1);
const voxMat = new THREE.MeshStandardMaterial({ roughness: 0.95, map: EDGE });
const landMat = voxelMaterial(FV, { roughness: 0.9 });
const waterMat = voxelMaterial(FV, { transparent: true, opacity: 0.6, roughness: 0.25, emissive: 0x0f3a42, depthWrite: false });
const glowMat = voxelMaterial(FV, { emissive: 0xffc46a, emissiveIntensity: 0 });
const fallMat = new THREE.MeshStandardMaterial({ roughness: 0.4, map: SOFT, transparent: true, opacity: 0.9, emissive: 0x15474a });
const solid = (color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness, map: EDGE });

class Vox {
  constructor(geo = cube, mat = voxMat) { this.geo = geo; this.mat = mat; this.p = []; this.c = []; }
  put(x, y, z, color) { this.p.push(x, y, z); this.c.push(color); }
  mesh(shadow = true) {
    const n = this.c.length, m = new THREE.InstancedMesh(this.geo, this.mat, Math.max(1, n)), o = new THREE.Object3D(), col = new THREE.Color();
    for (let i = 0; i < n; i++) { o.position.set(this.p[3 * i], this.p[3 * i + 1], this.p[3 * i + 2]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.setHex(this.c[i])); }
    m.count = n; m.castShadow = shadow; m.receiveShadow = true;
    return m;
  }
}

// ------------------------------------------------------------------ the scene
let renderer, scene, camera, fpCam, sun, hemi, view;
const lamps = [];
const G = { center: new THREE.Vector3(MW / 2, 1.2, (TILE.z0 + TILE.z1) / 2), az: Math.PI / 4, azT: Math.PI / 4, cols: [], night: 0, sky: 0xcfe6ea };
const EL = 0.62;
let fall = null, fallL = [];
const CHIMNEY = new THREE.Vector3((80 + 1) * FV, 29 * FV, (32 + 1) * FV);

function buildIsland() {
  const X0 = TILE.x0 * N, Z0 = TILE.z0 * N, NX = (TILE.x1 - TILE.x0) * N, NZ = (TILE.z1 - TILE.z0) * N, NY = 46;
  const land = new Grid(X0, LB, Z0, NX, NY, NZ, FV), water = new Grid(X0, LB, Z0, NX, NY, NZ, FV), glows = new Grid(X0, LB, Z0, NX, NY, NZ, FV);
  const put = (X, L, Z, col) => { land.set(X, L, Z, col); water.clear(X, L, Z); };
  const free = (X, L, Z) => !land.has(X, L, Z);
  const wet = (c) => c === 'p' || c === 'r' || c === 'b';
  const sea = (c) => c === '~' || c === 'd';
  const landCells = [];
  for (let z = 0; z < MH; z++) for (let x = 0; x < MW; x++) if (!sea(MAP[z][x])) landCells.push([x, z]);
  // how far a point is from the island, in cells, and how far a point in the pond is from its bank
  const distTo = (px, pz, cells) => {
    let d = 99;
    for (const [lx, lz] of cells) d = Math.min(d, Math.hypot(Math.max(lx - px, 0, px - lx - 1), Math.max(lz - pz, 0, pz - lz - 1)));
    return d;
  };
  const slab = (X, L, Z) => (L <= LB + 1 ? pick(C.slabLow, X, L, Z) : pick(C.slab, X, L, Z));
  const stands = Object.values(SPOTS).map((s) => s.stand);
  const nearStand = (x, z, r = 1) => stands.some(([a, b]) => Math.abs(a - x) <= r && Math.abs(b - z) <= r);

  // the ground, column by column
  for (let Z = Z0; Z < Z0 + NZ; Z++) for (let X = X0; X < X0 + NX; X++) {
    const x = Math.floor(X / N), z = Math.floor(Z / N), c = cellAt(x, z), px = (X + 0.5) / N, pz = (Z + 0.5) / N;
    if (sea(c)) {
      const d = distTo(px, pz, landCells) + (rnd(X, 7, Z) - 0.5) * 0.4;
      const top = d < 0.3 ? 3 : d < 1.0 ? 2 : d < 2.1 ? 1 : 0;
      for (let L = LB; L < top; L++) land.set(X, L, Z, L < top - 1 ? slab(X, L, Z) : pick(top === 3 ? C.wetSand : top === 2 ? C.shoal : top === 1 ? C.shoal.map((h) => shade(h, 0.86)) : C.seabed, X, L, Z));
      for (let L = top; L <= 3; L++) water.set(X, L, Z, L === 3 && d < 0.45 && rnd(X, 9, Z) < 0.45 ? pick(C.foam, X, 1, Z) : pick(C.sea, X, L, Z));
      // seaweed on the deep floor
      if (top <= 1 && rnd(X, 13, Z) < 0.02) for (let L = top, h = 1 + Math.floor(rnd(X, 14, Z) * 3); L < top + h && L < 3; L++) land.set(X, L, Z, pick([0x2f8a5a, 0x3a9a62], X, L, Z));
      continue;
    }
    let top = GROUND[c] * N;
    if (wet(c)) {
      const bank = [];
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (!wet(cellAt(x + dx, z + dz))) bank.push([x + dx, z + dz]);
      const d = distTo(px, pz, bank) + (rnd(X, 5, Z) - 0.5) * 0.15;
      top = d > 0.45 ? 4 : d > 0.2 ? 5 : 6;
      for (let L = top; L <= 9; L++) water.set(X, L, Z, pick(C.fresh, X, L, Z));
    }
    const beach = c === 's' || c === 'D', n = vnoise(X / 9, Z / 9, 1);
    for (let L = LB; L < top; L++) {
      let col;
      if (L < 0) col = slab(X, L, Z);
      else if (wet(c)) col = L === top - 1 ? (rnd(X, L, Z) < 0.12 ? pick(C.stone, X, L, Z) : pick(C.bed, X, L, Z)) : pick(C.stone, X, L, Z);
      else if (beach) col = L >= top - 4 ? pick(C.sand, X, L, Z) : shade(pick(C.sand, X, L, Z), 0.9);
      else if (L === top - 1) col = n > 0.62 ? pick(C.meadow, X, L, Z) : n < 0.25 ? mix(pick(C.grass, X, L, Z), C.shadeGrass[0], 0.4) : pick(C.grass, X, L, Z);
      else if (L === top - 2 && rnd(X, L, Z) < 0.75) col = shade(pick(C.grass, X, L, Z), 0.88);
      else if (L >= top - 5) col = pick(C.dirt, X, L, Z);
      else col = L % 3 === 0 ? shade(pick(C.dirt, X, L, Z), 0.85) : pick(C.stone, X, L, Z);
      land.set(X, L, Z, col);
    }
  }
  for (let z = 0; z < MH; z++) for (let x = 0; x < MW; x++) {
    const c = MAP[z][x];
    if (!sea(c)) G.cols.push([x, z, GROUND[c] + (c === 't' ? 2.6 : c === 'h' ? 2.6 : 0.3)]);
  }

  // weeds, tufts, reeds by the water, flowers and shells
  for (let Z = 0; Z < MH * N; Z++) for (let X = 0; X < MW * N; X++) {
    const x = Math.floor(X / N), z = Math.floor(Z / N), c = MAP[z][x];
    if (sea(c) || wet(c) || c === 'h' || c === 'D' || nearStand(x, z, 0)) continue;
    const top = GROUND[c] * N, r = rnd(X, 21, Z), clump = vnoise(X / 5, Z / 5, 3);
    const byWater = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => wet(cellAt(x + dx, z + dz)));
    if (c === 's') {
      if (r < 0.012) put(X, top, Z, pick([0xfdf3e6, 0xb9ad98, 0xf2c4b4], X, 1, Z));
      else if (r < 0.03 && clump > 0.55) for (let L = top; L < top + 2; L++) put(X, L, Z, pick(C.reed, X, L, Z));
      continue;
    }
    if (byWater && r < 0.14) { // reeds, some with a brown head
      const h = 2 + Math.floor(rnd(X, 22, Z) * 2);
      for (let L = top; L < top + h; L++) put(X, L, Z, pick(C.reed, X, L, Z));
      if (rnd(X, 23, Z) < 0.2) put(X, top + h, Z, 0x8a5a34);
    } else if (c === 'f' ? r < 0.12 : r < 0.008) {
      put(X, top, Z, pick(C.weed, X, 2, Z)); put(X, top + 1, Z, pick(C.flower, x, X, z + Z));
    } else if (r < 0.025 + (clump > 0.66 ? 0.09 : 0)) { // weeds grow in clumps
      const h = rnd(X, 24, Z) < 0.75 ? 1 : 2;
      for (let L = top; L < top + h; L++) put(X, L, Z, shade(pick(C.weed, X, L, Z), 1 - (L - top) * 0.04 + 0.08 * (L - top)));
    }
  }

  // trees: round leafy ones and pines
  const blob = (cx, cy, cz, r, cols, lean = 1) => {
    const R = Math.ceil(r + 1);
    for (let dy = -R; dy <= R; dy++) for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      const X = Math.round(cx + dx), L = Math.round(cy + dy), Z = Math.round(cz + dz);
      const d = Math.hypot(dx, dy * 1.12, dz) + (rnd(X, L, Z) - 0.5) * 0.9;
      if (d > r || !free(X, L, Z)) continue;
      const up = dy / r, col = pick(cols, X, L, Z);
      put(X, L, Z, shade(col, up > 0.35 ? 1.1 * lean : up < -0.4 ? 0.85 : 1));
    }
  };
  for (let z = 0; z < MH; z++) for (let x = 0; x < MW; x++) {
    if (MAP[z][x] !== 't') continue;
    const cx = x * N + 2.5, cz = z * N + 2.5, base = GROUND.t * N, pineTree = rnd(x, 3, z) < 0.4;
    const trunkH = pineTree ? 4 : 7;
    for (let L = base; L < base + trunkH; L++) for (const [i, j] of [[2, 2], [3, 2], [2, 3], [3, 3]]) put(x * N + i, L, z * N + j, pick(C.trunk, x + i, L, z + j));
    if (pineTree) {
      for (let tier = 0; tier < 4; tier++) {
        const yb = base + 3 + tier * 3.3, r0 = 5.4 - tier * 1.25;
        for (let l = 0; l < 4; l++) {
          const r = r0 * (1 - l / 4.6), L = Math.round(yb + l);
          for (let dz = -6; dz <= 6; dz++) for (let dx = -6; dx <= 6; dx++) {
            const X = Math.round(cx + dx), Z = Math.round(cz + dz);
            if (Math.hypot(dx, dz) + (rnd(X, L, Z) - 0.5) * 0.8 > r || !free(X, L, Z)) continue;
            put(X, L, Z, shade(pick(C.pine, X, L, Z), l === 0 ? 0.86 : 1 + l * 0.03));
          }
        }
      }
      put(Math.round(cx), base + 17, Math.round(cz), C.pine[3]);
    } else {
      const cols = C.leaf[Math.floor(rnd(x, 4, z) * 3)];
      blob(cx, base + 10, cz, 4.4, cols); blob(cx + 2.2, base + 8, cz - 1.4, 3.2, cols); blob(cx - 2, base + 8.5, cz + 2.2, 3.1, cols); blob(cx + 0.5, base + 12.6, cz + 0.8, 2.8, cols);
      put(Math.round(cx) + 3, base + 5, Math.round(cz), C.trunk[1]); // a little branch
    }
  }
  // bushes along the island's edge and by the trees, some of them in bloom
  for (let z = 0; z < MH; z++) for (let x = 0; x < MW; x++) {
    const c = MAP[z][x];
    if ((c !== 'g' && c !== 'f') || nearStand(x, z)) continue;
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => ['s', '~', 't'].includes(cellAt(x + dx, z + dz)));
    if (!edge || rnd(x, 11, z) > 0.33) continue;
    const bx = x * N + 1.5 + rnd(x, 12, z) * 3, bz = z * N + 1.5 + rnd(z, 12, x) * 3, r = 1.7 + rnd(x, 13, z) * 0.8;
    const bloom = rnd(x, 14, z) < 0.35, cols = C.leaf[Math.floor(rnd(x, 15, z) * 2)];
    blob(bx, GROUND[c] * N + r * 0.7, bz, r, bloom ? [...cols, ...C.blossom, ...C.blossom] : cols);
  }

  // the pier: planks on posts
  for (let z = 0; z < MH; z++) for (let x = 0; x < MW; x++) {
    const c = MAP[z][x];
    if (c !== 'D' && c !== 'd') continue;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const X = x * N + i, Z = z * N + j, plank = Math.floor(Z / 2);
      put(X, 7, Z, shade(pick(C.plank, plank, 0, 1), (Z % 2 ? 0.9 : 1) * (i === 0 || i === N - 1 ? 0.88 : 1)));
    }
    if (c === 'd') for (const i of [0, N - 1]) for (let L = LB; L < 7; L++) put(x * N + i, L, z * N + 1, pick(C.post, i, L, z));
    if (z === MH - 1) for (const i of [0, N - 1]) for (let L = 8; L < 10; L++) put(x * N + i, L, z * N + N - 1, C.post[0]);
  }
  // a little arched bridge over the river
  {
    const bx = 6 * N, bz = 8 * N;
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) put(bx + i, i === 0 || i === N - 1 ? 12 : 13, bz + j, shade(pick(C.plank, bx + i, 2, j), i % 2 ? 0.94 : 1));
      for (const X of [bx - 2, bx - 1, bx + N, bx + N + 1]) put(X, 12, bz + j, pick(C.plank, X, 3, j));
    }
    for (const j of [0, N - 1]) { for (const i of [0, N - 1]) for (let L = 13; L < 16; L++) put(bx + i, L, bz + j, C.post[0]); for (let i = 1; i < N - 1; i++) put(bx + i, 15, bz + j, C.post[1]); }
  }
  // the shop: plank walls, a mossy blue roof, a chimney and warm windows
  {
    const HX = 72, HZ = 30, L0 = 12, W0 = HX + 1, W1 = HX + 10, D0 = HZ + 1, D1 = HZ + 10, top = L0 + 9;
    for (let L = L0; L < top; L++) for (let Z = D0; Z <= D1; Z++) for (let X = W0; X <= W1; X++) {
      const ex = X === W0 || X === W1, ez = Z === D0 || Z === D1;
      if (!ex && !ez) continue;
      if (ex && ez) { put(X, L, Z, C.post[0]); continue; }
      const door = Z === D1 && (X === HX + 5 || X === HX + 6) && L < L0 + 5;
      const win = L >= L0 + 3 && L <= L0 + 4 && ((Z === D1 && (X === HX + 2 || X === HX + 3 || X === HX + 8 || X === HX + 9)) || (X === W1 && (Z === HZ + 3 || Z === HZ + 4 || Z === HZ + 7 || Z === HZ + 8)));
      if (door) put(X, L, Z, L === L0 + 4 ? C.post[0] : pick([0x6b4e36, 0x7a5a3e], X, L, Z));
      else if (win) glows.set(X, L, Z, 0xffe2a0);
      else put(X, L, Z, shade(pick(C.wall, Math.floor(L / 2), X, Z), Math.floor(L / 2) % 2 ? 0.94 : 1));
    }
    for (let k = 0; k < 6; k++) for (let Z = HZ + k; Z <= HZ + 11 - k; Z++) for (let X = HX; X <= HX + 11; X++) {
      const moss = vnoise(X / 3, Z / 3 + k, 7) > 0.62;
      put(X, top + k, Z, k === 5 ? 0x3f7a8e : moss ? pick(C.moss, X, k, Z) : shade(pick(C.roof, X, k, Z), (Z + k) % 2 ? 0.93 : 1));
    }
    for (let L = top + 2; L < top + 8; L++) for (const [X, Z] of [[80, 32], [81, 32], [80, 33], [81, 33]]) put(X, L, Z, pick(C.stone, X, L, Z));
    for (let X = HX + 4; X <= HX + 7; X++) put(X, L0, D1 + 1, pick(C.stone, X, 0, 1)); // the step
    for (const [X, col] of [[HX + 5, 0xf08a4a], [HX + 6, 0xf6a868]]) put(X, L0 + 6, D1 + 1, col); // a fish over the door
    for (let L = L0; L < L0 + 3; L++) for (const [X, Z] of [[HX - 2, D1 - 1], [HX - 1, D1 - 1], [HX - 2, D1], [HX - 1, D1]]) put(X, L, Z, L === L0 + 1 ? C.post[0] : C.plank[1]); // a barrel
  }
  // lanterns: by the pier, the shop, the pond and the bridge
  const lantern = (x, z, i, j, base) => {
    const X = x * N + i * 2 + 1, Z = z * N + j * 2 + 1, L = base * 2;
    for (let l = L; l < L + 6; l++) put(X, l, Z, C.post[1]);
    glows.set(X, L + 6, Z, 0xffe2a0); glows.set(X, L + 7, Z, 0xffe2a0); put(X, L + 8, Z, C.post[0]);
    lamps.push(new THREE.Vector3((X + 0.5) * FV, (L + 7) * FV, (Z + 0.5) * FV));
  };
  lantern(13, 11, 0, 1, 4); lantern(13, 13, 2, 0, 4); lantern(11, 7, 1, 1, 6); lantern(9, 3, 1, 1, 6); lantern(7, 9, 0, 0, 6);
  // rocks in the sea
  for (const [x, z] of [[2, 11], [9, 12], [17, 6], [0, 4]]) {
    const cx = x * N + 3, cz = z * N + 3, r = 2.6 + rnd(x, 16, z) * 1.2;
    for (let dy = -6; dy <= 5; dy++) for (let dz = -5; dz <= 5; dz++) for (let dx = -5; dx <= 5; dx++) {
      const X = cx + dx, L = 2 + dy, Z = cz + dz;
      if (Math.hypot(dx, dy * 1.4, dz) + (rnd(X, L, Z) - 0.5) * 1.2 > r) continue;
      put(X, L, Z, L >= 4 && rnd(X, L, Z) < 0.2 ? pick(C.moss, X, L, Z) : pick(C.rock, X, L, Z));
    }
  }

  const hide = (x, y, z) => land.has(x, y, z) || glows.has(x, y, z);
  const lm = meshGrid(land, { material: landMat, hide, below: false }); lm.castShadow = true; lm.receiveShadow = true;
  const gm = meshGrid(glows, { material: glowMat, hide, shade: false, below: false });
  const wm = meshGrid(water, { material: waterMat, hide: (x, y, z) => water.has(x, y, z) || land.has(x, y, z), shade: false, wave: true, below: false });
  wm.receiveShadow = true; wm.renderOrder = 2;
  scene.add(lm, gm, wm);
  // the waterfall where the river drops into the sea
  const wf = new Vox(fine, fallMat);
  for (let L = 4; L <= 9; L++) for (let i = 0; i < N; i++) { wf.put((6 * N + i + 0.5) * FV, (L + 0.5) * FV, (10 * N + 0.5) * FV, 0xffffff); fallL.push(L); }
  fall = wf.mesh(false); scene.add(fall);
  // lamp light at night, from the pier's end and the shop
  for (const p of [lamps[1], lamps[2]]) { const l = new THREE.PointLight(0xffc46a, 0, 6, 1.6); l.position.copy(p); scene.add(l); p.light = l; }
}
function waves(t) {
  landMat.userData.uniforms.uTime.value = waterMat.userData.uniforms.uTime.value = t / 1000;
  // the waterfall: lighter blocks run down it
  const col = new THREE.Color(), k = Math.floor(t / 90);
  for (let i = 0; i < fallL.length; i++) fall.setColorAt(i, col.setHex([0xe8f8f8, 0x9ad8dc, 0x72c6cc][(fallL[i] + k) % 3]));
  fall.instanceColor.needsUpdate = true;
}

// ------------------------------------------------------------------ the fisher
const P = { g: null, rod: null, tip: null, legs: [], cell: [9, 4], face: 0, walking: false };
function fisher() {
  const g = new THREE.Group(), box = (w, h, d, c, x, y, z, parent = g) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), solid(c)); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
  };
  P.legs = [box(0.075, 0.14, 0.085, 0x3d5a80, -0.05, 0.07, 0), box(0.075, 0.14, 0.085, 0x3d5a80, 0.05, 0.07, 0)];
  P.body = box(0.22, 0.2, 0.15, 0xe9a65a, 0, 0.24, 0);
  box(0.06, 0.16, 0.07, 0xe0984a, -0.14, 0.25, 0.01); box(0.06, 0.16, 0.07, 0xe0984a, 0.14, 0.25, 0.03);
  box(0.17, 0.16, 0.16, 0xf2d0b0, 0, 0.42, 0);
  box(0.03, 0.035, 0.02, 0x2a2430, -0.045, 0.43, 0.081); box(0.03, 0.035, 0.02, 0x2a2430, 0.045, 0.43, 0.081);
  box(0.03, 0.02, 0.02, 0xf0a0a0, -0.06, 0.4, 0.081); box(0.03, 0.02, 0.02, 0xf0a0a0, 0.06, 0.4, 0.081);
  box(0.34, 0.03, 0.34, 0xe8c66a, 0, 0.52, 0); box(0.18, 0.08, 0.18, 0xe8c66a, 0, 0.57, 0); box(0.185, 0.025, 0.185, 0xd8604a, 0, 0.545, 0);
  box(0.09, 0.11, 0.07, 0x8aa86a, -0.12, 0.25, -0.1); // a little bag
  const rod = new THREE.Group(); rod.position.set(0.15, 0.2, 0.08); g.add(rod);
  box(0.022, 0.022, 1.0, 0x6b4e36, 0, 0, 0.5, rod); box(0.05, 0.05, 0.05, 0xb0b8c0, 0.03, 0, 0.08, rod);
  const tip = new THREE.Object3D(); tip.position.set(0, 0, 1.0); rod.add(tip);
  rod.rotation.x = -0.6;
  g.scale.setScalar(1.45);
  P.g = g; P.rod = rod; P.tip = tip;
  scene.add(g);
}
const bob = { g: null, state: 'hand', pos: new THREE.Vector3(), water: 0, dip: 0, under: false, shake: 0 };
let line = null;
function bobber() {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), solid(0xe8503a)); top.position.y = 0.035;
  const bot = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), solid(0xfaf6ee)); bot.position.y = -0.035;
  const stick = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.06, 0.015), solid(0xf8d44a)); stick.position.y = 0.1;
  g.add(top, bot, stick); g.traverse((o) => { o.castShadow = true; });
  bob.g = g; scene.add(g);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(24 * 3), 3));
  line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 })); line.frustumCulled = false;
  scene.add(line);
}
const tipW = new THREE.Vector3();
function drawLine() {
  P.tip.getWorldPosition(tipW);
  if (bob.state === 'hand') bob.g.position.set(tipW.x, tipW.y - 0.28 + Math.sin(performance.now() / 400) * 0.01, tipW.z);
  const a = line.geometry.attributes.position, b = bob.g.position, d = tipW.distanceTo(b);
  const sag = bob.state === 'water' ? Math.min(0.5, d * 0.09) * (1 - bob.shake * 0.8) : 0;
  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    a.setXYZ(i, tipW.x + (b.x - tipW.x) * t, tipW.y + (b.y + 0.06 - tipW.y) * t - Math.sin(Math.PI * t) * sag, tipW.z + (b.z - tipW.z) * t);
  }
  a.needsUpdate = true;
}

// square ripples, voxel style
const rings = [];
function ripple(x, y, z, size = 0.5, life = 1.2) {
  let r = rings.find((q) => q.t >= q.life);
  if (!r) {
    if (rings.length > 10) return;
    const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 4, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
    m.geometry.rotateX(-Math.PI / 2); m.geometry.rotateY(Math.PI / 4);
    r = { m, t: 0, life: 1 }; rings.push(r); scene.add(m);
  }
  Object.assign(r, { t: 0, life, size }); r.m.position.set(x, y + 0.01, z); r.m.visible = true;
}

// ------------------------------------------------------------------ particles
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), M4 = new THREE.Matrix4(), tmpC = new THREE.Color();
class Pool {
  constructor(n, mat) {
    this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ life: 0 }));
    this.mesh = new THREE.InstancedMesh(unit, mat, n); this.mesh.frustumCulled = false;
    for (let i = 0; i < n; i++) { this.mesh.setMatrixAt(i, ZERO); this.mesh.setColorAt(i, tmpC.set(0xffffff)); }
    scene.add(this.mesh);
  }
  spawn(o) {
    const k = this.i; this.i = (this.i + 1) % this.n;
    Object.assign(this.p[k], { vx: 0, vy: 0, vz: 0, grav: 0, size: 0.05, sy: 1, blink: 0, wob: 0, seed: Math.random() * 6 }, o, { max: o.life });
    this.mesh.setColorAt(k, tmpC.set(o.color)); this.mesh.instanceColor.needsUpdate = true;
  }
  update(dt, t) {
    let any = false;
    for (let k = 0; k < this.n; k++) {
      const p = this.p[k];
      if (p.life <= 0) continue;
      any = true; p.life -= dt;
      if (p.life <= 0) { this.mesh.setMatrixAt(k, ZERO); continue; }
      p.vy -= p.grav * dt;
      p.x += (p.vx + Math.sin(t * 1.7 + p.seed) * p.wob) * dt; p.y += p.vy * dt; p.z += (p.vz + Math.cos(t * 1.3 + p.seed) * p.wob) * dt;
      let s = p.size * Math.min(1, (p.life / p.max) * 3, (p.max - p.life) * 8 + 0.2);
      if (p.blink) s *= 0.3 + 0.7 * Math.abs(Math.sin(t * p.blink + p.seed));
      M4.makeScale(s, s * p.sy, s).setPosition(p.x, p.y, p.z);
      this.mesh.setMatrixAt(k, M4);
    }
    if (any) this.mesh.instanceMatrix.needsUpdate = true;
  }
}
let lit, glow;
function splash(x, y, z, n = 10, color = 0xeaf8f8) {
  for (let i = 0; i < n; i++) lit.spawn({ x, y, z, vx: rand(-0.8, 0.8), vy: rand(1.2, 2.4), vz: rand(-0.8, 0.8), grav: 7, life: rand(0.4, 0.7), size: rand(0.08, 0.12), color });
  ripple(x, y, z, 0.6);
}

// ------------------------------------------------------------------ a caught fish, in blocks
function fishModel(f, gold, px = 0.032) {
  const s = getSprite(f, gold), [x0, y0, x1, y1] = s.box, vx = new Vox(unit, solid(0xffffff));
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const filled = (x, y) => x >= 0 && y >= 0 && x < SW && y < SH && s.role[y][x];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const r = s.role[y][x];
    if (!r) continue;
    const thin = r === 'F' || r === 'K' || r === 'L' || r === 'W';
    let depth = 0;
    if (!thin) {
      depth = 1;
      if (filled(x - 1, y) && filled(x + 1, y) && filled(x, y - 1) && filled(x, y + 1)) depth = 2;
      if (depth === 2 && filled(x - 2, y) && filled(x + 2, y) && filled(x, y - 2) && filled(x, y + 2)) depth = 3;
    }
    for (let d = -depth; d <= depth; d++) vx.put((x - cx) * px, -(y - cy) * px, d * px, new THREE.Color(s.px[y][x]).getHex());
  }
  const m = vx.mesh(true), o = new THREE.Object3D();
  for (let i = 0; i < m.count; i++) { o.position.set(vx.p[3 * i], vx.p[3 * i + 1], vx.p[3 * i + 2]); o.scale.setScalar(px); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
  const g = new THREE.Group(); g.add(m);
  return g;
}

// ------------------------------------------------------------------ the events you can see
const FX = {};
const fxOn = (id) => FX[id] && FX[id].k > 0.001;
const R = new THREE.Vector3(Math.cos(G.az), 0, -Math.sin(G.az)), F = new THREE.Vector3(-Math.sin(G.az), 0, -Math.cos(G.az));
const meteors = [];
let rainbow = null, boat = null, flock = null, whale = null;
const acc = {};
const every = (id, rate, dt, fn) => { acc[id] = (acc[id] || 0) + rate * dt; while (acc[id] >= 1) { acc[id] -= 1; fn(); } };
function waterAt(x, z) { const c = cellAt(Math.floor(x), Math.floor(z)); return c === '~' || c === 'd' ? SEA_TOP : c === 'p' || c === 'r' ? FRESH_TOP : null; }
function groundAt(x, z) { const c = cellAt(Math.floor(x), Math.floor(z)); return FEET[c] ?? (c === 'p' || c === 'r' ? FRESH_TOP : c === '~' ? SEA_TOP : 2); }

function buildRainbow() {
  const bands = [0xe8584a, 0xf0a040, 0xf2d64a, 0x6cc46a, 0x4aa8e0, 0x5a6ad0, 0x9a6ad0], vx = new Vox(unit, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.6, depthWrite: false, fog: false }));
  const c0 = new THREE.Vector3(MW / 2 - 4, 0, MH / 2 - 4), R0 = 8.5, step = 0.26, n = Math.ceil(Math.PI * R0 / step);
  for (let k = 0; k <= n; k++) {
    const th = Math.PI - (k / n) * Math.PI;
    bands.forEach((col, b) => { const r = R0 - b * step; vx.put(c0.x + R.x * Math.cos(th) * r, Math.sin(th) * r, c0.z + R.z * Math.cos(th) * r, col); });
  }
  const m = vx.mesh(false), o = new THREE.Object3D();
  for (let i = 0; i < m.count; i++) { o.position.set(vx.p[3 * i], vx.p[3 * i + 1], vx.p[3 * i + 2]); o.scale.setScalar(step); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
  m.userData.total = m.count; m.count = 0;
  scene.add(m); return m;
}
function buildBoat() {
  const g = new THREE.Group(), vx = new Vox();
  for (let Z = 0; Z < 7; Z++) for (let X = 0; X < 3; X++) for (let L = 0; L < 2; L++) {
    if (L === 0 && (X !== 1 || Z === 0 || Z === 6)) { if (Z === 0 || Z === 6) continue; }
    if (L === 1 && X === 1 && Z > 0 && Z < 6) continue;
    vx.put((X - 1) * V, (L + 0.5) * V, (Z - 3) * V, pick([0x8a5a3a, 0x7a4e30, 0x9a6a44], X, L, Z));
  }
  for (let L = 2; L < 8; L++) vx.put(0, (L + 0.5) * V, -V, 0x6b4e36);
  for (let L = 3; L < 8; L++) for (let Z = 0; Z < 3; Z++) if (Z <= (L - 3) * 0.7 + 1) vx.put(0.02, (L + 0.5) * V, Z * V, L === 5 ? 0xe8806a : 0xf8f2e6);
  g.add(vx.mesh());
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.15), solid(0x7a6ab8)); body.position.set(0, 0.75, 0.6);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.15, 0.15), solid(0xf0d0b0)); head.position.set(0, 0.93, 0.6);
  const hat = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.26), solid(0x5a4a8a)); hat.position.set(0, 1.03, 0.6);
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.2, 0.25), solid(0xc89a64)); crate.position.set(0, 0.75, -0.6);
  g.add(body, head, hat, crate); g.traverse((o) => { o.castShadow = true; });
  scene.add(g); return g;
}
function buildFlock() {
  const g = new THREE.Group(); g.userData.birds = [];
  for (let j = -4; j <= 4; j++) {
    const b = new THREE.Group(), w = solid(0xf6f6f2);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.16), w);
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.015, 0.08), w), r = l.clone();
    l.geometry = l.geometry.clone().translate(-0.08, 0, 0); r.geometry = r.geometry.clone().translate(0.08, 0, 0);
    const beak = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.04), solid(0xf0b040)); beak.position.z = 0.1;
    b.add(body, l, r, beak); b.userData.wings = [l, r];
    b.position.copy(R.clone().multiplyScalar(-Math.abs(j) * 0.45)).add(F.clone().multiplyScalar(j * 0.45));
    g.add(b); g.userData.birds.push(b);
  }
  g.rotation.y = Math.atan2(R.x, R.z);
  // the birds were placed in world directions, so undo the turn for their offsets
  g.userData.birds.forEach((b) => b.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), -g.rotation.y));
  g.visible = false; scene.add(g); return g;
}
function buildWhale() {
  const f = FISH.find((x) => x.shape === 'whale'), g = fishModel(f, false, 0.16);
  g.rotation.y = -Math.PI / 2; g.visible = false; scene.add(g); return g;
}

function updateFx(dt, t) {
  for (const id in FX) { const s = FX[id]; s.k = Math.max(0, Math.min(1, s.k + (s.on ? 1 : -1) * dt * (id === 'merchant' ? 0.22 : 0.6))); }
  const k = (id) => (FX[id] ? FX[id].k : 0);
  // 황금 물결
  waterMat.color.setRGB(1, 1, 1).lerp(tmpC.set(0xffe08a), 0.75 * k('gold')); fallMat.color.copy(waterMat.color);
  if (fxOn('gold')) every('gold', 22 * k('gold'), dt, () => {
    const x = rand(-3, MW + 3), z = rand(-3, MH + 3), y = waterAt(x, z);
    if (y !== null) glow.spawn({ x, y: y + 0.05, z, vy: 0.35, life: 1.6, size: rand(0.1, 0.16), color: pick([0xffe07a, 0xfff0b0, 0xf6c443], x, z, 1) });
  });
  // 유성우
  if (fxOn('meteor') && k('meteor') > 0.5) every('meteor', 0.9, dt, () => {
    const p = G.center.clone().addScaledVector(R, rand(-14, -4)).addScaledVector(F, rand(-6, 6)); p.y = rand(9, 13);
    meteors.push({ p, v: R.clone().multiplyScalar(rand(6, 8)).add(new THREE.Vector3(0, -rand(3, 4.5), 0)), life: 2.2 });
  });
  for (let i = meteors.length - 1; i >= 0; i--) {
    const m = meteors[i]; m.life -= dt; m.p.addScaledVector(m.v, dt);
    glow.spawn({ x: m.p.x, y: m.p.y, z: m.p.z, life: 0.5, size: 0.13, color: Math.random() < 0.5 ? 0xfff4d0 : 0xcfe0ff });
    if (m.life <= 0 || m.p.y < 3) meteors.splice(i, 1);
  }
  // 무지개
  if (fxOn('rainbow') && !rainbow) rainbow = buildRainbow();
  if (rainbow) { rainbow.count = Math.floor(rainbow.userData.total * ease(k('rainbow'))); rainbow.material.opacity = 0.6 * Math.min(1, k('rainbow') * 1.5); }
  // 떠돌이 상인
  if (fxOn('merchant') && !boat) boat = buildBoat();
  if (boat) {
    const e = ease(k('merchant')), dock = new THREE.Vector3(14.75, 0, 12.3), away = dock.clone().addScaledVector(R, 3.4).addScaledVector(F, -1);
    boat.position.lerpVectors(away, dock, e); boat.position.y = SEA_TOP - 0.42 + Math.sin(t / 700) * 0.03;
    boat.rotation.z = Math.sin(t / 900) * 0.03; boat.visible = k('merchant') > 0.001;
  }
  // 철새 떼
  if (fxOn('birds') && !flock) flock = buildFlock();
  if (flock) {
    const u = flock.userData;
    if (!flock.visible && FX.birds.on) { flock.visible = true; u.s = 0; }
    if (flock.visible) {
      u.s += dt / 11;
      flock.position.copy(G.center).addScaledVector(R, -15 + u.s * 30).addScaledVector(F, 2); flock.position.y = 6.5 + Math.sin(u.s * 6) * 0.3;
      u.birds.forEach((b, i) => { const a = Math.sin(t / 90 + i) * 0.7; b.userData.wings[0].rotation.z = a; b.userData.wings[1].rotation.z = -a; });
      if (u.s >= 1) { u.s = 0; if (!FX.birds.on) flock.visible = false; }
    }
  }
  // 물안개
  const fog = k('fog');
  scene.fog.near = 200 - fog * 170; scene.fog.far = 260 - fog * 205;
  // smoke from the shop's chimney
  every('smoke', 0.8, dt, () => lit.spawn({ x: CHIMNEY.x, y: CHIMNEY.y, z: CHIMNEY.z, vx: 0.06, vy: rand(0.22, 0.32), vz: -0.03, wob: 0.05, life: rand(4, 5.5), size: rand(0.15, 0.24), color: pick([0xf6f6f2, 0xeceee9], Math.random() * 9, 2, 3) }));
  // fireflies come out every night; the 반딧불이 event brings many more
  if (G.night > 0.4) every('bugs', 6 * G.night, dt, () => {
    const [x, z] = BUGS[Math.floor(Math.random() * BUGS.length)], px = x + rand(-0.5, 1.5), pz = z + rand(-0.5, 1.5);
    glow.spawn({ x: px, y: groundAt(px, pz) + rand(0.25, 1.1), z: pz, vx: rand(-0.12, 0.12), vy: rand(-0.04, 0.07), vz: rand(-0.12, 0.12), wob: 0.3, blink: 3.5, life: rand(3, 5), size: 0.095, color: 0xeaff80 });
  });
  // 반딧불이
  if (fxOn('firefly')) every('firefly', 10 * k('firefly'), dt, () => {
    const x = rand(2.5, 11), z = rand(1.5, 10);
    glow.spawn({ x, y: groundAt(x, z) + rand(0.3, 1.2), z, vx: rand(-0.1, 0.1), vy: rand(-0.05, 0.08), vz: rand(-0.1, 0.1), wob: 0.35, blink: 4, life: rand(2.4, 3.6), size: 0.11, color: 0xeaff80 });
  });
  // 고래
  if (fxOn('whale') && !whale) { whale = buildWhale(); whale.userData.t = 0; }
  if (whale) {
    const u = whale.userData;
    if (FX.whale.on || u.t > 0) u.t += dt;
    const c = u.t % 14, start = new THREE.Vector3(17.45, 0, 0.9);
    let y = -2.2;
    if (c < 2) y = -2.2 + ease(c / 2) * 1.85; else if (c < 8) y = -0.35 + Math.sin((c - 2) * 1.2) * 0.04; else if (c < 10) y = -0.35 - ease((c - 8) / 2) * 1.85;
    whale.position.set(start.x, SEA_TOP + y, start.z + c * 0.35);
    whale.rotation.z = c > 8 && c < 10 ? -0.25 : c < 2 ? 0.12 : 0;
    whale.visible = u.t > 0 && c < 10.2;
    if (c > 3 && c - dt <= 3 || (c > 3.4 && c - dt <= 3.4)) for (let i = 0; i < 24; i++) lit.spawn({ x: whale.position.x, y: SEA_TOP + 0.3, z: whale.position.z + 0.8, vx: rand(-0.4, 0.4), vy: rand(3, 4.5), vz: rand(-0.4, 0.4), grav: 6, life: rand(0.8, 1.2), size: rand(0.09, 0.14), color: 0xeef8ff });
    if (!FX.whale.on && c > 10.2) u.t = 0;
  }
  // 꽃잎 바람
  if (fxOn('petals')) every('petals', 16 * k('petals'), dt, () => lit.spawn({
    x: rand(-6, MW - 2), y: rand(5, 8), z: rand(-6, MH - 2), vx: rand(0.7, 1.1), vy: rand(-0.6, -0.4), vz: rand(0.4, 0.7), wob: 0.5, sy: 0.35,
    life: 9, size: rand(0.11, 0.15), color: pick([0xf8c8d8, 0xf6b0c8, 0xfde4ec], Math.random() * 9, 1, 2),
  }));
  // 여우비
  if (fxOn('sunshower')) every('rain', 220 * k('sunshower'), dt, () => {
    const x = rand(-3, MW + 3), z = rand(-3, MH + 3);
    lit.spawn({ x, y: rand(6, 8), z, vx: 0.3, vy: -11, vz: 0.2, life: 0.62, size: 0.05, sy: 7, color: 0xe4f2fb });
    if (Math.random() < 0.06) { const y = waterAt(x, z); if (y !== null) ripple(x, y, z, 0.25, 0.7); }
  });
}

// ------------------------------------------------------------------ light through the day
// [time, sky and fog, sun colour, sun strength, sky light, ground light, ambient strength, night 0..1]
const KEYS = [
  [0.00, 0xf3c9a8, 0xffcfa0, 1.1, 0xffe0c8, 0x5d6f88, 0.85, 0.35],
  [0.10, 0xd8e6e4, 0xfff0d8, 1.7, 0xfff0e0, 0x5d8798, 1.05, 0],
  [0.30, 0xcfe6ea, 0xfff4e0, 2.0, 0xfff3df, 0x5d8798, 1.15, 0],
  [0.55, 0xd9e4e0, 0xfff0d8, 1.8, 0xfff0dc, 0x5d8798, 1.1, 0],
  [0.64, 0xf2b58e, 0xffb37a, 1.4, 0xffd4b8, 0x6a5f80, 0.9, 0.12],
  [0.72, 0x8a7fae, 0xb09ae0, 0.65, 0x9a98d0, 0x2e3458, 0.65, 0.7],
  [0.82, 0x24305a, 0x9ab0ff, 0.45, 0x6a80c0, 0x141c30, 0.52, 1],
  [0.95, 0x2e3864, 0xa0b0f0, 0.45, 0x7088c8, 0x182038, 0.52, 1],
  [1.00, 0xf3c9a8, 0xffcfa0, 1.1, 0xffe0c8, 0x5d6f88, 0.85, 0.35],
];
// where fireflies fly: over grass and by the water
const BUGS = [];
for (let z = 1; z < MH - 1; z++) for (let x = 1; x < MW - 1; x++) if ('gfptr'.includes(MAP[z][x])) BUGS.push([x, z]);
// the backdrop: one plain colour of the hour, a little darker at the edges
let skyWas = -1;
function paintSky(sky) {
  G.sky = sky;
  if (!view || sky === skyWas) return;
  skyWas = sky;
  const hex = (h) => '#' + h.toString(16).padStart(6, '0');
  view.style.background = `radial-gradient(ellipse 75% 70% at 50% 46%, ${hex(shade(sky, 1.06))} 0%, ${hex(sky)} 55%, ${hex(shade(sky, 0.8))} 100%)`;
}
const ca = new THREE.Color(), cb = new THREE.Color();
const lerpHex = (a, b, k) => ca.setHex(a).lerp(cb.setHex(b), k).getHex();
export function setTime(t) {
  t = ((t % 1) + 1) % 1;
  let i = 0; while (KEYS[i + 1][0] < t) i++;
  const A = KEYS[i], B = KEYS[i + 1], k = (t - A[0]) / (B[0] - A[0]);
  const sky = lerpHex(A[1], B[1], k), night = A[7] + (B[7] - A[7]) * k;
  scene.fog.color.setHex(sky);
  // fog drifts toward white in the mist
  if (FX.fog) scene.fog.color.lerp(tmpC.set(0xe8eef0), 0.75 * FX.fog.k);
  sun.color.setHex(lerpHex(A[2], B[2], k)); sun.intensity = A[3] + (B[3] - A[3]) * k;
  hemi.color.setHex(lerpHex(A[4], B[4], k)); hemi.groundColor.setHex(lerpHex(A[5], B[5], k)); hemi.intensity = A[6] + (B[6] - A[6]) * k;
  const a = t * Math.PI * 2;
  sun.position.set(G.center.x + Math.cos(a) * 10, G.center.y + 14, G.center.z + Math.sin(a) * 7 + 4);
  glowMat.emissiveIntensity = 0.15 + night * 1.6;
  for (const p of lamps) if (p.light) p.light.intensity = night * 2.4;
  waterMat.emissive.setHex(lerpHex(0x0f3a42, 0x0a1830, night)); fallMat.emissive.setHex(lerpHex(0x15474a, 0x0c2238, night));
  G.night = night; paintSky(sky);
  return night;
}

// ------------------------------------------------------------------ camera
// a point of the world on the camera's screen plane, in world units from the island's middle
function onScreen(x, y, z, az = G.az) {
  const s = Math.sin(az), c = Math.cos(az), se = Math.sin(EL), ce = Math.cos(EL);
  const px = x - G.center.x, py = y - G.center.y, pz = z - G.center.z;
  return [px * c - pz * s, -se * s * px + ce * py - se * c * pz];
}
// and back: the point at height y that shows at (sx, sy)
function fromScreen(sx, sy, y) {
  const s = Math.sin(G.az), c = Math.cos(G.az), se = Math.sin(EL), ce = Math.cos(EL), q = (ce * (y - G.center.y) - sy) / se;
  return [G.center.x + sx * c + q * s, G.center.z - sx * s + q * c];
}
function boundsAt(az) {
  const r = [Infinity, -Infinity, Infinity, -Infinity], add = (x, y, z) => {
    const [sx, sy] = onScreen(x, y, z, az);
    r[0] = Math.min(r[0], sx); r[1] = Math.max(r[1], sx); r[2] = Math.min(r[2], sy); r[3] = Math.max(r[3], sy);
  };
  for (const [cx, cz, top] of G.cols) for (const x of [cx, cx + 1]) for (const z of [cz, cz + 1]) add(x, top, z);
  for (const x of [TILE.x0, TILE.x1]) for (const z of [TILE.z0, TILE.z1]) for (const y of [LB * FV, SEA_TOP]) add(x, y, z);
  return r;
}
// zoom: Z.v 0 shows the whole island, 1 is close up; zooming on past 1 goes into the fisher's eyes (Z.fp).
// Close up, the view looks at whatever was zoomed into (Z.anchor), where it was dragged to, or follows the fisher (Z.follow).
const Z = { t: 0, v: 0, push: 0, fp: 0, fpT: 0, yaw: 0, pitch: 0, cx: null, cy: 0, anchor: null, follow: true };
const ZMIN = 0.17;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function frame3d() {
  const w = innerWidth, h = innerHeight, r = G.r, r0 = G.rFit;
  const phone = w < 600, barTop = phone ? 64 : 70, barBot = phone ? 170 : 130;
  // the scale is fixed for every turn of the island, so turning it never zooms
  const k0 = Math.max((r0[1] - r0[0]) * (phone ? 0.84 : 1.08) / w, (r0[3] - r0[2]) * 1.08 / Math.max(160, h - barTop - barBot));
  const zk = 1 - (1 - ZMIN) * (1 - Math.pow(1 - Z.v, 2.2)), k = k0 * zk * (G.zoom || 1);
  const c0x = (r[0] + r[1]) / 2, c0y = (r[2] + r[3]) / 2 - k * (barBot - barTop) / 2 + (G.lift || 0);
  if (Z.cx === null) { Z.cx = c0x; Z.cy = c0y; }
  if (Z.anchor) { Z.cx = Z.anchor.px - (Z.anchor.fx - 0.5) * k * w; Z.cy = Z.anchor.py + (Z.anchor.fy - 0.5) * k * h; }
  else if (Z.follow) { const [fx, fy] = onScreen(P.g.position.x, P.g.position.y + 0.5, P.g.position.z); Z.cx += (fx - Z.cx) * 0.2; Z.cy += (fy - Z.cy) * 0.2; }
  // the view can wander over the island but never off it: the closer it is, the further it may go
  const hx = Math.max(0, (r[1] - r[0] - k * w) / 2), hy = Math.max(0, (r[3] - r[2] - k * h) / 2);
  Z.cx = c0x + clamp(Z.cx - c0x, -hx, hx); Z.cy = c0y + clamp(Z.cy - c0y, -hy, hy);
  camera.left = Z.cx - (k * w) / 2; camera.right = Z.cx + (k * w) / 2; camera.bottom = Z.cy - (k * h) / 2; camera.top = Z.cy + (k * h) / 2;
  camera.updateProjectionMatrix();
}
function placeCamera() {
  const d = 40;
  camera.position.set(G.center.x + Math.sin(G.az) * Math.cos(EL) * d, G.center.y + Math.sin(EL) * d, G.center.z + Math.cos(G.az) * Math.cos(EL) * d);
  camera.lookAt(G.center);
  G.r = boundsAt(G.az);
}
function fit() {
  renderer.setSize(innerWidth, innerHeight, false);
  G.rFit = boundsAt(Math.PI / 4);
  placeCamera(); frame3d();
  fpCam.aspect = innerWidth / innerHeight; fpCam.updateProjectionMatrix();
}
// turning the island turns it about the middle of the view, so what you were looking at stays put
function spinTo(az) {
  const [px, pz] = fromScreen(Z.cx, Z.cy, 1.6);
  Z.anchor = null;
  G.az = az; placeCamera();
  [Z.cx, Z.cy] = onScreen(px, 1.6, pz);
}
// first person: from the zoomed view, the camera glides into the fisher's eyes
const fpLook = new THREE.Vector3(), fpA = new THREE.Vector3(), fpB = new THREE.Vector3();
function eyeAndAhead(eye, ahead) {
  const ry = P.g.rotation.y + Z.yaw, fx = Math.sin(ry), fz = Math.cos(ry), p = P.g.position;
  eye.set(p.x + fx * 0.1, p.y + 0.66, p.z + fz * 0.1);
  ahead.set(eye.x + fx * 4, eye.y - 1.25 + Z.pitch * 3, eye.z + fz * 4);
}
function updateFirstPerson(dt) {
  Z.fp = Math.max(0, Math.min(1, Z.fp + (Z.fpT ? 1 : -1) * dt * 1.5));
  const body = Z.fp < 0.75;
  if (P.g.children[0].visible !== body) {
    P.g.children.forEach((c) => { if (c !== P.rod) c.visible = body; });
    // in first person the rod is held low on the right, the way you'd see your own hands
    if (body) P.rod.position.set(0.15, 0.2, 0.08); else P.rod.position.set(-0.17, 0.16, 0.24);
  }
  if (Z.fp <= 0) return;
  const e = ease(Z.fp), hy = P.g.position.y + 0.5, [mx, mz] = fromScreen((camera.left + camera.right) / 2, (camera.top + camera.bottom) / 2, hy);
  const mid = fpA.set(mx, hy, mz);
  // start where the zoomed view already is, so the change is one smooth move
  const H = camera.top - camera.bottom, fov0 = 45, D = H / 2 / Math.tan(THREE.MathUtils.degToRad(fov0 / 2));
  const start = fpB.copy(camera.position).sub(G.center).normalize().multiplyScalar(D).add(mid);
  const eye = new THREE.Vector3(), ahead = new THREE.Vector3();
  eyeAndAhead(eye, ahead);
  fpCam.position.lerpVectors(start, eye, e);
  fpLook.lerpVectors(mid, ahead, e);
  fpCam.fov = fov0 + (68 - fov0) * e; fpCam.updateProjectionMatrix();
  fpCam.lookAt(fpLook);
}
const view3d = () => (Z.fp > 0 ? fpCam : camera);


// ------------------------------------------------------------------ time
const tweens = [];
let skew = 0; // test-only fast-forward (see advance)
const now = () => performance.now() + skew;
const tween = (ms, fn) => new Promise((res) => tweens.push({ t0: now(), ms, fn, res }));
let onFrame = null, last = 0;
const hover = { g: null, t: 0 };
function frame() { step(now()); requestAnimationFrame(frame); }
function step(t) {
  const dt = Math.min(0.1, (t - (last || t)) / 1000); last = t;
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i], k = Math.min(1, (t - tw.t0) / tw.ms);
    tw.fn(k);
    if (k >= 1) { tweens.splice(i, 1); tw.res(); }
  }
  waves(t);
  if (!P.walking) { P.body.scale.y = 1 + Math.sin(t / 420) * 0.02; }
  if (bob.state === 'water') {
    const y = bob.water + Math.sin(t / 380) * 0.012 - bob.dip - (bob.under ? 0.13 : 0);
    bob.g.position.y = y;
    if (bob.under) { bob.g.position.x += Math.sin(t / 40) * 0.004; if (Math.random() < 0.08) ripple(bob.g.position.x, bob.water, bob.g.position.z, 0.3, 0.6); }
    else if (Math.random() < 0.006) ripple(bob.g.position.x, bob.water, bob.g.position.z, 0.25, 1.4);
  }
  P.rod.rotation.z = bob.shake ? Math.sin(t / 30) * 0.05 * bob.shake : 0;
  drawLine();
  for (const r of rings) {
    if (r.t >= r.life) { r.m.visible = false; continue; }
    r.t += dt; const k = r.t / r.life;
    r.m.scale.setScalar(r.size * (0.3 + k)); r.m.material.opacity = 0.7 * (1 - k);
  }
  if (hover.g) { hover.t += dt; hover.g.rotation.y += dt * 1.2; hover.g.position.y = hover.base + Math.sin(hover.t * 2.4) * 0.05; }
  updateFx(dt, t / 1000);
  lit.update(dt, t / 1000); glow.update(dt, t / 1000);
  if (onFrame) onFrame(dt);
  if (Math.abs(Z.t - Z.v) > 1e-4) Z.v += (Z.t - Z.v) * Math.min(1, dt * 9); else Z.v = Z.t;
  if (Math.abs(G.azT - G.az) > 1e-4) spinTo(G.az + (G.azT - G.az) * Math.min(1, dt * 8));
  frame3d();
  updateFirstPerson(dt);
  renderer.render(scene, view3d());
}
/** For testing in a background tab: run the world forward by sec seconds at 60 frames a second. */
export function advance(sec) { for (let i = 0; i < sec * 60; i++) { skew += 1000 / 60; step(now()); } }

// ------------------------------------------------------------------ what the game can ask for
export function init(cv, frameFn) {
  view = cv; onFrame = frameFn;
  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xcfe6ea, 200, 260);
  camera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 300);
  fpCam = new THREE.PerspectiveCamera(45, 1, 0.03, 300);
  hemi = new THREE.HemisphereLight(0xfff3df, 0x5d8798, 1.15); scene.add(hemi);
  sun = new THREE.DirectionalLight(0xfff1d6, 2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 });
  sun.target.position.copy(G.center); scene.add(sun, sun.target);
  lit = new Pool(900, new THREE.MeshStandardMaterial({ roughness: 0.8 }));
  glow = new Pool(600, new THREE.MeshBasicMaterial({ fog: false }));
  buildIsland(); fisher(); bobber();
  for (let x = 11; x <= 15; x++) G.cols.push([x, 16, 0.7]); // room for casting out to sea
  addEventListener('resize', fit); fit();
  setTime(0.3);
  requestAnimationFrame(frame);
}
/** For pictures of the island (the library cover): zoom in and nudge the view up or down. */
export function frameFor(zoom = 1, lift = 0) { G.zoom = zoom; G.lift = lift; fit(); }
/** zoom in (d > 0) or out, toward the point under at = { x, y } on the screen, or toward the fisher.
 *  Past the closest view it goes into first person, and any zoom out comes back. */
export function zoomBy(d, at) {
  if (Z.fpT) { if (d < -0.03) { Z.fpT = 0; Z.yaw = 0; Z.pitch = 0; } return; }
  if (at) {
    const w = innerWidth, h = innerHeight;
    Z.anchor = { px: camera.left + (at.x / w) * (camera.right - camera.left), py: camera.top - (at.y / h) * (camera.top - camera.bottom), fx: at.x / w, fy: at.y / h };
    Z.follow = false;
  } else { Z.anchor = null; Z.follow = true; }
  if (Z.t >= 1 && d > 0) { Z.push += d; if (Z.push > 0.3) { Z.fpT = 1; Z.push = 0; } return; }
  Z.push = 0; Z.t = Math.max(0, Math.min(1, Z.t + d));
}
export function setFirstPerson(on) { if (on) { Z.t = 1; Z.fpT = 1; Z.anchor = null; Z.follow = true; } else { Z.fpT = 0; Z.yaw = 0; Z.pitch = 0; } }
export const zoomState = () => ({ zoom: Z.t, firstPerson: !!Z.fpT, turn: G.azT });
/** drag the close-up view around the island, in screen pixels */
export function pan(dx, dy) {
  if (Z.fpT) return;
  const k = (camera.right - camera.left) / innerWidth;
  Z.anchor = null; Z.follow = false; Z.cx -= dx * k; Z.cy += dy * k;
}
/** turn the island: by a = radians, at once (dragging) or smoothly (the buttons) */
export function turn(a, smooth) {
  if (Z.fpT) return;
  G.azT += a;
  if (!smooth) spinTo(G.azT);
}
/** look around in first person (drag) */
export function look(dx, dy) {
  if (!Z.fpT) return;
  Z.yaw = Math.max(-1.2, Math.min(1.2, Z.yaw - dx * 0.005)); Z.pitch = Math.max(-0.25, Math.min(0.35, Z.pitch - dy * 0.003));
}
export const snap = (type, q) => { scene.background = new THREE.Color(G.sky); renderer.render(scene, view3d()); const u = view.toDataURL(type, q); scene.background = null; return u; };

function feetAt(x, z) { return FEET[cellAt(x, z)]; }
function face(dx, dz) { P.g.rotation.y = Math.atan2(dx, dz); }
function waterTarget(spot) {
  const s = SPOTS[spot], [sx, sz] = s.stand, out = [];
  if (spot === 'sea') for (let z = 14; z <= 16; z++) for (let x = 11; x <= 15; x++) out.push([x, z]);
  else for (let z = sz - 3; z <= sz + 3; z++) for (let x = sx - 3; x <= sx + 3; x++) if (cellAt(x, z) === s.water && Math.max(Math.abs(x - sx), Math.abs(z - sz)) >= 1) out.push([x, z]);
  return out;
}
export function standOn(spot) {
  const [x, z] = SPOTS[spot].stand; P.cell = [x, z];
  P.g.position.set(x + 0.5, feetAt(x, z), z + 0.5);
  turnTo(spot);
}
function turnTo(spot) {
  const ts = waterTarget(spot), [sx, sz] = SPOTS[spot].stand;
  const mx = ts.reduce((a, [x]) => a + x, 0) / ts.length, mz = ts.reduce((a, [, z]) => a + z, 0) / ts.length;
  face(mx - sx, mz - sz);
}
export async function walkTo(spot) {
  Z.anchor = null; Z.follow = true;
  const goal = SPOTS[spot].stand, key = (x, z) => x + ',' + z, prev = new Map([[key(...P.cell), null]]), q = [P.cell];
  while (q.length) {
    const [x, z] = q.shift();
    if (x === goal[0] && z === goal[1]) break;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz, a = feetAt(x, z), b = feetAt(nx, nz);
      if (b === undefined || prev.has(key(nx, nz)) || Math.abs(a - b) > 1.01) continue;
      prev.set(key(nx, nz), key(x, z)); q.push([nx, nz]);
    }
  }
  const path = []; let p = key(...goal);
  if (!prev.has(p)) { standOn(spot); return; }
  while (p) { path.unshift(p.split(',').map(Number)); p = prev.get(p); }
  P.walking = true;
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1], [bx, bz] = path[i], ay = feetAt(ax, az), by = feetAt(bx, bz);
    face(bx - ax, bz - az);
    await tween(210, (k) => {
      P.g.position.set(ax + 0.5 + (bx - ax) * k, ay + (by - ay) * k + Math.sin(k * Math.PI) * 0.06, az + 0.5 + (bz - az) * k);
      P.legs[0].position.z = Math.sin(k * Math.PI * 2) * 0.04; P.legs[1].position.z = -P.legs[0].position.z;
    });
  }
  P.walking = false; P.cell = goal.slice(); turnTo(spot);
}
/** where a cast lands: power 0 is close, 1 as far as this spot's water goes; side (-1..1) swings it a little left or right */
export function pickTarget(spot, power = Math.random(), side = rand(-1, 1)) {
  const ts = waterTarget(spot), [sx, sz] = SPOTS[spot].stand, ox = sx + 0.5, oz = sz + 0.5;
  const ds = ts.map(([x, z]) => Math.hypot(x + 0.5 - ox, z + 0.5 - oz));
  const near = Math.min(...ds), far = Math.max(...ds) + 0.35, want = near - 0.2 + (far - near + 0.2) * power;
  const mx = ts.reduce((a, [x]) => a + x + 0.5, 0) / ts.length - ox, mz = ts.reduce((a, [, z]) => a + z + 0.5, 0) / ts.length - oz;
  const a = Math.atan2(mx, mz) + side * 0.35, px = ox + Math.sin(a) * want, pz = oz + Math.cos(a) * want;
  const wanted = spot === 'sea' ? '~' : SPOTS[spot].water, inSet = ts.some(([x, z]) => x === Math.floor(px) && z === Math.floor(pz));
  const y = spot === 'sea' ? SEA_TOP : FRESH_TOP;
  if (inSet && cellAt(Math.floor(px), Math.floor(pz)) === wanted) return new THREE.Vector3(px, y, pz);
  // that point is on land: take the water about as far away as wanted, near that line
  let best = 0, bd = Infinity;
  ts.forEach(([x, z], i) => { const d = Math.abs(ds[i] - want) * 1.5 + Math.hypot(x + 0.5 - px, z + 0.5 - pz) * 0.5; if (d < bd) { bd = d; best = i; } });
  const [x, z] = ts[best];
  return new THREE.Vector3(x + 0.5 + clamp(px - x - 0.5, -0.3, 0.3), y, z + 0.5 + clamp(pz - z - 0.5, -0.3, 0.3));
}
// while the power bar fills: the rod swings back and a mark on the water shows where the cast will land
let aimMark = null;
export function aim(target, power) {
  if (!aimMark) {
    aimMark = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.24, 4, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }));
    aimMark.geometry.rotateX(-Math.PI / 2); aimMark.geometry.rotateY(Math.PI / 4); aimMark.renderOrder = 3; scene.add(aimMark);
  }
  aimMark.visible = !!target;
  if (!target) { if (power === 'reset' && bob.state === 'hand') P.rod.rotation.x = -0.6; return; }
  aimMark.position.set(target.x, target.y + 0.03, target.z);
  aimMark.scale.setScalar(1 + Math.sin(performance.now() / 120) * 0.08);
  face(target.x - P.g.position.x, target.z - P.g.position.z);
  P.rod.rotation.x = -0.6 - power * 1.3;
}
export async function cast(target) {
  face(target.x - P.g.position.x, target.z - P.g.position.z);
  const r0 = P.rod.rotation.x;
  await tween(200, (k) => { P.rod.rotation.x = r0 + (-2.1 - r0) * ease(k); });
  const from = new THREE.Vector3();
  await tween(140, (k) => { P.rod.rotation.x = -2.1 + ease(k) * 1.8; });
  P.tip.getWorldPosition(from);
  bob.state = 'fly';
  const d = from.distanceTo(target);
  await tween(420 + d * 90, (k) => { bob.g.position.lerpVectors(from, target, k); bob.g.position.y += Math.sin(k * Math.PI) * (0.6 + d * 0.15); });
  bob.state = 'water'; bob.water = target.y; bob.dip = 0; bob.under = false;
  splash(target.x, target.y, target.z, 8);
  tween(300, (k) => { P.rod.rotation.x = -0.3 - ease(k) * 0.3; });
}
export function nibble() {
  ripple(bob.g.position.x, bob.water, bob.g.position.z, 0.3, 0.8);
  tween(320, (k) => { bob.dip = Math.sin(k * Math.PI) * 0.045; });
}
export function setBite(on) {
  bob.under = on;
  if (on) { splash(bob.g.position.x, bob.water, bob.g.position.z, 6); tween(200, (k) => { P.rod.rotation.x = -0.6 - k * 0.25; }); }
}
export function setTension(k) { bob.shake = k; if (k) P.rod.rotation.x = -0.95; }
export async function reelBack() {
  const from = bob.g.position.clone(), to = new THREE.Vector3();
  bob.state = 'fly'; bob.under = false; bob.shake = 0;
  await tween(380, (k) => { P.tip.getWorldPosition(to); to.y -= 0.28; bob.g.position.lerpVectors(from, to, ease(k)); bob.g.position.y += Math.sin(k * Math.PI) * 0.3; });
  bob.state = 'hand';
  tween(250, (k) => { P.rod.rotation.x = P.rod.rotation.x + (-0.6 - P.rod.rotation.x) * k; });
}
export async function jumpFish(f, gold) {
  const g = fishModel(f, gold), from = bob.g.position.clone(), to = P.g.position.clone().add(new THREE.Vector3(0, 1.25, 0));
  if (Z.fpT) { const eye = new THREE.Vector3(), ahead = new THREE.Vector3(); eyeAndAhead(eye, ahead); to.copy(eye).addScaledVector(ahead.sub(eye).setY(0).normalize(), 0.9); to.y -= 0.05; }
  const span = Math.max(1, getSprite(f).box[2] - getSprite(f).box[0]), sc = Math.min(1.6, 26 / span);
  g.scale.setScalar(sc * (Z.fpT ? 0.55 : 0.95));
  scene.add(g);
  splash(from.x, bob.water, from.z, 16);
  bob.state = 'hand'; bob.under = false; bob.shake = 0;
  await tween(780, (k) => { g.position.lerpVectors(from, to, ease(k)); g.position.y += Math.sin(k * Math.PI) * 1.1; g.rotation.z = Math.sin(k * 14) * 0.4 * (1 - k); g.rotation.y = k * Math.PI * 2; });
  hover.g = g; hover.base = to.y; hover.t = 0;
  tween(300, (k) => { P.rod.rotation.x = -0.9 + k * 0.3; });
  const near = Z.fpT ? 0.3 : 1; // right in front of your eyes the sparkles stay small
  for (let i = 0; i < 14; i++) glow.spawn({ x: to.x, y: to.y, z: to.z, vx: rand(-1, 1) * near, vy: rand(-0.4, 1.2) * near, vz: rand(-1, 1) * near, life: rand(0.6, 1), size: 0.1 * near * near, color: gold ? 0xffe07a : 0xffffff });
}
export async function putAway(release) {
  const g = hover.g; if (!g) return; hover.g = null;
  const from = g.position.clone(), to = release ? pickTarget(currentSpot()) : P.g.position.clone().add(new THREE.Vector3(-0.12, 0.25, -0.1));
  const s0 = g.scale.x;
  await tween(release ? 650 : 420, (k) => { g.position.lerpVectors(from, to, ease(k)); g.position.y += release ? Math.sin(k * Math.PI) * 0.8 : 0; if (!release) g.scale.setScalar(s0 * (1 - k * 0.9)); });
  if (release) splash(to.x, to.y, to.z, 12);
  scene.remove(g); g.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
}
let spotNow = 'pond';
const currentSpot = () => spotNow;
export function setSpot(s) { spotNow = s; }
export function setFx(id, on) { FX[id] = FX[id] || { on: false, k: 0 }; FX[id].on = on; }
export function bobberScreen() {
  const p = bob.g.position.clone().add(new THREE.Vector3(0, 0.25, 0)).project(view3d());
  return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight, inWater: bob.state === 'water' };
}
export function playerScreen() {
  const p = P.g.position.clone().add(new THREE.Vector3(0, 1.7, 0)).project(view3d());
  return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight };
}
