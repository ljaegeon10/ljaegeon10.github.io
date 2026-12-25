// Fusefall: atoms drop into a reactor, and two of a kind that touch fuse into the next element.
// Everything is drawn on one canvas in a 360 x 560 world; the physics is circles only, written here.
import { Account } from '../account.js';

const $ = (s) => document.querySelector(s);
const FONT = '"Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", sans-serif';
const W = 360, H = 560, WALL = 6, L = WALL, R = W - WALL, FLOOR = H - 8;
const DROP_Y = 46, LINE_Y = 96;          // where the held atom waits, and the line nothing may rest above
const G = 1900, STEP = 1 / 120, ITER = 8;
const FRESH_S = 2.5, OVER_S = 2.2;       // a new atom that fuses again this soon makes a chain; this long above the line ends the run

const TIERS = [
  { sym: 'H', name: '수소', r: 13.5, c: '#6fd0ff' },
  { sym: 'He', name: '헬륨', r: 18.5, c: '#a892ff' },
  { sym: 'C', name: '탄소', r: 24, c: '#ff7ac3' },
  { sym: 'O', name: '산소', r: 30, c: '#ff6b6b' },
  { sym: 'Ne', name: '네온', r: 36, c: '#ff9a3d' },
  { sym: 'Mg', name: '마그네슘', r: 43, c: '#ffd84a' },
  { sym: 'Si', name: '규소', r: 51, c: '#a8e63f' },
  { sym: 'S', name: '황', r: 60, c: '#3fdc9b' },
  { sym: 'Fe', name: '철', r: 70, c: '#43cfe6' },
  { sym: 'Au', name: '금', r: 86, c: '#ffb829' },
  { sym: '★', name: '별', r: 104, c: '#fff3cf' },
];
const TOP = TIERS.length - 1;
const SCORE = TIERS.map((_, t) => t * (t + 1) * 5);   // for making tier t: 10, 30, 60, 100 ...
const NOVA = 5000;

