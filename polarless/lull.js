// 보스전의 자장가: 큰 그림자를 벨 때마다 바탕 곡 위에 자장가의 음이 하나씩 늘고, 늘수록 길어진다.
// 끝까지 가도 마지막 음은 비어 있다. 그 자리에서는 바탕 곡도 숨을 죽인다
export const STEP = .15, HEAD = .103, TOP = 14;
/* 한 소절 64칸: [시작 칸, 길이, 도에서 몇 반음 위]. 3박 자장가를 4박에 얹은 모양 */
const A = [[0, 10, 4], [10, 6, 7], [16, 10, 9], [26, 6, 7], [32, 10, 4], [42, 6, 2]], B = [[0, 10, 4], [10, 6, 7], [16, 10, 9], [26, 6, 12], [32, 10, 14], [42, 6, 12], [48, 12, 7]], C = [[0, 10, 12], [10, 6, 14], [16, 10, 16], [26, 6, 14], [32, 10, 12], [42, 6, 9], [48, 12, 7]];
/* 바탕 곡의 조가 바뀌는 대로 도의 높이도 따라간다. _dev에서 재었다 */
const KEY = [75, 75, 75, 75, 75, 75, 70, 77];
export const TURNS = [[0, 75], [57.7, 70], [67.3, 77]];
/* 벨 때마다 울리는 음의 차례 */
const ORDER = [...A, ...B, ...C, ...A].map((n) => n[2]);
/* 소리 파일의 칸: 악기마다 [미디 높이, 칸 번호] */
const AT = { box: [[79, 0], [86, 1], [93, 2]], str: [[62, 3], [68, 4], [74, 5], [80, 6]], cho: [[62, 7], [68, 8], [74, 9], [80, 10]], bra: [[62, 11], [68, 12], [74, 13], [80, 14]], nail: [[0, 15]] }, SLOT = 2.8;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** 다친 만큼(0..1) → 단계 1..14 */
export const stage = (u) => clamp(1 + Math.round(u * (TOP - 1)), 1, TOP);
/** 그 단계의 바탕 곡 크기 */
export const under = (L) => 1 - .01 * Math.max(0, L - 6);
/** 한 바퀴의 음. {k 시작 칸, d 길이(칸), v: [[악기, 미디, 크기, 좌우], ...]} 또는 {k, d, hole: 1} */
export function plan(L) {
  const out = [], len = [.3, .4, .52, .66, .82, 1][Math.min(L, 6) - 1], s = clamp((L - 2) / 6, 0, 1);
  for (let p = 0; p < 8; p++) {
    const M = L >= 8 && p % 4 === 1 ? B : L >= 9 && p % 4 === 2 ? C : A, n = L < 6 ? L : M.length, D = KEY[p];
    for (let i = 0; i < n; i++) {
      let [k, d, q] = M[i]; if (!p && !k) { k = 2; d -= 2; } d *= len; const m = D + q, v = [['box', m, .5, .12]]; if (L < 9) v.push(['box', m + 12, .16, .3]);
      if (s) v.push(['str', m - 12, .34 * s, -.3]); if (L >= 9) v.push(['str', m, .24, .28]); if (L >= 10) v.push(['cho', m - 12, .2 + .03 * (L - 10), .1]); if (L >= 12) v.push(['bra', m - 12, .16 + .05 * (L - 12), -.08]);
      const up = 1 + .06 * Math.max(0, L - 6); for (const q of v) q[2] *= up; out.push({ k: k + p * 64, d, v });
    }
    if (M === A && L >= 6) out.push({ k: p * 64 + 48, d: 8, hole: 1, v: [['nail', 0, .2 + .02 * (L - 6), 0]] });
  }
  return out;
}
/** i번째 칼질이 울리는 음 */
export const struck = (i, do_) => do_ + ORDER[clamp(i, 0, ORDER.length - 1)];
/** 파일을 푼 브라우저마다 앞에 붙는 빈칸이 달라, 첫 소리가 난 자리로 맞춘다 */
export function lead(b) { if (b.l0 !== undefined) return b.l0; const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .02) i++; return (b.l0 = i < d.length ? i / b.sampleRate - .1 : 0); }
/** 음 하나를 건다. r: 느려진 만큼. 돌려준 것의 s.playbackRate 를 바꾸면 울리는 도중에도 가라앉는다 */
export function voice(c, buf, out, [inst, m, g, pan], t, dur, r = 1) {
  const q = AT[inst].reduce((a, b) => (Math.abs(b[0] - m) < Math.abs(a[0] - m) ? b : a)), f = inst === 'nail' ? 1 : 2 ** ((m - q[0]) / 12), s = c.createBufferSource(), e = c.createGain(), ring = inst === 'box' || inst === 'nail', len = ring ? 2.6 / (f * r) : Math.min(dur, 2.55 / (f * r)), end = t + len; s.buffer = buf; s.playbackRate.value = f * r;
  e.gain.setValueAtTime(g, t); if (!ring) e.gain.setTargetAtTime(0, Math.max(t + .04, end - .05), .07); let o = e; if (c.createStereoPanner) { o = c.createStereoPanner(); o.pan.value = pan; e.connect(o); } s.connect(e); o.connect(out); s.start(t, Math.max(0, lead(buf) + q[1] * SLOT + .1 - .002)); s.stop(end + (ring ? 0 : .35)); return { s, f, end: end + .4 };
}
