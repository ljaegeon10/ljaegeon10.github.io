// Pingstorm: aim once, and every ball you own pours out and pings around until it comes home.
// Blocks take as many hits as their number; each turn they come one row closer to the floor.
import { Account } from '../account.js';

const $ = (s) => document.querySelector(s);
const FONT = '"Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", sans-serif';
const W = 360, H = 560, COLS = 7, ROWS = 10, CS = W / COLS, GAP = 2.2, LAST = ROWS - 1;   // a block in the last row ends the run
const FLOOR = 526, BR = 5.2, SPEED = 600, PICK_R = 10, MIN_ANG = 0.13;
const UP = -Math.PI / 2;

const K = { best: 'pingstorm.best', run: 'pingstorm.run', mute: 'pingstorm.mute' };
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) { /* private mode */ } },
  json(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } },
};
const fmt = (n) => Math.round(n).toLocaleString('ko-KR');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rint = (n) => Math.floor(Math.random() * n);
const haptic = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (_) { /* not allowed */ } };
const solid = (q) => !!q && (q.k === 'b' || q.k === 'x');

// ------------------------------------------------------------------ sound: all of it made here, no files
const Sound = (() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  let ac = null, out = null, noise = null, muted = store.get(K.mute) === '1';
  const last = {};
  function wake() {
    if (!AC) return;
    if (!ac) {
      ac = new AC();
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -16; comp.ratio.value = 8;
      out = ac.createGain(); out.gain.value = muted ? 0 : 0.6;
      out.connect(comp); comp.connect(ac.destination);
      noise = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.6), ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  }
  const live = () => ac && !muted && ac.state === 'running';
  function tone(f, dur, { type = 'sine', vol = 0.25, to = 0, at = 0 } = {}) {
    if (!live()) return;
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.03);
  }
  function hiss(dur, { vol = 0.2, f = 1500, q = 1, at = 0 } = {}) {
    if (!live()) return;
    const t = ac.currentTime + at, s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(bp); bp.connect(g); g.connect(out); s.start(t, Math.random() * 0.3, dur + 0.03);
  }
  const PENTA = [0, 2, 4, 7, 9];
  const note = (i) => 196 * 2 ** ((PENTA[i % 5] + 12 * Math.floor(i / 5)) / 12);
  const ok = (k, gap) => { const n = performance.now(); if (n - (last[k] || 0) < gap) return false; last[k] = n; return true; };
  return {
    wake, tone, hiss, note, ok,
    get muted() { return muted; },
    setMuted(m) { muted = m; store.set(K.mute, m ? '1' : null); if (out) out.gain.value = m ? 0 : 0.6; },
  };
})();
const sfx = {
  launch() { Sound.hiss(0.18, { vol: 0.1, f: 900, q: 0.7 }); Sound.tone(300, 0.13, { to: 640, vol: 0.1 }); },
  hit() { if (Sound.ok('hit', 26)) Sound.tone(860 + Math.random() * 280, 0.035, { type: 'square', vol: 0.028 }); },
  brk(n) { if (Sound.ok('brk', 36)) { Sound.tone(Sound.note(Math.min(n + 2, 24)), 0.17, { type: 'triangle', vol: 0.2 }); Sound.hiss(0.04, { vol: 0.09, f: 3200 }); } },
  pick() { Sound.tone(Sound.note(12), 0.08, { type: 'triangle', vol: 0.15 }); Sound.tone(Sound.note(14), 0.13, { type: 'triangle', vol: 0.15, at: 0.06 }); },
  laser() { if (Sound.ok('laser', 70)) Sound.tone(1500, 0.1, { type: 'sawtooth', to: 320, vol: 0.06 }); },
  zap() { if (Sound.ok('zap', 55)) Sound.hiss(0.05, { vol: 0.11, f: 5200, q: 2 }); },
  boom() { Sound.tone(170, 0.4, { to: 40, vol: 0.42 }); Sound.hiss(0.3, { vol: 0.24, f: 600, q: 0.5 }); },
  land() { if (Sound.ok('land', 45)) Sound.tone(190, 0.04, { vol: 0.06 }); },
  step() { Sound.tone(150, 0.08, { to: 95, vol: 0.13 }); },
  arm() { Sound.tone(440, 0.08, { type: 'triangle', vol: 0.15 }); Sound.tone(880, 0.15, { type: 'triangle', vol: 0.15, at: 0.07 }); },
  storm() { Sound.hiss(0.55, { vol: 0.24, f: 2600, q: 0.6 }); Sound.tone(95, 0.6, { to: 45, vol: 0.34 }); },
  clear() { [7, 9, 11, 12, 14].forEach((n, i) => Sound.tone(Sound.note(n), 0.18, { type: 'triangle', vol: 0.17, at: 0.06 * i })); },
  warn() { Sound.tone(620, 0.07, { type: 'square', vol: 0.04 }); },
  over() { [0, 1, 2].forEach((i) => Sound.tone(330 / (1 + i * 0.26), 0.3, { type: 'triangle', vol: 0.2, at: i * 0.13 })); },
  record() { [5, 7, 9, 10, 12].forEach((n, i) => Sound.tone(Sound.note(n), 0.22, { type: 'triangle', vol: 0.2, at: 0.08 * i })); },
  ui() { Sound.tone(520, 0.05, { vol: 0.1 }); },
};

// ------------------------------------------------------------------ the run
let state = 'title';   // title | aim | fire | shift | ending | over
let grid = [], uid = 1;
let balls = [], count = 1, pending = 0, toFire = 0, fireT = 0, fireAng = UP, volleyT = 0, speedMul = 1, landed = 0;
let launchX = W / 2, nextX = null;
let round = 1, score = 0, shown = 0, combo = 0, bestCombo = 0, comboBump = 0;
let storm = 0, armed = false, stormOn = false;
let aim = null, keyAng = UP, aiming = false;
let shiftT = 1, deadNext = false, endT = 0;
let parts = [], texts = [], beams = [], arcs = [], rollers = [], drops = [], rings = [], booms = [];
let shake = 0, flash = 0, time = 0, paused = false, last = null;
let best = { score: 0, round: 0, combo: 0, ...(store.json(K.best) || {}) };

