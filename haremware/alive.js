// The companions, alive: one flat picture that breathes, blinks, talks, lets its hair sway and changes its face.
// <live-pic who="cora" [mood="shy"] [scene] [cut="1"] [fit="cover"]> anywhere in the page; `scene` is her keepsake picture, shot like a film,
// and with `cut` one of the other pictures of that day (cuts.js), which has no faces to change.
// A picture comes with a sheet of faces (art/<who>-face.webp) and a small map of what may move (red: hair and cloth,
// green: what floats, or the person in a scene, blue: where the scene's own effect lives). Where things are is in rig.js.
import { RIG, MOODS } from './rig.js';
import CUTS from './cuts.js';
import { mouth } from './sound.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');
const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

/* ---------------------------------------------------------------- the painter: one GL canvas for every picture on the page */
const VERT = 'attribute vec2 a; varying vec2 v; void main() { v = vec2(a.x, 1. - a.y); gl_Position = vec4(a * 2. - 1., 0., 1.); }';
const FRAG = `precision highp float; varying vec2 v;
uniform sampler2D pic, face, map; uniform vec2 size, grid; uniform vec4 view, body, pose; uniform float t, k, wind; uniform int fx, n;
uniform vec4 head[2], neck[2], box[2], cell[2], eyes[2]; uniform vec3 lid[2]; uniform vec4 glow[2]; uniform vec3 tint[2]; uniform vec4 fan, fan2; uniform vec3 par;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float lamp(vec2 g) { float h = hash(g); return sin(t * (.8 + h * 1.6) + h * 40.); }
vec4 at(sampler2D s, vec2 p, float near) { vec2 u = p / size; return u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1. ? vec4(0.) : texture2D(s, u, near); }
vec4 cellAt(float i, float row, vec2 q) { return texture2D(face, vec2((i + q.x) / grid.x, (row + q.y) / grid.y)); }
void main() {
  vec2 p = view.xy + v * view.zw, o = p; vec4 m = at(map, p, 0.); float near = -.6; float bodyIn = fx > 0 ? m.g : 1.;
  // the whole of her: a lean, a hop that stretches from the cut at the foot of the picture, and breath from the waist up
  float up = 1. - smoothstep(body.x, body.y, p.y); p -= vec2(pose.x, pose.y) * up * bodyIn; p.y += body.z * up * bodyIn; p.x += (p.x - body.w) * .006 * (body.z / (3. * k)) * (1. - abs(up * 2. - 1.)) * bodyIn;
  p -= par.xy * (m.g - .3) * step(.5, float(fx));
  for (int i = 0; i < 2; i++) { if (i >= n) break; vec2 d = (p - head[i].xy) / head[i].zw; float w = 1. - smoothstep(.75, 1.75, length(d)); vec2 r = p - neck[i].xy; float a = -neck[i].z * w, s = sin(a), c = cos(a); p = neck[i].xy + vec2(c * r.x - s * r.y, s * r.x + c * r.y); p.y -= neck[i].w * w; }
  float sw = m.r * 2.; p.x -= sw * k * (sin(t * 1.55 - o.y / k * .011 + o.x / k * .006) * 5.5 + sin(t * 2.7 + o.y / k * .02) * 2.2 + wind); p.y -= sw * k * sin(t * 1.9 + o.x / k * .012) * 1.8;
  if (fx == 0) p.y -= m.g * k * sin(t * 1.35 + o.x / size.x * 5.) * 5.;
  float b = m.b * (1. - m.g);
  if (fx == 2) p.x += b * k * sin(o.y / k * .24 + t * 1.7 + sin(o.x / k * .02 + t * .8) * 1.6) * 1.7;
  if (fx == 3) { float f = b * (1. - smoothstep(size.y * .5, size.y, o.y)); p += k * f * vec2(sin(o.y / k * .05 + t * 6.) * 5. + sin(o.y / k * .11 + t * 9.) * 2.5, sin(o.x / k * .06 + t * 5.) * 5.); }
  // the fan behind Noa turns: every spoke is drawn from one clean slice of the wheel
  if (fan.z > 0.) { vec2 d = p - fan.xy; float ca = cos(fan2.x), sa = sin(fan2.x); vec2 e = vec2(ca * d.x + sa * d.y, -sa * d.x + ca * d.y) / fan.zw; float r = length(e);
    if (r > fan2.w && r < .9 && at(map, o, 0.).b < .5) { float seg = 6.2831853 / 7., a = fan2.y + mod(atan(e.y, e.x) - fan2.y + t * fan2.z, seg); near = -9.; e = r * vec2(cos(a), sin(a)) * fan.zw; p = fan.xy + vec2(ca * e.x - sa * e.y, sa * e.x + ca * e.y); } }
  vec4 c = at(pic, p, near);
  for (int i = 0; i < 2; i++) {
    if (i >= n) break; vec2 q = (p - box[i].xy) / box[i].z; if (q.x <= 0. || q.y <= 0. || q.x >= 1. || q.y >= 1.) continue; float row = box[i].w;
    vec4 A = mix(cellAt(cell[i].x, row, q), cellAt(cell[i].x + 1., row, q), cell[i].w), B = mix(cellAt(cell[i].y, row, q), cellAt(cell[i].y + 1., row, q), cell[i].w), f = mix(A, B, cell[i].z);
    if (lid[i].x > 0.) { vec2 ax = normalize(eyes[i].zw - eyes[i].xy), nx = vec2(ax.y, -ax.x); float D = distance(eyes[i].zw, eyes[i].xy); vec2 pick = distance(p, eyes[i].xy) < distance(p, eyes[i].zw) ? eyes[i].xy : eyes[i].zw; vec2 r = p - pick; float x = dot(r, ax) / D, y = dot(r, nx) / D;
      float e = (1. - smoothstep(.75, 1., length(vec2(x / .45, y / .33)))) * smoothstep(.33 - lid[i].x * .72, .39 - lid[i].x * .72, y); f = mix(f, cellAt(0., row, q), e); }
    c = f + c * (1. - f.a);
  }
  if (fx == 1) { vec3 w = at(pic, p, 4.5).rgb; float l = max(c.r, max(c.g, c.b)) - max(w.r, max(w.g, w.b)); vec2 g = o / (k * 16.), f = fract(g); g = floor(g); f = f * f * (3. - 2. * f); c.rgb *= 1. + b * smoothstep(.03, .22, l) * (.1 + .5 * mix(mix(lamp(g), lamp(g + vec2(1., 0.)), f.x), mix(lamp(g + vec2(0., 1.)), lamp(g + 1.), f.x), f.y)); }
  if (fx == 2) { vec2 g = o / (k * vec2(26., 5.)), f = fract(g); g = floor(g); f = f * f * (3. - 2. * f); float s = mix(mix(lamp(g), lamp(g + vec2(1., 0.)), f.x), mix(lamp(g + vec2(0., 1.)), lamp(g + 1.), f.x), f.y); c.rgb += b * vec3(1., .82, .5) * smoothstep(.35, .95, s) * .34 * exp(-pow((o.x / k - 500.) / 170., 2.)); }
  if (fx == 3) c.rgb *= 1. + b * (sin(t * 11.) * .05 + sin(t * 17.3) * .04 + .05);
  if (fx == 4) { float r = 0.; for (int j = 0; j < 3; j++) { float z = 1. + float(j) * .55; vec2 u = vec2(o.x / k + o.y / k * .10, o.y / k) * z; float col = floor(u.x / 13.), h = hash(vec2(col, float(j))); float y = fract(u.y / 420. - t * (1.5 + h * .7) + h * 9.); r += step(.72, h) * (1. - smoothstep(0., .12, y)) * (1. - smoothstep(.2, 1., abs(fract(u.x / 13.) - .5) * 5.)) / z; } c.rgb += b * r * vec3(.55, .68, .8) * .55; }
  for (int i = 0; i < 2; i++) { vec2 d = (o - glow[i].xy) / glow[i].z; c.rgb += tint[i] * glow[i].w * exp(-dot(d, d) * 2.2) * (c.rgb * .75 + .25 * c.a); }
  gl_FragColor = clamp(c, 0., 1.);
}`;
let gl = null, U = {}, cv = null, dead = false, two = false, again = 0;   // two: WebGL 2, which can shrink pictures of any size smoothly
/** a phone takes the painter away when it needs the memory, or while another app is in front: forget what was with it and start over */
function lost() { gl = null; again = performance.now() + 400; for (const s of kept()) s.tex = null; }
function open() {
  if (gl?.isContextLost()) lost(); if (gl || dead || performance.now() < again) return gl; const own = cv = document.createElement('canvas'), how = { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }; gl = cv.getContext('webgl2', how); two = !!gl; gl ||= cv.getContext('webgl', how); if (!gl || gl.isContextLost()) { gl = null; again = performance.now() + 3000; return null; }
  cv.addEventListener('webglcontextlost', () => { if (cv === own && gl) lost(); });
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  try { const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); gl.useProgram(P);
    const n = gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(P, i).name; U[a.replace('[0]', '')] = gl.getUniformLocation(P, a); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); const a = gl.getAttribLocation(P, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(U.pic, 0); gl.uniform1i(U.face, 1); gl.uniform1i(U.map, 2); gl.disable(gl.BLEND);
  } catch (e) { console.warn('live pictures are off:', e.message); gl = null; dead = true; }
  return gl;
}
const image = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('no ' + src)); i.src = src; });
const sets = new Map();   // who + scene -> { ims, tex }, the ones used last stay, and so do those on the page
const kept = () => new Set([...sets.values(), ...[...all].map((l) => l.set).filter(Boolean)]);
function fetchSet(name) {
  let s = sets.get(name); if (s) { sets.delete(name); sets.set(name, s); return s; }
  s = { ims: null, tex: null }; sets.set(name, s); s.wait = Promise.all([image(`art/${name}.webp`), image(name.includes('-cut') ? 'art/none.png' : `art/${name}-face.webp`), image(`art/${name}-map.png`)]).then((ims) => { s.ims = ims; });
  s.wait.catch(() => { if (sets.get(name) === s) sets.delete(name); }); const shown = new Set([...all].map((l) => l.set)); for (const [k, o] of sets) { if (sets.size <= 7) break; if (o === s || shown.has(o)) continue; if (o.tex && gl) o.tex.forEach((t) => gl.deleteTexture(t)); o.tex = null; sets.delete(k); } return s;
}
function textures(s) {
  if (s.tex) return s.tex; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  return (s.tex = s.ims.map((im, i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, two && !i ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); if (two && !i) gl.generateMipmap(gl.TEXTURE_2D); return t; }));
}

