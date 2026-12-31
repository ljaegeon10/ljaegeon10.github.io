// 큰 그림자 셋. 싸우는 법이 저마다 다르다: 되돌려 주기 · 태엽 감기 · 나를 상대하기
import * as K from './art/kit.js';
import * as M from './art/people.js';
import { TAGS } from './names.js';
import { bossName } from './level.js';
const { clamp, hash1 } = K, TAU = Math.PI * 2, { sin, cos, PI } = Math, sgn = Math.sign;
const slashing = (p) => p.fly > 0 || p.hook || (p.pin && Math.hypot(p.vx, p.vy) > 230);
const has = (G, name) => Object.keys(G.save.tags).some((k) => TAGS[G.nameOf(k)]?.[0] === name);
const say = (G, t, sec = 3.4) => G.say(t, 2, sec);
/** 가슴의 불씨를 벤다. 파란 몸이면 둘 */
function wound(G, b, x, y, n) {
  const p = G.p; b.hp -= n; b.hurt = 0.55; b.took = (b.took || 0) + 1; G.snd.grow(1 - b.hp / b.max, b.max - b.hp); G.foe.querySelector('i').style.width = Math.max(0, b.hp / b.max * 100) + '%'; G.foe.firstChild.textContent = bossName(G, b); G.stopF(p.blue ? 13 : 9, 'stop'); G.shake(8); G.snd.hit(3, 0.07); G.shards(x, y, -sgn(p.vx) * 160, -60, 30); G.fx2.push({ k: 'cut', x, y, a: Math.atan2(p.vy, p.vx), c: p.blue ? 0x8fd3f7 : 0xffd676, t: 0, d: 0.26 }); bounce(G, x, 260); if (b.hp <= 0 && b.k !== 'own') { G.bossOut(); return 1; } return 0;
}
function bounce(G, x, v) { const p = G.p; if (p.pin) { p.pin = null; G.snd.line(0, 0); } G.mouse.down = 0; p.hook = null; p.n = 2; p.vx = (p.x < x ? -1 : 1) * v; p.vy = -230; p.fly = 0.2; p.blue = 0; p.zip = 0; p.inv = Math.max(p.inv, 0.7); }
function clank(G, x, y) { const p = G.p; G.stopF(4); G.shake(4); G.snd.tone(1500, .25, .3, 'square', 0, 700); G.snd.fx('clang', .35, 1.3); G.ring(x + (p.x < x ? -12 : 12), y, 0xffd676, 20); bounce(G, x, 220); }
/** 덩어리 하나를 (tx)에 떨어지게 던진다 */
const toss = (G, b, tx, T) => { const x = b.x + b.f * 60, y = b.y - 128; tx = clamp(tx, G.lock[0] + 30, G.lock[1] - 30); G.objs.push({ k: 'A', lump: 1, x, y, bx: x, by: y, dx: 0, dy: 0, T: 0, vx: (tx - x) / T, vy: (G.S.base - 12 - y) / T - 150 * T, a: 0, t: 0, r: 13 }); G.snd.fx('zip', .4, .6); };
const embers = (G, x, y, n, sp, v) => { const p = G.p, a0 = Math.atan2(p.y - 24 - y, p.x - x); for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * sp; G.balls.push({ x, y, vx: cos(a) * v, vy: sin(a) * v - 24, t: 0 }); } G.snd.tone(300, .2, .14, 'triangle', 0, 520); };

