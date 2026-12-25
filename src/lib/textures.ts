/**
 * Texturas procedurales generadas en el navegador, sin imágenes externas ni licencias de terceros.
 * Se generan una sola vez, a la resolución que permite el dispositivo.
 *
 * Cada acabado tiene hasta dos imágenes:
 *  - TEX: el color (lienzo 2D).
 *  - DET: el detalle de la superficie. R y G = relieve (normal tangente), B = brillo (rugosidad / 2).
 * Las dos salen del mismo cálculo, así que el relieve coincide con el dibujo (vetas, juntas, hilos…).
 */
import * as THREE from 'three';
import type { DetailKey, TextureKey } from '../data/materials';
import { clamp01, fbm, hash, mix, mulberry32, noise, smoothstep, worley } from './noise';
import { CANVASES } from './swatches';

/** Láminas (obra propia): 0–3 sueltas; 4 = pantalla de la TV tipo cuadro; 5–11 = pared de cuadros. */
export const ART_KEYS = ['art0', 'art1', 'art2', 'art3', 'art4', 'art5', 'art6', 'art7', 'art8', 'art9', 'art10', 'art11', 'art12', 'art13', 'art14', 'art15', 'art16', 'art17', 'art18', 'art19', 'art20'] as const;
export type ExtraTextureKey = 'rugWool' | 'rugBerber' | (typeof ART_KEYS)[number];
export type AnyTextureKey = TextureKey | ExtraTextureKey;

export const TEX: Partial<Record<AnyTextureKey, THREE.CanvasTexture>> = {};
export const DET: Partial<Record<DetailKey, THREE.DataTexture>> = {};

function makeCanvas(w: number, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D no disponible');
  return { c, ctx };
}

function specks(ctx: CanvasRenderingContext2D, w: number, h: number, rnd: () => number, n: number, colors: string[], sMin: number, sMax: number, aMin: number, aMax: number) {
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = aMin + rnd() * (aMax - aMin);
    ctx.fillStyle = colors[Math.floor(rnd() * colors.length)];
    const s = sMin + rnd() * (sMax - sMin);
    ctx.fillRect(rnd() * w, rnd() * h, s, s);
  }
  ctx.globalAlpha = 1;
}

// ── Motor de superficies ──────────────────────────────────────────────────

/** Resultado de un píxel: color 0..255, altura (en píxeles) y multiplicador de rugosidad (≈ 1). */
interface Px {
  r: number;
  g: number;
  b: number;
  h: number;
  ro: number;
}

/** (u, v) en 0..1, con v hacia abajo de la imagen. */
type Shader = (u: number, v: number, o: Px) => void;

interface Surface {
  canvas: HTMLCanvasElement | null;
  /** Normal + rugosidad, con las filas ya en el orden de WebGL (abajo primero). */
  detail: Uint8Array<ArrayBuffer>;
  size: number;
}

function surface(size: number, withColor: boolean, shade: Shader): Surface {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let img: ImageData | null = null;
  if (withColor) {
    const m = makeCanvas(size);
    canvas = m.c;
    ctx = m.ctx;
    img = ctx.createImageData(size, size);
  }
  const o: Px = { r: 255, g: 255, b: 255, h: 0, ro: 1 };
  for (let j = 0, k = 0; j < size; j++) {
    const v = (j + 0.5) / size;
    for (let i = 0; i < size; i++, k++) {
      o.h = 0;
      o.ro = 1;
      shade((i + 0.5) / size, v, o);
      height[k] = o.h;
      rough[k] = o.ro;
      if (img) {
        img.data[k * 4] = o.r;
        img.data[k * 4 + 1] = o.g;
        img.data[k * 4 + 2] = o.b;
        img.data[k * 4 + 3] = 255;
      }
    }
  }
  if (ctx && img) ctx.putImageData(img, 0, 0);

  const detail = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) {
    const up = ((j + size - 1) % size) * size;
    const dn = ((j + 1) % size) * size;
    const row = j * size;
    const out = (size - 1 - j) * size;
    for (let i = 0; i < size; i++) {
      const dx = (height[row + ((i + 1) % size)] - height[row + ((i + size - 1) % size)]) / 2;
      const dy = (height[up + i] - height[dn + i]) / 2; // hacia arriba en v
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const q = (out + i) * 4;
      detail[q] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
      detail[q + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
      detail[q + 2] = Math.round(clamp01(rough[row + i] / 2) * 255);
      detail[q + 3] = 255;
    }
  }
  return { canvas, detail, size };
}

/** Pone en `o` la mezcla de dos colores [r, g, b], con una ganancia común. */
function blend(o: Px, a: readonly number[], b: readonly number[], t: number, gain = 1) {
  o.r = (a[0] + (b[0] - a[0]) * t) * gain;
  o.g = (a[1] + (b[1] - a[1]) * t) * gain;
  o.b = (a[2] + (b[2] - a[2]) * t) * gain;
}

// ── Maderas ───────────────────────────────────────────────────────────────

/**
 * Suelo de roble: 12 filas de lamas de 1,20 × 0,20 m (la textura abarca 2,40 × 2,40 m).
 * Cada lama se corta de un tronco distinto: los anillos dan la veta recta o en catedral.
 */
function oak(size: number): Surface {
  const rows = 12;
  const M = 2.4;
  const offs = Array.from({ length: rows }, (_, r) => hash(r, 3, 7) * 0.5);
  const bevel = Math.max(0.0022, (1.3 * M) / size);
  const light = [203, 170, 126];
  const dark = [150, 112, 72];
  return surface(size, true, (u, v, o) => {
    const row = Math.min(rows - 1, Math.floor(v * rows));
    const fy = v * rows - row;
    const along = (u - offs[row] + 1) * 2;
    const pl = Math.floor(along) % 2;
    const fx = along - Math.floor(along);
    const id = row * 2 + pl;
    const r1 = hash(id, 11, 1);
    const r2 = hash(id, 23, 2);
    const r3 = hash(id, 37, 3);
    const X = fx * 1.2;
    const Y = fy * 0.2;
    // Coordenadas dentro del tronco (en metros), con ondulación suave.
    const warp = (fbm(fx, fy, 4, 2, 3, 100 + id) - 0.5) * 0.03;
    const yc = Y - 0.1 + (r1 - 0.5) * 0.14 + warp;
    const depth = 0.02 + r2 * 0.09 + (X - 0.6) * (0.02 + r3 * 0.055) + warp * 0.8;
    const ring = Math.sqrt(yc * yc + depth * depth) * (150 + r1 * 90);
    const f = ring - Math.floor(ring);
    const late = smoothstep(0.35, 0.92, f) * (1 - smoothstep(0.94, 1, f));
    // Poros: trazos finos y oscuros en el sentido de la veta, más densos en el anillo claro.
    const p1 = noise(fx * 60, fy * 120, 60, 120, 300 + id);
    const p2 = noise(fx * 110, fy * 230, 110, 230, 500 + id);
    const pore = smoothstep(0.7, 0.95, p1 * 0.5 + p2 * 0.5) * (1 - late * 0.6);
    const fleck = smoothstep(0.82, 0.97, noise(fx * 26, fy * 44, 26, 44, 800 + id)) * r3;
    const cloud = fbm(fx, fy, 3, 1, 3, 40 + id);
    let t = 0.16 + late * 0.25 + pore * 0.4 + (cloud - 0.5) * 0.45 + (r2 - 0.5) * 0.3 - fleck * 0.14;
    // Nudo en algunas lamas
    if (r3 > 0.8) {
      const kx = (X - (0.2 + r1 * 0.8)) / 1.7;
      const ky = Y - (0.05 + r2 * 0.1);
      const kd = Math.sqrt(kx * kx + ky * ky);
      t += smoothstep(0.016, 0.004, kd) * 0.75 + Math.max(0, 1 - kd / 0.035) * 0.22 * (0.5 + 0.5 * Math.sin(kd * 1500));
    }
    blend(o, light, dark, clamp01(t), 0.95 + r1 * 0.1);
    o.b *= 0.97 + r2 * 0.06;
    // Microbisel en los cuatro cantos
    const edge = Math.min(X, 1.2 - X, Y, 0.2 - Y);
    const g = 1 - smoothstep(0, bevel, edge);
    const shadeK = 1 - g * 0.5;
    o.r *= shadeK;
    o.g *= shadeK;
    o.b *= shadeK;
    o.h = -g * 1.1 - pore * 0.28 - late * 0.06;
    o.ro = 0.95 + pore * 0.35 - late * 0.12 + (cloud - 0.5) * 0.25 + g * 0.4;
  });
}

