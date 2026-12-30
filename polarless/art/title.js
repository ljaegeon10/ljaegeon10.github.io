// 처음 화면: 지다 만 해를 가로막고 선 거대한 못, 그 앞 지붕 끝의 한 사람. 그리고 제목 글자
import * as K from './kit.js';
import * as Wd from './world.js';
const { R, Z, put, lin, hash1 } = K;

/** 못이 선 자리(화면 너비에 대한 비율)와 그 머리의 높이 */
export const SPOT = (W, H, por) => ({ x: Math.round(W * (por ? 0.7 : 0.78)), y: Math.round(H * (por ? 0.42 : 0.2)) });
/** 화면 한 장 크기의 장면. 카메라는 움직이지 않는다 */
export const TITLE = (W, H, por) => { const g = H - (por ? 44 : 40), e = Math.round(W * (por ? 0.52 : 0.6)); return { place: 'dusk', ttl: 1, por, W, H, base: g, start: e - 26, foes: [], objs: [], solids: [[-60, e, g, 0]] }; };
/** 해를 등진 저녁: 모두 어둡고, 오른쪽 가장자리만 탄다 */
export const TTL = {
  haze: { color: 0x7a2f55, from: 0.1, to: 0.42 },
  env: { sky: { top: lin(0x1b1030), bottom: lin(0xdd6d4a) }, ambient: { near: [0.2, 0.14, 0.24], far: [0.26, 0.17, 0.27] }, sun: { dir: [-0.9, 0.34], color: K.SUN, intensity: 1.25, face: 0.3, wrap: 0.5, cast: { floor: 0.4, floorFar: 0.5, dist: 60, casterDist: 26 } }, gi: { sky: [0.08, 0.05, 0.1], skyBelow: 0.06 }, rim: { plane: true, width: 2, color: [1, 0.62, 0.34], gain: 1.5 }, litClamp: 0.9 },
  sky(L, S) {
    const { w, h } = L, q = SPOT(w, h, S.por), y = Math.round(h * 0.76), D = R.DUSK;
    K.sky(L, 'dusk', { horizon: h * 0.9, sun: [q.x, y, 0, Math.round(h * 1.05)], glow: 5, curve: 1.5, seed: 8 });
    L.brush({ z: 1, occ: 0, emis: 0, mat: { unlit: true } });
    for (let i = 0; i < 90; i++) { const x = Math.round(hash1(i, 41) * w), v = Math.round(hash1(i, 42) ** 1.5 * h * 0.6); if (Math.hypot(x - q.x, (v - y) * 1.3) < h * 0.72) continue; L.rect(x, v, i % 9 ? 1 : 2, i % 9 ? 1 : 2, i % 9 ? (i % 3 ? 0xc195a0 : 0xfff3e2) : 0xfff3e2); }
    K.sun(L, q.x, y, Math.round(h * 0.17), [D[11], D[12], D[13], 0xfff3cc], 1);
    K.clouds(L, [0, h * 0.5, w, h * 0.14], [D[11], D[8], D[6], D[4]], { cell: [150, 9], cover: 0.34, sun: [-0.9, 0.5], seed: 14 });
    K.clouds(L, [0, h * 0.66, w, h * 0.12], [D[12], D[10], D[8], D[6]], { cell: [110, 6], cover: 0.4, sun: [0.9, 0.5], seed: 5 });
  },
  nail(L, S) { const { w, h } = L, q = SPOT(w, h, S.por); const wd = Math.round(h * 0.12), hw = Math.round(wd * 2.9); Wd.spike(L, q.x, q.y, h, wd, { z: 0.9, body: 2, light: { receive: 0.55 } });
    /* 해가 스치는 오른쪽 모서리 */ L.brush({ z: 0.89, occ: 0, emis: 0, nx: 0, ny: 0, mat: { unlit: true } }); for (let y = q.y + 2; y < h; y++) { const hh = Math.max(4, Math.round(wd * 0.42)), t = (y - q.y - hh) / (h - q.y - hh), low = y > h * 0.52, x = y < q.y + hh ? q.x + hw * 0.5 - 4 : q.x + wd * (0.5 - 0.16 * t) - (low ? 3 : 2); if (y >= q.y + hh && t < 0.09) continue; if (hash1(Math.floor(y / 5), 3) < 0.07) continue; L.rect(Math.round(x), y, low ? 3 : 2, 1, low ? 0xf4a159 : 0xca564d); }
    L.brush({ z: 0.894, occ: 0, emis: 0, nx: 0, ny: 0 }); L.rect(0, h - 32, w, 40, R.CITY[1]); Wd.town(L, { x0: -10, x1: w, y: h - 30, seed: 47, s: 0.5, w: [16, 38], h: (x) => 22 + 20 * Math.exp(-(((x - q.x) / 60) ** 2)) + 7 * Math.sin(x * 0.03), z: 0.895, detail: 0.4, ramp: R.CITY, body: 3, tank: 0.1, lit: 0 }); },
  far(L, S) { const { w, h } = L, q = SPOT(w, h, S.por); Wd.town(L, { x0: -14, x1: w, y: h + 4, seed: 27, s: 0.72, w: [24, 54], h: (x) => 38 + 34 * Math.min(1, Math.abs(x - q.x) / (w * 0.4)) + 9 * Math.sin(x * 0.045), z: 0.82, detail: 0.7, ramp: R.CITY, body: 2, lit: 0.5 }); },
  mid() {},
  ground(L, [x0, x1, y], i, WH) { const lamps = []; Wd.house(L, x0, WH + 6, x1 - x0, WH + 2 - y, { z: Z.SURFACE, ramp: R.CLAY, body: 3, seed: 77, s: 1.35, occ: 255, tank: 0, lit: 2, lamps }); put(L, K.shapeEdge(K.shapeRect(x0 - 3, y, x1 - x0 + 6, 5), { kind: 'chip', sides: 'top', amp: 1, cell: 16, seed: i }), K.formPlane({ pitch: 58 }), R.CLAY, 6, null, { z: Z.SURFACE - 0.004, occ: 255 }); },
};

