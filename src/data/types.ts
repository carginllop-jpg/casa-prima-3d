/**
 * Tipos compartidos del modelo de la vivienda.
 *
 * Sistema de coordenadas del PLANO (todas las medidas en metros):
 *  - X: hacia la derecha del plano.
 *  - Y: hacia arriba del plano. La fachada principal (terraza) queda abajo.
 *  - El origen se indica en plan.ts.
 * En 3D se convierte con mundo = (x, altura, -y). Ver src/lib/geometry.ts.
 */

export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Identificador de estancia (salon, comedor, cocina, despacho, bano1...). */
export type RoomId = string;
export type HomeId = 'casa';

/** 'opening' = hueco de paso sin puerta (por ejemplo, la entrada a un vestidor). */
export type OpeningKind = 'door' | 'entry' | 'window' | 'slider' | 'opening';

export interface Opening {
  id: string;
  kind: OpeningKind;
  /** Inicio y fin del hueco medidos sobre el eje largo del muro (coordenada absoluta del plano). */
  from: number;
  to: number;
  /** Altura del antepecho (0 en puertas) y del dintel. */
  sill: number;
  head: number;
  /** Puertas: bisagra en el extremo `from` (start) o `to` (end). */
  hinge?: 'start' | 'end';
  /** Puertas: lado hacia el que abre la hoja (+1 hacia +x/+y del plano, -1 al contrario). */
  swing?: 1 | -1;
  label: string;
  /** Puertas: hoja acristalada (salida a terraza). */
  glazed?: boolean;
  /** true si la medida no figura acotada en el plano y se ha estimado a escala. */
  estimated?: boolean;
}

/** Muro oblicuo: cara interior de `a` a `b`, con la vivienda a la izquierda de ese sentido. */
export interface WallLine {
  a: [number, number];
  b: [number, number];
  thickness: number;
}

export interface WallDef {
  id: string;
  /** Rectángulo del muro (o su envolvente si es oblicuo). */
  rect: Rect;
  height?: number;
  exterior?: boolean;
  /** Muro oblicuo (sin huecos). Recorta suelos, techos y forjados que lo atraviesan. */
  line?: WallLine;
  openings?: Opening[];
  note?: string;
}

export type WallFinish = 'paint' | 'stone' | 'facade';
export type FloorFinish = 'oak' | 'terrace';

export interface RoomGeom {
  rects: Rect[];
  ceiling: number;
  walls: WallFinish;
  floor: FloorFinish;
  outdoor?: boolean;
}

export interface CameraView {
  label: string;
  /** Posición y punto de mira en coordenadas de plano + altura: [x, y, h]. */
  pos: [number, number, number];
  look: [number, number, number];
}

export interface RoomInfo {
  id: RoomId;
  name: string;
  shortName: string;
  /** Tecla rápida (1-9, 0). */
  key: string;
  dims: string;
  area: number;
  /** Cotas que vienen del plano y cuáles son estimadas. */
  source: string;
  function: string;
  layout: string;
  design: string[];
  lighting: string;
  walk: { pos: [number, number]; look: [number, number] };
  views: CameraView[];
  downlights: [number, number][];
  nightLight: [number, number, number];
  labelAt?: [number, number];
  /** Dirección en planta desde la que se mira la estancia en la vista isométrica (por defecto, desde la terraza). */
  isoFrom?: [number, number];
}

export interface ModelRef {
  /** Ruta a un .glb dentro de /public (por ejemplo "/models/sofa.glb"). */
  url: string;
  scale?: number;
  rotationY?: number;
  offset?: [number, number, number];
}

/** Producto real de una tienda. */
export interface ProductRef {
  /** Nombre comercial ("Sofá Kivik 3 plazas"). */
  name: string;
  shop: string;
  /** Página del producto (https). */
  url: string;
  /** Precio orientativo con su moneda ("649 €"). */
  price?: string;
}

/** Línea de la lista de muebles que no es un objeto suelto del 3D (por ejemplo, la TV del aparador). */
export interface ExtraItem {
  id: string;
  room: RoomId;
  label: string;
  size?: string;
  qty?: number;
  product?: ProductRef;
}

