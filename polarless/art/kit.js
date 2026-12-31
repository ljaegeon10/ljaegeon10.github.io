// 폴라리스 그림 공통: 색, 하늘, 빛. 모든 장면이 이 재료를 나눠 쓴다. (엔진: xikhar/pixelcore, MIT)
import * as E from '../engine/polaris.js';
import { paintLobes } from '../engine/lobes.js';
import { mottled } from '../engine/lobes/mottled.js';
import { heaped } from '../engine/lobes/heaped.js';
export * from '../engine/polaris.js';
export { paintLobes, mottled, heaped };
const { rampFrom, hexToLinear, clamp, hash1, hash2, valueNoise, shapeCurve, shapePoly, shapeRect, shapeFn, shapeEdge, shapeOp, formFlat, formPlane, formRound, formRelief, formBevel, formSweep, patternOf, paintSurface, skyGradient, starField } = E;

export const lin = hexToLinear;
/** 색: 어두운 것 → 밝은 것. 하늘색(DAWN)은 새벽이의 색이라 다른 곳에 쓰지 않는다 */
export const R = {
  DUSK: rampFrom([0x1b1030, 0x3f1a44, 0x7c2a52, 0xc04a4e, 0xea7c46, 0xf9b765, 0xffe3a4], 14),
  NOON: rampFrom([0xc96f38, 0xe0944a, 0xf1b767, 0xf9d590, 0xfff0c4], 10),
  NIGHT: rampFrom([0x05060f, 0x0a0f22, 0x131c3a, 0x223056, 0x3b4c74, 0x6b7c98], 12),
  SPACE: rampFrom([0x06050d, 0x0e0a1a, 0x1b1230, 0x30193f, 0x54244a], 8),
  MORN: rampFrom([0x3f86c8, 0x66aade, 0x8fd3f7, 0xb9e6fa, 0xe6f7fb, 0xfff6dc], 10),
  CLAY: rampFrom([0x160c1a, 0x351a2c, 0x603243, 0x935a52, 0xc48c68, 0xe8c496, 0xfbecca], 12),
  CITY: rampFrom([0x24122e, 0x4a2240, 0x7d3a4c, 0xb0605a, 0xd99570, 0xf6cf9c], 10),
  SAND: rampFrom([0x4a2420, 0x84462e, 0xbb7a46, 0xdfaa6a, 0xf3d49c, 0xfff2d0], 12),
  GLASS: rampFrom([0x2c1a24, 0x66382e, 0xa8683a, 0xe0a456, 0xffdf9a, 0xfffae0], 10),
  ICE: rampFrom([0x070b1a, 0x152342, 0x2c4468, 0x587a98, 0x94b0c2, 0xd4e2e8], 12),
  IRON: rampFrom([0x0c0a14, 0x221c2c, 0x443a48, 0x74676c, 0xaa9c94, 0xe0d4c0], 9),
  NAIL: rampFrom([0x100818, 0x24122e, 0x3e2142, 0x5e3450, 0x88505c, 0xbe7e6c, 0xf0bc8c], 10),
  RUST: rampFrom([0x1a0c14, 0x44181e, 0x7e2e26, 0xb8522e, 0xe28a48, 0xf8c884], 9),
  CREAM: rampFrom([0x3a2230, 0x7a5054, 0xb58a78, 0xdcbf9c, 0xf6e6c6, 0xfffaea], 9),
  CLOAK: rampFrom([0x140e1c, 0x2c2130, 0x4c3a44, 0x756058, 0xa89072, 0xdcc89c], 9),
  SUIT: rampFrom([0x0e0d18, 0x232234, 0x41404f, 0x6a6a72, 0x9c9a94, 0xd2cbb8], 8),
  SKIN: rampFrom([0x2c1414, 0x643428, 0xa0603e, 0xd2945e, 0xf2c68e], 7),
  HAIR: rampFrom([0x100c14, 0x2a2630, 0x55505a, 0x8c8688, 0xc6beb4], 7),
  BLACK: rampFrom([0x08060e, 0x130d1c, 0x22152c, 0x37203a, 0x542c44], 7),
  DAWN: rampFrom([0x123a62, 0x2c74ac, 0x5fb0e0, 0x8fd3f7, 0xc4ebff, 0xf2fcff], 9),
  RAIN: rampFrom([0x0a141c, 0x12262e, 0x1f4248, 0x386a68, 0x6a9a86, 0xaec49a, 0xe6dfa8], 12),
  DOCK: rampFrom([0x0a0f14, 0x18242a, 0x2e4246, 0x4d6664, 0x7b9486, 0xb6c4a6, 0xecead0], 12),
  HULL: rampFrom([0x16141e, 0x322e3c, 0x5c5664, 0x8f8886, 0xc2b9a6, 0xe8dfc8, 0xfffaec], 12),
  VIOLET: rampFrom([0x241430, 0x4c2850, 0x82466a, 0xb8707c, 0xe6a68c, 0xffdcb0], 11),
  GLOW: rampFrom([0x8a4a6a, 0xb8646c, 0xe08c6c, 0xf6b882, 0xffdfa8], 10),
  FURN: rampFrom([0x120812, 0x22101c, 0x3c1826, 0x66262c, 0xa03e2c, 0xd8683a], 11),
  GRASS: rampFrom([0x12301f, 0x25562c, 0x4a8438, 0x86b24a, 0xc6d872, 0xf4f4b0], 9),
};
export const EMBER = rampFrom([0xa83c1e, 0xf08a34, 0xffd070, 0xfff6d0], 6);
export const LIME = rampFrom([0x6a7a10, 0xc8e020, 0xeeff7a], 4);
export const SUN = [1, 0.6, 0.3];

