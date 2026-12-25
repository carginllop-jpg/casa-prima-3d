/** Ruido repetible (sin costuras) para las texturas y las arrugas de los textiles. Sin dependencias. */

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TABLE = (() => {
  const r = mulberry32(1337);
  const t = new Float32Array(65536);
  for (let i = 0; i < t.length; i++) t[i] = r();
  return t;
})();

/** Valor pseudoaleatorio 0..1 de una celda entera. */
export function hash(x: number, y: number, seed = 0): number {
  return TABLE[(Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 2147483647 ^ 40503)) >>> 16];
}

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Ruido de valor 0..1 con periodo entero (px, py): se repite sin costuras. */
export function noise(x: number, y: number, px: number, py: number, seed = 0): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const ax = mod(x0, px);
  const ay = mod(y0, py);
  const bx = ax + 1 === px ? 0 : ax + 1;
  const by = ay + 1 === py ? 0 : ay + 1;
  const a = hash(ax, ay, seed);
  const b = hash(bx, ay, seed);
  const c = hash(ax, by, seed);
  const d = hash(bx, by, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

/** Suma de octavas de `noise`, normalizada a 0..1. `u`, `v` en 0..1; px, py = celdas de la primera octava. */
export function fbm(u: number, v: number, px: number, py: number, octaves: number, seed = 0): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * noise(u * px, v * py, px, py, seed + o * 17);
    norm += amp;
    amp *= 0.5;
    px *= 2;
    py *= 2;
  }
  return sum / norm;
}

/** Ruido celular repetible: distancias al punto más cercano (f1) y al segundo (f2), en celdas. */
export function worley(u: number, v: number, n: number, seed = 0): { f1: number; f2: number; id: number } {
  const x = u * n;
  const y = v * n;
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  let f1 = 9;
  let f2 = 9;
  let id = 0;
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const gx = mod(cx + i, n);
      const gy = mod(cy + j, n);
      const dx = cx + i + hash(gx, gy, seed) - x;
      const dy = cy + j + hash(gx, gy, seed + 71) - y;
      const d = dx * dx + dy * dy;
      if (d < f1) {
        f2 = f1;
        f1 = d;
        id = hash(gx, gy, seed + 143);
      } else if (d < f2) f2 = d;
    }
  }
  return { f1: Math.sqrt(f1), f2: Math.sqrt(f2), id };
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
