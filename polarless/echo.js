// 어제의 나: 단계마다 가장 빨랐던 길을 적어 두었다가, 다음에 올 때 그림자로 함께 달리게 한다
import * as M from './art/people.js';
const BASE = 'polarless1_e', STEP = 5, HZ = 60 / STEP, N = 6, MAX = HZ * 150, MODE = ['idle', 'run', 'jump', 'fall', 'swing', 'slash', 'throw', 'kneel'], TAU = Math.PI * 2;
let KEY = BASE, all = null; const book = () => { if (!all) { try { all = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { all = {}; } } return all; };
const pack = (a) => { const b = new Uint8Array(Int16Array.from(a).buffer); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const open = (s) => { const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return new Int16Array(b.buffer); };
export const forget = (guest) => { if (!guest || KEY === BASE) all = {}; try { localStorage.removeItem(guest ? BASE : KEY); } catch { /* 저장이 막힌 창 */ } };
/** 계정마다 따로 적는다. 이 브라우저에서 하던 것을 계정으로 옮길 때는 길도 옮긴다 */
export const bookOf = (who) => { KEY = who ? BASE + '.' + who : BASE; all = null; };
export const bookTo = () => { if (KEY === BASE) return; try { const g = JSON.parse(localStorage.getItem(BASE)); if (g) { all = { ...g, ...book() }; localStorage.removeItem(BASE); localStorage.setItem(KEY, JSON.stringify(all)); } } catch { /* 저장이 막힌 창 */ } };
/** 단계를 시작할 때: 새 줄을 긋고, 지난 줄이 있으면 꺼낸다 */
export function echoBegin(G) { G.rec = []; G.recN = 0; G.echo = null; if (G.S.tr) { G.rec = null; return; } const s = G.save.set.echo !== false && !G.S.boss && book()[G.S.i]; if (s) try { G.echo = open(s); } catch { G.echo = null; } }
export function echoTick(G) { if (G.sim || !G.rec || G.recN++ % STEP || G.rec.length >= MAX * N) return; const p = G.p, o = G.lo || {}, q = p.pin; G.rec.push(Math.round(p.x), Math.round(p.y), Math.max(0, MODE.indexOf(o.mode)) | (p.f < 0 ? 8 : 0) | (o.blue ? 16 : 0), Math.round((o.a || 0) * 1000), q ? Math.round(q.x) : 0, q ? Math.round(q.y) : 0); }
/** 단계를 마칠 때: 더 빨랐으면 새 길을 남긴다. 지난 기록과 견준 한 줄을 돌려준다 */
export function echoEnd(G, prev) {
  const t = G.t1, i = G.S.i, b = book(); if (G.rec && !G.S.boss && G.rec.length && G.rec.length < MAX * N && (!prev || t < prev || !b[i])) { b[i] = pack(G.rec); try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { delete b[i]; } } G.rec = null;
  if (!prev) return ''; const d = prev - t; return `${t.toFixed(1)}초 · ` + (Math.abs(d) < .05 ? '어제의 나와 나란히 왔다' : `어제의 나보다 ${Math.abs(d).toFixed(1)}초 ${d > 0 ? '빨랐다' : '늦었다'}`);
}
/** 반쯤 비치는 그림자로 그린다. 적과 헷갈리지 않게 한 칸 걸러 비워 둔다 */
export function drawEcho(G, r) {
  const e = G.echo; if (!e) return; const n = e.length / N, u = G.t1 * HZ, i = Math.min(n - 1, u | 0), j = Math.min(n - 1, i + 1), A = i * N, B = j * N; if (u > n + 6) return; let k = u - i; if (Math.hypot(e[B] - e[A], e[B + 1] - e[A + 1]) > 110) k = 0; const x = e[A] + (e[B] - e[A]) * k, y = e[A + 1] + (e[B + 1] - e[A + 1]) * k; if (Math.abs(x - G.cam.x - G.W / 2) > G.W / 2 + 60 || Math.hypot(x - G.p.x, y - G.p.y) < 14) return;
  const P = G.P, m = e[A + 2], f = m & 8 ? -1 : 1, mode = MODE[m & 7]; let d = (e[B + 3] - e[A + 3]) / 1000; d = ((d + Math.PI) % TAU + TAU) % TAU - Math.PI; P.clear(); M.hero(P, { mode, t: G.t, face: f, a: e[A + 3] / 1000 + d * k, k: x / 62, wind: mode === 'run' ? 3 : 2.5, hot: 0, len: 5, wheel: true });
  P.tint(0x1a0f20, .9); P.rim(-1, -1, 0xfff3e2, .75, .35); const { c, w } = P; for (let q = 0; q < c.length; q++) if (((q % w) + (q / w | 0)) & 1) c[q] = -1;
  if (e[A + 4] && (m & 7) === 4) { const L = r.batch; L.style(G.rs); L.line(e[A + 4], e[A + 5], x + (P.hand[0] || 0), y + (P.hand[1] || -40), 1, m & 16 ? 0x6f9ab8 : 0x8a7484); } P.draw(r, x, y, .395);
}