/* ---------- 하유진: 던진 덩어리에 못을 박아 되돌려 준다 */
const thrower = {
  init(G, b) { b.x = b.x0 = G.lock[1] - 96; b.f = -1; b.wind = 0; b.open = 0; b.stun = 0; b.q = 1.6; b.lumps = 0; if (!b.again) say(G, '“*그늘로!* 그늘로 *가!*”', 3); },
  step(G, b, DT) {
    const p = G.p, S = G.S, rage = b.hp <= b.max / 2, cx = b.x + b.f * 1, cy = b.y - 80 + (b.stun > 0 ? 9 : 0); b.stun -= DT; b.q -= DT; b.f = p.x < b.x ? -1 : 1; if (b.stun > 0 && b.took >= 2 && b.hurt < 0.3) { b.stun = 0; b.took = 0; b.q = 0.8; b.jump = 0.001; b.jx = b.x; b.tx = b.x > (G.lock[0] + G.lock[1]) / 2 ? G.lock[0] + 96 : G.lock[1] - 96; G.snd.fx('go', .7, .6); G.ring(b.x, b.y - 80, 0xff8c2e, 70); if (Math.abs(p.x - b.x) < 60) { p.vx = (p.x < b.x ? -1 : 1) * 260; p.vy = -160; } }
    if (b.jump) { b.jump += DT; const k = Math.min(1, b.jump / 0.8); b.x = b.jx + (b.tx - b.jx) * k; b.y = S.base - sin(k * PI) * 96; if (k >= 1) { b.jump = 0; b.y = S.base; G.shake(9); G.snd.fx('slam', .8); G.dust(b.x, S.base, 16); if (Math.abs(p.x - b.x) < 40 && p.y > S.base - 30) G.hurt(1, sgn(p.x - b.x) || 1); b.q = 0.9; } }
    if (b.two > 0) { if (b.stun > 0 || b.jump) b.two = 0; else if ((b.two -= DT) <= 0) { b.wind = 0; b.after = 0.35; toss(G, b, p.x + (p.x < b.x ? -1 : 1) * 120, 1.7); if (!b.tip3) { b.tip3 = 1; say(G, '“하나로는 안 되겠어. +둘 다+ 이리 와!”', 3); } } } /* 반쯤 지나면 물러설 자리에도 던진다 */
    b.open += ((b.stun > 0 ? 1 : 0) - b.open) * 0.12;
    const want = b.stun > 0 ? 0.6 : b.m ? (b.q > 0.12 ? 0 : 1) : b.after > 0 ? 1 : 0.15; b.after = (b.after || 0) - DT; b.wind += (want - b.wind) * (want > b.wind ? 0.4 : 0.12);
    if (!b.m && b.q < 0 && b.stun <= 0 && !b.jump) { b.n++; b.m = b.n % 3 === 0 ? 'fan' : 'lump'; b.q = b.m === 'lump' ? 0.75 : 0.55; G.snd.tone(110, .5, .2, 'sawtooth', 0, 70); }
    else if (b.m && b.q < 0) {
      const x = b.x + b.f * 60, y = b.y - 128;
      if (b.m === 'lump') { toss(G, b, p.x + p.vx * 0.3, rage ? 1.35 : 1.6); if (rage) b.two = 0.42; if (!b.tip) { b.tip = 1; G.hint('날아오는 덩어리에 못을 박고, 감았다가 놓는다. 던진 사람에게 돌아간다'); } }
      else embers(G, x, y, rage ? 5 : 3, 0.28, 170);
      b.m = ''; b.after = 0.35; b.q = rage ? 1.0 : 1.5; if (rage && b.n % 4 === 0 && !b.jump) { b.jump = 0.001; b.jx = b.x; b.tx = b.x > (G.lock[0] + G.lock[1]) / 2 ? G.lock[0] + 96 : G.lock[1] - 96; G.snd.fx('go', .7, .6); }
    }
    for (const q of G.objs.filter((o) => o.lump)) {
      q.t += DT; q.a += DT * (q.back ? 14 : 4); const mine = p.pin && p.pin.o === q;
      if (mine) { q.held = 1; q.vx *= 0.86; q.vy *= 0.86; q.x += q.vx * DT; q.y += q.vy * DT; }
      else if (q.held && !q.back) { q.back = 1; q.t = 0; G.snd.fx('go', .9, .8); G.ring(q.x, q.y, 0x8fd3f7, 30); G.hint(''); }
      if (q.back) { const a = Math.atan2(cy - q.y, cx - q.x), v = 300 + q.t * 700; q.x += cos(a) * v * DT; q.y += sin(a) * v * DT; if (Math.hypot(q.x - cx, q.y - cy) < 24 || q.t > 2.5) { q.dead = 1; G.shards(q.x, q.y, 0, -40, 40); G.shake(10); G.stopF(9); G.snd.fx('wall', .9); G.snd.fx('boom', .7); b.stun = 2.4; b.took = 0; b.m = ''; b.q = 1.2; b.jump = 0; b.y = S.base; b.hurt = 0; if (b.hp > 1) { b.hp--; G.snd.grow(1 - b.hp / b.max, b.max - b.hp); G.foe.querySelector('i').style.width = b.hp / b.max * 100 + '%'; } if (!b.tip2) { b.tip2 = 1; G.hint('감싸던 팔이 풀렸다. 지금 벤다'); G.hintT = 3; } } }
      else if (!mine) { q.vy += 300 * DT; q.x += q.vx * DT; q.y += q.vy * DT; if (!slashing(p) && Math.hypot(q.x - p.x, q.y - p.y + 24) < 26) { G.hurt(1, sgn(q.vx) || 1); q.dead = 1; G.shards(q.x, q.y, 0, 0, 20); } else if (q.y > S.base - 11) { q.dead = 1; G.shards(q.x, S.base - 10, 0, -60, 26); G.snd.fx('wall', .6, 1.2); G.shake(5); for (let i = -1; i < 2; i += 2) G.balls.push({ x: q.x, y: S.base - 16, vx: i * 130, vy: -90, t: 0, g: 260 }); } }
      if (q.dead) { if (mine) { p.pin = null; G.snd.line(0, 0); } G.objs.splice(G.objs.indexOf(q), 1); }
    }
    b.core = { x: cx, y: cy, open: b.stun > 0 }; if (slashing(p) && b.hurt <= 0 && Math.hypot(p.x - cx, p.y - 24 - cy) < 32) { if (b.stun > 0) wound(G, b, cx, cy, p.blue ? 2 : 1); else if (p.blue) wound(G, b, cx, cy, 1); else { clank(G, cx, cy); b.hurt = 0.25; } }
    else if (!slashing(p) && b.stun <= 0 && Math.abs(p.x - b.x) < 24 && p.y > b.y - 90) G.hurt(1, sgn(p.x - b.x) || -1);
  },
  draw(G, r, b) {
    const P = G.G, t = G.t, f = r.fx; P.clear(); M.thrower(P, { t, face: b.f, wind: b.wind, open: b.open, stun: b.stun > 0 ? 1 : 0 }); paint(G, r, b, P); if (b.m === 'lump' && P.throwAt) lump(r, b.x + P.throwAt[0], b.y + P.throwAt[1], 13, t * 3, t);
    for (const q of G.objs) if (q.lump) { lump(r, q.x, q.y, q.r, q.a, t); if (!q.back && !q.held) { f.style({ blend: 'add', lit: false, gain: 1, z: .3 }); f.ring(q.x, q.y, 19 + 2 * sin(t * 9), 1, 0xfff3e2, .8); } }
  },
  out(G) { return has(G, '하루') ? ['“하루는… ~그늘에 닿았나요.~”', '닿았다. +살았다+고 적혀 있었다.'] : ['“하루는… ~그늘에 닿았나요.~”', '대답할 말을 찾지 못했다.']; },
};
function lump(r, x, y, R, a, t) { const B = r.batch, f = r.fx, g = K.R.VIOLET; B.style(lump.st || (lump.st = K.makeStyle({ z: .385, occ: 0, emis: 0, outline: null, shade: 'flat' }))); const p = []; for (let i = 0; i < 8; i++) { const b = a + i * TAU / 8, q = R * (0.82 + 0.3 * hash1(i, 5)); p.push([x + cos(b) * q, y + sin(b) * q]); } for (let i = 0; i < 8; i++) { const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % 8], l = clamp(Math.round(4 - 3.4 * sin(a + (i + .5) * TAU / 8)), 1, 9); B.quad(x, y, x0, y0, x1, y1, x, y, g[l]); } f.style({ blend: 'add', lit: false, gain: 1, z: .37 }); f.glow(x, y, R + 9, 0xff7a2a, .35, 2); for (let i = 0; i < 3; i++) { const [x0, y0] = p[i * 2]; f.line(x, y, x0, y0, 1, 0xffd070, .8); } r.addLight({ x, y, radius: 70, color: [1, .5, .2], intensity: .7, soft: true }); }

