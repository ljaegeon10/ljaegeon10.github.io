// 소리: 배경음과 효과음은 CC0 파일(snd/, 출처는 snd/CREDITS.txt), 물레 소리와 바람은 그 자리에서 합성한다
export const LOOP = { title: 114.0842, day: 179.5, glass: 165.63, dusk: 192.544, gear: 80.4, night: 142.6208, nail: 124.6353, boss: 80.5, chase: 77.2261, noon: 72.4, bike: 68.9714, last: 53.7333, dawn: 94.313, self: 77.8194 };
const LV = { title: .95, day: .8, glass: .8, dusk: .85, gear: .8, night: 1, nail: .85, boss: .95, chase: .95, noon: .8, bike: 1, last: 1.05, dawn: 1.1, self: 1 };
/* 자장가: 곡마다 '도'의 높이(MIDI). 단조 곡은 나란한 장조의 도를 쓴다. 다섯 음만 쓰므로 어디서 울려도 어울린다 */
export const DO = { title: 72, bike: 72, last: 72, dawn: 72, self: 72, day: 72, glass: 72, gear: 72, dusk: 70, night: 67, nail: 77, boss: 70, chase: 74, noon: 75 };
/* 곡 안에서 조가 바뀌면 자장가도 따라간다: [파일의 초, 도] */
export const TURN = { nail: [[0, 72], [57.1, 75], [68.35, 66], [79.6, 74], [90.85, 70]] };
export const PHRASE = [[4, 7, 9, 7, 4, 2], [4, 7, 9, 12, 9, 7], [12, 14, 16, 14, 12, 9], [4, 7, 9, 7, 4, 2]];
const FX = 'pin pin2 go go2 cut1 cut2 cut3 boom clang dawn hurt step1 step2 step3 jump land door shut bell tick latch gear zip slow shade radio talk slam wall star chain ui'.split(' ');
export class Snd {
  constructor(dir = 'snd/') { this.on = true; this.dir = dir; this.b = {}; this.vm = this.vs = 1; this.rate = 1; }
  async buf(n) { if (this.b[n]) return this.b[n]; const r = await fetch(this.dir + n + '.aac'); if (!r.ok) throw new Error(n); return (this.b[n] = await this.c.decodeAudioData(await r.arrayBuffer())); }
  /** 배경음 바꾸기: 1.2초에 걸쳐 겹친다. 파일을 못 읽으면 합성 박자로 대신한다 */
  async music(n) {
    this.want = n; if (!this.c || this.cur === n) return; this.cur = n; const old = this.mu; this.mu = null; const t = this.c.currentTime; if (old) { old.g.gain.setTargetAtTime(0, t, .45); old.s.stop(t + 2.4); for (const k in this.b) if (k.startsWith('m_') && k !== 'm_' + n) delete this.b[k]; }
    try { const b = await this.buf('m_' + n); if (this.cur !== n) return; this.synth = 0; const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = b; s.loop = true; s.loopStart = .4; s.loopEnd = LOOP[n]; g.gain.value = 0; g.gain.setTargetAtTime(LV[n] * .62, this.c.currentTime, .5); s.connect(g); g.connect(this.mf); s.start(0, .4); this.mu = { s, g, lv: LV[n] * .62, n, at: 0, t: this.c.currentTime, r: 1 }; this.mf.frequency.cancelScheduledValues(this.c.currentTime); this.mf.frequency.setTargetAtTime(18000, this.c.currentTime, .1); } catch { if (this.cur === n) this.synth = 1; }
  }
  /** 세상이 느려지면 배경음도 가라앉는다 */
  /** 곡이 지금 파일의 몇 초를 지나는가. 느려진 만큼도 센다 */
  pos(r) { const q = this.mu; if (!q || !this.c) return 0; const t = this.c.currentTime; q.at += (t - q.t) * q.r; q.t = t; if (r !== undefined) q.r = r; return .4 + q.at % (LOOP[q.n] - .4); }
  /** 지금 이 곡에서 자장가의 '도' */
  root() { const T = TURN[this.cur]; if (!T || this.mu?.n !== this.cur) return DO[this.cur] ?? 72; const p = this.pos(); let d = T[0][1]; for (const [s, v] of T) if (p >= s) d = v; return d; }
  bend(on) { this.rate = on ? .72 : 1; if (!this.c) return; this.pos(this.rate); const t = this.c.currentTime; this.mf.frequency.setTargetAtTime(on ? 520 : 18000, t, .08); if (this.mu) this.mu.s.playbackRate.setTargetAtTime(on ? .72 : 1, t, .1); }
  /** 태엽이 풀리듯 멎는다. k: 1 그대로 .. 0 멈춤 */
  halt(k) { if (!this.c || !this.mu) return; this.pos(Math.max(.04, k)); const t = this.c.currentTime; this.mu.s.playbackRate.setTargetAtTime(Math.max(.04, k), t, .06); this.mu.g.gain.setTargetAtTime(this.mu.lv * Math.min(1, k * 2.2), t, .08); this.mf.frequency.setTargetAtTime(260 + 17700 * k * k, t, .08); if (this.wv) this.wv.gain.setTargetAtTime(.045 * k, t, .1); }
  /** 소리 크기 0..1: 배경음, 효과음 */
  vol(m, s) { this.vm = m; this.vs = s; if (!this.c) return; this.mb.gain.value = m; this.m.gain.value = s; }
  /** 오르골 한 음. semi: 도에서 몇 반음 위 */
  box(semi, at = 0, g = .2, up = 0) { const c = this.c; if (!c) return; const f = 440 * 2 ** ((this.root() + semi + up - 69) / 12) * this.rate, t = c.currentTime + at; for (const [r, a, d] of [[1, 1, 1.9], [2.003, .17, 1], [3.011, .26, .6], [5.93, .13, .26], [9.4, .06, .12]]) { if (f * r > 16000) continue; const o = c.createOscillator(), e = c.createGain(); o.frequency.value = f * r; e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(g * a, t + .003); e.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(e); e.connect(this.m); e.connect(this.rv); o.start(t); o.stop(t + d + .05); } this.hiss(.012, g * .5, 5200, 1.2, at); }
  /** 새벽 놓기마다 자장가가 한 음씩 이어진다. 소절이 차면 한꺼번에 되돌아온다 */
  song(ph, i, home) { const n = PHRASE[ph % 4]; this.box(n[i], 0, .3); this.box(n[i], 0, .1, -12); if (i === 5) n.forEach((s, k) => this.box(s, .34 + k * .085, .12, 12)); if (i === 5 && home) { this.box(0, 1.02, .26); this.box(0, 1.02, .12, -12); } }
  fx(n, v = 1, rate = 1, len = 0) { const c = this.c, b = this.b['s_' + n]; if (!c || !b || !this.on) return; const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime; s.buffer = b; s.playbackRate.value = rate * (.96 + Math.random() * .08); g.gain.value = v; if (len) g.gain.setTargetAtTime(0, t + len, .05); s.connect(g); g.connect(this.m); s.start(); if (len) s.stop(t + len + .3); }
  start() {
    if (this.c) { this.c.resume(); if (this.want) this.music(this.want); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.c = new A(), m = this.m = c.createGain(), o = this.out = c.createGain(); m.gain.value = this.vs; o.gain.value = this.on ? .5 : 0; const k = c.createDynamicsCompressor(); m.connect(o); o.connect(k); k.connect(c.destination); this.mb = c.createGain(); this.mb.gain.value = this.vm; this.mb.connect(o); { const L = c.sampleRate * 2.2 | 0, ir = c.createBuffer(2, L, c.sampleRate); for (let q = 0; q < 2; q++) { const d = ir.getChannelData(q); let y = 0; for (let i = 0; i < L; i++) { y += ((Math.random() * 2 - 1) - y) * (.55 - .4 * i / L); d[i] = y * Math.exp(-5.2 * i / L) * Math.min(1, i / 300); } } this.rv = c.createConvolver(); this.rv.buffer = ir; const w = c.createGain(); w.gain.value = .55; this.rv.connect(w); w.connect(m); } this.mf = c.createBiquadFilter(); this.mf.type = 'lowpass'; this.mf.frequency.value = 18000; this.mf.connect(this.mb); for (const n of FX) this.buf('s_' + n).catch(() => {}); if (this.want) { const w = this.want; this.cur = null; setTimeout(() => this.music(w), 0); }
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
  hit(k, late) { setTimeout(() => { this.fx(k > 2 ? 'cut3' : k ? 'cut2' : 'cut1', .9, 1 + k * .05); this.fx('boom', .5, 1.3); }, (late || 0) * 1000); this.tone(170 + k * 40, .34, .95, 'sine', late, 38); this.hiss(.13, .7, 1500, .6, late); for (const q of [1, 2.41, 3.9]) this.tone(330 * q, .5, .1 / q, 'triangle', late); }
  dawn() { this.fx('dawn', .34, 1.2); }
  snap() { this.hiss(.3, .7, 2400, .7, 0, 300); this.tone(240, .3, .3, 'sawtooth', 0, 60); }
  beat() { this.tone(82, .16, .5, 'sine', 0, 46); }
  /* 자장가 한 소절. 마지막 음(도)은 결말에서만 울린다 */
  lull(end, at = 0, g = .26) { [[4, 0], [7, .7], [9, 1.05], [7, 1.75], [4, 2.1], [2, 2.8]].forEach(([n, t]) => { this.box(n, at + t, g); this.box(n, at + t, g * .35, -12); }); if (end) this.last(at + 3.5); }
  /** 비어 있던 마지막 음 */
  last(at = 0) { this.box(0, at, .42); this.box(0, at, .2, -12); this.box(0, at + .02, .12, 12); for (const [f, g] of [[65.4, .34], [130.8, .3], [196, .2], [329.6, .14], [392, .1]]) this.tone(f, 4.6, g, 'triangle', at); }
  /* 바람과 박자. place: day | dusk | night | dawn | '' */
  scene(id) {
    this.id = id; if (!this.c) return; const c = this.c;
    if (!this.wn) { this.wn = c.createBufferSource(); this.wn.buffer = this.nb; this.wn.loop = true; this.wq = c.createBiquadFilter(); this.wq.type = 'bandpass'; this.wq.Q.value = 0.8; this.wv = c.createGain(); this.wv.gain.value = 0; this.wn.connect(this.wq); this.wq.connect(this.wv); this.wv.connect(this.m); this.wn.start(); this.next = c.currentTime + 0.1; this.step = 0; this.tm = setInterval(() => this.tick(), 60); }
    const [f, g] = { day: [900, .05], glass: [820, .045], gear: [160, .06], nail: [130, .05], boss: [220, .03], dusk: [480, .045], night: [220, .05], dawn: [1200, .02] }[id] || [300, 0]; this.wq.frequency.setTargetAtTime(f, c.currentTime, .6); this.wv.gain.setTargetAtTime(g, c.currentTime, .6);
  }
  tick() {
    const c = this.c; if (!c || c.state !== 'running' || !this.synth) return; if (this.next < c.currentTime) this.next = c.currentTime + .05; const S = 60 / 132 / 4;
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
