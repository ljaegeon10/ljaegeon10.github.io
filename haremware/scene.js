// The bench in 3D: parts drop into their places, cables follow, everything spins while the power is on.
// Also the little pictures of parts used all over the interface.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { modelOf, benchModel, boardLayout, box, fan, mat, CARRIER_SIZE } from './models.js';
import { P, slotsOf } from './rules.js';

const shared = new Set();   // the unit box and cylinder: never thrown away
{ const g = box(1, 1, 1, mat('#fff')); shared.add(g.geometry); }
// a warm lamp from the upper left that throws shadows, a cool one from behind for the edges, little light from nowhere
function lamps(scene, renderer, R, k = 1) {
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const sun = new THREE.DirectionalLight('#fff0da', 3.3 * k), rim = new THREE.DirectionalLight('#9fd4ff', 1.1 * k); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3; scene.add(sun, sun.target, rim, rim.target);
  const aim = (c, r) => { sun.position.copy(c).add(new THREE.Vector3(-0.62, 1.25, 0.75).multiplyScalar(r * 2)); sun.target.position.copy(c); rim.position.copy(c).add(new THREE.Vector3(0.9, 0.7, -1).multiplyScalar(r * 2)); rim.target.position.copy(c); Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: r * 0.4, far: r * 6 }); sun.shadow.camera.updateProjectionMatrix(); };
  aim(new THREE.Vector3(), R); return aim;
}
function drop(o) { o.traverse((c) => { if (c.isInstancedMesh) c.dispose(); if (c.geometry && !shared.has(c.geometry) && c.geometry.type !== 'CylinderGeometry') c.geometry.dispose(); for (const m of [].concat(c.material || [])) if (m.map) { m.map.dispose(); m.bumpMap?.dispose(); m.dispose(); } }); o.removeFromParent(); }
const lit = (scene, renderer, k = 0.7) => { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = k; pm.dispose(); };

/* ================================================================ pictures of parts */
// a phone can take a 3D picture away while another app is in front. When it comes back, the light from all round has to be made again
const back = (canvas, fn) => canvas.addEventListener('webglcontextrestored', fn);
let shot = null; const pics = new Map(), wait = []; let busy = false;
export function picture(p, cb, here) {   // cb gets the picture's address, now or in a moment
  if (pics.has(p.id)) { cb(pics.get(p.id)); return; }
  wait.push([p, cb, here]); if (!busy) { busy = true; setTimeout(step, 0); }
}
function step() {
  const t = performance.now(); while (wait.length && performance.now() - t < 14) { const [p, cb, here] = wait.pop(); if (here && !here.isConnected) continue; if (!pics.has(p.id)) pics.set(p.id, draw(p)); cb(pics.get(p.id)); }
  if (wait.length) setTimeout(step, 16); else busy = false;
}
const VIEW = { cpu: [-0.3, 1, 0.75], ram: [-1, 0.32, 0.25], board: [-0.18, 1, 0.62], gpu: [0.42, 0.42, 1], server: [0.42, 0.42, 1], cooler: [0.5, 0.5, 1], psu: [0.6, 0.6, 1], carrier: [0.2, 1, 0.5], ssd: [-0.3, 1, 0.8], hdd: [-0.45, 1, 0.8] };
function draw(p) {
  const W = 288, H = 216;
  /* a small picture needs no finer print */ if (shot?.r.getContext().isContextLost()) { shot.r.dispose(); shot = null; } if (!shot) { const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.toneMapping = THREE.ACESFilmicToneMapping; const s = new THREE.Scene(); lit(s, r, 0.6); shot = { r, s, aim: lamps(s, r, 20), cam: new THREE.PerspectiveCamera(24, W / H, 0.1, 800) }; }
  const { r, s, cam } = shot, g = modelOf(p, { small: true }); s.add(g); const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), v = new THREE.Vector3(...(p.module ? [0.4, 1, 0.8] : VIEW[p.kind])).normalize();
  // as close as the part's corners let the camera come
  cam.position.copy(c).add(v); cam.lookAt(c); cam.updateMatrixWorld(); const inv = cam.matrixWorldInverse.clone(), th = Math.tan(cam.fov * Math.PI / 360); let d = 0;
  for (let i = 0; i < 8; i++) { const q = new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(inv); d = Math.max(d, Math.abs(q.y) / th + q.z + 1, Math.abs(q.x) / (th * cam.aspect) + q.z + 1); }
  shot.aim(c, b.getSize(new THREE.Vector3()).length() / 2); cam.position.copy(c).addScaledVector(v, d * 1.06); r.render(s, cam); const url = r.domElement.toDataURL('image/webp', 0.86); drop(g); return url;
}

