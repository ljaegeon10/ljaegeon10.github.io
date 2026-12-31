// 진행 저장. 로그인하면 게임 라이브러리의 계정(STEMRUSH 계정)에, 로그인하지 않았을 때만 이 브라우저에 둔다.
// 계정마다 사본을 하나 남겨 서버가 꺼져 있을 때 쓰고, 다시 연결되면 합쳐서 보낸다. 합칠 때는 더 나아간 쪽을 남기므로 묻지 않는다
import { STAGES } from './stages.js';
import { forget, bookOf, bookTo } from './echo.js';
const GAME = 'polarless', GUEST = 'polarless1', MINE = 'polarless.account.', SKIP = 'polarless.skip', DEV = 'polarless.device', V = 3;
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장이 막힌 창 */ } }, drop = (k) => { try { localStorage.removeItem(k); } catch { /* 저장이 막힌 창 */ } };
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; return e; }, esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const SAVECSS = `
.pl .main .who{position:absolute;right:calc(var(--cl,0px)*var(--z,1) + 8*var(--px));top:calc(var(--ct,0px)*var(--z,1) + 6*var(--px));min-height:max(36px,calc(16*var(--px)));padding:0 calc(5*var(--px));background:#0b071299;color:#d8baf3;font-size:inherit;line-height:inherit;text-shadow:none;max-width:60%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block}.pl .main .who:is(:hover,:focus){background:#54305a;color:#fff3e2}.pl .main .who.bad{color:#ffb464}.pl .main :is(.who)::before{content:none!important}.pl .main:is(.gate,.busy) .who{visibility:hidden}.pl .main .who~.warn{top:calc(34*var(--px))}.pl .lv.ask b{white-space:nowrap;min-width:6em}
.pl .set .acc{justify-self:start;color:#ffb464;overflow-wrap:anywhere}`;
/* ---- 저장의 모양 */
/** 예전 번호로 된 저장을 지금 단계 번호로 옮긴다 */
export function migrate(raw, wipe = forget) {
  const s = { at: 0, best: {}, tags: {}, ...raw }, v0 = s.v; if (v0 >= V) return s;
  const move = (f) => { const B = {}, T = {}; for (const [i, x] of Object.entries(s.best)) { const j = f(+i); if (j !== undefined) B[j] = x; } for (const [q, x] of Object.entries(s.tags)) { const [i, n] = q.split(':'), j = f(+i); if (j !== undefined) T[`${j}:${n}`] = x; } s.best = B; s.tags = T; };
  if (raw && (v0 === undefined || v0 < 2)) { const M = { 2: 3, 3: 4, 4: 5, 5: 6, 6: 2 }; move((i) => M[i] ?? i); }
  if (raw) { /* 여섯 장이던 저장을 여덟 장의 번호로 옮긴다 */ const M = [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,48,55,54,62,56,57,58,67,60,68,69,70,71,72,73,74,75,76,77,78], go = (i) => (i >= M.length ? STAGES.length : Math.min(...M.slice(i))); move((i) => M[i]); if (s.at) s.at = go(s.at); if (s.cur) s.cur = go(s.cur); delete s.run; /* 한숨에 기록은 길이가 달라져 새로 잰다 */ wipe(); }
  s.v = V; return s;
}
const least = (a, b) => (a && b ? Math.min(a, b) : a || b);
/** 두 저장을 합친다: 더 나아간 단계, 더 빠른 기록, 주운 이름표 모두. 지금 있는 자리와 난이도는 나중에 한 쪽을 따른다 */
export function merge(a, b) {
  if (!a || !b) return a || b; const [n, o] = (a.ts || 0) >= (b.ts || 0) ? [a, b] : [b, a], s = { ...o, ...n, at: Math.max(a.at || 0, b.at || 0), tags: { ...o.tags, ...n.tags }, best: { ...o.best } };
  for (const [i, x] of Object.entries(n.best || {})) s.best[i] = least(x, s.best[i]); if (a.done || b.done) s.done = a.done || b.done; const r = least(a.run, b.run); if (r) s.run = r; if (a.tn || b.tn) s.tn = Math.max(a.tn || 0, b.tn || 0); s.set = { ...o.set, ...n.set }; return s;
}
const sorted = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.keys(o).sort().map((k) => [k, sorted(o[k])])) : o);
const pack = (s) => ({ ...s, set: { lv: s.set?.lv ?? 1 } }); // 소리 크기와 버튼 자리는 기기마다 다르니 보내지 않는다
const text = (s) => { const { ts, ...q } = pack(s || {}); return JSON.stringify(sorted(q)); }, prog = (s) => JSON.stringify(sorted({ at: s.at || 0, best: s.best || {}, tags: s.tags || {}, done: s.done || 0, run: s.run || 0 }));
const played = (s) => !!(s && (s.at || s.done || Object.keys(s.best || {}).length || Object.keys(s.tags || {}).length)), full = (d) => (d && d.s && typeof d.s === 'object' ? d : null);
const far = (s) => { const i = Math.min(s.at || 0, STAGES.length - 1), n = Object.keys(s.tags || {}).length; return `${s.done ? '결말까지 봄' : `${STAGES[i].ch + 1}-${STAGES.slice(0, i + 1).filter((q) => q.ch === STAGES[i].ch).length} ${STAGES[i].name}까지`}, 이름표 ${n}개`; };
/* ---- 어디에 저장하고 있는가 */
let A = null, G = null, who = '', mine = null, last = '', sent = '', moved = 0, where = 'browser', busy = 0, left = 0, timer = 0, again = 0, checked = 0, asking = 0;
const now = () => (A?.signedIn ? String(A.name || '').toLowerCase() : ''), newId = () => Math.random().toString(36).slice(2, 12), keep = () => write(MINE + who, mine), atMain = () => G?.sc === 'title' && !G.shut && !G.busy && !asking && G.ov?.isConnected && G.ov.classList.contains('main') && !G.ov.classList.contains('busy') && !document.querySelector('.acct-back');
const at = (w) => { where = w; chip(); };
const SAY = { account: '진행이 계정에 저장되고 있다', waiting: '계정 서버에 연결되지 않는다. 연결될 때까지 이 기기에 보관한다', full: '저장이 너무 커서 계정에 보내지 못했다. 이 기기에 보관하고 있다', newer: '더 새로운 게임에서 저장한 진행이 있다. 이 창을 새로고침하면 이어진다', browser: '지금은 이 브라우저에만 저장된다. 로그인하면 계정에 저장된다' };
const state = () => (now() ? (who === now() || where === 'newer' ? where : 'waiting') : 'browser');
/** 소리 크기, 전체 화면, 화면 버튼 자리는 이 기기의 것을 쓴다 */
const dress = (s) => { const d = read(DEV); if (!d) return s; return { ...(s || { v: V }), set: { ...s?.set, ...d } }; };
const pull = async (ms) => { try { const d = full(await A.fetchSave(GAME, ms)); checked = Date.now(); return d; } catch { return undefined; } }; // 못 가져오면 undefined, 비어 있으면 null
/** 이 계정의 사본과 서버의 것을 합쳐 둔다. 아직 그 계정으로 바꾸지는 않는다 */
async function look(w, ms) {
  const c = read(MINE + w), m = c?.s ? c : null, d = await pull(ms); if (now() !== w || (d === undefined && !m)) return null; if (d?.s.v > V) { where = 'newer'; return null; }
  const s = d ? (m && m.id === d.id ? m.s : merge(m?.s, migrate(d.s))) : m?.s; return { on: d === undefined ? 'waiting' : 'account', sent: d ? text(d.s) : '', mine: { s: s || null, id: d?.id || m?.id || '', n: d?.n || 0, dirty: +!!s && +(!d || text(s) !== text(d.s)) } };
}
const enter = (w, r) => { who = w; bookOf(w); if (r) { mine = r.mine; where = r.on; sent = r.sent; last = text(mine.s); keep(); if (mine.dirty) later(800); } else { mine = null; where = 'browser'; } };
/** 게임을 만들기 전에: 로그인했다면 계정의 진행을 먼저 가져온다 */
export async function openSave(o) {
  if (!o.page || !o.home) return; if (!read(DEV)) { const q = read(GUEST)?.set; if (q) { const { lv, easy, ...d } = q; write(DEV, d); } }
  try { A = (await import(new URL(o.home + 'account.js', location.href).href)).Account; } catch { A = null; return; }
  if (A.signedIn && !A.name) await Promise.race([A.check(), new Promise((f) => setTimeout(f, 2500))]); const w = now(); if (w) { const r = await look(w, read(MINE + w)?.s ? 2000 : 3500); if (r) enter(w, r); else if (where !== 'newer') where = 'waiting'; }
  A.onChange(() => { chip(); settle(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { G?.store(); push(); } else if (Date.now() - checked > 15000) push(1); }); addEventListener('pageshow', (e) => { if (e.persisted) { left = busy = 0; push(1); } }); addEventListener('pagehide', () => { G?.store(); leave(); }); addEventListener('online', () => push(1));
}
/** 지금 이어 갈 저장 */
export const take = () => dress(who ? mine.s : read(GUEST));
/** 저장한다. 바뀐 것이 있으면 잠시 모았다가 계정으로 보낸다 */
export function put(s) {
  if (A) { const { lv, ...d } = s.set || {}; write(DEV, d); } if (!who) { if (A) s.ts = Date.now(); write(GUEST, s); return; }
  const t = text(s), same = t === last; mine.s = s; last = t; if (!same) { s.ts = Date.now(); mine.dirty = +(t !== sent); } keep(); if (mine.dirty) later(2500);
}
function later(ms) { if (!timer) timer = setTimeout(() => { timer = 0; push(); }, ms); }
async function push(see = 0) {
  if (!A || !who || busy || left || now() !== who || !(mine.dirty || see)) return; const w = who; busy = 1;
  try {
    const d = full(await A.fetchSave(GAME)); checked = Date.now(); if (who !== w || now() !== w) return; if (d?.s.v > V) { at('newer'); return; }
    if (d && d.id !== mine.id) { const m = merge(mine.s, migrate(d.s)); sent = text(d.s); if (text(m) !== text(mine.s)) taken(m); mine.id = d.id; last = text(mine.s); mine.dirty = +(last !== sent); } else if (!d) { sent = ''; mine.dirty = +!!mine.s; } mine.n = d?.n || 0;
    if (mine.dirty) { const s = pack(mine.s), t = text(s), id = newId(); await A.putSave(GAME, { n: mine.n + 1, id, at: Date.now(), s }); if (who !== w) return; mine.id = id; mine.n++; sent = t; mine.dirty = +(text(mine.s) !== t); }
    keep(); at('account');
  } catch (e) { if (who === w) at(e.status === 413 ? 'full' : 'waiting'); } finally { busy = 0; if (who && who === now() && mine?.dirty && where !== 'newer') later(where === 'account' ? 2500 : 30000); }
}
/** 다른 기기에서 더 나아갔다. 처음 화면이면 바로 바꾸고, 놀고 있으면 지금 자리는 그대로 두고 기록만 합친다 */
function taken(m) { if (atMain()) { mine.s = m; G.adopt(dress(m)); again_(); return; } if (G?.save) { const { cur, stat, set, ...q } = m; Object.assign(G.save, q); mine.s = G.save; } else mine.s = m; }
const again_ = () => { G.ov.remove(); G.title(); };
/** 창이 닫힌다: 보내지 못한 것을 마지막으로 한 번 보낸다 */
function leave() { if (!A || !who || busy || !mine?.dirty || where !== 'account' || now() !== who) return; const d = { n: mine.n + 1, id: newId(), at: Date.now(), s: pack(mine.s) }; if (JSON.stringify(d).length > 60000) return; left = 1; A.putSave(GAME, d, true).catch(() => {}); }
/** 처음 화면이 뜰 때마다: 로그인이 바뀌었으면 그 계정으로 옮기고, 이 브라우저에 하던 것이 있으면 계정으로 옮긴다 */
export async function settle(g) {
  if (g) G = g; if (!A || !G) return; chip(); if (!atMain()) return; const w = now();
  if (w !== who) {
    if (!w) { if (mine && !mine.dirty) drop(MINE + who); enter('', null); G.adopt(dress(read(GUEST))); again_(); return; }
    const r = await look(w, 6000); if (now() !== w || who === w) return; if (!r) { chip(); clearTimeout(again); if (where !== 'newer') again = setTimeout(settle, 20000); return; } if (!atMain()) { clearTimeout(again); again = setTimeout(settle, 1500); return; }
    enter(w, r); G.adopt(dress(mine.s)); again_(); return;
  }
  const raw = who && where === 'account' ? read(GUEST) : null, q = played(raw) ? migrate(raw, () => forget(1)) : null; if (!q) return;
  const join = () => { const m = merge(mine.s, q); bookTo(who); drop(GUEST); G.adopt(dress(m)); G.store(); push(); };
  if (!played(mine.s)) { join(); moved = 1; again_(); return; } if (prog(merge(mine.s, q)) === prog(mine.s)) { drop(GUEST); return; } const key = who + ':' + (q.ts || 0) + ':' + q.at; if (read(SKIP) === key) return;
  asking = 1; G.ov.remove(); const v = G.ov = el('div', 'ov wide', `<h2>이 브라우저에 하던 게임이 있다</h2><p>계정: ${far(mine.s)}<br>이 브라우저: ${far(q)}</p><div class="lv ask"></div>`), add = (t, s, f) => { const b = el('button', '', `<b>${t}</b><small>${s}</small>`); b.type = 'button'; b.onclick = () => { f(); asking = 0; v.remove(); G.title(); }; v.lastChild.append(b); return b; };
  add('합치기', `더 나아간 단계와 더 빠른 기록을 모아 ${esc(A.name)} 계정에 저장한다`, join).focus({ preventScroll: true }); add('그대로 두기', '다른 사람이 하던 것이라면 그대로 둔다. 로그아웃하면 다시 보인다', () => write(SKIP, key)); G.host.append(v);
}
/* ---- 처음 화면 오른쪽 위의 계정 */
function chip() {
  const v = G?.ov; if (!A || !v?.classList.contains('main')) return; let b = v.querySelector('.who'); if (!b) { b = el('button', 'who'); b.type = 'button'; b.addEventListener('focus', () => { const d = v.querySelector('.desc'); v.querySelector('.list .on')?.classList.remove('on'); if (d) d.textContent = b.dataset.say; }); b.addEventListener('pointerenter', () => b.focus({ preventScroll: true })); b.onclick = () => (now() ? panel() : signIn()); v.insertBefore(b, v.querySelector('.warn')); }
  const s = state(); b.textContent = now() ? A.name : '로그인'; b.dataset.say = moved ? '이 브라우저에서 하던 진행을 계정으로 옮겼다' : SAY[s]; b.classList.toggle('bad', !!now() && s !== 'account'); if (moved || document.activeElement === b) v.querySelector('.desc').textContent = b.dataset.say; moved = 0;
}
async function signIn() { if (G.busy) return; await A.open('login'); settle(); if (atMain()) G.ov.querySelector('.list').firstChild?.focus({ preventScroll: true }); }
function panel() {
  G.ov.remove(); const v = G.ov = el('div', 'ov wide', `<h2>${esc(A.name)}</h2><p>${SAY[state()]}</p>${who !== now() ? '' : `<p>${played(mine.s) ? far(mine.s) : '아직 시작하지 않았다'}</p>`}`), back = () => { v.remove(); G.title(); }, add = (t, f) => { const b = el('button', '', t); b.type = 'button'; b.onclick = f; v.append(b); return b; };
  add('로그아웃', async (e) => { e.target.disabled = true; G.store(); for (let i = 0; i < 40 && busy; i++) await new Promise((f) => setTimeout(f, 100)); await push(); await A.logout(); back(); }); const b = add('돌아가기', back); b.dataset.back = 1; G.host.append(v); b.focus({ preventScroll: true });
}
/** 설정 화면의 한 줄 */
export const saveRow = () => (A ? el('span', 'acc', now() ? esc(A.name) + ' 계정' : '이 브라우저') : null);
export const saveSay = () => SAY[state()];
