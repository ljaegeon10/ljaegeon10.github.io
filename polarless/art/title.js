// 처음 화면: 별이 돌던 하늘이 못 하나에 박혀 멈춰 있고, 그 끝에 묶인 줄을 한 사람이 붙들고 있다. 못은 제목의 한 획이다
import * as K from './kit.js';
import * as Wd from './world.js';
import { Puppet, joint, mix } from './puppet.js';
import { C } from './people.js';
const { R, Z, put, lin, hash1, clamp } = K, TAU = Math.PI * 2, rnd = Math.round, { sin, cos } = Math;

/* ---------- 제목 글자. 게임과 같은 크기의 점으로 그린다 */
const bar = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1 - 3, y1], [x0, y1]], box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const RIEUL = (x) => [bar(x, x + 31, 5, 11), box(x + 25, 5, x + 31, 33), box(x, 27, x + 31, 33), box(x, 27, x + 6, 55), bar(x, x + 34, 49, 55)];
const POL = [bar(2, 45, 0, 6), box(11, 6, 17, 13), box(29, 6, 35, 13), bar(0, 48, 13, 19), box(20, 23, 26, 29), bar(-3, 51, 29, 35), box(3, 39, 43, 44), box(38, 39, 43, 51), box(3, 47, 43, 51), box(3, 47, 8, 59), bar(3, 46, 54, 59)];
const LA = [...RIEUL(60), box(100, 0, 106, 59), bar(106, 117, 26, 32)], RI = RIEUL(127), SEU = [[[212, 1], [219, 1], [219, 12], [198, 42], [189, 42], [212, 10]], [[215, 16], [219, 9], [242, 42], [233, 42]], bar(187, 245, 49, 55)];
/** 글자 상자와, 못이 서는 자리(글자 상자 안에서). pin = 못 끝 */
export const LOGO = { w: 252, h: 104, x: 4, y: 30, nail: 171, pin: 74 };
/** 화면 크기마다 놓는 자리: 글자의 왼쪽 위, 못 끝, 사람의 발, 지붕, 메뉴 */
export const LAY = (W, H, por) => { const g = H - (por ? 40 : 30), x = por ? rnd((W - LOGO.w) / 2) : Math.min(rnd(W * .452), W - LOGO.w - 6), y = por ? 34 : Math.max(2, rnd(H * .235) - LOGO.y), fx = por ? rnd(W * .34) : rnd(W * .23); const pin = [x + LOGO.x + LOGO.nail, y + LOGO.y + LOGO.pin], sr = Math.max(58, rnd(H * .25)), mx = por ? x + LOGO.x : Math.max(x + LOGO.x, fx + sr + 14), rope = g - 84 + (pin[1] - g + 84) * (mx - fx - 22) / (pin[0] - fx - 22); return { x, y, pin, fx, g, sx: fx - 6, sy: rnd(g - H * .16), sr, edge: fx + (por ? 66 : 62), mx, my: rnd(por ? pin[1] + 12 : Math.max(pin[1] + 12, rope + 9)) }; };
/** 화면 한 장 크기의 장면. 카메라는 움직이지 않는다 */
export const TITLE = (W, H, por) => { const q = LAY(W, H, por); return { place: 'dusk', ttl: 1, por, W, H, base: q.g, start: q.fx, foes: [], objs: [], solids: [[-60, q.edge, q.g, 0]] }; };