const emptyRow = () => Array(COLS).fill(null);
const cellOf = (k, hp = 0, heavy = false) => ({ k, hp, max: hp, heavy, id: uid++, flash: 0, pop: 1, used: false });
function shuffled(n) { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = rint(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// the row that comes in at the top on turn R: blocks worth R hits (some twice that), a ring, now and then a laser or a bomb.
// Early rows are thin and often carry a second ring, so the balls pile up fast; later rows are fuller and heavier.
function genRow(R) {
  const row = emptyRow(), cols = shuffled(COLS);
  let nb = R < 4 ? 2 : R < 10 ? 2 + rint(2) : R < 25 ? 3 + rint(2) : R < 50 ? 3 + rint(3) : 4 + rint(2);
  if (R >= 20 && Math.random() < Math.min(0.35, 0.1 + R * 0.004)) nb = 6;
  const heavy = R < 6 ? 0 : Math.min(0.4, 0.15 + R * 0.004);
  let i = 0;
  for (; i < nb; i++) {
    if (R >= 5 && Math.random() < 0.1) row[cols[i]] = cellOf('x', R);
    else if (Math.random() < heavy) row[cols[i]] = cellOf('b', R * 2, true);
    else row[cols[i]] = cellOf('b', R);
  }
  row[cols[i++]] = cellOf('+');
  if (R < 20 && i < COLS && Math.random() < 0.3) row[cols[i++]] = cellOf('+');
  if (R >= 4 && i < COLS && Math.random() < 0.2) row[cols[i++]] = cellOf(Math.random() < 0.5 ? 'h' : 'v');
  return row;
}

function clearFx() { parts = []; texts = []; beams = []; arcs = []; rollers = []; drops = []; rings = []; booms = []; }
function newGame() {
  grid = Array.from({ length: ROWS }, emptyRow);
  round = 1; score = shown = 0; count = 2; pending = 0; combo = 0; bestCombo = 0; storm = 0; armed = stormOn = false;
  balls = []; toFire = 0; launchX = W / 2; nextX = null; aim = null; keyAng = UP; shake = flash = 0; last = null; clearFx();
  grid[1] = genRow(1);
  begin();
}
function resume(run) {
  newGame();
  round = Math.max(1, run.round | 0); score = shown = run.score || 0; count = clamp(run.count | 0, 1, 9999);
  storm = clamp(run.storm || 0, 0, 1); bestCombo = run.bestCombo | 0; launchX = clamp(run.launchX || W / 2, BR + 6, W - BR - 6);
  grid = Array.from({ length: ROWS }, (_, r) => emptyRow().map((_, c) => {
    const q = run.grid && run.grid[r] && run.grid[r][c];
    if (!Array.isArray(q) || !'bx+hv'.includes(q[0]) || r === LAST) return null;
    const cell = cellOf(q[0], Math.max(0, q[1] | 0), !!q[3]);
    cell.max = Math.max(cell.hp, q[2] | 0); cell.pop = 0;
    return solid(cell) && cell.hp < 1 ? null : cell;
  }));
}
function begin() {
  state = 'aim';
  $('#title').hidden = true; $('#over').hidden = true;
  syncHud(true);
}
function saveRun() {
  if (state !== 'aim') return;
  store.set(K.run, JSON.stringify({ v: 1, round, score, count, storm, bestCombo, launchX: Math.round(launchX), grid: grid.map((row) => row.map((q) => (q ? [q.k, q.hp, q.max, q.heavy ? 1 : 0] : 0))) }));
}

// ------------------------------------------------------------------ aiming and the volley
// where a ball sent this way would go: the dots up to the first thing it hits, and a little past it
function trace(ang) {
  let x = launchX, y = FLOOR - BR, vx = Math.cos(ang), vy = Math.sin(ang), left = -1, since = 0;
  const dots = [];
  for (let i = 0; i < 900; i++) {
    x += vx * 2.5; y += vy * 2.5; since += 2.5;
    let hit = false;
    if (x < BR) { x = BR; vx = Math.abs(vx); hit = true; } else if (x > W - BR) { x = W - BR; vx = -Math.abs(vx); hit = true; }
    if (y < BR) { y = BR; vy = Math.abs(vy); hit = true; }
    if (y > FLOOR - BR && vy > 0) break;
    const c0 = Math.max(0, Math.floor((x - BR) / CS)), c1 = Math.min(COLS - 1, Math.floor((x + BR) / CS));
    const r0 = Math.max(0, Math.floor((y - BR) / CS)), r1 = Math.min(ROWS - 1, Math.floor((y + BR) / CS));
    let bd = BR * BR, hx = 0, hy = 0, any = false;
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      if (!solid(grid[r][c])) continue;
      const x0 = c * CS + GAP, y0 = r * CS + GAP, px = clamp(x, x0, x0 + CS - 2 * GAP), py = clamp(y, y0, y0 + CS - 2 * GAP);
      const d2 = (x - px) ** 2 + (y - py) ** 2;
      if (d2 < bd) { bd = d2; hx = px; hy = py; any = true; }
    }
    if (any) {
      const d = Math.sqrt(bd) || 1, ux = (x - hx) / d, uy = (y - hy) / d, vn = vx * ux + vy * uy;
      if (vn < 0) { vx -= 2 * vn * ux; vy -= 2 * vn * uy; }
      x = hx + ux * (BR + 0.01); y = hy + uy * (BR + 0.01); hit = true;
    }
    if (hit) { if (left >= 0) break; left = 100; dots.push({ x, y, big: true }); since = 0; }
    else if (since >= 13) { since = 0; dots.push({ x, y, big: false }); }
    if (left >= 0 && (left -= 2.5) <= 0) break;
  }
  return dots;
}
function setAim(a) { const ang = clamp(a, -Math.PI + MIN_ANG, -MIN_ANG); keyAng = ang; aim = { ang, dots: trace(ang) }; }
function aimAt(x, y) {
  const dy = y - (FLOOR - BR);
  if (dy > -16) { aim = null; return; }
  setAim(Math.atan2(dy, x - launchX));
}
function fire() {
  if (state !== 'aim' || !aim) return;
  state = 'fire'; toFire = count; fireT = 0; fireAng = aim.ang; volleyT = 0; speedMul = 1; combo = 0; landed = 0; nextX = null; pending = 0;
  stormOn = armed; armed = false; aim = null;
  if (stormOn) { storm = 0; flash = 0.5; shake = 8; sfx.storm(); haptic(40); } else sfx.launch();
  syncHud(true);
}
function fixSpeed(b) {
  const m = SPEED * 0.1;
  if (Math.abs(b.vy) < m) b.vy = b.vy < 0 ? -m : m;   // never a ball that only goes sideways
  const s = Math.hypot(b.vx, b.vy);
  b.vx *= SPEED / s; b.vy *= SPEED / s;
}
function land(b) {
  b.live = false; landed++;
  if (nextX === null) nextX = clamp(b.x, BR + 6, W - BR - 6);   // the first one home says where the next volley starts
  rollers.push({ x: b.x, y: FLOOR - BR, t: 0 });
  sfx.land();
}
function moveBall(b, h) {
  b.x += b.vx * h; b.y += b.vy * h;
  if (b.x < BR) { b.x = BR; b.vx = Math.abs(b.vx); } else if (b.x > W - BR) { b.x = W - BR; b.vx = -Math.abs(b.vx); }
  if (b.y < BR) { b.y = BR; b.vy = Math.abs(b.vy); }
  if (b.y >= FLOOR - BR && b.vy > 0) { land(b); return; }
  const c0 = Math.max(0, Math.floor((b.x - BR) / CS)), c1 = Math.min(COLS - 1, Math.floor((b.x + BR) / CS));
  const r0 = Math.max(0, Math.floor((b.y - BR) / CS)), r1 = Math.min(ROWS - 1, Math.floor((b.y + BR) / CS));
  // of the blocks it touches, the one it is deepest into (so a flat face wins over the corner of the block beside it)
  let bd = BR * BR, hr = -1, hc = 0, hx = 0, hy = 0, onLaser = 0;
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const q = grid[r][c];
    if (!q) continue;
    if (q.k === 'b' || q.k === 'x') {
      const x0 = c * CS + GAP, y0 = r * CS + GAP, px = clamp(b.x, x0, x0 + CS - 2 * GAP), py = clamp(b.y, y0, y0 + CS - 2 * GAP);
      const d2 = (b.x - px) ** 2 + (b.y - py) ** 2;
      if (d2 < bd) { bd = d2; hr = r; hc = c; hx = px; hy = py; }
    } else {
      const dx = b.x - (c + 0.5) * CS, dy = b.y - (r + 0.5) * CS;
      if (dx * dx + dy * dy >= (BR + PICK_R) ** 2) continue;
      if (q.k === '+') collect(r, c);
      else { onLaser = q.id; if (b.lz !== q.id) { b.lz = q.id; laser(r, c, q); } }
    }
  }
  if (!onLaser) b.lz = 0;
  if (hr < 0) return;
  let dx = b.x - hx, dy = b.y - hy, d = Math.sqrt(bd);
  if (d < 0.001) { dx = -b.vx; dy = -b.vy; d = Math.hypot(dx, dy) || 1; }   // inside it: back out the way it came
  const ux = dx / d, uy = dy / d, vn = b.vx * ux + b.vy * uy;
  if (vn < 0) { b.vx -= 2 * vn * ux; b.vy -= 2 * vn * uy; }
  b.x = hx + ux * (BR + 0.01); b.y = hy + uy * (BR + 0.01);
  fixSpeed(b);
  sfx.hit();
  if (parts.length < 260) parts.push({ x: b.x, y: b.y, vx: ux * 60 + (Math.random() - 0.5) * 80, vy: uy * 60 + (Math.random() - 0.5) * 80, t: 0, life: 0.18, s: 1.6, col: stormOn ? '255,228,92' : '190,235,255', sq: false, rot: 0, vr: 0 });
  damage(hr, hc, 1);
  if (stormOn) zap(hr, hc);
}

