// 우주항과 새벽 호에 놓인 것들, 차오르는 불길, 비, 기우는 배의 등
import * as K from './art/kit.js';
import { wisp, life } from './art/smoke.js';
import { drawSea, embers, comet } from './art/fire.js';
const { R, hash1, clamp } = K, TAU = Math.PI * 2, rnd = Math.round;
/* 3×5 점글자: 안내판과 기록에 쓴다 */
const row = (f, x, y, s, c, a = 1) => { [...s].forEach((ch, i) => { const v = ch.charCodeAt(0); for (let q = 0; q < 6; q++) if (hash1(v * 7 + q, 3) > .36) f.rect(x + i * 6 + (q % 2) * 2, y + (q >> 1) * 2, 2, 1, c, a); }); };
export const PROP = {
  /** 녹은 유리에 찍힌 채 굳은 아이 발자국: 가까운 발과 먼 발이 번갈아 찍힌다 */
  steps(G, r, st, X, Y) {
    const B = r.batch, n = 8, W = n * 23 + 8; B.style(st.front); for (let y = 0; y < 17; y++) { const e = y < 2 ? 2 - y : y > 12 ? (y - 12) * 3 : 0; B.rect(X - 12 + e, Y + 2 + y, W - e * 2, 1, y < 1 ? 0xf4bb86 : y > 14 ? 0x7e444c : 0xc57369); } for (let i = 0; i < 5; i++) B.rect(X + 6 + i * 37, Y + 5 + (i * 5) % 9, 11 - (i % 3) * 3, 1, 0xe0936e);
    for (let i = 0; i < n; i++) { const x = X + i * 23, y = Y + (i & 1 ? 11 : 4), D = 0x54243b, L = 0xfef5da; B.rect(x + 5, y, 6, 1, D); B.rect(x + 4, y + 1, 9, 2, D); B.rect(x + 5, y + 3, 7, 1, D); B.rect(x, y + 1, 3, 2, D); B.rect(x + 5, y + 4, 7, 1, L); B.rect(x, y + 3, 3, 1, L); }
  },
  /** 식지 않은 국 냄비 */
  pot(G, r, st, X, Y) {
    const B = r.batch, f = r.fx; B.style(st.back); B.rect(X - 20, Y - 16, 40, 3, 0x6f5446); B.rect(X - 20, Y - 13, 40, 1, 0x38241f); for (const s of [-16, 13]) B.rect(X + s, Y - 12, 3, 12, 0x38241f); B.rect(X - 11, Y - 29, 22, 13, 0x59424c); B.rect(X - 11, Y - 29, 4, 13, 0x8a6a68); B.rect(X - 13, Y - 31, 26, 2, 0xc9a48c); B.rect(X - 16, Y - 27, 5, 2, 0x38241f); B.rect(X + 11, Y - 27, 5, 2, 0x38241f); B.rect(X - 1, Y - 34, 13, 2, 0xe8dcc0); B.rect(X + 10, Y - 40, 2, 7, 0xe8dcc0);
    f.style({ blend: 'alpha', lit: false, gain: 1, z: .42 }); for (let i = 0; i < 4; i++) { const k = (G.t * .16 + i / 4) % 1, [q, g] = life(k, 2.2, 5); wisp(f, X - 3 + 5 * Math.sin(k * 5 + i) * k, Y - 33 - 34 * k, q, i + 40, [0xfff3e2, 0xf4d0b0, 0xd0988c, 0x9c6470], g); } r.addLight({ x: X, y: Y - 34, radius: 58, color: [1, .74, .46], intensity: .5, soft: true });
  },
  /** 도착 안내판: 한 줄만 아직 깜빡인다 */
  board(G, r, st, X, Y) {
    const f = r.fx, B = r.batch, D = R.DOCK, x = X - 62, y = Y - 126; B.style(st.back); for (const s of [-44, 40]) { B.rect(X + s, y + 50, 5, 76, D[2]); B.rect(X + s, y + 50, 1, 76, D[5]); } B.rect(x - 3, y - 3, 130, 60, D[4]); B.rect(x - 3, y - 3, 130, 2, D[8]); B.rect(x, y, 124, 54, D[0]);
    f.style({ blend: 'add', lit: false, gain: 1, z: .42 }); const T = ['7 가나 다라마', '2 바사 아자차', '4 새벽 호 지연', '9 카타 파하가']; T.forEach((s, i) => { const on = i === 2, k = on ? .8 + .2 * Math.sin(G.t * 5) : .5; row(f, x + 7, y + 6 + i * 12, s, on ? 0xff7a4a : 0xe8c87c, k); if (on) f.rect(x + 104, y + 7 + i * 12, 12, 5, 0xff5a1a, Math.sin(G.t * 4) > 0 ? 1 : .25); }); r.addLight({ x: X, y: y + 34, radius: 92, color: [1, .7, .36], intensity: .7, soft: true });
  },
  /** 정비 기록판 */
  log(G, r, st, X, Y) { const B = r.batch; B.style(st.back); B.rect(X - 2, Y - 34, 4, 34, R.DOCK[3]); B.rect(X - 17, Y - 58, 34, 26, R.DOCK[2]); B.rect(X - 15, Y - 56, 30, 23, 0xe8dcc0); B.rect(X - 5, Y - 60, 10, 4, R.DOCK[6]); for (let i = 0; i < 5; i++) B.rect(X - 12, Y - 52 + i * 4, i === 3 ? 13 : 21 - (i * 5) % 7, 1, i === 3 ? 0xb83c14 : 0x7a7484); B.rect(X + 3, Y - 40, 9, 1, 0xb83c14); B.rect(X + 5, Y - 42, 2, 4, 0xb83c14); r.addLight({ x: X, y: Y - 46, radius: 50, color: [1, .84, .56], intensity: .55, soft: true }); },
  /** 조종석 둘: 하나는 아이 것이라 발판이 있다 */
  seats(G, r, st, X, Y) {
    const B = r.batch, H = R.HULL, f = r.fx; B.style(st.back); B.rect(X - 66, Y - 44, 132, 5, H[8]); B.rect(X - 66, Y - 39, 132, 9, H[4]); for (const s of [-58, 52]) B.rect(X + s, Y - 30, 6, 30, H[3]); for (const [d, kid] of [[-30, 1], [30, 0]]) { const x = X + d; B.rect(x - 3, Y - 9, 6, 9, H[3]); B.rect(x - 12, Y - 15, 24, 6, kid ? 0xa85c54 : H[6]); B.rect(x - 14, Y - 42, 5, 28, kid ? 0xa85c54 : H[7]); B.rect(x - 14, Y - 42, 1, 28, kid ? 0xd8a08a : H[10]); if (kid) { B.rect(x - 2, Y - 5, 18, 5, 0x7a4a38); B.rect(x - 2, Y - 5, 18, 1, 0xd8a070); } }
    f.style({ blend: 'add', lit: false, gain: 1, z: .42 }); for (let i = 0; i < 9; i++) f.rect(X - 50 + i * 12, Y - 37, 5, 3, i % 4 === 1 ? 0xffb464 : 0xc8e020, .4 + .5 * (Math.sin(G.t * (1 + i % 3) + i) > 0 ? 1 : 0)); r.addLight({ x: X, y: Y - 48, radius: 84, color: [.8, .9, .4], intensity: .5, soft: true });
  },
  /** 하늘색 크레용: 아빠, 새벽이, 하얀 사람 */
  draw(G, r, st, X, Y) {
    const B = r.batch, c = 0x8fd3f7; B.style(st.back); B.rect(X - 38, Y - 92, 76, 50, 0xf6e6c6); B.rect(X - 38, Y - 92, 76, 1, 0xffffff); B.rect(X - 38, Y - 43, 76, 1, 0xc9b79c); const man = (x, h, w) => { const y = Y - 48; B.circle(x, y - h - 3, w, c); B.circle(x, y - h - 3, Math.max(0, w - 1), 0xf6e6c6); B.rect(x, y - h, 1, h - 5, c); B.line(x, y - 6, x - 3, y, 1, c); B.line(x, y - 6, x + 3, y, 1, c); }; man(X - 20, 22, 4); man(X, 12, 3); man(X + 20, 20, 6); B.line(X - 20, Y - 62, X, Y - 56, 1, c); B.line(X, Y - 56, X + 20, Y - 62, 1, c); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; B.line(X + 20 + Math.cos(a) * 7, Y - 71 + Math.sin(a) * 7, X + 20 + Math.cos(a) * 9, Y - 71 + Math.sin(a) * 9, 1, c); } B.rect(X - 34, Y - 88, 9, 1, c); B.rect(X - 30, Y - 91, 1, 7, c); r.addLight({ x: X, y: Y - 68, radius: 70, color: [.6, .85, 1], intensity: .6, soft: true });
  },
  /** 방울이 있던 자리: 빈 고리와 열린 문 */
  cradle(G, r, st, X, Y) {
    const B = r.batch, H = R.HULL, f = r.fx; B.style(st.back); B.rect(X - 48, Y - 8, 96, 8, H[4]); B.rect(X - 48, Y - 8, 96, 2, H[9]); B.circle(X, Y - 54, 46, H[3]); B.circle(X, Y - 54, 44, H[7]); B.circle(X, Y - 54, 39, H[2]); B.circle(X, Y - 54, 37, 0x07060f); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; B.rect(rnd(X + Math.cos(a) * 41.5 - 1), rnd(Y - 54 + Math.sin(a) * 41.5 - 1), 3, 3, H[1]); } for (const s of [-1, 1]) { B.quad(X + s * 30, Y - 8, X + s * 38, Y - 8, X + s * 28, Y - 26, X + s * 22, Y - 22, H[6]); }
    f.style({ blend: 'add', lit: false, gain: 1, z: .42 }); for (let i = 0; i < 16; i++) { const u = hash1(i, 2) * 2 - 1, v = ((hash1(i, 3) - G.t * (.02 + .03 * hash1(i, 5))) % 1 + 1) % 1 * 2 - 1; if (u * u + v * v < .82) f.rect(rnd(X + u * 36), rnd(Y - 54 + v * 36), 1, 2 + (i % 3) * 2, i % 5 ? 0x8a80a0 : 0xe4dccc, .9); } f.ring(X, Y - 54, 42, 1, 0x8fd3f7, .3 + .2 * Math.sin(G.t * 2)); r.addLight({ x: X, y: Y - 54, radius: 88, color: [.5, .75, 1], intensity: .45, soft: true });
  },
  /** 12년 늦게 떠나는 배: 불길 바로 위에 꼬리가 있다 */
  rocket(G, r, st, X) {
    const B = r.batch, D = R.DOCK, y = rnd(G.chy - 6), h = 250; if (y - h > G.cam.y + G.H || y < G.cam.y - 40) return; B.style(st.far || st.back); const w = (v) => 27 * Math.min(1, Math.sqrt(1 - (1 - Math.min(1, v / .26)) ** 2)); for (let i = 0; i < h; i += 2) { const v = i / h, a = rnd(w(v)), Y = y - h + i, s = v > .3 && v < .32 || v > .66 && v < .68 ? 2 : 0; if (a < 1) continue; B.rect(X - a, Y, a * 2, 2, s ? D[3] : D[6]); B.rect(X - a, Y, Math.max(1, rnd(a * .3)), 2, s ? D[4] : D[9]); B.rect(X + rnd(a * .45), Y, a - rnd(a * .45), 2, D[4]); } for (const s of [-1, 1]) B.quad(X + s * 26, y - 74, X + s * 48, y - 14, X + s * 48, y + 4, X + s * 26, y - 14, D[s < 0 ? 5 : 3]); B.rect(X - 14, y - 3, 28, 8, D[2]); B.rect(X - 7, y - 176, 14, 18, D[1]); B.rect(X - 5, y - 174, 10, 14, 0x24404a); const f = r.fx; comet(f, X, y + 6, 0, 1, 86, 15, G.t, .44, 5); f.style({ blend: 'add', lit: false, gain: 1, z: .43 }); f.rect(X - 4, y - 173, 3, 6, 0xffe0a0, .7); r.addLight({ x: X, y: y + 10, radius: 190, color: [1, .56, .2], intensity: 1.1, soft: true });
  },
};
/** 아래에서 차오르는 불길 */
const SMOKE = [0x33454a, 0x4a4f4e, 0x7a5a48, 0xb8683a];
export function drawRise(G, f, r) {
  const c = G.cam, y = rnd(G.chy), t = G.t; if (y > c.y + G.H + 60) return; const x0 = c.x - 20, w = G.W + 40, q = Math.floor(t * 12) / 12;
  /* 불 위의 연기: 불길 끝에서 덩어리로 떨어져 나와 오르며 흩어지고, 밑에서 불빛을 받는다 */ f.style({ blend: 'alpha', lit: false, gain: 1, z: .46 }); for (let i = Math.floor(x0 / 17) - 1; i * 17 < x0 + w + 20; i++) { const h = hash1(i, 21), k = (h * 7 + q * (.16 + .1 * hash1(i, 22))) % 1, [R, g] = life(k, 8 + 3 * h, 12 + 5 * h); wisp(f, i * 17 + 14 * k * (h - .3) + 9 * (h - .5), y - 24 - 16 * hash1(i, 23) - 34 * k, R, i, SMOKE, g); }
  drawSea(G, r, x0, w, y, .299);
  embers(f, x0, w, y, t, .29); for (let i = 0; i < 3; i++) r.addLight({ x: c.x + G.W * (.2 + .3 * i), y: y - 12, radius: 150, color: [1, .5, .18], intensity: 1, soft: true });
}
/** 비: 비스듬히 긋고, 닿은 자리에서 튄다 */
export function rain(G, f, t) {
  const c = G.cam, W = G.W + 80, H = G.H + 30; f.style({ blend: 'alpha', lit: false, gain: 1, z: .4, air: true }); for (let i = 0; i < 74; i++) { const s = 330 + 150 * hash1(i, 3), y = (hash1(i, 2) * H + t * s) % H, x = ((hash1(i, 1) * W - c.x - t * s * .3) % W + W) % W - 30, n = i % 3 ? 3 : 4, a = i % 3 ? .3 : .5; for (let k = 0; k < n; k++) f.rect(rnd(c.x + x) - k, rnd(c.y + y) - 12 + k * 3, 1, 3, 0xb4d0c0, a); }
  for (let i = 0; i < 26; i++) { const p = (t * 2.4 + hash1(i, 4)) % 1, b = Math.floor(t * 2.4 + hash1(i, 4)), x = c.x + hash1(i * 31 + b, 6) * G.W; let g = 1e9; for (const s of G.solids) if (x > s[0] && x < s[1] && s[2] > c.y + 20 && s[2] < g) g = s[2]; if (g > c.y + G.H) continue; const d = rnd(1 + p * 3), h = rnd(3 * Math.sin(p * Math.PI)); f.rect(rnd(x) - d, g - 1 - h, 1, 1, 0xd8ecd8, .8 * (1 - p)); f.rect(rnd(x) + d, g - 1 - h, 1, 1, 0xd8ecd8, .8 * (1 - p)); }
}
/** 배 안의 먼지: 거의 멈춰 있고, 배가 기울면 함께 쏠린다. 등도 같이 흔들린다 */
export function shipAir(G, r, f, st) {
  const c = G.cam, L = G.rl || 0, W = G.W + 60, t = G.t; f.style({ blend: 'alpha', lit: false, gain: 1, z: .4, air: true }); for (let i = 0; i < 40; i++) { const y = c.y + ((hash1(i, 2) * G.H - t * (1.5 + 2 * hash1(i, 5))) % G.H + G.H) % G.H, x = c.x + ((hash1(i, 1) * W + (G.rx || 0) * (.6 + .8 * hash1(i, 6)) - c.x) % W + W) % W - 30, w = G.S.roll ? 1 + rnd(5 * Math.abs(L)) : 1 + (i % 5 === 0); f.rect(rnd(x), rnd(y), w, 1 + (i % 5 === 0), 0xf6ecd4, .6); }
  if (!G.S.roll || !st) return; const B = r.batch, a = L * .62; for (let i = Math.floor((c.x - 60) / 170); i * 170 < c.x + G.W + 60; i++) { const X = i * 170 + 60, Y = c.y - 4, n = 62 + 14 * hash1(i, 3), x = X + Math.sin(a) * n, y = Y + Math.cos(a) * n; B.style(st.back); B.line(X, Y, x, y, 1, R.HULL[1]); B.quad(x - 5, y, x + 5, y, x + 8, y + 7, x - 8, y + 7, R.HULL[4]); B.rect(rnd(x) - 5, rnd(y), 10, 1, R.HULL[9]); f.style({ blend: 'add', lit: false, gain: 1, z: .42 }); f.rect(rnd(x) - 6, rnd(y) + 7, 13, 2, 0xc8e020, 1); r.addLight({ x, y: y + 12, radius: 86, color: [.75, .9, .3], intensity: .55, soft: true }); }
}
