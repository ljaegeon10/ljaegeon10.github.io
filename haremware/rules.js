// The rules, with nothing drawn: silicon quality, what fits what, bottlenecks, the bench, tiers, wafers.
import { PARTS, byId, KINDS, SOCKET_NAME } from './parts.js';

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const gauss = (r) => { let s = 0; for (let i = 0; i < 6; i++) s += r(); return (s - 3) / 0.707; };   // about N(0, 1)

/* ---------- silicon quality ("수율"), 30 to 99. 92 and up is a golden sample */
export const GOLD = 92;
export const rollQ = (mean = 62, r = Math.random) => Math.round(clamp(mean + gauss(r) * 14, 30, 99));
export const qWord = (q) => (q >= GOLD ? '골든 샘플' : q >= 78 ? '상급' : q >= 55 ? '보통' : '뽑기 실패');
export const Q_MEANS = {
  cpu: '높을수록 낮은 전압으로 버텨서 오버클럭 여유가 크고 덜 뜨거워요.', gpu: '높을수록 부스트 클럭이 오래 유지되고 오버클럭 여유가 커요.',
  server: '높을수록 부스트 클럭이 오래 유지돼요.', ram: '높을수록 램타이밍을 더 조일 수 있어요.', board: '높을수록 전원부가 더 많은 전력을 버텨요.',
  cooler: '높을수록 바닥면이 평평해서 열을 더 잘 옮겨요.', psu: '높을수록 순간 전력에 여유가 있어요.', carrier: '',
  ssd: '높을수록 꽉 채워 써도 느려지지 않아요.', hdd: '높을수록 불량 섹터가 적고 읽는 속도가 고르게 나와요.',
};

/* ---------- a build: { board, cpu, cooler, psu: item | null, ram: [items], gpu: [items], disk: [items], carrier, ocC, ocG }
   an item is { id, q }. gpu holds cards in slot order; with a carrier, mods holds its four modules */
export const P = (it) => (it ? byId[it.id] : null);
export const emptyBuild = () => ({ board: null, cpu: null, cooler: null, psu: null, ram: [], gpu: [], disk: [], carrier: null, mods: [], ocC: 0, ocG: 0 });
export const BAYS = 4;   // SATA drives stand in a rack of four
const isDisk = (p) => p.kind === 'ssd' || p.kind === 'hdd', inM2 = (b) => b.disk.filter((x) => P(x).form === 'm2').length;

