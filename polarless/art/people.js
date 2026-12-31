// 등장인물 셋. 키: 지평 46px, 새벽 28px, 그림자 38px, 큰 그림자 120px
import { Puppet, joint, mix } from './puppet.js';
const TAU = Math.PI * 2, { sin, cos, PI, round, max, min } = Math;
export const C = {
  coat: [0x12101c, 0x211f30, 0x34324a, 0x524e68], line: [0x5e1f24, 0x98332c, 0xc9562f], quilt: [0xb07a4a, 0xe4b878, 0xf7e2b0], hair: [0x241c2c, 0x4a3c54, 0x86748c, 0xa694a8], lock: [0xcfccd2, 0xf6f1e6], skin: [0x7c4434, 0xb87350, 0xe2a374],
  iron: [0x1a1622, 0x38323f, 0x665c66, 0xa3969a, 0xe8dccb], ember: [0xc8401c, 0xff8c2e, 0xffd676, 0xfff6d2], band: [0xa39488, 0xdccfbd, 0xfbf3e2], leg: [0x100e18, 0x1c1a28, 0x2c2a3c], dawn: [0x2c74ac, 0x5fb0e0, 0x8fd3f7, 0xd8f4ff],
};
/** 온지평, 44세. 앞머리 한 가닥만 하얗게 셌고(m), 턱은 말끔하다 */
const HEAD = [
  '...hh..hh......',
  '.hhwhhhwwhhh.h.',
  '..hwwhhhwwhhmm.',
  'hhhwwhhhhhmmmhh',
  '.hhhhhdhhhmmhhh',
  'hhhhhdhhhmmhhd.',
  '.hhhdVVVmVVdVV.',
  '..hddVVeEEEEEEv',
  '.h.dhVVVVVVVVV.',
  '...dhsSSSSSS...',
  '....dssSSSSS...',
  '.....dssSkS....',
  '......dsss.....',
];
const HP = { h: C.hair[1], w: C.hair[2], d: C.hair[0], m: C.lock[1], s: C.skin[1], S: C.skin[2], k: C.skin[0], V: C.iron[0], v: C.iron[2], e: C.ember[1], E: C.ember[2] };
/** 12년 전, 32세: 까만 머리, 차광구도 흰 가닥도 없다 */
const HEAD0 = HEAD.map((r, i) => ({ 6: '.hhhdssshSSdSS.', 7: '..hddssskkSSkS.', 8: '.h.dhsssssSSSS.' }[i] || r).replace(/m/g, 'h')), HP0 = { ...HP, h: 0x2e2028, w: 0x4c3840, d: 0x1c1418, k: 0x1c1418 };
const HPB = { ...HP, e: C.dawn[1], E: C.dawn[3] };

