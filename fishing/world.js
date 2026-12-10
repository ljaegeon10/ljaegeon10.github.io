// 잔물결 낚시터: the island, the fisher and everything that moves on screen. The rules are in game.js.
import * as THREE from 'three';
import { FISH, getSprite, SW, SH } from './fish.js';

export const V = 1 / 3;                // one voxel: a third of a cell
export const SEA_TOP = 0.62, FRESH_TOP = 5 * V;
const rnd = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const pick = (a, x, y, z) => a[Math.floor(rnd(x, y, z) * a.length) % a.length];
const rand = (a, b) => a + Math.random() * (b - a);
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
const shade = (hex, f) => new THREE.Color(hex).multiplyScalar(f).getHex();
const C = {
  grass: [0x8cc46b, 0x7fb960, 0x99cf76, 0x86bf66], sand: [0xeed8a6, 0xe5cd98, 0xf3dfb0], dirt: [0x9a6b45, 0x8d603d, 0xa5764e],
  stone: [0x9d998f, 0x8f8b82, 0xa9a59b], bed: [0x8a8a62, 0x7e7f58, 0x949268], plank: [0xc89a64, 0xbd8f5a, 0xd2a56e],
  post: [0x6b4e36, 0x5e442f], leaf: [0x4f9e5b, 0x5db069, 0x468f52, 0x63b86e], pine: [0x3f7f55, 0x4a8a5e, 0x36704b],
  trunk: [0x7a5232, 0x6d4a2d], wall: [0xf3e6cf, 0xeadbc0, 0xf6ead6], roof: [0x5a9bb0, 0x4f8ea3, 0x66a7bb], rock: [0x9a9890, 0x8c8a82, 0xa8a69e],
  flower: [0xfff4e0, 0xf6cf4a, 0xf08aa6, 0xb7a6f2, 0xff9a6a], fresh: [0x5cb8c4, 0x54b0bd, 0x66c0cb],
  sea: [0x3f9fb3, 0x3a98ad, 0x44a6b9, 0x3c9cb0], shore: [0x6cc4c8, 0x63bdc3, 0x78ccce], foam: [0xe9f6f2, 0xd7eeea],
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
const COVER = (c) => (c === '~' || c === 'd' ? SEA_TOP : c === 'p' || c === 'r' || c === 'b' ? FRESH_TOP : GROUND[c]);
const FEET = { s: 1, D: 4 * V, d: 4 * V, g: 2, f: 2, G: 3, b: 7 * V };
export const SPOTS = {
  pond: { name: '연못', stand: [9, 4], water: 'p' },
  river: { name: '강', stand: [7, 7], water: 'r' },
  sea: { name: '바다', stand: [13, 13], water: '~' },
};

// ------------------------------------------------------------------ blocks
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
const cube = new THREE.BoxGeometry(V, V, V), tiny = new THREE.BoxGeometry(V / 2, V / 2, V / 2), unit = new THREE.BoxGeometry(1, 1, 1);
const voxMat = new THREE.MeshStandardMaterial({ roughness: 0.95, map: EDGE });
const seaMat = new THREE.MeshStandardMaterial({ roughness: 0.45, map: SOFT, emissive: 0x16424b });
const freshMat = new THREE.MeshStandardMaterial({ roughness: 0.4, map: SOFT, emissive: 0x15474a });
const glowMat = new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffc46a, emissiveIntensity: 0, map: SOFT });
const solid = (color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness, map: EDGE });

class Vox {
  constructor(geo = cube, mat = voxMat) { this.geo = geo; this.mat = mat; this.p = []; this.c = []; }
  put(x, y, z, color) { this.p.push(x, y, z); this.c.push(color); }
  // voxel i, j (0..2) of cell (cx, cz), at layer ly (layer 0 sits on y = 0)
  at(cx, cz, i, ly, j, color) { this.put(cx + (i + 0.5) * V, (ly + 0.5) * V, cz + (j + 0.5) * V, color); }
  // a voxel on the island-wide voxel grid
  g(X, L, Z, color) { this.put((X + 0.5) * V, (L + 0.5) * V, (Z + 0.5) * V, color); }
  mesh(shadow = true) {
    const n = this.c.length, m = new THREE.InstancedMesh(this.geo, this.mat, Math.max(1, n)), o = new THREE.Object3D(), col = new THREE.Color();
    for (let i = 0; i < n; i++) { o.position.set(this.p[3 * i], this.p[3 * i + 1], this.p[3 * i + 2]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.setHex(this.c[i])); }
    m.count = n; m.castShadow = shadow; m.receiveShadow = true;
    return m;
  }
}

