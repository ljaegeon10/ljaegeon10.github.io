// 불: 갈래마다 솟고, 휘고, 끊어져 날아간다. 옆으로 이어지는 한 폭을 미리 여러 장 그려 두고 되풀이한다
import { hash1 as h1, makeStyle } from './kit.js';
import { wisp } from './smoke.js';
const TAU = Math.PI * 2, { sin, sqrt, max, min, ceil, floor, round, abs } = Math;
/* 식은 가장자리부터 뜨거운 속까지 */
export const HOT = [0x7a1d1c, 0xb8341a, 0xe45f1c, 0xf79228, 0xffc248, 0xffe488];
const HEAT = [.05, .13, .26, .42, .64, .965], HZ = 12;
/** 불길 한 줄. w: 되풀이하는 폭, h: 가장 높은 갈래, cell: 갈래 사이, n: 장 수, foot: 불의 등 아래로 더 그리는 깊이 => 장마다 [색, x, y, 폭, 높이]의 줄 */
function strip({ w, h, cell, n, foot, sd, climb = 5, lead = .5, tear = .55, loose = .8 }) {
  const H = ceil(h * 1.75), top = H, gh = H + foot, J = [], cnt = round(w / cell), l1 = climb * n / max(1, round(climb * n / (h * .95))), l2 = climb * n / max(1, round(climb * n / (h * .5))), amp = min(5, cell * .4);
  for (let j = 0; j < cnt * 2; j++) { const big = j < cnt, i = big ? j : j - cnt, r = (k) => h1(j, k + sd * 13), x = (i + (big ? .5 : 1) + (r(1) - .5) * .8) * cell, wave = .5 + .5 * sin(x / w * TAU * 2 + sd) * .6 + .5 * sin(x / w * TAU * 5 + sd * 2.3) * .4, tall = h * (1 - lead + lead * wave) * (big ? .74 + .34 * r(2) : .4 + .3 * r(2)); J.push({ x, tall, half: cell * (big ? .74 + .34 * r(3) : .5 + .22 * r(3)), c: max(1, round(n / max(4, tall * (.38 + .42 * tear) / climb + 1 + 2 * r(7)))), a: r(4), b: r(5), g: r(6), fly: r(9) < (big ? loose : loose * .5) }); }
  const all = []; for (let k = 0; k < n; k++) {
    const C = new Float32Array(w * gh).fill(1), P = new Float32Array(w * gh), up = climb * k;
    const lick = (q, yb, yt, half, hot) => { const len = max(1, yt - yb), loose = yb > 0, belly = loose ? .36 : .2; for (let r = loose ? floor(yb) : -foot, e = min(ceil(yt), H); r < e; r++) { const y = max(0, r + .5), t = (y - yb) / len; if (t < 0 || t >= 1) continue; const u = t < belly ? 0 : (t - belly) / (1 - belly), low = t < belly ? t / belly : 1, wd = half * (1 + .22 * sin(TAU * ((y - up) / l2 + q.g))) * (t >= belly ? (1 - u ** 1.25) ** 1.15 : loose ? sqrt(low * (2 - low)) : 1); if (wd < .4) continue; const cx = q.x + amp * min(1, y / (.45 * h)) * sin(TAU * ((y - up) / l1 + q.b)), row = (top - 1 - r) * w, warm = hot * (loose ? 1 - .5 * t : 1 - .74 * t) * (r < 8 ? 1 - (8 - r) * .014 : 1); for (let c = ceil(cx - wd - .5), z = floor(cx + wd - .5); c <= z; c++) { const a = abs(c + .5 - cx) / wd, v = (1 - a * sqrt(a)) * warm; if (v <= 0) continue; const i = row + ((c % w) + w) % w; C[i] *= 1 - v; if (v > P[i]) P[i] = v; } } };
    for (const q of J) { const per = n / q.c, u = (k + q.a * per) % per, a = floor(u), low = q.tall * (.65 - .45 * tear), tp = low + min(q.tall - low, climb * a), fly = max(2, ceil((.3 + .5 * tear) * q.tall / climb)); lick(q, 0, tp, q.half * min(1.25, (.75 * q.tall / max(1, tp)) ** .3), 1); if (a < fly && q.fly) { const f = 1 - a / fly, hd = q.tall + climb * (a + 1); lick(q, hd - max(2, (q.tall - low) * .62 * f), hd, max(.8, min(q.half * .46, 4.6) * f), .3 + .35 * f); } }
    const T = new Int8Array(w * gh); for (let i = 0; i < T.length; i++) { const v = P[i] ? .45 * P[i] + .55 * (1 - C[i]) : 0; let c = 0; while (c < HEAT.length && v >= HEAT[c]) c++; T[i] = c; }
    /* 혼자 떨어진 점은 이웃을 따른다 */ for (let y = 1; y + 1 < gh; y++) for (let x = 0; x < w; x++) { const i = y * w + x, c = T[i], a = T[y * w + (x + w - 1) % w], b = T[y * w + (x + 1) % w], u = T[i - w], d = T[i + w]; if (c === a || c === b || c === u || c === d) continue; const lo = min(a, b, u, d), hi = max(a, b, u, d); if (c > hi) T[i] = hi; else if (c < lo) T[i] = lo; }
    all.push(T);
  }
  return { w, top, gh, n, foot, all };
}
/** 같은 색의 칸을 큰 네모로 묶는다 */
function boxes(T, w, h) {
  const D = new Uint8Array(w * h), out = []; for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { const c = T[y * w + x]; if (!c || D[y * w + x]) continue; let e = y + 1; while (e < h && T[e * w + x] === c && !D[e * w + x]) e++; let z = x + 1; grow: while (z < w) { for (let j = y; j < e; j++) if (T[j * w + z] !== c || D[j * w + z]) break grow; z++; } for (let j = y; j < e; j++) D.fill(1, j * w + x, j * w + z); out.push(c - 1, x, y, z - x, e - y); } return Int16Array.from(out);
}
/** 불 속: 뜨거운 줄기가 솟으며 휘고 갈라진다. 깊을수록 어둡다. 옆으로 이어지고, 아래로 dep 만큼. 맨 위 lap 은 앞의 불길과 섞인다 */
const RAMP = [0x2a0d16, 0x451319, 0x641a1a, 0x86241a, 0xa8321a, 0xc8451a, 0xe35c1c, 0xf37a24, 0xfc9c30, 0xffbe48, 0xffdc74];
function mass({ w, dep, n, sd, lap = 30 }) {
  /* 옆으로도, 때로도 이어지는 잡음: px 칸 폭, py 칸 높이, 한 바퀴에 py*my 만큼 솟는다 */
  const net = (px, py, my, s) => { const nx = round(w / px), ny = my, G = Float32Array.from({ length: nx * ny }, (_, i) => h1(i % nx + 97 * floor(i / nx), s + sd * 17)); return (x, y, u) => { const X = x / px, Y = y / py + u * my, a = floor(X), b = floor(Y), fx = X - a, fy = Y - b, p = fx * fx * (3 - 2 * fx), q = fy * fy * (3 - 2 * fy), i0 = ((a % nx) + nx) % nx, i1 = (i0 + 1) % nx, j0 = (b % ny) * nx, j1 = ((b + 1) % ny) * nx; return (G[j0 + i0] * (1 - p) + G[j0 + i1] * p) * (1 - q) + (G[j1 + i0] * (1 - p) + G[j1 + i1] * p) * q; }; };
  const A = net(20, 46, 4, 1), B = net(10, 24, 9, 2), S = net(40, 40, 3, 3), D = net(80, 60, 2, 4), all = [];
  for (let k = 0; k < n; k++) { const T = new Int8Array(w * dep), u = k / n; for (let y = 0; y < dep; y++) { for (let x = 0; x < w; x++) { const X = x + 15 * (S(x, y, u) - .5) * 2, a = 1 - abs(A(X, y, u) - .5) * 2, b = B(X, y, u), v = a * .62 + b * .38, d = y + 26 * (D(x, y, u) - .5), e = 9.4 - 9.2 * min(1, max(0, d - lap * .5) / (dep - lap)) ** .72 + (v - .58) * 5.2; T[y * w + x] = y < lap && y < lap * (1.5 - 1.75 * v) ? 0 : 1 + max(0, min(10, round(e))); } }
    /* 작은 얼룩은 둘레를 따른다 */ for (let z = 0; z < 2; z++) { const O = T.slice(), m3 = (a, b, c) => max(min(a, b), min(max(a, b), c)); for (let i = 0; i < T.length; i++) { const x = i % w, y = i - x; T[i] = m3(O[y + (x + w - 2) % w], O[i], O[y + (x + 2) % w]); } O.set(T); for (let i = 2 * w; i < T.length - 2 * w; i++) T[i] = m3(O[i - 2 * w], O[i], O[i + 2 * w]); } all.push(T); }
  return { w, top: 0, gh: dep, n, foot: dep, all };
}
/* 뒤에 선 큰 불, 앞의 불, 그 아래의 불 속 */
const KIT = {}, kit = (k, f, o) => KIT[k] ||= f(o), DEP = 150, BACK = [0x4a1418, 0x7a1f1c, 0x9c2a1a, 0xbe3e1a, 0xd4521c, 0xe0621e, 0xe86c20];
const S1 = { back: () => kit('back', strip, { w: 320, h: 72, cell: 22, n: 24, foot: 6, sd: 5, climb: 6, lead: .66, tear: .3, loose: .25 }), main: () => kit('main', strip, { w: 320, h: 52, cell: 15, n: 24, foot: 34, sd: 1, lead: .62, tear: .4, loose: .6 }), low: () => kit('low', strip, { w: 320, h: 34, cell: 13, n: 24, foot: 34, sd: 3, climb: 4, lead: .55, tear: .35, loose: .4 }), mass: () => kit('mass', mass, { w: 320, dep: DEP, n: 24, sd: 2 }) };
/* 겹친 것을 한 장으로 합친다: 가려진 곳은 그리지 않는다. L: [그림, 색, 불의 등에서 내린 만큼, 몇 장 뒤] */
const INK = [], ink = (c) => { let i = INK.indexOf(c); if (i < 0) i = INK.push(c) - 1; return i + 1; };
function join({ L }) { const S = L.map((l) => l[0]()), top = max(...S.map((s, i) => s.top - L[i][2])), foot = max(...S.map((s, i) => s.foot + L[i][2])), w = 320, gh = top + foot, n = 24, runs = []; for (let k = 0; k < n; k++) { const T = new Int8Array(w * gh); S.forEach((s, i) => { const A = s.all[(k + L[i][3]) % n], C = L[i][1].map(ink), o = top + L[i][2] - s.top; for (let y = 0; y < s.gh; y++) for (let x = 0; x < w; x++) { const v = A[y * w + x]; if (v) T[(y + o) * w + x] = C[v - 1]; } }); runs.push(boxes(T, w, gh)); } return { w, top, foot, n, runs }; }
const BIG = () => kit('big', join, { L: [[S1.back, BACK, -2, 7], [S1.main, HOT, 4, 0], [S1.mass, RAMP, -1, 0]] }), SMALL = () => kit('small', join, { L: [[S1.low, HOT, 4, 0], [S1.mass, RAMP, -1, 0]] }), LICK = () => kit('lick', join, { L: [[S1.low, BACK, 0, 0]] }), CORE = () => kit('core', join, { L: [[S1.mass, RAMP, 0, 0]] });
/** 한 줄을 x0..x1 사이에 찍는다. put(x, y, 폭, 높이, 색), y: 불의 등, top..bot: 화면에 보이는 높이 */
function row(put, S, x0, x1, y, k, sx, top, bot) {
  if (y - S.top > bot || y + S.foot < top) return; const R = S.runs[((k % S.n) + S.n) % S.n], w = S.w, y0 = y - S.top;
  for (let b = floor((x0 - sx) / w) * w + sx; b < x1; b += w) for (let i = 0; i < R.length; i += 5) { let X = b + R[i + 1], e = X + R[i + 3], Y = y0 + R[i + 2]; if (e <= x0 || X >= x1 || Y >= bot || Y + R[i + 4] <= top) continue; if (X < x0) X = x0; if (e > x1) e = x1; put(X, Y, e - X, R[i + 4], INK[R[i]]); }
}
/** 불바다. o.small: 낮은 불 */
export function sea(put, x0, x1, y, t, top, bot, o = {}) {
  const k = floor(t * HZ); x0 = round(x0); x1 = round(x1); y = round(y);
  row(put, o.small ? SMALL() : BIG(), x0, x1, y, k, 0, top, bot); if (y - 1 + DEP < bot) put(x0, y - 1 + DEP, x1 - x0, bot - y + 1 - DEP, RAMP[1]);
}
export const _kits = { BIG, SMALL, LICK, CORE };

