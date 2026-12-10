// Afterbell (방과후 섬): a class battle on a little voxel island. Teams of three; the safe circle shrinks; the last
// team standing wins. The STEMRUSH server runs the world (rhythm/arena.py); this page draws it, moves
// your own character and sends what you do.
import * as THREE from 'three';
import { Account } from '../account.js';

const $ = (s, el = document) => el.querySelector(s);
const qs = new URLSearchParams(location.search);
const SERVER = (/^https?:\/\/[^\s/]+$/.test(qs.get('server') || '') ? qs.get('server') : Account.server()).replace(/\/+$/, '');
const WS_URL = SERVER.replace(/^http/, 'ws') + '/api/arena/ws';

const TEAM = [
  ['빨강', 0xff5a5f], ['파랑', 0x3b82f6], ['초록', 0x22c55e], ['노랑', 0xfacc15], ['보라', 0xa855f7],
  ['주황', 0xfb923c], ['분홍', 0xf472b6], ['하늘', 0x38bdf8], ['연두', 0xa3e635], ['갈색', 0xa0612b],
];
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
const CH_INFO = [
  { role: '멀리서 물총을 쏘는 기본형', color: 0x2fb7e8, moves: [['물총', '앞으로 물줄기를 쏴요'], ['물풍선', '던진 곳에서 터지고, 맞은 친구는 잠깐 느려져요'], ['미끄럼', '조준한 쪽으로 빠르게 미끄러져요'], ['물대포', '길게 뿜어서 줄에 선 친구를 모두 맞히고 느리게 해요']] },
  { role: '튼튼해서 앞에 서는 근거리형', color: 0xc9b8ff, moves: [['베개', '앞쪽을 넓게 휘둘러요'], ['돌진', '달려가 부딪힌 친구를 밀쳐내요'], ['이불 방패', '2.5초 동안 받는 피해가 줄어요'], ['베개 싸움', '3초 동안 빙글빙글 돌며 주변을 계속 때려요. 그동안 받는 피해도 줄어요']] },
  { role: '빠르게 쏘고 팀을 돌보는 지원형', color: 0xff5fa2, moves: [['물감총', '작은 물감 방울을 빠르게 쏴요'], ['웅덩이', '밟은 친구가 느려지고 조금씩 피해를 받아요'], ['응원', '주변 팀원의 체력을 채워요'], ['무지개', '넓게 퍼져서 팀원 체력을 많이 채우고 잠깐 빨라지게 해요']] },
  { role: '파고들어 한꺼번에 몰아치는 돌격형', color: 0xffb020, moves: [['딱지', '네모난 딱지를 던져요'], ['딱지 치기', '떨어진 곳의 친구를 잠깐 그 자리에 묶어 둬요'], ['날쌘 발', '2.5초 동안 빨라져요'], ['딱지 비', '부채꼴로 딱지 다섯 장을 한꺼번에 던져요']] },
  { role: '상대를 멈춰 세우고 팀을 이끄는 지휘형', color: 0x34c38f, moves: [['피구공', '커다란 공을 던져요'], ['삑!', '앞에 있는 친구들을 잠깐 그 자리에 멈춰 세워요'], ['이어달리기', '주변 팀원이 다 같이 빨라져요'], ['집합!', '주변 상대를 내 앞으로 끌어당기고 느리게 해요']] },
];
const KEYS = ['클릭', 'Q', 'E', 'R'];
// what lies on the island: the six materials and milk (picked up by walking over them)
const LOOT = [['고무줄', 0xff6b6b, '➰'], ['물병', 0x4cc9f0, '🧴'], ['천 조각', 0xc08497, '🧵'], ['솜', 0xf4f4f4, '☁️'], ['스프링', 0x9aa5b1, '🌀'], ['물감통', 0xffb703, '🎨'], ['우유', 0xffffff, '🥛']];
const P_R = 0.45;
const ST = { alive: 0, down: 1, out: 2, spec: 3 };

// ------------------------------------------------------------------------------------------ state
const G = {
  you: 0, code: '', host: 0, phase: 'home', map: null, CH: null, zone: null, zoneDef: null,
  players: new Map(),     // id -> player
  shots: new Map(), effects: [], spec: 0, built: false, round: 0,
  rules: null, ground: new Map(), ult: 100, haste: 1.35, signed: false,
};
const me = { x: 0, z: 0, f: 0, snap: 0, faceUntil: 0, sendT: 0, cd: [0, 0, 0, 0], aimX: 0, aimZ: 0, mouse: false, mats: [], gear: [0, 0, 0] };
const now = () => performance.now() / 1000;

// ------------------------------------------------------------------------------------------ network
const Net = {
  ws: null, ping: 0, pingT: 0, want: null,
  open(hello) {
    this.close();
    this.want = hello;
    let ws;
    try { ws = new WebSocket(WS_URL); } catch (_) { homeMsg('서버 주소가 이상해요.'); return; }
    this.ws = ws;
    homeMsg('연결하는 중…', true);
    const t = setTimeout(() => { if (ws.readyState !== 1) { ws.close(); homeMsg('서버에 연결할 수 없어요. 서버 컴퓨터가 꺼져 있거나, 이 인터넷에서 막혀 있을 수 있어요.'); } }, 9000);
    ws.onopen = () => { clearTimeout(t); this.send(hello); this.send({ t: 'ping', c: performance.now() }); };
    ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } onMsg(m); };
    ws.onclose = () => {
      clearTimeout(t);
      if (this.ws !== ws) return;
      this.ws = null;
      if (G.phase !== 'home') { toast('서버와 연결이 끊겼어요. 다시 들어와 주세요.'); goHome(); }
    };
  },
  close() { if (this.ws) { const w = this.ws; this.ws = null; try { w.close(); } catch (_) { /* gone */ } } },
  send(o) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); },
};
setInterval(() => Net.send({ t: 'ping', c: performance.now() }), 2000);

function onMsg(m) {
  switch (m.t) {
    case 'pong': Net.ping = Math.round(performance.now() - m.c); $('#ping').textContent = `${Net.ping}ms`; break;
    case 'err': if (G.phase === 'home') homeMsg(m.msg); else toast(m.msg); break;
    case 'hi':
      G.you = m.you; G.code = m.code; G.map = m.map; G.CH = m.ch; G.zoneDef = m.zone; G.rules = m.items; G.ult = m.ult || 100; G.haste = m.haste || 1.35; G.signed = !!m.signed;
      if (!G.built) buildWorld(m.map);
      history.replaceState(null, '', `?room=${m.code}${qs.get('server') ? '&server=' + encodeURIComponent(qs.get('server')) : ''}`);
      homeMsg('');
      break;
    case 'room': onRoom(m); break;
    case 'go': onGo(m); break;
    case 's': onState(m); break;
    case 'ev': for (const e of m.e) onEvent(e); break;
    case 'end': onEnd(m); break;
    case 'inv': me.mats = m.m; me.gear = m.g; renderGear(); break;
  }
}

// ------------------------------------------------------------------------------------------ 3D
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
let pixelRatio = Math.min(devicePixelRatio || 1, 1.75);
renderer.setPixelRatio(pixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8fd3ee);
scene.fog = new THREE.Fog(0x8fd3ee, 55, 110);
const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 220);
scene.add(new THREE.HemisphereLight(0xeaf7ff, 0x6f8f55, 1.35));
const sun = new THREE.DirectionalLight(0xfff1d6, 2.1);
sun.position.set(-14, 32, 16);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 });
sun.shadow.bias = -0.0008;
scene.add(sun, sun.target);