/* ---------------------------------------------------------------- how a feeling moves the body: [side, up, head turn, head down], in thousandths of the picture's height */
const HOLD = { '': [0, 0, 0, 0], joy: [0, 2, 0.02, -1], sad: [0, -5, -0.035, 4], oh: [0, 3, -0.01, -3], shy: [-4, -2, 0.055, 4], mad: [0, 0, -0.03, 3], soft: [0, 1, 0.05, 1], smug: [3, 1, -0.045, -2] };
const burst = { joy: (s) => [0, Math.abs(Math.sin(s * 7)) * 9 * Math.exp(-s * 1.8)], oh: (s) => [0, Math.sin(clamp(s * 5.5) * Math.PI) * 17], mad: (s) => [Math.sin(s * 40) * 6 * Math.exp(-s * 6), 0], shy: (s) => [Math.sin(s * 9) * 2.5 * Math.exp(-s * 1.6), 0], sad: (s) => [0, -4 * Math.sin(clamp(s * 2) * Math.PI)] };

/* ---------------------------------------------------------------- the little marks over a head. Drawn round 0,0 about 100 high */
const star = (c, r, x = 0, y = 0) => { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * 0.3 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.sin(a) * q, y - Math.cos(a) * q); } c.closePath(); };
const ink = (c, fill, w = 9) => { c.lineJoin = c.lineCap = 'round'; c.lineWidth = w * 2; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = fill; c.fill(); };
const MARK = {
  oh(c) { c.beginPath(); c.moveTo(-9, -48); c.lineTo(13, -52); c.lineTo(5, 12); c.lineTo(-5, 12); c.closePath(); ink(c, '#f0552e'); c.beginPath(); c.arc(-1, 34, 9, 0, 7); ink(c, '#f0552e'); },
  mad(c) { c.lineCap = 'round'; for (const [w, s] of [[24, '#fff'], [11, '#e23b3b']]) { c.lineWidth = w; c.strokeStyle = s; for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * Math.PI / 2); c.beginPath(); c.moveTo(10, -40); c.quadraticCurveTo(11, -11, 40, -10); c.stroke(); c.restore(); } } },
  sad(c, s) { c.translate(0, clamp(s * 0.8) * 26); c.beginPath(); c.moveTo(0, -44); c.bezierCurveTo(10, -16, 26, 0, 24, 18); c.bezierCurveTo(22, 42, -22, 42, -24, 18); c.bezierCurveTo(-26, 0, -10, -16, 0, -44); ink(c, '#58b7ea'); c.beginPath(); c.arc(-9, 18, 7, 0, 7); c.fillStyle = 'rgba(255,255,255,.8)'; c.fill(); },
  soft(c, s) { c.translate(Math.sin(s * 3) * 5, -clamp(s * 0.5) * 24); c.beginPath(); c.moveTo(0, 36); c.bezierCurveTo(-58, -6, -34, -46, 0, -18); c.bezierCurveTo(34, -46, 58, -6, 0, 36); ink(c, '#f2658b'); },
  shy(c, s) { c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const y = -((s * 0.7 + i / 3) % 1) * 46, a = Math.sin(((s * 0.7 + i / 3) % 1) * Math.PI); c.globalAlpha *= 1; for (const [w, h] of [[20, `rgba(255,255,255,${a})`], [9, `rgba(240,120,140,${a})`]]) { c.lineWidth = w; c.strokeStyle = h; c.beginPath(); const x = (i - 1) * 26; c.moveTo(x, 24 + y); c.bezierCurveTo(x + 12, 14 + y, x - 12, 4 + y, x, -8 + y); c.stroke(); } } },
  joy(c, s) { const z = 1 + Math.sin(s * 9) * 0.1; star(c, 40 * z, -6, 6); ink(c, '#ffc53a'); star(c, 20 / z, 34, -30); ink(c, '#ffc53a', 7); },
  smug(c, s) { c.rotate(s * 0.7); star(c, 44 * (0.8 + 0.2 * Math.sin(s * 5))); ink(c, '#ffd75e'); },
};

