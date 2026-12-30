// Haremware: open dies on a wafer, get PC parts, put them together on an open bench, run the bench, grow close to the people behind the parts.
import { PARTS, byId, KINDS, RARITY, STARTER, SOCKET_NAME, GUESSED_WATTS } from './parts.js';
import * as R from './rules.js';
import { CAST, ownerOf, GIFTS, LEVELS, levelOf, LEVEL_GIFT } from './cast.js';
import { Bench, Stand, picture } from './scene.js';
import { AT, BONDS } from './bonds.js';
import { sfx, vol, level, hold, speak, gasp, hush, ready, LIST, playing, onSong, skip } from './sound.js';
import { warm } from './alive.js';
import CUTS from './cuts.js';
import * as keep from './save.js';

const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), num = (n) => Math.round(n).toLocaleString('ko-KR'), one = (a) => a[Math.floor(Math.random() * a.length)];
const P = R.P;

/* ================================================================ what is kept (save.js says where) */
const fresh = () => ({ v: 1, pay2: 1, credit: 1500, si: 40, uid: 1, items: [], seen: {}, build: R.emptyBuild(), wafers: {}, host: 'all', wish: null, love: {}, met: [], partner: 'matera', talked: {}, energy: 3, jobs: [], done: 0, best: 0, tier: 'F', paid: 0, farm: null, opened: 0, mute: false, intro: 0, bond: {}, said: {}, lounge: { at: 0, who: [], pat: {} }, wall: null, vol: { all: 1, music: 0.5, voice: 1, sfx: 0.8, song: 'mix' } });
let S = fresh();
try { const o = await keep.open(); if (o) { S = { ...fresh(), ...o }; S.build = { ...R.emptyBuild(), ...o.build }; S.vol = { ...fresh().vol, ...o.vol };
  // jobs and farms from before the raise get it too
  if (!o.pay2) { for (const j of S.jobs) if (j.pay) j.pay = Math.round(j.pay * 0.2) * 10; if (S.farm) S.farm.rate = Math.round(150 + (S.farm.rate - 40) / 0.3); } } } catch (_) { /* a new game */ }
let saveT = 0; const save = () => { clearTimeout(saveT); saveT = setTimeout(store, 200); };
const store = () => keep.put(S);
keep.watch(store);
const volume = () => { Object.assign(vol, S.vol, { off: S.mute }); level(); }; volume();

/* items: { u, id, q }. A build holds the item itself, so an item is free when no build has its u */
const used = () => { const b = S.build; return new Set([b.board, b.cpu, b.cooler, b.psu, b.carrier, ...b.ram, ...b.gpu, ...b.disk, ...b.mods].filter(Boolean).map((x) => x.u)); };
function give(id, q) {
  const it = { u: S.uid++, id, q }, p = byId[id]; S.items.push(it); S.seen[id] = Math.max(S.seen[id] || 0, q); const who = ownerOf(p), news = [];
  if (who && !S.met.includes(who)) { S.met.push(who); news.push(['met', who]); }
  if (p.module && !S.items.some((x) => P(x).kind === 'carrier' && P(x).form === p.form) && S.items.filter((x) => x.id === id).length >= 4) { const c = PARTS.find((x) => x.kind === 'carrier' && x.form === p.form); news.push(['carrier', c.id]); give(c.id, 80); }
  return { it, news };
}

/* ================================================================ people */
const love = (who) => S.love[who] || 0, lv = (who) => levelOf(love(who));
function addLove(who, n) {
  const a = lv(who); S.love[who] = Math.min(600, love(who) + n); const b = lv(who); save();
  for (let l = a + 1; l <= b; l++) { toast(`${CAST[who].name} 친밀도 ${l}. ${LEVEL_GIFT[l]}.`); sfx.heart(); if (l === 5) reveal(give(CAST[who].sig, 97).it, true); if (AT.includes(l)) setTimeout(() => toast(`${CAST[who].name}에게서 메시지가 왔어요. 라운지에서 볼 수 있어요.`), 3800); }
  badge();
}
// a face in a frame of w by h
const face = (who, w, h) => { const [x, y, z] = CAST[who].face, W = w * z, H = W * 1216 / 832; return `<img src="art/${who}.webp" alt="" style="width:${W}px;margin:${Math.round(Math.min(0, h / 2 - y * H))}px 0 0 ${Math.round(w / 2 - x * W)}px">`; };
// the first sign of a line is the face that goes with it, and '*' marks what is told, not said
const SIGN = { '+': 'joy', '-': 'sad', '!': 'oh', '~': 'shy', '%': 'mad', '=': 'soft', '^': 'smug' };
const cue = (x) => SIGN[x[0]] || '', bare = (x) => x.replace(/^[-+!~%=^*]/, '');
const live = (who, how = '', more = '') => `<live-pic who="${who}" ${how && `mood="${how}"`} ${more} aria-label="${CAST[who].name}"></live-pic>`;
let sayT = 0;
function say(who, line, ms = 5200) {
  const c = CAST[who], el = $('#guide'), her = $('#guide live-pic'), text = bare(line); if (!c) return; speak(who, text); el.style.setProperty('--c', c.color); if (her.getAttribute('who') !== who) { her.setAttribute('who', who); her.setAttribute('aria-label', c.name); } her.mood = cue(line);
  const b = $('#bubble'); b.innerHTML = `<b>${c.name}</b>${esc(text).replace(/ (Romi|Rami): /g, '<br>$1: ')}`; b.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => { b.classList.remove('on'); her.mood = ''; }, ms);
}
const mood = (who, kind) => { const t = CAST[who][kind]; say(who, Array.isArray(t) ? one(t) : t); };
let toastT = 0; function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3600); }

/* ================================================================ pieces of interface */
const pic = (id, cls = '') => `<img class="pic ${cls}" data-pic="${esc(id)}" alt="">`;
const look = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { look.unobserve(e.target); picture(byId[e.target.dataset.pic], (u) => { e.target.src = u; }, e.target); } }, { rootMargin: '200px' });
const paint = (el) => { $$('img[data-pic]:not([src])', el).forEach((i) => look.observe(i)); return el; };
const qTag = (q) => `<span class="q${q >= R.GOLD ? ' gold' : ''}">수율 ${q}</span>`;
const rTag = (r) => `<span class="rar r${r}">${RARITY[r]}</span>`;
const coin = () => { $('#credit').textContent = num(S.credit); $('#si').textContent = num(S.si); };

let page = 'build';
function go(p) {
  page = p; clearTimeout(typeT); document.body.dataset.page = p; $$('nav button').forEach((b) => b.setAttribute('aria-current', b.dataset.go === p ? 'page' : 'false')); $$('.sheet').forEach((s) => { s.hidden = (s.dataset.sheet || s.id) !== p; }); closePop();
  ({ build: drawBuild, wafer: drawWafer, jobs: drawJobs, lounge: drawLounge, cast: drawCast, book: drawBook })[p](); layout(); coin();
}