/** 쇳물: 끓는 표면이 느리게 출렁이고, 식은 딱지가 떠다니고, 방울이 부풀다 터진다 */
export function molten(put, x0, x1, y, t, top, bot) {
  const q = floor(t * HZ) / HZ, k = floor(t * 8); x0 = round(x0); x1 = round(x1); y = round(y); const wave = (x) => round(1.6 * sin(x * .045 + q * 1.3) + 1.1 * sin(x * .11 - q * 1.9)), clip = (X, Y, w, h, c) => { const a = max(x0, X), b = min(x1, X + w); if (b > a) put(a, Y, b - a, h, c); };
  row(put, LICK(), x0, x1, y + 9, floor(t * HZ), 0, top, bot); put(x0, y + 5, x1 - x0, 30, 0xf37a24); row(put, CORE(), x0, x1, y - 6, k, floor(t * 6) % 320, y + 5, bot); if (y - 6 + DEP < bot) put(x0, y - 6 + DEP, x1 - x0, bot - y + 6 - DEP, RAMP[1]);
  for (let X = floor(x0 / 4) * 4; X < x1; X += 4) { const v = wave(X), b = h1(floor((X - floor(q * 10)) / 12), 41); clip(X, y + v, 4, 8 - v, 0xfc9c30); clip(X, y + v, 4, 4, 0xffbe48); clip(X, y + v, 4, b > .45 ? 2 : 1, 0xfff0b8); }
  /* 식은 딱지 */ const dr = q * 9; for (let i = floor((x0 - dr) / 38) - 1; i * 38 + dr < x1 + 10; i++) { if (h1(i, 43) < .3) continue; const w = round(9 + 22 * h1(i, 44)), X = round(i * 38 + dr + 14 * h1(i, 45)), v = y + wave(X + w / 2); clip(X, v, w, 4, 0x451319); clip(X + 2, v + 4, w - 5, 1, 0x641a1a); clip(X + 1, v - 1, w - 3, 1, 0x86241a); clip(X + 2, v - 1, round(w * .4), 1, 0xe35c1c); if (w > 18) clip(X + round(w * .55), v - 1, 2, 5, 0xffbe48); }
  /* 방울 */ for (let i = floor(x0 / 52); i * 52 < x1; i++) { const u = q * (.45 + .3 * h1(i, 46)) + h1(i, 47), g = floor(u), a = u - g, X = round(i * 52 + 44 * h1(i + g * 57, 48)), R = 3 + round(3 * h1(i + g, 49)), v = y + wave(X); if (a < .55) { const r = round(R * min(1, a * 2.6)); for (let j = 0; j < r; j++) { const e = round(sqrt(r * r - j * j)); clip(X - e, v - j - 1, e * 2, 1, j > r - 2 ? 0xfff0b8 : 0xffbe48); } if (r > 2) clip(X - round(r * .4), v - round(r * .6), 2, 1, 0xfffbe2); } else if (a < .9) for (let j = 0; j < 5; j++) { const b = (a - .55) * 2.4, vx = (j - 2) * 11 + 6 * (h1(i + g, j + 50) - .5), h = 20 + 22 * h1(i + g, j + 60); clip(round(X + vx * b), round(v - 3 - h * b * 2.4 + 62 * b * b), 2, 2, b < .4 ? 0xffe488 : 0xf37a24); } }
}
/** 불 위로 날리는 불티와 붉은 빛띠. 불티는 식으며 붉어지고 작아진다 */
export function embers(f, x0, w, y, t, z, h = 110, n = w / 24) {
  f.style({ blend: 'add', lit: false, gain: 1, z }); for (let i = 0; i < 9; i++) f.rect(x0, round(y - 6 - (i + 1) * h * .08), w, ceil(h * .08), 0xc83c18, .13 * (1 - i / 9) ** 1.6);
  f.style({ blend: 'alpha', lit: false, gain: 1, z }); for (let i = 0; i < n; i++) { const s = .3 + .45 * h1(i, 8), k = (h1(i, 7) + t * s) % 1, g = floor(h1(i, 7) + t * s), u = 1 - (1 - k) ** 1.5, X = round(x0 + h1(i + g * 31, 9) * w + 9 * sin(k * 6 + i) * k), Y = round(y - 4 - u * h * (.6 + .6 * h1(i, 6))), b = k < .5 && i % 3 === 0 ? 2 : 1; if (k > .92) continue; f.rect(X, Y, b, b, k < .3 ? 0xffe488 : k < .6 ? 0xffa83a : 0xe0521c, 1); if (k < .45) f.rect(X, Y + b, 1, 2, 0xe0521c, .8); }
}
/** 장소의 색표에 더할 불의 색 */
export const FIRE = [...new Set([...HOT, ...BACK, ...RAMP, 0xfff0b8, 0xffa83a, 0xe0521c, 0xfffbe2, 0x5a2a34, 0x3a1f30, 0x8a4a48, 0x64384a, 0x4a2a42])];
let WALL;
/** 게임 화면에 불바다를 놓는다 */
export function drawSea(G, r, x0, w, y, z, o = {}) { const f = r.fx, c = G.cam, top = round(y) + (o.molten ? 4 : o.small ? 8 : 1), low = c.y + G.H + 4; /* 뒤의 풍경이 비치지 않게 막는다 */ if (low > top) { r.batch.style(WALL ||= makeStyle({ z: .3, occ: 0, emis: 0, emisGI: null, outline: null, shade: 'flat' })); r.batch.rect(x0, top, w, low - top, 0x86241a); } f.style({ blend: 'alpha', lit: false, gain: 1, z }); const a = max(x0, c.x - 4), b = min(x0 + w, c.x + G.W + 4); if (b > a) (o.molten ? molten : sea)((X, Y, W, H, C) => f.rect(X, Y, W, H, C, 1), a, b, y, G.t, c.y - 4, c.y + G.H + 4, o); }
/** 불이 있는 방을 짓는 동안 미리 그려 둔다. 처음 나올 때 끊기지 않게 */
export const warm = (S) => { if (S.rise) BIG(); if (S.objs?.some((o) => o.k === 'I')) (S.place === 'gear' ? [LICK, CORE] : [SMALL]).forEach((f) => f()); };
const vn = (x, y, s) => { const a = floor(x), b = floor(y), fx = x - a, fy = y - b, p = fx * fx * (3 - 2 * fx), q = fy * fy * (3 - 2 * fy), g = (i, j) => h1(a + i + (b + j) * 57, s); return (g(0, 0) * (1 - p) + g(1, 0) * p) * (1 - q) + (g(0, 1) * (1 - p) + g(1, 1) * p) * q; };
/** 떨어지는 것의 꼬리불: (ux, uy) 쪽으로 len 만큼 흩날리며 찢어진다 */
export function comet(f, x, y, ux, uy, len, w, t, z, sd = 1) {
  const q = floor(t * 15) / 15, x1 = x + ux * len, y1 = y + uy * len, T = [.1, .2, .34, .5, .68, .88]; f.style({ blend: 'alpha', lit: false, gain: 1, z });
  for (let Y = floor(min(y, y1) - w - 2), e = ceil(max(y, y1) + w + 2); Y < e; Y++) { let c0 = -1, a = 0; const lo = floor(min(x, x1) - w * 1.6), hi = ceil(max(x, x1) + w * 1.6); for (let X = lo; X <= hi; X++) { let c = -1; if (X < hi) { const dx = X + .5 - x, dy = Y + .5 - y, s = (dx * ux + dy * uy) / len, d = dy * ux - dx * uy; if (s > -.12 && s < 1 && abs(d) < w * 1.5) { const u = max(0, s), D = d + (vn(u * len / 34 - q * 5, 1, sd) - .5) * 16 * u, W = w * (s < 0 ? sqrt(max(0, 1 - (s / .12) ** 2)) : (1 - u) ** .55 * (1 + .25 * u)), v = 1 - (abs(D) / max(.5, W)) ** 1.5; if (v > -.4) { const n = vn(u * len / 17 - q * 9, D / 4.5 + 9, sd + 1) * .65 + vn(u * len / 8 - q * 13, D / 2.6 + 5, sd + 2) * .35, h = v * (1.16 - .92 * u) + (n - .52) * (.3 + 1.25 * u); while (c < 5 && h >= T[c + 1]) c++; } } } if (c !== c0) { if (c0 >= 0) f.rect(a, Y, X - a, 1, HOT[c0], 1); c0 = c; a = X; } } }
}
/** 터지는 불덩이: 하얗게 부풀고, 붉어지며, 연기로 흩어진다. t: 터진 뒤 흐른 초 */
const BOOM = [[0xfffbe2, 0xfff0b8, 0xffe488, 0xffc248], [0xffe488, 0xffc248, 0xf79228, 0xe45f1c], [0xffc248, 0xf79228, 0xe45f1c, 0xb8341a], [0xf79228, 0xe45f1c, 0xa8321a, 0x641a1a], [0xc8451a, 0x86241a, 0x5a2a34, 0x3a1f30], [0x8a4a48, 0x64384a, 0x4a2a42, 0x341d36]];
export function burst(f, x, y, R, t, z, sd = 0, n = 15) {
  if (t < 0 || t > 3.2) return; const q = floor(t * 15) / 15; f.style({ blend: 'alpha', lit: false, gain: 1, z });
  for (let i = n - 1; i >= 0; i--) { const a = (i + h1(i, sd + 3)) / n * TAU * 2.6, d = i < 2 ? .1 : .35 + .65 * h1(i, sd + 4), late = .1 * h1(i, sd + 5) + .12 * d, u = max(0, q - late), e = 1 - Math.exp(-u * 5.2), r = R * (.34 + .24 * h1(i, sd + 6)) * min(1, u * 9 + .15) * (1 + .22 * min(1, u)) * (1 - max(0, u - 1.4) * .3), b = min(5, u * 3.4 + d * .8), g = max(0, u - 1 - .6 * h1(i, sd + 7)) * .9; if (u <= 0 || g >= 1 || r < 2) continue; wisp(f, x + Math.cos(a) * d * R * e, y + sin(a) * d * R * .82 * e - u * u * 5, r, i + sd, BOOM[floor(b)], g); }
}