/* ---------- 제목 글자: 게임과 같은 크기의 점으로 그린다 */
const SK = 3; // 가로획 끝이 기운 정도
const bar = (x0, x1, y0, y1) => [[x0 + SK, y0], [x1, y0], [x1 - SK, y1], [x0, y1]], box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const RIEUL = (x) => [bar(x, x + 34, 5, 14), box(x + 24, 12, x + 33, 31), bar(x, x + 34, 27, 35), box(x + 1, 33, x + 10, 52), bar(x, x + 36, 49, 58)];
const POL = [bar(1, 53, 0, 7), box(12, 6, 20, 15), box(33, 6, 41, 15), bar(0, 54, 14, 20), box(22, 22, 31, 29), bar(-3, 57, 28, 34), bar(4, 50, 38, 44), box(40, 43, 48, 48), bar(4, 50, 47, 53), box(5, 52, 13, 57), bar(4, 51, 56, 63)];
const LA = [...RIEUL(62), box(102, 0, 112, 63), bar(110, 122, 26, 34)], RI = RIEUL(127);
const SEU = [[[204, 1], [214, 1], [210, 18], [195, 41], [184, 41], [199, 19]], [[210, 15], [226, 41], [237, 41], [215, 9]], bar(180, 242, 49, 58)];
/** 못이 꽂힐 자리의 가운데(글자 상자 안에서) */
export const LOGO = { w: 246, h: 118, x: 2, y: 24, nail: 173 };
const inside = (P, x, y) => { let c = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, ay] = P[i], [bx, by] = P[j]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) c ^= 1; } return c; };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/** @returns {{ word: HTMLCanvasElement, nail: HTMLCanvasElement, bar: HTMLCanvasElement }} 못이 빠진 글자, 못, 못 자리에 들어갈 보통 획 */
export function logo(dawn) {
  const { w, h, x: ox, y: oy, nail } = LOGO, hex = (c) => [c >> 16, (c >> 8) & 255, c & 255];
  const tone = dawn ? [[0, 0xffffff], [38, 0xfff3e2], [52, 0xffe3a4]] : [[0, 0xfff3e2], [30, 0xffe3a4], [46, 0xfdcf88], [56, 0xf4a159]], sh = dawn ? 0x1f5f95 : 0x1b1030, rim = dawn ? 0xffffff : 0xffffff;
  const paint = (polys) => {
    const c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), on = new Uint8Array(w * h), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : on[y * w + x]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (const P of polys) if (inside(P, x + 0.5 - ox, y + 0.5 - oy)) { on[y * w + x] = 1; break; }
    for (let i = 0; i < 16; i++) { const P = polys[Math.floor(hash1(i, 5) * polys.length)], k = Math.floor(hash1(i, 6) * P.length), t = hash1(i, 7), A = P[k], B = P[(k + 1) % P.length], cx = Math.round(ox + A[0] + (B[0] - A[0]) * t), cy = Math.round(oy + A[1] + (B[1] - A[1]) * t); for (let y = 0; y < 2; y++) for (let x = 0; x < 2 + (i & 1); x++) if (at(cx + x - 1, cy + y - 1)) on[(cy + y - 1) * w + cx + x - 1] = 0; } /* 바람에 깎인 자리 */
    const set = (x, y, col) => { const o = (y * w + x) * 4, q = hex(col); im.data[o] = q[0]; im.data[o + 1] = q[1]; im.data[o + 2] = q[2]; im.data[o + 3] = 255; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (at(x, y)) { let col = tone[0][1]; for (const [ty, tc] of tone) if (y - oy >= ty) col = tc; if (!at(x + 1, y) && at(x - 1, y)) col = rim; set(x, y, col); } else if (at(x, y - 1) || at(x, y - 2) || at(x, y - 3) || at(x - 1, y - 1) || at(x + 1, y - 1) || at(x - 1, y) || at(x + 1, y) || at(x, y + 1)) set(x, y, sh); }
    g.putImageData(im, 0, 0); return c;
  };
  const word = paint([...POL, ...LA, ...RI, ...SEU]), bar1 = paint([box(nail - 5 - ox + ox, 0, nail + 5, 63)]);
  const n = cv(34, h + 8), g = n.getContext('2d'), r = (c, x, y, a, b) => { g.fillStyle = '#' + c.toString(16).padStart(6, '0'); g.fillRect(x, y, a, b); }, m = 17;
  /* 못: 납작한 머리, 마디진 몸, 뾰족한 끝. 해가 있는 오른쪽이 탄다 */
  r(sh, 2, 1, 30, 11); r(0xc5492b, 3, 2, 28, 8); r(0xff8c2e, 3, 2, 28, 5); r(0xffb464, 3, 2, 28, 2); r(0xffe3a4, 27, 2, 4, 5); r(0x8a393e, 3, 9, 28, 2); for (let i = 0; i < 4; i++) r(0xc5492b, 6 + i * 6, 4, 2, 2);
  const tip = h + 4; for (let y = 12; y < tip; y++) { const t = Math.max(0, (y - 88) / (tip - 88)), hw = Math.max(1, Math.round(5 * (1 - t))); r(sh, m - hw - 1, y, hw * 2 + 2, 1); r(0xff8c2e, m - hw, y, hw * 2, 1); r(0xc5492b, m - hw, y, Math.max(1, Math.round(hw * 0.7)), 1); if (hw > 1) r(0xffe3a4, m + hw - (hw > 3 ? 2 : 1), y, hw > 3 ? 2 : 1, 1); }
  for (let y = 24; y < 88; y += 13) { r(0x8a393e, m - 5, y, 8, 1); r(0xffb464, m - 5, y + 1, 8, 1); } r(0xc5492b, m - 8, 11, 16, 2); r(0x8a393e, m - 6, 13, 12, 1);
  return { word, nail: n, bar: bar1 };
}