const BOX = new THREE.BoxGeometry(1, 1, 1);
const mats = new Map();
const mat = (c) => { if (!mats.has(c)) mats.set(c, new THREE.MeshLambertMaterial({ color: c })); return mats.get(c); };
function box(w, h, d, c, x, y, z, parent, shadow = true) {
  const m = new THREE.Mesh(BOX, typeof c === 'number' ? mat(c) : c);
  m.scale.set(w, h, d); m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = true;
  (parent || scene).add(m);
  return m;
}
function rand(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

let zoneWall, zoneNext, zoneShade;
function buildWorld(map) {
  G.built = true;
  const R = map.R;
  const rnd = rand(7);
  // ground: one-metre voxels, grass inside, sand at the shore, tiles by the school, sand in the playground
  const cells = [];
  const span = Math.ceil(R + 3);
  for (let x = -span; x < span; x++) for (let z = -span; z < span; z++) {
    const cx = x + 0.5, cz = z + 0.5, d = Math.hypot(cx, cz);
    if (d > R + 2.4) continue;
    let top = 0, col;
    const n = rnd();
    if (d > R - 0.6) { top = -0.18 - (d - (R - 0.6)) * 0.12; col = new THREE.Color().setHSL(0.11, 0.55, 0.72 + n * 0.05); }
    else if (Math.abs(cx) < 9.5 && cz < -10 && cz > -19.5) { col = new THREE.Color().setHSL(0.08, 0.12, 0.74 + n * 0.04); }
    else if (Math.hypot(cx, cz - 3) < 5.4) { col = new THREE.Color().setHSL(0.09, 0.5, 0.66 + n * 0.05); }
    else if (Math.abs(Math.hypot(cx, cz) - 19) < 0.9 || (Math.abs(cx) < 0.9 && cz > -10) || (Math.abs(cz - 7) < 0.9 && Math.abs(cx) > 3)) { col = new THREE.Color().setHSL(0.1, 0.35, 0.6 + n * 0.05); top = -0.04; }
    else { col = new THREE.Color().setHSL(0.27 + n * 0.03, 0.5, 0.45 + n * 0.07); top = (n > 0.93) ? 0.06 : 0; }
    cells.push([cx, cz, top, col]);
  }
  const ground = new THREE.InstancedMesh(BOX, new THREE.MeshLambertMaterial(), cells.length);
  const m4 = new THREE.Matrix4();
  cells.forEach(([x, z, top, col], i) => {
    m4.makeScale(1, 2, 1).setPosition(x, top - 1, z);
    ground.setMatrixAt(i, m4);
    ground.setColorAt(i, col);
  });
  ground.receiveShadow = true;
  scene.add(ground);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: 0x3fa9d6 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -0.5;
  scene.add(sea);
  const shallow = new THREE.Mesh(new THREE.RingGeometry(R + 1, R + 7, 96), new THREE.MeshBasicMaterial({ color: 0x9be3f0, transparent: true, opacity: 0.55 }));
  shallow.rotation.x = -Math.PI / 2; shallow.position.y = -0.47;
  scene.add(shallow);

  for (const [x, z, hw, hd, h, kind] of map.b) building(x, z, hw, hd, h, kind);
  for (const [x, z, r, kind] of map.c) {
    if (kind === 'tree') {
      box(0.32, 1.3, 0.32, 0x8a5a33, x, 0.65, z);
      const g = 0x3f9a4a + (Math.floor(rnd() * 3) * 0x060a03);
      box(r * 2.3, r * 1.6, r * 2.3, g, x, 1.3 + r * 0.8, z);
      box(r * 1.5, r * 1.0, r * 1.5, 0x4fb55a, x + (rnd() - 0.5) * 0.2, 1.3 + r * 2.0, z + (rnd() - 0.5) * 0.2);
    } else {
      const m = box(r * 1.9, r * 1.2, r * 1.7, rnd() > 0.5 ? 0x9aa3ad : 0x868f99, x, r * 0.55, z);
      m.rotation.y = rnd() * Math.PI;
    }
  }
  // the safe circle: a glassy wall, the next circle on the ground, a purple shade outside
  zoneWall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 8, 128, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x9b8cff, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }));
  zoneWall.position.y = 3.5;
  zoneNext = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 128), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }));
  zoneNext.rotation.x = -Math.PI / 2; zoneNext.position.y = 0.08;
  zoneShade = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { c: { value: new THREE.Vector2() }, r: { value: 99 } },
    vertexShader: 'varying vec2 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform vec2 c; uniform float r; varying vec2 vW; void main(){ float d = distance(vW, c); if (d < r) discard; gl_FragColor = vec4(0.32, 0.18, 0.62, 0.34 + 0.1 * smoothstep(r, r + 1.0, d)); }',
  }));
  zoneShade.rotation.x = -Math.PI / 2; zoneShade.position.y = 0.07;
  scene.add(zoneWall, zoneNext, zoneShade);
  zoneWall.visible = zoneNext.visible = zoneShade.visible = false;
}

function building(x, z, hw, hd, h, kind) {
  const W = hw * 2, D = hd * 2;
  if (kind === 'school') {
    box(W, h, D, 0xf3e6c8, x, h / 2, z);
    box(W + 0.6, 0.5, D + 0.6, 0x2f6f73, x, h + 0.25, z);
    box(2.4, 1.4, 0.3, 0x2f6f73, x, h + 1.0, z + hd - 0.2);
    box(1.0, 1.0, 0.2, 0xffffff, x, h + 1.05, z + hd - 0.0);
    for (let row = 0; row < 2; row++) for (let i = -2; i <= 2; i++) {
      if (row === 0 && i === 0) continue;
      box(1.4, 1.0, 0.12, 0x5aa0d8, x + i * 2.6, 1.4 + row * 2.0, z + hd + 0.02, null, false);
      box(1.4, 1.0, 0.12, 0x5aa0d8, x + i * 2.6, 1.4 + row * 2.0, z - hd - 0.02, null, false);
    }
    box(1.8, 2.2, 0.14, 0x7a4b2a, x, 1.1, z + hd + 0.03, null, false);
  } else if (kind === 'gym') {
    box(W, h, D, 0xf08a4b, x, h / 2, z);
    box(W + 0.4, 0.5, D + 0.4, 0x8c96a3, x, h + 0.25, z);
    box(W - 1.2, 0.5, D - 1.6, 0x9ea8b5, x, h + 0.75, z);
    box(2.6, 2.6, 0.14, 0x6b3d24, x - hw - 0.03 + 0.0, 1.3, z, null, false).scale.set(0.14, 2.6, 2.6);
    for (let i = -1; i <= 1; i++) box(0.12, 0.9, 1.4, 0xffe3a3, x + hw + 0.03, 2.8, z + i * 2.0, null, false);
  } else if (kind === 'shop') {
    box(W, h, D, 0xfdf7ee, x, h / 2, z);
    box(W + 0.3, 0.3, D + 0.3, 0xd94848, x, h + 0.15, z);
    for (let i = 0; i < 5; i++) box(W / 5, 0.2, 1.0, i % 2 ? 0xffffff : 0xe24d4d, x - hw + W / 10 + i * W / 5, h - 0.4, z + hd + 0.45, null, false);
    box(1.6, 0.9, 0.1, 0x9fd7f2, x, 1.3, z + hd + 0.02, null, false);
  } else if (kind === 'wall') {
    box(W, h, D, 0xc0584a, x, h / 2, z);
    box(W + 0.1, 0.15, D + 0.1, 0xd9d2c5, x, h + 0.07, z);
  } else if (kind === 'slide') {
    box(W, h, D, 0xffc83d, x, h / 2, z);
    box(W + 0.2, 0.25, D + 0.2, 0x2b7fff, x, h + 0.12, z);
    box(0.8, 0.15, 3.2, 0xff5a5f, x, h * 0.45, z + hd + 1.2, null, true).rotation.x = 0.62;
  } else {
    box(W, h, D, 0xb98552, x, h / 2, z);
    box(W + 0.04, 0.16, D + 0.04, 0x8f6239, x, h * 0.5, z, null, false);
  }
}

// ------------------------------------------------------------------------------------------ characters
function makeChar(p) {
  const g = new THREE.Group();
  const pose = new THREE.Group();
  g.add(pose);
  const team = p.team >= 0 ? p.team : 0;
  const bodyMat = new THREE.MeshLambertMaterial({ color: TEAM[team][1] });
  const skin = new THREE.MeshLambertMaterial({ color: 0xffd9b8 });
  const look = CH_INFO[p.ch] || CH_INFO[0];
  const body = box(0.62, 0.6, 0.42, bodyMat, 0, 0.78, 0, pose);
  const head = box(0.56, 0.52, 0.52, skin, 0, 1.35, 0, pose);
  box(0.6, 0.16, 0.56, look.color, 0, 1.66, 0, pose);
  box(0.6, 0.36, 0.14, look.color, 0, 1.47, -0.22, pose);
  box(0.08, 0.1, 0.04, 0x1f2a37, -0.12, 1.36, 0.27, pose, false);
  box(0.08, 0.1, 0.04, 0x1f2a37, 0.12, 1.36, 0.27, pose, false);
  const fl = box(0.22, 0.34, 0.28, 0x34404f, -0.15, 0.24, 0, pose);
  const fr = box(0.22, 0.34, 0.28, 0x34404f, 0.15, 0.24, 0, pose);
  const hand = new THREE.Group();
  hand.position.set(0.38, 0.8, 0.12);
  pose.add(hand);
  if (p.ch === 0) { box(0.16, 0.22, 0.5, 0x2b7fff, 0, 0, 0.18, hand); box(0.18, 0.18, 0.18, 0xffd84a, 0, 0.16, 0.02, hand); }
  else if (p.ch === 1) { box(0.62, 0.36, 0.22, 0xffffff, -0.05, 0.12, 0.2, hand).rotation.z = 0.3; }
  else if (p.ch === 2) { box(0.1, 0.1, 0.62, 0xc08a52, 0, 0, 0.2, hand); box(0.18, 0.18, 0.2, 0xff5fa2, 0, 0, 0.55, hand); }
  else if (p.ch === 3) { box(0.36, 0.06, 0.36, 0xffb020, 0, 0.05, 0.2, hand).rotation.y = 0.5; box(0.3, 0.07, 0.3, 0x3b82f6, 0, 0.1, 0.22, hand).rotation.y = 0.2; }
  else { box(0.4, 0.4, 0.4, 0xe2553f, 0, 0.05, 0.22, hand); box(0.1, 0.1, 0.18, 0xd9dde3, 0, 0.6, 0.3, pose); box(0.02, 0.36, 0.02, 0xd9dde3, 0, 0.82, 0.23, pose); box(0.66, 0.08, 0.3, look.color, 0, 1.62, 0.32, pose); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, p.id === G.you ? 0.68 : 0.6, 28), new THREE.MeshBasicMaterial({ color: p.id === G.you ? 0xffffff : TEAM[team][1], transparent: true, opacity: 0.9, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05;
  g.add(ring);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 18), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.04;
  g.add(shadow);
  // held in place: a rope round the feet
  const root = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 6, 24), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
  root.rotation.x = -Math.PI / 2; root.position.y = 0.3; root.visible = false;
  g.add(root);
  const guard = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12), new THREE.MeshBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.35, depthWrite: false }));
  guard.position.y = 0.9; guard.visible = false;
  g.add(guard);
  g.visible = false;
  pose.scale.setScalar(1.2);
  scene.add(g);
  const lab = document.createElement('div');
  lab.className = 'lab';
  lab.innerHTML = '<span class="n"></span><span class="bar"><i></i></span><span class="rv"><i></i></span>';
  $('.n', lab).textContent = p.id === G.you ? `${p.name} (나)` : p.name;
  $('#labels').append(lab);
  return { g, pose, body, bodyMat, head, fl, fr, hand, ring, guard, root, lab, team: p.team, ch: p.ch, walk: 0, spin: 0, trailT: 0 };
}
function dropChar(p) {
  if (!p.v) return;
  scene.remove(p.v.g);
  p.v.lab.remove();
  p.v = null;
}
function ensureChar(p) {
  if (p.v && (p.v.team !== p.team || p.v.ch !== p.ch)) dropChar(p);
  if (!p.v && G.built) p.v = makeChar(p);
}

