export type Tier = 'low' | 'medium' | 'high';
export type QualitySetting = 'auto' | Tier;

export interface TierSettings {
  dpr: [number, number];
  shadows: boolean;
  shadowMapSize: number;
  segments: number;
  textureSize: number;
  cityCount: number;
  nightLights: number;
  envResolution: number;
  lodDistance: number;
}

export const TIERS: Record<Tier, TierSettings> = {
  low: { dpr: [0.75, 1], shadows: false, shadowMapSize: 512, segments: 8, textureSize: 512, cityCount: 90, nightLights: 4, envResolution: 64, lodDistance: 70 },
  medium: { dpr: [1, 1.5], shadows: true, shadowMapSize: 2048, segments: 16, textureSize: 1024, cityCount: 200, nightLights: 8, envResolution: 128, lodDistance: 70 },
  high: { dpr: [1, 2], shadows: true, shadowMapSize: 4096, segments: 24, textureSize: 1024, cityCount: 340, nightLights: 12, envResolution: 256, lodDistance: 70 },
};

/** Estimación inicial de la potencia del dispositivo (después la ajusta PerformanceMonitor). */
export function detectTier(): Tier {
  if (typeof navigator === 'undefined') return 'medium';
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency ?? 4;
  const memory = nav.deviceMemory ?? 8;
  const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  const small = typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) < 600;
  if (memory <= 2 || cores <= 2) return 'low';
  if (coarse || small || cores <= 4 || memory <= 4) return 'medium';
  return 'high';
}

export const lowerTier = (t: Tier): Tier => (t === 'high' ? 'medium' : 'low');
export const higherTier = (t: Tier): Tier => (t === 'low' ? 'medium' : 'high');
