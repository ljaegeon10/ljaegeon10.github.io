// 잔물결 낚시터: the rules, the shop, the collection, the events and the screens. Drawing is in world.js.
import { FISH, RARITY, HOMES, TIMES, drawSprite } from './fish.js';
import * as W from './world.js';
import { makeAudio } from './audio.js';
import { Account } from '../account.js';

const SAVE = 'ripple.v1';
const DAY_SEC = 480; // one day on the island: eight minutes
const RODS = [
  { name: '대나무 낚싯대', price: 0, zone: 0.27, bite: 1, luck: 0, desc: '처음 받은 낚싯대예요.' },
  { name: '유리섬유 낚싯대', price: 600, zone: 0.31, bite: 0.9, luck: 0.15, desc: '감기 쉽고 입질이 조금 빨라요.' },
  { name: '카본 낚싯대', price: 3000, zone: 0.36, bite: 0.8, luck: 0.3, desc: '가볍고 튼튼해요. 귀한 물고기가 더 와요.' },
  { name: '별빛 낚싯대', price: 12000, zone: 0.42, bite: 0.7, luck: 0.5, desc: '밤하늘을 닮은 낚싯대예요.' },
];
const BAITS = [
  { id: 'worm', name: '지렁이', price: 0, bite: 1, luck: 0, desc: '얼마든지 있어요.' },
  { id: 'shrimp', name: '새우 미끼', price: 75, bite: 0.9, luck: 0.25, desc: '5개 묶음. 귀한 물고기가 조금 더 와요.' },
  { id: 'lure', name: '반짝이 루어', price: 400, bite: 0.75, luck: 0.6, desc: '5개 묶음. 입질이 빠르고 귀한 물고기가 잘 와요.' },
];
const BASKETS = [10, 20, 35, 60], BASKET_PRICE = [0, 500, 2500, 9000], LANTERN_PRICE = 1500;
const MILESTONES = [[10, 200], [30, 800], [60, 2500], [90, 6000], [120, 15000]];
export const EVENTS = [
  { id: 'gold', name: '황금 물결', desc: '잡히는 물고기가 가끔 황금빛이 돼요. 황금 물고기는 세 배 값이에요.' },
  { id: 'meteor', name: '유성우', desc: '별똥별이 떨어지는 동안 귀한 물고기가 잘 와요.', luck: 0.6 },
  { id: 'rainbow', name: '무지개', desc: '무지개가 떠 있는 동안 귀한 물고기가 자주 와요.', luck: 0.4 },
  { id: 'merchant', name: '떠돌이 상인', desc: '배를 탄 상인이 왔어요. 물고기를 1.5배 값에 사 가요.', sell: 1.5 },
  { id: 'birds', name: '철새 떼', desc: '철새가 물고기를 몰아 줘서 입질이 두 배 빨라요.', bite: 0.5 },
  { id: 'fog', name: '물안개', desc: '안개 속에서만 보이는 물고기가 있대요.', luck: 0.2 },
  { id: 'firefly', name: '반딧불이', desc: '반딧불이가 가끔 한 마리를 더 데려와요.' },
  { id: 'whale', name: '고래가 지나가요', desc: '바다에서 큰 물고기가 잘 잡혀요.', luck: 0.8, spot: 'sea' },
  { id: 'petals', name: '꽃잎 바람', desc: '물고기를 낚을 때마다 행운의 동전이 따라와요.' },
  { id: 'sunshower', name: '여우비', desc: '해가 난 채로 비가 와요. 입질이 빠르고 귀한 물고기가 와요.', luck: 0.3, bite: 0.65 },
];
const rand = (a, b) => a + Math.random() * (b - a);
const $ = (s) => document.querySelector(s);
const won = (n) => n.toLocaleString('ko-KR') + '원';

// ------------------------------------------------------------------ the save
const fresh = () => ({ coins: 0, rod: 0, rods: [0], basketLv: 0, lantern: false, bait: { shrimp: 0, lure: 0 }, baitSel: 'worm',
  basket: [], dex: {}, vol: { m: 0.7, a: 0.7 }, spot: 'pond', clock: 0.16, got: [], caught: 0, earned: 0 });