/** Can this part go on now? '' when it can, otherwise the reason, in the player's words. */
export function whyNot(b, part) {
  const bd = P(b.board), cpu = P(b.cpu);
  switch (part.kind) {
    case 'board': return b.board ? '보드가 이미 있어요. 먼저 빼 주세요.' : '';
    case 'psu': return b.psu ? '파워가 이미 있어요. 먼저 빼 주세요.' : '';
    case 'cpu':
      if (!bd) return '보드부터 올려야 해요.';
      if (cpu) return 'CPU가 이미 있어요. 먼저 빼 주세요.';
      if (part.socket !== bd.socket) return `소켓이 달라요. CPU는 ${SOCKET_NAME(part.socket)}, 보드는 ${SOCKET_NAME(bd.socket)}예요.`;
      if (!bd.gens.includes(part.gen)) return `소켓은 같지만 ${bd.name} 보드가 이 세대를 지원하지 않아요.`;
      return '';
    case 'cooler':
      if (!cpu) return 'CPU를 먼저 끼워야 해요.';
      if (b.cooler) return '쿨러가 이미 있어요. 먼저 빼 주세요.';
      if (bd.cls === 'E' && !part.big) return '소켓이 커서 이 쿨러로는 CPU를 다 덮지 못해요.';
      return '';
    case 'ram':
      if (!bd) return '보드부터 올려야 해요.';
      if (part.ddr !== bd.ddr) return `홈 위치가 달라요. 이 보드는 DDR${bd.ddr}만 들어가요.`;
      if ((b.ram.length + 1) * 2 > bd.dimms) return '램 슬롯이 꽉 찼어요.';
      return '';
    case 'ssd': case 'hdd':
      if (!bd) return '보드부터 올려야 해요.';
      if (part.form === 'm2') return !bd.m2 ? `${bd.year}년에 나온 이 보드에는 M.2 자리가 없어요. SATA 드라이브를 달아 주세요.` : inM2(b) >= bd.m2 ? 'M.2 자리가 꽉 찼어요.' : '';
      return b.disk.length - inM2(b) >= BAYS ? 'SATA 드라이브는 네 개까지 달 수 있어요.' : '';
    case 'carrier':
      if (!bd) return '보드부터 올려야 해요.';
      return b.carrier ? 'GPU 보드가 이미 있어요.' : '';
    case 'gpu': case 'server': {
      if (!bd) return '보드부터 올려야 해요.';
      if (part.module) {
        const c = P(b.carrier);
        if (!c) return `${part.form.toUpperCase()} 모듈은 PCIe 슬롯에 안 들어가요. 같은 모듈 네 개를 모으면 전용 GPU 보드가 생겨요.`;
        if (c.form !== part.form) return `이 GPU 보드에는 ${c.form.toUpperCase()} 모듈만 들어가요.`;
        if (b.mods.length >= 4) return '모듈 자리가 꽉 찼어요.';
        if (b.mods.length && b.mods[0].id !== part.id) return '네 개 모두 같은 모듈이어야 서로 연결돼요.';
        return '';
      }
      return slotFor(b, part) < 0 ? (b.gpu.length >= bd.x16 ? 'PCIe x16 슬롯이 꽉 찼어요.' : '위 카드가 두꺼워서 아래 슬롯이 가려졌어요.') : '';
    }
    default: return '';
  }
}
/** the x16 slots a build's cards sit in. Slots are two widths apart: a three-wide card covers the next one */
export function slotsOf(b) {
  const out = []; let next = 0;
  for (const it of b.gpu) { out.push(next); next += P(it).slots > 2 ? 2 : 1; }
  return { at: out, next };
}
function slotFor(b, part) { const n = slotsOf(b).next, max = P(b.board).x16; return n < max && !(part.slots > 2 && n > 0 && n >= max) ? n : -1; }

/** Does it turn on? A list of { bad, text }: with any "bad" the screen stays black. */
export function post(b) {
  const out = [], bd = P(b.board), cpu = P(b.cpu), psu = P(b.psu), no = (text) => out.push({ bad: true, text }), hm = (text) => out.push({ bad: false, text });
  if (!bd) no('보드가 없어요.');
  if (!cpu) no('CPU가 없어요. 진단 코드 00에서 멈춰요.');
  if (!b.ram.length) no('램이 없어요. 진단 코드 55에서 삐 소리만 나요.');
  if (!b.disk.length) no('드라이브가 없어요. 부팅할 장치를 찾지 못해요.');
  if (!psu) no('파워가 없어서 전기가 안 들어와요.');
  if (cpu && !b.cooler) no('쿨러가 없어요. 켜자마자 과열로 꺼져요.');
  const cards = b.gpu.map(P);
  if (cpu && !cards.some((g) => g.kind === 'gpu') && !cpu.igpu) no(cards.length || b.mods.length ? '서버 GPU에는 화면 단자가 없고 이 CPU에는 내장 그래픽이 없어요. 화면을 낼 카드가 필요해요.' : '화면을 낼 그래픽카드가 없어요.');
  if (b.carrier && b.mods.length < 4) no(`GPU 보드에 모듈이 ${b.mods.length}개뿐이에요. 네 개를 다 채워야 연결돼요.`);
  if (b.carrier && psu && !psu.srv) no('GPU 보드는 54V를 써요. 서버 파워나 랙 파워가 필요해요.');
  if (out.length) return out;
  const w = power(b);
  if (w.total > w.limit) no(`부하가 걸리면 ${w.total}W를 쓰는데 파워가 ${w.limit}W까지 버텨요. 벤치 도중에 꺼져요.`);
  else if (w.total > w.limit * 0.88) hm('파워 여유가 거의 없어요.');
  if (b.ocC > cpuRoom(b)) no(`CPU 오버클럭 +${b.ocC}%를 버티지 못하고 블루스크린이 떠요.`);
  if (b.ocG > gpuRoom(b)) no(`그래픽카드 오버클럭 +${b.ocG}%에서 화면이 깨지고 드라이버가 멈춰요.`);
  const h = heat(b);
  if (h.vrm < 0.985) hm(`${bd.name} 보드의 전원부가 뜨거워서 CPU 클럭이 떨어져요.`);
  if (h.cool < 0.985) hm('쿨러가 CPU 열을 다 못 잡아서 클럭이 떨어져요.');
  if (b.ram.reduce((a, r) => a + P(r).gb, 0) < 8) hm('램이 8GB보다 적어서 게임이 자주 끊겨요.');
  const d = P(bootDisk(b)); if (d.kind === 'hdd') hm('윈도우가 HDD에 있어서 게임을 켤 때마다 한참 기다려야 해요.');
  if (d.form === 'm2' && d.pcie > bd.m2gen) hm(`${d.name}은 PCIe ${d.pcie}.0인데 보드의 M.2가 ${bd.m2gen}.0이라 제 속도가 안 나와요.`);
  if (space(b) < 0.3) hm('저장 공간이 작아서 큰 게임은 하나밖에 못 깔아요.');
  if (b.gpu.some((it) => P(it).kind === 'server' && P(it).watts > 100)) hm('서버 카드는 팬이 없어서 작업대 선풍기로 식히고 있어요.');
  return out;
}

