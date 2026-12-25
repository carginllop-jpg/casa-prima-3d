/**
 * MODELO GEOMÉTRICO DE LA VIVIENDA (datos puros, sin lógica visual).
 *
 * Fuente: imagen del plano comercial. Las caras de los muros se han medido sobre la imagen (± 1 px ≈ ± 2,6 cm),
 * con la escala gráfica, y se han ajustado unos centímetros para que cada estancia cuadre con su superficie
 * útil del plano (las pruebas lo comprueban con un margen del 2 %) y con sus cotas redondeadas.
 *
 * El plano se ha girado 90° en sentido horario: la terraza queda abajo.
 * Origen: esquina interior del dormitorio principal, entre la fachada de la terraza y el muro del cabecero.
 *  - X: del cabecero del dormitorio principal hacia la medianera del salón (0 → 6,16 m).
 *  - Y: de la terraza hacia el fondo de la vivienda (0 → 16,80 m).
 */
import type { Rect, RoomGeom, RoomId, WallDef } from '../types';
import { HEIGHTS, R } from '../common';

/** Altura aproximada del suelo de la vivienda sobre la calle. */
export const ABOVE_STREET = 9.6;

/** Huella sin solapes (forjados y techo). */
export const FOOTPRINT: Rect[] = [
  R(-0.16, -0.35, 6.31, 6.32), // salón, dormitorio principal y baño 1
  R(1.16, 6.32, 6.31, 7.88), // cocina, pasillo y lavadero
  R(1.47, 7.88, 6.31, 10.77), // baño 2, armario del pasillo y recibidor
  R(1.19, 10.77, 4.0, 16.93), // habitación 2
  R(4.0, 10.77, 6.31, 13.63), // habitación 3
];

/** Terraza cubierta: más ancha frente al dormitorio principal. */
export const TERRACE_SLABS: Rect[] = [R(-1.54, -2.81, 2.43, -0.35), R(2.43, -2.42, 6.36, -0.35)];

/** Rellano común junto a la puerta (solo contexto visual). */
export const LANDING: Rect = R(0.1, 9.2, 1.47, 10.9);

/*
 * Cada cara de un tramo de muro da a un solo tipo de acabado: por eso los muros de los baños van partidos.
 */
