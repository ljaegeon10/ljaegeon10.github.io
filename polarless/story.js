// 첫 장면: 12년 전 저녁. 직접 달리고, 직접 못을 박고, 놓을 수 없게 된다
import * as K from './art/kit.js';
import * as M from './art/people.js';
import { logGo, logEnd } from './log.js';
import { wisp, life } from './art/smoke.js';
import { comet, burst } from './art/fire.js';
import { startRoom, endRoom, stepRoom, drawRoom } from './wait.js';
const { clamp, hash1 } = K, TAU = Math.PI * 2, DT = 1 / 60, { sin, cos } = Math;
const HOLD = 6.6, EDGE = 6160, SMOKE = [0xf4bc86, 0xd99570, 0xb87060, 0x8e5058];
const ROOF = () => ({ i: -1, ch: 2, name: '', pro: 1, place: 'dusk', W: 6620, H: 360, base: 290, start: 90, foes: [], objs: [], solids: [[-60, 560, 290, 0], [630, 1010, 290, 0], [1010, 1190, 256, 0], [1270, 1700, 290, 0], [1780, 2210, 262, 0], [2280, 2660, 290, 0], [2660, 2820, 256, 0], [2890, 3230, 290, 0], [3300, 3510, 262, 0], [3580, 4000, 290, 0], [4000, 4160, 258, 0], [4240, 4400, 290, 0], [4480, 5030, 290, 0], [5100, 5490, 262, 0], [5560, 6680, 290, 0]] });
export async function startPro(G) {
  if (G.busy) return; G.busy = 1; G.sc = 'wait'; G.fadeTo('#0b0712', 1, 0.6); await new Promise((f) => setTimeout(f, 700)); G.bake(ROOF()); G.old = 1; G.lock = [0, EDGE + 400]; G.resetP(90, 290); G.safe = [90, 290]; G.cam.x = 0; G.cam.y = G.gy(); G.snd.scene('dusk'); G.snd.music('title'); if (G.snd.c) G.snd.buf('m_fall').catch(() => {});
  G.q = { t: 0, nx: 3, clk: 0, k: 1, ph: 0, hold: 0, sx: 250, sy: 62, fx: 0, fy: 0, birds: Array.from({ length: 32 }, (_, i) => ({ x: 260 + 190 * i + 60 * hash1(i, 2), y: 70 + 80 * hash1(i, 3), s: 16 + 12 * hash1(i, 4) })), bits: [], tr: [] }; G.busy = 0; G.sc = 'pro'; logGo(G, '첫 장면', -1); G.host.classList.add('on', 'pro'); G.corner.firstChild.textContent = '건너뛰기'; G.fadeTo('#0b0712', 0, 1.4); G.say('12년 전, 저녁', 0, 3.2, 1); G.hint(G.touch ? '아래 버튼으로 달리고 뛴다' : '[A] [D] 로 달리고, [Space] 로 뛴다'); G.cv.focus({ preventScroll: true });
}
export function endPro(G) { if (G.sc !== 'pro') return; if (G.q?.yr) { endRoom(G); return; } logEnd(G); G.sc = 'wait'; G.hint(''); G.say(''); G.corner.firstChild.textContent = '메뉴'; G.host.classList.remove('still', 'pro'); G.snd.line(0, 0); G.fadeTo('#0b0712', 1, 1.2); setTimeout(() => startRoom(G), 1300); }
export function stepPro(G) {
  if (G.q.yr) { stepRoom(G); return; }
  const q = G.q, p = G.p, once = (k, c, f) => { if (c && !q[k]) { q[k] = 1; f(); } }, down = G.mouse.down || G.key.pin, tell = (k, c, t, blue, sec, f) => once(k, c && q.t >= q.nx, () => { q.nx = q.t + sec + .5; f?.(); G.say(t, blue, sec); }) /* 앞말을 다 읽을 틈을 준 뒤에 다음 말 */; q.t += DT; q.clk += DT * q.k;
  if (q.ph >= 2 && p.x > EDGE - 40) { G.key.l = G.key.r = 0; G.key.j = 0; } if (q.ph < 3 || !p.on) { G.solids = G.S.solids; G.stepP(); } else p.vx = 0; p.n = 2; if (p.y > 420) { const [x, y] = G.safe; G.resetP(x, y); G.old = 1; G.fadeTo('#0b0712', 1, 0); setTimeout(() => G.fadeTo('#0b0712', 0, .35), 140); G.hint(G.touch ? '▲ 버튼으로 뛰어 건넌다' : '[Space] 로 뛰어 건넌다'); G.hintT = 3; }
  if (q.wave > 0) q.wave -= DT; for (const b of q.birds) { b.x -= b.s * DT * q.k; if (b.x < -20) b.x += 6500; }
  if (!q.ph) { // 배가 도시 위를 지난다
    q.sx += ((p.x + 150 + p.vx * .6 + 40 * sin(q.t * .4)) - q.sx) * 0.016; q.sy = 64 + Math.max(0, G.gy() - 20) + 4 * sin(q.t * 1.1);
    tell('a1', p.x > 230, '“아빠, 보여? 나 지금 +우리 집 위+야!”', 1, 4.2, () => { G.hint(''); G.snd.fx('radio', .2, 1.2, .5); }); tell('d1', q.a1, '“+우리 딸!+ 잘 보여! 아빠 여기 있어!”', 0, 2.8, () => { q.wave = 2.4; }); tell('a2', p.x > 900, '“손 흔들어 줘. +왼손!+”', 1, 3.4, () => { q.wave = 2.6; }); tell('a3', p.x > 1250, '“노래 불러줘 +노래!+”', 1, 4.6, () => { q.lu = q.clk + .4; G.snd.lull(0, .4, .2); }); tell('a5', p.x > 1800, '“40바퀴 다 돌았어. 배가 내일이면 +집+으로 도착한대.”', 1, 5); tell('d2', q.a5, '“고생했다, 우리 딸. +내일 뭐 먹을까?+”', 0, 3.2); tell('a4', p.x > 2600 && q.d2, '“어… 아빠, ~배가 이상해.~”', 1, 3.4, () => { q.warn = 0.01; });
    if (q.warn) { q.warn += DT; if (q.warn > 2.8) { q.ph = 1; q.fx = q.sx; q.fy = q.sy; q.t1 = 0; q.bx = q.sx; q.by = q.sy; q.bt = q.clk; G.shake(14); G.stopF(10, 'stop'); G.flash = 0; G.snd.blast(); G.snd.music('fall', .75); for (const b of q.birds) b.s *= 6; G.ring(q.sx, q.sy, 0xffffff, 120); for (let i = 0; i < 26; i++) q.bits.push({ x: q.sx, y: q.sy, vx: (hash1(i, 1) - .4) * 170, vy: (hash1(i, 2) - .6) * 90, s: 2 + (hash1(i, 3) * 5 | 0), c: i === 0 ? 0xc8e020 : i % 3 ? 0xd2d9dc : 0xff8c2e, t: 0 }); } }
  } else {
    for (const b of q.bits) { b.t += DT * q.k; b.x += b.vx * DT * q.k; b.y += b.vy * DT * q.k; b.vy += 42 * DT * q.k; }
    if (q.ph === 1) { once('b0', 1, () => { q.nx = q.t + .5; }); const cry = () => { G.shake(5); G.snd.beat(); }; tell('b1', 1, '“*아빠!*”', 1, 1.7); tell('d3', q.b1, '“*딸!!*”', 0, 1.7, cry); tell('b3', q.d3, '“~무서워.~ 아빠, *무서워!*”', 1, 2.5); tell('b4', q.b3 && !q.hold, '“*딸!! 아빠 여기 있어!*”', 0, 2.8, () => { cry(); G.hint(''); }); }
    if (q.ph < 3 && !q.hold) tell('d4', q.b4, '“*딸! 조금만 버텨!*”', 0, 2.4, () => { G.shake(5); G.snd.beat(); });
    if (q.ph === 1) { q.t1 += DT; const tx = Math.min(EDGE + 74, p.x + 175), k = Math.min(clamp(q.t1 / 7, 0, 1), clamp((p.x - EDGE + 1160) / 900, 0, 1)); wreck(G, q); q.fx += (Math.max(tx, p.x + 40) - q.fx) * 0.016; { const oy = Math.max(0, G.gy() - 20); q.fy += ((86 + oy + 62 * clamp((114 - oy) / 62, 0, 1) * k) - q.fy) * 0.03; } once('b2', q.t1 > 1.2, () => G.hint('빛을 쫓아 달린다'));  if (q.t1 > .4 && G.n % 40 === 0) G.shake(2); if (p.x > EDGE - 50) { q.ph = 2; G.hint('떨어지는 빛을 꾹 누른다'); } }
    else if (q.ph === 2) {
      if (!q.hold) { q.fy += 5 * DT; q.fx += ((EDGE + 74) - q.fx) * .03; }
      if (down) { if (!q.hold) { G.snd.pin(); G.snd.fx('slam', 1, .7); G.shake(10); G.stopF(8, 'stop'); G.ring(q.fx, q.fy, 0xd8f4ff, 150); G.ring(q.fx, q.fy, 0xffd676, 60); p.f = 1; G.hint('놓치지 않는다'); } q.hold += DT; if (G.n % 9 === 0) G.shake(3 * q.k + 1); G.snd.line(260 * q.k + 40, .6 * q.k + .1); if (G.n % 48 === 0) G.snd.beat(); } else if (q.hold > 0) { q.hold = Math.max(0.05, q.hold - DT * 1.4); G.snd.line(60, .2); G.hint('다시, 누른다'); }
      const k = clamp(q.hold / HOLD, 0, 1); q.k = q.hold ? 1 - k * k * (3 - 2 * k) : 1; if (q.hold) { G.snd.halt(q.k); q.fy += 14 * q.k * DT; } once('d5', q.hold > .12, () => G.say('“*딸! 아빠가 잡았어!*”', 0, 2.5)); once('c1', q.hold > 2.5, () => G.say('“_아…_”', 1, 1.8)); once('d6', q.hold > 4.2, () => { G.say('“*딸? …딸!!*”', 0, 9); G.shake(6); }); if (q.hold > HOLD) { q.ph = 3; q.k = 0; q.t3 = 0; q.rel = down ? 0 : 1; G.snd.halt(0); G.snd.line(0, 0); G.host.classList.add('still'); G.hint(''); G.say('빛이 멈췄다. 바람도 멈췄다.\n그리고 *행성이*, 천천히 멈추기 시작했다.', 0, 5.4, 1); }
    } else {
      q.t3 += DT; once('d7', q.t3 > 5.6, () => G.say('“새벽아… ~대답 좀 해 봐.~”', 0, 3)); if (q.t3 > 8.6 && !q.open) G.hint(down ? '이제 손을 뗀다' : ''); if (!q.open && q.t3 > (down ? 16 : 8.6)) { q.open = 0.01; G.hint(''); G.shake(2); G.snd.beat(); G.say('손이 *펴지지 않는다.*', 0, 3.4, 1); } if (q.open) { q.open += DT; if (q.open > 1.4 && !q.o2) { q.o2 = 1; G.snd.beat(); } once('d8', q.open > 3.9, () => G.say('“괜찮아. 아빠가… *안 놓을게.*”', 0, 3.4)); if (q.open > 7.6) endPro(G); }
    }
  }
}
/** 부서진 조각이 앞쪽 지붕에 떨어진다. 다치지는 않지만 발밑이 흔들린다 */
function wreck(G, q) {
  const L = q.wk ||= []; if (q.t1 > (q.wn ?? .9) && L.length < 9) { const i = L.length, x = G.p.x + 90 + 150 * hash1(i, 11); q.wn = q.t1 + .55 + .5 * hash1(i, 12); L.push({ x: x + 150, y: -30, vx: -190, vy: 300, t: 0 }); }
  for (const b of L) { if (b.hit) continue; b.t += DT; b.x += b.vx * DT; b.y += b.vy * DT; const s = G.S.solids.find((s) => b.x >= s[0] && b.x <= s[1] && b.y >= s[2]); if (s) { b.hit = 1; b.y = s[2]; G.ring(b.x, b.y, 0xff8c2e, 40); G.shake(5); G.snd.fx('boom', .5, 1.1); G.snd.fx('wall', .5, .8); for (let j = 0; j < 7; j++) q.bits.push({ x: b.x, y: b.y - 3, vx: (hash1(j, L.length) - .5) * 190, vy: -60 - 90 * hash1(j, 5), s: 2, c: 0xff8c2e, t: 2.6 }); } else if (b.y > 420) b.hit = 1; }
}
/** 하늘 고리: 이때까지는 온전하다. 못이 박히고 행성이 서면서 끊어진다. 끊어지는 자리는 12년 뒤의 하늘과 같다 */
function drawArc(G, r) {
  const A = G.S.arc, q = G.q; if (!A) return; const f = r.fx, c = G.cam, [cx, cy, rx, ry] = A, a0 = Math.PI * 1.08, da = Math.PI * .86, T = K.R.DUSK, tn = [T[11], T[8], T[5], T[3]], cut = [0, .2, .55, .8, 1], ox = c.x * .95, oy = c.y * .95, t3 = q.ph === 3 ? q.t3 : 0, sh = q.ph === 2 && q.hold ? (1 - q.k) * 1.6 : t3 ? Math.max(0, 1.4 - t3 * .5) : 0;
  f.style({ blend: 'alpha', lit: false, gain: 1, z: .96 });
  for (let i = 0; i < 34; i++) {
    const gone = hash1(i, 8) < .26, u = gone ? Math.max(0, t3 - .5 - 1.1 * hash1(i, 3)) : 0, brk = u > 0, cutAt = .3 + .4 * hash1(i, 4), jy = sh ? Math.round(sh * sin(G.t * 40 + i * 2.1)) : 0;
    for (let k = 0; k < 4; k++) {
      let f0 = k / 4, f1 = (k + 1) / 4, dx = 0, dy = jy, th = 1; if (brk) { const loose = (k + .5) / 4 > cutAt; if (loose) { const s = Math.min(u, 9); dx = s * (6 * (hash1(i, 5) - .3) + (k - 2) * 1.2); dy += s * s * .5 + s * (2 + k * 1.4); th = .8; } else th = .55; }
      const P = (fr, w) => { const t = (i + fr) / 34, a = a0 + da * t, h = 12 * (.35 + .65 * sin(t * Math.PI)) * th; return [cx + cos(a) * (rx + (w - .5) * h) + ox + dx, cy + sin(a) * (ry + (w - .5) * h) + oy + dy]; }, p0 = P(f0, .5); if (p0[0] < c.x - 40 || p0[0] > c.x + G.W + 40) continue;
      for (let j = 0; j < 4; j++) f.quad(...P(f0, cut[j]), ...P(f1, cut[j]), ...P(f1, cut[j + 1]), ...P(f0, cut[j + 1]), tn[j]);
    }
    if (gone && t3 && u > 0 && u < .12 && !q['r' + i]) { q['r' + i] = 1; G.snd.fx('wall', .28, .45 + .2 * hash1(i, 2)); G.shake(3); }
  }
}
/** 배, 떨어지는 빛, 박힌 못, 새, 굴뚝 연기 */
export function drawPro(G, r) {
  if (G.q.yr) { drawRoom(G, r); return; }
  drawArc(G, r); const q = G.q, f = r.fx, B = r.batch, t = q.clk; f.style({ blend: 'alpha', lit: false, gain: 1, z: .6 });
  for (const b of q.birds) { const w = sin(t * 9 + b.x * .02) > 0 ? 2 : -1; f.line(b.x - 4, b.y - w, b.x, b.y, 1, 0x2a1628, .85); f.line(b.x, b.y, b.x + 4, b.y - w, 1, 0x2a1628, .85); }
  for (const [x, y] of [[250, 268], [820, 268], [1100, 234], [1500, 268], [2000, 240], [2440, 268], [3060, 268], [3780, 268], [4090, 236], [4800, 268], [5320, 240], [6000, 268]]) if (x > G.cam.x - 40 && x < G.cam.x + G.W + 90) for (let i = 0; i < 15; i++) { const k = 1 - (i / 15 + 1 - (t * .08) % 1) % 1, [r, g] = life(k, 2.6, 9), h = hash1(i, x); wisp(f, x - 56 * k * k - 5 * sin(k * 5 + x) + 13 * (h - .5) * k, y - 86 * k, r * (.62 + .75 * hash1(i, x + 1)), i + x, SMOKE, g); }
  if (!q.ph) { const x = Math.round(q.sx), y = Math.round(q.sy), bad = q.warn && G.n % 10 < 5; f.style({ blend: 'add', lit: false, gain: 1, z: .55 }); f.band(x + 22, y, x + 120, y - 3, 3, 0, 0xffe0b0, .5); B.style(G.rs); B.quad(x - 24, y + 2, x - 8, y - 6, x + 22, y - 5, x + 24, y + 5, 0xd2d9dc); B.quad(x - 24, y + 2, x + 24, y + 1, x + 24, y + 6, x - 10, y + 7, 0x98a2ac); B.quad(x + 12, y - 5, x + 24, y - 14, x + 27, y - 13, x + 23, y - 3, 0xfafcfa); B.quad(x + 6, y + 5, x + 22, y + 4, x + 27, y + 11, x + 18, y + 9, 0x59606e); B.rect(x - 14, y - 3, 8, 4, 0x8fd3f7); B.rect(x - 13, y - 3, 3, 1, 0xf2fcff); B.rect(x + 2, y - 2, 2, 2, bad ? 0xff4a2a : 0xc8e020); f.style({ blend: 'add', lit: false, gain: 1, z: 0 }); f.glow(x - 10, y - 1, 13, bad ? 0xff5a2a : 0x8fd3f7, .5, 2); r.addLight({ x: x - 10, y, radius: 70, color: [.35, .72, 1], intensity: .6, soft: true }); return; }
  f.style({ blend: 'add', lit: false, gain: 1, z: .5 }); for (const b of q.bits) { const a = clamp(1.6 - b.t * .3, 0, 1) * (b.y < 300 ? 1 : 0); f.rect(Math.round(b.x), Math.round(b.y), b.s, Math.max(1, b.s - 1), b.c, a); f.band(b.x, b.y, b.x - b.vx * .16, b.y - b.vy * .16, b.s * .8, 0, b.c === 0xc8e020 ? 0xc8e020 : 0xff7a2a, .45 * a); }
  if (q.bx !== undefined) { burst(f, q.bx, q.by, 34, t - q.bt, .52, 0, 17); for (let i = 0; i < 3; i++) burst(f, q.bx + [-26, 20, 4][i], q.by + [10, -8, 18][i], 17, t - q.bt - .22 - .2 * i, .515, i * 5 + 2, 9); }
  for (const b of q.wk || []) { if (!b.hit) { comet(f, b.x, b.y, .537, -.844, 74, 7, t + b.x * .01, .5, 4); f.circle(b.x, b.y, 4, 0xfff0b8, 1); f.circle(b.x - 1, b.y + 1, 2, 0x5a2a34, 1); f.style({ blend: 'add', lit: false, gain: 1, z: .5 }); f.glow(b.x, b.y, 22, 0xff7a2a, .4, 2); } else if (b.y < 420) { b.ht ??= t; burst(f, b.x, b.y - 7, 15, t - b.ht, .5, 3, 9); } }
  const x = q.fx, y = q.fy, h = q.hold; f.style({ blend: 'add', lit: false, gain: 1, z: .42 }); comet(f, x + 3, y - 3, .747, -.665, 208, 17, t, .425, 7); f.style({ blend: 'add', lit: false, gain: 1, z: .42 });
  f.style({ blend: 'alpha', lit: false, gain: 1, z: .421 }); if (q.ph < 3 || q.t3 < 1.25) f.circle(x, y, 15, 0x1f5f95, 1); f.style({ blend: 'add', lit: false, gain: 1, z: .42 }); f.glow(x, y, 46, 0x2c74ac, .5, 3); { const a = q.ph === 3 ? clamp(1 - q.t3 * .8, 0, 1) : 1; f.circle(x, y, 14 + 10 * (1 - a), 0x5fb0e0, .3 + .45 * a); f.circle(x, y, 9, 0xb9e6fa, a); f.circle(x, y, 5, 0xf2fcff, a); } f.ring(x, y, 18 + 1.5 * sin(t * 5), 2, 0xd8f4ff, .9); r.addLight({ x, y, radius: 170, color: [.35, .72, 1], intensity: 1, soft: true });
  if (q.ph === 3) { const Q = G.Q, a = clamp(q.t3 * .8, 0, 1); f.style({ blend: 'add', lit: false, gain: 1, z: .415 }); f.ring(x, y, 25, 2, 0x8fd3f7, .8 * a); if (a > .4) { Q.clear(); M.kid(Q, { mode: 'float', shut: 1, t: 0, a: .12 }); Q.rim(-1, -1, 0xd8f4ff, .7, .4); Q.draw(r, x, y + 15, .4); } }
  if (h > 0) { const p = G.p, hx = p.x + (G.hx || 12), hy = p.y + (G.hy || -36), k = clamp(h / .12, 0, 1), X = hx + (x - hx) * k, Y = hy + (y - hy) * k, ux = .34, uy = -.94, sl = q.ph === 2 && !G.mouse.down ? 8 : 0; B.style(G.rs); for (let i = 0; i < 12; i++) { const a = i / 12, b = (i + 1) / 12, s = (v) => sl * sin(v * Math.PI); B.line(hx + (X - hx) * a, hy + (Y - hy) * a + s(a), hx + (X - hx) * b, hy + (Y - hy) * b + s(b), 1.6, 0xd8f4ff); }
    if (k >= 1) { const g = clamp((h - .1) * 5, 0, 1), L = 210 * g; for (const [w, c] of [[13, 0x24122e], [8, 0x88505c], [3, 0xf0bc8c]]) { const nx = -uy * w, ny = ux * w; B.quad(x - ux * 14, y - uy * 14, x + nx + ux * L, y + ny + uy * L, x - nx + ux * L, y - ny + uy * L, x - ux * 14, y - uy * 14, c); } f.style({ blend: 'add', lit: false, gain: 1, z: 0 }); f.star(x, y, 18 + 5 * sin(G.t * 12) * q.k, 0xffe0a0, .9); for (let i = 1; i < 5; i++) f.ring(x, y, 40 * i + ((t * 40) % 40), 1, 0xffd676, .3 * (1 - i / 5)); } }
}