export const canOC = (b) => { const bd = P(b.board), c = P(b.cpu); return !!(bd && c && c.k && (bd.cls === 'Z' || bd.cls === 'E' || (bd.cls === 'B' && bd.brand === 'AMD'))); };
export const cpuRoom = (b) => { if (!canOC(b) || !b.cooler) return 0; const spare = (coolCap(b) - P(b.cpu).watts) / 60; return Math.round(clamp((b.cpu.q - 45) / 5 + clamp(spare, -3, 3) + (P(b.board).cls === 'B' ? -1 : 1), 0, 14)); };
export const gpuRoom = (b) => { const m = mainCard(b); return m && P(m).kind === 'gpu' ? Math.round(clamp((m.q - 40) / 5, 1, 12)) : 0; };
export const mainCard = (b) => b.gpu.reduce((best, it) => (P(it).kind === 'gpu' && (!best || P(it).ts > P(best).ts) ? it : best), null);
const coolCap = (b) => P(b.cooler).cap * (0.92 + b.cooler.q / 600) * (b.perk === 'cooler' ? 1.12 : 1) * (b.paste || 1);
const cpuWatts = (b) => { const c = P(b.cpu); return c.watts * (1.06 - b.cpu.q / 1000) * (1 + b.ocC / 100) ** 2.4; };

/* ---------- drives. The bus may be slower than the drive: SATA by version, M.2 by PCIe generation (four lanes) */
const SATA = [0, 145, 280, 560], M2 = { 2: 1600, 3: 3500, 4: 7450, 5: 15000 };
/** how fast a drive really reads here: long reads and small ones, in MB/s */
export function diskSpeed(b, it) { const p = P(it), bd = P(b.board), q = 0.97 + it.q / 2000, k = p.kind === 'hdd' && b.perk === 'hdd' ? 1.15 : 1; return { seq: Math.min(p.seq * q * k, p.form === 'm2' ? M2[Math.min(p.pcie, bd.m2gen)] : SATA[bd.sata]), rnd: p.rnd * q * k }; }
const waitFor = ({ seq, rnd }, gb = 6) => gb * 1000 / seq + 110 / (rnd + 3);   // seconds to read a game's level: one long read and many small ones
export const bootDisk = (b) => b.disk.reduce((a, it) => (!a || waitFor(diskSpeed(b, it)) < waitFor(diskSpeed(b, a)) ? it : a), null);
export const space = (b) => b.disk.reduce((a, it) => a + P(it).tb, 0);
export const size = (tb) => (tb >= 1 ? `${Math.round(tb * 10) / 10}TB` : `${Math.round(tb * 1000)}GB`);

