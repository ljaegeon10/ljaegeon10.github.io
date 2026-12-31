// 처음 화면: 첫 입력에 줄이 당겨지며 제목을 가른다(그 입력으로 전체 화면도 켠다). 메뉴는 화살표, 마우스, 게임패드 모두로 고른다
import { LAY } from './art/title.js';
import { letters } from './art/logo.js';
import { settle } from './save.js';
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; return e; }, wait = (ms) => new Promise((f) => setTimeout(f, ms));
const INK = '#0c162b', ring = (u) => [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 2]].map(([x, y]) => `calc(${u}*${x}) calc(${u}*${y}) 0 ${INK}`).join(','), edge = (u) => `0 ${u} 0 ${INK}`;
/* --px = 게임의 점 하나. 처음 화면의 글자와 여백은 모두 그 점의 배수다 */
export const FRONT = `
.pl .main{display:block;padding:0;background:none;zoom:1;font-size:calc(12*var(--px));line-height:calc(16*var(--px));text-shadow:${edge('var(--px)')}}
.pl .main h1{position:absolute;left:calc(var(--lx,34)*var(--px));top:calc(var(--ly,12)*var(--px));width:calc(var(--lw,340)*var(--px));height:calc(var(--lh,111)*var(--px));font-size:0}.pl .main h1 canvas{cursor:inherit;touch-action:auto}.pl .main h1.whole canvas:not(:first-child),.pl .main h1:not(.whole) canvas:first-child{visibility:hidden}
.pl .main .list{position:absolute;left:calc(var(--mx,40)*var(--px));top:calc(var(--my,130)*var(--px));display:grid;justify-items:start;column-gap:calc(26*var(--px))}.pl .main.two .list{grid-template-rows:repeat(4,auto);grid-auto-flow:column}
.pl .main .list :is(button,a){font-size:inherit;line-height:inherit;min-height:calc(16*var(--px));padding:0 calc(6*var(--px)) 0 0;color:#8fa3bf;background:none;text-shadow:inherit;white-space:nowrap}.pl .main.dawn .list :is(button,a){color:#e6f2f8}.pl:not(.por) .main.dawn :is(.list,.any,.any small){text-shadow:0 var(--px) 0 #ffffffb0;color:#1f5f95}.pl:not(.por) .main.dawn .any,.pl:not(.por) .main.dawn .list :is(button,a){color:#17466f}.pl:not(.por) .main.dawn .list :is(button,a).on{color:#a3240c}
.pl .main .list .on{color:#fff3e2}
.pl .main .desc{position:absolute;left:calc(var(--mx,40)*var(--px));right:calc(12*var(--px));bottom:calc(8*var(--px));max-width:none;margin:0;font-size:inherit;color:#ffb878;text-shadow:${ring('var(--px)')}}
.pl .main .any{position:absolute;left:calc(var(--mx,40)*var(--px));top:calc(var(--my,140)*var(--px));min-height:0;padding:0;display:block;text-align:left;background:none;color:#fff3e2;font-size:inherit;line-height:inherit;text-shadow:inherit;outline:0}.pl .main .any span{animation:plany 1.4s steps(1) infinite}.pl .main .any small{display:block;margin-top:calc(4*var(--px));font-size:inherit;color:#8fa3bf}@keyframes plany{0%,64%{opacity:1}65%,100%{opacity:.25}}
.pl .main.gate{cursor:pointer}.pl .main.gate :is(.list,.desc,.warn),.pl .main.busy .any{visibility:hidden}
.pl .main .warn{position:absolute;right:calc(10*var(--px));top:calc(10*var(--px));width:min(300px,60%);font-size:14px;line-height:1.55;text-shadow:none}
.pl.touch .main .list :is(button,a){min-height:max(44px,calc(16*var(--px)));display:inline-flex;align-items:center}.pl.touch:not(.por) .main .list,.pl.por .main .list{grid-template-rows:repeat(4,auto);grid-auto-flow:column}@media(max-height:430px){.pl.touch:not(.por) .main .list{grid-template-rows:repeat(3,auto);column-gap:calc(16*var(--px))}}
.pl.por .main :is(.list,.any){top:calc(var(--ch) + 14px);left:calc(26*var(--px))}.pl.por .main .desc{top:calc(var(--ch) - 24*var(--px));bottom:auto;left:calc(26*var(--px))}
.pl .ov.wide{background:#160b22ee}.pl .ov:not(.main) h2{font:400 36px/1.35 Galmuri11,"IBM Plex Sans KR",sans-serif}
.pl .ov:not(.main) .row{flex-direction:column;gap:0;align-items:flex-start}.pl .ov:not(.main) :is(.row,.back) :is(button,a),.pl .ov:not(.main)>button{background:none;color:#e0b9ae;font-size:18px;min-height:40px;padding:4px 10px 4px 0}.pl .ov:not(.main) :is(.row :is(button,a),>button):is(:hover,:focus){color:#fff3e2}
.pl .ov :is(.list :is(button,a),.row :is(button,a)),.pl .ov>button{position:relative;outline:0}.pl .ov>.any{position:absolute}
.pl .ov :is(.list .on,.row :is(button,a):focus)::before,.pl .ov>button:not(.any):focus::before{content:'';position:absolute;right:calc(100% + var(--np)*3);top:calc(50% - var(--np)*3.5);width:calc(var(--np)*16);height:calc(var(--np)*7);background:var(--nail) 0 0/100% 100%;image-rendering:pixelated;animation:plnl .09s steps(3) both}.pl .ov{--np:2px}.pl .main{--np:var(--px)}@keyframes plnl{from{transform:translateX(calc(var(--np)*-7))}}
.pl .grid button:focus{background:#54305a;outline:2px solid #ff8c2e;outline-offset:0}.pl .set input:focus-visible{outline:2px solid #ff8c2e;outline-offset:3px}
.pl .set .keys{grid-column:1/-1;margin-top:8px}.pl .set .keys b{color:#ffb464}
@media(prefers-reduced-motion:reduce){.pl .main .any span,.pl .ov ::before{animation:none!important}}`;

