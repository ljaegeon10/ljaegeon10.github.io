// 플레이 기록: 어디서 얼마나 걸렸고 어디서 떨어지고 맞았는지. 이 브라우저에만 남고 어디로도 보내지 않는다.
// 설정의 '플레이 기록 복사'를 누른 사람만 글로 꺼낼 수 있다
const KEY = 'polarless1_log', MAX = 400; let A = null, S = null, n = 0;
const read = () => { if (A) return A; try { A = JSON.parse(localStorage.getItem(KEY)) || []; } catch { A = []; } return A; };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(A)); } catch { /* 저장이 막힌 창 */ } };
const mmss = (s) => `${Math.floor(s / 60)}분 ${String(Math.round(s % 60)).padStart(2, '0')}초`;
export function logGo(G, m, i = G.S.i) { if (G.sim || G.dev || G.devE) { S = null; return; } read(); S = { i, m, t: 0, f: [], h: [], r: G.stat.rel, d: G.stat.dawn, c: G.stat.cut, x: 0, day: Date.now(), z: G.easy ? 1 : 0 }; S.r0 = S.r; S.d0 = S.d; S.c0 = S.c; A.push(S); if (A.length > MAX) A.shift(); n = 0; }
export function logTick(G, dt) { if (!S || G.sim) return; S.t += dt; if (++n % 300 === 0) { S.x = Math.round(G.p.x); S.r = G.stat.rel; S.d = G.stat.dawn; S.c = G.stat.cut; keep(); } }
export function logAt(G, k) { if (S && k === 'skip') S.sk = 1; else if (S && k === 'tap') S.tp = (S.tp || 0) + 1; else if (S && !G.sim && S[k].length < 60) S[k].push(Math.round(G.p.x)); }
export function logEnd(G) { if (!S || G.sim) return; S.ok = 1; S.r = G.stat.rel; S.d = G.stat.dawn; S.c = G.stat.cut; keep(); S = null; }
export function logText() {
  read(); if (!A.length) return ''; const by = new Map(); for (const e of A) { const key = e.i + e.m, q = by.get(key) || { i: e.i, m: e.m, t: 0, v: 0, f: [], h: [], r: 0, d: 0, c: 0, ok: 0, z: 0, sk: 0, tp: 0 }; q.t += e.t; q.v++; q.f.push(...e.f); q.h.push(...e.h); q.r += e.r - e.r0; q.d += e.d - e.d0; q.c += e.c - e.c0; q.ok |= e.ok || 0; q.z |= e.z; q.sk |= e.sk || 0; q.tp += e.tp || 0; by.set(key, q); }
  const L = [...by.values()].sort((a, b) => a.i - b.i), T = L.reduce((s, q) => s + q.t, 0), last = A[A.length - 1], xs = (a) => a.length ? `${a.length}번 (${a.slice(0, 12).join(', ')}${a.length > 12 ? ' …' : ''})` : '0번';
  return [`폴라리스 플레이 기록`, `모두 ${mmss(T)}, 지나온 단계 ${L.filter((q) => q.ok && q.i >= 0).length}개`, last.ok ? '' : `마지막으로 멈춘 곳: ${last.m}, 가로 ${last.x}, ${mmss(last.t)}째`, '', ...L.map((q) => `${q.m}: ${mmss(q.t)}${q.v > 1 ? `, ${q.v}번 들어감` : ''}${q.ok ? '' : ', 못 지나감'}${q.sk ? ', 건너뜀' : ''}${q.tp ? `, 말 넘김 ${q.tp}번` : ''}${q.z ? ', 쉬움' : ''} / 떨어짐 ${xs(q.f)} / 맞음 ${xs(q.h)} / 놓기 ${q.r}, 파랑 ${q.d} / 벤 그림자 ${q.c}`)].filter((q, i) => q || i === 3).join('\n');
}
