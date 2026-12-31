import { nav } from './front.js';
import { skipCine } from './cine.js';
import { hand } from './hands.js';
import { bells } from './level.js';
// 게임패드: 왼쪽 막대로 달리고, 오른쪽 막대로 겨눈다
const D = 0.32, HOLD = {}, OWN = {};
const just = (k, v) => { const was = HOLD[k]; HOLD[k] = v; return v && !was; }, up = (k, v) => { const was = HOLD[k + '_']; HOLD[k + '_'] = v; return !v && was; };
/** 붙은 그림자 가운데 앞쪽에서 가장 가까운 것 */
const front = (G) => { const p = G.p; let b = null, bd = 190; const c = G.boss?.core; for (const e of [...G.en, ...bells(G), ...(c?.open ? [{ x: c.x, y: c.y + 21 }] : [])]) { const dx = e.x - p.x, d = Math.hypot(dx, e.y - 21 - p.y + 26) + (Math.sign(dx) === p.f ? 0 : 60); if (d < bd) { b = e; bd = d; } } return b; };
export function pollPad(G) {
  const g = [...(navigator.getGamepads?.() || [])].find((q) => q && q.connected); if (!g) return; const b = (i) => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.4)), k = G.key, m = G.mouse, lx = Math.abs(g.axes[0]) > D ? g.axes[0] : b(14) ? -1 : b(15) ? 1 : 0, ly = Math.abs(g.axes[1]) > 0.5 ? g.axes[1] : b(12) ? -1 : b(13) ? 1 : 0, strong = Math.abs(lx) > 0.55 || Math.abs(ly) > 0.55 || Math.hypot(g.axes[2] || 0, g.axes[3] || 0) > 0.55 || g.buttons.some((q) => q.pressed); if (strong) { G.padOn = 1; hand(G, 0); if (!G.snd.c) G.snd.start(); }
  const ov = G.ov?.isConnected ? G.ov : G.host.querySelector('.ov'); if (ov) { const a = ov.contains(document.activeElement) ? document.activeElement : ov.querySelector('.on'); if (G.shut) { if (just('ok', g.buttons.some((q) => q.pressed))) G.open?.(); return; } if (just('mv', !!(lx || ly))) { if (a?.type === 'range' && lx) { lx > 0 ? a.stepUp(2) : a.stepDown(2); a.dispatchEvent(new Event('input')); } else nav(G, ly ? 0 : Math.sign(lx), Math.sign(ly)); } if (just('ok', b(0))) a?.click(); if (just('bk', b(1))) ov.querySelector('[data-back]')?.click(); if (just('st', b(9)) && ov.dataset.menu) G.closeMenu(); just('j', b(0)); return; }
  if (just('st', b(9))) { if (G.sc === 'play') G.menu(); else if (G.sc === 'pro' || G.sc === 'cine') G.corner.firstChild.click(); return; } if (G.sc === 'cine') { if (just('ok', b(0) || b(1) || b(2))) skipCine(G); just('j', b(0)); return; } if (G.sc === 'talk') { if (just('ok', b(0) || b(2))) G.nextLine(); just('j', b(0)); return; } just('ok', b(0));
  const W = { l: lx < 0 ? 1 : 0, r: lx > 0 ? 1 : 0, j: b(0) ? 1 : 0, slow: b(6) || b(4) ? 1 : 0 }; for (const q in W) if (W[q] !== (OWN[q] || 0)) k[q] = OWN[q] = W[q]; if (just('j', b(0))) G.jb = 0.12; if (up('jj', b(0)) && G.sc === 'bike') G.bikeGo(); if (!G.padOn) return; // 바뀐 것만 적어서 키보드와 다투지 않는다
  const rx = g.axes[2] || 0, ry = g.axes[3] || 0, rl = Math.hypot(rx, ry), sx = G.p.x - G.cam.x, sy = G.p.y - 26 - G.cam.y; if (rl > D) { m.auto = 0; m.seen = 1; m.x = sx + rx / rl * 118; m.y = sy + ry / rl * 118; } else { m.auto = 0; m.seen = 1; m.x = sx + G.p.f * 62; m.y = sy - 84; }
  const pin = b(7) || b(5); if (just('pin', pin)) G.press(); if (up('pin', pin)) G.release(); if (just('hk', b(2)) && G.sc === 'play' && !G.p.pin && !G.p.hook) { const e = front(G); if (e) { const x = m.x, y = m.y; m.x = e.x - G.cam.x; m.y = e.y - 21 - G.cam.y; const h = G.hookAt(...G.aim()); if (h) G.hookTo(h); m.x = x; m.y = y; } } if (just('zip', b(1))) G.zip(); if (just('sh', b(3))) G.leaveShade();
}