/** 메뉴에서 고른 줄을 가리키는 작은 별 */
export function pointer(G) { const c = el('canvas'); c.width = 16; c.height = 7; const g = c.getContext('2d'), star = (f, n, o) => { g.fillStyle = f; for (let i = -n; i <= n; i++) { const a = Math.abs(i) < 2 ? n - Math.abs(i) * (n - 1) : 0; g.fillRect(11 - a - o, 3 + i, a * 2 + 1 + o * 2, 1); } }; g.fillStyle = INK; g.fillRect(7, 2, 9, 3); g.fillRect(10, 0, 3, 7); g.fillRect(9, 1, 5, 5); star('#ffb464', 3, 0); g.fillRect(10, 2, 3, 3); g.fillStyle = '#fff3e2'; g.fillRect(11, 1, 1, 5); g.fillRect(9, 3, 5, 1); G.host.style.setProperty('--nail', `url(${c.toDataURL()})`); }
const size = (c, x, y) => { Object.assign(c.style, { left: `calc(${x}*var(--px))`, top: `calc(${y}*var(--px))`, width: `calc(${c.width}*var(--px))`, height: `calc(${c.height}*var(--px))` }); return c; };
/** 제목 글자를 놓는다. 처음에는 온전하고, 첫 입력 뒤에는 두 쪽이다. 끝을 본 뒤(dawn)에는 반대다 */
export function wordmark(h1, dawn, shut) { h1.dawn = dawn; h1.classList.toggle('whole', !!dawn !== !!shut); }
/** 두 쪽이 벌어진 자리: 위쪽은 줄을 따라 별 쪽으로, 아래쪽은 반대로 */
const APART = [[3, -3], [-2, 2]], away = ([x, y], n = 1) => `translate(calc(${x * n}*var(--px)),calc(${y * n}*var(--px)))`;
function word(h1, k, m) { const key = [k, m, h1.dawn].join(); if (h1.key !== key) { h1.key = key; const L = h1.L = letters(k, m, h1.dawn), [u, d] = [L.up, L.down]; h1.replaceChildren(size(L.whole, 0, 0), size(d, 0, 0), size(u, 0, 0)); u.style.transform = away(APART[0]); d.style.transform = away(APART[1]); } return h1.L; }
/** 글자와 메뉴의 자리는 그림과 같은 표에서 나온다 */
export function lay(G) {
  const v = G.ov; if (!v?.classList.contains('main')) return; const D = G.id === 'dawn', S = (k, n) => v.style.setProperty(k, n); v.classList.toggle('dawn', D); const q = LAY(G.W, G.H, G.por), p = parseFloat(G.host.style.getPropertyValue('--px')) || 1, c = G.cv.style, s = parseFloat(c.width) / G.W || p, at = (x, y) => [((parseFloat(c.left) || 0) + x * s) / p, ((parseFloat(c.top) || 0) + y * s) / p];
  const h1 = v.firstChild, flat = D && !G.por, k = flat ? .82 : q.k, L = word(h1, k, flat ? .3 : q.m); S('--lw', L.w); S('--lh', L.h);
  if (flat) { S('--lx', 22); S('--ly', 12); S('--mx', 34); S('--my', 122); return; }
  const [x, y] = at(q.tx, q.ty), [mx, my] = at(q.mx, q.my); S('--lx', x - L.ox); S('--ly', y - L.oy); S('--mx', mx); S('--my', my);
}

