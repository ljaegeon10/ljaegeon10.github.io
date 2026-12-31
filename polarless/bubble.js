// 말풍선: 말하는 사람의 머리 위에 뜬다. 힘준 말은 붉고 크게 튀어나와 떨리고, 흐려지는 말은 점점 작아진다
// 글 속의 표시  *힘준 말* 붉고 크게 떨림 · +또렷한 말+ 크게 · ~겁먹은 말~ 떨림 · _흐려지는 말_ 점점 작게 · | 잠깐 멈춤 · [Shift] 키 그림
const { max, min, round, abs } = Math, clamp = (v, a, b) => max(a, min(b, v)), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; return e; };
const MARK = { '*': 'r', '+': 'e', '~': 'w', _: 's' }, esc = (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c] || c;
/** 표시를 뺀 글 */
export const plain = (t) => t.replace(/[*+~_|]/g, '').replace(/\[([^\]]+)\]/g, '$1');
/** 안내 글: 키 이름만 그림으로 바꾼다 */
export const caps = (t) => t.replace(/[<>&]/g, esc).replace(/\[([^\]]+)\]/g, '<kbd>$1</kbd>');
/** 글을 한 글자씩 나누고, 글자마다 나타날 때를 정한다 */
function lay(t) {
  const L = []; let m = '', at = 0, i = 0, run = 0; const add = (c, k) => { L.push({ c, m, at, k, run }); };
  while (i < t.length) {
    const c = t[i++]; if (MARK[c]) { const k = MARK[c]; if (m === k) { m = ''; if (k === 'r') at += .1; } else { m = k; run++; if (k === 'r') at += .12; } continue; }
    if (c === '|') { at += .42; continue; } if (c === '[') { const j = t.indexOf(']', i); add(t.slice(i, j), 1); i = j + 1; at += .05; continue; }
    add(c, 0); const n = t[i]; at += /[.?!…]/.test(c) && !/[.?!…”’]/.test(n || '”') ? .24 : c === '…' ? .16 : c === '.' && n === '.' ? .12 : c === ',' ? .13 : c === '\n' ? .3 : m === 'r' ? .055 : .034;
  }
  const n = {}; for (const q of L) if (q.m === 's') n[q.run] = (n[q.run] || 0) + 1; const s = {}; let h = '', w = 0; const end = () => { if (w) h += '</b>'; w = 0; };
  L.forEach((q, j) => { if (q.c === '\n') { end(); h += '<br>'; q.x = 1; return; } if (q.c === ' ') { end(); h += q.m === 'r' || q.m === 'e' ? `<i class="${q.m}"> </i>` : ' '; q.x = q.m === 'r' || q.m === 'e' ? 0 : 1; return; } if (!w) { h += '<b>'; w = 1; } if (q.k) { h += `<i class="k h"><kbd>${q.c}</kbd></i>`; return; } const z = q.m === 's' ? (s[q.run] = (s[q.run] || 0) + 1) / n[q.run] : 0; h += `<i class="${q.m} h" style="--i:${j % 7}${z ? `;font-size:${(1 - .46 * z).toFixed(2)}em` : ''}">${esc(q.c)}</i>`; }); end();
  return { L, h, T: at };
}
/** 글자를 차례로 내보내는 손: el 안에 글을 놓고 step 마다 때가 된 글자를 켠다 */
export class Typer {
  constructor(e) { this.e = e; this.L = []; this.n = 0; this.t = 0; }
  set(t, was = 0) { const q = lay(t); this.e.innerHTML = q.h; this.c = [...this.e.querySelectorAll('i')]; this.L = q.L.filter((x) => !x.x); this.n = this.t = 0; this.T = q.T; if (was) { let k = 0; for (; k < was && k < this.L.length; k++) { this.c[k].classList.add('was'); this.c[k].classList.remove('h'); } this.n = k; this.t = this.L[k]?.at || 0; } }
  clear() { this.e.textContent = ''; this.L = []; this.n = 0; }
  get done() { return this.n >= this.L.length; }
  all() { for (; this.n < this.L.length; this.n++) this.c[this.n].classList.remove('h'); }
  /** on(글자, 붉은 말의 첫 글자인가) */
  step(dt, on) { if (this.done) return; this.t += dt; while (this.n < this.L.length && this.L[this.n].at <= this.t) { const q = this.L[this.n], p = this.L[this.n - 1], c = this.c[this.n++]; c.classList.remove('h'); if (q.m === 'r') c.classList.add('o'); on?.(q, q.m === 'r' && p?.run !== q.run, this.n); } }
}
const TAIL = '<svg viewBox="0 0 9 6" shape-rendering="crispEdges"><path class="o" d="M0 0h9v1h-1v1h-1v1h-1v1h-1v2h-1v-2h-1v-1h-1v-1h-1v-1h-1z"/><path class="f" d="M1 0h7v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1z"/></svg>', DOTS = '<svg viewBox="0 0 9 6" shape-rendering="crispEdges"><path class="o" d="M2 0h5v4h-5z"/><path class="f" d="M3 1h3v2h-3z"/><path class="f" d="M5 5h2v1h-2z"/></svg>';
/* --bp 테두리 한 칸, --bf 글자 크기: fit() 이 정한다 */
export const BUB = `
.pl .bub{position:absolute;left:0;top:0;box-sizing:border-box;width:max-content;max-width:var(--bw,90%);padding:calc(var(--bp)*2.6) calc(var(--bp)*6) calc(var(--bp)*3.2);font-size:var(--bf,20px);line-height:1.42;text-align:center;pointer-events:none;will-change:transform;--f:#fffaf0;--o:#1b0f1c;--c:#1b0f1c;--r:#d3122a;background:var(--f);color:var(--c);box-shadow:0 calc(var(--bp)*-1) 0 0 var(--o),0 var(--bp) 0 0 var(--o),calc(var(--bp)*-1) 0 0 0 var(--o),var(--bp) 0 0 0 var(--o),0 calc(var(--bp)*2) 0 0 #0b071266}
.pl .bub>p{margin:0;text-wrap:balance;white-space:normal}.pl .bub svg{position:absolute;left:0;top:100%;width:calc(var(--bp)*9);height:calc(var(--bp)*6);overflow:visible}.pl .bub svg .o{fill:var(--o)}.pl .bub svg .f{fill:var(--f)}.pl .bub.up svg{top:auto;bottom:100%;transform:scaleY(-1)}.pl .bub.lo svg{visibility:hidden}
.pl .bub u{position:absolute;right:calc(var(--bp)*1.5);bottom:calc(var(--bp)*1.5);width:calc(var(--bp)*2);height:calc(var(--bp)*2);background:#ff8c2e;opacity:0}.pl .bub.fin u{animation:plbd .8s steps(1) infinite}@keyframes plbd{0%,62%{opacity:1}63%,100%{opacity:.15}}
.pl .bub.pop{animation:plbp .13s steps(3) both}.pl .bub.hit{animation:plbh .24s steps(4) both}@keyframes plbp{from{scale:.72}to{scale:1}}@keyframes plbh{0%{translate:calc(var(--bp)*-1.5) 0}25%{translate:calc(var(--bp)*1.5) calc(var(--bp)*-1)}50%{translate:calc(var(--bp)*-1) var(--bp)}75%{translate:var(--bp) 0}100%{translate:0 0}}
.pl .bub.n{--sh:#a8bb18}.pl .bub.n{box-shadow:0 calc(var(--bp)*-1) 0 0 var(--o),0 var(--bp) 0 0 var(--o),calc(var(--bp)*-1) 0 0 0 var(--o),var(--bp) 0 0 0 var(--o),0 calc(var(--bp)*2.5) 0 0 #c8e020}
.pl .bub.t{--f:#120b18f0;--o:#6d5a70;--c:#fff3e2;--r:#ff5145}.pl .bub.k{--f:#0d2038f4;--o:#8fd3f7;--c:#d3efff;--r:#ff6a5c}.pl .bub.b{--f:#0b0712f6;--o:#ff8c2e;--c:#ffd2ac;--r:#ff3b30}.pl .bub.m{--f:#fff6dc;--o:#5a3320;--c:#3a1f18}
.pl .bub.k:not(.lk) svg{visibility:hidden}.pl .bub.k:not(.lk)::after{content:'';position:absolute;left:calc(100% + var(--bp)*3);bottom:calc(var(--bp)*2);width:calc(var(--bp)*7);height:calc(var(--bp)*8);background:linear-gradient(#8fd3f7,#8fd3f7) 0 100%/calc(var(--bp)*1.6) 30% no-repeat,linear-gradient(#8fd3f7,#8fd3f7) 50% 100%/calc(var(--bp)*1.6) 62% no-repeat,linear-gradient(#8fd3f7,#8fd3f7) 100% 100%/calc(var(--bp)*1.6) 100% no-repeat;animation:plbs .9s steps(3) infinite}@keyframes plbs{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
.pl .bub.x{background:none;box-shadow:none;--c:#fff3e2;font-size:calc(var(--bf)*1.5);text-shadow:0 0 0 #000,calc(var(--bp)*1.5) 0 0 #0b0712,calc(var(--bp)*-1.5) 0 0 #0b0712,0 calc(var(--bp)*1.5) 0 #0b0712,0 calc(var(--bp)*-1.5) 0 #0b0712;rotate:-5deg}.pl .bub.x :is(svg,u){display:none}
.pl .bub>p b,.pl .say b{font-weight:400;white-space:nowrap}.pl .bub i,.pl .say i{font-style:normal;display:inline-block;white-space:pre}.pl .bub i.h,.pl .say i.h{visibility:hidden}.pl .bub i.was,.pl .say i.was{opacity:.45}
.pl .bub i.r,.pl .say i.r{color:var(--r,#ff5145);font-size:var(--br,1.55em);line-height:1.02;animation:plrs .24s steps(1) infinite;animation-delay:calc(var(--i)*-.071s)}.pl .bub i.r.o,.pl .say i.r.o{animation:plrs .24s steps(1) infinite,plrp .15s steps(3) backwards;animation-delay:calc(var(--i)*-.071s),0s}.pl .bub i.e,.pl .say i.e{font-size:var(--be,1.3em);line-height:1.1}.pl .say i.e{color:#ffd676}
.pl .bub i.w,.pl .say i.w{animation:plrs .3s steps(1) infinite;animation-delay:calc(var(--i)*-.083s)}
@keyframes plrs{0%{translate:0 0}17%{translate:calc(var(--bp)*-.5) calc(var(--bp)*.5)}34%{translate:calc(var(--bp)*.5) calc(var(--bp)*-.5)}51%{translate:calc(var(--bp)*-.5) 0}68%{translate:calc(var(--bp)*.5) calc(var(--bp)*.5)}85%{translate:0 calc(var(--bp)*-.5)}}@keyframes plrp{from{scale:2}to{scale:1}}
.pl kbd{display:inline-block;min-width:1.5em;padding:0 .4em;margin:0 .12em;font:inherit;line-height:1.35;text-align:center;color:#1b0f1c;background:#fff3e2;box-shadow:0 .16em 0 #b08a72,0 .16em 0 1px #0b0712;border-radius:2px;vertical-align:baseline;white-space:nowrap}
.pl:has(>:is(.ov,.card)) .bub{visibility:hidden}.pl.calm :is(.bub,.say) i,.pl.calm .bub{animation:none!important}@media(prefers-reduced-motion:reduce){.pl :is(.bub,.say) i,.pl .bub{animation:none!important}}`;
/** 목소리의 높이: [Hz, 파형, 크기] */
const VOICE = { n: [880, 'square', .016], j: [196, 'triangle', .06], k: [1240, 'sine', .03], b: [98, 'sawtooth', .03], a: [262, 'triangle', .045], m: [247, 'triangle', .05], t: [165, 'triangle', .022] };
export class Bubble {
  constructor(G) { this.G = G; this.e = el('div', 'bub', `<p></p>${TAIL}<u></u>`); this.e.hidden = true; this.ty = new Typer(this.e.firstChild); this.on = 0; }
  /** k: 모양(n 정오 j 지평 k 새벽 b 상대 a 분필을 쥔 사람 m 녹음 t 속으로 하는 말 x 소리) · at: 꼬리가 가리킬 곳 [x, 머리 위 y] 를 돌려주는 함수 */
  show(t, k, at, o = {}) {
    const e = this.e; this.k = k; this.at = at; this.o = o; this.on = 1; this.x = undefined; this.low = 0; this.f0 = 0; this.fin = 0; const s = e.children[1], w = k === 't' ? DOTS : TAIL; if (this.tl !== w) { this.tl = w; s.outerHTML = w; }
    this.ty.set(t, o.was); e.hidden = false; e.setAttribute('aria-label', plain(t)); e.className = `bub ${k}${o.link ? ' lk' : ''}`; this.wrap(); void e.offsetWidth; e.classList.add('pop'); if (k === 'x') { this.ty.all(); }
  }
  hide() { if (!this.on) return; this.on = 0; this.e.hidden = true; this.ty.clear(); }
  /** 줄이 바뀐 말은 가장 긴 줄에 딱 맞게 줄인다 */
  wrap() { const e = this.e, r = document.createRange(); e.style.width = ''; r.selectNodeContents(e.firstChild); let a = 1e9, b = -1e9; for (const q of r.getClientRects()) if (q.width) { a = min(a, q.left); b = max(b, q.right); } const s = getComputedStyle(e); if (b > a) e.style.width = Math.ceil(b - a + parseFloat(s.paddingLeft) + parseFloat(s.paddingRight) + 1) + 'px'; this.w = e.offsetWidth; this.h = e.offsetHeight; }
  size() { if (this.on) { this.wrap(); this.x = undefined; } }
  get done() { return !this.on || this.ty.done; }
  step(dt) { if (!this.on) return; const G = this.G, V = VOICE[this.k]; if (!this.ty.done) this.ty.step(dt, (q, red, n) => { if (red) this.punch(); if (V && n % 2 && /[가-힣a-z0-9]/i.test(q.c)) G.snd.tone(V[0] * (.94 + .12 * Math.random()) * (q.m === 'r' ? .8 : 1), .045, V[2] * (q.m === 'r' ? 1.8 : q.m === 's' ? .5 : 1), V[1]); }); else if (!this.fin) { this.fin = 1; if (this.o.next) this.e.classList.add('fin'); } }
  /** 힘준 말이 튀어나올 때: 말풍선과 화면이 함께 덜컥한다 */
  punch() { const G = this.G, e = this.e; G.shake(3); G.snd.tone(92, .17, .3, 'sine', 0, 44); G.snd.hiss(.05, .12, 1400, .8); e.classList.remove('pop', 'hit'); void e.offsetWidth; e.classList.add('hit'); }
  /** 그리기 때마다: 사람을 따라간다. 날고 있을 때는 조준을 가리지 않게 화면 아래로 비킨다 */
  place() {
    if (!this.on) return; const G = this.G, b = G.vw; if (!b) return; const p = G.p, c = G.cam, u = b.p, W = b.w, H = b.h, now = performance.now(), dt = min(.1, (now - (this.nt || now)) / 1000); this.nt = now; let [x, y] = this.at(); const flip = G.S.flip;
    if (this.o.hero && G.sc === 'play') { this.f0 = p.on ? 0 : this.f0 + dt; if (this.f0 > .22 && (p.pin || p.fly > 0 || p.zip > 0 || p.hook)) this.low = 1; }
    let X = b.l + (x - c.x) * b.k, Y = b.t + (flip ? H / b.k - (y - c.y) : y - c.y) * b.k, up = flip ? 1 : 0, gap = u * 8, bx = clamp(X - this.w / 2, b.l + u * 3, b.l + W - this.w - u * 3), by; const hb = G.hintE.hidden ? 0 : G.hintE.offsetHeight * (b.z || 1) + u * 5, lo = b.t + H - this.h - u * 5 - hb;
    if (this.o.hero && G.sc === 'pro' && G.q?.hold) bx = Math.max(b.l + u * 3, X - this.w + u * 14); /* 첫 장면: 빛 속의 아이를 가리지 않게 왼쪽으로 비킨다 */
    if (this.low || this.o.low) { bx = b.l + (W - this.w) / 2; by = lo; } else { by = up ? Y + gap : Y - this.h - gap; if (!up && by < b.t + u * 3) { if (this.o.under) { up = 1; by = Y + this.o.under * b.k + gap; } else by = b.t + u * 3; } by = clamp(by, b.t + u * 3, b.t + H - this.h - u * 3); }
    if (this.x === undefined) { this.x = bx; this.y = by; } else { const q = this.o.stay ? 1 : 1 - Math.exp(-dt * (this.low ? 9 : 16)); this.x += (bx - this.x) * q; this.y += (by - this.y) * q; if (abs(bx - this.x) < .6) this.x = bx; if (abs(by - this.y) < .6) this.y = by; }
    const e = this.e; e.style.transform = `translate(${round(this.x * b.d) / b.d}px,${round(this.y * b.d) / b.d}px)`; const L = this.low || this.o.low; if (L !== this.lo0) { this.lo0 = L; e.classList.toggle('lo', !!L); } if (up !== this.up0) { this.up0 = up; e.classList.toggle('up', !!up); } const tx = clamp(X - this.x - u * 4.5, u * 3, this.w - u * 12), s = e.children[1]; s.style.left = round(tx) + 'px'; e.style.transformOrigin = `${round(tx)}px ${up ? 0 : 100}%`;
  }
}