/* ---------- 하늘: 왼쪽은 지지 않는 해, 오른쪽은 오지 않는 밤 */
const TS = [0xfff3cc, 0xffe3a6, 0xffc878, 0xffa256, 0xf47c44, 0xd8583e, 0xac4548, 0x7c3f54, 0x563a5a, 0x3b355a, 0x283052, 0x1b2846, 0x121e38, 0x0c162b, 0x080f20];
const CITY = K.rampFrom([0x070b18, 0x0f1628, 0x1a2338, 0x2a344c, 0x44506a, 0x6e7a90], 10);
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const field = (W, H, por) => { const q = LAY(W, H, por), { sx, sy } = q, [px, py] = q.pin; return (x, y) => { const d = Math.hypot((x - sx) / 1.3, y - sy) / H, R0 = Math.hypot(x - px, y - py), u = R0 / 9, i = Math.floor(u), f = u - i, w = hash1(i, 3) * (1 - f) + hash1(i + 1, 3) * f; return clamp(.02 + 1.12 * (1 - Math.exp(-d * 1.55)) + (w - .5) * .07 - .02, 0, 1); }; };
export const TTL = {
  haze: { color: 0x3b355a, from: 0.04, to: 0.3 }, ramps: [TS, CITY],
  env: { sky: { top: lin(0x0c162b), bottom: lin(0xf47c44) }, ambient: { near: [0.17, 0.17, 0.24], far: [0.3, 0.3, 0.4] }, sun: { dir: [-0.9, 0.3], color: [1, .66, .36], intensity: 1.3, face: 0.3, wrap: 0.5, cast: { floor: 0.4, floorFar: 0.5, dist: 60, casterDist: 26 } }, gi: { sky: [0.05, 0.05, 0.1], skyBelow: 0.05 }, rim: { plane: true, width: 2, color: [1, 0.66, 0.36], gain: 1.3 }, litClamp: 0.9 },
  sky(L, S) {
    const { w, h } = L, F = field(w, h, S.por), q = LAY(w, h, S.por), n = TS.length - 1; L.brush({ z: 1, occ: 0, emis: 0, nx: 0, ny: 0, mat: { unlit: true } });
    for (let y = 0; y < h; y++) { let x0 = 0, c0 = -1; for (let x = 0; x <= w; x++) { const c = x === w ? -2 : TS[Math.min(n, Math.floor(F(x, y) * n + (BAY[(y & 3) * 4 + (x & 3)] + .5) / 16 * .8 + .1))]; if (c !== c0) { if (x > x0) L.rect(x0, y, x - x0, 1, c0); x0 = x; c0 = c; } } }
    const { sx, sy, sr: r } = q; for (let j = -r; j <= r; j++) { const a = rnd(Math.sqrt(r * r - j * j)), cut = j > r * .15 && (j - rnd(r * .15)) % 9 < (j - r * .15) / r * 6; if (!cut) L.rect(sx - a, sy + j, a * 2, 1, j < -r * .3 ? 0xfffbe6 : j < r * .3 ? 0xfff3cc : 0xffe3a6); }
  },
  nail(L, S) { const { w, h } = L, q = LAY(w, h, S.por); Wd.town(L, { x0: -10, x1: w, y: h - 6, seed: 47, s: 0.5, w: [14, 34], h: (x) => 20 + 7 * sin(x * 0.03) + 10 * Math.max(0, 1 - Math.abs(x - w * .5) / (w * .16)), z: 0.89, detail: 0.3, ramp: CITY, body: 4, tank: 0.12, lit: 0.1 }); },
  far(L, S) { const { w, h } = L; Wd.town(L, { x0: -14, x1: w, y: h + 4, seed: 31, s: 0.72, w: [24, 54], h: (x) => 15 + 6 * sin(x * 0.045) + (x > w * .86 ? 16 * (x / w - .86) / .14 : 0), z: 0.82, detail: 0.5, ramp: CITY, body: 2, lit: 0.3 }); },
  mid() {},
  ground(L, [x0, x1, y], i, WH) { const lamps = []; Wd.house(L, x0, WH + 6, x1 - x0, WH + 2 - y, { z: Z.SURFACE, ramp: CITY, body: 2, seed: 77, s: 1.35, occ: 255, tank: 0, lit: 1, lamps }); put(L, K.shapeEdge(K.shapeRect(x0 - 3, y, x1 - x0 + 6, 5), { kind: 'chip', sides: 'top', amp: 1, cell: 16, seed: i }), K.formPlane({ pitch: 58 }), CITY, 5, null, { z: Z.SURFACE - 0.004, occ: 255 }); },
};