function player(id, name, team, ch, bot, state) {
  let p = G.players.get(id);
  if (!p) {
    p = { id, name, team, ch, bot, state: ST.alive, hp: 100, flags: 0, extra: 0, revive: 0, buf: [], x: 0, z: 0, f: 0, flash: 0, rx: 0, rz: 0 };
    G.players.set(id, p);
  }
  Object.assign(p, { name, team, ch, bot: !!bot });
  if (typeof state === 'string') p.state = ST[state] ?? 0;
  return p;
}
const maxHp = (p) => p.mhp || (G.CH ? G.CH[p.ch].hp : 100);
const isFoe = (p) => { const mine = G.players.get(G.you); return mine && p.team !== mine.team; };

// ------------------------------------------------------------------------------------------ room (lobby)
function show(id) {
  for (const s of ['home', 'room', 'end']) $('#' + s).hidden = s !== id;
  $('#hud').hidden = id !== 'hud' && id !== 'end';
  $('#touch').hidden = id !== 'hud';
}
function onRoom(m) {
  G.code = m.code; G.host = m.host;
  const seen = new Set();
  for (const [id, name, team, ch, bot, state] of m.players) { player(id, name, team, ch, bot, m.phase === 'lobby' ? 'alive' : state); seen.add(id); }
  for (const [id, p] of G.players) if (!seen.has(id)) { dropChar(p); G.players.delete(id); }
  if (m.phase === 'lobby') {
    if (G.phase !== 'lobby') {
      G.phase = 'lobby';
      clearRound();
      show('room');
    }
    renderRoom();
  } else if (G.phase === 'lobby' || G.phase === 'home') {
    // joined while a round is on: watch it
  }
}
function renderRoom() {
  $('#roomCode').textContent = G.code;
  const mine = G.players.get(G.you);
  if (!mine || !G.CH) return;
  const chars = $('#chars');
  // five short cards; what the picked one does, below them
  chars.replaceChildren(...G.CH.map((c, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'ch';
    b.setAttribute('aria-pressed', String(mine.ch === i));
    const info = CH_INFO[i];
    b.style.setProperty('--cc', hex(info.color));
    b.innerHTML = '<span class="nm"></span><span class="role"></span>';
    $('.nm', b).textContent = c.name;
    $('.role', b).textContent = info.role;
    b.onclick = () => { Net.send({ t: 'pick', ch: i }); mine.ch = i; renderRoom(); };
    return b;
  }));
  const c = G.CH[mine.ch], info = CH_INFO[mine.ch];
  const det = $('#chDetail');
  det.style.setProperty('--cc', hex(info.color));
  det.innerHTML = '<div class="dh"><b></b><span></span></div><ul></ul>';
  $('.dh b', det).textContent = c.name;
  $('.dh span', det).textContent = `체력 ${c.hp} · 빠르기 ${c.spd}`;
  $('ul', det).append(...info.moves.map(([n, d], k) => {
    const li = document.createElement('li');
    if (k === 3) li.className = 'u';
    li.innerHTML = '<kbd></kbd><b></b><span></span>';
    $('kbd', li).textContent = KEYS[k]; $('b', li).textContent = n; $('span', li).textContent = d;
    return li;
  }));
  const byTeam = new Map();
  for (const p of G.players.values()) if (p.team >= 0) { if (!byTeam.has(p.team)) byTeam.set(p.team, []); byTeam.get(p.team).push(p); }
  const used = [...byTeam.keys()].sort((a, b) => a - b);
  const empty = TEAM.map((_, i) => i).find((i) => !byTeam.has(i));
  const list = empty !== undefined ? [...used, empty].sort((a, b) => a - b) : used;
  const isHost = G.host === G.you;
  $('#teams').replaceChildren(...list.map((t) => {
    const ms = byTeam.get(t) || [];
    const b = document.createElement('div');
    b.className = 'team' + (t === mine.team ? ' mine' : '');
    b.setAttribute('role', 'button'); b.tabIndex = 0;
    b.innerHTML = `<span class="tn"><i style="background:${hex(TEAM[t][1])}"></i>${t + 1}팀 ${TEAM[t][0]}</span>`;
    for (let k = 0; k < 3; k++) {
      const s = document.createElement('span');
      const p = ms[k];
      s.className = 'slot' + (p ? '' : ' empty');
      if (p) {
        s.append(p.name);
        if (p.bot) { const e = document.createElement('em'); e.textContent = '봇'; s.append(e); }
        if (p.id === G.host) { const e = document.createElement('em'); e.textContent = '방장'; s.append(e); }
        if (p.bot && isHost) {
          const x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '빼기';
          x.onclick = (e) => { e.stopPropagation(); Net.send({ t: 'kick', id: p.id }); };
          s.append(x);
        }
      } else s.textContent = '빈 자리';
      b.append(s);
    }
    const go = () => { if (t !== mine.team && ms.length < 3) Net.send({ t: 'team', team: t }); };
    b.onclick = go;
    b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
    return b;
  }));
  const foot = $('#foot');
  const n = G.players.size, people = [...G.players.values()].filter((p) => !p.bot).length;
  if (isHost) {
    foot.innerHTML = '<span class="wait"></span><button id="botAdd" class="btn small" type="button">봇 3명 넣기</button><button id="botOut" class="btn small ghost" type="button">봇 모두 빼기</button><button id="start" class="btn primary" type="button">시작하기</button>';
    $('.wait', foot).textContent = `${people}명이 들어와 있어요${n > people ? ` (봇 ${n - people})` : ''}`;
    $('#botAdd').disabled = n >= 30;
    $('#botAdd').onclick = () => Net.send({ t: 'bots', n: 3 });
    $('#botOut').disabled = n === people;
    $('#botOut').onclick = () => Net.send({ t: 'bots', n: -30 });
    $('#start').disabled = byTeam.size < 2;
    $('#start').onclick = () => Net.send({ t: 'start' });
  } else {
    foot.innerHTML = '<span class="wait"></span>';
    const host = G.players.get(G.host);
    $('.wait', foot).textContent = `${people}명이 들어와 있어요. ${host ? host.name + '님이' : '방장이'} 시작하면 바로 들어가요.`;
  }
}

// ------------------------------------------------------------------------------------------ a round
function onGo(m) {
  G.phase = 'play';
  G.round = m.round;
  G.zone = m.zone;
  clearRound();
  for (const [id, name, team, ch, bot, state] of m.players) player(id, name, team, ch, bot, state);
  for (const [id, x, z, snap] of m.pos) {
    const p = G.players.get(id);
    if (!p) continue;
    p.x = p.rx = x; p.z = p.rz = z; p.buf = [];
    if (id === G.you) { me.x = x; me.z = z; me.snap = snap; me.cd = [0, 0, 0, 0]; }
  }
  for (const p of G.players.values()) { p.mhp = 0; p.ult = 0; p.flags = 0; ensureChar(p); p.hp = maxHp(p); }
  me.mats = []; me.gear = [0, 0, 0];
  for (const [iid, kind, x, z] of m.items || []) addLoot(iid, kind, x, z);
  renderGear();
  G.spec = 0;
  setupSkills();
  show('hud');
  banner('');
  const mine = G.players.get(G.you);
  if (mine && mine.state === ST.spec) banner('경기가 진행 중이에요', '이번 판은 구경하고, 다음 판부터 함께해요.');
  else flashBanner('시작!', '팀원과 붙어 다니세요. 쓰러져도 팀원이 일으켜 줄 수 있어요.', 2600);
}
function clearRound() {
  for (const it of G.ground.values()) scene.remove(it.mesh);
  G.ground.clear();
  for (const s of G.shots.values()) scene.remove(s.mesh);
  G.shots.clear();
  for (const e of G.effects) e.end?.();
  G.effects = [];
  $('#feed').replaceChildren();
  if (G.phase !== 'play') for (const p of G.players.values()) if (p.v) { p.v.g.visible = false; p.v.lab.style.display = 'none'; }
}
function onState(m) {
  if (G.phase !== 'play') return;
  const t = now();
  G.zone = m.z;
  for (const [id, x, z, f, hp, st, flags, extra, revive, mhp, ult] of m.p) {
    const p = G.players.get(id);
    if (!p) continue;
    const was = p.state;
    if (id === G.you && ult >= G.ult && (p.ult || 0) < G.ult && st === ST.alive) toast(`${CH_INFO[p.ch].moves[3][0]} 준비 완료! R 키나 버튼으로 써요`);
    p.hp = hp; p.state = st; p.flags = flags; p.extra = extra; p.revive = revive; p.mhp = mhp; p.ult = ult || 0;
    if (id !== G.you) {
      p.buf.push({ t, x, z, f });
      if (p.buf.length > 12) p.buf.shift();
    } else if (was !== st) mineChanged(st);
  }
}
function mineChanged(st) {
  if (st === ST.down) banner('쓰러졌어요!', '팀원이 옆에 3초 있으면 일어나요. 그쪽으로 기어가세요.');
  else if (st === ST.alive) { banner(''); flashBanner('다시 일어났어요!', '', 1400); }
  else if (st === ST.out) { banner('탈락했어요', '팀원을 응원해 주세요. 끝나면 다 같이 방으로 돌아가요.'); $('#spec').hidden = false; }
}

