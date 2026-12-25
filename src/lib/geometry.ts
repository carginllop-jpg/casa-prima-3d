import type { HomeData, Opening, Placement, Rect, RoomId, WallDef, WallLine } from '../data/types';
import { HEIGHTS } from '../data/common';

export type Vec2 = { x: number; y: number };

/** Plano (x, y, altura) → mundo three.js (x, altura, -y). */
export const toWorld = (x: number, y: number, h = 0): [number, number, number] => [x, h, -y];

export const rectW = (r: Rect) => r.x1 - r.x0;
export const rectD = (r: Rect) => r.y1 - r.y0;
export const rectCenter = (r: Rect): Vec2 => ({ x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2 });
export const rectArea = (r: Rect) => rectW(r) * rectD(r);

export function inRect(r: Rect, x: number, y: number, margin = 0): boolean {
  return x >= r.x0 - margin && x <= r.x1 + margin && y >= r.y0 - margin && y <= r.y1 + margin;
}

export function rectsOverlap(a: Rect, b: Rect, margin = 0): boolean {
  return a.x0 < b.x1 + margin && a.x1 > b.x0 - margin && a.y0 < b.y1 + margin && a.y1 > b.y0 - margin;
}

export function shrink(r: Rect, m: number): Rect {
  return { x0: r.x0 + m, y0: r.y0 + m, x1: r.x1 - m, y1: r.y1 - m };
}

export function boundsOf(rects: Rect[]): Rect {
  return rects.reduce(
    (acc, r) => ({ x0: Math.min(acc.x0, r.x0), y0: Math.min(acc.y0, r.y0), x1: Math.max(acc.x1, r.x1), y1: Math.max(acc.y1, r.y1) }),
    { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity },
  );
}

export function roomAt(home: HomeData, x: number, y: number): RoomId | null {
  // Primero estancias "cerradas": así los solapes de borde favorecen a la estancia pequeña.
  for (const id of home.roomOrder) {
    if (home.rooms[id]?.rects.some((r) => inRect(r, x, y))) return id;
  }
  return null;
}

export function roomBounds(home: HomeData, id: RoomId): Rect {
  return boundsOf(home.rooms[id]?.rects ?? []);
}

// ── Muros oblicuos y polígonos ─────────────────────────────────────────────

export type Poly = [number, number][];

/** Marco local de un muro oblicuo: dirección `d` de a → b y normal `nIn` hacia la vivienda. */
export function lineFrame(l: WallLine) {
  const dx = l.b[0] - l.a[0];
  const dy = l.b[1] - l.a[1];
  const L = Math.hypot(dx, dy);
  const d = { x: dx / L, y: dy / L };
  return { L, d, nIn: { x: -d.y, y: d.x } };
}

/** Coordenadas locales: u a lo largo de la cara interior y s hacia dentro (s < 0: muro o exterior). */
export function lineLocal(l: WallLine, x: number, y: number): { u: number; s: number } {
  const { d, nIn } = lineFrame(l);
  const px = x - l.a[0];
  const py = y - l.a[1];
  return { u: px * d.x + py * d.y, s: px * nIn.x + py * nIn.y };
}

/** Las cuatro esquinas en planta de un muro oblicuo. */
export function lineCorners(l: WallLine): Poly {
  const { nIn } = lineFrame(l);
  const t = l.thickness;
  return [l.a, l.b, [l.b[0] - nIn.x * t, l.b[1] - nIn.y * t], [l.a[0] - nIn.x * t, l.a[1] - nIn.y * t]];
}

export function circleHitsLineWall(l: WallLine, x: number, y: number, radius: number): boolean {
  const { L } = lineFrame(l);
  const { u, s } = lineLocal(l, x, y);
  const du = u - Math.max(0, Math.min(u, L));
  const ds = s - Math.max(-l.thickness, Math.min(s, 0));
  return du * du + ds * ds < radius * radius;
}

/** true si (x, y) está sobre el muro (con margen), sea recto u oblicuo. */
export function onWall(w: WallDef, x: number, y: number, margin = 0): boolean {
  if (!w.line) return inRect(w.rect, x, y, margin);
  const { L } = lineFrame(w.line);
  const { u, s } = lineLocal(w.line, x, y);
  return u >= -margin && u <= L + margin && s >= -w.line.thickness - margin && s <= margin;
}

export const rectPoly = (r: Rect): Poly => [
  [r.x0, r.y0],
  [r.x1, r.y0],
  [r.x1, r.y1],
  [r.x0, r.y1],
];

export function polyArea(p: Poly): number {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const [x0, y0] = p[i];
    const [x1, y1] = p[(i + 1) % p.length];
    a += x0 * y1 - x1 * y0;
  }
  return Math.abs(a) / 2;
}

