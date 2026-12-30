// Every part as a model, built from code: 1 unit is 1 cm. A part's look follows its data (socket, year, class, "look").
import * as THREE from 'three';
import { SOCKET_NAME } from './parts.js';

/* ---------- materials, shared */
const mats = new Map();
export function mat(color, metal = 0, rough = 0.6, more = null) {
  const key = color + '|' + metal + '|' + rough + '|' + (more ? JSON.stringify(more) : '');
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough, ...more }));
  return mats.get(key);
}
const STEEL = () => mat('#c9ccd1', 0.95, 0.28), NICKEL = () => mat('#b9bcc2', 1, 0.34), GOLD = () => mat('#d8ab4a', 1, 0.32), BLACK = () => mat('#15161a', 0.1, 0.55), SHROUD = () => mat('#1b1c20', 0.25, 0.5);
const COPPER = () => mat('#c27a4d', 1, 0.3), ALU = () => mat('#a4a8af', 0.95, 0.42), FIN = () => mat('#8d9199', 0.9, 0.45), DIE = () => mat('#3a4152', 0.7, 0.16), HBM = () => mat('#23262e', 0.5, 0.25);

/* ---------- shapes */
// both carry a gentle fall of light: dark at the foot, full at the top, so that flat colours read as solid things
const falloff = (g, low) => { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(low + (1 - low) * (p.getY(i) + 0.5), i * 3, i * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
const boxGeo = falloff(new THREE.BoxGeometry(1, 1, 1), 0.5), cylGeo = falloff(new THREE.CylinderGeometry(1, 1, 1, 28), 0.5), toned = new Map();
function tone(m) { if (Array.isArray(m) || m.map || m.vertexColors) return m; if (!toned.has(m)) { const c = m.clone(); c.vertexColors = true; toned.set(m, c); } return toned.get(m); }
export function box(w, h, d, m, x = 0, y = 0, z = 0, parent = null) {   // x and z: the middle. y: the underside
  const o = new THREE.Mesh(boxGeo, tone(m)); o.scale.set(w, h, d); o.position.set(x, y + h / 2, z); o.castShadow = o.receiveShadow = true;
  if (parent) parent.add(o); return o;
}
export function cyl(r, h, m, x = 0, y = 0, z = 0, parent = null, axis = 'y') {
  const o = new THREE.Mesh(cylGeo, tone(m)); o.scale.set(r, h, r); o.position.set(x, axis === 'y' ? y + h / 2 : y, z);
  if (axis === 'z') o.rotation.x = Math.PI / 2; else if (axis === 'x') o.rotation.z = Math.PI / 2;
  o.castShadow = o.receiveShadow = true; if (parent) parent.add(o); return o;
}
/** a flat plate cut to an outline ([x, y] points), thick along +z */
function plate(points, depth, m, bevel = 0, holes = []) {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) { const p = new THREE.Path(); if (h.r) p.absarc(h.x, h.y, h.r, 0, Math.PI * 2, true); else h.pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 28 });
  const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o;
}
const rrect = (w, h, r, n = 5) => {
  const out = [];
  for (const [cx, cy, a0] of [[w - r, r, -90], [w - r, h - r, 0], [r, h - r, 90], [r, r, 180]]) for (let i = 0; i <= n; i++) { const a = (a0 + 90 * i / n) * Math.PI / 180; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return out;
};
function many(geo, m, list, parent) {   // list: [x, y, z, sx, sy, sz], the middle
  const im = new THREE.InstancedMesh(geo, geo === boxGeo || geo === cylGeo ? tone(m) : m, list.length), q = new THREE.Quaternion(), M = new THREE.Matrix4();
  list.forEach(([x, y, z, sx, sy, sz], i) => im.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz))));
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; parent.add(im); return im;
}
/** a picture painted on a canvas, as a material */
function painted(w, h, draw, props = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: t, metalness: 0.2, roughness: 0.6, ...props });
}
function decal(w, h, m, x, y, z, parent, face = 'y') {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z);
  if (face === 'y') o.rotation.x = -Math.PI / 2; else if (face === 'back') o.rotation.y = Math.PI; else if (face === 'top') o.rotation.set(-Math.PI / 2, 0, 0);
  parent.add(o); return o;
}
const F = '"Pretendard Variable", Pretendard, "Segoe UI", Arial, sans-serif';
function words(text, o = {}) {   // letters on nothing, for a label
  const { size = 60, color = '#fff', weight = 700, w = 512, h = 96, align = 'center', glow = null, spacing = 0 } = o;
  return painted(w, h, (g) => { g.font = `${weight} ${size}px ${F}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; if (spacing) g.letterSpacing = spacing + 'px'; g.fillText(text, align === 'center' ? w / 2 : 8, h / 2, w - 16); },
    { transparent: true, alphaTest: 0.05, metalness: 0.3, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2, ...(glow ? { emissive: new THREE.Color(glow), emissiveIntensity: 0.9, userData: { glow: true } } : {}) });
}

/** what stands on a board, as flat areas: [x0, z0, x1, z1, height] */
function footprints(g) {
  const out = [], B = new THREE.Box3(), M = new THREE.Matrix4(), v = new THREE.Vector3(), s = new THREE.Vector3(), q = new THREE.Quaternion();
  for (const o of g.children) {
    if (o.userData.flat || o.geometry?.type === 'PlaneGeometry') continue;
    if (o.isInstancedMesh) { const k = o.geometry === cylGeo ? 1 : 0.5; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.decompose(v, q, s); if (v.y - s.y / 2 < 1) out.push([v.x - s.x * k, v.z - s.z * k, v.x + s.x * k, v.z + s.z * k, v.y + s.y / 2]); } } else { B.setFromObject(o); if (B.min.y < 1 && B.max.y > 0.05) out.push([B.min.x, B.min.z, B.max.x, B.max.z, B.max.y]); }
  }
  return out;
}
/** the soft dark round the foot of everything that stands on a board, painted once */
function settle(g, W, D, y = 0.012, areas = footprints(g)) {
  const k = 26, m = painted(Math.round(W * k), Math.round(D * k), (c) => {
    for (const [x0, z0, x1, z1, h] of areas) { c.shadowColor = `rgba(0,0,0,${Math.min(0.95, 0.5 + h * 0.2)})`; c.shadowBlur = k * Math.min(2.6, 0.35 + h * 0.62); c.shadowOffsetX = 9000 + k * Math.min(0.5, h * 0.12); c.shadowOffsetY = -k * Math.min(0.25, h * 0.06); c.fillStyle = '#000'; c.fillRect(x0 * k - 9000, z0 * k, (x1 - x0) * k, (z1 - z0) * k); }
  }, { transparent: true, depthWrite: false, roughness: 1, metalness: 0, envMapIntensity: 0, polygonOffset: true, polygonOffsetFactor: -1 });
  const o = decal(W, D, m, W / 2, y, D / 2, g); o.userData.flat = 1; return o;
}

/* ---------- fans: userData.spin turns them while the PC is on */
export function fan(r, { blades = 9, color = '#22242a', hub = 0.34, ring = false, depth = 1, hubMat = null, curve = 0.55 } = {}) {
  const g = new THREE.Group(), rot = new THREE.Group(), s = new THREE.Shape(), h = r * hub, a = Math.PI * 2 / blades;
  s.moveTo(h * 0.9, 0); s.quadraticCurveTo(r * 0.6, r * curve * 0.25, r * 0.97 * Math.cos(a * 0.5), r * 0.97 * Math.sin(a * 0.5));
  s.lineTo(r * 0.97 * Math.cos(a * 1.25), r * 0.97 * Math.sin(a * 1.25)); s.quadraticCurveTo(r * 0.5 * Math.cos(a), r * 0.62 * Math.sin(a * 1.1), h * 0.9 * Math.cos(a * 0.85), h * 0.9 * Math.sin(a * 0.85));
  const bg = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false, curveSegments: 6 }), im = new THREE.InstancedMesh(bg, mat(color, 0.15, 0.5, { side: THREE.DoubleSide }), blades);
  const M = new THREE.Matrix4(), tilt = new THREE.Matrix4().makeRotationX(0.13);
  for (let i = 0; i < blades; i++) im.setMatrixAt(i, M.makeRotationZ(i * a).multiply(tilt));
  im.castShadow = true; rot.add(im);
  cyl(h, depth * 0.5, hubMat || mat(color, 0.2, 0.45), 0, 0, 0.05, rot, 'z');
  if (ring) { const t = new THREE.Mesh(new THREE.TorusGeometry(r * 0.96, 0.07, 6, 40), mat(color, 0.15, 0.5)); rot.add(t); }
  rot.userData.spin = 1; g.add(rot); return g;
}
function spokes(n, r, h, m) { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const o = box(r, 0.1, h, m, 0, 0, 0); const p = new THREE.Group(); o.position.set(r / 2, 0, 0); p.add(o); p.rotation.z = i * Math.PI * 2 / n; g.add(p); } return g; }

/* ================================================================ CPUs, lid up, the middle at 0,0 */
// substrate size, lid size, lid thickness, what the lid looks like
export const CPU_SHAPE = {
  775: [3.75, 3.75, 2.9, 2.9, 'round', '#1f6b3b'], 1366: [4.25, 4.5, 3.4, 3.6, 'ears', '#1f6b3b'], 1156: [3.75, 3.75, 2.9, 3.0, 'ears', '#1f6b3b'], 1155: [3.75, 3.75, 2.9, 3.0, 'ears', '#1f6b3b'],
  1150: [3.75, 3.75, 2.9, 3.05, 'wide', '#1f6b3b'], 1151: [3.75, 3.75, 2.9, 3.05, 'wide', '#23743f'], '1151v2': [3.75, 3.75, 2.9, 3.05, 'wide', '#23743f'], 1200: [3.75, 3.75, 3.05, 3.1, 'wide', '#23743f'],
  1700: [3.75, 4.5, 3.0, 3.75, 'tall', '#1d5f8a'], 1851: [3.75, 4.5, 3.0, 3.8, 'tall2', '#1b4f78'], 2011: [5.25, 4.5, 4.4, 3.8, 'wings', '#1f6b3b'], '2011-3': [5.25, 4.5, 4.4, 3.8, 'wings', '#1f6b3b'], 2066: [5.25, 4.5, 4.4, 3.8, 'wings', '#23743f'],
  AM4: [4.0, 4.0, 3.7, 3.7, 'square', '#2d7a4a'], AM5: [4.0, 4.0, 3.75, 3.75, 'octopus', '#1f6b4a'], TR4: [5.85, 7.54, 5.0, 6.8, 'tr', '#24613c'], sTRX4: [5.85, 7.54, 5.0, 6.8, 'tr', '#24613c'], sTR5: [5.85, 7.54, 5.1, 6.9, 'tr', '#1f5a48'],
};
function lidOutline(kind, w, h) {
  const c = 0.22, x = w / 2, y = h / 2;
  if (kind === 'round') return rrect(w, h, 0.28).map(([a, b]) => [a - x, b - y]);
  if (kind === 'octopus') {   // eight legs, with the little capacitors showing between them
    const n = 0.42, d = 0.36, p = [];
    const side = [[-x + 0.55, 0], [-0.62, 0], [-0.62, d], [0.62 - 0.0, d], [0.62, 0], [x - 0.55, 0], [x - 0.55, d], [x - 0.12, d]];
    const turn = ([a, b], k) => { for (let i = 0; i < k; i++) [a, b] = [-b, a]; return [a, b]; };
    for (let k = 0; k < 4; k++) for (const [a, b] of side) p.push(turn([a, -y + b], k));
    return p;
  }
  if (kind === 'ears' || kind === 'wide' || kind === 'wings') {   // the raised middle; the wide foot is drawn below it
    return [[-x + c, -y], [x - c, -y], [x, -y + c], [x, y - c], [x - c, y], [-x + c, y], [-x, y - c], [-x, -y + c]];
  }
  return rrect(w, h, 0.16).map(([a, b]) => [a - x, b - y]);
}
function lidText(p) {
  const long = CPU_SHAPE[p.socket][3] > CPU_SHAPE[p.socket][2] * 1.12;
  return painted(512, long ? 640 : 512, (g, w, h) => {
    const base = g.createLinearGradient(0, 0, w, h); base.addColorStop(0, '#cfd2d7'); base.addColorStop(0.5, '#b9bdc4'); base.addColorStop(1, '#c8cbd1'); g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '70,74,82'},.05)`; g.fillRect(0, Math.random() * h, w, 1); }
    g.fillStyle = '#4b4f58'; g.textBaseline = 'top';
    const line = (t, y, s, wt = 600) => { g.font = `${wt} ${s}px ${F}`; g.fillText(t, 56, y, w - 104); }, y0 = long ? 120 : 84;
    if (p.brand === 'Intel') {
      line(p.year < 2020 ? `INTEL® ©'${String(p.year).slice(2)}` : 'intel.', y0, p.year < 2020 ? 34 : 54, p.year < 2020 ? 500 : 700);
      line(p.name.replace('Core ', p.year < 2020 ? 'CORE™ ' : 'CORE ').toUpperCase(), y0 + 72, 48, 700);
      line(`${p.ghz.toFixed(2)}GHZ`, y0 + 142, 36, 500); line(`L${p.year % 100}${p.cores}B${p.threads}7`, y0 + 194, 32, 500);
    } else {
      line('AMD', y0 - 14, 70, 800); line(p.name.toUpperCase(), y0 + 72, 46, 700); line(`100-0000${p.cores}${p.threads}`, y0 + 140, 32, 500); line(`© ${p.year} AMD`, y0 + 190, 30, 500);
    }
    for (let i = 0; i < 144; i++) if ((i * 7919 + p.name.length * 31 + (i >> 3)) % 5 < 3) g.fillRect(w - 150 + (i % 12) * 7, h - 140 + Math.floor(i / 12) * 7, 7, 7);
  }, { metalness: 0.75, roughness: 0.38 });
}
export function cpuModel(p) {
  const [w, d, lw, ld, kind, pcb] = CPU_SHAPE[p.socket], g = new THREE.Group(), y0 = 0.13;
  box(w, 0.13, d, mat(pcb, 0.05, 0.55), 0, 0, 0, g);
  const tr = kind === 'tr';
  if (tr) { for (const s of [-1, 1]) box(0.28, 0.24, d + 0.7, mat('#e0762a', 0, 0.5), s * (w / 2 + 0.14), 0, 0, g); box(w + 0.56, 0.24, 0.35, mat('#e0762a', 0, 0.5), 0, 0, d / 2 + 0.17, g); }
  // the foot that Intel's lids stand on: wide ears for the socket's frame to press on
  const foot = { ears: [lw + 0.36, ld * 0.62], wide: [lw + 0.42, ld * 0.5], wings: [lw + 0.5, ld * 0.66], tall: [lw + 0.36, ld * 0.42], tall2: [lw + 0.4, ld * 0.36] }[kind];
  if (foot) { box(foot[0], 0.1, foot[1], NICKEL(), 0, y0, 0, g); box(lw, 0.1, ld, NICKEL(), 0, y0, 0, g); }
  if (kind === 'wings') for (const s of [-1, 1]) box(0.9, 0.1, 0.4, NICKEL(), s * lw * 0.28, y0, -ld / 2 - 0.1, g);
  const h = foot ? 0.22 : tr ? 0.34 : 0.3, lid = plate(lidOutline(kind, lw, ld), h - 0.05, NICKEL(), 0.03);
  lid.rotation.x = -Math.PI / 2; lid.position.y = y0 + 0.02; g.add(lid);
  const text = decal(lw * 0.84, ld * 0.84, lidText(p), 0, y0 + h + 0.012, 0, g); if (kind === 'octopus') text.scale.set(0.86, 0.86, 1);
  if (kind === 'octopus') { const caps = []; for (let s = 0; s < 4; s++) for (let i = 0; i < 6; i++) { const a = -0.42 + i * 0.17, b = -lw / 2 + 0.12; const [x, z] = [[a, b], [-b, a], [a, -b], [b, a]][s]; caps.push([x, y0 + 0.05, z, 0.1, 0.1, 0.1]); } many(boxGeo, mat('#b79a63', 0.4, 0.4), caps, g); }
  if (p.socket === 'AM4') { const pins = []; for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) if (Math.hypot(i - 9.5, j - 9.5) > 4) pins.push([(i - 9.5) * 0.18, -0.1, (j - 9.5) * 0.18, 0.05, 0.2, 0.05]); many(boxGeo, GOLD(), pins, g); }   // the last desktop socket with the pins on the CPU
  const tri = plate([[0, 0], [0.24, 0], [0, 0.24]], 0.01, GOLD()); tri.rotation.x = -Math.PI / 2; tri.position.set(-w / 2 + 0.06, y0 + 0.005, d / 2 - 0.06); g.add(tri);
  g.userData.top = y0 + h; return g;
}

