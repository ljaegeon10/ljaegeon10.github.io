// 연기와 구름: 납작한 색의 작은 혹을 어두운 것부터 겹쳐 찍는다. 색이 바뀌는 자리마다 혹의 둘레가 남고, 점으로 섞지 않는다
import * as K from './kit.js';
import { Pic } from './pic.js';
const { hash1: h1 } = K, TAU = Math.PI * 2, { sin, cos, max, min, sqrt, ceil, floor, round, hypot } = Math, BOX = new Map();
const LX = -.5, LY = -.86;
/** 혹을 겹쳐 찍을 자리: v 그늘(0 밝은 쪽 .. 1), 비면 9 */
function grid(w, h) { return { w, h, v: new Float32Array(w * h).fill(9) }; }
function dot(g, x, y, r, v, foot = 1e9) { const y0 = max(0, ceil(y - r - .5)), y1 = min(g.h - 1, floor(y + r - .5), foot); for (let j = y0; j <= y1; j++) { const d = j + .5 - y, e = sqrt(max(0, r * r - d * d)), a = max(0, round(x - e)), b = min(g.w, round(x + e)); if (b > a) g.v.fill(v, j * g.w + a, j * g.w + b); } }
/** 덩어리 하나: 가운데 (x, y), 반지름 q. sh(X, Y): 큰 모양의 그늘. 작은 혹이 어두운 것부터 밝은 것까지 겹친다 */
function lump(g, x, y, q, sd, sh, o = {}) {
  const d = max(1.5, min(o.dot ?? 5.5, q * .36)), st = d * 1.12, m = ceil(q / st), S = []; for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) { const id = (i + 40) * 97 + j + 40, a = (i + (j & 1) * .5 + (h1(id, sd) - .5) * .5) * st, b = (j * .9 + (h1(id, sd + 1) - .5) * .5) * st, k = hypot(a, b); if (k > q - d * .62) continue; const u = a / q, v = b / q, r = d * (.86 + .4 * h1(id, sd + 2)); S.push([x + a, y + b, r, sh(x + a, y + b) - (o.form ?? .34) * (u * LX + v * LY) + (h1(id, sd + 3) - .5) * .07]); }
  S.sort((a, b) => b[3] - a[3]); /* 혼자 튀는 밝은 점과 어두운 점을 누른다 */ const e = S.length; if (e > 6) { const t = S[e - 4][3], b = S[2][3]; for (let i = 1; i < 4; i++) S[e - i][3] = t; S[0][3] = S[1][3] = b; } for (const s of S) dot(g, s[0], s[1], s[2], min(1, max(0, s[3])), o.foot);
}
/** 반지름 r인 연기 덩어리. e: 언제 깎여 나가는가(0 먼저 .. 1 끝까지 남는다) */
export function puff(r, sd = 0) {
  r = max(2, round(r)); sd &= 7; const key = r * 8 + sd, old = BOX.get(key); if (old) return old;
  const R = ceil(r * 1.14) + 1, n = R * 2 + 1, g = grid(n, n), s = sd * 53 + r, c = R + .5, sh = (x, y) => .5 - .3 * ((x - c) / r * LX + (y - c) / r * LY);
  if (r < 5) { for (const [a, b, q, v] of [[0, 0, r, .82], [-.12, -.14, r * .84, .5], [-.3, -.34, r * .5, .16]]) dot(g, c + a * r, c + b * r, q, v); if (r > 2) dot(g, c + r * .62 * (sd & 1 ? 1 : -1), c + r * .3, r * .5, .72); }
  else {
    const m = r < 9 ? 5 : r < 20 ? 6 : 8, L = []; for (let i = 0; i < m; i++) { const a = (i + .75 * h1(i, s)) / m * TAU, q = r * (.3 + .26 * h1(i, s + 1) ** 1.3); L.push([cos(a) * (r * 1.06 - q), sin(a) * (r * .98 - q), q]); } L.push([0, r * .04, r * .66]);
    for (let i = 0, k = r < 9 ? 1 : r < 20 ? 3 : 5; i < k; i++) { const a = (i + h1(i, s + 5)) / k * TAU, d = r * (.2 + .36 * h1(i, s + 6)); L.push([cos(a) * d, sin(a) * d * .9 + r * .12, r * (.24 + .16 * h1(i, s + 7))]); }
    L.sort((a, b) => a[1] - b[1]); L.forEach((l, i) => lump(g, c + l[0], c + l[1], l[2], s + i * 11, sh));
  }
  /* 깎이는 순서: 빛을 등진 쪽에서 큰 원이 파고들고, 뒤이어 두어 군데가 더 파인다. 밝은 쪽의 테가 초승달로 남는다 */
  const e = new Float32Array(n * n), H = [[.36, .42, .02, 1.6]]; for (let i = 0; i < 3; i++) { const a = -2.6 + i * 1.5 + h1(i, s + 21), d = .3 + .4 * h1(i, s + 22); H.push([cos(a) * d, sin(a) * d, .2 + .22 * h1(i, s + 23), 1.2]); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let t = 1; const x = (i + .5 - c) / r, y = (j + .5 - c) / r; for (const q of H) { const a = x - q[0], b = y - q[1], d = hypot(a, b); t = min(t, q[2] + d * (1 + .12 * sin(Math.atan2(b, a) * 5 + q[2] * 40)) / q[3]); } e[j * n + i] = t; }
  const o = { R, n, v: g.v, e }; BOX.set(key, o); return o;
}
const pick = (T, v) => T[max(0, min(T.length - 1, floor(v * T.length)))];
/** 그림판에 찍는다. T: 밝은 색부터 어두운 색까지, o.k·o.off: 색띠에서 쓰는 폭과 자리, o.gone: 깎여 나간 만큼(0..1) */
export function stamp(p, x, y, r, sd, T, o = {}) {
  const P = puff(r, sd), k = o.k ?? 1, off = o.off ?? 0, g = o.gone ?? 0, X = round(x) - P.R, Y = round(y) - P.R, { w, h, c } = p;
  for (let j = max(0, -Y); j < P.n && Y + j < h; j++) for (let i = max(0, -X); i < P.n && X + i < w; i++) { const q = j * P.n + i, v = P.v[q]; if (v > 1 || P.e[q] < g) continue; c[(Y + j) * w + X + i] = pick(T, v * k + off); }
}
/** 피어오른 덩어리의 한살이. k: 0 막 나온 때 .. 1 다 사라진 때 => [반지름, 깎인 만큼] */
export const life = (k, r0, r1) => [r0 + (r1 - r0) * min(1, k * 1.5), max(0, k - .42) * 1.7];
/** 움직이는 그림에 바로 찍는다: 엷어지는 대신 초승달로 깎이며 사라진다 */
export function wisp(f, x, y, r, sd, T, gone = 0, a = 1) {
  const P = puff(r, sd), n = T.length, X = round(x) - P.R, Y = round(y) - P.R, { v, e } = P; for (let j = 0; j < P.n; j++) { const o = j * P.n, q = (i) => (v[o + i] > 1 || e[o + i] < gone ? -1 : min(n - 1, floor(v[o + i] * n))); for (let i = 0; i < P.n;) { const c = q(i); let z = i + 1; while (z < P.n && q(z) === c) z++; if (c >= 0) f.rect(X + i, Y + j, z - i, 1, T[c], a); i = z; } }
}
/** 뭉게구름 한 무더기를 그림판에 쌓는다. (x, y): 납작한 밑의 가운데, w·h: 폭과 높이. T: 밝은 색부터, o.off: 전체를 어둡게, o.lit: 빛이 오는 쪽(-1 왼쪽 .. 1 오른쪽), o.flat: 밑을 자른다 */
export function cumulus(p, x, y, w, h, sd, T, o = {}) {
  const X0 = floor(x - w * .62) - 8, Y0 = floor(y - h * 1.2) - 8, W = ceil(w * 1.24) + 16, H = ceil(h * 1.2) + 16 + ceil(o.flat ? 1 : h * .5), g = grid(W, H), foot = o.flat ? round(y) - Y0 : 1e9, side = o.lit ?? -1, L = [], lean = (h1(1, sd) - .5) * .5;
  /* 봉우리 두셋으로 된 등 */ const P = []; for (let i = 0, n = 2 + floor(h1(2, sd) * 2.5); i < n; i++) P.push([(i + .5 + (h1(i, sd + 3) - .5) * .7) / n * 2 - 1, .45 + .55 * h1(i, sd + 4), .3 + .3 * h1(i, sd + 5)]); P[floor(h1(3, sd) * P.length)][1] = 1;
  const top = (u) => { let v = 0; for (const [a, b, c] of P) { const d = (u - a * .62 - lean * .3) / c; v = max(v, b * sqrt(max(0, 1 - d * d))); } return max(v, .34 * sqrt(max(0, 1 - u * u))); };
  const N = max(5, round(w / max(6, h * .17))); for (let i = 0; i < N; i++) { const u = (i + .5 + (h1(i, sd + 7) - .5) * .6) / N * 2 - 1, t = top(u); if (t < .05) continue; for (let v = t, j = 0; v > 0 && j < 12; j++) { const id = i * 13 + j, q = h * (.1 + .13 * h1(id, sd + 8)) * (.75 + .5 * (1 - abs2(u))); L.push([u * w / 2 + (h1(id, sd + 9) - .5) * q, v * h - q * .8, q, u, v]); v -= q / h * (.75 + .5 * h1(id, sd + 10)); } }
  L.sort((a, b) => b[1] - a[1]); const cx = x - X0, cy = y - Y0, k = o.k ?? 1, off = o.off ?? 0;
  const sh = (X, Y) => { const u = (X - cx) / (w * .5), v = (cy - Y) / h; return .46 - .3 * side * u + (o.fall ?? .34) * (.55 - v) + .1 * sin(u * 5 + sd) * cos(v * 6 + sd * 2); };
  L.forEach((l, i) => lump(g, cx + l[0], cy - l[1], l[2], sd * 7 + i * 5, sh, { foot, form: o.form ?? .3, dot: o.dot ?? 6 }));
  if (o.flat) for (let i = 0; i < W; i++) { /* 밑은 가로줄로 끊긴다 */ for (let d = 0; d < 4; d++) { const j = foot - d, q = j * W + i, c = floor((i + d * 7) / (9 + 5 * d)); if (g.v[q] <= 1 && h1(c, sd + 60 + d) < .62 - d * .16) g.v[q] = 9; } }
  for (let j = 0; j < H; j++) { const Y = Y0 + j; if (Y < 0 || Y >= p.h) continue; for (let i = 0; i < W; i++) { const v = g.v[j * W + i], X = X0 + i; if (v > 1 || X < 0 || X >= p.w) continue; p.c[Y * p.w + X] = pick(T, v * k + off); } }
}
const abs2 = (u) => u * u;
/** 배경 하늘의 뭉게구름. y: 구름의 밑, amp: 가장 높은 무더기, T: 앞 구름의 색, B: 하늘에 묻히는 먼 구름의 색. o.gap: 무더기 사이, o.lit: 빛이 오는 쪽, o.few: 드문 정도(0..1) */
export function heaps(L, y, amp, T, B, sd, o = {}) {
  const p = new Pic(L.w, L.h), gap = o.gap ?? 2.1, lit = o.lit ?? -1; y = round(y);
  if (B) for (let i = 0, x = -amp * h1(1, sd); x < L.w + amp; i++) { const h = amp * (.4 + .85 * h1(i, sd + 2) ** 1.4), w = h * (2 + 1.2 * h1(i, sd + 3)); cumulus(p, x, y + 6, w, h, sd * 5 + i, B, { lit, dot: 7, k: .9 }); x += w * (.4 + .35 * h1(i, sd + 4)); }
  for (let i = 0, x = amp * (h1(2, sd) * 1.6 - .5); x < L.w + amp; i++) { const big = h1(i, sd + 6), h = amp * (i % 3 === 0 ? .85 + .4 * big : .28 + .4 * big), w = h * (1.7 + 1.1 * h1(i, sd + 7)); if (h1(i, sd + 8) >= (o.few ?? 0)) cumulus(p, x, y + (i % 3 ? 4 : 0), w, h, sd * 9 + i, T, { lit, dot: 6, flat: o.flat }); x += w * .5 + amp * gap * (.25 + .6 * h1(i, sd + 9)); }
  p.blit(L, 1);
}
