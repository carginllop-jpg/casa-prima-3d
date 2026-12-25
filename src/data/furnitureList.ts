/**
 * Lista de muebles por estancia, con el enlace a la tienda de los productos ya elegidos.
 * Sale de los mismos datos que el 3D: al añadir `product` a un mueble, aparece su 🔗.
 */
import type { HomeData, Placement, ProductRef, RoomId } from './types';

const TYPE_LABEL: Record<string, string> = {
  sofa: 'Sofá',
  coffeeTable: 'Mesa de centro',
  tvUnit: 'Mueble de TV',
  frameTv: 'Televisor tipo cuadro',
  recordCabinet: 'Mueble bajo para vinilos',
  sideTable: 'Mesa auxiliar',
  floorLamp: 'Lámpara de pie',
  tableLamp: 'Lámpara de mesa',
  bookshelf: 'Estantería',
  diningTable: 'Mesa de comedor',
  diningChair: 'Silla de comedor',
  pendant: 'Lámpara colgante',
  desk: 'Escritorio',
  officeChair: 'Silla de escritorio',
  doubleDesk: 'Escritorio doble',
  wallBed: 'Cama abatible',
  rollerBlind: 'Estor enrollable',
  washer: 'Lavadora',
  wineLedge: 'Reposacopas',
  barStool: 'Taburete alto',
  openCloset: 'Vestidor abierto',
  pouf: 'Puf',
  rug: 'Alfombra',
  curtains: 'Cortinas',
  artwork: 'Lámina enmarcada',
  speaker: 'Altavoz',
  candle: 'Vela',
  ringLamp: 'Lámpara de rosco',
  galleryArt: 'Cuadro',
  trackLight: 'Carril de focos',
  shoeCabinet: 'Zapatero',
  sideboard: 'Mueble bajo',
  slatPanel: 'Panel de listones',
  stringLights: 'Guirnalda de luces',
  lantern: 'Farol',
  flipClock: 'Reloj de tarjetas',
  wallShelf: 'Estante de pared',
  typewriter: 'Máquina de escribir',
  console: 'Consola',
  roundMirror: 'Espejo redondo',
  coatHooks: 'Perchero de pared',
  plant: 'Planta',
  hangingPlant: 'Planta colgante',
  bed: 'Cama',
  nightstand: 'Mesilla de noche',
  loungeChair: 'Butaca',
  wardrobe: 'Armario empotrado',
  vanity: 'Mueble de lavabo',
  toilet: 'Inodoro',
  shower: 'Ducha con mampara',
  bathtub: 'Bañera con mampara',
  towelRail: 'Toallero',
  towelHooks: 'Perchero de toallas',
  bathMat: 'Alfombrilla de baño',
  bistroTable: 'Mesa de terraza',
  bistroChair: 'Silla de terraza',
  bench: 'Banco',
  planter: 'Jardinera',
  oliveTree: 'Olivo en maceta',
  sconce: 'Aplique de pared',
  acSplit: 'Aire acondicionado',
};

/** Instalaciones que no son mobiliario: no salen en la lista. */
const HIDDEN = new Set(['storageBlock', 'aerOutdoor']);

export interface ListItem {
  key: string;
  label: string;
  size: string;
  qty: number;
  product: ProductRef | null;
}

export interface RoomList {
  room: RoomId;
  name: string;
  items: ListItem[];
}

const meters = (v: number) => v.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false });

/** Medidas en planta, o ancho × alto en lo que va colgado. */
function sizeOf(p: Placement): string {
  if (!p.w) return '';
  if (p.type === 'roundMirror' || p.type === 'bistroTable') return `Ø ${meters(p.w)} m`;
  if (p.type === 'diningTable' && p.variant !== 'rect' && p.w === (p.d ?? p.w)) return `Ø ${meters(p.w)} m`;
  const other = p.mount === 'wall' && p.h ? p.h : p.d;
  return other ? `${meters(p.w)} × ${meters(other)} m` : `${meters(p.w)} m`;
}

/** Solo se enlazan páginas web seguras: cualquier otro texto se trata como «sin enlace». */
export function shopLink(product: ProductRef | null | undefined): string | null {
  if (!product) return null;
  try {
    const u = new URL(product.url);
    return u.protocol === 'https:' ? u.href : null;
  } catch {
    return null;
  }
}

export function furnitureByRoom(home: HomeData): RoomList[] {
  const rooms = new Map<RoomId, Map<string, ListItem>>(home.roomInfo.map((r) => [r.id, new Map()]));
  const add = (room: RoomId, item: ListItem) => {
    const list = rooms.get(room);
    if (!list) return;
    const same = list.get(item.key);
    if (same) same.qty += item.qty;
    else list.set(item.key, item);
  };
  for (const p of [...home.furniture, ...home.fixtures]) {
    if (HIDDEN.has(p.type)) continue;
    const label = p.label ?? TYPE_LABEL[p.type] ?? p.type;
    const size = p.type === 'plant' || p.type === 'hangingPlant' ? '' : sizeOf(p);
    add(p.room, { key: `${label}|${size}|${p.product?.url ?? ''}`, label, size, qty: 1, product: p.product ?? null });
  }
  for (const e of home.extras ?? []) add(e.room, { key: e.id, label: e.label, size: e.size ?? '', qty: e.qty ?? 1, product: e.product ?? null });
  return home.roomInfo.map((r) => ({ room: r.id, name: r.name, items: [...(rooms.get(r.id)?.values() ?? [])] })).filter((r) => r.items.length > 0);
}