/* ---------------------------------------------------------------- what drifts through a scene, over the picture. x, y in thousandths of its width */
const puff = (() => { let c = null; return () => { if (c) return c; c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; }; })();
const rnd = (i, j = 0) => { const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); };
const DRIFT = {
  snow(c, t, H) { for (let i = 0; i < 70; i++) { const z = 0.35 + rnd(i) * 1.1, y = ((rnd(i, 1) + t * (0.035 + z * 0.035)) % 1.1) * H, x = ((rnd(i, 2) * 1100 + Math.sin(t * 0.7 + i) * 14 * z + t * 9 * z) % 1100) - 50, r = 2.2 + z * 4; c.globalAlpha = 0.35 + 0.4 * rnd(i, 3); c.drawImage(puff(), x - r, y - r, r * 2, r * 2); } },
  steam(c, t, H, [x0, y0, s = 1]) { for (let i = 0; i < 9; i++) { const u = (t * 0.16 + i / 9) % 1, r = (10 + u * 34) * s; c.globalAlpha = 0.17 * Math.sin(u * Math.PI); c.drawImage(puff(), x0 + Math.sin(u * 5 + t * 0.6 + i) * 13 * s * u - r, y0 - u * 120 * s - r, r * 2, r * 2); } },
  embers(c, t, H, [x0, y0]) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const u = (t * (0.12 + rnd(i) * 0.12) + rnd(i, 1)) % 1, x = x0 + (rnd(i, 2) - 0.4) * 120 + Math.sin(t * 2 + i * 2) * 9 * u + u * 40, y = y0 - u * 260, r = 1.3 + rnd(i, 3) * 1.8; c.globalAlpha = Math.sin(u * Math.PI) * 0.9; c.fillStyle = '#ffb14a'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.globalCompositeOperation = 'source-over'; },
  dust(c, t, H, [x0, y0, w = 300, col = '#ffe7b0']) { c.fillStyle = col; for (let i = 0; i < 34; i++) { const x = x0 + (rnd(i) - 0.5) * w + Math.sin(t * 0.3 + i) * 16, y = y0 + (rnd(i, 1) - 0.5) * w * 0.8 + Math.cos(t * 0.22 + i * 2) * 14; c.globalAlpha = (0.25 + 0.4 * Math.sin(t * 0.9 + i * 3) ** 2) * 0.8; c.beginPath(); c.arc(x, y, 0.7 + rnd(i, 2) * 1.4, 0, 7); c.fill(); } },
  leaves(c, t, H) { for (let i = 0; i < 13; i++) { const v = 0.055 + rnd(i) * 0.05, u = (t * v + rnd(i, 1)) % 1, x = u * 1200 - 100, y = H * (0.12 + rnd(i, 2) * 0.72) + Math.sin(u * 9 + i) * 34 - u * 40; c.save(); c.translate(x, y); c.rotate(t * (0.8 + rnd(i, 3)) + i); c.scale(1, 0.45 + 0.4 * Math.sin(t * 2 + i)); c.globalAlpha = 0.85; c.fillStyle = i % 3 ? '#f7f3e4' : '#c9d98a'; c.beginPath(); c.ellipse(0, 0, 5 + rnd(i, 4) * 3, 2.6, 0, 0, 7); c.fill(); c.restore(); } },
  stars(c, t, H) { c.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { const a = clamp((t - rnd(i, 3) * 9) / 3); c.globalAlpha = a * (0.25 + 0.55 * Math.sin(t * (0.8 + rnd(i)) + i * 5) ** 2); c.beginPath(); c.arc(rnd(i, 1) * 1000, rnd(i, 2) ** 1.4 * H * 0.24, 0.8 + rnd(i, 4) * 1.1, 0, 7); c.fill(); } },
};