const nameOf = (id) => { const p = G.players.get(id); return p ? p : null; };
function feed(parts) {
  const li = document.createElement('li');
  for (const x of parts) {
    if (typeof x === 'string') li.append(x);
    else if (x) { const b = document.createElement('b'); b.textContent = x.name; b.style.color = hex(TEAM[Math.max(0, x.team)][1]); li.append(b); }
  }
  const f = $('#feed');
  f.prepend(li);
  while (f.children.length > 5) f.lastChild.remove();
  setTimeout(() => li.remove(), 5200);
}

function onEvent(e) {
  const [k] = e;
  const t = now();
  if (k === 'shot') {
    const [, sid, oid, x, z, vx, vz, rng] = e;
    const o = G.players.get(oid);
    const ch = o ? o.ch : 0;
    const col = ch === 2 ? TEAM[Math.max(0, o.team)][1] : ch === 3 ? (sid % 2 ? 0xffb020 : 0x3b82f6) : ch === 4 ? 0xe2553f : 0x7fdcff;
    const mesh = new THREE.Mesh(ch === 3 ? TILE_GEO : SHOT_GEO, new THREE.MeshBasicMaterial({ color: col }));
    mesh.scale.setScalar(ch === 2 ? 0.8 : ch === 4 ? 1.7 : 1);
    if (ch === 3) mesh.rotation.y = Math.atan2(vx, vz);
    mesh.position.set(x, 0.95, z);
    scene.add(mesh);
    G.shots.set(sid, { mesh, x, z, vx, vz, left: rng });
    if (o) { o.castT = t; if (o.v) o.v.hand.position.z = 0.0; }
  } else if (k === 'hit') {
    const [, sid, x, z, onBody] = e;
    const s = G.shots.get(sid);
    if (s) { scene.remove(s.mesh); G.shots.delete(sid); }
    splash(x, z, onBody ? 0.9 : 0.5, 0x9be8ff);
  } else if (k === 'swing') {
    const [, id, f] = e;
    const p = G.players.get(id);
    if (p) { p.swingT = t; arc(p, f); }
  } else if (k === 'lob') {
    const [, id, x0, z0, x1, z1, fly, r] = e;
    const p = G.players.get(id);
    lob(x0, z0, x1, z1, fly, r, p && !isFoe(p));
  } else if (k === 'boom') {
    const [, x, z, r] = e;
    ringFx(x, z, r, 0x7fdcff, 0.45);
    splash(x, z, r * 0.9, 0x9be8ff, 18);
  } else if (k === 'dash' || k === 'charge') {
    const [, id, x0, z0, x1, z1] = e;
    trail(x0, z0, x1, z1, k === 'charge' ? 0xffffff : 0x7fdcff);
    const p = G.players.get(id);
    if (p && id !== G.you) { p.buf = [{ t: t - 0.05, x: x1, z: z1, f: p.f }]; }
  } else if (k === 'beam') {
    const [, id, x0, z0, x1, z1, w] = e;
    beam(x0, z0, x1, z1, w);
    const p = G.players.get(id);
    if (p) p.castT = t;
  } else if (k === 'spin') {
    const [, id, dur, r] = e;
    const p = G.players.get(id);
    if (p) { p.spinUntil = t + dur; ringFx(p.rx, p.rz, r, 0xffffff, 0.4); }
  } else if (k === 'rainbow') {
    const [, , x, z, r] = e;
    [0xff5b5b, 0xffb020, 0xffe066, 0x4ade80, 0x38bdf8, 0xa855f7].forEach((c, i) => setTimeout(() => ringFx(x, z, r * (1 - i * 0.07), c, 0.8), i * 70));
  } else if (k === 'relay') {
    const [, , x, z, r] = e;
    ringFx(x, z, r, 0x34c38f, 0.6);
  } else if (k === 'haste') {
    const p = G.players.get(e[1]);
    if (p) ringFx(p.rx, p.rz, 1.3, 0xffe066, 0.35);
  } else if (k === 'whistle') {
    const [, id, f, rng, arcDeg] = e;
    const p = G.players.get(id);
    if (p) cone(p, f, rng, arcDeg);
  } else if (k === 'pull') {
    const [, , x, z, r] = e;
    pullFx(x, z, r);
  } else if (k === 'snap') {
    const [, id, x, z, n] = e;
    if (id === G.you) { me.x = x; me.z = z; me.snap = n; }
  } else if (k === 'guard') {
    const [, id, dur] = e;
    const p = G.players.get(id);
    if (p) p.guardUntil = t + dur;
  } else if (k === 'puddle') {
    const [, , oid, x, z, r, dur] = e;
    const o = G.players.get(oid);
    puddle(x, z, r, dur, o ? TEAM[Math.max(0, o.team)][1] : 0xff5fa2);
  } else if (k === 'heal') {
    const [, , x, z, r] = e;
    ringFx(x, z, r, 0x4ade80, 0.6);
  } else if (k === 'hp') {
    const [, id, amt] = e;
    const p = G.players.get(id);
    if (p && !isFoe(p)) num(p, `+${amt}`, 'heal');
  } else if (k === 'dmg') {
    const [, id, amt, src] = e;
    const p = G.players.get(id);
    if (!p) return;
    p.flash = 0.14;
    if (src === G.you) num(p, amt, 'mine');
    else if (id === G.you) num(p, amt, 'ouch');
  } else if (k === 'cast') {
    const [, id, kk] = e;
    if (id === G.you && G.CH) { const p = G.players.get(id); if (p) me.cd[kk] = t + G.CH[p.ch].kit[kk].cd - Net.ping / 2000; }
  } else if (k === 'down') {
    const [, id, src] = e;
    const p = nameOf(id), s = nameOf(src);
    if (p) feed(s ? [s, ' → ', p, ' 쓰러뜨림'] : [p, ' 쓰러짐']);
  } else if (k === 'up') {
    const p = nameOf(e[1]);
    if (p) feed([p, ' 다시 일어남']);
  } else if (k === 'out') {
    const [, id, src] = e;
    const p = nameOf(id), s = nameOf(src);
    if (p) { feed(s ? [s, ' → ', p, ' 탈락시킴'] : [p, ' 탈락']); splash(p.rx, p.rz, 1.4, TEAM[Math.max(0, p.team)][1], 20); }
  } else if (k === 'item+') {
    const [, iid, kind, x, z] = e;
    addLoot(iid, kind, x, z);
  } else if (k === 'item-') {
    const [, iid, pid, kind] = e;
    const it = G.ground.get(iid);
    if (it) { scene.remove(it.mesh); G.ground.delete(iid); }
    if (pid === G.you && kind !== 6) { const p = G.players.get(pid); if (p) got(p, `+${LOOT[kind][2]} ${LOOT[kind][0]}`); }
  } else if (k === 'craft') {
    const [, id, slot, tier] = e;
    const p = G.players.get(id);
    if (p) ringFx(p.rx, p.rz, 1.6, 0xffd84a, 0.6);
    if (id === G.you && G.rules) flashBanner(`${G.rules.slots[slot]} ${tier}단계!`, gearLine(slot, tier), 1600);
  } else if (k === 'team_out') {
    const team = e[1];
    const left = teamsLeft();
    feed([`${team + 1}팀 ${TEAM[team][0]} 탈락! 남은 팀 ${left}`]);
  }
}
function teamsLeft() {
  const s = new Set();
  for (const p of G.players.values()) if (p.state === ST.alive || p.state === ST.down) s.add(p.team);
  return s.size;
}

function onEnd(m) {
  G.phase = 'end';
  const mine = G.players.get(G.you);
  const myRow = m.rows.find((r) => mine && r[0] === mine.team);
  const place = myRow ? myRow[1] : 0;
  $('#endTitle').textContent = mine && m.winner === mine.team ? '1등! 우리 팀이 이겼어요' : place ? `우리 팀은 ${place}등` : '경기 끝!';
  const note = $('#endRank');
  note.textContent = !m.ranked ? '이번 판은 사람이 있는 팀이 하나뿐이라 순위에 들어가지 않아요.'
    : G.signed ? '이번 판 기록이 순위에 들어갔어요. 게임 라이브러리에서 볼 수 있어요.'
      : '게임 라이브러리에서 로그인하고 하면 1등 횟수가 순위에 올라가요.';
  $('#rows').replaceChildren(...m.rows.map(([team, pl, ms]) => {
    const d = document.createElement('div');
    d.className = 'row' + (mine && team === mine.team ? ' mine' : '');
    d.innerHTML = `<span class="pl">${pl}</span><span class="ms"></span>`;
    const box2 = $('.ms', d);
    for (const [, name, kills, dealt] of ms) {
      const s = document.createElement('span');
      s.innerHTML = `<i style="background:${hex(TEAM[team][1])}"></i>`;
      s.append(`${name} · 탈락시킴 ${kills} · 피해 ${dealt}`);
      box2.append(s);
    }
    return d;
  }));
  let left = Math.round(m.back);
  const tick = () => { $('#endSub').textContent = `${left}초 뒤에 방으로 돌아가요`; };
  tick();
  clearInterval(onEnd.t);
  onEnd.t = setInterval(() => { left = Math.max(0, left - 1); tick(); if (!left) clearInterval(onEnd.t); }, 1000);
  banner('');
  $('#spec').hidden = true;
  show('end');
}