function column(vx, x, z, c) {
  const top = GROUND[c] * 3 - 1, beach = c === 's' || c === 'D', wet = c === 'p' || c === 'r' || c === 'b';
  const cov = [COVER(cellAt(x - 1, z)), COVER(cellAt(x + 1, z)), COVER(cellAt(x, z - 1)), COVER(cellAt(x, z + 1))];
  for (let ly = 0; ly <= top; ly++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const yTop = (ly + 1) * V - 1e-4;
    if (ly < top && !((i === 0 && cov[0] < yTop) || (i === 2 && cov[1] < yTop) || (j === 0 && cov[2] < yTop) || (j === 2 && cov[3] < yTop))) continue;
    const X = x * 3 + i, Z = z * 3 + j;
    let col;
    if (wet) col = ly === top ? pick(C.bed, X, ly, Z) : pick(C.stone, X, ly, Z);
    else if (beach) col = pick(C.sand, X, ly, Z);
    else if (ly === top) col = pick(C.grass, X, ly, Z);
    else if ((ly === top - 1 && rnd(X, ly, Z) < 0.7) || (ly === top - 2 && rnd(X, ly, Z) < 0.25)) col = shade(pick(C.grass, X, ly, Z), 0.86);
    else if (ly >= top - 2) col = pick(C.dirt, X, ly, Z);
    else col = pick(C.stone, X, ly, Z);
    if (ly < top) col = shade(col, 0.7 + 0.3 * (ly + 1) / (top + 1));
    vx.at(x, z, i, ly, j, col);
  }
}
function tree(vx, x, z, base) {
  const pine = rnd(x, 3, z) < 0.4;
  for (let ly = base; ly < base + (pine ? 2 : 3); ly++) vx.at(x, z, 1, ly, 1, pick(C.trunk, x, ly, z));
  const ring = (ly, r, cols, cut) => {
    for (let i = 1 - r; i <= 1 + r; i++) for (let j = 1 - r; j <= 1 + r; j++) {
      if (cut && Math.abs(i - 1) === r && Math.abs(j - 1) === r) continue;
      vx.at(x, z, i, ly, j, pick(cols, x * 3 + i, ly, z * 3 + j));
    }
  };
  if (pine) { ring(base + 2, 2, C.pine, true); ring(base + 3, 1, C.pine); ring(base + 4, 1, C.pine, true); ring(base + 5, 0, C.pine); vx.at(x, z, 1, base + 6, 1, C.pine[1]); }
  else { ring(base + 3, 2, C.leaf, true); ring(base + 4, 2, C.leaf, true); ring(base + 5, 1, C.leaf); vx.at(x, z, 1, base + 6, 1, C.leaf[3]); }
}

// ------------------------------------------------------------------ the scene
let renderer, scene, camera, fpCam, sun, hemi, far, view;
const lamps = [];
const G = { center: new THREE.Vector3(MW / 2, 1.2, MH / 2), az: Math.PI / 4, cols: [] };
const EL = 0.62;
const sea = { mesh: null, n: 0, x: [], z: [], y0: SEA_TOP - V / 2 };
let fall = null, fresh = null;