/* ---------------------------------------------------------------- one living picture */
const all = new Set(); let raf = 0, last = 0, tick = 0;
class Live extends HTMLElement {
  static get observedAttributes() { return ['mood', 'who', 'cut']; }
  constructor() { super(); this.c = document.createElement('canvas'); this.x = this.c.getContext('2d'); this.at = 0; this.t = Math.random() * 60; this.age = 0; this.now = [0, 0, 0, 0]; this.from = this.to = 0; this.mix = 1; this.since = 9; this.blink = [2 + Math.random() * 2, 2.6 + Math.random() * 2]; this.say = [0, 0]; this.shot = [0.5, 0.42, 1]; this.want = [0.5, 0.5, 1]; this.rest = 0; }
  connectedCallback() { if (!this.c.isConnected) this.append(this.c); this.setAttribute('role', 'img'); this.start(); all.add(this); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  disconnectedCallback() { all.delete(this); }
  attributeChangedCallback(name, a, b) { if (a === b) return; if (name !== 'mood') { if (this.isConnected) this.start(); } else this.feel(b || ''); }
  get mood() { return this.getAttribute('mood') || ''; } set mood(m) { if (m === this.mood) { if (m) this.since = 0; } else m ? this.setAttribute('mood', m) : this.removeAttribute('mood'); }
  start() { const w = this.getAttribute('who'), scene = this.hasAttribute('scene'), cut = this.getAttribute('cut'); this.r = cut ? CUTS[w]?.pics[cut - 1] : RIG[w]?.[scene ? 'scene' : 'stand']; if (!this.r) return; const s = this.set = fetchSet(w + (cut ? '-cut' + cut : scene ? '-memory' : '')); this.x.clearRect(0, 0, this.c.width, this.c.height); this.done = false; this.from = this.to = this.idx(this.mood); this.mix = 1; s.wait.then(() => { if (this.set === s) { this.done = true; this.age = this.rest = 0; this.tries = 0; this.dispatchEvent(new Event('ready')); } }).catch(() => { if (this.set !== s || (this.tries = (this.tries || 0) + 1) > 5) return; setTimeout(() => { if (this.set === s && this.isConnected) this.start(); }, this.tries * 1500); }); }
  idx(m) { const i = this.r ? this.r.moods.indexOf(MOODS.indexOf(m)) : 0; return i < 0 ? 0 : i; }
  feel(m) { this.since = this.rest = 0; if (!this.r) return; const i = this.idx(m); if (i === this.to) return; this.from = this.mix > 0.5 ? this.to : this.from; this.to = i; this.mix = 0; }
  /** where the camera of a scene looks: 'wide', 'near' or 'close' (her face), 'cut' jumps there */
  look(how, cut) { this.rest = 0; const h = this.r?.faces[0].head, [W, H] = this.r?.size || [1, 1]; if (!h) return; /* the other pictures are close-ups already */ const z = (this.hasAttribute('cut') ? { near: 1.04, close: 1.1 } : { near: 1.1, close: 1.3 })[how] || 1, f = this.r.faces, cx = f.reduce((s, q) => s + q.head[0], 0) / f.length / W, cy = f.reduce((s, q) => s + q.head[1], 0) / f.length / H; this.want = z === 1 ? [0.5, 0.45, 1] : [lerp(0.5, cx, 0.85), lerp(0.5, cy + 0.06, 0.85), f.length > 1 ? Math.min(z, 1.2) : z]; if (cut) { this.shot = [...this.want]; this.jump = true; } }
  frame(dt) {
    const w = this.clientWidth, h = this.clientHeight; if (!w || !h || !this.done || !this.r) return; const at = this.getBoundingClientRect(); if (at.bottom < 0 || at.top > innerHeight) return; const R = this.r, scene = this.hasAttribute('scene'), calm = still.matches, cover = !scene && (this.getAttribute('fit') === 'cover' || w / h > R.size[0] / R.size[1] * 1.15);
    this.at += dt; if (this.at < (scene ? 1 / 62 : 1 / 31)) return; dt = Math.min(this.at, 0.1); this.at = 0; if (!calm) this.t += dt; this.age += dt; this.since += dt; this.mix = clamp(this.mix + dt / 0.16);
    const dpr = Math.min(devicePixelRatio || 1, 2, 1400 / h), pad = scene || cover ? 0 : 0.07, cw = Math.round(w * (1 + pad * 2) * dpr), ch = Math.round(h * (1 + pad) * dpr); const sized = this.c.width !== cw || this.c.height !== ch; if (sized) { this.c.width = cw; this.c.height = ch; } if ((this.rest += dt) > 1 && calm && !sized) return;
    if (pad) { const st = this.c.style; if (!st.width) { st.width = (1 + pad * 2) * 100 + '%'; st.height = (1 + pad) * 100 + '%'; st.left = -pad * 100 + '%'; st.top = -pad * 100 + '%'; } }
    // what part of the picture is seen, in its own pixels
    const [W, H] = R.size, k = H / (scene ? 912 : 935), fit = cover || scene ? Math.max(w / W, h / H) : Math.min(w / W, h / H); let vw = w / fit, vh = h / fit, vx, vy;
    const F = R.faces, talk = mouth(this.getAttribute('who'));
    if (scene) {
      // on a narrow screen the camera stays with her face, and with the twins it goes to whoever speaks
      const goal = [...this.want], ratio = w / h, first = this.age < 0.1 || this.jump; this.jump = false; if (W / H > ratio * 1.25) { if (F.length > 1 && ratio < 1.1) { this.held = (this.held || 0) + dt; if (talk?.part >= 0) { this.eye = talk.part; this.held = 0; } else if (this.held > 4.5) { this.eye = this.eye ? 0 : 1; this.held = 0; } goal[0] = F[this.eye || 0].head[0] / W; } else goal[0] = F.reduce((s, q) => s + q.head[0], 0) / F.length / W; }
      const e = calm || first ? 1 : 1 - Math.exp(-dt * (ratio < 1.1 && F.length > 1 ? 2.6 : 1.15)); for (let i = 0; i < 3; i++) this.shot[i] = lerp(this.shot[i], goal[i], first && i === 2 ? 0 : e); const z = this.shot[2] * (calm ? 1 : 1.035 + Math.sin(this.t * 0.11) * 0.012); vw /= z; vh /= z; const dx = calm ? 0 : Math.sin(this.t * 0.17) * 9 * k, dy = calm ? 0 : Math.cos(this.t * 0.13) * 6 * k; vx = clamp(this.shot[0] * W - vw / 2 + dx, 0, W - vw); vy = clamp(this.shot[1] * H - vh / 2 + dy, 0, H - vh);
    }
    else { vx = (W - vw) / 2; vy = cover ? 0 : H - vh; vx -= vw * pad; vy -= vh * pad; vw *= 1 + pad * 2; vh *= 1 + pad; }
    // the body
    const m = this.mood, hold = HOLD[m] || HOLD[''], e = 1 - Math.exp(-dt * 7), u = H / 1000; for (let i = 0; i < 4; i++) this.now[i] = lerp(this.now[i], hold[i], e); const [bx, by] = calm ? [0, 0] : burst[m]?.(this.since) || [0, 0], kick = scene ? 0.5 : 1;
    const breath = calm ? 0 : (Math.sin(this.t * (m === 'sad' ? 1.2 : 1.75)) * 0.5 + 0.5) * 3 * k;
    // eyes and mouths
    const f4 = (g) => F.flatMap(g);
    const lids = F.map((f, i) => { if (calm) return 0; if ((this.blink[i] -= dt) < -0.17) this.blink[i] = Math.random() < 0.16 ? 0.12 : 1.8 + Math.random() * 3.6; const b = -this.blink[i], shut = R.closed.includes(this.to); return shut || b < 0 ? 0 : b < 0.06 ? ease(b / 0.06) : b < 0.1 ? 1 : 1 - ease((b - 0.1) / 0.07); });
    F.forEach((f, i) => { const v = talk && !calm && (F.length < 2 || talk.part === i || talk.part < 0) ? talk.v : 0; this.say[i] = lerp(this.say[i], clamp((v - 0.16) * 3.2), 1 - Math.exp(-dt * (v > this.say[i] ? 34 : 20))); });
    if (!open()) { this.plain(vx, vy, vw, vh, cw, ch); return; }
    if (cv.width < cw || cv.height < ch) { cv.width = Math.max(cv.width, cw); cv.height = Math.max(cv.height, ch); } const T = textures(this.set); for (let i = 0; i < 3; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, T[i]); }
    gl.viewport(0, 0, cw, ch); gl.uniform2f(U.size, W, H); gl.uniform2f(U.grid, R.cols, F.length); gl.uniform4f(U.view, vx, vy, vw, vh); gl.uniform1f(U.t, calm ? 0 : this.t); gl.uniform1f(U.k, k); gl.uniform1i(U.fx, scene ? R.fx || 9 : 0); gl.uniform1i(U.n, F.length);
    gl.uniform1f(U.wind, calm ? 0 : (R.wind || 0) * (1 + 0.5 * Math.sin(this.t * 0.7) + 0.3 * Math.sin(this.t * 1.9)) + bx * 0.8); gl.uniform4f(U.body, R.chest, R.waist, breath, W / 2); gl.uniform4f(U.pose, (this.now[0] + bx) * u * kick, -(this.now[1] + by) * u * kick, 0, 0);
    gl.uniform3f(U.par, calm ? 0 : Math.sin(this.t * 0.17) * -7 * k, calm ? 0 : Math.cos(this.t * 0.13) * -4 * k, 0);
    const both = (a) => (F.length > 1 ? a : [...a, ...a]);
    gl.uniform4fv(U.head, both(f4((f) => f.head))); gl.uniform4fv(U.neck, both(f4((f, i) => [f.neck[0], f.neck[1], (this.now[2] * (i ? -1 : 1) + (calm ? 0 : Math.sin(this.t * 0.62 + i * 2) * 0.012 + Math.sin(this.t * 1.1 + i) * 0.005 + this.say[i] * 0.006)) * (scene ? 0.6 : 1), this.now[3] * u * kick])));
    gl.uniform4fv(U.box, both(f4((f, i) => [...f.box, i]))); gl.uniform4fv(U.eyes, both(f4((f) => f.eyes))); gl.uniform4fv(U.cell, both(f4((f, i) => [1 + this.from * 2, 1 + this.to * 2, ease(this.mix), this.say[i]]))); gl.uniform3fv(U.lid, both(f4((f, i) => [lids[i], 0, 0])));
    const G = [0, 1].map((i) => R.glow?.[i]), warm = { joy: 1, shy: 1, soft: 1, oh: 0.6, smug: 0.4 }[m] || 0; if (R.halo) this.lit = lerp(this.lit || 0, warm, 1 - Math.exp(-dt * 5));
    gl.uniform4fv(U.glow, G.flatMap((g) => (g ? [g[0], g[1], g[2], g[3] * (R.halo ? this.lit * (0.85 + 0.15 * Math.sin(this.t * 6)) : calm ? 1 : g[5] === 'neon' ? (Math.sin(this.t * 1.3) > 0.985 || Math.sin(this.t * 7.7) > 0.99 ? 0.2 : 0.9 + 0.1 * Math.sin(this.t * 30)) : g[5] === 'rise' ? Math.min(1, 0.35 + this.age * 0.045) : 0.86 + 0.09 * Math.sin(this.t * 7) + 0.05 * Math.sin(this.t * 12.7))] : [0, 0, 1, 0]))); gl.uniform3fv(U.tint, G.flatMap((g) => (g ? g[4] : [0, 0, 0])));
    gl.uniform4fv(U.fan, R.fan ? R.fan.slice(0, 4) : [0, 0, 0, 0]); gl.uniform4fv(U.fan2, R.fan ? [R.fan[4], R.fan[5], calm ? 0 : 1.6, R.fan[6]] : [0, 0, 0, 0]);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const x = this.x; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, cw, ch); x.drawImage(cv, 0, cv.height - ch, cw, ch, 0, 0, cw, ch); if (calm) return;
    const z = cw / vw; if (scene && R.drift) { const s = z * W / 1000; for (const [d, ...a] of R.drift) { x.setTransform(s, 0, 0, s, -vx * z, -vy * z); x.save(); DRIFT[d](x, this.t, H / W * 1000, a); x.restore(); } }
    if (MARK[m] && this.since < 1.9 && this.age > 0.2) { const f = F[F.length > 1 && m !== 'mad' ? 1 : 0], g = f.head, s = this.since, grow = s < 0.18 ? ease(s / 0.18) * 1.18 : lerp(1.18, 1, clamp((s - 0.18) / 0.1)), side = f.mark || 1; const mx = g[0] + g[2] * (side < 0 ? -1.12 : 1.12), my = g[1] - g[3] * 0.62 - by * u, q = z * g[3] / 100 * 0.42 * grow; x.setTransform(q, 0, 0, q, clamp((mx - vx) * z, 40 * q, cw - 40 * q), Math.max((my - vy) * z, 60 * q)); x.globalAlpha = clamp((1.9 - s) / 0.25); x.save(); MARK[m](x, s); x.restore(); }
  }
  /** no GL here: the picture with the right face, standing still */
  plain(vx, vy, vw, vh, cw, ch) { const x = this.x, [p, f] = this.set.ims, R = this.r, z = cw / vw, C = f.width / R.cols; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cw, ch); x.drawImage(p, -vx * z, -vy * z, R.size[0] * z, R.size[1] * z); R.faces.forEach((q, i) => x.drawImage(f, (1 + this.to * 2 + (this.say[i] > 0.5 ? 1 : 0)) * C, i * C, C, C, (q.box[0] - vx) * z, (q.box[1] - vy) * z, q.box[2] * z, q.box[2] * z)); }
}
function loop(t) { if (!all.size) { raf = 0; return; } raf = requestAnimationFrame(loop); const dt = Math.min((t - last) / 1000, 0.1); last = t; if (document.hidden) return; for (const l of all) if (l.checkVisibility?.({ visibilityProperty: true }) ?? true) l.frame(dt); }
customElements.define('live-pic', Live);
document.addEventListener('visibilitychange', () => { for (const l of all) l.rest = 0; });   // drawn anew after another app was in front
/** have a companion's pictures at hand before they are needed */
export const warm = (who, scene) => { for (const n of scene ? [who + '-memory', ...CUTS[who].pics.map((_, i) => `${who}-cut${i + 1}`)] : [who]) fetchSet(n).wait.catch(() => {}); };
