import { useMemo } from 'react';
import { SEASON_DAY } from '../data/site';
import { directionToWorld, sunPosition } from '../lib/sun';
import { useStore } from '../state/store';

export interface SunState {
  dir: [number, number, number];
  elevation: number;
  azimuth: number;
  /** 0 = pleno día, 1 = sol en el horizonte (luz de atardecer). */
  dusk: number;
  /** Encendido de lámparas: 0 de día, ~0.75 al atardecer, 1 de noche. */
  lamps: number;
  mood: 'dia' | 'atardecer' | 'noche';
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function sunStateFor(season: keyof typeof SEASON_DAY, hour: number, night: boolean): SunState {
  const pos = sunPosition(SEASON_DAY[season], hour);
  const dusk = pos.elevation <= 0 ? 1 : clamp01((16 - pos.elevation) / 14);
  // La zona de día mira al norte-noreste: las lámparas se encienden pronto.
  const lamps = night ? 1 : clamp01((dusk - 0.3) / 0.35) * 0.78;
  return {
    dir: directionToWorld(pos.azimuth, Math.max(pos.elevation, 1.5)),
    elevation: pos.elevation,
    azimuth: pos.azimuth,
    dusk,
    lamps,
    mood: night ? 'noche' : dusk > 0.5 ? 'atardecer' : 'dia',
  };
}

export function useSun(): SunState {
  const season = useStore((s) => s.season);
  const hour = useStore((s) => s.sunHour);
  const night = useStore((s) => s.night);
  return useMemo(() => sunStateFor(season, hour, night), [season, hour, night]);
}