export function power(b) {
  const cpu = b.cpu ? cpuWatts(b) : 0, m = mainCard(b);
  const gpu = b.gpu.concat(b.mods).reduce((a, it) => a + P(it).watts * (it === m ? 1 + b.ocG / 60 : 1), 0);
  const rest = (b.board ? 35 : 0) + b.ram.length * 6 + b.disk.reduce((a, it) => a + P(it).watts, 0) + (b.carrier ? 180 : 0);
  const limit = b.psu ? P(b.psu).watts * (0.95 + b.psu.q / 1000) * (b.perk === 'psu' ? 1.08 : 1) : 0;
  return { cpu: Math.round(cpu), gpu: Math.round(gpu), rest, total: Math.round(cpu + gpu + rest), limit: Math.round(limit) };
}
export function heat(b) {
  const w = cpuWatts(b), cap = coolCap(b), v = P(b.board).vrm * (0.9 + b.board.q / 500);
  return { cool: w > cap ? (cap / w) ** 0.38 : 1, vrm: w > v ? (v / w) ** 0.42 : 1, temp: Math.round(clamp(28 + 58 * (w / cap), 34, 100)) };
}

/* ---------- the bench */
const soft = (a, c) => (a ** -4 + c ** -4) ** -0.25;   // the smaller of the two, rounded off where they are close
const RES = { '1080p': [1.45, 6], '1440p': [1, 8], '4K': [0.56, 11] };
export function bench(b) {
  const cpu = P(b.cpu), bd = P(b.board), h = heat(b), throttle = h.cool * h.vrm;
  // memory: speed within what its generation can do, two sticks or more always run as pairs
  const kits = b.ram.map(P), gb = kits.reduce((a, r) => a + r.gb, 0), mts = Math.min(...kits.map((r) => r.mts));
  const base = { 1: 400, 2: 800, 3: 1600, 4: 3200, 5: 6000 }[bd.ddr];
  const tight = b.ram.reduce((a, r) => a + r.q, 0) / b.ram.length, xmp = bd.cls === 'H' ? Math.min(mts, base) : mts;
  const ram = clamp((xmp / base) ** 0.16 * (0.97 + tight / 2000), 0.8, 1.1) * (gb < 4 ? 0.6 : gb < 8 ? 0.8 : gb < 16 ? 0.95 : 1) * (b.perk === 'ram' ? 1.03 : 1);
  const clock = (1 + b.ocC / 100) * (0.985 + b.cpu.q / 4000) * throttle;
  const st = cpu.st * clock, mt = cpu.mt * clock * (0.96 + ram * 0.04);
  const cache = cpu.x3d ? 1.31 : cpu.edram ? 1.1 : 1;
  const cpuFps = 205 * (st / 2310) ** 1.25 * clamp((cpu.threads / 12) ** 0.25, 0.6, 1) * cache * ram ** 0.8;

  // what draws the game: the best GeForce (two of a kind run as SLI where that existed), else the CPU's own graphics
  const m = mainCard(b), g = P(m), cards = b.gpu.concat(b.mods);
  const twins = m && g.sli ? Math.min(2, b.gpu.filter((x) => x.id === m.id).length) : 1;
  let ts = 380, vram = 2, from = '내장 그래픽', link = 1;
  if (cpu.igpu) ts = cpu.brand === 'AMD' && /G$/.test(cpu.name) ? { '2200G': 850, '5600G': 1350, '8500G': 1900, '8700G': 3000 }[cpu.name.split(' ').pop()] : cpu.gen === '15' ? 1900 : cpu.year > 2020 ? 780 : cpu.edram ? 500 : cpu.year > 2014 ? 420 : 160;
  if (m) {
    ts = g.ts * (1 + b.ocG / 130) * (0.98 + m.q / 3000) * (twins > 1 ? 1.62 : 1); vram = g.vram; from = g.name + (twins > 1 ? ' SLI' : '');
    link = 1 - clamp(Math.min(g.pcie, 5) - bd.pcie, 0, 4) * (g.vram <= 8 ? 0.05 : 0.025);   // an old slot holds a new card back
  }
  // a server card has no picture output, but it can draw and hand the picture over: a little is lost on the way
  const helper = cards.filter((x) => P(x).kind === 'server' && !P(x).module).sort((x, y) => P(y).ts - P(x).ts)[0];
  if (helper && P(helper).ts * 0.82 > ts) { ts = P(helper).ts * 0.82; vram = P(helper).vram; from = P(helper).name + ' (화면은 다른 곳으로)'; link = 1; }

  const res = {};
  for (const [k, [mul, need]] of Object.entries(RES)) {
    const gpuFps = ts / 215 * mul * link * (vram < need ? (vram / need) ** 0.35 : 1);
    const fps = soft(cpuFps, gpuFps), lim = cpuFps < gpuFps ? 'cpu' : 'gpu';
    const waste = lim === 'cpu' ? 1 - fps / gpuFps : 1 - fps / cpuFps;
    res[k] = { fps, cpuFps, gpuFps, lim, waste };
  }

  // AI: memory to hold the model, bandwidth to run it. Four linked modules act nearly as one
  let ai = 0, aiVram = 0, aiBw = 0;
  for (const it of cards) {
    const p = P(it), era = p.year < 2016 ? 0.35 : p.year < 2017 ? 0.7 : p.year < 2020 ? 0.85 : 1;
    aiVram += p.vram; aiBw += p.bw * era * (p.brand === 'NVIDIA' ? 1 : 0.88) * (0.97 + it.q / 2500);
  }
  if (cards.length) ai = Math.sqrt(aiVram * aiBw) * 10 * (b.mods.length === 4 ? 0.95 : cards.length > 1 ? 0.95 ** (cards.length) * 0.9 : 1);
  ai += mt / 60;
  const model = Math.floor(aiVram * 1.6);   // billions of weights at 4 bits, some room left for the rest

  // the drive: how long a game takes to open, and a model to load. A slow one drags on everything a little
  const dk = bootDisk(b), sp = diskSpeed(b, dk), load = (4.5 * (2310 / st) ** 0.7 + waitFor(sp)) * (b.perk === 'ssd' ? 0.9 : 1), drag = clamp(1.06 - 0.03 * Math.log2(load / 6), 0.94, 1.06);
  const disk = { load, model: aiVram ? aiVram * 1000 / sp.seq : 0, name: P(dk).name, kind: P(dk).kind, tb: space(b) };

  const game = res['1440p'].fps / 170 * 1000 * drag, work = (mt / 40000) ** 0.62 * 1000 * drag, aiScore = (ai / 15500) ** 0.55 * 1000;
  const total = Math.round(game * 0.5 + work * 0.25 + aiScore * 0.25);
  return { total, tier: tierOf(total), game: Math.round(game), work: Math.round(work), ai: Math.round(aiScore), res, st: Math.round(st), mt: Math.round(mt), ts: Math.round(ts * link),
    model, vram: aiVram, from, power: power(b), heat: h, ram: { gb, mts: xmp, ddr: bd.ddr }, disk, neck: neckOf(res['1440p'], b, h, ram, link) };
}
function neckOf(r, b, h, ram, link) {
  const who = r.lim === 'cpu' ? 'CPU' : '그래픽', pct = Math.round(r.waste * 100);
  if (h.cool * h.vrm < 0.93) return { who: h.cool < h.vrm ? '쿨러' : '전원부', pct, text: `${h.cool < h.vrm ? '쿨러' : '보드 전원부'}가 먼저 한계에 닿아 CPU가 ${Math.round((1 - h.cool * h.vrm) * 100)}% 느려졌어요.` };
  if (ram < 0.82) return { who: '램', pct, text: '램 용량이나 속도가 모자라 전체가 느려졌어요.' };
  if (link < 0.95) return { who: 'PCIe', pct, text: '보드의 PCIe 세대가 낮아 그래픽카드가 제 속도를 못 내요.' };
  if (pct < 12) return { who: '없음', pct, text: 'CPU와 그래픽이 거의 딱 맞아요.' };
  return { who, pct, text: r.lim === 'cpu' ? `CPU가 못 따라가서 그래픽카드 성능의 ${pct}%가 놀고 있어요.` : `그래픽이 한계라 CPU 성능의 ${pct}%가 남아요.` };
}
export const TIERS = [['EX', 1700], ['SSS', 1150], ['SS', 950], ['S', 750], ['A', 560], ['B', 400], ['C', 260], ['D', 140], ['F', 0]];
export const tierOf = (t) => TIERS.find(([, n]) => t >= n)[0];