/** Chapa de madera en gris cálido (se tiñe con el color del material). La veta va en horizontal. */
function veneer(size: number, kind: 'oak' | 'walnut'): Surface {
  const walnut = kind === 'walnut';
  const seed = walnut ? 900 : 700;
  return surface(size, true, (u, v, o) => {
    const w1 = fbm(u, v, 2, 3, 3, seed) - 0.5;
    const w2 = fbm(u, v, 5, 8, 2, seed + 5) - 0.5;
    const y = v * (walnut ? 44 : 52) + w1 * (walnut ? 13 : 7) + w2 * 1.6;
    const f = y - Math.floor(y);
    const late = smoothstep(0.25, 0.9, f) * (1 - smoothstep(0.92, 1, f));
    const band = fbm(u, v, 1, 6, 3, seed + 9);
    const fine = noise(u * 20, v * 330, 20, 330, seed + 20);
    const pore = smoothstep(0.66, 0.95, noise(u * 64, v * 480, 64, 480, seed + 31));
    const dark = walnut ? late * 0.13 + smoothstep(0.42, 0.78, band) * 0.26 : late * 0.07 + (band - 0.5) * 0.18;
    const k = 1.03 - dark - pore * 0.13 - (fine - 0.5) * 0.13;
    o.r = 255 * clamp01(k);
    o.g = 255 * clamp01(k - dark * 0.1);
    o.b = 255 * clamp01(k - dark * 0.2);
    o.h = -pore * 0.5 - late * 0.1 + (fine - 0.5) * 0.12;
    o.ro = 0.96 + pore * 0.3 + (band - 0.5) * 0.3;
  });
}

// ── Minerales ─────────────────────────────────────────────────────────────

/** Piedra beige de los baños: piezas de 0,60 × 1,20 m (la textura abarca 1,20 × 1,20 m). Media: #DBCDC0. */
function stone(size: number): Surface {
  const joint = Math.max(0.0012, 0.9 / size);
  const a = [231, 220, 207];
  const b = [201, 184, 168];
  return surface(size, true, (u, v, o) => {
    const piece = u < 0.5 ? 0 : 1;
    const s = 1200 + piece * 50;
    const wx = fbm(u, v, 3, 3, 3, s) - 0.5;
    const cloud = fbm(u + wx * 0.12, v + wx * 0.2, 4, 3, 5, s + 7);
    const strata = fbm(u, v + wx * 0.08, 2, 14, 3, s + 14);
    const vein = Math.abs(fbm(u + wx * 0.1, v, 3, 5, 4, s + 21) - 0.5);
    const line = (1 - smoothstep(0, 0.02, vein)) * 0.35;
    const grain = hash(Math.floor(u * size), Math.floor(v * size), 5);
    const pit = smoothstep(0.83, 0.96, noise(u * 150, v * 110, 150, 110, s + 30)) * smoothstep(0.45, 0.7, cloud);
    const t = clamp01(0.45 + (cloud - 0.5) * 1.15 + (strata - 0.5) * 0.45 - line * 0.35 + pit * 0.4 + (grain - 0.5) * 0.12);
    blend(o, a, b, t);
    const e = Math.min(u % 0.5, 0.5 - (u % 0.5), v, 1 - v);
    const g = 1 - smoothstep(joint * 0.55, joint * 1.2, e);
    o.r = mix(o.r, 186, g);
    o.g = mix(o.g, 171, g);
    o.b = mix(o.b, 155, g);
    o.h = -g * 1.4 - pit * 0.5 + (cloud - 0.5) * 0.5;
    o.ro = 0.95 + pit * 0.3 + (cloud - 0.5) * 0.35 - line * 0.15 + g * 0.5;
  });
}

/**
 * Porcelánico efecto piedra de los baños: topo cálido, mate, con un veteado
 * ondulado muy fino y poco contraste. Piezas de 1,20 × 0,60 m colocadas en horizontal (la textura
 * abarca 1,20 × 1,20 m: dos hileras).
 */
function sandstone(size: number): Surface {
  const joint = Math.max(0.0012, 0.9 / size);
  const a = [184, 162, 138];
  const b = [160, 138, 116];
  return surface(size, true, (u, v, o) => {
    const row = v < 0.5 ? 0 : 1;
    const s = 2300 + row * 37;
    // Nubes amplias de tono y una trama densa de trazos finos y ondulados, de poco contraste.
    const cloud = fbm(u, v, 3, 3, 4, s) - 0.5;
    const wu = u + (fbm(u, v, 8, 8, 2, s + 4) - 0.5) * 0.05;
    const wv = v + (fbm(u, v, 8, 8, 2, s + 5) - 0.5) * 0.05;
    let fibre = 0;
    for (let k = 0; k < 3; k++) {
      const f = fbm(wu + k * 0.37, wv - k * 0.21, 48 + k * 16, 48 + k * 16, 2, s + 10 + k);
      fibre += (1 - smoothstep(0, 0.06, Math.abs(f - 0.5))) * (k % 2 ? -0.8 : 1);
    }
    const grain = noise(u * 420, v * 420, 420, 420, s + 11) - 0.5;
    const t = clamp01(0.5 + cloud * 0.85 - fibre * 0.26 + grain * 0.35);
    blend(o, a, b, t);
    // Juntas finas: horizontales cada 0,60 m y verticales cada 1,20 m.
    const e = Math.min(u, 1 - u, v % 0.5, 0.5 - (v % 0.5));
    const g = 1 - smoothstep(joint * 0.55, joint * 1.2, e);
    o.r = mix(o.r, 150, g);
    o.g = mix(o.g, 136, g);
    o.b = mix(o.b, 120, g);
    o.h = -g * 1.4 + fibre * 0.22 + grain * 0.25 + cloud * 0.2;
    o.ro = 1 + fibre * 0.05 + cloud * 0.15 + g * 0.3;
  });
}

