/**
 * Formas en medidas reales (metros) para los muebles: cantos redondeados, cojines, cerámica
 * torneada, hojas y cortinas. Todas se guardan en caché por medidas, para compartirlas.
 *
 * El atributo `aGrain` (1 = X, 2 = Y, 3 = Z) indica el eje de la veta o del hilo. Lo usa el
 * sombreador de src/three/materials.ts para que la madera siga el sentido largo de cada pieza.
 */
import * as THREE from 'three';
import { fbm, hash, mulberry32 } from './noise';

const cache = new Map<string, THREE.BufferGeometry>();
function cached(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = cache.get(key);
  if (!g) {
    g = make();
    cache.set(key, g);
  }
  return g;
}
const mm = (v: number) => Math.round(v * 1000);

function geometry(pos: number[], nrm: number[] | null, idx: number[], grain: number, uv?: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const n = pos.length / 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv ?? new Array(n * 2).fill(0), 2));
  g.setAttribute('aGrain', new THREE.Float32BufferAttribute(new Array(n).fill(grain), 1));
  g.setIndex(idx);
  if (nrm) g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  else g.computeVertexNormals();
  return g;
}

const longest = (w: number, h: number, d: number) => (w >= h && w >= d ? 1 : h >= d ? 2 : 3);

/**
 * Prisma con los cantos matados: 24 vértices. Las normales son las de cada cara, así que el
 * bisel se ve como un canto redondo que recoge la luz, sin coste apreciable.
 */
export function bevelBox(w: number, h: number, d: number, r = 0.003): THREE.BufferGeometry {
  const b = Math.min(r, Math.min(w, h, d) * 0.25);
  return cached(`bb${mm(w * 10)}-${mm(h * 10)}-${mm(d * 10)}-${mm(b * 10)}`, () => {
    const half = [w / 2, h / 2, d / 2];
    const pos: number[] = [];
    const nrm: number[] = [];
    const idx: number[] = [];
    // Vértice de la esquina (sx, sy, sz) que pertenece a la cara del eje `a`.
    const id = (a: number, sx: number, sy: number, sz: number) => a * 8 + (sx > 0 ? 1 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 4 : 0);
    for (let a = 0; a < 3; a++) {
      for (let k = 0; k < 8; k++) {
        const s = [k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1];
        for (let c = 0; c < 3; c++) {
          pos.push(s[c] * (c === a ? half[c] : half[c] - b));
          nrm.push(c === a ? s[c] : 0);
        }
      }
    }
    const at = (i: number) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
    // Orienta cada triángulo hacia fuera (la forma es convexa y está centrada en el origen).
    const tri = (i: number, j: number, k: number) => {
      const [A, B, C] = [at(i), at(j), at(k)];
      const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
      const v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const out = n[0] * (A[0] + B[0] + C[0]) + n[1] * (A[1] + B[1] + C[1]) + n[2] * (A[2] + B[2] + C[2]);
      if (out >= 0) idx.push(i, j, k);
      else idx.push(i, k, j);
    };
    const quad = (i: number, j: number, k: number, l: number) => {
      tri(i, j, k);
      tri(i, k, l);
    };
    const S = [-1, 1];
    for (const s of S) {
      quad(id(0, s, -1, -1), id(0, s, 1, -1), id(0, s, 1, 1), id(0, s, -1, 1));
      quad(id(1, -1, s, -1), id(1, 1, s, -1), id(1, 1, s, 1), id(1, -1, s, 1));
      quad(id(2, -1, -1, s), id(2, 1, -1, s), id(2, 1, 1, s), id(2, -1, 1, s));
      for (const t of S) {
        quad(id(0, s, t, -1), id(0, s, t, 1), id(1, s, t, 1), id(1, s, t, -1));
        quad(id(0, s, -1, t), id(0, s, 1, t), id(2, s, 1, t), id(2, s, -1, t));
        quad(id(1, -1, s, t), id(1, 1, s, t), id(2, 1, s, t), id(2, -1, s, t));
        for (const q of S) tri(id(0, s, t, q), id(1, s, t, q), id(2, s, t, q));
      }
    }
    return geometry(pos, nrm, idx, longest(w, h, d));
  });
}

