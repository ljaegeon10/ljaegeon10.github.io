// 연기와 구름: 작은 혹이 뭉친 덩어리 하나를 점으로 찍어 두고, 어디서나 같은 덩어리를 쌓아 쓴다
import * as K from './kit.js';
import { bay, tone } from './pic.js';
const { hash1: h1, hash2: h2 } = K, TAU = Math.PI * 2, { sin, cos, max, min, sqrt, ceil, hypot, floor, round } = Math, BOX = new Map();
const LX = -.4, LY = -.84, LZ = .36;
/** 반지름 r인 덩어리. v: 0 밝은 쪽 .. 1 그늘, 비어 있으면 9 */
export function puff(r, sd = 0) {
  r = max(2, round(r)); sd &= 7; const key = r * 8 + sd, old = BOX.get(key); if (old) return old;
  const R = ceil(r * 1.12) + 1, n = R * 2 + 1, v = new Float32Array(n * n).fill(9), L = [[0, 0, 0, r * .84]], m = r < 6 ? 5 : r < 14 ? 6 : r < 30 ? 8 : 11, s = sd * 53 + r;
  /* 가장자리의 혹 */ for (let i = 0; i < m; i++) { const a = (i + .7 * h1(i, s)) / m * TAU, q = r * (.32 + .24 * h1(i, s + 1)) * (r < 30 ? 1 : .8); L.push([cos(a) * (r * 1.04 - q), sin(a) * (r * 1.02 - q), r * .12 * h1(i, s + 2), q]); }
  /* 앞으로 나온 혹 */ if (r > 9) for (let i = 0, k = r < 18 ? 3 : r < 30 ? 5 : 8; i < k; i++) { const a = (i + h1(i, s + 5)) / k * TAU * 2.4, d = r * (.12 + .56 * h1(i, s + 6)), q = r * (r < 30 ? .28 + .16 * h1(i, s + 7) : .2 + .17 * h1(i, s + 7)); L.push([cos(a) * d, sin(a) * d, sqrt(max(0, r * r * .7 - d * d)) - q * .5, q]); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i - R, y = j - R; let z = -1e9, B; for (const l of L) { const a = x - l[0], b = y - l[1], d = l[3] * l[3] - a * a - b * b; if (d > 0) { const e = l[2] + sqrt(d); if (e > z) { z = e; B = l; } } }
    if (!B) continue; const q = B[3], nz = (z - B[2]) / q, a = (x - B[0]) / q * LX + (y - B[1]) / q * LY + nz * LZ, b = x / r * LX + y / r * LY; v[j * n + i] = min(1, max(0, .5 - .27 * a - .4 * b + (h2(i >> 1, j >> 1, s) - .5) * .035));
  }
  const o = { R, n, v }; BOX.set(key, o); return o;
}
/** 그림판에 찍는다. T: 밝은 색부터 어두운 색까지, o.k·o.off: 색띠에서 쓰는 폭과 자리, o.gone: 흩어진 만큼(0..1) */
export function stamp(p, x, y, r, sd, T, o = {}) {
  const P = puff(r, sd), k = o.k ?? 1, off = o.off ?? 0, g = o.gone ?? 0, X = round(x) - P.R, Y = round(y) - P.R, { w, h, c } = p;
  for (let j = max(0, -Y); j < P.n && Y + j < h; j++) for (let i = max(0, -X); i < P.n && X + i < w; i++) { const v = P.v[j * P.n + i]; if (v > 1 || (g && bay(X + i, Y + j) < g)) continue; c[(Y + j) * w + X + i] = tone(T, v * k + off, X + i, Y + j, .14); }
}
/** 움직이는 그림에 바로 찍는다: 엷어지는 대신 점이 빠지며 사라진다 */
/** 피어오른 덩어리의 한살이. k: 0 막 나온 때 .. 1 다 흩어진 때 => [반지름, 빠진 점] */
export const life = (k, r0, r1) => [(r0 + (r1 - r0) * Math.min(1, k * 1.5)) * (k > .7 ? 1 - (k - .7) * 2 : 1), max(0, k - .55) * 1.5];
export function wisp(f, x, y, r, sd, T, gone = 0, a = 1) {
  const P = puff(r, sd), n = T.length, X = round(x) - P.R, Y = round(y) - P.R; for (let j = 0; j < P.n; j++) for (let i = 0; i < P.n;) { const q = (i0) => { const v = P.v[j * P.n + i0]; return v > 1 || bay(X + i0, Y + j) < gone ? -1 : min(n - 1, floor(v * n)); }, c = q(i); let e = i + 1; while (e < P.n && q(e) === c) e++; if (c >= 0) f.rect(X + i, Y + j, e - i, 1, T[c], a); i = e; }
}
/** 불꽃: 갈래마다 뾰족하게 솟고, 1초에 열두 번 모양을 바꾼다. y 가 불의 등, k: 갈래의 높이 */
let FIRE; const D = [0xffa83a, 0xf0782a, 0xc04a1a];
export function flames(r, x0, w, y, h, q, k = 1) {
  const f = r.fx, x1 = x0 + w; r.batch.style(FIRE ||= K.makeStyle({ z: .3, occ: 0, emis: 0, emisGI: null, outline: null, shade: 'flat' })); r.batch.rect(x0, y + 8, w, h - 8, 0x6a3410); /* 뒤를 가린다 */
  f.style({ blend: 'alpha', lit: false, gain: 1, z: .299 }); f.rect(x0, y + 10, w, h - 10, D[1], 1); if (h > 34) f.rect(x0, y + 34, w, h - 34, D[0], 1);
  const S = 15, A = floor(x0 / S) - 2, L = []; for (let i = A; i * S < x1 + 40; i++) { const a = h1(i, 31), b = .5 + .5 * sin(q * (5 + 4 * a) + i * 2.1), e = .5 + .5 * sin(q * 9 + i * 4.7); L.push([(i + .5) * S + 5 * (a - .5) + 4 * sin(q * 6 + i), (13 + 25 * h1(i, 32) * (.45 + .55 * b) + 8 * e) * k, 9 + 6 * h1(i, 33), 3 * sin(q * 7 + i * 1.3)]); }
  for (let X = floor(x0 / 2) * 2; X < x1; X += 2) { const J = floor(X / S) - A, at = (m) => { let u = 0; for (let j = max(0, J - 2); j < min(L.length, J + 3); j++) { const l = L[j], d = Math.abs(X + 1 - l[0] - l[3] * (1 - m)) / (l[2] * m); if (d < 1) u = max(u, l[1] * m * (1 - d) ** .8); } return round(u); }, a = at(1), b = at(.74), e = at(.48), n = min(2, x1 - X); f.rect(X, y - a, n, a + 14, D[2], 1); f.rect(X, y + 5 - b, n, b + 14, D[1], 1); f.rect(X, y + 13 - e, n, min(h - 13, 24) + e, D[0], 1); if (!(X & 7) && h1(X, round(q * 6)) > .72) f.rect(X, y - a - 5 - round(5 * h1(X, 5)), 2, 2, D[1], 1); }
}
