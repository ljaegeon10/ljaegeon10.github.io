// Where the game is kept. Signed out: in this browser. Signed in: in the account's own file on the STEMRUSH server
// (game_saves/<account>/haremware.json), with a copy in this browser until the next visit, for when the server is away.
// Two different games are never mixed or silently dropped: the player picks one, and the other stays in haremware.old.
import { Account } from '../account.js';

const GAME = 'haremware', GUEST = 'haremware', MINE = 'haremware.account.', OLD = 'haremware.old', NOTE = 'haremware.note';
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
const drop = (k) => { try { localStorage.removeItem(k); } catch (_) { /* private mode */ } };
const nameNow = () => (Account.signedIn ? Account.name.toLowerCase() : '');
const good = (s) => (s?.v === 1 ? s : null), played = (s) => !!(s && (s.opened || s.done || s.best));

let who = '', seen = '', mine = null, sent = '', timer = 0, busy = '', gone = false, checked = 0;
let where = 'browser';   // 'account', 'waiting' (signed in, the server can't be reached), 'full' (too big for it), 'browser'
let told = () => {};
const at = (w) => { where = w; told(); };
export const status = () => ({ name: Account.signedIn ? Account.name : '', where, dirty: !!mine?.dirty });
export const onStatus = (f) => { told = f; };
export const note = () => { let t = ''; try { t = sessionStorage.getItem(NOTE) || ''; sessionStorage.removeItem(NOTE); } catch (_) { /* fine */ } return t; };
const again = (t) => { gone = true; try { sessionStorage.setItem(NOTE, t); } catch (_) { /* fine */ } location.reload(); };

/** the game to go on with (null: a new one) */
export async function open() {
  if (Account.signedIn && !Account.name) await Account.check();
  who = seen = nameNow();
  if (!who) return good(read(GUEST));
  mine = read(MINE + who); if (!good(mine?.s)) mine = null;
  let cloud; const tip = document.querySelector('#toast'), wait = setTimeout(() => { tip.textContent = '계정에서 게임을 불러오고 있어요.'; tip.classList.add('on'); }, 600);
  try { cloud = await Account.fetchSave(GAME, mine ? 3500 : 6000); checked = Date.now(); } catch (_) {
    if (nameNow() !== who || !mine) { who = ''; mine = null; seen = nameNow(); where = seen ? 'waiting' : 'browser'; return good(read(GUEST)); }   // no copy of the account's game here: play the browser's until the server is back
    where = 'waiting'; later(30000); return mine.s;
  } finally { clearTimeout(wait); tip.classList.remove('on'); }
  if (!good(cloud?.s)) cloud = null;
  if (cloud && mine && mine.id === cloud.id) mine.base = cloud.n;   // the last one sent did arrive
  const guest = good(read(GUEST)); let s = null, from = '';
  if (!cloud) s = mine?.s || null;
  else if (mine?.dirty && mine.base !== cloud.n) s = await choose(cloud.s, mine.s, '이 기기에서 하던 게임');
  else if (mine?.dirty) s = mine.s;
  else s = mine ? { ...cloud.s, vol: mine.s.vol, mute: mine.s.mute } : cloud.s;   // each device keeps its own loudness
  if (guest && !s) { s = guest; from = '이 브라우저에서 하던 게임을 계정으로 옮겼어요.'; }
  else if (played(guest)) s = played(s) ? await choose(s, guest, '이 브라우저에서 하던 게임') : guest;
  sent = cloud ? JSON.stringify(cloud.s) : '';
  mine = { base: cloud?.n || 0, id: cloud?.id || '', dirty: !cloud || JSON.stringify(s) !== sent, s };
  if (!s || write(MINE + who, mine)) drop(GUEST);
  if (from) try { sessionStorage.setItem(NOTE, from); } catch (_) { /* fine */ }
  where = 'account'; if (s && mine.dirty) later(500);
  return s;
}