export interface SoftOptions {
  /** Radio de los cantos. */
  r?: number;
  /** Abombado (m) de las dos caras grandes. */
  puff?: number;
  /** Cojín cosido: bordes finos y esquinas en punta. */
  pinch?: boolean;
  /** Amplitud (m) de las arrugas. */
  wrinkle?: number;
  seed?: number;
  /** Divisiones de cada cara. */
  detail?: number;
}

/** Volumen blando: caja de cantos muy redondos que se puede abombar, coser por los bordes y arrugar. */
export function softBox(w: number, h: number, d: number, o: SoftOptions = {}): THREE.BufferGeometry {
  const { puff = 0, pinch = false, wrinkle = 0, seed = 1 } = o;
  const dims = [w, h, d];
  const r = Math.min(o.r ?? 0.04, Math.min(w, h, d) / 2 - 0.0005);
  const deform = puff > 0 || pinch || wrinkle > 0;
  const inner = deform ? (o.detail ?? 10) : 1;
  const key = `sb${mm(w)}-${mm(h)}-${mm(d)}-${mm(r)}-${mm(puff * 10)}-${pinch}-${mm(wrinkle * 10)}-${seed}-${inner}`;
  return cached(key, () => {
    const half = dims.map((x) => x / 2);
    const thin = w <= h && w <= d ? 0 : h <= d ? 1 : 2;
    const K = 4; // divisiones del canto (de la cara a la arista, 45°)
    const biggest = Math.max(w, h, d) / 2;
    const steps = (hs: number) => {
      const core = hs - r;
      // Menos divisiones en los lados cortos.
      const n = deform ? Math.max(2, Math.round((inner * hs) / biggest)) : 1;
      const a: number[] = [];
      for (let i = 0; i < K; i++) a.push(-core - r * Math.tan(((1 - i / K) * Math.PI) / 4));
      for (let i = 0; i <= n; i++) a.push(-core + (2 * core * i) / n);
      for (let i = 1; i <= K; i++) a.push(core + r * Math.tan(((i / K) * Math.PI) / 4));
      return a;
    };
    const pos: number[] = [];
    const idx: number[] = [];
    // Los vértices repetidos en las aristas se sueldan para que las normales sean continuas.
    const weld = new Map<string, number>();
    const vertex = (p: number[]) => {
      const k = `${Math.round(p[0] * 1e5)},${Math.round(p[1] * 1e5)},${Math.round(p[2] * 1e5)}`;
      let i = weld.get(k);
      if (i === undefined) {
        i = pos.length / 3;
        weld.set(k, i);
        pos.push(p[0], p[1], p[2]);
      }
      return i;
    };
    for (let a = 0; a < 3; a++) {
      const b = (a + 1) % 3;
      const c = (a + 2) % 3;
      const us = steps(half[b]);
      const vs = steps(half[c]);
      for (const s of [-1, 1]) {
        const grid: number[][] = us.map((u) =>
          vs.map((v) => {
            const cu = Math.max(-(half[b] - r), Math.min(half[b] - r, u));
            const cv = Math.max(-(half[c] - r), Math.min(half[c] - r, v));
            const len = Math.hypot(u - cu, v - cv, r);
            const p = [0, 0, 0];
            p[a] = s * (half[a] - r + (r * r) / len);
            p[b] = cu + ((u - cu) * r) / len;
            p[c] = cv + ((v - cv) * r) / len;
            return vertex(p);
          }),
        );
        for (let i = 0; i < us.length - 1; i++) {
          for (let j = 0; j < vs.length - 1; j++) {
            const q = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]];
            if (s < 0) q.reverse();
            if (q[0] !== q[1] && q[1] !== q[2] && q[0] !== q[2]) idx.push(q[0], q[1], q[2]);
            if (q[0] !== q[2] && q[2] !== q[3] && q[0] !== q[3]) idx.push(q[0], q[2], q[3]);
          }
        }
      }
    }
    if (deform) {
      const A = (thin + 1) % 3;
      const B = (thin + 2) % 3;
      for (let i = 0; i < pos.length; i += 3) {
        const u = pos[i + A] / half[A];
        const v = pos[i + B] / half[B];
        const t = pos[i + thin] / half[thin];
        const dome = Math.max(0, 1 - u * u) * Math.max(0, 1 - v * v);
        if (pinch) {
          const body = Math.pow(Math.max(0, 1 - u * u * u * u) * Math.max(0, 1 - v * v * v * v), 0.45);
          pos[i + thin] *= 0.16 + 0.84 * body;
          // Las costuras se meten un poco hacia dentro y dejan las esquinas en punta.
          pos[i + A] *= 1 - 0.075 * (1 - v * v) * Math.abs(u);
          pos[i + B] *= 1 - 0.075 * (1 - u * u) * Math.abs(v);
        }
        if (puff > 0) pos[i + thin] += t * puff * Math.pow(dome, 0.6);
        if (wrinkle > 0) {
          const n1 = fbm(u * 0.5 + 0.5, v * 0.5 + 0.5, 3, 4, 3, seed) - 0.5;
          const ridge = 1 - Math.abs(fbm(u * 0.5 + 0.5 + n1 * 0.15, v * 0.5 + 0.5, 4, 5, 2, seed + 40) - 0.5) * 5;
          pos[i + thin] += (n1 * 1.6 + Math.max(0, ridge) * 0.45) * wrinkle * (t > 0 ? 1 : 0.15);
        }
      }
    }
    return geometry(pos, null, idx, longest(w, h, d));
  });
}