const K = { best: 'fusefall.best', bestRun: 'fusefall.bestrun', run: 'fusefall.run', mute: 'fusefall.mute' };
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) { /* private mode */ } },
  json(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } },
};
const fmt = (n) => Math.round(n).toLocaleString('ko-KR');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`; };
const haptic = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (_) { /* not allowed */ } };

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
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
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
  // at most one of a kind every `gap` ms
  const ok = (k, gap) => { const n = performance.now(); if (n - (last[k] || 0) < gap) return false; last[k] = n; return true; };
  return {
    wake, tone, hiss, note, ok,
    get muted() { return muted; },
    setMuted(m) { muted = m; store.set(K.mute, m ? '1' : null); if (out) out.gain.value = m ? 0 : 0.6; },
  };
})();
const sfx = {
  drop() { Sound.tone(220, 0.09, { to: 110, vol: 0.16 }); },
  thud(v) { if (Sound.ok('thud', 70)) Sound.tone(95, 0.07, { to: 58, vol: clamp(v / 4000, 0.03, 0.16) }); },
  merge(t, ch) {
    if (!Sound.ok('merge', 30)) return;
    const f = Sound.note(Math.min(ch - 1 + Math.floor(t / 2), 17));
    Sound.tone(f, 0.24, { type: 'triangle', vol: 0.26 });
    Sound.tone(f * 2, 0.16, { vol: 0.09, at: 0.02 });
    Sound.hiss(0.05, { vol: 0.14, f: 2400 });
    if (t >= 5) Sound.tone(130, 0.28, { to: 48, vol: 0.3 });
  },
  pulse() { Sound.tone(160, 0.55, { to: 36, vol: 0.45 }); Sound.hiss(0.4, { vol: 0.22, f: 420, q: 0.5 }); },
  nova() { Sound.tone(220, 1.1, { to: 30, vol: 0.5 }); Sound.hiss(0.9, { vol: 0.3, f: 700, q: 0.4 }); [0, 1, 2, 3, 4, 5].forEach((i) => Sound.tone(Sound.note(8 + i * 2), 0.3, { type: 'triangle', vol: 0.18, at: 0.05 * i })); },
  warn() { Sound.tone(620, 0.07, { type: 'square', vol: 0.045 }); },
  pop(i) { if (Sound.ok('pop', 22)) Sound.tone(Sound.note(Math.min(4 + i, 21)), 0.09, { type: 'triangle', vol: 0.13 }); },
  over() { [0, 1, 2].forEach((i) => Sound.tone(330 / (1 + i * 0.26), 0.3, { type: 'triangle', vol: 0.2, at: i * 0.13 })); },
  record() { [5, 7, 9, 10, 12].forEach((n, i) => Sound.tone(Sound.note(n), 0.22, { type: 'triangle', vol: 0.2, at: 0.08 * i })); },
  ui() { Sound.tone(520, 0.05, { vol: 0.1 }); },
};

// ------------------------------------------------------------------ the run
let state = 'title';   // title | play | ending | over
let orbs = [], parts = [], rings = [], texts = [];
let score = 0, shown = 0, best = Number(store.get(K.best)) || 0;
let hold = null, nextT = 0, cool = 0, drops = 0, aimX = W / 2;
let bestChain = 0, maxT = 0, banner = null;
let pulse = 0, danger = 0, shake = 0, slow = 0, flash = 0, time = 0;
let endT = 0, endI = 0, endWait = 0, last = null, paused = false, uid = 1;

function makeOrb(t, x, y) {
  const r = TIERS[t].r;
  return { id: uid++, t, x, y, vx: 0, vy: 0, r, r0: r, tr: r, m: r * r, grow: 1, pop: 0, ang: Math.random() * 6.28, av: 0, age: 0, hit: false, over: 0, dead: false, gen: 0, fresh: 0 };
}
function roll() {
  if (drops < 3) return Math.random() < 0.6 ? 0 : 1;
  let x = Math.random() * 100;
  for (const [t, w] of [[0, 34], [1, 30], [2, 20], [3, 11], [4, 5]]) { if ((x -= w) < 0) return t; }
  return 0;
}

function newGame() {
  orbs = []; parts = []; rings = []; texts = []; banner = null;
  score = shown = 0; drops = 0; bestChain = 0; maxT = 0;
  pulse = 0; danger = 0; shake = 0; slow = 0; flash = 0; last = null;
  nextT = roll(); hold = null; cool = 0.25;
  begin();
}
function resume(run) {
  newGame();
  score = shown = run.score || 0; pulse = clamp(run.pulse || 0, 0, 1); drops = run.drops || 0;
  bestChain = run.bestChain || 0; maxT = clamp(run.maxT || 0, 0, TOP);
  for (const [x, y, t] of run.orbs || []) {
    if (!TIERS[t]) continue;
    const o = makeOrb(t, clamp(x, L + TIERS[t].r, R - TIERS[t].r), Math.min(y, FLOOR - TIERS[t].r));
    o.hit = true; orbs.push(o);
  }
  nextT = TIERS[run.next] && run.next < 5 ? run.next : roll();
  if (TIERS[run.hold] && run.hold < 5) { hold = { t: run.hold, x: aimX, s: 0 }; cool = 0; }
}
function begin() {
  state = 'play';
  $('#title').hidden = true; $('#over').hidden = true;
  syncHud(true); drawNext();
}
function saveRun() {
  if (state !== 'play') return;
  const q = (v) => Math.round(v * 10) / 10;
  store.set(K.run, JSON.stringify({ v: 1, score, pulse, drops, bestChain, maxT, hold: hold ? hold.t : null, next: nextT, orbs: orbs.map((o) => [q(o.x), q(o.y), o.t]) }));
}

function setAim(x) {
  const r = hold ? TIERS[hold.t].r : TIERS[0].r;
  aimX = clamp(x, L + r + 0.5, R - r - 0.5);
  if (hold) hold.x = aimX;
}
function drop() {
  if (state !== 'play' || !hold || hold.s < 0.7) return;
  const o = makeOrb(hold.t, hold.x, DROP_Y);
  o.vy = 160; orbs.push(o);
  hold = null; cool = 0.45; drops++;
  sfx.drop(); haptic(6); saveRun();
}
function firePulse() {
  if (state !== 'play' || pulse < 1) return;
  pulse = 0; shake = 16; flash = 0.45; sfx.pulse(); haptic(30);
  for (const o of orbs) { o.vy -= 560 + Math.random() * 170; o.vx += (Math.random() - 0.5) * 340; o.av += (Math.random() - 0.5) * 9; }
  rings.push({ x: W / 2, y: FLOOR, r: 20, max: 460, t: 0, life: 0.55, c: '#ffb36b', w: 7 });
  syncHud(true);
}
function addScore(p) {
  score += p;
  const el = $('#score'); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
}
function burst(x, y, c, n, sp) {
  const col = rgb(c).join(',');
  for (let i = 0; i < n && parts.length < 420; i++) {
    const a = Math.random() * 6.283, v = sp * (0.35 + Math.random() * 0.9);
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0, life: 0.35 + Math.random() * 0.45, s: 1.6 + Math.random() * 2.6, col });
  }
}

function fuse(a, b) {
  const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
  const chain = Math.max(a.fresh > 0 ? a.gen : 0, b.fresh > 0 ? b.gen : 0) + 1;
  bestChain = Math.max(bestChain, chain);
  if (chain >= 2) banner = { n: chain, t: 0 };
  if (a.t === TOP) { supernova(x, y, chain); return; }
  const t = a.t + 1, T = TIERS[t], o = makeOrb(t, x, y);
  o.r0 = o.r = Math.max(a.r, b.r); o.grow = 0; o.pop = 1; o.hit = true; o.gen = chain; o.fresh = FRESH_S;
  o.vx = (a.vx + b.vx) / 2; o.vy = (a.vy + b.vy) / 2; o.ang = a.ang; o.av = (a.av + b.av) / 2;
  orbs.push(o);
  const pts = SCORE[t] * chain;
  addScore(pts);
  maxT = Math.max(maxT, t);
  pulse = Math.min(1, pulse + 0.03 + t * 0.011);
  burst(x, y, T.c, 8 + t * 3, 90 + t * 22);
  rings.push({ x, y, r: a.r, max: T.r * 2.2, t: 0, life: 0.34, c: T.c, w: 3 + t * 0.4 });
  texts.push({ x: clamp(x, 34, W - 34), y: y - T.r * 0.4, t: 0, life: 0.85, s: 14 + Math.min(14, t * 1.3) + (chain > 1 ? 3 : 0), text: '+' + fmt(pts), c: chain > 1 ? '#ffe9a8' : '#ffffff' });
  shake = Math.max(shake, 2 + t * 1.3 + Math.min(6, chain));
  if (t >= 6) slow = 0.1;
  sfx.merge(t, chain); haptic(t >= 5 ? 18 : 8);
  // the new atom shoves its neighbours a little
  const reach = T.r * 2.4;
  for (const p of orbs) {
    if (p === o || p.dead) continue;
    const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) || 1;
    if (d < reach) { const f = (1 - d / reach) * (60 + t * 14); p.vx += dx / d * f; p.vy += dy / d * f; }
  }
}
// two stars: everything near them is burnt off, the rest is thrown outward
function supernova(x, y, chain) {
  let pts = NOVA * chain;
  for (const p of orbs) {
    if (p.dead) continue;
    const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) || 1;
    if (d < 200) { p.dead = true; pts += SCORE[p.t] + 10; burst(p.x, p.y, TIERS[p.t].c, 8, 220); }
    else { const f = 900 / (1 + d / 120); p.vx += dx / d * f; p.vy += dy / d * f; }
  }
  addScore(pts); maxT = TOP; pulse = 1;
  burst(x, y, '#fff3cf', 90, 420); burst(x, y, '#ff8a4c', 60, 300);
  rings.push({ x, y, r: 30, max: 520, t: 0, life: 0.8, c: '#fff3cf', w: 10 }, { x, y, r: 10, max: 360, t: 0, life: 0.6, c: '#ff8a4c', w: 6 });
  texts.push({ x: W / 2, y: clamp(y, 150, H - 120), t: 0, life: 1.6, s: 30, text: '초신성 +' + fmt(pts), c: '#fff3cf' });
  shake = 28; slow = 0.5; flash = 0.9; sfx.nova(); haptic(80);
}

// ------------------------------------------------------------------ physics: circles in a box
const merges = [];
function step(dt) {
  const n = orbs.length;
  for (let i = 0; i < n; i++) {
    const o = orbs[i];
    o.age += dt; o.fresh -= dt;
    if (o.grow < 1) { o.grow = Math.min(1, o.grow + dt / 0.16); o.r = o.r0 + (o.tr - o.r0) * (1 - (1 - o.grow) ** 3); }
    o.vy += G * dt;
    const sp = Math.hypot(o.vx, o.vy);
    if (sp > 1700) { o.vx *= 1700 / sp; o.vy *= 1700 / sp; }
    o.x += o.vx * dt; o.y += o.vy * dt;
    o.ang += o.av * dt;
  }
  for (let it = 0; it < ITER; it++) {
    for (let i = 0; i < n; i++) {
      const a = orbs[i];
      if (a.dead) continue;
      if (a.x < L + a.r) { a.x = L + a.r; if (a.vx < 0) a.vx *= -0.2; }
      else if (a.x > R - a.r) { a.x = R - a.r; if (a.vx > 0) a.vx *= -0.2; }
      if (a.y > FLOOR - a.r) {
        a.y = FLOOR - a.r;
        if (a.vy > 0) { if (!a.hit || a.vy > 320) sfx.thud(a.vy * a.r / 14); a.vy = a.vy > 150 ? -a.vy * 0.16 : 0; }
        a.hit = true;
      }
      for (let j = i + 1; j < n; j++) {
        const b = orbs[j];
        if (b.dead) continue;
        const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r, d2 = dx * dx + dy * dy;
        if (d2 >= rr * rr) continue;
        if (a.t === b.t && a.grow > 0.55 && b.grow > 0.55) { a.dead = b.dead = true; merges.push(a, b); break; }
        const d = Math.sqrt(d2) || 0.01, nx = dx / d, ny = dy / d;
        const ia = 1 / a.m, ib = 1 / b.m, s = (rr - d) / (ia + ib) * 0.9;
        a.x -= nx * s * ia; a.y -= ny * s * ia; b.x += nx * s * ib; b.y += ny * s * ib;
        const rvx = b.vx - a.vx, rvy = b.vy - a.vy, vn = rvx * nx + rvy * ny;
        if (vn < 0) {
          if (vn < -330 && (!a.hit || !b.hit)) sfx.thud(-vn * Math.min(a.r, b.r) / 14);
          const j1 = -(1 + (vn < -150 ? 0.14 : 0)) * vn / (ia + ib);
          a.vx -= j1 * ia * nx; a.vy -= j1 * ia * ny; b.vx += j1 * ib * nx; b.vy += j1 * ib * ny;
          const tx = -ny, ty = nx, vt = rvx * tx + rvy * ty;
          const jt = clamp(-vt / (ia + ib) * 0.5, -0.22 * j1, 0.22 * j1);
          a.vx -= jt * ia * tx; a.vy -= jt * ia * ty; b.vx += jt * ib * tx; b.vy += jt * ib * ty;
        }
        a.hit = b.hit = true;
      }
    }
  }
  for (let i = 0; i < n; i++) {
    const o = orbs[i];
    o.vx *= 0.9985;
    if (o.hit) o.av += (o.vx / o.r - o.av) * 0.08;   // rolls the way it slides
  }
  if (merges.length) {
    for (let i = 0; i < merges.length; i += 2) fuse(merges[i], merges[i + 1]);
    merges.length = 0;
    orbs = orbs.filter((o) => !o.dead);
  }
}

function tick(dt) {
  time += dt;
  if (state === 'play') {
    if (!hold) { cool -= dt; if (cool <= 0) { hold = { t: nextT, x: aimX, s: 0 }; setAim(aimX); nextT = roll(); drawNext(); } }
    else if (hold.s < 1) hold.s = Math.min(1, hold.s + dt / 0.13);
    if (keys.left || keys.right) setAim(aimX + ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) * 260 * dt);
    let worst = 0;
    for (const o of orbs) {
      if (o.hit && o.age > 0.9 && o.y - o.r < LINE_Y) o.over += dt; else o.over = Math.max(0, o.over - dt * 3);
      if (o.over > worst) worst = o.over;
    }
    danger = worst;
    if (danger > 0.5 && Sound.ok('warn', 420)) sfx.warn();
    if (danger >= OVER_S) gameOver();
  } else if (state === 'ending') {
    if (orbs.length) {
      endT -= dt;
      while (endT <= 0 && orbs.length) {
        let k = 0;
        for (let i = 1; i < orbs.length; i++) if (orbs[i].y < orbs[k].y) k = i;
        const o = orbs.splice(k, 1)[0];
        burst(o.x, o.y, TIERS[o.t].c, 6 + o.t * 2, 90 + o.t * 16);
        rings.push({ x: o.x, y: o.y, r: o.r * 0.6, max: o.r * 1.6, t: 0, life: 0.25, c: TIERS[o.t].c, w: 2.5 });
        sfx.pop(endI++); endT += Math.max(0.022, 0.075 - endI * 0.0025);
      }
    } else { endWait -= dt; if (endWait <= 0) showOver(); }
  }
  for (const o of orbs) if (o.pop > 0) o.pop = Math.max(0, o.pop - dt * 5);
  for (const p of parts) { p.t += dt; p.vy += 520 * dt; p.vx *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt; }
  for (const r of rings) r.t += dt;
  for (const f of texts) f.t += dt;
  if (parts.length) parts = parts.filter((p) => p.t < p.life);
  if (rings.length) rings = rings.filter((r) => r.t < r.life);
  if (texts.length) texts = texts.filter((f) => f.t < f.life);
  if (banner) { banner.t += dt; if (banner.t > 1.3) banner = null; }
  shake *= Math.exp(-dt * 9); flash = Math.max(0, flash - dt * 2.2);
  syncHud(false);
}

function gameOver() {
  state = 'ending'; hold = null; store.set(K.run, null);
  endT = 0.55; endI = 0; endWait = 0.5; shake = 14; flash = 0.3;
  sfx.over(); haptic(60);
}
function showOver() {
  state = 'over';
  const rec = score > best;
  last = { score, tier: TIERS[maxT].sym, chain: bestChain };
  if (rec) { best = score; store.set(K.best, String(best)); store.set(K.bestRun, JSON.stringify(last)); sfx.record(); }
  $('#over-score').textContent = fmt(score);
  $('#over-new').hidden = !rec;
  $('#over-sub').textContent = `가장 무거운 원소 ${TIERS[maxT].sym} (${TIERS[maxT].name})${bestChain > 1 ? `, 최대 연쇄 ${bestChain}번` : ''}`;
  $('#over').hidden = false;
  syncHud(true);
  submitLast();
}

// ------------------------------------------------------------------ drawing
const view = $('#view'), ctx = view.getContext('2d'), nextCv = $('#next'), nextG = nextCv.getContext('2d');
let S = 1, DPR = 1, sprites = [], backdrop = null;

function resize() {
  const st = $('#stage').getBoundingClientRect();
  S = Math.max(0.3, Math.min(st.width / W, st.height / H));
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  view.style.width = W * S + 'px'; view.style.height = H * S + 'px';
  view.width = Math.round(W * S * DPR); view.height = Math.round(H * S * DPR);
  document.documentElement.style.setProperty('--playw', W * S + 'px');
  buildSprites(); buildBackdrop(); drawNext();
}
// each element is painted once: the lit body (never turns), and its electron orbits (turn with it)
function buildSprites() {
  const k = S * DPR;
  sprites = TIERS.map((T, t) => {
    const half = T.r * 1.45, size = Math.ceil(half * 2 * k);
    const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.translate(size / 2, size / 2); g.scale(k, k); return [c, g]; };
    const [base, g] = mk(), [mark, m] = mk(), r = T.r, [cr, cg, cb] = rgb(T.c);
    let grd = g.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.42);
    grd.addColorStop(0, `rgba(${cr},${cg},${cb},${t === TOP ? 0.8 : 0.5})`); grd.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
    g.fillStyle = grd; g.beginPath(); g.arc(0, 0, r * 1.42, 0, 7); g.fill();
    grd = g.createRadialGradient(-r * 0.32, -r * 0.38, r * 0.05, 0, 0, r);
    grd.addColorStop(0, mix(T.c, '#ffffff', 0.72)); grd.addColorStop(0.5, T.c); grd.addColorStop(1, mix(T.c, t === TOP ? '#ff9a3d' : '#1a0b3a', 0.42));
    g.fillStyle = grd; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    g.lineWidth = Math.max(1, r * 0.045); g.strokeStyle = 'rgba(255,255,255,.42)';
    g.beginPath(); g.arc(0, 0, r - g.lineWidth / 2, 0, 7); g.stroke();
    m.save(); m.beginPath(); m.arc(0, 0, r * 0.95, 0, 7); m.clip();
    m.lineWidth = Math.max(0.9, r * 0.045);
    const n = 1 + (t > 2) + (t > 6);
    for (let i = 0; i < n; i++) {
      m.save(); m.rotate(i * Math.PI / n + 0.5);
      m.strokeStyle = 'rgba(255,255,255,.3)'; m.beginPath(); m.ellipse(0, 0, r * 0.84, r * 0.34, 0, 0, 7); m.stroke();
      m.fillStyle = 'rgba(255,255,255,.85)'; m.beginPath(); m.arc(r * 0.84 * (i % 2 ? -1 : 1), 0, Math.max(1.1, r * 0.07), 0, 7); m.fill();
      m.restore();
    }
    m.restore();
    return { base, mark, half };
  });
}
function buildBackdrop() {
  const k = S * DPR;
  backdrop = document.createElement('canvas'); backdrop.width = view.width; backdrop.height = view.height;
  const g = backdrop.getContext('2d'); g.scale(k, k);
  let grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, '#18133c'); grd.addColorStop(0.55, '#100c2a'); grd.addColorStop(1, '#0a0818');
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  let seed = 11;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 80; i++) { g.fillStyle = `rgba(255,255,255,${0.05 + rnd() * 0.22})`; g.beginPath(); g.arc(rnd() * W, rnd() * H, 0.4 + rnd() * 1.1, 0, 7); g.fill(); }
  grd = g.createRadialGradient(W / 2, H + 70, 20, W / 2, H + 70, 430);
  grd.addColorStop(0, 'rgba(255,120,80,.24)'); grd.addColorStop(1, 'rgba(255,120,80,0)');
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  grd = g.createLinearGradient(0, 0, 0, 140);
  grd.addColorStop(0, 'rgba(255,255,255,0)'); grd.addColorStop(1, 'rgba(255,255,255,.085)');
  g.fillStyle = grd; g.fillRect(0, 0, WALL, 140); g.fillRect(W - WALL, 0, WALL, 140);
  g.fillStyle = 'rgba(255,255,255,.085)'; g.fillRect(0, 140, WALL, H); g.fillRect(W - WALL, 140, WALL, H); g.fillRect(WALL, FLOOR, W - 2 * WALL, H - FLOOR);
  g.fillStyle = 'rgba(255,255,255,.24)'; g.fillRect(WALL - 1, 140, 1, FLOOR - 139); g.fillRect(W - WALL, 140, 1, FLOOR - 139); g.fillRect(WALL - 1, FLOOR, W - 2 * WALL + 2, 1);
}
function drawOrb(g, t, x, y, ang, sc) {
  const sp = sprites[t], T = TIERS[t], d = sp.half * 2 * sc;
  g.drawImage(sp.base, x - d / 2, y - d / 2, d, d);
  g.save(); g.translate(x, y); g.rotate(ang); g.drawImage(sp.mark, -d / 2, -d / 2, d, d); g.restore();
  const fs = T.r * sc * (T.sym.length > 1 ? 0.76 : 0.98);
  g.font = `800 ${fs}px ${FONT}`; g.fillStyle = 'rgba(20,10,46,.86)';
  g.fillText(T.sym, x, y + fs * 0.05);
}
function drawNext() {
  if (!sprites.length) return;
  nextG.setTransform(2, 0, 0, 2, 0, 0); nextG.clearRect(0, 0, 40, 40);
  nextG.textAlign = 'center'; nextG.textBaseline = 'middle';
  const T = TIERS[nextT];
  drawOrb(nextG, nextT, 20, 20, 0.4, (8 + nextT * 1.9) / T.r);
}

function draw(now) {
  const k = S * DPR;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(backdrop, 0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.save();
  if (shake > 0.3) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

  // the line
  const hot = clamp((danger - 0.3) / (OVER_S - 0.3), 0, 1);
  if (hot > 0) {
    const beat = 0.5 + 0.5 * Math.sin(now / (130 - hot * 60));
    const grd = ctx.createLinearGradient(0, 0, 0, LINE_Y);
    grd.addColorStop(0, `rgba(255,60,80,${0.05 + hot * 0.25 * beat})`); grd.addColorStop(1, 'rgba(255,60,80,0)');
    ctx.fillStyle = grd; ctx.fillRect(L, 0, R - L, LINE_Y);
    ctx.strokeStyle = `rgba(255,90,100,${0.45 + 0.5 * beat})`;
  } else ctx.strokeStyle = 'rgba(255,255,255,.2)';
  ctx.lineWidth = 1.5; ctx.setLineDash([6, 7]); ctx.beginPath(); ctx.moveTo(L, LINE_Y); ctx.lineTo(R, LINE_Y); ctx.stroke(); ctx.setLineDash([]);

  if (hold && state === 'play') {
    const T = TIERS[hold.t], sc = 1 - (1 - hold.s) ** 2;
    ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 8]); ctx.lineDashOffset = -now / 45;
    ctx.beginPath(); ctx.moveTo(hold.x, DROP_Y + T.r + 3); ctx.lineTo(hold.x, FLOOR); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
    drawOrb(ctx, hold.t, hold.x, DROP_Y, 0.4, Math.max(0.05, sc));
  }
  for (const o of orbs) {
    const T = TIERS[o.t];
    drawOrb(ctx, o.t, o.x, o.y, o.ang, o.r / T.r * (1 + 0.2 * o.pop * Math.sin(o.pop * Math.PI)));
    if (o.over > 0.3 && state === 'play') {
      ctx.strokeStyle = `rgba(255,80,100,${0.35 + 0.45 * Math.sin(now / 70) ** 2})`; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r + 2, 0, 7); ctx.stroke();
    }
  }

  ctx.globalCompositeOperation = 'lighter';
  for (const r of rings) {
    const q = r.t / r.life, e = 1 - (1 - q) ** 3;
    ctx.globalAlpha = (1 - q) * 0.8; ctx.strokeStyle = r.c; ctx.lineWidth = r.w * (1 - q * 0.7);
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r + (r.max - r.r) * e, 0, 7); ctx.stroke();
  }
  for (const p of parts) {
    const q = p.t / p.life;
    ctx.globalAlpha = 1; ctx.fillStyle = `rgba(${p.col},${(1 - q) * 0.9})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (1 - q * 0.6), 0, 7); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  for (const f of texts) {
    const q = f.t / f.life, sc = q < 0.14 ? 0.6 + q / 0.14 * 0.55 : 1.15 - Math.min(0.15, (q - 0.14) * 0.6);
    ctx.globalAlpha = q < 0.7 ? 1 : 1 - (q - 0.7) / 0.3;
    ctx.font = `900 ${f.s * sc}px ${FONT}`; ctx.lineJoin = 'round';
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(14,8,34,.75)'; ctx.strokeText(f.text, f.x, f.y - q * 34);
    ctx.fillStyle = f.c; ctx.fillText(f.text, f.x, f.y - q * 34);
  }
  if (banner) {
    const sc = 1 + 0.5 * Math.max(0, 1 - banner.t / 0.16);
    ctx.globalAlpha = clamp((1.3 - banner.t) * 4, 0, 1);
    ctx.font = `900 ${(22 + Math.min(14, banner.n * 2)) * sc}px ${FONT}`; ctx.lineJoin = 'round';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(14,8,34,.8)'; ctx.strokeText(`연쇄 ×${banner.n}`, W / 2, 150);
    ctx.fillStyle = banner.n >= 5 ? '#ff8fb8' : banner.n >= 3 ? '#ffb36b' : '#ffe9a8'; ctx.fillText(`연쇄 ×${banner.n}`, W / 2, 150);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  if (flash > 0.01) { ctx.fillStyle = `rgba(255,225,190,${flash * 0.5})`; ctx.fillRect(0, 0, W, H); }
}

