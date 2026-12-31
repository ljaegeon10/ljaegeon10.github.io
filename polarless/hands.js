// 손: 마우스, 손가락, 자판이 놀이 도중에 바뀌어도 따라간다. 아이패드에 자판과 마우스를 붙이면 셋이 섞여 들어온다
import { skipCine } from './cine.js';
import { padPlace } from './touch.js';
const now = () => performance.now();
/** 화면 버튼과 안내를 손가락용(1)이나 자판과 마우스용(0)으로 바꾼다 */
export function hand(G, t) {
  t = !!t; if (G.touch === t) return; G.touch = t; G.host.classList.toggle('touch', t);
  if (!t) for (const k of G.held || []) G.key[k] = 0; /* 누르고 있던 화면 버튼이 사라지면 떼는 신호가 오지 않는다 */
  G.held?.clear(); const g = G.host.querySelector('.any span'); if (g) g.textContent = t ? '화면을 누르세요' : '아무 키나 누르세요'; if (G.app) { G.fit(); padPlace(G); }
}
/** 자판을 눌렀다. 화면만 쓰던 기기라면 버튼을 치운다 */
export const typed = (G) => { G.tKey = now(); hand(G, 0); };
export function hands(G) {
  const cv = G.cv, m = G.mouse; let mx = -1, my = -1, tm = -1e9, tt = -1e9, tr = -1e9, id = null; G.held = new Set();
  const at = (e) => { const b = cv.getBoundingClientRect(); if (!b.width) return; m.x = (e.clientX - b.left) / b.width * G.W; const y = (e.clientY - b.top) / b.height * G.H; m.y = G.S?.flip ? G.H - y : y; };
  /* 마우스가 실제로 움직였을 때만. 버튼이나 글자 위를 지나도 조준은 따라간다 */
  const moved = (e) => { if (Math.abs(e.clientX - mx) + Math.abs(e.clientY - my) < 1) return; const first = mx < 0; mx = e.clientX; my = e.clientY; tm = now(); at(e); if (first && e.type === 'mousemove') return; m.seen = 1; m.auto = 0; G.padOn = 0; hand(G, 0); };
  const isMouse = (e) => e.pointerType === 'mouse' || (now() - tm < 5000 && Math.hypot(e.clientX - mx, e.clientY - my) < 28); // 누를 때만 손가락이라고 알려 오는 기기가 있다
  const right = (e) => { tr = now(); at(e); m.seen = 1; m.auto = 0; G.zip(); }, left = (e) => { if (!m.down) id = e.pointerId; at(e); m.auto = 0; G.press(); };
  cv.addEventListener('pointerdown', (e) => {
    const ms = isMouse(e); if (ms) { mx = e.clientX; my = e.clientY; tm = now(); hand(G, 0); } else { tt = now(); if (now() - (G.tKey ?? -1e9) > 6000) hand(G, 1); }
    if (G.sc === 'cine') { e.preventDefault(); skipCine(G); return; } if (G.sc === 'talk') { e.preventDefault(); G.nextLine(); return; }
    if (e.button === 2) { e.preventDefault(); right(e); return; } if (e.button) return; e.preventDefault(); m.seen = ms ? 1 : 0; cv.focus({ preventScroll: true }); try { cv.setPointerCapture(e.pointerId); } catch { /* 합성 이벤트 */ } left(e);
  });
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') { tt = now(); if (e.target === cv) at(e); return; } moved(e);
    if (e.target === cv && G.sc === 'play') { if (e.button === 2 && e.buttons & 2) right(e); else if (e.button === 0) { if (e.buttons & 1) left(e); else G.release(); } } /* 한 버튼을 누른 채 다른 버튼을 누르거나 떼면 '움직임'으로만 온다 */
  }, true);
  addEventListener('mousemove', (e) => { if (now() - tt > 1500) moved(e); }, true); /* 포인터 이벤트로 움직임이 오지 않는 기기 */
  addEventListener('touchstart', () => { tt = now(); }, { capture: true, passive: true });
  addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') tt = now(); if (e.pointerId === id) { id = null; G.release(); } }, true);
  addEventListener('pointercancel', (e) => { if (e.pointerId === id) { id = null; G.drop(); } }, true);
  cv.addEventListener('contextmenu', (e) => { e.preventDefault(); if (G.sc === 'play' && now() - tr > 500 && now() - tt > 1500 && !m.down && now() - tm < 5000 && !e.ctrlKey) right(e); }); /* 오른쪽 누르기를 이것으로만 알려 주는 기기 */
  for (const b of G.pad.querySelectorAll('button')) {
    const q = b.dataset.k, k = G.key; b.addEventListener('pointerdown', (e) => { e.preventDefault(); k[q] = 1; G.held.add(q); if (q === 'j') G.jb = 0.12; if (q === 'zip') G.zip(1); if (q === 'shade') G.leaveShade(); });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { if (G.held.delete(q)) k[q] = 0; }); b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
}