export const WALLS: WallDef[] = [
  // ── Cerramientos exteriores ────────────────────────────────────────────
  {
    id: 'fachada-terraza',
    rect: R(-0.16, -0.35, 6.31, 0),
    exterior: true,
    note: 'Fachada principal, hacia la terraza cubierta.',
    openings: [
      { id: 'ventana-dorm1', kind: 'window', from: 0.66, to: 1.96, sill: 0.9, head: 2.1, label: 'Ventana de la habitación 1', estimated: true },
      { id: 'ventanal-salon', kind: 'slider', from: 3.78, to: 6.12, sill: 0, head: 2.1, label: 'Ventanal del salón a la terraza', estimated: true },
    ],
  },
  { id: 'medianera-salon', rect: R(6.16, 0, 6.31, 13.28), exterior: true, note: 'Medianera, sin huecos.' },
  { id: 'cabecero-dorm1', rect: R(-0.16, 0, 0, 3.76), exterior: true },
  { id: 'fondo-bano1', rect: R(-0.16, 3.76, 0.1, 6.32), exterior: true },
  { id: 'fondo-lavadero', rect: R(1.16, 6.32, 1.28, 7.88), exterior: true },
  { id: 'fondo-armario-pasillo', rect: R(1.47, 7.88, 1.59, 9.34), exterior: true },
  {
    id: 'muro-entrada',
    rect: R(1.47, 9.34, 1.61, 10.77),
    exterior: true,
    openings: [{ id: 'puerta-entrada', kind: 'entry', from: 9.84, to: 10.7, sill: 0, head: 2.1, hinge: 'end', swing: 1, label: 'Puerta de entrada' }],
  },
  { id: 'fondo-hab2', rect: R(1.19, 10.77, 1.32, 16.93), exterior: true },
  { id: 'testero-hab2', rect: R(1.32, 16.8, 4.0, 16.93), exterior: true },
  {
    id: 'fachada-hab2',
    rect: R(3.65, 13.63, 4.0, 16.8),
    exterior: true,
    openings: [{ id: 'ventana-hab2', kind: 'window', from: 14.7, to: 16.0, sill: 0.9, head: 2.1, label: 'Ventana de la habitación 2', estimated: true }],
  },
  {
    id: 'fachada-hab3',
    rect: R(3.65, 13.28, 6.31, 13.63),
    exterior: true,
    openings: [{ id: 'ventana-hab3', kind: 'window', from: 4.42, to: 5.72, sill: 0.9, head: 2.1, label: 'Ventana de la habitación 3', estimated: true }],
  },
  { id: 'terraza-lado-salon', rect: R(6.24, -2.35, 6.36, -0.35), exterior: true, note: 'Separación con la terraza vecina.' },
  { id: 'terraza-lado-dorm', rect: R(-1.54, -2.74, -1.42, -0.35), exterior: true, note: 'Separación con la terraza vecina.' },
  { id: 'terraza-fondo', rect: R(-1.42, -0.35, -0.16, -0.22), exterior: true, note: 'La terraza sobresale 1,26 m por delante de la vivienda vecina.' },

  // ── Tabiquería interior ────────────────────────────────────────────────
  { id: 'salon-dorm1', rect: R(3.33, 0, 3.41, 4.46) },
  { id: 'armario1-lado', rect: R(2.74, 4.18, 3.33, 4.46) },
  {
    id: 'pasillo-dorm1',
    rect: R(1.71, 4.34, 2.74, 4.46),
    openings: [{ id: 'puerta-dorm1', kind: 'door', from: 1.8, to: 2.55, sill: 0, head: 2.03, hinge: 'end', swing: -1, label: 'Puerta de la habitación 1' }],
  },
  {
    id: 'dorm1-bano1',
    rect: R(0.1, 3.76, 1.6, 3.86),
    openings: [{ id: 'puerta-bano1', kind: 'door', from: 0.7, to: 1.44, sill: 0, head: 2.03, hinge: 'end', swing: 1, label: 'Puerta del baño 1 (en suite)' }],
  },
  { id: 'bano1-pasillo', rect: R(1.6, 3.76, 1.71, 6.19) },
  { id: 'bano1-lavadero', rect: R(0.1, 6.19, 1.71, 6.32) },
  { id: 'lavadero-esquina', rect: R(1.71, 6.2, 2.15, 6.32) },
  {
    id: 'lavadero-frente',
    rect: R(2.04, 6.32, 2.15, 7.76),
    note: 'En el plano, el lavadero lleva una puerta plegable. Aquí se deja abierto.',
    openings: [{ id: 'hueco-lavadero', kind: 'opening', from: 6.36, to: 7.72, sill: 0, head: 2.2, label: 'Frente del lavadero' }],
  },
  { id: 'lavadero-armario', rect: R(1.28, 7.76, 2.15, 7.88) },
  { id: 'armario-pasillo-lado', rect: R(1.59, 9.24, 2.15, 9.34) },

  { id: 'cocina-remate', rect: R(3.05, 5.58, 3.77, 5.71) },
  { id: 'cocina-trasera', rect: R(3.05, 5.71, 3.15, 6.93) },
  { id: 'cocina-patinillo', rect: R(3.05, 6.93, 3.77, 7.92), note: 'Patinillo de instalaciones, con el pilar dentro.' },
  { id: 'cocina-bano2', rect: R(3.05, 7.92, 6.16, 8.1) },
  {
    id: 'pasillo-bano2',
    rect: R(3.05, 8.1, 3.15, 9.7),
    openings: [{ id: 'puerta-bano2', kind: 'door', from: 8.8, to: 9.58, sill: 0, head: 2.03, hinge: 'end', swing: 1, label: 'Puerta del baño 2' }],
  },
  { id: 'bano2-patinillo', rect: R(5.46, 8.1, 6.16, 9.7), note: 'Patinillo de instalaciones.' },
  { id: 'bano2-hab3', rect: R(3.05, 9.7, 6.16, 9.83) },
  {
    id: 'recibidor-hab3',
    rect: R(3.05, 9.83, 3.15, 10.77),
    openings: [{ id: 'puerta-hab3', kind: 'door', from: 9.92, to: 10.7, sill: 0, head: 2.03, hinge: 'start', swing: 1, label: 'Puerta de la habitación 3' }],
  },
  { id: 'armario3-lado', rect: R(2.95, 10.77, 3.64, 10.93) },
  { id: 'armario3-trasera', rect: R(2.95, 10.93, 3.07, 12.8) },
  { id: 'hab3-patinillo', rect: R(2.95, 12.8, 3.65, 13.55), note: 'Patinillo con el pilar, entre las habitaciones 2 y 3.' },
  {
    id: 'recibidor-hab2',
    rect: R(1.32, 10.77, 2.95, 10.89),
    openings: [{ id: 'puerta-hab2', kind: 'door', from: 2.06, to: 2.84, sill: 0, head: 2.03, hinge: 'end', swing: 1, label: 'Puerta de la habitación 2' }],
  },
  { id: 'armario2-lado-a', rect: R(1.32, 10.89, 1.89, 11.07) },
  { id: 'armario2-lado-b', rect: R(1.32, 13.34, 1.89, 13.55) },
];

/** Pilar con su forro, en el extremo del armario del dormitorio principal. */
export const PILLARS: Rect[] = [R(2.74, 0, 3.33, 0.53)];