// ------------------------------------------------------------------ the numbers around the canvas
const hud = { score: -1, best: -1, pulse: -1 };
function syncHud(force) {
  shown += (score - shown) * 0.25; if (Math.abs(score - shown) < 1) shown = score;
  const s = Math.round(shown), b = Math.max(best, score), p = Math.floor(pulse * 100);
  if (force || s !== hud.score) { hud.score = s; $('#score').textContent = fmt(s); }
  if (force || b !== hud.best) { hud.best = b; $('#best').textContent = fmt(b); }
  if (force || p !== hud.pulse) {
    hud.pulse = p;
    const el = $('#pulse'), on = pulse >= 1 && state === 'play';
    el.style.setProperty('--p', String(pulse)); el.classList.toggle('ready', on); el.disabled = !on;
    $('#pulse-tip').textContent = on ? '눌러서 흔들기' : p ? `${p}%` : '융합하면 차올라요';
  }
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
  let j = last.score > 0 ? await Account.submit('fusefall', 'score', last.score, { tier: last.tier, chain: last.chain }) : null;
  if (!j) { try { j = await Account.board('fusefall', 'score', 5); } catch (_) { j = null; } }
  if (state !== 'over') return;
  if (j) renderRank(j); else renderRank(null, '지금은 순위 서버에 연결할 수 없어요. 최고 점수는 이 기기에 남아 있고, 다음에 다시 보내요.');
}
// this browser's best goes up whenever there is an account to put it under (the server keeps the higher one)
function sendBest() {
  const b = store.json(K.bestRun);
  if (Account.signedIn && b && b.score > 0) Account.submit('fusefall', 'score', b.score, { tier: String(b.tier || ''), chain: Number(b.chain) || 0 });
}
Account.onChange(() => { renderAcct(); sendBest(); if (state === 'over') submitLast(); });