/* ================================================================ the bench */
const blown = (b) => b.gpu.some((it) => P(it).kind === 'server' && P(it).watts > 100);   // cards that need the desk fan
const rackOf = (b) => (b.carrier || blown(b) ? [-26.5, -3.2, 4] : [29.5, -3.2, 11.5]);   // the top bay of the drive rack: by the board's ports, unless something else stands there
export class Bench {
  constructor(canvas, { onPick = () => {} } = {}) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    const s = this.scene = new THREE.Scene(); lit(s, r, 0.4);
    const sun = new THREE.DirectionalLight('#fff0da', 3.5); sun.position.set(-22, 52, 26); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -44, right: 60, top: 48, bottom: -40, near: 5, far: 130 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3; const rim = new THREE.DirectionalLight('#8fd0ff', 1.2); rim.position.set(40, 30, -44); s.add(sun, rim, new THREE.HemisphereLight('#dff1f5', '#16282f', 0.32));
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: 0.32 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -14; floor.receiveShadow = true; s.add(floor);
    s.add(benchModel()); this.cam = new THREE.PerspectiveCamera(34, 1, 1, 600); this.cam.position.set(-16, 50, 58);
    const o = this.orbit = new OrbitControls(this.cam, canvas); Object.assign(o, { enableDamping: true, dampingFactor: 0.09, minDistance: 24, maxDistance: 170, maxPolarAngle: 1.5, enablePan: true }); o.target.set(0, 1, 0); o.addEventListener('change', () => { this.dirty = true; });
    this.parts = new Map(); this.moves = []; this.on = false; this.dirty = true; this.cables = new THREE.Group(); s.add(this.cables); this.speed = 0;
    let down = null; canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY, performance.now()]; }); canvas.addEventListener('pointerup', (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 7 && performance.now() - down[2] < 500) onPick(this.hit(e.clientX, e.clientY)); down = null; });
    back(canvas, () => { lit(s, r, 0.4); this.dirty = true; }); this.last = performance.now(); const loop = (t) => { this.tick(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }
  size(w, h, shiftX = 0, shiftY = 0) {
    const key = [w, h, shiftX, shiftY, devicePixelRatio].join(); if (key === this.sized) return; this.sized = key;   // shift: how much of the canvas panels cover, so that the bench sits in what is left
    this.r.setPixelRatio(Math.min(devicePixelRatio, 2)); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w < h ? 46 : 34; this.cam.setViewOffset(w, h, shiftX, shiftY, w, h); this.cam.updateProjectionMatrix(); this.dirty = true;
  }
  home(b = null) { const wide = !!b?.carrier, k = this.cam.aspect < 0.8 ? 1.7 : 1.14; this.orbit.target.set(wide ? 16 : 2, wide ? 0 : 1, wide ? 2 : 1); this.cam.position.set((wide ? 4 : -16) * k, (wide ? 72 : 50) * k, (wide ? 84 : 58) * k); this.dirty = true; }
  tick(t) {
    const dt = Math.min(0.05, (t - this.last) / 1000); this.last = t; this.orbit.update();
    if (this.moves.length) { this.moves = this.moves.filter((m) => { m.t += dt / m.time; const k = Math.min(1, Math.max(0, m.t)), e = 1 - (1 - k) ** 3; m.obj.visible = m.t >= 0; m.obj.position.lerpVectors(m.from, m.to, e); if (m.tilt) m.obj.rotation.x = m.tilt * (1 - e); if (k >= 1) { m.done?.(); return false; } return true; }); this.dirty = true; }
    this.speed += ((this.on ? 1 : 0) - this.speed) * Math.min(1, dt * 1.6);
    if (this.speed > 0.01) { for (const f of this.spinners || []) f.rotation.z -= dt * 17 * this.speed; this.dirty = true; }
    if (this.dirty) { this.dirty = false; this.r.render(this.scene, this.cam); }
  }
  hit(x, y) {
    const c = this.r.domElement.getBoundingClientRect(), v = new THREE.Vector2((x - c.left) / c.width * 2 - 1, -((y - c.top) / c.height * 2 - 1)), ray = new THREE.Raycaster(); ray.setFromCamera(v, this.cam);
    for (const h of ray.intersectObjects([...this.parts.values()].map((p) => p.obj), true)) { let o = h.object; while (o && !o.userData.key) o = o.parent; if (o) return o.userData.key; } return null;
  }
  /** where everything in a build belongs: key -> { part, at, up (how far it comes down from), opts } */
  places(b) {
    const out = new Map(), bd = P(b.board); if (b.psu) out.set('psu', { p: P(b.psu), at: [P(b.psu).watts > 5000 ? 0 : 7, -11.5, P(b.psu).srv ? 2 : 9.5], from: [0, 0, 32] });
    if (!bd) return out;
    const L = boardLayout(bd), ox = -L.W / 2 - 1, oz = -L.D / 2, at = (x, y, z) => [ox + x, y, oz + z]; out.set('board', { p: bd, at: at(0, 0, 0), from: [0, 26, 0] });
    if (b.cpu) { out.set('cpu', { p: P(b.cpu), at: at(L.cpu[0], 0.22, L.cpu[1]), from: [0, 18, 0] }); if (b.cooler) out.set('cooler', { p: P(b.cooler), at: at(L.cpu[0], 0.66, L.cpu[1]), from: [0, 24, 0] }); }
    b.ram.forEach((it, i) => L.order[i]?.forEach((s, k) => out.set(`ram${i}${k ? 'b' : ''}`, { p: P(it), at: at(L.dimms[s][0], 0.42, L.dimms[s][1]), from: [0, 15, 0], late: k * 0.35 })));
    const RACK = rackOf(b), S = slotsOf(b).at; b.gpu.forEach((it, i) => { const s = L.slots[S[i]]; if (s) out.set('gpu' + i, { p: P(it), at: at(s[0] - 5.4, 1.05, s[1] - 0.1), from: [0, 20, 0] }); });
    let m = 0, n = 0; b.disk.forEach((it, i) => { const p = P(it); if (p.form === 'm2') { const s = L.m2[m++]; if (s) out.set('disk' + i, { p, at: at(s[0], 0.24, s[1]), from: [0, 14, 0] }); } else out.set('disk' + i, { p, at: [RACK[0], RACK[1] - 3.4 * n++, RACK[2]], from: [0, 0, 30] }); });
    if (b.carrier) { const cx = 24, cz = -22; out.set('carrier', { p: P(b.carrier), at: [cx, 0, cz], from: [30, 10, 0] }); b.mods.forEach((it, i) => { const [x, z] = CARRIER_SIZE.at[i]; out.set('mod' + i, { p: P(it), at: [cx + x, 0.4, cz + z], from: [0, 24, 0], opts: { sink: true } }); }); }
    return out;
  }
  /** bring the bench to a build: new parts fly in (now: they are simply there) */
  show(b, now = false) {
    const want = this.places(b);
    for (const [k, have] of this.parts) { const w = want.get(k); if (!w || w.p.id !== have.id) { this.moves = this.moves.filter((m) => m.obj !== have.obj); drop(have.obj); this.parts.delete(k); } }
    for (const [k, w] of want) {
      const to = new THREE.Vector3(...w.at), have = this.parts.get(k); if (have) { const m = this.moves.find((x) => x.obj === have.obj); if (m && !now) m.to.copy(to); else { have.obj.position.copy(to); have.obj.rotation.x = 0; have.obj.visible = true; this.moves = this.moves.filter((x) => x !== m); } continue; }
      const obj = modelOf(w.p, w.opts); obj.userData.key = k; this.scene.add(obj); this.parts.set(k, { id: w.p.id, obj });
      if (now) obj.position.copy(to); else { obj.visible = false; this.moves.push({ obj, from: to.clone().add(new THREE.Vector3(...w.from)), to, t: -(w.late || 0), time: 0.62, tilt: w.p.kind === 'board' ? -0.3 : 0, done: () => this.landed?.(k) }); }
    }
    this.extras(b); this.spinners = []; this.scene.traverse((o) => { if (o.userData.spin) this.spinners.push(o); }); this.dirty = true;
  }
  extras(b) {   // cables, the carrier's own stand, and the desk fan that server cards need
    while (this.cables.children.length) drop(this.cables.children[0]); const bd = P(b.board), psu = P(b.psu), wire = (pts, r, c = '#121316') => { const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 36, r, 8), mat(c, 0, 0.8)); o.castShadow = true; this.cables.add(o); };
    if (bd && psu) {
      const L = boardLayout(bd), ox = -L.W / 2 - 1, oz = -L.D / 2, px = 7, pz = -1; wire([[px + 3, -6, pz], [21, -7, oz + 9], [21, 4, oz + 8.6], [ox + L.W - 0.7, 3.6, oz + 8.6], [ox + L.W - 0.7, 1, oz + 8.6]], 0.75);
      wire([[px, -6, pz], [2, -6, -24], [ox + 6, 3, -22.5], [ox + 5.4, 3.4, oz + 0.8], [ox + 5.4, 1, oz + 0.75]], 0.42);
      b.gpu.forEach((it, i) => { const p = P(it), s = this.places(b).get('gpu' + i); if (!s || p.watts <= 80) return; const [x, y, z] = s.at, H = /blackwell$/.test(p.look) ? 13.7 : p.len > 30 && p.kind === 'gpu' && p.fe ? 13.4 : 11, qx = x + p.len * (p.year >= 2020 ? 0.62 : 0.88); wire([[px + 4, -6, pz], [23, -5, z + 6], [24, 8, z + 4], [qx + 2, y + H + 5, z + 2], [qx, y + H + 0.2, z + 1.4]], 0.45); });
    }
    const sata = b.disk.filter((it) => P(it).form === 'sata');
    if (sata.length) {   // the rack, and for each drive a flat red cable to the board and power from the supply
      const al = mat('#7f848d', 0.9, 0.4), g = new THREE.Group(), [x, top, z] = rackOf(b), near = x > 0; for (const s of [-1, 1]) { for (const t of [-1, 1]) box(0.7, 14.2, 0.7, al, x + s * 6, -14, z + t * 6.6, g); for (let i = 0; i < 4; i++) box(1.5, 0.16, 13.6, al, x + s * 5.2, top - 0.2 - 3.4 * i, z, g); } for (const t of [-1, 1]) box(12.7, 0.5, 0.7, al, x, -0.3, z + t * 6.6, g); this.cables.add(g);
      if (bd) { const L = boardLayout(bd), ox = -L.W / 2 - 1, oz = -L.D / 2, k = bd.cls === 'Z' || bd.cls === 'E' ? 4 : 2; sata.forEach((it, i) => { const y = top - 3.4 * i, back = z - (P(it).kind === 'hdd' ? 7.6 : 5.2), e = oz + L.D - 11.5 + (i % k) * 1.65, o = i * 0.5;
        const plug = [[ox + L.W + 1, 1.5 + o * 0.5, e], [ox + L.W - 0.5, 0.7, e]];
        wire(near ? [[x - 2, y + 0.5, back], [x - 2.4, y + 0.6, back - 2.6 - o], [21.4 - o, -1.5, e - 1.5], [18.6 + o, 2, e], ...plug] : [[x - 2, y + 0.5, back], [x + 1, y + 0.3, back - 3], [-19, -8 - o, back - 4], [4, -9 - o, -13], [19 + o, -7, e - 3], [19.4 + o, 1.6, e], ...plug], 0.2, '#b23a34');
        if (psu) wire(near ? [[x + 0.6, y + 0.5, back], [x + 1.4, y, back - 2.4], [22, -10 + o, back - 5], [12, -7, -3], [9, -6, -1]] : [[x + 0.6, y + 0.5, back], [x + 3, y, back - 2], [-14, -10 + o, back - 1], [2, -8, -2], [6, -6, -1]], 0.24); }); }
    }
    if (b.carrier) { const al = mat('#7f848d', 0.9, 0.4), g = new THREE.Group(); for (const x of [25, 50]) for (const z of [-21, 21]) box(1.4, 13.6, 1.4, al, x, -14, z, g); for (const z of [-21, 21]) box(25, 1.2, 1.2, al, 37.5, -1.6, z, g); this.cables.add(g); if (bd) for (let i = 0; i < 4; i++) wire([[14, -2.4, 4 + i * 1.3], [19, -4, 4 + i * 1.3], [25, -2, 2 + i * 1.3], [27, 0.6, 1 + i * 1.3]], 0.36, '#2b5f8f'); }
    if (bd && blown(b)) { const g = new THREE.Group(), f = fan(6.4, { blades: 5, color: '#dfe6ea', ring: true, hub: 0.24 }); f.rotation.y = -Math.PI / 2; g.add(f); box(1, 14, 1, mat('#dfe6ea', 0.1, 0.5), 1.2, -20, 0, g); box(8, 0.8, 8, mat('#dfe6ea', 0.1, 0.5), 1.2, -21, 0, g); g.position.set(31, 7, 6); if (b.carrier) g.position.set(62, 7, 0); this.cables.add(g); }
  }
  power(on) { this.on = on; this.scene.traverse((o) => { if (o.userData.led || o.userData.code) { if (!o.userData.mine) { o.material = o.material.clone(); o.userData.mine = true; if (o.userData.code) o.material.emissive.set('#ff3b30'); o.userData.full = o.userData.code ? 1.6 : o.material.emissiveIntensity * 1.4; } o.material.emissiveIntensity = on ? o.userData.full : 0; } }); this.dirty = true; }
}