/* ---------------------------------------------------------------- building */
let tab = 'board', bench = null, running = false, lastRun = null;
const TABS = ['board', 'cpu', 'cooler', 'ram', 'gpu', 'server', 'ssd', 'hdd', 'psu', 'carrier'], has = (b, k) => (k === 'ssd' || k === 'hdd' ? b.disk.some((x) => P(x).kind === k) : k === 'gpu' ? b.gpu.some((x) => P(x).kind === 'gpu') : k === 'server' ? b.gpu.concat(b.mods).some((x) => P(x).kind === 'server') : k === 'ram' ? b.ram.length : b[k]);
function drawBuild(now = false) {
  const b = S.build, u = used(), free = S.items.filter((x) => !u.has(x.u)); b.perk = { rami: 'ram', noa: 'cooler', volta: 'psu', nanda: 'ssd', hedda: 'hdd' }[S.partner] || null;
  $('#tabs').innerHTML = TABS.filter((k) => k !== 'carrier' || S.items.some((x) => P(x).kind === 'carrier')).map((k) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}${has(b, k) ? ' set' : ''}">${KINDS[k]}<i>${free.filter((x) => P(x).kind === k).length}</i></button>`).join('');
  // parts that fit first, then the best ones
  const list = free.filter((x) => P(x).kind === tab).map((x) => ({ x, p: P(x), why: R.put(b, x).why })).sort((a, c) => (!!a.why - !!c.why) || c.p.rar - a.p.rar || (c.p.year || 0) - (a.p.year || 0) || a.p.name.localeCompare(c.p.name) || c.x.q - a.x.q);
  $('#tray').innerHTML = list.length ? list.slice(0, 80).map(({ x, p, why }) => `<button class="card r${p.rar}${why ? ' cant' : ''}" data-u="${x.u}">${pic(p.id)}<b>${esc(p.name)}</b><small>${esc(R.brief(p))}</small>${rTag(p.rar)}${qTag(x.q)}</button>`).join('') : `<p class="none">남는 ${KINDS[tab]}${/[가-힣]$/.test(KINDS[tab]) && (KINDS[tab].charCodeAt(KINDS[tab].length - 1) - 44032) % 28 ? '이' : '가'} 없어요. <button class="alt" data-go="wafer">웨이퍼로 뽑으러 가기</button></p>`;
  paint($('#tray')); drawSide(); bench?.show(b, now === true);
}
function drawSide() {
  const b = S.build, groups = (l) => l.reduce((a, it, i) => { const g = a.find((x) => x.it.id === it.id); if (g) { g.n++; g.i = i; } else a.push({ it, i, n: 1 }); return a; }, []), row = (k, it, key, n = 1) => `<li class="${it ? 'full' : ''}"><span>${k}</span>${it ? `<button data-look="${key}">${n > 1 ? n + '× ' : ''}${esc(P(it).name)}</button><button class="off" data-off="${key}" aria-label="${esc(P(it).name)} 빼기">빼기</button>` : '<em>비어 있음</em>'}</li>`;
  $('#list').innerHTML = [row('보드', b.board, 'board'), row('CPU', b.cpu, 'cpu'), row('쿨러', b.cooler, 'cooler'), ...(b.ram.length ? b.ram.map((it, i) => row('램', it, 'ram' + i)) : [row('램', null)]), ...(b.gpu.length ? groups(b.gpu).map(({ it, i, n }) => row(P(it).kind === 'server' ? '서버' : '그래픽', it, 'gpu' + i, n)) : [row('그래픽', null)]), ...(b.carrier ? [row('GPU 보드', b.carrier, 'carrier'), ...groups(b.mods).map(({ it, i, n }) => row('모듈', it, 'mod' + i, n))] : []), ...(b.disk.length ? groups(b.disk).map(({ it, i, n }) => row(KINDS[P(it).kind], it, 'disk' + i, n)) : [row('드라이브', null)]), row('파워', b.psu, 'psu')].join('');
  const w = R.power(b), k = w.limit ? Math.min(1.15, w.total / w.limit) : 0; $('#watt').innerHTML = `<span>전력</span><div class="bar${k > 1 ? ' over' : ''}"><i style="width:${Math.min(100, k * 100)}%"></i></div><b>${num(w.total)}W${w.limit ? ` / ${num(w.limit)}W` : ''}</b>`;
  const oc = R.canOC(b) && b.cooler, og = R.gpuRoom(b) > 0; $('#oc').innerHTML = (oc ? slider('ocC', 'CPU 오버클럭', b.ocC, 14) : '') + (og ? slider('ocG', '그래픽 오버클럭', b.ocG, 12) : '');
  const probs = R.post(b).filter((x) => x.bad); $('#go').disabled = running; $('#go').classList.toggle('ready', !probs.length); $('#go span').textContent = probs.length ? '전원 켜 보기' : '전원 켜고 벤치'; layout();
}
const slider = (k, t, v, max) => `<label>${t}<input type="range" min="0" max="${max}" value="${v}" data-oc="${k}"><b>+${v}%</b></label>`;
function mount(u) {
  if (running) return; const it = S.items.find((x) => x.u === +u), p = P(it), { b, why, swap, lost } = R.put(S.build, it), who = ownerOf(p); closePop();
  if (why) { sfx.no(); toast(why); mood(who, 'wrong'); return; }
  S.build = b; if (lost?.length) toast(`맞지 않는 부품은 뺐어요: ${lost.map((x) => P(x).name).join(', ')}`);
  if (p.kind === 'cooler') b.paste = 1; if (p.kind === 'cpu' || p.kind === 'board') b.ocC = 0; if (!R.gpuRoom(b)) b.ocG = 0; lastRun = null; save(); mood(who, 'mount');
  // on to the next thing that is still missing
  const order = ['board', 'cpu', 'cooler', 'ram', 'gpu', 'hdd', 'psu'], at = p.module ? 'server' : order.find((k) => (k === 'hdd' ? !b.disk.length : !has(b, k))); if (at && !swap && tab === p.kind) tab = at; drawBuild(); if (p.kind === 'carrier') { tab = 'server'; drawBuild(); bench?.home(b); }
  if (p.kind === 'cooler') setTimeout(paste, 750);
}
function unmount(key) {
  if (running) return; const b = S.build, m = key.match(/^(ram|gpu|mod|disk)(\d+)/);
  if (m) b[m[1] === 'mod' ? 'mods' : m[1]].splice(+m[2], 1);
  else if (key === 'board') { const psu = b.psu; Object.assign(b, R.emptyBuild(), { psu }); } else if (key === 'cpu') { b.cpu = b.cooler = null; b.ocC = 0; } else if (key === 'carrier') { b.carrier = null; b.mods = []; } else b[key] = null;
  if (!R.gpuRoom(b)) b.ocG = 0; lastRun = null; sfx.off(); save(); closePop(); drawBuild();
}
const itemAt = (key) => { const b = S.build, m = key?.match(/^(ram|gpu|mod|disk)(\d+)/); return m ? b[m[1] === 'mod' ? 'mods' : m[1]][+m[2]] : b[key]; };

/* thermal paste: hold to squeeze. A pea is right; too little leaves gaps, too much runs over the edge */
function paste() {
  if (page !== 'build' || !S.build.cooler) return; let n = 0, on = false, over = false, raf = 0;
  pop(`<div class="paste"><h2>써멀을 짜 주세요</h2><p>누르고 있으면 나와요. 콩알만큼이 딱 좋아요.</p><div class="lid"><i></i></div><button class="big" id="squeeze">누르고 있기</button></div>`, 'mini');
  const el = $('.lid i'), btn = $('#squeeze'); let last = 0;
  const step = (t) => { if (on) { n = Math.min(100, n + Math.min(50, t - last) * 0.05); el.style.transform = `translate(-50%,-50%) scale(${0.05 + n / 62})`; } last = t; if (!over) raf = requestAnimationFrame(step); };
  btn.onpointerdown = (e) => { btn.setPointerCapture(e.pointerId); on = true; last = performance.now(); raf = requestAnimationFrame(step); }; btn.onkeydown = (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); on = true; last = performance.now(); raf = requestAnimationFrame(step); } };
  const end = () => { if (!on || over) return; on = false; over = true; cancelAnimationFrame(raf); const off = Math.abs(n - 50), k = off < 9 ? 1.05 : off < 24 ? 1.01 : n < 50 ? 0.93 : 0.97; S.build.paste = k; save(); closePop(); drawSide(); say('noa', k > 1.02 ? '+딱 콩알만 하군요. 조수, 이 손은 전문가의 손이에요.' : k > 1 ? '^땅콩에 가깝네요. 범행이라고 부를 정도는 아니에요.' : n < 50 ? '%이건 깨알이군요. 아낀 흔적이 너무 뚜렷해요.' : '!넘쳤어요. 현장을 보존… 아니, 휴지부터요!'); (k > 1 ? sfx.coin : sfx.no)(); };
  btn.onpointerup = btn.onpointercancel = btn.onkeyup = end;
}

