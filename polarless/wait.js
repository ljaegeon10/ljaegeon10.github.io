// 무전실: 첫 장면과 훈련장 사이의 12년. 걸어가는 만큼 날이 가고, 벽에 금이 하나씩 는다.
// 왜 12년을 그대로 있었는지, 왜 지금 나서는지를 여기서 보여 준다
import * as K from './art/kit.js';
import { X0, BAY, N, DOOR, WIDE, pane, door } from './art/room.js';
import { ink } from './train.js';
import { C as PC } from './art/people.js';
import { logGo, logAt, logEnd } from './log.js';
const { R, clamp, hash1 } = K, { sin, cos, floor, round, min, max } = Math, TAU = Math.PI * 2, DT = 1 / 60;
const el = (t, c) => { const e = document.createElement(t); e.className = c; return e; };
/* 칸마다: 벽의 글, 그 칸이 시작하는 날 */
const YEAR = ['1일', '1년', '3년', '6년', '9년', '12년'], DAY = [1, 365, 1096, 2191, 3287, 4380, 4383], AT = [150, 120, 130, 130, 120, 96];
/* 말: m 무전기에서 나오는 어른 목소리, k 새벽이, j 지평이 하는 말, t 속으로 하는 말 */
const SAY = [
  [['m', '“우주항입니다. 구조선을 띄우겠습니다. 그때까지 +못을 그대로 두세요.+”', 4.6], ['j', '“…하루면 됩니까?”', 2.4], ['m', '“네. +하루면 됩니다.+”', 2.8]],
  [['t', '구조선은 오지 않았다. 무전도 그날 끊겼다.', 3.8], ['m', '“뉴스입니다. 해가 1년째 지지 않고 있습니다. 원인은 아직…”', 4, 'off'], ['t', '원인은 안다. 못을 뽑으면 해는 진다.', 3.6], ['t', '그리고 *새벽이가 떨어진다.*', 3.8], ['j', '“…하루만 더.”', 2.4]],
  [['k', '“아…”', 2.6, 'voice'], ['j', '“*새벽아!*”', 1.8, 'cry'], ['j', '“아빠 여기 있어! +듣고 있어!+”', 2.8], ['t', '한 글자가 오는 데 3년이 걸렸다. +살아 있다.+', 4]],
  [['k', '“…빠.”', 2.6, 'voice'], ['t', '‘아빠’까지 6년. 다음 말을 놓칠까 봐, +이 방을 못 떠났다.+', 4.6]],
  [['t', '9년째. 다음 말은 오지 않았다. 찾아오던 사람도 없어졌다.', 4.4], ['j', '“하루만 더. …_하루만 더._”', 3.2]],
  [['t', '못이 운다. 12년 만에 +헐거워졌다.+', 3.4, 'groan'], ['t', '저절로 빠지면, 떨어지는 새벽이를 *받아 줄 사람이 없다.*', 4.6, 'groan'], ['j', '“…기다리는 건 +여기까지다.+”', 3]],
];
/* 바닥에 깔리는 소리: 해가 갈수록 한 겹씩 쌓인다 (도 솔 도 미 솔, 12년째에 레가 얹혀 불안해진다) */
const BED = [65.4, 98, 130.8, 164.8, 196, 146.8];
const bx = (i) => X0 + i * BAY, RAD = (i) => bx(i) + 268, HOOK = bx(5) + 338, STAND = 238, LULL = [[4, 0], [7, .7], [9, 1.05], [7, 1.75], [4, 2.1], [2, 2.8]];
const ROOM = () => ({ i: -1, ch: 0, name: '', pro: 1, place: 'room', W: WIDE, H: 360, base: 290, start: X0 + 34, foes: [], objs: [], solids: [[-60, WIDE + 60, 290, 0]] });
export async function startRoom(G) {
  G.busy = 1; G.sc = 'wait'; G.fadeTo('#0b0712', 1, 0); G.bake(ROOM()); G.old = 1; G.lock = [0, WIDE]; G.resetP(X0 + 34, 290); G.safe = [X0 + 34, 290]; G.cam.x = 0; G.cam.y = G.gy(); G.key.l = G.key.r = G.key.j = 0; G.snd.music(null); G.snd.scene('room');
  G.q = { yr: 1, t: 0, clk: 0, ph: 0, hold: 0, bay: -1, look: 0, li: 0, busy: 0, d: 1, top: 96, tk: 0, quake: 0, got: 0, dust: [], birds: [], bits: [], tr: [] }; G.busy = 0; G.sc = 'pro'; logGo(G, '무전실', -1); G.host.classList.add('on', 'pro'); G.corner.firstChild.textContent = '건너뛰기'; G.fadeTo('#0b0712', 0, 1.6); G.hint(''); G.dayN = el('div', 'day'); G.host.append(G.dayN); if (G.por) G.dayN.style.top = '2.4%'; /* 세로 화면에서는 벽의 햇수와 겹치지 않게 올린다 */ G.cv.focus({ preventScroll: true });
}
/** 방을 나선다: 빛 속으로 */
export function endRoom(G) {
  if (G.sc !== 'pro') return; logEnd(G); const out = G.q.out; G.sc = 'wait'; G.hint(''); G.say(''); G.corner.firstChild.textContent = '메뉴'; G.host.classList.remove('pro'); G.snd.music('day'); G.fadeTo(out ? '#fff0c8' : '#0b0712', 1, out ? .8 : 1); setTimeout(() => { G.old = 0; G.q = null; G.dayN?.remove(); G.dayN = null; G.sc = 'card'; G.go(-1, { card: 1, pro: 1 }); }, out ? 950 : 1100);
}
const dayAt = (x) => { const u = clamp((x - X0) / BAY, 0, N - .001), i = floor(u), k = clamp(((u - i) * BAY - STAND - 8) / (BAY - STAND - 40), 0, 1); /* 말을 듣는 동안은 날이 멈춰 있고, 돌아서 걸으면 몇 해가 한꺼번에 간다 */ return round(DAY[i] + (DAY[i + 1] - DAY[i]) * k); };
export function stepRoom(G) {
  const q = G.q, p = G.p, S = G.snd; q.t += DT; q.clk += DT; const i = clamp(floor((p.x - X0) / BAY), 0, N - 1), L = SAY[i];
  if (i > q.bay) { q.bay = i; q.li = 0; q.look = i; if (i) { const k = i + 1; LULL.slice(0, k).forEach(([n, t]) => { S.box(n, .25 + t, n === LULL[k - 1][0] && t === LULL[k - 1][1] ? .2 : .1); }); } }
  /* 누르면 글이 한꺼번에 나오고, 한 번 더 누르면 다음 말로 넘어간다 */
  if (q.tap && !q.ask && !q.got && G.sayT > .35) { q.tap = 0; q.sk = 1; if (!G.bub.done) G.bub.ty.all(); else { logAt(G, 'tap'); G.sayT = .3; q.on = 0; if (q.off > 0) q.off = .01; } }
  /* 말이 끝나기 전에는 다음 해로 넘어가지 않는다. 발걸음이 저절로 느려진다 */
  const more = q.li < L.length || G.sayT > .35, lim = q.got ? (G.sayT > .5 ? DOOR - 4 : 1e9) : more ? bx(i) + STAND : i < N - 1 ? 1e9 : HOOK - 14; q.top = q.got ? (q.got > 1.7 ? 150 : 0) : q.rush > 0 ? 176 : clamp((lim - p.x) * 1.6, 0, 96); if (q.rush > 0) q.rush -= DT; if (q.got && q.got <= 1.7) G.key.j = 0;
  G.solids = G.S.solids; G.stepP(); p.n = 2; if (p.x > lim) { p.x = lim; p.vx = min(0, p.vx); } if (p.x < X0 + 14) { p.x = X0 + 14; p.vx = max(0, p.vx); }
  if (q.li < L.length && p.x > bx(i) + AT[i] && G.sayT <= .35 && q.t > 1.2) { const [k, t, sec, f] = L[q.li++], rx = RAD(i); q.on = k === 'm' || k === 'k' ? sec : 0; G.say(t, k === 'k' ? 1 : 0, sec, 0, k === 'm' ? { k: 'm', at: () => [rx, 238], under: 60 } : {}); if (k === 'm') S.fx('radio', .16, 1, .4); if (f === 'voice') { S.fx('radio', .24, .6, .9); q.wave = 2.4; if (i === 2) q.rush = 1.1; } else if (f === 'cry') { S.beat(); G.shake(3); } else if (f === 'groan') groan(G, q); if (f === 'off') q.off = sec - .3; }
  if (!q.got && (q.bed = (q.bed || 0) - DT) <= 0) { q.bed = 2.7; for (let k = 0; k <= i; k++) S.swell(BED[k], k < 2 ? .034 : .02, 6, i === N - 1 && k === 5 ? .97 : 0); }
  if (q.on > 0) q.on -= DT; if (q.wave > 0) q.wave -= DT; if (q.off > 0 && (q.off -= DT) <= 0) { q.on = 0; S.fx('latch', .5, .8); }
  /* 날짜 */
  const d = max(q.d, dayAt(p.x)); if (d > q.d) { if ((q.tk += d - q.d) > 26) { q.tk = 0; S.fx('tick', .1, .9 + d / 9000); } q.d = d; } if (q.dn !== q.d && G.dayN) { q.dn = q.d; G.dayN.innerHTML = `<b>${q.d.toLocaleString('en-US')}</b>일째`; }
  if (q.t > .8 && q.t < 5 && p.x < X0 + 60) G.hint(G.touch ? '▶ 버튼으로 걷는다' : G.padOn ? '[왼쪽 막대] 로 걷는다' : '[D] 로 걷는다'); else if (!q.ask && !q.got) G.hint(i || !q.li || q.sk ? '' : G.touch ? '화면을 누르면 말이 넘어간다' : G.padOn ? '[RT] 를 누르면 말이 넘어간다' : '[마우스 왼쪽] 을 누르면 말이 넘어간다');
  /* 못이 운다 */
  if (q.quake > 0) { q.quake -= DT; if (G.n % 7 === 0) G.shake(3 * min(1, q.quake)); if (G.n % 3 === 0) q.dust.push({ x: G.cam.x + G.W * hash1(G.n, 3), y: 24, v: 0, t: 0, s: 1 + (hash1(G.n, 5) * 2 | 0) }); }
  for (const e of q.dust) { e.t += DT; e.v += 260 * DT; e.y = min(289, e.y + e.v * DT); } if (q.dust.length) q.dust = q.dust.filter((e) => e.t < 1.6);
  /* 윈치를 멘다 */
  const last = i === N - 1 && q.li >= L.length && G.sayT <= .35; if (last && !q.got) { q.ask = (q.ask || 0) + DT; G.hint(G.touch ? '화면을 눌러 윈치를 멘다' : G.padOn ? '[RT] 를 눌러 윈치를 멘다' : '[마우스 왼쪽] 을 눌러 윈치를 멘다'); if (p.x < HOOK - 34) G.hint('윈치 앞으로 간다'); else if (q.tap || (G.key.j && q.ask > .6)) { q.got = .001; q.ask = 0; G.hint(''); S.fx('latch', 1); S.fx('gear', .7, .8); S.pin(); G.stopF(8, 'stop'); G.shake(9); G.ring(p.x, 262, 0xffb464, 90); p.f = 1; p.vx = 0; } }
  q.tap = 0; /* 한 프레임보다 짧게 톡 눌러도 놓치지 않는다 */
  if (q.got) { q.got += DT; if (q.got > .55 && !q.m1) { q.m1 = 1; S.music('day', .05); S.fx('chain', .5, 1); G.say('“새벽아. *아빠가 데리러 갈게.*”', 0, 3.6); } if (q.got > 1.7 && !q.dr) { q.dr = .001; S.fx('door', .8); G.shake(4); G.hint(G.touch ? '▶ 버튼으로 나간다' : G.padOn ? '[왼쪽 막대] 로 나간다' : '[D] 로 나간다'); } if (q.dr) q.dr = min(1, q.dr + DT * 1.6); if (p.x > DOOR + 20 || q.got > 26) { q.out = 1; endRoom(G); } }
}
function groan(G, q) { q.quake = 1.7; const S = G.snd; S.tone(58, 1.8, .4, 'sawtooth', 0, 43); S.tone(87, 1.6, .16, 'triangle', .1, 61); S.fx('bell', .3, .42); S.fx('wall', .4, .5); G.shake(7); }
/** 칸마다 달라지는 겉모습: 붕대, 센 머리, 이불을 덧댄 망토, 마지막에 윈치 */
export function roomLook(G, o) { const q = G.q, k = q.look, on = q.got > 0; o.bare = k < 1 ? 1 : 0; o.plain = k < 4 ? 1 : 0; o.grown = k > 2 ? 1 : 0; o.wheel = on; o.nail = on ? undefined : false; if (o.mode === 'run') o.a = on ? .3 : .1; if (on) { o.spin = G.p.spin + G.t * 5 * clamp(1.6 - q.got, 0, 1); o.hot = clamp(q.got < 1.6 ? q.got : 2.4 - q.got, 0, .8); if (q.got < .55) o.mode = 'kneel'; } }