function load() { try { return { ...fresh(), ...JSON.parse(localStorage.getItem(SAVE)) }; } catch (_) { return fresh(); } }
const S = load();
function save() { try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (_) { /* private mode */ } }
setInterval(save, 5000);
addEventListener('pagehide', save);

const audio = makeAudio();
audio.setVolume(S.vol.m, S.vol.a);

// ------------------------------------------------------------------ time of day
function phase(t = S.clock) { return t < 0.1 ? 'dawn' : t < 0.62 ? 'day' : t < 0.72 ? 'dusk' : 'night'; }
const PHASE_NAME = { dawn: '새벽', day: '낮', dusk: '저녁', night: '밤' };
function timeOk(time, ph) { return time === 'a' || (time === 'd' ? ph !== 'night' : ph !== 'day'); }
function clockText() {
  const h = Math.floor((S.clock * 24 + 5) % 24);
  return `${h < 12 ? '오전' : '오후'} ${((h + 11) % 12) + 1}시`;
}

// ------------------------------------------------------------------ events: one at a time, at random times
const EV = { cur: null, start: 0, end: 0, next: performance.now() / 1000 + rand(60, 140), last: null };
const activeEvent = () => EV.cur;
const evHere = () => (EV.cur && (!EV.cur.spot || EV.cur.spot === S.spot) ? EV.cur : null);
function startEvent(id) {
  if (EV.cur) endEvent(true);
  const now = performance.now() / 1000;
  const e = id ? EVENTS.find((x) => x.id === id) : (() => { const pool = EVENTS.filter((x) => x.id !== EV.last); return pool[Math.floor(Math.random() * pool.length)]; })();
  EV.cur = e; EV.start = now; EV.end = now + rand(75, 120);
  W.setFx(e.id, true);
  if (e.id === 'sunshower') audio.setRain(true);
  audio.sfx('event');
  $('#ev-name').textContent = e.name; $('#ev-desc').textContent = e.desc;
  $('#event').hidden = false;
  $('#banner-name').textContent = e.name; $('#banner-desc').textContent = e.desc;
  const b = $('#banner'); b.hidden = false; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
  clearTimeout(startEvent.t); startEvent.t = setTimeout(() => { b.hidden = true; }, 4200);
}
function endEvent(quiet) {
  const e = EV.cur; if (!e) return;
  W.setFx(e.id, false);
  if (e.id === 'sunshower') audio.setRain(false);
  EV.cur = null; EV.last = e.id; EV.next = performance.now() / 1000 + rand(120, 300);
  $('#event').hidden = true;
  if (!quiet) toast(`${e.name}이(가) 지나갔어요.`);
}
function eventTick() {
  const now = performance.now() / 1000;
  if (!EV.cur && now >= EV.next && started) startEvent();
  if (EV.cur) {
    if (now >= EV.end) endEvent();
    else $('#ev-bar').style.transform = `scaleX(${(EV.end - now) / (EV.end - EV.start)})`;
  }
}

// ------------------------------------------------------------------ fishing
const F = { state: 'idle', timer: 0, nib: 0, next: 0, fish: null, gold: false, cm: 0, price: 0, window: 0, bait: BAITS[0], reel: null, hold: false };
const rod = () => RODS[S.rod];
const cap = () => BASKETS[S.basketLv];
const baitNow = () => BAITS.find((b) => b.id === S.baitSel) || BAITS[0];