function damage(r, c, n) {
  const q = grid[r][c];
  if (!solid(q)) return;
  const d = Math.min(n, q.hp);
  q.hp -= d; q.flash = 1; score += d;
  if (q.hp <= 0) destroy(r, c, q);
}
function destroy(r, c, q) {
  grid[r][c] = null; combo++; comboBump = 1;
  if (combo > bestCombo) bestCombo = combo;
  score += 10 * Math.min(combo, 50);
  storm = Math.min(1, storm + (stormOn ? 0.015 : 0.05));
  const x = (c + 0.5) * CS, y = (r + 0.5) * CS, col = q.k === 'x' ? '255,138,76' : hsl2rgb(hueOf(q.max), 0.86, 0.62);
  for (let i = 0; i < 8 && parts.length < 420; i++) {
    const a = Math.random() * 6.283, v = 70 + Math.random() * 190;
    parts.push({ x: x + (Math.random() - 0.5) * 20, y: y + (Math.random() - 0.5) * 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, life: 0.4 + Math.random() * 0.35, s: 3 + Math.random() * 4, col, sq: true, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 16 });
  }
  rings.push({ x, y, r: 12, max: 38, t: 0, life: 0.26, col });
  shake = Math.max(shake, 2.6);
  sfx.brk(combo); haptic(7);
  if (q.k === 'x') booms.push([r, c, q.max]);
  $('#score').classList.remove('bump'); void $('#score').offsetWidth; $('#score').classList.add('bump');
}
// a bomb takes its own number off each of the eight around it
function explode(r, c, dmg) {
  const x = (c + 0.5) * CS, y = (r + 0.5) * CS;
  rings.push({ x, y, r: 16, max: CS * 1.75, t: 0, life: 0.4, col: '255,170,90', w: 7 });
  for (let i = 0; i < 26 && parts.length < 420; i++) {
    const a = Math.random() * 6.283, v = 120 + Math.random() * 300;
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.3 + Math.random() * 0.4, s: 2 + Math.random() * 3, col: Math.random() < 0.5 ? '255,200,120' : '255,120,70', sq: false, rot: 0, vr: 0 });
  }
  shake = Math.max(shake, 11); flash = Math.max(flash, 0.3); sfx.boom(); haptic(30);
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const rr = r + dr, cc = c + dc;
    if ((dr || dc) && rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) damage(rr, cc, dmg);
  }
}
function laser(r, c, q) {
  q.used = true; q.flash = 1;
  if (q.k === 'h') { for (let cc = 0; cc < COLS; cc++) damage(r, cc, 1); if (beams.length < 10) beams.push({ h: true, p: (r + 0.5) * CS, t: 0 }); }
  else { for (let rr = 0; rr < ROWS; rr++) damage(rr, c, 1); if (beams.length < 10) beams.push({ h: false, p: (c + 0.5) * CS, t: 0 }); }
  sfx.laser();
}
function collect(r, c) {
  const x = (c + 0.5) * CS, y = (r + 0.5) * CS;
  grid[r][c] = null; pending++;
  rings.push({ x, y, r: 8, max: 26, t: 0, life: 0.3, col: '143,230,255' });
  drops.push({ x, y, vy: -130 });
  texts.push({ x, y: y - 6, t: 0, life: 0.7, s: 15, text: '+1', c: '#8fe6ff' });
  sfx.pick(); haptic(10);
}
// storm: whatever a ball hits passes a spark to two blocks nearby
function zap(r, c) {
  const near = [];
  for (let rr = Math.max(0, r - 2); rr <= Math.min(ROWS - 1, r + 2); rr++) for (let cc = Math.max(0, c - 2); cc <= Math.min(COLS - 1, c + 2); cc++) {
    if ((rr !== r || cc !== c) && solid(grid[rr][cc])) near.push([rr, cc]);
  }
  for (let i = 0; i < 2 && near.length; i++) {
    const [rr, cc] = near.splice(rint(near.length), 1)[0];
    if (arcs.length < 28) arcs.push({ x0: (c + 0.5) * CS, y0: (r + 0.5) * CS, x1: (cc + 0.5) * CS, y1: (rr + 0.5) * CS, t: 0 });
    damage(rr, cc, 1);
  }
  sfx.zap();
}
function recall() {
  if (state !== 'fire' || volleyT < 0.8) return;
  toFire = 0;
  if (nextX === null) nextX = launchX;
  for (const b of balls) if (b.live) { b.live = false; landed++; rollers.push({ x: b.x, y: b.y, t: 0 }); }
  sfx.ui();
}
function endVolley() {
  balls = [];
  if (nextX !== null) launchX = nextX;
  if (pending) { count += pending; texts.push({ x: clamp(launchX, 40, W - 40), y: FLOOR - 26, t: 0, life: 1, s: 16, text: `공 +${pending}`, c: '#8fe6ff' }); pending = 0; }
  stormOn = false;
  let any = false;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const q = grid[r][c];
    if (q && q.used) { grid[r][c] = null; rings.push({ x: (c + 0.5) * CS, y: (r + 0.5) * CS, r: 6, max: 20, t: 0, life: 0.25, col: '255,228,92' }); }
    else if (solid(q)) any = true;
  }
  if (!any && round > 1) {
    const bonus = 50 * round;
    score += bonus; flash = Math.max(flash, 0.35); sfx.clear();
    texts.push({ x: W / 2, y: 230, t: 0, life: 1.4, s: 28, text: `싹쓸이 +${fmt(bonus)}`, c: '#ffe45c' });
  }
  // everything comes down a row, and a new row comes in
  round++;
  for (let r = ROWS - 1; r >= 2; r--) grid[r] = grid[r - 1];
  grid[1] = genRow(round);
  deadNext = false;
  for (let c = 0; c < COLS; c++) { const q = grid[LAST][c]; if (solid(q)) deadNext = true; else grid[LAST][c] = null; }
  shiftT = 0; state = 'shift'; sfx.step();
  syncHud(true);
}
function gameOver() {
  state = 'ending'; endT = 1.1; aim = null; armed = false; shake = 16; flash = 0.35;
  store.set(K.run, null);
  sfx.over(); haptic(60);
}
function showOver() {
  state = 'over';
  const rec = score > best.score;
  last = { score, round, combo: bestCombo, balls: count };
  best = { score: Math.max(best.score, score), round: Math.max(best.round, round), combo: Math.max(best.combo, bestCombo) };
  store.set(K.best, JSON.stringify(best));
  if (rec) sfx.record();
  $('#over-score').textContent = fmt(score);
  $('#over-new').hidden = !rec;
  $('#over-sub').textContent = `${round}라운드, 공 ${count}개${bestCombo > 1 ? `, 최대 콤보 ${bestCombo}` : ''}`;
  $('#over').hidden = false;
  syncHud(true);
  submitLast();
}