/* ---------- 서기범: 도는 바늘을 피하고, 태엽 둘을 감아 시계를 세운다 */
const HAND = 168;
const keeper = {
  init(G, b) { const c = (G.lock[0] + G.lock[1]) / 2, S = G.S; b.x = c; b.a = PI * 0.75; b.open = 0; b.f = -1; b.py = S.base - 112; b.waves = []; b.dir = 1; b.flip = 0; b.ft = 6; b.stopped = 0; b.gate = 0; for (const [i, s] of [[0, -1], [1, 1]]) G.objs.push({ k: 'W', x: c + s * (G.lock[1] - G.lock[0] - 150) / 2, y: S.base - 108, id: 'boss' + i, turns: 1.6, hold: 4.2, v: 0, a: 0, sh: 0, boss: 1 }); if (!b.again) say(G, '“은수야, +계단으로.+ 숫자 세면서 내려가.”', 3.6); },
  step(G, b, DT) {
    const p = G.p, S = G.S, hard = 1 - b.hp / b.max, v0 = G.link.boss0 || 0, v1 = G.link.boss1 || 0, both = Math.min(v0, v1) > 0, full = Math.max(v0, v1) > .97 && Math.min(v0, v1) > .22; b.f = p.x < b.x ? -1 : 1;
    if (full && !b.stopped && !(b.cool > 0)) { b.stopped = 1; b.took = 0; G.snd.fx('latch', 1, .7); G.snd.fx('bell', .8, .6); G.shake(6); G.ring(b.x, b.py, 0xffd676, 90); if (!b.tip2) { b.tip2 = 1; G.hint('시계가 멈췄다. 시계판이 열린 동안 벤다'); G.hintT = 3; } } b.cool = (b.cool || 0) - DT; if (!both) b.stopped = 0; if (b.took >= 3 && b.hurt < 0.3 && b.open > .3) { b.took = 0; if (b.stopped) { b.stopped = 0; b.cool = 1.5; for (const q of G.objs) if (q.boss) q.v = 0; if (G.shd) { G.shd.o.sh = 0; G.shd = null; } G.snd.fx('shut', .8); } }
    if (hard > .3 && !b.stopped) { if (b.flip > 0) { if ((b.flip -= DT) <= 0) { b.dir = -b.dir; b.ft = hard > .6 ? 4.6 : 7; G.snd.fx('go2', .9, .7); if (!b.tip3) { b.tip3 = 1; say(G, '“*돌아가.* 걔가 계단에 있던 때로.”', 3.4); } } } else if ((b.ft -= DT) <= 0) { b.flip = 0.7; G.snd.fx('latch', .9, .6); G.shake(3); } } /* 바늘이 덜컥 멎으면, 거꾸로 돈다 */
    const sp = (0.95 + hard * 0.75) * (b.stopped || b.flip > 0 ? 0 : b.dir), a0 = b.a; b.a += sp * DT; const top = Math.floor((b.a + PI / 2) / TAU) !== Math.floor((a0 + PI / 2) / TAU);
    if (top) { G.snd.fx('bell', .7, .8); G.shake(3); b.n++; if (b.n === 1) { G.hint('벽의 톱니 둘을 다 감으면 시계가 멈춘다. 하나는 그림자에게 맡겨도 된다'); G.hintT = 6; } for (const s of [-1, 1]) b.waves.push({ x: b.x + s * 20, s, t: 0 }); if (hard > .4 && G.en.length < 2) { const s = b.n & 1 ? 1 : -1; G.en.push({ k: 'guard', x: b.x + s * 210, y: S.base, s: S.solids.at(-1), f: -s, t: 0, w: 0, i: 2, sum: 1 }); } }
    const open = b.stopped; b.open += ((open ? 1 : 0) - b.open) * 0.14; if (Math.floor(b.a * 6 / PI) !== Math.floor(a0 * 6 / PI)) G.snd.fx('tick', .35, .8);
    // 바늘: 곧게 나는 동안에는 지나간다
    const ax = cos(b.a), ay = sin(b.a), rx = p.x - b.x, ry = p.y - 22 - b.py, u = clamp(rx * ax + ry * ay, 30, HAND), d = Math.hypot(rx - ax * u, ry - ay * u); if (d < 15 && !(p.zip > 0) && !b.stopped && u > 34) G.hurt(1, sgn(-ay) || 1);
    for (const w of [...b.waves]) { w.t += DT; w.x += w.s * 190 * DT; if (Math.abs(p.x - w.x) < 11 && p.y > S.base - 15) G.hurt(1, w.s); if (w.x < G.lock[0] || w.x > G.lock[1]) b.waves.splice(b.waves.indexOf(w), 1); }
    const cx = b.x + b.f * 2, cy = b.y - 72; b.core = { x: cx, y: cy, open: b.open > .5 }; if (slashing(p) && b.hurt <= 0 && Math.hypot(p.x - cx, p.y - 24 - cy) < 34) { if (b.open > .5) wound(G, b, cx, cy, p.blue ? 2 : 1); else { clank(G, cx, cy); b.hurt = 0.25; } } else if (!slashing(p) && b.open < .5 && Math.abs(p.x - b.x) < 30 && p.y > b.y - 90) G.hurt(1, sgn(p.x - b.x) || -1);
  },
  draw(G, r, b) {
    const P = G.G, t = G.t, f = r.fx, B = r.batch; f.style({ blend: 'add', lit: false, gain: 1, z: .6 }); f.ring(b.x, b.py, HAND + 6, 1, 0xffb464, .35); for (let i = 0; i < 12; i++) { const a = i * TAU / 12, l = i % 3 ? 6 : 12; f.line(b.x + cos(a) * (HAND - l), b.py + sin(a) * (HAND - l), b.x + cos(a) * HAND, b.py + sin(a) * HAND, i % 3 ? 1 : 3, 0xffd676, .55); }
    P.clear(); M.keeper(P, { t, face: b.f, open: b.open, spin: b.a * .5 }); paint(G, r, b, P);
    const jt = b.flip > 0 ? .035 * sgn(sin(t * 70)) : 0, ax = cos(b.a + jt), ay = sin(b.a + jt), hot = b.stopped ? 0x9c8078 : b.flip > 0 ? 0xfff3e2 : 0xff8c2e, sx = cos(b.a / 12), sy = sin(b.a / 12); B.style(G.rd); B.line(b.x + ax * 26, b.py + ay * 26, b.x + ax * HAND, b.py + ay * HAND, 7, 0x120c18); B.style(G.rs); B.line(b.x + ax * 28, b.py + ay * 28, b.x + ax * (HAND - 2), b.py + ay * (HAND - 2), 3, hot); f.style({ blend: 'add', lit: false, gain: 1, z: 0 }); if (!b.stopped) for (let i = 1; i < 6; i++) { const a = b.a - i * .05 * b.dir; f.line(b.x + cos(a) * 60, b.py + sin(a) * 60, b.x + cos(a) * HAND, b.py + sin(a) * HAND, 2, 0xff7a2a, .22 - i * .035); } f.line(b.x, b.py, b.x + sx * 60, b.py + sy * 60, 2, 0xffd676, .4); r.addLight({ x: b.x + ax * 120, y: b.py + ay * 120, radius: 80, color: [1, .5, .2], intensity: b.stopped ? .1 : .6, soft: true });
    for (const w of b.waves) { const h = 13 + 3 * sin(w.t * 30); f.quad(w.x - 5, G.S.base, w.x + 5, G.S.base, w.x + w.s * 3, G.S.base - h, w.x + w.s * 3, G.S.base - h, 0xffb464, .9); f.quad(w.x - w.s * 18, G.S.base, w.x, G.S.base, w.x, G.S.base - h * .5, w.x, G.S.base - h * .5, 0xff7a2a, .5); r.addLight({ x: w.x, y: G.S.base - 8, radius: 40, color: [1, .5, .2], intensity: .5, soft: true }); }
  },
  out(G) { G.objs = G.S.objs = G.objs.filter((q) => !q.boss); return has(G, '서은수') ? ['“아이가… ~다 내려왔습니까.~”', '내려왔다. 숫자를 +다 세면서.+'] : ['“아이가… ~다 내려왔습니까.~”', '시계만 대답 대신 한 번 울렸다.']; },
};