/* ================================================================ memory: standing up, along z, the middle at 0,0 */
const RAM_H = { 1: 3.0, 2: 3.0, 3: 3.0, 4: 3.12, 5: 3.12 }, NOTCH = { 1: 0.73, 2: 0.55, 3: 0.72, 4: 0.83, 5: 0.58 };
export function stickModel(p) {
  const g = new THREE.Group(), L = 13.3, H = RAM_H[p.ddr], half = L / 2, cut = L * (NOTCH[p.ddr] - 0.5) * 0.7, bow = p.ddr >= 4;
  // the edge with the contacts: straight up to DDR3, slightly lower in the middle from DDR4 on
  const low = bow ? [[-half, 0.12], [-half + 1.2, 0.12], [-half + 2, 0], [cut - 0.09, 0], [cut - 0.09, 0.42], [cut + 0.09, 0.42], [cut + 0.09, 0], [half - 2, 0], [half - 1.2, 0.12], [half, 0.12]]
    : [[-half, 0], [cut - 0.09, 0], [cut - 0.09, 0.42], [cut + 0.09, 0.42], [cut + 0.09, 0], [half, 0]];
  const sides = p.ddr <= 2 ? [[half, 1.0], [half - 0.16, 1.1], [half, 1.2], [half, 1.7], [half - 0.16, 1.8], [half, 1.9]] : [[half, 1.35], [half - 0.18, 1.5], [half, 1.65]];
  const right = [...sides, [half, H]], left = [...right].reverse().map(([x, y]) => [-x, y]);
  const pcb = plate([...low, ...right, ...left], 0.12, mat('#1f7a3d', 0.05, 0.5)); pcb.rotation.y = -Math.PI / 2; pcb.position.x = 0.06; g.add(pcb);
  const chips = [], pins = [], n = p.chips, wide = p.ddr <= 3 ? [1.05, p.ddr <= 1 ? 2.0 : 1.15] : p.ddr === 4 ? [0.75, 1.2] : [0.95, 1.1], mid = p.ddr === 5 ? 1.3 : p.ddr === 4 ? 0.7 : 0;
  for (const s of [-1, 1]) {
    if (s > 0 && n < 8) continue;
    for (let i = 0; i < n; i++) { const k = i < n / 2 ? -1 : 1, j = i < n / 2 ? n / 2 - 1 - i : i - n / 2, step = (half - 0.45 - mid / 2) / (n / 2); chips.push([s * -0.1, H * 0.6, k * (mid / 2 + step * (j + 0.5)), 0.1, wide[1], Math.min(wide[0], step * 0.86)]); }
  }
  many(boxGeo, mat('#17181b', 0.1, 0.45), chips, g);
  for (const s of [-1, 1]) for (let i = 0; i < 66; i++) { const z = -half + 0.25 + i * (L - 0.5) / 65; if (Math.abs(z - cut) > 0.16) pins.push([s * 0.063, 0.24, z, 0.01, 0.3, 0.1]); }
  many(boxGeo, GOLD(), pins, g);
  if (p.ddr === 5) { box(0.1, 0.5, 0.5, mat('#17181b', 0.1, 0.4), -0.1, H * 0.62, 0, g); box(0.12, 0.42, 0.42, mat('#3c3e44', 0.5, 0.4), -0.1, H * 0.35, 0.45, g); }   // DDR5 makes its own voltage: the PMIC and its coil
  if (/CUDIMM/.test(p.name)) box(0.1, 0.36, 0.36, mat('#d8dade', 0.6, 0.3), -0.1, H * 0.34, -0.5, g);   // and its own clock
  const tag = decal(3.4, 0.9, painted(360, 96, (c, w, h) => { c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1b1b'; c.font = `700 40px ${F}`; c.fillText(p.name.split(' ')[0], 14, 42); c.font = `500 26px ${F}`; c.fillText(p.name.split(' ').slice(1).join(' '), 14, 80); for (let i = 0; i < 40; i++) c.fillRect(240 + i * 2.6, 16, i % 3 ? 1 : 2, 60); }), -0.165, H * 0.6, 3.6, g);
  tag.rotation.set(0, -Math.PI / 2, 0); return g;
}

/* ================================================================ boards: x 0 (rear ports) to W, z 0 (top) to D, the top of the PCB at y 0 */
const PCB = (p) => (p.year < 2009 ? (p.cls === 'Z' ? '#1d3f8f' : p.brand === 'Intel' && p.cls === 'B' ? '#2f7d4f' : '#7a5a24') : p.year < 2013 ? (p.cls === 'Z' || p.cls === 'E' ? '#1a1b20' : '#1f4f9a') : p.year < 2016 && p.cls === 'H' ? '#5a4326' : '#15161a');
const ACCENT = { 775: '#d9a441', 1366: '#3f7be0', 1156: '#3f7be0', 1155: '#3f8fe0', 1150: '#c7a23c', 1151: '#c8353d', '1151v2': '#8f96a3', 1200: '#a9aeb8', 1700: '#d8dbe0', 1851: '#e9ebee', 2011: '#3f7be0', '2011-3': '#c8353d', 2066: '#a9aeb8', AM4: '#d8662f', AM5: '#dfe2e6', TR4: '#d8662f', sTRX4: '#c9ccd2', sTR5: '#e2e4e8' };
export function boardLayout(p) {
  const small = p.cls === 'H', E = p.cls === 'E', W = E ? 27.6 : p.cls === 'Z' ? 24.4 : small ? 20.5 : 24.4, D = small ? 24.4 : 30.5, S = CPU_SHAPE[p.socket], tr = S[4] === 'tr';
  const cx = E ? 13.6 : 10.2, cz = tr ? 9.4 : 8.6, dimms = [], n = p.dimms, z = E ? (tr ? 9.2 : 8.6) : 8.6;
  if (E) { for (let i = 0; i < n / 2; i++) { dimms.push([cx - (tr ? 5.6 : 5.0) - i * 0.95, z]); } for (let i = 0; i < n / 2; i++) dimms.push([cx + (tr ? 5.6 : 5.0) + i * 0.95, z]); dimms.sort((a, b) => a[0] - b[0]); } else for (let i = 0; i < n; i++) dimms.push([cx + 5.4 + i * 0.95, z]);
  const slots = []; for (let i = 0; i < p.x16; i++) slots.push([5.1, (small ? 17.4 : 17.2) + i * (E ? 4.05 : p.cls === 'Z' ? 4.06 : 6.1)]);
  // which pair a kit takes first: with four slots, the 2nd and 4th from the CPU
  const order = n === 2 ? [[0, 1]] : n === 4 ? [[1, 3], [0, 2]] : n === 6 ? [[0, 3], [1, 4], [2, 5]] : [[0, 7], [2, 5], [1, 6], [3, 4]];
  // M.2: the first between the CPU and the graphics card, the others between the slots. x: the connector's end
  const m2 = (E ? [19.25, 23.3] : [small ? 15 : 14.9, 19.25, 23.31]).slice(0, p.m2).map((z) => [5.2, z]);
  return { W, D, cpu: [cx, cz], dimms, slots, order, m2, pack: 0.35 };
}
export function boardModel(p, o = {}) {
  const g = new THREE.Group(), L = boardLayout(p), { W, D } = L, [cx, cz] = L.cpu, S = CPU_SHAPE[p.socket], col = PCB(p), acc = mat(ACCENT[p.socket], 0.5, 0.42), modern = p.year >= 2017, big = p.cls === 'Z' || p.cls === 'E';
  const light = new THREE.Color(col).lerp(new THREE.Color('#fff'), p.year < 2016 ? 0.09 : 0.05).getStyle(), ink = p.year < 2009 ? 'rgba(255,255,255,.75)' : 'rgba(215,220,230,.6)';
  // the printed face twice over: once in colour, once as height, so that light catches the traces
  const K = o.small ? 0.8 : 1.6, face = (raised) => (c, w0, h0) => {
    c.scale(K, K); const w = w0 / K, h = h0 / K, u = w / W, trace = raised ? '#a8a8a8' : light, silk = raised ? '#c4c4c4' : ink; c.fillStyle = raised ? '#808080' : col; c.fillRect(0, 0, w, h);
    let seed = p.year * 7 + p.name.length; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    if (!raised) for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * h, q = u * (4 + r() * 8), f = c.createRadialGradient(x, y, 0, x, y, q); f.addColorStop(0, i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.2)'); f.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = f; c.fillRect(0, 0, w, h); }   // copper poured under the paint
    c.strokeStyle = trace; c.lineWidth = 1.7; c.lineJoin = 'round';
    for (let i = 0; i < 62; i++) {   // traces run in bundles and turn by 45 degrees
      const n = 2 + Math.floor(r() * 6), pts = [[r() * w, r() * h]]; let a = Math.floor(r() * 8); for (let k = 0; k < 4; k++) { const l = 24 + r() * 110, [x, y] = pts[k]; pts.push([x + Math.cos(a * Math.PI / 4) * l, y + Math.sin(a * Math.PI / 4) * l]); a += r() < 0.5 ? 1 : -1; }
      const b = (a + 2) * Math.PI / 4; for (let k = 0; k < n; k++) { const ox = Math.cos(b) * k * 5, oy = Math.sin(b) * k * 5; c.beginPath(); pts.forEach(([x, y], j) => (j ? c.lineTo(x + ox, y + oy) : c.moveTo(x + ox, y + oy))); c.stroke(); const [ex, ey] = pts[4]; c.beginPath(); c.arc(ex + ox, ey + oy, 2.6, 0, 7); c.fillStyle = trace; c.fill(); }
    }
    for (const [dx] of L.dimms.slice(0, 2)) for (let i = 0; i < 26; i++) { c.beginPath(); c.moveTo((cx + 2) * u, (cz - 2.4 + i * 0.19) * u); c.lineTo((cx + 2.9) * u, (cz - 3.6 + i * 0.29) * u); c.lineTo((dx - 0.9) * u, (cz - 5 + i * 0.4) * u); c.stroke(); }
    for (let i = 0; i < 420; i++) { const x = r() * w, y = r() * h; c.fillStyle = raised ? '#9a9a9a' : '#8d7a4e'; c.beginPath(); c.arc(x, y, 1.9, 0, 7); c.fill(); c.fillStyle = raised ? '#404040' : '#08090a'; c.beginPath(); c.arc(x, y, 0.9, 0, 7); c.fill(); }
    c.strokeStyle = silk; c.lineWidth = 1.4; c.strokeRect((cx - S[0] / 2 - 1.1) * u, (cz - S[1] / 2 - 1.1) * u, (S[0] + 2.2) * u, (S[1] + 2.2) * u); for (const [x, z] of L.dimms) c.strokeRect((x - 0.42) * u, (z - 7.45) * u, 0.84 * u, 14.9 * u); for (const [x, z] of L.slots) c.strokeRect((x - 0.12) * u, (z - 0.5) * u, 9.6 * u, 1.0 * u);
    c.fillStyle = silk; c.font = `500 ${Math.round(u * 0.26)}px ${F}`; for (let i = 0; i < 46; i++) c.fillText('RCLQUD'[i % 6] + (100 + Math.floor(r() * 890)), r() * w, r() * h);
    c.font = `800 ${Math.round(u * 1.05)}px ${F}`; c.fillText(p.name, u * 1.4, h - u * 1.7); c.font = `600 ${Math.round(u * 0.42)}px ${F}`; c.fillText(`${SOCKET_NAME(p.socket)}  DDR${p.ddr}  PCIe ${p.pcie}.0`, u * 1.45, h - u * 0.95);
    if (big && modern && !raised) { c.save(); c.globalAlpha = 0.5; c.strokeStyle = ACCENT[p.socket]; c.lineWidth = u * 0.16; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(w - u * (3 + i * 0.6), h); c.lineTo(w, h - u * (3 + i * 0.6)); c.stroke(); } c.restore(); }
    for (const [x, y] of [[0.65, 0.65], [W - 0.7, 0.65], [0.65, D - 0.7], [W - 0.7, D - 0.7], [0.65, 15.9], [W - 0.7, 15.9]]) { c.fillStyle = raised ? '#a0a0a0' : '#c9ccd1'; c.beginPath(); c.arc(x * u, y * u, u * 0.36, 0, 7); c.fill(); c.fillStyle = raised ? '#000' : '#08090b'; c.beginPath(); c.arc(x * u, y * u, u * 0.19, 0, 7); c.fill(); }
  }, tw = 1024 * K, th = Math.round(1024 * D / W * K), top = painted(tw, th, face(false), { roughness: 0.42, metalness: 0.2 }), hi = painted(tw, th, face(true)); hi.map.colorSpace = THREE.NoColorSpace; top.bumpMap = hi.map; top.bumpScale = 1.6;
  const edge = mat(p.year < 2013 ? '#5d6b3c' : '#24262a', 0.1, 0.6), slab = new THREE.Mesh(boxGeo, [edge, edge, top, edge, edge, edge]); slab.scale.set(W, 0.16, D); slab.position.set(W / 2, -0.08, D / 2); slab.receiveShadow = slab.castShadow = true; slab.userData.flat = 1; g.add(slab);

  // the socket: a plastic frame, the load plate round the CPU and its lever
  const [sw, sd] = S, lga = /^\d/.test(p.socket) || p.socket === 'AM5' || S[4] === 'tr';
  box(sw + 0.9, 0.2, sd + 0.9, mat(p.socket === 'AM4' ? '#1c1d20' : '#26282d', 0, 0.6), cx, 0, cz, g);
  box(sw - 0.4, 0.03, sd - 0.4, mat('#8a7442', 0.9, 0.4), cx, 0.19, cz, g);
  if (lga) { const m = STEEL(), t = 0.42; for (const s of [-1, 1]) { box(t, 0.12, sd + 1.3, m, cx + s * (sw / 2 + 0.42), 0.3, cz, g); box(sw + 1.2, 0.12, t, m, cx, 0.3, cz + s * (sd / 2 + 0.42), g); } }
  cyl(0.07, sd + 1.6, STEEL(), cx + sw / 2 + 0.85, 0.34, cz + 0.2, g, 'z');
  if (p.socket === 'AM4' || p.socket === 'AM5') for (const s of [-1, 1]) box(6, 0.75, 0.7, mat('#1a1b1e', 0, 0.6), cx, 0, cz + s * 4.1, g);   // the plastic feet AMD's coolers hook on to
  else if (S[4] !== 'tr') for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cyl(0.24, 0.03, STEEL(), cx + a * 3.75, 0, cz + b * 3.75, g);

  // power stages round the socket, and what cools them: nothing on an H board, blocks on a B, a finned L on a Z
  const n = { H: 3, B: 6, Z: 9, E: 10 }[p.cls], coils = [], fets = [], caps = [];
  for (let i = 0; i < n; i++) { const z = cz - 5 + i * (10 / n); if (p.cls !== 'E') { coils.push([cx - 4.9, 0.32, z, 0.72, 0.64, 0.72]); fets.push([cx - 5.9, 0.08, z, 0.6, 0.14, 0.6]); } }
  const row = p.cls === 'H' ? 0 : p.cls === 'B' ? 3 : p.cls === 'Z' ? 7 : 10; for (let i = 0; i < row; i++) { const x = cx - (row - 1) * 0.5 + i * 1.0; coils.push([x, 0.32, S[4] === 'tr' ? 4.1 : 3.5, 0.72, 0.64, 0.72]); }
  if (coils.length) many(boxGeo, mat(modern ? '#4a4d55' : '#8b8f97', 0.3, 0.5), coils, g); if (fets.length) many(boxGeo, mat('#131417', 0.1, 0.4), fets, g);
  for (let i = 0; i < n; i++) if (p.cls !== 'E') caps.push([cx - 3.95, 0.4, cz - 4.7 + i * (9.4 / n), 0.3, 0.8, 0.3]);
  for (let i = 0; i < (big ? 12 : 6); i++) caps.push([2 + i * 1.5, 0.4, D - 2.6 - (i % 2) * 0.5, 0.3, 0.8, 0.3]);
  many(cylGeo, mat(p.year < 2009 ? '#3b5fae' : big ? '#d3d6db' : '#2f3238', 0.7, 0.35), caps, g);
  const sink = (w, d, h, x, z, fins, along) => {
    const m = modern ? mat(p.year >= 2021 ? '#2a2c32' : '#24262b', 0.75, 0.42) : p.year < 2013 ? mat(ACCENT[p.socket], 0.7, 0.4) : mat('#33363d', 0.75, 0.4), list = [];
    if (!fins) { box(w, h, d, m, x, 0.3, z, g); return; }
    box(w, h * 0.45, d, m, x, 0.3, z, g); const k = Math.floor((along === 'z' ? d : w) / 0.36);
    for (let i = 0; i < k; i++) { const t = -0.5 + (i + 0.5) / k; list.push(along === 'z' ? [x, 0.3 + h * 0.6, z + t * d, w, h * 0.8, 0.18] : [x + t * w, 0.3 + h * 0.6, z, 0.18, h * 0.8, d]); }
    many(boxGeo, m, list, g);
  };
  if (p.cls === 'B') { sink(1.7, 9.4, 1.6, cx - 6.0, cz, !modern, 'z'); if (p.year >= 2020) sink(5.4, 1.5, 1.4, cx - 0.4, 1.7, false, 'x'); }
  if (p.cls === 'Z') { sink(2.4, 10.4, 2.9, cx - 6.2, cz, true, 'z'); sink(9, 1.7, 2.3, cx - 0.4, 1.6, true, 'x'); const pipe = cyl(0.3, 3.4, COPPER(), cx - 5.6, 1.6, 2.3, g, 'x'); pipe.rotation.set(0, 0.7, Math.PI / 2); }
  if (p.cls === 'E') sink(12, 2.0, 2.8, cx, 1.7, true, 'x');
  if (big && modern) { box(4.6, 3.6, D * 0.52, mat('#1d1e23', 0.55, 0.45), 1.5, 0, D * 0.27, g); const strip = box(0.22, 0.06, D * 0.44, mat('#8fd0ff', 0, 0.3, { emissive: '#4aa8ff', emissiveIntensity: 1.1 }), 3.2, 3.6, D * 0.27, g); strip.userData.led = 1; decal(1.1, 6.4, (() => { const m = words(p.name, { size: 74, w: 640, h: 110, color: '#dfe3ea' }); m.map.center.set(0.5, 0.5); return m; })(), 1.4, 3.62, D * 0.25, g).rotation.set(-Math.PI / 2, 0, Math.PI / 2); g.children[g.children.length - 1].scale.set(5.6, 0.16, 1); }

  // rear ports
  const io = STEEL(); let z = 1.2; for (const [d, h, c] of [[1.6, 2.6, p.year < 2012 ? '#7a4fa0' : '#17181b'], [1.7, 1.6, '#2a4fb0'], [1.7, 1.6, '#17181b'], [1.7, 2.8, '#17181b'], [1.7, 1.6, '#3f7be0'], [1.6, 3.0, '#17181b']]) { if (!(big && modern)) box(1.9, h, d, io, 0.75, 0, z + d / 2, g); box(0.12, h * 0.75, d * 0.8, mat(c, 0, 0.5), -0.24, h * 0.12, z + d / 2, g); z += d + 0.25; }

  // memory slots
  const slotCol = p.year < 2009 ? ['#e8c23c', '#d8503c'] : p.year < 2014 ? ['#3f7be0', '#e6e8ec'] : modern ? ['#24262b', '#3a3d45'] : ['#1c1d20', '#c8353d'];
  L.dimms.forEach(([x, dz], i) => { const c = mat(slotCol[i % 2], big && modern ? 0.6 : 0, 0.45); box(0.62, 0.62, 14, mat('#141518', 0, 0.6), x, 0, dz, g); for (const s of [-1, 1]) { box(0.13, 0.66, 14, c, x + s * 0.27, 0, dz, g); box(0.62, 1.3, 0.35, mat(p.year < 2014 ? '#eceef0' : '#1c1d20', 0, 0.5), x, 0, dz + s * 7.1, g); } });

  // PCIe: steel-clad x16 slots on the good boards, x1 between them, M.2 with shields once there was M.2
  L.slots.forEach(([x, sz], i) => {
    const steel = big && p.year >= 2015; box(8.9, 1.1, 0.74, steel ? STEEL() : mat(p.year < 2013 ? (i ? '#e6e8ec' : '#3f7be0') : '#141518', 0, 0.55), x + 4.45, 0, sz, g); box(8.5, 0.04, 0.2, mat('#050506'), x + 4.45, 1.09, sz, g); box(0.5, 1.2, 0.8, mat('#1c1d20'), x + 9.1, 0, sz, g);
    if (L.m2.some(([, z]) => Math.abs(z - sz - 2.05) < 1)) return;
    if (p.year < 2016) box(2.5, 1.1, 0.74, mat(p.year < 2009 ? '#e6e8ec' : '#141518', 0, 0.55), x + 1.25, 0, sz + 2.03, g);
    else if (p.cls !== 'H') { const m = big ? mat('#2d3037', 0.75, 0.4) : mat('#1f7a4a', 0.1, 0.5); if (sz + 3.2 < D) { box(9.4, big ? 0.7 : 0.25, 2.0, m, x + 5.2, 0, sz + 2.05, g); if (big) for (let k = 0; k < 3; k++) box(9.4, 0.06, 0.06, acc, x + 5.2, 0.68, sz + 1.5 + k * 0.5, g); } }
  });

  for (const [x, z] of L.m2) { box(8.7, 0.07, 2.3, mat(big ? '#2d3037' : '#0d0e11', big ? 0.7 : 0.1, 0.5), x + 4.3, 0, z, g); box(0.75, 0.42, 2.2, mat('#141518', 0, 0.55), x + 0.1, 0, z, g); cyl(0.26, 0.24, STEEL(), x + 8.35, 0, z, g); }

  // chipset: a bare little block, or a wide plate with the accent across it
  const px = W - 5.2, pz = D - (p.cls === 'H' ? 3.2 : 8.2);
  if (big) { box(6.2, 0.9, 6.2, modern ? mat('#26282e', 0.75, 0.42) : mat(ACCENT[p.socket], 0.7, 0.4), px, 0, pz, g); const bar = box(6.2, 0.05, 0.5, acc, px, 0.88, pz, g); bar.rotation.y = 0.7; decal(4.6, 0.9, words(p.name, { size: 70, color: '#f2f4f7' }), px, 0.96, pz + 1.9, g); }
  else { box(3.4, p.cls === 'B' ? 1.1 : 0.7, 3.4, modern ? mat('#2f3238', 0.7, 0.45) : ALU(), px, 0, pz, g); if (!modern) { const f = []; for (let i = 0; i < 7; i++) f.push([px - 1.4 + i * 0.47, 1.1, pz, 0.14, 1.0, 3.2]); many(boxGeo, ALU(), f, g); } }

  // connectors down the right edge
  box(0.95, 1.3, 5.2, mat(p.year < 2012 ? '#e9ecef' : '#17181b', 0, 0.55), W - 0.7, 0, 8.6, g); box(1.9, 1.3, 0.95, mat('#17181b', 0, 0.55), big && modern ? 6.4 : 5.2, 0, 0.75, g); if (big) box(1.9, 1.3, 0.95, mat('#17181b', 0, 0.55), 8.6, 0, 0.75, g);
  for (let i = 0; i < (big ? 4 : 2); i++) box(1.4, 0.95, 1.5, mat(p.year < 2012 ? '#c8353d' : '#17181b', 0, 0.55), W - 0.7, 0, D - 11.5 + i * 1.65, g);
  cyl(1.0, 0.32, STEEL(), p.cls === 'H' ? 11.4 : 17.3, 0, p.cls === 'H' ? 21.6 : D - 2.2, g);   // the CMOS battery
  box(0.95, 0.12, 0.95, mat('#131417', 0.1, 0.4), 3, 0, D - 5, g);
  if (big && modern) { const code = box(1.5, 0.3, 0.9, mat('#1a0c0c', 0, 0.3), W - 1.4, 0, 2.6, g); code.userData.code = 1; }
  // the small stuff: chips, and rows of resistors and capacitors wherever the board is bare
  const taken = footprints(g), free = (x, z, w, d) => x - w > 0.5 && z - d > 0.5 && x + w < W - 0.5 && z + d < D - 1.2 && !taken.some(([x0, z0, x1, z1]) => x + w > x0 - 0.12 && x - w < x1 + 0.12 && z + d > z0 - 0.12 && z - d < z1 + 0.12) && !(z > D - 3.2 && x < 9);
  let sd2 = p.year * 13 + p.name.length * 7 + 5; const rnd = () => ((sd2 = (sd2 * 48271) % 2147483647) / 2147483647), chips = [], legs = [], tan = [], blk = [], ends = [];
  for (let i = 0; i < 90 && chips.length < (big ? 12 : 8); i++) { const x = rnd() * W, z = rnd() * D, a = 0.35 + rnd() * 0.45, b = 0.3 + rnd() * 0.35; if (!free(x, z, a + 0.12, b + 0.12)) continue; chips.push([x, 0.1, z, a * 2, 0.14, b * 2]); for (let k = 0; k < 7; k++) for (const s of [-1, 1]) legs.push([x - a * 0.82 + k * a * 0.273, 0.03, z + s * (b + 0.05), 0.05, 0.05, 0.14]); taken.push([x - a, z - b, x + a, z + b, 0.17]); }
  for (let i = 0; i < 420 && tan.length + blk.length < (big ? 260 : 170); i++) { const x = rnd() * W, z = rnd() * D, turn = rnd() < 0.5, m = 2 + Math.floor(rnd() * 5), list = rnd() < 0.55 ? tan : blk; for (let k = 0; k < m; k++) { const X = x + (turn ? 0 : k * 0.3), Z = z + (turn ? k * 0.3 : 0); if (!free(X, Z, 0.14, 0.14)) break; list.push([X, 0.055, Z, turn ? 0.17 : 0.12, 0.09, turn ? 0.12 : 0.17]); for (const s of [-1, 1]) ends.push([X + (turn ? s * 0.1 : 0), 0.05, Z + (turn ? 0 : s * 0.1), turn ? 0.05 : 0.125, 0.095, turn ? 0.125 : 0.05]); } }
  settle(g, W, D);
  for (const [m, list] of [[mat('#15161a', 0.1, 0.42), chips], [mat('#c4c7cc', 0.9, 0.35), legs], [mat('#a58358', 0.05, 0.5), tan], [mat('#101114', 0.1, 0.4), blk], [mat('#d3d6da', 0.9, 0.3), ends]]) if (list.length) many(boxGeo, m, list, g);
  g.userData.layout = L; return g;
}

/* ================================================================ graphics cards: the bracket at x 0, the length along +x, standing up on y 0 (in the slot),
   the PCB's back at z 0 and the fans facing +z */
const SILVER = () => mat('#b4b8bf', 0.85, 0.36), GUN = () => mat('#5b5f67', 0.85, 0.36), DARKGUN = () => mat('#33363d', 0.8, 0.38);
function cardBase(p, H, T, pcb = '#101114') {
  const g = new THREE.Group(), L = p.len;
  box(L - 0.8, H - 0.6, 0.16, mat(pcb, 0.1, 0.5), L / 2 + 0.2, 0.3, 0.1, g); box(8.5, 0.7, 0.16, mat('#101114', 0.1, 0.5), 5.4 + 4.3, -0.55, 0.1, g);
  const pins = []; for (let i = 0; i < 40; i++) if (i !== 5) pins.push([5.6 + i * 0.205, -0.3, 0.19, 0.12, 0.4, 0.02], [5.6 + i * 0.205, -0.3, 0.01, 0.12, 0.4, 0.02]); many(boxGeo, GOLD(), pins, g);
  const wide = Math.max(1, p.slots) * 2.03 - 0.2; box(0.12, H + 0.8, wide, STEEL(), 0, -0.2, wide / 2 - 0.3, g);
  if (p.kind === 'gpu') { const n = p.year < 2013 ? 2 : 4; for (let i = 0; i < n; i++) box(0.1, 1.7, 0.6, mat('#0c0d0f'), -0.06, 1 + i * 2.1, 0.7, g); } else { const s = []; for (let i = 0; i < Math.floor(H / 1.12); i++) s.push([-0.07, 0.9 + i * 1.05, wide / 2 - 0.3, 0.04, 0.5, wide * 0.7]); many(boxGeo, mat('#0c0d0f'), s, g); }
  return g;
}
const finBlock = (x, y, z, w, h, d, n, g, m = FIN(), slant = 0) => { const l = []; for (let i = 0; i < n; i++) l.push([x - w / 2 + (i + 0.5) * w / n, y + h / 2, z + d / 2, w / n * 0.35, h, d]); const im = many(boxGeo, m, l, g); im.rotation.z = slant; return im; };
const side = (t, g, L, H, T, o = {}) => { const { w = 9, h = 1.1, x = L / 2, color = '#76b900', glow = null } = o; const d = decal(w, h, words(t, { size: 62, w: Math.round(96 * w / h), color, glow }), x, H + 0.02, T / 2, g); d.rotation.x = -Math.PI / 2; return d; };   // along the top edge, read from above
const front = (t, g, x, y, z, w, h, o = {}) => decal(w, h, words(t, { size: 66, w: Math.round(96 * w / h), ...o }), x, y, z, g, 'z');
const X16 = (g, L, H, watts, year) => { if (year >= 2022 || (year >= 2020 && watts >= 400)) box(1.9, 0.8, 0.9, mat('#0c0d0f'), L * 0.62, H - 0.5, 1.4, g); else if (watts > 80) for (let i = 0; i < (watts > 200 ? 2 : 1); i++) box(watts > 150 ? 1.8 : 1.35, 0.8, 0.9, mat('#0c0d0f'), L - 3 - i * 2.2, H - 0.5, 1.4, g); };

function blowerCard(p) {   // one fan at the end pushing air out through the bracket: every reference card up to the GTX 10
  const L = p.len, H = 10.6, T = 3.5, g = cardBase(p, H, T, p.look === 'tesla' ? '#14361f' : '#101114'), fx = L - 6.2, fy = H / 2, R = 3.35;
  const l = p.look, metal = { titan: SILVER(), titanblack: DARKGUN(), pascal: SILVER(), pascalblack: DARKGUN(), pascalgold: mat('#cda24a', 1, 0.3) }[l];
  const bevel = l === 'fermi5' || l === 'tesla' ? 0.35 : 0.12, hole = { x: fx - 0.3, y: fy, r: R + 0.12 };
  const outline = l === 'kepler' ? [[0, 0], [L - 1.6, 0], [L - 0.4, 1.4], [L - 0.4, H - 1.4], [L - 1.6, H], [0, H]] : l === 'tesla' || l === 'fermi5' ? rrect(L - 0.4, H, 1.1) : rrect(L - 0.4, H, 0.25);
  const shell = (m, holes = [hole]) => { const o = plate(outline.map(([x, y]) => [clampTo(x, bevel, L - 0.4 - bevel), clampTo(y, bevel, H - bevel)]), T - 0.5, m, bevel, holes); o.position.set(0.3, 0, 0.35); g.add(o); return o; };
  if (metal) {
    const wx0 = 7.6, wx1 = L - 11.2, win = { pts: [[wx0, 1.5], [wx1, 1.5], [wx1 + (l === 'titan' || l === 'titanblack' ? 0 : 0.9), H / 2], [wx1, H - 1.5], [wx0, H - 1.5], [wx0 - 0.9, H / 2]] };
    shell(metal, [hole, win]); finBlock((wx0 + wx1) / 2 + 0.3, 1.4, 0.6, wx1 - wx0 + 1.6, H - 2.8, T - 1.4, 26, g, l === 'pascalgold' ? mat('#8a6a2c', 1, 0.35) : ALU());
    box(wx1 - wx0 + 1.8, H - 2.4, 0.06, mat('#0b0d10', 0.1, 0.08, { transparent: true, opacity: 0.42 }), (wx0 + wx1) / 2 + 0.3, 1.2, T - 0.35, g);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R + 0.32, 0.22, 8, 48), mat('#141518', 0.4, 0.4)); rim.position.set(fx, fy, T); g.add(rim);
    if (l.startsWith('titan')) { box(0.3, H - 0.4, 0.12, mat('#141518', 0.3, 0.5), wx0 - 1.0, 0.2, T - 0.08, g); box(0.3, H - 0.4, 0.12, mat('#141518', 0.3, 0.5), wx1 + 1.0, 0.2, T - 0.08, g); for (const [x, y] of [[1, 0.9], [1, H - 0.9], [6.2, 0.9], [6.2, H - 0.9]]) cyl(0.2, 0.12, STEEL(), x, y, T, g, 'z'); }
    else {   // the GTX 10's faceted armour: folded triangles
      const dark = l === 'pascalblack' ? mat('#24262b', 0.8, 0.34) : l === 'pascalgold' ? mat('#b58a35', 1, 0.28) : mat('#9ba0a8', 0.88, 0.3), lite = l === 'pascalblack' ? mat('#474a52', 0.85, 0.3) : l === 'pascalgold' ? mat('#e6c06a', 1, 0.26) : mat('#ced1d6', 0.88, 0.3);
      const tri = (pts, m, up) => { const v = pts.map(([x, y, k]) => new THREE.Vector3(x + 0.3, y, T + (k ? up : 0.02))), b = new THREE.BufferGeometry().setFromPoints(v); b.computeVertexNormals(); const o = new THREE.Mesh(b, m.clone()); o.material.side = THREE.DoubleSide; o.material.flatShading = true; o.castShadow = true; g.add(o); };
      tri([[0.2, 0.2], [6.4, 0.2], [2.4, 3.6, 1]], dark, 0.4); tri([[6.4, 0.2], [6.4, 4.2], [2.4, 3.6, 1]], lite, 0.4); tri([[0.2, 0.2], [2.4, 3.6, 1], [0.2, 5.4]], lite, 0.4); tri([[0.2, H - 0.2], [2.6, 7.4, 1], [6.4, H - 0.2]], lite, 0.4); tri([[6.4, H - 0.2], [2.6, 7.4, 1], [6.4, 6.4]], dark, 0.4); tri([[0.2, H - 0.2], [0.2, 5.4], [2.6, 7.4, 1]], dark, 0.4);
      const e = L - 0.8; tri([[wx1 + 1.2, 0.2], [e - 6, 0.2], [wx1 + 2, 1.7, 1]], dark, 0.35); tri([[wx1 + 1.2, H - 0.2], [wx1 + 2, H - 1.7, 1], [e - 6, H - 0.2]], lite, 0.35); tri([[e - 3, 0.2], [e, 0.2], [e, 3.4, 1]], lite, 0.3); tri([[e - 3, H - 0.2], [e, H - 3.4, 1], [e, H - 0.2]], dark, 0.3);
    }
    front(p.name.replace('GTX TITAN', 'TITAN'), g, 3.6, H / 2, T + (l.startsWith('titan') ? 0.03 : 0.14), 5.4, 1.25, { color: l === 'titanblack' || l === 'pascalblack' ? '#d9dce1' : '#1a1b1f', weight: 800 });
    side('GEFORCE GTX', g, L, H, T, { x: 9, color: '#7fd21a', glow: '#4f9a00' });
  } else {
    shell(l === 'tesla' ? mat('#17181b', 0.15, 0.32) : mat('#1a1b1f', 0.2, 0.5));
    if (l === 'fermi') {   // the GTX 480: a bare metal grill plate, and heat pipes sticking out over the top
      box(9.4, 7.2, 0.3, mat('#8f939b', 0.95, 0.3), 9.6, 1.7, T - 0.1, g); const f = []; for (let i = 0; i < 12; i++) f.push([5.6 + i * 0.73, 5.3, T + 0.23, 0.28, 6.6, 0.1]); many(boxGeo, mat('#5f636b', 0.95, 0.35), f, g);
      for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.3, 10, 18, Math.PI), NICKEL()); t.position.set(6.6 + i * 2.3, H - 0.1, 1.9); g.add(t); }
    }
    if (l === 'tesla') { box(11, 0.5, 0.1, mat('#76b900', 0.2, 0.4), 8, H - 2.2, T - 0.08, g); }
    if (l === 'kepler') { box(1, H - 1, 0.1, mat('#26282e', 0.4, 0.4), 14.4, 0.5, T - 0.1, g); }
    front(l === 'tesla' ? 'GEFORCE' : p.name, g, l === 'fermi' ? 2.6 : 7.8, l === 'fermi' ? 0.95 : 5.2, T + 0.03, l === 'fermi' ? 4.4 : 9, l === 'fermi' ? 0.9 : 1.6, { color: l === 'kepler' ? '#d9dce1' : '#7fd21a', weight: 800 });
    side('GEFORCE GTX', g, L, H, T, { x: 9, color: '#7fd21a', glow: l === 'kepler' ? '#4f9a00' : null });
  }
  const f = fan(R, { blades: 26, color: '#131417', hub: 0.55, curve: 0.1 }); f.position.set(fx, fy, T - 0.9); g.add(f); box(0.1, 0.1, 0.1, BLACK(), fx, fy, 0.4, g); const back = cyl(R, 0.1, mat('#08090a'), fx, fy, 0.9, g, 'z'); back.receiveShadow = false;
  X16(g, L, H, p.watts, p.year); return g;
}
const clampTo = (x, a, b) => Math.min(b, Math.max(a, x));