/** 온지평. 자세 q: { mode, k(걸음 0..1), a(몸 기울기), t, spin, hot(0..1), blue, nail(라디안|null), hand:[x,y], wind(망토가 흐르는 쪽 라디안), rest } */
export function hero(P, q) {
  const t = q.t || 0, m = q.mode || 'idle', f = q.face || 1, k = (q.k || 0) * TAU, em = q.blue ? C.dawn : C.ember;
  let a = q.a || 0, dy = 0, fn, ff, hn, hf, na = q.nail, wind = q.wind ?? 2.2, hw = q.hair ?? wind - 0.25, cr = 0;
  // 발과 손: 몸을 세웠을 때의 자리
  if (m === 'run') { a = q.a ?? 0.3; const s = sin(k), c = cos(k); dy = -round(1.5 * Math.abs(c)); fn = [s * 12 + 1, -max(0, c) * 9 - 1]; ff = [-s * 12 + 1, -max(0, -c) * 9 - 1]; hn = [-4 - s * 3, -20 + c]; hf = [8 + s * 5, -23 - c * 2]; na = na ?? PI - 0.25 + 0.06 * s; }
  else if (m === 'jump') { fn = [6, -9]; ff = [-4, -3]; hn = [-3, -22]; hf = [9, -28]; na = na ?? PI - 0.5; a = q.a ?? 0.1; }
  else if (m === 'fall') { fn = [5, -5]; ff = [-6, -8]; hn = [4, -34]; hf = [10, -31]; na = na ?? -PI * 0.7; a = q.a ?? -0.05; }
  else if (m === 'swing') { fn = [4, -4]; ff = [-3, -7]; hn = [6, -46]; hf = [9, -29]; na = null; }
  else if (m === 'slash') { fn = [-2, -3]; ff = [-5, -8]; hn = [9, -27]; hf = [-4, -24]; na = na ?? -PI / 2; }
  else if (m === 'throw') { fn = [10, -1]; ff = [-9, -1]; cr = 2; hn = [13, -33]; hf = [-8, -24]; na = null; a = q.a ?? 0.12; }
  else if (m === 'kneel') { fn = [7, -1]; ff = [-8, -1]; cr = 9; hn = [9, -21]; hf = [5, -22]; na = na ?? PI / 2; a = q.a ?? 0.25; }
  else { const br = sin(t * 1.6) > 0.3 ? 1 : 0; fn = [6, -1]; ff = [-5, -1]; hn = [8, -21 + br]; hf = [-6, -20 + br]; na = na ?? 0.62; dy = 0; P.br = br; }
  if (q.hand) hn = q.hand; if (q.far) hf = q.far; const br = m === 'idle' ? P.br : 0, up = cr + br;
  P.frame(f, a, 0, -20, 0, dy);
  const S = (v) => { P.seam = v; }, dk = C.coat[0], sh = -33 + up, hip = -20 + cr, wx = -8, wy = -29 + up, rr = 14.5, sp = (q.spin || 0);
  // 못에서 윈치까지 가는 줄
  const HN = joint(1, sh + 2, hn[0], hn[1], 8, 8, 1);
  // 1. 윈치 (등보다 큰 바퀴)
  S(-1); if (q.wheel !== false) { for (let i = 0; i < 10; i++) { const b = sp + i * TAU / 10; P.cap(wx + cos(b) * rr, wy + sin(b) * rr, wx + cos(b) * (rr + 1.2), wy + sin(b) * (rr + 1.2), 1.2, 1, C.iron[1]); }
  P.ell(wx, wy, rr, rr, C.iron[1], false, 9.4); P.ell(wx, wy, rr - 1, rr - 1, C.iron[2], false, 12.2); P.ell(wx, wy, 11.6, 11.6, C.quilt[0], false, 9.8);
  for (let i = 0; i < 5; i++) { const b = sp + i * TAU / 5; P.cap(wx, wy, wx + cos(b) * 10, wy + sin(b) * 10, 1.4, 1.1, C.iron[1]); P.line(wx + cos(b) * 3, wy + sin(b) * 3, wx + cos(b) * 9, wy + sin(b) * 9, C.iron[3]); }
  P.ell(wx, wy, 4.4, 4.4, C.iron[0]); P.e = 1; P.ell(wx, wy, 2.6, 2.6, em[1]); P.ell(wx, wy, 1.5, 1.5, em[2]);
  if (q.hot > 0) for (let i = 0; i < 26; i++) if ((i * 7 + round(sp * 3)) % 26 < q.hot * 26) { const b = sp * 1.7 + i * TAU / 26; P.line(wx + cos(b) * 13, wy + sin(b) * 13, wx + cos(b) * 13.6, wy + sin(b) * 13.6, em[i & 1 ? 2 : 1]); } P.e = 0; }
  // 2. 뒤로 묶은 머리
  const HX = 1.2, HY = sh - 7.5; { let x = HX - 5, y = HY; for (let i = 0; i < 5; i++) { const d = hw + sin(t * 6 - i * 0.9) * 0.24, nx = x + cos(d) * 4, ny = y + sin(d) * 4; P.cap(x, y, nx, ny, 2.1 - i * 0.35, 1.7 - i * 0.35, C.hair[i > 2 ? 0 : 1]); if (i < 3) P.line(x, y - 1, nx, ny - 1, C.hair[i ? 3 : 2], true); x = nx; y = ny; } }
  // 3. 망토: 겉은 검은 방열포, 안은 딸의 이불. 40세에 고쳐 단 것이라, 그 전(plain)에는 안도 검다
  { const LN = q.plain ? [C.coat[1], C.coat[2], C.coat[3]] : C.line, QT = q.plain ? [C.coat[2], C.coat[2]] : C.quilt, n = 6, hang = max(0, min(1, (2.75 - Math.abs(wind)) / 0.6)) * (wind > 0 ? 1 : 0), Lx = q.len ?? 5.2, U = [[-3, sh]], D = [[-2, hip + 3]]; for (let i = 1; i <= n; i++) { const d = wind + hang * 0.2 + sin(t * 5 - i * 0.85) * (0.1 + i * 0.05), e = wind - 0.12 - hang * 0.42 + sin(t * 5 - i * 0.85 - 0.6) * (0.12 + i * 0.05); U.push([U[i - 1][0] + cos(d) * Lx, U[i - 1][1] + sin(d) * Lx]); D.push([D[i - 1][0] + cos(e) * Lx * 0.9 - (i < 3 ? 1.2 : 0.2), D[i - 1][1] + sin(e) * Lx * 0.9]); }
    for (let i = 0; i < n; i++) { const [a0, a1] = U[i], [b0, b1] = U[i + 1], [d0, d1] = D[i + 1], [c0, c1] = D[i], M = (p, r, v) => p + (r - p) * v, seg = (v0, v1, col) => P.poly([M(a0, c0, v0), M(a1, c1, v0), M(b0, d0, v0), M(b1, d1, v0), M(b0, d0, v1), M(b1, d1, v1), M(a0, c0, v1), M(a1, c1, v1)], col); if (i === n - 1) { P.poly([a0, a1, b0, b1, M(a0, c0, 0.36), M(a1, c1, 0.36)], C.coat[1]); P.poly([M(a0, c0, 0.45), M(a1, c1, 0.45), M(b0, d0, 0.6), M(b1, d1, 0.6), M(a0, c0, 0.78), M(a1, c1, 0.78)], LN[1]); P.poly([M(a0, c0, 0.8), M(a1, c1, 0.8), M(b0, d0, 0.94), M(b1, d1, 0.94), c0, c1], LN[0]); } else { seg(0, 0.46, C.coat[(i + (sin(t * 5 - i) > 0 ? 1 : 0)) & 1 ? 2 : 1]); seg(0.46, 0.72, i % 3 === 1 ? QT[1] : LN[1]); seg(0.72, 1, i % 3 === 2 ? QT[0] : i % 3 === 0 ? LN[2] : LN[0]); } }
    P.line(U[0][0], U[0][1], U[2][0], U[2][1], C.coat[3], true); }
  // 4. 먼 팔: 붕대로 감아 쥔 주먹. 12년째 펴지 않았다
  { const J = joint(-1, sh + 3, hf[0], hf[1], 8, 8, m === 'swing' ? -1 : 1); P.cap(-1, sh + 3, J[0], J[1], 2.4, 2.2, C.coat[1]); P.cap(J[0], J[1], J[2], J[3], 2.2, 2, q.bare ? C.coat[1] : C.band[0]); P.cap(J[2], J[3], J[2], J[3], q.bare ? 2.2 : 2.6, q.bare ? 2.2 : 2.6, q.bare ? C.skin[1] : C.band[1]); if (!q.bare) P.line(J[2] - 1, J[3] - 1, J[2] + 1, J[3] - 1, C.band[2], true); }
  // 5. 다리
  const leg = (h0, ft, s, b) => { const J = joint(h0, hip, ft[0], ft[1] - 2, 10, 10, -1); P.cap(h0, hip, J[0], J[1], 3, 2.4, C.leg[b]); P.cap(J[0], J[1], J[2], J[3], 2.5, 1.9, C.leg[b]); if (b) P.line(h0 + 1, hip + 2, J[0] + 1, J[1], C.leg[2], true); P.poly([J[2] - 2.4, J[3] - 4, J[2] + 2.2, J[3] - 4, J[2] + 2.4, J[3] - 0.5, J[2] + 5, J[3] + 1, J[2] + 5, J[3] + 3, J[2] - 2.6, J[3] + 3], C.iron[b ? 1 : 0]); if (b) { P.line(J[2] - 2, J[3] - 3, J[2] + 1, J[3] - 3, C.iron[3], true); P.line(J[2] + 2, J[3] + 1, J[2] + 4, J[3] + 1, C.iron[2], true); } };
  leg(-1.5, ff, -1, 0); leg(1.5, fn, 1, 1);
  // 6. 몸통과 코트
  S(dk); P.poly([-7, sh + 1, -4, sh - 1, 5, sh - 1, 7.5, sh + 2, 6.5, sh + 8, 5, hip - 1, 6.5, hip + 5, 3, hip + 6, 1, hip + 1, -1, hip + 9, -8, hip + 8, -6.5, hip - 2], C.coat[1]); S(-1);
  P.poly([1.5, sh, 5, sh, 7, sh + 3, 5, hip - 3, 2.4, hip - 3], C.coat[2]); P.poly([4.8, sh, 7.2, sh + 2.4, 6, sh + 8, 5, sh + 8], C.coat[3]); P.poly([-6, hip + 1, -3, hip + 1, -3.4, hip + 8, -7, hip + 7], C.coat[2]); P.line(-1, sh + 5, -2, hip + 6, C.coat[0], true);
  P.poly([2, hip - 3, 5, hip - 3, 5, hip - 1, 2, hip - 1], C.quilt[1]); P.poly([-6.5, hip - 3, 2, hip - 3, 2, hip - 1, -6.5, hip - 1], C.line[1]); P.line(4, hip - 2, 4, hip - 2, C.quilt[2]);
  P.line(-5, sh + 1, 4, hip - 4, C.line[1], true); P.line(-4, sh + 1, 5, hip - 4, C.line[2], true);
  // 7. 깃과 머리
  P.poly([-6, sh + 2, -7, sh - 5, -3, sh - 4, 1, sh, 6.5, sh - 3, 7, sh + 1, 3, sh + 3], C.coat[0]); P.line(-6, sh - 4, -3, sh - 1, C.line[2], true); P.line(5, sh - 2, 6, sh - 2, C.line[1], true);
  const near = () => { S(dk); P.cap(1, sh + 2.5, HN[0], HN[1], 3, 2.4, C.coat[2]); P.cap(HN[0], HN[1], hx, hy, 2.4, 2.1, C.coat[1]); S(-1); P.line(1, sh + 1, HN[0] + 0.6, HN[1] - 0.6, C.coat[3], true); P.poly([-2.5, sh - 1, 3.6, sh - 1.6, 4.6, sh + 3, -2, sh + 3.4], C.iron[1]); P.line(-1.6, sh - 1, 3.4, sh - 1, C.iron[3], true); P.cap(hx, hy, hx, hy, 2.3, 2.3, C.line[0]); P.line(hx - 1, hy - 1, hx + 0.6, hy - 1, C.line[2], true); }, hx = HN[2], hy = HN[3];
  if (m === 'swing') near();
  S(dk); P.map(q.wheel === false && !q.grown ? HEAD0 : HEAD, q.pal || (q.wheel === false && !q.grown ? HP0 : q.blue ? HPB : HP), HX + 0.5, HY, 'eE'); S(-1);
  // 8. 가까운 팔과 못
  if (typeof na === 'number') { const c = cos(na), s = sin(na), g = (u, v) => [hx + c * u - s * v, hy + s * u + c * v], L = q.L ?? 28; S(dk); P.poly([...g(-5, -1.4), ...g(L * 0.72, -1.2), ...g(L, 0), ...g(L * 0.72, 1.3), ...g(-5, 1.5)], C.iron[3]); S(-1); P.line(...g(-4, -0.6), ...g(L - 3, -0.4), C.iron[4], true); P.line(...g(-4, 1), ...g(L * 0.6, 1), C.iron[2], true); P.poly([...g(-7.4, -4), ...g(-5, -4), ...g(-5, 4), ...g(-7.4, 4)], C.iron[2]); P.line(...g(-6.6, -3.6), ...g(-6.6, 3.4), C.iron[4], true); P.cap(...g(4, 0), ...g(5.4, 0), 2, 2, C.line[1]); if (q.hot > 0.8) { P.e = 1; P.line(...g(L * 0.4, -0.4), ...g(L - 1, 0), em[2]); P.e = 0; } P.nail = [P.X(...g(-7, 0)), P.Y(...g(-7, 0)), P.X(...g(L, 0)), P.Y(...g(L, 0))]; }
  if (m !== 'swing') near();
  // 9. 편 왼손: 풀린 붕대가 손목에서 날린다
  if (q.open) { const J = joint(-1, sh + 3, hf[0], hf[1], 8, 8, 1), x = J[2], y = J[3]; S(dk); P.cap(-1 + 4, sh + 3, J[0], J[1], 2.4, 2.2, C.coat[1]); P.cap(J[0], J[1], x, y, 2.2, 1.9, q.bare ? C.coat[2] : C.band[0]); P.cap(x, y - 2, x, y - 2, 2.7, 2.7, C.skin[2]); S(-1); for (const [u, v] of [[-2.4, -6], [-0.4, -7], [1.6, -6.4]]) P.line(x + u, y - 3, x + u * 1.25, y + v, C.skin[2], true); P.line(x + 3, y - 2, x + 4.4, y - 3.4, C.skin[2], true); if (!q.bare) for (let i = 0; i < 7; i++) P.line(x - 1 - i, y + 2 + sin(t * 5 - i * .8) * 1.2 + i * .5, x - 2 - i, y + 2 + sin(t * 5 - i * .8 - .8) * 1.2 + i * .5, C.band[1], true); }
  P.hand = [P.X(hx, hy) - P.ox, P.Y(hx, hy) - P.oy]; P.hub = [P.X(wx, wy) - P.ox, P.Y(wx, wy) - P.oy]; return P;
}

