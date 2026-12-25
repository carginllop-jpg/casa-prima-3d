/**
 * Registro de los lienzos de las texturas procedurales y miniaturas para la leyenda.
 * No importa three.js, para que la interfaz no obligue a descargar el motor 3D.
 */
export const CANVASES: Partial<Record<string, HTMLCanvasElement>> = {};

/** Miniatura (data URL) de una textura generada, teñida con el color del material. */
export function textureSwatch(key: string, tint?: string): string | null {
  const src = CANVASES[key];
  if (!src) return null;
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(src, 0, 0, src.width * 0.35, src.height * 0.35, 0, 0, 96, 96);
  if (tint && tint.toUpperCase() !== '#FFFFFF') {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, 96, 96);
  }
  return c.toDataURL();
}
