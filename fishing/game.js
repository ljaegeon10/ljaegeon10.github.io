// Ripplecast: the rules, the shop, the collection, the events and the screens. Drawing is in world.js.
import { FISH, RARITY, HOMES, TIMES, drawSprite } from './fish.js';
import * as W from './world.js';
import { makeAudio } from './audio.js';
import { Account } from '../account.js';
import { makeRecords } from '../records.js';

const SAVE = 'ripple.v1'; // this browser's settings (the volume); the records are in records.js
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
// the records (money, rods, the 도감...) go to the account's file on the server; whichever has fished more
// wins when an account's and this browser's meet
const REC = makeRecords('fishing', {
  empty: () => { const { vol, ...r } = fresh(); return r; },
  legacyKey: SAVE,
  merge: (cloud, here) => (here && (here.caught || 0) > ((cloud && cloud.caught) || 0) ? here : cloud || here),
  onLoad: (r) => {
    const keepVol = S.vol, keepSpot = S.spot;
    for (const k of Object.keys(S)) delete S[k];
    Object.assign(S, fresh(), r, { vol: keepVol });
    S.basket = (S.basket || []).filter((x) => FISH[x.id]).slice(0, cap());
    if (S.spot !== keepSpot && F.state === 'idle') { W.setSpot(S.spot); W.standOn(S.spot); }
    hud(); ui();
    if (Account.signedIn && S.caught) toast(`${Account.name} 계정의 낚시 기록을 불러왔어요.`);
  },
});
function settings() { try { return JSON.parse(localStorage.getItem(SAVE)) || {}; } catch (_) { return {}; } }
const S = { ...fresh(), ...REC.data, vol: { ...fresh().vol, ...(settings().vol || {}) } };
try { localStorage.setItem(SAVE, JSON.stringify({ vol: S.vol })); } catch (_) { /* private mode */ }
function save() {
  const { vol, ...r } = S;
  REC.save(JSON.parse(JSON.stringify(r)));
  try { localStorage.setItem(SAVE, JSON.stringify({ vol })); } catch (_) { /* private mode */ }
}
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
const F = { far: 0.5, state: 'idle', timer: 0, nib: 0, next: 0, fish: null, gold: false, cm: 0, price: 0, window: 0, bait: BAITS[0], reel: null };
const rod = () => RODS[S.rod];
const cap = () => BASKETS[S.basketLv];
const baitNow = () => BAITS.find((b) => b.id === S.baitSel) || BAITS[0];