async function castLine() {
  if (F.state !== 'idle') return;
  if (S.basket.length >= cap()) { toast('바구니가 가득 찼어요. 가게에서 팔고 올까요?'); openShop('sell'); return; }
  const b = baitNow();
  if (b.id !== 'worm') {
    S.bait[b.id]--;
    if (S.bait[b.id] <= 0) { S.bait[b.id] = 0; S.baitSel = 'worm'; toast(`${b.name}를 다 썼어요. 다음부터는 지렁이를 써요.`); }
  }
  F.bait = b; F.state = 'casting'; ui();
  audio.sfx('cast');
  await W.cast(W.pickTarget(S.spot));
  audio.sfx('plop');
  const ev = evHere();
  F.timer = rand(4, 11) * rod().bite * b.bite * (ev && ev.bite ? ev.bite : 1) * (S.lantern && phase() === 'night' ? 0.8 : 1);
  F.nib = Math.floor(Math.random() * 3); F.next = F.timer * rand(0.35, 0.75);
  F.state = 'waiting'; ui(); save();
}
async function pullBack() {
  if (F.state !== 'waiting') return;
  F.state = 'busy'; ui();
  await W.reelBack();
  F.state = 'idle'; ui();
}
function rollFish() {
  const ev = evHere(), ph = phase();
  let f = null;
  if (ev && Math.random() < 0.1) f = FISH.find((x) => x.event === ev.id);
  if (!f) {
    const luck = rod().luck + F.bait.luck + (ev && ev.luck ? ev.luck : 0);
    const c = FISH.filter((x) => x.home === S.spot && timeOk(x.time, ph));
    const w = c.map((x) => RARITY[x.rarity].w * Math.pow(1 + luck, x.rarity - 1));
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    f = c[c.length - 1];
    for (let i = 0; i < c.length; i++) { r -= w[i]; if (r <= 0) { f = c[i]; break; } }
  }
  const gold = !f.event && ev && ev.id === 'gold' && Math.random() < 0.25;
  const u = Math.pow(Math.random(), 1.6);
  F.fish = f; F.gold = gold; F.cm = Math.round((f.min + (f.max - f.min) * u) * 10) / 10;
  F.price = Math.round(f.base * (0.75 + 0.5 * u) * (gold ? 3 : 1));
}
function bite() {
  rollFish();
  F.state = 'bite'; F.window = 1.4 + S.rod * 0.2;
  W.setBite(true); audio.sfx('bite');
  if (navigator.vibrate) navigator.vibrate(60);
  ui();
}
async function miss() {
  F.state = 'busy'; ui();
  W.setBite(false);
  toast('물고기가 미끼만 먹고 갔어요. 다시 던져 봐요.');
  await W.reelBack();
  F.state = 'idle'; ui();
}
function hook() {
  if (F.state !== 'bite') return;
  const r = F.fish.rarity;
  F.state = 'reeling';
  F.reel = { fish: 0.5, target: 0.5, re: 0, zone: 0.35, vel: 0, size: rod().zone, prog: 0.3, speed: 0.22 + 0.1 * r, gain: 0.34 / (1 + 0.12 * r), tick: 0 };
  W.setTension(1);
  $('#reel').hidden = false;
  ui();
}
function reelStep(dt) {
  const R = F.reel, r = F.fish.rarity;
  R.re -= dt;
  if (R.re <= 0) { R.target = rand(0.04, 0.96); R.re = rand(0.5, 1.6) / (1 + 0.15 * r); }
  R.fish += Math.max(-R.speed * dt, Math.min(R.speed * dt, R.target - R.fish));
  R.vel = Math.max(-0.9, Math.min(0.9, R.vel + (F.hold ? 1.7 : -1.4) * dt));
  R.zone += R.vel * dt;
  if (R.zone < 0) { R.zone = 0; R.vel *= -0.3; }
  if (R.zone > 1 - R.size) { R.zone = 1 - R.size; R.vel *= -0.3; }
  const inside = R.fish >= R.zone && R.fish <= R.zone + R.size;
  R.prog = Math.min(1, Math.max(0, R.prog + (inside ? R.gain : -0.2) * dt));
  W.setTension(inside ? 0.5 : 1);
  if (F.hold && (R.tick -= dt) <= 0) { R.tick = 0.12; audio.sfx('reel'); }
  $('#reel-zone').style.bottom = R.zone * 100 + '%'; $('#reel-zone').style.height = R.size * 100 + '%';
  $('#reel-zone').classList.toggle('on', inside);
  $('#reel-fish').style.bottom = `calc(${R.fish * 100}% - 13px)`;
  $('#reel-prog').style.transform = `scaleY(${R.prog})`;
  if (R.prog >= 1) landed();
  else if (R.prog <= 0) escaped();
}
async function landed() {
  F.state = 'caught'; $('#reel').hidden = true; W.setTension(0); ui();
  audio.sfx('catch', F.fish.rarity);
  await W.jumpFish(F.fish, F.gold);
  showCatch();
}
async function escaped() {
  F.state = 'busy'; $('#reel').hidden = true; W.setTension(0); ui();
  audio.sfx('escape');
  toast(['물고기가 도망갔어요. 괜찮아요, 또 올 거예요.', '아깝다! 다음엔 꼭 만나요.', '줄이 느슨해졌어요. 천천히 다시 해 봐요.'][Math.floor(Math.random() * 3)]);
  await W.reelBack();
  F.state = 'idle'; ui();
}

