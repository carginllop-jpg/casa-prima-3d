/** Utilidades y medidas comunes a todas las viviendas (misma promoción). */
import type { Rect, WallDef, WallLine } from './types';

export const R = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });

/** Muro oblicuo a partir de su cara interior (de `a` a `b`, vivienda a la izquierda) y su espesor. */
export function obliqueWall(id: string, line: WallLine, extra: Omit<WallDef, 'id' | 'rect' | 'line' | 'openings'> = {}): WallDef {
  const [ax, ay] = line.a;
  const [bx, by] = line.b;
  const L = Math.hypot(bx - ax, by - ay);
  // Normal hacia el exterior (derecha del sentido a → b).
  const ox = ((by - ay) / L) * line.thickness;
  const oy = (-(bx - ax) / L) * line.thickness;
  const xs = [ax, bx, ax + ox, bx + ox];
  const ys = [ay, by, ay + oy, by + oy];
  return { id, rect: R(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)), line, ...extra };
}

export const HEIGHTS = {
  /** Altura libre general (habitual en vivienda). */
  ceiling: 2.5,
  /** Falso techo en baños y pasillos (paso de conductos de aerotermia), estimado. */
  ceilingLow: 2.4,
  /** Espesor del forjado, estimado. */
  slab: 0.3,
  /** Altura de los ojos para el recorrido. */
  eye: 1.6,
  /** Barandilla (mínimo normativo). */
  railing: 1.1,
};

/** Devuelve el giro (grados) para que el frente del objeto en (x,y) mire hacia (tx,ty). */
export function facing(x: number, y: number, tx: number, ty: number): number {
  return (Math.atan2(tx - x, -(ty - y)) * 180) / Math.PI;
}
