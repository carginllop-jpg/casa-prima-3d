import type { Placement } from '../data/types';

/** Mobiliario tal como queda con la cama abatible abierta o cerrada. */
export function arrange(furniture: Placement[], bedOpen: boolean): Placement[] {
  return bedOpen ? furniture.map((p) => (p.open ? { ...p, ...p.open } : p)) : furniture;
}