/* ---------- 온지평, 32세: 내가 하는 대로 한다. 끝에는 싸우지 않는다 */
const own = {
  init(G, b) { b.x = G.lock[1] - 130; b.vx = b.vy = 0; b.f = -1; b.m = 'stand'; b.q = 1.6; b.k2 = 0; b.path = []; b.echo = null; b.tr = []; b.said = b.said || 0; b.on = 1; b.took = b.must = 0; b.ph0 = b.hp > 11 ? 0 : b.hp > 7 ? 1 : 2; if (!b.again) say(G, '“…+누구야.+”', 2.6); },
  step(G, b, DT) {
    const p = G.p, S = G.S, [l0, l1] = G.lock, far = p.x - b.x, ph = b.hp > 11 ? 0 : b.hp > 7 ? 1 : 2; b.q -= DT; b.path.push([p.x, p.y, p.f, slashing(p) ? 1 : 0, p.pin ? [p.pin.x, p.pin.y] : 0, p.on, p.vx, p.vy, p.k]); if (b.path.length > 100) b.path.shift(); if (b.tr.length > 12 || (b.m !== 'dash' && b.m !== 'spin')) b.tr.shift();
    const L = [[12, '“*놓으면 떨어져.*”'], [8, '“하루만 더. ~하루만.~”'], [5, '“그 손, *너도 못 펴잖아.*”']]; if (b.said < 3 && b.hp <= L[b.said][0]) { say(G, L[b.said][1], 3.4); b.said++; }
    if (b.hp <= 2 && b.m !== 'hold') { b.m = 'hold'; b.echo = null; b.hold = 0; G.foe.hidden = true; G.balls.length = G.en.length = 0; G.snd.music('last'); G.shake(6); b.tx = (l0 + l1) / 2; }
    if (b.m === 'hold') { // 막지도 않는다. 붙들고 있을 뿐이다
      if (b.y < S.base) { b.vy += 900 * DT; b.y = Math.min(S.base, b.y + b.vy * DT); } b.f = 1; b.on = b.y >= S.base; b.hold += DT; if (b.on && Math.abs(b.tx - b.x) > 3) { b.f = sgn(b.tx - b.x); b.x += b.f * 70 * DT; b.k2 += 70 * DT / 62; b.walk = 1; } else b.walk = 0; b.core = null;
      if (b.hold > 1.2 && !b.h1) { b.h1 = 1; G.say('더는 막지 않는다. 줄만 붙들고 있다.', 0, 4); } if (slashing(p) && Math.hypot(p.x - b.x, p.y - b.y) < 30 && b.hurt <= 0) { b.hurt = 0.6; G.snd.tone(330, .8, .12, 'sine'); G.ring(b.x, b.y - 24, 0x8fd3f7, 24); if (!b.h2) { b.h2 = 1; G.say('베어지지 않는다.', 0, 2.6); } p.fly = 0; }
      if (b.hold > 4 && !b.walk) G.hint('곁에 가서 선다'); if (!b.walk && p.on && !p.pin && Math.abs(p.x - b.x) < 30 && Math.abs(p.vx) < 60) { b.near = (b.near || 0) + DT; if (b.near > 0.35 && !b.h3) { b.h3 = 1; G.hint(''); G.say('“이제 +내가 들게.+”', 0, 3); G.snd.beat(); } if (b.near > 2.2) G.bossOut(); } else if (!b.h3) b.near = 0; else if ((b.near += DT) > 2.2) G.bossOut(); return;
    }
    /* 두 대를 맞거나 국면이 바뀌면 못을 박고 건너편으로 물러난다. 바뀐 국면은 새 기술부터 보여 준다 */
    if (b.m === 'rest' && b.hurt < .32 && (b.took >= 2 || ph > b.ph0)) { if (ph > b.ph0) { b.ph0 = ph; b.must = 1; } b.took = 0; b.m = 'flee'; b.q = b.q0 = .62; b.x0 = b.x; b.y0 = b.y; b.tx = p.x < (l0 + l1) / 2 ? l1 - 84 : l0 + 84; if (Math.abs(b.tx - b.x) < 60) b.tx = (l0 + l1) / 2; b.px = (b.x + b.tx) / 2; b.py = S.base - 190; b.f = sgn(b.tx - b.x) || 1; b.vx = b.vy = 0; G.snd.pin(); G.snd.fx('go2', .7, .8); G.ring(b.x, b.y - 26, 0xff8c2e, 40); }
    if (b.m === 'flee') { const u = clamp(1 - b.q / b.q0, 0, 1), e = u * u * (3 - 2 * u); b.x = b.x0 + (b.tx - b.x0) * e; b.y = b.y0 + (S.base - b.y0) * e - Math.sin(Math.PI * u) * 54; b.sa = Math.atan2(b.y - 26 - b.py, b.x - b.px); b.tr.push([b.x, b.y - 24]); if (b.tr.length > 12) b.tr.shift(); b.on = 0; b.core = { x: b.x, y: b.y - 24, open: false }; if (b.q < 0) { b.y = S.base; b.on = 1; b.tr.length = 0; b.f = sgn(p.x - b.x) || 1; if (b.must) { b.must = 0; b.mv = 1; b.m = 'spin0'; b.q = .62; if (ph === 2) b.echo = { t: 0 }; G.snd.tone(1900, .06, .12, 'square', 0, 900); } else { b.m = 'stand'; b.q = .3; } } return; }
    const hits = (d = 24) => Math.hypot(p.x - b.x, p.y - b.y) < d;
    if (b.m === 'stand') { b.f = sgn(far) || -1; const v = Math.abs(far) > 110 ? 150 : 0; b.x += b.f * v * DT; b.k2 += v * DT / 62; b.run = v > 0; if (b.q < 0) { b.n++; b.m = b.n % 3 === 0 && ph ? 'spin0' : 'aim'; b.q = ph === 2 ? 0.42 : 0.58; b.ch = ph === 2 ? 2 : ph && b.n % 2 ? 1 : 0; b.run = 0; G.snd.tone(1900, .06, .12, 'square', 0, 900); if (ph && b.n % 4 === 2 && !b.echo) b.echo = { t: 0 }; } }
    else if (b.m === 'aim') { if (b.q > 0.18) { b.f = sgn(far) || -1; const a = Math.atan2(p.y - 24 + p.vy * .05 - (b.y - 26), far + p.vx * 0.1); b.a = a; } if (b.q < 0) { b.m = 'dash'; const d = Math.min(330, Math.hypot(far, p.y - b.y) + 90); b.q = d / 680; b.vx = cos(b.a) * 680; b.vy = sin(b.a) * 680; G.snd.fx('chain', .7, .8); G.snd.fx('go2', 1, .8); } }
    else if (b.m === 'dash') { b.x += b.vx * DT; b.y += b.vy * DT; b.tr.push([b.x, b.y - 24]); if (b.y > S.base) { b.y = S.base; b.vy = 0; } b.y = Math.max(b.y, 90); b.x = clamp(b.x, l0 + 14, l1 - 14); if (hits(27)) { if (slashing(p) && b.hurt <= 0) { G.stopF(12); G.shake(9); G.snd.fx('cut3', 1); G.snd.fx('clang', .8); G.fx2.push({ k: 'cut', x: (p.x + b.x) / 2, y: (p.y + b.y) / 2 - 22, a: 0.6, c: 0xffffff, t: 0, d: .22 }); G.fx2.push({ k: 'cut', x: (p.x + b.x) / 2, y: (p.y + b.y) / 2 - 22, a: -0.6, c: p.blue ? 0x8fd3f7 : 0xffd676, t: 0, d: .22 }); const blue = p.blue; bounce(G, b.x, 240); b.vx = -b.vx * .3; b.vy = -160; b.m = 'rest'; b.q = blue ? 1.7 : 0.9; b.clash = 1; } else G.hurt(1, sgn(b.vx) || 1); } if (b.q < 0 && b.m === 'dash' && b.ch > 0) { b.ch--; b.m = 'aim'; b.q = 0.36; b.vx = b.vy = 0; b.f = sgn(p.x - b.x) || 1; G.snd.pin(); G.ring(b.x, b.y - 26, 0xff8c2e, 22); } // 그도 못을 이어 박는다
      if (b.q < 0 && b.m === 'dash') { b.m = 'rest'; b.q = ph === 2 ? 0.8 : 1.05; b.vx *= .2; b.vy = 0; } }
    else if (b.m === 'spin0') { if (b.q < 0) { b.m = 'spin'; b.took = 0; b.px = clamp(p.x, l0 + 100, l1 - 100); b.py = S.base - 128; b.R = 96; b.sa = Math.atan2(b.y - 26 - b.py, b.x - b.px); b.q = 2.1; b.w = 0; b.dir = b.x < b.px ? -1 : 1; G.snd.pin(); b.mv = 0; } }
    else if (b.m === 'spin') { b.w = Math.min(5.2 + ph, b.w + 7 * DT); b.sa += b.dir * b.w * DT; const tx = b.px + cos(b.sa) * b.R, ty = b.py + sin(b.sa) * b.R + 26; b.x += (tx - b.x) * .35; b.y += (Math.min(ty, S.base) - b.y) * .35; b.f = -sgn(sin(b.sa) * b.dir) || 1; b.tr.push([b.x, b.y - 24]); if (hits(24) && !slashing(p)) G.hurt(1, sgn(p.x - b.px) || 1); if (b.q < 0) { b.m = 'aim'; b.q = 0.24; b.a = Math.atan2(p.y - 24 - (b.y - 26), far); } }
    else if (b.m === 'rest') { b.vy += 900 * DT; b.y = Math.min(S.base, b.y + b.vy * DT); b.x = clamp(b.x + b.vx * DT, l0 + 14, l1 - 14); b.vx *= .94; if (b.y >= S.base) b.vy = 0; if (b.q < 0 && b.y >= S.base) { b.m = 'stand'; b.q = ph === 2 ? 0.3 : 0.6; } }
    b.on = b.y >= S.base - 1; b.core = { x: b.x, y: b.y - 24, open: b.m === 'rest' };
    if ((b.m === 'stand' || b.m === 'aim' || b.m === 'spin0') && slashing(p) && (!p.blue || b.mv) && b.hurt <= 0 && Math.hypot(p.x - b.x, p.y - b.y) < 30) { clank(G, b.x, b.y - 24); b.hurt = 0.3; if (!b.mv) b.q = Math.min(b.q, 0.25); } // 서 있을 때는 나처럼 받아친다
    else if (b.m !== 'dash' && slashing(p) && b.hurt <= 0 && Math.hypot(p.x - b.x, p.y - b.y) < 30) { wound(G, b, b.x, b.y - 24, b.m === 'rest' && p.blue ? 2 : p.blue ? 2 : 1); { b.m = 'rest'; b.q = [0.95, 0.7, 0.55][ph]; b.vx = -sgn(p.x - b.x) * 190; b.vy = -150; } }
    // 되풀이하는 그림자: 방금 전의 내가 나를 벤다
    if (b.echo) { b.echo.t += DT; const e = b.path[b.path.length - 78]; if (e && b.echo.t > .5) { b.echo.e = e; if (e[3] && Math.hypot(p.x - e[0], p.y - e[1]) < 20 && !slashing(p)) G.hurt(1, sgn(e[6]) || 1); } if (b.echo.t > 6.5) { G.ring(e ? e[0] : b.x, (e ? e[1] : b.y) - 24, 0x542c44, 30); b.echo = null; } }
  },
  draw(G, r, b) {
    const P = G.P, Q = G.G, t = G.t, f = r.fx, B = r.batch, me = (x, y, o, dark, rim) => { Q.clear(); M.hero(Q, { wheel: false, plain: 1, t, ...o }); if (dark) { Q.tint(0x0b0712, dark); Q.rim(-1, -1, rim, 0.85, 0.4); } Q.draw(r, x, y, 0.392); return [x + Q.hand[0], y + Q.hand[1]]; };
    if (b.tr.length > 1) { f.style({ blend: 'add', lit: false, gain: 1, z: .4 }); for (let i = 1; i < b.tr.length; i++) { const k = i / b.tr.length; f.band(b.tr[i - 1][0], b.tr[i - 1][1], b.tr[i][0], b.tr[i][1], 12 * k, 13 * k, 0xc8401c, .4 * k); } }
    if (b.echo?.e) { const e = b.echo.e, a = e[4] ? Math.atan2(e[1] - 26 - e[4][1], e[0] - e[4][0]) - PI / 2 : 0, h = me(e[0], e[1], e[4] ? { mode: 'swing', face: e[2], a: ((e[2] * a + PI) % TAU + TAU) % TAU - PI, wind: 2.5 } : { mode: e[3] ? 'slash' : e[5] ? (Math.abs(e[6]) > 24 ? 'run' : 'idle') : 'fall', k: e[8], face: e[2], a: e[3] ? 1 : undefined }, .96, e[3] ? 0xff8c2e : 0x82466a); if (e[4]) { B.style(G.rs); B.line(h[0], h[1], e[4][0], e[4][1], 1, 0x542c44); } }
    let o = { face: b.f, mode: 'idle', wind: 2.4, k: b.k2 }; if (b.m === 'hold') o = { ...o, mode: b.walk ? 'run' : 'idle', a: b.walk ? .15 : 0, hand: b.walk ? undefined : [5, -44], nail: null }; else if (b.run && b.m === 'stand') o.mode = 'run'; else if (b.m === 'aim' || b.m === 'spin0') o = { ...o, mode: 'throw' }; else if (b.m === 'dash') o = { ...o, mode: 'slash', a: clamp(Math.atan2(b.vy, Math.abs(b.vx) + 1) + 1.3, .3, 2.3), wind: 0 }; else if (b.m === 'spin' || b.m === 'flee') { const a = b.sa - PI / 2; o = { ...o, mode: 'swing', a: ((b.f * a + PI) % TAU + TAU) % TAU - PI }; } else if (b.m === 'rest') o = { ...o, mode: b.on ? 'kneel' : 'fall' };
    const h = me(b.x, b.y, o, b.m === 'hold' ? .5 : .84, b.hurt > .3 ? 0xffd676 : b.m === 'rest' ? 0x8fd3f7 : 0xff8c2e); B.style(G.rs);
    if (b.m === 'hold') { B.line(h[0], h[1], b.x + 60, -10, 1, 0x8fd3f7); r.addLight({ x: h[0], y: h[1], radius: 70, color: [.35, .7, 1], intensity: .6, soft: true }); } else B.line(h[0], h[1], h[0] + 190, -20, 1, 0x5c2a30); if (b.m === 'spin' || b.m === 'flee') { B.line(h[0], h[1], b.px, b.py, 1.4, 0xff8c2e); f.style({ blend: 'add', lit: false, gain: 1, z: 0 }); f.star(b.px, b.py, 8, 0xffb464, 1); }
    if (b.m === 'spin0') { f.style({ blend: 'add', lit: false, gain: 1, z: 0 }); f.ring(clamp(G.p.x, G.lock[0] + 100, G.lock[1] - 100), G.S.base - 128, 96, 1, 0xff7a2a, .5); }
    if (b.m === 'aim') { const a = b.a ?? 0, k = clamp(1 - b.q / .5, 0, 1); f.style({ blend: 'add', lit: false, gain: 1, z: 0 }); f.line(b.x, b.y - 26, b.x + cos(a) * 340, b.y - 26 + sin(a) * 340, b.q < .18 ? 3 : 1, b.q < .18 ? 0xffe0a0 : 0xff7a2a, .35 + .5 * k); }
    if (b.m !== 'hold') { f.style({ blend: 'add', lit: false, gain: 1, z: .37 }); f.rect(Math.round(b.x + b.f * 5 - 1), Math.round(b.y - 40), 3, 1, 0xffd070, 1); f.style({ blend: 'add', lit: false, gain: 1, z: .42 }); f.glow(b.x, b.y - 26, 46, 0xc8401c, .32, 3); r.addLight({ x: b.x, y: b.y - 26, radius: 110, color: [1, .45, .16], intensity: .9, soft: true }); }
  },
  out() { return null; },
};
/** 큰 몸의 마무리 그림: 맞은 순간의 빛, 가장자리 */
function paint(G, r, b, P) { const t = G.t, f = r.fx, c = b.core; if (b.hurt > 0.4) P.tint(0xffd676, 0.6); P.rim(-1, -1, 0xf0a890, 0.7, 0.35); P.draw(r, b.x, b.y + 2, 0.41); if (c) { f.style({ blend: 'add', lit: false, gain: 1, z: .37 }); if (c.open) { f.ring(c.x, c.y, 17 + 3 * sin(t * 8), 2, 0xffd676, .9); f.ring(c.x, c.y, 26 + 3 * sin(t * 8 + 1), 1, 0xfff3e2, .4); } r.addLight({ x: c.x, y: c.y, radius: 110, color: [1, .45, .16], intensity: c.open ? 1 : .55, soft: true }); } }