// ------------------------------------------------------------------ what you caught
function showCatch() {
  const f = F.fish, d = S.dex[f.id] || { n: 0, best: 0, gold: false };
  const isNew = !d.n, best = d.n > 0 && F.cm > d.best;
  d.n++; d.best = Math.max(d.best, F.cm); if (F.gold) d.gold = true;
  S.dex[f.id] = d; S.caught++;
  drawSprite($('#c-art'), f, { gold: F.gold });
  $('#c-rarity').textContent = RARITY[f.rarity].name; $('#c-rarity').style.background = RARITY[f.rarity].color;
  $('#c-name').textContent = (F.gold ? '황금빛 ' : '') + f.name;
  $('#c-size').textContent = F.cm + 'cm';
  $('#c-price').textContent = won(F.price);
  $('#c-new').hidden = !isNew && !best; $('#c-new').textContent = isNew ? '새로 발견!' : '최고 기록!';
  $('#c-note').textContent = f.note;
  const whale = f.shape === 'whale';
  $('#c-keep').hidden = whale;
  $('#c-release').textContent = whale ? '인사하고 보내 주기' : '놓아주기';
  $('#catch').hidden = false; $('#c-keep').focus();
  const ev = evHere();
  if (ev && ev.id === 'petals') { const c = Math.round(rand(10, 40)); S.coins += c; toast(`꽃잎이 행운의 동전을 데려왔어요. +${won(c)}`); }
  milestone();
  hud(); save(); report('catch');
}
async function keep(yes) {
  if (F.state !== 'caught') return;
  $('#catch').hidden = true;
  const f = F.fish;
  if (yes) S.basket.push({ id: f.id, cm: F.cm, gold: F.gold, price: F.price });
  else if (f.shape === 'whale') { S.coins += 300; toast('아기 고래가 고맙다며 물보라를 뿜었어요. +300원'); }
  else toast('물고기를 놓아줬어요. 잘 가!');
  audio.sfx('tap');
  await W.putAway(!yes);
  const ev = evHere();
  if (yes && ev && ev.id === 'firefly' && Math.random() < 0.25 && S.basket.length < cap()) {
    const c = FISH.filter((x) => x.home === S.spot && x.rarity <= 2);
    const g = c[Math.floor(Math.random() * c.length)], cm = Math.round((g.min + (g.max - g.min) * Math.random()) * 10) / 10;
    S.basket.push({ id: g.id, cm, gold: false, price: g.base });
    const d = S.dex[g.id] || { n: 0, best: 0, gold: false }; d.n++; d.best = Math.max(d.best, cm); S.dex[g.id] = d;
    toast(`반딧불이가 ${g.name}도 데려왔어요.`);
  }
  F.state = 'idle'; ui(); hud(); save();
}
function milestone() {
  const n = Object.keys(S.dex).length;
  for (const [need, prize] of MILESTONES) if (n >= need && !S.got.includes(need)) {
    S.got.push(need); S.coins += prize;
    toast(`도감 ${need}종을 채웠어요! 축하 선물 +${won(prize)}`);
  }
}