async function castLine(power = 0.5, target = null) {
  if (F.state !== 'idle') return;
  if (S.basket.length >= cap()) { toast('바구니가 가득 찼어요. 가게에서 팔고 올까요?'); openShop('sell'); return; }
  const b = baitNow();
  if (b.id !== 'worm') {
    S.bait[b.id]--;
    if (S.bait[b.id] <= 0) { S.bait[b.id] = 0; S.baitSel = 'worm'; toast(`${b.name}를 다 썼어요. 다음부터는 지렁이를 써요.`); }
  }
  F.bait = b; F.far = power; F.state = 'casting'; ui();
  audio.sfx('cast');
  await W.cast(target || W.pickTarget(S.spot, power));
  audio.sfx('plop');
  const ev = evHere();
  F.timer = rand(4, 11) * rod().bite * b.bite * (ev && ev.bite ? ev.bite : 1) * (S.lantern && phase() === 'night' ? 0.8 : 1);
  F.nib = Math.floor(Math.random() * 3); F.next = F.timer * rand(0.35, 0.75);
  F.state = 'waiting'; ui(); save();
}
// casting: hold to fill the power bar and let go; the fuller it is, the further the line flies
const A = { p: 0, dir: 1, side: 0, t: null };
function aimStart() {
  if (F.state !== 'idle' || !started || modalOpen()) return;
  if (S.basket.length >= cap()) { castLine(); return; } // that says the basket is full
  audio.start();
  A.p = 0; A.dir = 1; A.side = rand(-1, 1);
  F.state = 'aiming'; $('#power').hidden = false; ui();
  aimStep(0);
}
function aimStep(dt) {
  A.p += A.dir * dt / 1.1;
  if (A.p >= 1) { A.p = 1; A.dir = -1; } else if (A.p <= 0) { A.p = 0; A.dir = 1; }
  $('#power-fill').style.width = `calc(${(A.p * 100).toFixed(1)}% - ${(A.p * 8).toFixed(1)}px)`;
  $('#power-m').textContent = A.p > 0.85 ? '아주 멀리' : A.p > 0.55 ? '멀리' : A.p > 0.25 ? '보통' : '가까이';
  A.t = W.pickTarget(S.spot, A.p, A.side); W.aim(A.t, A.p);
}
function aimRelease() {
  if (F.state !== 'aiming') return;
  $('#power').hidden = true; W.aim(null);
  F.state = 'idle';
  castLine(A.p, A.t);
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
    const luck = rod().luck + F.bait.luck + (ev && ev.luck ? ev.luck : 0) + F.far * 0.25;
    const c = FISH.filter((x) => x.home === S.spot && timeOk(x.time, ph));
    const w = c.map((x) => RARITY[x.rarity].w * Math.pow(1 + luck, x.rarity - 1));
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    f = c[c.length - 1];
    for (let i = 0; i < c.length; i++) { r -= w[i]; if (r <= 0) { f = c[i]; break; } }
  }
  const gold = !f.event && ev && ev.id === 'gold' && Math.random() < 0.25;
  const u = Math.pow(Math.random(), 1.6 - 0.45 * F.far);
  F.fish = f; F.gold = gold; F.cm = Math.round((f.min + (f.max - f.min) * u) * 10) / 10;
  F.price = Math.round(f.base * (0.75 + 0.5 * u) * (gold ? 3 : 1));
}
function bite() {
  rollFish();
  F.state = 'bite'; F.window = 1.4 + S.rod * 0.2;
  W.setBite(true); audio.sfx('bite');
  if (navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate(60);
  ui();
}
async function miss() {
  F.state = 'busy'; ui();
  W.setBite(false);
  toast('물고기가 미끼만 먹고 갔어요. 다시 던져 봐요.');
  await W.reelBack();
  F.state = 'idle'; ui();
}
// reeling: a needle sweeps the gauge; press while it is in the green part. Five hits land the fish, three misses lose it
const NEED = 5, CHANCES = 3;
function hook() {
  if (F.state !== 'bite') return;
  const r = F.fish.rarity;
  F.state = 'reeling';
  F.reel = { pos: 0, dir: 1, speed: 0.5 + 0.12 * r, size: Math.max(0.09, rod().zone * 0.62 - 0.018 * (r - 1)), zone: 0, hits: 0, miss: 0, lock: 0 };
  newZone(F.reel);
  W.setTension(0.6);
  $('#reel').hidden = false; $('#reel-say').textContent = '';
  reelDots(); ui();
}
function newZone(R) {
  // somewhere new, and not right under the needle
  for (let i = 0; i < 8; i++) {
    R.zone = rand(0.04, 0.96 - R.size);
    if (Math.abs(R.zone + R.size / 2 - R.pos) > 0.25) break;
  }
}
function reelDots() {
  const R = F.reel;
  $('#reel-dots').innerHTML = Array.from({ length: NEED }, (_, i) => `<i class="${i < R.hits ? 'on' : ''}"></i>`).join('');
  $('#reel-chance').textContent = `놓칠 수 있는 기회 ${CHANCES - R.miss}번`;
}
function reelStep(dt) {
  const R = F.reel;
  R.lock = Math.max(0, R.lock - dt);
  R.pos += R.dir * R.speed * dt * (R.lock > 0 ? 0.3 : 1);
  if (R.pos > 1) { R.pos = 2 - R.pos; R.dir = -1; }
  if (R.pos < 0) { R.pos = -R.pos; R.dir = 1; }
  const inside = R.pos >= R.zone && R.pos <= R.zone + R.size;
  $('#reel-zone').style.left = R.zone * 100 + '%'; $('#reel-zone').style.width = R.size * 100 + '%';
  $('#reel-zone').classList.toggle('on', inside);
  $('#reel-needle').style.left = R.pos * 100 + '%';
}
function reelPress() {
  const R = F.reel;
  if (F.state !== 'reeling' || R.lock > 0) return;
  R.lock = 0.3;
  const inside = R.pos >= R.zone && R.pos <= R.zone + R.size;
  const g = $('#reel .gauge');
  g.classList.remove('hit', 'miss'); void g.offsetWidth; g.classList.add(inside ? 'hit' : 'miss');
  if (inside) {
    R.hits++;
    const centre = Math.abs(R.pos - (R.zone + R.size / 2)) < R.size * 0.2;
    $('#reel-say').textContent = R.hits >= NEED ? '낚았다!' : centre ? '딱 맞았어요!' : '좋아요!';
    audio.sfx('hit', R.hits); W.setTension(0.25);
    setTimeout(() => { if (F.state === 'reeling') W.setTension(0.6); }, 250);
    reelDots();
    if (R.hits >= NEED) { landed(); return; }
    newZone(R); R.speed *= 1.07;
  } else {
    R.miss++;
    $('#reel-say').textContent = R.miss >= CHANCES ? '' : '아깝다, 다시!';
    audio.sfx('nibble'); W.setTension(1);
    setTimeout(() => { if (F.state === 'reeling') W.setTension(0.6); }, 400);
    reelDots();
    if (R.miss >= CHANCES) escaped();
  }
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
const ACTION = { idle: '던지기', aiming: '놓으면 던져요', casting: '던지는 중', waiting: '거두기', bite: '챔질!', reeling: '지금 누르기', caught: '낚았다!', busy: '잠깐만요', walking: '걷는 중' };
const HINT = {
  idle: '던지기를 꾹 눌렀다 떼세요. 오래 누를수록 멀리 날아가요.', aiming: '멀리 던질수록 큰 물고기가 조금 더 잘 물어요.', casting: '휙!', waiting: '찌를 지켜보세요. 쑥 들어가면 챔질!', bite: '지금이에요! 눌러서 챔질하세요.',
  reeling: '바늘이 초록 칸에 들어왔을 때 누르세요. 다섯 번 맞히면 낚여요.', caught: '', busy: '', walking: '',
};
function ui() {
  const a = $('#action'), st = F.state;
  a.textContent = ACTION[st]; a.dataset.state = st;
  a.disabled = !['idle', 'aiming', 'waiting', 'bite', 'reeling'].includes(st);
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
// holding the button (or the space bar) aims; letting go anywhere casts
$('#action').addEventListener('pointerdown', (e) => { if (F.state === 'idle' && e.button === 0) { aimStart(); e.preventDefault(); } });
addEventListener('pointerup', aimRelease); addEventListener('pointercancel', aimRelease); addEventListener('blur', aimRelease);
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

// reeling: press anywhere on the screen, the big button or the space bar
const modalOpen = () => [...document.querySelectorAll('.modal')].some((m) => !m.hidden);
addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch' && !e.isPrimary) return;
  if (F.state === 'reeling' && (!e.target.closest('button, .acct-back') || e.target.closest('#action'))) { reelPress(); e.preventDefault(); }
  else if (F.state === 'bite' && e.target.id === 'view') hook();
});

// ------------------------------------------------------------------ the view
// wheel or two fingers zoom toward where they are; all the way in is first person.
// dragging turns the island when it is all in view, and moves the view about when zoomed in;
// the right mouse button or shift always turns it, and so does twisting two fingers
const view = $('#view'), touches = new Map(), TURN = 0.008;
let fpWas = false;
view.addEventListener('wheel', (e) => {
  e.preventDefault();
  W.zoomBy(Math.max(-0.25, Math.min(0.25, -e.deltaY * (e.deltaMode ? 0.04 : e.ctrlKey ? 0.012 : 0.0012))), { x: e.clientX, y: e.clientY });
}, { passive: false });
view.addEventListener('contextmenu', (e) => e.preventDefault());
view.addEventListener('pointerdown', (e) => { touches.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); });
view.addEventListener('pointermove', (e) => {
  const t = touches.get(e.pointerId); if (!t) return;
  const dx = e.clientX - t.x, dy = e.clientY - t.y;
  t.x = e.clientX; t.y = e.clientY;
  if (touches.size !== 1 || pinchD) return;
  const z = W.zoomState();
  if (z.firstPerson) W.look(dx, dy);
  else if (t.b === 2 || e.shiftKey || z.zoom < 0.04) W.turn(-dx * TURN);
  else W.pan(dx, dy);
});
const lift = (e) => { touches.delete(e.pointerId); };
// two fingers anywhere on the game: spread to zoom, move to slide the view, twist to turn; the page itself never zooms
let pinchD = 0, pinchFp = false, pinchM = null, pinchA = 0; // pinchD -1: this pinch went in or out of first person, so it rests until the fingers lift
const spread = (e) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
const middle = (e) => ({ x: (e.touches[0].clientX + e.touches[1].clientX) / 2, y: (e.touches[0].clientY + e.touches[1].clientY) / 2 });
const angle = (e) => Math.atan2(e.touches[1].clientY - e.touches[0].clientY, e.touches[1].clientX - e.touches[0].clientX);
const inPanel = (e) => e.target.closest && e.target.closest('.modal, .acct-back');
addEventListener('touchstart', (e) => {
  if (e.touches.length === 2 && started && !inPanel(e)) { pinchD = spread(e); pinchM = middle(e); pinchA = angle(e); pinchFp = W.zoomState().firstPerson; e.preventDefault(); }
}, { passive: false });
addEventListener('touchmove', (e) => {
  if (e.touches.length === 2 && pinchD) {
    e.preventDefault();
    if (pinchD < 0) return;
    const d = spread(e), m = middle(e), a = angle(e);
    let da = a - pinchA; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
    if (!pinchFp) { W.pan(m.x - pinchM.x, m.y - pinchM.y); W.turn(da); }
    if (d > 0) W.zoomBy(Math.log(d / pinchD), m);
    pinchM = m; pinchA = a;
    pinchD = W.zoomState().firstPerson !== pinchFp ? -1 : d;
  } else if (e.touches.length > 1 && !inPanel(e)) e.preventDefault();
}, { passive: false });
const pinchEnd = (e) => { if (e.touches.length < 2) pinchD = 0; };
addEventListener('touchend', pinchEnd); addEventListener('touchcancel', pinchEnd);
// Safari zooms the whole page on its own pinch gestures; the game takes them instead
for (const t of ['gesturestart', 'gesturechange', 'gestureend']) addEventListener(t, (e) => { if (!inPanel(e)) e.preventDefault(); }, { passive: false });
view.addEventListener('pointerup', lift); view.addEventListener('pointercancel', lift); view.addEventListener('pointerleave', lift);
$('#turn-l').addEventListener('click', () => W.turn(-Math.PI / 2, true));
$('#turn-r').addEventListener('click', () => W.turn(Math.PI / 2, true));
$('#zoom-in').addEventListener('click', () => W.zoomBy(0.25));
$('#zoom-out').addEventListener('click', () => W.zoomBy(-0.25));
$('#fp').addEventListener('click', () => W.setFirstPerson(!W.zoomState().firstPerson));
function zoomUi() {
  const z = W.zoomState();
  $('#fp').setAttribute('aria-pressed', z.firstPerson);
  $('#zoom-out').disabled = !z.firstPerson && z.zoom <= 0;
  if (z.firstPerson !== fpWas) {
    fpWas = z.firstPerson;
    document.body.classList.toggle('fp', fpWas);
    if (fpWas && !S.fpTold) { S.fpTold = true; toast('1인칭이에요. 화면을 끌어서 둘러보고, 축소하면 돌아가요.'); save(); }
  }
}
addEventListener('keydown', (e) => {
  if (!started || (e.target.closest && e.target.closest('input, .acct-back'))) return;
  if (e.key === 'Escape') { document.querySelectorAll('.modal').forEach((m) => { if (m.id !== 'catch') m.hidden = true; }); return; }
  if (e.code === 'Space') {
    e.preventDefault();
    if (F.state === 'reeling') { if (!e.repeat) reelPress(); }
    else if (F.state === 'caught') keep(true);
    else if (!e.repeat && !modalOpen()) { if (F.state === 'idle') aimStart(); else actionPress(); }
    return;
  }
  if (modalOpen() || e.repeat) return;
  if (e.key === '1') goSpot('pond'); else if (e.key === '2') goSpot('river'); else if (e.key === '3') goSpot('sea');
  else if (e.key === 's' || e.key === 'S') openShop(); else if (e.key === 'd' || e.key === 'D') openDex();
  else if (e.key === '+' || e.key === '=') W.zoomBy(0.25); else if (e.key === '-' || e.key === '_') W.zoomBy(-0.25);
  else if (e.key === 'f' || e.key === 'F') W.setFirstPerson(!W.zoomState().firstPerson);
  else if (e.key === 'q' || e.key === 'Q') W.turn(-Math.PI / 2, true); else if (e.key === 'e' || e.key === 'E') W.turn(Math.PI / 2, true);
});
addEventListener('keyup', (e) => { if (e.code === 'Space') { aimRelease(); if (started && !(e.target.closest && e.target.closest('input, .acct-back'))) e.preventDefault(); } });

