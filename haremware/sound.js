// Everything heard in the game: recorded effects, Japanese voices, and the music. Files only, nothing synthesized here.
import VOICES, { CUTS } from './voice/list.js';
import SONGS from './sound/songs.js';

export const vol = { all: 1, music: 0.5, voice: 1, sfx: 0.8, song: 'mix', off: false };   // the page keeps these and writes into them
let ac = null, out = null, bus = {}, awake = false, ear = null, heard = null, usual = 0, asked = 0;
const cache = new Map(), AGE = 40;

function open() {
  if (ac) return ac; const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
  ac = new C(); out = ac.createGain(); out.connect(ac.destination); for (const k of ['music', 'voice', 'sfx']) { bus[k] = ac.createGain(); bus[k].connect(out); } ear = ac.createAnalyser(); ear.fftSize = 1024; heard = new Float32Array(1024); bus.voice.connect(ear); level(); return ac;
}
/** take over the volumes as they stand now */
export function level() {
  if (!ac) return; const t = ac.currentTime; out.gain.setTargetAtTime(vol.off ? 0 : vol.all, t, 0.03);
  bus.music.gain.setTargetAtTime(vol.music * 0.55 * (speaking ? 0.45 : 1) * (soft ? 0.85 : 1), t, speaking ? 0.08 : 0.5); bus.voice.gain.setTargetAtTime(vol.voice, t, 0.03); bus.sfx.gain.setTargetAtTime(vol.sfx * 0.7, t, 0.03);
  if (vol.off || !vol.voice) hush(); if (awake && !vol.off && vol.all && vol.music) play();
}
function load(url) {
  if (cache.has(url)) { const p = cache.get(url); cache.delete(url); cache.set(url, p); return p; }
  const p = fetch(url).then((r) => { if (!r.ok) throw new Error(`${r.status} ${url}`); return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => ac.decodeAudioData(b, ok, no)));
  p.catch(() => cache.delete(url)); cache.set(url, p); if (cache.size > AGE) for (const k of cache.keys()) if (k.startsWith('voice/')) { cache.delete(k); break; } return p;
}
const node = (buf, to, v = 1, rate = 1) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = v; s.connect(g).connect(bus[to]); s.gainNode = g; return s; };

/* browsers let a page make sound only after a touch or a key */
function wake() { if (!open()) return; if (ac.state !== 'running') ac.resume(); if (awake) return; awake = true; for (const n of ['tap', 'page', 'snap1', 'snap2', 'off', 'no', 'coin2', 'coin', 'open']) load(`sound/${n}.mp3`).catch(() => {}); level(); if (held) { const [w, t] = held; held = null; speak(w, t); } }
for (const e of ['pointerup', 'keydown', 'touchend']) addEventListener(e, wake, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (ac && awake) document.hidden ? ac.suspend() : ac.resume(); });

/* ---------------------------------------------------------------- effects */
const can = () => awake && ac && !vol.off;
function hit(name, v = 1, wait = 0, sway = 0) { if (!can() || !vol.sfx) return; const at = ac.currentTime + wait; load(`sound/${name}.mp3`).then((b) => { const s = node(b, 'sfx', v, 1 + (Math.random() - 0.5) * sway); s.start(Math.max(ac.currentTime, at)); }).catch(() => {}); }
// a recording that goes on: the files carry half a second beyond each end of the loop, so a decoder's padding is never heard
function run(name, v, up) {
  if (!can() || !vol.sfx) return () => {}; let s = null, over = false;
  load(`sound/${name}.mp3`).then((b) => { if (over) return; s = node(b, 'sfx', 0.0001); s.loop = true; s.loopStart = 0.3; s.loopEnd = 8.3; const t = ac.currentTime; s.gainNode.gain.setTargetAtTime(v, t, up); if (up > 0.3) { s.playbackRate.value = 0.55; s.playbackRate.setTargetAtTime(1, t, up); } s.start(t, 0.3); }).catch(() => {});
  return () => { over = true; if (!s) return; const t = ac.currentTime; s.gainNode.gain.setTargetAtTime(0.0001, t, 0.35); s.playbackRate.setTargetAtTime(0.5, t, 0.6); s.stop(t + 2.2); s = null; };
}
let spin = null, seek = null;
export const sfx = {
  tap: () => hit('tap', 0.5, 0, 0.1), page: () => hit('page', 0.5, 0, 0.1), snap: () => hit(Math.random() < 0.5 ? 'snap1' : 'snap2', 0.9, 0, 0.1), off: () => hit('off', 0.8, 0, 0.1), no: () => hit('no', 0.8), fail: () => hit('fail'), post: () => hit('post', 0.5),
  coin: () => hit('coin2', 0.9, 0, 0.08), pay: () => hit('coin', 0.9), open: () => hit('open', 0.9, 0, 0.06), swap: () => hit('swap', 0.7), msg: () => hit('msg', 0.35, 0, 0.1), gift: () => hit('gift'), scrap: () => hit('scrap', 0.8), heart: () => hit('heart', 0.8),
  rare: (r, wait = 0) => hit(`rare${r}`, 0.8, wait),
  start(disk) { sfx.stop(); hit('power'); spin = run('fan', 0.75, 0.9); if (disk) seek = run('drive', 0.16, 0.2); }, quiet() { seek?.(); seek = null; }, stop() { spin?.(); seek?.(); spin = seek = null; },
};