function gtx690(p) {   // two GPUs, one fan in the middle, a window over each fin stack
  const L = p.len, H = 11, T = 3.6, g = cardBase(p, H, T), R = 3.2, c = L / 2;
  const w = (a, b) => ({ pts: [[a, 1.7], [b, 1.7], [b, H - 1.7], [a, H - 1.7]] }); const o = plate(rrect(L - 0.4, H, 0.3), T - 0.5, SILVER(), 0.08, [{ x: c - 0.3, y: H / 2, r: R + 0.1 }, w(3.4, 8.8), w(L - 9.4, L - 4)]); o.position.set(0.3, 0, 0.4); g.add(o);
  for (const x of [6.4, L - 6.4]) { finBlock(x, 1.6, 0.6, 5.4, H - 3.2, T - 1.3, 14, g, ALU()); box(5.6, H - 3.2, 0.05, mat('#0b0d10', 0.1, 0.08, { transparent: true, opacity: 0.4 }), x, 1.6, T - 0.3, g); }
  box(7.6, H - 0.2, 0.1, mat('#1a1b1f', 0.4, 0.4), c, 0.1, T - 0.11, g).visible = false; const f = fan(R, { blades: 9, color: '#131417' }); f.position.set(c, H / 2, T - 0.8); g.add(f); cyl(R, 0.1, mat('#08090a'), c, H / 2, 1.0, g, 'z');
  front('GTX 690', g, 5.6, 0.85, T + 0.03, 4, 0.9, { color: '#1a1b1f', weight: 800 }); side('GEFORCE GTX', g, L, H, T, { x: c, glow: '#4f9a00' }); X16(g, L, H, 300, 2012); return g;
}

