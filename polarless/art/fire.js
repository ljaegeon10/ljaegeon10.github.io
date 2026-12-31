// 불: 색마다 따로 움직이는 불길 가닥을 겹친다. 한 가닥은 굽은 잎 모양으로 솟고, 밑이 떨어지며, 가늘어져 날아간다. 옆으로 이어지는 한 폭을 미리 여러 장 그려 두고 되풀이한다
import { hash1 as h1, makeStyle } from './kit.js';
import { wisp } from './smoke.js';
const TAU = Math.PI * 2, { sin, cos, sqrt, max, min, ceil, floor, round, abs } = Math;
/* 식은 끝부터 뜨거운 밑까지 */
const RED = 0x86241a, HOT = [0x641a1a, RED, 0xc8451a, 0xf37a24, 0xffbe48, 0xffe488], HZ = 12, N = 24;
/** 가닥 하나. yb..yt: 밑과 끝의 높이(위가 +), W: 가장 굵은 곳의 반폭, q: { x, A 흔들리는 폭, l 물결의 길이, g 자리 }, off: 밑이 떨어졌는가 */
function leaf(T, w, top, gh, q, yb, yt, W, c, up, off) {
  const len = yt - yb; if (len < 2 || W < .5) return; for (let r = max(floor(yb), top - gh), e = min(ceil(yt), top); r < e; r++) {
    const s = (r + .5 - yb) / len; if (s < 0 || s >= 1) continue; const a = TAU * ((r - up) / q.l + q.g), k = max(0, min(1, (r - yb) / 22)), pr = off ? (s < .34 ? sqrt(sin(s / .34 * Math.PI / 2)) : ((1 - s) / .66) ** .92) : (1 - s) ** .8 * (1 + .2 * sin(a + 1.9)), wd = W * pr; if (wd < .34) continue;
    const cx = q.x + (q.A * sin(a) + W * .5 * s * sin(a + .8)) * k, x0 = round(cx - wd), x1 = max(x0 + 1, round(cx + wd)), o = (top - 1 - r) * w; if (top - 1 - r < 0 || top - 1 - r >= gh) continue; for (let x = x0; x < x1; x++) T[o + ((x % w) + w) % w] = c;
  }
}
/** 불 한 폭. h: 키의 배율, layers: [불의 등에서 내린 만큼, 색, 식은 색, 키, 반폭, 간격, 드문드문한 정도(높은 불 밑에만)], dep: 불의 등 아래로 그리는 깊이 */
const LAYERS = [[0, 2, 1, 86, 15, 17, 0], [1, 3, 2, 62, 13, 14, 0], [3, 4, 3, 44, 11, 11, 0], [6, 5, 4, 27, 9, 9, 0], [8, 6, 5, 17, 7, 12, .5]];
/* 불 속: 앞으로 겹치는 불길. 밝은 불 위로 주황 불길이, 그 앞으로 다시 붉은 불길이 솟는다 */
const DEEP = [[40, 4, 4, 34, 10, 9, 0], [58, 5, 5, 26, 7, 26, .3], [84, 3, 3, 40, 12, 12, 0], [96, 4, 4, 30, 8, 26, .3], [138, 2, 2, 44, 13, 13, 0], [142, 3, 3, 30, 8, 30, .3]];
function blaze({ w = 640, h = 1, dep = 0, sd = 1, layers = LAYERS, deep = [], climb = 5, foot = 8, sky = 120, only }) {
  const top = ceil(sky * h), gh = top + max(foot, dep), all = [], env = (x) => { const a = x / w * TAU; return .5 + .24 * sin(a * 3 + sd) + .17 * sin(a * 5 + sd * 2.7) + .12 * sin(a * 11 + sd * 1.3); }, wave = (k) => climb * N / k, inner = layers.length;
  const S = [...layers, ...deep].map(([down, c, cool, H, W, gap, rare], j) => { const life = j < inner ? [18, 16, 14, 12, 11][j] : 20, m = round(w / gap * N / life), L = [], dn = down * (dep ? 1 : h); for (let i = 0; i < m; i++) { const r = (k) => h1(i, k + j * 17 + sd * 71), x = ((i + r(1)) / m * w * 7 + r(8) * 60) % w, E = env(x + (j >= inner ? j * 97 : 0)); if (rare && E < rare) continue; const big = r(2) ** 1.4; L.push({ x, tall: max(6, H * h * (.4 + .8 * E) * (.42 + .8 * big)), W: W * (h < 1 ? .5 + .5 * h : 1) * (.55 + .6 * r(3)), A: 2 + 3.2 * r(4), l: wave(1 + floor(r(5) * 2.2)), g: r(6), a: floor(r(7) * N), life: round(life * (.8 + .4 * r(9))), c, cool }); } return { L, dn, c, body: !rare && (j >= inner || j > 1 || inner < 3), rare, off: j < inner }; });
  for (let k = 0; k < N; k++) {
    const T = new Int8Array(w * gh), up = climb * k;
    for (const { L, dn, c, body, rare, off: free } of only ? S.slice(...only) : S) {
      if (body) for (let x = 0; x < w; x++) for (let y = max(0, round(top + dn + 5 + 3 * sin(TAU * (x / w * 29 + k / N)))); y < gh; y++) T[y * w + x] = c;
      for (const q of L) { const n = (k - q.a + N) % N, u = n / q.life; if (u >= 1) continue; const b = -dn, grow = free ? 1 - (1 - min(1, u / .55)) ** 2 : sin(u * Math.PI) ** .7, yt = b + q.tall * (free ? .3 + .7 * grow : grow) + (free && u > .55 ? q.tall * .34 * (u - .55) / .45 : 0), cut = u > .42, off = rare || (free && cut), yb = free && cut ? b - 8 + (yt - b + 5) * ((u - .42) / .58) ** 1.35 : rare ? b - 7 + (free ? 0 : 18 * u) : b - 10, W = q.W * (free ? (u > .5 ? (1 - (u - .5) / .5) ** .62 : .75 + .5 * u) : .5 + .5 * grow); leaf(T, w, top, gh, q, yb, yt, W, u > .7 ? q.cool : q.c, up, off); }
    }
    /* 혼자 떨어진 점은 지운다 */ for (let y = 1; y + 1 < gh; y++) for (let x = 0; x < w; x++) { const i = y * w + x, c = T[i], a = T[y * w + (x + w - 1) % w], b = T[y * w + (x + 1) % w]; if (c !== a && c !== b && c !== T[i - w] && c !== T[i + w]) T[i] = max(a, b); }
    all.push(T);
  }
  return { w, top, gh, n: N, foot: max(foot, dep), all };
}
/** 같은 색의 칸을 큰 네모로 묶는다 */
function boxes(T, w, h) {
  const D = new Uint8Array(w * h), out = []; for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { const c = T[y * w + x]; if (!c || D[y * w + x]) continue; let e = y + 1; while (e < h && T[e * w + x] === c && !D[e * w + x]) e++; let z = x + 1; grow: while (z < w) { for (let j = y; j < e; j++) if (T[j * w + z] !== c || D[j * w + z]) break grow; z++; } for (let j = y; j < e; j++) D.fill(1, j * w + x, j * w + z); out.push(c - 1, x, y, z - x, e - y); } return Int16Array.from(out);
}
const KIT = {}, INK = HOT, DEP = 150, kit = (k, o) => KIT[k] ||= (() => { const S = blaze(o); S.runs = S.all.map((T) => boxes(T, S.w, S.gh)); S.all = null; return S; })();
/* 큰 불바다, 낮은 불, 쇳물 위의 불길. 키 큰 불길 셋(뒤)과 낮은 불길·불 속(앞)을 나눠, 그 사이에 사람이 선다 */
const BO = { dep: DEP, sd: 1, deep: DEEP }, SO = { dep: 100, h: .56, sd: 3, climb: 4, deep: DEEP.slice(0, 4) }, BIG = (b) => (b ? kit('big_b', { ...BO, dep: 24, only: [0, 3] }) : kit('big', { ...BO, only: [3] })), SMALL = (b) => (b ? kit('small_b', { ...SO, dep: 24, only: [0, 3] }) : kit('small', { ...SO, only: [3] })), LICK = () => kit('lick', { h: .34, sd: 5, layers: LAYERS.slice(0, 2), climb: 3, foot: 4 });
/** 한 줄을 x0..x1 사이에 찍는다. put(x, y, 폭, 높이, 색), y: 불의 등, top..bot: 화면에 보이는 높이 */
function row(put, S, x0, x1, y, k, sx, top, bot) {
  if (y - S.top > bot || y + S.foot < top) return; const R = S.runs[((k % S.n) + S.n) % S.n], w = S.w, y0 = y - S.top;
  for (let b = floor((x0 - sx) / w) * w + sx; b < x1; b += w) for (let i = 0; i < R.length; i += 5) { let X = b + R[i + 1], e = X + R[i + 3], Y = y0 + R[i + 2]; if (e <= x0 || X >= x1 || Y >= bot || Y + R[i + 4] <= top) continue; if (X < x0) X = x0; if (e > x1) e = x1; put(X, Y, e - X, R[i + 4], INK[R[i]]); }
}
/** 불바다. o.small: 낮은 불, o.back: 사람 뒤로 솟는 키 큰 불길만 */
export function sea(put, x0, x1, y, t, top, bot, o = {}) {
  const k = floor(t * HZ); x0 = round(x0); x1 = round(x1); y = round(y);
  const S = o.small ? SMALL(o.back) : BIG(o.back), low = y + S.foot; row(put, S, x0, x1, y, k, 0, top, bot); if (!o.back && low < bot) put(x0, low, x1 - x0, bot - low, S.foot > 120 ? HOT[1] : HOT[2]);
}
export const _kits = { BIG, SMALL, LICK };