const KID = [
  '....DLLLLD....',
  '..DLLWWLLLLD..',
  '.DLLWLLLLLLLD.',
  '.DLkkkkkkkkLD.',
  'DLkkkkkkkkkkLD',
  'DLkFkFFkFFFkLD',
  'DLkFFFFFFFFFLD',
  'DLFeeFFFFeeFLD',
  'DLFewFFFFewFLD',
  '.DpFFFFFFFFpD.',
  '.DLLFFFFFFLLD.',
  '...DLLLLLLD...',
];
const KP = { D: C.dawn[1], L: C.dawn[2], W: C.dawn[3], k: 0x2a2230, F: 0xf6d3b4, e: 0x1a1420, w: 0xffffff, p: 0xe8927c };
const KID_SAD = KID.map((r, j) => (j === 7 ? 'DLFFFFFFFFFFLD' : j === 8 ? 'DLFeeFFFFeeFLD' : r));
/** 온새벽. q: { mode: 'idle' | 'walk' | 'ride' | 'float', k, t, face, shut } */
export function kid(P, q) {
  const t = q.t || 0, m = q.mode || 'idle', k = (q.k || 0) * TAU, br = m === 'idle' && sin(t * 2.2) > 0.4 ? 1 : 0; P.frame(q.face || 1, q.a || 0, 0, -10, 0, 0);
  const y = m === 'ride' ? -9 : 0, leg = (x, fx, fy, b) => { P.cap(x, y - 6, fx, fy - 2, 1.7, 1.5, b ? 0x4a3a56 : 0x332840); P.poly([fx - 2, fy - 4, fx + 2, fy - 4, fx + 2, fy - 2, fx + 4, fy - 1, fx + 4, fy, fx - 2, fy], b ? 0xf2b43c : 0xb87820); };
  if (m === 'ride') { const c = cos(k), s = sin(k); leg(-1, 2 + c * 3.4, -3.4 + s * 3.4, 0); leg(1, 2 - c * 3.4, -3.4 - s * 3.4, 1); } else if (m === 'walk') { const s = sin(k), c = cos(k); leg(-1, -s * 5, -max(0, -c) * 3, 0); leg(1, s * 5, -max(0, c) * 3, 1); } else { leg(-2, -2.4, 0, 0); leg(2, 2, 0, 1); }
  const hd = q.hands ?? (m === 'ride' ? [9, y - 11] : m === 'walk' ? [sin(-k) * 5 + 2, -9] : [6, -8]);
  P.seam = C.dawn[0]; P.cap(-3, y - 14, hd[0] - 1, hd[1], 1.6, 1.4, C.dawn[1]);
  P.poly([-4, y - 16 + br, 4, y - 16 + br, 6.6, y - 5, 6.4, y - 3.4, -7, y - 3.4, -6.8, y - 5], C.dawn[2]); P.seam = -1; P.poly([-4, y - 15, -1.4, y - 15, -3, y - 3.4, -7, y - 3.4], C.dawn[1]); P.poly([1.6, y - 14, 3.6, y - 14, 5.4, y - 5, 3.4, y - 5], C.dawn[3]); P.line(-6, y - 5, 6, y - 5, C.dawn[1], true); P.cap(1, y - 11, 1, y - 11, 0.8, 0.8, C.dawn[0], true); P.cap(1.4, y - 8, 1.4, y - 8, 0.8, 0.8, C.dawn[0], true);
  P.seam = C.dawn[0]; P.cap(2, y - 14 + br, hd[0], hd[1], 1.8, 1.5, C.dawn[2]); P.seam = -1; P.cap(hd[0], hd[1], hd[0], hd[1], 1.4, 1.4, 0xf6d3b4);
  P.seam = C.dawn[0]; P.map(q.shut ? KID_SAD : KID, KP, 1, y - 21 + br); P.seam = -1; return P;
}
/** 자전거. 바퀴 반지름 8 */
export function bicycle(P, a, face = 1, o = {}) {
  P.frame(face, o.a || 0, 0, 0, 0, 0); const r = 8, red = 0xc9442f, rd = 0x842a28, ir = C.iron;
  for (const x of [-9.5, 9.5]) { P.ell(x, -r - 0.5, r, r, ir[0], false, r - 1.7); P.ell(x, -r - 0.5, r - 1.6, r - 1.6, ir[3], false, r - 2.7); for (let i = 0; i < 4; i++) P.line(x + cos(a + i * PI / 4) * (r - 2), -r - 0.5 + sin(a + i * PI / 4) * (r - 2), x - cos(a + i * PI / 4) * (r - 2), -r - 0.5 - sin(a + i * PI / 4) * (r - 2), ir[2]); }
  P.cap(-9.5, -8.5, 0, -8, 0.8, 0.8, rd); P.cap(-9.5, -8.5, -4, -17, 0.8, 0.8, rd); P.cap(0, -8, -4, -18, 1, 1, red); P.cap(-4, -16.5, 6.6, -18.5, 1, 1, red); P.cap(0, -8, 6.6, -17, 1, 1, red); P.cap(9.5, -8.5, 6, -21, 0.9, 0.9, ir[3]); P.cap(6, -21.5, 9, -22, 0.9, 0.9, ir[1]); P.poly([-7.5, -20, -1.5, -20, -2.5, -18, -7, -18], ir[1]); P.ell(0, -8, 2, 2, ir[2]); P.cap(6.6, -23, 6.6, -23, 1.3, 1.3, 0xffd676); return P;
}