function turingCard(p) {   // the RTX 20: a flat silver slab with two fans and a dark band between them (mirror-bright on the SUPERs)
  const L = p.len, H = 11, T = 3.5, g = cardBase(p, H, T), gold = p.look === 'turinggold', m = gold ? mat('#cfa24a', 1, 0.28) : mat('#c0c3c9', 0.85, 0.34), R = Math.min(4.15, L / 6.1), a = L * 0.245, b = L * 0.755;
  const o = plate(rrect(L - 0.4, H, 0.5), T - 0.4, m, 0.1, [{ x: a, y: H / 2, r: R + 0.18 }, { x: b, y: H / 2, r: R + 0.18 }]); o.position.set(0.2, 0, 0.3); g.add(o);
  const bw = b - a - R * 2 + 1.5, S = p.look === 'turingS'; box(bw, H - 0.1, 0.1, S ? mat('#e4e7eb', 1, 0.06) : gold ? mat('#8c6a2a', 1, 0.2) : mat('#15161a', 0.35, 0.35), (a + b) / 2 + 0.2, 0.05, T + 0.02, g);
  const t = front(p.name, g, (a + b) / 2 + 0.2, H / 2, T + 0.16, 8, 1.2, { color: S ? '#2a2c31' : '#d9dce1', weight: 700 }); t.rotation.z = Math.PI / 2;
  finBlock(L / 2, 0.8, 0.5, L - 2, H - 1.6, T - 1.6, 60, g, mat('#25272c', 0.8, 0.45));
  for (const x of [a, b]) { const f = fan(R, { blades: 13, color: '#1a1b1f', hub: 0.34, hubMat: S || gold ? SILVER() : mat('#24262b', 0.6, 0.35) }); f.position.set(x + 0.2, H / 2, T - 0.7); g.add(f); const ring = new THREE.Mesh(new THREE.TorusGeometry(R + 0.2, 0.1, 6, 44), mat('#15161a', 0.5, 0.35)); ring.position.set(x + 0.2, H / 2, T + 0.08); g.add(ring); }
  side(gold ? 'TITAN' : 'GEFORCE RTX', g, L, H, T, { color: gold ? '#f0d28a' : '#7fd21a', glow: gold ? '#a77a1c' : '#4f9a00' }); X16(g, L, H, p.watts, p.year); return g;
}

