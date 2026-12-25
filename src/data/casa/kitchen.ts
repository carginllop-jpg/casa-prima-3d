/**
 * Cocina en L (datos), como en el plano: placa en el tramo del baño 2, fregadero y lavavajillas en el de la
 * medianera y, enfrente, las columnas del horno y del frigorífico junto al patinillo.
 */
import type { KitchenData } from '../types';

export const KITCHEN: KitchenData = {
  plinth: 0.1,
  counterTop: 0.9,
  counterThickness: 0.03,
  baseDepth: 0.6,
  counterDepth: 0.62,
  upperBottom: 1.45,
  upperTop: 2.2,
  upperDepth: 0.35,
  runs: [
    {
      id: 'medianera',
      axis: 'y',
      start: 5.45,
      back: 6.16,
      facing: -1,
      modules: [
        { w: 0.6, kind: 'dishwasher' },
        { w: 0.65, kind: 'sink' },
        { w: 0.6, kind: 'drawers' },
        { w: 0.62, kind: 'corner' },
      ],
      // Sobre el fregadero, dos baldas de madera en lugar de muebles altos.
      uppers: [[6.75, 7.92]],
      splash: [[5.45, 7.92]],
    },
    {
      id: 'placa',
      axis: 'x',
      start: 3.77,
      back: 7.92,
      facing: -1,
      modules: [
        { w: 0.58, kind: 'drawers' },
        { w: 0.6, kind: 'hobPlain' },
        { w: 0.59, kind: 'drawers' },
      ],
      uppers: [[3.77, 5.81]],
      splash: [[3.77, 6.16]],
    },
    {
      id: 'columnas',
      axis: 'y',
      start: 5.71,
      back: 3.15,
      facing: 1,
      modules: [
        { w: 0.61, kind: 'ovenTower' },
        { w: 0.61, kind: 'fridge' },
      ],
      uppers: [],
      splash: [],
    },
  ],
};