// ------------------------------------------------------------------ input
const keys = { left: false, right: false };
const stage = $('#stage');
let down = false;
const toX = (e) => { const b = view.getBoundingClientRect(); return (e.clientX - b.left) / b.width * W; };
stage.addEventListener('pointerdown', (e) => {
  Sound.wake();
  if (state === 'ending') { endT = -99; return; }
  if (state !== 'play') return;
  down = true;
  try { stage.setPointerCapture(e.pointerId); } catch (_) { /* a made-up pointer */ }
  setAim(toX(e)); e.preventDefault();
});
stage.addEventListener('pointermove', (e) => { if (state === 'play' && (down || e.pointerType === 'mouse')) setAim(toX(e)); });
stage.addEventListener('pointerup', (e) => { if (!down) return; down = false; setAim(toX(e)); drop(); });
stage.addEventListener('pointercancel', () => { down = false; });
stage.addEventListener('contextmenu', (e) => e.preventDefault());

addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input, textarea')) return;
  if (document.querySelector('.acct-back')) return;
  Sound.wake();
  const k = e.key;
  if (k === 'm' || k === 'M') { Sound.setMuted(!Sound.muted); renderMute(); return; }
  if (state === 'title') { if (k === 'Enter' || k === ' ') { e.preventDefault(); $('#start').click(); } return; }
  if (state === 'over') { if (k === 'Enter' || k === ' ') { e.preventDefault(); $('#again').click(); } return; }
  if (state === 'ending') { endT = -99; return; }
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') { keys.left = true; e.preventDefault(); }
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') { keys.right = true; e.preventDefault(); }
  else if ((k === ' ' || k === 'ArrowDown' || k === 'Enter') && !e.repeat) { e.preventDefault(); drop(); }
  else if (k === 'Shift' || k === 'p' || k === 'P') firePulse();
});
addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
});

