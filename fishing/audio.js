// Ripplecast's sound, all made in the browser: music that writes itself as it plays,
// the sea, a stream, birds by day, crickets by night, rain, and small sounds for fishing.
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const rand = (a, b) => a + Math.random() * (b - a);
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];

// chords as [bass note, [pad notes]] in MIDI numbers
const DAY = [[41, [53, 57, 60, 64]], [43, [55, 59, 62, 64]], [40, [52, 55, 59, 62]], [45, [57, 60, 64, 67]],
  [38, [50, 53, 57, 60]], [43, [55, 60, 62, 65]], [36, [52, 55, 59, 60]], [45, [57, 60, 64, 67]]];
const NIGHT = [[45, [57, 60, 64, 71]], [41, [53, 57, 60, 64]], [36, [52, 55, 59, 60]], [43, [55, 59, 62, 64]],
  [38, [50, 53, 57, 64]], [45, [57, 60, 64, 67]], [41, [53, 57, 60, 64]], [40, [52, 57, 59, 64]]];
const SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];

export function makeAudio() {
  let ctx = null, music, amb, sfx, send, waveGain, rainGain, timer = null;
  const st = { m: 0.7, a: 0.7, night: false, rain: false, nextBar: 0, bar: 0, step: 4 };

  function noise(sec, brown) {
    const n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return b;
  }
  function loop(buf) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; }
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const filter = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; if (to) b.connect(to); return b; };

  function start() {
    if (ctx) { ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    const master = gain(1, ctx.destination);
    // a hall made of decaying noise, so the music has somewhere to ring
    const verb = ctx.createConvolver(), len = Math.floor(ctx.sampleRate * 3.4), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    verb.buffer = ir; verb.connect(gain(0.5, master));
    send = gain(0.55, verb);
    music = gain(st.m * 0.9, master); music.connect(send);
    amb = gain(st.a, master);
    sfx = gain(st.a, master); sfx.connect(send);
    // the sea: slow swells of low noise
    waveGain = gain(0.05); loop(noise(5, true)).connect(filter('lowpass', 520, 0, waveGain)); waveGain.connect(amb);
    swell();
    // a stream somewhere behind
    const s = gain(0.010, amb); loop(noise(3)).connect(filter('bandpass', 1500, 0.8, s));
    rainGain = gain(0, amb); loop(noise(3)).connect(filter('highpass', 1100, 0, rainGain));
    st.nextBar = ctx.currentTime + 0.3;
    timer = setInterval(() => { while (st.nextBar < ctx.currentTime + 1.2) st.nextBar += bar(st.nextBar); }, 200);
    critters();
  }
  function swell() {
    if (!ctx) return;
    const now = ctx.currentTime, g = waveGain.gain;
    g.cancelScheduledValues(now); g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(rand(0.08, 0.14), now + rand(1.8, 2.6));
    g.linearRampToValueAtTime(rand(0.02, 0.045), now + rand(4.5, 6));
    setTimeout(swell, rand(5000, 7200));
  }

  // ---------------------------------------------------------------- the music
  function pad(t, notes, dur) {
    for (const n of notes) {
      const g = gain(0); g.connect(music);
      const lp = filter('lowpass', st.night ? 640 : 1000, 0, g);
      for (const [type, det] of [['triangle', 0], ['sine', 6]]) {
        const o = ctx.createOscillator(); o.type = type; o.frequency.value = mtof(n); o.detune.value = det;
        o.connect(lp); o.start(t); o.stop(t + dur + 2.4);
      }
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(st.night ? 0.022 : 0.026, t + 1.4);
      g.gain.setValueAtTime(st.night ? 0.022 : 0.026, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 2.2);
    }
  }
  function bass(t, n, dur) {
    const o = ctx.createOscillator(), g = gain(0, music);
    o.type = 'sine'; o.frequency.value = mtof(n); o.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.06); g.gain.exponentialRampToValueAtTime(0.004, t + dur);
    o.start(t); o.stop(t + dur + 0.1);
  }
  // a kalimba-ish note: a sine and a bright overtone that fades first
  function bell(t, n, vel, out = music, decay = 1.8) {
    const g = gain(0, out), f = mtof(n);
    const a = ctx.createOscillator(); a.type = 'sine'; a.frequency.value = f; a.connect(g);
    const g2 = gain(0, out), b = ctx.createOscillator(); b.type = 'sine'; b.frequency.value = f * 4.02; b.connect(g2);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0006, t + decay);
    g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(vel * 0.25, t + 0.004); g2.gain.exponentialRampToValueAtTime(0.0004, t + 0.35);
    a.start(t); b.start(t); a.stop(t + decay + 0.1); b.stop(t + 0.5);
  }
  let shakeBuf = null;
  function shaker(t) {
    shakeBuf = shakeBuf || noise(0.08);
    const s = ctx.createBufferSource(), g = gain(0, music); s.buffer = shakeBuf;
    s.connect(filter('highpass', 6500, 0, g));
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.012, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.07);
    s.start(t); s.stop(t + 0.08);
  }
  function bar(t) {
    const night = st.night, [root, notes] = (night ? NIGHT : DAY)[st.bar % 8];
    const beat = 60 / (night ? 62 : 70), len = beat * 4;
    pad(t, notes, len);
    bass(t, root, beat * 2); bass(t + beat * 2, root, beat * 2);
    const rest = st.bar % 8 === 7 || (st.bar % 4 === 3 && Math.random() < 0.5);
    if (!rest) for (let s = 0; s < 8; s++) {
      if (!(Math.random() < (night ? 0.2 : 0.32) || (s === 0 && Math.random() < 0.5))) continue;
      st.step = Math.max(0, Math.min(SCALE.length - 1, st.step + pickOne([-2, -1, -1, 0, 1, 1, 2])));
      let n = SCALE[st.step];
      if (Math.random() < 0.35) n = notes.map((x) => x + 12).reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a)) + (n >= 72 ? 12 : 0);
      bell(t + s * beat / 2 + rand(-0.012, 0.012), n, night ? 0.05 : 0.065);
    }
    if (Math.random() < 0.12) notes.forEach((n, i) => bell(t + beat * 3 + i * 0.12, n + 24, 0.018));
    if (!night) for (let s = 1; s < 8; s += 2) if (Math.random() < 0.6) shaker(t + s * beat / 2);
    st.bar++;
    return len;
  }

  // ---------------------------------------------------------------- birds by day, crickets by night
  function chirp() {
    const t = ctx.currentTime + 0.05, p = ctx.createStereoPanner(); p.pan.value = rand(-0.8, 0.8); p.connect(amb);
    const n = 2 + Math.floor(Math.random() * 4), f0 = rand(2600, 3900);
    for (let i = 0; i < n; i++) {
      const o = ctx.createOscillator(), g = gain(0, p), s = t + i * rand(0.09, 0.14);
      o.type = 'sine'; o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(f0 * rand(1.15, 1.35), s + 0.07);
      o.connect(g); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.016, s + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, s + 0.08);
      o.start(s); o.stop(s + 0.1);
    }
  }
  function cricket() {
    const t = ctx.currentTime + 0.05, p = ctx.createStereoPanner(); p.pan.value = rand(-0.7, 0.7); p.connect(amb);
    const n = 3 + Math.floor(Math.random() * 4), f = rand(4200, 4900);
    for (let i = 0; i < n; i++) {
      const o = ctx.createOscillator(), g = gain(0, p), s = t + i * 0.06;
      o.type = 'sine'; o.frequency.value = f; o.connect(g);
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.006, s + 0.008); g.gain.linearRampToValueAtTime(0, s + 0.04);
      o.start(s); o.stop(s + 0.05);
    }
  }
  function critters() {
    if (!ctx) return;
    if (st.rain) { /* everything hides from the rain */ } else if (st.night) cricket(); else if (Math.random() < 0.6) chirp();
    setTimeout(critters, st.night ? rand(700, 1800) : rand(3000, 8000));
  }

  // ---------------------------------------------------------------- small sounds
  function whoosh(f0, f1, dur, v) {
    const s = ctx.createBufferSource(); s.buffer = noise(dur + 0.05);
    const b = filter('bandpass', f0, 1.2), g = gain(0, sfx); s.connect(b); b.connect(g);
    const t = ctx.currentTime; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dur * 0.3); g.gain.linearRampToValueAtTime(0, t + dur);
    s.start(t); s.stop(t + dur + 0.05);
  }
  function plip(f0, f1, dur, v) {
    const t = ctx.currentTime, o = ctx.createOscillator(), g = gain(0, sfx);
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); o.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    o.start(t); o.stop(t + dur + 0.05);
  }
  const play = {
    cast() { whoosh(2400, 500, 0.35, 0.05); },
    plop() { plip(520, 160, 0.16, 0.12); whoosh(1800, 900, 0.18, 0.03); },
    nibble() { plip(900, 600, 0.06, 0.05); },
    bite() { plip(700, 240, 0.14, 0.14); setTimeout(() => ctx && plip(760, 260, 0.12, 0.1), 140); whoosh(1500, 700, 0.25, 0.05); },
    reel() { plip(1400, 1300, 0.03, 0.015); },
    catch(r) { const t = ctx.currentTime; [72, 76, 79, 84, 88].slice(0, 3 + Math.min(2, r - 1)).forEach((n, i) => bell(t + i * 0.09, n, 0.08, sfx, 1.4)); },
    hit(n) { const t = ctx.currentTime; bell(t, [72, 74, 76, 79, 81][Math.max(0, Math.min(4, n - 1))], 0.07, sfx, 0.9); plip(900, 1400, 0.08, 0.04); },
    escape() { const t = ctx.currentTime; bell(t, 67, 0.05, sfx); bell(t + 0.14, 64, 0.05, sfx); },
    coin() { const t = ctx.currentTime; bell(t, 88, 0.05, sfx, 0.6); bell(t + 0.07, 91, 0.05, sfx, 0.8); },
    event() { const t = ctx.currentTime; [76, 79, 83, 88].forEach((n, i) => bell(t + i * 0.13, n, 0.05, sfx, 2)); },
    tap() { plip(1200, 1100, 0.04, 0.025); },
  };

  return {
    start,
    get started() { return !!ctx; },
    sfx(name, ...a) { if (ctx && play[name]) play[name](...a); },
    setNight(on) { st.night = on; },
    setRain(on) {
      st.rain = on;
      if (!ctx) return;
      const g = rainGain.gain, now = ctx.currentTime;
      g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(on ? 0.045 : 0, now + 2.5);
    },
    setVolume(m, a) {
      st.m = m; st.a = a;
      if (!ctx) return;
      music.gain.value = m * 0.9; amb.gain.value = a; sfx.gain.value = a;
    },
    stop() { if (ctx) { clearInterval(timer); ctx.close(); ctx = null; } },
  };
}