// ------------------------------------------------------------------------------------------ effects
const SHOT_GEO = new THREE.SphereGeometry(0.17, 10, 8);
const TILE_GEO = new THREE.BoxGeometry(0.36, 0.07, 0.36);
function fx(obj, dur, update) {
  scene.add(obj);
  const e = { obj, t0: now(), dur, update, end: () => scene.remove(obj) };
  G.effects.push(e);
  return e;
}
function splash(x, z, r, color, n = 9) {
  const g = new THREE.Group();
  const drops = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color, transparent: true }));
    m.scale.setScalar(0.12 + Math.random() * 0.1);
    const a = Math.random() * Math.PI * 2, s = (0.6 + Math.random()) * r * 2.4;
    drops.push([m, Math.cos(a) * s, 2 + Math.random() * 3, Math.sin(a) * s]);
    g.add(m);
  }
  g.position.set(x, 0.8, z);
  fx(g, 0.5, (k) => { for (const [m, vx, vy, vz] of drops) { m.position.set(vx * k * 0.5, vy * k * 0.5 - 6 * k * k * 0.25, vz * k * 0.5); m.material.opacity = 1 - k; } });
}
function ringFx(x, z, r, color, dur) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.12, z);
  fx(m, dur, (k) => { m.scale.setScalar(r * (0.3 + 0.7 * Math.sqrt(k))); m.material.opacity = 0.9 * (1 - k); });
}
function arc(p, f) {
  const m = new THREE.Mesh(new THREE.RingGeometry(1.4, 2.4, 24, 1, -1.0, 2.0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2;
  const g = new THREE.Group();
  g.add(m);
  g.position.set(p.rx, 0.6, p.rz);
  g.rotation.y = f - Math.PI / 2;
  m.rotation.z = 0;
  fx(g, 0.22, (k) => { m.material.opacity = 0.75 * (1 - k); g.scale.setScalar(0.8 + 0.3 * k); });
}
function lob(x0, z0, x1, z1, fly, r, friendly) {
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), new THREE.MeshLambertMaterial({ color: 0x5ec8ff }));
  fx(ball, fly, (k) => { ball.position.set(x0 + (x1 - x0) * k, 1 + Math.sin(k * Math.PI) * 3.2, z0 + (z1 - z0) * k); });
  const mark = new THREE.Mesh(new THREE.RingGeometry(r - 0.12, r, 40), new THREE.MeshBasicMaterial({ color: friendly ? 0x7fdcff : 0xff5b5b, transparent: true, opacity: 0.85, depthWrite: false }));
  mark.rotation.x = -Math.PI / 2; mark.position.set(x1, 0.1, z1);
  fx(mark, fly, (k) => { mark.material.opacity = 0.4 + 0.5 * k; });
}
function trail(x0, z0, x1, z1, color) {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const k0 = i / n;
    const m = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
    m.scale.set(0.5, 1.2, 0.5);
    m.position.set(x0 + (x1 - x0) * k0, 0.8, z0 + (z1 - z0) * k0);
    fx(m, 0.35, (k) => { m.material.opacity = 0.5 * (1 - k) * (0.4 + k0); });
  }
}
function puddle(x, z, r, dur, color) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 36), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.09, z);
  fx(m, dur, (k) => { m.scale.setScalar(Math.min(1, k * 8)); m.material.opacity = 0.55 * (k > 0.85 ? (1 - k) / 0.15 : 1); });
}
function beam(x0, z0, x1, z1, w) {
  const L = Math.hypot(x1 - x0, z1 - z0);
  const g = new THREE.Group();
  const core = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
  const glow = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: 0x5ec8ff, transparent: true, depthWrite: false }));
  core.scale.set(w * 0.7, 0.35, L); glow.scale.set(w * 2, 0.8, L);
  g.add(glow, core);
  g.position.set((x0 + x1) / 2, 0.9, (z0 + z1) / 2);
  g.rotation.y = Math.atan2(x1 - x0, z1 - z0);
  fx(g, 0.5, (k) => { core.material.opacity = 1 - k; glow.material.opacity = 0.55 * (1 - k); g.scale.set(1 + k * 0.4, 1, 1); });
  splash(x1, z1, 1.2, 0x9be8ff, 14);
}
function cone(p, f, rng, arcDeg) {
  const half = arcDeg * Math.PI / 360;
  const m = new THREE.Mesh(new THREE.CircleGeometry(rng, 24, Math.PI / 2 - half, half * 2), new THREE.MeshBasicMaterial({ color: 0xfff3a8, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2;
  const g = new THREE.Group();
  g.add(m);
  g.position.set(p.rx, 0.15, p.rz);
  g.rotation.y = f;
  m.rotation.z = Math.PI;
  fx(g, 0.35, (k) => { m.material.opacity = 0.6 * (1 - k); m.scale.setScalar(0.4 + 0.6 * Math.sqrt(k)); });
}
function pullFx(x, z, r) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48), new THREE.MeshBasicMaterial({ color: 0x34c38f, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.12, z);
  fx(m, 0.5, (k) => { m.scale.setScalar(r * (1 - 0.85 * k)); m.material.opacity = 0.9 * (1 - k * 0.6); });
}
const proj = new THREE.Vector3();
function screenOf(x, y, z) {
  proj.set(x, y, z).project(camera);
  return [(proj.x * 0.5 + 0.5) * innerWidth, (-proj.y * 0.5 + 0.5) * innerHeight, proj.z < 1];
}
function num(p, text, cls) {
  const [sx, sy, ok] = screenOf(p.rx, 2.1, p.rz);
  if (!ok) return;
  const d = document.createElement('div');
  d.className = 'num ' + cls;
  d.textContent = text;
  d.style.left = `${sx + (Math.random() - 0.5) * 24}px`;
  d.style.top = `${sy - 20}px`;
  $('#labels').append(d);
  setTimeout(() => d.remove(), 820);
}

// ------------------------------------------------------------------------------------------ things on the ground, gear
const LOOT_GEO = new THREE.BoxGeometry(0.42, 0.42, 0.42);
const lootMats = LOOT.map(([, c]) => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.25 }));
function addLoot(iid, kind, x, z) {
  if (G.ground.has(iid) || !LOOT[kind]) return;
  const mesh = new THREE.Mesh(LOOT_GEO, lootMats[kind]);
  mesh.castShadow = true;
  if (kind === 6) mesh.scale.set(0.8, 1.25, 0.8);
  mesh.position.set(x, 0.45, z);
  scene.add(mesh);
  G.ground.set(iid, { mesh, kind, x, z, ph: (iid * 1.7) % 6.28 });
}
function gearLine(slot, tier) {
  const R = G.rules;
  if (slot === 0) return `공격 피해 +${Math.round((R.dmg[tier] - 1) * 100)}%`;
  if (slot === 1) return `최대 체력 +${R.hp[tier]}`;
  return `이동 속도 +${Math.round((R.spd[tier] - 1) * 100)}%`;
}
function canCraft(slot) {
  const R = G.rules, tier = me.gear[slot];
  if (!R || tier >= 3) return false;
  const left = [...me.mats];
  for (const need of R.recipes[slot][tier]) { const i = left.indexOf(need); if (i < 0) return false; left.splice(i, 1); }
  return true;
}
function craft(slot) {
  const p = G.players.get(G.you);
  if (!p || G.phase !== 'play' || p.state !== ST.alive) return;
  if (!canCraft(slot)) { if (me.gear[slot] < 3) toast('재료가 모자라요. 섬에서 더 주워 오세요.'); return; }
  Net.send({ t: 'craft', slot });
}
function renderGear() {
  const R = G.rules;
  if (!R) return;
  const craftEl = $('#craft');
  if (craftEl.children.length !== 3) {
    craftEl.replaceChildren(...R.slots.map((name, slot) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cr';
      b.innerHTML = '<span class="nm"></span><span class="st"></span><span class="need"></span><span class="kk"></span>';
      $('.nm', b).textContent = name;
      $('.kk', b).textContent = String(slot + 1);
      b.onclick = () => craft(slot);
      return b;
    }));
  }
  [...craftEl.children].forEach((b, slot) => {
    const tier = me.gear[slot];
    $('.st', b).textContent = '★'.repeat(tier) + '☆'.repeat(3 - tier);
    const need = $('.need', b);
    need.replaceChildren();
    if (tier < 3) {
      const left = [...me.mats];
      for (const k of R.recipes[slot][tier]) {
        const s = document.createElement('span');
        s.textContent = LOOT[k][2];
        const i = left.indexOf(k);
        if (i >= 0) { s.className = 'have'; left.splice(i, 1); }
        need.append(s);
      }
    } else need.textContent = '완성';
    const ready = canCraft(slot);
    b.classList.toggle('ready', ready);
    b.classList.toggle('max', tier >= 3);
    b.title = tier < 3 ? `${R.slots[slot]} ${tier + 1}단계 만들기 (${R.recipes[slot][tier].map((k) => LOOT[k][0]).join(' + ')}): ${gearLine(slot, tier + 1)}` : `${R.slots[slot]} 완성: ${gearLine(slot, 3)}`;
    b.setAttribute('aria-label', b.title);
  });
  const bag = $('#bag');
  bag.replaceChildren(...Array.from({ length: R.bag }, (_, i) => {
    const s = document.createElement('span');
    const k = me.mats[i];
    if (k !== undefined) { s.textContent = LOOT[k][2]; s.title = LOOT[k][0]; }
    return s;
  }));
}
function got(p, text) {
  const [sx, sy, ok] = screenOf(p.rx, 2.6, p.rz);
  if (!ok) return;
  const d = document.createElement('div');
  d.className = 'got';
  d.textContent = text;
  d.style.left = `${sx}px`; d.style.top = `${sy - 16}px`;
  $('#labels').append(d);
  setTimeout(() => d.remove(), 920);
}