/** Encimera gris claro moteada (media ≈ #CDCAC6): áridos de varios tamaños bajo un pulido mate. */
function speckle(size: number): Surface {
  return surface(size, true, (u, v, o) => {
    const c1 = worley(u, v, 150, 61);
    const c2 = worley(u, v, 70, 62);
    const cloud = fbm(u, v, 4, 4, 3, 63) - 0.5;
    let k = 206 + cloud * 12 + (c1.id - 0.5) * 12;
    let warm = 0;
    if (c1.id > 0.86 && c1.f1 < 0.42) k -= 46 * (1 - c1.f1);
    if (c1.id < 0.1 && c1.f1 < 0.45) k += 26;
    if (c2.id > 0.93 && c2.f1 < 0.3) k -= 62;
    if (c2.id < 0.06 && c2.f1 < 0.34) warm = 10;
    o.r = k + warm;
    o.g = k - 3;
    o.b = k - 7 - warm;
    o.h = cloud * 0.4;
    o.ro = 1 + (c1.id - 0.5) * 0.25 + cloud * 0.3;
  });
}

/** Porcelánico de la terraza: piezas de 60 × 60 cm con textura antideslizante. */
function terraceTile(size: number): Surface {
  const joint = Math.max(0.002, 1.1 / size);
  return surface(size, true, (u, v, o) => {
    const i = u < 0.5 ? 0 : 1;
    const j = v < 0.5 ? 0 : 1;
    const s = 1500 + i * 30 + j * 60;
    const cloud = fbm(u, v, 5, 5, 5, s);
    const grit = noise(u * 260, v * 260, 260, 260, 1501);
    const k = 198 + (hash(i, j, 9) - 0.5) * 12 + (cloud - 0.5) * 46 + (grit - 0.5) * 16;
    const e = Math.min(u % 0.5, 0.5 - (u % 0.5), v % 0.5, 0.5 - (v % 0.5));
    const g = 1 - smoothstep(joint * 0.6, joint * 1.3, e);
    o.r = mix(k + 4, 152, g);
    o.g = mix(k - 4, 143, g);
    o.b = mix(k - 17, 130, g);
    o.h = -g * 1.6 + (grit - 0.5) * 0.7 + (cloud - 0.5) * 0.6;
    o.ro = 1 + (cloud - 0.5) * 0.3;
  });
}

/** Pintura mate a rodillo: solo relieve, para no alterar el color obligatorio. */
function plaster(size: number): Surface {
  return surface(size, false, (u, v, o) => {
    const wx = (fbm(u, v, 30, 30, 2, 1604) - 0.5) * 0.012;
    const n1 = fbm(u + wx, v - wx, 118, 118, 2, 1601);
    const n2 = noise(u * 310, v * 310, 310, 310, 1602);
    const big = fbm(u, v, 3, 3, 3, 1603) - 0.5;
    o.h = smoothstep(0.3, 0.85, n1) * 0.5 + n2 * 0.22 + big * 1.6;
    o.ro = 1 + big * 0.16 + (n1 - 0.5) * 0.08;
  });
}

/** Hormigón y fibrocemento (gris claro, se tiñe). */
function cement(size: number): Surface {
  return surface(size, true, (u, v, o) => {
    const cloud = fbm(u, v, 4, 4, 5, 1701);
    const pit = smoothstep(0.84, 0.95, noise(u * 70, v * 70, 70, 70, 1702));
    const k = 236 + (cloud - 0.5) * 62 - pit * 46;
    o.r = o.g = o.b = Math.min(255, k);
    o.h = (cloud - 0.5) * 1.4 - pit * 1.3;
    o.ro = 1 + (cloud - 0.5) * 0.3;
  });
}

// ── Tejidos y cuero (en gris claro: se tiñen con el color del material) ───

/** Tafetán: hilos que pasan por encima y por debajo, con grosor irregular (lino). */
function linen(size: number): Surface {
  const n = Math.round(size / 8) * 2;
  return surface(size, true, (u, v, o) => {
    const wob = (fbm(u, v, 9, 9, 2, 1801) - 0.5) * 0.9;
    const x = u * n + wob;
    const y = v * n - wob;
    const i = Math.floor(x);
    const j = Math.floor(y);
    const fx = x - i - 0.5;
    const fy = y - j - 0.5;
    const tw = hash(((i % n) + n) % n, 1, 1802);
    const tf = hash(((j % n) + n) % n, 2, 1803);
    const over = (i + j) % 2 === 0;
    const across = over ? fx : fy;
    const along = over ? fy : fx;
    const th = over ? tw : tf;
    const w = 0.45 + th * 0.08;
    const body = Math.max(0, 1 - (across / w) * (across / w));
    const h = Math.sqrt(body) * (0.72 + 0.28 * Math.cos(along * Math.PI));
    const slub = smoothstep(0.7, 0.95, noise(over ? u * n : u * 14, over ? v * 14 : v * n, over ? n : 14, over ? 14 : n, over ? 1804 : 1805));
    const fiber = hash(Math.floor(u * size), Math.floor(v * size), 1806) - 0.5;
    const k = 0.66 + h * 0.32 + (th - 0.5) * 0.05 + slub * 0.035 + fiber * 0.08;
    o.r = o.g = o.b = 255 * clamp01(k);
    o.h = h * (1.5 + slub * 0.6);
    o.ro = 1.02 - h * 0.06;
  });
}

/** Yute trenzado grueso, con fibras sueltas. */
function jute(size: number): Surface {
  const n = 26;
  return surface(size, true, (u, v, o) => {
    const wob = (fbm(u, v, 5, 5, 2, 1901) - 0.5) * 0.5;
    const x = u * n + wob;
    const y = v * n + wob;
    const i = Math.floor(x);
    const j = Math.floor(y);
    const over = (i + j) % 2 === 0;
    const fx = x - i - 0.5;
    const fy = y - j - 0.5;
    const across = over ? fy : fx;
    const along = over ? fx : fy;
    const tone = hash(((i % n) + n) % n, ((j % n) + n) % n, 1902);
    const h = Math.sqrt(Math.max(0, 1 - across * across * 4.4)) * (0.7 + 0.3 * Math.cos(along * Math.PI));
    // Torsión del cordón: líneas diagonales a lo largo del hilo.
    const twist = 0.5 + 0.5 * Math.sin((along * 5 + across * 3) * Math.PI * 2);
    const fiber = noise(u * 210, v * 210, 210, 210, 1903);
    const k = 0.52 + h * 0.42 + (tone - 0.5) * 0.2 + (twist - 0.5) * 0.12 + (fiber - 0.5) * 0.16;
    o.r = 255 * clamp01(k + 0.02);
    o.g = 255 * clamp01(k);
    o.b = 255 * clamp01(k - 0.04);
    o.h = h * 4 + twist * 0.6 + fiber * 0.7;
  });
}