/* ---------- 전체 화면 */
export const canFull = () => !!document.fullscreenEnabled;
export const wantFull = (G) => !!G.o.page && canFull() && G.save.set.full !== false && !G.win;
export async function goFull(G, on = 1) {
  const D = document; if (!on) { G.leave = 1; try { if (D.fullscreenElement) await D.exitFullscreen(); } catch { /* 이미 나왔다 */ } G.leave = 0; return false; }
  if (D.fullscreenElement) return true; if (!canFull()) return false;
  try { await Promise.race([(G.o.page ? D.documentElement : G.host).requestFullscreen({ navigationUI: 'hide' }), wait(1500).then(() => { if (!D.fullscreenElement) throw 0; })]); } catch { return false; }
  try { await navigator.keyboard?.lock?.(['Escape']); } catch { /* Esc 를 못 받는 브라우저: 나오면 메뉴가 열린다 */ } return true;
}
/** 전체 화면에서 나오면 게임을 멈추고, 이번에는 다시 켜지 않는다 */
export function watchFull(G) { document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) { G.win = 0; return; } navigator.keyboard?.unlock?.(); if (!G.leave) G.win = 1; if (G.sc === 'play') G.menu(); const c = G.host.querySelector('#pl-full'); if (c) c.checked = false; }); }

