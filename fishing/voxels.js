// A grid of small voxels turned into one mesh: only the faces you can see, each corner darkened by the
// voxels around it (soft shadows in every nook), and a faint line where one voxel meets the next.
import * as THREE from 'three';

/** Voxels on an integer grid; a voxel (X, Y, Z) fills [X, X+1] * size along each axis. Colours are 0xRRGGBB. */
export class Grid {
  constructor(x0, y0, z0, nx, ny, nz, size) {
    Object.assign(this, { x0, y0, z0, nx, ny, nz, size });
    this.v = new Uint32Array(nx * ny * nz);
  }
  i(x, y, z) {
    x -= this.x0; y -= this.y0; z -= this.z0;
    return x < 0 || y < 0 || z < 0 || x >= this.nx || y >= this.ny || z >= this.nz ? -1 : (y * this.nz + z) * this.nx + x;
  }
  set(x, y, z, color) { const i = this.i(x, y, z); if (i >= 0) this.v[i] = 0x1000000 | (color & 0xffffff); }
  clear(x, y, z) { const i = this.i(x, y, z); if (i >= 0) this.v[i] = 0; }
  get(x, y, z) { const i = this.i(x, y, z); return i < 0 ? 0 : this.v[i]; }
  has(x, y, z) { const i = this.i(x, y, z); return i >= 0 && this.v[i] !== 0; }
}

// the six faces: normal, and the two axes the face spans
const FACES = [];
for (let ax = 0; ax < 3; ax++) for (const s of [1, -1]) {
  const n = [0, 0, 0]; n[ax] = s;
  FACES.push({ ax, n, u: (ax + 1) % 3, v: (ax + 2) % 3 });
}

/**
 * One mesh of the grid's visible faces.
 * hide(x, y, z): is that neighbour something a face against it can't be seen through (default: the grid itself)
 * shade: soften corners by the voxels around them; wave: mark the top of each column of voxels (for water that moves)
 */