/** Lana bouclé: rizos apretados de tamaños distintos. */
function boucle(size: number): Surface {
  return surface(size, true, (u, v, o) => {
    const wx = (fbm(u, v, 12, 12, 2, 2001) - 0.5) * 0.03;
    const wy = (fbm(u, v, 12, 12, 2, 2002) - 0.5) * 0.03;
    const c = worley(u + wx, v + wy, 34, 2003);
    const s = worley(u - wy, v + wx, 62, 2004);
    const curl = 0.5 + 0.5 * Math.sin(c.f1 * 15 + c.id * 6.28);
    const ball = Math.sqrt(Math.max(0, 1 - c.f1 * c.f1 * 1.5));
    const h = ball * 0.7 + curl * 0.22 + (1 - s.f1) * 0.2;
    const k = 0.76 + h * 0.2 + (c.id - 0.5) * 0.03;
    o.r = o.g = o.b = 255 * clamp01(k);
    o.h = h * 5;
  });
}

/** Cuero: grano irregular con arrugas finas. */
function leather(size: number): Surface {
  return surface(size, true, (u, v, o) => {
    const wx = (fbm(u, v, 8, 8, 3, 2101) - 0.5) * 0.05;
    const c = worley(u + wx, v - wx, 112, 2102);
    const crease = 1 - smoothstep(0.02, 0.3, c.f2 - c.f1);
    const cloud = fbm(u, v, 3, 3, 4, 2103) - 0.5;
    const k = 0.94 + cloud * 0.3 - crease * 0.16;
    o.r = 255 * clamp01(k);
    o.g = 255 * clamp01(k - Math.max(0, -cloud) * 0.1);
    o.b = 255 * clamp01(k - Math.max(0, -cloud) * 0.16);
    o.h = -crease * 1.1 + (c.id - 0.5) * 0.25;
    o.ro = 0.95 + crease * 0.25 + cloud * 0.6;
  });
}

/** Pelo corto de lana para alfombras: solo relieve. */
function pile(size: number): Surface {
  return surface(size, false, (u, v, o) => {
    const c = worley(u, v, 46, 2201);
    const n = noise(u * 170, v * 170, 170, 170, 2202);
    o.h = Math.sqrt(Math.max(0, 1 - c.f1 * c.f1 * 1.3)) * 3.2 + n * 1.2;
  });
}

// ── Alfombra de lana con cenefa ───────────────────────────────────────────
function rugWool(size: number) {
  const { c, ctx } = makeCanvas(size);
  const img = ctx.createImageData(size, size);
  for (let j = 0, k = 0; j < size; j++) {
    for (let i = 0; i < size; i++, k += 4) {
      const u = i / size;
      const v = j / size;
      // «Abrash»: variación de tinte por pasadas, típica de la lana tejida a mano.
      const band = fbm(u, v, 2, 26, 3, 2301) - 0.5;
      const n = hash(i, j, 2302) - 0.5;
      const t = band * 16 + n * 15;
      img.data[k] = 227 + t;
      img.data[k + 1] = 218 + t;
      img.data[k + 2] = 202 + t;
      img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const band = (inset: number, width: number, color: string, alpha: number) => {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.strokeRect(inset, inset, size - inset * 2, size - inset * 2);
    ctx.globalAlpha = 1;
  };
  band(size * 0.035, size * 0.03, '#c9b998', 0.6);
  band(size * 0.07, size * 0.006, '#4b423b', 0.75);
  band(size * 0.085, size * 0.004, '#b07253', 0.8);
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = '#9c8a72';
  ctx.lineWidth = size * 0.006;
  for (let k = 0; k < 4; k++) {
    ctx.beginPath();
    ctx.arc(size / 2, size * 0.62, size * (0.08 + k * 0.05), Math.PI, 0);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return c;
}

/** Alfombra de pelo largo: fondo marfil y rombos irregulares a línea, anudados a mano. Proporción 2,7 × 1,9. */
function rugBerber(size: number) {
  const W = Math.round(size * 1.5);
  const H = Math.round((W * 1.9) / 2.7);
  const { c, ctx } = makeCanvas(W, H);
  const rnd = mulberry32(2501);
  const img = ctx.createImageData(W, H);
  for (let j = 0, k = 0; j < H; j++) {
    for (let i = 0; i < W; i++, k += 4) {
      const t = (fbm(i / W, j / H, 5, 4, 4, 2502) - 0.5) * 26 + (hash(i, j, 2503) - 0.5) * 20;
      img.data[k] = 236 + t;
      img.data[k + 1] = 227 + t;
      img.data[k + 2] = 209 + t;
      img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  // Cada línea se «anuda» con mechones cortos, así que el borde queda irregular.
  const knots = (x0: number, y0: number, x1: number, y1: number, width: number, cols: string[]) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const phase = rnd() * 6;
    for (let s = 0; s < len; s += W * 0.0016) {
      const t = s / len;
      const wob = Math.sin(t * 9 + phase) * W * 0.0025;
      const x = x0 + (x1 - x0) * t + wob + (rnd() - 0.5) * width;
      const y = y0 + (y1 - y0) * t + wob + (rnd() - 0.5) * width;
      const a = rnd() * Math.PI;
      const L = W * 0.006;
      ctx.globalAlpha = 0.55 + rnd() * 0.4;
      ctx.strokeStyle = cols[Math.floor(rnd() * cols.length)];
      ctx.lineWidth = W * 0.0028;
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(a) * L, y - Math.sin(a) * L);
      ctx.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };
  const dark = ['#3a322b', '#4a4037', '#2f2924'];
  const clay = ['#b0694a', '#a65f42', '#bd7856'];
  const nx = 4;
  const ny = 3;
  const cw = W / nx;
  const ch = H / ny;
  const line = W * 0.0075;
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      const x = (i + 0.5) * cw;
      const y = (j + 0.5) * ch;
      const diamond = (k: number, width: number, cols: string[]) => {
        const p: [number, number][] = [[x, y - (ch / 2) * k], [x + (cw / 2) * k, y], [x, y + (ch / 2) * k], [x - (cw / 2) * k, y]];
        p.forEach((a, n) => knots(a[0], a[1], p[(n + 1) % 4][0], p[(n + 1) % 4][1], width, cols));
      };
      diamond(1, line, dark);
      if ((i + j) % 2 === 0) diamond(0.28, line * 0.8, clay);
    }
  }
  return c;
}

// ── Láminas decorativas (obra propia, generada) ───────────────────────────
function paper(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const rnd = mulberry32(seed);
  ctx.fillStyle = '#efe8dc';
  ctx.fillRect(0, 0, w, h);
  specks(ctx, w, h, rnd, w * 6, ['#d9cfbf', '#fbf7f0'], 1, 1.6, 0.2, 0.5);
  return rnd;
}

function brushLine(ctx: CanvasRenderingContext2D, rnd: () => number, x0: number, y0: number, x1: number, y1: number, width: number, color: string) {
  for (let k = 0; k < 18; k++) {
    ctx.beginPath();
    const off = (rnd() - 0.5) * width;
    ctx.moveTo(x0, y0 + off);
    ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + off + (rnd() - 0.5) * width * 0.6, x1, y1 + off * 0.6);
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.18 + rnd() * 0.3;
    ctx.lineWidth = 1 + rnd() * (width / 4);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Pinceles para pintar formas con brochazos cargados (coordenadas 0..1 en `shape`, píxeles en `box`). */
function painter(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const rnd = mulberry32(seed);
  const shade = (hex: string, k: number) => {
    const n = parseInt(hex.slice(1), 16);
    const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + k)));
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
  };
  /** Rellena una forma con brochazos largos y cargados, siguiendo un ángulo. */
  const paint = (path: Path2D, color: string, angle: number, box: [number, number, number, number], body = 1) => {
    const [x0, y0, x1, y1] = box;
    ctx.save();
    ctx.clip(path);
    ctx.globalAlpha = body;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    const n = Math.round(((x1 - x0) * (y1 - y0)) / 420);
    ctx.lineCap = 'round';
    for (let k = 0; k < n; k++) {
      const x = x0 + rnd() * (x1 - x0);
      const y = y0 + rnd() * (y1 - y0);
      const a = angle + (rnd() - 0.5) * 0.35;
      const L = 30 + rnd() * 120;
      ctx.globalAlpha = 0.1 + rnd() * 0.25;
      ctx.strokeStyle = shade(color, (rnd() - 0.5) * 46);
      ctx.lineWidth = 1 + rnd() * 9;
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(a) * L, y - Math.sin(a) * L);
      ctx.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  };
  const shape = (pts: [number, number][]) => {
    const p = new Path2D();
    const at = (i: number) => pts[(i + pts.length) % pts.length];
    const mid = (a: [number, number], b: [number, number]): [number, number] => [((a[0] + b[0]) / 2) * w, ((a[1] + b[1]) / 2) * h];
    p.moveTo(...mid(at(-1), at(0)));
    pts.forEach((q, i) => p.quadraticCurveTo(q[0] * w, q[1] * h, ...mid(q, at(i + 1))));
    p.closePath();
    return p;
  };
  const ground = (color: string, angle = 0.1) => {
    const p = new Path2D();
    p.rect(0, 0, w, h);
    paint(p, color, angle, [0, 0, w, h]);
  };
  const disc = (x: number, y: number, r: number, color: string, angle = 0.7) => {
    const p = new Path2D();
    p.arc(x * w, y * h, r * w, 0, Math.PI * 2);
    paint(p, color, angle, [(x - r) * w, y * h - r * w, (x + r) * w, y * h + r * w]);
  };
  const block = (x0: number, y0: number, x1: number, y1: number, color: string, angle = 0) => {
    // Bordes un poco irregulares, como a brocha.
    const p = new Path2D();
    const j = () => (rnd() - 0.5) * 0.012;
    p.moveTo((x0 + j()) * w, (y0 + j()) * h);
    p.lineTo((x1 + j()) * w, (y0 + j()) * h);
    p.lineTo((x1 + j()) * w, (y1 + j()) * h);
    p.lineTo((x0 + j()) * w, (y1 + j()) * h);
    p.closePath();
    paint(p, color, angle, [x0 * w, y0 * h, x1 * w, y1 * h]);
  };
  return { rnd, paint, shape, ground, disc, block };
}

