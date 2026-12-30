// 늦은 나: 폴라리스 안에서는 그림자가 발에서 떨어져, 네 초 뒤에서 내가 한 일을 그대로 되풀이한다.
// 밟았던 판을 다시 밟고, 돌렸던 톱니를 다시 돌리고, 쳤던 종을 다시 치고, 지나간 자리의 그림자를 벤다
import * as M from './art/people.js';
const LATE = 4, STEP = 3, F = 13, MODE = ['idle', 'run', 'jump', 'fall', 'swing', 'slash', 'throw', 'kneel'], TAU = Math.PI * 2;
const len = (G) => Math.round((G.S.lag || LATE) * 60 / STEP);
/** hunt인 단계에서는 한 걸음 떼는 순간부터 뒤쫓는다. 닿으면 붙들린다 */
export function lateBegin(G) { G.lt = G.S.late ? new Float32Array((len(G) + 1) * F) : null; G.lh = G.S.hunt ? -1 : 0; G.lme = null; }
/** 한 틱: 지금의 나를 적고, 네 초 전의 나를 꺼낸다 */
export function lateTick(G) {
  const a = G.lt; if (!a || G.boss) { G.lme = null; return; } const p = G.p, N = len(G); if (G.lh < 0) { if (Math.abs(p.vx) < 60 && !p.pin) return; G.lh = 0; } const h = G.lh++, L = N + 1; if (h % STEP === 0) { const i = (h / STEP % L) * F, q = p.pin; a[i] = p.x; a[i + 1] = p.y; a[i + 2] = p.f; a[i + 3] = p.pin ? 4 : p.fly > 0 || p.hook ? 5 : !p.on ? (p.vy < 0 ? 2 : 3) : Math.abs(p.vx) > 24 ? 1 : 0; a[i + 4] = q ? q.x : 0; a[i + 5] = q ? q.y : 0; a[i + 6] = q && q.n <= 0 && q.o ? G.objs.indexOf(q.o) + 1 : 0; a[i + 7] = q ? p.w || 0 : 0; a[i + 8] = p.on ? 1 : 0; a[i + 9] = p.fly > 0 || p.hook || (q && Math.hypot(p.vx, p.vy) > 230) ? 1 : 0; a[i + 10] = Math.hypot(p.vx, p.vy); a[i + 11] = p.k; a[i + 12] = Math.atan2(p.vy, Math.abs(p.vx) + 1); }
  const u = h / STEP - N; if (u < 0) { G.lme = null; return; } const i0 = Math.floor(u), k = u - i0, A = (i0 % L) * F, B = ((i0 + 1) % L) * F, far = Math.hypot(a[B] - a[A], a[B + 1] - a[A + 1]) > 80, kk = far ? 0 : k;
  G.lme = { x: a[A] + (a[B] - a[A]) * kk, y: a[A + 1] + (a[B + 1] - a[A + 1]) * kk, f: a[A + 2], m: a[A + 3], px: a[A + 4], py: a[A + 5], o: a[A + 6] - 1, w: a[A + 7], on: a[A + 8], sl: a[A + 9], v: a[A + 10], k: a[A + 11], va: a[A + 12] };
  if (G.S.hunt && p.inv <= 0 && !(p.blue && p.fly > 0) && Math.hypot(p.x - G.lme.x, p.y - G.lme.y) < 19) { G.tip('hunt', '멈추면, 조금 전의 내가 나를 붙든다.'); G.hurt(1, Math.sign(p.vx) || 1); }
}
export function drawLate(G, r) {
  const e = G.lme; if (!e || Math.abs(e.x - G.cam.x - G.W / 2) > G.W / 2 + 60) return; const P = G.P, mode = MODE[e.m], o = { mode, t: G.t, face: e.f || 1, k: e.k, wind: 2.6, hot: 0, len: 6 }; if (e.m === 4) { const a = Math.atan2(e.y - 26 - e.py, e.x - e.px) - Math.PI / 2; o.a = (((e.f || 1) * a + Math.PI) % TAU + TAU) % TAU - Math.PI; } else if (e.m === 5) o.a = Math.min(2.3, Math.max(.3, e.va + 1.3));
  P.clear(); M.hero(P, o); P.tint(0x0b0712, .95); const hunt = G.S.hunt; P.rim(-1, -1, e.sl || hunt ? 0xff8c2e : 0xb8a0e0, hunt ? 1 : .85, .4); if (e.m === 4) { const L = r.batch; L.style(G.rs); L.line(e.px, e.py, e.x + (P.hand[0] || 0), e.y + (P.hand[1] || -40), 1, 0x82466a); } P.draw(r, e.x, e.y, .393); r.addLight({ x: e.x, y: e.y - 24, radius: hunt ? 70 : 44, color: hunt ? [1, .4, .15] : [.6, .45, 1], intensity: hunt ? .8 : .35, soft: true });
}
