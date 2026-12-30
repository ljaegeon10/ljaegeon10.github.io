// 세상: 도시의 집, 돛, 폴라리스, 유리 사막, 언 바다
import * as K from './kit.js';
const { R, put, cyl, hash1, hash2, clamp, shapeRect, shapePoly, shapeEdge, shapeOp, shapeEllipse, shapeCurve, shapeProfile, shapeFn, shapeBar, formFlat, formPlane, formRound, formRelief, formBevel, formRidged, formFacet, patternOf, paintSurface, OCC_CAST, Z, bakeOcclusion } = K;

/** 진흙벽 집 하나: 정면, 해를 받는 왼쪽 옆면, 지붕 턱, 창, 물탱크, 차양 */
export function house(L, x, y, w, h, o = {}) {
  const ramp = o.ramp ?? R.CITY, d = o.detail ?? 1, z = o.z, seed = o.seed ?? 1, b = o.body ?? 4, rnd = (i) => hash1(i * 31 + 7, seed), s = o.s ?? 1, sw = Math.max(2, Math.round(w * (0.16 + 0.14 * rnd(1)))), occ = o.occ ?? 0;
  const top = y - h, wall = shapeEdge(shapeRect(x, top, w, h), { kind: 'wobble', amp: 1, cell: 11, sides: 'right', seed });
  put(L, wall, formFlat({ origin: [x, top] }), ramp, b, d > 0.6 ? patternOf('courses', { cell: [Math.round(16 * s), Math.round(6 * s)], seed, joint: 1 }) : patternOf('streaks', { cell: [Math.round(22 * s), 3], along: 'v', amount: 0.25, seed }), { z, detail: d, seed, wear: 0.4, occ });
  // 해를 보는 옆면
  put(L, shapePoly([x, top, x + sw, top, x + sw, y, x, y]), formPlane({ origin: [x, top], axes: [0.6, 0, 0, 1], normal: [-0.95, 0] }), ramp, b + 1, d > 0.6 ? patternOf('courses', { cell: [Math.round(12 * s), Math.round(6 * s)], seed: seed + 1 }) : null, { z, detail: d, ztest: false, occ });
  // 지붕 턱
  const lip = Math.max(2, Math.round(3 * s)); put(L, shapeRect(x - lip + 1, top - lip, w + lip * 2 - 2, lip), formPlane({ pitch: 55 }), ramp, b + 2, null, { z: z - 0.004, detail: d, occ }); put(L, shapeRect(x, top, w, Math.max(1, lip - 1)), formPlane({ pitch: -50 }), ramp, b - 2, null, { z: z - 0.002, detail: d, occ });
  // 창
  const cw = Math.max(3, Math.round((5 + rnd(3) * 3) * s)), cH = Math.round(cw * 1.5), gx = Math.round(cw * 2.3), gy = Math.round(cH * 1.9);
  for (let j = 0, wy = top + Math.round(8 * s); wy + cH < y - 4; wy += gy, j++) for (let i = 0, wx = x + sw + Math.round(5 * s); wx + cw < x + w - 3; wx += gx, i++) {
    const k = hash2(i, j, seed); if (k < 0.32) continue; const lit = k > (o.lit ?? 0.86);
    L.brush({ z: z - 0.003, occ, emis: lit ? 95 : 0, nx: 0, ny: 0 }); L.rect(wx, wy, cw, cH, lit ? K.EMBER[3] : ramp[Math.max(0, b - 4)]); if (cw > 4 && !lit) { L.brush({ nx: -0.5, ny: -0.6 }); L.rect(wx, wy + cH, cw + 1, 1, ramp[b + 2]); } if (lit) o.lamps?.push([wx + cw / 2, wy + cH / 2]); L.brush({ emis: 0, nx: 0, ny: 0 });
    if (k > 0.6 && k < 0.72 && s >= 0.8) awning(L, wx - 2, wy - 1, cw + 5, Math.round(5 * s), { z: z - 0.006, ramp: k < 0.66 ? R.RUST : R.CREAM, seed: seed + i, occ });
  }
  if (rnd(5) < (o.tank ?? 0.35)) { const tw = Math.round((9 + 7 * rnd(6)) * s), th = Math.round(tw * 1.15), tx = x + Math.round((w - tw) * rnd(7)), ty = top - lip; for (const q of [0.12, 0.8]) { L.brush({ z: z + 0.002, occ, emis: 0 }); L.rect(Math.round(tx + tw * q), ty - Math.round(5 * s), Math.max(1, Math.round(s * 1.4)), Math.round(5 * s), ramp[b - 2]); } const bx = [tx, ty - th - Math.round(4 * s), tw, th]; put(L, shapeRect(...bx), cyl(...bx), R.RUST, 3, patternOf('boards', { along: 'v', cell: [40, Math.max(3, Math.round(3 * s))], seed }), { z, detail: d, occ }); put(L, shapeProfile(tx + tw / 2, bx[1] - Math.round(4 * s), Math.round(4 * s), (t) => t * (tw / 2 + 1)), formRound({ of: 'cone', box: [tx, bx[1] - 5, tw, 5], light: [-1, -0.4] }), R.RUST, 5, null, { z, detail: d, occ }); }
  if (rnd(8) < 0.5) { const px = x + Math.round(w * (0.2 + 0.6 * rnd(9))), ph = Math.round((12 + 22 * rnd(10)) * s); L.brush({ z: z + 0.001, occ: 0, emis: 0, nx: -0.6, ny: 0 }); L.rect(px, top - ph, Math.max(1, Math.round(s)), ph, ramp[b - 1]); L.rect(px - Math.round(3 * s), top - ph + Math.round(3 * s), Math.round(7 * s), 1, ramp[b - 1]); }
}
export function awning(L, x, y, w, h, o = {}) { put(L, shapeEdge(shapePoly([x + 1, y, x + w - 1, y, x + w + 1, y + h, x - 1, y + h]), { kind: 'scallop', sides: 'bottom', amp: 2, cell: 4, seed: o.seed }), formRidged(formPlane({ origin: [x, y], pitch: 42 }), { along: 'v', period: 4, profile: 'round' }), o.ramp ?? R.RUST, 5, (F) => (Math.floor(F.u / 4) & 1 ? 1 : -1), { z: o.z, occ: o.occ ?? 0 }); }
/** 집들이 쌓인 언덕 한 줄 */
export function town(L, o) {
  const { x0, x1, y, seed } = o, s = o.s ?? 1; let x = x0, i = 0;
  while (x < x1) { const w = Math.round((o.w[0] + (o.w[1] - o.w[0]) * hash1(i, seed)) * s), hh = o.h(x + w / 2), h = Math.round(hh * (0.62 + 0.6 * hash1(i, seed + 1))); if (h > 6) house(L, x, y, w, h, { ...o, seed: seed + i * 13, z: o.z - (hash1(i, seed + 2)) * 0.02 }); x += Math.round(w * (0.72 + 0.4 * hash1(i, seed + 3))); i++; }
}
/** 폴라리스: 행성에 박힌 못. 납작한 머리가 하늘에 있고, 끝은 땅속 깊이 */
export function spike(L, cx, top, foot, w, o = {}) {
  const z = o.z, ramp = o.ramp ?? R.NAIL, b = o.body ?? 4, d = o.detail ?? 0.7, h = foot - top, hw = Math.round(w * 2.9), hh = Math.max(4, Math.round(w * 0.42)), seed = o.seed ?? 3, seg = Math.round(w * 0.95);
  const rust = (F) => { const k = Math.floor(F.v / seg), q = F.v % seg, g = Math.floor(F.u / Math.max(3, Math.round(w * 0.16))), dr = hash2(g, 5, seed); if (q < 2) return -2; if (q < 3) return 1; if (F.v < h * 0.32 * dr) return -1; return hash2(k, g, seed) < 0.16 ? -1 : hash2(k, g, seed + 4) > 0.93 ? 1 : 0; };
  put(L, shapeEdge(shapeProfile(cx, top + hh, h - hh, (t) => w * (0.5 - 0.16 * t)), { kind: 'chip', amp: 2, cell: seg, seed, share: 0.35 }), cyl(cx - w * 0.6, top, w * 1.2, h), ramp, b, rust, { z, detail: d, light: o.light });
  // 목: 머리 밑 부챗살
  put(L, shapeProfile(cx, top + hh, Math.round(w * 0.42), (t) => w * 0.5 + w * 0.24 * (1 - t) ** 1.6), cyl(cx - hw / 2, top, hw, w), ramp, b - 1, (F) => (Math.floor(F.u / Math.max(3, w * 0.2)) & 1 ? 0 : -1), { z: z - 0.001, detail: d, light: o.light });
  // 머리: 망치 자국이 난 원반
  put(L, shapeEdge(shapeProfile(cx, top, hh, (t) => hw * 0.5 * (t < 0.2 ? 0.94 + t * 0.3 : 1)), { kind: 'chip', amp: 2, cell: 9, seed: seed + 1, share: 0.4 }), cyl(cx - hw / 2, top, hw, hh, [0.95, -0.7]), ramp, b + 1, (F) => (F.v > hh * 0.7 ? -2 : F.v < 2 ? 1 : hash1(Math.floor(F.u / 7), seed) < 0.3 ? -1 : 0), { z: z - 0.002, detail: d, light: o.light });
  for (let i = 0; i < 4; i++) { const x = cx - hw * 0.42 + hw * 0.27 * i; L.brush({ z: z - 0.0025, occ: 0, emis: 0, nx: 0, ny: 0 }); L.rect(Math.round(x), top + 1, Math.round(w * 0.22), 2, ramp[b - 1]); }
}
/** 팽팽한 쇠줄: 고리에서 폴라리스로 */
export function cable(L, x0, y0, x1, y1, sag, c, z) { L.brush({ z, occ: 0, emis: 0, nx: 0, ny: -0.5 }); let py = null; const n = Math.abs(x1 - x0), d = Math.sign(x1 - x0); for (let i = 0; i <= n; i++) { const t = i / n, y = Math.round(y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag); L.rect(x0 + i * d, py === null ? y : Math.min(y, py + 1), 1, py === null ? 1 : Math.max(1, Math.abs(y - py)), c); py = y; } }