/** Serie de siete pinturas para el pasillo de la entrada (obra propia, generada). */
function galleryPiece(ctx: CanvasRenderingContext2D, w: number, h: number, n: number) {
  const { rnd, paint, shape, ground, disc, block } = painter(ctx, w, h, 2700 + n);
  const all: [number, number, number, number] = [0, 0, w, h];
  const stroke = (color: string, width: number, path: () => void) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let k = 0; k < 14; k++) {
      ctx.save();
      ctx.translate((rnd() - 0.5) * width * 0.5, (rnd() - 0.5) * width * 0.5);
      ctx.globalAlpha = 0.35 + rnd() * 0.4;
      ctx.strokeStyle = color;
      ctx.lineWidth = width * (0.35 + rnd() * 0.4);
      ctx.beginPath();
      path();
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  };
  if (n === 0) {
    // Dunas al atardecer
    ground('#e6c7a0', 0.02);
    disc(0.64, 0.27, 0.13, '#d4693f');
    paint(shape([[-0.2, 0.5], [0.3, 0.42], [0.6, 0.56], [1.2, 0.44], [1.2, 1.2], [-0.2, 1.2]]), '#cf8f5f', 0.15, all);
    paint(shape([[-0.2, 0.7], [0.35, 0.74], [0.7, 0.58], [1.2, 0.7], [1.2, 1.2], [-0.2, 1.2]]), '#a9583a', -0.15, all);
    paint(shape([[-0.2, 0.86], [0.4, 0.8], [0.8, 0.9], [1.2, 0.84], [1.2, 1.2], [-0.2, 1.2]]), '#4a2c25', 0.1, all);
  } else if (n === 1) {
    // Arcos en negro y arena
    ground('#ece3d2');
    for (let k = 0; k < 4; k++) {
      const r = 0.4 - k * 0.095;
      const p = new Path2D();
      p.moveTo((0.5 - r) * w, 0.9 * h);
      p.lineTo((0.5 - r) * w, 0.5 * h);
      p.arc(0.5 * w, 0.5 * h, r * w, Math.PI, 0);
      p.lineTo((0.5 + r) * w, 0.9 * h);
      p.closePath();
      paint(p, ['#25262a', '#e3d3b6', '#b4623f', '#ece3d2'][k], 1.5, all);
    }
  } else if (n === 2) {
    // Noche azul
    ground('#2c4350', 0.05);
    paint(shape([[-0.2, 0.62], [0.3, 0.55], [0.7, 0.66], [1.2, 0.58], [1.2, 1.2], [-0.2, 1.2]]), '#1c2b35', 0.08, all);
    disc(0.36, 0.28, 0.17, '#e9dfc6');
    for (let k = 0; k < 26; k++) {
      const y = h * (0.66 + rnd() * 0.3);
      ctx.globalAlpha = 0.25 + rnd() * 0.4;
      ctx.fillStyle = '#d9cfb4';
      const L = w * (0.03 + rnd() * 0.16);
      ctx.fillRect(w * 0.36 - L / 2 + (rnd() - 0.5) * w * 0.12, y, L, 2 + rnd() * 2);
    }
    ctx.globalAlpha = 1;
  } else if (n === 3) {
    // Bloques
    ground('#eadfca');
    block(0.12, 0.1, 0.56, 0.42, '#cf9a3f', 0.1);
    block(0.6, 0.1, 0.88, 0.62, '#2f4a55', 1.5);
    block(0.12, 0.46, 0.56, 0.9, '#b4623f', 1.4);
    block(0.6, 0.66, 0.88, 0.9, '#7f8d6c', 0);
    disc(0.34, 0.68, 0.12, '#eadfca');
  } else if (n === 4) {
    // Gesto a tinta
    ground('#efe8da');
    disc(0.66, 0.3, 0.12, '#c2512f');
    stroke('#1f1f22', w * 0.1, () => {
      ctx.moveTo(w * 0.2, h * 0.78);
      ctx.bezierCurveTo(w * 0.1, h * 0.3, w * 0.55, h * 0.25, w * 0.5, h * 0.55);
      ctx.bezierCurveTo(w * 0.46, h * 0.8, w * 0.76, h * 0.85, w * 0.82, h * 0.58);
    });
  } else if (n === 5) {
    // Hojas recortadas
    ground('#d9b48a', 0.8);
    const leafAt = (x: number, y: number, L: number, a: number, color: string) => {
      const p = new Path2D();
      const at = (u: number, v: number): [number, number] => [x * w + (Math.cos(a) * u - Math.sin(a) * v) * L * w, y * h + (Math.sin(a) * u + Math.cos(a) * v) * L * w];
      p.moveTo(...at(0, 0));
      p.quadraticCurveTo(...at(0.45, 0.38), ...at(1, 0));
      p.quadraticCurveTo(...at(0.45, -0.38), ...at(0, 0));
      paint(p, color, a, all);
    };
    for (let k = 0; k < 5; k++) {
      leafAt(0.5, 0.86 - k * 0.14, 0.4 - k * 0.035, -0.55, k % 2 ? '#4f6349' : '#2f463b');
      leafAt(0.5, 0.86 - k * 0.14, 0.4 - k * 0.035, Math.PI + 0.55, k % 2 ? '#2f463b' : '#4f6349');
    }
    leafAt(0.5, 0.26, 0.3, -Math.PI / 2, '#4f6349');
    stroke('#26332a', w * 0.014, () => {
      ctx.moveTo(w * 0.5, h * 0.94);
      ctx.lineTo(w * 0.5, h * 0.24);
    });
  } else if (n === 6) {
    // Equilibrio
    ground('#e9dfcc');
    block(-0.05, 0.8, 1.05, 1.05, '#8c9a78', 0);
    disc(0.46, 0.62, 0.24, '#b4623f');
    disc(0.6, 0.37, 0.14, '#25262a');
    disc(0.48, 0.2, 0.08, '#cf9a3f');
  } else {
    // Luna sobre colinas: tonos suaves para el dormitorio
    ground('#d8c3a4', 0.04);
    disc(0.58, 0.3, 0.15, '#f2e8d4');
    paint(shape([[-0.2, 0.6], [0.25, 0.5], [0.55, 0.6], [0.85, 0.52], [1.2, 0.58], [1.2, 1.2], [-0.2, 1.2]]), '#a9ae8e', 0.12, all);
    paint(shape([[-0.2, 0.76], [0.3, 0.68], [0.7, 0.8], [1.2, 0.7], [1.2, 1.2], [-0.2, 1.2]]), '#6f7d5e', -0.1, all);
    paint(shape([[-0.2, 0.9], [0.45, 0.84], [1.2, 0.92], [1.2, 1.2], [-0.2, 1.2]]), '#3c4a3a', 0.06, all);
    stroke('#26272a', w * 0.008, () => {
      ctx.moveTo(w * 0.2, h * 0.16);
      ctx.bezierCurveTo(w * 0.32, h * 0.12, w * 0.4, h * 0.2, w * 0.5, h * 0.15);
    });
  }
}