/* ---------------------------------------------------------------- voices: one at a time, the music steps back meanwhile */
let speaking = null, turn = 0, held = null, soft = null, act = null;   // act: whose mouth moves, and since when
/** the name of a line's file: FNV-1a over the Korean text it stands for */
export const key = (t) => { let v = 2166136261; for (let i = 0; i < t.length; i++) v = Math.imul(v ^ t.charCodeAt(i), 16777619) >>> 0; return v.toString(16).padStart(8, '0'); };
const has = (who, id) => VOICES[who]?.includes(id);
export function hush() { turn++; held = null; act = null; if (!speaking) return; const s = speaking; speaking = null; try { s.gainNode.gain.setTargetAtTime(0.0001, ac.currentTime, 0.03); s.stop(ac.currentTime + 0.15); } catch (_) { /* it had ended */ } level(); }
export function speak(who, text, wait = 0) {
  const id = key(text); hush(); if (!has(who, id) || vol.off || !vol.voice || !awake) { if (text[0] !== '!') act = { who, from: performance.now() + wait * 1000, ms: Math.min(5000, 300 + text.length * 62), text }; if (!awake && has(who, id) && !vol.off && vol.voice) held = [who, text]; return; }
  const me = turn, at = ac.currentTime + wait; load(`voice/${who}/${id}.mp3`).then((b) => { if (me !== turn) return; const s = node(b, 'voice'); speaking = s; s.onended = () => { if (speaking === s) { speaking = null; act = null; level(); } }; const go = Math.max(ac.currentTime, at); s.start(go); act = { who, at: go, cuts: CUTS[id] }; level(); }).catch(() => {});
}
/** how far open a companion's mouth is just now: { v, part }, or null when she is silent. part: which of the twins, -1 for both */
export function mouth(who) {
  if (!act || act.who !== who) return null;
  if (act.ms) { const t = performance.now() - act.from; if (t < 0) return null; if (t > act.ms) { act = null; return null; } const two = act.text.split(/(?=(?:Rami|Romi): )/), i = Math.min(two.length - 1, Math.floor(t / act.ms * two.length)); return { v: Math.max(0, Math.sin(t * 0.021) * 0.4 + Math.sin(t * 0.0137) * 0.25 + 0.2), part: two[i].startsWith('Romi') ? 1 : two[i].startsWith('Rami') ? 0 : -1 }; }
  if (!ear || !speaking) return null; ear.getFloatTimeDomainData(heard); let e = 0; for (const x of heard) e += x * x; e = Math.sqrt(e / heard.length) / Math.max(0.05, vol.voice); const s = (ac.currentTime - act.at);
  // open on what stands out from the last moments, so that the mouth moves with the syllables
  if (ac.currentTime !== asked) { usual += (e - usual) * (1 - Math.exp(-Math.min(0.5, ac.currentTime - asked) / 0.2)); asked = ac.currentTime; } let part = -1; if (act.cuts) for (const [w, t] of act.cuts) if (s >= t) part = w;
  return { v: e < 0.012 ? 0 : Math.max(0, Math.min(1, 0.34 + (e / Math.max(0.02, usual) - 1) * 1.1)), part };
}
/** a sound without a line: wow (a great find), oh (startled), aw (let down), heh (laughing) */
export const gasp = (who, kind, wait = 0) => speak(who, '!' + (kind === 'wow' ? 'wow' + (1 + Math.floor(Math.random() * 2)) : kind), wait);
/** fetch what is about to be said */
export const ready = (who, text) => { const id = key(text); if (awake && !vol.off && vol.voice && has(who, id)) load(`voice/${who}/${id}.mp3`).catch(() => {}); };

/* ---------------------------------------------------------------- music */
let tune = null, wait = 0, told = () => {};
const order = Object.keys(SONGS).filter((k) => !k.startsWith('date-')).sort(() => Math.random() - 0.5);
/** the songs to choose from in the settings: [name, title] */
export const LIST = Object.keys(SONGS).filter((k) => !k.startsWith('date-')).map((k) => [k, SONGS[k].title]);
/** what is on now, and a word whenever that changes */
export const playing = () => tune?.name || null, onSong = (f) => { told = f; };
/** the song that was chosen, again and again, or all of them one after the other ('mix'); on a date, her own */
function play() { const pick = SONGS[soft] ? soft : SONGS[vol.song] ? vol.song : 'mix'; if (awake && tune?.pick !== pick) start(pick, pick === 'mix' ? next() : pick); }
let last = null; const next = () => order[(order.indexOf(last) + 1) % order.length];   // goes on from the last of the ordinary songs, also after a date
function start(pick, name) {
  stop(); clearTimeout(wait); const me = tune = { pick, name }; if (order.includes(name)) last = name; told(name);
  load(`sound/${name}.mp3`).then((b) => {
    if (tune !== me) return; const s = me.s = node(b, 'music', 0.0001), t = ac.currentTime; s.gainNode.gain.setTargetAtTime(1, t, 0.25);
    s.onended = () => { if (tune === me) start(pick, pick === 'mix' ? next() : name); }; s.start(t);
  }).catch(() => { if (tune === me) wait = setTimeout(() => { if (tune === me) { tune = null; level(); } }, 4000); });   // no way to it just now: once more in a moment
}
function stop() { if (!tune) return; const { s, name } = tune, t = ac.currentTime; tune = null; cache.delete(`sound/${name}.mp3`); if (!s) return; s.onended = null; s.gainNode.gain.cancelScheduledValues(t); s.gainNode.gain.setTargetAtTime(0.0001, t, 0.2); s.stop(t + 1.2); }   // a song takes forty megabytes when it is unpacked: only one is kept
/** on to the next one */
export function skip() { if (tune?.pick === 'mix') start('mix', next()); }
/** while a story is told, or a keepsake looked at, her own song is on. null: back to the others */
export function hold(who) { const was = soft; soft = who ? 'date-' + who : null; if (soft !== was) level(); }