/* ---------- 멈춘 별의 자국. 모두 같은 각도만큼 돌다가 멈췄다 */
let TR = null; const SPAN = .5;
function trails(W, H, por, off) {
  const key = [W, H, por, rnd(off * 1200)].join(); if (TR?.key === key) return TR.runs; const q = LAY(W, H, por), [px, py] = q.pin, F = field(W, H, por), runs = [], far = Math.max(Math.hypot(px, py), Math.hypot(px, H - py), Math.hypot(W - px, H - py)); let id = 0;
  for (let R0 = 11; R0 < far; R0 += (R0 < 150 ? 2.6 : R0 < 230 ? 4 : 7) * (.7 + .8 * hash1(id, 1))) { const n = 1 + Math.floor(Math.min(1.3, R0 / 110) + hash1(id, 9)); for (let k = 0; k < n; k++) { id++; const a0 = (k + hash1(id, 2) * .9) / n * TAU + off, sp = SPAN * (.72 + .5 * hash1(id, 4)), br = hash1(id, 5), m = Math.ceil(R0 * sp); let lx = 1e9, ly = 0, run = null;
    for (let i = 0; i <= m; i++) { const a = a0 - sp * i / m, x = rnd(px + cos(a) * R0), y = rnd(py + sin(a) * R0); if (x === lx && y === ly) continue; lx = x; ly = y; if (x < 0 || y < 0 || x >= W || y >= H) { run = null; continue; } const t = F(x, y), u = 1 - i / m, box = x > q.mx - 8 && x < q.mx + 250 && y > q.y + LOGO.y - 6 && y < py - 2 ? .5 : x > q.mx - 8 && x < q.mx + 150 && y > py && y < q.g ? .6 : 0; if (t < .16 || Math.hypot(x - q.sx, y - q.sy) < q.sr + 4) { run = null; continue; } const lv = br * .75 + u * .5 - box - (t < .5 ? .25 : 0) + (R0 < 150 ? .12 : 0), c = t > .52 ? (lv > .8 ? 0xc8dcea : lv > .42 ? 0x7f96b4 : lv > .12 ? 0x4c6086 : 0x2e3d62) : t > .34 ? (lv > .7 ? 0xf6d2b4 : lv > .3 ? 0xd08a78 : 0x9a5a62) : lv > .3 ? 0xffe3a6 : 0xffb868; if (run && run[1] === y && run[3] === c && x === run[0] + run[2]) run[2]++; else if (run && run[1] === y && run[3] === c && x === run[0] - 1) { run[0]--; run[2]++; } else runs.push(run = [x, y, 1, c]); if (i === 0 && br > (t < .5 ? .85 : .5) && !box) runs.push([x - 1, y, 3, 0xf2f8ff], [x, y - 1, 1, 0xf2f8ff], [x, y + 1, 1, 0xf2f8ff]); } } }
  TR = { key, runs }; return runs;
}

