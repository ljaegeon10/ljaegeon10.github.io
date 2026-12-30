// 60보다 빠른 화면(120, 144, 200Hz…)에서 움직임 사이를 채운다. 게임은 언제나 1/60초씩만 움직이고, 그리는 동안만 두 자리의 사이에 세웠다가 되돌린다
const F = ['x', 'y', 'a', 'k', 's', 'v', 't', 'hx', 'hot', 'sa', 'clk'], FAR = [48, 48, .8, 3, 12, .5, .05, 48, .3, 1, .05], N = F.length, DT = 1 / 60;
const each = (G, f) => {
  f(G.cam); f(G.p); if (G.p.pin) f(G.p.pin); if (G.noon) f(G.noon); if (G.boss) f(G.boss); if (G.q) f(G.q); if (G.b) { f(G.b); if (G.b.dad) f(G.b.dad); }
  for (const a of [G.en, G.objs, G.balls, G.parts, G.fx2]) for (let i = 0; i < a.length; i++) f(a[i]);
};
const keep1 = (o) => { const m = o._m || (Object.defineProperty(o, '_m', { value: new Float64Array(N), enumerable: false }), o._m); for (let i = 0; i < N; i++) { const v = o[F[i]]; m[i] = typeof v === 'number' ? v : NaN; } };
/** 틱을 시작할 때: 지금 자리를 적어 둔다 */
export function keep(G) { each(G, keep1); const T = G.p.tr, n = T.length; G._tr = n ? [T[n - 1][0], T[n - 1][1]] : null; }

const back = []; let nb = 0;
const put = (o, k, v) => { const b = back[nb] || (back[nb] = [0, 0, 0]); nb++; b[0] = o; b[1] = k; b[2] = o[k]; o[k] = v; };
let al = 1;
const ease1 = (o) => { const m = o._m; if (!m) return; for (let i = 0; i < N; i++) { const v = o[F[i]], d = v - m[i]; if (d && d < FAR[i] && d > -FAR[i]) put(o, F[i], m[i] + d * al); } };
/** 그리기 바로 앞: u(0…1)만큼 온 자리에 세운다. 화면이 60Hz 로 딱 맞으면 아무것도 늦추지 않는다 */
export function ease(G, u) {
  const live = !G.app?.loop.paused, still = G.n === G._rn; G._rn = G.n; if (live) G._ip = still ? 90 : Math.max(0, (G._ip || 0) - 1);
  const c = G.cam, p = G.p, mc = c._m, mp = p._m, vx = mc ? c.x - mc[0] : 0, px = mp ? p.x - mp[0] : 0; al = live && G._ip > 0 ? u : 1;
  if (al < 1 && mc) { put(G, 't', G.t - DT * (1 - al)); each(G, ease1); const T = p.tr, n = T.length, q = G._tr; if (n > 1 && q) { const h = T[n - 1], dx = h[0] - T[n - 2][0], dy = h[1] - T[n - 2][1]; if ((h[0] !== q[0] || h[1] !== q[1]) && Math.abs(dx) + Math.abs(dy) < 60) { put(h, 0, h[0] - dx * (1 - al)); put(h, 1, h[1] - dy * (1 - al)); } } }
  // 화면이 주인공을 따라 흐르는 동안은 주인공이 점 하나씩 떨지 않게, 화면의 소수점을 주인공에 맞춘다
  G._lk = (G._lk || 0) + (((Math.abs(px) > .25 && Math.abs(vx - px) < Math.abs(px) * .4) ? 1 : 0) - (G._lk || 0)) * .15; if (G._lk > .01) put(c, 'x', c.x + (Math.round(p.x) - p.x) * G._lk);
}
/** 다 그린 뒤: 제자리로 */
export function undo() { while (nb > 0) { const b = back[--nb]; b[0][b[1]] = b[2]; b[0] = 0; } }
