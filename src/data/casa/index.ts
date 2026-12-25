import type { HomeData } from '../types';
import { R } from '../common';
import { ABOVE_STREET, FOOTPRINT, LANDING, PILLARS, RAILINGS, ROOM_GEOMS, TERRACE_SLABS, WALLS } from './plan';
import { ROOMS } from './rooms';
import { EXTRAS, FIXTURES, FURNITURE } from './furniture';
import { KITCHEN } from './kitchen';

export const CASA: HomeData = {
  id: 'casa',
  name: 'Casa en 3D',
  subtitle: '3 habitaciones · 2 baños · terraza cubierta',
  totalArea: '73,6 m² útiles + terraza',
  aboveStreet: ABOVE_STREET,
  walls: WALLS,
  pillars: PILLARS,
  rooms: ROOM_GEOMS,
  roomOrder: ['bano1', 'bano2', 'lavadero', 'recibidor', 'distribuidor', 'dormitorio1', 'dormitorio2', 'dormitorio3', 'cocina', 'comedor', 'salon', 'terraza'],
  roomInfo: ROOMS,
  railings: RAILINGS,
  footprint: FOOTPRINT,
  extraSlabs: TERRACE_SLABS,
  landing: LANDING,
  fixtures: FIXTURES,
  furniture: FURNITURE,
  extras: EXTRAS,
  kitchen: KITCHEN,
  planView: R(-1.95, -3.35, 6.75, 17.35),
  planCaption: { x: -1.4, y: -3.2, text: 'Terraza · norte-noreste' },
  startRoom: 'salon',
};