// ------------------------------------------------------------------ every frame
let started = false, nightWas = null;
function tick(dt) {
  if (!started) return;
  S.clock = (S.clock + dt / DAY_SEC) % 1;
  const night = W.setTime(S.clock);
  if ((night > 0.5) !== nightWas) { nightWas = night > 0.5; audio.setNight(nightWas); }
  $('#phase').textContent = PHASE_NAME[phase()]; $('#clock').textContent = clockText();
  eventTick(); zoomUi();
  if (F.state === 'waiting') {
    F.timer -= dt;
    if (F.nib > 0 && F.timer < F.next) { F.nib--; F.next = F.timer * rand(0.3, 0.7); W.nibble(); audio.sfx('nibble'); }
    if (F.timer <= 0) bite();
  } else if (F.state === 'bite') {
    F.window -= dt;
    const p = W.bobberScreen(), b = $('#bubble'); b.style.left = p.x + 'px'; b.style.top = p.y + 'px';
    if (F.window <= 0) miss();
  } else if (F.state === 'reeling') reelStep(dt);
  else if (F.state === 'aiming') aimStep(dt);
}

// ------------------------------------------------------------------ the account (the STEMRUSH account, for every game on the site)
// progress goes with the account, so it carries to other devices; the rankings get the 도감 count, the money earned and the biggest fish
function biggest() {
  let b = null;
  for (const [id, d] of Object.entries(S.dex)) if (FISH[id] && (!b || d.best > b.cm)) b = { cm: d.best, fish: FISH[id].name };
  return b;
}
function report(what) {
  if (!Account.signedIn) return;
  if (what === 'catch' || what === 'all') {
    Account.submit('fishing', 'species', Object.keys(S.dex).length);
    const b = biggest(); if (b) Account.submit('fishing', 'biggest', Math.min(1000, b.cm), { fish: b.fish });
  }
  if ((what === 'sell' || what === 'all') && S.earned) Account.submit('fishing', 'earned', Math.min(1e8, Math.round(S.earned)));
}
async function syncAccount() { await REC.ready; if (Account.signedIn && S.caught) report('all'); }
function renderAccount() {
  document.querySelectorAll('.acct').forEach((el) => {
    if (Account.signedIn) el.innerHTML = `<span><b>${esc(Account.name)}</b> 계정의 기록 파일에 저장하고 있어요.</span>`;
    else el.innerHTML = '<span>로그인하면 기록이 계정 파일로 저장되고, 순위에 올라가고, 다른 기기에서도 이어서 할 수 있어요.</span><button class="acct-in">로그인</button>';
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
  if (!S.caught) setTimeout(() => toast('‘던지기’를 꾹 눌렀다 떼면 낚싯줄이 날아가요. 찌가 쑥 들어가면 챔질!'), 600);
});
$('#start').focus();

window.GAME = { S, F, EV, EVENTS, startEvent, endEvent, audio, W, save, setClock: (t) => { S.clock = t; }, hud, ui };