/* ---------------------------------------------------------------- power on, the bench, the result */
async function power() {
  if (running) return; const b = S.build, notes = R.post(b), bad = notes.filter((x) => x.bad); running = true; drawSide(); closePop();
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    if (!b.psu || !b.board) { sfx.fail(); result(null, bad); return; }
    bench?.power(true); sfx.start(R.bootDisk?.(b) && P(R.bootDisk(b)).kind === 'hdd'); const led = $('#led'); led.hidden = false; const codes = !b.cpu ? ['00'] : !b.ram.length ? ['15', '55'] : bad.some((x) => /화면/.test(x.text)) ? ['15', '40', 'd6'] : ['15', '40', '62', '99', 'AA'];
    for (const c of codes) { led.textContent = c; await wait(170); } if (bad.length) { sfx.fail(); sfx.stop(); await wait(500); bench?.power(false); led.hidden = true; mood(S.partner, 'bad'); result(null, bad); return; }
    sfx.post(); const r = R.bench(b); await show(r); led.hidden = true; lastRun = r;
    const first = r.total > S.best, up = first && r.tier !== S.tier, sum = R.benchPay(r.total) * (first ? 2 : 1), same = JSON.stringify([...used()].sort()) + b.ocC + '/' + b.ocG;
    const again = S.lastRig === same, pay = again ? R.againPay(r.total) : sum; S.lastRig = same; S.credit += pay; S.energy = Math.min(5, S.energy + 1); if (first) { S.best = r.total; S.tier = r.tier; } if (up) S.credit += R.TIER_BONUS;
    for (const who of new Set([b.board, b.cpu, b.cooler, b.psu, ...b.ram, ...b.gpu, ...b.disk, ...b.mods].map((x) => ownerOf(P(x))))) if (!again) addLove(who, who === S.partner ? 4 : 2);
    save(); coin(); mood(S.partner, r.neck.pct < 25 ? 'good' : 'bad'); result(r, notes, { pay, first, up, again }); bench?.power(false);
  } finally { sfx.stop(); running = false; drawSide(); }
}
/* the run itself: the CPU fills in tiles, the card draws a scene at the frame rate it really reaches, the memory talks */
function show(r) {
  return new Promise((done) => {
    pop('<div class="run"><canvas width="960" height="540"></canvas><button id="skip">건너뛰기</button></div>', 'wide'); const c = $('.run canvas'), g = c.getContext('2d'), t0 = performance.now(), T = 6200, fps = r.res['1440p'].fps, words = '골든 샘플은 같은 설계로 만든 칩 중에서 가장 잘 나온 것을 말합니다. 낮은 전압으로도 높은 클럭을 버팁니다.'; const open = Math.min(3400, r.disk.load * 60); let last = 0, frames = 0, over = false, ang = 0;
    const end = () => { if (!over) { over = true; closePop(); done(); } }; $('#skip').onclick = end; setTimeout(end, T + 400);
    const hue = (x, y) => { const d = Math.hypot(x - 7.5, y - 4) / 8.5; return d < 0.55 ? `hsl(${38 + d * 30},${70 - d * 30}%,${72 - d * 55}%)` : `hsl(${192 + (x * 7 + y * 13) % 14},34%,${20 + ((x * 5 + y * 3) % 5) * 2.4}%)`; };
    g.fillStyle = '#10242c'; g.fillRect(0, 0, 960, 540); const font = (n, w = 600) => { g.font = `${w} ${n}px "Pretendard Variable", Pretendard, sans-serif`; };
    const draw = (t) => {
      if (over) return; const k = Math.min(1, (t - t0) / T); g.fillStyle = '#10242c'; g.fillRect(0, 0, 440, 540); font(20); g.fillStyle = '#a9c3cb'; g.fillText('CPU 렌더링', 24, 40);
      const speed = Math.max(0.25, Math.min(3, (r.mt / 9000) ** 0.6)), n = Math.min(144, Math.floor(k * 144 * speed)); for (let i = 0; i < n; i++) { const o = (i * 55) % 144, x = o % 16, y = Math.floor(o / 16); g.fillStyle = hue(x, y); g.fillRect(24 + x * 24.5, 60 + y * 24.5, 24, 24); } font(34, 800); g.fillStyle = '#f5f3ee'; g.fillText(num(r.mt * Math.min(1, k * 1.15)), 24, 330);
      font(20); g.fillStyle = '#a9c3cb'; g.fillText('AI 문장 만들기', 24, 392); font(17, 500); g.fillStyle = '#f5f3ee'; const say = words.slice(0, Math.floor(words.length * Math.min(1, k * Math.max(0.3, Math.min(3, r.ai / 220))))); for (let i = 0, y = 424; i < say.length; i += 24, y += 28) g.fillText(say.slice(i, i + 24), 24, y);
      if (t - last >= 1000 / fps) {   // no faster than this PC would
        ang += Math.min(0.2, (t - last) / 1000); last = t; frames++; g.save(); g.beginPath(); g.rect(460, 0, 500, 540); g.clip(); if (k * T < open) { g.fillStyle = '#0b0a14'; g.fillRect(460, 0, 500, 540); font(20); g.fillStyle = '#a9a4c4'; g.fillText('게임 불러오는 중', 634, 262); g.fillStyle = '#2b2840'; g.fillRect(610, 284, 200, 6); g.fillStyle = '#ff6fb1'; g.fillRect(610, 284, 200 * k * T / open, 6); font(16); g.fillStyle = '#a9a4c4'; g.fillText(`${r.disk.name}, ${Math.round(r.disk.load * k * T / open)}초`, 610, 320); g.restore(); ang = 0; g.fillStyle = '#d8ab4a'; g.fillRect(0, 534, 960 * k, 6); requestAnimationFrame(draw); return; }
        const sky = g.createLinearGradient(0, 0, 0, 340); sky.addColorStop(0, '#1b1238'); sky.addColorStop(1, '#e8557f'); g.fillStyle = sky; g.fillRect(460, 0, 500, 540); g.fillStyle = '#ffd27a'; g.beginPath(); g.arc(710, 250, 84, 0, 7); g.fill();
        for (let i = 0; i < 22; i++) { const s = ((i * 137) % 97) / 97, x = 460 + ((i * 61 + 5000 - ang * (30 + s * 50)) % 560) - 40, h = 70 + s * 170; g.fillStyle = `hsl(258,38%,${10 + s * 9}%)`; g.fillRect(x, 330 - h, 42, h + 10); g.fillStyle = '#7fe3ff'; for (let j = 0; j < 5; j++) if ((i * 3 + j * 5) % 4) g.fillRect(x + 8 + (j % 2) * 16, 344 - h + j * 24, 7, 9); }
        g.fillStyle = '#160d2b'; g.fillRect(460, 330, 500, 210); g.strokeStyle = '#ff6fb1'; g.lineWidth = 2; for (let i = 0; i < 12; i++) { const z = ((i + ang * 4) % 12) / 12, y = 330 + 210 * z * z; g.beginPath(); g.moveTo(460, y); g.lineTo(960, y); g.stroke(); } for (let i = -9; i <= 9; i++) { g.beginPath(); g.moveTo(710 + i * 20, 330); g.lineTo(710 + i * 130, 540); g.stroke(); } g.restore(); font(20); g.fillStyle = '#fff'; g.fillText('게임 1440p', 480, 40); font(34, 800); g.fillText(`${Math.round(fps * (0.95 + Math.random() * 0.1))} FPS`, 480, 80);
      }
      g.fillStyle = '#d8ab4a'; g.fillRect(0, 534, 960 * k, 6); if (k < 1) requestAnimationFrame(draw); else end();
    }; requestAnimationFrame(draw);
  });
}
function result(r, notes, got = {}) {
  if (!r) { pop(`<div class="fail"><h2>켜지지 않았어요</h2><ul>${notes.map((n) => `<li>${esc(n.text)}</li>`).join('')}</ul><button class="big" data-close>고치러 가기</button></div>`, 'mini'); return; }
  const max = Math.max(...Object.values(r.res).flatMap((x) => [x.cpuFps, x.gpuFps]));
  pop(`<div class="res"><div class="tier t${r.tier}"><small>티어</small><b>${r.tier}</b><span>${num(r.total)}점</span></div>
    <div class="nums"><div><small>게임</small><b>${num(r.game)}</b></div><div><small>작업</small><b>${num(r.work)}</b></div><div><small>AI</small><b>${num(r.ai)}</b></div></div>
    <section><h3>해상도별 병목</h3>${Object.entries(r.res).map(([k, x]) => `<div class="neck"><b>${k}</b><div class="two"><i class="c${x.lim === 'cpu' ? ' lim' : ''}" style="width:${x.cpuFps / max * 100}%"></i><i class="g${x.lim === 'gpu' ? ' lim' : ''}" style="width:${x.gpuFps / max * 100}%"></i></div><span>${Math.round(x.fps)}fps</span></div>`).join('')}<p class="key"><i class="c"></i>CPU가 낼 수 있는 프레임 <i class="g"></i>그래픽이 낼 수 있는 프레임</p><p class="say">${esc(r.neck.text)}</p></section>
    <dl><dt>싱글 / 멀티</dt><dd>${num(r.st)} / ${num(r.mt)}</dd><dt>화면을 그린 것</dt><dd>${esc(r.from)}</dd><dt>올릴 수 있는 AI 모델</dt><dd>${r.model ? `${num(r.model)}B까지` : '없음'}</dd><dt>CPU 온도</dt><dd>${r.heat.temp}℃</dd><dt>전력</dt><dd>${num(r.power.total)}W / ${num(r.power.limit)}W</dd><dt>램</dt><dd>DDR${r.ram.ddr} ${num(r.ram.mts)}MT/s, ${r.ram.gb}GB</dd><dt>게임 불러오기</dt><dd>${r.disk.load < 10 ? r.disk.load.toFixed(1) : Math.round(r.disk.load)}초</dd>${r.disk.model ? `<dt>AI 모델 불러오기</dt><dd>${r.disk.model < 10 ? r.disk.model.toFixed(1) : num(r.disk.model)}초</dd>` : ''}<dt>저장 공간</dt><dd>${R.size(r.disk.tb)}</dd></dl>
    ${notes.length ? `<ul class="hint">${notes.map((n) => `<li>${esc(n.text)}</li>`).join('')}</ul>` : ''}<p class="pay">${got.up ? `새 티어 보너스 ${num(R.TIER_BONUS)}. ` : ''}${got.first ? '최고 기록이라 두 배. ' : got.again ? '같은 구성이라 조금만. ' : ''}<b>크레딧 +${num(got.pay + (got.up ? R.TIER_BONUS : 0))}</b></p>
    <div class="row"><button class="big" data-close>확인</button><button class="alt" data-farm>렌더팜에 맡기기</button></div><p class="fine">벤치 점수는 공개된 결과를 바탕으로 한 어림값이에요.${[S.build.cpu, ...S.build.gpu, ...S.build.mods].some((x) => GUESSED_WATTS.includes(P(x).name)) ? ' 이 서버 GPU의 전력은 공개되지 않아 짐작한 값이에요.' : ''}</p></div>`, 'wide');
  if (got.first) sfx.rare(got.up ? 4 : 2); else sfx.pay();
}
/* the farm: this build's score goes on earning while you do something else, eight hours at most */
const farmDue = () => (S.farm ? Math.floor(Math.min(8, (Date.now() - S.farm.at) / 3600e3) * S.farm.rate) : 0);
function farm(set) { const n = farmDue(); if (n) { S.credit += n; toast(`렌더팜이 크레딧 ${num(n)}을 벌었어요.`); sfx.pay(); } if (set && lastRun) { S.farm = { rate: R.farmRate(lastRun), at: Date.now() }; if (!n) toast(`렌더팜에 맡겼어요. 시간당 ${S.farm.rate} 크레딧, 8시간까지 쌓여요.`); } else if (S.farm) S.farm.at = Date.now(); save(); coin(); }

