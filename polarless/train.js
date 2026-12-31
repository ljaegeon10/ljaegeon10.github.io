// 훈련장: 12년 전에 녹음한 안내를 들으며 조작을 하나씩 손에 익힌다. 벽의 판에는 누르는 키가 그려져 있고, 누르면 켜진다
import * as K from './art/kit.js';
import { caps } from './bubble.js';
const { R, clamp } = K, rnd = Math.round, DT = 1 / 60;
export const TRAIN = {
  ch: 0, place: 'gear', tr: 1, card: 1, name: '훈련장', sub: '12년 전, 기술자들을 가르치던 곳', music: 'day',
  map: 'g620 b40,30,30@230 b44,52,52@380 T@150:p1 D@560:t1 g420 T@190:p2 D@320:t2 _250 g640 T@200:p3 D@430:t3 X@590:150 g560 r@250 r@340 r@430 T@150:p4 D@520:t4 g420 T@170:p5 D@330:t5 _270 b250,210,100@10 g520 T@150:p6 D@290:t6 L@350:220,1.89,.62,0 L@410:220,1.89,.62,.4 L@470:220,1.89,.62,.8 g520 T@170:p7 Q@170:ps D@410:ps _230 g330 T@70:p8 r@150 r@250 _260 g280 X@170:150 g240 L@90:220,2.27,.66,0 L@160:220,2.27,.66,.4 g320',
};
/* 키 그림: [글자, 켜지는 때]. '<'와 '>'는 마우스의 왼쪽과 오른쪽 */
const L = ['A', (G) => G.key.l], D = ['D', (G) => G.key.r], J = ['Space', (G) => G.key.j], P = ['<', (G) => G.mouse.down || G.p.hook], Z = ['>', (G) => G.p.zip > 0], E = ['E', (G) => G.p.zip > 0], S1 = ['Shift', (G) => G.key.slow], S2 = ['F', (G) => G.key.slow], Q = ['Q', (G) => G.shd];
const as = (k, t) => [t, k[1]], T = (k, t) => [[as(k, t)]];
/** 자리마다: 하는 말, 판에 적힌 것(자판 · 터치 · 게임패드), 아래 안내, 해야 할 횟수. 말하는 사람은 m 녹음 속의 아빠, k 녹음 속의 새벽이, t 지금의 나 */
const ST = [
  { m: 'p1', id: 't1', n: 2, t: '달리기와 뛰기', kb: [[L, D, '달린다'], [J, '뛴다']], tc: [[as(L, '◀'), as(D, '▶'), '달린다'], [as(J, '▲'), '뛴다']], pd: [[as(L, '왼쪽 막대'), '달린다'], [as(J, 'A'), '뛴다']], h: ['[A] [D] 로 달리고 [Space] 로 두 번 뛴다', '◀ ▶ 버튼으로 달리고 ▲ 버튼으로 두 번 뛴다', '[왼쪽 막대] 로 달리고 [A] 로 두 번 뛴다'],
    say: [['t', '못을 박는 건 12년 만이다. 손부터 풀고 간다.'], ['m', '“항성 기술자 훈련장입니다. 기본부터 하겠습니다.”'], ['t', '12년 전에 녹음한 안내 방송이다. 새벽이 목소리가 있어서 지우지 못했다.'], ['k', '“아빠 목소리 +완전 딱딱해!+”'], ['m', '“…새벽아, 지금 녹음 중이야.”']] },
  { m: 'p2', id: 't2', n: 2, t: '못 박고 돌기', kb: [[P, '하늘에 대고 누르고 있는다']], tc: [['하늘을 누르고 있는다']], pd: [[as(P, 'RT'), '누르고 있는다']], h: ['하늘에 대고 [마우스 왼쪽] 을 누르고 있으면 돈다. 두 번', '하늘을 누르고 있으면 돈다. 두 번', '[RT] 를 누르고 있으면 돈다. 두 번'],
    say: [['m', '“하늘에 못을 박고, 누르고 있으면 몸이 돕니다.”']], end: [['m', '“누르는 건 누구나 해요. +놓는 게+ 기술입니다.”'], ['t', '...']] },
  { m: 'p3', id: 't3', n: 2, bar: 1, t: '놓는 순간', kb: [[P, '파랗게 빛날 때 뗀다']], tc: [['파랗게 빛날 때 손을 뗀다']], pd: [[as(P, 'RT'), '파랗게 빛날 때 뗀다']], h: ['돌다가 줄이 파랗게 빛날 때 [마우스 왼쪽] 을 뗀다', '돌다가 줄이 파랗게 빛날 때 손을 뗀다', '돌다가 줄이 파랗게 빛날 때 [RT] 를 뗀다'],
    say: [['m', '“줄이 +파랗게+ 빛날 때 놓으세요. 제일 멀리 날아갑니다.”'], ['k', '“나는 그거 세 번에 +한 번+밖에 안 되던데.”'], ['m', '“세 번에 한 번이면 잘하는 거야.”']], end: [['m', '“금 간 벽도 그렇게 날아가면 부서집니다.”']] },
  { m: 'p4', id: 't4', n: 3, t: '끌려가 베기', kb: [[P, '인형을 겨누고 누른다']], tc: [['인형을 누른다']], pd: [[as(P, 'X'), '가까운 인형에게 날아간다']], h: ['인형을 겨누고 [마우스 왼쪽] 을 누른다', '인형을 누른다', '[X] 를 누르면 가까운 인형에게 날아가 벤다'],
    say: [['m', '“연습용 인형입니다. 겨누고 누르면 몸이 끌려갑니다.”'], ['k', '“+인형 힘내라!+”'], ['m', '“…”']] },
  { m: 'p5', id: 't5', n: 2, ab: 'zip', t: '곧게 당기기', kb: [[Z, '또는', E, '겨눈 쪽으로 곧게 난다']], tc: [[as(Z, '⇢'), '앞으로 곧게 난다']], pd: [[as(Z, 'B'), '겨눈 쪽으로 곧게 난다']], h: ['[마우스 오른쪽] 이나 [E] 를 누른다. 공중에서도 된다', '⇢ 버튼을 누른다. 공중에서도 된다', '[B] 를 누른다. 공중에서도 된다'],
    say: [['m', '“여기부터는 연습용 장치입니다. 이 방에서만 움직여요.”'], ['k', '“왜? 아빠 윈치에도 +달면 되잖아.+”'], ['m', '“톱니가 하나 모자라.”']], end: [['m', '“천장이 낮은 곳에서는 못 대신 이걸 쓰세요.”']] },
  { m: 'p6', id: 't6', n: 3, ab: 'slow', t: '느리게 하기', kb: [[S1, '또는', S2, '누르고 있는 동안 느려진다']], tc: [[as(S1, '◔'), '누르고 있는 동안 느려진다']], pd: [[as(S1, 'LT'), '누르고 있는 동안 느려진다']], h: ['[Shift] 나 [F] 를 누르고 있는다', '◔ 버튼을 누르고 있는다', '[LT] 를 누르고 있는다'],
    say: [['m', '“2번 장치. 누르고 있으면 주변이 느려집니다.”'], ['k', '“그건 +내가+ 생각한 거야! 지각할 때 쓰려고!”'], ['m', '“…네. 아이디어 제공, 온새벽.”']], end: [['m', '“빛이 켜지기 전에 누르세요. 꺼진 틈이 길어집니다.”']], hg: ['빛 앞에서 [Shift] 나 [F] 를 누르고, 꺼진 틈에 지나간다', '빛 앞에서 ◔ 버튼을 누르고, 꺼진 틈에 지나간다', '빛 앞에서 [LT] 를 누르고, 꺼진 틈에 지나간다'] },
  { m: 'p7', id: 't7', n: 1, ab: 'shade', t: '그림자 두고 가기', kb: [[Q, '판 위에 서서 누른다']], tc: [[as(Q, '●'), '판 위에 서서 누른다']], pd: [[as(Q, 'Y'), '판 위에 서서 누른다']], h: ['판 위에 서서 [Q] 를 누르면 그림자가 대신 서 있는다', '판 위에 서서 ● 버튼을 누르면 그림자가 대신 서 있는다', '판 위에 서서 [Y] 를 누르면 그림자가 대신 서 있는다'],
    say: [['m', '“3번 장치. 판을 밟고 있을 사람이 없을 때, 그림자를 두고 갑니다.”'], ['k', '“~좀 무섭다…~”'], ['m', '“무서우면 안 써도 돼.”']], hg: ['그림자가 판을 밟는 동안 문이 열려 있다'] },
  { m: 'p8', id: 't8', n: 0, t: '전부 이어서', kb: [['끝까지 가 본다']], tc: [['끝까지 가 본다']], pd: [['끝까지 가 본다']], h: [''],
    say: [['m', '“마지막입니다. 배운 걸 이어서 가 보세요.”']], end: [['k', '“아빠, 끝났어? +집에 가자!+”'], ['m', '“응. 금방 가.”'], ['t', '연습용 장치는 여기 두고 간다.'], ['t', '“…금방 갈게, 새벽아.”']], far: 1250 },
];
const mode = (G) => (G.touch ? 1 : G.padOn ? 2 : 0);
export function trainBegin(G) {
  const at = {}; for (const q of G.objs) if (q.k === 'T') at[q.m] = q; for (const e of G.en) { e.dm = 1; e.up = 1; }
  G.tr = { k: -1, c: 0, q: [], was: {}, sl: 0, re: {}, at, lit: ST.map(() => 0), fin: ST.map(() => 0), last: 0 };
}
/** 한 틱: 지금 자리에서 해야 할 것을 세고, 다 했으면 문을 연다 */
export function stepTrain(G) {
  const t = G.tr, p = G.p, w = t.was, s = ST[t.k], n = ST[t.k + 1], m = mode(G); if (n && p.x > t.at[n.m].x - (n.m === 'p1' ? 999 : 170) && (!s || t.fin[t.k])) { t.k++; t.c = 0; t.sl = 0; t.q = [...n.say]; /* 빨리 지나가면 앞자리의 남은 말은 건너뛴다 */ if (n.ab) { G.ab[n.ab] = 1; G.showAb(); G.snd.fx('latch', .7); } t.h = undefined; }
  const e = ST[t.k]; if (!e) return; let up = 0;
  if (!t.fin[t.k]) {
    if (e.m === 'p1') up = w.on && !p.on && p.vy < -200 && !(p.fly > 0) ? 1 : 0; else if (e.m === 'p2') { if (p.pin && p.rot > 3.8 && !p.pin.told) { p.pin.told = 1; up = 1; } } else if (e.m === 'p3') up = G.stat.dawn > w.dawn ? 1 : 0; else if (e.m === 'p4') up = Math.max(0, G.stat.cut - w.cut); else if (e.m === 'p5') up = p.zip > 0 && !(w.zip > 0) ? 1 : 0; else if (e.m === 'p6') { if (G.sl) t.sl += DT; if (t.sl > .5) { t.sl = 0; up = 1; } } else if (e.m === 'p7') up = G.shd ? 1 : 0; else if (e.m === 'p8') up = p.x > t.at.p8.x + e.far ? 1 : 0;
    if (up) { t.c = Math.min(e.n || 1, t.c + up); t.lit[t.k] = .35; if (e.n) { G.snd.box([0, 4, 7, 12][t.c] ?? 12, 0, .2); } if (t.c >= (e.n || 1)) { t.fin[t.k] = 1; G.perm[e.id] = 1; if (e.n) { G.snd.fx('star', .5); G.ring(t.at[e.m].x, G.S.base - 140, 0xc8e020, 40); } if (e.end) t.q.push(...e.end); } }
  }
  w.on = p.on; w.dawn = G.stat.dawn; w.cut = G.stat.cut; w.zip = p.zip; t.lit = t.lit.map((v) => Math.max(0, v - DT));
  if (!t.fin[3]) for (let i = 0; i < 3; i++) if (!G.en.some((q) => q.i === i)) { t.re[i] = (t.re[i] || 0) + DT; if (t.re[i] > 1.3) { t.re[i] = 0; const q = G.foe1(i); q.dm = 1; q.up = 0; G.en.push(q); } }
  for (const q of G.en) { q.dm = 1; q.up = Math.min(1, (q.up ?? 1) + DT * 4); }
  const h = !t.fin[t.k] ? e.h[m] ?? e.h[0] : e.hg ? e.hg[m] ?? e.hg[0] : ''; if (h !== t.h) { t.h = h; G.hint(h); }
  if (t.q.length && !(G.sayT > .35)) { const [who, s2] = t.q.shift(), b = t.at[ST[t.k].m]; G.say(s2, who === 'k' ? 1 : 0, 2.4, 0, who === 't' ? {} : { k: who, under: 84, at: () => [b.x + (who === 'k' ? 34 : -34), G.S.base - 180 + (ST[t.k].dy || 0)] }); }
}
export const trainWait = (G) => G.tr && (G.tr.q.length > 0 || G.sayT > .3);
/** 연습용 인형: 말뚝에 묶은 자루. 베이면 터지고, 다시 올라온다 */
export function drawDummy(G, r, e, st) {
  const B = r.batch, X = rnd(e.x), Y = rnd(e.y + 52 * (1 - e.up)), s = rnd(Math.sin(G.t * 1.7 + e.i) * .8), C = [0x4a2f22, 0x7c5636, 0xb08650, 0xd8b478, 0xf0d8a0]; B.style(st.back); B.rect(X - 9, e.y - 3, 18, 3, 0x2a1c1c); if (e.up <= 0) return;
  const cut = (y, h) => Math.max(0, Math.min(h, e.y - y)), q = (x, y, w, h, c) => { const k = cut(y, h); if (k > 0) B.rect(x, y, w, k, c); };
  q(X - 2, Y - 36, 4, 36, C[0]); q(X - 2, Y - 36, 1, 36, C[1]); q(X - 15 + s, Y - 33, 30, 3, C[0]); q(X - 15 + s, Y - 33, 30, 1, C[1]); for (const d of [-1, 1]) { q(X + d * 14 - 3 + s, Y - 35, 6, 7, C[2]); q(X + d * 14 - 3 + s, Y - 35, 6, 1, C[3]); }
  q(X - 8 + s, Y - 35, 16, 22, C[2]); q(X - 9 + s, Y - 32, 18, 16, C[2]); q(X - 8 + s, Y - 35, 16, 2, C[3]); q(X + 5 + s, Y - 33, 4, 19, C[1]); q(X - 7 + s, Y - 14, 14, 2, C[1]); q(X - 5 + s, Y - 12, 3, 4, C[3]); q(X + 2 + s, Y - 12, 3, 5, C[3]);
  q(X - 6 + s, Y - 47, 12, 12, C[3]); q(X - 5 + s, Y - 48, 10, 14, C[3]); q(X + 3 + s, Y - 46, 3, 11, C[2]); q(X - 5 + s, Y - 48, 10, 1, C[4]); q(X - 5 + s, Y - 36, 10, 2, 0x9c3a28); for (const d of [-3, 2]) { q(X + d + s, Y - 43, 2, 2, C[0]); } q(X - 2 + s, Y - 39, 5, 1, C[0]);
  q(X - 5 + s, Y - 29, 9, 9, 0x9c3a28); q(X - 4 + s, Y - 28, 7, 7, 0xf0d8a0); q(X - 2 + s, Y - 26, 3, 3, 0x9c3a28);
}
/* ---------- 벽의 판 */
const TX = {}; let cx = null;
/** 글자를 점으로: [x, y, 폭] 의 묶음 */
export function ink(s) {
  if (TX[s]) return TX[s]; if (!cx) { cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); cx.canvas.width = 260; cx.canvas.height = 18; } if (!document.fonts.check('12px Galmuri11', s)) { document.fonts.load('12px Galmuri11', s); return { w: s.length * 11, r: [] }; }
  cx.clearRect(0, 0, 260, 18); cx.font = '12px Galmuri11, "IBM Plex Sans KR", sans-serif'; cx.textBaseline = 'alphabetic'; cx.fillStyle = '#fff'; cx.fillText(s, 1, 13); const w = Math.ceil(cx.measureText(s).width), d = cx.getImageData(0, 0, 260, 18).data, r = []; for (let y = 0; y < 18; y++) for (let x = 0; x < 260; x++) if (d[(y * 260 + x) * 4 + 3] > 120) { let n = 1; while (x + n < 260 && d[(y * 260 + x + n) * 4 + 3] > 120) n++; r.push([x - 1, y - 13, n]); x += n; } return (TX[s] = { w, r });
}
const wide = (q) => (typeof q === 'string' ? ink(q).w : q[0] === '<' || q[0] === '>' ? 13 : ink(q[0]).w + 9), GAP = 5, long = (row) => row.reduce((a, q) => a + wide(q) + GAP, -GAP);
export function drawTrain(G, r, st) {
  const t = G.tr, f = r.fx, B = r.batch, c = G.cam, m = mode(G); if (!t) return; const word = (s, x, y, col, a = 1) => { for (const q of ink(s).r) f.rect(x + q[0], y + q[1], q[2], 1, col, a); };
  ST.forEach((e, k) => {
    const X = t.at[e.m].x, row = [e.kb, e.tc, e.pd][m], W = Math.max(ink(e.t).w, ...row.map(long)) + 24, w2 = W >> 1, H = 22 + row.length * 21 + (e.bar ? 14 : 0) + (e.n ? 15 : 2), x0 = rnd(X - w2), y0 = G.S.base - 96 - H + (e.dy = clamp(rnd(c.y + 14 - (G.S.base - 96 - H)), 0, 26)); if (x0 > c.x + G.W + 20 || x0 + W < c.x - 20) return;
    const on = k === t.k, fin = t.fin[k], hot = t.lit[k] > 0, I = R.IRON, ac = fin ? 0xc8e020 : 0xffd676; B.style(st.back); for (const d of [-1, 1]) { B.rect(rnd(X + d * (w2 - 16)) - 1, 0, 3, y0, I[2]); B.rect(rnd(X + d * (w2 - 16)) - 1, 0, 1, y0, I[4]); } B.rect(x0 - 4, y0 - 4, W + 8, H + 8, I[1]); B.rect(x0 - 3, y0 - 3, W + 6, H + 6, I[5]); B.rect(x0 - 3, y0 + H + 1, W + 6, 2, I[2]); B.rect(x0 - 1, y0 - 1, W + 2, H + 2, I[2]); B.rect(x0, y0, W, H, on ? 0x1e1424 : 0x150e1a); for (const [a, b] of [[x0 - 2, y0 - 2], [x0 + W, y0 - 2], [x0 - 2, y0 + H], [x0 + W, y0 + H]]) B.rect(a, b, 2, 2, I[8]);
    for (const d of [-1, 1]) { const sx = rnd(X + d * 34); B.rect(sx - 7, y0 - 14, 14, 10, I[3]); B.rect(sx - 7, y0 - 14, 14, 1, I[7]); for (let i = 0; i < 3; i++) B.rect(sx - 5, y0 - 12 + i * 3, 10, 1, I[0]); }
    f.style({ blend: 'alpha', lit: false, gain: 1, z: .42 }); f.rect(x0, y0 + 17, W, 1, ac, on || fin ? .8 : .3); word(e.t, rnd(X - ink(e.t).w / 2), y0 + 13, fin ? 0xc8e020 : 0xfff3e2, on || fin ? 1 : .55);
    let y = y0 + 23; for (const q of row) { let x = rnd(X - long(q) / 2); for (const v of q) { const w = wide(v); if (typeof v === 'string') word(v, x, y + 12, 0xe8dccb, on ? 1 : .55); else { const dn = on && v[1](G), a = on ? 1 : .55, y1 = y + (dn ? 1 : 0); if (v[0] === '<' || v[0] === '>') { f.rect(x + 1, y1 - 1, 11, 17, 0x0b0712, a); f.rect(x, y1 + 1, 13, 13, 0x0b0712, a); f.rect(x + 1, y1, 11, 15, 0xfff3e2, a); f.rect(x + 1, y1 + 6, 11, 1, 0x0b0712, a); f.rect(x + 6, y1, 1, 6, 0x0b0712, a); f.rect(v[0] === '<' ? x + 1 : x + 7, y1, 5, 6, dn ? 0xc8e020 : 0xff8c2e, a); } else { if (!dn) f.rect(x, y + 14, w, 2, 0x8a6a5a, a); f.rect(x, y1, w, 14, dn ? 0xc8e020 : 0xfff3e2, a); word(v[0], x + 5, y1 + 11, 0x1b0f1c, a); } } x += w + GAP; } y += 21; }
    if (e.bar) { const bw = W - 34, bx = x0 + 17, h0 = clamp(G.h0 / 1.12, 0, 1), h1 = clamp(G.h1 / 1.12, 0, 1), v = on && G.p.pin ? clamp(G.p.hot / 1.12, 0, 1) : 0; f.rect(bx - 1, y + 1, bw + 2, 8, 0x0b0712, 1); f.rect(bx, y + 2, bw, 6, 0x3a2a3a, 1); f.rect(rnd(bx + bw * h0), y + 2, rnd(bw * (h1 - h0)), 6, 0x4a8fc0, 1); if (v) f.rect(bx, y + 3, rnd(bw * v), 4, v > h0 ? 0xd8f4ff : 0xffb464, 1); f.rect(bx + rnd(bw * v) - 1, y, 2, 10, 0xfff3e2, 1); y += 14; }
    if (e.n) { const c2 = fin ? e.n : on ? t.c : 0; for (let i = 0; i < e.n; i++) { const x = rnd(X - (e.n * 11 - 5) / 2 + i * 11); f.rect(x, y + 1, 7, 7, 0x0b0712, 1); f.rect(x + 1, y + 2, 5, 5, i < c2 ? 0xc8e020 : 0x5a4a5a, 1); } }
    if (on || fin) r.addLight({ x: X, y: y0 + H / 2, radius: 100, color: fin ? [.75, .9, .3] : [1, .8, .5], intensity: hot ? 1.1 : .5, soft: true });
  });
}