/** Perfil [radio, altura] de abajo arriba → pieza torneada (jarrones, cuencos, tiestos, tableros redondos). */
export function lathe(profile: readonly (readonly [number, number])[], segments = 28): THREE.BufferGeometry {
  return cached(`la${segments}-${profile.map((p) => `${mm(p[0] * 10)},${mm(p[1] * 10)}`).join(';')}`, () => {
    const pos: number[] = [];
    const idx: number[] = [];
    const n = profile.length;
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < segments; k++) {
        const a = (k / segments) * Math.PI * 2;
        pos.push(Math.sin(a) * profile[i][0], profile[i][1], Math.cos(a) * profile[i][0]);
      }
    }
    for (let i = 0; i < n - 1; i++) {
      for (let k = 0; k < segments; k++) {
        const a = i * segments + k;
        const b = i * segments + ((k + 1) % segments);
        const c = a + segments;
        const d = b + segments;
        if (profile[i][0] > 1e-6) idx.push(a, b, d);
        if (profile[i + 1][0] > 1e-6) idx.push(a, d, c);
      }
    }
    return geometry(pos, null, idx, 1);
  });
}

/** Perfil curvo: interpola los puntos con una curva suave (Catmull-Rom). */
export function curve(points: readonly (readonly [number, number])[], per = 5): [number, number][] {
  const out: [number, number][] = [];
  const P = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))];
  for (let i = 0; i < points.length - 1; i++) {
    for (let k = 0; k < per; k++) {
      const t = k / per;
      const f = (c: 0 | 1) => {
        const [a, b, d, e] = [P(i - 1)[c], P(i)[c], P(i + 1)[c], P(i + 2)[c]];
        return 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t);
      };
      out.push([Math.max(0, f(0)), f(1)]);
    }
  }
  out.push([points[points.length - 1][0], points[points.length - 1][1]]);
  return out;
}

/** Tablero redondo de canto suave, centrado en el origen. */
export function roundTop(d: number, h: number, segments = 48, r = Math.min(0.01, h * 0.4)): THREE.BufferGeometry {
  const R = d / 2;
  const prof: [number, number][] = [[0, -h / 2]];
  for (let i = 0; i <= 4; i++) {
    const a = (i / 4) * (Math.PI / 2);
    prof.push([R - r + Math.sin(a) * r, -h / 2 + r - Math.cos(a) * r]);
  }
  for (let i = 0; i <= 4; i++) {
    const a = (i / 4) * (Math.PI / 2);
    prof.push([R - r + Math.cos(a) * r, h / 2 - r + Math.sin(a) * r]);
  }
  prof.push([0, h / 2]);
  return lathe(prof, segments);
}