// ------------------------------------------------------------------------------------------ HUD
function banner(title, sub = '') {
  const b = $('#banner');
  b.replaceChildren();
  if (!title) return;
  b.append(title);
  if (sub) { const s = document.createElement('small'); s.textContent = sub; b.append(s); }
}
function flashBanner(title, sub, ms) {
  banner(title, sub);
  clearTimeout(flashBanner.t);
  flashBanner.t = setTimeout(() => { const mine = G.players.get(G.you); if (!mine || mine.state === ST.alive) banner(''); }, ms);
}
function setupSkills() {
  const mine = G.players.get(G.you);
  if (!mine || !G.CH) return;
  const kit = CH_INFO[mine.ch].moves;
  $('#skills').replaceChildren(...kit.map(([n], k) => {
    const d = document.createElement('div');
    d.className = 'sk' + (k === 3 ? ' ult' : '');
    d.innerHTML = '<span class="k"></span><span class="t"></span><span class="cd"></span><span class="s"></span>';
    $('.k', d).textContent = KEYS[k]; $('.t', d).textContent = n;
    return d;
  }));
  document.querySelectorAll('.tb').forEach((b) => { const n = kit[+b.dataset.k][0]; $('.l', b).textContent = n; b.classList.toggle('long', n.length >= 5); });
}
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let hudT = 0;
function hud(t) {
  const mine = G.players.get(G.you);
  if (!mine || G.phase !== 'play') return;
  // cooldowns, every frame
  const cds = [...document.querySelectorAll('#skills .sk'), ...document.querySelectorAll('.tb')];
  for (const el of cds) {
    const k = el.classList.contains('tb') ? +el.dataset.k : [...el.parentNode.children].indexOf(el);
    if (k === 3) {   // the gauge
      const u = Math.min(1, (mine.ult || 0) / G.ult);
      $('.cd', el).style.transform = `scaleY(${1 - u})`;
      $('.s', el).textContent = u < 1 ? `${Math.floor(u * 100)}%` : '';
      el.classList.toggle('full', u >= 1 && mine.state === ST.alive);
      continue;
    }
    const full = G.CH[mine.ch].kit[k].cd, left = Math.max(0, me.cd[k] - t);
    $('.cd', el).style.transform = `scaleY(${left > 0 ? Math.min(1, left / full) : 0})`;
    $('.s', el).textContent = left > 0.9 && full > 2 ? Math.ceil(left) : '';
  }
  if (t < hudT) return;
  hudT = t + 0.2;
  const z = G.zone;
  if (z) {
    const [, , , , , , left, mode] = z;
    $('#zoneInfo').textContent = mode === 0 ? `${fmt(left)} 뒤에 구역이 줄어들어요` : mode === 1 ? `구역이 줄어드는 중 ${fmt(left)}` : '마지막 구역';
    const [cx, cz, r] = z;
    $('#outside').hidden = !(mine.state === ST.alive || mine.state === ST.down) || Math.hypot(me.x - cx, me.z - cz) <= r;
  }
  $('#left').textContent = `남은 팀 ${teamsLeft()}`;
  const mx = maxHp(mine);
  $('#skills').style.visibility = mine.state === ST.alive ? '' : 'hidden';
  $('#craft').style.opacity = mine.state === ST.alive ? '' : '.4';
  $('#touch').style.visibility = mine.state === ST.alive || mine.state === ST.down ? '' : 'hidden';
  const frac = mine.state === ST.down ? mine.extra / 100 : mine.state === ST.alive ? mine.hp / mx : 0;
  $('.mine-hp i').style.transform = `scaleX(${Math.max(0, frac)})`;
  $('.mine-hp i').style.background = mine.state === ST.down ? '#fbbf24' : '';
  $('.mine-hp b').textContent = mine.state === ST.down ? '쓰러짐' : mine.state === ST.alive ? `${Math.ceil(mine.hp)} / ${mx}` : mine.state === ST.spec ? '구경 중' : '탈락';
  const mates = [...G.players.values()].filter((p) => p.team === mine.team && p.id !== G.you && p.state !== ST.spec);
  $('#mates').replaceChildren(...mates.map((p) => {
    const d = document.createElement('div');
    d.className = 'mate' + (p.state === ST.down ? ' down' : p.state === ST.out ? ' out' : '');
    d.innerHTML = '<span></span><span class="bar"><i></i></span>';
    d.firstChild.textContent = p.name;
    const f2 = p.state === ST.down ? p.extra / 100 : p.state === ST.alive ? p.hp / maxHp(p) : 0;
    $('i', d).style.transform = `scaleX(${Math.max(0, f2)})`;
    return d;
  }));
  mini(mine);
}
function mini(mine) {
  const c = $('#mini'), x = c.getContext('2d'), W = c.width, R = G.map.R + 2, s = W / 2 / R;
  x.clearRect(0, 0, W, W);
  x.save();
  x.translate(W / 2, W / 2);
  x.fillStyle = '#7cc46a';
  x.beginPath(); x.arc(0, 0, G.map.R * s, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#e9dcb4';
  for (const [bx, bz, hw, hd] of G.map.b) x.fillRect((bx - hw) * s, (bz - hd) * s, hw * 2 * s, hd * 2 * s);
  if (G.zone) {
    const [cx, cz, r, tx, tz, tr] = G.zone;
    x.strokeStyle = '#ffffff'; x.lineWidth = 3;
    x.beginPath(); x.arc(cx * s, cz * s, Math.max(0.5, r * s), 0, Math.PI * 2); x.stroke();
    x.setLineDash([6, 5]); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 2;
    x.beginPath(); x.arc(tx * s, tz * s, Math.max(0.5, tr * s), 0, Math.PI * 2); x.stroke();
    x.setLineDash([]);
  }
  for (const p of G.players.values()) {
    if (p.team !== mine.team || (p.state !== ST.alive && p.state !== ST.down)) continue;
    const px = p.id === G.you ? me.x : p.rx, pz = p.id === G.you ? me.z : p.rz;
    x.fillStyle = p.id === G.you ? '#ffffff' : hex(TEAM[p.team][1]);
    x.strokeStyle = '#1f2a37'; x.lineWidth = 2;
    x.beginPath(); x.arc(px * s, pz * s, p.id === G.you ? 7 : 5.5, 0, Math.PI * 2); x.fill(); x.stroke();
  }
  x.restore();
}

// ------------------------------------------------------------------------------------------ moving
function resolve(x, z, r = P_R) {
  const m = G.map;
  for (let it = 0; it < 2; it++) {
    for (const [bx, bz, hw, hd] of m.b) {
      const nx = Math.min(Math.max(x, bx - hw), bx + hw), nz = Math.min(Math.max(z, bz - hd), bz + hd);
      const dx = x - nx, dz = z - nz, d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        if (d2 > 1e-9) { const d = Math.sqrt(d2); x += dx / d * (r - d); z += dz / d * (r - d); }
        else {
          const o = [[x - (bx - hw), -1, 0], [(bx + hw) - x, 1, 0], [z - (bz - hd), 0, -1], [(bz + hd) - z, 0, 1]].sort((a, b) => a[0] - b[0])[0];
          x += o[1] * (o[0] + r); z += o[2] * (o[0] + r);
        }
      }
    }
    for (const [cx, cz, cr] of m.c) {
      let dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
      if (d < cr + r) { if (d < 1e-6) { dx = 1; dz = 0; d = 1; } x = cx + dx / d * (cr + r); z = cz + dz / d * (cr + r); }
    }
  }
  const d = Math.hypot(x, z), lim = m.R - r;
  if (d > lim) { x *= lim / d; z *= lim / d; }
  return [x, z];
}

const keys = new Set();
const stick = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
function moveVec() {
  let x = 0, z = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) z -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) z += 1;
  if (stick.id !== null) { x += stick.x; z += stick.y; }
  const n = Math.hypot(x, z);
  return n > 1 ? [x / n, z / n] : [x, z];
}
function moveMe(dt, t) {
  const p = G.players.get(G.you);
  if (!p || G.phase !== 'play' || !(p.state === ST.alive || p.state === ST.down)) return;
  const [mx, mz] = moveVec();
  const spd = (p.flags & 4) ? 0 : G.CH[p.ch].spd * (G.rules ? G.rules.spd[me.gear[2]] : 1) * (p.flags & 1 ? 0.4 : 1) * (p.flags & 8 ? G.haste : 1) * (p.state === ST.down ? 0.35 : 1);
  if (mx || mz) {
    [me.x, me.z] = resolve(me.x + mx * spd * dt, me.z + mz * spd * dt);
    p.walking = true;
    if (t > me.faceUntil && !(me.mouse && p.state === ST.alive)) me.f = Math.atan2(mx, mz);
  } else p.walking = false;
  if (me.mouse && p.state === ST.alive && t > me.faceUntil) me.f = Math.atan2(me.aimX - me.x, me.aimZ - me.z);
  p.rx = me.x; p.rz = me.z; p.f = me.f;
  if (t >= me.sendT) {
    me.sendT = t + 1 / 15;
    Net.send({ t: 'p', x: +me.x.toFixed(2), z: +me.z.toFixed(2), f: +me.f.toFixed(2), s: me.snap });
  }
}