/* ---------- 그리기 */
let ST = null; const W2 = (B, x, y, w, h, a, b, c) => { B.rect(x, y, w, h, a); B.rect(x, y, w, 1, b); if (c !== undefined) B.rect(x, y + h - 1, w, 1, c); };
const word = (f, s, x, y, k, c, a) => { for (const [u, v, n] of ink(s).r) f.rect(x + u * k, y + v * k, n * k, k, c, a); };
/** 벽에 거는 윈치 */
function winch(B, x, y, r, sp, dusty) { const I = PC.iron, Q = PC.quilt; for (let i = 0; i < 10; i++) { const a = sp + i * TAU / 10; B.rect(round(x + cos(a) * (r + 1)) - 1, round(y + sin(a) * (r + 1)) - 1, 3, 3, I[1]); } B.circle(x, y, r, I[1]); B.circle(x, y, r - 1, I[2]); B.circle(x, y, r - 3, Q[0]); B.circle(x, y, r - 5, I[1]); for (let i = 0; i < 5; i++) { const a = sp + i * TAU / 5; B.line(x, y, x + cos(a) * (r - 4), y + sin(a) * (r - 4), 1.4, I[3]); } B.circle(x, y, 4, I[0]); B.circle(x, y, 2, PC.ember[dusty ? 0 : 1]); if (dusty) for (let i = 0; i < 9; i++) { const a = -2.6 + i * .27; B.rect(round(x + cos(a) * r) - 1, round(y + sin(a) * r) - 1, 3, 1, 0xb09a88); } }
export function drawRoom(G, r) {
  const q = G.q, f = r.fx, B = r.batch, c = G.cam, t = G.t, C = R.CLAY, I = R.IRON; ST ||= { a: K.makeStyle({ z: .46, occ: 0, emis: 0, outline: null, shade: 'flat' }), b: K.makeStyle({ z: .43, occ: 0, emis: 0, outline: null, shade: 'flat' }), n: K.makeStyle({ z: .3, occ: 0, emis: 0, outline: null, shade: 'flat' }) };
  const seen = (x, w = 60) => x + w > c.x - 10 && x - w < c.x + G.W + 10;
  /* 벽의 금: 하루에 하나 */
  f.style({ blend: 'alpha', lit: false, gain: 1, z: .47 }); for (let i = 0; i < N; i++) { const n = min(q.d, DAY[i + 1]) - DAY[i] + (i ? 0 : 1), x0 = bx(i) + 32, cols = floor((BAY - 64) / 4), rows = max(1, Math.ceil((DAY[i + 1] - DAY[i]) / cols)); if (n <= 0 || !seen(bx(i) + BAY / 2, BAY / 2)) continue; for (let k = max(0, floor((c.x - x0) / 4)) * rows; k < n; k++) { const col = floor(k / rows), x = x0 + col * 4; if (x > c.x + G.W) break; const h = hash1(k, i + 3); f.rect(x, 186 + (k % rows) * 5 + (h < .2 ? 1 : 0), 1, h > .85 ? 3 : 4, h < .12 ? 0xc48c68 : 0xf0d8b8, .5 + .3 * hash1(k, 9)); } }
  /* 분필로 적은 햇수 */
  for (let i = 0; i <= q.bay; i++) { const x = bx(i) + 212; if (!seen(x + 50, 80)) continue; const a = i < q.bay ? .8 : clamp((G.p.x - bx(i) - 10) / 60, 0, .85); word(f, YEAR[i], x, 128, 3, 0xf6e6c6, a); word(f, YEAR[i], x + 1, 129, 3, 0xd9b48c, a * .3); }
  /* 창으로 드는 빛: 언제나 같은 자리에 떨어진다 */
  for (let i = 0; i < N; i++) { const [x, y, w, h] = pane(i); if (!seen(x + w, 200)) continue; f.style({ blend: 'add', lit: false, gain: 1, z: .455 }); for (let k = 0; k < 2; k++) { const a = x + 3 + k * (w / 2), b = w / 2 - 6; for (let u = 0; u < 4; u++) f.quad(a + u * 5, y + h + 8, a + b - u * 5, y + h + 8, a + b + 88 - u * 8, 290, a + 74 + u * 8, 290, 0xffc070, .045); } f.style({ blend: 'alpha', lit: false, gain: 1, z: .415 }); r.addLight({ x: x + w / 2 + 74, y: 262, radius: 130, color: [1, .72, .42], intensity: .34, soft: true }); r.addLight({ x: x + w / 2, y: y + h * .6, radius: 100, color: [1, .84, .56], intensity: .5, soft: true }); f.style({ blend: 'add', lit: false, gain: 1, z: .4, air: true }); for (let k = 0; k < 14; k++) { const u = (hash1(k, i + 2) + t * .012 * (1 + hash1(k, 4))) % 1, X = x + 20 + w * .8 * hash1(k, 6) + 80 * u + 4 * sin(t * .4 + k), Y = y + 40 + 180 * u; f.rect(round(X), round(Y), 1, 1, 0xffe0a8, .7 * sin(u * Math.PI)); } }
  for (let i = 0; i < N; i++) if (seen(bx(i) + BAY / 2, BAY / 2 + 40)) bay(G, r, i, B, f, t);
  /* 문: 마지막에 열린다 */
  if (seen(DOOR + 20)) { const [x, y, w, h] = door, k = q.dr || 0, o = k * k * (3 - 2 * k), dw = round(w * (1 - .82 * o)); B.style(ST.a); W2(B, x, y, dw, h, C[4], C[7], C[1]); for (let u = 9; u < dw; u += 12) B.rect(x + u, y, 1, h, C[2]); if (dw > 20) { B.rect(x, y + 14, dw, 3, C[2]); B.rect(x, y + 62, dw, 3, C[2]); B.rect(x + dw - 8, y + 42, 4, 3, 0xffd676); } if (o > 0) { f.style({ blend: 'add', lit: false, gain: 1, z: .41 }); for (let u = 0; u < 5; u++) f.quad(x + dw, y + u * 3, x + dw, y + h, x - 40 - u * 34, y + h, x - 40 - u * 34, y + h * (.52 + .08 * u), 0xffd890, .055 * o); r.addLight({ x: x + 14, y: y + 40, radius: 190, color: [1, .86, .56], intensity: 1.3 * o, soft: true }); } }
  /* 떨어지는 먼지 */
  f.style({ blend: 'alpha', lit: false, gain: 1, z: .39 }); for (const e of q.dust) f.rect(round(e.x), round(e.y), e.s, e.s + (e.y < 288 ? 1 : 0), 0xe0b88c, clamp(2 - e.t * 1.3, 0, .9));
}
/** 앞쪽 기둥: 지나갈 때마다 몇 해가 간다 */
export function drawPosts(G, r) {
  const B = r.batch, c = G.cam, C = R.CLAY; B.style(ST.n); for (let i = 1; i < N; i++) { const x = bx(i) - 27; if (x > c.x + G.W || x + 54 < c.x) continue; B.rect(x, 0, 54, 360, C[1]); B.rect(x, 0, 4, 360, C[3]); B.rect(x + 4, 0, 2, 360, C[2]); B.rect(x + 46, 0, 8, 360, C[0]); for (let y = 16 + (i * 37) % 60; y < 360; y += 74) { B.rect(x + 12, y, 1, 30, C[0]); B.rect(x + 28, y + 26, 1, 40, C[0]); B.rect(x + 38, y - 8, 1, 22, C[2]); } B.rect(x - 4, 290, 62, 70, C[1]); B.rect(x - 4, 290, 62, 2, C[3]); B.rect(x - 4, 26, 62, 14, C[1]); B.rect(x - 4, 26, 62, 1, C[3]); }
}
/** 방 한 칸: 침대, 책상과 무전기, 걸어 둔 윈치. 해가 갈수록 낡는다 */
function bay(G, r, i, B, f, t) {
  const q = G.q, x = bx(i), C = R.CLAY, I = R.IRON, Q = PC.quilt, Ln = PC.line, y = 290; B.style(ST.b);
  /* 침대와 딸의 이불. 9년째부터는 이불이 없다 */
  { const a = x + 52; B.rect(a, y - 30, 4, 30, C[3]); B.rect(a, y - 30, 1, 30, C[6]); B.rect(a + 92, y - 20, 4, 20, C[3]); W2(B, a + 4, y - 14, 88, 5, C[4], C[6], C[1]); B.rect(a + 5, y - 20, 86, 6, 0xb58a78); B.rect(a + 5, y - 20, 86, 1, 0xdcbf9c); B.rect(a + 6, y - 24, 18, 5, 0xdcbf9c); B.rect(a + 6, y - 24, 18, 1, 0xf6e6c6); if (i < 4) { B.rect(a + 28, y - 23, 62, 11, Q[1]); for (let k = 0; k < 5; k++) { B.rect(a + 28 + k * 13, y - 23, 6, 5, Ln[1]); B.rect(a + 34 + k * 13, y - 18, 6, 6, k & 1 ? Ln[2] : Q[0]); } B.rect(a + 28, y - 23, 62, 1, Q[2]); B.rect(a + 28, y - 12, 62, 1, Ln[0]); } B.rect(a + 5, y - 9, 86, 9, C[1]); }
  /* 책상과 무전기 */
  { const a = x + 224; W2(B, a, y - 34, 92, 4, C[6], C[9], C[2]); B.rect(a + 3, y - 30, 86, 3, C[2]); B.rect(a + 5, y - 30, 4, 30, C[4]); B.rect(a + 83, y - 30, 4, 30, C[3]); W2(B, a + 56, y - 30, 26, 13, C[4], C[6], C[1]); B.rect(a + 67, y - 25, 4, 2, 0xe8c496);
    const rx = a + 26, ry = y - 58; W2(B, rx, ry, 38, 24, I[3], I[6], I[1]); B.rect(rx, ry, 1, 24, I[5]); for (let k = 0; k < 5; k++) B.rect(rx + 4, ry + 5 + k * 3, 12, 1, I[1]); B.rect(rx + 20, ry + 4, 15, 8, I[0]); B.circle(rx + 23, ry + 18, 2, I[5]); B.circle(rx + 31, ry + 18, 2, I[5]); B.line(rx + 34, ry, rx + 42, ry - 40, 1, I[5]); /* 마이크 */ B.rect(a + 72, y - 36, 9, 2, I[2]); B.line(a + 76, y - 36, a + 74, y - 46, 1, I[4]); B.rect(a + 71, y - 50, 6, 5, I[4]); B.rect(a + 71, y - 50, 6, 1, I[7]);
    const cur = i === q.bay, blue = cur && q.wave > 0, on = cur && (q.on > 0 || blue), nd = on ? .5 + .4 * sin(t * (blue ? 5 : 17)) : .12 + .03 * sin(t * 2 + i); f.style({ blend: 'add', lit: false, gain: 1, z: .425 }); f.rect(rx + 21, ry + 5, 13, 6, blue ? 0x2c74ac : 0x8a5a24, on ? 1 : .55); f.rect(rx + 21 + round(12 * nd), ry + 5, 1, 6, blue ? 0xd8f4ff : 0xffe0a0, 1); f.rect(rx + 35, ry + 2, 1, 1, on ? 0xc8e020 : 0x6a7a10, 1); if (on) for (let k = 1; k < 4; k++) { const u = (t * 1.4 + k / 3) % 1; f.ring(rx + 42, ry - 40, 4 + 15 * u, 1, blue ? 0x8fd3f7 : 0xffb464, .7 * (1 - u)); } r.addLight({ x: rx + 27, y: ry + 8, radius: blue ? 120 : 54, color: blue ? [.35, .72, 1] : [1, .7, .34], intensity: blue ? 1.1 : on ? .7 : .3, soft: true });
    /* 하나만 늘 깨끗한 사진. 옆의 빈 통은 늘어난다 */ B.style(ST.b); B.rect(a + 8, y - 49, 13, 15, 0xe8c496); B.rect(a + 9, y - 48, 11, 13, 0x603243); B.rect(a + 10, y - 45, 4, 10, 0x2e2028); B.rect(a + 11, y - 47, 3, 3, 0xe2a374); B.rect(a + 15, y - 41, 4, 6, 0x8fd3f7); B.rect(a + 15, y - 44, 4, 3, 0xf6d3b4); for (let k = 0; k < min(9, i * 2); k++) { const cx = a + 96 + (k % 5) * 8 - (k > 4 ? -4 : 0), cy = y - 8 - (k > 4 ? 8 : 0); B.rect(cx, cy, 7, 8, k % 3 ? I[4] : 0xa85c54); B.rect(cx, cy, 7, 1, I[7]); B.rect(cx, cy + 3, 7, 2, k % 3 ? 0xb07a4a : 0xe8c496); } }
  /* 창턱의 화분: 첫 해에만 살아 있다 */
  { const [wx, wy, ww, wh] = pane(i), a = wx + ww - 24, b = wy + wh; B.rect(a, b - 8, 12, 8, 0xa85c54); B.rect(a - 1, b - 9, 14, 2, 0xd98a6a); if (i < 2) { const g = i ? [0x7a4a38, 0x9c6a48] : [0x4a8438, 0x86b24a]; B.line(a + 6, b - 9, a + 6, b - (i ? 15 : 21), 1, g[0]); for (const [u, v] of i ? [[-4, -12], [5, -11]] : [[-5, -17], [6, -19], [-3, -23], [4, -14]]) B.quad(a + 6, b + v + 3, a + 6 + u, b + v, a + 6 + u * 1.3, b + v + 3, a + 6, b + v + 5, g[1]); } }
  /* 윈치: 걸어 둔 채 먼지가 앉는다 */
  if (!(i === N - 1 && q.got)) { const a = i === N - 1 ? HOOK : x + 368, b = 216; if (i < N - 1 || !q.got) { B.style(ST.b); B.rect(a - 1, b - 24, 3, 8, I[3]); B.rect(a - 1, b - 25, 6, 2, I[6]); winch(B, a, b, 15, .2 + i + (q.quake > 0 && i === q.bay ? .12 * sin(t * 40) : 0), i > 0); } }
  /* 거미줄과 금 */
  if (i > 2) { const [wx, wy] = pane(i); f.style({ blend: 'alpha', lit: false, gain: 1, z: .44 }); for (let k = 0; k < 4; k++) { f.line(wx, wy + 4 + k * 7, wx + 4 + k * 7, wy, 1, 0xf6e6c6, .4); } f.line(wx, wy, wx + 24, wy + 22, 1, 0xf6e6c6, .4); f.line(wx, wy, wx + 11, wy + 27, 1, 0xf6e6c6, .35); }
  if (i === N - 1) { f.style({ blend: 'alpha', lit: false, gain: 1, z: .468 }); let a = x + 196, b = 22; for (let k = 0; k < 15; k++) { const u = a + 9 * (hash1(k, 3) - .4), v = b + 6 + 7 * hash1(k, 4); f.line(a, b, u, v, k < 5 ? 2 : 1, 0x2a1220, .9); if (k % 4 === 1) f.line(u, v, u + 12 * (hash1(k, 6) - .5), v + 9, 1, 0x2a1220, .8); a = u; b = v; } }
}
