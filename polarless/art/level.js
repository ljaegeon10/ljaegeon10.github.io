// 세 구간과 풀밭: 지형, 적, 배경, 빛
import * as K from './kit.js';
import * as Wd from './world.js';
const { R, Z, put, lin } = K;
export let WH = 360;                                       // 지금 단계의 높이
export const PLANES = [{ name: 'mid', z: 0.72 }, { name: 'far', z: 0.82 }, { name: 'nail', z: 0.9 }];
const common = { bloom: { threshold: 0.93, intensity: 0.8, radius: 9, halo: 0 }, lights: { dither: 0.02 }, grade: { dither: 0.03, ditherFar: 0 } };

/** 밟는 땅 하나. [x0, x1, 윗면, 종류] */
const ground = {
  day(L, [x0, x1, y, k, bt = WH], i) {
    const w = x1 - x0, S = K.shapeEdge(K.shapeRect(x0, y, w, bt - y), { kind: 'chip', sides: 'left', amp: 4, cell: 11, seed: i + 3 }), S2 = K.shapeEdge(S, { kind: 'chip', sides: 'right', amp: 4, cell: 13, seed: i + 9 });
    put(L, S2, K.formRelief({ shape: S2, round: 6, bumps: [[0.05, 2.4], [0.15, 1]], seed: i }), k ? R.GLASS : R.SAND, k ? 5 : 5, k ? (F) => { const g = Math.floor(F.x / 6), len = (bt - y) * (0.2 + 0.7 * K.hash1(g, i)), d = F.y - y; return d < len ? (F.x % 6 < 2 ? 1 : 0) : d < len + 4 ? -2 : -1; } : (F) => { const d = F.y - y; return d < 12 && K.hash1(Math.floor(F.x / 5), i) * 14 > d ? 1 : ((F.y * 3 + Math.round(6 * Math.sin(F.x * 0.045 + F.y * 0.11))) % 23) < 2 ? -1 : 0; }, { z: Z.SURFACE, occ: 255 });
    if (k) for (let j = 0; j < 3; j++) for (let q = 0; q * 15 + 14 < w - 8; q++) { if (K.hash2(q, j, i) < 0.35) continue; const wx = x0 + 8 + q * 15, wy = y + 14 + j * 26; L.brush({ z: Z.SURFACE - 0.003, occ: 255, emis: 0, nx: 0, ny: 0 }); L.rect(wx, wy, 6, 12 + Math.round(6 * K.hash2(q, j, 5)), R.GLASS[0]); L.rect(wx + 1, wy + 14, 4, 6, R.GLASS[1]); }
    put(L, K.shapeEdge(K.shapeRect(x0, y - 1, w, 4), { kind: 'chip', sides: 'bottom', amp: 2, cell: 9, seed: i + 5 }), K.formPlane({ pitch: 58 }), R.GLASS, 8, null, { z: Z.SURFACE - 0.004, occ: 255 });
  },
  dusk(L, [x0, x1, y, k, bt = WH], i) { const lamps = []; Wd.house(L, x0, bt + 6, x1 - x0, bt + 6 - y - 4, { z: Z.SURFACE, ramp: R.CLAY, body: 5, seed: 70 + i * 7, s: 1.35, occ: 255, tank: 0, lit: 0.8, lamps }); put(L, K.shapeEdge(K.shapeRect(x0 - 3, y, x1 - x0 + 6, 5), { kind: 'chip', sides: 'top', amp: 1, cell: 16, seed: i }), K.formPlane({ pitch: 56 }), R.CLAY, 8, K.patternOf('tiles', { cell: [20, 9], seed: i }), { z: Z.SURFACE - 0.008, occ: 255 }); for (let q = 0; q < 2; q++) { const h = 9 + Math.round(8 * K.hash2(q, i, 3)), w = h + 5, x = Math.round(x0 + 14 + (x1 - x0 - 50) * K.hash2(q, i, 4)); if (x1 - x0 > 120) put(L, K.shapeRect(x, y - h, w, h), K.formBevel(K.shapeRect(x, y - h, w, h), { width: 2 }), R.RUST, 3, K.patternOf('boards', { cell: [40, 5], seed: x }), { z: Z.PROP, occ: K.OCC_CAST }); } },
  night(L, [x0, x1, y, k, bt = WH], i) {
    const w = x1 - x0, S = K.shapeEdge(K.shapeEdge(K.shapeRect(x0, y, w, bt - y), { kind: 'chip', sides: 'left', amp: 5, cell: 14, seed: i + 3 }), { kind: 'chip', sides: 'right', amp: 5, cell: 12, seed: i + 8 });
    put(L, S, K.formRelief({ shape: S, round: 6, bumps: [[0.05, 3], [0.14, 1.4]], seed: 4 + i }), R.ICE, k ? 6 : 5, K.patternOf('cells', { cell: [34, 15], seed: 5 + i }), { z: Z.SURFACE, occ: 255 });
    put(L, K.shapeEdge(K.shapeRect(x0 - 1, y - 2, w + 2, 6), { kind: 'chip', sides: 'bottom', amp: 4, cell: 8, seed: 9 + i }), K.formPlane({ pitch: 55 }), R.ICE, 10, null, { z: Z.SURFACE - 0.004, occ: 255 });
    for (let q = 0; q * 22 < w - 20; q++) { if (K.hash2(q, i, 2) < 0.6) continue; const x = x0 + 8 + q * 22, h = 6 + Math.round(16 * K.hash2(q, i, 6)); put(L, K.shapePoly([x, y + 1, x + 3, y - h * 0.6, x + 5, y - h, x + 8, y - h * 0.5, x + 11, y + 1]), K.formFacet(K.formFlat({ origin: [x, y - h] }), { cell: 5, seed: x }), R.ICE, 7, null, { z: Z.PROP, occ: 0 }); }
  },
  dawn(L, [x0, x1, y, k, bt = WH], i) { const w = x1 - x0; put(L, K.shapeRect(x0, y, w, bt - y), K.formRelief({ shape: K.shapeRect(x0, y, w, bt - y), round: 4, bumps: [[0.08, 2]], seed: 3 }), R.CLAY, 4, K.patternOf('clumps', { cell: [16, 7], seed: 3 }), { z: Z.SURFACE, occ: 255 }); put(L, K.shapeEdge(K.shapeRect(x0, y - 3, w, 13), { kind: 'chip', sides: 'bottom', amp: 6, cell: 7, seed: 5 }), K.formPlane({ pitch: 50 }), R.GRASS, 5, K.patternOf('clumps', { cell: [7, 4], seed: 8 }), { z: Z.SURFACE - 0.004, occ: 255 }); for (let q = 0; q < w / 3; q++) { const x = Math.round(x0 + K.hash1(q, 4) * w), h = 3 + Math.round(6 * K.hash1(q, 6)); L.brush({ z: Z.PROP, occ: 0, emis: 0, nx: 0, ny: -0.6 }); L.rect(x, y - h, 1, h + 1, R.GRASS[4 + (q % 4)]); L.rect(x + 1, y - h + 2, 1, h - 1, R.GRASS[3 + (q % 3)]); if (q % 23 === 0) L.rect(x - 1, y - h - 2, 3, 2, q % 2 ? 0xfff6dc : 0xf2b43c); } },
  glass(L, [x0, x1, y, k, bt = WH], i) {
    const w = x1 - x0, S = K.shapeEdge(K.shapeEdge(K.shapeRect(x0, y, w, bt - y), { kind: 'chip', sides: 'left', amp: 3, cell: 17, seed: i + 3 }), { kind: 'chip', sides: 'right', amp: 3, cell: 15, seed: i + 8 }), rp = R.VIOLET;
    put(L, S, K.formFacet(K.formFlat({ origin: [x0, y] }), { cell: 26, seed: i + 2 }), rp, 4, (F) => { const g = Math.floor((F.x + i * 7) / 9), len = 10 + 52 * K.hash1(g, i), d = F.y - y; return d < len ? (d > len - 4 ? 2 : 1) : (F.x + F.y) % 37 < 2 ? 1 : 0; }, { z: Z.SURFACE, occ: 255 });
    put(L, K.shapeEdge(K.shapeRect(x0 - 1, y - 1, w + 2, 5), { kind: 'scallop', sides: 'bottom', amp: 3, cell: 9, seed: 9 + i }), K.formPlane({ pitch: 55 }), R.GLASS, 8, null, { z: Z.SURFACE - 0.004, occ: 255 });
  },
  gear(L, [x0, x1, y, k, bt = WH], i) {
    const w = x1 - x0, S = K.shapeRect(x0, y, w, bt - y);
    put(L, S, K.formRelief({ shape: S, round: 4, bumps: [[0.08, 1.2]], seed: 4 + i }), R.RUST, 2, (F) => { const u = (F.x - x0) % 44, v = (F.y - y) % 34, e = Math.floor((F.x - x0) / 44), q = Math.floor((F.y - y) / 34); return u < 1 || v < 1 ? -2 : u < 2 || v < 2 ? 1 : (u === 5 || u === 39) && (v === 5 || v === 29) ? 3 : K.hash2(e, q, i) < 0.25 ? -1 : 0; }, { z: Z.SURFACE, occ: 255 });
    L.brush({ z: Z.SURFACE - 0.003, occ: 255, emis: 0, nx: 0, ny: -0.7 }); L.rect(x0 - 1, y, w + 2, 4, R.IRON[5]); L.rect(x0 - 1, y, w + 2, 1, R.IRON[7]); L.rect(x0, y + 4, w, 2, R.IRON[1]);
    for (let q = 0; q * 90 + 40 < w; q++) { if (K.hash2(q, i, 5) < 0.4 || bt - y < 40) continue; const x = x0 + 24 + q * 90; L.brush({ z: Z.SURFACE - 0.004, occ: 0, emis: 110, nx: 0, ny: 0 }); L.rect(x, y + 16, 10, 5, 0xffb45a); L.brush({ emis: 0 }); L.rect(x - 1, y + 14, 12, 2, R.IRON[1]); }
  },
  nail(L, [x0, x1, y, k, bt = WH], i) {
    const w = x1 - x0, S = K.shapeEdge(K.shapeRect(x0, y, w, bt - y), { kind: 'chip', sides: 'left', amp: 2, cell: 21, seed: i });
    put(L, S, K.formRidged(K.formFlat({ origin: [x0, y] }), { period: 22, along: 'u' }), R.NAIL, 5, (F) => { const v = (F.y - y) % 46, g = Math.floor((F.x - x0) / 22), dr = K.hash2(g, i, 5); return v < 2 ? -2 : v === 2 ? 1 : F.y - y < 60 * dr ? -1 : 0; }, { z: Z.SURFACE, occ: 255 });
    put(L, K.shapeRect(x0 - 2, y, w + 4, 5), K.formPlane({ pitch: 55 }), R.NAIL, 8, null, { z: Z.SURFACE - 0.004, occ: 255 }); L.brush({ z: Z.SURFACE - 0.004, occ: 255, emis: 0, nx: 0, ny: 0.4 }); L.rect(x0 - 2, y + 5, w + 4, 2, R.NAIL[1]);
  },
};

