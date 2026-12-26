/**
 * Mobiliario y equipamiento (posiciones en coordenadas de plano).
 *
 *  - FIXTURES: elementos fijos de obra o instalación (armarios empotrados, sanitarios, lavadora).
 *    Están siempre visibles.
 *  - FURNITURE: mobiliario y decoración. Se pueden ocultar con el botón "Muebles".
 *
 * Lista de la compra: `label` es el nombre en la pestaña "Muebles". Al elegir un producto real, se añade
 * `product: { name, shop, url, price }` y la línea muestra su enlace 🔗.
 */
import type { ExtraItem, Placement } from '../types';
import { facing } from '../common';

/** Mesa redonda del comedor y sus cuatro sillas, en diagonal: deja más de 1 m de paso hacia la terraza. */
const TABLE = { x: 5.3, y: 3.68, w: 1.05 };
const chair = (id: string, dx: number, dy: number): Placement => {
  const [x, y] = [TABLE.x + dx, TABLE.y + dy];
  return { id, type: 'diningChair', label: 'Silla de comedor de nogal claro', room: 'comedor', x, y, rot: facing(x, y, TABLE.x, TABLE.y), w: 0.46, d: 0.5, solid: true };
};

/** Mesa redonda de la terraza y sus cuatro sillas, en diagonal, en la parte ancha. */
const OUT: [number, number] = [1.1, -1.42];
const outChair = (id: string, dx: number, dy: number): Placement => {
  const [x, y] = [OUT[0] + dx, OUT[1] + dy];
  return { id, type: 'bistroChair', label: 'Silla de teca', room: 'terraza', x, y, rot: facing(x, y, OUT[0], OUT[1]), w: 0.44, d: 0.48, solid: true };
};

/** Cuadro del pasillo, con su foco en el carril del techo. */
const gallery = (id: string, y: number, variant: number): Placement => ({
  id, label: 'Pintura con marco negro fino', type: 'galleryArt', room: 'distribuidor', x: 3.05, y, rot: -90, w: 0.5, h: 0.7, z: 1.52, variant, mount: 'wall',
});

/** Eje común del sofá, la TV y la mesa de centro. */
const TV_Y = 1.42;

export const FIXTURES: Placement[] = [
  { id: 'armario-hab1-a', type: 'wardrobe', room: 'dormitorio1', x: 3.035, y: 1.445, rot: -90, w: 1.83, d: 0.59, variant: 'sliding', solid: true },
  { id: 'armario-hab1-b', type: 'wardrobe', room: 'dormitorio1', x: 3.035, y: 3.27, rot: -90, w: 1.82, d: 0.59, variant: 'sliding', solid: true },
  { id: 'armario-hab2', type: 'wardrobe', room: 'dormitorio2', x: 1.605, y: 12.205, rot: 90, w: 2.27, d: 0.57, variant: 'sliding', solid: true },
  { id: 'armario-hab3', type: 'wardrobe', room: 'dormitorio3', x: 3.355, y: 11.865, rot: 90, w: 1.87, d: 0.57, variant: 'sliding', solid: true },
  { id: 'armario-pasillo', type: 'wardrobe', room: 'distribuidor', x: 1.87, y: 8.56, rot: 90, w: 1.36, d: 0.56, variant: 'hinged', solid: true },

  { id: 'lavadora', type: 'washer', label: 'Lavadora', room: 'lavadero', x: 1.59, y: 6.65, rot: 90, w: 0.6, d: 0.6, solid: true },

  // Baño 1: lavabo e inodoro en la pared del fondo y ducha a todo el ancho, como en el plano.
  { id: 'lavabo-bano1', type: 'vanity', room: 'bano1', x: 0.33, y: 4.34, rot: 90, w: 0.8, d: 0.46, solid: true },
  { id: 'espejo-bano1', type: 'roundMirror', variant: 'led', room: 'bano1', x: 0.1, y: 4.34, rot: 90, w: 0.75, z: 1.6, mount: 'wall' },
  { id: 'inodoro-bano1', type: 'toilet', room: 'bano1', x: 0.37, y: 5.1, rot: 90, w: 0.36, d: 0.54, solid: true },
  { id: 'ducha-bano1', type: 'shower', room: 'bano1', x: 0.85, y: 5.84, rot: 0, w: 1.5, d: 0.7 },
  { id: 'toallero-bano1', type: 'towelRail', room: 'bano1', x: 1.6, y: 5.0, rot: -90, w: 0.45, z: 1.05, mount: 'wall' },

  // Baño 2: lavabo e inodoro en la pared de la cocina y ducha al fondo.
  { id: 'lavabo-bano2', type: 'vanity', room: 'bano2', x: 3.64, y: 8.33, rot: 180, w: 0.8, d: 0.46, solid: true },
  { id: 'espejo-bano2', type: 'roundMirror', room: 'bano2', x: 3.64, y: 8.1, rot: 180, w: 0.7, z: 1.58, mount: 'wall' },
  { id: 'inodoro-bano2', type: 'toilet', room: 'bano2', x: 4.42, y: 8.37, rot: 180, w: 0.36, d: 0.54, solid: true },
  { id: 'ducha-bano2', type: 'shower', variant: 'invertida', room: 'bano2', x: 5.11, y: 8.9, rot: -90, w: 1.6, d: 0.7 },
];