/** Respaldo curvo: losa doblada de radio `radius`, centrada en −Z. */
export function bentSlab(radius: number, h: number, t: number, arc: number, segments = 16): THREE.BufferGeometry {
  return cached(`bs${mm(radius)}-${mm(h)}-${mm(t)}-${mm(arc)}-${segments}`, () => {
    const pos: number[] = [];
    const idx: number[] = [];
    // Sección redondeada (dr, y) recorrida en sentido antihorario.
    const sec: [number, number][] = [];
    const M = 12;
    for (let i = 0; i < M; i++) {
      const a = (i / M) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      sec.push([Math.sign(c) * Math.pow(Math.abs(c), 0.35) * (t / 2), Math.sign(s) * Math.pow(Math.abs(s), 0.35) * (h / 2)]);
    }
    for (let k = 0; k <= segments; k++) {
      const f = k / segments;
      const a = Math.PI - arc / 2 + arc * f;
      const taper = 1 - Math.pow(Math.abs(f * 2 - 1), 6) * 0.35;
      for (const [dr, y] of sec) pos.push(Math.sin(a) * (radius + dr), y * taper, Math.cos(a) * (radius + dr));
    }
    for (let k = 0; k < segments; k++) {
      for (let i = 0; i < M; i++) {
        const a = k * M + i;
        const b = k * M + ((i + 1) % M);
        idx.push(a, a + M, b + M, a, b + M, b);
      }
    }
    for (const [row, flip] of [
      [0, false],
      [segments, true],
    ] as const) {
      for (let i = 1; i < M - 1; i++) {
        const q = [row * M, row * M + i, row * M + i + 1];
        if (flip) q.reverse();
        idx.push(q[0], q[1], q[2]);
      }
    }
    return geometry(pos, null, idx, 1);
  });
}

/** Hoja plana y curvada: 1 de ancho (X) y 1 de largo (Z), con nervio central. `tip` afina la punta. */
export function leaf(kind: 'oval' | 'blade' = 'oval'): THREE.BufferGeometry {
  return cached(`lf-${kind}`, () => {
    const n = 7;
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const half = kind === 'oval' ? 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.8) : 0.5 * (t < 0.15 ? 0.6 + t * 2.6 : 1) * Math.pow(1 - Math.pow(t, 3), 0.8);
      const w = Math.max(0.004, half);
      if (kind === 'oval') {
        const droop = -0.28 * t * t;
        const z = t - 0.5;
        pos.push(-w, droop + w * 0.3, z, 0, droop, z, w, droop + w * 0.3, z);
      } else {
        // Espada vertical (sansevieria): Y de −0,5 a 0,5, ligeramente acanalada y torcida.
        const a = t * 0.5;
        const y = t - 0.5;
        const fold = 0.9 * w;
        pos.push(-w * Math.cos(a), y, -w * Math.sin(a) + fold, 0, y, 0, w * Math.cos(a), y, w * Math.sin(a) + fold);
      }
    }
    for (let i = 0; i < n; i++) {
      const a = i * 3;
      for (const c of [0, 1]) {
        if (kind === 'oval') idx.push(a + c, a + c + 3, a + c + 4, a + c, a + c + 4, a + c + 1);
        else idx.push(a + c, a + c + 1, a + c + 4, a + c, a + c + 4, a + c + 3);
      }
    }
    return geometry(pos, null, idx, kind === 'oval' ? 3 : 2);
  });
}

/** Paño de cortina: pliegues cosidos arriba que se abren y ondulan hacia abajo. Origen en el centro. */
export function drape(w: number, h: number, seed = 1): THREE.BufferGeometry {
  return cached(`dr${mm(w)}-${mm(h)}-${seed}`, () => {
    const folds = Math.max(4, Math.round(w / 0.075));
    const nx = folds * 8;
    const ny = 14;
    const rnd = mulberry32(seed);
    const amp = Array.from({ length: folds + 2 }, () => 0.7 + rnd() * 0.6);
    const pos: number[] = [];
    const idx: number[] = [];
    for (let j = 0; j <= ny; j++) {
      const t = j / ny; // 0 = arriba
      for (let i = 0; i <= nx; i++) {
        const f = i / nx;
        const k = f * folds;
        const a = amp[Math.floor(k)] + (amp[Math.floor(k) + 1] - amp[Math.floor(k)]) * (k % 1);
        const sway = (fbm(f, t * 0.8, 3, 2, 2, seed + 5) - 0.5) * 0.9 * t;
        const ph = (k + sway) * Math.PI * 2;
        const open = 0.55 + 0.45 * Math.min(1, t * 2.2);
        const x = (f - 0.5) * w * (0.93 + 0.07 * t) + Math.cos(ph) * 0.007 * a;
        const z = Math.sin(ph) * 0.032 * a * open + (hash(i, 7, seed) - 0.5) * 0.0015;
        pos.push(x, h / 2 - t * h, z);
      }
    }
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i;
        idx.push(a, a + nx + 1, a + nx + 2, a, a + nx + 2, a + 1);
      }
    }
    return geometry(pos, null, idx, 2);
  });
}