const KIND = { thrower, keeper, own };
export function bossIn(G) {
  const o = G.S.boss, l = o.x - 60; G.lock = [l, l + Math.max(G.W, 540)]; const b = G.boss = { k: o.kind, x: 0, y: G.S.base, hp: o.hp, max: o.hp, t: 0, q: 2, open: 0, hurt: 0, m: '', n: 0 };
  G.foe.firstChild.textContent = bossName(G, b); G.foe.hidden = false; G.foe.querySelector('i').style.width = '100%'; G.snd.scene('boss'); G.snd.grow(0); G.shake(6); G.snd.snap(); KIND[o.kind].init(G, b);
}
/** 매듭이 다 풀렸다: 그 국면의 처음으로 돌아간다. 마지막에 붙들고 선 뒤로는 되돌리지 않는다 */
const PHASE = { thrower: [1, .5], keeper: [1, .667, .334], own: [1, .688, .438] };
export function bossAgain(G) {
  const b = G.boss; if (b.m === 'hold') return; const at = PHASE[b.k].map((u) => Math.round(u * b.max)).filter((h) => h >= b.hp).at(-1) ?? b.max, keep = { k: b.k, max: b.max, hp: at, said: b.said, tip: b.tip, tip2: b.tip2, tip3: b.tip3, again: 1, x: 0, y: G.S.base, t: 0, q: 2, open: 0, hurt: 0, m: '', n: Math.max(1, b.n) };
  G.objs = G.S.objs = G.objs.filter((q) => !q.lump && !q.boss); if (G.shd) G.shd = null; G.balls.length = 0; G.en.length = 0; G.hint(''); G.boss = keep; G.snd.grow(1 - at / b.max); G.safe = [G.lock[0] + 60, G.S.base]; G.foe.querySelector('i').style.width = at / b.max * 100 + '%'; G.foe.firstChild.textContent = bossName(G, keep); KIND[b.k].init(G, keep);
}
export const stepBoss = (G, ws) => { const b = G.boss; b.t += ws / 60; b.hurt -= 1 / 60; KIND[b.k].step(G, b, ws / 60); };
export const drawBoss = (G, r) => KIND[G.boss.k].draw(G, r, G.boss);
export const bossWords = (G, b) => KIND[b.k].out(G, b);
/** 말풍선 꼬리가 가리킬 자리: 상대의 머리 위 */
export const bossHead = (G, b) => [b.x, b.k === 'own' ? b.y - 60 : b.k === 'keeper' ? G.S.base - 92 : (b.y || G.S.base) - 104];