const base = (stack, o) => stack.apply({ ...common, ...o });
export const PLACES = {
  day: {
    name: '늘낮', sub: '해가 지지 않는 사막', haze: { preset: 'day', color: 0xf6c884 },
    env: (s) => base(s, { sky: { top: lin(0xc96f38), bottom: lin(0xfff0c4) }, ambient: { near: [0.38, 0.27, 0.23], far: [0.5, 0.36, 0.28] }, sun: { dir: [0.62, 0.78], color: [1, 0.82, 0.55], intensity: 1.6, face: 0.4, wrap: 0.6, cast: { floor: 0.34, floorFar: 0.5, dist: 60, casterDist: 26 } }, gi: { sky: [0.2, 0.14, 0.1], skyBelow: 0.2 }, rim: { plane: true, width: 2, color: [1, 0.85, 0.6], gain: 1.2 }, litClamp: 1.02 }),
    ramps: [R.NOON, R.SAND, R.GLASS],
    sky(L) { const h = L.h, x = Math.round(L.w * 0.24); K.sky(L, 'noon', { horizon: h * 0.8, sun: [x, 84, 0, 380], glow: 4, seed: 9, curve: 0.9 }); K.ring(L, L.w * 0.6, 520, L.w, 480, Math.PI * 1.04, Math.PI * 1.96, { width: 11, tones: [R.NOON[1], R.NOON[3], R.NOON[5], R.NOON[8]], segs: 36, gaps: 0.26, seed: 8 }); K.sun(L, x, 84, 44, [0xfff0c4, 0xfff6d8, 0xfffbe8, 0xfffdf4], 1); },
    nail(L) { for (let i = 0; i * 74 < L.w; i++) { const h = 34 + 52 * K.hash1(i, 5); if (K.hash1(i, 6) < 0.3) continue; Wd.melted(L, i * 74 + 20 * K.hash1(i, 7), L.h - 82, 22 + 18 * K.hash1(i, 8), h, { z: 0.9, body: 5, seed: i + 3, s: 0.6, detail: 0.4 }); } Wd.dunes(L, { x0: 0, x1: L.w, y: L.h - 88, amp: 8, wl: 130, seed: 4, z: 0.895, body: 7, detail: 0.4 }); },
    far(L) { for (let i = 0; i * 118 < L.w; i++) { if (K.hash1(i, 15) < 0.35) continue; Wd.melted(L, i * 118 + 40 * K.hash1(i, 17), L.h - 62, 34 + 26 * K.hash1(i, 18), 50 + 84 * K.hash1(i, 16), { z: 0.82, body: 4, seed: i + 33, s: 1, detail: 0.7 }); } Wd.dunes(L, { x0: 0, x1: L.w, y: L.h - 66, amp: 14, wl: 190, seed: 14, z: 0.815, body: 6, detail: 0.6 }); },
    mid(L) { for (let i = 0; i * 260 < L.w; i++) Wd.melted(L, i * 260 + 90 * K.hash1(i, 27), L.h - 34, 56 + 30 * K.hash1(i, 28), 90 + 90 * K.hash1(i, 26), { z: 0.72, body: 4, seed: i + 63, s: 1.4 }); Wd.dunes(L, { x0: 0, x1: L.w, y: L.h - 40, amp: 18, wl: 240, seed: 7, z: 0.715, body: 5 }); },
  },
  dusk: {
    name: '아스트라바', sub: '저녁이 끝나지 않는 도시', haze: { color: 0xe07848, from: 0.16, to: 0.5 },
    env: (s) => base(s, { sky: { top: lin(0x3f1a44), bottom: lin(0xf9b765) }, ambient: { near: [0.24, 0.16, 0.23], far: [0.3, 0.2, 0.26] }, sun: { dir: [0.86, 0.42], color: K.SUN, intensity: 1.6, face: 0.42, wrap: 0.75, cast: { floor: 0.36, floorFar: 0.5, dist: 60, casterDist: 26 } }, gi: { sky: [0.12, 0.08, 0.1], skyBelow: 0.1 }, rim: { plane: true, width: 2, color: [1, 0.7, 0.4], gain: 1.3 }, litClamp: 0.95 }),
    ramps: [R.DUSK, R.CLAY, R.CITY],
    sky(L) { const h = L.h, x = Math.round(L.w * 0.22), y = Math.round(h * 0.6); K.sky(L, 'dusk', { horizon: h * 0.76, sun: [x, y, 0, 320], glow: 4, stars: 16, starsTo: h * 0.42, seed: 5 }); K.ring(L, L.w * 0.6, 440, L.w * 0.9, 412, Math.PI * 1.08, Math.PI * 1.94, { width: 12, tones: [R.DUSK[3], R.DUSK[5], R.DUSK[8], R.DUSK[11]], segs: 34, gaps: 0.26, seed: 8 }); K.sun(L, x, y, 38, [R.DUSK[10], R.DUSK[11], R.DUSK[12], R.DUSK[13], 0xfff3cc]); K.clouds(L, [0, h * 0.32, L.w, 70], [R.DUSK[11], R.DUSK[8], R.DUSK[6], R.DUSK[4]], { cell: [170, 12], cover: 0.36, sun: [0.9, -0.5], seed: 11 }); K.clouds(L, [0, h * 0.56, L.w, 38], [R.DUSK[13], R.DUSK[11], R.DUSK[9], R.DUSK[7]], { cell: [120, 7], cover: 0.4, sun: [0.9, -0.5], seed: 3 }); },
    nail(L, S) { const x = Math.round(L.w * 0.72); if (!S.pro) Wd.spike(L, x, 44, L.h, 42, { z: 0.9, body: 4, light: { receive: 0.4 } }); Wd.town(L, { x0: -10, x1: L.w, y: L.h - 60, seed: 41, s: 0.5, w: [16, 40], h: (q) => 24 + 26 * Math.exp(-(((q - x) / 90) ** 2)) + 12 * Math.sin(q * 0.02), z: 0.895, detail: 0.4, ramp: R.CITY, body: 5, tank: 0.1 }); },
    far(L) { Wd.town(L, { x0: -14, x1: L.w, y: L.h - 26, seed: 22, s: 0.75, w: [24, 58], h: (q) => 60 + 22 * Math.sin(q * 0.011) + 12 * Math.sin(q * 0.043), z: 0.82, detail: 0.7, ramp: R.CITY, body: 4 }); },
    mid(L) { Wd.town(L, { x0: -20, x1: L.w, y: L.h + 6, seed: 63, s: 1.1, w: [38, 74], h: (q) => 56 + 34 * Math.sin(q * 0.008 + 1) + 14 * Math.sin(q * 0.031), z: 0.72, ramp: R.CLAY, body: 5 }); },
  },
  night: {
    name: '늘밤', sub: '소리도 얼어붙은 땅', haze: { color: 0x2c4068, from: 0.12, to: 0.5 },
    env: (s) => base(s, { sky: { top: lin(0x05060f), bottom: lin(0x3b4c74) }, ambient: { near: [0.17, 0.2, 0.34], far: [0.18, 0.22, 0.36] }, sun: { dir: [0.95, 0.3], color: [1, 0.62, 0.44], intensity: 0.8, face: 0.34, wrap: 0.5, cast: { floor: 0.36, floorFar: 0.5, dist: 60, casterDist: 26 } }, gi: { sky: [0.05, 0.07, 0.13], skyBelow: 0.1 }, rim: { plane: true, width: 2, color: [1, 0.66, 0.5], gain: 1.2 }, litClamp: 0.95 }),
    ramps: [R.NIGHT, R.ICE],
    star: (L) => [Math.round(L.w * 0.8), 34],
    sky(L) { const h = L.h, s = [Math.round(L.w * 0.7), 30]; K.sky(L, 'night', { horizon: h * 0.76, stars: 60, starsTo: h * 0.68, seed: 12, curve: 1.3 }); L.brush({ z: 1, occ: 0, emis: 0, mat: { unlit: true } }); for (let i = 0; i < 300; i++) { const a = K.hash1(i, 5) * 6.28, d = 30 + 420 * K.hash1(i, 6), n = Math.round(d * (0.1 + 0.25 * K.hash1(i, 7))); if (K.hash1(i, 8) < 0.5) continue; for (let k = 0; k < n; k++) { const q = a + k / d, x = Math.round(s[0] + Math.cos(q) * d), y = Math.round(s[1] + Math.sin(q) * d); if (y < h * 0.68 && y >= 0 && x >= 0 && x < L.w) L.put(x, y, k > n * 0.8 ? 0xb8b4cc : k > n * 0.4 ? 0x5c6488 : 0x323e64); } } K.ring(L, L.w * 0.5, 440, L.w * 0.86, 412, Math.PI * 1.06, Math.PI * 1.95, { width: 10, tones: [R.NIGHT[3], R.NIGHT[5], R.NIGHT[8], 0xd89a86], segs: 34, gaps: 0.3, seed: 8 }); },
    nail(L) { Wd.spike(L, Math.round(L.w * 0.8), 52, L.h, 56, { z: 0.9, body: 4 }); Wd.crags(L, { x0: -20, x1: L.w, y: L.h - 62, w: [40, 90], h: 30, seed: 5, z: 0.89, body: 4, detail: 0.4, foot: 70 }); },
    far(L) { for (let i = 0; i * 420 < L.w; i++) { Wd.frozenWave(L, i * 420 + 40 + 60 * K.hash1(i, 3), L.h - 36, 200 + 50 * K.hash1(i, 4), 110 + 40 * K.hash1(i, 5), { z: 0.82, seed: i + 4, body: 5 }); Wd.town(L, { x0: i * 420 + 290, x1: i * 420 + 420, y: L.h - 38, seed: 25 + i, s: 0.75, w: [24, 50], h: (x) => 52 + 30 * Math.sin(x * 0.03), z: 0.825, detail: 0.7, ramp: R.ICE, body: 4, lit: 2, tank: 0.2 }); } Wd.crags(L, { x0: -20, x1: L.w, y: L.h - 34, w: [40, 80], h: 22, seed: 15, z: 0.81, body: 5, detail: 0.6, foot: 50 }); },
    mid(L) { for (let i = 0; i * 760 < L.w; i++) Wd.frozenWave(L, i * 760 + 300, L.h - 2, 190, 128, { z: 0.725, seed: 9 + i, body: 5, dir: i & 1 ? 1 : -1 }); Wd.crags(L, { x0: -30, x1: L.w, y: L.h, w: [50, 110], h: 56, seed: 33, z: 0.72, body: 5 }); },
  },
  dawn: {
    name: '', sub: '', haze: { preset: 'day', color: 0xbfe2f2 },
    env: (s) => base(s, { sky: { top: lin(0x3f86c8), bottom: lin(0xfff6dc) }, ambient: { near: [0.44, 0.46, 0.54], far: [0.5, 0.52, 0.56] }, sun: { dir: [0.7, 0.7], color: [1, 0.9, 0.72], intensity: 1.4, face: 0.4, wrap: 0.6, cast: { floor: 0.5, floorFar: 0.6, dist: 40, casterDist: 26 } }, gi: { sky: [0.16, 0.2, 0.26], skyBelow: 0.2 }, rim: { plane: true, width: 2, color: [1, 0.95, 0.8], gain: 1 }, litClamp: 1.04 }),
    ramps: [R.MORN, R.GRASS, R.CLAY],
    sky(L) { const h = L.h; K.sky(L, 'dawn', { horizon: h * 0.8, sun: [L.w * 0.2, h * 0.72, 0, 300], glow: 3, seed: 5 }); K.sun(L, Math.round(L.w * 0.2), Math.round(h * 0.68), 30, [0xffe9b0, 0xfff2cc, 0xfffae8, 0xffffff], 1); K.clouds(L, [0, h * 0.14, L.w, h * 0.5], [0xfffaf0, 0xe6f4f8, 0xc0def0, 0x9accea], { cell: [150, 28], cover: 0.4, sun: [0.8, -0.6], seed: 14 }); },
    nail(L) { put(L, K.shapeFn(0, L.h - 130, L.w, 130, (x, y) => (y > L.h - 92 - 18 * Math.sin(x * 0.012 + 1) - 9 * Math.sin(x * 0.031) ? 1 : 0)), K.formPlane({ pitch: 38 }), R.GRASS, 6, K.patternOf('clumps', { cell: [14, 5], seed: 3 }), { z: 0.9, detail: 0.5 }); },
    far(L) { Wd.town(L, { x0: L.w * 0.55, x1: L.w * 0.8, y: L.h - 54, seed: 45, s: 0.6, w: [18, 40], h: () => 34, z: 0.825, detail: 0.6, ramp: R.CREAM, body: 5, lit: 2, tank: 0.1 }); put(L, K.shapeFn(0, L.h - 100, L.w, 100, (x, y) => (y > L.h - 62 - 12 * Math.sin(x * 0.014) - 6 * Math.sin(x * 0.04 + 2) ? 1 : 0)), K.formPlane({ pitch: 40 }), R.GRASS, 5, K.patternOf('clumps', { cell: [16, 6], seed: 6 }), { z: 0.82, detail: 0.7 }); },
    mid(L) { put(L, K.shapeFn(0, L.h - 70, L.w, 70, (x, y) => (y > L.h - 38 - 10 * Math.sin(x * 0.011 + 3) ? 1 : 0)), K.formPlane({ pitch: 42 }), R.GRASS, 4, K.patternOf('clumps', { cell: [18, 7], seed: 9 }), { z: 0.72 }); for (let x = 20; x < L.w; x += 34) { L.brush({ z: 0.715, occ: 0, emis: 0, nx: -0.6, ny: 0 }); L.rect(x, L.h - 62, 3, 24, R.CREAM[4]); L.brush({ nx: 0, ny: -0.6 }); L.rect(x, L.h - 56, 34, 2, R.CREAM[5]); L.rect(x, L.h - 47, 34, 2, R.CREAM[4]); } },
  },
};
export const COMMON = [R.IRON, R.NAIL, R.RUST, R.CREAM, R.BLACK, R.DAWN, K.EMBER, R.HAIR, K.LIME];