// ------------------------------------------------------------------ the shop
let shopTab = 'sell';
const sellMult = () => (EV.cur && EV.cur.sell ? EV.cur.sell : 1);
function openShop(tab) { if (tab) shopTab = tab; renderShop(); $('#shop').hidden = false; }
function renderShop() {
  document.querySelectorAll('#shop .tab').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === shopTab));
  const body = $('#shop-body'), m = sellMult();
  $('#shop-note').textContent = m > 1 ? '떠돌이 상인이 와 있어서 1.5배 값에 팔려요.' : '';
  if (shopTab === 'sell') {
    if (!S.basket.length) { body.innerHTML = '<p class="empty">바구니가 비어 있어요. 물고기를 낚아 오세요.</p>'; $('#sell-all').hidden = true; return; }
    const total = S.basket.reduce((a, x) => a + Math.round(x.price * m), 0);
    body.innerHTML = S.basket.map((x, i) => {
      const f = FISH[x.id];
      return `<div class="row"><canvas width="60" height="32" data-fish="${x.id}" data-gold="${x.gold ? 1 : 0}"></canvas>
        <div class="grow"><b>${x.gold ? '황금빛 ' : ''}${f.name}</b><small>${x.cm}cm, ${RARITY[f.rarity].name}</small></div>
        <button class="btn small" data-sell="${i}">${won(Math.round(x.price * m))}에 팔기</button></div>`;
    }).join('');
    $('#sell-all').hidden = false; $('#sell-all').textContent = `모두 팔기 (${won(total)})`;
  } else {
    $('#sell-all').hidden = true;
    const rods = RODS.map((r, i) => {
      const own = S.rods.includes(i), using = S.rod === i;
      const act = using ? '<span class="tag">쓰는 중</span>' : own ? `<button class="btn small" data-rod="${i}">바꾸기</button>`
        : `<button class="btn small go" data-rod="${i}" ${S.coins < r.price ? 'disabled' : ''}>${won(r.price)}</button>`;
      return `<div class="row"><div class="grow"><b>${r.name}</b><small>${r.desc}</small></div>${act}</div>`;
    }).join('');
    const baits = BAITS.slice(1).map((b) => `<div class="row"><div class="grow"><b>${b.name} <span class="count">${S.bait[b.id]}개 있음</span></b><small>${b.desc}</small></div>
      <button class="btn small go" data-bait="${b.id}" ${S.coins < b.price ? 'disabled' : ''}>${won(b.price)}</button></div>`).join('');
    const nb = S.basketLv + 1;
    const basket = nb < BASKETS.length
      ? `<div class="row"><div class="grow"><b>더 큰 바구니</b><small>${BASKETS[S.basketLv]}마리에서 ${BASKETS[nb]}마리까지 담을 수 있어요.</small></div><button class="btn small go" data-basket ${S.coins < BASKET_PRICE[nb] ? 'disabled' : ''}>${won(BASKET_PRICE[nb])}</button></div>`
      : '<div class="row"><div class="grow"><b>가장 큰 바구니</b><small>더 키울 수 없어요.</small></div></div>';
    const lantern = `<div class="row"><div class="grow"><b>작은 등불</b><small>밤에 입질이 빨라져요.</small></div>${S.lantern ? '<span class="tag">갖고 있음</span>' : `<button class="btn small go" data-lantern ${S.coins < LANTERN_PRICE ? 'disabled' : ''}>${won(LANTERN_PRICE)}</button>`}</div>`;
    body.innerHTML = `<h3>낚싯대</h3>${rods}<h3>미끼</h3>${baits}<h3>도구</h3>${basket}${lantern}`;
  }
  body.querySelectorAll('canvas[data-fish]').forEach((c) => drawSprite(c, FISH[+c.dataset.fish], { gold: c.dataset.gold === '1' }));
}
function sell(i) {
  const x = S.basket[i]; if (!x) return;
  const p = Math.round(x.price * sellMult());
  S.basket.splice(i, 1); S.coins += p; S.earned += p;
  audio.sfx('coin'); hud(); save(); renderShop(); report('sell');
}
$('#shop-body').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.sell !== undefined) return sell(+b.dataset.sell);
  if (b.dataset.rod !== undefined) {
    const i = +b.dataset.rod;
    if (!S.rods.includes(i)) { S.coins -= RODS[i].price; S.rods.push(i); toast(`${RODS[i].name}를 샀어요.`); audio.sfx('coin'); }
    S.rod = i;
  } else if (b.dataset.bait) { const bt = BAITS.find((x) => x.id === b.dataset.bait); S.coins -= bt.price; S.bait[bt.id] += 5; S.baitSel = bt.id; toast(`${bt.name} 5개를 샀어요. 바로 끼워 둘게요.`); audio.sfx('coin'); }
  else if (b.dataset.basket !== undefined) { S.basketLv++; S.coins -= BASKET_PRICE[S.basketLv]; toast(`이제 ${cap()}마리까지 담을 수 있어요.`); audio.sfx('coin'); }
  else if (b.dataset.lantern !== undefined) { S.coins -= LANTERN_PRICE; S.lantern = true; toast('등불을 허리에 달았어요. 밤에 입질이 빨라져요.'); audio.sfx('coin'); }
  hud(); ui(); save(); renderShop(); report();
});
$('#sell-all').addEventListener('click', () => {
  const m = sellMult(), total = S.basket.reduce((a, x) => a + Math.round(x.price * m), 0), n = S.basket.length;
  S.basket = []; S.coins += total; S.earned += total;
  audio.sfx('coin'); toast(`${n}마리를 ${won(total)}에 팔았어요.`);
  hud(); save(); renderShop(); report('sell');
});
document.querySelectorAll('#shop .tab').forEach((b) => b.addEventListener('click', () => { shopTab = b.dataset.tab; renderShop(); }));

