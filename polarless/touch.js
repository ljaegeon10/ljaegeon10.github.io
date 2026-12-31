// 휴대폰 화면 버튼: 하나하나 자리와 크기를 바꾼다. 가로 화면과 세로 화면을 따로 기억한다
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; return e; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const KEY = { l: ['왼쪽', '◀'], r: ['오른쪽', '▶'], j: ['뛰기', '▲'], zip: ['곧게 당기기', '⇢'], slow: ['느리게 하기', '◔'], shade: ['그림자', '●'], menu: ['메뉴', '메뉴'] }, ALL = Object.keys(KEY);
const BASE = 64, MW = 54, MH = 44, S0 = .7, S1 = 2, GAP = 10, EDGE = 4, SNAP = 6;
export const PADCSS = `
.pl .pad{position:absolute;inset:0;display:none;pointer-events:none}.pl.touch.on .pad{display:block}.pl .pad button{position:absolute;pointer-events:auto;min-height:0;padding:0;background:#0b0712a8;color:#fff3e2;touch-action:none}
.pl:has(>.pe) :is(.pad,.corner){visibility:hidden}.pl .pe{position:absolute;inset:0;z-index:6;background:#0b071299;touch-action:none;overflow:hidden}
.pl .pe .pk{position:absolute;min-height:0;padding:0;background:#0b0712d0;color:#fff3e2;box-shadow:inset 0 0 0 2px #d9a27a;touch-action:none;cursor:grab}.pl .pe .pk.on{background:#54305a;box-shadow:inset 0 0 0 3px #ff8c2e}.pl .pe .pk.hit{box-shadow:inset 0 0 0 3px #ff5a4c}
.pl .pe .pp{position:absolute;left:50%;top:8px;transform:translateX(-50%);width:min(440px,calc(100% - 16px));padding:8px 12px 10px;background:#160b22f2;display:grid;gap:4px;transition:opacity .12s}.pl .pe.low .pp{top:auto;bottom:8px}.pl .pe.mv .pp{opacity:.2;pointer-events:none}
.pl .pe .pp div{display:flex;align-items:center;gap:8px}.pl .pe .pp b{font-weight:400;color:#ffd676;flex:1}.pl .pe .pp p{margin:0;font-size:13px;line-height:1.45;min-height:1.45em}.pl .pe .pp p.bad{color:#ff9a7a}.pl .pe .pp input{flex:1;min-width:0;height:44px;margin:0;accent-color:#ff8c2e;touch-action:none}
.pl .pe .pp button{flex:1 1 auto;min-height:44px;padding:4px 8px;font-size:15px;background:#3a2136;color:#fff3e2;white-space:nowrap}.pl .pe .pp .sq{flex:0 0 48px;font-size:22px}.pl .pe .pp .ok{background:#ff8c2e;color:#150c14}
.pl .set button.go{justify-self:start;min-height:44px;padding:6px 16px;font-size:15px;background:#3a2136;color:#fff3e2}
@media(max-height:520px) and (min-aspect-ratio:1/1){.pl .ov.wide{padding:12px 24px;gap:8px}.pl .ov.wide h2{font-size:24px}.pl .ov.wide .cols{flex-wrap:nowrap;gap:8px 36px}.pl .ov.wide .set{font-size:14px;gap:5px 16px;grid-template-columns:auto minmax(110px,200px)}.pl .ov.wide .set small{font-size:12px;line-height:1.35}.pl .ov.wide .keys{font-size:13px;margin:0}.pl .ov.wide .keys :is(th,td){padding:2px 12px 2px 0}.pl .ov.wide .row{flex-direction:row;gap:0 28px;max-width:none}.pl .ov.wide .grid{max-height:62vh}}`;
const box = (G) => [G.host.clientWidth, G.host.clientHeight], kind = (G) => { const [w, h] = box(G); return h > w * 1.05 ? 'por' : 'wide'; }, num = (v, d) => (Number.isFinite(v) ? v : d);
/** 저장된 배치 한 벌. 한 칸은 [가로 0..1, 세로 0..1, 크기 배율]이고, 옮기지 않은 버튼의 자리는 비어 있다 */
const kit = (G) => { const o = {}, c = G.save.set.pad?.[kind(G)] || {}; for (const k of ALL) { const q = c[k] || []; o[k] = [num(q[0], null), num(q[1], null), clamp(num(q[2], 1), S0, S1)]; } return o; };
/** 버튼마다 [가운데 x, 가운데 y, 너비, 높이]. 옮기지 않은 버튼은 크기에 맞춰 저희끼리 자리를 비켜 준다 */
function spots(G, D) {
  const [W, H] = box(G), d = (k) => BASE * D[k][2], c2 = Math.max(d('j'), d('slow')), c1 = Math.max(d('zip'), d('shade')), r2 = Math.max(d('j'), d('zip')), r1 = Math.max(d('slow'), d('shade')), R = W - 14, B = H - 12, v = G.vw || { l: 0, t: 0, z: 1 }, s = D.menu[2];
  const at = { l: [14 + d('l') / 2, B - d('l') / 2], r: [14 + d('l') + GAP + d('r') / 2, B - d('r') / 2], j: [R - c2 / 2, B - r2 / 2], zip: [R - c2 - GAP - c1 / 2, B - r2 / 2], slow: [R - c2 / 2, B - r2 - GAP - r1 / 2], shade: [R - c2 - GAP - c1 / 2, B - r2 - GAP - r1 / 2], menu: [W - Math.max(0, v.l) - 10 * v.z - MW * s / 2, Math.max(0, v.t) + 10 * v.z + MH * s / 2] }, o = {};
  for (const k of ALL) { const [x, y] = D[k], w = k === 'menu' ? MW * s : d(k), h = k === 'menu' ? MH * s : w; o[k] = [clamp(x === null ? at[k][0] : x * W, w / 2 + EDGE, W - w / 2 - EDGE), clamp(y === null ? at[k][1] : y * H, h / 2 + EDGE, H - h / 2 - EDGE), w, h]; } return o;
}
/** 놀이 화면의 버튼을 제자리에 놓는다 */
export function padPlace(G) {
  if (!G.touch || !G.pad) return; const D = kit(G), P = spots(G, D), W = G.host.clientWidth, v = G.vw || { l: 0, t: 0, z: 1 }, z = v.z || 1;
  for (const b of G.pad.querySelectorAll('button')) { const [x, y, w, h] = P[b.dataset.k]; Object.assign(b.style, { left: x - w / 2 + 'px', top: y - h / 2 + 'px', width: w + 'px', height: h + 'px', fontSize: w * .34 + 'px' }); }
  /* 메뉴 버튼은 글자가 '건너뛰기'로 길어질 때도 있어, 가까운 쪽 가장자리를 기준으로 옮긴다 */
  const m = G.corner.firstChild, [x, y, w, h] = P.menu, R = W - Math.max(0, v.l) - 10 * z, T = Math.max(0, v.t) + 10 * z, L = x < W / 2; if (D.menu[0] === null && D.menu[2] === 1) { m.style.transform = ''; return; } m.style.transformOrigin = L ? '0 0' : '100% 0'; m.style.transform = `translate(${L ? `calc(100% + ${(x - w / 2 - R) / z}px)` : `${(x + w / 2 - R) / z}px`},${(y - h / 2 - T) / z}px) scale(${D.menu[2]})`;
}
/** 버튼 옮기기 화면. v는 잠깐 감춰 둘 메뉴, done은 닫은 뒤에 할 일 */
export function padEdit(G, v) {
  let D = kit(G), was = kind(G), P, sel = 'j', drag = null, pin = null; const pt = new Map(), e = el('div', 'pe'), B = {}; v.hidden = true;
  for (const k of ALL) { const b = B[k] = el('button', 'pk', KEY[k][1]); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-label', KEY[k][0] + ' 버튼'); e.append(b); }
  const pp = el('div', 'pp', '<div><b></b><span></span></div><div><button type="button" class="sq" aria-label="작게">−</button><input type="range" aria-label="버튼 크기"><button type="button" class="sq" aria-label="크게">+</button></div><div><button type="button">모두 이 크기로</button><button type="button">처음대로</button><button type="button">취소</button><button type="button" class="ok">저장</button></div><p aria-live="polite"></p>'); e.append(pp);
  const [name, pct] = pp.children[0].children, [less, rng, more] = pp.children[1].children, [same, reset, no, ok] = pp.children[2].children, tip = pp.children[3]; Object.assign(rng, { min: S0 * 100, max: S1 * 100, step: 5 });
  const hits = () => { const o = new Set(); for (let i = 0; i < ALL.length; i++) for (let j = i + 1; j < ALL.length; j++) { const a = P[ALL[i]], b = P[ALL[j]]; if (Math.abs(a[0] - b[0]) < (a[2] + b[2]) / 2 - 1 && Math.abs(a[1] - b[1]) < (a[3] + b[3]) / 2 - 1) o.add(ALL[i]).add(ALL[j]); } return o; };
  const draw = () => {
    P = spots(G, D); const bad = hits(); for (const k of ALL) { const [x, y, w, h] = P[k], b = B[k]; Object.assign(b.style, { left: x - w / 2 + 'px', top: y - h / 2 + 'px', width: w + 'px', height: h + 'px', fontSize: (k === 'menu' ? 13 * D[k][2] : w * .34) + 'px' }); b.classList.toggle('on', k === sel); b.classList.toggle('hit', bad.has(k)); }
    name.textContent = KEY[sel][0]; pct.textContent = `크기 ${Math.round(D[sel][2] * 100)}%`; rng.value = D[sel][2] * 100; tip.className = bad.size ? 'bad' : ''; tip.textContent = bad.size ? '빨간 버튼끼리 겹쳤다' : `끌어서 옮기고, 두 손가락을 벌려 키운다. ${was === 'por' ? '가로' : '세로'} 화면은 따로 바꾼다`;
  };
  /* 판이 버튼을 덜 가리는 쪽으로 비킨다 */
  const dodge = () => { const n = (low) => { const h = pp.offsetHeight + 8, w = pp.offsetWidth / 2, [W, H] = box(G); return ALL.filter((k) => { const [x, y, a, b] = P[k]; return Math.abs(x - W / 2) < w + a / 2 && (low ? y + b / 2 > H - h : y - b / 2 < h); }).length; }, low = e.classList.contains('low'); if (n(!low) < n(low)) e.classList.toggle('low'); };
  const put = (x, y, snap) => { const [W, H] = box(G), [, , w, h] = P[sel]; if (snap) for (const k of ALL) if (k !== sel && k !== 'menu' && sel !== 'menu') { if (Math.abs(P[k][0] - x) < SNAP) x = P[k][0]; if (Math.abs(P[k][1] - y) < SNAP) y = P[k][1]; } D[sel][0] = clamp(x, w / 2 + EDGE, W - w / 2 - EDGE) / W; D[sel][1] = clamp(y, h / 2 + EDGE, H - h / 2 - EDGE) / H; draw(); };
  const size = (s) => { D[sel][2] = clamp(Math.round(s * 20) / 20, S0, S1); draw(); }, pos = (q) => { const r = G.host.getBoundingClientRect(); return [q.clientX - r.left, q.clientY - r.top]; }, apart = () => { const [a, b] = [...pt.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
  /* 옮기지 않은 버튼들은 한 버튼을 끄는 순간 지금 자리에 못 박는다. 그래야 다른 버튼이 따라 움직이지 않는다 */
  const fix = () => { const [W, H] = box(G); for (const k of ALL) if (D[k][0] === null) { D[k][0] = P[k][0] / W; D[k][1] = P[k][1] / H; } };
  e.addEventListener('pointerdown', (q) => { if (pp.contains(q.target)) return; q.preventDefault(); try { e.setPointerCapture(q.pointerId); } catch { /* 합성 입력 */ } pt.set(q.pointerId, pos(q)); if (pt.size === 2) { drag = null; pin = { d: apart(), s: D[sel][2] }; return; } if (pt.size > 2) return; const k = q.target.dataset?.k; if (!k) return; sel = k; const [x, y] = pos(q); drag = { id: q.pointerId, x: P[k][0] - x, y: P[k][1] - y, x0: x, y0: y, go: 0 }; draw(); });
  e.addEventListener('pointermove', (q) => { if (!pt.has(q.pointerId)) return; const [x, y] = pos(q); pt.set(q.pointerId, [x, y]); if (pin && pt.size === 2) { size(pin.s * apart() / pin.d); return; } if (!drag || drag.id !== q.pointerId) return; if (!drag.go) { if (Math.hypot(x - drag.x0, y - drag.y0) < 5) return; drag.go = 1; fix(); e.classList.add('mv'); } put(x + drag.x, y + drag.y, 1); });
  const up = (q) => { pt.delete(q.pointerId); if (pt.size < 2) pin = null; if (drag?.id === q.pointerId) { drag = null; e.classList.remove('mv'); dodge(); } }; for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, up); e.addEventListener('contextmenu', (q) => q.preventDefault());
  rng.oninput = () => size(rng.value / 100); less.onclick = () => size(D[sel][2] - .05); more.onclick = () => size(D[sel][2] + .05); same.onclick = () => { const s = D[sel][2]; for (const k of ALL) D[k][2] = s; draw(); dodge(); }; reset.onclick = () => { for (const k of ALL) D[k] = [null, null, 1]; draw(); dodge(); };
  const keep = () => { const o = {}; for (const k of ALL) if (D[k][0] !== null || D[k][2] !== 1) o[k] = D[k].map((n) => (n === null ? null : +n.toFixed(4))); (G.save.set.pad ??= {})[was] = o; };
  const turn = new ResizeObserver(() => setTimeout(() => { if (!e.isConnected) return; if (kind(G) !== was) { keep(); was = kind(G); D = kit(G); e.classList.remove('low'); } draw(); dodge(); }, 60)), old = JSON.stringify(G.save.set.pad || null);
  const key = (q) => { const a = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[q.key]; if (q.key === 'Escape') no.onclick(); else if (a && q.target.dataset?.k) { sel = q.target.dataset.k; fix(); put(P[sel][0] + a[0], P[sel][1] + a[1]); q.preventDefault(); } else if (a && q.target !== rng) q.preventDefault(); else return; q.stopImmediatePropagation(); };
  const close = () => { removeEventListener('keydown', key, true); turn.disconnect(); e.remove(); v.hidden = false; padPlace(G); v.querySelector('.go')?.focus({ preventScroll: true }); };
  no.onclick = () => { G.save.set.pad = JSON.parse(old) || undefined; close(); }; ok.onclick = () => { keep(); G.store(); G.snd.fx('star', .6); close(); };
  addEventListener('keydown', key, true); G.host.append(e); draw(); dodge(); turn.observe(G.host);
}
/** '바꾸기' 버튼 하나. 설정과 조작 보기에 놓는다 */
export function padButton(G, v, t = '바꾸기') { const b = el('button', 'go', t); b.type = 'button'; b.onclick = () => padEdit(G, v); return b; }
