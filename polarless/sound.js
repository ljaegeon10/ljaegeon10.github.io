// 소리: 배경음과 효과음은 CC0 파일(snd/, 출처는 snd/CREDITS.txt), 윈치 소리와 바람은 그 자리에서 합성한다
import { STEP, HEAD, TURNS, stage, under, plan, struck, voice } from './lull.js';
export const LOOP = { title: 114.0842, day: 179.5, glass: 165.63, dusk: 192.544, gear: 80.4, night: 142.6208, nail: 124.6353, boss: 80.5, chase: 77.2261, noon: 72.4, bike: 68.9714, last: 53.7333, dawn: 94.313, self: 77.8194, fall: 40.18, port: 99.7103, ship: 99.7103 };
/* 곡마다 잰 크기로 맞춘 값: 달리는 곡 -24dB 안팎, 보스와 쫓김은 조금 크게, 결말은 가장 크게 (_dev/mix.js) */
const LV = { title: 1.33, day: 1.52, glass: 1.21, dusk: 1.24, gear: 1.33, night: 1.53, nail: 1.39, boss: 1.6, chase: 1.63, noon: 1.21, bike: 1.51, last: 1.68, dawn: 1.8, self: 1.46, fall: 1.5, port: 1.19, ship: 1.23 };
/* 자장가: 곡마다 '도'의 높이(MIDI). 단조 곡은 나란한 장조의 도를 쓴다. 다섯 음만 쓰므로 어디서 울려도 어울린다 */
export const DO = { title: 72, bike: 72, last: 72, dawn: 72, self: 72, day: 72, glass: 72, gear: 72, dusk: 70, night: 67, nail: 77, boss: 75, chase: 74, noon: 75, fall: 72, port: 72, ship: 72 };
/* 곡 안에서 조가 바뀌면 자장가도 따라간다: [파일의 초, 도] */
export const TURN = { boss: TURNS, chase: [[0, 75], [16.03, 67]], nail: [[0, 72], [57.1, 75], [68.35, 66], [79.6, 74], [90.85, 70]] };
export const PHRASE = [[4, 7, 9, 7, 4, 2], [4, 7, 9, 12, 9, 7], [12, 14, 16, 14, 12, 9], [4, 7, 9, 7, 4, 2]];
/* 박자: 곡마다 [한 걸음(초), 첫 걸음의 자리(파일의 초), 한 마디의 걸음]. _dev/beat.js로 재었다 */
export const BEAT = { day: [.27273, .392, 8], glass: [.34483, .004, 8], dusk: [.3, .444, 8], gear: [.35714, .041, 8], nail: [.35294, .055, 8], boss: [.3, .103, 8], chase: [.2, .03, 8], noon: [.375, .027, 8], self: [.32258, .077, 6], port: [.25862, .145, 8] };
/* 별이 쌓일수록 얹히는 오르골의 길(다섯 음). 둘째 줄은 그림자들이 잠든 동안 */
const ARP = [0, 7, 9, 12, 14, 12, 9, 7], NAP = [4, 7, 9, 7, 4, 2];
const FX = 'pin pin2 go go2 cut1 cut2 cut3 boom clang dawn hurt step1 step2 step3 jump land door shut bell tick latch gear zip slow shade radio talk slam wall star chain ui'.split(' ');
export class Snd {
  constructor(dir = 'snd/') { this.on = true; this.dir = dir; this.b = {}; this.vm = this.vs = 1; this.rate = 1; this.glow = 0; this.weak = this.nap = false; this.k = 0; this.L = 0; this.ring = []; }
  async buf(n) { if (this.b[n]) return this.b[n]; const r = await fetch(this.dir + n + '.aac'); if (!r.ok) throw new Error(n); const b = await this.c.decodeAudioData(await r.arrayBuffer()); if (n[1] === '_' && n[0] === 'm') this.knit(b, LOOP[n.slice(2)]); return (this.b[n] = b); }
  /** 곡의 끝 40ms를 첫머리 바로 앞의 소리로 넘겨, 되감기는 자리에서 파형이 끊기지 않게 한다 */
  knit(b, end) { const a = Math.round(.4 * b.sampleRate), z = Math.min(b.length, Math.round(end * b.sampleRate)), w = Math.min(a, Math.round(.04 * b.sampleRate)); for (let k = 0; k < b.numberOfChannels; k++) { const d = b.getChannelData(k); for (let i = 1; i <= w; i++) { const u = .5 + .5 * Math.cos(Math.PI * (i - 1) / w); d[z - i] = d[z - i] * (1 - u) + d[a - i] * u; } } }
  /** 배경음 바꾸기: 1.2초에 걸쳐 겹친다. 파일을 못 읽으면 합성 박자로 대신한다. cut을 주면 앞 곡을 뚝 끊고 cut초 뒤에 첫 박부터 바로 울린다 */
  async music(n, cut = 0) {
    this.want = n; if (!this.c || this.cur === n) return; this.cur = n; this.L = 0; this.shed(cut ? .02 : .4); const old = this.mu; this.mu = null; const t = this.c.currentTime; if (old) { old.g.gain.cancelScheduledValues(t); old.g.gain.setTargetAtTime(0, t, cut ? .02 : .45); old.s.stop(t + (cut ? .3 : 2.4)); for (const k in this.b) if ((k.startsWith('m_') && k !== 'm_' + n) || (k === 'l_boss' && n !== 'boss')) delete this.b[k]; } if (!n) { this.synth = 0; return; }
    try { const b = await this.buf('m_' + n); if (this.cur !== n) return; this.synth = 0; const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = b; s.loop = true; s.loopStart = .4; s.loopEnd = Math.round(LOOP[n] * b.sampleRate) / b.sampleRate; const at = Math.max(this.c.currentTime, cut ? t + cut : 0); g.gain.value = 0; if (cut) g.gain.setValueAtTime(LV[n] * .62, at); else g.gain.setTargetAtTime(LV[n] * .62, at, .5); s.connect(g); if (n === 'boss') this.nest(g); else g.connect(this.mf); s.start(at, .4); this.mu = { s, g, lv: LV[n] * .62, n, at: 0, t: at, r: 1 }; this.mf.frequency.cancelScheduledValues(this.c.currentTime); this.mf.frequency.setTargetAtTime(this.air(), this.c.currentTime, .1); } catch { if (this.cur === n) this.synth = 1; }
  }
  /** 세상이 느려지면 배경음도 가라앉는다 */
  /** 곡이 지금 파일의 몇 초를 지나는가. 느려진 만큼도 센다 */
  pos(r) { const q = this.mu; if (!q || !this.c) return 0; const t = this.c.currentTime; q.at += (t - q.t) * q.r; q.t = t; if (r !== undefined) q.r = r; return .4 + q.at % (LOOP[q.n] - .4); }
  /** 지금 이 곡에서 자장가의 '도' */
  root() { const T = TURN[this.cur]; if (!T || this.mu?.n !== this.cur) return DO[this.cur] ?? 72; const p = this.pos(); let d = T[0][1]; for (const [s, v] of T) if (p >= s) d = v; return d; }
  bend(on) { this.rate = on ? .72 : 1; if (!this.c) return; this.pos(this.rate); const t = this.c.currentTime; this.mf.frequency.setTargetAtTime(this.air(), t, .08); if (this.mu) this.mu.s.playbackRate.setTargetAtTime(on ? .72 : 1, t, .1); for (const v of this.ring) if (v.end > t) v.s.playbackRate.setTargetAtTime(v.f * this.rate, t, .1); }
  /** 배경음이 얼마나 트여 있나: 느려지면 잠기고, 그림자가 잠들면 멀어지고, 매듭이 하나 남으면 먹먹해진다 */
  air() { return this.rate < 1 ? 520 : this.nap ? 950 : this.weak ? 2400 : 18000; }
  /** 놀이의 형편: 켜진 별(0..6), 매듭이 하나 남았는가, 그림자들이 잠들었는가. 달라졌을 때만 손댄다 */
  mood(glow, weak, nap) { this.glow = glow; if (weak === this.weak && nap === this.nap) return; this.weak = weak; this.nap = nap; if (this.c && this.mf) this.mf.frequency.setTargetAtTime(this.air(), this.c.currentTime, nap ? .25 : .5); }
  /** 다음 반걸음까지 남은 시간. 음을 여기에 맞추면 곡과 함께 울린다. 막 지났으면 바로 울린다 */
  snap2() { const B = BEAT[this.cur]; if (!B || !this.mu || this.mu.n !== this.cur) return 0; const S = B[0] > .3 ? B[0] / 4 : B[0] / 2, u = (((this.pos() - B[1]) % S) + S) % S; return u < .03 ? 0 : (S - u) / this.mu.r; }
  /** 보스 곡의 두 갈래: 바탕 곡(dk)과 그 위에 자라는 자장가(lb). 자장가는 제 울림을 따로 가진다 */
  nest(g) {
    const c = this.c, dk = c.createGain(), lb = c.createGain(), rv = c.createConvolver(), w = c.createGain(); g.connect(dk); dk.connect(this.mf); rv.buffer = this.rv.buffer; w.gain.value = .4; lb.connect(this.mf); lb.connect(rv); rv.connect(w); w.connect(this.mf); this.nst = { dk, lb, w }; this.gp = -9; this.buf('l_boss').catch(() => {});
  }
  shed(tc) { const q = this.nst; if (!q) return; this.nst = null; const t = this.c.currentTime; q.lb.gain.setTargetAtTime(0, t, tc); q.w.gain.setTargetAtTime(0, t, tc); setTimeout(() => { q.lb.disconnect(); q.w.disconnect(); q.dk.disconnect(); }, 2600); }
  /** 보스가 다친 만큼(0..1) 자장가가 자란다. hit은 지금까지 벤 횟수: 칼질마다 자장가의 다음 음이 울린다 */
  grow(u, hit) {
    if (this.want !== 'boss') return; const L = stage(u), q = this.nst; if (q && L !== this.L) q.dk.gain.setTargetAtTime(under(L), this.c.currentTime, .3); this.L = L; const b = this.b.l_boss; if (!hit || !q || !b || !this.mu) return;
    const m = struck(hit, this.root()), t = this.c.currentTime + this.snap2(); for (const v of [['box', m, .8, 0], ['box', m + 12, .3, .2], ['str', m - 12, .4, -.1]]) this.ring.push(voice(this.c, b, q.lb, v, t, .5, this.rate));
  }
  /** 자장가의 다음 0.25초를 건다 */
  sow() {
    const q = this.nst, b = this.b.l_boss, c = this.c; if (!q || !b || !this.L || this.mu?.n !== 'boss' || this.mu.r < .5) return; if (this.pl !== this.L) { this.pl = this.L; this.ev = plan(this.L); } const len = LOOP.boss - .4, r = this.mu.r, p = this.pos(), to = p + .25 * r; let from = this.gp > p + 1 ? this.gp - len : this.gp; if (from < p - .4) from = p; this.gp = to;
    for (const e of this.ev) { let s = HEAD + e.k * STEP; if (s < .4) s = .4; if (s < from) s += len; if (s < from || s >= to) continue; const t = c.currentTime + Math.max(0, s - p) / r, d = e.d * STEP / r; for (const v of e.v) this.ring.push(voice(c, b, q.lb, v, t, d, r)); if (e.hole) { const g = q.dk.gain, z = under(this.L); g.setTargetAtTime(z * .3, Math.max(c.currentTime, t - .02), .03); g.setTargetAtTime(z, t + d - .1, .09); } }
    if (this.ring.length > 40) this.ring = this.ring.filter((v) => v.end > c.currentTime);
  }
  /** 별이 켜진 만큼 곡 위에 한 겹씩 얹는다: 하나 방울, 둘 심장, 셋 오르골, 넷 손뼉, 다섯 바닥 음 */
  lay() {
    const q = this.mu, B = q && BEAT[q.n], v = this.glow; if (!B || q.n !== this.cur || (!v && !this.weak && !this.nap)) { this.k = 0; return; } const p = this.pos(), S = B[0], n = B[2], r = q.r; let k = Math.max(this.k, Math.ceil((p - B[1]) / S)); if (k * S + B[1] > p + 3) k = Math.ceil((p - B[1]) / S);
    for (; k * S + B[1] < p + .22 * r; k++) {
      const at = Math.max(0, (k * S + B[1] - p) / r), i = k % n, h = n / 2; if (this.nap) { if (k % 2 === 0) { const s = NAP[(k / 2) % 6]; this.box(s, at, .075); this.box(s, at, .026, 12); } continue; }
      if (this.weak && (i === 0 || i === 1)) this.tone(i ? 70 : 78, .16, i ? .2 : .34, 'sine', at, 42);
      if (v > 0 && i % 2) this.hiss(.035, .07 + .012 * v, 6900, 1.3, at); if (v > 1 && i % h === 0) this.tone(96, .2, .2, 'sine', at, 44); if (v > 2) this.box(ARP[k % 8], at, .017 + .007 * (v - 2), 12); if (v > 3 && i % h === (n === 6 ? 2 : 2)) this.hiss(.09, .075, 1900, .8, at); if (v > 4 && i % h === 0) this.tone(440 * 2 ** ((this.root() - 24 - 69) / 12), S * 1.7, .12, 'triangle', at);
    } this.k = k;
  }
  /** 태엽이 풀리듯 멎는다. k: 1 그대로 .. 0 멈춤 */
  halt(k) { if (!this.c || !this.mu) return; if (k < .5) { this.L = 0; this.shed(.1); } this.pos(Math.max(.04, k)); const t = this.c.currentTime; this.mu.s.playbackRate.setTargetAtTime(Math.max(.04, k), t, .06); this.mu.g.gain.setTargetAtTime(this.mu.lv * Math.min(1, k * 2.2), t, .08); this.mf.frequency.setTargetAtTime(260 + 17700 * k * k, t, .08); if (this.wv) this.wv.gain.setTargetAtTime(.045 * k, t, .1); }
  /** 소리 크기 0..1: 배경음, 효과음 */
  vol(m, s) { this.vm = m; this.vs = s; if (!this.c) return; this.mb.gain.value = m; this.m.gain.value = s; }
  /** 오르골 한 음. semi: 도에서 몇 반음 위 */
  /** 천천히 부풀었다 꺼지는 낮은 음. 겹쳐 놓으면 끊기지 않고 이어진다 */
  swell(f, g, dur = 6, bend = 0) { const c = this.c; if (!c) return; const t = c.currentTime + .02, o = c.createOscillator(), h = c.createOscillator(), q = c.createBiquadFilter(), v = c.createGain(); o.type = 'triangle'; h.type = 'sine'; o.frequency.value = f; h.frequency.value = f * 1.004; if (bend) for (const w of [o, h]) w.frequency.setTargetAtTime(w.frequency.value * bend, t + .4, 1.2); q.type = 'lowpass'; q.frequency.value = Math.min(1400, f * 4); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + dur * .45); v.gain.linearRampToValueAtTime(0, t + dur); o.connect(q); h.connect(q); q.connect(v); v.connect(this.m); for (const w of [o, h]) { w.start(t); w.stop(t + dur + .05); } }
  box(semi, at = 0, g = .2, up = 0) { const c = this.c; if (!c) return; const f = 440 * 2 ** ((this.root() + semi + up - 69) / 12) * this.rate, t = c.currentTime + at; for (const [r, a, d] of [[1, 1, 1.9], [2.003, .17, 1], [3.011, .26, .6], [5.93, .13, .26], [9.4, .06, .12]]) { if (f * r > 16000) continue; const o = c.createOscillator(), e = c.createGain(); o.frequency.value = f * r; e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(g * a, t + .003); e.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(e); e.connect(this.m); e.connect(this.rv); o.start(t); o.stop(t + d + .05); } this.hiss(.012, g * .5, 5200, 1.2, at); }
  /** 새벽 놓기마다 자장가가 한 음씩 이어진다. 소절이 차면 한꺼번에 되돌아온다 */
  song(ph, i, home) { const n = PHRASE[ph % 4], t = this.snap2(), S = (BEAT[this.cur]?.[0] || .34) / 4; this.box(n[i], t, .3); this.box(n[i], t, .1, -12); if (i === 5) n.forEach((s, k) => this.box(s, t + S * (4 + k), .12, 12)); if (i === 5 && home) { this.box(0, t + S * 12, .26); this.box(0, t + S * 12, .12, -12); } }
  /** 녹음 앞의 빈 곳을 건너뛴다. 그래야 벤 순간에 벤 소리가 난다 */
  lead(b) { if (b.lead0 !== undefined) return b.lead0; const d = b.getChannelData(0); let pk = 0, i = 0; for (let k = 0; k < d.length; k++) pk = Math.max(pk, Math.abs(d[k])); while (i < d.length && Math.abs(d[i]) < pk * .015) i++; return (b.lead0 = i < d.length ? Math.max(0, i / b.sampleRate - .003) : 0); }
  fx(n, v = 1, rate = 1, len = 0) { const c = this.c, b = this.b['s_' + n]; if (!c || !b || !this.on) return; const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime; s.buffer = b; s.playbackRate.value = rate * (.96 + Math.random() * .08); g.gain.value = v; if (len) g.gain.setTargetAtTime(0, t + len, .05); s.connect(g); g.connect(this.m); s.start(0, this.lead(b)); if (len) s.stop(t + len + .3); }
  start() {
    if (this.c) { this.c.resume(); if (this.want) this.music(this.want); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.c = new A(), m = this.m = c.createGain(), o = this.out = c.createGain(); m.gain.value = this.vs; o.gain.value = this.on ? .5 : 0; const k = c.createDynamicsCompressor(); m.connect(o); o.connect(k); k.connect(c.destination); this.mb = c.createGain(); this.mb.gain.value = this.vm; this.mb.connect(o); { const L = c.sampleRate * 2.2 | 0, ir = c.createBuffer(2, L, c.sampleRate); for (let q = 0; q < 2; q++) { const d = ir.getChannelData(q); let y = 0; for (let i = 0; i < L; i++) { y += ((Math.random() * 2 - 1) - y) * (.55 - .4 * i / L); d[i] = y * Math.exp(-5.2 * i / L) * Math.min(1, i / 300); } } this.rv = c.createConvolver(); this.rv.buffer = ir; const w = c.createGain(); w.gain.value = .55; this.rv.connect(w); w.connect(m); } this.mf = c.createBiquadFilter(); this.mf.type = 'lowpass'; this.mf.frequency.value = 18000; this.mf.connect(this.mb); for (const n of FX) this.buf('s_' + n).catch(() => {}); if (this.want) { this.cur = null; setTimeout(() => this.music(this.want), 0); }
    const b = this.nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.w = c.createOscillator(); this.w.type = 'triangle'; this.wg = c.createGain(); this.wg.gain.value = 0; this.w.connect(this.wg); this.wg.connect(m); this.w.start();
    this.w2 = c.createOscillator(); this.w2.type = 'sawtooth'; this.wf = c.createBiquadFilter(); this.wf.type = 'lowpass'; this.wf.frequency.value = 900; this.w2.connect(this.wf); this.wf.connect(this.wg); this.w2.start();
  }
  mute(v) { this.on = !v; if (this.out) this.out.gain.value = v ? 0 : .5; }
  tone(f, d, g, type = 'sine', at = 0, f2) { const c = this.c; if (!c) return; const t = c.currentTime + at, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + .006); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a); a.connect(this.m); o.start(t); o.stop(t + d + .02); }
  hiss(d, g, f, q = 1, at = 0, f2) { const c = this.c; if (!c) return; const t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.nb; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b); b.connect(a); a.connect(this.m); s.start(t, Math.random() * .5); s.stop(t + d); }
  line(v, ten) { if (!this.c) return; const t = this.c.currentTime, f = 90 + v * .62; this.w.frequency.setTargetAtTime(f, t, .03); this.w2.frequency.setTargetAtTime(f * 1.5, t, .03); this.wg.gain.setTargetAtTime(ten >= .72 || !v ? 0 : .02 + ten * .09, t, .012); }
  pin() { this.fx('pin', .55, 1.25); this.tone(1900, .06, .16, 'square', 0, 900); this.tone(320, .1, .3, 'sine', 0, 120); this.hiss(.05, .3, 3200, 1); }
  go(v) { this.fx('go', .9, .8 + v / 2400); this.fx('chain', .25, 1.5); this.hiss(.28, .25 + v / 2600, 500, .8, 0, 2600); }
  hit(k, late) { setTimeout(() => { this.fx(k > 2 ? 'cut3' : k ? 'cut2' : 'cut1', .9, 1 + k * .05); this.fx('boom', .5, 1.3); }, (late || 0) * 1000); this.tone(170 + k * 40, .34, .95, 'sine', late, 38); this.hiss(.13, .7, 1500, .6, late); { const f = 440 * 2 ** ((this.root() - 12 + [0, 4, 7, 9, 12, 16][k % 6] - 69) / 12); for (const [q, a] of [[1, .11], [2, .05], [3, .03]]) this.tone(f * q, .55, a, 'triangle', late); } }
  dawn() { this.fx('dawn', .34, 1.2); }
  snap() { this.hiss(.3, .7, 2400, .7, 0, 300); this.tone(240, .3, .3, 'sawtooth', 0, 60); }
  beat() { this.tone(82, .16, .5, 'sine', 0, 46); }
  /* 자장가 한 소절. 마지막 음(도)은 결말에서만 울린다 */
  lull(end, at = 0, g = .26) { [[4, 0], [7, .7], [9, 1.05], [7, 1.75], [4, 2.1], [2, 2.8]].forEach(([n, t]) => { this.box(n, at + t, g); this.box(n, at + t, g * .35, -12); }); if (end) this.last(at + 3.5); }
  /** 가까이서 터졌다: 낮은 울림과 귀울림. 귀울림만 남은 사이에 다음 곡이 들어온다 */
  blast() { this.fx('boom', 1); this.fx('boom', .8, .55); this.fx('wall', 1, .7); this.fx('hurt', .5); this.tone(74, 1.9, .9, 'sine', 0, 24); this.hiss(1.3, .8, 900, .5, 0, 90); const c = this.c; if (!c) return; const t = c.currentTime; for (const [f, g] of [[4180, .05], [6270, .024]]) { const o = c.createOscillator(), e = c.createGain(); o.frequency.value = f; e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(g, t + .09); e.gain.setValueAtTime(g, t + .7); e.gain.exponentialRampToValueAtTime(.0001, t + 3.4); o.connect(e); e.connect(this.m); o.start(t); o.stop(t + 3.5); } }
  /** 비어 있던 마지막 음 */
  last(at = 0) { this.box(0, at, .42); this.box(0, at, .2, -12); this.box(0, at + .02, .12, 12); for (const [f, g] of [[65.4, .34], [130.8, .3], [196, .2], [329.6, .14], [392, .1]]) this.tone(f, 4.6, g, 'triangle', at); }
  /* 바람과 박자. place: day | dusk | night | dawn | '' */
  scene(id) {
    this.id = id; if (!this.c) return; const c = this.c;
    if (!this.wn) { this.wn = c.createBufferSource(); this.wn.buffer = this.nb; this.wn.loop = true; this.wq = c.createBiquadFilter(); this.wq.type = 'bandpass'; this.wq.Q.value = 0.8; this.wv = c.createGain(); this.wv.gain.value = 0; this.wn.connect(this.wq); this.wq.connect(this.wv); this.wv.connect(this.m); this.wn.start(); this.next = c.currentTime + 0.1; this.step = 0; this.tm = setInterval(() => this.tick(), 60); }
    const [f, g] = { day: [900, .05], glass: [820, .045], gear: [160, .06], nail: [130, .05], port: [2100, .06], ship: [95, .07], boss: [220, .03], dusk: [480, .045], night: [220, .05], dawn: [1200, .02], room: [2600, .03] }[id] || [300, 0]; this.wq.frequency.setTargetAtTime(f, c.currentTime, .6); this.wv.gain.setTargetAtTime(g, c.currentTime, .6);
  }
  tick() {
    const c = this.c; if (!c || c.state !== 'running') return; this.lay(); this.sow(); if (!this.synth) return; if (this.next < c.currentTime) this.next = c.currentTime + .05; const S = 60 / 132 / 4;
    while (this.next < c.currentTime + .2) {
      const at = this.next - c.currentTime, q = this.step % 16, bar = Math.floor(this.step / 16) % 4, r = [73.4, 73.4, 58.3, 65.4][bar], hot = this.hot || 0;
      if (this.id === 'day' || this.id === 'dusk' || this.id === 'boss') {
        if (q % 4 === 0) { this.tone(120, .16, .34, 'sine', at, 42); } if (q % 8 === 4) this.hiss(.09, .16, 1900, .8, at); if (q % 2 === 0) this.hiss(.025, .05, 7000, 1.4, at);
        if ([0, 3, 6, 8, 11, 14].includes(q)) this.tone(r, .16, .15, 'sawtooth', at, r * .98); if (this.id !== 'day' || hot) { const n = [1, 1.5, 2, 2.378, 3, 2.378, 2, 1.5][(q >> 1) % 8]; if (q % 2 === 0) this.tone(r * 4 * n, .12, .03 + hot * .03, 'triangle', at); }
      } else if (this.id === 'night') { if (q === 0) this.tone(r / 2, 1.8, .2, 'triangle', at); if (q === 0 || q === 10) this.tone(92, .2, .28, 'sine', at, 44); if (q === 6 && bar % 2) this.tone(r * 8, 1.6, .03, 'sine', at); }
      this.next += S; this.step++;
    }
  }
}