// ------------------------------------------------------------------ the collection
let dexHome = 'all', dexSel = null;
function openDex() { renderDex(); $('#dex').hidden = false; }
function renderDex() {
  const list = FISH.filter((f) => dexHome === 'all' || f.home === dexHome);
  document.querySelectorAll('#dex .tab').forEach((b) => b.setAttribute('aria-selected', b.dataset.home === dexHome));
  $('#dex-count').textContent = `${Object.keys(S.dex).length} / ${FISH.length}종`;
  $('#dex-grid').innerHTML = list.map((f) => {
    const got = !!S.dex[f.id];
    return `<button class="cell${got ? '' : ' unknown'}${dexSel === f.id ? ' sel' : ''}" data-id="${f.id}" aria-label="${got ? f.name : '아직 못 만난 물고기'}">
      <canvas width="60" height="32" data-fish="${f.id}"></canvas><span>${got ? f.name : '???'}</span><i style="background:${RARITY[f.rarity].color}"></i></button>`;
  }).join('');
  $('#dex-grid').querySelectorAll('canvas').forEach((c) => { const f = FISH[+c.dataset.fish]; drawSprite(c, f, { silhouette: !S.dex[f.id] }); });
  renderDexDetail();
}
function renderDexDetail() {
  const box = $('#dex-detail');
  if (dexSel === null) { box.innerHTML = '<p class="empty">물고기를 눌러 보세요.</p>'; return; }
  const f = FISH[dexSel], d = S.dex[f.id];
  const ev = f.event && EVENTS.find((e) => e.id === f.event);
  const where = ev ? `‘${ev.name}’ 때만 나타나요.` : f.time === 'a' ? `${HOMES[f.home]}에서 언제나 볼 수 있어요.` : `${HOMES[f.home]}에서 ${TIMES[f.time]}에 볼 수 있어요.`;
  box.innerHTML = `<canvas width="210" height="112" id="dex-art"></canvas>
    <div><span class="pill" style="background:${RARITY[f.rarity].color}">${RARITY[f.rarity].name}</span>
    <h3>${d ? f.name : '아직 못 만난 물고기'}</h3><p>${where}</p>
    ${d ? `<p>${f.note}</p><p class="facts">${d.n}마리 낚음, 가장 큰 것 ${d.best}cm${d.gold ? ', 황금빛도 만났어요' : ''}</p>` : `<p class="facts">${f.min}~${f.max}cm쯤 된대요.</p>`}</div>`;
  drawSprite($('#dex-art'), f, { silhouette: !d });
}
$('#dex-grid').addEventListener('click', (e) => { const c = e.target.closest('.cell'); if (!c) return; dexSel = +c.dataset.id; renderDex(); });
document.querySelectorAll('#dex .tab').forEach((b) => b.addEventListener('click', () => { dexHome = b.dataset.home; renderDex(); }));