const BK = [0x07050c, 0x120c18, 0x221528, 0x3a2136];
/** 그림자. 마지막 몸짓만 남은 사람. q: { mode: 'reach' | 'guard' | 'throw' | 'cut', t, k, face, heart, glow } */
export function shade(P, q) {
  const t = q.t || 0, m = q.mode || 'reach', s = sin(t * 3 + (q.seed || 0)), k = (q.k || 0) * TAU, hc = q.heart || [0xff7a2a, 0xffd070]; P.frame(q.face || 1, q.a || 0, 0, -18, 0, m === 'reach' ? round(s) : 0);
  const bow = m === 'reach' ? 3 : m === 'guard' ? -1 : 0, HX = bow + 3, HY = -33, sh = -27;
  // 흩어지는 뒷자락
  for (let i = 0; i < 6; i++) { const y0 = -26 + i * 4.4, w = 5 + ((i * 5) % 4) * 1.6 + sin(t * 4 + i * 1.7) * 1.8; P.poly([-1, y0 - 3, -4 - w, y0 + 1 + sin(t * 3 + i) * 1.4, -1, y0 + 3], BK[i & 1]); }
  const leg = (x, fx, fy, c) => { const J = joint(x, -16, fx, fy, 9, 8.6, -1); P.cap(x, -16, J[0], J[1], 2.6, 1.8, c); P.cap(J[0], J[1], J[2], J[3], 1.8, 0.9, c); P.cap(J[2], J[3], J[2] + 3, J[3], 0.8, 0.5, c); };
  const st = m === 'reach' ? sin(k) * 6 : 0; leg(-1.5, -5 - st, -0.6 - max(0, -cos(k)) * (m === 'reach' ? 2 : 0), BK[0]); leg(1.5, 4 + st, -0.6 - max(0, cos(k)) * (m === 'reach' ? 2 : 0), BK[1]);
  const claw = (x, y, a, c) => { for (let i = -1; i < 3; i++) P.cap(x, y, x + cos(a + (i - 0.5) * 0.4) * 5.4, y + sin(a + (i - 0.5) * 0.4) * 5.4, 0.9, 0.4, c); };
  const arm = (hx, hy, side, c, ca) => { const J = joint(bow, sh + 1, hx, hy, 11, 11, side); P.cap(bow, sh + 1, J[0], J[1], 2, 1.5, c); P.cap(J[0], J[1], J[2], J[3], 1.5, 1.1, c); claw(J[2], J[3], ca, c); };
  if (m === 'reach') arm(19 + s, -29 - s, 1, BK[0], 0.1); else if (m === 'guard') arm(11, -33, -1, BK[0], -1.2); else if (m === 'pair' || m === 'stand') arm(-9, -14, 1, BK[0], 1.6); else if (m === 'lamp') arm(9, -20, 1, BK[0], .4); else if (m === 'cut') arm(13, -31, -1, BK[0], -.4); else arm(12, -30, 1, BK[0], 0);
  P.seam = BK[3]; P.poly([bow - 5, sh, bow - 2, sh - 2.4, bow + 4, sh - 2, bow + 5.4, sh + 3, 4, -17, 5, -12, 1, -14, -2, -9, -4, -14, -8, -10, -5, -18], BK[1]); P.seam = -1; P.poly([bow + 1, sh - 1, bow + 4.4, sh, 4, -18, 1, -18], BK[2]);
  // 얼굴이 있던 자리
  P.seam = BK[3]; P.poly([HX - 5, HY + 1, HX - 7, HY - 4 + s, HX - 3.4, HY - 4.4, HX - 2, HY - 7.4, HX + 1.4, HY - 5.6, HX + 4, HY - 4, HX + 4.6, HY + 1, HX + 2, HY + 4.6, HX - 2, HY + 4.4], BK[1]); P.seam = -1; P.poly([HX + 0.6, HY - 3.6, HX + 3.4, HY - 3, HX + 3.8, HY + 1, HX + 1.4, HY + 3.4, HX - 0.4, HY], BK[0]);
  if (m === 'reach') arm(20 - s, -22 + s, 1, BK[2], 0.05); else if (m === 'guard') { arm(12, -23, 1, BK[2], -1.4); P.seam = BK[0]; P.poly([12, -40, 15.4, -39, 16.4, -4, 12.4, -3], 0x4a2c34); P.seam = -1; P.poly([14.4, -39, 15.4, -39, 16.4, -4, 15.2, -4], 0xa05a40); for (let i = 0; i < 4; i++) P.line(12, -34 + i * 9, 16, -34 + i * 9, 0x22141c, true); }
  else if (m === 'pair') arm(19, -29 + s * .6, 1, BK[2], 0);
  else if (m === 'stand') { arm(9, -15, 1, BK[2], 1.3); P.cap(9.5, -11, 10.5, -8, 1, 1, 0xfff3e2); }
  else if (m === 'cut') { arm(14, -34, -1, BK[2], -.7); const o = q.snip > 0 ? .04 : .42 + .1 * s, bl = (a, c1, c2) => { const x = 16 + cos(a) * 17, y = -36 + sin(a) * 17; P.poly([15 - sin(a) * 1.8, -36 + cos(a) * 1.8, x, y, 15 + sin(a) * 1.8, -36 - cos(a) * 1.8], c1); P.line(16, -36, x, y, c2); }; bl(-.95 - o, 0x6d6270, 0xc9bdc4); bl(-.95 + o, 0x8a7d88, 0xf6e6c6); P.ell(16, -36, 1.6, 1.6, 0x2a1628); }
  else if (m === 'lamp') { arm(11, -41, -1, BK[2], -1.2); P.line(12, -44, 12, -41, 0x6f5446); P.poly([8, -41, 16, -41, 17, -31, 7, -31], 0x4a2c34); P.e = 1; P.poly([9.4, -39.6, 14.6, -39.6, 15.4, -32.4, 8.6, -32.4], 0xffc45a); P.ell(12, -36, 1.6, 2.6 + .4 * s, 0xfff2c0); P.e = 0; P.line(7, -41, 17, -41, 0xa05a40); P.line(7, -31, 17, -31, 0xa05a40); }
  else { const w = q.wind ?? 0; arm(-8 + w * 24, -40 + w * 8, -1, BK[2], -2.4 + w * 2.4); if (w < 0.5) { P.e = 1; P.ell(-11 + w * 24, -44 + w * 8, 2.6, 2.6, hc[0]); P.ell(-11 + w * 24, -44 + w * 8, 1.4, 1.4, hc[1]); P.e = 0; } }
  // 가슴에 남은 불씨
  if (q.ember !== 0) { P.e = 1; const p = sin(t * 5 + (q.seed || 0)) > 0 ? 1 : 0; P.poly([bow, sh + 2, bow + 2.4, sh + 4.6, bow, sh + 8 + p, bow - 2.4, sh + 4.6], hc[0]); P.ell(bow, sh + 4.8, 1.3, 1.6, hc[1]); P.line(bow + 2, sh + 8, bow + 3, sh + 11, hc[0]); P.line(bow - 2, sh + 2, bow - 3, sh, hc[0]); P.e = 0; }
  P.heart = [P.X(bow, sh + 5) - P.ox, P.Y(bow, sh + 5) - P.oy]; return P;
}
/** 큰 그림자: 못을 박은 날의 지평. 윈치와 여러 손. q: { t, open(0..1 팔을 벌림), hurt, arms, face, spin } */
export function giant(P, q) {
  const t = q.t || 0, op = q.open ?? 0.6, n = q.arms ?? 6; P.frame(q.face || 1, 0, 0, 0, 0, round(sin(t * 1.2) * 1.5)); const hc = [0xff7a2a, 0xffd070, 0xfff2c0], wx = -12, wy = -84, r = 34, sp = q.spin || 0;
  for (let i = 0; i < 14; i++) { const b = sp + i * TAU / 14; P.cap(wx + cos(b) * r, wy + sin(b) * r, wx + cos(b) * (r + 4), wy + sin(b) * (r + 4), 2.6, 1.6, BK[1]); }
  P.ell(wx, wy, r, r, BK[1], false, r - 7); P.ell(wx, wy, r - 1.4, r - 1.4, BK[2], false, r - 3.4); for (let i = 0; i < 7; i++) { const b = sp + i * TAU / 7; P.cap(wx, wy, wx + cos(b) * (r - 5), wy + sin(b) * (r - 5), 2, 1.4, BK[1]); }
  P.hands = []; const arm = (i, front) => { const u = n > 1 ? i / (n - 1) : 0.5, a = -1.15 + u * 2.0 + sin(t * 1.1 + i * 1.9) * 0.06, L = 40 + 16 * op + 4 * sin(i * 2.3), sx = 2, sy = -88 + u * 22, hx = sx + cos(a) * L, hy = sy + sin(a) * L * 0.9, J = joint(sx, sy, hx, hy, 32, 32, i < n / 2 ? -1 : 1), c = front ? BK[2] : BK[i & 1]; P.cap(sx, sy, J[0], J[1], 4.4, 3, c); P.cap(J[0], J[1], J[2], J[3], 3, 1.8, c); for (let g = -2; g < 3; g++) P.cap(J[2], J[3], J[2] + cos(a + g * 0.3) * 9, J[3] + sin(a + g * 0.3) * 9, 1.3, 0.5, c); P.hands.push([P.X(J[2], J[3]) - P.ox, P.Y(J[2], J[3]) - P.oy]); };
  for (let i = 0; i < n; i += 2) arm(i, 0);
  for (let i = 0; i < 9; i++) { const y0 = -86 + i * 9, w = 14 + ((i * 7) % 5) * 5 + sin(t * 2.4 + i * 1.7) * 4; P.poly([-4, y0 - 7, -14 - w, y0 + 5 + sin(t * 2 + i) * 3, -4, y0 + 8], BK[i & 1]); }
  P.poly([-12, -48, 2, -48, -4, -22, -22, 0, -30, 0, -18, -26], BK[0]); P.poly([-6, -48, 12, -48, 18, -24, 26, 0, 36, 0, 36, -3, 30, -4, 27, -26, 14, -50], BK[1]);
  P.seam = BK[3]; P.poly([-18, -92, -6, -102, 12, -100, 20, -88, 16, -64, 14, -44, 20, -30, 6, -36, -2, -22, -8, -36, -22, -24, -16, -48, -20, -70], BK[1]); P.seam = -1; P.poly([6, -98, 15, -94, 18, -84, 13, -60, 5, -60], BK[2]);
  P.seam = BK[3]; P.poly([4, -98, -6, -106, -12, -116, -2, -114, 2, -124, 10, -116, 18, -114, 22, -104, 18, -92, 10, -90], BK[1]); P.seam = -1; P.e = 1; P.poly([9, -108, 22, -106, 21, -103, 9, -104.6], hc[0]); P.poly([12, -107, 21, -105.6, 20, -104, 12, -105.2], hc[1]); P.e = 0;
  for (let i = 1; i < n; i += 2) arm(i, 1);
  P.e = 1; const p = sin(t * 3) * 1.4; P.poly([0, -88 - p, 6, -78, 0, -66 + p, -6, -78], hc[0]); P.poly([0, -84, 3.4, -78, 0, -71, -3.4, -78], hc[1]); P.ell(0, -78, 1.6, 2.6, hc[2]); for (const [a, b, c, d] of [[5, -72, 11, -62], [11, -62, 9, -54], [-5, -84, -11, -92], [4, -86, 9, -92], [-4, -70, -8, -58]]) P.line(a, b, c, d, hc[0]); P.e = 0; P.heart = [P.X(0, -78) - P.ox, P.Y(0, -78) - P.oy]; return P;
}