function buildIsland() {
  const vx = new Vox(), sm = new Vox(tiny), glow = new Vox(cube, glowMat);
  for (let z = 0; z < MH; z++) for (let x = 0; x < MW; x++) {
    const c = MAP[z][x];
    if (c === '~' || c === 'd') continue;
    column(vx, x, z, c);
    const top = GROUND[c] * 3;
    G.cols.push([x, z, GROUND[c] + (c === 't' ? 2.4 : c === 'h' ? 1.6 : 0.3)]);
    if (c === 't') tree(vx, x, z, top);
    // little things: flowers and tufts on grass, shells on sand
    if (c === 'g' || c === 'f' || c === 's') for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const r = rnd(x * 7 + i, top, z * 7 + j), px = x + (i + 0.5) * V, pz = z + (j + 0.5) * V, y = GROUND[c] + V / 4;
      if (c === 's') { if (r < 0.05) sm.put(px, y, pz, r < 0.025 ? 0xfdf3e6 : 0xb9ad98); }
      else if (c === 'f' ? r < 0.3 : r < 0.05) sm.put(px, y, pz, pick(C.flower, x, i, z + j));
      else if (r < 0.13) sm.put(px, y, pz, shade(pick(C.grass, i, j, x), 1.12));
    }
  }
  // the pier: planks on posts
  for (let z = 0; z < MH; z++) for (let x = 0; x < MW; x++) {
    const c = MAP[z][x];
    if (c === 'D' || c === 'd') {
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) vx.at(x, z, i, 3, j, shade(pick(C.plank, x, z * 3 + j, 0), j === 1 ? 1 : 0.94));
      if (c === 'd') for (const i of [0, 2]) for (let ly = -1; ly < 3; ly++) vx.at(x, z, i, ly, 1, pick(C.post, i, ly, z));
      G.cols.push([x, z, 1.4]);
    }
    if (c === 'b') { // a little arched bridge across the river
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) vx.at(x, z, i, 6, j, shade(pick(C.plank, x + i, z, j), 1));
      for (const xx of [x - 1, x + 1]) for (let j = 0; j < 3; j++) vx.at(xx, z, xx < x ? 2 : 0, 6, j, pick(C.plank, xx, z, j));
      for (const j of [0, 2]) for (const i of [0, 2]) vx.at(x, z, i, 7, j, C.post[0]);
    }
  }
  // the shop: cream walls, a blue roof, warm windows
  const HX = 36, HZ = 15, L0 = 6;
  for (let L = L0; L < L0 + 3; L++) for (let X = HX; X < HX + 6; X++) for (let Z = HZ; Z < HZ + 6; Z++) {
    const edgeX = X === HX || X === HX + 5, edgeZ = Z === HZ || Z === HZ + 5;
    if (!edgeX && !edgeZ) continue;
    if (edgeX && edgeZ) { vx.g(X, L, Z, C.post[0]); continue; }
    if (Z === HZ + 5 && (X === HX + 2 || X === HX + 3) && L < L0 + 2) { vx.g(X, L, Z, L === L0 ? 0x6b4e36 : 0x7a5a3e); continue; }   // door
    if ((Z === HZ + 5 && (X === HX + 1 || X === HX + 4) && L === L0 + 1) || (X === HX + 5 && (Z === HZ + 2 || Z === HZ + 3) && L === L0 + 1)) { glow.g(X, L, Z, 0xffe2a0); continue; }
    vx.g(X, L, Z, pick(C.wall, X, L, Z));
  }
  const roof = [[HZ - 1, HZ + 6], [HZ, HZ + 5], [HZ + 1, HZ + 4], [HZ + 2, HZ + 3]];
  roof.forEach(([z0, z1], k) => { for (let X = HX - 1; X <= HX + 6; X++) for (let Z = z0; Z <= z1; Z++) vx.g(X, L0 + 3 + k, Z, k === 3 ? 0x3f7a8e : pick(C.roof, X, k, Z)); });
  for (let L = L0 + 5; L < L0 + 8; L++) vx.g(HX + 4, L, HZ + 1, pick(C.stone, L, 0, 1));
  // a fish on a sign above the door, and a barrel
  [[HX + 2, 0xf08a4a], [HX + 3, 0xf6a868]].forEach(([X, col]) => vx.g(X, L0 + 2, HZ + 6, col));
  for (let L = L0; L < L0 + 2; L++) vx.g(HX - 1, L, HZ + 5, pick(C.post, L, 1, 2));
  // lanterns: by the pier, the shop, the pond and the bridge
  const lantern = (x, z, i, j, base) => {
    for (let ly = base; ly < base + 3; ly++) vx.at(x, z, i, ly, j, C.post[1]);
    glow.at(x, z, i, base + 3, j, 0xffe2a0);
    const pos = new THREE.Vector3(x + (i + 0.5) * V, (base + 3.5) * V, z + (j + 0.5) * V);
    lamps.push(pos);
  };
  lantern(13, 11, 0, 1, 4); lantern(13, 13, 2, 0, 4); lantern(11, 7, 1, 1, 6); lantern(9, 3, 1, 1, 6); lantern(7, 9, 0, 0, 6);
  // rocks in the sea
  for (const [x, z] of [[2, 11], [9, 12], [17, 6], [0, 4]]) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const h = 1 + Math.floor(rnd(x + i, z, j) * 3);
    for (let ly = 0; ly < h; ly++) vx.at(x, z, i, ly, j, pick(C.rock, x * 3 + i, ly, z * 3 + j));
  }
  scene.add(vx.mesh(), sm.mesh(false), glow.mesh(false));
  // pond and river water: two layers, the top one catching the light
  const fv = new Vox(cube, freshMat);
  for (let z = 0; z < MH; z++) for (let x = 0; x < MW; x++) {
    const c = MAP[z][x];
    if (c !== 'p' && c !== 'r' && c !== 'b') continue;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { fv.at(x, z, i, 3, j, shade(pick(C.fresh, x * 3 + i, 3, z * 3 + j), 0.82)); fv.at(x, z, i, 4, j, pick(C.fresh, x * 3 + i, 4, z * 3 + j)); }
  }
  fresh = fv.mesh(false); scene.add(fresh);
  // the waterfall where the river drops into the sea
  const wf = new Vox(cube, freshMat);
  for (let ly = 1; ly <= 4; ly++) for (let i = 0; i < 3; i++) wf.at(6, 10, i, ly, 0, 0xffffff);
  fall = wf.mesh(false); scene.add(fall);
  // lamp light at night, from the pier's end and the shop
  for (const p of [lamps[1], lamps[2]]) { const l = new THREE.PointLight(0xffc46a, 0, 6, 1.6); l.position.copy(p); scene.add(l); p.light = l; }
}