const FACE = [
  '..........h.......h.............',
  '......h...hhh....hhh...h........',
  '.......hhh.hhhh.hhhhh.hhh.......',
  '........hhhhhhhhhhhhhhhhhh......',
  '...h..hhhhhwwhhhhwwhhhhhhhh.....',
  '....hhhhwwhhhhwwhhhhwwhhhhhh....',
  '.....hhhwhhhhwwhhhhhwwhmmhhh....',
  '.h..hhhhhhwwhhdhhwwhhhhmmmhhh...',
  '..hhhhhhhwwhhhdhhhwhhhhhmmmhh...',
  '...hhhhwwhhhddhhhhhhhhdhhmmhhh..',
  '....hhwhhhddhhhhhhhhdhhhdhmmhhh.',
  '..hhhhhhhdhhhhddhhhdhhhhdhhmmh..',
  '...hhhddhhhddddVVVhhVVhhVVhmh...',
  '.....hhhhhdddddVvEEEhEEEEEEvh...',
  '.....dhhdddhhddVvEEEEEEEEEEv....',
  '.....ddhhhhhdSdVVeeeeeeeeev.....',
  '.....dddhhhdsSsdVVVVVVVVVV......',
  '......dddhhdsSsdSSSSLLLLSS......',
  '......hdddddtsSsSSSLLLLSLLL.....',
  '.......hddddttssSSSSLLSSSLL.....',
  '........dhddttssSSSSSSSSss......',
  '.......dd.dhtttssSSSSSSSS.......',
  '......d....ttttssSSSSSkkk.......',
  '...........tttttssSSSSSSS.......',
  '...........ttttttssSSSSS........',
  '...........tttttttsssSSS........',
  '...........ttttttttssss.........',
  '...........ttttttttt............',
  '..........tttttttttt............',
], FP = { h: C.hair[1], w: C.hair[2], d: C.hair[0], m: C.lock[1], t: 0x4a2226, s: C.skin[0], S: C.skin[1], L: C.skin[2], k: 0x5a2c24, V: C.iron[0], v: C.iron[2], e: C.ember[1], E: C.ember[2] };
/* ---------- 줄을 붙든 사람. 뒤로 누워 버틴다. 키 약 110점 */
const BIG = new Puppet(290, 176, 180, 158);
/** q: { t, lean(기울기), slide } → 주먹의 자리 */
function holder(q) {
  const P = BIG, t = q.t, W = (i, a = 1) => a * sin(t * 4.2 - i * .8); P.clear(); P.frame(1, q.lean || 0, 24, 0, q.slide || 0, 0); const S = (v) => { P.seam = v; }, co = C.coat, ir = C.iron, tr = q.tr || 0;
  /* 망토: 바깥은 검은 방열포, 안은 딸의 이불. 밤바람에 낮 쪽으로 길게 눕는다 */
  S(-1); { const n = 9, st = Math.max(10.5, (q.fx - 20) / 9), U = [[-30, -72]], D = [[-16, -40]]; for (let i = 1; i <= n; i++) { const k = i / n, x = -30 - i * st; U.push([x, -72 + k * 24 + W(i, 5 * k + 1)]); D.push([x + 12 - k * 13, -40 + k * 28 + W(i + .7, 7 * k + 1)]); }
    for (let i = 0; i < n; i++) { const a = U[i], b = U[i + 1], d = D[i + 1], c = D[i]; P.poly([...a, ...b, ...d, ...c], co[1]); const M = (p, r, v) => [p[0] + (r[0] - p[0]) * v, p[1] + (r[1] - p[1]) * v]; if (i > 1) { const v0 = .5 + .1 * sin(i * 1.7 + t * 2); P.poly([...M(a, c, v0), ...M(b, d, v0), ...d, ...c], (i & 1) ? C.quilt[0] : C.line[1]); P.poly([...M(a, c, v0 + .22), ...M(b, d, v0 + .22), ...d, ...c], (i & 1) ? C.line[1] : C.quilt[0]); if (i % 3 === 0) P.poly([...M(a, c, v0 + .26), ...M(M(a, c, v0 + .26), M(b, d, v0 + .26), .5), ...M(M(a, c, .96), M(b, d, .96), .5), ...M(a, c, .96)], C.quilt[1]); } if (i > 3) P.line(...a, ...b, co[3], 1); } }
  /* 윈치 */
  S(co[0]); { const x = -45, y = -61, r = 25, sp = q.sp || 0; for (let i = 0; i < 14; i++) { const b = sp + i * TAU / 14; P.cap(x + cos(b) * r, y + sin(b) * r, x + cos(b) * (r + 2.6), y + sin(b) * (r + 2.6), 2.2, 1.8, ir[1]); } P.ell(x, y, r, r, ir[1], false, 16); P.ell(x, y, r - 1.5, r - 1.5, ir[2], false, 21); P.ell(x, y, 20, 20, C.quilt[0], false, 16.5); for (let i = 0; i < 9; i++) { const b = sp + i * TAU / 9; P.line(x + cos(b) * 17, y + sin(b) * 17, x + cos(b) * 20, y + sin(b) * 20, C.line[1], 1); } for (let i = 0; i < 6; i++) { const b = sp + i * TAU / 6; P.cap(x + cos(b) * 5, y + sin(b) * 5, x + cos(b) * 17, y + sin(b) * 17, 2.2, 1.6, ir[1]); } P.ell(x, y, 7.5, 7.5, ir[0]); P.e = 1; P.ell(x, y, 4.4, 4.4, C.ember[1]); P.ell(x, y, 2.4, 2.4, C.ember[2]); P.e = 0; }
  /* 먼 다리, 가까운 다리 */
  const leg = (hx, hy, fx, fy, c0, c1) => { const J = joint(hx, hy, fx, fy - 5, 28.5, 28.5, 1); S(co[0]); P.cap(hx, hy, J[0], J[1], 8, 5.6, c0); P.cap(J[0], J[1], J[2], J[3], 5.4, 4, c0); P.cap(J[0] + 1, J[1] - 2, J[0] + 2, J[1] + 3, 3.4, 2.6, c1); P.poly([J[2] - 5, J[3] - 6, J[2] + 5, J[3] - 6, J[2] + 14, J[3] + 1, J[2] + 14, J[3] + 5, J[2] - 6, J[3] + 5], C.leg[0]); P.line(J[2] - 5, J[3] - 5, J[2] + 5, J[3] - 5, ir[2], 1); P.line(J[2] - 5, J[3] + 4, J[2] + 13, J[3] + 4, ir[1], 1); };
  leg(-9, -44, 9, 0, C.leg[0], C.leg[1]);
  /* 먼 팔: 붕대를 감은 왼손. 펴지지 않는 손이 줄 앞쪽을 쥔다 */
  const hx = 22, hy = -84 + tr, h2x = 7, h2y = -81 + tr; { const J = joint(-20, -76, hx, hy, 23, 23, 1); S(co[0]); P.cap(-20, -76, J[0], J[1], 5.4, 4.6, co[0]); P.cap(J[0], J[1], J[2], J[3], 4.4, 3.8, C.band[0]); for (let i = 1; i < 5; i++) { const u = i / 5, x = J[0] + (J[2] - J[0]) * u, y = J[1] + (J[3] - J[1]) * u; P.line(x - 1, y - 4, x + 2, y + 4, mix(C.band[0], co[0], .45), 1); } P.cap(J[2] - 1, J[3], J[2] + 2, J[3], 5, 4.6, C.band[1]); P.line(J[2] - 2, J[3] - 3, J[2] + 4, J[3] - 3, C.band[2], 1); for (const d of [-1, 1, 3]) P.line(J[2] + d, J[3] - 1, J[2] + d, J[3] + 3, mix(C.band[0], co[0], .3), 1); }
  leg(-13, -43, 28, 0, C.leg[1], C.leg[2]);
  /* 몸: 긴 외투 */
  S(co[0]); P.poly([-37, -79, -24, -84, -14, -76, -4, -50, -4, -38, -18, -30, -28, -40, -40, -60], co[1]); P.poly([-26, -83, -14, -76, -4, -50, -8, -42, -16, -58, -24, -72], co[2]); /* 자락 */ P.poly([-24, -46, -4, -44, 6, -30, 2, -20, -6, -26, -14, -16 + W(2, 1.5), -26, -22 + W(3, 2), -36, -12 + W(4, 3), -38, -30], co[1]); P.poly([-8, -43, -3, -43, 6, -30, 2, -21, -4, -27], co[2]);
  S(-1); P.poly([-31, -56, -5, -50, -5, -46, -32, -51], ir[1]); P.poly([-13, -53, -7, -51.6, -7, -46.6, -13, -48], C.line[2]); P.line(-29, -74, -13, -54, ir[1], 1); P.line(-28, -74, -12, -54, ir[2], 1); P.line(-17, -74, -7, -52, co[3], 1);
  /* 세운 깃: 뒤쪽 */ S(co[0]); P.poly([-39, -93, -33, -95, -28, -84, -20, -76, -36, -76, -40, -84], co[2]); S(-1); P.line(-39, -93, -33, -95, co[3], 1); P.poly([-34, -92, -31, -90, -27, -82, -33, -80], C.line[0]);
  /* 머리: 고개를 들어 못을 본다 */
  const X = -27, Y = -100; S(-1); { const hw = Math.PI * 1.02; let x = X - 7, y = Y - 3; /* 머리를 묶은 자리 */ for (let i = 0; i < 8; i++) { const d = hw + sin(t * 5 - i * .8) * .2 - .1, nx = x + cos(d) * 5.4, ny = y - sin(d) * 5.4 * -1; P.cap(x, y, nx, ny, 3.4 - i * .4, 3 - i * .4, C.hair[i > 3 ? 0 : 1]); if (i < 5) P.line(x, y - 2, nx, ny - 2, C.hair[2], 1); x = nx; y = ny; } }
  S(co[0]); P.map(FACE, FP, X + 2, Y - 2 + (sin(t * 1.6) > .4 ? 1 : 0), 'eE'); /* 이불 조각 목도리가 목을 감싼다 */ S(co[0]); P.poly([X - 10, Y + 9, X - 2, Y + 11, X + 9, Y + 9, X + 13, Y + 12, X + 12, Y + 18, X + 3, Y + 21, X - 9, Y + 19, X - 12, Y + 14], C.line[1]); S(-1); P.poly([X - 3, Y + 11, X + 4, Y + 10.4, X + 3, Y + 21, X - 4, Y + 20], C.quilt[1]); P.poly([X + 9, Y + 9, X + 13, Y + 12, X + 12, Y + 18, X + 8, Y + 19], C.line[2]); P.line(X - 11, Y + 15, X + 2, Y + 16, mix(C.line[0], co[0], .4), 1); P.line(X + 2, Y + 16, X + 12, Y + 13, mix(C.line[0], co[0], .4), 1); S(co[0]); S(-1); P.line(X - 9, Y - 5, X - 9, Y, C.line[1], 1); P.line(X - 8, Y - 5, X - 8, Y, C.line[2], 1);
  /* 가까운 팔 */ { const J = joint(-27, -75, h2x, h2y, 21, 21, 1); S(co[0]); P.cap(-28, -76, J[0], J[1], 7, 5.4, co[2]); P.cap(J[0], J[1], J[2] - 4, J[3], 5.2, 4.4, co[1]); P.cap(J[2] - 6, J[3], J[2] - 4, J[3], 4.8, 4.8, ir[1]); P.cap(J[2] - 1, J[3], J[2] + 2, J[3], 4.8, 4.4, C.skin[0]); S(-1); for (const d of [-1, 1, 3]) P.line(J[2] + d, J[3] - 3, J[2] + d, J[3] + 3, mix(C.skin[0], co[0], .5), 1); P.line(-31, -81, -20, -79, co[3], 1); }
  /* 뒤에서 오는 해: 왼쪽과 위 가장자리만 탄다. 오른쪽에는 밤이 얇게 묻는다 */
  { const { w, h, c, em } = P, s = c.slice(); for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { const k = y * w + x; if (s[k] < 0 || em[k]) continue; const l1 = s[k - 1] < 0, l2 = s[k - 2] < 0, u = s[k - w] < 0, r1 = s[k + 1] < 0; if (l1) c[k] = mix(c[k], 0xffc878, .92); else if (l2) c[k] = mix(c[k], 0xf47c44, .62); else if (u) c[k] = mix(c[k], x < P.ox ? 0xffa256 : 0xd8a48a, .62); else if (r1) c[k] = mix(c[k], 0x7f96b4, .34); } }
  return [P.X(hx, hy) - P.ox, P.Y(hx, hy) - P.oy, P.X(-44, -87) - P.ox, P.Y(-44, -87) - P.oy, P.X(h2x - 4, h2y) - P.ox, P.Y(h2x - 4, h2y) - P.oy];
}
/** 첫 키를 누르면 하늘이 한 번 돌려고 한다: 시각 s(초) → 별이 돈 각도, 몸이 끌려간 정도 */
const lurch = (s) => { if (s < 0) return [0, 0]; const a = s < .5 ? .62 * (s / .5) ** 2.2 : .62 + .1 * sin((s - .5) * 21) * Math.exp(-(s - .5) * 6); return [a, s < .5 ? (s / .5) ** 1.6 : cos((s - .5) * 9) * Math.exp(-(s - .5) * 4.2)]; };
export function drawTitle(G, r) {
  const f = r.fx, t = G.t, W = G.W, H = G.H, q = LAY(W, H, G.por), [px, py] = q.pin, s = G.tl === undefined ? -1 : t - G.tl, [a, k] = G.calm ? [0, 0] : lurch(s), cr = G.calm ? 0 : (t % 7.4 < .22 ? .006 * sin(t % 7.4 / .22 * Math.PI) : 0), off = (s >= 0 ? a : 0) + cr;
  f.style({ blend: 'alpha', lit: false, gain: 1, z: .96 }); for (const [x, y, w, c] of trails(W, H, G.por, off)) f.rect(x, y, w, 1, c, 1);
  /* 아직 떨어지는 방울 하나 */ { const x = rnd(G.por ? W * .84 : W * .945), y = rnd(G.por ? H * .5 : H * .16); f.style({ blend: 'alpha', lit: false, gain: 1, z: .95 }); for (let i = 3; i < 30; i++) if (i % 4 < 3) f.rect(x + rnd(i * .62), y - i, 1, 1, i < 14 ? 0x8fd3f7 : 0x2c74ac, 1); f.rect(x - 1, y - 2, 3, 5, 0x8fd3f7, 1); f.rect(x - 2, y - 1, 5, 3, 0x8fd3f7, 1); f.rect(x, y, 1, 1, 0xffffff, 1); f.style({ blend: 'add', lit: false, gain: 1, z: .94 }); f.glow(x, y, 13, 0x5fb0e0, .5 + .12 * sin(t * 1.7), 3); }
  const [hx, hy, wx, wy, h2x, h2y] = holder({ t, fx: q.fx, lean: k * .13, slide: rnd(Math.max(0, k) * 9), sp: -off * 5, tr: (s >= 0 && s < 1.2) || t % 7.4 < .3 ? (G.n >> 1) & 1 : 0 }), X = q.fx, Y = q.g, x0 = X + hx, y0 = Y + hy, B = r.batch; BIG.draw(r, X, Y, .385);
  /* 줄 */ f.style({ blend: 'alpha', lit: false, gain: 1, z: .38 }); f.line(X + wx, Y + wy, X + h2x, Y + h2y, 1, 0xd8a48a, 1); f.style({ blend: 'alpha', lit: false, gain: 1, z: .37 }); const n = 40, v = Math.abs(k) * 3 + (cr ? .8 : 0); let ax = x0, ay = y0; for (let i = 1; i <= n; i++) { const u = i / n, x = x0 + (px - x0) * u, y = y0 + (py - y0) * u + sin(u * Math.PI) * v * sin(t * 60 + u * 9); f.line(ax, ay, x, y, 1, Math.hypot(x - q.sx, y - q.sy) < q.sr + 1 ? 0x7a2410 : u < .55 ? 0xffe3a6 : 0xf2f8ff, 1); ax = x; ay = y; }
  f.style({ blend: 'add', lit: false, gain: 1, z: .36 }); const u = (t % 5) / 1.1; if (u < 1) { const x = x0 + (px - x0) * u, y = y0 + (py - y0) * u; f.rect(rnd(x) - 4, rnd(y), 8, 1, 0xd8f4ff, 1); f.glow(x, y, 7, 0x8fd3f7, .6, 2); } f.star(px, py, 9 + 2 * sin(t * 2.3) + Math.abs(k) * 8, 0xfff3cc, 1); f.glow(px, py, 16 + Math.abs(k) * 20, 0xffa256, .5 + Math.abs(k) * .4, 3);
  if (s >= 0 && s < .9) for (let i = 0; i < 16; i++) { const w = hash1(i, G.n >> 1), z = hash1(i, 3 + (G.n >> 1)); f.rect(rnd(X + 30 + k * 9 + 22 * w), rnd(Y - 2 - 9 * z), 2, 1, z > .5 ? 0xffd676 : 0xff8c2e, 1); }
}