/** one part by itself, turning, for the detail sheet */
export class Stand {
  constructor(canvas) { const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.toneMapping = THREE.ACESFilmicToneMapping; this.s = new THREE.Scene(); lit(this.s, r, 0.6); this.aim = lamps(this.s, r, 20); this.cam = new THREE.PerspectiveCamera(26, 1, 0.1, 900); this.o = new OrbitControls(this.cam, canvas); Object.assign(this.o, { enableDamping: true, enablePan: false, autoRotate: true, autoRotateSpeed: 1.6 }); back(canvas, () => lit(this.s, r, 0.6)); const loop = () => { if (this.gone) return; if (this.g && canvas.isConnected && canvas.offsetWidth) this.draw(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  show(p) { if (this.g) drop(this.g); const g = this.g = modelOf(p, {}); this.s.add(g); const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), R = b.getSize(new THREE.Vector3()).length() / 2; this.aim(c, R); this.o.target.copy(c); this.cam.position.copy(c).add(new THREE.Vector3(...(p.module ? [0.4, 1, 0.8] : VIEW[p.kind])).normalize().multiplyScalar(R * 4.6)); this.o.minDistance = R * 1.4; this.o.maxDistance = R * 8; }
  draw() { const c = this.r.domElement, w = c.clientWidth, h = c.clientHeight; if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.r.setPixelRatio(Math.min(devicePixelRatio, 2)); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); } this.o.update(); this.g.traverse((o) => { if (o.userData.spin) o.rotation.z -= 0.06; }); this.r.render(this.s, this.cam); }
  /** give the 3D picture back: a browser only keeps a few at a time (eight on a phone) and takes the oldest, a companion's, for a new one */
  end() { if (this.gone) return; this.gone = true; if (this.g) drop(this.g); this.g = null; this.o.dispose(); this.s.environment?.dispose(); this.r.dispose(); this.r.forceContextLoss(); }
}