function tick(dt) {
  time += dt;
  if (state === 'fire') {
    volleyT += dt;
    speedMul = volleyT > 15 ? 4 : volleyT > 9 ? 3 : volleyT > 4 ? 2 : 1;   // a long volley hurries itself up
    const sdt = dt * speedMul;
    fireT -= sdt;
    while (toFire > 0 && fireT <= 0) {
      toFire--; fireT += 0.055;
      balls.push({ x: launchX, y: FLOOR - BR, vx: Math.cos(fireAng) * SPEED, vy: Math.sin(fireAng) * SPEED, live: true, lz: 0 });
    }
    const steps = Math.max(1, Math.ceil(SPEED * sdt / 3.4)), h = sdt / steps;
    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < balls.length; i++) { const b = balls[i]; if (b.live) moveBall(b, h); }
      while (booms.length) { const [r, c, d] = booms.shift(); explode(r, c, d); }
    }
    if (toFire === 0 && !balls.some((b) => b.live)) endVolley();
  } else if (state === 'shift') {
    shiftT += dt / 0.26;
    if (shiftT >= 1) {
      shiftT = 1;
      if (deadNext) gameOver();
      else { state = 'aim'; saveRun(); syncHud(true); if (keys.left || keys.right) setAim(keyAng); }
    }
  } else if (state === 'aim') {
    if (keys.left || keys.right) setAim(keyAng + ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) * 1.3 * dt);
    if (grid[LAST - 1].some(solid) && Sound.ok('warn', 900)) sfx.warn();
  } else if (state === 'ending') { endT -= dt; if (endT <= 0) showOver(); }

  for (const row of grid) for (const q of row) if (q) { if (q.flash > 0) q.flash = Math.max(0, q.flash - dt * 7); if (q.pop > 0) q.pop = Math.max(0, q.pop - dt / 0.3); }
  for (const p of parts) { p.t += dt; if (p.sq) p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; }
  for (const d of drops) { d.vy += 1500 * dt; d.y += d.vy * dt; }
  for (const o of [rings, texts, beams, arcs, rollers]) for (const e of o) e.t += dt;
  if (parts.length) parts = parts.filter((p) => p.t < p.life);
  if (rings.length) rings = rings.filter((e) => e.t < e.life);
  if (texts.length) texts = texts.filter((e) => e.t < e.life);
  if (beams.length) beams = beams.filter((e) => e.t < 0.16);
  if (arcs.length) arcs = arcs.filter((e) => e.t < 0.1);
  if (rollers.length) rollers = rollers.filter((e) => e.t < 0.24);
  if (drops.length) drops = drops.filter((d) => d.y < FLOOR - 4);
  comboBump = Math.max(0, comboBump - dt * 6);
  shake *= Math.exp(-dt * 10); flash = Math.max(0, flash - dt * 2.4);
  syncHud(false);
}

