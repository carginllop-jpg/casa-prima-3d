import { describe, expect, it } from 'vitest';
import { CASA } from '../src/data/casa';
import { furnitureByRoom, shopLink } from '../src/data/furnitureList';
import type { HomeData } from '../src/data/types';

describe('Lista de muebles', () => {
  it('hay lista en todas las estancias, y cada mueble tiene nombre', () => {
    const list = furnitureByRoom(CASA);
    expect(list.map((r) => r.room)).toEqual(CASA.roomInfo.map((r) => r.id));
    expect(CASA.furniture.filter((p) => !p.label).map((p) => p.id)).toEqual([]);
  });

  it('ningún mueble se queda sin nombre legible', () => {
    for (const home of [CASA]) {
      for (const r of furnitureByRoom(home)) for (const i of r.items) expect(i.label).toMatch(/^[A-ZÁÉÍÓÚ]/);
    }
  });

  it('agrupa las piezas iguales y separa las que tienen otro producto', () => {
    const chairs = (h: HomeData) => furnitureByRoom(h).find((r) => r.room === 'comedor')!.items.filter((i) => i.label.startsWith('Silla'));
    expect(chairs(CASA).map((i) => i.qty)).toEqual([4]);
    const furniture = CASA.furniture.map((p) => (p.id === 'silla-1' ? { ...p, product: { name: 'Silla', shop: 'Tienda', url: 'https://example.com/silla' } } : p));
    expect(chairs({ ...CASA, furniture }).map((i) => i.qty).sort()).toEqual([1, 3]);
  });

  it('solo enlaza páginas https', () => {
    const p = (url: string) => shopLink({ name: 'x', shop: 'y', url });
    expect(p('https://example.com/a?b=1')).toBe('https://example.com/a?b=1');
    expect(p('http://example.com')).toBe(null);
    expect(p('javascript:alert(1)')).toBe(null);
    expect(p('no es un enlace')).toBe(null);
    expect(shopLink(null)).toBe(null);
  });

  it('todos los productos guardados tienen un enlace válido', () => {
    for (const home of [CASA]) {
      const products = [...home.furniture, ...home.fixtures, ...(home.extras ?? [])].flatMap((p) => (p.product ? [p.product] : []));
      for (const p of products) expect(shopLink(p)).not.toBe(null);
    }
  });
});