/** 물건 하나: 모양 × 생김새 × 재질 */
export const put = (pb, shape, form, ramp, body, pat, o = {}) => paintSurface(pb, shape, form, { ramp, body, pattern: pat || null, wear: o.wear ?? 0.25, occ: o.occ ?? 0, emis: o.emis ?? 0, light: o.light, detail: o.detail ?? 1, seed: o.seed ?? 1 }, { z: o.z, ztest: o.ztest ?? true });
export const cyl = (x, y, w, h, tilt = [0.9, -0.75]) => formRound({ of: 'cylinder', box: [x, y, w, h], light: [-1, -0.35], tilt });

/** 하늘: 띠로 나뉜 노을, 해, 구름, 부서진 고리 */
export function sky(L, k, o = {}) {
  const { w, h } = L, seed = o.seed ?? 3, hor = o.horizon ?? h * 0.72;
  L.brush({ z: 1, occ: 0, emis: 0, nx: 0, ny: 0, mat: { unlit: true } });
  const tones = k === 'dusk' ? R.DUSK : k === 'noon' ? R.NOON : k === 'night' ? R.NIGHT : k === 'space' ? R.SPACE : k === 'glow' ? R.GLOW : k === 'dawn' ? R.MORN : R.DUSK;
  skyGradient(L, 0, 0, w, Math.round(hor), tones, { seam: 5, warp: 7, curve: o.curve ?? 1.15, glow: o.sun ? { x: o.sun[0], y: o.sun[1], r: o.sun[3] ?? 260, ry: (o.sun[3] ?? 260) * 0.55, steps: o.glow ?? 3 } : undefined, seed });
  L.rect(0, Math.round(hor), w, h, tones[tones.length - 1]);
  if (o.stars) starField(L, 0, 0, w, Math.round(o.starsTo ?? hor * 0.6), [0x6a6a90, 0xb0a8c0, 0xfff0d8], { density: o.stars, seed, mask: (x, y) => !o.sun || Math.hypot(x - o.sun[0], (y - o.sun[1]) * 1.6) > 260 });
}
/** 지평선에 눌린 거대한 해 */
export function sun(L, x, y, r, tones, sq = 0.82) {
  L.brush({ z: 1, occ: 0, emis: 40, mat: { unlit: true } });
  for (let j = -r; j <= r; j++) { const yy = j / r, half = Math.sqrt(1 - yy * yy) * r; const cut = j > r * 0.1 && ((j + 40) % 11) < (j - r * 0.1) / r * 7 ? 1 : 0; const t = tones[Math.min(tones.length - 1, Math.floor((1 - (yy + 1) / 2) * tones.length))]; if (!cut) L.rect(Math.round(x - half), Math.round(y + j * sq), Math.round(half * 2), 1, t); }
  L.brush({ emis: 0 });
}
/** 부서진 적도환: 하늘을 가로지르는 끊어진 고리 */
export function ring(L, cx, cy, rx, ry, a0, a1, o = {}) {
  const tones = o.tones, wd = o.width ?? 9, seed = o.seed ?? 5; L.brush({ z: 1, occ: 0, emis: 0, mat: { unlit: true } });
  const n = Math.ceil((a1 - a0) * Math.max(rx, ry) / 1);
  for (let i = 0; i < n; i++) {
    const t = i / n, a = a0 + (a1 - a0) * t, seg = Math.floor(t * (o.segs ?? 26)), gone = hash1(seg, seed) < (o.gaps ?? 0.22), near = Math.sin(t * Math.PI), w = wd * (0.35 + 0.65 * near), x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry, nx = Math.cos(a), ny = Math.sin(a);
    const f = (t * (o.segs ?? 26)) % 1, tear = gone ? w * (0.25 + 0.2 * hash1(seg, 9)) : w * (f < 0.06 || f > 0.94 ? 0.7 : 1), off = gone ? 3 * (hash1(seg, 7) - 0.5) * 4 : 0;
    if (gone && f > 0.3 + 0.4 * hash1(seg, 4)) continue;
    for (let j = 0; j < tear; j++) { const u = j / w; L.put(Math.round(x + nx * (j - w / 2 + off)), Math.round(y + ny * (j - w / 2 + off)), tones[u < 0.2 ? 3 : u < 0.55 ? 2 : (Math.floor(t * n / 7) & 1) && u < 0.8 ? 1 : 0]); }
  }
  for (let i = 0; i < (o.debris ?? 46); i++) { const a = a0 + (a1 - a0) * hash1(i, 21), d = (hash1(i, 22) - 0.4) * wd * 4, x = cx + Math.cos(a) * (rx + d), y = cy + Math.sin(a) * (ry + d), s = hash1(i, 23) < 0.25 ? 3 : 2; L.rect(Math.round(x), Math.round(y), s, s - 1, tones[1 + (i % 3)]); }
}
/** 해를 받는 구름 띠 */
export function clouds(L, box, colors, o = {}) { L.brush({ z: 1, occ: 0, emis: 0, mat: { unlit: true } }); paintLobes(L, { laid: mottled({ cell: o.cell ?? [150, 14], cover: o.cover ?? 0.42, belly: o.belly ?? 3, slant: o.slant ?? 0 }), box, colors, sun: o.sun ?? [1, -0.4], seed: o.seed ?? 4 }); }