// ------------------------------------------------------------------ drawing
const view = $('#view'), ctx = view.getContext('2d');
let S = 1, DPR = 1, backdrop = null, halo = null;

function hueOf(hp) { return 190 + clamp(hp / Math.max(6, round * 1.7), 0, 1) * 190; }   // few hits left: cyan; many: through violet to orange
function hsl2rgb(h, s, l) {
  h = (h % 360) / 30;
  const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return `${f(0)},${f(8)},${f(4)}`;
}
function rr(g, x, y, w, h, r) {
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, w, h, r);
  else { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
}
function resize() {
  const st = $('#stage').getBoundingClientRect();
  S = Math.max(0.3, Math.min(st.width / W, st.height / H));
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  view.style.width = W * S + 'px'; view.style.height = H * S + 'px';
  view.width = Math.round(W * S * DPR); view.height = Math.round(H * S * DPR);
  document.documentElement.style.setProperty('--playw', W * S + 'px');
  const k = S * DPR;
  backdrop = document.createElement('canvas'); backdrop.width = view.width; backdrop.height = view.height;
  const g = backdrop.getContext('2d'); g.scale(k, k);
  let grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, '#0c1a38'); grd.addColorStop(0.6, '#081024'); grd.addColorStop(1, '#050913');
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(160,210,255,.1)';
  for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) { g.beginPath(); g.arc(c * CS, r * CS, 1, 0, 7); g.fill(); }
  grd = g.createLinearGradient(0, FLOOR - 70, 0, FLOOR);
  grd.addColorStop(0, 'rgba(70,205,255,0)'); grd.addColorStop(1, 'rgba(70,205,255,.1)');
  g.fillStyle = grd; g.fillRect(0, FLOOR - 70, W, 70);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, FLOOR, W, H - FLOOR);
  g.fillStyle = 'rgba(143,230,255,.55)'; g.fillRect(0, FLOOR, W, 1.5);
  halo = document.createElement('canvas'); halo.width = halo.height = Math.ceil(40 * k);
  const hg = halo.getContext('2d'); hg.scale(k, k);
  grd = hg.createRadialGradient(20, 20, 2, 20, 20, 20);
  grd.addColorStop(0, 'rgba(255,255,255,.55)'); grd.addColorStop(0.35, 'rgba(150,220,255,.22)'); grd.addColorStop(1, 'rgba(150,220,255,0)');
  hg.fillStyle = grd; hg.fillRect(0, 0, 40, 40);
}

