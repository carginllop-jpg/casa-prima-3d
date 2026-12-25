/**
 * Acabados y materiales. El plano no indica calidades: todos son una propuesta que se puede cambiar aquí.
 *
 * Si tienes una foto o una textura propia (con derechos de uso), ponla en /public/textures y
 * rellena `photo`. Si la imagen no carga, se usa la textura procedural.
 */

export type TextureKey = 'oak' | 'stone' | 'speckle' | 'sandstone' | 'grain' | 'walnut' | 'linen' | 'jute' | 'terraceTile' | 'boucle' | 'leather' | 'cement';
/** Texturas de relieve y brillo: las de color y, además, la pintura y el pelo de las alfombras. */
export type DetailKey = TextureKey | 'plaster' | 'pile';

export type MaterialId =
  | 'pintura'
  | 'roble'
  | 'piedraTopo'
  | 'mueblesCocina'
  | 'encimera'
  | 'nogal'
  | 'nogalOscuro'
  | 'robleMueble'
  | 'teca'
  | 'linoAvena'
  | 'linoBlanco'
  | 'linoNatural'
  | 'linoCortina'
  | 'yute'
  | 'boucle'
  | 'cueroCognac'
  | 'salvia'
  | 'terracotaTextil'
  | 'metalNegro'
  | 'laton'
  | 'ceramica'
  | 'terracota'
  | 'barroHueso'
  | 'barroArena'
  | 'barroTopo'
  | 'lacado'
  | 'carpinteria'
  | 'fachada'
  | 'sueloTerraza'
  | 'fibrocemento'
  | 'hojas'
  | 'olivo'
  | 'papel';

export interface FinishDef {
  id: MaterialId;
  name: string;
  group: 'base' | 'decoracion';
  color: string;
  roughness: number;
  metalness?: number;
  texture?: TextureKey;
  /** Metros que abarca una repetición de la textura. */
  tile?: number;
  /** Relieve de la superficie (por defecto, el que acompaña a `texture`). */
  detail?: DetailKey;
  /** Metros que abarca el relieve (por defecto, `tile`). */
  detailTile?: number;
  /** Intensidad del relieve (1 = la calculada). */
  bump?: number;
  /** true en los muebles: la veta o el hilo siguen a cada pieza, y no a la vivienda. */
  local?: boolean;
  /** Brillo aterciopelado de los tejidos (0..1). */
  sheen?: number;
  /** Capa de barniz o esmalte (0..1). */
  clearcoat?: number;
  usage: string;
  source: string;
  photo?: string;
}