/** the game as it is now */
export function put(s) {
  if (!who) { write(GUEST, s); return; }
  if (gone) return;
  const json = JSON.stringify(s); mine.s = s; mine.dirty = json !== sent;
  if (keep() && mine.dirty) later(where === 'waiting' ? 30000 : 2500);
}
function keep() {   // another tab of this account may be further on
  const c = read(MINE + who); if (c && c.base > mine.base && !mine.dirty) return false;
  write(MINE + who, mine); return true;
}
function later(ms) { if (!timer) timer = setTimeout(() => { timer = 0; push(); }, ms); }

async function push(look = false) {
  if (!who || gone || busy || !(mine.dirty || look)) return; busy = 'look';
  try {
    const cloud = await Account.fetchSave(GAME); checked = Date.now(); if (gone || busy !== 'look') return;
    if (cloud && mine.id === cloud.id) mine.base = cloud.n;
    if (cloud && cloud.n !== mine.base) { again(mine.dirty ? '' : '다른 곳에서 하던 게임을 이어서 불러왔어요.'); return; }
    if (!cloud) mine.base = 0;
    if (mine.dirty) {
      const json = JSON.stringify(mine.s); busy = 'send'; mine.id = newId(); write(MINE + who, mine);
      await Account.putSave(GAME, { n: mine.base + 1, id: mine.id, at: Date.now(), s: JSON.parse(json) });
      mine.base++; sent = json; mine.dirty = JSON.stringify(mine.s) !== sent; if (!gone) keep();
    }
    at('account');
  } catch (e) { if (!gone) at(e.status === 413 ? 'full' : 'waiting'); } finally { if (busy !== 'left') busy = ''; if (mine.dirty && !gone) later(where === 'account' ? 2500 : 30000); }
}
const newId = () => Math.random().toString(36).slice(2, 12);

/** the page is closing: one last send that may outlive it */
function leave() {
  if (!who || gone || !mine.dirty || busy === 'send' || where !== 'account') return;
  const d = { n: mine.base + 1, id: newId(), at: Date.now(), s: mine.s }; if (JSON.stringify(d).length > 60000) return;
  busy = 'left'; mine.id = d.id; write(MINE + who, mine); Account.putSave(GAME, d, true).catch(() => {});
}
/** store: puts the game as it is now */
export function watch(store) {
  addEventListener('pagehide', () => { store(); leave(); });
  addEventListener('pageshow', (e) => { if (e.persisted) { busy = ''; push(true); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { store(); push(); } else if (Date.now() - checked > 15000) push(true); });
  Account.onChange(() => { if (gone || nameNow() === seen) return; store(); again(Account.signedIn ? '' : '로그아웃했어요. 이제 이 브라우저에 저장돼요.'); });
}
export const signIn = () => Account.open();
export async function signOut() {
  for (let i = 0; i < 50 && busy; i++) await new Promise((r) => setTimeout(r, 100));
  await push(); gone = true; if (mine && !mine.dirty) drop(MINE + who);   // what has not arrived stays here for the next sign-in
  await Account.logout(); again('로그아웃했어요. 이제 이 브라우저에 저장돼요.');
}

/** two games, one place: the player says which goes on */
function choose(a, b, label) {
  const row = (s) => { const n = Math.round(s.credit).toLocaleString('ko-KR'); return `최고 ${Math.round(s.best)}점, 부품 ${s.items.length}개, 동료 ${s.met.length}명, 크레딧 ${n}`; };
  const el = document.querySelector('#pop'); el.className = 'mini';
  el.querySelector('.box').innerHTML = `<div class="gift"><h2>어느 게임을 이어 할까요?</h2><p>계정에는 하나만 저장할 수 있어요.</p><button class="alt" data-k="0">계정에 저장된 게임<small>${row(a)}</small></button><button class="alt" data-k="1">${label}<small>${row(b)}</small></button></div>`;
  el.hidden = false;
  return new Promise((done) => el.querySelectorAll('[data-k]').forEach((x) => { x.onclick = (e) => { e.stopPropagation(); const k = +x.dataset.k; write(OLD, k ? a : b); el.hidden = true; el.querySelector('.box').innerHTML = ''; done(k ? b : a); }; }));
}