function drawCells(now) {
  const off = state === 'shift' ? -(1 - (1 - (1 - shiftT) ** 3)) * CS : 0;
  const dying = state === 'ending' ? 0.3 + 0.3 * Math.sin(now / 60) ** 2 : 0;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const q = grid[r][c];
    if (!q) continue;
    const cx = (c + 0.5) * CS, cy = (r + 0.5) * CS + (r >= 2 ? off : 0);
    let sc = 1 + q.flash * 0.07;
    if (q.pop > 0) { const t = 1 - q.pop; sc *= Math.max(0.01, 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2); }
    if (q.k === 'b' || q.k === 'x') {
      const s = (CS - 2 * GAP) * sc, x = cx - s / 2, y = cy - s / 2;
      if (q.k === 'b') {
        const h = hueOf(q.hp) % 360, l = 60 + 12 * Math.max(0, 1 - Math.abs(h - 245) / 60);
        ctx.fillStyle = `hsl(${h} 86% ${l}%)`; rr(ctx, x, y, s, s, 8); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.17)'; rr(ctx, x + 3, y + 3, s - 6, s * 0.34, 5); ctx.fill();
        if (q.heavy) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; rr(ctx, x + 3.5, y + 3.5, s - 7, s - 7, 5.5); ctx.stroke(); }
        ctx.fillStyle = '#08142a';
      } else {
        ctx.fillStyle = '#170d22'; rr(ctx, x, y, s, s, 8); ctx.fill();
        const grd = ctx.createRadialGradient(cx, cy, 2, cx, cy, s * 0.5);
        grd.addColorStop(0, `rgba(255,138,76,${0.55 + 0.25 * Math.sin(now / 160 + q.id)})`); grd.addColorStop(1, 'rgba(255,138,76,0)');
        ctx.fillStyle = grd; rr(ctx, x, y, s, s, 8); ctx.fill();
        ctx.strokeStyle = '#ff8a4c'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.lineDashOffset = -now / 60;
        rr(ctx, x + 1.5, y + 1.5, s - 3, s - 3, 7); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
        ctx.fillStyle = '#fff1e2';
      }
      ctx.font = `800 ${(q.hp >= 1000 ? 12.5 : q.hp >= 100 ? 15.5 : 19) * sc}px ${FONT}`;
      ctx.fillText(String(q.hp), cx, cy + 1);
      if (q.flash > 0.02) { ctx.fillStyle = `rgba(255,255,255,${q.flash * 0.65})`; rr(ctx, x, y, s, s, 8); ctx.fill(); }
      if (dying) { ctx.fillStyle = `rgba(255,50,70,${dying})`; rr(ctx, x, y, s, s, 8); ctx.fill(); }
      else if (r === LAST - 1 && (state === 'aim' || state === 'shift')) {
        ctx.strokeStyle = `rgba(255,70,90,${0.4 + 0.6 * Math.sin(now / 110) ** 2})`; ctx.lineWidth = 3; rr(ctx, x - 1, y - 1, s + 2, s + 2, 9); ctx.stroke();
      }
    } else if (q.k === '+') {
      const p = (1 + 0.12 * Math.sin(now / 180 + q.id)) * sc;
      ctx.strokeStyle = '#8fe6ff'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(cx, cy, 8.5 * p, 0, 7); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 3.6 * sc, 0, 7); ctx.fill();
    } else {
      const a = CS * 0.44 * sc, d = 7.5 * sc * (1 + q.flash * 0.4);
      ctx.strokeStyle = 'rgba(255,228,92,.6)'; ctx.lineWidth = 1.5; ctx.setLineDash([2, 4]);
      ctx.beginPath(); if (q.k === 'h') { ctx.moveTo(cx - a, cy); ctx.lineTo(cx + a, cy); } else { ctx.moveTo(cx, cy - a); ctx.lineTo(cx, cy + a); } ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = q.used ? '#fff' : '#ffe45c';
      ctx.beginPath(); ctx.moveTo(cx, cy - d); ctx.lineTo(cx + d, cy); ctx.lineTo(cx, cy + d); ctx.lineTo(cx - d, cy); ctx.closePath(); ctx.fill();
    }
  }
}
function ballAt(x, y, a = 1) {
  ctx.globalAlpha = a;
  ctx.fillStyle = stormOn ? '#fff3a8' : '#ffffff'; ctx.beginPath(); ctx.arc(x, y, BR, 0, 7); ctx.fill();
  ctx.globalAlpha = 1;
}