export function meshGrid(grid, { material, hide = (x, y, z) => grid.has(x, y, z), shade = true, wave = false, below = true }) {
  const { x0, y0, z0, nx, ny, nz, size } = grid, V = grid.v;
  const solid = shade ? (x, y, z) => grid.has(x, y, z) : () => false;
  // first count the faces, then fill the buffers
  let faces = 0;
  const each = (fn) => {
    for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
      const c = V[(y * nz + z) * nx + x];
      if (!c) continue;
      const X = x + x0, Y = y + y0, Z = z + z0;
      for (let f = 0; f < 6; f++) {
        const F = FACES[f], n = F.n, a = X + n[0], b = Y + n[1], d = Z + n[2];
        if (!below && n[1] === -1 && b < y0) continue; // the underside of the world is never seen
        if (hide(a, b, d)) continue;
        fn(X, Y, Z, F, c);
      }
    }
  };
  each(() => { faces++; });
  const pos = new Float32Array(faces * 12), nor = new Float32Array(faces * 12), col = new Float32Array(faces * 12);
  const wav = wave ? new Float32Array(faces * 4) : null, idx = new Uint32Array(faces * 6);
  const color = new THREE.Color(), AO = [0.5, 0.66, 0.83, 1];
  let q = 0;
  const p = [0, 0, 0], s = [0, 0, 0];
  each((X, Y, Z, F, c) => {
    color.setHex(c & 0xffffff);
    const base = [X, Y, Z], n = F.n, out = n[F.ax] > 0 ? 1 : 0, ao = [0, 0, 0, 0];
    const top = wave && !grid.has(X, Y + 1, Z);
    const corners = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (let k = 0; k < 4; k++) {
      const [cu, cv] = corners[k];
      p[F.ax] = base[F.ax] + out; p[F.u] = base[F.u] + cu; p[F.v] = base[F.v] + cv;
      pos[q * 12 + k * 3] = p[0] * size; pos[q * 12 + k * 3 + 1] = p[1] * size; pos[q * 12 + k * 3 + 2] = p[2] * size;
      nor[q * 12 + k * 3] = n[0]; nor[q * 12 + k * 3 + 1] = n[1]; nor[q * 12 + k * 3 + 2] = n[2];
      // the three voxels in front of this corner: one along each edge, one across
      s[0] = base[0] + n[0]; s[1] = base[1] + n[1]; s[2] = base[2] + n[2];
      const du = cu ? 1 : -1, dv = cv ? 1 : -1;
      const a = solid(s[0] + (F.u === 0 ? du : 0), s[1] + (F.u === 1 ? du : 0), s[2] + (F.u === 2 ? du : 0)) ? 1 : 0;
      const b = solid(s[0] + (F.v === 0 ? dv : 0), s[1] + (F.v === 1 ? dv : 0), s[2] + (F.v === 2 ? dv : 0)) ? 1 : 0;
      const e = solid(s[0] + (F.u === 0 ? du : 0) + (F.v === 0 ? dv : 0), s[1] + (F.u === 1 ? du : 0) + (F.v === 1 ? dv : 0), s[2] + (F.u === 2 ? du : 0) + (F.v === 2 ? dv : 0)) ? 1 : 0;
      ao[k] = a && b ? 0 : 3 - a - b - e;
      const lit = AO[ao[k]];
      col[q * 12 + k * 3] = color.r * lit; col[q * 12 + k * 3 + 1] = color.g * lit; col[q * 12 + k * 3 + 2] = color.b * lit;
      if (wav) wav[q * 4 + k] = top && p[1] === Y + 1 ? 1 : 0;
    }
    // facing out, and split along the diagonal that keeps the shading smooth
    const o = q * 4;
    const ex = [pos[q * 12 + 3] - pos[q * 12], pos[q * 12 + 4] - pos[q * 12 + 1], pos[q * 12 + 5] - pos[q * 12 + 2]];
    const ey = [pos[q * 12 + 6] - pos[q * 12], pos[q * 12 + 7] - pos[q * 12 + 1], pos[q * 12 + 8] - pos[q * 12 + 2]];
    const cr = [ex[1] * ey[2] - ex[2] * ey[1], ex[2] * ey[0] - ex[0] * ey[2], ex[0] * ey[1] - ex[1] * ey[0]];
    const ccw = cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] > 0;
    const flip = ao[0] + ao[2] < ao[1] + ao[3];
    const t = flip ? [1, 2, 3, 1, 3, 0] : [0, 1, 2, 0, 2, 3];
    for (let k = 0; k < 6; k += 3) {
      const A = o + t[k], B = o + t[k + 1], C = o + t[k + 2];
      if (ccw) { idx[q * 6 + k] = A; idx[q * 6 + k + 1] = B; idx[q * 6 + k + 2] = C; } else { idx[q * 6 + k] = A; idx[q * 6 + k + 1] = C; idx[q * 6 + k + 2] = B; }
    }
    q++;
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (wav) geo.setAttribute('aWave', new THREE.BufferAttribute(wav, 1));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, material);
  mesh.userData.faces = faces;
  return mesh;
}

/** A material for voxel meshes: vertex colours, and a faint line along each voxel's edges. */
export function voxelMaterial(size, opts = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, ...opts });
  const water = !!opts.transparent;
  m.userData.uniforms = { uTime: { value: 0 } };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = m.userData.uniforms.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vVox;\nvarying vec3 vN;\nuniform float uTime;\n${water ? 'attribute float aWave;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvVox = position / ${size.toFixed(6)};\nvN = normal;\n${water
        ? 'transformed.y += aWave * (sin(uTime * 1.1 + position.x * 1.7 + position.z * 1.1) * 0.022 + sin(uTime * 1.7 - position.x * 0.9 + position.z * 2.3) * 0.012 - 0.02);'
        : ''}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vVox;\nvarying vec3 vN;\nuniform float uTime;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 fq = fract(vVox + 1e-4); vec3 an = abs(vN);
        vec2 q = an.x > .5 ? fq.yz : an.y > .5 ? fq.xz : fq.xy;
        vec2 ed = min(q, 1.0 - q);
        // how many voxels one pixel covers: when voxels are tiny on screen the lines fade instead of flickering
        vec3 fw = fwidth(vVox); float px = max(fw.x, max(fw.y, fw.z));
        float edge = smoothstep(0.0, max(0.09, px * 1.5), min(ed.x, ed.y));
        diffuseColor.rgb *= 1.0 - (1.0 - edge) * ${water ? '0.06' : '0.16'} * (1.0 - smoothstep(0.18, 0.45, px));
        ${water ? `
        vec2 cell = floor(vVox.xz);
        float h = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
        diffuseColor.rgb *= 1.0 + step(0.5, vN.y) * 0.09 * sin(uTime * 1.6 + h * 6.2832);` : ''}`);
  };
  m.customProgramCacheKey = () => 'vox' + (water ? 'w' : '') + size;
  return m;
}