/** Recorta un polígono y se queda con la parte en la que s ≥ offset respecto al muro oblicuo. */
function clipByLine(poly: Poly, l: WallLine, offset: number): Poly {
  const out: Poly = [];
  const f = (p: [number, number]) => lineLocal(l, p[0], p[1]).s - offset;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const fp = f(p);
    const fq = f(q);
    if (fp >= 0) out.push(p);
    if (fp >= 0 !== fq >= 0) {
      const t = fp / (fp - fq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return out;
}

/**
 * Polígono de un rectángulo recortado por los muros oblicuos que lo cruzan: por su cara interior
 * (suelos y techos de las estancias) o por la exterior (forjados y volumen del edificio).
 * Devuelve null si ningún muro oblicuo lo toca.
 */
export function clipRect(home: HomeData, r: Rect, face: 'interior' | 'exterior'): Poly | null {
  let poly: Poly | null = null;
  for (const w of home.walls) {
    if (!w.line || !rectsOverlap(r, w.rect)) continue;
    poly = clipByLine(poly ?? rectPoly(r), w.line, face === 'interior' ? 0 : -w.line.thickness);
  }
  return poly;
}

/** Polígonos de una estancia ya recortados por los muros oblicuos. */
export function roomPolys(home: HomeData, id: RoomId): Poly[] {
  return (home.rooms[id]?.rects ?? []).map((r) => clipRect(home, r, 'interior') ?? rectPoly(r));
}

// ── Muros ─────────────────────────────────────────────────────────────────

export const wallAxis = (w: WallDef): 'x' | 'y' => (rectW(w.rect) >= rectD(w.rect) ? 'x' : 'y');

export interface WallPiece {
  key: string;
  rect: Rect;
  h0: number;
  h1: number;
  /** Trozo situado sobre un hueco (dintel). */
  lintel: boolean;
}

/** Divide un muro en prismas macizos alrededor de sus huecos. Los muros oblicuos se tratan aparte (devuelve []). */
export function splitWall(wall: WallDef, height = wall.height ?? HEIGHTS.ceiling): WallPiece[] {
  if (wall.line) return [];
  const axis = wallAxis(wall);
  const r = wall.rect;
  const a0 = axis === 'x' ? r.x0 : r.y0;
  const a1 = axis === 'x' ? r.x1 : r.y1;
  const make = (from: number, to: number): Rect => (axis === 'x' ? { x0: from, x1: to, y0: r.y0, y1: r.y1 } : { x0: r.x0, x1: r.x1, y0: from, y1: to });
  const openings = [...(wall.openings ?? [])].sort((a, b) => a.from - b.from);
  const pieces: WallPiece[] = [];
  let cursor = a0;
  let i = 0;
  for (const o of openings) {
    if (o.from > cursor + 1e-4) pieces.push({ key: `${wall.id}-${i++}`, rect: make(cursor, o.from), h0: 0, h1: height, lintel: false });
    if (o.sill > 1e-4) pieces.push({ key: `${wall.id}-${i++}`, rect: make(o.from, o.to), h0: 0, h1: o.sill, lintel: false });
    if (o.head < height - 1e-4) pieces.push({ key: `${wall.id}-${i++}`, rect: make(o.from, o.to), h0: o.head, h1: height, lintel: true });
    cursor = o.to;
  }
  if (a1 > cursor + 1e-4) pieces.push({ key: `${wall.id}-${i++}`, rect: make(cursor, a1), h0: 0, h1: height, lintel: false });
  return pieces;
}

/** Rectángulo de planta que ocupa un hueco (atravesando el espesor del muro). */
export function openingRect(wall: WallDef, o: Opening): Rect {
  return wallAxis(wall) === 'x' ? { x0: o.from, x1: o.to, y0: wall.rect.y0, y1: wall.rect.y1 } : { x0: wall.rect.x0, x1: wall.rect.x1, y0: o.from, y1: o.to };
}

export const isPassable = (o: Opening) => o.kind === 'door' || o.kind === 'entry' || o.kind === 'slider' || o.kind === 'opening';

/** Barrido de una puerta abatible (cuadrado que contiene el cuarto de círculo). */
export function doorSwingRect(wall: WallDef, o: Opening): Rect | null {
  if (o.kind !== 'door' && o.kind !== 'entry') return null;
  const L = o.to - o.from;
  const s = o.swing ?? 1;
  if (wallAxis(wall) === 'x') {
    const face = s > 0 ? wall.rect.y1 : wall.rect.y0;
    return { x0: o.from, x1: o.to, y0: Math.min(face, face + s * L), y1: Math.max(face, face + s * L) };
  }
  const face = s > 0 ? wall.rect.x1 : wall.rect.x0;
  return { y0: o.from, y1: o.to, x0: Math.min(face, face + s * L), x1: Math.max(face, face + s * L) };
}

// ── Huellas de objetos ────────────────────────────────────────────────────

/** Rectángulo envolvente (alineado a ejes) de la huella de un objeto. */
export function footprint(p: Placement): Rect {
  const w = p.w ?? 0.4;
  const d = p.d ?? w;
  const a = ((p.rot ?? 0) * Math.PI) / 180;
  const c = Math.abs(Math.cos(a));
  const s = Math.abs(Math.sin(a));
  const hw = (w * c + d * s) / 2;
  const hd = (w * s + d * c) / 2;
  if (p.mount === 'wall') {
    // El punto de anclaje está en la pared; el objeto sobresale hacia el frente.
    const fx = Math.sin(a);
    const fy = -Math.cos(a);
    const cx = p.x + (fx * d) / 2;
    const cy = p.y + (fy * d) / 2;
    return { x0: cx - hw, x1: cx + hw, y0: cy - hd, y1: cy + hd };
  }
  return { x0: p.x - hw, x1: p.x + hw, y0: p.y - hd, y1: p.y + hd };
}

export function kitchenRects(home: HomeData): Rect[] {
  const K = home.kitchen;
  return K.runs.map((run) => {
    const len = run.modules.reduce((s, m) => s + m.w, 0);
    const f = run.facing ?? 1;
    const v0 = Math.min(run.back, run.back + f * K.counterDepth);
    const v1 = Math.max(run.back, run.back + f * K.counterDepth);
    return run.axis === 'x' ? { x0: run.start, x1: run.start + len, y0: v0, y1: v1 } : { y0: run.start, y1: run.start + len, x0: v0, x1: v1 };
  });
}

// ── Colisiones del recorrido ──────────────────────────────────────────────

export function circleHitsRect(cx: number, cy: number, radius: number, r: Rect): boolean {
  const nx = Math.max(r.x0, Math.min(cx, r.x1));
  const ny = Math.max(r.y0, Math.min(cy, r.y1));
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < radius * radius;
}

export interface CollisionWorld {
  walkable: Rect[];
  obstacles: Rect[];
  /** Muros oblicuos. */
  lines: WallLine[];
}

/** Construye las zonas transitables y los obstáculos (muros, pilares, elementos fijos y, opcionalmente, muebles). */
export function buildCollisionWorld(home: HomeData, furniture: Placement[]): CollisionWorld {
  const walkable: Rect[] = [];
  for (const g of Object.values(home.rooms)) walkable.push(...g.rects);
  const obstacles: Rect[] = [...home.pillars, ...home.railings, ...kitchenRects(home)];
  for (const wall of home.walls) {
    for (const piece of splitWall(wall)) if (piece.h0 < 0.05) obstacles.push(piece.rect);
    for (const o of wall.openings ?? []) {
      if (!isPassable(o)) continue;
      const r = openingRect(wall, o);
      if (o.kind === 'slider') {
        // Hoja fija cerrada: solo la mitad del ventanal es practicable.
        const mid = (o.from + o.to) / 2;
        walkable.push(wallAxis(wall) === 'x' ? { ...r, x1: mid } : { ...r, y1: mid });
        obstacles.push(wallAxis(wall) === 'x' ? { ...r, x0: mid } : { ...r, y0: mid });
      } else {
        walkable.push(r);
      }
    }
  }
  for (const p of [...home.fixtures, ...furniture]) if (p.solid) obstacles.push(footprint(p));
  const lines = home.walls.flatMap((w) => (w.line ? [w.line] : []));
  return { walkable, obstacles, lines };
}

const freeAt = (x: number, y: number, radius: number, world: CollisionWorld) =>
  world.walkable.some((r) => inRect(r, x, y)) &&
  !world.obstacles.some((o) => circleHitsRect(x, y, radius, o)) &&
  !world.lines.some((l) => circleHitsLineWall(l, x, y, radius));

/** Mueve un círculo de `from` a `to` deslizando contra los obstáculos. */
export function resolveMove(from: Vec2, to: Vec2, radius: number, world: CollisionWorld): Vec2 {
  const ok = (x: number, y: number) => freeAt(x, y, radius, world);
  if (!ok(from.x, from.y)) return to; // si se parte de un punto inválido no se bloquea (permite salir)
  if (ok(to.x, to.y)) return to;
  if (ok(to.x, from.y)) return { x: to.x, y: from.y };
  if (ok(from.x, to.y)) return { x: from.x, y: to.y };
  return from;
}

export function isFree(p: Vec2, radius: number, world: CollisionWorld): boolean {
  return freeAt(p.x, p.y, radius, world);
}