// casting: k 0 = basic, 1 = Q, 2 = E. aim: a point on the ground, or null for "pick for me"
function autoAim(k) {
  const p = G.players.get(G.you);
  const a = G.CH[p.ch].kit[k];
  if (SELF.has(a.k)) return [me.x, me.z];
  const reach = a.rng || a.dist || 8;
  let best = null, bd = reach + 1.5;
  for (const q of G.players.values()) {
    if (q.team === p.team || !(q.state === ST.alive || q.state === ST.down) || !q.v) continue;
    const d = Math.hypot(q.rx - me.x, q.rz - me.z);
    if (d < bd) { bd = d; best = q; }
  }
  if (best) return [best.rx, best.rz];
  const d = a.k === 'lob' || a.k === 'puddle' ? reach * 0.6 : reach;
  return [me.x + Math.sin(me.f) * d, me.z + Math.cos(me.f) * d];
}
const SELF = new Set(['guard', 'heal', 'spin', 'rainbow', 'haste', 'relay', 'pull']);   // around yourself: no aiming
function cast(k, ax, az) {
  const p = G.players.get(G.you);
  if (!p || G.phase !== 'play' || p.state !== ST.alive) return false;
  const t = now();
  if (t < me.cd[k]) return false;
  if (k === 3 && (p.ult || 0) < G.ult) { if (ax !== undefined) toast(`${CH_INFO[p.ch].moves[3][0]}: 게이지가 다 차면 쓸 수 있어요 (${Math.floor((p.ult || 0) / G.ult * 100)}%)`); return false; }
  if (ax == null) [ax, az] = autoAim(k);
  const a = G.CH[p.ch].kit[k];
  me.cd[k] = t + a.cd;
  if (ax !== me.x || az !== me.z) { me.f = Math.atan2(ax - me.x, az - me.z); me.faceUntil = t + 0.35; }
  Net.send({ t: 'c', k, ax: +ax.toFixed(2), az: +az.toFixed(2) });
  if (k === 3) p.ult = 0;
  return true;
}

// ------------------------------------------------------------------------------------------ input
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.6), hit = new THREE.Vector3();
function groundAt(cx, cy) {
  ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.ray.intersectPlane(plane, hit) ? [hit.x, hit.z] : null;
}
let mouseDown = false;
function useTouch(on) {
  document.body.classList.toggle('touch', on);
  me.mouse = !on;
  $('#fs').hidden = !on || !document.documentElement.requestFullscreen;
}
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') {
    useTouch(true);
    if (stick.id === null && e.clientX < innerWidth * 0.55) {
      stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = stick.y = 0;
      const s = $('#stick'); s.style.left = `${e.clientX}px`; s.style.top = `${e.clientY}px`; s.classList.add('on');
      $('#stick i').style.transform = '';
      try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* not a live pointer */ }
    }
    return;
  }
  useTouch(false);
  if (e.button === 0) { mouseDown = true; try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* not a live pointer */ } }
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId === stick.id) {
    let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy;
    const d = Math.hypot(dx, dy), max = 52;
    if (d > max) { dx *= max / d; dy *= max / d; }
    stick.x = dx / max; stick.y = dy / max;
    if (Math.hypot(stick.x, stick.y) < 0.18) stick.x = stick.y = 0;
    $('#stick i').style.transform = `translate(${dx}px, ${dy}px)`;
    return;
  }
  if (e.pointerType !== 'touch') {
    const g = groundAt(e.clientX, e.clientY);
    if (g) { me.aimX = g[0]; me.aimZ = g[1]; }
  }
});
const endStick = (e) => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; $('#stick').classList.remove('on'); } };
canvas.addEventListener('pointerup', (e) => { endStick(e); if (e.pointerType !== 'touch' && e.button === 0) mouseDown = false; });
canvas.addEventListener('pointercancel', (e) => { endStick(e); mouseDown = false; });
addEventListener('blur', () => { keys.clear(); mouseDown = false; });
addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement) return;
  if (G.phase !== 'play') return;
  keys.add(e.code);
  if (!e.repeat && (e.code === 'KeyQ' || e.code === 'KeyE' || e.code === 'KeyR')) {
    if (document.body.classList.contains('touch')) useTouch(false);
    cast({ KeyQ: 1, KeyE: 2, KeyR: 3 }[e.code], me.aimX, me.aimZ);
  }
  if (!e.repeat && /^Digit[123]$/.test(e.code)) craft(+e.code.slice(5) - 1);
  if (e.code === 'Space') { e.preventDefault(); cast(0, me.mouse ? me.aimX : null, me.mouse ? me.aimZ : null); }
});
addEventListener('keyup', (e) => keys.delete(e.code));

// touch buttons: tap = the game aims for you, press and drag = aim yourself (release to use it).
// The basic attack keeps firing while held.
const aimFx = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }));
aimFx.rotation.x = -Math.PI / 2;
aimFx.visible = false;
const aimRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false }));
aimRing.rotation.x = -Math.PI / 2;
aimRing.visible = false;
scene.add(aimFx, aimRing);
const held = new Map();   // pointerId -> { k, ox, oy, dx, dy, el }
function heldAim(h) {
  const p = G.players.get(G.you);
  if (!p || !G.CH) return null;
  const d = Math.hypot(h.dx, h.dy);
  if (d < 16) return null;
  const a = G.CH[p.ch].kit[h.k];
  const ux = h.dx / d, uz = h.dy / d;
  const reach = a.rng || a.dist || 6;
  if (SELF.has(a.k)) return null;
  const far = a.k === 'lob' || a.k === 'puddle' ? reach * Math.min(1, d / 110) : reach;
  return [me.x + ux * far, me.z + uz * far];
}
document.querySelectorAll('.tb').forEach((b) => {
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    useTouch(true);
    try { b.setPointerCapture(e.pointerId); } catch (_) { /* not a live pointer */ }
    held.set(e.pointerId, { k: +b.dataset.k, ox: e.clientX, oy: e.clientY, dx: 0, dy: 0, el: b, t0: now() });
    b.classList.add('on');
  });
  b.addEventListener('pointermove', (e) => { const h = held.get(e.pointerId); if (h) { h.dx = e.clientX - h.ox; h.dy = e.clientY - h.oy; } });
  const up = (e, cancel) => {
    const h = held.get(e.pointerId);
    if (!h) return;
    held.delete(e.pointerId);
    b.classList.remove('on');
    if (cancel) return;
    const aim = heldAim(h);
    if (h.k === 0) { if (aim || now() - h.t0 < 0.25) cast(0, aim ? aim[0] : null, aim ? aim[1] : null); }
    else cast(h.k, aim ? aim[0] : null, aim ? aim[1] : null);
  };
  b.addEventListener('pointerup', (e) => up(e, false));
  b.addEventListener('pointercancel', (e) => up(e, true));
});
function inputTick() {
  if (G.phase !== 'play') { aimFx.visible = aimRing.visible = false; return; }
  if (mouseDown && me.mouse) cast(0, me.aimX, me.aimZ);
  let shown = false;
  for (const h of held.values()) {
    const aim = heldAim(h);
    if (h.k === 0 && !aim) { cast(0, null, null); continue; }
    if (h.k === 0 && aim) cast(0, aim[0], aim[1]);
    if (!aim) continue;
    const p = G.players.get(G.you);
    const a = G.CH[p.ch].kit[h.k];
    shown = true;
    if (a.k === 'lob' || a.k === 'puddle') {
      aimRing.visible = true; aimFx.visible = false;
      aimRing.position.set(aim[0], 0.12, aim[1]);
      aimRing.scale.setScalar(a.r);
    } else {
      aimRing.visible = false; aimFx.visible = true;
      const dx = aim[0] - me.x, dz = aim[1] - me.z, L = Math.hypot(dx, dz);
      aimFx.position.set(me.x + dx / 2, 0.11, me.z + dz / 2);
      aimFx.scale.set(0.5, L, 1);
      aimFx.rotation.z = Math.atan2(dx, dz) + Math.PI;
      aimFx.rotation.order = 'XYZ';
    }
  }
  if (!shown) aimFx.visible = aimRing.visible = false;
}
$('#fs').onclick = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); };
$('#spec').onclick = () => {
  const alive = [...G.players.values()].filter((p) => p.state === ST.alive || p.state === ST.down);
  if (!alive.length) return;
  const i = alive.findIndex((p) => p.id === G.spec);
  G.spec = alive[(i + 1) % alive.length].id;
};

// ------------------------------------------------------------------------------------------ drawing
const camAt = new THREE.Vector3();
let camInit = false;
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