// ------------------------------------------------------------------ screens
function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => t.classList.add('out'), 3200); setTimeout(() => t.remove(), 3700);
  while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
}
function hud() {
  $('#coins').textContent = won(S.coins);
  $('#basket').textContent = `바구니 ${S.basket.length}/${cap()}`;
}
const ACTION = { idle: '던지기', casting: '던지는 중', waiting: '거두기', bite: '챔질!', reeling: '꾹 눌러 감기', caught: '낚았다!', busy: '잠깐만요', walking: '걷는 중' };
const HINT = {
  idle: '어디에 던질까요? 낚시터를 골라도 돼요.', casting: '휙!', waiting: '찌를 지켜보세요. 쑥 들어가면 챔질!', bite: '지금이에요! 눌러서 챔질하세요.',
  reeling: '누르고 있으면 초록 칸이 올라가요. 물고기를 칸 안에 두세요.', caught: '', busy: '', walking: '',
};
function ui() {
  const a = $('#action'), st = F.state;
  a.textContent = ACTION[st]; a.dataset.state = st;
  a.disabled = !['idle', 'waiting', 'bite', 'reeling'].includes(st);
  $('#hint').textContent = HINT[st];
  const b = baitNow();
  $('#bait').textContent = b.id === 'worm' ? '미끼: 지렁이' : `미끼: ${b.name} ${S.bait[b.id]}`;
  document.querySelectorAll('#spots button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.spot === S.spot));
  $('#bubble').hidden = st !== 'bite';
}
function actionPress() {
  audio.start();
  if (F.state === 'idle') castLine();
  else if (F.state === 'waiting') pullBack();
  else if (F.state === 'bite') hook();
}
$('#action').addEventListener('click', actionPress);
$('#bait').addEventListener('click', () => {
  const own = BAITS.filter((b) => b.id === 'worm' || S.bait[b.id] > 0), i = own.findIndex((b) => b.id === S.baitSel);
  S.baitSel = own[(i + 1) % own.length].id;
  if (own.length === 1) toast('다른 미끼는 가게에서 살 수 있어요.');
  audio.sfx('tap'); ui(); save();
});
async function goSpot(spot) {
  if (spot === S.spot) return;
  if (F.state !== 'idle') { toast('낚싯줄을 먼저 거둬 주세요.'); return; }
  S.spot = spot; W.setSpot(spot); F.state = 'walking'; ui();
  await W.walkTo(spot);
  F.state = 'idle'; ui(); save();
}
document.querySelectorAll('#spots button').forEach((b) => b.addEventListener('click', () => goSpot(b.dataset.spot)));
$('#btn-shop').addEventListener('click', () => openShop());
$('#btn-dex').addEventListener('click', openDex);
$('#btn-sound').addEventListener('click', () => { $('#vol-m').value = S.vol.m * 100; $('#vol-a').value = S.vol.a * 100; $('#sound').hidden = false; });
for (const id of ['vol-m', 'vol-a']) $('#' + id).addEventListener('input', () => {
  S.vol = { m: $('#vol-m').value / 100, a: $('#vol-a').value / 100 }; audio.setVolume(S.vol.m, S.vol.a); save();
});
document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => { b.closest('.modal').hidden = true; }));
document.querySelectorAll('.modal').forEach((m) => m.addEventListener('click', (e) => { if (e.target === m && m.id !== 'catch') m.hidden = true; }));
$('#c-keep').addEventListener('click', () => keep(true));
$('#c-release').addEventListener('click', () => keep(false));

// holding to reel: anywhere on the screen, or the space bar
const modalOpen = () => [...document.querySelectorAll('.modal')].some((m) => !m.hidden);
addEventListener('pointerdown', (e) => {
  if (F.state === 'reeling' && (!e.target.closest('button') || e.target.closest('#action'))) { F.hold = true; e.preventDefault(); }
  else if (F.state === 'bite' && e.target.id === 'view') hook();
});
addEventListener('pointerup', () => { F.hold = false; });
addEventListener('pointercancel', () => { F.hold = false; });
addEventListener('keydown', (e) => {
  if (!started || (e.target.closest && e.target.closest('input, .acct-back'))) return;
  if (e.key === 'Escape') { document.querySelectorAll('.modal').forEach((m) => { if (m.id !== 'catch') m.hidden = true; }); return; }
  if (e.code === 'Space') {
    e.preventDefault();
    if (F.state === 'reeling') F.hold = true;
    else if (F.state === 'caught') keep(true);
    else if (!e.repeat && !modalOpen()) actionPress();
    return;
  }
  if (modalOpen() || e.repeat) return;
  if (e.key === '1') goSpot('pond'); else if (e.key === '2') goSpot('river'); else if (e.key === '3') goSpot('sea');
  else if (e.key === 's' || e.key === 'S') openShop(); else if (e.key === 'd' || e.key === 'D') openDex();
});
addEventListener('keyup', (e) => { if (e.code === 'Space') { F.hold = false; if (started && !(e.target.closest && e.target.closest('input, .acct-back'))) e.preventDefault(); } });