/* ---------------------------------------------------------------- wafers */
const hostKinds = (h) => (h === 'all' ? null : CAST[h].kinds.filter((k) => k !== 'carrier'));
function wafer() { return (S.wafers[S.host] ||= R.newWafer(hostKinds(S.host), S.wish)); }
let shown = null;
function drawWafer() {
  const w = wafer(), h = S.host, who = h === 'all' ? null : CAST[h], left = w.dies.filter((d, i) => byId[d].rar >= 2 && !w.open.includes(i)).length, best = w.dies.some((d, i) => byId[d].rar >= 3 && !w.open.includes(i));
  $('#hosts').innerHTML = ['all', ...S.met].map((k) => { const lock = k !== 'all' && lv(k) < 2; return `<button data-host="${k}" class="${k === h ? 'on' : ''}" ${lock ? 'disabled' : ''} style="--c:${k === 'all' ? '#c9ced6' : CAST[k].color}">${k === 'all' ? '모둠 웨이퍼' : CAST[k].role}<small>${k === 'all' ? '모든 부품' : lock ? '친밀도 2에 열려요' : CAST[k].name}</small></button>`; }).join('');
  const hint = h !== 'all' && lv(h) >= 3 ? w.dies.findIndex((d) => byId[d].rar >= 2) : -1;
  $('#wafer').innerHTML = R.DIES.map(([x, y], i) => { const op = w.open.includes(i), p = byId[w.dies[i]], n = op ? R.around(w, i) : 0; return `<button class="die${op ? ' op r' + p.rar : ''}${w.mark?.includes(i) ? ' mark' : ''}${i === hint && !op ? ' hint' : ''}" data-die="${i}" style="grid-area:${y + 1}/${x + 1}" ${op ? 'disabled' : ''} aria-label="${op ? `${p.name}, 주변에 SR 이상 ${n}개` : `다이 ${i + 1}`}">${op ? (p.rar >= 2 ? RARITY[p.rar] : `<b class="n${n}">${n}</b>`) : ''}</button>`; }).join('');
  $('#left').innerHTML = `<b>${left}</b>개 남음`; $('#leftnote').textContent = best ? 'SSR 이상 한 개가 아직 숨어 있어요.' : left ? 'SSR은 나왔어요. SR이 더 있어요.' : '좋은 다이는 다 찾았어요. 새 웨이퍼로 바꿔도 좋아요.';
  const socks = [...new Set(S.items.filter((x) => ['cpu', 'board'].includes(P(x).kind)).map((x) => P(x).socket))]; $('#wish').innerHTML = `<option value="">고르지 않음</option>${[...new Set(PARTS.filter((p) => p.kind === 'board').map((p) => p.socket))].map((s) => `<option value="${s}" ${S.wish === s ? 'selected' : ''}>${SOCKET_NAME(s)}${socks.includes(s) ? ' (있음)' : ''}</option>`).join('')}`;
  const c = $('#host'), her = who ? h : S.partner; if ($('live-pic', c)?.getAttribute('who') !== her) c.innerHTML = live(her, '', 'fit="cover"'); $('#prize').innerHTML = shown ? card(shown) : `<p class="how">다이를 누르면 부품이 나와요. 열린 자리의 숫자는 <b>둘레 여덟 칸에 숨은 SR 이상의 개수</b>예요. 숫자를 보고 좋은 다이를 찾아내세요.</p><p class="how">가운데 다이일수록 수율이 높게 나와요. 한 장에 SSR 이상 1개, SR 4개, R 12개가 꼭 들어 있고, 부품 종류도 하나씩은 꼭 나와요.</p>`;
  paint($('#prize')); coin();
}
const card = (it) => { const p = P(it); return `<div class="got r${p.rar}">${pic(p.id)}<div>${rTag(p.rar)}${qTag(it.q)}</div><h3>${esc(p.name)}</h3><p>${esc(R.brief(p))}</p><p class="qw">${R.qWord(it.q)}</p></div>`; };
/** whoever minds the part gasps at a great find, and sighs over a great part from the worst of the wafer */
function react(it) { const p = P(it), who = ownerOf(p); if (it.q >= R.GOLD || p.rar >= 3) { const aw = p.rar >= 3 && it.q < 45, h = $('#host live-pic'); gasp(who, aw ? 'aw' : 'wow', 0.45); if (h) { h.mood = aw ? 'sad' : 'oh'; clearTimeout(h.t); h.t = setTimeout(() => { h.mood = ''; }, 3200); } } else if (p.rar === 2 && Math.random() < 0.35) gasp(who, 'oh', 0.4); }
function openDie(i) {
  const w = wafer(); if (w.open.includes(i)) return; if (S.credit < R.DIE_COST) { sfx.no(); toast('크레딧이 모자라요. 벤치를 돌리거나 의뢰를 해결해 보세요.'); return; }
  S.credit -= R.DIE_COST; S.opened++; if (S.opened % 3 === 0) S.energy = Math.min(5, S.energy + 1); w.open.push(i); const p = byId[w.dies[i]], who = ownerOf(p), plus = (S.host === who && lv(who) >= 4 ? 5 : 0) + (S.partner === who ? ({ matera: 8, rami: 0, noa: 0, volta: 0, nanda: 0, hedda: 0 }[who] ?? 6) : 0);
  const { it, news } = give(p.id, R.rollQ(R.dieMean(i) - 4 + plus)); shown = it; sfx.open(); sfx.rare(p.rar, 0.3); react(it); save(); drawWafer(); const el = $('#prize .got'); el?.classList.add('new'); if (innerWidth < 900) $('#prize').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  if (p.rar >= 3 || it.q >= R.GOLD) reveal(it); for (const [k, x] of news) meet(k, x);
}
function reveal(it, gift = false) { const p = P(it); pop(`<div class="wow r${p.rar}"><p>${gift ? '선물받은 부품' : it.q >= R.GOLD ? '골든 샘플' : RARITY[p.rar]}</p>${pic(p.id)}<h2>${esc(p.name)}</h2><p>${esc(R.brief(p))}</p><div>${rTag(p.rar)}${qTag(it.q)}</div><button class="big" data-close>받기</button></div>`, 'mini'); }
const queue = []; function meet(k, x) {
  queue.push([k === 'met' ? x : null, k === 'met' ? `<div class="meet" style="--c:${CAST[x].color}">${live(x, cue(CAST[x].join), 'fit="cover"')}<div><p>${CAST[x].role} 담당</p><h2>${CAST[x].name}</h2><blockquote>${esc(bare(CAST[x].join))}</blockquote><button class="big" data-close>반가워요</button></div></div>`
    : `<div class="wow r4"><p>같은 모듈 네 개를 모았어요</p>${pic(x)}<h2>${esc(byId[x].name)}</h2><p>${byId[x].link}로 네 개가 하나처럼 움직여요. 조립 화면의 GPU 보드 칸에 있어요.</p><button class="big" data-close>받기</button></div>`]); if ($('#pop').hidden) nextPop();
}
const nextPop = () => { if (!queue.length) return; const [k, html] = queue.shift(); pop(html, 'mini'); if (k) speak(k, bare(CAST[k].join), 0.2); else sfx.rare(4); };

/* ---------------------------------------------------------------- jobs */
const JOB_WAIT = 90e3;   // an emptied place gets its next job a minute and a half later
function fillJobs() { while (S.jobs.length < 3) S.jobs.push({ at: 0 }); S.jobs = S.jobs.map((j) => (j.kind || j.at > Date.now() ? j : R.makeJob(Math.max(S.best, 70), one(S.met)))); save(); }
const emptyJob = (i) => { S.jobs[i] = { at: Date.now() + JOB_WAIT }; };
setInterval(() => { if (page === 'jobs' && $('#pop').hidden && S.jobs.some((j) => !j.kind)) drawJobs(); }, 5000);
function drawJobs() {
  fillJobs(); const b = S.build, ok = !R.post(b).some((x) => x.bad), r = ok ? R.bench(b) : null;
  $('#jobs .in').innerHTML = `<header><h1>의뢰</h1><p>지금 작업대에 있는 PC로 납품해요. 부품은 돌려받아요. 지금까지 ${num(S.done)}건을 해결했어요.</p></header><div class="tickets">${S.jobs.map((j, i) => { if (!j.kind) return `<article class="wait"><p>다음 의뢰는 ${Math.max(1, Math.ceil((j.at - Date.now()) / 60e3))}분 안에 들어와요.</p></article>`; const miss = r ? R.jobMiss(j, r, b) : '작업대의 PC가 아직 켜지지 않아요.', c = CAST[j.from]; return `<article style="--c:${c.color}"><div class="face">${face(j.from, 92, 104)}</div><div><small>${c.name}</small><h2>${esc(j.text)}</h2><p class="${miss ? 'miss' : 'fine'}">${miss ? esc(miss) : '이 PC면 충분해요.'}</p></div><footer><b>${num(j.pay)} 크레딧</b><button class="alt" data-swap="${i}">거절</button><button class="big" data-job="${i}" ${miss ? 'disabled' : ''}>납품</button></footer></article>`; }).join('')}</div>
    <section class="farm"><h2>렌더팜</h2><p>${S.farm ? `맡겨 둔 PC가 시간당 ${num(S.farm.rate)} 크레딧을 벌어요. 지금까지 <b>${num(farmDue())}</b> 쌓였고, 8시간이 지나면 멈춰요.` : '벤치를 돌린 뒤 결과 화면에서 PC를 맡기면, 게임을 꺼 둔 동안에도 크레딧을 벌어요.'}</p>${S.farm ? `<button class="big" data-claim ${farmDue() ? '' : 'disabled'}>받기</button>` : ''}</section>`;
}