/** Pintura abstracta de gran formato: masas de color a espátula, en la paleta de la casa. */
function bigPainting(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const { rnd, paint, shape } = painter(ctx, w, h, 2610);
  const all: [number, number, number, number] = [0, 0, w, h];
  const ground = new Path2D();
  ground.rect(0, 0, w, h);
  paint(ground, '#e9dfcc', 0.1, all);
  paint(shape([[-0.1, 0.62], [0.2, 0.7], [0.5, 0.66], [0.8, 0.74], [1.1, 0.68], [1.1, 1.15], [-0.1, 1.15]]), '#cdb99a', 0.03, [0, h * 0.6, w, h]);
  paint(shape([[0.05, 0.16], [0.3, 0.02], [0.5, 0.18], [0.47, 0.5], [0.4, 0.8], [0.16, 0.86], [0.02, 0.56]]), '#b4623f', 1.25, [0, 0, w * 0.52, h * 0.9]);
  paint(shape([[0.36, 0.5], [0.62, 0.42], [0.84, 0.56], [0.8, 0.86], [0.55, 0.96], [0.33, 0.84]]), '#7f8d6c', 0.35, [w * 0.3, h * 0.38, w * 0.86, h]);
  const sun = new Path2D();
  sun.arc(w * 0.75, h * 0.27, h * 0.165, 0, Math.PI * 2);
  paint(sun, '#d2a046', 0.7, [w * 0.6, h * 0.08, w * 0.9, h * 0.46]);
  paint(shape([[0.44, 0.34], [0.56, 0.3], [0.6, 0.55], [0.53, 0.82], [0.43, 0.8], [0.47, 0.56]]), '#26272a', 1.45, [w * 0.4, h * 0.26, w * 0.62, h * 0.86]);
  paint(shape([[0.84, 0.62], [0.98, 0.58], [1.06, 0.8], [0.94, 0.95], [0.82, 0.84]]), '#2f4a55', 1.0, [w * 0.78, h * 0.55, w, h]);
  // Trazo gestual y raspados de espátula
  ctx.lineCap = 'round';
  for (let k = 0; k < 26; k++) {
    const o = (rnd() - 0.5) * 22;
    ctx.globalAlpha = 0.25 + rnd() * 0.4;
    ctx.strokeStyle = rnd() < 0.85 ? '#f4ecdc' : '#cbbda3';
    ctx.lineWidth = 1 + rnd() * 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.1 + o, h * 0.9 + o * 0.5);
    ctx.bezierCurveTo(w * 0.28, h * 0.5 + o, w * 0.52, h * 1.0 + o, w * (0.9 + rnd() * 0.03), h * 0.48 + o);
    ctx.stroke();
  }
  for (let k = 0; k < 240; k++) {
    const x = rnd() * w;
    const y = rnd() * h;
    ctx.globalAlpha = 0.08 + rnd() * 0.16;
    ctx.strokeStyle = rnd() < 0.6 ? '#fbf4e6' : '#3a322a';
    ctx.lineWidth = 0.8 + rnd() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rnd() - 0.3) * 90, y + (rnd() - 0.5) * 60);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function art(variant: number) {
  const dims: [number, number][] = [
    [384, 538],
    [384, 538],
    [576, 384],
    [768, 320],
    [1024, 576],
    [420, 682],
    [480, 480],
    [732, 480],
    [320, 694],
    [480, 480],
    [320, 440],
    [360, 360],
    [1280, 960],
    // Cuadros de galería (50 × 70 cm): uno por cada clave a partir de la 13.
    ...ART_KEYS.slice(13).map((): [number, number] => [480, 720]),
  ];
  const [w, h] = dims[variant] ?? [480, 720];
  const { c, ctx } = makeCanvas(w, h);
  const rnd = paper(ctx, w, h, 100 + variant);
  if (variant === 0) {
    ctx.fillStyle = '#b5714f';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.38, w * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8e9a78';
    ctx.beginPath();
    ctx.arc(w * 0.62, h * 0.72, w * 0.16, Math.PI, 0);
    ctx.fill();
    brushLine(ctx, rnd, w * 0.15, h * 0.72, w * 0.85, h * 0.7, 14, '#1f1e1c');
  } else if (variant === 1) {
    const hills = ['#cdb89a', '#8e9a78', '#6f6a5f'];
    hills.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, h);
      const base = h * (0.55 + i * 0.12);
      for (let x = 0; x <= w; x += 8) ctx.lineTo(x, base - Math.sin((x / w) * Math.PI * (1.2 + i * 0.4) + i) * h * 0.08);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    });
    ctx.fillStyle = '#c9a35a';
    ctx.beginPath();
    ctx.arc(w * 0.7, h * 0.25, w * 0.08, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 2) {
    const cols = ['#b5714f', '#c9a35a', '#8e9a78'];
    cols.forEach((col, i) => {
      const cx = w * (0.3 + i * 0.2);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.09, h * 0.8);
      ctx.lineTo(cx - w * 0.09, h * 0.45);
      ctx.arc(cx, h * 0.45, w * 0.09, Math.PI, 0);
      ctx.lineTo(cx + w * 0.09, h * 0.8);
      ctx.closePath();
      ctx.fill();
    });
    brushLine(ctx, rnd, w * 0.12, h * 0.84, w * 0.88, h * 0.84, 6, '#1f1e1c');
  } else if (variant === 4) {
    // Paisaje brumoso, con paspartú pintado como el de los demás cuadros.
    const mx = w * 0.055;
    ctx.save();
    ctx.beginPath();
    ctx.rect(mx, mx, w - mx * 2, h - mx * 2);
    ctx.clip();
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#d9cdb8');
    sky.addColorStop(0.5, '#eadcc3');
    sky.addColorStop(1, '#d6c3a3');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d99a6c';
    ctx.beginPath();
    ctx.arc(w * 0.68, h * 0.34, h * 0.07, 0, Math.PI * 2);
    ctx.fill();
    ['#c3bda6', '#a9ab90', '#8b9478', '#6c775f', '#4f594a'].forEach((col, i) => {
      const base = h * (0.46 + i * 0.1);
      const g = ctx.createLinearGradient(0, base - h * 0.1, 0, base + h * 0.22);
      g.addColorStop(0, col);
      g.addColorStop(1, '#dccfb5');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 4) ctx.lineTo(x, base - (fbm(x / w, i * 0.19 + 0.05, 3 + i, 4, 4, 2400 + i) - 0.5) * h * (0.42 - i * 0.04));
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    });
    // Pinceladas
    for (let k = 0; k < 2600; k++) {
      const x = rnd() * w;
      const y = rnd() * h;
      ctx.globalAlpha = 0.03 + rnd() * 0.05;
      ctx.strokeStyle = rnd() < 0.5 ? '#fff6e2' : '#5c5140';
      ctx.lineWidth = 1 + rnd() * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 14 + rnd() * 34, y + (rnd() - 0.5) * 5);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  } else if (variant === 5) {
    // Rama de olivo
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#6b5a45';
    ctx.lineWidth = 4;
    const at = (t: number): [number, number] => [w * (0.42 + 0.2 * Math.sin(t * 2.4)), h * (0.92 - t * 0.8)];
    ctx.beginPath();
    for (let t = 0; t <= 1.001; t += 0.04) ctx.lineTo(...at(t));
    ctx.stroke();
    for (let k = 0; k < 24; k++) {
      const [x, y] = at(0.14 + (k / 24) * 0.86);
      const sd = k % 2 ? 1 : -1;
      const L = w * (0.2 - (k / 24) * 0.08);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(sd * (0.75 + rnd() * 0.4) - Math.PI / 2);
      ctx.fillStyle = ['#7d8a68', '#6a7757', '#95a07e'][k % 3];
      ctx.beginPath();
      ctx.ellipse(L * 0.55, 0, L * 0.5, L * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (variant === 6) {
    // Piedras en equilibrio
    (
      [
        [0.5, 0.76, 0.27, 0.085, '#8c8173'],
        [0.47, 0.61, 0.2, 0.072, '#b9a88f'],
        [0.53, 0.48, 0.145, 0.06, '#6f6a5f'],
        [0.49, 0.375, 0.09, 0.048, '#c79a78'],
      ] as const
    ).forEach(([x, y, rx, ry, col], i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(w * x, h * y, w * rx, h * ry, (i % 2 ? 1 : -1) * 0.04, 0, Math.PI * 2);
      ctx.fill();
    });
    brushLine(ctx, rnd, w * 0.14, h * 0.855, w * 0.86, h * 0.85, 6, '#4a4037');
  } else if (variant === 7) {
    // Mar en calma
    ctx.fillStyle = '#e8d6ba';
    ctx.fillRect(0, 0, w, h * 0.56);
    ctx.fillStyle = '#c98a63';
    ctx.beginPath();
    ctx.arc(w * 0.34, h * 0.5, h * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8d9a94';
    ctx.fillRect(0, h * 0.56, w, h * 0.44);
    for (let k = 0; k < 190; k++) {
      const y = h * (0.575 + 0.42 * rnd());
      const L = 20 + rnd() * 90;
      ctx.globalAlpha = 0.15 + rnd() * 0.25;
      ctx.fillStyle = rnd() < 0.5 ? '#d9d2bf' : '#6c7a76';
      ctx.fillRect(rnd() * w - L / 2, y, L, 1.5 + rnd() * 2);
    }
    ctx.globalAlpha = 1;
  } else if (variant === 8) {
    // Jarrón a línea, con tres tallos
    ctx.strokeStyle = '#3a332b';
    ctx.lineWidth = 4;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w * 0.42, h * 0.56);
    ctx.bezierCurveTo(w * 0.44, h * 0.64, w * 0.2, h * 0.68, w * 0.24, h * 0.79);
    ctx.bezierCurveTo(w * 0.27, h * 0.88, w * 0.73, h * 0.88, w * 0.76, h * 0.79);
    ctx.bezierCurveTo(w * 0.8, h * 0.68, w * 0.56, h * 0.64, w * 0.58, h * 0.56);
    ctx.closePath();
    ctx.fillStyle = '#cdb497';
    ctx.fill();
    ctx.stroke();
    ([[0.28, 0.2], [0.52, 0.12], [0.74, 0.25]] as const).forEach(([x, y], i) => {
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h * 0.56);
      ctx.quadraticCurveTo(w * 0.5, h * 0.4, w * x, h * y);
      ctx.stroke();
      ctx.fillStyle = ['#b5714f', '#c9a35a', '#8e9a78'][i];
      ctx.beginPath();
      ctx.arc(w * x, h * y, w * 0.075, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (variant === 9) {
    // Semicírculos encajados
    (
      [
        [0.34, 0.5, 0, '#b5714f'],
        [0.66, 0.5, 1, '#8e9a78'],
        [0.34, 0.82, 1, '#4b443c'],
        [0.66, 0.82, 0, '#c9a97a'],
      ] as const
    ).forEach(([x, y, up, col]) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(w * x, h * (up ? y - 0.16 : y), w * 0.155, up ? 0 : Math.PI, up ? Math.PI : Math.PI * 2);
      ctx.closePath();
      ctx.fill();
    });
  } else if (variant === 10) {
    // Arcos concéntricos
    ['#b5714f', '#d9b98f', '#8e9a78', '#4b443c'].forEach((col, i) => {
      const r = w * (0.36 - i * 0.085);
      ctx.strokeStyle = col;
      ctx.lineWidth = w * 0.058;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - r, h * 0.8);
      ctx.lineTo(w * 0.5 - r, h * 0.48);
      ctx.arc(w * 0.5, h * 0.48, r, Math.PI, 0);
      ctx.lineTo(w * 0.5 + r, h * 0.8);
      ctx.stroke();
    });
  } else if (variant === 12) {
    bigPainting(ctx, w, h);
  } else if (variant >= 13) {
    galleryPiece(ctx, w, h, variant - 13);
  } else if (variant === 11) {
    // Pinceladas horizontales
    ['#4b443c', '#b5714f', '#8e9a78', '#c9a35a'].forEach((col, i) => brushLine(ctx, rnd, w * (0.18 + (i % 2) * 0.08), h * (0.28 + i * 0.15), w * (0.8 - (i % 3) * 0.07), h * (0.27 + i * 0.15), 26, col));
  } else {
    // Ensō (círculo zen) a pincel + sello
    const cx = w * 0.5;
    const cy = h * 0.5;
    const r = h * 0.32;
    for (let k = 0; k < 40; k++) {
      ctx.beginPath();
      const start = -1.2 + rnd() * 0.1;
      const end = start + Math.PI * 1.75 + rnd() * 0.2;
      ctx.arc(cx + (rnd() - 0.5) * 4, cy + (rnd() - 0.5) * 4, r + (rnd() - 0.5) * 10, start, end);
      ctx.strokeStyle = '#1f1e1c';
      ctx.globalAlpha = 0.08 + rnd() * 0.12;
      ctx.lineWidth = 2 + rnd() * 6;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#a3473a';
    ctx.fillRect(w * 0.78, h * 0.68, h * 0.08, h * 0.08);
  }
  return c;
}

// ── API ──────────────────────────────────────────────────────────────────

/** Superficies con relieve. `scale` multiplica la resolución base del dispositivo. */
const SURFACES: { key: DetailKey; color?: TextureKey; scale: number; build: (s: number) => Surface }[] = [
  { key: 'oak', color: 'oak', scale: 2, build: oak },
  { key: 'stone', color: 'stone', scale: 1, build: stone },
  { key: 'speckle', color: 'speckle', scale: 1, build: speckle },
  { key: 'sandstone', color: 'sandstone', scale: 1, build: sandstone },
  { key: 'grain', color: 'grain', scale: 1, build: (s) => veneer(s, 'oak') },
  { key: 'walnut', color: 'walnut', scale: 1, build: (s) => veneer(s, 'walnut') },
  { key: 'plaster', scale: 0.5, build: plaster },
  { key: 'linen', color: 'linen', scale: 0.5, build: linen },
  { key: 'boucle', color: 'boucle', scale: 0.5, build: boucle },
  { key: 'leather', color: 'leather', scale: 0.5, build: leather },
  { key: 'jute', color: 'jute', scale: 0.5, build: jute },
  { key: 'pile', scale: 0.5, build: pile },
  { key: 'terraceTile', color: 'terraceTile', scale: 1, build: terraceTile },
  { key: 'cement', color: 'cement', scale: 0.5, build: cement },
];

/** Imágenes sueltas (se ajustan a la pieza, sin repetirse). */
const PICTURES: [ExtraTextureKey, (s: number) => HTMLCanvasElement][] = [
  ['rugWool', rugWool],
  ['rugBerber', rugBerber],
  ...ART_KEYS.map((key, i): [ExtraTextureKey, () => HTMLCanvasElement] => [key, () => art(i)]),
];

function canvasTexture(key: AnyTextureKey, canvas: HTMLCanvasElement, repeat: boolean) {
  CANVASES[key] = canvas;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  TEX[key] = tex;
}

function detailTexture(key: DetailKey, s: Surface) {
  const tex = new THREE.DataTexture(s.detail, s.size, s.size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  DET[key] = tex;
}

let pending: Promise<void> | null = null;
let lastProgress = 0;
const listeners = new Set<(p: number) => void>();

/** Genera todas las texturas una sola vez (las llamadas repetidas comparten el mismo trabajo). */
export function generateTextures(size: number, onProgress: (p: number) => void): Promise<void> {
  listeners.add(onProgress);
  onProgress(lastProgress);
  if (!pending) pending = run(size);
  return pending.finally(() => listeners.delete(onProgress));
}

async function run(size: number): Promise<void> {
  const total = SURFACES.length + PICTURES.length;
  let done = 0;
  const step = async () => {
    lastProgress = ++done / total;
    listeners.forEach((fn) => fn(lastProgress));
    // Cede el hilo para que la pantalla de carga se actualice.
    await new Promise((r) => setTimeout(r, 0));
  };
  // Si una textura falla, se sigue con las demás: la casa se abre igual, con ese acabado liso.
  for (const { key, color, scale, build } of SURFACES) {
    try {
      const s = build(Math.min(2048, Math.max(256, size * scale)));
      if (color && s.canvas) canvasTexture(color, s.canvas, true);
      detailTexture(key, s);
    } catch (err) {
      console.error(`No se pudo generar la textura ${key}`, err);
    }
    await step();
  }
  for (const [key, build] of PICTURES) {
    try {
      canvasTexture(key, build(Math.max(512, size / 2)), false);
    } catch (err) {
      console.error(`No se pudo generar la imagen ${key}`, err);
    }
    await step();
  }
}