/* ---------- 제목을 그림으로 */
const inside = (P, x, y) => { let c = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, ay] = P[i], [bx, by] = P[j]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) c ^= 1; } return c; };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, hex = (c) => '#' + c.toString(16).padStart(6, '0');
/** @returns {{ word: HTMLCanvasElement, nail: HTMLCanvasElement, bar: HTMLCanvasElement }} 못이 빠진 글자, 못, 못 자리에 들어갈 보통 획 */
export function logo(dawn) {
  const { w, h, x: ox, y: oy, nail, pin } = LOGO, sh = dawn ? 0x1f5f95 : 0x080f20, tint = dawn ? [0xffffff, 0xffffff, 0xffffff, 0xffffff] : [0xffe3b8, 0xfff0d6, 0xfffaf0, 0xf2f8ff];
  const paint = (sets) => { const c = cv(w, h), g = c.getContext('2d'), on = new Int8Array(w * h).fill(-1); sets.forEach(([polys, k]) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (const P of polys) if (inside(P, x + .5 - ox, y + .5 - oy)) { on[y * w + x] = k; break; } }); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on[y * w + x] >= 0) { g.fillStyle = hex(sh); if (y + 1 < h && on[(y + 1) * w + x] < 0) g.fillRect(x, y + 1, 1, 2); } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = on[y * w + x]; if (k >= 0) { g.fillStyle = hex(tint[k]); g.fillRect(x, y, 1, 1); } } return c; };
  const word = paint([[POL, 0], [LA, 1], [RI, 2], [SEU, 3]]), bar1 = paint([[[box(nail - 3, 0, nail + 3, 59)], 2]]);
  const top = -24, H0 = pin - top + 2, n = cv(25, H0), g = n.getContext('2d'), r = (c, x, y, a, b) => { g.fillStyle = hex(c); g.fillRect(x, y, a, b); }, m = 12;
  r(0x7a2410, 1, 0, 23, 8); r(0xf0582a, 1, 0, 23, 6); r(0xff9a56, 1, 0, 23, 2); r(0xffe3b8, 1, 0, 6, 2); r(0x7a2410, m - 5, 8, 11, 3); r(0xd8462a, m - 5, 8, 10, 2); for (let y = 11; y < H0; y++) { const u = Math.max(0, (y - (H0 - 24)) / 24), hw = Math.max(.5, 3 * (1 - u)), x0 = rnd(m + .5 - hw), ww = Math.max(1, rnd(hw * 2)); r(0xf0582a, x0, y, ww, 1); if (ww > 2) { r(0xffb878, x0, y, ww > 4 ? 2 : 1, 1); r(0xb8381c, x0 + ww - 1, y, 1, 1); } } for (let y = 20; y < H0 - 30; y += 11) r(0xb8381c, m - 1, y, 5, 1);
  return { word, nail: n, bar: bar1, top };
}