/** 유리 사막의 언덕 한 줄: 촛농처럼 녹은 집이 박혀 있다 */
export function dunes(L, o) {
  const { x0, x1, y, seed, z } = o, amp = o.amp ?? 14, wl = o.wl ?? 120, ramp = o.ramp ?? R.SAND, b = o.body ?? 5, f = (x) => { const q = (x / wl + hash1(1, seed)) , k = Math.floor(q), t = q - k, hA = amp * (0.5 + hash1(k, seed + 3)), hB = amp * (0.5 + hash1(k + 1, seed + 3)); return y - (hA * (1 - t) ** 1.6 + hB * t ** 0.0 * (t > 0.82 ? ((t - 0.82) / 0.18) : 0)) - 3 * valueNoise1(x / 37, seed); };
  const S = shapeFn(x0, y - amp * 2, x1 - x0, (o.foot ?? L.h) - y + amp * 2, (x, yy) => (yy >= f(x) ? 1 : 0));
  put(L, S, formPlane({ origin: [x0, y - amp], pitch: 40 }), ramp, b, (F) => { const x = F.x, yy = F.y, d = yy - f(x), q = ((x / wl + hash1(1, seed)) % 1 + 1) % 1; if (d < 2) return 2; return q > 0.82 && !o.level ? -2 : d < 7 && q < 0.4 ? 1 : ((yy * 3 + Math.round(6 * Math.sin(x * 0.045 + yy * 0.11))) % 19) < 2 ? -1 : 0; }, { z, detail: o.detail ?? 1, occ: o.occ ?? 0 });
  return f;
}
const valueNoise1 = (x, s) => { const k = Math.floor(x), t = x - k, u = t * t * (3 - 2 * t); return hash1(k, s) * (1 - u) + hash1(k + 1, s) * u; };
/** 녹아내린 집: 윗면이 흘러내린 덩어리 */
export function melted(L, x, y, w, h, o = {}) {
  const ramp = o.ramp ?? R.GLASS, z = o.z, seed = o.seed ?? 1, b = o.body ?? 4, s = o.s ?? 1, prof = (t) => w * (0.32 + 0.18 * t + 0.06 * Math.sin(t * 9 + seed) + (t > 0.8 ? (t - 0.8) * 1.4 : 0));
  put(L, shapeProfile(x + w / 2, y - h, h, prof, { lean: (t) => (hash1(3, seed) - 0.5) * w * 0.5 * (1 - t) }), cyl(x, y - h, w, h), ramp, b, (F) => { const px = F.x, py = F.y, g = Math.floor(px / (4 * s)), len = h * (0.2 + 0.75 * hash1(g, seed)), d = py - (y - h); return d < len ? (px % Math.round(4 * s) < 1.4 * s ? 1 : 0) : d < len + 3 * s ? -2 : -1; }, { z, detail: o.detail ?? 1, occ: o.occ ?? 0, wear: 0.2 });
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { if (hash2(i, j, seed) < 0.45) continue; const wx = Math.round(x + w * (0.24 + i * 0.2)), wy = Math.round(y - h * (0.82 - j * 0.2)), ww = Math.max(2, Math.round(4 * s)), wh = Math.round((6 + 8 * hash2(i, j, seed + 9)) * s); L.brush({ z: z - 0.002, occ: 0, emis: 0, nx: 0, ny: 0 }); L.rect(wx, wy, ww, wh, ramp[0]); L.rect(wx + 1, wy + wh, Math.max(1, ww - 2), Math.round(3 * s), ramp[1]); }
}
/** 덮치다가 언 해일 */
export function frozenWave(L, x, y, w, h, o = {}) {
  const ramp = o.ramp ?? R.ICE, z = o.z, b = o.body ?? 4, seed = o.seed ?? 1, dir = o.dir ?? -1, X = (t) => x + (dir < 0 ? (1 - t) * w : t * w);
  const pts = [[0, 0], [0.12, 0.34], [0.26, 0.66], [0.44, 0.9], [0.66, 1], [0.86, 0.95], [0.99, 0.78], [1.02, 0.6], [0.93, 0.7], [0.8, 0.74], [0.68, 0.66], [0.6, 0.48], [0.58, 0.24], [0.62, 0]].flatMap(([a, c]) => [X(a), y - c * h]);
  const S = shapeEdge(K.shapeCurve(pts, { closed: true }), { kind: 'chip', amp: Math.max(2, Math.round(h * 0.03)), cell: Math.max(6, Math.round(h * 0.09)), seed });
  put(L, S, formRelief({ shape: S, round: h * 0.12, bumps: [[0.06, 2], [0.16, 1]], seed }), ramp, b, (F) => { const px = F.x, py = F.y, t = (px - x) / w, q = Math.sin((py + (dir < 0 ? 1 : -1) * t * h * 1.5) * 0.16 / (o.s ?? 1) + 2 * valueNoise1(px / 23, seed)); return q > 0.86 ? 2 : q > 0.45 ? 1 : q < -0.75 ? -1 : 0; }, { z, detail: o.detail ?? 1, occ: o.occ ?? 0 });
  for (let i = 0; i < 9; i++) { const t = 0.68 + 0.036 * i, yy = y - h * (0.755 - 0.012 * Math.abs(i - 3)), len = h * (0.08 + 0.16 * hash1(i, seed)); put(L, shapePoly([X(t) - h * 0.016, yy, X(t) + h * 0.016, yy, X(t), yy + len]), formFlat({}), ramp, b + 1, null, { z: z + 0.002, occ: 0 }); }
  // 물마루: 부서지다 언 거품
  for (let i = 0; i < 22; i++) { const t = 0.3 + 0.72 * (i / 21), cy = t < 0.66 ? 0.7 + 0.3 * Math.sin((t - 0.2) / 0.46 * 1.57) : 1 - 0.24 * ((t - 0.66) / 0.36) ** 2, s = Math.max(2, h * (0.018 + 0.03 * hash1(i, seed + 6))); put(L, shapeEllipse(X(t), y - h * cy, s * 1.5, s), formFlat({}), ramp, b + 3, null, { z: z - 0.002, occ: 0 }); }
}
/** 얼음 바위 */
export function crags(L, o) { const { x0, x1, y, z, seed } = o; let x = x0, i = 0; while (x < x1) { const w = o.w[0] + (o.w[1] - o.w[0]) * hash1(i, seed), h = o.h * (0.4 + 0.8 * hash1(i, seed + 1)), k = hash1(i, seed + 2); const P = [x, y, x + w * 0.12, y - h * 0.5, x + w * (0.3 + 0.2 * k), y - h, x + w * (0.52 + 0.2 * k), y - h * 0.78, x + w * 0.86, y - h * 0.36, x + w, y], S = shapeEdge(shapePoly(P), { kind: 'chip', amp: 2, cell: 7, seed: seed + i }); put(L, S, formFacet(formFlat({ origin: [x, y - h] }), { cell: Math.max(7, w * 0.2), seed: seed + i }), o.ramp ?? R.ICE, o.body ?? 4, null, { z: z - 0.01 * hash1(i, seed + 5), detail: o.detail ?? 1, occ: o.occ ?? 0 }); x += w * (0.6 + 0.5 * hash1(i, seed + 4)); i++; } if (o.foot) put(L, shapeEdge(shapeRect(x0, y - 2, x1 - x0, o.foot), { kind: 'wobble', sides: 'top', amp: 2, cell: 26, seed }), formPlane({ pitch: 45 }), o.ramp ?? R.ICE, (o.body ?? 4) + 1, null, { z: z - 0.011, detail: 0.4 }); }
