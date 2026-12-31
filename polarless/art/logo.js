// 제목 글자: 굵은 네 글자를 팽팽한 줄이 비스듬히 가른다. 줄 위쪽은 밤, 아래쪽은 지지 않는 해
const inside = (P, x, y) => { let c = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, ay] = P[i], [bx, by] = P[j]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) c ^= 1; } return c; };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }, hex = (c) => '#' + c.toString(16).padStart(6, '0');
/* 가로획은 오른쪽 끝을, 세로획은 위쪽 끝을 같은 기울기로 벤다 */
const SL = .5, H = (x0, x1, y0, y1, l = 0) => [[x0 + l * (y1 - y0) * SL, y0], [x1, y0], [x1 - (y1 - y0) * SL, y1], [x0, y1]], V = (x0, x1, y0, y1, c = 0) => [[x0, y0 + c * (x1 - x0) * SL], [x1, y0], [x1, y1], [x0, y1]];
const POL = [H(3, 73, 0, 9), V(13, 27, 9, 17), V(46, 60, 9, 17), H(0, 74, 17, 26), V(30, 44, 30, 38), H(-3, 78, 37, 45), H(3, 70, 49, 57), V(56, 70, 49, 70), H(3, 70, 62, 70), V(3, 17, 62, 84), H(3, 74, 76, 85)];
const RIEUL = (x) => [H(x, x + 44, 3, 14), V(x + 30, x + 44, 3, 47), H(x, x + 44, 36, 47), V(x, x + 14, 36, 81), H(x, x + 47, 70, 81)];
const LA = [...RIEUL(84), V(135, 149, -3, 88, 1), H(149, 164, 35, 47)], RI = [...RIEUL(169), V(220, 234, -3, 88, 1)];
const SEU = [[[273, 5], [289, -3], [289, 16], [326, 62], [306, 62], [281, 31], [260, 62], [241, 62], [273, 18]], H(239, 331, 72, 84)];
export const WORD = { x0: -3, x1: 331, y0: -3, y1: 88, pad: 10 };
const ALL = [...POL, ...LA, ...RI, ...SEU];
/**
 * @param {number} k 크기(1 = 글자 높이 91칸)
 * @param {number} m 가르는 선의 기울기(오른쪽으로 한 칸에 위로 m칸)
 * @returns {{ w:number, h:number, ox:number, oy:number, whole:HTMLCanvasElement, up:HTMLCanvasElement, down:HTMLCanvasElement }} 네모 크기, 글자 한가운데의 자리, 온전한 글자와 갈라진 두 쪽
 */
export function letters(k, m, dawn) {
  const p = WORD.pad, w = Math.ceil((WORD.x1 - WORD.x0) * k) + p * 2, h = Math.ceil((WORD.y1 - WORD.y0) * k) + p * 2, ox = Math.round(w / 2), oy = Math.round(h / 2), mx = (WORD.x0 + WORD.x1) / 2, my = (WORD.y0 + WORD.y1) / 2;
  const on = new Uint8Array(w * h), side = new Int8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = (x + .5 - ox) / k + mx, Y = (y + .5 - oy) / k + my; if (ALL.some((P) => inside(P, X, Y))) on[y * w + x] = 1; side[y * w + x] = y + .5 < oy - (x + .5 - ox) * m ? 1 : -1; }
  /* 갈라지면서 생긴 부스러기는 큰 쪽에 붙인다 */ { const seen = new Uint8Array(w * h), low = 100 * k * k; for (let i = 0; i < w * h; i++) { if (!on[i] || seen[i]) continue; const q = [i], s = side[i]; seen[i] = 1; for (let j = 0; j < q.length; j++) for (const n of [q[j] - 1, q[j] + 1, q[j] - w, q[j] + w]) if (on[n] && !seen[n] && side[n] === s) { seen[n] = 1; q.push(n); } if (q.length < low) for (const n of q) side[n] = -s; } }
  const paint = (s) => { const c = cv(w, h), g = c.getContext('2d'), has = (x, y) => x >= 0 && y >= 0 && x < w && y < h && on[y * w + x] && (!s || side[y * w + x] === s), r = (q, x, y, a = 1, b = 1) => { g.fillStyle = hex(q); g.fillRect(x, y, a, b); };
    const ink = dawn ? 0x1f5f95 : 0x080f20, dp = Math.max(2, Math.round(3 * k)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (has(x, y)) r(ink, x - 1, y - 1, 3, 3 + dp - 1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!has(x, y)) continue; const u = x / w, v = y / h, d = ((x + y) & 1) * .5 + (y & 1) * .25; let c;
      if (dawn) c = 0xffffff; else if (s === 1) c = has(x, y + 1) ? 0xf2f8ff : 0xb4c8e0; else if (s === -1) { const q = (1 - u) * 1.9 + v * .7 + d * .34; c = q > 1.9 ? 0xffa256 : q > 1.35 ? 0xffc878 : 0xffe3a6; if (!has(x, y + 1)) c = 0xf47c44; const cut = !has(x, y - 1) && on[Math.max(0, (y - 1)) * w + x]; if (cut) c = 0xfffbe6; } else c = has(x, y + 1) ? 0xfff0d6 : 0xd8a48a;
      r(c, x, y); } return c; };
  return { w, h, ox, oy, whole: paint(0), up: paint(1), down: paint(-1) };
}
