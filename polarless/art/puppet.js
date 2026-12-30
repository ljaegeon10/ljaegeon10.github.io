// 도트 인형: 작은 화면에 모양을 찍고, 겹친 곳에 틈선을, 해를 보는 가장자리에 1px 역광을 넣은 뒤 엔진에 넘긴다.
import { makeStyle } from '../engine/pixelcore.js';
const FLAT = (z, e) => makeStyle({ z, occ: 0, emis: e, emisGI: e ? 0 : null, outline: null, shade: 'flat' });
const mix = (a, b, k) => { const f = (s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k); return (f(16) << 16) | (f(8) << 8) | f(0); };
export { mix };
export class Puppet {
  constructor(w, h, ox, oy) { this.w = w; this.h = h; this.ox = ox; this.oy = oy; const n = w * h; this.c = new Int32Array(n); this.id = new Uint8Array(n); this.em = new Uint8Array(n); this.m = new Uint8Array(n); this.styles = {}; this.box = [0, 0, 0, 0]; this.clear(); }
  _box(x0, y0, x1, y1) { const b = this.box; b[0] = Math.floor(x0) - 1; b[1] = Math.floor(y0) - 1; b[2] = Math.ceil(x1) + 1; b[3] = Math.ceil(y1) + 1; }
  clear() { this.c.fill(-1); this.id.fill(0); this.em.fill(0); this.n = 0; this.a = 0; this.px = 0; this.py = 0; this.f = 1; this.ca = 1; this.sa = 0; this.e = 0; this.seam = -1; return this; }
  /** 몸 전체의 기울기(회전 중심 px, py)와 보는 쪽 */
  frame(f, a = 0, px = 0, py = 0, dx = 0, dy = 0) { this.f = f; this.a = a; this.ca = Math.cos(a); this.sa = Math.sin(a); this.px = px; this.py = py; this.dx = dx; this.dy = dy; return this; }
  X(x, y) { return this.ox + this.f * (this.px + this.dx + (x - this.px) * this.ca - (y - this.py) * this.sa); }
  Y(x, y) { return this.oy + this.py + this.dy + (x - this.px) * this.sa + (y - this.py) * this.ca; }
  _put(col, on) { // 모은 자리(m)를 칠한다
    const { w, h, m, c, id, em } = this, me = ++this.n, [bx0, by0, bx1, by1] = this.box;
    if (this.seam >= 0) for (let y = Math.max(1, by0 - 1); y < Math.min(h - 1, by1 + 2); y++) for (let x = Math.max(1, bx0 - 1); x < Math.min(w - 1, bx1 + 2); x++) { const k = y * w + x; if (m[k] || c[k] < 0) continue; if (m[k - 1] || m[k + 1] || m[k - w] || m[k + w]) c[k] = mix(c[k], this.seam, 0.72); }
    for (let y = Math.max(0, by0); y <= Math.min(h - 1, by1); y++) for (let x = Math.max(0, bx0), k = y * w + x; x <= Math.min(w - 1, bx1); x++, k++) if (m[k]) { if (!on || c[k] >= 0) { c[k] = col; id[k] = me; em[k] = this.e; } m[k] = 0; }
    return this;
  }
  poly(p, col, on) { // [x, y, x, y ...]
    const n = p.length / 2, X = [], Y = []; let y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { X[i] = this.X(p[i * 2], p[i * 2 + 1]); Y[i] = this.Y(p[i * 2], p[i * 2 + 1]); y0 = Math.min(y0, Y[i]); y1 = Math.max(y1, Y[i]); }
    this._box(Math.min(...X), y0, Math.max(...X), y1);
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(this.h - 1, Math.ceil(y1)); y++) { const yc = y + 0.5, q = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; if ((Y[i] <= yc) !== (Y[j] <= yc)) q.push(X[i] + (yc - Y[i]) / (Y[j] - Y[i]) * (X[j] - X[i])); } q.sort((a, b) => a - b); for (let i = 0; i + 1 < q.length; i += 2) for (let x = Math.max(0, Math.round(q[i])); x < Math.min(this.w, Math.round(q[i + 1])); x++) this.m[y * this.w + x] = 1; }
    return this._put(col, on);
  }
  ell(x, y, rx, ry, col, on, inner = 0, ry2) { const cx = this.X(x, y), cy = this.Y(x, y); this._box(cx - rx, cy - ry, cx + rx, cy + ry); for (let j = Math.max(0, Math.floor(cy - ry)); j <= Math.min(this.h - 1, cy + ry); j++) for (let i = Math.max(0, Math.floor(cx - rx)); i <= Math.min(this.w - 1, cx + rx); i++) { const u = (i + 0.5 - cx) / rx, v = (j + 0.5 - cy) / ry, d = u * u + v * v; if (d <= 1 && (!inner || ((i + 0.5 - cx) / inner) ** 2 + ((j + 0.5 - cy) / (ry2 ?? inner)) ** 2 > 1)) this.m[j * this.w + i] = 1; } return this._put(col, on); }
  /** 굵기가 변하는 막대 */
  cap(x0, y0, x1, y1, r0, r1, col, on) { const ax = this.X(x0, y0), ay = this.Y(x0, y0), bx = this.X(x1, y1), by = this.Y(x1, y1), dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1, R = Math.max(r0, r1) + 1; this._box(Math.min(ax, bx) - R, Math.min(ay, by) - R, Math.max(ax, bx) + R, Math.max(ay, by) + R); for (let j = Math.max(0, Math.floor(Math.min(ay, by) - R)); j <= Math.min(this.h - 1, Math.max(ay, by) + R); j++) for (let i = Math.max(0, Math.floor(Math.min(ax, bx) - R)); i <= Math.min(this.w - 1, Math.max(ax, bx) + R); i++) { const px = i + 0.5 - ax, py = j + 0.5 - ay, t = Math.max(0, Math.min(1, (px * dx + py * dy) / L)), qx = px - dx * t, qy = py - dy * t, r = r0 + (r1 - r0) * t; if (qx * qx + qy * qy <= r * r) this.m[j * this.w + i] = 1; } return this._put(col, on); }
  line(x0, y0, x1, y1, col, on) { let ax = Math.floor(this.X(x0, y0)), ay = Math.floor(this.Y(x0, y0)); const bx = Math.floor(this.X(x1, y1)), by = Math.floor(this.Y(x1, y1)), dx = Math.abs(bx - ax), dy = -Math.abs(by - ay), sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1; this._box(Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)); let e = dx + dy; for (let g = 0; g < 400; g++) { if (ax >= 0 && ay >= 0 && ax < this.w && ay < this.h) this.m[ay * this.w + ax] = 1; if (ax === bx && ay === by) break; const q = 2 * e; if (q >= dy) { e += dy; ax += sx; } if (q <= dx) { e += dx; ay += sy; } } return this._put(col, on); }
  /** 글자 그림: (x, y)가 한가운데. 회전하지 않는다. emis = 스스로 빛나는 글자 */
  map(rows, pal, x, y, emis = '') {
    const { w, h, c, m, f } = this, W = rows[0].length, bx = f > 0 ? Math.round(this.X(x, y) - W / 2) : Math.round(this.X(x, y) + W / 2) - 1, by = Math.round(this.Y(x, y) - rows.length / 2), s = this.seam; this.n++;
    const each = (fn) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const v = pal[r[i]], X = bx + f * i, Y = by + j; if (v !== undefined && X > 0 && Y > 0 && X < w - 1 && Y < h - 1) fn(Y * w + X, v, r[i]); } });
    if (s >= 0) { each((k) => { m[k] = 1; }); for (let k = w; k < w * (h - 1); k++) if (!m[k] && c[k] >= 0 && (m[k - 1] || m[k + 1] || m[k - w] || m[k + w])) c[k] = mix(c[k], s, 0.72); m.fill(0); }
    each((k, v, ch) => { c[k] = v; this.id[k] = this.n; this.em[k] = emis.includes(ch) ? 1 : 0; }); return this;
  }
  /** 해(dx, dy 쪽)를 보는 가장자리 1px */
  rim(dx, dy, col, k = 0.7, k2 = 0.35) { const { w, h, c, em } = this, src = c.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const q = y * w + x; if (src[q] < 0 || em[q]) continue; const a = dx && src[q + dx] < 0, b = dy && src[q + dy * w] < 0; if (a) c[q] = mix(c[q], col, k); else if (b) c[q] = mix(c[q], col, k2); } return this; }
  /** 전체 색 바꾸기: 맞은 순간, 장소의 빛 */
  tint(col, k) { const { c, em } = this; for (let i = 0; i < c.length; i++) if (c[i] >= 0 && !em[i]) c[i] = mix(c[i], col, k); return this; }
  mul(col) { const r = (col >> 16) / 255, g = ((col >> 8) & 255) / 255, b = (col & 255) / 255, { c, em } = this; for (let i = 0; i < c.length; i++) if (c[i] >= 0 && !em[i]) c[i] = (Math.round((c[i] >> 16) * r) << 16) | (Math.round(((c[i] >> 8) & 255) * g) << 8) | Math.round((c[i] & 255) * b); return this; }
  /** 가로로 이어진 같은 색을 한 번에 */
  draw(r, x, y, z = 0.38) {
    const { w, h, c, em, styles } = this, st = styles[z] || (styles[z] = [FLAT(z, 0), FLAT(z, 110)]), bx = Math.round(x) - this.ox, by = Math.round(y) - this.oy, B = r.batch;
    for (let e = 0; e < 2; e++) { let on = false; for (let j = 0; j < h; j++) for (let i = 0; i < w;) { const k = j * w + i, v = c[k]; if (v < 0 || em[k] !== e) { i++; continue; } let n = 1; while (i + n < w && c[k + n] === v && em[k + n] === e) n++; if (!on) { B.style(st[e]); on = true; } B.rect(bx + i, by + j, n, 1, v); i += n; } }
  }
}
/** 두 마디 팔다리: 끝점까지 접히는 자리 */
export function joint(ax, ay, bx, by, l1, l2, side) { let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1; const m = l1 + l2 - 0.2; if (d > m) { bx = ax + dx / d * m; by = ay + dy / d * m; dx = bx - ax; dy = by - ay; d = m; } const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)); return [ax + dx / d * a - dy / d * h * side, ay + dy / d * a + dx / d * h * side, bx, by]; }