function buildSea() {
  const land = [];
  for (let z = 0; z < MH; z++) for (let x = 0; x < MW; x++) if (MAP[z][x] !== '~' && MAP[z][x] !== 'd') land.push([x, z]);
  const dist = (x, z) => { let d = 9; for (const [lx, lz] of land) d = Math.min(d, Math.max(Math.abs(lx - x), Math.abs(lz - z))); return d; };
  const M = 13, cols = [];
  for (let z = -M; z < MH + M; z++) for (let x = -M; x < MW + M; x++) {
    const c = cellAt(x, z);
    if (c !== '~' && c !== 'd') continue;
    const d = dist(x, z);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const r = rnd(x * 3 + i, 5, z * 3 + j);
      sea.x.push(x + (i + 0.5) * V); sea.z.push(z + (j + 0.5) * V);
      cols.push(d === 1 && r < 0.3 ? pick(C.foam, i, x, j) : d <= 2 ? pick(C.shore, x * 3 + i, 1, z * 3 + j) : pick(C.sea, x * 3 + i, 2, z * 3 + j));
    }
  }
  const n = cols.length, m = new THREE.InstancedMesh(cube, seaMat, n), o = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < n; i++) { o.position.set(sea.x[i], sea.y0, sea.z[i]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.setHex(cols[i])); }
  m.receiveShadow = true; sea.mesh = m; sea.n = n; scene.add(m);
  far = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x3a98ad, roughness: 0.6 }));
  far.rotation.x = -Math.PI / 2; far.position.y = SEA_TOP - V * 0.6; far.receiveShadow = true;
  scene.add(far);
}
function waves(t) {
  const a = sea.mesh.instanceMatrix.array, s = t / 650;
  for (let i = 0; i < sea.n; i++) a[i * 16 + 13] = sea.y0 + Math.sin(s + sea.x[i] * 0.55 + sea.z[i] * 0.35) * 0.022 - 0.02;
  sea.mesh.instanceMatrix.needsUpdate = true;
  // the waterfall: lighter blocks run down it
  const col = new THREE.Color(), k = Math.floor(t / 110);
  for (let i = 0; i < 12; i++) { const ly = Math.floor(i / 3) + 1; fall.setColorAt(i, col.setHex([0xe8f8f8, 0x9ad8dc, 0x72c6cc][(ly + k) % 3])); }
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
  seaMat.color.setRGB(1, 1, 1).lerp(tmpC.set(0xffe08a), 0.75 * k('gold')); freshMat.color.copy(seaMat.color);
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
    const e = ease(k('merchant')), dock = new THREE.Vector3(14.75, 0, 12.3), away = dock.clone().addScaledVector(R, 12).addScaledVector(F, -3);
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
  scene.fog.near = 46 - fog * 14; scene.fog.far = 92 - fog * 42;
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
    const c = u.t % 14, start = new THREE.Vector3(20.5, 0, 2.2);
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
const ca = new THREE.Color(), cb = new THREE.Color();
const lerpHex = (a, b, k) => ca.setHex(a).lerp(cb.setHex(b), k).getHex();
export function setTime(t) {
  t = ((t % 1) + 1) % 1;
  let i = 0; while (KEYS[i + 1][0] < t) i++;
  const A = KEYS[i], B = KEYS[i + 1], k = (t - A[0]) / (B[0] - A[0]);
  const sky = lerpHex(A[1], B[1], k), night = A[7] + (B[7] - A[7]) * k;
  scene.fog.color.setHex(sky); scene.background.setHex(sky);
  // fog drifts toward white in the mist
  if (FX.fog) scene.fog.color.lerp(tmpC.set(0xe8eef0), 0.75 * FX.fog.k);
  sun.color.setHex(lerpHex(A[2], B[2], k)); sun.intensity = A[3] + (B[3] - A[3]) * k;
  hemi.color.setHex(lerpHex(A[4], B[4], k)); hemi.groundColor.setHex(lerpHex(A[5], B[5], k)); hemi.intensity = A[6] + (B[6] - A[6]) * k;
  const a = t * Math.PI * 2;
  sun.position.set(G.center.x + Math.cos(a) * 10, G.center.y + 14, G.center.z + Math.sin(a) * 7 + 4);
  glowMat.emissiveIntensity = 0.15 + night * 1.6;
  for (const p of lamps) if (p.light) p.light.intensity = night * 2.4;
  seaMat.emissive.setHex(lerpHex(0x16424b, 0x0c1c38, night)); freshMat.emissive.setHex(lerpHex(0x15474a, 0x0c2238, night));
  return night;
}

// ------------------------------------------------------------------ camera
// a point of the world on the camera's screen plane, in world units from the island's middle
function onScreen(x, y, z) {
  const s = Math.sin(G.az), c = Math.cos(G.az), se = Math.sin(EL), ce = Math.cos(EL);
  const px = x - G.center.x, py = y - G.center.y, pz = z - G.center.z;
  return [px * c - pz * s, -se * s * px + ce * py - se * c * pz];
}
function bounds() {
  const r = [Infinity, -Infinity, Infinity, -Infinity];
  for (const [cx, cz, top] of G.cols) for (const x of [cx, cx + 1]) for (const z of [cz, cz + 1]) for (const y of [0.3, top]) {
    const [sx, sy] = onScreen(x, y, z);
    r[0] = Math.min(r[0], sx); r[1] = Math.max(r[1], sx); r[2] = Math.min(r[2], sy); r[3] = Math.max(r[3], sy);
  }
  G.r = r;
}
// zoom: Z.v 0 shows the whole island, 1 is close on the fisher; zooming on past 1 goes into the fisher's eyes (Z.fp)
const Z = { t: 0, v: 0, push: 0, fp: 0, fpT: 0, yaw: 0, pitch: 0 };
const ZMIN = 0.17;
function frame3d() {
  const w = innerWidth, h = innerHeight, r = G.r;
  const phone = w < 600, barTop = phone ? 64 : 70, barBot = phone ? 170 : 130;
  const k0 = Math.max((r[1] - r[0]) * (phone ? 0.84 : 1.08) / w, (r[3] - r[2]) * 1.08 / Math.max(160, h - barTop - barBot));
  const zk = 1 - (1 - ZMIN) * (1 - Math.pow(1 - Z.v, 2.2)), k = k0 * zk * (G.zoom || 1);
  const [fx, fy] = onScreen(P.g.position.x, P.g.position.y + 0.5, P.g.position.z), wc = Math.min(1, Z.v * 1.6);
  const mx = (r[0] + r[1]) / 2 + (fx - (r[0] + r[1]) / 2) * wc;
  const my = (r[2] + r[3]) / 2 + (fy - (r[2] + r[3]) / 2) * wc - k * (barBot - barTop) / 2 + (G.lift || 0);
  camera.left = mx - (k * w) / 2; camera.right = mx + (k * w) / 2; camera.bottom = my - (k * h) / 2; camera.top = my + (k * h) / 2;
  camera.updateProjectionMatrix();
}
function fit() {
  renderer.setSize(innerWidth, innerHeight, false);
  const d = 40;
  camera.position.set(G.center.x + Math.sin(G.az) * Math.cos(EL) * d, G.center.y + Math.sin(EL) * d, G.center.z + Math.cos(G.az) * Math.cos(EL) * d);
  camera.lookAt(G.center);
  bounds(); frame3d();
  fpCam.aspect = innerWidth / innerHeight; fpCam.updateProjectionMatrix();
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
  const e = ease(Z.fp), head = fpA.set(P.g.position.x, P.g.position.y + 0.5, P.g.position.z);
  // start where the zoomed view already is, so the change is one smooth move
  const H = camera.top - camera.bottom, fov0 = 45, D = H / 2 / Math.tan(THREE.MathUtils.degToRad(fov0 / 2));
  const dir = fpB.copy(camera.position).sub(G.center).normalize();
  const start = dir.multiplyScalar(D).add(head);
  const eye = new THREE.Vector3(), ahead = new THREE.Vector3();
  eyeAndAhead(eye, ahead);
  fpCam.position.lerpVectors(start, eye, e);
  fpLook.lerpVectors(head, ahead, e);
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
  if (Z.v > 0 || Z.moved) { frame3d(); Z.moved = Z.v > 0; }
  updateFirstPerson(dt);
  renderer.render(scene, view3d());
}
/** For testing in a background tab: run the world forward by sec seconds at 60 frames a second. */
export function advance(sec) { for (let i = 0; i < sec * 60; i++) { skew += 1000 / 60; step(now()); } }

// ------------------------------------------------------------------ what the game can ask for
export function init(cv, frameFn) {
  view = cv; onFrame = frameFn;
  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); scene.background = new THREE.Color(0xcfe6ea); scene.fog = new THREE.Fog(0xcfe6ea, 46, 92);
  camera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 300);
  fpCam = new THREE.PerspectiveCamera(45, 1, 0.03, 300);
  hemi = new THREE.HemisphereLight(0xfff3df, 0x5d8798, 1.15); scene.add(hemi);
  sun = new THREE.DirectionalLight(0xfff1d6, 2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 });
  sun.target.position.copy(G.center); scene.add(sun, sun.target);
  lit = new Pool(900, new THREE.MeshStandardMaterial({ roughness: 0.8 }));
  glow = new Pool(600, new THREE.MeshBasicMaterial({ fog: false }));
  buildIsland(); buildSea(); fisher(); bobber();
  for (let x = 11; x <= 15; x++) G.cols.push([x, 16, 0.7]); // room for casting out to sea
  addEventListener('resize', fit); fit();
  setTime(0.3);
  requestAnimationFrame(frame);
}
/** For pictures of the island (the library cover): zoom in and nudge the view up or down. */
export function frameFor(zoom = 1, lift = 0) { G.zoom = zoom; G.lift = lift; fit(); }
/** zoom in (d > 0) or out; past the closest view it goes into first person, and any zoom out comes back */
export function zoomBy(d) {
  if (Z.fpT) { if (d < -0.03) { Z.fpT = 0; Z.yaw = 0; Z.pitch = 0; } return; }
  if (Z.t >= 1 && d > 0) { Z.push += d; if (Z.push > 0.3) { Z.fpT = 1; Z.push = 0; } return; }
  Z.push = 0; Z.t = Math.max(0, Math.min(1, Z.t + d));
}
export function setFirstPerson(on) { if (on) { Z.t = 1; Z.fpT = 1; } else { Z.fpT = 0; Z.yaw = 0; Z.pitch = 0; } }
export const zoomState = () => ({ zoom: Z.t, firstPerson: !!Z.fpT });
/** look around in first person (drag) */
export function look(dx, dy) {
  if (!Z.fpT) return;
  Z.yaw = Math.max(-1.2, Math.min(1.2, Z.yaw - dx * 0.005)); Z.pitch = Math.max(-0.25, Math.min(0.35, Z.pitch - dy * 0.003));
}
export const snap = (type, q) => { renderer.render(scene, view3d()); return view.toDataURL(type, q); };

function feetAt(x, z) { return FEET[cellAt(x, z)]; }
function face(dx, dz) { P.g.rotation.y = Math.atan2(dx, dz); }
function waterTarget(spot) {
  const s = SPOTS[spot], [sx, sz] = s.stand, out = [];
  if (spot === 'sea') for (let z = 14; z <= 16; z++) for (let x = 12; x <= 14; x++) out.push([x, z]);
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
export function pickTarget(spot) {
  const ts = waterTarget(spot), [x, z] = ts[Math.floor(Math.random() * ts.length)];
  const y = spot === 'sea' ? SEA_TOP : FRESH_TOP;
  return new THREE.Vector3(x + 0.5 + rand(-0.25, 0.25), y, z + 0.5 + rand(-0.25, 0.25));
}
export async function cast(target) {
  face(target.x - P.g.position.x, target.z - P.g.position.z);
  await tween(260, (k) => { P.rod.rotation.x = -0.6 - ease(k) * 1.5; });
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