/** Tubo de radio `r` que sigue una curva plana: puntos [z, y]. */
export function tube(points: readonly (readonly [number, number])[], r: number, segments = 10): THREE.BufferGeometry {
  return cached(`tb${mm(r * 10)}-${segments}-${points.map((p) => `${mm(p[0])},${mm(p[1])}`).join(';')}`, () => {
    const pos: number[] = [];
    const nrm: number[] = [];
    const idx: number[] = [];
    const n = points.length;
    for (let i = 0; i < n; i++) {
      const a = points[Math.max(0, i - 1)];
      const b = points[Math.min(n - 1, i + 1)];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nz = -(b[1] - a[1]) / len; // normal dentro del plano
      const ny = (b[0] - a[0]) / len;
      for (let k = 0; k < segments; k++) {
        const t = (k / segments) * Math.PI * 2;
        const c = Math.cos(t);
        const s = Math.sin(t);
        pos.push(s * r, points[i][1] + ny * c * r, points[i][0] + nz * c * r);
        nrm.push(s, ny * c, nz * c);
      }
    }
    for (let i = 0; i < n - 1; i++) {
      for (let k = 0; k < segments; k++) {
        const a = i * segments + k;
        const b = i * segments + ((k + 1) % segments);
        idx.push(a, b + segments, b, a, a + segments, b + segments);
      }
    }
    return geometry(pos, nrm, idx, 2);
  });
}

/**
 * Carcasa definida por su perfil lateral: puntos [z, y] en sentido antihorario visto desde +X (de +Z a +Y),
 * extruidos a lo ancho (X), con los cantos laterales matados. El perfil debe verse entero desde su centro.
 */
export function sideProfile(profile: readonly (readonly [number, number])[], w: number, bevel = 0.004): THREE.BufferGeometry {
  return cached(`sp${mm(w * 10)}-${mm(bevel * 10)}-${profile.map((p) => `${mm(p[0] * 10)},${mm(p[1] * 10)}`).join(';')}`, () => {
    const n = profile.length;
    const cz = profile.reduce((s, p) => s + p[0], 0) / n;
    const cy = profile.reduce((s, p) => s + p[1], 0) / n;
    const pos: number[] = [];
    const idx: number[] = [];
    const ring = (x: number, inset: number) => {
      const first = pos.length / 3;
      for (const [z, y] of profile) {
        const len = Math.hypot(z - cz, y - cy) || 1;
        pos.push(x, y - ((y - cy) / len) * inset, z - ((z - cz) / len) * inset);
      }
      return first;
    };
    const rings = [ring(-w / 2, bevel), ring(-w / 2 + bevel, 0), ring(w / 2 - bevel, 0), ring(w / 2, bevel)];
    for (let r = 0; r < 3; r++) {
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const [a, b, c, d] = [rings[r] + i, rings[r] + j, rings[r + 1] + i, rings[r + 1] + j];
        idx.push(a, c, d, a, d, b);
      }
    }
    for (const sd of [-1, 1]) {
      const first = ring((sd * w) / 2, bevel);
      const centre = pos.length / 3;
      pos.push((sd * w) / 2, cy, cz);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        if (sd > 0) idx.push(centre, first + j, first + i);
        else idx.push(centre, first + i, first + j);
      }
    }
    return geometry(pos, null, idx, 1);
  });
}

/** Hoja de platanera: acimut (0 = hacia +Z), altura del arranque, largo, ancho, inclinación inicial y caída (rad). */
type BananaLeaf = [az: number, y0: number, len: number, width: number, lean: number, droop: number];

/** Porte alto y estrecho: las hojas suben casi rectas y solo se abren hacia el frente, para ir pegada a una pared. */
const BANANA: BananaLeaf[] = [
  [0.1, 1.12, 1.0, 0.07, 0.03, 0.12],
  [-0.35, 1.1, 1.02, 0.21, 0.12, 0.75],
  [0.75, 1.08, 0.98, 0.21, 0.14, 0.85],
  [-1.2, 1.05, 0.94, 0.2, 0.17, 0.95],
  [1.45, 0.98, 0.72, 0.17, 0.3, 1.0],
  [0.2, 1.0, 0.88, 0.21, 0.3, 1.35],
  [-0.85, 0.94, 0.78, 0.19, 0.36, 1.45],
  [0.95, 0.88, 0.66, 0.17, 0.42, 1.5],
];

