import { describe, expect, it } from 'vitest';
import { directionToWorld, sunPosition } from '../src/lib/sun';

describe('Sol', () => {
  it('a mediodía solar el sol está al sur', () => {
    const p = sunPosition(172, 12);
    expect(Math.abs(p.azimuth - 180)).toBeLessThan(0.5);
    // Latitud 39,48º en el solsticio de verano: 90 − 39,48 + 23,44 ≈ 73,96º
    expect(Math.abs(p.elevation - 73.96)).toBeLessThan(0.3);
  });

  it('por la tarde el sol está al oeste', () => {
    const p = sunPosition(80, 17);
    expect(p.azimuth).toBeGreaterThan(225);
    expect(p.azimuth).toBeLessThan(275);
    expect(p.elevation).toBeGreaterThan(0);
  });

  it('la fachada principal (terraza) mira al norte-noreste (+Z del mundo)', () => {
    const [x, y, z] = directionToWorld(30, 0);
    expect(Math.abs(x)).toBeLessThan(1e-9);
    expect(Math.abs(y)).toBeLessThan(1e-9);
    expect(z).toBeCloseTo(1);
    // Las habitaciones 2 y 3 (ventanas hacia +X y +Y del plano) reciben el sol de la tarde.
    const sun = sunPosition(80, 17);
    const [sx, , sz] = directionToWorld(sun.azimuth, 0);
    expect(sx).toBeGreaterThan(0);
    expect(-sz).toBeGreaterThan(0);
  });
});