/* ---------------------------------------------------------------- people */
let who = null;
function drawCast() {
  who = S.met.includes(who) ? who : S.partner; const c = CAST[who], n = love(who), l = lv(who), a = LEVELS[l - 1], z = LEVELS[l] ?? LEVELS[5], done = S.bond[who] || 0, hi = one(done >= 3 ? [...c.idle, ...BONDS[who].love, ...BONDS[who].love] : c.idle);
  $('#cast .in').innerHTML = `<div class="faces">${Object.entries(CAST).map(([k, x]) => (S.met.includes(k) ? `<button data-who="${k}" class="${k === who ? 'on' : ''}" style="--c:${x.color}"><span>${face(k, 72, 72)}</span>${x.name}</button>` : `<button disabled><span class="hid"></span>${x.role}</button>`)).join('')}</div>
    <div class="who" style="--c:${c.color}"><div class="pose"><button class="touch" data-poke aria-label="${c.name}에게 말 걸기">${live(who, cue(hi), 'class="body"')}</button><blockquote id="line" role="status" data-now="${esc(bare(hi))}">${split(bare(hi))}</blockquote></div><div class="about"><small>${c.role} 담당</small><h1>${c.name}${done >= 3 ? '<i class="lover">연인</i>' : ''}</h1><p>${esc(c.who)}</p><div class="heart"><span>친밀도 ${l}</span><div class="bar"><i style="width:${l >= 6 ? 100 : (n - a) / (z - a) * 100}%"></i></div></div>
    <ol class="perks">${[2, 3, 4, 5, 6].map((k) => `<li class="${l >= k ? 'ok' : ''}"><b>${k}</b>${LEVEL_GIFT[k]}</li>`).join('')}</ol><p class="perk"><b>함께 조립하면</b> ${c.perk}</p>
    <div class="tales">${BONDS[who].tales.map((t, i) => `<button class="alt" data-tale="${i}" ${i < done ? '' : 'disabled'}><b>${i < done ? esc(t.t) : '아직 잠겨 있어요'}</b><small>${i < done ? '다시 보기' : i === done && l >= AT[i] ? '메시지에 답하면 이어져요' : `친밀도 ${AT[i]}에 열려요`}</small></button>`).join('')}</div>${done >= 3 ? `<button class="keep" data-keep><img src="art/${who}-memory.webp" alt="${c.name}와 함께한 기념 장면"></button>` : ''}
    <div class="acts"><button class="big" data-talk ${S.energy ? '' : 'disabled'}>이야기하기 <small>${S.energy}번 가능</small></button><button class="alt" data-gift>선물하기</button><button class="alt" data-partner ${S.partner === who ? 'disabled' : ''}>${S.partner === who ? '지금 함께 조립 중' : '함께 조립하기'}</button></div>${S.energy ? '' : '<p class="fine">벤치를 돌리거나 다이를 세 개 열면 다시 이야기할 수 있어요.</p>'}</div></div>`;
}
function talk() {
  if (!S.energy) return; const c = CAST[who], i = (S.talked[who] || 0) % c.talk.length, [q, a, ok, yes, no] = c.talk[i], again = (S.talked[who] || 0) >= c.talk.length; S.energy--; S.talked[who] = (S.talked[who] || 0) + 1; save();
  const box = `<div class="ask"><p>${esc(q)}</p>${a.map((t, k) => [Math.random(), `<button class="alt" data-ans="${k}">${esc(t)}</button>`]).sort((x, y) => x[0] - y[0]).map((x) => x[1]).join('')}</div>`; $('#line').hidden = true;
  // on a phone the question comes right under her picture, so that she can be seen while she asks
  if (innerWidth < 900) { $('.acts').remove(); $('.pose').insertAdjacentHTML('afterend', box); $('.pose').scrollIntoView({ block: 'start' }); } else $('.acts').outerHTML = box; speak(who, q); ready(who, bare(yes)); ready(who, bare(no));
  $$('[data-ans]').forEach((b) => { b.onclick = () => { const good = +b.dataset.ans === ok; $$('[data-ans]').forEach((x) => { x.disabled = true; x.classList.toggle('right', +x.dataset.ans === ok); }); (good ? sfx.coin : sfx.no)(); const t = good ? yes : no; $('.ask').insertAdjacentHTML('beforeend', `<blockquote class="line">${split(bare(t))}</blockquote>`); speak(who, bare(t), 0.25); feel(cue(t) || (good ? 'joy' : 'sad')); addLove(who, good ? (again ? 6 : 12) : 4); setTimeout(() => { if (page === 'cast' && $('.ask')) $('.ask').insertAdjacentHTML('beforeend', '<button class="big" data-back>계속</button>'); }, 500); }; });
}
function poke() { const c = CAST[who], l = $('#line'), k = Math.random(); if (k < 0.3 || l.hidden || $('.ask')) { feel(k < 0.2 ? 'oh' : 'joy'); gasp(who, k < 0.2 ? 'oh' : 'heh'); return; } const t = one([...c.idle, ...((S.bond[who] || 0) >= 3 ? BONDS[who].love : [])].filter((x) => bare(x) !== l.dataset.now)); l.dataset.now = bare(t); l.innerHTML = split(bare(t)); feel(cue(t), 6000); speak(who, bare(t)); }
let feelT = 0; function feel(how, ms = 4600) { const i = $('.body'); if (!i) return; i.mood = how; clearTimeout(feelT); feelT = setTimeout(() => { i.mood = ''; }, ms); }
function gift() { pop(`<div class="gift"><h2>${CAST[who].name}에게 줄 선물</h2><p>실리콘 조각 ${num(S.si)}개가 있어요.</p>${Object.entries(GIFTS).map(([k, [n, cost]]) => `<button class="alt" data-give="${k}" ${S.si < cost ? 'disabled' : ''}>${n}<small>실리콘 ${cost}</small></button>`).join('')}</div>`, 'mini'); }
function giveGift(k) { S.si -= GIFTS[k][1]; const fav = CAST[who].fav === k; closePop(); addLove(who, fav ? 20 : 8); drawCast(); const t = CAST[who].gift; feel(cue(t) || 'joy'); $('.pose').scrollIntoView({ block: 'nearest' }); $('#line').innerHTML = split(bare(t)) + (fav ? ' (아주 마음에 들어 해요)' : ''); sfx.gift(); speak(who, bare(t), 0.3); coin(); }

