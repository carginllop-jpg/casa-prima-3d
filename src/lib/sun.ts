import { SITE } from '../data/site';

export interface SunPosition {
  /** Acimut en grados desde el norte, sentido horario. */
  azimuth: number;
  /** Elevación sobre el horizonte, en grados. */
  elevation: number;
}

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** Posición solar aproximada (suficiente para iluminación) a partir de la hora solar. */
export function sunPosition(dayOfYear: number, solarHour: number, latitude = SITE.latitude): SunPosition {
  const decl = rad(23.44) * Math.sin(rad((360 / 365) * (dayOfYear - 81)));
  const H = rad(15 * (solarHour - 12));
  const phi = rad(latitude);
  const sinEl = Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(H);
  const elevation = deg(Math.asin(sinEl));
  const az = deg(Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(decl) * Math.cos(phi))) + 180;
  return { azimuth: (az + 360) % 360, elevation };
}

/**
 * Vector unitario (mundo three.js) que apunta HACIA un acimut/elevación.
 * La fachada principal (−Y del plano = +Z del mundo) mira a SITE.mainFacadeAzimuth.
 * El +Y del plano mira a mainFacadeAzimuth − 180 y el +X del plano, a mainFacadeAzimuth − 90.
 */
export function directionToWorld(azimuth: number, elevation: number): [number, number, number] {
  const planUpAz = SITE.mainFacadeAzimuth - 180;
  const a = rad(azimuth - planUpAz);
  const ce = Math.cos(rad(elevation));
  // Componentes en el plano: +Y del plano = cos(a), +X del plano = sin(a).
  const px = Math.sin(a) * ce;
  const py = Math.cos(a) * ce;
  return [px, Math.sin(rad(elevation)), -py];
}

/** Ángulo (grados, antihorario en planta) con el que dibujar la flecha del norte en el plano. */
export function northArrowAngle(): number {
  // El norte está a −(mainFacadeAzimuth − 180) grados del +Y del plano.
  return SITE.mainFacadeAzimuth - 180;
}