/* ---------- 첫 입력 */
const SKIP = /^(F\d+|Alt|AltGraph|Control|Meta|Shift|Tab|CapsLock|NumLock|ScrollLock|Escape|ContextMenu|PrintScreen|Pause|HangulMode|HanjaMode|Audio.*|Media.*|Browser.*|Launch.*)$/;
export function gate(G, v, dawn, first) {
  const h1 = v.firstChild, a = el('button', 'any', `<span>${G.touch ? '화면을 누르세요' : '아무 키나 누르세요'}</span>${wantFull(G) ? '<small>전체 화면으로 시작합니다</small>' : ''}`); a.type = 'button'; v.classList.add('gate'); v.append(a);
  const key = (e) => { if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || SKIP.test(e.key)) return; e.preventDefault(); open(); }, open = async () => {
    if (!v.isConnected) removeEventListener('keydown', key, true); if (!G.shut || !v.isConnected) return; G.shut = 0; removeEventListener('keydown', key, true); v.classList.add('busy'); G.snd.start(); if (wantFull(G)) { await goFull(G); await wait(60); } if (G.off()) await G.remake();
    a.remove(); await strike(G, h1, dawn); v.classList.remove('gate', 'busy'); first()?.focus({ preventScroll: true }); settle(G);
  };
  G.open = open; addEventListener('keydown', key, true); v.addEventListener('click', open);
}
/** 줄이 당겨지며 제목이 갈라진다. 끝을 본 뒤에는 반대로, 갈라졌던 글자가 다시 붙는다 */
async function strike(G, h1, dawn) {
  const cut = () => h1.classList.toggle('whole', !!dawn), [, d, u] = h1.children; if (matchMedia('(prefers-reduced-motion:reduce)').matches) { cut(); G.snd.fx(dawn ? 'star' : 'cut', .7); return; }
  const both = (f, o) => { u.animate(f.map((n) => ({ transform: away(APART[0], n) })), o); d.animate(f.map((n) => ({ transform: away(APART[1], n) })), o); };
  if (dawn) { both([1, 1.6, 1.4, .4, 0], { duration: 420, easing: 'steps(6)' }); G.snd.fx('chain', .5, 1.2, .4); await wait(400); cut(); G.snd.fx('star', .8); G.snd.fx('latch', .6); G.ring(G.cam.x + 150, G.cam.y + 60, 0xffffff, 46); await wait(420); return; }
  /* 하늘이 한 번 돌려고 한다. 끌려가다가, 버틴다 */
  G.tl = G.t; G.snd.fx('chain', .6, .6); G.snd.fx('gear', .7, .5); G.snd.hiss(.5, .2, 300, .6, 0, 900); await wait(500);
  cut(); G.snd.fx('slam', 1); G.snd.fx('cut', .8, .8); G.snd.fx('clang', .4, .6); G.snd.fx('boom', .5); G.shake(9); const q = LAY(G.W, G.H, G.por); G.ring(G.cam.x + q.pin[0], G.cam.y + q.pin[1], 0x8fd3f7, 46); G.ring(G.cam.x + q.pin[0], G.cam.y + q.pin[1], 0xffffff, 22);
  both([0, 3.4, 2.6, .6, 1.3, 1], { duration: 300, easing: 'steps(8,jump-none)' }); await wait(480);
}

/* ---------- 고르기: 화살표와 게임패드가 함께 쓴다 */
export function nav(G, dx, dy) {
  if (document.querySelector('.acct-back')) return;
  const ov = G.ov?.isConnected ? G.ov : G.host.querySelector('.ov'); if (!ov || ov.classList.contains('gate')) return; const L = [...ov.querySelectorAll('button,a,input')].filter((e) => e.getClientRects().length), A = document.activeElement, a = L.includes(A) ? A : ov.querySelector('.on'); if (!a) { L[0]?.focus(); return; }
  const c = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top + r.height / 2]; }, [x, y] = c(a); let best = null, bd = 1e9, far = null, fd = -1;
  for (const e of L) { if (e === a) continue; const [X, Y] = c(e), m = dx ? (X - x) * dx : (Y - y) * dy, s = dx ? Math.abs(Y - y) : Math.abs(X - x); if (m > 4) { if (m + s * 3 < bd) { bd = m + s * 3; best = e; } } else if (dy && -m > fd && s < 60) { fd = -m; far = e; } }
  const t = best || far; if (t) { t.focus(); t.scrollIntoView({ block: 'nearest' }); G.snd.fx('ui', .35); }
}
export function key(G, e) {
  const ov = G.ov?.isConnected && G.ov; if (!ov || ov.classList.contains('gate') || /TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return false; const d = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }[e.code];
  if (d) { if (d[0] && document.activeElement?.type === 'range' && /^Arrow/.test(e.code)) return true; e.preventDefault(); nav(G, ...d); return true; }
  if (e.code === 'Escape') { const b = ov.querySelector('[data-back]'); if (b) { b.click(); return true; } return false; }
  if ((e.code === 'Enter' || e.code === 'Space') && !ov.contains(document.activeElement)) { e.preventDefault(); if (!e.repeat) ov.querySelector('.on')?.click(); return true; } if (e.repeat && e.code === 'Enter') e.preventDefault(); return false;
}