function ampereCard(p) {   // the flow-through card: one fan in front by the bracket, one behind at the far end, an X-shaped frame over black fins
  const ada = p.look.startsWith('ada'), small = p.look.startsWith('ada70'), dark = p.look.endsWith('black'), L = p.len, H = L > 30 ? 13.4 : 11, T = p.slots * 1.95 - 0.2, g = cardBase(p, H, T);
  const m = dark ? mat('#1d1e22', 0.7, 0.36) : p.look === 'ampere' ? mat('#7d8087', 0.85, 0.34) : mat('#6f7076', 0.85, 0.34), R = Math.min(H / 2 - 0.75, ada ? 5.6 : 5.2), a = R + 1.2, b = L - R - 1.1, h = H / 2, k = 0.9;
  // the frame: a rim, and two arms that cross between the fans
  const rim = plate(rrect(L - 0.4, H, 0.7), T - 0.24, m, 0.1, [{ pts: rrect(L - 0.4 - k * 1.1, H - k * 1.1, 0.5).map(([x, y]) => [x + k * 0.55, y + k * 0.55]) }]); rim.position.set(0.2, 0, 0.12); g.add(rim);
  const c = (a + b) / 2, arm = (s) => { const w = 1.0, dx = (b - a) / 2 - R * 0.42, o = plate([[-dx - w, -h + 0.3], [-dx + w, -h + 0.3], [dx + w, h - 0.3], [dx - w, h - 0.3]].map(([x, y]) => [x * s, y]).sort(() => 0), 0.5, m, 0.06); o.position.set(c, h, T - 0.45); g.add(o); };
  arm(1); arm(-1);
  finBlock(L / 2, 0.6, 0.35, L - 1.6, H - 1.2, T - 1.1, 74, g, mat('#17181b', 0.75, 0.42));
  const F1 = { blades: ada ? 7 : 9, color: '#131417', hub: 0.36, ring: ada, hubMat: mat('#1f2126', 0.5, 0.35) }, f1 = fan(R, F1); f1.position.set(a, h, T - 0.55); g.add(f1);
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(R + 0.12, 0.16, 8, 52), mat('#101114', 0.5, 0.4)); r1.position.set(a, h, T - 0.12); g.add(r1);
  const f2 = fan(R, F1); f2.position.set(b, h, 0.1); f2.rotation.y = Math.PI; g.add(f2); const r2 = r1.clone(); r2.position.set(b, h, 0.02); g.add(r2);
  front(p.name, g, c, h, T + 0.14, 5, 0.9, { color: '#e3e6ea' }).rotation.z = 0; const bk = decal(8.4, 1.4, words(p.name, { size: 66, w: 576, color: '#d9dce1' }), L * 0.33, h, -0.02, g, 'back'); bk.position.z = -0.03;
  const back = plate(rrect(L * 0.56, H - 1.2, 0.4), 0.1, m); back.position.set(0.6, 0.6, -0.02); g.add(back); side('GEFORCE RTX', g, L, H, T, { x: L * 0.42, w: 8, color: '#eef1f4', glow: '#aab2bc' }); X16(g, L, H, 400, p.year); return g;
}
function ampere70(p) {   // the 3070's own shape: both fans in front, inside one long black oval
  const L = p.len, H = 11, T = 3.6, g = cardBase(p, H, T), m = mat('#8b8e95', 0.85, 0.34), R = 4.35, a = R + 1.0, b = L - R - 1.0, h = H / 2, oval = rrect(L - 1.2, H - 1.2, (H - 1.2) / 2 - 0.02, 14).map(([x, y]) => [x + 0.4, y + 0.6]);
  const rim = plate(rrect(L - 0.4, H, 1.1), T - 0.4, m, 0.12, [{ pts: oval }]); rim.position.set(0.2, 0, 0.2); g.add(rim); const face = plate(oval, 0.2, mat('#17181b', 0.4, 0.42), 0, [{ x: a - 0.2, y: h, r: R }, { x: b - 0.2, y: h, r: R }]); face.position.set(0.2, 0, T - 0.45); g.add(face);
  finBlock(L / 2, 0.7, 0.4, L - 2.4, H - 1.4, T - 1.6, 58, g, mat('#1c1d21', 0.75, 0.42)); for (const x of [a, b]) { const f = fan(R - 0.08, { blades: 9, color: '#121316', hub: 0.36, hubMat: mat('#24262b', 0.5, 0.35) }); f.position.set(x, h, T - 0.65); g.add(f); }
  front(p.name, g, L / 2, 1.0, T - 0.2, 3.6, 0.7, { color: '#cfd3d9' }); side('GEFORCE RTX', g, L, H, T, { color: '#eef1f4', glow: '#aab2bc' }); X16(g, L, H, 220, 2022); return g;
}
function blackwell(p) {   // the RTX 50: two slots thin, both fans blow straight through, the board a small square behind the X in the middle
  const L = p.len, sm = p.look === 'blackwell70', H = sm ? 11.2 : 13.7, T = 3.8, g = cardBase({ ...p, len: L }, H, T), m = mat(sm ? '#3d4047' : '#2f3137', 0.85, 0.33), edge = mat('#6d717a', 0.9, 0.28), R = sm ? 4.7 : 5.75, a = R + 0.95, b = L - R - 0.95, h = H / 2, c = L / 2;
  const rim = plate(rrect(L - 0.4, H, 1.0), T - 0.3, m, 0.12, [{ pts: rrect(L - 1.4, H - 1.0, 0.8).map(([x, y]) => [x + 0.5, y + 0.5]) }]); rim.position.set(0.2, 0, 0.15); g.add(rim);
  // fins that dip toward the middle, both sides of it
  const l = []; const n = sm ? 60 : 78; for (let i = 0; i < n; i++) { const x = 1 + (i + 0.5) * (L - 2) / n, t = Math.abs(x - c) / (L / 2), d = (T - 1.3) * (0.62 + 0.38 * t); l.push([x, h, 0.3 + d / 2, 0.11, H - 1.2, d]); } many(boxGeo, mat('#1a1b1f', 0.8, 0.4), l, g);
  for (const s of [-1, 1]) { const w = 0.85, dx = (b - a) / 2 - R * 0.52, o = plate(s > 0 ? [[-dx - w, -h + 0.3], [-dx + w, -h + 0.3], [dx + w, h - 0.3], [dx - w, h - 0.3]] : [[dx - w, -h + 0.3], [dx + w, -h + 0.3], [-dx + w, h - 0.3], [-dx - w, h - 0.3]], 0.35, m, 0.08); o.position.set(c, h, T - 0.4); g.add(o); const e = plate(s > 0 ? [[-dx - 0.1, -h + 0.3], [-dx + 0.1, -h + 0.3], [dx + 0.1, h - 0.3], [dx - 0.1, h - 0.3]] : [[dx - 0.1, -h + 0.3], [dx + 0.1, -h + 0.3], [-dx + 0.1, h - 0.3], [-dx - 0.1, h - 0.3]], 0.03, edge); e.position.set(c, h, T + 0.05); g.add(e); }
  for (const x of [a, b]) { const f = fan(R, { blades: 7, color: '#111215', hub: 0.3, ring: true, hubMat: mat('#26282e', 0.6, 0.3) }); f.position.set(x, h, T - 0.7); g.add(f); const r = new THREE.Mesh(new THREE.TorusGeometry(R + 0.14, 0.13, 8, 52), edge); r.position.set(x, h, T - 0.1); g.add(r); }
  front(p.name.replace('RTX ', ''), g, c, h, T + 0.12, sm ? 2.6 : 3.2, 0.9, { color: '#eef1f4', weight: 800 }); side('GEFORCE RTX', g, L, H, T, { x: L * 0.45, w: 8, color: '#eef1f4', glow: '#aab2bc' });
  const bk = plate(rrect(L * 0.3, H - 1.2, 0.3), 0.1, m); bk.position.set(c - L * 0.15, 0.6, -0.04); g.add(bk); X16(g, L, H, 450, 2025); return g;
}
function plainCard(p) {   // no Founders Edition was made: a sober card with no maker's name
  const n = p.look === 'plain3' ? 3 : p.look === 'plain1' || p.look === 'mini' ? 1 : 2, L = p.len, H = p.look === 'mini' ? 10 : 11.2, T = n === 3 ? 5.2 : 3.6, g = cardBase(p, H, T, p.look === 'mini' ? '#14361f' : '#101114'), R = Math.min(H / 2 - 0.9, L / n / 2 - 0.45), holes = [];
  for (let i = 0; i < n; i++) holes.push({ x: L * (i + 0.5) / n - 0.1, y: H / 2, r: R + 0.12 });
  if (p.look !== 'mini') { const o = plate([[0.2, 0.9], [1.1, 0], [L - 1.6, 0], [L - 0.4, 1.4], [L - 0.4, H - 0.9], [L - 1.4, H], [1.6, H], [0.2, H - 1.4]], T - 1.0, mat('#202227', 0.35, 0.45), 0.14, holes); o.position.set(0.1, 0, 0.8); g.add(o); box(L * 0.5, 0.14, 0.08, mat('#8a8f99', 0.7, 0.35), L / 2, H - 0.7, T - 0.08, g); box(L * 0.5, 0.14, 0.08, mat('#8a8f99', 0.7, 0.35), L / 2, 0.6, T - 0.08, g); } else finBlock(L / 2, 1.2, 0.4, L - 3, H - 2.6, T - 1.2, 24, g, ALU());
  finBlock(L / 2, 0.7, 0.35, L - 1.4, H - 1.4, T - 1.8, Math.round(L * 2.4), g, ALU()); for (const h of holes) { const f = fan(R, { blades: 11, color: '#26282e' }); f.position.set(h.x + 0.1, H / 2, T - 0.6); g.add(f); }
  side(p.name, g, L, H, T, { color: '#d9dce1' }); X16(g, L, H, p.watts, p.year); return g;
}
function serverCard(p) {   // no fans at all: the server's own wind goes in at one end and out through the bracket
  const [shape, tone] = p.look.split(':'), low = shape === 'low', L = p.len, H = low ? 5.6 : shape === 'short' ? 10 : 10.8, T = low || shape === 'slim' ? 1.7 : 3.6, g = cardBase({ ...p, slots: T > 2 ? 2 : 1 }, H, T, p.brand === 'NVIDIA' ? '#14361f' : '#101114');
  const M = { black: mat('#1c1d21', 0.5, 0.42), pascal: mat('#2a2c31', 0.6, 0.38), volta: mat('#c8a14b', 1, 0.33), gold: mat('#b99a5e', 1, 0.34), hopper: mat('#23211d', 0.7, 0.36), red: mat('#2a2b30', 0.5, 0.42), silver: mat('#b9bdc4', 0.9, 0.34), blue: mat('#2b3546', 0.6, 0.38) }[tone], trim = { black: '#76b900', pascal: '#76b900', volta: '#2a2618', gold: '#3a3120', hopper: '#c9a75d', red: '#d8342f', silver: '#30333a', blue: '#4aa8ff' }[tone];
  finBlock(L / 2, 0.4, 0.35, L - 1.4, H - 0.8, T - 0.7, 8, g, ALU()).visible = false;
  const o = plate(rrect(L - 0.9, H, low ? 0.2 : 0.3), T - 0.4, M, 0.07); o.position.set(0.5, 0, 0.3); g.add(o);
  if (low) { const l = []; for (let i = 0; i < 26; i++) l.push([L / 2 + 0.2, 0.5 + i * (H - 1) / 26 + 0.05, T, L - 2.4, 0.09, 0.34]); many(boxGeo, M, l, g); }
  // the open ends: a honeycomb of slits with fins behind
  const e = []; for (let i = 0; i < Math.round(H / 0.5); i++) e.push([L - 0.36, 0.35 + i * 0.5, T / 2 + 0.05, 0.06, 0.3, T - 0.8]); many(boxGeo, mat('#07080a'), e, g);
  if (!low) {
    if (tone === 'volta' || tone === 'gold') { const r = []; for (let i = 0; i < 5; i++) r.push([L * 0.62 + i * 1.5, H / 2, T + 0.0, 0.16, H - 1.4, 0.12]); many(boxGeo, mat(trim, 0.6, 0.4), r, g); }
    if (tone === 'pascal') { const v = plate([[0, 0], [5.4, 0], [8.2, H - 0.6], [2.8, H - 0.6]], 0.08, mat('#8e929a', 0.9, 0.3)); v.position.set(L * 0.5, 0.3, T + 0.0); g.add(v); box(L - 2, 0.16, 0.06, mat(trim, 0.2, 0.4), L / 2, 0.7, T, g); }
    if (tone === 'hopper') { box(L - 1.6, 0.12, 0.06, mat(trim, 1, 0.3), L / 2 + 0.1, 0.7, T, g); box(L - 1.6, 0.12, 0.06, mat(trim, 1, 0.3), L / 2 + 0.1, H - 0.8, T, g); }
    if (tone === 'red' || tone === 'blue') { const v = plate([[0, 0], [2.2, 0], [5.4, H - 0.4], [3.2, H - 0.4]], 0.08, mat(trim, 0.3, 0.4)); v.position.set(L * 0.66, 0.2, T); g.add(v); }
    if (tone === 'silver') box(L * 0.3, H - 0.3, 0.06, mat('#30333a', 0.7, 0.35), L * 0.78, 0.15, T, g);
  }
  front(p.name.replace(/^Data Center GPU /, ''), g, L * 0.32, H / 2, T + (low ? 0.36 : 0.05), low ? 5 : 8.4, low ? 0.9 : 1.4, { color: tone === 'volta' || tone === 'gold' || tone === 'silver' ? '#23201a' : '#e4e7eb', weight: 800 });
  const maker = front(p.brand === 'Intel' ? 'intel' : p.brand, g, L * 0.32, H / 2 - (low ? 1.2 : 1.5), T + (low ? 0.36 : 0.05), low ? 2.4 : 3.4, low ? 0.45 : 0.6, { color: trim, weight: 700 }); maker.renderOrder = 1;
  if (p.name === 'A100 PCIe' || p.name === 'H200 NVL' || p.name === 'H100 PCIe') for (let i = 0; i < 3; i++) box(2.4, 0.3, 1.0, GOLD(), L * 0.3 + i * 4, H - 0.05, 1.2, g);   // where the NVLink bridges plug in
  X16(g, L, H, p.watts, p.year < 2021 ? 2019 : p.watts > 300 ? 2023 : 2019); return g;
}

