// 무전실: 12년을 기다린 방. 같은 방이 여섯 번 이어지고, 창밖의 해는 한 번도 움직이지 않는다
import * as K from './kit.js';
import * as Wd from './world.js';
import { heaps } from './smoke.js';
const { R, put, lin } = K, h1 = K.hash1, h2 = K.hash2, rnd = Math.round;
export const X0 = 40, BAY = 430, N = 6, DOOR = X0 + BAY * N - 36, WIDE = X0 + BAY * N + 150;
/** 창문 [왼쪽, 위, 폭, 높이], 문 [왼쪽, 위, 폭, 높이] */
export const pane = (i) => [X0 + i * BAY + 58, 56, 132, 100], door = [DOOR, 206, 46, 84];
const hole = (x, y) => { const i = Math.floor((x - X0) / BAY); if (i >= 0 && i < N) { const [a, b, w, h] = pane(i); if (x >= a && x < a + w && y >= b && y < b + h) return 1; } const [a, b, w, h] = door; return x >= a && x < a + w && y >= b && y < b + h ? 2 : 0; };
export const make = ({ day, base }) => ({
  room: {
    name: '무전실', sub: '', haze: { preset: 'day', color: 0xf6c884 },
    env: (s) => base(s, { sky: { top: lin(0xc96f38), bottom: lin(0xfff0c4) }, ambient: { near: [.3, .23, .25], far: [.52, .38, .3] }, sun: { dir: [.55, .83], color: [1, .8, .54], intensity: .62, face: .4, wrap: .8, cast: { floor: .5, floorFar: .6, dist: 30, casterDist: 20 } }, gi: { sky: [.08, .06, .06], skyBelow: .1 }, rim: { plane: true, width: 1, color: [1, .82, .58], gain: .8 }, litClamp: 1 }),
    ramps: [R.NOON, R.CLAY, R.SAND, R.GLASS, R.GRASS, R.FURN],
    /* 해는 여섯 창 어디서 봐도 창 안에 걸려 있다 */
    sky(L) { const h = L.h, x = rnd(L.w * .26) + 24, y = 96; K.sky(L, 'noon', { horizon: h * .8, sun: [x, y, 0, 380], glow: 4, seed: 9, curve: .8 }); K.ring(L, L.w * .62, 520, L.w, 480, Math.PI * 1.04, Math.PI * 1.96, { width: 11, tones: [R.NOON[1], R.NOON[3], R.NOON[5], R.NOON[8]], segs: 36, gaps: .26, seed: 8 }); K.sun(L, x, y, 44, [0xfff0c4, 0xfff6d8, 0xfffbe8, 0xfffdf4], 1); heaps(L, h * .8, 74, [0xfffbe8, R.NOON[9], R.NOON[8], R.NOON[7], R.NOON[6]], [R.NOON[8], R.NOON[7], R.NOON[7]], 31, { few: .3, gap: 2.8 }); },
    nail(L) { Wd.dunes(L, { x0: 0, x1: L.w, y: 196, amp: 7, wl: 150, seed: 4, z: .895, body: 8, detail: .4 }); for (let i = 0; i * 150 < L.w; i++) Wd.melted(L, i * 150 + 66 * h1(i, 7), 200, 26 + 12 * h1(i, 8), 78 + 40 * h1(i, 5), { z: .9, body: 6, seed: i + 3, s: .6, detail: .4 }); },
    far(L) { Wd.dunes(L, { x0: 0, x1: L.w, y: 236, amp: 12, wl: 190, seed: 14, z: .815, body: 7, detail: .6 }); },
    mid(L) { Wd.dunes(L, { x0: 0, x1: L.w, y: 268, amp: 12, wl: 240, seed: 7, z: .715, body: 6 }); },
  },
});
/** 벽, 창틀, 허리 아래의 널, 바닥, 천장 들보 */
export function ground(L, [x0, x1, y], i, WH) {
  const w = x1 - x0, C = R.CLAY, S = K.shapeFn(x0, 0, w, y, (a, b) => (hole(a, b) ? 0 : 1));
  /* 회벽: 군데군데 벗겨져 안쪽 벽돌이 보인다 */
  put(L, S, K.formRelief({ shape: S, round: 0, bumps: [[.04, 1.4], [.13, .7]], seed: 6 }), C, 4, (F) => { const p = K.valueNoise ? K.valueNoise(F.x * .021, F.y * .034, 5) : 1; return p < .2 && F.y > 30 ? (F.y % 9 < 1 || (F.x + (Math.floor(F.y / 9) & 1) * 9) % 18 < 1 ? -2 : -1) : p < .225 && F.y > 30 ? 1 : h2(F.x >> 2, F.y >> 1, 4) < .03 ? -1 : 0; }, { z: .56, occ: 0 });
  /* 허리 아래: 세로로 댄 널 */
  const W = K.shapeFn(x0, y - 36, w, 36, (a, b) => (hole(a, b) ? 0 : 1)); put(L, W, K.formRidged(K.formFlat({ origin: [x0, y] }), { period: 16, along: 'u' }), C, 3, (F) => { const u = (F.x - x0) % 16; return u < 1 ? -2 : u === 1 ? 1 : h2((F.x - x0) >> 4, F.y >> 3, 2) < .14 ? -1 : 0; }, { z: .548, occ: 0 });
  L.brush({ z: .54, occ: 0, emis: 0, nx: 0, ny: -.7 }); for (let a = x0; a < x1; a++) if (!hole(a, y - 38)) { L.rect(a, y - 39, 1, 1, C[7]); L.rect(a, y - 38, 1, 2, C[5]); L.rect(a, y - 36, 1, 1, C[1]); L.rect(a, y - 5, 1, 5, C[2]); L.rect(a, y - 5, 1, 1, C[4]); }
  /* 천장 */
  put(L, K.shapeRect(x0, 0, w, 20), K.formPlane({ pitch: -40 }), C, 2, (F) => (F.y % 7 < 1 ? -1 : 0), { z: .53, occ: 255 }); L.brush({ z: .528, occ: 255, emis: 0, nx: 0, ny: .6 }); L.rect(x0, 19, w, 3, C[1]); for (let a = x0 + 30; a < x1; a += 72) { put(L, K.shapeRect(a, 0, 13, 28), K.formBevel(K.shapeRect(a, 0, 13, 28), { width: 2 }), C, 3, (F) => ((F.y + F.x * 3) % 11 < 1 ? -1 : 0), { z: .52, occ: 255 }); }
  /* 창틀과 문틀 */
  const frame = (a, b, fw, fh, bars, sill) => { const T = 5, put2 = (X, Y, A, B, n = 6) => put(L, K.shapeRect(X, Y, A, B), K.formBevel(K.shapeRect(X, Y, A, B), { width: 1 }), C, n, (F) => ((A > B ? F.x + F.y * 7 : F.y + F.x * 7) % 23 < 2 ? -1 : 0), { z: .5, occ: 255 }); put2(a - T, b - T, fw + T * 2, T, 7); put2(a - T, b, T, fh); put2(a + fw, b, T, fh, 5); if (bars) { put2(a + (fw >> 1) - 2, b, 4, fh, 5); put2(a, b + rnd(fh * .42), fw, 3, 5); } if (sill) { put2(a - 9, b + fh, fw + 18, 7, 8); L.brush({ z: .49, occ: 255, emis: 0, nx: 0, ny: .7 }); L.rect(a - 8, b + fh + 7, fw + 16, 2, C[1]); } };
  for (let q = 0; q < N; q++) frame(...pane(q), 1, 1); frame(...door, 0, 0);
  /* 마루 */
  const F0 = K.shapeRect(x0, y, w, WH - y); put(L, F0, K.formPlane({ pitch: 56 }), C, 5, (F) => { const v = F.y - y, r = v < 6 ? 0 : v < 15 ? 1 : v < 28 ? 2 : v < 46 ? 3 : 4, u = F.x + r * 53; return v === 6 || v === 15 || v === 28 || v === 46 || u % 128 < 1 ? -2 : h2(Math.floor(u / 128), r, 3) < .4 ? -1 : (u * 3 + v * 11) % 47 < 2 ? -1 : 0; }, { z: .42, occ: 255 });
  L.brush({ z: .418, occ: 255, emis: 0, nx: 0, ny: -.8 }); L.rect(x0, y, w, 1, C[8]); L.rect(x0, y + 1, w, 1, C[6]);
}