function draw(now) {
  const k = S * DPR;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(backdrop, 0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.save();
  if (shake > 0.3) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

  if (state === 'fire' && combo >= 2) {   // the count of blocks broken this volley, big and faint behind everything
    ctx.globalAlpha = 0.09 + 0.2 * comboBump;
    ctx.fillStyle = stormOn ? '#ffe45c' : '#8fe6ff';
    ctx.font = `900 ${150 * (1 + 0.12 * comboBump)}px ${FONT}`; ctx.fillText(String(combo), W / 2, 300);
    ctx.font = `800 20px ${FONT}`; ctx.fillText('COMBO', W / 2, 388);
    ctx.globalAlpha = 1;
  }
  drawCells(now);

  if (aim && state === 'aim') {
    const n = aim.dots.length;
    for (let i = 0; i < n; i++) {
      const d = aim.dots[i];
      ctx.globalAlpha = 0.95 - 0.6 * i / n;
      if (d.big) { ctx.strokeStyle = armed ? '#ffe45c' : '#fff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(d.x, d.y, BR, 0, 7); ctx.stroke(); }
      else { ctx.fillStyle = armed ? '#ffe45c' : '#fff'; ctx.beginPath(); ctx.arc(d.x, d.y, 2.2, 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }

  ctx.globalCompositeOperation = 'lighter';
  for (const b of beams) {
    const q = b.t / 0.16, w = 12 * (1 - q);
    ctx.fillStyle = `rgba(255,228,92,${0.5 * (1 - q)})`;
    if (b.h) ctx.fillRect(0, b.p - w, W, w * 2); else ctx.fillRect(b.p - w, 0, w * 2, FLOOR);
    ctx.fillStyle = `rgba(255,255,255,${0.9 * (1 - q)})`;
    if (b.h) ctx.fillRect(0, b.p - w * 0.25, W, w * 0.5); else ctx.fillRect(b.p - w * 0.25, 0, w * 0.5, FLOOR);
  }
  ctx.strokeStyle = stormOn ? 'rgba(255,228,92,.45)' : 'rgba(150,220,255,.4)'; ctx.lineWidth = BR * 1.5; ctx.lineCap = 'round';
  ctx.beginPath();
  for (const b of balls) if (b.live) { ctx.moveTo(b.x - b.vx * 0.028, b.y - b.vy * 0.028); ctx.lineTo(b.x, b.y); }
  ctx.stroke(); ctx.lineCap = 'butt';
  for (const b of balls) if (b.live) ctx.drawImage(halo, b.x - 20, b.y - 20, 40, 40);
  for (const a of arcs) {
    ctx.strokeStyle = `rgba(255,240,150,${1 - a.t / 0.1})`; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(a.x0, a.y0);
    const nx = -(a.y1 - a.y0), ny = a.x1 - a.x0, len = Math.hypot(nx, ny) || 1;
    for (let i = 1; i < 5; i++) { const j = (Math.random() - 0.5) * 22 / len; ctx.lineTo(a.x0 + (a.x1 - a.x0) * i / 5 + nx * j, a.y0 + (a.y1 - a.y0) * i / 5 + ny * j); }
    ctx.lineTo(a.x1, a.y1); ctx.stroke();
  }
  for (const r of rings) {
    const q = r.t / r.life, e = 1 - (1 - q) ** 3;
    ctx.strokeStyle = `rgba(${r.col},${(1 - q) * 0.8})`; ctx.lineWidth = (r.w || 3) * (1 - q * 0.7);
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r + (r.max - r.r) * e, 0, 7); ctx.stroke();
  }
  for (const p of parts) {
    const q = p.t / p.life;
    ctx.fillStyle = `rgba(${p.col},${(1 - q) * 0.95})`;
    if (p.sq) { const s = p.s * (1 - q * 0.5); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-s / 2, -s / 2, s, s); ctx.restore(); }
    else { ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (1 - q * 0.6), 0, 7); ctx.fill(); }
  }
  ctx.globalCompositeOperation = 'source-over';

  for (const b of balls) if (b.live) ballAt(b.x, b.y);
  for (const d of drops) { ctx.fillStyle = '#8fe6ff'; ctx.beginPath(); ctx.arc(d.x, d.y, BR * 0.85, 0, 7); ctx.fill(); }
  const home = nextX === null ? launchX : nextX, hy = FLOOR - BR;
  for (const o of rollers) { const q = 1 - (1 - o.t / 0.24) ** 2; ballAt(o.x + (home - o.x) * q, o.y + (hy - o.y) * q, 0.9); }
  // the launcher, and how many balls wait there
  ctx.font = `800 13px ${FONT}`;
  const label = (x, n) => { ctx.fillStyle = 'rgba(222,236,255,.8)'; ctx.fillText(`×${n}`, clamp(x, 16, W - 16), FLOOR + 17); };
  if (state === 'fire') {
    if (toFire > 0) { ballAt(launchX, hy); label(launchX, toFire); }
    if (nextX !== null) { ballAt(nextX, hy, toFire > 0 ? 0.6 : 1); if (toFire === 0 || Math.abs(nextX - launchX) > 30) label(nextX, landed); }
  } else if (state !== 'title' && state !== 'over') {
    if (state === 'aim') {
      const p = 0.5 + 0.5 * Math.sin(now / 260);
      ctx.strokeStyle = armed ? `rgba(255,228,92,${0.5 + 0.5 * p})` : `rgba(143,230,255,${0.25 + 0.4 * p})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(launchX, hy, BR + 4 + p * 3, 0, 7); ctx.stroke();
    }
    ballAt(launchX, hy); label(launchX, count);
  }
  for (const f of texts) {
    const q = f.t / f.life, sc = q < 0.14 ? 0.6 + q / 0.14 * 0.55 : 1.15 - Math.min(0.15, (q - 0.14) * 0.6);
    ctx.globalAlpha = q < 0.7 ? 1 : 1 - (q - 0.7) / 0.3;
    ctx.font = `900 ${f.s * sc}px ${FONT}`;
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(4,10,24,.8)'; ctx.strokeText(f.text, f.x, f.y - q * 30);
    ctx.fillStyle = f.c; ctx.fillText(f.text, f.x, f.y - q * 30);
  }
  ctx.globalAlpha = 1;
  if (state === 'fire' && speedMul > 1) { ctx.font = `800 13px ${FONT}`; ctx.fillStyle = 'rgba(255,228,92,.85)'; ctx.textAlign = 'right'; ctx.fillText(`빨리 감기 ×${speedMul}`, W - 10, 14); ctx.textAlign = 'center'; }
  ctx.restore();
  if (flash > 0.01) { ctx.fillStyle = `rgba(${stormOn ? '255,240,170' : '200,235,255'},${flash * 0.45})`; ctx.fillRect(0, 0, W, H); }
}

// ------------------------------------------------------------------ the numbers around the canvas
const hud = { key: '' };
function syncHud(force) {
  shown += (score - shown) * 0.25; if (Math.abs(score - shown) < 1) shown = score;
  const canArm = storm >= 1 && (state === 'aim' || state === 'shift'), canRecall = state === 'fire' && volleyT >= 0.8;
  const key = [Math.round(shown), round, Math.max(best.score, score), Math.floor(storm * 100), canArm, armed, stormOn, canRecall].join('|');
  if (!force && key === hud.key) return;
  hud.key = key;
  $('#score').textContent = fmt(shown); $('#round').textContent = String(round); $('#best').textContent = fmt(Math.max(best.score, score));
  const el = $('#storm');
  el.style.setProperty('--p', String(stormOn ? 1 : storm));
  el.classList.toggle('ready', canArm && !armed); el.classList.toggle('armed', armed); el.classList.toggle('on', stormOn);
  el.disabled = !canArm;
  $('#storm-tip').textContent = stormOn ? '번개가 치는 중' : armed ? '장전됨, 쏘면 번개' : canArm ? '눌러서 장전' : storm >= 1 ? '다음 차례에 장전' : storm > 0 ? `${Math.floor(storm * 100)}%` : '블록을 부수면 차올라요';
  $('#recall').disabled = !canRecall;
}
const ICON = {
  on: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  off: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="m16 9.5 5 5m0-5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
};
function renderMute() {
  const b = $('#mute');
  b.innerHTML = Sound.muted ? ICON.off : ICON.on;
  b.setAttribute('aria-pressed', String(Sound.muted)); b.setAttribute('aria-label', Sound.muted ? '소리 켜기' : '소리 끄기');
}

// ------------------------------------------------------------------ the account: scores go to the library's ranking
function renderAcct() {
  const el = $('#acct');
  if (Account.signedIn) el.innerHTML = `<span><b>${esc(Account.name)}</b> 계정으로 순위에 기록돼요.</span>`;
  else {
    el.innerHTML = '<span>로그인하면 점수가 순위에 올라가요.</span><button type="button" id="acct-in">로그인</button>';
    $('#acct-in').addEventListener('click', () => Account.open());
  }
}
function renderRank(j, note) {
  const el = $('#rank');
  if (!Account.signedIn) {
    el.innerHTML = '<p><span>로그인하면 이 점수가 순위에 올라가요.</span><button type="button" id="rank-in">로그인</button></p>';
    $('#rank-in').addEventListener('click', () => Account.open());
    return;
  }
  if (!j) { el.innerHTML = `<p><span>${esc(note)}</span></p>`; return; }
  const row = (r) => `<li class="${r.me ? 'me' : ''}"><span class="n">${r.rank}</span><span class="who">${esc(r.name)}</span><span class="v">${fmt(r.value)}</span></li>`;
  let html = j.rows.slice(0, 5).map(row).join('');
  if (j.mine && j.mine.rank > 5) html += `<li class="gap">⋯</li>${row(j.mine)}`;
  el.innerHTML = html ? `<ol>${html}</ol>` : '<p><span>아직 순위에 오른 사람이 없어요.</span></p>';
}
async function submitLast() {
  if (!last) return;
  if (!Account.signedIn) return renderRank(null);
  renderRank(null, '순위를 불러오는 중…');
  let j = last.score > 0 ? await Account.submit('pingstorm', 'score', last.score, { round: last.round, combo: last.combo }) : null;
  if (last.round > 1) Account.submit('pingstorm', 'round', last.round, { balls: last.balls });
  if (!j) { try { j = await Account.board('pingstorm', 'score', 5); } catch (_) { j = null; } }
  if (state !== 'over') return;
  if (j) renderRank(j); else renderRank(null, '지금은 순위 서버에 연결할 수 없어요. 최고 기록은 이 기기에 남아 있고, 다음에 다시 보내요.');
}
// this browser's best goes up whenever there is an account to put it under (the server keeps the higher one)
function sendBest() {
  if (!Account.signedIn) return;
  if (best.score > 0) Account.submit('pingstorm', 'score', best.score, { round: best.round, combo: best.combo });
  if (best.round > 1) Account.submit('pingstorm', 'round', best.round, {});
}
Account.onChange(() => { renderAcct(); sendBest(); if (state === 'over') submitLast(); });

// ------------------------------------------------------------------ input
const keys = { left: false, right: false };
const stage = $('#stage');
const toXY = (e) => { const b = view.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H]; };
stage.addEventListener('pointerdown', (e) => {
  Sound.wake();
  if (state === 'ending') { endT = 0; return; }
  if (state !== 'aim') return;
  aiming = true;
  try { stage.setPointerCapture(e.pointerId); } catch (_) { /* a made-up pointer */ }
  aimAt(...toXY(e)); e.preventDefault();
});
stage.addEventListener('pointermove', (e) => { if (state === 'aim' && (aiming || e.pointerType === 'mouse')) aimAt(...toXY(e)); });
stage.addEventListener('pointerup', (e) => { if (!aiming) return; aiming = false; if (state === 'aim') { aimAt(...toXY(e)); fire(); } });
stage.addEventListener('pointercancel', () => { aiming = false; aim = null; });
stage.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !aiming) aim = null; });
stage.addEventListener('contextmenu', (e) => e.preventDefault());

function toggleStorm() {
  if (storm < 1 || (state !== 'aim' && state !== 'shift')) return;
  armed = !armed; sfx.arm(); haptic(12); syncHud(true);
}
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, textarea')) return;
  if (document.querySelector('.acct-back')) return;
  Sound.wake();
  const k = e.key;
  if (k === 'm' || k === 'M') { Sound.setMuted(!Sound.muted); renderMute(); return; }
  if (state === 'title') { if (k === 'Enter' || k === ' ') { e.preventDefault(); $('#start').click(); } return; }
  if (state === 'over') { if (k === 'Enter' || k === ' ') { e.preventDefault(); $('#again').click(); } return; }
  if (state === 'ending') { endT = 0; return; }
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') { keys.left = true; e.preventDefault(); }
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') { keys.right = true; e.preventDefault(); }
  else if ((k === ' ' || k === 'Enter' || k === 'ArrowUp') && !e.repeat) { e.preventDefault(); if (state === 'aim') { if (aim) fire(); else setAim(keyAng); } }
  else if (k === 's' || k === 'S' || k === 'Shift') toggleStorm();
  else if (k === 'r' || k === 'R' || k === 'ArrowDown') recall();
});
addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
});

$('#storm').addEventListener('click', () => { Sound.wake(); toggleStorm(); });
$('#recall').addEventListener('click', () => { Sound.wake(); recall(); });
$('#mute').addEventListener('click', () => { Sound.wake(); Sound.setMuted(!Sound.muted); renderMute(); if (!Sound.muted) sfx.ui(); });
const savedRun = () => { const run = store.json(K.run); return run && run.v === 1 && Array.isArray(run.grid) ? run : null; };
$('#start').addEventListener('click', () => { Sound.wake(); sfx.ui(); const run = savedRun(); if (run) resume(run); else newGame(); });
$('#fresh').addEventListener('click', () => { Sound.wake(); sfx.ui(); store.set(K.run, null); newGame(); });
$('#again').addEventListener('click', () => { Sound.wake(); sfx.ui(); newGame(); });

addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 200));
document.addEventListener('visibilitychange', () => { paused = document.hidden; keys.left = keys.right = false; });

// ------------------------------------------------------------------ go
let lastT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0);
  lastT = now;
  if (paused) return;
  tick(dt);
  draw(now);
}

// behind the title card: a board as it looks a few turns in
grid = Array.from({ length: ROWS }, emptyRow);
round = 9;
for (let r = 1; r <= 4; r++) { grid[r] = genRow(10 - r); for (const q of grid[r]) if (q) { q.pop = 0; if (solid(q)) q.hp = Math.max(1, q.hp - rint(6)); } }
if (savedRun()) { $('#start').textContent = '이어하기'; $('#fresh').hidden = false; }
renderMute(); renderAcct(); resize(); syncHud(true);
$('#round').textContent = '1';
requestAnimationFrame(frame);
Account.check().then(() => { renderAcct(); sendBest(); });

// ?debug: what a test needs to see (nothing here can change a score)
if (new URLSearchParams(location.search).has('debug')) {
  window.__pingstorm = { get snap() { return { state, round, score, count, storm, armed, stormOn, combo, bestCombo, speedMul, launchX, live: balls.filter((b) => b.live).length, toFire, blocks: grid.flat().filter(solid).length, rows: grid.map((row) => row.map((q) => (q ? (solid(q) ? q.hp : q.k) : 0))) }; } };
}