/* ---------------------------------------------------------------- the lounge: who dropped by, messages, stories */
const STAY = 6 * 3600e3;   // the visitors change every six hours, and each can be patted once per visit
let talkTo = null, typeT = 0;
const nextTale = (k) => { const n = S.bond[k] || 0; return n < 3 && lv(k) >= AT[n] ? n : -1; }, waiting = () => S.met.filter((k) => nextTale(k) >= 0);
const badge = () => { const n = waiting().length, el = $('#mail'); el.hidden = !n; el.textContent = n; };
const split = (s) => esc(s).replace(/ (Romi|Rami): /g, '<br>$1: ');
function visitors() { const L = S.lounge; if (Date.now() - L.at > STAY || !L.who.length) { const pool = S.met.map((k) => [Math.random() - (S.bond[k] || 0) * 0.08, k]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); S.lounge = { at: Date.now(), who: pool.slice(0, 3), pat: {} }; save(); } return S.lounge; }
function drawLounge() {
  const L = visitors(); talkTo = S.met.includes(talkTo) ? talkTo : waiting()[0] || null;
  $('#room').innerHTML = L.who.map((k) => `<button class="guest" data-pat="${k}" aria-label="${CAST[k].name} 쓰다듬기">${live(k)}<span>${CAST[k].name}${L.pat[k] ? '' : '<i></i>'}</span></button>`).join('') + '<div id="aside" role="status"></div>';
  drawPhone(); badge();
}
function pat(k) {
  const L = visitors(), first = !L.pat[k], c = CAST[k], el = $(`[data-pat="${k}"]`), her = $('live-pic', el); L.pat[k] = 1; if (first) { addLove(k, 6); sfx.coin(); } else sfx.tap(); save(); $('i', el)?.remove(); const words = one((S.bond[k] || 0) >= 3 ? [...BONDS[k].pat, ...BONDS[k].love] : BONDS[k].pat); her.mood = cue(words) || 'joy'; speak(k, bare(words), 0.1); clearTimeout(her.t); her.t = setTimeout(() => { her.mood = ''; }, 4600);
  const a = $('#aside'); a.style.setProperty('--c', c.color); a.innerHTML = `<b>${c.name}${first ? '<em>친밀도 +6</em>' : ''}</b>${split(bare(words))}`; const r = el.getBoundingClientRect(), R0 = $('#room').getBoundingClientRect(); a.style.left = Math.max(12, Math.min(R0.width - 262, r.left - R0.left + r.width / 2 - 125)) + 'px'; a.classList.add('on'); clearTimeout(a.t); a.t = setTimeout(() => a.classList.remove('on'), 4200);
}
const heard = (k, n) => (S.said[k + n] ||= []);   // the answers given so far in one conversation
const bubble = (k, t) => `<p class="hers">${split(t)}</p>`, mine = (t) => `<p class="ours">${esc(t)}</p>`;
/** a conversation up to where it has come: lines, and the choice it waits at (or null when it has run out) */
function thread(k, n) { const out = [], said = heard(k, n); let i = 0; for (const x of BONDS[k].tales[n].chat) { if (typeof x === 'string') { out.push(bubble(k, x)); continue; } const s = said[i++]; if (!s) return { out, ask: x }; out.push(mine(x[s]), bubble(k, x['r' + s])); } return { out, ask: null }; }
function drawPhone(fresh = 0) {
  clearTimeout(typeT); const el = $('#phone');
  if (!talkTo) { el.innerHTML = `<h2>메시지</h2><ul class="chats">${S.met.map((k) => { const n = nextTale(k), last = (S.bond[k] || 0) - 1, t = n >= 0 ? BONDS[k].tales[n].chat[0] : last >= 0 ? BONDS[k].tales[last].chat.filter((x) => typeof x === 'string').pop() : '아직 주고받은 메시지가 없어요.'; return `<li><button data-chat="${k}" style="--c:${CAST[k].color}"><span class="mini-face">${face(k, 48, 48)}</span><span><b>${CAST[k].name}</b><small>${esc(t)}</small></span>${n >= 0 ? '<i></i>' : ''}</button></li>`; }).join('')}</ul>`; return; }
  const k = talkTo, c = CAST[k], done = S.bond[k] || 0, n = nextTale(k), old = Array.from({ length: done }, (_, i) => `<h3>${esc(BONDS[k].tales[i].t)}</h3>${thread(k, i).out.join('')}`).join(''), now = n >= 0 ? thread(k, n) : null;
  el.style.setProperty('--c', c.color); el.innerHTML = `<header><button data-chats aria-label="메시지 목록">목록</button><b>${c.name}</b></header><div class="log">${old}${now ? `<h3>오늘</h3>` : ''}</div><div class="reply"></div>`; const log = $('.log', el), rep = $('.reply', el), down = () => { log.scrollTop = log.scrollHeight; };
  const end = () => { rep.innerHTML = !now ? `<p>${done >= 3 ? '모든 인연 스토리를 봤어요.' : `친밀도 ${AT[done]}이 되면 다음 메시지가 와요.`}</p>` : now.ask ? ['a', 'b'].map((x) => `<button class="alt" data-say="${x}">${esc(now.ask[x])}</button>`).join('') : `<button class="big" data-meet>${c.name} 만나러 가기</button>`; if (now && !now.ask) warm(k, n === 2); down(); };
  if (!now) { end(); return; } const from = fresh ? Math.max(0, now.out.length - fresh) : S.said[k + n + 'seen'] ? now.out.length : 0; S.said[k + n + 'seen'] = 1; log.insertAdjacentHTML('beforeend', now.out.slice(0, from).join('')); down();
  let i = from; const step = () => { if (i >= now.out.length) { end(); return; } log.insertAdjacentHTML('beforeend', '<p class="hers dots"><i></i><i></i><i></i></p>'); down(); typeT = setTimeout(() => { $('.dots', log)?.remove(); log.insertAdjacentHTML('beforeend', now.out[i++]); sfx.msg(); down(); typeT = setTimeout(step, 260); }, 620); }; step();
}
function answer(x) { const k = talkTo, n = nextTale(k); if (n < 0) return; const before = thread(k, n).out.length; heard(k, n).push(x); save(); drawPhone(thread(k, n).out.length - before - 1); }
/* a story: one line at a time over the whole screen. The third one plays inside her keepsake picture, with a camera that comes closer as she speaks */
function tale(k, n, again = false) {
  const T = BONDS[k].tales[n], c = CAST[k], last = n === 2, el = $('#tale'), lines = [...T.tale]; let i = -1, lock = false; clearTimeout(typeT);
  el.style.setProperty('--c', c.color); el.className = last ? 'last' : ''; el.innerHTML = `${last ? live(k, '', 'class="back" scene') : `<div class="back" style="background-image:url(art/${n ? 'lounge' : 'workshop'}.webp)"></div>${live(k, '', 'class="her"')}`}<div class="skip"><button data-sounds>설정</button><button data-taleskip>건너뛰기</button></div><div class="words" data-talenext role="button" tabindex="0"><b></b><p></p><div class="opts"></div></div>`; el.hidden = false; const name = $('.words b', el), text = $('.words p', el), opts = $('.opts', el); let her = $('live-pic', el), cut = 0; if (last) warm(k, true);
  // some lines have a picture of their own: it comes up over the one before
  const turn = (t) => { const c = last ? CUTS[k].at.find(([s]) => t.startsWith(s)) : null; if (!c || c[1] === cut) return; cut = c[1]; const old = her; her = document.createElement('live-pic'); her.className = 'back wait'; for (const [a, v] of [['who', k], ['scene', ''], ['aria-label', c.name]]) her.setAttribute(a, v); if (cut) her.setAttribute('cut', cut); const now = her; now.addEventListener('ready', () => { now.classList.remove('wait'); setTimeout(() => old.remove(), 1500); }, { once: true }); old.after(now); };
  hold(k); const finish = () => { hush(); if (!last || again) hold(null); el.hidden = true; el.innerHTML = ''; el.next = null; if (again) return; S.bond[k] = Math.max(S.bond[k] || 0, n + 1); S.si += last ? 120 : 40; save(); coin(); addLove(k, 20); sfx.rare(last ? 4 : 2); if (last) { pop(`<div class="wow r4"><p>${c.name}와 연인이 되었어요</p>${live(k, 'soft', 'class="cg" scene')}<p>기념 장면을 동료 화면에서 언제든 다시 볼 수 있어요. 실리콘 120개를 받았어요.</p><button class="big" data-close>좋아요</button></div>`); } else toast(`인연 스토리 '${T.t}'를 봤어요. 실리콘 +40`); if (page === 'lounge') drawLounge(); else if (page === 'cast') drawCast(); };
  el.next = () => {
    if (lock) return; if (++i >= lines.length) { finish(); return; } const x = lines[i];
    if (typeof x !== 'string') { lock = true; her.look('close'); for (const q of ['ra', 'rb']) ready(k, bare(x[q])); opts.innerHTML = ['a', 'b'].map((q) => `<button class="alt" data-opt="${q}">${esc(x[q])}</button>`).join(''); $$('button', opts).forEach((b) => { b.onclick = (e) => { e.stopPropagation(); lines.splice(i + 1, 0, x['r' + b.dataset.opt]); opts.innerHTML = ''; lock = false; sfx.tap(); $('.words', el).focus(); el.next(); }; }); return; }
    const m = x[0] === '*', t = bare(x), was = her; turn(t); name.textContent = m ? '' : c.name; text.className = m ? 'told' : ''; text.innerHTML = split(t).replace(/^<br>/, ''); if (m) hush(); else { speak(k, t); her.mood = cue(x); } her.look(m ? 'wide' : cue(x) && i > lines.length / 2 ? 'close' : 'near', !i || her !== was); const y = lines.slice(i + 1).find((z) => typeof z !== 'string' || z[0] !== '*'); if (typeof y === 'string') ready(k, bare(y));
  }; el.done = finish; el.next(); $('.words', el).focus();
}

/* ---------------------------------------------------------------- the book of parts */
let kind = 'cpu', stand = null;
function drawBook() {
  const all = PARTS.filter((p) => p.kind === kind), got = Object.keys(S.seen).length;
  $('#book .in').innerHTML = `<header><h1>도감</h1><p>부품 ${PARTS.length}개 중 ${got}개를 찾았어요.</p></header><div class="tabs">${Object.entries(KINDS).map(([k, n]) => `<button data-kind="${k}" class="${k === kind ? 'on' : ''}">${n}<i>${PARTS.filter((p) => p.kind === k && S.seen[p.id]).length}/${PARTS.filter((p) => p.kind === k).length}</i></button>`).join('')}</div>
    <div class="grid">${all.map((p) => { const s = S.seen[p.id], n = S.items.filter((x) => x.id === p.id).length; return `<button class="card r${p.rar}${s ? '' : ' unseen'}" data-part="${p.id}">${pic(p.id)}<b>${esc(p.name)}</b><small>${p.year || KINDS[p.kind]}${n ? `, ${n}개 있음` : ''}</small>${rTag(p.rar)}${s ? qTag(s) : ''}</button>`; }).join('')}</div>`; paint($('#book'));
}
function sheet(id) {
  const p = byId[id], mine = S.items.filter((x) => x.id === id).sort((a, b) => b.q - a.q), u = used(), c = CAST[ownerOf(p)], seen = S.seen[id];
  const facts = { cpu: [['소켓', SOCKET_NAME(p.socket)], ['코어 / 스레드', `${p.cores} / ${p.threads}`], ['클럭', p.ghz + 'GHz'], ['최대 전력', p.watts + 'W'], ['싱글 / 멀티', `${num(p.st)} / ${num(p.mt)}`], ['내장 그래픽', p.igpu ? '있음' : '없음'], ['오버클럭', p.k ? '가능' : '불가']], board: [['소켓', SOCKET_NAME(p.socket)], ['램', `DDR${p.ddr}, 슬롯 ${p.dimms}개`], ['PCIe', `${p.pcie}.0, x16 ${p.x16}개`], ['M.2', p.m2 ? `PCIe ${p.m2gen}.0, ${p.m2}개` : '없음'], ['전원부', `${p.vrm}W까지`], ['등급', { H: 'H, 기본형', B: 'B, 보급형', Z: 'Z/X, 고급형', E: '워크스테이션' }[p.cls]]], gpu: [['VRAM', p.vram + 'GB'], ['대역폭', num(p.bw) + 'GB/s'], ['그래픽 점수', num(p.ts || 0)], ['전력', p.watts + 'W'], ['두께', p.slots + '슬롯'], ['디자인', p.fe ? (p.year >= 2016 ? '파운더스 에디션' : '레퍼런스') : '파운더스가 없어 일반형']], server: [['메모리', `${p.hbm ? 'HBM ' : ''}${p.vram}GB`], ['대역폭', num(p.bw || 0) + 'GB/s'], ['HBM 개수', p.hbm || '없음'], ['연산 칩', p.dies + '개'], ['전력', p.watts + 'W' + (GUESSED_WATTS.includes(p.name) ? ' (추정)' : '')], ['형태', p.module ? p.form?.toUpperCase() + ' 모듈' : 'PCIe 카드']], ssd: [['연결', p.form === 'm2' ? `M.2, PCIe ${p.pcie}.0 x4` : 'SATA'], ['용량', R.size(p.tb || 0)], ['이어 읽기', num(p.seq || 0) + 'MB/s'], ['흩어진 작은 읽기', (p.rnd || 0) + 'MB/s'], ['전력', p.watts + 'W']], hdd: [['회전 속도', num(p.rpm || 0) + 'rpm'], ['용량', R.size(p.tb || 0)], ['이어 읽기', num(p.seq || 0) + 'MB/s'], ['흩어진 작은 읽기', (p.rnd || 0) + 'MB/s'], ['전력', p.watts + 'W']], ram: [['세대', 'DDR' + p.ddr], ['속도', num(p.mts || 0) + 'MT/s'], ['용량', `두 장 ${p.gb}GB`]], cooler: [['식히는 양', p.cap + 'W'], ['큰 소켓', p.big ? '맞아요' : '안 맞아요']], psu: [['용량', num(p.watts || 0) + 'W'], ['효율', Math.round((p.eff || 0) * 100) + '%'], ['54V', p.srv ? '나와요' : '없음']], carrier: [['연결', p.link], ['자리', `${p.form?.toUpperCase()} 4개`], ['얻는 법', '같은 모듈 4개 모으기']] }[p.kind];
  pop(`<div class="part"><canvas></canvas><div><div>${rTag(p.rar)} ${p.year ? `<span class="yr">${p.year}년</span>` : ''}</div><h2>${esc(p.name)}</h2><dl>${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl><p class="fine">${R.Q_MEANS[p.kind]}</p>
    ${mine.length ? `<ul class="mine">${mine.map((x) => `<li>${qTag(x.q)}<em>${u.has(x.u) ? '작업대에 있음' : R.qWord(x.q)}</em>${u.has(x.u) || p.kind === 'carrier' ? '' : `<button data-scrap="${x.u}">분해 <small>실리콘 +${R.SCRAP[p.rar]}</small></button>`}</li>`).join('')}</ul>` : `<p>${seen ? '지금은 가진 게 없어요.' : `아직 못 찾았어요. ${c ? c.name + '의 부품이에요.' : ''}`}</p>`}
    ${p.kind === 'carrier' ? '' : `<button class="big" data-craft="${p.id}" ${S.si < R.CRAFT[p.rar] ? 'disabled' : ''}>골라서 제작 <small>실리콘 ${num(R.CRAFT[p.rar])}</small></button>`}</div></div>`, 'wide'); try { stand = new Stand($('.part canvas')); stand.show(p); } catch (_) { /* no 3D here */ }
}

