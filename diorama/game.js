// 섬 우편부: drawing and play. The rules are in logic.js, the islands in levels.js.
import * as THREE from 'three';
import { LEVELS } from './levels.js';
import { build, surface, path, pull, standH } from './logic.js';
import { Account } from '../account.js';

const V = 1 / 3; // one voxel: a third of a cell
const SAVE = 'diorama.v1';
const PART = [0xf2a541, 0x3fb8af, 0xe56b8a, 0x8e7cf0]; // the colours that tie a lever to its parts
const C = {
  grass: [0x8cc46b, 0x7fb960, 0x99cf76, 0x86bf66], sand: [0xeed8a6, 0xe5cd98, 0xf3dfb0],
  dirt: [0x9a6b45, 0x8d603d, 0xa5764e], stone: [0x9d998f, 0x8f8b82, 0xa9a59b], deep: [0x6c6965, 0x625f5c],
  path: [0xdcc9a0, 0xd2bd92], wood: [0xb7804c, 0xa77240, 0xc08a55], dark: [0x6b4e36],
  leaf: [0x4f9e5b, 0x5db069, 0x468f52, 0x63b86e], trunk: [0x7a5232, 0x6d4a2d], metal: [0x7d8794, 0x727c89, 0x8892a0],
};

// ------------------------------------------------------------------ voxels
const rnd = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const pick = (arr, x, y, z) => arr[Math.floor(rnd(x, y, z) * arr.length) % arr.length];
const cube = new THREE.BoxGeometry(V, V, V), tiny = new THREE.BoxGeometry(V / 2, V / 2, V / 2);
// every face of every block gets a lit top-left edge and a shaded bottom-right one, so each voxel reads on its own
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
const voxMat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, map: EDGE });
const solid = (color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness, map: EDGE });
// darker the deeper it is: cheap ambient occlusion
const shade = (hex, f) => { const c = new THREE.Color(hex); c.multiplyScalar(f); return c.getHex(); };

class Vox {
  constructor(geo = cube) { this.geo = geo; this.p = []; this.c = []; this.meta = []; }
  put(x, y, z, color, meta) { this.p.push(x, y, z); this.c.push(color); this.meta.push(meta); }
  // a voxel of cell (cx, cz): column i, row j (0..2) at layer ly (counted in voxels from the sea floor line y = 0)
  at(cx, cz, i, ly, j, color, meta) { this.p.push(cx + (i + 0.5) * V, (ly + 0.5) * V, cz + (j + 0.5) * V); this.c.push(color); this.meta.push(meta); }
  mesh() {
    const n = this.c.length, m = new THREE.InstancedMesh(this.geo, voxMat, Math.max(1, n)), o = new THREE.Object3D(), col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      o.position.set(this.p[3 * i], this.p[3 * i + 1], this.p[3 * i + 2]); o.updateMatrix();
      m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.setHex(this.c[i]));
    }
    m.count = n; m.castShadow = true; m.receiveShadow = true; m.userData.meta = this.meta;
    return m;
  }
}

