// 넓은 장면을 그리는 점 그림판: 모양을 찍고, 해를 보는 가장자리에 빛을 얹은 뒤, 가로로 이어진 색을 한 번에 엔진으로 넘긴다
import { mix } from './puppet.js';
const TAU = Math.PI * 2, rnd = Math.round, BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bay = (x, y) => (BAY[(y & 3) * 4 + (x & 3)] + .5) / 16;
/** 0..1 을 색띠로. 띠가 바뀌는 자리만 점으로 섞는다 */
export const tone = (T, v, x, y, s = .7) => { const n = T.length - 1, u = Math.max(0, Math.min(1, v)) * n, b = Math.floor(u), f = (u - b - .5) / s + .5; return T[Math.min(n, b + (f > bay(x, y) ? 1 : 0))]; };
export class Pic {
  constructor(w, h) { this.w = Math.ceil(w); this.h = Math.ceil(h); this.c = new Int32Array(this.w * this.h).fill(-1); this.at(); }
  /** 뒤이어 찍는 모양의 자리와 기울기 */
  at(x = 0, y = 0, a = 0, s = 1) { this.ox = x; this.oy = y; this.ca = Math.cos(a) * s; this.sa = Math.sin(a) * s; return this; }
  X(x, y) { return this.ox + x * this.ca - y * this.sa; }
  Y(x, y) { return this.oy + x * this.sa + y * this.ca; }
  px(x, y, c) { x = rnd(x); y = rnd(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.c[y * this.w + x] = c; }
  rect(x, y, w, h, c) { x = rnd(x); y = rnd(y); w = rnd(w); h = rnd(h); const x0 = Math.max(0, x), x1 = Math.min(this.w, x + w); if (x1 <= x0) return this; for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++) this.c.fill(c, j * this.w + x0, j * this.w + x1); return this; }
  /** 칠하는 규칙: c 가 함수면 (x, y, 밑색) => 색 또는 undefined */
  span(y, x0, x1, c) { if (y < 0 || y >= this.h) return; x0 = Math.max(0, x0); x1 = Math.min(this.w, x1); if (x1 <= x0) return; const o = y * this.w; if (typeof c === 'number') { this.c.fill(c, o + x0, o + x1); return; } for (let x = x0; x < x1; x++) { const v = c(x, y, this.c[o + x]); if (v !== undefined) this.c[o + x] = v; } }
  poly(p, c) {
    const n = p.length / 2, X = [], Y = []; let y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { X[i] = this.X(p[i * 2], p[i * 2 + 1]); Y[i] = this.Y(p[i * 2], p[i * 2 + 1]); y0 = Math.min(y0, Y[i]); y1 = Math.max(y1, Y[i]); }
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(this.h - 1, Math.ceil(y1)); y++) { const yc = y + .5, q = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; if ((Y[i] <= yc) !== (Y[j] <= yc)) q.push(X[i] + (yc - Y[i]) / (Y[j] - Y[i]) * (X[j] - X[i])); } q.sort((a, b) => a - b); for (let i = 0; i + 1 < q.length; i += 2) this.span(y, rnd(q[i]), rnd(q[i + 1]), c); } return this;
  }
  ell(x, y, rx, ry, c, in0 = 0) { for (let j = Math.floor(y - ry); j <= y + ry; j++) { const v = (j + .5 - y) / ry; if (v * v > 1) continue; const a = Math.sqrt(1 - v * v) * rx, w = in0 ? (j + .5 - y) / (in0 * ry / rx) : 2; if (Math.abs(w) < 1) { const b = Math.sqrt(1 - w * w) * in0; this.span(j, rnd(x - a), rnd(x - b), c); this.span(j, rnd(x + b), rnd(x + a), c); } else this.span(j, rnd(x - a), rnd(x + a), c); } return this; }
  line(x0, y0, x1, y1, w, c) { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2; if (w > 1.4) return this.poly([x0 + nx, y0 + ny, x1 + nx, y1 + ny, x1 - nx, y1 - ny, x0 - nx, y0 - ny], c); const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))) || 1; for (let i = 0; i <= n; i++) { const a = x0 + dx * i / n, b = y0 + dy * i / n; this.px(this.X(a, b), this.Y(a, b), c); } return this; }
  /** 화면 전체 또는 상자 안을 규칙으로 칠한다 */
  fill(f, x0 = 0, y0 = 0, x1 = this.w, y1 = this.h) { for (let y = Math.max(0, rnd(y0)); y < Math.min(this.h, rnd(y1)); y++) this.span(y, rnd(x0), rnd(x1), f); return this; }
  /** 톱니바퀴: 이, 테, 살, 축 */
  gear(x, y, r, n, a, c, o = {}) { const t = o.tooth ?? r * .09, w = o.rim ?? r * .16, k = TAU / n; this.at(x, y); for (let i = 0; i < n; i++) { const b = a + i * k, u = k * .29, v = k * .19; this.poly([Math.cos(b - u) * (r - 1), Math.sin(b - u) * (r - 1), Math.cos(b - v) * (r + t), Math.sin(b - v) * (r + t), Math.cos(b + v) * (r + t), Math.sin(b + v) * (r + t), Math.cos(b + u) * (r - 1), Math.sin(b + u) * (r - 1)], c); } this.at(); this.ell(x, y, r, r, c, r - w); const m = o.spokes ?? 6; for (let i = 0; i < m; i++) { const b = a + i * TAU / m, s = r * .055; this.at(x, y, b); this.poly([r * .16, -s * 1.5, r - w + 1, -s, r - w + 1, s, r * .16, s * 1.5], c); } this.at(); this.ell(x, y, r * .22, r * .22, c, o.hub === 0 ? 0 : r * .08); return this; }
  /** 빈 곳과 맞닿은 가장자리. (dx, dy) 쪽이 비어 있으면 빛을 받는다 */
  rim(dx, dy, col, k = .8, deep = 0) { const { w, h, c } = this, s = c.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = y * w + x; if (s[q] < 0) continue; const e = (i) => { const X = x + dx * i, Y = y + dy * i; return X >= 0 && Y >= 0 && X < w && Y < h && s[Y * w + X] < 0; }; if (e(1)) c[q] = mix(s[q], col, k); else if (deep && e(2)) c[q] = mix(s[q], col, deep); } return this; }
  /** 칠해진 점만 다시 칠한다 */
  over(f) { const { w, h, c } = this; for (let y = 0; y < h; y++) for (let x = 0, q = y * w; x < w; x++, q++) if (c[q] >= 0) { const v = f(x, y, c[q]); if (v !== undefined) c[q] = v; } return this; }
  /** 엔진의 층에 옮긴다 */
  blit(L, z, dx = 0, dy = 0) { L.brush({ z, occ: 0, emis: 0, nx: 0, ny: 0, mat: { unlit: true } }); const { w, h, c } = this; for (let y = 0; y < h; y++) for (let x = 0, o = y * w; x < w;) { const v = c[o + x]; let n = x + 1; while (n < w && c[o + n] === v) n++; if (v >= 0) L.rect(x + dx, y + dy, n - x, 1, v); x = n; } return this; }
  /** 움직이는 것으로 그린다 */
  draw(r, st, x, y) { const { w, h, c } = this, B = r.batch, X = rnd(x), Y = rnd(y); B.style(st); for (let j = 0; j < h; j++) for (let i = 0, o = j * w; i < w;) { const v = c[o + i]; let n = i + 1; while (n < w && c[o + n] === v) n++; if (v >= 0) B.rect(X + i, Y + j, n - i, 1, v); i = n; } }
}
export { mix };
