// 조작 키를 한눈에: 설정, 잠깐 멈춘 화면, 왼쪽 위 작은 표시가 모두 여기서 나온다
import { caps } from './bubble.js';
/* [하는 일, 자판과 마우스, 게임패드, 화면 누르기, 이야기에서 얻는 능력] */
const ROW = [
  ['달리기', '[A] [D] 또는 [←] [→]', '[왼쪽 막대]', '[◀] [▶]'], ['뛰기', '[Space] 또는 [W]', '[A]', '[▲]'], ['못 박고 돌기', '[마우스 왼쪽] 누르고 있기', '[RT] 누르고 있기', '하늘을 누르고 있기'], ['날아가며 베기', '돌다가 떼기', '돌다가 떼기', '돌다가 손 떼기'], ['끌려가 베기', '그림자에 대고 [마우스 왼쪽]', '[X]', '그림자를 누르기'],
  ['곧게 당기기', '[마우스 오른쪽] 또는 [E]', '[B]', '[⇢]', 'zip'], ['느리게 하기', '[Shift] 또는 [F] 누르고 있기', '[LT] 누르고 있기', '[◔] 누르고 있기', 'slow'], ['그림자 두고 가기', '[Q]', '[Y]', '[●]', 'shade'], ['잠깐 멈추기', '[Esc]', '[Start]', '메뉴 버튼'],
];
export const mode = (G) => (G.touch ? 2 : G.padOn ? 1 : 0);
/** 자판으로 적힌 안내를 게임패드 버튼으로 바꾼다 */
const PAD = [['[A] [D]', '[왼쪽 막대]'], ['마우스 오른쪽 버튼이나 [E]', '[B]'], ['[Shift] 나 [F]', '[LT]'], ['[Space] 나 클릭으로', '[A] 로'], ['[Space]', '[A]'], ['[Q]', '[Y]'], ['[E]', '[B]'], ['[Esc]', '[Start]'], ['하늘을 누르고 있으면', '[RT] 를 누르고 있으면'], ['그림자를 겨누고 누르면', '[X] 를 누르면']];
export const padSay = (t) => PAD.reduce((s, [a, b]) => s.split(a).join(b), t).replace(/^누르고 있으면/, '[RT] 를 누르고 있으면');
/** 모든 조작. 자판으로 하는 사람에게는 게임패드도 나란히 보여 준다 */
export function keyTable(G) {
  const t = G.touch, two = !t, ab = G.sc === 'title' ? null : G.ab || {}; return `<table class="keys"><thead><tr><th></th>${two ? '<th>자판과 마우스</th><th>게임패드</th>' : '<th>화면</th>'}</tr></thead><tbody>${ROW.map((r) => `<tr${ab && r[4] && !ab[r[4]] ? ' class="no"' : ''}><th scope="row">${r[0]}${ab && r[4] && !ab[r[4]] ? '<small>아직 얻지 못함</small>' : ''}</th>${two ? `<td>${caps(r[1])}</td><td>${caps(r[2])}</td>` : `<td>${caps(r[3])}</td>`}</tr>`).join('')}</tbody></table>`;
}
const CHIP = { zip: ['곧게 당기기', ['E', 'B']], slow: ['느리게', ['Shift', 'LT']], shade: ['그림자', ['Q', 'Y']] };
/** 왼쪽 위: 지금 쓸 수 있는 능력과 그 키 */
export const chips = (G) => (G.touch ? '' : Object.keys(CHIP).filter((k) => G.ab[k]).map((k) => `<span data-k="${k}">${caps(`[${CHIP[k][1][mode(G)]}]`)}${CHIP[k][0]}</span>`).join(''));