// ------------------------------------------------------------------ every frame
let started = false, nightWas = null;
function tick(dt) {
  if (!started) return;
  S.clock = (S.clock + dt / DAY_SEC) % 1;
  const night = W.setTime(S.clock);
  if ((night > 0.5) !== nightWas) { nightWas = night > 0.5; audio.setNight(nightWas); }
  $('#phase').textContent = PHASE_NAME[phase()]; $('#clock').textContent = clockText();
  eventTick();
  if (F.state === 'waiting') {
    F.timer -= dt;
    if (F.nib > 0 && F.timer < F.next) { F.nib--; F.next = F.timer * rand(0.3, 0.7); W.nibble(); audio.sfx('nibble'); }
    if (F.timer <= 0) bite();
  } else if (F.state === 'bite') {
    F.window -= dt;
    const p = W.bobberScreen(), b = $('#bubble'); b.style.left = p.x + 'px'; b.style.top = p.y + 'px';
    if (F.window <= 0) miss();
  } else if (F.state === 'reeling') reelStep(dt);
}

// ------------------------------------------------------------------ the account (the STEMRUSH account, for every game on the site)
// progress goes with the account, so it carries to other devices; the rankings get the 도감 count, the money earned and the biggest fish
const progress = () => { const { vol, ...rest } = S; return rest; };
function biggest() {
  let b = null;
  for (const [id, d] of Object.entries(S.dex)) if (FISH[id] && (!b || d.best > b.cm)) b = { cm: d.best, fish: FISH[id].name };
  return b;
}
let cloudDirty = false;
function report(what) {
  if (!Account.signedIn) return;
  cloudDirty = true;
  if (what === 'catch' || what === 'all') {
    Account.submit('fishing', 'species', Object.keys(S.dex).length);
    const b = biggest(); if (b) Account.submit('fishing', 'biggest', Math.min(1000, b.cm), { fish: b.fish });
  }
  if ((what === 'sell' || what === 'all') && S.earned) Account.submit('fishing', 'earned', Math.min(1e8, Math.round(S.earned)));
}
function pushCloud() { if (cloudDirty && Account.signedIn) { cloudDirty = false; Account.save('fishing', progress()); } }
setInterval(pushCloud, 30000);
addEventListener('visibilitychange', () => { if (document.hidden) pushCloud(); });
// whichever has fished more wins: the account's progress or this browser's
async function syncAccount() {
  if (!Account.signedIn) return;
  const cloud = await Account.load('fishing');
  if (cloud && typeof cloud === 'object' && (cloud.caught || 0) > S.caught) {
    Object.assign(S, fresh(), cloud, { vol: S.vol, spot: S.spot });
    S.basket = (S.basket || []).filter((x) => FISH[x.id]).slice(0, cap());
    hud(); ui(); save();
    toast(`${Account.name} 계정에 있던 낚시 기록을 불러왔어요.`);
  } else if (S.caught) { cloudDirty = true; pushCloud(); }
  if (S.caught) report('all');
}
function renderAccount() {
  document.querySelectorAll('.acct').forEach((el) => {
    if (Account.signedIn) el.innerHTML = `<span><b>${esc(Account.name)}</b> 계정에 기록을 저장하고 있어요.</span>`;
    else el.innerHTML = '<span>로그인하면 도감과 기록이 순위에 올라가고, 다른 기기에서도 이어서 할 수 있어요.</span><button class="acct-in">로그인</button>';
    el.querySelector('.acct-in')?.addEventListener('click', () => Account.open());
  });
}
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
Account.onChange(() => { renderAccount(); syncAccount(); });
renderAccount();
Account.check().then(() => { renderAccount(); syncAccount(); });

W.init($('#view'), tick);
W.setSpot(S.spot); W.standOn(S.spot); W.setTime(S.clock);
hud(); ui();
$('#start').addEventListener('click', () => {
  audio.start(); audio.setVolume(S.vol.m, S.vol.a);
  started = true; $('#title').hidden = true; document.body.classList.add('playing');
  if (!S.caught) setTimeout(() => toast('‘던지기’를 누르면 낚시가 시작돼요. 찌가 쑥 들어가면 챔질!'), 600);
});
$('#start').focus();

window.GAME = { S, F, EV, EVENTS, startEvent, endEvent, audio, W, save, setClock: (t) => { S.clock = t; }, hud, ui };