/* ---------- wafers. 37 dies on a round wafer: one SSR or better, four SR, the rest N and R. An opened die shows how many
   of the eight around it are SR or better. Dies near the middle come out better, as they do in a real fab */
export const DIES = [];
for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) if ((x - 3) ** 2 + (y - 3) ** 2 <= 11) DIES.push([x, y]);
export const dieMean = (i) => Math.round(70 - Math.hypot(DIES[i][0] - 3, DIES[i][1] - 3) * 4.6);
export const nextTo = (i) => DIES.map((d, j) => j).filter((j) => j !== i && Math.max(Math.abs(DIES[i][0] - DIES[j][0]), Math.abs(DIES[i][1] - DIES[j][1])) === 1);
const pick = (a, r) => a[Math.floor(r() * a.length)];
/** focus: a list of kinds this wafer leans to (seven in ten dies); wish: a socket whose parts come three times as often */
export function newWafer(focus = null, wish = null, r = Math.random) {
  const order = DIES.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const rar = new Array(DIES.length).fill(0);
  rar[order[0]] = r() < 0.2 ? 4 : 3;
  for (let i = 1; i <= 4; i++) rar[order[i]] = 2;
  for (let i = 5; i <= 16; i++) rar[order[i]] = 1;
  const need = ['cpu', 'board', 'ram', 'gpu', 'cooler', 'psu', 'server', 'ssd', 'hdd'];   // every kind turns up at least once on a wafer
  const dies = rar.map((k, i) => {
    let kind = null; const at = order.indexOf(i) - 17;
    if (at >= 0 && at < need.length) kind = need[at];
    else if (focus && r() < 0.7) kind = pick(focus, r);
    return drawPart(k, kind, wish, r).id;
  });
  return { dies, open: [], focus, wish };
}
const WEIGHT = { cpu: 28, board: 20, ram: 12, gpu: 24, server: 10, cooler: 4, psu: 5, ssd: 9, hdd: 6 };
export function drawPart(rar, kind, wish, r = Math.random) {
  let pool = PARTS.filter((p) => p.rar === rar && p.kind !== 'carrier' && (!kind || p.kind === kind));
  if (!pool.length) pool = PARTS.filter((p) => p.rar === rar && p.kind !== 'carrier');
  const count = {}; for (const p of pool) count[p.kind] = (count[p.kind] || 0) + 1;
  const w = pool.map((p) => WEIGHT[p.kind] / count[p.kind] * (wish && p.socket === wish ? 3 : 1));
  let x = r() * w.reduce((a, c) => a + c, 0);
  for (let i = 0; i < pool.length; i++) if ((x -= w[i]) <= 0) return pool[i];
  return pool[pool.length - 1];
}
export const around = (w, i) => nextTo(i).filter((j) => byId[w.dies[j]].rar >= 2).length;