/* ---------- modules: a package on its own board, the silicon showing (dies in the middle, HBM round them); the heatsink goes on once it is fitted */
export function moduleModel(p, { sink = false } = {}) {
  const oam = p.form === 'oam', w = oam ? 10.2 : p.form === 'sxm2' ? 7.8 : 7.8, d = oam ? 16.5 : p.form === 'sxm2' ? 14 : p.form === 'sxm6' ? 16 : 14.5, g = new THREE.Group(), tone = p.brand === 'NVIDIA' ? (p.year < 2020 ? '#14361f' : '#0f1012') : p.brand === 'AMD' ? '#121316' : '#13233f';
  box(w, 0.24, d, mat(tone, 0.1, 0.5), 0, 0.5, 0, g); box(w * 0.86, 0.5, 1.2, mat('#0c0d0f'), 0, 0, -d * 0.36, g); box(w * 0.86, 0.5, 1.2, mat('#0c0d0f'), 0, 0, d * 0.36, g);
  const y = 0.74, pw = p.dies > 1 && !oam ? 6.6 : 5.6, pd = oam ? 7.4 : p.dies > 1 ? 7.2 : 5.6; box(pw, 0.14, pd, mat(p.brand === 'AMD' ? '#1f5a48' : '#1f6b3b', 0.05, 0.5), 0, y, 0, g);
  const frame = STEEL(); for (const s of [-1, 1]) { box(0.36, 0.3, pd + 0.36, frame, s * (pw / 2 + 0.1), y, 0, g); box(pw + 0.5, 0.3, 0.36, frame, 0, y, s * (pd / 2 + 0.1), g); }
  const t = y + 0.14, dies = [], hbm = [];
  if (p.dies === 1) { const a = p.form === 'sxm2' ? 2.7 : 2.85; dies.push([0, t + 0.06, 0, a, 0.12, a * 1.02]); const n = p.hbm / 2; for (const s of [-1, 1]) for (let i = 0; i < n; i++) hbm.push([s * (a / 2 + 0.6), t + 0.06, (i - (n - 1) / 2) * (n > 2 ? 1.1 : 1.35), 0.8, 0.12, n > 2 ? 1.0 : 1.18]); }
  else if (p.dies === 2) { for (const s of [-1, 1]) dies.push([0, t + 0.06, s * 1.36, 2.6, 0.12, 2.64]); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) hbm.push([s * 1.92, t + 0.06, (i - 1.5) * 1.34, 0.86, 0.12, 1.16]); }
  else { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) dies.push([s * 0.62, t + 0.06, (i - 1.5) * 1.32, 1.14, 0.12, 1.2]); const n = p.hbm / 2; for (const s of [-1, 1]) for (let i = 0; i < n; i++) hbm.push([s * 1.85, t + 0.06, (i - (n - 1) / 2) * (5.4 / n), 0.84, 0.12, 5.4 / n - 0.14]); }
  many(boxGeo, DIE(), dies, g); many(boxGeo, HBM(), hbm, g);
  const l = []; for (const s of [-1, 1]) for (let i = 0; i < 12; i++) l.push([(-0.5 + (i % 6 + 0.5) / 6) * (w - 1), 0.98, s * (d / 2 - 0.7 - Math.floor(i / 6) * 1.1), 0.75, 0.5, 0.75]); many(boxGeo, mat('#4a4d55', 0.3, 0.5), l, g);
  if (sink) { const m = p.brand === 'NVIDIA' && p.year >= 2020 ? mat('#c4a766', 1, 0.33) : ALU(), h = 8.4, f = []; box(w - 0.2, 0.7, d - 0.2, m, 0, 1.3, 0, g); for (let i = 0; i < 22; i++) f.push([(-0.5 + (i + 0.5) / 22) * (w - 0.3), 2 + h / 2, 0, 0.09, h, d - 0.4]); many(boxGeo, m, f, g); box(w - 0.1, 0.16, d - 0.2, m, 0, 2 + h, 0, g); decal(w - 1, 2, words(p.name.replace('Instinct ', ''), { size: 58, w: 400, h: 96, color: '#1c1d21', weight: 800 }), 0, 2.18 + h, 0, g); }
  else decal(w - 1.6, 1.1, words(p.name, { size: 56, w: 560, h: 96, color: '#d9dce1' }), 0, 0.76, d / 2 - 3.1, g);
  return g;
}
export const CARRIER_SIZE = { W: 27, D: 44, at: [[7, 11.5], [20, 11.5], [7, 31], [20, 31]] };
export function carrierModel(p) {
  const { W, D, at } = CARRIER_SIZE, g = new THREE.Group(), col = p.brand === 'NVIDIA' && p.year < 2020 ? '#14361f' : '#0f1114';
  const top = painted(700, Math.round(700 * D / W), (c, w, h) => { const u = w / W; c.fillStyle = col; c.fillRect(0, 0, w, h); c.strokeStyle = p.brand === 'NVIDIA' ? '#76b900' : '#e0762a'; c.globalAlpha = 0.55; c.lineWidth = 2;
    for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) for (let i = -7; i <= 7; i++) { c.beginPath(); c.moveTo((at[a][0] + i * 0.14) * u, (at[a][1] + i * 0.14) * u); c.lineTo((at[b][0] + i * 0.14) * u, (at[b][1] + i * 0.14) * u); c.stroke(); }   // every module wired to every other
    c.globalAlpha = 1; c.fillStyle = 'rgba(230,234,240,.8)'; c.font = `800 ${u * 0.95}px ${F}`; c.fillText(p.name, u * 1.2, h - u * 0.9); });
  const o = new THREE.Mesh(boxGeo, [mat(col), mat(col), top, mat(col), mat(col), mat(col)]); o.scale.set(W, 0.3, D); o.position.set(W / 2, -0.15, D / 2); o.castShadow = o.receiveShadow = true; o.userData.flat = 1; g.add(o);
  for (const [x, z] of at) for (const s of [-1, 1]) box(6.6, 0.45, 1.2, mat('#0c0d0f'), x, 0, z + s * 5.4, g);
  if (p.form !== 'sxm2') for (let i = 0; i < 4; i++) box(3.4, 1.6, 3.4, ALU(), 4.6 + i * 6, 0, 21.3, g); for (let i = 0; i < 4; i++) box(3, 1.6, 1.2, mat('#17181b'), 4 + i * 6.3, 0, 1.2, g); settle(g, W, D);
  return g;
}