export const FURNITURE: Placement[] = [
  // ── Salón ──────────────────────────────────────────────────────────────
  { id: 'sofa', label: 'Sofá de lino avena de tres plazas', type: 'sofa', room: 'salon', x: 5.7, y: TV_Y, rot: -90, w: 2.4, d: 0.9, solid: true },
  { id: 'mesa-centro', label: 'Mesa de centro ovalada de nogal claro', type: 'coffeeTable', room: 'salon', x: 4.74, y: TV_Y, rot: 90, w: 0.95, d: 0.46, solid: true },
  { id: 'alfombra-salon', label: 'Alfombra de lana de pelo largo, marfil con rombos', type: 'rug', room: 'salon', x: 4.68, y: TV_Y, rot: 90, w: 2.5, d: 1.6, variant: 'berber' },
  { id: 'panel-tv', label: 'Panel de listones de roble', type: 'slatPanel', room: 'salon', x: 3.41, y: TV_Y, rot: 90, w: 2.4, h: 2.44, z: 1.25, mount: 'wall' },
  { id: 'mueble-tv', label: 'Mueble de TV de nogal oscuro', type: 'tvUnit', room: 'salon', x: 3.61, y: TV_Y, rot: 90, w: 2.0, d: 0.35, variant: 'sin-tv-oscuro', solid: true },
  { id: 'tv', label: 'Televisor de 55" tipo cuadro, con marco de nogal claro', type: 'frameTv', room: 'salon', x: 3.436, y: TV_Y, rot: 90, w: 1.27, h: 0.75, z: 1.28, mount: 'wall' },
  { id: 'lampara-rosco', label: 'Lámpara de mesa con forma de rosco, naranja cálido', type: 'ringLamp', room: 'salon', x: 3.61, y: 2.2, rot: 90, w: 0.3, d: 0.3, h: 0.1, z: 0.6 },
  { id: 'vela', label: 'Vela ancha de tres mechas', type: 'candle', room: 'salon', x: 3.62, y: 0.62, rot: 90, w: 0.12, d: 0.12, h: 0.09, z: 0.6 },
  { id: 'cuadro-grande', label: 'Pintura abstracta de gran formato con marco de nogal claro', type: 'artwork', room: 'salon', x: 6.16, y: 1.28, rot: -90, w: 1.4, h: 1.05, z: 1.6, variant: 12, frame: 'nogal', mount: 'wall' },
  { id: 'cuadro-pequeno', label: 'Lámina con marco de nogal claro', type: 'artwork', room: 'salon', x: 6.16, y: 2.38, rot: -90, w: 0.48, h: 0.66, z: 1.6, variant: 5, frame: 'nogal', mount: 'wall' },
  { id: 'lampara-pie-salon', label: 'Lámpara de pie con pantalla de papel', type: 'floorLamp', room: 'salon', x: 5.9, y: 2.86, rot: -90 },
  { id: 'ficus-salon', label: 'Ficus grande con maceta', type: 'plant', room: 'salon', x: 3.71, y: 2.76, rot: 0, w: 0.44, d: 0.44, variant: 'large', solid: true },
  { id: 'cortinas-salon', label: 'Cortinas de lino blanco roto, del techo al suelo, con riel blanco', type: 'curtains', variant: 'techo', room: 'salon', x: 4.79, y: 0, rot: 180, w: 2.7, h: 2.5, mount: 'wall' },
  // Delante de la hoja fija del ventanal, fuera del paso.
  { id: 'potus-colgante', label: 'Potus colgante', type: 'hangingPlant', room: 'salon', x: 5.55, y: 0.4, mount: 'ceiling' },

  // ── Comedor ────────────────────────────────────────────────────────────
  { id: 'mesa-comedor', label: 'Mesa de comedor redonda de nogal claro para cuatro', type: 'diningTable', room: 'comedor', x: TABLE.x, y: TABLE.y, rot: 0, w: TABLE.w, d: TABLE.w, solid: true },
  chair('silla-1', -0.48, -0.48),
  chair('silla-2', 0.48, -0.48),
  chair('silla-3', 0.48, 0.48),
  chair('silla-4', -0.48, 0.48),
  { id: 'colgante-comedor', label: 'Lámpara de papel, esfera aplastada de 62 cm', type: 'pendant', variant: 'paper', room: 'comedor', x: TABLE.x, y: TABLE.y, mount: 'ceiling' },
  { id: 'cuadro-comedor', label: 'Lámina con marco de nogal claro', type: 'artwork', room: 'comedor', x: 6.16, y: TABLE.y, rot: -90, w: 0.8, h: 0.6, z: 1.55, variant: 9, frame: 'nogal', mount: 'wall' },
  { id: 'estante-1', label: 'Estante blanco fino', type: 'wallShelf', room: 'comedor', x: 3.41, y: 3.86, rot: 90, w: 0.95, d: 0.2, z: 1.4, variant: 0, mount: 'wall' },
  { id: 'estante-2', label: 'Estante blanco fino', type: 'wallShelf', room: 'comedor', x: 3.41, y: 3.86, rot: 90, w: 0.95, d: 0.2, z: 1.86, variant: 1, mount: 'wall' },
  { id: 'ficus-comedor', label: 'Ficus estrecho con maceta', type: 'plant', room: 'comedor', x: 3.61, y: 5.38, rot: 0, w: 0.32, d: 0.32, variant: 'slim', solid: true },

  // ── Cocina ─────────────────────────────────────────────────────────────
  { id: 'balda-cocina-1', label: 'Balda de nogal claro con vajilla', type: 'wallShelf', room: 'cocina', x: 6.16, y: 6.08, rot: -90, w: 1.24, d: 0.24, z: 1.47, variant: 'vajilla', mount: 'wall' },
  { id: 'balda-cocina-2', label: 'Balda de nogal claro con potus', type: 'wallShelf', room: 'cocina', x: 6.16, y: 6.08, rot: -90, w: 1.24, d: 0.24, z: 1.9, variant: 'libros', mount: 'wall' },
  { id: 'aromaticas', label: 'Macetas de aromáticas', type: 'plant', room: 'cocina', x: 5.9, y: 5.68, rot: -90, z: 0.9, w: 0.36, d: 0.12, variant: 'herbs' },
  // Dos taburetes en la barra de la península, del lado del comedor.
  { id: 'taburete-1', label: 'Taburete alto de teca y metal negro', type: 'barStool', room: 'cocina', x: 5.23, y: 5.02, w: 0.36, d: 0.36, solid: true },
  { id: 'taburete-2', label: 'Taburete alto de teca y metal negro', type: 'barStool', room: 'cocina', x: 5.84, y: 5.02, w: 0.36, d: 0.36, solid: true },

  // ── Habitación 1 ───────────────────────────────────────────────────────
  { id: 'cama-160', label: 'Cama de roble para colchón de 1,60', type: 'bed', room: 'dormitorio1', x: 1.01, y: 1.75, rot: 90, w: 1.7, d: 1.98, variant: 'oak', solid: true },
  { id: 'mesilla-1a', label: 'Mesilla de noche de nogal claro', type: 'nightstand', variant: 'sin-lampara', room: 'dormitorio1', x: 0.2, y: 2.83, rot: 90, w: 0.38, d: 0.36, solid: true },
  { id: 'mesilla-1b', label: 'Mesilla de noche de nogal claro', type: 'nightstand', variant: 'sin-lampara', room: 'dormitorio1', x: 0.2, y: 0.67, rot: 90, w: 0.38, d: 0.36, solid: true },
  { id: 'foco-mesilla-1a', label: 'Aplique foco negro de luz cálida, orientado hacia abajo', type: 'sconce', variant: 'foco', room: 'dormitorio1', x: 0, y: 2.83, rot: 90, z: 1.25, mount: 'wall' },
  { id: 'foco-mesilla-1b', label: 'Aplique foco negro de luz cálida, orientado hacia abajo', type: 'sconce', variant: 'foco', room: 'dormitorio1', x: 0, y: 0.67, rot: 90, z: 1.25, mount: 'wall' },
  { id: 'lamina-hab1', label: 'Lámina enmarcada', type: 'artwork', room: 'dormitorio1', x: 0, y: 1.75, rot: 90, w: 1.2, h: 0.5, z: 1.58, variant: 3, mount: 'wall' },
  { id: 'alfombra-hab1', label: 'Alfombra de lana', type: 'rug', room: 'dormitorio1', x: 1.42, y: 1.75, rot: 90, w: 2.5, d: 1.7, variant: 'wool' },
  { id: 'cortinas-hab1', label: 'Cortinas de lino blanco roto, del techo al suelo, con riel blanco', type: 'curtains', variant: 'techo', room: 'dormitorio1', x: 1.36, y: 0, rot: 180, w: 2.0, h: 2.5, mount: 'wall' },
  { id: 'kentia-hab1', label: 'Kentia con maceta', type: 'plant', room: 'dormitorio1', x: 0.34, y: 3.4, w: 0.38, d: 0.38, variant: 'palm', solid: true },
  { id: 'potus-hab1', label: 'Potus colgante', type: 'hangingPlant', room: 'dormitorio1', x: 2.54, y: 0.26, mount: 'ceiling' },

  // ── Baño 1 ─────────────────────────────────────────────────────────────
  { id: 'alfombrilla-bano1', label: 'Alfombrilla de baño de algodón marrón', type: 'bathMat', room: 'bano1', x: 1.18, y: 5.2, rot: 0, w: 0.7, d: 0.5 },

  // ── Baño 2 ─────────────────────────────────────────────────────────────
  { id: 'colgante-bano2-a', label: 'Lámpara colgante de tubo opal alargado', type: 'pendant', variant: 'tubo', room: 'bano2', x: 3.24, y: 8.24, mount: 'ceiling' },
  { id: 'colgante-bano2-b', label: 'Lámpara colgante de tubo opal alargado', type: 'pendant', variant: 'tubo', room: 'bano2', x: 4.05, y: 8.24, mount: 'ceiling' },
  { id: 'alfombrilla-bano2', label: 'Alfombrilla de baño de algodón marrón', type: 'bathMat', room: 'bano2', x: 4.47, y: 9.3, rot: -90, w: 0.7, d: 0.5 },
  { id: 'perchero-bano2', label: 'Perchero negro de dos ganchos', type: 'towelHooks', room: 'bano2', x: 4.45, y: 9.7, rot: 0, w: 0.42, z: 1.62, mount: 'wall' },

  // ── Pasillo ────────────────────────────────────────────────────────────
  { id: 'aparador-pasillo', label: 'Aparador de nogal claro con tres cajones y dos puertas', type: 'sideboard', room: 'distribuidor', x: 1.88, y: 5.36, rot: 90, w: 1.2, d: 0.34, h: 0.8, solid: true },
  { id: 'espejo-pasillo', label: 'Espejo redondo', type: 'roundMirror', room: 'distribuidor', x: 1.71, y: 5.36, rot: 90, w: 0.8, z: 1.62, mount: 'wall' },
  gallery('galeria-1', 6.1, 14),
  gallery('galeria-2', 6.8, 15),
  gallery('galeria-3', 7.5, 18),
  gallery('galeria-4', 8.2, 19),
  { id: 'focos-galeria', label: 'Carril negro con cuatro focos orientables', type: 'trackLight', room: 'distribuidor', x: 2.58, y: 7.15, rot: -90, w: 2.7, variant: 0, mount: 'ceiling' },
  { id: 'alfombra-pasillo', label: 'Alfombra de pasillo de yute', type: 'rug', room: 'distribuidor', x: 2.6, y: 7.0, rot: 0, w: 0.6, d: 3.4, variant: 'jute' },
  { id: 'potus-pasillo', label: 'Potus con maceta', type: 'plant', room: 'distribuidor', x: 1.86, y: 5.86, z: 0.8, w: 0.2, d: 0.2, variant: 'trailing' },

  // ── Recibidor ──────────────────────────────────────────────────────────
  { id: 'perchero-recibidor', label: 'Perchero de pared de roble', type: 'coatHooks', room: 'recibidor', x: 1.61, y: 9.59, rot: 90, w: 0.42, z: 1.65, mount: 'wall' },

  // ── Lavadero ───────────────────────────────────────────────────────────
  { id: 'balda-lavadero-1', label: 'Balda de nogal claro con cestos', type: 'wallShelf', room: 'lavadero', x: 1.28, y: 7.04, rot: 90, w: 1.36, d: 0.3, z: 1.45, variant: 'cestas', mount: 'wall' },
  { id: 'balda-lavadero-2', label: 'Balda de nogal claro con toallas', type: 'wallShelf', room: 'lavadero', x: 1.28, y: 7.04, rot: 90, w: 1.36, d: 0.3, z: 1.88, variant: 'toallas', mount: 'wall' },

  // ── Habitación 2: dos camas, como en el plano ──────────────────────────
  { id: 'cama-2a', label: 'Cama de roble para colchón de 0,90', type: 'bed', room: 'dormitorio2', x: 2.31, y: 15.9, rot: 90, w: 0.98, d: 1.94, variant: 'oak', solid: true },
  { id: 'cama-2b', label: 'Cama de roble para colchón de 0,90', type: 'bed', room: 'dormitorio2', x: 2.31, y: 14.54, rot: 90, w: 0.98, d: 1.94, variant: 'oak', solid: true },
  { id: 'mesilla-2', label: 'Mesilla de noche de nogal claro con lámpara', type: 'nightstand', room: 'dormitorio2', x: 1.52, y: 15.22, rot: 90, w: 0.34, d: 0.36, solid: true },
  { id: 'lamina-2a', label: 'Lámina con marco de nogal claro', type: 'artwork', room: 'dormitorio2', x: 1.32, y: 15.9, rot: 90, w: 0.5, h: 0.66, z: 1.6, variant: 7, frame: 'nogal', mount: 'wall' },
  { id: 'lamina-2b', label: 'Lámina con marco de nogal claro', type: 'artwork', room: 'dormitorio2', x: 1.32, y: 14.54, rot: 90, w: 0.5, h: 0.66, z: 1.6, variant: 10, frame: 'nogal', mount: 'wall' },
  { id: 'estante-hab2', label: 'Estante blanco fino', type: 'wallShelf', room: 'dormitorio2', x: 2.55, y: 16.8, rot: 0, w: 0.95, d: 0.2, z: 1.5, variant: 0, mount: 'wall' },
  { id: 'alfombra-hab2', label: 'Alfombra de lana', type: 'rug', room: 'dormitorio2', x: 2.55, y: 15.22, rot: 90, w: 2.9, d: 1.7, variant: 'wool' },
  { id: 'cortinas-hab2', label: 'Cortinas de lino blanco roto, del techo al suelo, con riel blanco', type: 'curtains', variant: 'techo', room: 'dormitorio2', x: 3.65, y: 15.35, rot: -90, w: 1.9, h: 2.5, mount: 'wall' },
  { id: 'sansevieria-hab2', label: 'Sansevieria con maceta', type: 'plant', room: 'dormitorio2', x: 3.44, y: 13.76, w: 0.3, d: 0.3, variant: 'snake', solid: true },
  { id: 'potus-hab2', label: 'Potus colgante', type: 'hangingPlant', room: 'dormitorio2', x: 3.4, y: 16.52, mount: 'ceiling' },
  { id: 'lamina-paso-hab2-a', label: 'Lámina con marco de nogal claro', type: 'artwork', room: 'dormitorio2', x: 2.95, y: 12.2, rot: -90, w: 0.42, h: 0.58, z: 1.52, variant: 8, frame: 'nogal', mount: 'wall' },
  { id: 'lamina-paso-hab2-b', label: 'Lámina con marco de nogal claro', type: 'artwork', room: 'dormitorio2', x: 2.95, y: 12.78, rot: -90, w: 0.42, h: 0.58, z: 1.52, variant: 6, frame: 'nogal', mount: 'wall' },

  // ── Habitación 3: cama de 1,35 y escritorio bajo la ventana ────────────
  { id: 'cama-3', label: 'Cama de roble para colchón de 1,35', type: 'bed', room: 'dormitorio3', x: 5.15, y: 10.95, rot: -90, w: 1.45, d: 1.98, variant: 'oak', solid: true },
  { id: 'mesilla-3a', label: 'Mesilla de noche de nogal claro con lámpara', type: 'nightstand', room: 'dormitorio3', x: 5.96, y: 10.03, rot: -90, w: 0.34, d: 0.36, solid: true },
  { id: 'mesilla-3b', label: 'Mesilla de noche de nogal claro con lámpara', type: 'nightstand', room: 'dormitorio3', x: 5.96, y: 11.87, rot: -90, w: 0.34, d: 0.36, solid: true },
  { id: 'lamina-hab3', label: 'Lámina enmarcada', type: 'artwork', room: 'dormitorio3', x: 6.16, y: 10.95, rot: -90, w: 0.9, h: 0.6, z: 1.58, variant: 2, mount: 'wall' },
  { id: 'alfombra-hab3', label: 'Alfombra de lana', type: 'rug', room: 'dormitorio3', x: 4.72, y: 10.95, rot: 90, w: 2.1, d: 1.6, variant: 'wool' },
  { id: 'escritorio', label: 'Escritorio de roble y nogal', type: 'desk', room: 'dormitorio3', x: 5.07, y: 12.96, rot: 0, w: 1.5, d: 0.6, solid: true },
  { id: 'silla-trabajo', label: 'Silla de escritorio', type: 'officeChair', room: 'dormitorio3', x: 5.07, y: 12.45, rot: 180, w: 0.58, d: 0.58, solid: true },
  { id: 'estor-hab3', label: 'Estor enrollable de lino blanco roto', type: 'rollerBlind', variant: 'blanco', room: 'dormitorio3', x: 5.07, y: 13.28, rot: 0, w: 1.4, h: 0.45, z: 1.97, mount: 'wall' },
  { id: 'ficus-hab3', label: 'Ficus pequeño con maceta', type: 'plant', room: 'dormitorio3', x: 3.93, y: 13.0, w: 0.36, d: 0.36, variant: 'medium', solid: true },
  { id: 'sansevieria-hab3', label: 'Sansevieria con maceta', type: 'plant', room: 'dormitorio3', x: 5.99, y: 13.1, w: 0.3, d: 0.3, variant: 'snake', solid: true },

  // ── Terraza ────────────────────────────────────────────────────────────
  { id: 'mesa-terraza', label: 'Mesa redonda de teca para cuatro', type: 'bistroTable', room: 'terraza', x: OUT[0], y: OUT[1], w: 0.95, d: 0.95, solid: true },
  outChair('silla-terraza-1', -0.5, -0.5),
  outChair('silla-terraza-2', 0.5, -0.5),
  outChair('silla-terraza-3', 0.5, 0.5),
  outChair('silla-terraza-4', -0.5, 0.5),
  { id: 'lampara-terraza', label: 'Lamparita de piedra', type: 'tableLamp', room: 'terraza', x: OUT[0], y: OUT[1], z: 0.75 },
  // Dos butacas y una mesita ante la hoja fija del ventanal: la hoja practicable queda libre.
  { id: 'butaca-terraza-1', label: 'Butaca de teca con cojines de lino', type: 'loungeChair', variant: 'teca', room: 'terraza', x: 5.79, y: -0.87, rot: -8, w: 0.72, d: 0.78, solid: true },
  { id: 'butaca-terraza-2', label: 'Butaca de teca con cojines de lino', type: 'loungeChair', variant: 'teca', room: 'terraza', x: 4.97, y: -0.87, rot: 8, w: 0.72, d: 0.78, solid: true },
  { id: 'mesita-terraza', label: 'Mesita auxiliar de exterior', type: 'sideTable', room: 'terraza', x: 5.38, y: -1.68, solid: true },
  { id: 'alfombra-terraza', label: 'Alfombra de fibra para exterior', type: 'rug', room: 'terraza', x: 5.2, y: -1.2, rot: 0, w: 2.0, d: 1.5, variant: 'jute' },
  { id: 'guirnalda', label: 'Guirnalda de bombillas de luz cálida', type: 'stringLights', room: 'terraza', x: 2.41, y: -2.12, rot: 0, w: 7.3, mount: 'ceiling' },
  { id: 'farol-1', label: 'Farol negro con vela', type: 'lantern', room: 'terraza', x: 0.1, y: -0.62, w: 0.22, d: 0.22, h: 0.42, solid: true },
  { id: 'farol-2', label: 'Farol negro con vela', type: 'lantern', room: 'terraza', x: 2.18, y: -2.52, w: 0.18, d: 0.18, h: 0.3, solid: true },
  { id: 'olivo', label: 'Olivo con maceta', type: 'oliveTree', room: 'terraza', x: -1.05, y: -2.36, w: 0.5, d: 0.5, solid: true },
  { id: 'jazmin', label: 'Jazmín con celosía', type: 'plant', room: 'terraza', x: -1.42, y: -1.45, rot: 90, w: 0.55, d: 0.25, variant: 'climber', mount: 'wall', solid: true },
  { id: 'kentia-terraza', label: 'Kentia con maceta', type: 'plant', room: 'terraza', x: -1.05, y: -0.72, w: 0.38, d: 0.38, variant: 'palm', solid: true },
  { id: 'jardinera', label: 'Jardinera con gramíneas', type: 'planter', room: 'terraza', x: 0.55, y: -2.56, rot: 180, w: 1.2, d: 0.28, solid: true },
  { id: 'lavanda', label: 'Lavanda con maceta', type: 'plant', room: 'terraza', x: 1.6, y: -2.5, w: 0.38, d: 0.38, variant: 'lavender', solid: true },
  { id: 'sansevieria-terraza', label: 'Sansevieria con maceta', type: 'plant', room: 'terraza', x: 3.5, y: -0.56, w: 0.3, d: 0.3, variant: 'snake', solid: true },
  { id: 'jardinera-barandilla-1', label: 'Jardinera de barandilla', type: 'plant', room: 'terraza', x: 3.2, y: -2.4, rot: 180, w: 0.8, d: 0.2, z: 0.92, variant: 'railBox', mount: 'wall' },
  { id: 'jardinera-barandilla-2', label: 'Jardinera de barandilla', type: 'plant', room: 'terraza', x: 4.1, y: -2.4, rot: 180, w: 0.8, d: 0.2, z: 0.92, variant: 'railBox', mount: 'wall' },
  { id: 'jardinera-barandilla-3', label: 'Jardinera de barandilla', type: 'plant', room: 'terraza', x: 5.0, y: -2.4, rot: 180, w: 0.8, d: 0.2, z: 0.92, variant: 'railBox', mount: 'wall' },
  { id: 'platanera-terraza', label: 'Platanera con maceta', type: 'plant', room: 'terraza', x: 5.98, y: -2.08, w: 0.32, d: 0.32, variant: 'banana', solid: true },
  { id: 'jazmin-2', label: 'Jazmín con celosía', type: 'plant', room: 'terraza', x: -0.72, y: -0.35, rot: 0, w: 0.55, d: 0.25, variant: 'climber', mount: 'wall', solid: true },
  { id: 'ficus-terraza', label: 'Ficus grande con maceta', type: 'plant', room: 'terraza', x: 2.72, y: -0.66, w: 0.44, d: 0.44, variant: 'large', solid: true },
  { id: 'jardinera-2', label: 'Jardinera con gramíneas', type: 'planter', room: 'terraza', x: -0.42, y: -2.56, rot: 180, w: 0.7, d: 0.28, solid: true },
  { id: 'potus-terraza-1', label: 'Potus colgante', type: 'hangingPlant', room: 'terraza', x: 3.3, y: -2.1, mount: 'ceiling' },
  { id: 'potus-terraza-2', label: 'Potus colgante', type: 'hangingPlant', room: 'terraza', x: 2.1, y: -2.45, mount: 'ceiling' },
  { id: 'aplique-terraza-1', label: 'Aplique negro de luz arriba y abajo', type: 'sconce', variant: 'doble', room: 'terraza', x: 3.4, y: -0.35, rot: 0, z: 1.9, mount: 'wall' },
  { id: 'aplique-terraza-2', label: 'Aplique negro de luz arriba y abajo', type: 'sconce', variant: 'doble', room: 'terraza', x: 0.3, y: -0.35, rot: 0, z: 1.9, mount: 'wall' },
];

/** Equipamiento que forma parte de otro objeto del 3D, pero se compra aparte. */
export const EXTRAS: ExtraItem[] = [
  { id: 'frigorifico', room: 'cocina', label: 'Frigorífico integrado' },
  { id: 'horno', room: 'cocina', label: 'Horno en columna' },
  { id: 'placa', room: 'cocina', label: 'Placa de inducción' },
  { id: 'lavavajillas', room: 'cocina', label: 'Lavavajillas integrado' },
  { id: 'cafetera', room: 'cocina', label: 'Cafetera' },
  { id: 'toallas', room: 'bano2', label: 'Toalla de algodón color chocolate', qty: 2 },
];