/** Platanera sin maceta, con el suelo en y = 0: tronco de vainas y hojas largas, rasgadas por el borde. Color por vértice. */
export function bananaPlant(soil: number): THREE.BufferGeometry {
  return cached(`banana-${mm(soil)}`, () => {
    const rnd = mulberry32(7741);
    const pos: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    const mixc = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
    const put = (p: number[], c: number[]) => {
      pos.push(p[0], p[1], p[2]);
      col.push(c[0], c[1], c[2]);
      return pos.length / 3 - 1;
    };
    const RIB = [0.5, 0.58, 0.2];
    const BLADE = [0.13, 0.28, 0.06];
    const YOUNG = [0.3, 0.46, 0.12];
    /** Tubo por una línea de puntos, con radio y color por punto. */
    const pipe = (pts: number[][], rad: (t: number) => number, color: (t: number) => number[], side: number[]) => {
      const K = 8;
      const first = pos.length / 3;
      pts.forEach((p, i) => {
        const t = i / (pts.length - 1);
        const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
        const T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const l = Math.hypot(T[0], T[1], T[2]) || 1;
        const n = [(T[1] * side[2] - T[2] * side[1]) / l, (T[2] * side[0] - T[0] * side[2]) / l, (T[0] * side[1] - T[1] * side[0]) / l];
        for (let k = 0; k < K; k++) {
          const ang = (k / K) * Math.PI * 2;
          const [c, s] = [Math.cos(ang) * rad(t), Math.sin(ang) * rad(t)];
          put([p[0] + side[0] * c + n[0] * s, p[1] + side[1] * c + n[1] * s, p[2] + side[2] * c + n[2] * s], color(t));
        }
      });
      for (let i = 0; i < pts.length - 1; i++) {
        for (let k = 0; k < K; k++) {
          const [a, b] = [first + i * K + k, first + i * K + ((k + 1) % K)];
          idx.push(a, b, b + K, a, b + K, a + K);
        }
      }
    };
    // Tronco: más ancho y seco abajo, verde arriba.
    const trunk = Array.from({ length: 12 }, (_, i) => [Math.sin(i * 0.5) * 0.004, soil - 0.02 + (1.16 - soil) * (i / 11), Math.cos(i * 0.4) * 0.004]);
    pipe(trunk, (t) => 0.041 - 0.02 * t + 0.0018 * Math.sin(t * 34), (t) => mixc([0.33, 0.24, 0.1], [0.33, 0.44, 0.14], Math.min(1, t * 1.5)), [1, 0, 0]);

    for (const [az, y0, len, width, lean, droop] of BANANA) {
      const out = [Math.sin(az), 0, Math.cos(az)];
      const side = [Math.cos(az), 0, -Math.sin(az)];
      const M = 40;
      const rib: { p: number[]; n: number[] }[] = [];
      let [r, y] = [0.012, y0];
      for (let i = 0; i <= M; i++) {
        const a = lean + droop * Math.pow(i / M, 1.9);
        rib.push({ p: [out[0] * r, y, out[2] * r], n: [-out[0] * Math.cos(a), Math.sin(a), -out[2] * Math.cos(a)] });
        r += (Math.sin(a) * len) / M;
        y += (Math.cos(a) * len) / M;
      }
      const young = width < 0.1;
      const tone = young ? YOUNG : mixc(BLADE, YOUNG, rnd() * 0.35);
      pipe(rib.map((q) => q.p), (t) => 0.0105 * (1 - t) + 0.0015, () => RIB, side);
      const at = (u: number) => {
        const f = (0.2 + 0.8 * u) * M;
        const i = Math.min(M - 1, Math.floor(f));
        const k = f - i;
        return { p: mixc(rib[i].p, rib[i + 1].p, k), n: mixc(rib[i].n, rib[i + 1].n, k) };
      };
      const half = (u: number) => (width / 2) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 0.92) / 1.08, 3.2)), 0.6);
      for (const sd of [-1, 1]) {
        // Cada lado se rasga en varios lóbulos, que caen un poco distinto.
        const lobes = young ? 1 : 5 + Math.floor(rnd() * 3);
        const cuts = Array.from({ length: lobes + 1 }, (_, i) => (i === 0 || i === lobes ? i / lobes : (i + (rnd() - 0.5) * 0.6) / lobes));
        for (let l = 0; l < lobes; l++) {
          const [u0, u1] = [cuts[l], cuts[l + 1]];
          const R = young ? 18 : 6;
          const X = 4;
          const sag = (rnd() - 0.3) * 0.22;
          const gap = 0.05 + rnd() * 0.14;
          const first = pos.length / 3;
          for (let j = 0; j <= R; j++) {
            const v = j / R;
            for (let i = 0; i <= X; i++) {
              const x = i / X;
              const u = u0 + (u1 - u0) * (0.5 + (v - 0.5) * (1 - (lobes > 1 ? gap : 0) * x * x));
              const { p, n } = at(u);
              const w = half(u) * x;
              // Canal en el nervio, borde caído y nervaduras finas.
              const lift = w * 0.42 - w * x * (0.5 + sag) + Math.sin(u * 60 + sd) * 0.0016 * x;
              const c = mixc(mixc(RIB, tone, Math.min(1, 0.35 + x * 2.2)), tone, 0.4).map((q) => q * (0.92 + 0.16 * (j % 2)));
              put([p[0] + side[0] * sd * w + n[0] * lift, p[1] + n[1] * lift, p[2] + side[2] * sd * w + n[2] * lift], c);
            }
          }
          for (let j = 0; j < R; j++) {
            for (let i = 0; i < X; i++) {
              const a = first + j * (X + 1) + i;
              const b = a + X + 1;
              if (sd > 0) idx.push(a, a + 1, b + 1, a, b + 1, b);
              else idx.push(a, b + 1, a + 1, a, b, b + 1);
            }
          }
        }
      }
    }
    const g = geometry(pos, null, idx, 2);
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  });
}