/* ================================================================ coolers: the base on the CPU's lid, the middle at 0,0 */
export function coolerModel(p) {
  const g = new THREE.Group(), l = p.look, blk = mat('#1b1c20', 0.2, 0.5);
  const tower = (w, h, d, z) => { const f = [], n = Math.round((h - 3) / 0.32); for (let i = 0; i < n; i++) f.push([0, 3.2 + i * 0.32, z, w, 0.05, d]); many(boxGeo, ALU(), f, g); box(w, 0.2, d, NICKEL(), 0, h + 0.1, z, g); };
  const pipes = (n, h, z, w) => { for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = s * (1.1 + i * w); cyl(0.3, h - 0.6, NICKEL(), x, 0.7, z, g); cyl(0.3, 0.16, NICKEL(), x, h + 0.25, z, g); } };
  const casefan = (s, x, y, z, ry = 0, rx = 0, color = '#26282e') => { const c = new THREE.Group(), o = plate(rrect(s, s, 0.6).map(([a, b]) => [a - s / 2, b - s / 2]), 2.4, blk, 0, [{ x: 0, y: 0, r: s / 2 - 0.3 }]); o.position.z = -1.2; c.add(o); const f = fan(s / 2 - 0.4, { blades: 9, color, hub: 0.32 }); f.position.z = 0.5; c.add(f); const sp = spokes(4, s / 2, 0.3, blk); sp.position.z = -1; c.add(sp); c.position.set(x, y, z); c.rotation.set(rx, ry, 0); g.add(c); return c; };
  if (l === 'stock' || l === 'wraith') {
    const r = l === 'stock' ? 4.4 : 5.0, h = l === 'stock' ? 3 : 4.2, n = 44, list = new THREE.InstancedMesh(boxGeo, ALU(), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    cyl(1.7, h, COPPER(), 0, 0, 0, g); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; list.setMatrixAt(i, M.compose(new THREE.Vector3(Math.cos(a) * (r + 1.4) / 2, h / 2, Math.sin(a) * (r + 1.4) / 2), q.setFromAxisAngle(up, -a), new THREE.Vector3(r - 1.6, h, 0.09))); } list.castShadow = true; g.add(list);
    const f = fan(r - 0.2, { blades: 7, color: l === 'stock' ? '#1b1c20' : '#24262b' }); f.rotation.x = -Math.PI / 2; f.position.y = h + 0.5; g.add(f); const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.22, 8, 44), l === 'wraith' ? mat('#c93a2e', 0.1, 0.4, { emissive: '#8a1a10', emissiveIntensity: 0.6 }) : blk); ring.rotation.x = Math.PI / 2; ring.position.y = h + 0.8; g.add(ring);
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; const o = box(r + 1.2, 0.3, 0.6, blk, 0, h * 0.7, 0, g); o.position.set(Math.cos(a) * (r + 0.6) / 2, h * 0.85, Math.sin(a) * (r + 0.6) / 2); o.rotation.y = -a; o.visible = l === 'stock'; }
    return g;
  }
  if (l.startsWith('tower') || l === 'dual') {
    const s = l === 'tower' ? 12 : 14, h = l === 'tower' ? 15 : 16.4; box(4, 0.7, 4, NICKEL(), 0, 0, 0, g);
    // the fins stand across the board so that the wind goes from front to back
    const G = new THREE.Group(); if (l === 'dual') { tower(s - 0.4, h, 4.6, -4.4); tower(s - 0.4, h, 4.6, 4.4); pipes(3, h, -4.4, 1.5); pipes(3, h, 4.4, 1.5); casefan(s, 0, 3.4 + s / 2, 0.2, Math.PI, 0, '#7a5340'); casefan(12, 0, 3.4 + 6, 8.1, Math.PI, 0, '#7a5340'); } else { tower(s, h, 5, 0); pipes(l === 'tower' ? 2 : 3, h, 0, 1.6); casefan(s, 0, 3 + s / 2, 3.9, Math.PI); }
    const inner = new THREE.Group(); while (g.children.length) inner.add(g.children[0]); inner.rotation.y = Math.PI / 2; g.add(inner, G); return g;
  }
  // water: the pump on the CPU, the radiator standing behind the board
  const n = l === 'loop' ? 3 : +l.slice(3) === 4 ? 3 : +l.slice(3), fs = l === 'aio4' ? 14 : 12, W = n * fs + 3, loop = l === 'loop';
  if (loop) { box(6.6, 1.2, 6.6, mat('#dfe9f2', 0.1, 0.05, { transparent: true, opacity: 0.55 }), 0, 0, 0, g); box(4, 0.5, 4, COPPER(), 0, 0.1, 0, g); box(7, 0.2, 2, NICKEL(), 0, 1.2, 0, g); }
  else { cyl(3.4, 3.6, mat('#1b1c20', 0.4, 0.4), 0, 0, 0, g); const cap = cyl(3.0, 0.1, mat('#101216', 0, 0.12, { emissive: '#2f6fd0', emissiveIntensity: 0.8 }), 0, 3.6, 0, g); cap.userData.led = 1; }
  const rz = -13.5; box(W, fs, 2.7, mat('#17181b', 0.4, 0.5), 0, 1, rz, g); const f = []; for (let i = 0; i < W * 2; i++) f.push([(-0.5 + (i + 0.5) / (W * 2)) * (W - 2), 1 + fs / 2, rz + 1.36, 0.08, fs - 1.6, 0.06]); many(boxGeo, FIN(), f, g);
  for (let i = 0; i < n; i++) casefan(fs - 0.1, (i - (n - 1) / 2) * fs, 1 + fs / 2, rz + 2.7, 0);
  const tube = (x0, x1) => { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(x0, loop ? 1.4 : 2.4, loop ? 0 : -2.6), new THREE.Vector3(x0 * 1.4, loop ? 9 : 7, -5), new THREE.Vector3(x1, fs + 5, rz + 5), new THREE.Vector3(x1, fs + 3.4, rz + 0.4), new THREE.Vector3(x1, fs + 0.6, rz)]); const o = new THREE.Mesh(new THREE.TubeGeometry(c, 40, loop ? 0.55 : 0.52, 10), loop ? mat('#3aa7d8', 0, 0.08, { transparent: true, opacity: 0.72, emissive: '#1a6f9c', emissiveIntensity: 0.5 }) : mat('#1a1b1f', 0, 0.75)); o.castShadow = true; g.add(o); };
  tube(-1.5, -W / 2 + 2); tube(1.5, -W / 2 + 5); if (loop) { cyl(3, 12, mat('#dfe9f2', 0.1, 0.05, { transparent: true, opacity: 0.35 }), W / 2 + 4, 1, rz + 1, g); cyl(2.8, 9, mat('#3aa7d8', 0, 0.1, { transparent: true, opacity: 0.7 }), W / 2 + 4, 1.1, rz + 1, g); }
  return g;
}