/* ---------- money */
export const DIE_COST = 100, WAFER_COST = 400;
export const SCRAP = [12, 30, 90, 280, 700], CRAFT = [60, 160, 480, 1500, 3800];
export const benchPay = (t) => Math.round(200 + t * 0.7), againPay = (t) => Math.round(benchPay(t) / 4);   // the same rig once more pays a quarter
export const TIER_BONUS = 1500, farmRate = (r) => Math.round(150 + (r.work + r.ai) * 0.4);   // the farm pays by the hour

/* ---------- jobs: what somebody wants from a PC. want(result, build) gives what is still missing, '' when all is well */
export const JOBS = [
  { id: 'fps', make: (s) => { const res = pick(['1080p', '1440p', '4K'], Math.random), n = Math.round(clamp(s * 0.17, 12, 240) * RES[res][0] / 5) * 5; return { res, n, text: `${res}에서 ${n}fps 이상 나오는 PC`, pay: 1 }; },
    miss: (j, r) => (r.res[j.res].fps >= j.n ? '' : `지금은 ${Math.round(r.res[j.res].fps)}fps예요.`) },
  { id: 'work', make: (s) => { const n = Math.round(clamp(s, 90, 1500) / 10) * 10; return { n, text: `작업 점수 ${n}점 이상인 PC`, pay: 1 }; }, miss: (j, r) => (r.work >= j.n ? '' : `지금은 ${r.work}점이에요.`) },
  { id: 'quiet', make: (s) => { const n = Math.round(clamp(s * 0.8, 60, 900) / 10) * 10, w = Math.round(clamp(150 + s * 0.45, 200, 600) / 50) * 50; return { n, w, text: `${w}W 안에서 총점 ${n}점 이상인 PC`, pay: 1.25 }; },
    miss: (j, r) => (r.power.total > j.w ? `전력을 ${r.power.total}W 써요.` : r.total >= j.n ? '' : `총점이 ${r.total}점이에요.`) },
  { id: 'even', make: (s) => { const n = Math.round(clamp(s * 0.6, 50, 900) / 10) * 10; return { n, text: `병목이 15%보다 작고 총점 ${n}점 이상인 PC`, pay: 1.35 }; },
    miss: (j, r) => (r.neck.pct >= 15 ? `병목이 ${r.neck.pct}%예요.` : r.total >= j.n ? '' : `총점이 ${r.total}점이에요.`) },
  { id: 'llm', make: (s) => { const n = [3, 8, 13, 34, 70, 120, 400, 700, 1000][clamp(Math.floor(s / 160), 0, 8)]; return { n, text: `${n}B 모델을 VRAM에 통째로 올릴 수 있는 PC`, pay: 1.3 }; }, miss: (j, r) => (r.model >= j.n ? '' : `지금은 ${r.model}B까지 올라가요.`) },
  { id: 'load', make: (s) => { const n = s < 200 ? 45 : s < 450 ? 25 : s < 900 ? 12 : 8; return { n, text: `게임을 ${n}초 안에 불러오는 PC`, pay: 1.1 }; }, miss: (j, r) => (r.disk.load <= j.n ? '' : `지금은 ${Math.round(r.disk.load)}초 걸려요.`) },
  { id: 'space', make: (s) => { const n = pick(s < 300 ? [1, 2] : s < 800 ? [2, 4, 8] : [8, 16, 24], Math.random); return { n, text: `저장 공간이 ${n}TB 이상인 PC`, pay: 1.15 }; }, miss: (j, r) => (r.disk.tb >= j.n ? '' : `지금은 ${size(r.disk.tb)}예요.`) },
  { id: 'retro', make: () => { const y = pick([2010, 2012, 2014, 2016], Math.random); return { y, text: `CPU, 보드, 그래픽이 모두 ${y}년이나 그 전에 나온 PC`, pay: 1.2 }; },
    miss: (j, r, b) => { const late = [b.cpu, b.board, ...b.gpu].map(P).find((p) => p.year > j.y); return late ? `${late.year}년에 나온 ${late.name}, 이 부품 때문에 안 돼요.` : ''; } },
];
export function makeJob(best, from) { const J = pick(JOBS, Math.random), j = J.make(clamp(best * (0.85 + Math.random() * 0.4), 120, 2600)); return { ...j, kind: J.id, from, pay: Math.round((800 + best * 1.4) * j.pay / 10) * 10 }; }
export const jobMiss = (j, r, b) => JOBS.find((x) => x.id === j.kind).miss(j, r, b);