export interface Placement {
  id: string;
  type: string;
  room: RoomId;
  /** Nombre en la lista de muebles. Si falta, se usa el del tipo (ver furnitureList.ts). */
  label?: string;
  /** Producto real. Su enlace se abre con el 🔗 de la lista de muebles. */
  product?: ProductRef;
  /** Centro de la huella en planta (o punto sobre la pared si mount = 'wall'). */
  x: number;
  y: number;
  /** Giro en grados, antihorario visto en planta. 0 = el frente mira a -Y (hacia la fachada principal). */
  rot?: number;
  w?: number;
  d?: number;
  h?: number;
  /** Altura de montaje sobre el suelo (cuadros, espejos...). */
  z?: number;
  variant?: string | number;
  /** Madera o metal del marco (cuadros). */
  frame?: 'nogal' | 'roble' | 'negro';
  /** Bloquea el paso en el recorrido a pie. */
  solid?: boolean;
  mount?: 'floor' | 'wall' | 'ceiling';
  /** Modelo glTF opcional que sustituye al provisional. */
  model?: ModelRef;
  /** Cambios con la cama abatible abierta (ver src/lib/arrange.ts). */
  open?: Partial<Pick<Placement, 'x' | 'y' | 'rot' | 'd' | 'variant'>>;
}

// ── Cocina ──────────────────────────────────────────────────────────────

export type KitchenModuleKind = 'corner' | 'washer' | 'sink' | 'dishwasher' | 'hob' | 'hobPlain' | 'drawers' | 'fridge' | 'ovenTower';

export interface KitchenRun {
  id: string;
  /** Eje sobre el que se alinean los módulos. */
  axis: 'x' | 'y';
  /** Coordenada (sobre el eje) donde empieza el tramo. */
  start: number;
  /** Coordenada de la cara de la pared trasera (en el eje perpendicular). */
  back: number;
  /** Sentido del fondo del mueble desde la pared: +1 hacia +x/+y del plano, −1 al contrario. */
  facing?: 1 | -1;
  /** Vuelo de la encimera por detrás del mueble (península con barra). La trasera se reviste de roble. */
  overhang?: number;
  modules: { w: number; kind: KitchenModuleKind }[];
  /** Muebles altos: tramos [desde, hasta] sobre el eje. */
  uppers: [number, number][];
  /** Frente de encimera: tramos [desde, hasta]. */
  splash: [number, number][];
  /** Ventana sobre la encimera de este tramo (el frente se corta bajo el antepecho). */
  window?: { from: number; to: number; sill: number };
}

export interface KitchenData {
  plinth: number;
  counterTop: number;
  counterThickness: number;
  baseDepth: number;
  counterDepth: number;
  upperBottom: number;
  upperTop: number;
  upperDepth: number;
  runs: KitchenRun[];
}

// ── Vivienda completa ───────────────────────────────────────────────────

export interface HomeData {
  id: HomeId;
  /** Nombre que se ve en la barra superior. */
  name: string;
  subtitle: string;
  totalArea: string;
  /** Altura del suelo de la vivienda sobre la calle (para la vista exterior). */
  aboveStreet: number;
  walls: WallDef[];
  pillars: Rect[];
  rooms: Record<RoomId, RoomGeom>;
  /** Orden de búsqueda de estancias (las pequeñas primero). */
  roomOrder: RoomId[];
  roomInfo: RoomInfo[];
  railings: Rect[];
  /** Huella de forjados y techo. */
  footprint: Rect[];
  /** Forjados adicionales (vuelo de la terraza). */
  extraSlabs: Rect[];
  /** Rellano común junto a la entrada (solo contexto). */
  landing?: Rect;
  fixtures: Placement[];
  furniture: Placement[];
  /** Líneas adicionales de la lista de muebles. */
  extras?: ExtraItem[];
  kitchen: KitchenData;
  /** Zona del minimapa (coordenadas de plano). */
  planView: Rect;
  planCaption?: { x: number; y: number; text: string };
  /** Estancia por defecto para el recorrido a pie. */
  startRoom: RoomId;
}