/* ---------- 정오: 새벽 호의 항해 장치였던 몸. 해시계 고리를 머리 뒤에 두고, 그림자가 없다 */
export const LIME = [0x6a7a10, 0xc8e020, 0xeeff7a];
const N = { w: [0x59606e, 0x98a2ac, 0xd2d9dc, 0xfafcfa], k: [0x0c0c14, 0x1a1c28, 0x30344a, 0x59607a], y: LIME };
const NHEAD = [
  '....KKKKKK.....',
  '..kKKkkkkkKk...',
  '.kKkkkkkkkkkk..',
  '.kkkkkkkkkkkkk.',
  'kkkkkkkkkkkkkk.',
  'kkkwWWkyyyyYYYY',
  'kkkWcWkyyyYYYYY',
  'kkkwWWkkwWWWWW.',
  'kkkkwkkwWWcWWw.',
  '.kkkkk.wwWWWw..',
  '..kkk...www....',
];
const NP = { k: N.k[1], K: N.k[3], w: N.w[2], W: N.w[3], c: N.w[0], y: N.y[1], Y: N.y[2] }, ND = { ...NP, y: N.k[2], Y: N.k[3] };
export function noon(P, q) {
  const t = q.t || 0, m = q.mode || 'idle', hv = m === 'work' || m === 'sit' ? 0 : round(sin(t * 1.7) * 1.4) - 3, dead = q.dim || 0, y = dead ? N.w : N.y, W = N.w, K = N.k; P.frame(q.face || 1, q.a || 0, 0, -20, 0, hv);
  let fn = [5, -1], ff = [-5, -2], hn = [8, -17], hf = [-7, -17]; if (m === 'point') { hn = [16, -32]; hf = [-6, -20]; } else if (m === 'work') { hn = [12, -28]; hf = [11, -22]; fn = [8, 0]; ff = [-8, 0]; } else if (m === 'fly') { fn = [-5, -2]; ff = [-10, -4]; hn = [3, -12]; hf = [-9, -14]; } else if (m === 'talk') { hn = [12, -24 + round(sin(t * 3))]; hf = [-5, -18]; } else if (m === 'sit') { fn = [13, -4]; ff = [9, -2]; hn = [7, -14]; hf = [-6, -12]; }
  const up = m === 'sit' ? 9 : 0, sh = -32 + up, hip = -19 + up, dot = (x, yy, r = 1.2, c = y[2]) => { P.e = dead ? 0 : 1; P.cap(x, yy, x, yy, r, r, c); P.e = 0; };
  // 해시계 고리: 열두 눈금, 맨 위 바늘
  const hx = -1, hy = sh - 7; P.ell(hx, hy, 13.4, 13.4, W[0], false, 11.2); P.ell(hx, hy, 13.4, 13.4, W[3], false, 12.6); for (let i = 0; i < 12; i++) { const b = i * TAU / 12 - PI / 2, on = ((t * 1.5) % 12 | 0) === i; P.e = dead ? 0 : 1; P.cap(hx + cos(b) * 14.8, hy + sin(b) * 14.8, hx + cos(b) * (i % 3 ? 16 : 17.6), hy + sin(b) * (i % 3 ? 16 : 17.6), 0.9, 0.8, y[on ? 2 : 1]); P.e = 0; } P.e = dead ? 0 : 1; P.poly([hx - 1.6, hy - 14, hx + 1.6, hy - 14, hx + 0.4, hy - 23, hx - 0.4, hy - 23], y[2]); P.e = 0;
  // 등에서 나온 굵은 전선 두 가닥
  for (let j = 0; j < 2; j++) { let x = -3 - j * 2, v = sh + 3 + j * 3; for (let i = 0; i < 5; i++) { const d = (q.wind ?? 2.1) + 0.3 * j + sin(t * 3 - i * 0.7 + j) * 0.2, nx = x + cos(d) * 4, ny = v + sin(d) * 4; P.cap(x, v, nx, ny, 1.4, 1.4, i & 1 ? K[2] : W[1]); x = nx; v = ny; } dot(x, v, 1.6, y[1]); }
  P.seam = K[0]; { const J = joint(-2, sh + 3, hf[0], hf[1], 8, 8, 1); P.cap(-2, sh + 3, J[0], J[1], 1.8, 1.6, W[1]); P.cap(J[0], J[1], J[2], J[3], 1.6, 1.3, W[1]); P.cap(J[0], J[1], J[0], J[1], 1.6, 1.6, K[1]); P.cap(J[2], J[3], J[2], J[3], 1.5, 1.5, W[2]); }
  // 다리: 무릎이 뒤로 꺾이고, 발 대신 칼날
  const leg = (h0, ft, b) => { const kx = h0 + (ft[0] - h0) * 0.5 + 3.4, ky = hip + 6.5, ax = ft[0] - 4.4, ay = ft[1] - 7; P.cap(h0, hip, kx, ky, 3, 2.4, W[b ? 2 : 1]); if (b) P.line(h0 + 1, hip - 1, kx + 1, ky - 1, W[3], true); P.cap(kx, ky, ax, ay, 1.7, 1.4, K[2]); dot(kx, ky, 1.5, b ? y[1] : W[1]); P.poly([ax - 2, ay - 2, ax + 2, ay - 2, ax + 0.4, ay + 2, ax + 8.6, ay + 6.4, ax + 8.6, ay + 7.6, ax - 1.6, ay + 5], K[b ? 3 : 1]); P.line(ax, ay + 2, ax + 7, ay + 6, W[b ? 3 : 1], true); };
  leg(-1.6, ff, 0); leg(1.8, fn, 1);
  // 몸: 도자기 갑판과 검은 허리
  P.poly([-2.6, sh + 6, 2.8, sh + 6, 2.6, hip, -2.4, hip], K[1]); P.line(-2, sh + 8, 2, sh + 8, K[3], true); P.line(-2, sh + 10, 2, sh + 10, K[3], true); P.poly([-4.6, sh - 0.5, 5.2, sh - 0.5, 5.6, sh + 4, 3.6, sh + 7.5, -3.4, sh + 7.5, -4.8, sh + 4], W[2]); P.seam = -1; P.poly([0.6, sh, 5, sh, 5.4, sh + 4, 3.4, sh + 7, 1, sh + 7], W[3]); P.poly([-4.6, sh, -2.6, sh, -2.6, sh + 7, -4.6, sh + 4], W[1]); dot(2, sh + 3.6, 1.6, y[2]); P.seam = K[0]; P.poly([-4.4, hip - 3, 4.4, hip - 3, 5, hip + 2, 0, hip + 4, -5, hip + 2], W[2]); P.seam = -1; P.line(-4, hip - 3, 4, hip - 3, W[3], true); P.line(0, hip - 1, 0, hip + 2, W[0], true);
  // 가까운 팔: 공구가 된 굵은 아래팔
  P.seam = K[0]; { const J = joint(1.4, sh + 2.6, hn[0], hn[1], 8, 9, 1), dx = J[2] - J[0], dy = J[3] - J[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l; P.cap(1.4, sh + 2.6, J[0], J[1], 1.7, 1.6, K[2]); P.cap(1.2, sh + 1.6, 1.2, sh + 1.6, 3.2, 3.2, W[3]); P.cap(J[0], J[1], J[2], J[3], 3.4, 2.5, W[2]); P.seam = -1; P.line(J[0], J[1] - 2, J[2], J[3] - 1.6, W[3], true); dot(J[0] + ux * 3, J[1] + uy * 3, 1, y[1]); for (const s of [-1.4, 1.4]) P.cap(J[2] + ux * 2 - uy * s, J[3] + uy * 2 + ux * s, J[2] + ux * 5 - uy * s * 0.6, J[3] + uy * 5 + ux * s * 0.6, 0.8, 0.6, K[2]); dot(J[2] + ux * 2, J[3] + uy * 2, 1); P.hand = [(J[2] + ux * 5) * (q.face || 1), J[3] + uy * 5 + hv]; }
  P.seam = K[0]; P.map(NHEAD, dead ? ND : NP, 0.6, sh - 6, dead ? '' : 'yY'); P.seam = -1; return P;
}

/* ---------- 장마다 다른 큰 그림자 */
const HC = [0xff7a2a, 0xffd070, 0xfff2c0];
const ember = (P, x, y, t, k = 1) => { P.e = 1; const p = sin(t * 3) * 1.4; P.poly([x, y - 10 * k - p, x + 6 * k, y, x, y + 12 * k + p, x - 6 * k, y], HC[0]); P.poly([x, y - 6 * k, x + 3.4 * k, y, x, y + 7 * k, x - 3.4 * k, y], HC[1]); P.ell(x, y, 1.6, 2.6, HC[2]); P.e = 0; P.heart = [P.X(x, y) - P.ox, P.Y(x, y) - P.oy]; };
/** 하유진. 한 팔로 가슴을 감싸고, 다른 팔은 아직 던지는 중. q: { t, wind(0 뒤로 젖힘..1 앞으로), open(0 감쌈..1 드러남), stun, load(손에 든 덩어리) } */
export function thrower(P, q) {
  const t = q.t || 0, w = q.wind ?? 0, op = q.open ?? 0, st = q.stun || 0, dy = round(sin(t * 1.4) * 1.5) + round(st * 9); P.frame(q.face || 1, -0.05 + w * 0.2 + st * 0.22, 0, -20, 0, dy);
  // 불붙은 이불: 등 뒤로 길게 흐른다
  { let x = -6, y = -92; const U = [[x, y]], D = [[x + 2, y + 20]]; for (let i = 1; i <= 7; i++) { const d = 2.7 + 0.16 * i + sin(t * 3 - i * 0.8) * 0.16; x += cos(d) * 11; y += sin(d) * 11 + 3; U.push([x, y]); D.push([x + 3, y + 22 - i * 1.6 + sin(t * 4 + i) * 2]); } for (let i = 0; i < 7; i++) { P.poly([...U[i], ...U[i + 1], ...D[i + 1], ...D[i]], [0x3a1420, 0x4c1a22, 0x5e2224][i % 3]); if (i > 1) { P.e = 1; P.line(D[i][0], D[i][1], D[i + 1][0], D[i + 1][1], i & 1 ? HC[0] : HC[1]); P.e = 0; } } }
  // 치마처럼 흩어지는 아래
  for (let i = 0; i < 8; i++) { const x = -20 + i * 6, h = 30 + 6 * sin(i * 2.1); P.poly([x + 4, -40, x + 14, -40, x + 16 + sin(t * 2 + i) * 4, 0, x + 4 + sin(t * 2.4 + i * 1.3) * 5, -2 - (i % 3) * 3, x - 4, -h * 0.4], BK[i & 1]); }
  P.seam = BK[3]; P.poly([-9, -96, 2, -100, 11, -95, 10, -76, 13, -56, 20, -34, 4, -30, -14, -33, -10, -56, -12, -78], BK[1]); P.seam = -1; P.poly([4, -96, 9, -93, 8, -74, 10, -56, 3, -54], BK[2]);
  // 목도리와 묶은 머리
  { let x = -3, y = -101; for (let i = 0; i < 6; i++) { const d = 2.9 + sin(t * 4 - i * 0.9) * 0.3, nx = x + cos(d) * 6, ny = y + sin(d) * 6; P.cap(x, y, nx, ny, 3 - i * 0.4, 2.6 - i * 0.4, BK[2]); x = nx; y = ny; } }
  P.seam = BK[3]; P.ell(4, -110, 8, 9.4, BK[1]); P.ell(-5, -114, 5.4, 5, BK[1]); P.seam = -1; P.poly([6, -116, 11, -113, 12, -107, 8, -102, 4, -104], BK[0]); P.e = 1; if (st < 0.5) P.line(7, -110, 11, -109, HC[1]); else P.line(7, -108, 10, -107, HC[0]); P.e = 0;
  ember(P, 1, -80, t, 1 + 0.35 * op);
  // 감싼 팔
  { const hx = 6 - op * 24, hy = -78 + op * 34, J = joint(-6, -92, hx, hy, 21, 21, 1); P.seam = BK[3]; P.cap(-6, -92, J[0], J[1], 4.2, 3.2, BK[2]); P.cap(J[0], J[1], J[2], J[3], 3.2, 2.2, BK[2]); for (let g = -2; g < 3; g++) P.cap(J[2], J[3], J[2] + 8 * cos(g * 0.35 + op * 1.4), J[3] + 8 * sin(g * 0.35 + op * 1.4), 1.4, 0.7, BK[2]); P.seam = -1; }
  // 던지는 팔: 몸보다 크다
  { const a = -2.5 + w * 2.6 + st * 1.2, L = 74, sx = 6, sy = -94, hx = sx + cos(a) * L, hy = sy + sin(a) * L * 0.86, J = joint(sx, sy, hx, hy, 40, 40, w < 0.5 ? -1 : 1); P.seam = BK[3]; P.cap(sx, sy, J[0], J[1], 7.4, 6, BK[1]); P.cap(J[0], J[1], J[2], J[3], 6.4, 4.4, BK[2]); P.cap(J[2], J[3], J[2], J[3], 6, 6, BK[2]); P.seam = -1; P.line(sx, sy - 4, J[0], J[1] - 4, BK[3], true); for (let g = -2; g < 3; g++) P.cap(J[2], J[3], J[2] + cos(a + g * 0.42) * 14, J[3] + sin(a + g * 0.42) * 14, 2.2, 0.9, BK[g & 1 ? 1 : 2]); P.throwAt = [P.X(J[2] + cos(a) * 14, J[3] + sin(a) * 14) - P.ox, P.Y(J[2] + cos(a) * 14, J[3] + sin(a) * 14) - P.oy]; }
  return P;
}
/** 서기범. 시계판을 방패처럼 붙들고 버틴다. q: { t, open(0 막음..1 옆으로 밀림), spin, stun } */
export function keeper(P, q) {
  const t = q.t || 0, op = q.open ?? 0, sp = q.spin || 0, dy = round(sin(t * 1.1)); P.frame(q.face || 1, 0, 0, 0, 0, dy);
  // 버티고 선 두 다리, 아래로 흩어지는 옷
  P.poly([-10, -46, 4, -46, -8, -22, -24, 0, -38, 0, -26, -24], BK[0]); P.poly([-4, -46, 14, -46, 22, -24, 30, 0, 44, 0, 44, -4, 36, -5, 32, -28, 18, -48], BK[1]); P.poly([-38, -4, -20, -4, -18, 0, -42, 0], BK[1]);
  for (let i = 0; i < 6; i++) { const y0 = -84 + i * 10, w = 16 + ((i * 7) % 5) * 4 + sin(t * 2.2 + i * 1.7) * 3; P.poly([-6, y0 - 6, -14 - w, y0 + 6 + sin(t * 2 + i) * 3, -6, y0 + 8], BK[i & 1]); }
  P.seam = BK[3]; P.poly([-24, -88, -12, -98, 14, -96, 26, -84, 20, -60, 16, -42, -14, -40, -20, -60], BK[1]); P.seam = -1; P.poly([8, -94, 20, -90, 24, -82, 17, -58, 8, -56], BK[2]);
  for (let i = 0; i < 4; i++) P.line(-14 + i * 3, -90 + i * 12, 10, -86 + i * 12, BK[0], true);
  // 납작한 모자, 숙인 고개
  P.seam = BK[3]; P.ell(9, -104, 9, 9, BK[1]); P.poly([-2, -108, 1, -115, 14, -116, 20, -109, 28, -107, 27, -105, -1, -105], BK[2]); P.seam = -1; P.e = 1; P.line(12, -102, 18, -101, op > 0.5 ? HC[0] : HC[1]); P.e = 0;
  ember(P, 2, -72, t, 1.05 + 0.3 * op);
  // 시계판: 열리면 어깨 위로 밀려 올라간다
  const cx = 20 - op * 44, cy = -66 - op * 34, r = 31; P.seam = BK[0]; for (let i = 0; i < 12; i++) { const b = sp + i * TAU / 12; P.cap(cx + cos(b) * r, cy + sin(b) * r, cx + cos(b) * (r + 4), cy + sin(b) * (r + 4), 3, 2, 0x3a2a34); } P.ell(cx, cy, r, r, 0x2c2028); P.seam = -1; P.ell(cx, cy, r, r, 0x5c4438, true, r - 3); P.ell(cx, cy, r - 5, r - 5, 0x7a5a44, true, r - 6.4); for (let i = 0; i < 12; i++) { const b = i * TAU / 12; P.cap(cx + cos(b) * (r - 9), cy + sin(b) * (r - 9), cx + cos(b) * (r - 11.5), cy + sin(b) * (r - 11.5), i % 3 ? 0.8 : 1.6, i % 3 ? 0.8 : 1.6, 0xd2a878); } P.cap(cx, cy, cx, cy - 17, 1.4, 0.8, 0xe8c496); P.cap(cx, cy, cx, cy - 12, 1.8, 1.2, 0xe8c496); P.cap(cx, cy, cx, cy, 2.4, 2.4, 0xffd676);
  // 붙든 두 손
  const arm = (sx, sy, hx, hy, c, s) => { const J = joint(sx, sy, hx, hy, 26, 26, s); P.seam = BK[3]; P.cap(sx, sy, J[0], J[1], 6, 4.6, c); P.cap(J[0], J[1], J[2], J[3], 4.6, 3.2, c); P.seam = -1; for (let g = 0; g < 4; g++) P.cap(J[2], J[3], J[2] + 5 - g * 0.6, J[3] - 4 + g * 3, 1.6, 1.1, c); }; arm(-14, -88, cx - r + 4, cy - 12, BK[2], -1); arm(16, -86, cx - r + 10, cy + 20, BK[2], 1);
  return P;
}