/** What becomes of a build when an item goes in: { b } the new build, or { why } it cannot. A filled place is swapped,
 *  and under a new board everything that still fits stays. */
export function put(b, it) {
  const p = P(it), add = (x, i) => { const q = P(i); if (whyNot(x, q)) return false; if (q.kind === 'ram') x.ram.push(i); else if (isDisk(q)) x.disk.push(i); else if (q.module) x.mods.push(i); else if (q.kind === 'gpu' || q.kind === 'server') x.gpu.push(i); else x[q.kind] = i; return true; };
  const copy = () => ({ ...b, ram: [...b.ram], gpu: [...b.gpu], disk: [...b.disk], mods: [...b.mods] }), a = copy(), why = whyNot(b, p); if (add(a, it)) return { b: a };
  const c = copy(); let back = [];
  if (p.kind === 'board') { back = [b.cpu, b.cooler, ...b.ram, ...b.gpu, ...b.disk, b.carrier, ...b.mods]; Object.assign(c, { board: null, cpu: null, cooler: null, ram: [], gpu: [], disk: [], carrier: null, mods: [] }); }
  else if (p.kind === 'cpu') { c.cpu = c.cooler = null; back = [b.cooler]; } else if (p.kind === 'carrier') { c.carrier = null; c.mods = []; back = b.mods; }
  else if (p.kind === 'ram') c.ram.pop(); else if (isDisk(p)) c.disk.splice(c.disk.findLastIndex((x) => P(x).form === p.form), 1); else if (p.module) c.mods.pop(); else if (p.kind === 'gpu' || p.kind === 'server') c.gpu.pop(); else c[p.kind] = null;
  const now = whyNot(c, p); if (!add(c, it)) return { why: now || why }; const lost = back.filter((x) => x && !add(c, x)); return { b: c, swap: true, lost };
}