/** 톱니 하나의 모양 */
const cog = (cx, cy, r, n, a = 0) => K.shapeFn(Math.round(cx - r - 8), Math.round(cy - r - 8), Math.round(r * 2 + 16), Math.round(r * 2 + 16), (x, y) => { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy), q = (((Math.atan2(dy, dx) + a) / 6.2832 * n) % 1 + 1) % 1, R1 = q < 0.5 ? r * 1.09 + 2 : r; if (d > R1 || d < r * 0.13) return 0; if (d > r * 0.76) return 1; if (d < r * 0.3) return 1; const s = (((Math.atan2(dy, dx) + a) / 6.2832 * 5) % 1 + 1) % 1; return Math.abs(s - 0.5) * d * 1.2566 < r * 0.075 ? 1 : 0; });
const wheel = (L, cx, cy, r, n, ramp, body, o) => put(L, cog(cx, cy, r, n, o.a || 0), K.formBevel(cog(cx, cy, r, n, o.a || 0), { width: Math.max(2, r * 0.06) }), ramp, body, (F) => { const d = Math.hypot(F.x - cx, F.y - cy); return Math.abs(d - r * 0.88) < 1 ? -1 : d < r * 0.3 && d > r * 0.24 ? 1 : 0; }, o);
Object.assign(PLACES, {
  glass: {
    name: '유리골', sub: '한낮에 녹아 흐른 골짜기', haze: { color: 0xf2a878, from: 0.14, to: 0.5 },
    env: (s) => base(s, { sky: { top: lin(0x8a4a6a), bottom: lin(0xffdfa8) }, ambient: { near: [0.34, 0.23, 0.29], far: [0.42, 0.28, 0.3] }, sun: { dir: [0.8, 0.6], color: [1, 0.72, 0.5], intensity: 1.6, face: 0.42, wrap: 0.7, cast: { floor: 0.38, floorFar: 0.5, dist: 60, casterDist: 26 } }, gi: { sky: [0.16, 0.1, 0.12], skyBelow: 0.16 }, rim: { plane: true, width: 2, color: [1, 0.82, 0.62], gain: 1.4 }, litClamp: 1 }),
    ramps: [R.DUSK, R.VIOLET, R.GLASS, R.NOON],
    sky(L) { const h = L.h, x = Math.round(L.w * 0.3), y = Math.round(h * 0.42); K.sky(L, 'glow', { horizon: h * 0.82, sun: [x, y, 0, 360], glow: 4, seed: 15, curve: 1 }); K.ring(L, L.w * 0.58, 470, L.w * 0.95, 436, Math.PI * 1.06, Math.PI * 1.95, { width: 11, tones: [R.GLOW[2], R.GLOW[4], R.GLOW[7], R.GLOW[9]], segs: 34, gaps: 0.26, seed: 8 }); K.sun(L, x, y, 42, [0xffe6b4, 0xffefc8, 0xfff6dc, 0xfffcf0], 1); },
    nail(L) { for (let i = 0; i * 96 < L.w; i++) { if (K.hash1(i, 6) < 0.2) continue; Wd.melted(L, i * 96 + 20 * K.hash1(i, 7), L.h - 70, 40 + 26 * K.hash1(i, 8), 60 + 80 * K.hash1(i, 5), { z: 0.9, body: 5, seed: i + 43, s: 0.7, detail: 0.4, ramp: R.VIOLET }); } Wd.crags(L, { x0: -20, x1: L.w, y: L.h - 60, w: [50, 110], h: 50, seed: 5, z: 0.89, body: 5, detail: 0.4, foot: 70, ramp: R.VIOLET }); },
    far(L) { Wd.crags(L, { x0: -20, x1: L.w, y: L.h - 36, w: [60, 120], h: 96, seed: 25, z: 0.82, body: 4, detail: 0.7, foot: 50, ramp: R.VIOLET }); for (let i = 0; i * 190 < L.w; i++) Wd.melted(L, i * 190 + 60 * K.hash1(i, 17), L.h - 34, 46 + 26 * K.hash1(i, 18), 100 + 90 * K.hash1(i, 16), { z: 0.81, body: 5, seed: i + 73, s: 1.1, detail: 0.7 }); },
    mid(L) { for (let i = 0; i * 230 < L.w; i++) { Wd.melted(L, i * 230 + 80 * K.hash1(i, 27), L.h, 66 + 40 * K.hash1(i, 28), 70 + 90 * K.hash1(i, 26), { z: 0.73, body: 4, seed: i + 163, s: 1.4, ramp: R.VIOLET }); } Wd.crags(L, { x0: -30, x1: L.w, y: L.h, w: [60, 130], h: 44, seed: 37, z: 0.72, body: 4, ramp: R.VIOLET }); },
  },
  gear: {
    name: '톱니 아래', sub: '도시를 돌리던 커다란 기계', haze: { color: 0x7a3238, from: 0.12, to: 0.46 },
    env: (s) => base(s, { sky: { top: lin(0x1a0c18), bottom: lin(0xa8482e) }, ambient: { near: [0.25, 0.17, 0.2], far: [0.3, 0.19, 0.2] }, sun: { dir: [0.5, 0.86], color: [1, 0.55, 0.28], intensity: 1.1, face: 0.36, wrap: 0.7, cast: { floor: 0.36, floorFar: 0.5, dist: 60, casterDist: 26 } }, gi: { sky: [0.1, 0.05, 0.05], skyBelow: 0.2 }, rim: { plane: true, width: 2, color: [1, 0.56, 0.26], gain: 1.3 }, litClamp: 0.95 }),
    ramps: [R.RUST, R.CLAY, R.DUSK],
    sky(L) { const { w, h } = L; L.brush({ z: 1, occ: 0, emis: 0, nx: 0, ny: 0, mat: { unlit: true } }); K.skyGradient(L, 0, 0, w, h, R.FURN, { seam: 5, warp: 7, curve: 1.5, seed: 4 }); for (let i = 0; i < 7; i++) { const x = Math.round(w * (0.06 + 0.15 * i)), q = 10 + Math.round(12 * K.hash1(i, 3)); for (let y = 0; y < h * 0.8; y++) { const t = y / h, c = R.FURN[Math.min(R.FURN.length - 1, 3 + Math.floor(t * 6))]; if ((y + i) % 2) L.rect(x + Math.round(y * 0.3), y, q, 1, c); } } },
    nail(L) { for (let i = 0; i * 170 < L.w + 100; i++) wheel(L, i * 170 + 40, L.h * (0.25 + 0.5 * K.hash1(i, 3)), 60 + 50 * K.hash1(i, 4), 22, R.CLAY, 5, { z: 0.9 - (i & 1) * 0.004, detail: 0.4, a: K.hash1(i, 5) }); },
    far(L) { for (let i = 0; i * 230 < L.w + 100; i++) wheel(L, i * 230 + 90, L.h * (0.2 + 0.66 * K.hash1(i, 13)), 44 + 54 * K.hash1(i, 14), 18, R.RUST, 3, { z: 0.82 - (i & 1) * 0.004, detail: 0.7, a: K.hash1(i, 15) }); for (let i = 0; i * 140 < L.w; i++) { const x = i * 140 + 50 * K.hash1(i, 6), w = 10 + 8 * K.hash1(i, 7); put(L, K.shapeRect(x, 0, w, L.h), cylr(x, 0, w, L.h), R.CLAY, 4, (F) => ((F.y + i * 31) % 70 < 5 ? 1 : (F.y + i * 31) % 70 < 7 ? -2 : 0), { z: 0.83, detail: 0.7 }); } },
    mid(L) { for (let i = 0; i * 560 < L.w + 200; i++) wheel(L, i * 560 + 190, L.h - 30 - 60 * K.hash1(i, 23), 90 + 34 * K.hash1(i, 24), 26, R.RUST, 2, { z: 0.725, a: K.hash1(i, 25) }); for (let i = 0; i * 330 < L.w; i++) { const y = 26 + Math.round(40 * K.hash1(i, 33)), x = i * 330 + 40; put(L, K.shapeRect(x, y, 250, 12), K.formSweep ? K.formPlane({ pitch: 20 }) : null, R.CLAY, 3, (F) => ((F.x - x) % 50 < 5 ? 1 : (F.x - x) % 50 < 7 ? -2 : F.y - y < 3 ? 1 : 0), { z: 0.73 }); Wd.cable(L, x + 40, y + 12, x + 200, y + 12, 34, R.IRON[1], 0.728); } },
  },
  nail: {
    name: '축못', sub: '행성을 멈춘 못의 안쪽', haze: { color: 0x45285a, from: 0.14, to: 0.5 },
    env: (s) => base(s, { sky: { top: lin(0x05060f), bottom: lin(0x4a2a58) }, ambient: { near: [0.23, 0.2, 0.33], far: [0.25, 0.21, 0.34] }, sun: { dir: [0.4, 0.9], color: [0.8, 0.72, 1], intensity: 1, face: 0.38, wrap: 0.6, cast: { floor: 0.36, floorFar: 0.5, dist: 60, casterDist: 26 } }, gi: { sky: [0.06, 0.06, 0.13], skyBelow: 0.1 }, rim: { plane: true, width: 2, color: [0.8, 0.72, 1], gain: 1.2 }, litClamp: 0.95 }),
    ramps: [R.NAIL, R.NIGHT, R.SPACE],
    sky(L) { const { w, h } = L; K.sky(L, 'space', { horizon: h * 0.98, stars: 60, starsTo: h * 0.95, seed: 32, curve: 1.2 }); L.brush({ z: 1, occ: 0, emis: 0, mat: { unlit: true } }); for (let i = 0; i < 160; i++) { const a = K.hash1(i, 5) * 6.28, d = 20 + 300 * K.hash1(i, 6), n = Math.round(d * 0.24); for (let k = 0; k < n; k++) { const q = a + k / d, x = Math.round(w * 0.5 + Math.cos(q) * d), y = Math.round(h * 0.2 + Math.sin(q) * d); if (y >= 0 && y < h && x >= 0 && x < w) L.put(x, y, k > n * 0.8 ? 0xb8b4cc : 0x4c4468); } } },
    nail(L) { for (let i = 0; i * 96 < L.w; i++) { if (i % 3 === 1) continue; const x = i * 96; put(L, K.shapeRect(x, 0, 96, L.h), cylr(x, 0, 96, L.h), R.NAIL, 4, (F) => ((F.y + (i % 3) * 20) % 90 < 3 ? -2 : (F.y + (i % 3) * 20) % 90 < 5 ? 1 : 0), { z: 0.9, detail: 0.4 }); } },
    far(L) { for (let i = 0; i * 150 < L.w; i++) { const x = i * 150 + 30 * K.hash1(i, 3), w = 26 + 16 * K.hash1(i, 4); put(L, K.shapeRect(x, 0, w, L.h), cylr(x, 0, w, L.h), R.NAIL, 4, (F) => { const v = (F.y + i * 37) % 120; return v < 10 ? 1 : v < 13 ? -2 : K.hash2(Math.floor(F.x / 4), Math.floor(F.y / 40), i) < 0.2 ? -1 : 0; }, { z: 0.82, detail: 0.7 }); } for (let y = 60; y < L.h; y += 170) put(L, K.shapeRect(0, y, L.w, 14), K.formPlane({ pitch: 24 }), R.NAIL, 5, (F) => (F.x % 38 < 2 ? -2 : F.y - y < 3 ? 1 : 0), { z: 0.815, detail: 0.7 }); },
    mid(L) { for (let i = 0; i * 420 < L.w; i++) { const x = i * 420 + 120 + 60 * K.hash1(i, 9), w = 54; put(L, K.shapeEdge(K.shapeRect(x, 0, w, L.h), { kind: 'chip', amp: 2, cell: 20, seed: i }), cylr(x, 0, w, L.h), R.NAIL, 3, (F) => { const v = (F.y + i * 53) % 150; return v < 14 ? 1 : v < 18 ? -2 : v > 120 && (F.x - x) % 12 < 4 ? -1 : 0; }, { z: 0.725 }); L.brush({ z: 0.724, occ: 0, emis: 0, nx: -0.8, ny: 0 }); L.rect(x + 2, 0, 2, L.h, R.NAIL[6]); for (let y = 40 + i * 30; y < L.h; y += 150) { L.brush({ emis: 90, nx: 0, ny: 0 }); L.rect(x + 22, y, 10, 26, 0xc8b0f0); L.brush({ emis: 0 }); L.rect(x + 20, y - 3, 14, 3, R.NAIL[1]); L.rect(x + 26, y, 2, 26, R.NAIL[2]); } Wd.cable(L, x + 54, 30 + (i % 3) * 40, x + 420, 60 + (i % 2) * 60, 60, R.NAIL[2], 0.73); } },
  },
});
function cylr(x, y, w, h) { return K.formRound({ of: 'cylinder', box: [x, y, w, h], light: [-1, -0.35], tilt: [0.9, -0.3] }); }

/** 한 단계를 구워서 돌려준다. S: { place, W, H, solids: [[x0, x1, 윗면, 종류, 아랫면]] } */
export function bakePlace(S, view) {
  WH = S.H; const id = S.place, D = PLACES[id], stack = K.layerStack({ planes: PLANES, near: 0, sky: true, haze: D.haze });
  const stages = ['sky', 'nail', 'far', 'mid'].map((n) => ({ name: n, paint(c) { const L = c.layers[n]; D[n](L, S); if (n === 'mid') K.bakeOcclusion(L); } }));
  stages.push({ name: 'surface', paint(c) { const L = c.layers.surface; S.solids.forEach((s, i) => ground[id](L, s, i)); K.bakeOcclusion(L); } });
  return { D, S, stack, env: D.env(stack), layers: K.bakeScene({ layers: stack.layers, stages, view, size: [S.W, S.H], seed: 7 }) };
}
