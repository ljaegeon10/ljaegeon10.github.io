// 넓은 장면을 튼다: 위아래가 좁아지고, 카메라가 천천히 움직이고, 끝에 장의 이름이 뜬다. 아무 때나 넘길 수 있다
import { SHOT, SHOTS, camera } from './art/cine.js';
const DT = 1 / 60;
/** 장마다 처음에 나오는 장면 */
export const OPEN = ['c_day', 'c_glass', 'c_dusk', 'c_gear', 'c_port', 'c_night', 'c_ship', 'c_nail'];
/** 단계가 끝난 뒤에 나오는 장면 */
export const MID = { 발사: 'c_launch', 정오: 'c_door' };
export const CINE = `.pl .cine{position:absolute;inset:0;pointer-events:none;overflow:hidden}.pl .cine i{position:absolute;left:0;right:0;height:0;background:#07050c;transition:height .9s cubic-bezier(.2,.7,.2,1)}.pl .cine i:first-child{top:0}.pl .cine i:nth-child(2){bottom:0}.pl .cine.on i{height:9.5%}.pl.por .cine i{display:none}
.pl .cine div{position:absolute;left:clamp(20px,6vw,84px);bottom:clamp(64px,16%,150px);opacity:0;transition:opacity 1.1s;text-shadow:0 3px 0 #0b0712,0 0 12px #0b0712,0 0 26px #0b0712}.pl .cine div.up{opacity:1}.pl .cine>:is(div,u){zoom:var(--z,1)}.pl .cine .cap{isolation:isolate}.pl .cine .cap::before{content:'';position:absolute;z-index:-1;inset:-46px -90px -50px -150px;background:radial-gradient(closest-side,#0b0712b8,#0b071270 55%,#0b071200)}.pl .cine h2{margin:0;font:800 clamp(40px,7.4vw,92px)/1.08 Hahmlet,"Nanum Myeongjo",serif;color:#fff3e2}.pl .cine p{margin:4px 0 0;font-size:clamp(15px,1.9vw,21px)}.pl .cine div.pre{bottom:auto;top:44%;left:0;right:0;text-align:center}.pl .cine div.pre h2{font-size:clamp(30px,4.6vw,60px)}.pl.por .cine div{bottom:auto;top:calc(var(--ch) * .62)}.pl.por .cine div.pre{top:calc(var(--ch) * .4)}
.pl .cine u{position:absolute;right:clamp(16px,3vw,40px);bottom:calc(9.5% + 14px);font-size:14px;text-decoration:none;opacity:0;transition:opacity .25s;text-shadow:0 0 3px #0b0712,0 2px 0 #0b0712}.pl .cine u.up{opacity:1}.pl.por .cine u{bottom:auto;top:calc(var(--ch) + 10px)}.pl.incine :is(.hud,.pad,.song,.foe,.nm,.cmb,.runt){visibility:hidden}.pl.incine .corner{display:block}.pl.incine .txt{z-index:3;bottom:calc(9.5% + 16px)}.pl.por.incine .txt{bottom:auto}@media(prefers-reduced-motion:reduce){.pl .cine i{transition:none}}`;
/** o: { cap: [작은 글, 큰 글, 아래 글] } 끝나거나 넘기면 풀린다 */
export async function playCine(G, id, o = {}) {
  const D = SHOTS[id], pre = o.pre ?? D.pre; if (G.off()) await G.remake(); G.bake(SHOT(id, G.W, G.H, G.por)); const e = document.createElement('div'), S = G.S, end = D.T; e.className = 'cine'; e.setAttribute('aria-live', 'polite');
  e.innerHTML = `<i></i><i></i>${pre ? `<div class="pre"><h2>${pre}</h2></div>` : ''}${o.cap ? `<div class="cap"><p>${o.cap[0]}</p><h2>${o.cap[1]}</h2><p>${o.cap[2]}</p></div>` : ''}<u>${G.touch ? '한 번 더 누르면' : '아무 키나 한 번 더 누르면'} 넘어간다</u>`; G.host.append(e); G.host.classList.remove('on'); G.host.classList.add('incine'); G.corner.firstChild.textContent = '건너뛰기'; G.flash = 0;
  [G.cam.x, G.cam.y] = camera(S, 0); G.sc = 'cine'; void e.offsetWidth; e.classList.add('on'); G.cv.focus({ preventScroll: true });
  await new Promise((done) => { G.cq = { id, D, t: 0, end, e, ask: 0, done, hit: () => false, cap: e.querySelector('.cap'), pre: e.querySelector('.pre') }; D.start?.(G, G.cq); G.fadeTo(o.from || '#07050c', 0, o.from ? 1.6 : .9); });
  const full = !G.cq.cut; G.sc = 'wait'; G.fadeTo(o.to || '#07050c', 1, .45); await new Promise((f) => setTimeout(f, 470)); e.remove(); G.cq = null; G.say(''); G.host.classList.remove('incine'); G.corner.firstChild.textContent = '메뉴'; return full;
}
const over = (G) => { const q = G.cq; if (q && !q.out) { q.out = 1; q.done(); } };
export function stepCine(G) {
  const q = G.cq; if (!q || q.out) return; const t0 = q.t; q.t += DT * (G.quick ? 3 : 1); const { D, t } = q; q.hit = (at) => t0 < at && t >= at; [G.cam.x, G.cam.y] = camera(G.S, (t - .7) / (q.end - 2.9)); D.step?.(G, q);
  q.pre?.classList.toggle('up', t > .7 && t < 3.1); q.cap?.classList.toggle('up', t > q.end - 4 && t < q.end - .3); if (q.ask && t > q.ask) { q.ask = 0; q.e.querySelector('u').classList.remove('up'); } if (t >= q.end) over(G);
}
/** 아무 키: 한 번은 알려 주고, 또 누르면 넘긴다. now 는 단추 */
export function skipCine(G, now) { const q = G.cq; if (!q || q.t < .3) return; if (now || q.ask || G.devE) { q.cut = 1; over(G); return; } q.ask = q.t + 2.2; q.e.querySelector('u').classList.add('up'); }
export const drawCine = (G, r) => { const q = G.cq; if (q && G.S.cine) q.D.draw?.(G, r, q); };