/** 장소마다 인물에 얹는 빛: 전체 색, 역광(해가 있는 쪽) */
export const LIGHT = {
  glass: { mul: 0xffe6de, rim: [-1, -1, 0xffe0b4, 0.7, 0.22] }, gear: { mul: 0xeac8c0, rim: [-1, -1, 0xff9a4c, 0.75, 0.25], back: [1, 1, 0xe89a78, 0.62, 0.5] }, nail: { mul: 0xc0b4e0, rim: [-1, -1, 0xc8b4f0, 0.7, 0.3], back: [1, 1, 0xa8a0f0, 0.66, 0.52] },
  port: { mul: 0xd2e2da, rim: [-1, -1, 0xffe0a0, 0.75, 0.25] }, ship: { mul: 0xdcd6e0, rim: [-1, -1, 0xffe4c8, 0.75, 0.28] },
  room: { mul: 0xf0d8c8, rim: [-1, -1, 0xffdca0, 0.75, 0.24] },
  ttl: { mul: 0xb48ca8, rim: [1, -1, 0xffb464, 0.95, 0.3] }, day: { mul: 0xfff0dc, rim: [-1, -1, 0xfff2c4, 0.7, 0.2] }, dusk: { mul: 0xf6dcd2, rim: [-1, -1, 0xffb464, 0.8, 0.22] }, night: { mul: 0xa8b0d8, rim: [-1, -1, 0xf0a890, 0.8, 0.35] }, dawn: { mul: 0xffffff, rim: [-1, -1, 0xffffff, 0.6, 0.4] }, boss: { mul: 0xc0c0e0, rim: [1, -1, 0x9fb8e8, 0.6, 0.35] },
};
/** 인형을 그 장소의 빛으로 마무리해서 그린다 */
export function show(r, P, place, x, y, o = {}) { const L = LIGHT[place]; if (o.mul !== 0) P.mul(L.mul); if (o.back && L.back) P.rim(...L.back); P.rim(...L.rim); if (o.tint) P.tint(o.tint[0], o.tint[1]); if (o.shadow !== 0) castOn(r, P, x, y + (o.lift || 0), place, o.lift || 0); P.draw(r, x, y, o.z); }
const SH = { blend: 'alpha', lit: false, gain: 1, z: 0.4, on: [0.4, 0.45] };
/** 해의 반대쪽으로 눕는 그림자 */
function castOn(r, P, x, y, place, lift) { const f = r.fx, k = place === 'day' ? 0.5 : place === 'dawn' ? 0.7 : 1.5, n = place === 'day' ? 22 : 40; f.style(SH); for (let j = 0; j < 6; j++) { const w = 13 - j; f.rect(Math.round(x - 5 + j * 1.2 * k + lift * 0.4), Math.round(y) + j, Math.round(w + n * k * 0.5), 1, 0x140a18, 0.34 * Math.max(0, 1 - lift / 90)); } f.style({ on: null }); }