/* ================================================================ the window on top */
let popRise = null;
function pop(html, cls = '') { const el = $('#pop'); stand?.end(); stand = null; if (el.hidden) popRise = document.activeElement; el.className = cls; $('#pop .box').innerHTML = html; el.hidden = false; paint(el); $('#pop .box').scrollTop = 0; ($('#pop [data-close], #pop button') || $('#pop .box')).focus({ preventScroll: true }); }
function closePop() { const el = $('#pop'); if (el.hidden) return; el.hidden = true; stand?.end(); stand = null; if ($('#tale').hidden) hold(null); $('#pop .box').innerHTML = ''; popRise?.isConnected && popRise.focus?.({ preventScroll: true }); nextPop(); }

/* ================================================================ clicks */
document.addEventListener('click', (e) => {
  const t = e.target.closest('button, [data-close]'); if (e.target.id === 'pop' && !$('.run') && !$('.paste')) { closePop(); return; } if (!t) return; const d = t.dataset;
  if (d.go) { sfx.page(); go(d.go); if (d.go === 'cast') speak(who, $('#line').dataset.now); } else if (d.tab) { tab = d.tab; sfx.tap(); drawBuild(); } else if (d.u) { if (!dragged) mount(d.u); } else if (d.off) unmount(d.off); else if (d.look) sheet(itemAt(d.look).id);
  else if ('close' in d) closePop(); else if ('farm' in d) { farm(true); closePop(); } else if ('claim' in d) { farm(false); drawJobs(); }
  else if (d.die) openDie(+d.die); else if (d.host) { S.host = d.host; shown = null; sfx.tap(); save(); drawWafer(); }
  else if (d.job) { const j = S.jobs[d.job], b = S.build; if (R.post(b).some((x) => x.bad) || R.jobMiss(j, R.bench(b), b)) return; S.credit += j.pay; S.si += 15; S.done++; emptyJob(+d.job); addLove(j.from, 8); sfx.pay(); gasp(j.from, 'heh', 0.4); toast(`${CAST[j.from].name}의 의뢰를 해결했어요. 크레딧 +${num(j.pay)}, 실리콘 +15`); fillJobs(); drawJobs(); coin(); }
  else if (d.swap) { emptyJob(+d.swap); sfx.tap(); drawJobs(); }
  else if (d.who) { who = d.who; sfx.tap(); drawCast(); speak(who, $('#line').dataset.now); } else if ('poke' in d) poke(); else if ('talk' in d) talk(); else if ('back' in d) drawCast(); else if ('gift' in d) gift(); else if (d.give) giveGift(d.give); else if ('partner' in d) { S.partner = who; save(); drawCast(); toast(`조립 파트너를 ${CAST[who].name}로 바꿨어요. ${CAST[who].perk}.`); }
  else if (d.pat) pat(d.pat); else if (d.chat) { talkTo = d.chat; sfx.tap(); drawPhone(); } else if ('chats' in d) { talkTo = null; sfx.tap(); drawPhone(); } else if (d.say) { sfx.tap(); answer(d.say); } else if ('meet' in d) tale(talkTo, nextTale(talkTo)); else if (d.tale) tale(who, +d.tale, true); else if ('taleskip' in d) $('#tale').done?.();
  else if ('keep' in d) { hold(who); warm(who, true); keepsake(0); } else if (d.flip) { sfx.page(); keepsake(+d.flip); } else if ('wall' in d) { S.wall = d.wall || null; save(); wall(); closePop(); toast(S.wall ? '조립 화면 배경을 바꿨어요.' : '작업실 배경으로 되돌렸어요.'); }
  else if (d.kind) { kind = d.kind; sfx.tap(); drawBook(); } else if (d.part) sheet(d.part);
  else if (d.scrap) { const i = S.items.findIndex((x) => x.u === +d.scrap), p = P(S.items[i]); S.items.splice(i, 1); S.si += R.SCRAP[p.rar]; sfx.scrap(); save(); coin(); sheet(p.id); if (page === 'book') drawBook(); }
  else if (d.craft) { const p = byId[d.craft]; if (S.si < R.CRAFT[p.rar]) return; S.si -= R.CRAFT[p.rar]; const { it, news } = give(p.id, R.rollQ(62)); save(); coin(); sfx.snap(); sfx.rare(p.rar, 0.25); react(it); reveal(it); for (const [k, x] of news) meet(k, x); if (page === 'book') drawBook(); }
  else if (t.id === 'go') power(); else if (t.id === 'view') bench?.home(S.build); else if (t.id === 'mute' || 'sounds' in d) sounds(); else if (t.id === 'acct') account(); else if (t.id === 'signin') { store(); closePop(); keep.signIn(); } else if (t.id === 'signout') { t.disabled = true; store(); keep.signOut(); } else if ('hush' in d) { S.mute = !S.mute; save(); volume(); sounds(); } else if ('loud' in d) { const { song } = S.vol; S.vol = { ...fresh().vol, song }; S.mute = false; save(); volume(); sounds(); sfx.snap(); } else if ('skip' in d) skip(); else if (t.id === 'swapw') swapWafer(); else if (t.id === 'scrapn') scrapLow(); else if (t.id === 'yes') { const f = yes; yes = null; closePop(); f?.(); }
});
let yes = null; const ask = (text, label, f) => { yes = f; pop(`<div class="fail"><h2>${text}</h2><div class="row"><button class="big" id="yes">${label}</button><button class="alt" data-close>그만두기</button></div></div>`, 'mini'); };
/** her pictures of that day, one after the other. n: 0 is the keepsake itself, then the others */
function keepsake(n) {
  const all = CUTS[who].pics.length + 1, id = n ? `${who}-cut${n}` : who, on = S.wall === id;
  pop(`<div class="wow">${live(who, 'soft', `class="cg" scene ${n ? `cut="${n}"` : ''}`)}<div class="row"><button class="big" data-flip="${(n + 1) % all}">다음 장면 ${n + 1}/${all}</button><button class="alt" data-wall="${on ? '' : id}">${on ? '작업실 배경으로 되돌리기' : '조립 화면 배경으로 쓰기'}</button><button class="alt" data-close>닫기</button></div></div>`);
}
const wall = () => { document.body.style.setProperty('--wall', `url(art/${!S.wall ? 'workshop' : S.wall.includes('-') ? S.wall : S.wall + '-memory'}.webp)`); };
$('#tale').addEventListener('click', (e) => { if (!e.target.closest('button')) { sfx.tap(); $('#tale').next?.(); } }); $('#tale').addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('button')) { e.preventDefault(); $('#tale').next?.(); } });
const SOUNDS = { all: '전체', music: '배경음악', voice: '목소리', sfx: '효과음' };
function sounds() {
  pop(`<div class="vols"><h2>설정</h2><h3>소리 크기</h3>${Object.entries(SOUNDS).map(([k, n]) => { const v = Math.round(S.vol[k] * 100); return `<label>${n}<input type="range" min="0" max="100" value="${v}" data-vol="${k}" ${S.mute ? 'disabled' : ''}><output>${v}</output></label>`; }).join('')}<div class="row"><button class="alt" data-hush>${S.mute ? '소리 켜기' : '모두 끄기'}</button><button class="alt" data-loud>처음 크기로</button></div>
    <h3>배경음악 고르기</h3><div class="songs">${[['mix', '번갈아 듣기'], ...LIST].map(([k, n]) => `<label><input type="radio" name="song" value="${k}" ${(LIST.some((x) => x[0] === S.vol.song) ? S.vol.song : 'mix') === k ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div><p class="now"></p><div class="row"><button class="big" data-close>닫기</button></div></div>`, 'mini'); nowOn();
}
/** says which song is on, in the settings while they are open */
function nowOn() { const el = $('.vols .now'); if (!el) return; const on = !S.mute && S.vol.all && S.vol.music && playing(), her = on && on.startsWith('date-') && CAST[on.slice(5)].name, n = on && LIST.find((x) => x[0] === on)?.[1]; el.innerHTML = `<span>${her ? `지금 나오는 곡: ${her}의 데이트 곡` : n ? `지금 나오는 곡: ${n}` : '지금은 음악이 꺼져 있어요.'}</span>${n && $('.songs input:checked')?.value === 'mix' ? '<button class="alt" data-skip>다음 곡</button>' : ''}`; }
onSong(nowOn);
const KEPT = { account: '이 계정에 저장되고 있어요. 다른 기기에서도 로그인하면 이어서 할 수 있어요.', waiting: '지금은 서버에 연결되지 않아요. 그동안은 이 브라우저에 저장하고, 다시 연결되면 계정으로 보내요.', full: '저장할 내용이 너무 커서 계정에 넣지 못했어요. 겹치는 부품을 분해해 주세요. 그동안은 이 브라우저에 저장돼요.' };
function account() { const k = keep.status(); pop(k.name ? `<div class="fail"><h2>${esc(k.name)}</h2><p>${KEPT[k.where] || KEPT.waiting}</p><div class="row"><button class="big" data-close>닫기</button><button class="alt" id="signout">로그아웃</button></div></div>` : `<div class="fail"><h2>계정에 저장하기</h2><p>로그인하면 PC와 휴대폰에서 같은 게임을 이어 할 수 있어요. STEMRUSH 계정을 그대로 쓰고, 지금까지 한 게임도 계정으로 옮겨져요.</p><div class="row"><button class="big" id="signin">로그인</button><button class="alt" data-close>나중에</button></div></div>`, 'mini'); }
const showWho = () => { const k = keep.status(), el = $('#acct'); el.textContent = k.name || '로그인'; el.classList.toggle('off', !!k.name && k.where !== 'account'); }; keep.onStatus(showWho); showWho();
function swapWafer() { const w = wafer(), left = w.dies.some((d, i) => byId[d].rar >= 3 && !w.open.includes(i)), cost = w.open.length && !left ? 0 : R.WAFER_COST; if (S.credit < cost) { toast('크레딧이 모자라요.'); sfx.no(); return; } const f = () => { S.credit -= cost; S.wafers[S.host] = R.newWafer(hostKinds(S.host), S.wish); shown = null; save(); sfx.swap(); drawWafer(); }; if (cost) ask(`SSR이 아직 숨어 있어요. ${num(cost)} 크레딧을 내고 바꿀까요?`, '바꾸기', f); else f(); }
function scrapLow() {   // spare N and R parts, keeping the best of each
  const u = used(), best = {}; for (const x of S.items) if (!best[x.id] || x.q > best[x.id].q) best[x.id] = x; const out = S.items.filter((x) => P(x).rar <= 1 && !u.has(x.u) && best[x.id] !== x && !P(x).module); if (!out.length) { toast('겹치는 N, R 부품이 없어요.'); return; }
  const n = out.reduce((a, x) => a + R.SCRAP[P(x).rar], 0); ask(`겹치는 N, R 부품 ${out.length}개를 분해할까요? 실리콘 ${num(n)}개를 받아요.`, '분해하기', () => { const s = new Set(out); S.items = S.items.filter((x) => !s.has(x)); S.si += n; save(); coin(); sfx.scrap(); go(page); });
}
document.addEventListener('change', (e) => { const k = e.target.dataset?.vol; if (k === 'voice') gasp(S.partner, 'heh'); else if (k === 'sfx' || k === 'all') sfx.snap(); else if (e.target.name === 'song') { S.vol.song = e.target.value; save(); volume(); nowOn(); } });
document.addEventListener('input', (e) => { const v = e.target.dataset?.vol; if (v) { S.vol[v] = e.target.value / 100; e.target.nextElementSibling.textContent = e.target.value; save(); volume(); nowOn(); return; } const k = e.target.dataset?.oc; if (k) { S.build[k] = +e.target.value; e.target.nextElementSibling.textContent = `+${e.target.value}%`; lastRun = null; save(); const w = R.power(S.build); $('#watt b').textContent = `${num(w.total)}W${w.limit ? ` / ${num(w.limit)}W` : ''}`; } });
$('#wish').addEventListener('change', (e) => { S.wish = e.target.value || null; save(); toast(S.wish ? `다음 웨이퍼부터 ${SOCKET_NAME(S.wish)} 부품이 세 배 자주 나와요.` : '지정한 소켓을 풀었어요.'); });
$('#wafer').addEventListener('contextmenu', (e) => { const i = e.target.closest('[data-die]')?.dataset.die; if (i === undefined) return; e.preventDefault(); const w = wafer(); w.mark = (w.mark || []).includes(+i) ? w.mark.filter((x) => x !== +i) : [...(w.mark || []), +i]; save(); drawWafer(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('.run')) closePop(); });

/* drag a part from the tray onto the bench (a click does the same) */
let drag = null, dragged = false;
$('#tray').addEventListener('pointerdown', (e) => { dragged = false; const c = e.target.closest('.card'); if (c) drag = { u: c.dataset.u, x: e.clientX, y: e.clientY, src: $('img', c).src }; });
addEventListener('pointermove', (e) => { if (!drag) return; if (!drag.el) { const dx = Math.abs(e.clientX - drag.x), dy = drag.y - e.clientY; if (e.pointerType !== 'mouse' && dx > 10 && dx > dy) { drag = null; return; } if (dy < 14 && (e.pointerType !== 'mouse' || dx < 14)) return; drag.el = document.createElement('img'); drag.el.className = 'ghost'; drag.el.src = drag.src; document.body.append(drag.el); dragged = true; } drag.el.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-60%)`; });
const letGo = (e) => { if (drag?.el) { drag.el.remove(); if (e.type === 'pointerup' && e.clientY < $('#shelf').getBoundingClientRect().top) mount(drag.u); setTimeout(() => { dragged = false; }, 0); } drag = null; }; addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo);