$('#pulse').addEventListener('click', () => { Sound.wake(); firePulse(); });
$('#mute').addEventListener('click', () => { Sound.wake(); Sound.setMuted(!Sound.muted); renderMute(); if (!Sound.muted) sfx.ui(); });
$('#start').addEventListener('click', () => {
  Sound.wake(); sfx.ui();
  const run = store.json(K.run);
  if (run && run.v === 1 && Array.isArray(run.orbs) && run.orbs.length) resume(run); else newGame();
});
$('#fresh').addEventListener('click', () => { Sound.wake(); sfx.ui(); store.set(K.run, null); newGame(); });
$('#again').addEventListener('click', () => { Sound.wake(); sfx.ui(); newGame(); });

addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 200));
document.addEventListener('visibilitychange', () => { paused = document.hidden; if (paused) saveRun(); keys.left = keys.right = false; });
addEventListener('pagehide', saveRun);

// ------------------------------------------------------------------ go
let lastT = 0, acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0);
  lastT = now;
  if (paused) return;
  if (slow > 0) slow -= dt;
  if (state === 'play' || state === 'ending') {
    acc += dt * (slow > 0 ? 0.3 : 1);
    let n = 0;
    while (acc >= STEP && n < 8) { step(STEP); acc -= STEP; n++; }
    if (n === 8) acc = 0;
  }
  tick(dt);
  draw(now);
}

$('#ladder').innerHTML = TIERS.map((T) => `<span class="chip" style="--c:${T.c}" title="${T.name}">${T.sym}</span>`).join('');
{
  const run = store.json(K.run);
  if (run && run.v === 1 && Array.isArray(run.orbs) && run.orbs.length) { $('#start').textContent = '이어하기'; $('#fresh').hidden = false; }
}
renderMute(); renderAcct(); resize(); syncHud(true);
requestAnimationFrame(frame);
Account.check().then(() => { renderAcct(); sendBest(); });

// ?debug: what a test needs to see (nothing here can change a score)
if (new URLSearchParams(location.search).has('debug')) {
  window.__fusefall = { get snap() { return { state, score, best, pulse, danger, bestChain, maxT, hold: hold && hold.t, next: nextT, orbs: orbs.map((o) => [Math.round(o.x), Math.round(o.y), o.t, Math.round(Math.hypot(o.vx, o.vy))]), parts: parts.length }; } };
}