/** 쇳물: 끓는 표면이 느리게 출렁이고, 식은 딱지가 떠다니고, 방울이 부풀다 터진다 */
export function molten(put, x0, x1, y, t, top, bot) {
  const q = floor(t * HZ) / HZ; x0 = round(x0); x1 = round(x1); y = round(y); const wave = (x) => round(1.6 * sin(x * .045 + q * 1.3) + 1.1 * sin(x * .11 - q * 1.9)), clip = (X, Y, w, h, c) => { const a = max(x0, X), b = min(x1, X + w); if (b > a) put(a, Y, b - a, h, c); };
  row(put, LICK(), x0, x1, y + 9, floor(t * HZ), 0, top, bot); put(x0, y + 5, x1 - x0, max(0, bot - y - 5), HOT[3]);
  /* 속: 느리게 옆으로 흐르는 밝은 줄과 어두운 줄. 깊을수록 붉다 */ for (let j = 0, Y = y + 12; Y < bot + 8; j++, Y += 9) { const v = (3 + 5 * h1(j, 51)) * (j & 1 ? 1 : -1), z = (Y - y) / 120, st = 74, o = floor(q * v); for (let i = floor((x0 - o) / st) - 1; i * st + o < x1; i++) { const a = h1(i, j * 5 + 52), b = h1(i, j * 5 + 53), hot = b > .28 + z * .7, w = round((z > .45 && !hot ? 56 : 22) + 66 * a * a), X = i * st + o + round(20 * h1(i, j * 5 + 54)), Q = Y + round(4 * h1(i, j * 5 + 55)), c = hot ? (z < .3 && b > .75 ? HOT[5] : HOT[4]) : z > .6 && b < .3 ? HOT[1] : HOT[2], h = round((hot ? 1.6 : 1.6 + 4 * min(1, z)) * h1(i, j * 5 + 56)); if (hot && a < .25 + z * .3) continue; clip(X, Q, w, h + 1, c); clip(X + round(w * .16), Q - 1, round(w * .42), 1, c); clip(X + round(w * .4), Q + h + 1, round(w * .48), 1, c); if (a > .5) clip(X + w + 5, Q + 1, round(w * .16), 1, c); } }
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
export const FIRE = [...new Set([...HOT, 0x451319, 0x9c2a1a, 0xa8321a, 0xe35c1c, 0xe45f1c, 0xf79228, 0xfc9c30, 0xffc248, 0xffdc74, 0xfff0b8, 0xffa83a, 0xe0521c, 0xfffbe2, 0x5a2a34, 0x3a1f30, 0x8a4a48, 0x64384a, 0x4a2a42])];
let WALL;
/** 게임 화면에 불바다를 놓는다 */
export function drawSea(G, r, x0, w, y, z, o = {}) { const f = r.fx, c = G.cam, top = round(y) + (o.molten ? 4 : 14), low = c.y + G.H + 4; /* 뒤의 풍경이 비치지 않게 막는다 */ if (low > top) { r.batch.style(WALL ||= makeStyle({ z: .3, occ: 0, emis: 0, emisGI: null, outline: null, shade: 'flat' })); r.batch.rect(x0, top, w, low - top, 0x86241a); } const a = max(x0, c.x - 4), b = min(x0 + w, c.x + G.W + 4); if (b > a && !o.molten) { f.style({ blend: 'alpha', lit: false, gain: 1, z: .428 }); sea((X, Y, W, H, C) => f.rect(X, Y, W, H, C, 1), a, b, y, G.t, c.y - 4, c.y + G.H + 4, { ...o, back: 1 }); } f.style({ blend: 'alpha', lit: false, gain: 1, z }); if (b > a) (o.molten ? molten : sea)((X, Y, W, H, C) => f.rect(X, Y, W, H, C, 1), a, b, y, G.t, c.y - 4, c.y + G.H + 4, o); }
/** 불이 있는 방을 짓는 동안 미리 그려 둔다. 처음 나올 때 끊기지 않게 */
export const warm = (S) => { if (S.rise) { BIG(); BIG(1); } if (S.objs?.some((o) => o.k === 'I')) (S.place === 'gear' ? [LICK] : [SMALL, () => SMALL(1)]).forEach((f) => f()); };
/** 떨어지는 것의 꼬리불: (ux, uy) 쪽으로 len 만큼. 색마다 길이가 다른 불꽃을 겹치고, 둘레의 혀가 뒤로 밀려나며, 끝은 조각으로 끊어진다 */
const TAIL = [[1, 1, 1.12, 1], [2, .84, 1, 2.3], [3, .64, .84, 3.9], [4, .43, .62, 5.2], [5, .27, .4, 6.6]];
const COMET = new Map();
export function comet(f, x, y, ux, uy, len, w, t, z, sd = 1, from = 0) { /* from: 바깥의 어두운 불꽃을 몇 겹 뺄까 */
  const q = floor(t * 15) / 15, L = round(len / 4) * 4, W0 = round(w * 2) / 2, id = sd + '|' + from + '|' + round(ux * 100), key = q + '|' + L + '|' + W0; let R = COMET.get(id); if (!R || R.key !== key) COMET.set(id, R = { key, r: tail(ux, uy, L, W0, q, sd, from) });
  f.style({ blend: 'alpha', lit: false, gain: 1, z }); const X = round(x), Y = round(y); for (let i = 0; i < R.r.length; i += 4) f.rect(X + R.r[i], Y + R.r[i + 1], R.r[i + 2], 1, HOT[R.r[i + 3]], 1);
}
function tail(ux, uy, len, w, q, sd, from) {
  const x1 = ux * len * 1.15, y1 = uy * len * 1.15, m = w * 2.2, out = [], n = max(1.4, len / 46), K = TAIL.length, seg = ceil(len * 1.15), E = [];
  /* 색마다, 양쪽마다 가장자리의 폭: 혀는 뒤로 갈수록 벌어지다 뾰족하게 끊긴다 */ for (let k = from; k < K; k++) { const [, L, W, g] = TAIL[k]; for (let side = 0; side < 2; side++) { const e = E[k * 2 + side] = new Float32Array(seg); for (let i = 0; i < seg; i++) { const u = i / len, p = u / L; if (p >= 1.12) continue; const a = u * n * 1.7 - q * 5.2 + g + side * .5 + sd * .37, r = a - floor(a), lick = r < .82 ? (r / .82) ** 1.7 : ((1 - r) / .18) ** 1.4, cut = p < .55 ? 1 : max(0, min(1, (1.5 + 2 * cos((u * n * 1.7 - q * 5.2 + g) * TAU)) / (.4 + (p - .55) * 6))); e[i] = w * W * max(0, 1 - p * .9) ** .62 * (.66 + .8 * lick * min(1, p * 3 + .1)) * cut; } } }
  for (let Y = floor(min(0, y1) - m * 1.3), e = ceil(max(0, y1) + m * 1.3); Y < e; Y++) { let c0 = 0, a = 0; const lo = floor(min(0, x1) - m * 1.2), hi = ceil(max(0, x1) + m * 1.2); for (let X = lo; X <= hi; X++) { let c = 0; if (X < hi) { const v = X * ux + Y * uy, d0 = Y * ux - X * uy; if (abs(d0) < m) { if (v < 0) { const r = sqrt(v * v + d0 * d0) / w; c = r < .4 ? 5 : r < .62 ? 4 : r < .84 ? 3 : r < 1 && from < 2 ? 2 : 0; } else if (v < seg) { const u = v / len, d = d0 + w * .7 * u * sin(v / 17 - q * 12 + sd), i = floor(v), h = d < 0 ? 0 : 1; for (let k = K - 1; k >= from; k--) if (abs(d) < E[k * 2 + h][i]) { c = TAIL[k][0]; break; } } } } if (c !== c0) { if (c0) out.push(a, Y, X - a, c0); c0 = c; a = X; } } }
  return out;
}
/** 터지는 불덩이: 검은 한 장, 하얀 번쩍임, 뾰족한 불꽃, 거품처럼 부푼 불, 초승달로 깎이는 연기. t: 터진 뒤 흐른 초 */
const BOOM = [[0xfffbe2, 0xffe488, 0xffbe48], [0xffe488, 0xffbe48, 0xf37a24, 0xc8451a], [0xffbe48, 0xf37a24, 0xc8451a, 0x86241a], [0xf37a24, 0xc8451a, 0x86241a, 0x451319], [0xc8451a, 0x86241a, 0x5a2a34, 0x3a1f30], [0x8a4a48, 0x64384a, 0x4a2a42, 0x341d36]];
export function burst(f, x, y, R, t, z, sd = 0, n = 15) {
  if (t < 0 || t > 3.2) return; const q = floor(t * 15) / 15, k0 = floor(t * 15); f.style({ blend: 'alpha', lit: false, gain: 1, z });
  const disc = (r, c) => { for (let j = -floor(r); j <= r; j++) { const e = round(sqrt(max(0, r * r - j * j))); f.rect(round(x) - e, round(y) + j, e * 2, 1, c, 1); } };
  /* 뾰족하게 뻗는 불꽃 */ const star = (r, c, s) => { const m = 9, P = (i) => { const a = (i + .35 * h1(i % m, s)) / m * TAU, L = r * (.55 + .75 * h1(i % m, s + 1)); return [a, L]; }, H = ceil(r * 1.35); for (let j = -H; j <= H; j++) { let on = 0, b = 0; for (let i = -H; i <= H + 1; i++) { let v = 0; if (i <= H) { const a = (Math.atan2(j, i) / TAU + 1) % 1 * m, g = floor(a), d = sqrt(i * i + j * j); for (const h of [g - 1, g, g + 1]) { const [A, L] = P((h + m) % m), da = abs(((Math.atan2(j, i) - A) % TAU + TAU * 1.5) % TAU - TAU / 2); if (d < L * max(.42, 1 - da * 2.3) && d < L * (1 - da * 1.2)) v = 1; } } if (v !== on) { if (on) f.rect(round(x) + b, round(y) + j, i - b, 1, c, 1); on = v; b = i; } } } };
  if (k0 === 0) { disc(R * .62, 0x1a0d14); return; } if (k0 === 1) { disc(R * .78, 0xfffbe2); return; }
  if (k0 < 5) { const g = [1.25, 1.45, 1.5][k0 - 2]; star(R * g, [0xffbe48, 0xf37a24, 0xc8451a][k0 - 2], sd + 31); if (k0 < 4) star(R * g * .74, [0xffe488, 0xffbe48][k0 - 2], sd + 31); }
  for (let i = n - 1; i >= 0; i--) { const a = (i + h1(i, sd + 3)) / n * TAU * 2.6, d = i < 2 ? .1 : .35 + .65 * h1(i, sd + 4), late = .05 + .1 * h1(i, sd + 5) + .1 * d, u = max(0, q - late), e = 1 - Math.exp(-u * 5.2), r = R * (.34 + .24 * h1(i, sd + 6)) * min(1, u * 9 + .15) * (1 + .22 * min(1, u)), b = min(5, u * 3.4 + d * .9), g = max(0, u - .75 - .7 * h1(i, sd + 7)) * .95; if (u <= 0 || g >= 1 || r < 2) continue; wisp(f, x + cos(a) * d * R * e, y + sin(a) * d * R * .82 * e - u * u * 5, r, i + sd, BOOM[floor(b)], g); }
}