// a column of ground: sand on the beach, grass higher up, earth, then stone into the sea
function column(vx, x, z, h, meta, opt = {}) {
  const top = h * 3 - 1, beach = h === 1;
  for (let ly = -3; ly <= top; ly++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    if (ly < top && i === 1 && j === 1) continue; // nobody sees the middle
    let c;
    if (opt.top !== undefined && ly === top) c = typeof opt.top === 'function' ? opt.top(i, j) : opt.top;
    else if (opt.side) c = opt.side(ly, i, j);
    else if (ly === top) c = pick(beach ? C.sand : C.grass, x * 3 + i, ly, z * 3 + j);
    else if (!beach && (ly === top - 1 && rnd(x * 3 + i, ly, z * 3 + j) < 0.75 || ly === top - 2 && rnd(x * 3 + i, ly, z * 3 + j) < 0.3))
      c = shade(pick(C.grass, x * 3 + i, ly, z * 3 + j), 0.86); // grass hanging over the edge
    else if (ly >= top - 2) c = pick(beach ? C.sand : C.dirt, x * 3 + i, ly, z * 3 + j);
    else c = pick(ly < 0 ? C.deep : C.stone, x * 3 + i, ly, z * 3 + j);
    if (ly < top) c = shade(c, 0.72 + 0.28 * Math.max(0, (ly + 3) / (top + 3)));
    vx.at(x, z, i, ly, j, c, meta);
  }
}
// little things on top: tufts and flowers on grass, pebbles and shells on sand
const FLOWER = [0xfff4e0, 0xf6cf4a, 0xf08aa6, 0xb7a6f2];
function bits(sm, x, z, h, meta) {
  const beach = h === 1, y = h + V / 4;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const r = rnd(x * 7 + i, h * 3, z * 7 + j), px = x + (i + 0.5) * V, pz = z + (j + 0.5) * V;
    if (beach) { if (r < 0.07) sm.put(px, y, pz, r < 0.035 ? 0xfdf3e6 : 0xb9ad98, meta); }
    else if (r < 0.1) sm.put(px, y, pz, shade(pick(C.grass, i, j, x), 1.12), meta);
    else if (r < 0.15) sm.put(px, y, pz, pick(FLOWER, x, i, z + j), meta);
  }
}
function ramp(vx, x, z, h, dir, meta) {
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const r = [i, j, 2 - i, 2 - j][dir];
    for (let k = 0; k <= r; k++) vx.at(x, z, i, h * 3 + k, j, pick(C.path, i, k, j), meta);
  }
}
function tree(vx, x, z, h, meta) {
  const b = h * 3;
  vx.at(x, z, 1, b, 1, C.trunk[0], meta); vx.at(x, z, 1, b + 1, 1, C.trunk[1], meta);
  for (let ly = b + 2; ly <= b + 3; ly++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    if (ly === b + 3 && (i !== 1 && j !== 1)) continue;
    vx.at(x, z, i, ly, j, pick(C.leaf, x * 3 + i, ly, z * 3 + j), meta);
  }
  vx.at(x, z, 1, b + 4, 1, C.leaf[3], meta);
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
sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 60 });
scene.add(sun, sun.target);

