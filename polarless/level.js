// 난이도 셋. 단계의 모양은 그대로 두고, 종소리와 파란 게이지의 길이, 톱니와 적의 빠르기만 바꾼다. '어려움'이 처음 만든 빠르기다
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; return e; };
/* h0~h1 파란 게이지의 시작과 끝 · heat 파란 동안 달아오르는 빠르기 · bell 종이 울리는 시간, r 종에 닿는 거리, pull 종을 누르면 끌려가는가 · gear 톱니가 풀리는(문이 닫히는) 시간 · beam 빛 창이 켜진 시간 · chase 뒤쫓는 어둠과 불길 · foe 적의 빠르기 · slow 느리게 하기의 길이 */
export const LEVELS = [
  { name: '쉬움', say: '종을 누르면 몸이 끌려가 친다. 종소리와 파란 게이지가 아주 길고 문도 천천히 닫힌다. 맞거나 떨어져도 매듭이 풀리지 않는다', h0: .42, h1: 1.5, heat: .15, bell: 3, r: 38, pull: 1, gear: 2.4, beam: .7, tide: 1.5, chase: .8, foe: .8, slow: 1.6 },
  { name: '보통', say: '종을 누르면 몸이 끌려가 친다. 종소리와 파란 게이지가 길고 문이 천천히 닫힌다. 처음이라면 이쪽', h0: .55, h1: 1.22, heat: .17, bell: 1.9, r: 32, pull: 1, gear: 1.6, beam: .85, tide: 1.25, chase: .92, foe: .92, slow: 1.25 },
  { name: '어려움', say: '종은 날아가는 몸으로만 울린다. 종소리도 파란 게이지도 짧고 문이 금방 닫힌다', h0: .7, h1: 1.08, heat: .21, bell: 1, r: 25, pull: 0, gear: 1, beam: 1, tide: 1, chase: 1, foe: 1, slow: 1 },
];
export const LEVELCSS = `
.pl .ov.wide{justify-content:safe center;overflow-y:auto}
.pl .seg{display:grid;grid-template-columns:repeat(3,1fr);gap:3px}.pl .ov .seg button{min-height:40px;padding:4px 6px;font-size:15px;background:#3a2136;color:#fff3e2}.pl .ov .seg button:hover{background:#54305a}.pl .ov .seg [aria-pressed=true]{background:#ff8c2e;color:#150c14}
.pl .lv{display:grid;gap:8px;width:min(620px,100%)}.pl .ov .lv button{display:grid;justify-items:start;grid-template-columns:5em minmax(0,1fr);gap:4px 16px;align-items:center;padding:12px 18px;text-align:left;background:#3a2136;color:#fff3e2;font-size:19px}.pl .ov .lv button:hover{background:#54305a}.pl .ov .lv button:focus{background:#ff8c2e;color:#150c14}.pl .lv small{font-size:15px;line-height:1.5}
@media(max-height:520px) and (min-aspect-ratio:1/1){.pl .ov .seg button{min-height:34px;font-size:14px}.pl .lv{gap:5px;width:min(700px,100%)}.pl .ov .lv button{padding:6px 14px;font-size:17px;min-height:44px}.pl .lv small{font-size:13px;line-height:1.4}}
`;
export const levelOf = (s) => (LEVELS[s.lv] ? s.lv : 1);
/** 지금 난이도를 장치에 입힌다. 놀다가 바꿔도 바로 달라진다 */
export function tune(G) {
  const D = G.D1; for (const q of G.objs || []) { if (q.k === 'W' || q.k === 'B') { q.hold0 ??= q.hold; q.hold = q.hold0 * (q.k === 'W' ? D.gear : D.bell); } else if (q.k === 'L') { q.du0 ??= q.du; q.du = q.du0 * D.beam; } }
}
/** 설정 안의 버튼 셋 */
export function levelRow(G) {
  const g = el('div', 'seg'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', '난이도'); LEVELS.forEach((l, i) => { const b = el('button', '', l.name); b.type = 'button'; b.title = l.say; b.setAttribute('aria-pressed', i === G.lv); b.onclick = () => { G.save.set.lv = i; G.apply(); G.store(); [...g.children].forEach((e, j) => e.setAttribute('aria-pressed', i === j)); }; g.append(b); }); return g;
}
/** 이야기를 처음부터 시작할 때 한 번 고른다 */
export function levelAsk(G, v, go) {
  v.className = 'ov wide'; v.innerHTML = '<h2>난이도</h2>'; const g = el('div', 'lv'); LEVELS.forEach((l, i) => { const b = el('button', '', `<b>${l.name}</b><small>${l.say}</small>`); b.type = 'button'; b.onclick = () => { G.save.set.lv = i; G.apply(); G.store(); go(); }; g.append(b); });
  const b = el('button', '', '돌아가기'); b.type = 'button'; b.dataset.back = 1; b.onclick = () => { v.remove(); G.title(); }; v.append(g, el('p', '', '설정에서 언제든 바꿀 수 있다'), b); g.children[G.lv].focus({ preventScroll: true });
}
/** 종도 그림자처럼 겨눌 수 있게 내놓는다 */
export const bells = (G) => (G.D1.pull ? G.objs.filter((q) => q.k === 'B' || q.k === 'K').map((q) => (q.aim ??= { bell: 1, x: q.x, y: q.y + 21 })) : []);
/* ---- 그림자의 이름: 못에 가까워질수록 한 글자씩 읽힌다. 다섯째 장부터는 다 보인다 */
const FIRST = '김이박최정강조윤장임한오서신권황안송류홍', LAST = '아은수진호연우민지현영석희태준경림선';
export const blur = (ch, n) => (ch < 2 ? '???' : ch === 2 ? FIRST[n % 20] + '??' : FIRST[n % 20] + '?' + LAST[(n * 7 + 3) % 18]);
export const BLURSAY = { 0: '벤 자리에 글자가 떴다가 흩어진다. 읽을 수가 없다.', 2: '이번에는 앞 글자가 읽힌다.', 3: '가운데만 비어 있다. …이름 같다.' };
/** 싸우는 상대의 이름. 막대 위에 남은 힘만큼 가려 둔다 */
export function bossName(G, b) {
  const o = G.S.boss, [n, age] = o.name.split(', '); if (G.S.ch < 3) return '???'; if (!o.last) return n[0] + '?' + n[2]; const u = b.hp / b.max; return u > .75 ? '???' : u > .5 ? n[0] + '??' : u > .25 ? n[0] + n[1] + '?' : n + ', ' + age;
}