/* ================================================================ start */
function layout() { const w = innerWidth, h = innerHeight; if (!bench || page !== 'build') return; const wide = w >= 900, low = h - $('#shelf').offsetTop, s = $('.spec'), top = wide ? 66 : s.offsetTop + s.offsetHeight; $('#guide').style.bottom = low + 'px'; s.style.maxHeight = wide ? h - low - s.offsetTop - 12 + 'px' : ''; bench.size(w, h, wide ? -40 : 0, (low - top) / 2); }
addEventListener('resize', layout);
try { bench = new Bench($('#stage'), { onPick: (key) => { if (running || page !== 'build') return; const k = key?.startsWith('ram') ? key.replace(/b$/, '') : key, it = k && itemAt(k); if (!it) return; const p = P(it); mood(ownerOf(p), 'idle'); pop(`<div class="wow r${p.rar}">${pic(p.id)}<h2>${esc(p.name)}</h2><p>${esc(R.brief(p))}</p><div>${rTag(p.rar)}${qTag(it.q)}</div><div class="row"><button class="big" data-close>그대로 두기</button><button class="alt" data-off="${k}">빼기</button></div></div>`, 'mini'); } }); bench.landed = () => sfx.snap(); } catch (err) { console.error(err); toast('이 브라우저에서는 3D 화면을 띄울 수 없어요. 조립은 목록으로 할 수 있어요.'); }
if (S.items.length && !S.items.some((x) => ['ssd', 'hdd'].includes(P(x).kind))) { const { it } = give('hdd:caviar-blue-500gb', 66); S.build = R.put(S.build, it).b || S.build; save(); }   // a save from before there were drives
if (!S.items.length) { STARTER.forEach((id) => give(id, 66)); save(); }
{ const t = keep.note(); if (t) setTimeout(() => toast(t), 600); }
wall(); badge(); go('build'); drawBuild(true); bench?.home(S.build); mood(S.partner, S.intro ? 'idle' : 'join');
if (!S.intro) { S.intro = 1; save(); pop(`<div class="meet" style="--c:${CAST.matera.color}">${live('matera', '', 'fit="cover"')}<div><p>처음 오셨군요</p><h2>Haremware</h2><p>웨이퍼에서 부품을 뽑아 작업대에서 직접 조립하고, 벤치를 돌려 티어를 올리는 게임이에요. 부품마다 맡은 사람이 있고, 가까워지면 메시지가 와요.</p><p>첫 PC에 쓸 부품을 한 벌 챙겨 뒀어요. 아래 칸에서 <b>메인보드</b>부터 눌러 보세요.</p><button class="big" data-close>조립 시작</button></div></div>`, 'mini'); } else if (farmDue() > 20) farm(false);
if (/[?&]test\b/.test(location.search)) Object.assign(window, { S, R, bench, byId, PARTS, go, mount, unmount, power, give, drawBuild, openDie, wafer, store, used, paste, tale, addLove, pat, answer, drawLounge });