export const FINISHES: FinishDef[] = [
  // ── Acabados de la vivienda ─────────────────────────
  {
    id: 'pintura',
    name: 'Pintura de paredes · blanco roto cálido',
    group: 'base',
    color: '#EAE6DA',
    roughness: 0.92,
    detail: 'plaster',
    detailTile: 0.8,
    bump: 0.35,
    usage: 'Paredes y techos de toda la vivienda, salvo los baños.',
    source: 'Propuesta: el plano no indica este acabado.',
  },
  {
    id: 'roble',
    name: 'Suelo de roble natural',
    group: 'base',
    color: '#FFFFFF',
    roughness: 0.48,
    texture: 'oak',
    tile: 2.4,
    bump: 0.9,
    usage: 'Suelo de toda la vivienda, baños incluidos. Lamas de 1,20 × 0,20 m.',
    source: 'Propuesta: el plano no indica este acabado.',
  },
  {
    id: 'piedraTopo',
    name: 'Porcelánico efecto piedra · topo cálido',
    group: 'base',
    color: '#FFFFFF',
    roughness: 0.7,
    texture: 'sandstone',
    tile: 1.2,
    bump: 0.45,
    usage: 'Todas las paredes de los dos baños, del suelo al techo. Piezas de 1,20 × 0,60 m en horizontal, acabado mate.',
    source: 'Propuesta: el plano no indica este acabado.',
  },
  {
    id: 'mueblesCocina',
    name: 'Muebles de cocina · crema mate',
    group: 'base',
    color: '#E3DACB',
    roughness: 0.55,
    detail: 'plaster',
    detailTile: 0.25,
    bump: 0.06,
    usage: 'Muebles altos, bajos y columna de la cocina.',
    source: 'Propuesta: el plano no indica este acabado.',
  },
  {
    id: 'encimera',
    name: 'Encimera · gris claro moteado',
    group: 'base',
    color: '#FFFFFF',
    roughness: 0.34,
    texture: 'speckle',
    tile: 0.9,
    bump: 0.3,
    usage: 'Encimera, frente de cocina y vierteaguas interior.',
    source: 'Propuesta: el plano no indica este acabado.',
  },

  // ── Propuesta de interiorismo (mid-century + japandi) ─────────────────
  { id: 'nogal', name: 'Nogal claro', group: 'decoracion', color: '#C2966A', roughness: 0.55, texture: 'walnut', tile: 1.1, bump: 0.6, local: true, usage: 'Mesas, sillas, aparador, baldas, mesillas y marcos.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'nogalOscuro', name: 'Nogal oscuro', group: 'decoracion', color: '#5E3D2A', roughness: 0.5, texture: 'walnut', tile: 1.1, bump: 0.6, local: true, usage: 'Mueble de TV.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'robleMueble', name: 'Roble claro aceitado', group: 'decoracion', color: '#C79D6E', roughness: 0.55, texture: 'grain', tile: 1.1, bump: 0.6, local: true, usage: 'Camas, muebles de baño, consola, estantes.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'teca', name: 'Teca de exterior', group: 'decoracion', color: '#A8764B', roughness: 0.7, texture: 'grain', tile: 1.0, bump: 1, local: true, usage: 'Mobiliario de terraza.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'linoAvena', name: 'Lino avena', group: 'decoracion', color: '#D4C7B2', roughness: 0.95, texture: 'linen', tile: 0.35, local: true, sheen: 0.35, usage: 'Tapicería del sofá y de las sillas.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'linoBlanco', name: 'Lino blanco roto', group: 'decoracion', color: '#F1ECE2', roughness: 0.95, texture: 'linen', tile: 0.35, local: true, sheen: 0.35, usage: 'Ropa de cama y toallas.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'linoNatural', name: 'Lino natural (cortinas)', group: 'decoracion', color: '#E6DCCB', roughness: 0.95, texture: 'linen', tile: 0.3, local: true, sheen: 0.25, usage: 'Textiles y detalles.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'linoCortina', name: 'Lino blanco roto (cortinas)', group: 'decoracion', color: '#EEE8DC', roughness: 0.95, texture: 'linen', tile: 0.3, local: true, sheen: 0.3, usage: 'Cortinas del techo al suelo, con riel blanco, y estor de la habitación 3.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'yute', name: 'Yute', group: 'decoracion', color: '#B9A27C', roughness: 1, texture: 'jute', tile: 0.4, local: true, usage: 'Alfombras de pasillo.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'boucle', name: 'Lana bouclé', group: 'decoracion', color: '#EDE6DA', roughness: 1, texture: 'boucle', tile: 0.25, local: true, sheen: 0.4, usage: 'Cojines y detalles textiles.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'cueroCognac', name: 'Cuero coñac', group: 'decoracion', color: '#8A5536', roughness: 0.5, texture: 'leather', tile: 0.35, local: true, usage: 'Detalles: respaldo de la silla de trabajo y calzado.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'salvia', name: 'Textil verde salvia', group: 'decoracion', color: '#8E9A78', roughness: 0.95, texture: 'linen', tile: 0.3, local: true, sheen: 0.35, usage: 'Mantas y cojines.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'terracotaTextil', name: 'Textil terracota apagado', group: 'decoracion', color: '#B47454', roughness: 0.95, texture: 'linen', tile: 0.3, local: true, sheen: 0.35, usage: 'Cojines de contraste.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'metalNegro', name: 'Acero negro mate', group: 'decoracion', color: '#1F1E1C', roughness: 0.5, metalness: 0.6, detail: 'plaster', detailTile: 0.12, bump: 0.2, local: true, usage: 'Grifería, lámparas, perfiles, marcos y barandilla.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'laton', name: 'Latón cepillado', group: 'decoracion', color: '#B39060', roughness: 0.38, metalness: 1, usage: 'Detalles de lámparas.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'ceramica', name: 'Cerámica esmaltada blanca', group: 'decoracion', color: '#F4F2ED', roughness: 0.3, clearcoat: 0.6, usage: 'Sanitarios, lavabos y jarrones.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'terracota', name: 'Terracota', group: 'decoracion', color: '#B5714F', roughness: 0.85, texture: 'cement', tile: 0.5, bump: 0.5, local: true, usage: 'Jarrones, cuencos y tazas.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'barroHueso', name: 'Barro liso hueso', group: 'decoracion', color: '#E3D9CA', roughness: 0.82, detail: 'plaster', detailTile: 0.3, bump: 0.04, local: true, usage: 'Macetas.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'barroArena', name: 'Barro liso arena', group: 'decoracion', color: '#CDBBA1', roughness: 0.84, detail: 'plaster', detailTile: 0.3, bump: 0.04, local: true, usage: 'Macetas y jardineras de barandilla.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'barroTopo', name: 'Barro liso topo', group: 'decoracion', color: '#A39586', roughness: 0.84, detail: 'plaster', detailTile: 0.3, bump: 0.04, local: true, usage: 'Macetas y jardineras de la terraza.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'lacado', name: 'Lacado blanco roto', group: 'decoracion', color: '#F0ECE4', roughness: 0.45, detail: 'plaster', detailTile: 0.25, bump: 0.08, usage: 'Puertas interiores y armarios empotrados.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'carpinteria', name: 'Carpintería exterior blanca', group: 'decoracion', color: '#F5F5F3', roughness: 0.4, usage: 'Ventanas y ventanal (como en los renders).', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'fachada', name: 'Fachada exterior', group: 'decoracion', color: '#DED8CD', roughness: 0.95, detail: 'plaster', detailTile: 1.2, bump: 1, usage: 'Caras exteriores de los muros.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'sueloTerraza', name: 'Porcelánico exterior gris arena', group: 'decoracion', color: '#FFFFFF', roughness: 0.8, texture: 'terraceTile', tile: 1.2, usage: 'Suelo de la terraza (60 × 60 cm).', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'fibrocemento', name: 'Fibrocemento gris', group: 'decoracion', color: '#A9A49B', roughness: 0.9, texture: 'cement', tile: 0.8, local: true, usage: 'Detalles de exterior.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'hojas', name: 'Vegetación', group: 'decoracion', color: '#5F7349', roughness: 0.8, usage: 'Plantas de interior.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'olivo', name: 'Olivo', group: 'decoracion', color: '#7D8A68', roughness: 0.85, usage: 'Olivo de la terraza.', source: 'Propuesta: el plano no indica este acabado.' },
  { id: 'papel', name: 'Papel washi', group: 'decoracion', color: '#F3E9D6', roughness: 0.9, detail: 'plaster', detailTile: 0.3, bump: 0.4, local: true, usage: 'Pantallas de lámparas.', source: 'Propuesta: el plano no indica este acabado.' },
];

export const FINISH_BY_ID = Object.fromEntries(FINISHES.map((f) => [f.id, f])) as Record<MaterialId, FinishDef>;