/** Hoja de monstera de 1 × 1: acorazonada, con agujeros junto al nervio y cortes hasta el borde. */
export function monsteraLeaf(): THREE.BufferGeometry {
  return cached('monstera', () => {
    const pos: number[] = [];
    const idx: number[] = [];
    const F = 5; // lóbulos por lado
    const C = 4; // divisiones a lo ancho de cada lóbulo
    const K = 12; // divisiones del nervio al borde
    const smooth = (a: number, b: number, x: number) => {
      const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    // t: posición a lo largo del nervio (0 = peciolo, 1 = punta); s: del nervio al borde.
    const point = (side: number, t: number, s: number) => {
      const half = 0.56 * Math.pow(Math.sin(Math.PI * Math.min(0.985, 0.24 + t * 0.76)), 0.6);
      const back = -0.26 * Math.pow(1 - t, 2) + 0.2 * t * (1 - t * 0.6);
      const z = -0.42 + t * 0.92 + back * Math.pow(s, 1.4);
      const y = -0.16 * t * t + 0.13 * s - 0.2 * s * s;
      pos.push(side * s * half, y, z);
    };
    for (const side of [-1, 1]) {
      for (let f = 0; f < F; f++) {
        const t0 = f / F;
        const t1 = (f + 1) / F;
        const base = pos.length / 3;
        for (let k = 0; k <= K; k++) {
          const s = k / K;
          const hole = Math.max(0, 1 - Math.pow((s - 0.27) / 0.11, 2)) * 0.07;
          const cut = smooth(0.46, 0.62, s) * 0.1 + smooth(0.6, 1, s) * 0.13;
          const g = (t1 - t0) * (hole + cut);
          const a = f === 0 ? t0 + g * 0.3 : t0 + g;
          const b = f === F - 1 ? t1 : t1 - g;
          for (let j = 0; j <= C; j++) {
            const c = j / C;
            // Punta redondeada: los bordes del lóbulo llegan menos lejos que el centro.
            point(side, a + (b - a) * c, s * (1 - smooth(0.6, 1, s) * 0.17 * Math.pow(Math.abs(c - 0.5) * 2, 2.2)));
          }
        }
        for (let k = 0; k < K; k++) {
          for (let c = 0; c < C; c++) {
            const a = base + k * (C + 1) + c;
            const q = [a, a + 1, a + C + 2, a + C + 1];
            if (side > 0) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
            else idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
          }
        }
      }
    }
    return geometry(pos, null, idx, 3);
  });
}
