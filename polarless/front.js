// 처음 화면: 첫 입력이 못을 박는다(그 입력으로 전체 화면도 켠다). 메뉴는 화살표, 마우스, 게임패드 모두로 고른다
import { LOGO, LAY, logo } from './art/title.js';
import { settle } from './save.js';
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; return e; }, wait = (ms) => new Promise((f) => setTimeout(f, ms));
const INK = '#0c162b', ring = (u) => [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 2]].map(([x, y]) => `calc(${u}*${x}) calc(${u}*${y}) 0 ${INK}`).join(','), edge = (u) => `0 ${u} 0 ${INK}`;
/* --px = 게임의 점 하나. 처음 화면의 글자와 여백은 모두 그 점의 배수다 */
export const FRONT = `
.pl .main{display:block;padding:0;background:none;zoom:1;font-size:calc(12*var(--px));line-height:calc(16*var(--px));text-shadow:${edge('var(--px)')}}
.pl .main h1{position:absolute;left:calc(var(--lx,34)*var(--px));top:calc(var(--ly,12)*var(--px));width:calc(${LOGO.w}*var(--px));height:calc(${LOGO.h}*var(--px));font-size:0}.pl .main h1 canvas{cursor:inherit;touch-action:auto}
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

/** 메뉴에서 고른 줄을 가리키는 작은 못 */
export function pointer(G) { const c = el('canvas'); c.width = 16; c.height = 7; const g = c.getContext('2d'), r = (f, x, y, w, h) => { g.fillStyle = f; g.fillRect(x, y, w, h); }; r(INK, 0, 0, 4, 7); r(INK, 3, 1, 12, 5); r(INK, 14, 2, 2, 3); r('#ff8c2e', 1, 1, 2, 5); r('#ffe3a4', 1, 1, 2, 1); r('#ff8c2e', 3, 2, 10, 3); r('#ffe3a4', 3, 2, 10, 1); r('#c5492b', 3, 4, 10, 1); r('#ff8c2e', 13, 3, 2, 1); G.host.style.setProperty('--nail', `url(${c.toDataURL()})`); }
const size = (c, x, y) => { Object.assign(c.style, { left: `calc(${x}*var(--px))`, top: `calc(${y}*var(--px))`, width: `calc(${c.width}*var(--px))`, height: `calc(${c.height}*var(--px))` }); return c; };
/** 제목 글자를 놓는다. dawn 에는 못이 없고 보통 획이 있다 */
export function wordmark(h1, dawn, shut) { const L = logo(dawn), n = size(L.nail, LOGO.x + LOGO.nail - 12, LOGO.y + L.top), b = size(L.bar, 0, 0); h1.append(size(L.word, 0, 0), b, n); h1.word = L.word; h1.nail = n; h1.bar = b; b.hidden = !dawn || shut; n.hidden = dawn && !shut; }
/** 글자와 메뉴의 자리는 그림과 같은 표에서 나온다 */
export function lay(G) {
  const v = G.ov; if (!v?.classList.contains('main')) return; const D = G.id === 'dawn', S = (k, n) => v.style.setProperty(k, n); v.classList.toggle('dawn', D); const q = LAY(G.W, G.H, G.por), p = parseFloat(G.host.style.getPropertyValue('--px')) || 1, c = G.cv.style, s = parseFloat(c.width) / G.W || p, at = (x, y) => [((parseFloat(c.left) || 0) + x * s) / p, ((parseFloat(c.top) || 0) + y * s) / p];
  if (D && !G.por) { S('--lx', 30); S('--ly', 0); S('--mx', 34); S('--my', 122); return; }
  const [x, y] = at(...q.pin), [mx, my] = at(q.mx, q.my); S('--lx', x - LOGO.x - LOGO.nail); S('--ly', y - LOGO.y - LOGO.pin); S('--mx', mx); S('--my', G.por ? my : Math.max(my, y + 12)); /* 못 끝이 그림의 못 끝에 오게 */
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
/** 못이 내리꽂혀 제목이 완성된다. 끝을 본 뒤에는 반대로, 못이 뽑혀 나간다 */
async function strike(G, h1, dawn) {
  const n = h1.nail, u = (k) => `translateY(calc(${k}*var(--px)))`; if (matchMedia('(prefers-reduced-motion:reduce)').matches) { n.hidden = !!dawn; h1.bar.hidden = !dawn; G.snd.fx(dawn ? 'star' : 'pin', .7); return; }
  const at = (y) => { const b = h1.getBoundingClientRect(), c = G.cv.getBoundingClientRect(), q = b.width / LOGO.w; return [G.cam.x + (b.left + (LOGO.x + LOGO.nail) * q - c.left) / c.width * G.W, G.cam.y + (b.top + y * q - c.top) / c.height * G.H]; };
  if (dawn) { n.animate([0, 2, -2, 3, 0].map((k) => ({ transform: u(k) })), { duration: 340, easing: 'steps(5)' }); G.snd.fx('chain', .5, 1.2, .4); await wait(340); h1.bar.hidden = false; n.animate([{ transform: 'none' }, { transform: u(-190) }], { duration: 420, easing: 'cubic-bezier(.5,0,.9,.4)', fill: 'forwards' }); G.snd.fx('zip', .6, .8); G.snd.fx('star', .8); G.ring(...at(LOGO.y + 40), 0xffffff, 46); await wait(420); n.hidden = true; return; }
  /* 하늘이 한 번 돌려고 한다. 끌려가다가, 버틴다 */
  G.tl = G.t; G.snd.fx('chain', .6, .6); G.snd.fx('gear', .7, .5); G.snd.hiss(.5, .2, 300, .6, 0, 900); await wait(500);
  G.snd.fx('slam', 1); G.snd.fx('clang', .45, .6); G.snd.fx('boom', .5); G.shake(9); const [x, y] = at(LOGO.y + LOGO.pin); G.ring(x, y, 0xffc878, 46); G.ring(x, y, 0xffffff, 22);
  h1.word.animate([{ transform: u(2) }, { transform: u(-1) }, { transform: 'none' }], { duration: 200, easing: 'steps(3,jump-none)' }); n.animate([{ transform: `translateX(calc(-3*var(--px)))` }, { transform: `translateX(calc(2*var(--px)))` }, { transform: `translateX(calc(-1*var(--px)))` }, { transform: 'none' }], { duration: 240, easing: 'steps(4,jump-none)' }); await wait(480);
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