/** One line that says what a part is, for lists. */
export function brief(p) {
  switch (p.kind) {
    case 'cpu': return `${SOCKET_NAME(p.socket)}, ${p.cores}코어 ${p.threads}스레드, ${p.watts}W`;
    case 'board': return `${SOCKET_NAME(p.socket)}, DDR${p.ddr} 슬롯 ${p.dimms}개, PCIe ${p.pcie}.0, M.2 ${p.m2 ? p.m2 + '개' : '없음'}`;
    case 'ssd': return `${p.form === 'm2' ? `M.2 PCIe ${p.pcie}.0` : 'SATA'}, ${size(p.tb)}, ${p.seq.toLocaleString('ko-KR')}MB/s`;
    case 'hdd': return `${size(p.tb)}, ${p.rpm.toLocaleString('ko-KR')}rpm, ${p.seq}MB/s`;
    case 'ram': return `DDR${p.ddr}, ${p.mts}MT/s, 두 장 ${p.gb}GB`;
    case 'gpu': return `${p.vram}GB, ${p.watts}W, ${p.fe ? (p.year >= 2016 ? '파운더스 에디션' : '레퍼런스') : '파운더스 없는 모델'}`;
    case 'server': return `${p.hbm ? 'HBM' : 'GDDR'} ${p.vram}GB, ${p.watts}W, ${p.module ? p.form.toUpperCase() + ' 모듈' : 'PCIe'}`;
    case 'cooler': return `${p.cap}W까지 식혀요`;
    case 'psu': return `효율 ${Math.round(p.eff * 100)}%${p.srv ? ', 54V' : ''}`;
    default: return `${KINDS[p.kind]}, ${p.link}, ${p.form.toUpperCase()} 네 자리`;
  }
}