function lerpAngle(a, b, k) { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * k; }
function placeOthers(t) {
  const rt = t - 0.11;
  for (const p of G.players.values()) {
    if (p.id === G.you || !p.buf.length) continue;
    const b = p.buf;
    let x = b[b.length - 1].x, z = b[b.length - 1].z, f = b[b.length - 1].f;
    for (let i = b.length - 1; i > 0; i--) {
      if (b[i - 1].t <= rt) {
        const a = b[i - 1], c = b[i], k = Math.min(1, Math.max(0, (rt - a.t) / Math.max(1e-3, c.t - a.t)));
        x = a.x + (c.x - a.x) * k; z = a.z + (c.z - a.z) * k; f = lerpAngle(a.f, c.f, k);
        break;
      }
      if (i === 1) { x = b[0].x; z = b[0].z; f = b[0].f; }
    }
    p.walking = Math.hypot(x - p.rx, z - p.rz) > 0.01;
    p.rx = x; p.rz = z; p.f = f;
  }
}
function drawChars(t, dt) {
  const mine = G.players.get(G.you);
  for (const p of G.players.values()) {
    const v = p.v;
    if (!v) continue;
    const vis = (G.phase === 'play' || G.phase === 'end') && (p.state === ST.alive || p.state === ST.down);
    v.g.visible = vis;
    v.lab.style.display = vis ? '' : 'none';
    if (!vis) continue;
    v.g.position.set(p.rx, 0, p.rz);
    v.g.rotation.y = p.f;
    v.walk += dt * (p.walking ? 11 : 0);
    const sw = p.walking ? Math.sin(v.walk) : 0;
    v.fl.position.z = sw * 0.14; v.fr.position.z = -sw * 0.14;
    const down = p.state === ST.down;
    v.pose.rotation.x = down ? 1.35 : 0;
    v.pose.position.y = down ? 0.25 : Math.abs(sw) * 0.05;
    v.hand.position.z = 0.12 + (p.swingT && t - p.swingT < 0.2 ? 0.25 : 0);
    v.hand.rotation.y = p.swingT && t - p.swingT < 0.2 ? -1.2 + (t - p.swingT) * 10 : 0;
    p.flash = Math.max(0, p.flash - dt);
    v.bodyMat.emissive.setRGB(p.flash > 0 ? 0.9 : 0, p.flash > 0 ? 0.9 : 0, p.flash > 0 ? 0.9 : 0);
    v.guard.visible = !!(p.flags & 2) && !(p.flags & 16);
    v.root.visible = !!(p.flags & 4);
    if (p.flags & 16) { v.spin += dt * 16; v.pose.rotation.y = v.spin; v.hand.position.z = 0.4; }
    else if (v.spin) { v.spin = 0; v.pose.rotation.y = 0; }
    if ((p.flags & 8) && p.walking && t > v.trailT) { v.trailT = t + 0.07; trail(p.rx, p.rz, p.rx, p.rz, 0xffe066); }
    const [sx, sy, ok] = screenOf(p.rx, down ? 1.1 : 2.45, p.rz);
    if (!ok) { v.lab.style.display = 'none'; continue; }
    v.lab.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -100%)`;
    const ally = mine && p.team === mine.team;
    v.lab.className = 'lab' + (p.id === G.you ? ' me' : '') + (ally ? ' ally' : '') + (down ? ' down' : '');
    const f = down ? p.extra / 100 : p.hp / maxHp(p);
    v.lab.children[1].firstChild.style.transform = `scaleX(${Math.max(0, Math.min(1, f))})`;
    if (down) v.lab.children[2].firstChild.style.transform = `scaleX(${p.revive / 100})`;
  }
}
function drawZone() {
  const z = G.zone;
  const on = G.phase === 'play' && z;
  zoneWall.visible = zoneNext.visible = zoneShade.visible = !!on;
  if (!on) return;
  const [cx, cz, r, tx, tz, tr, , mode] = z;
  zoneWall.position.set(cx, 3.5, cz);
  zoneWall.scale.set(Math.max(0.05, r), 1, Math.max(0.05, r));
  zoneShade.material.uniforms.c.value.set(cx, cz);
  zoneShade.material.uniforms.r.value = r;
  zoneNext.visible = mode !== 2 && tr < r - 0.2;
  zoneNext.position.set(tx, 0.08, tz);
  zoneNext.scale.set(Math.max(0.05, tr), Math.max(0.05, tr), 1);
}

let last = performance.now(), fpsN = 0, fpsT = 0, quality = 2;
function frame(ms) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (ms - last) / 1000);
  last = ms;
  const t = now();
  // slow tablet: shadows off, then fewer pixels
  fpsN++; fpsT += dt;
  if (fpsT > 3) {
    const fps = fpsN / fpsT;
    fpsN = 0; fpsT = 0;
    if (G.phase === 'play' && fps < 42 && quality > 0) {
      quality--;
      if (quality === 1) { renderer.shadowMap.enabled = false; scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); }
      else { pixelRatio = 1; renderer.setPixelRatio(1); resize(); }
    }
  }
  if (!G.built) { renderer.render(scene, camera); return; }
  inputTick();
  moveMe(dt, t);
  placeOthers(t);
  for (const [id, s] of G.shots) {
    s.x += s.vx * dt; s.z += s.vz * dt;
    s.left -= Math.hypot(s.vx, s.vz) * dt;
    s.mesh.position.set(s.x, 0.95, s.z);
    if (s.left < -1) { scene.remove(s.mesh); G.shots.delete(id); }
  }
  G.effects = G.effects.filter((e) => {
    const k = (t - e.t0) / e.dur;
    if (k >= 1) { e.end(); return false; }
    e.update(k);
    return true;
  });
  drawChars(t, dt);
  drawZone();
  for (const it of G.ground.values()) { it.mesh.position.y = 0.45 + Math.sin(t * 2.4 + it.ph) * 0.08; it.mesh.rotation.y = t * 1.2 + it.ph; }
  // the camera: follows you (or whoever you're watching); slowly circles the island in the room
  const mine = G.players.get(G.you);
  let fx = 0, fz = 0, dist = 1;
  if (G.phase === 'play' || G.phase === 'end') {
    let who = mine;
    if (!mine || !(mine.state === ST.alive || mine.state === ST.down)) {
      let s = G.players.get(G.spec);
      if (!s || !(s.state === ST.alive || s.state === ST.down)) {
        s = [...G.players.values()].find((p) => mine && p.team === mine.team && (p.state === ST.alive || p.state === ST.down))
          || [...G.players.values()].find((p) => p.state === ST.alive || p.state === ST.down);
        G.spec = s ? s.id : 0;
      }
      who = s;
    }
    if (who) { fx = who.id === G.you ? me.x : who.rx; fz = who.id === G.you ? me.z : who.rz; }
    if (!camInit) { camAt.set(fx, 0, fz); camInit = true; }
    camAt.x += (fx - camAt.x) * Math.min(1, dt * 8);
    camAt.z += (fz - camAt.z) * Math.min(1, dt * 8);
    dist = (camera.aspect < 1 ? 1.45 : camera.aspect < 1.4 ? 1.15 : 1) * 1.12;
    camera.position.set(camAt.x, 19 * dist, camAt.z + 13 * dist);
    camera.lookAt(camAt.x, 0, camAt.z);
  } else {
    camInit = false;
    const a = t * 0.06;
    camera.position.set(Math.sin(a) * 52, 34, Math.cos(a) * 52);
    camera.lookAt(0, 0, 0);
  }
  sun.position.set(camAt.x - 14, 32, camAt.z + 16);
  sun.target.position.set(camAt.x, 0, camAt.z);
  hud(t);
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);

// ------------------------------------------------------------------------------------------ home
const NAME_KEY = 'afterschool.name';
const nameIn = $('#name'), codeIn = $('#code');
nameIn.value = (() => { try { return localStorage.getItem(NAME_KEY) || ''; } catch (_) { return ''; } })() || Account.name || '';
if (qs.get('room')) codeIn.value = qs.get('room').toUpperCase().slice(0, 4);
function homeMsg(s, calm) { const el = $('#homeMsg'); el.textContent = s; el.style.color = calm ? 'var(--ink-2)' : ''; }
function myName() {
  const n = nameIn.value.trim();
  if (!n) { homeMsg('이름을 먼저 써 주세요.'); nameIn.focus(); return ''; }
  try { localStorage.setItem(NAME_KEY, n); } catch (_) { /* private mode */ }
  return n;
}
$('#make').onclick = () => { const n = myName(); if (n) Net.open({ t: 'hello', name: n, make: true, token: Account.token || undefined }); };
$('#join').onclick = () => {
  const n = myName();
  if (!n) return;
  const c = codeIn.value.trim().toUpperCase();
  if (c.length !== 4) { homeMsg('방 코드 4글자를 넣어 주세요.'); codeIn.focus(); return; }
  Net.open({ t: 'hello', name: n, code: c, token: Account.token || undefined });
};
codeIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#join').click(); });
nameIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') (codeIn.value.trim() ? $('#join') : $('#make')).click(); });
$('#leave').onclick = () => { Net.close(); goHome(); };
$('#copy').onclick = async () => {
  const link = `${location.origin}${location.pathname}?room=${G.code}`;
  try { await navigator.clipboard.writeText(link); toast('초대 링크를 복사했어요. 친구들에게 보내 주세요.'); }
  catch (_) { toast(`방 코드: ${G.code}`); }
};
function goHome() {
  G.phase = 'home';
  for (const p of G.players.values()) dropChar(p);
  G.players.clear();
  clearRound();
  G.zone = null;
  show('home');
  history.replaceState(null, '', location.pathname + (qs.get('server') ? `?server=${encodeURIComponent(qs.get('server'))}` : ''));
}
function toast(s) {
  const el = $('#toast');
  el.textContent = s;
  el.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove('on'), 2600);
}
if (matchMedia('(pointer: coarse)').matches) useTouch(true);
if (qs.get('server')) window.__arena = { G, me, renderer, scene, camera, THREE, makeChar, beam, ringFx, puddle, sun };   // a test server: let a test look inside
show('home');