// the sea: blocks of water that rise and fall around the island, flat sea beyond
const SEA_Y = 0.62, SEA = [0x3f9fb3, 0x3a98ad, 0x44a6b9, 0x3c9cb0], SHORE = [0x6cc4c8, 0x63bdc3, 0x78ccce], FOAM = [0xe9f6f2, 0xd7eeea];
const seaMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.02, map: SOFT, emissive: 0x16424b });
const far = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), solid(0x3a98ad, 0.6));
far.rotation.x = -Math.PI / 2; far.position.y = SEA_Y - V * 0.6; far.receiveShadow = true;
scene.add(far);
const sea = { mesh: null, n: 0, x: [], z: [], y0: SEA_Y - V / 2 };
function buildSea(B) {
  if (sea.mesh) { scene.remove(sea.mesh); sea.mesh.dispose(); }
  const land = new Set(B.ground.map((g) => g.x + ',' + g.z));
  const dist = (x, z) => { let d = 9; for (const g of B.ground) d = Math.min(d, Math.max(Math.abs(g.x - x), Math.abs(g.z - z))); return d; };
  const M = 13, cols = [];
  sea.x = []; sea.z = [];
  for (let z = -M; z < B.H + M; z++) for (let x = -M; x < B.W + M; x++) {
    if (land.has(x + ',' + z)) continue;
    const d = dist(x, z);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const r = rnd(x * 3 + i, 5, z * 3 + j);
      sea.x.push(x + (i + 0.5) * V); sea.z.push(z + (j + 0.5) * V);
      cols.push(d === 1 && r < 0.3 ? pick(FOAM, i, x, j) : d <= 2 ? pick(SHORE, x * 3 + i, 1, z * 3 + j) : pick(SEA, x * 3 + i, 2, z * 3 + j));
    }
  }
  const n = cols.length, m = new THREE.InstancedMesh(cube, seaMat, n), o = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < n; i++) { o.position.set(sea.x[i], sea.y0, sea.z[i]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.setHex(cols[i])); }
  m.receiveShadow = true; sea.mesh = m; sea.n = n; scene.add(m);
}
function waves(t) {
  if (!sea.mesh) return;
  const a = sea.mesh.instanceMatrix.array, s = t / 650;
  for (let i = 0; i < sea.n; i++) a[i * 16 + 13] = sea.y0 + Math.sin(s + sea.x[i] * 0.55 + sea.z[i] * 0.35) * 0.022 - 0.02;
  sea.mesh.instanceMatrix.needsUpdate = true;
}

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
  const vx = new Vox(), col = PART[m.color ?? mi], g = new THREE.Group();
  if (m.type === 'lift') {
    const tall = Math.max(...m.heights) + 1;
    m.cells.forEach(([x, z], idx) => {
      for (let ly = -tall * 3; ly < 0; ly++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        if (ly < -1 && i === 1 && j === 1) continue;
        const ring = i !== 1 || j !== 1;
        const c = ly === -1 ? (ring ? col : pick(C.stone, i, ly, j)) : (((ly % 3) + 3) % 3 === 0 ? col : pick(C.metal, x * 3 + i, ly, z * 3 + j));
        vx.at(x, z, i, ly, j, c, { k: 'mech', m: mi, idx });
      }
    });
  } else if (m.type === 'slide') {
    m.cells.forEach(([x, z], idx) => {
      for (let ly = -3; ly < 0; ly++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const c = ly === -1 ? pick(C.wood, x * 3 + i + j, ly, z) : ly === -2 ? col : pick(C.wood, x * 3 + i, ly, z * 3 + j);
        vx.at(x, z, i, ly, j, c, { k: 'mech', m: mi, idx });
      }
    });
  } else { // turn: pivot and arms around (0, 0), the group sits on the pivot's centre
    const [px, pz] = m.pivot;
    const cell = (dx, dz, idx, isPivot) => {
      const bottom = isPivot ? -(m.h + 1) * 3 : -2;
      for (let ly = bottom; ly < 0; ly++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        if (isPivot && ly < -1 && i === 1 && j === 1) continue;
        let c;
        if (isPivot) c = ly === -1 ? (i === 1 && j === 1 ? col : pick(C.stone, i, ly, j)) : pick(ly < -m.h * 3 ? C.deep : C.stone, i, ly, j);
        else c = ly === -1 ? pick(C.wood, dx * 3 + i + j, ly, dz) : col;
        vx.p.push(dx - 0.5 + (i + 0.5) * V, (ly + 0.5) * V, dz - 0.5 + (j + 0.5) * V); vx.c.push(c); vx.meta.push({ k: 'mech', m: mi, idx });
      }
    };
    cell(0, 0, 0, true);
    m.arms.forEach(([dx, dz], a) => cell(dx, dz, a + 1, false));
    g.userData.pivot = [px, pz];
  }
  const mesh = vx.mesh(); g.add(mesh); G.pickables.push(mesh);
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
  const vx = new Vox();
  for (const g of B.ground) {
    const meta = { k: 'cell', x: g.x, z: g.z };
    column(vx, g.x, g.z, g.h, meta);
    if (g.ramp >= 0) ramp(vx, g.x, g.z, g.h, g.ramp, meta);
    if (g.tree) tree(vx, g.x, g.z, g.h, meta);
  }
  const ground = vx.mesh(); world.add(ground); G.pickables.push(ground);
  const sm = new Vox(tiny), busy = new Set([B.goal.join(','), B.start.join(','), ...B.levers.map((l) => l.x + ',' + l.z)]);
  for (const g of B.ground) if (!g.tree && g.ramp < 0 && !busy.has(g.x + ',' + g.z)) bits(sm, g.x, g.z, g.h, { k: 'cell', x: g.x, z: g.z });
  const small = sm.mesh(); small.castShadow = false; world.add(small); G.pickables.push(small);
  buildSea(B);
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
    B.cols = B.ground.map((g) => [g.x, g.z, g.h + (g.tree ? 1.6 : 0.6)]);
    B.mechs.forEach((m) => m.states.flat().forEach((c) => B.cols.push([c.x, c.z, c.h + 0.6])));
  }
  const s = Math.sin(az), c = Math.cos(az), se = Math.sin(EL), ce = Math.cos(EL);
  const r = [Infinity, -Infinity, Infinity, -Infinity]; // left, right, bottom, top on screen
  for (const [cx, cz, top] of B.cols) for (const x of [cx, cx + 1]) for (const z of [cz, cz + 1]) for (const y of [0.3, top]) {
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
  camera.left = mx - (k * w) / 2; camera.right = mx + (k * w) / 2;
  camera.bottom = my - (k * h) / 2; camera.top = my + (k * h) / 2;
  camera.updateProjectionMatrix();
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
    Account.save('diorama', { stars: sv.stars });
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
let down = null;
canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, drag: false }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  if (down) { if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) down.drag = true; return; }
  if (e.pointerType !== 'mouse' || G.busy || G.won || !G.B) return;
  hover(hit(e));
});
canvas.addEventListener('pointerup', (e) => {
  if (!down) return;
  const d = down; down = null;
  if (d.drag) { const dx = e.clientX - d.x; if (Math.abs(dx) > 50) turnView(dx > 0 ? -1 : 1); return; }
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
function load() { try { return { stars: {}, ...JSON.parse(localStorage.getItem(SAVE)) }; } catch (_) { return { stars: {} }; } }
function store(v) { try { localStorage.setItem(SAVE, JSON.stringify(v)); } catch (_) { /* private mode */ } }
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
// stars from another browser come here, and this browser's go there; the ranking gets the total
async function syncAccount() {
  if (!Account.signedIn) return;
  const cloud = await Account.load('diorama'), sv = load();
  let changed = false;
  for (const [k, v] of Object.entries((cloud && cloud.stars) || {})) {
    const n = Math.max(0, Math.min(3, v | 0));
    if (n > (sv.stars[k] || 0) && +k >= 0 && +k < LEVELS.length) { sv.stars[k] = n; changed = true; }
  }
  if (changed) store(sv);
  if (JSON.stringify((cloud && cloud.stars) || {}) !== JSON.stringify(sv.stars)) Account.save('diorama', { stars: sv.stars });
  if (totalStars(sv)) Account.submit('diorama', 'stars', totalStars(sv), { islands: Object.keys(sv.stars).length });
  if (changed && !$('#menu').hidden) showMenu();
}
function renderAccount() {
  const el = $('#acct');
  if (Account.signedIn) el.innerHTML = `<span><b>${esc(Account.name)}</b> 계정에 저장하고 있어요</span>`;
  else el.innerHTML = '<span>로그인하면 별이 순위에 올라가고, 다른 기기에서도 이어서 할 수 있어요.</span><button class="btn" id="acct-in">로그인</button>';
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
addEventListener('keydown', (e) => {
  if ($('#hud').hidden) return;
  if (e.key === 'q' || e.key === 'Q') turnView(-1);
  else if (e.key === 'e' || e.key === 'E') turnView(1);
  else if (e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') undo();
  else if (e.key === 'r' || e.key === 'R') { if (!G.busy) play(G.li); }
  else if (e.key === 'Escape') showMenu();
});

if (matchMedia('(pointer: coarse)').matches) $('#turn-tip').textContent = '섬 돌리기: 화면을 옆으로 밀기';
// the menu floats over the first island
openLevel(0);
showMenu();
window.GAME = { G, play, walkTo, pullLever, undo, turnView, LEVELS, snap: (type, q) => { renderer.render(scene, camera); return canvas.toDataURL(type, q); } };
