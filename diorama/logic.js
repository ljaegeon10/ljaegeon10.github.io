// Postmark (섬 우편부): the rules, apart from the drawing.
// A level is a small grid of columns. Each walkable cell has a height; the postman steps between
// side-by-side cells of the same height, or up and down a ramp. Levers move the island's parts:
// a lift changes its cells' height, a slider moves its cells, a turning bridge swings its arms
// around a pivot. Whoever stands on a part when it moves rides along.

export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // +x, +z, -x, -z
const key = (x, z) => `${x},${z}`;

// a quarter turn of an offset, the way the bridge turns (matches the drawing's rotation)
const turn = ([dx, dz], k) => { for (let i = 0; i < ((k % 4) + 4) % 4; i++) [dx, dz] = [-dz, dx]; return [dx, dz]; };

/** Everything the game and the solver need, worked out once from the level's description. */
export function build(L) {
  const H = L.map.length, W = Math.max(...L.map.map((r) => r.length));
  const trees = new Set((L.trees || []).map(([x, z]) => key(x, z)));
  const ramps = new Map((L.ramps || []).map(([x, z, d]) => [key(x, z), d]));
  const levers = (L.levers || []).map(([x, z, m]) => ({ x, z, mechs: Array.isArray(m) ? m : [m] }));
  const leverAt = new Set(levers.map((l) => key(l.x, l.z)));
  const ground = []; // every column, walkable or not
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const c = L.map[z][x];
    if (!c || c === '.') continue;
    const h = parseInt(c, 10);
    ground.push({ x, z, h, ramp: ramps.has(key(x, z)) ? ramps.get(key(x, z)) : -1,
      tree: trees.has(key(x, z)), lever: leverAt.has(key(x, z)) });
  }
  const mechs = (L.mechs || []).map((m, i) => {
    let states;
    if (m.type === 'lift') states = m.heights.map((h) => m.cells.map(([x, z]) => ({ x, z, h })));
    else if (m.type === 'slide') states = m.offsets.map(([ox, oz]) => m.cells.map(([x, z]) => ({ x: x + ox, z: z + oz, h: m.h })));
    else if (m.type === 'turn') {
      const [px, pz] = m.pivot;
      states = m.turns.map((k) => [{ x: px, z: pz, h: m.h }, ...m.arms.map((a) => { const [dx, dz] = turn(a, k); return { x: px + dx, z: pz + dz, h: m.h }; })]);
    } else throw new Error('unknown part ' + m.type);
    return { ...m, i, states };
  });
  return { L, W, H, ground, mechs, levers, start: L.start, goal: L.goal };
}

/** The walkable surface for these part positions: key -> { x, z, h, ramp, mech, idx } */
export function surface(B, at) {
  const s = new Map();
  for (const g of B.ground) if (!g.tree && !g.lever) s.set(key(g.x, g.z), { x: g.x, z: g.z, h: g.h, ramp: g.ramp, mech: -1, idx: -1 });
  B.mechs.forEach((m, mi) => m.states[at[mi]].forEach((c, idx) => s.set(key(c.x, c.z), { x: c.x, z: c.z, h: c.h, ramp: -1, mech: mi, idx })));
  return s;
}

// how high a cell's edge is on the side facing direction d (a ramp rises towards its direction)
function edge(c, d) {
  if (c.ramp < 0) return c.h;
  if (d === c.ramp) return c.h + 1;
  if (d === (c.ramp + 2) % 4) return c.h;
  return null; // a ramp's sides are walls
}
/** the height the postman's feet are at, standing in the middle of the cell */
export const standH = (c) => (c.ramp < 0 ? c.h : c.h + 0.5);

export function neighbours(s, c) {
  const out = [];
  DIRS.forEach(([dx, dz], d) => {
    const n = s.get(key(c.x + dx, c.z + dz));
    if (!n) return;
    const a = edge(c, d), b = edge(n, (d + 2) % 4);
    if (a !== null && a === b) out.push(n);
  });
  return out;
}

/** shortest walk from one cell to another, or null */
export function path(s, from, to) {
  const start = s.get(key(from[0], from[1])), goal = key(to[0], to[1]);
  if (!start || !s.has(goal)) return null;
  const prev = new Map([[key(start.x, start.z), null]]), q = [start];
  while (q.length) {
    const c = q.shift(), k = key(c.x, c.z);
    if (k === goal) {
      const out = []; let p = k;
      while (p) { const [x, z] = p.split(',').map(Number); out.unshift([x, z]); p = prev.get(p); }
      return out;
    }
    for (const n of neighbours(s, c)) { const nk = key(n.x, n.z); if (!prev.has(nk)) { prev.set(nk, k); q.push(n); } }
  }
  return null;
}

function reach(s, from) {
  const start = s.get(key(from[0], from[1]));
  if (!start) return [];
  const seen = new Set([key(start.x, start.z)]), q = [start], out = [start];
  while (q.length) for (const n of neighbours(s, q.shift())) { const k = key(n.x, n.z); if (!seen.has(k)) { seen.add(k); q.push(n); out.push(n); } }
  return out;
}

/** Pull a lever: the parts it works move to their next position, and the postman rides one if on it. */
export function pull(B, at, pos, lever) {
  const s = surface(B, at), on = s.get(key(pos[0], pos[1]));
  const next = at.slice();
  for (const m of lever.mechs) next[m] = (at[m] + 1) % B.mechs[m].states.length;
  let p = pos;
  if (on && on.mech >= 0 && lever.mechs.includes(on.mech)) { const c = B.mechs[on.mech].states[next[on.mech]][on.idx]; p = [c.x, c.z]; }
  return { at: next, pos: p };
}

/** The parts' positions never put two cells in one place (checked for every combination). */
export function check(B) {
  const problems = [];
  const combos = B.mechs.reduce((acc, m) => acc.flatMap((a) => m.states.map((_, i) => [...a, i])), [[]]);
  for (const at of combos) {
    const seen = new Map();
    for (const g of B.ground) seen.set(key(g.x, g.z), 'ground');
    B.mechs.forEach((m, mi) => m.states[at[mi]].forEach((c) => {
      const k = key(c.x, c.z);
      if (seen.has(k)) problems.push(`part ${mi} overlaps ${seen.get(k)} at ${k} (positions ${at})`);
      seen.set(k, 'part ' + mi);
    }));
  }
  const s0 = surface(B, B.mechs.map((m) => m.at || 0));
  if (!s0.has(key(...B.start))) problems.push('start is not walkable');
  return [...new Set(problems)];
}

/** Fewest lever pulls that get the postman to the mailbox, or -1. */
export function solve(B) {
  const at0 = B.mechs.map((m) => m.at || 0);
  const goal = key(B.goal[0], B.goal[1]);
  const id = (at, p) => at.join('') + '|' + key(p[0], p[1]);
  let frontier = [{ at: at0, pos: B.start }];
  const seen = new Set([id(at0, B.start)]);
  for (let pulls = 0; pulls <= 40 && frontier.length; pulls++) {
    const next = [];
    for (const st of frontier) {
      const s = surface(B, st.at), cells = reach(s, st.pos);
      if (cells.some((c) => key(c.x, c.z) === goal)) return pulls;
      for (const c of cells) for (const lv of B.levers) {
        const r = pull(B, st.at, [c.x, c.z], lv), k = id(r.at, r.pos);
        if (!seen.has(k)) { seen.add(k); next.push(r); }
      }
    }
    frontier = next;
  }
  return -1;
}