/* ================================================================ power supply: the middle of its floor at 0,0 */
export function psuModel(p) {
  const srv = p.srv, L = srv ? 32 : p.watts > 1200 ? 18 : p.watts > 800 ? 16 : 14, W = srv ? (p.watts > 5000 ? 30 : 12) : 15, H = srv ? 8.4 : 8.6, g = new THREE.Group(), tone = { '400W': '#9da1a8' }[p.name.split(' ')[0]] || (srv ? '#a4a8af' : '#1a1b1f');
  box(W, H, L, mat(tone, srv || p.watts === 400 ? 0.9 : 0.35, 0.45), 0, 0, 0, g);
  const badge = { Bronze: '#b9774a', Gold: '#d8ab4a', Platinum: '#cfd6de', Titanium: '#8f9bb0' }[p.name.split(' ')[1]] || '#7b8088';
  decal(W * 0.8, H * 0.6, painted(512, 200, (c, w, h) => { c.fillStyle = tone === '#1a1b1f' ? '#1a1b1f' : '#c3c6cb'; c.fillRect(0, 0, w, h); c.fillStyle = badge; c.fillRect(0, h - 26, w, 26); c.fillStyle = tone === '#1a1b1f' ? '#eef1f4' : '#1a1b1f'; c.font = `800 110px ${F}`; c.fillText(p.watts >= 3000 ? p.watts / 1000 + 'kW' : p.watts + 'W', 20, 118); }), 0, H / 2, L / 2 + 0.02, g, 'z');
  if (srv) { const n = p.watts > 5000 ? 5 : 2; for (let i = 0; i < n; i++) { const f = fan(W / n / 2 - 0.3, { blades: 7, color: '#26282e' }); f.position.set((-0.5 + (i + 0.5) / n) * W, H / 2, -L / 2 - 0.1); f.rotation.y = Math.PI; g.add(f); box(0.3, H - 1, 0.6, STEEL(), (-0.5 + (i + 0.5) / n) * W + 1, 0.5, L / 2 + 0.3, g); } }
  else { cyl(6.1, 0.06, mat('#0a0b0d'), 0, H, 0, g); const f = fan(5.8, { blades: 9, color: '#24262b' }); f.rotation.x = -Math.PI / 2; f.position.y = H + 0.12; g.add(f); for (let i = 1; i < 6; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(i * 1.15, 0.06, 5, 40), STEEL()); t.rotation.x = Math.PI / 2; t.position.y = H + 0.55; g.add(t); } }
  return g;
}

/* ================================================================ drives */
const LABEL = { sea: ['#f1f3f2', '#1d7f4d'], blue: ['#e9eef4', '#1f63b5'], green: ['#eef3ea', '#4f9a35'], black: ['#17181b', '#c9ccd1'], red: ['#f4eeee', '#c33232'], wolf: ['#f3f1ee', '#b3312d'], helium: ['#eceef1', '#5b6472'], exos: ['#f2f4f5', '#0f8a72'], dual: ['#1a1d22', '#35c2a1'], grey: ['#5d626b', '#e9ebee'], alu: ['#c6cad0', '#2f5f93'] };
const sticker = (p, w, h, [bg, ink], small) => painted(w, h, (c) => {   // name, size, and a bar code nobody reads
  c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = ink; const cap = p.name.match(/\S+$/)[0], name = p.name.replace(/ \S+$/, '');
  if (small) { c.font = `800 ${h * 0.36}px ${F}`; c.fillText(name, h * 0.16, h * 0.44, w * 0.66); c.font = `600 ${h * 0.24}px ${F}`; c.fillText(cap, h * 0.16, h * 0.82); for (let i = 0; i < 26; i++) if ((i * 7) % 5) c.fillRect(w * 0.74 + i * w * 0.009, h * 0.2, w * 0.005, h * 0.6); return; }
  c.fillRect(0, 0, w, h * 0.09); c.font = `800 ${w * 0.115}px ${F}`; c.fillText(name, w * 0.06, h * 0.25, w * 0.88); c.font = `800 ${w * 0.2}px ${F}`; c.fillText(cap, w * 0.06, h * 0.47, w * 0.88);
  c.font = `600 ${w * 0.055}px ${F}`; if (p.rpm) c.fillText(`${p.rpm} RPM   SATA`, w * 0.06, h * 0.57); for (let i = 0; i < 60; i++) if ((i * 7) % 5) c.fillRect(w * 0.06 + i * w * 0.0115, h * 0.66, w * (i % 3 ? 0.004 : 0.008), h * 0.12); for (let i = 0; i < 4; i++) c.fillRect(w * 0.06, h * (0.83 + i * 0.035), w * (0.8 - i * 0.13), h * 0.01);
}, { roughness: 0.45, metalness: 0.1 });
const plug = (g, z, y) => { box(4.1, 0.55, 0.7, mat('#101114', 0, 0.6), -1.2, y, z, g); box(3.6, 0.1, 0.5, GOLD(), -1.2, y + 0.22, z - 0.12, g); };
/** M.2: the connector at x = 0, lying along x. SATA: the middle at 0,0, the plug at the back */
export function ssdModel(p) {
  const g = new THREE.Group();
  if (p.form === 'sata') {
    const c = { black: '#1b1c20', grey: '#4a4e56', alu: '#b4b8be' }[p.look]; box(7, 0.7, 10, mat(c, 0.75, 0.42), 0, 0, 0, g); box(6.7, 0.04, 9.7, mat(c, 0.6, 0.5), 0, 0.69, 0, g);
    const l = decal(6, 8.6, sticker(p, 420, 602, LABEL[p.look]), 0, 0.745, 0.2, g); l.receiveShadow = true; plug(g, -4.8, 0.08); for (const x of [-3.2, 3.2]) for (const z of [-4.6, 4.6]) cyl(0.17, 0.02, STEEL(), x, 0.72, z, g); return g;
  }
  const pcb = { green: '#1f6b3b', blue: '#1c4f9c', optane: '#1b4f9a' }[p.look] || '#15171b', chip = mat('#101114', 0.15, 0.4);
  box(8, 0.09, 2.2, mat(pcb, 0.1, 0.5), 4.3, 0, 0, g); many(boxGeo, GOLD(), Array.from({ length: 30 }, (_, i) => [0.42, 0.095, -0.95 + i * 0.0655, 0.32, 0.012, 0.04]).filter((_, i) => i < 23 || i > 26), g);
  const chips = p.look === 'optane' ? [1.6, 3.2, 5.2, 7.1] : [1.7, 3.0, 4.9, 6.9]; chips.forEach((x, i) => box(i < 2 ? (i ? 0.8 : 1.2) : 1.6, 0.13, i === 1 ? 1.2 : 1.5, i ? chip : mat('#8f949c', 0.8, 0.3), x, 0.09, 0, g));
  if (p.look === 'sink') { const m = mat(p.year > 2024 ? '#1d1f24' : '#33363d', 0.85, 0.36); box(7.5, 0.42, 2.25, m, 4.55, 0.2, 0, g); many(boxGeo, m, Array.from({ length: 20 }, (_, i) => [1.15 + i * 0.36, 0.85, 0, 0.13, 0.5, 2.25]), g); decal(4.6, 0.5, words(p.name, { size: 58, w: 620, h: 68, color: '#e8ebef' }), 4.6, 0.42, 1.128, g, 'z'); return g; }
  const skin = { gold: ['#c9a45a', '#1b1c20'], black: ['#17181b', '#e6e9ed'], green: ['#e9f0ea', '#1f6b3b'], blue: ['#1f63b5', '#eef3fa'], optane: ['#dfe6ef', '#1b4f9a'] }[p.look]; box(6.5, 0.03, 1.9, mat(skin[0], 0.2, 0.5), 4.95, 0.23, 0, g); decal(6.4, 1.85, sticker(p, 720, 208, skin, true), 4.95, 0.268, 0, g); return g;
}
export function hddModel(p) {
  const g = new THREE.Group(), W = 10.2, D = 14.7, H = 2.55, dark = p.look === 'black' || p.look === 'dual', body = mat(dark ? '#2a2c31' : '#a9adb3', 0.85, 0.45), lid = mat(dark ? '#3a3d44' : '#c4c8cd', 0.95, 0.3);
  if (p.look === 'sink') {   // a small fast drive riding in a big finned tray
    const m = mat('#3b3e45', 0.85, 0.4); box(W, 0.9, D, m, 0, 0, 0, g); for (const s of [-1, 1]) many(boxGeo, m, Array.from({ length: 26 }, (_, i) => [s * 4.45, 1.6, -6.9 + i * 0.55, 1.3, 1.6, 0.2]), g); box(7, 1.5, 10, mat('#1a1b1f', 0.8, 0.4), 0, 0.9, 0.6, g); decal(6.4, 9.2, sticker(p, 420, 604, ['#17181b', '#d8dbe0']), 0, 2.42, 0.6, g); plug(g, -7.1, 0.3); return g;
  }
  const shell = (d, m, y, holes = []) => { const o = plate(rrect(W, D, 0.5).map(([x, z]) => [x - W / 2, z - D / 2]), d, m, 0.05, holes); o.rotation.x = -Math.PI / 2; o.position.y = y; g.add(o); };
  shell(H - 0.35, body, 0.05); const cz = -2.1;   // the platters sit towards the front, the arm turns behind them
  if (p.look === 'window') {
    shell(0.24, mat('#17181b', 0.8, 0.4), H - 0.25, [{ x: 0, y: cz, r: 4.35 }]); const rot = new THREE.Group(), shine = painted(256, 256, (c, w) => { const f = c.createConicGradient(0.4, w / 2, w / 2); for (let i = 0; i <= 12; i++) f.addColorStop(i / 12, i % 3 ? (i % 2 ? '#8b9098' : '#b9bec5') : '#f4f6f8'); c.fillStyle = f; c.fillRect(0, 0, w, w); }, { metalness: 0.9, roughness: 0.18 });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(4.3, 48), shine); rot.add(disc); cyl(1.15, 0.1, STEEL(), 0, 0, 0.03, rot, 'z'); rot.userData.spin = 1; const hold = new THREE.Group(); hold.rotation.x = -Math.PI / 2; hold.position.set(0, H - 0.27, -cz); hold.add(rot); g.add(hold);
    const arm = box(4.4, 0.1, 0.42, ALU(), 1.9, H - 0.2, -0.4, g); arm.rotation.y = 0.75; const glass = new THREE.Mesh(new THREE.CircleGeometry(4.4, 48), mat('#cfe3ee', 0.1, 0.05, { transparent: true, opacity: 0.16 })); glass.rotation.x = -Math.PI / 2; glass.position.set(0, H + 0.06, -cz); g.add(glass);
    decal(7.6, 2.2, words(p.name, { size: 74, w: 640, h: 180, color: '#e9ebee' }), 0, H + 0.06, -4.9, g);
  } else {
    shell(0.2, lid, H - 0.25); if (p.look !== 'helium' && p.look !== 'exos') { const ring = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.09, 6, 48), lid); ring.rotation.x = Math.PI / 2; ring.position.set(0, H + 0.01, -cz); g.add(ring); }
    decal(7.7, 10.6, sticker(p, 460, 634, LABEL[p.look]), 0, H + 0.1, 0.6, g); if (p.look === 'dual') for (const z of [-1, 1]) cyl(0.55, 0.08, STEEL(), 4.45, H - 0.02, z * 4, g);
  }
  for (const x of [-4.6, 4.6]) for (const z of [-6.8, 0, 6.8]) cyl(0.22, 0.05, STEEL(), x, H, z, g); plug(g, -7.2, 0.3); return g;
}

/* ================================================================ the open bench: the board lies on it, the power supply stands on the shelf below */
export function benchModel() {
  const g = new THREE.Group(), al = mat('#7f848d', 0.9, 0.4), W = 36, D = 38, H = 12;
  for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) { box(1.6, H + 0.8, 1.6, al, x, -H - 1.4, z, g); cyl(1.1, 0.6, mat('#17181b', 0, 0.8), x, -H - 2, z, g); }
  for (const y of [-H - 0.6, -1.6]) { for (const z of [-D / 2, D / 2]) box(W, 1.2, 1.2, al, 0, y, z, g); for (const x of [-W / 2, W / 2]) box(1.2, 1.2, D, al, x, y, 0, g); }
  box(W - 1.2, 0.4, D - 1.2, mat('#101216', 0.1, 0.25, { transparent: true, opacity: 0.86 }), 0, -1.2, 0, g); box(W - 1.2, 0.4, D - 1.2, mat('#16181d', 0.1, 0.5), 0, -H, 0, g);
  return g;
}

export function modelOf(p, o) {
  switch (p.kind) {
    case 'cpu': return cpuModel(p); case 'ram': return stickModel(p); case 'board': return boardModel(p, o); case 'cooler': return coolerModel(p); case 'psu': return psuModel(p); case 'carrier': return carrierModel(p); case 'ssd': return ssdModel(p); case 'hdd': return hddModel(p);
    case 'server': return p.module ? moduleModel(p, o) : serverCard(p);
    default: {
      const l = p.look; if (l === 'gtx690') return gtx690(p); if (l.startsWith('turing')) return turingCard(p); if (l === 'ampere70') return ampere70(p); if (l === 'ampere' || l.startsWith('ada')) return ampereCard(p); if (l.startsWith('blackwell')) return blackwell(p); if (/^(plain|mini)/.test(l)) return plainCard(p); return blowerCard(p);
    }
  }
}