export const ROOM_GEOMS: Record<RoomId, RoomGeom> = {
  cocina: { rects: [R(3.77, 5.43, 6.16, 7.92), R(3.15, 5.71, 3.77, 6.93)], ceiling: HEIGHTS.ceiling, walls: 'paint', floor: 'oak' },
  comedor: { rects: [R(3.41, 3.05, 6.16, 5.43), R(3.41, 5.43, 3.77, 5.58)], ceiling: HEIGHTS.ceiling, walls: 'paint', floor: 'oak' },
  salon: { rects: [R(3.41, 0, 6.16, 3.05)], ceiling: HEIGHTS.ceiling, walls: 'paint', floor: 'oak' },
  dormitorio1: { rects: [R(0, 0, 2.74, 3.76), R(1.71, 3.76, 2.74, 4.34), R(2.74, 0.53, 3.33, 4.18)], ceiling: HEIGHTS.ceiling, walls: 'paint', floor: 'oak' },
  bano1: { rects: [R(0.1, 3.86, 1.6, 6.19)], ceiling: HEIGHTS.ceilingLow, walls: 'stone', floor: 'oak' },
  lavadero: { rects: [R(1.28, 6.32, 2.04, 7.76)], ceiling: HEIGHTS.ceilingLow, walls: 'paint', floor: 'oak' },
  distribuidor: {
    rects: [R(2.15, 4.46, 3.05, 9.34), R(1.71, 4.46, 2.15, 6.2), R(3.05, 4.46, 3.41, 5.58), R(1.59, 7.88, 2.15, 9.24)],
    ceiling: HEIGHTS.ceilingLow,
    walls: 'paint',
    floor: 'oak',
  },
  recibidor: { rects: [R(1.61, 9.34, 3.05, 10.77)], ceiling: HEIGHTS.ceilingLow, walls: 'paint', floor: 'oak' },
  bano2: { rects: [R(3.15, 8.1, 5.46, 9.7)], ceiling: HEIGHTS.ceilingLow, walls: 'stone', floor: 'oak' },
  dormitorio2: { rects: [R(1.32, 13.55, 3.65, 16.8), R(1.89, 10.89, 2.95, 13.55), R(1.32, 11.07, 1.89, 13.34)], ceiling: HEIGHTS.ceiling, walls: 'paint', floor: 'oak' },
  dormitorio3: { rects: [R(3.64, 9.83, 6.16, 13.28), R(3.15, 9.83, 3.64, 10.77), R(3.07, 10.93, 3.64, 12.8)], ceiling: HEIGHTS.ceiling, walls: 'paint', floor: 'oak' },
  terraza: { rects: [R(-1.42, -2.74, 2.38, -0.35), R(2.38, -2.35, 6.24, -0.35)], ceiling: HEIGHTS.ceiling, walls: 'facade', floor: 'terrace', outdoor: true },
};

/** Barandilla de la terraza: tramos (rectángulos de planta). */
export const RAILINGS: Rect[] = [R(-1.42, -2.79, 2.43, -2.74), R(2.38, -2.74, 2.43, -2.35), R(2.43, -2.4, 6.24, -2.35)];

/** Superficies útiles del plano (m²), con los armarios incluidos. */
export const PLAN_AREAS: { label: string; rooms: RoomId[]; plan: number }[] = [
  { label: 'Salón comedor cocina', rooms: ['salon', 'comedor', 'cocina'], plan: 21.7 },
  { label: 'Habitación 1', rooms: ['dormitorio1'], plan: 13.2 },
  { label: 'Habitación 2', rooms: ['dormitorio2'], plan: 11.8 },
  { label: 'Habitación 3', rooms: ['dormitorio3'], plan: 10.4 },
  { label: 'Baño 1', rooms: ['bano1'], plan: 3.5 },
  { label: 'Baño 2', rooms: ['bano2'], plan: 3.7 },
  { label: 'Pasillo', rooms: ['distribuidor'], plan: 6.4 },
  { label: 'Recibidor', rooms: ['recibidor'], plan: 2.0 },
  { label: 'Lavadero', rooms: ['lavadero'], plan: 1.1 },
  { label: 'Terraza cubierta', rooms: ['terraza'], plan: 16.9 },
];

/** Total útil interior del cuadro de superficies del plano. */
export const PLAN_TOTAL = 73.62;

/** Cotas del plano (redondeadas a 10 cm), como [largo, ancho]. */
export const PLAN_DIMENSIONS = {
  zonaDia: [7.9, 2.7],
  dormitorio1: [3.7, 2.7],
  dormitorio2: [3.2, 2.3],
  pasoDormitorio2: 1.0,
  dormitorio3: [3.4, 2.5],
  bano1: [2.3, 1.5],
  bano2: [2.3, 1.6],
  recibidor: [1.4, 1.4],
  pasilloAncho: 1.3,
  armarioHab2: 2.2,
  armarioHab3: 1.8,
  armarioPasillo: 1.4,
  terrazaLargo: 7.7,
};
