import { describe, expect, it } from 'vitest';
import { CASA } from '../src/data/casa';
import { PLAN_AREAS, PLAN_DIMENSIONS as DIM, PLAN_TOTAL } from '../src/data/casa/plan';
import type { HomeData, Placement, Rect, RoomId } from '../src/data/types';
import {
  boundsOf,
  buildCollisionWorld,
  doorSwingRect,
  footprint,
  inRect,
  isFree,
  kitchenRects,
  lineFrame,
  lineLocal,
  polyArea,
  rectsOverlap,
  roomPolys,
  shrink,
  splitWall,
} from '../src/lib/geometry';

const W = (r: Rect) => +(r.x1 - r.x0).toFixed(3);
const D = (r: Rect) => +(r.y1 - r.y0).toFixed(3);
const floorItems = (list: Placement[]) => list.filter((p) => p.mount !== 'wall' && p.mount !== 'ceiling');
/** Las sillas se meten bajo su mesa o escritorio: ese solape es intencionado. */
const tucked = (a: Placement, b: Placement) => (/Chair$/.test(a.type) && /(Table|[dD]esk)$/.test(b.type)) || (/Chair$/.test(b.type) && /(Table|[dD]esk)$/.test(a.type));

/** Esquinas reales de la huella, con el giro. */
const cornersOf = (p: Placement): [number, number][] => {
  const [w, d] = [p.w ?? 0.4, p.d ?? p.w ?? 0.4];
  const a = ((p.rot ?? 0) * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([i, j]) => [p.x + (i * w * c) / 2 - (j * d * s) / 2, p.y + (i * w * s) / 2 + (j * d * c) / 2]);
};
/** Solape de dos huellas giradas (ejes separadores). `tol` = holgura admitida. */
const overlapTurned = (a: Placement, b: Placement, tol: number) => {
  const [A, B] = [cornersOf(a), cornersOf(b)];
  return [A, B].every((q) =>
    [0, 1].every((i) => {
      const [ux, uy] = [q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]];
      const l = Math.hypot(ux, uy);
      const on = (r: [number, number][]) => r.map(([x, y]) => (x * ux + y * uy) / l);
      const [pa, pb] = [on(A), on(B)];
      return Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb)) > tol;
    }),
  );
};

const areaOf = (ids: RoomId[]) => ids.flatMap((id) => roomPolys(CASA, id)).reduce((s, p) => s + polyArea(p), 0);
/** ¿La medida redondea a la cota del plano (± 1 dm por el grosor de línea)? */
const reads = (m: number, label: number) => Math.abs(m - label) <= 0.1;

describe('El modelo cuadra con el plano', () => {
  const g = CASA.rooms;

  for (const a of PLAN_AREAS) {
    it(`${a.label}: ${a.plan} m²`, () => {
      const m2 = areaOf(a.rooms);
      // 2 % o, en las estancias pequeñas, el redondeo del plano a 0,1 m².
      expect(Math.abs(m2 - a.plan), `${m2.toFixed(2)} m²`).toBeLessThanOrEqual(Math.max(a.plan * 0.02, 0.1));
    });
  }

  it('el total útil interior cuadra con el cuadro de superficies (±1 %)', () => {
    const total = PLAN_AREAS.filter((a) => a.label !== 'Terraza cubierta').reduce((s, a) => s + areaOf(a.rooms), 0);
    expect(Math.abs(total - PLAN_TOTAL) / PLAN_TOTAL, `${total.toFixed(2)} m²`).toBeLessThanOrEqual(0.01);
  });

  it('las medidas de cada estancia coinciden con las cotas del plano', () => {
    const day = boundsOf([...g.salon.rects, g.comedor.rects[0], g.cocina.rects[0]]);
    const pairs: [string, number, number][] = [
      ['zona de día, largo', D(day), DIM.zonaDia[0]],
      ['zona de día, ancho', W(day), DIM.zonaDia[1]],
      ['habitación 1, largo', D(g.dormitorio1.rects[0]), DIM.dormitorio1[0]],
      ['habitación 1, ancho', W(g.dormitorio1.rects[0]), DIM.dormitorio1[1]],
      ['habitación 2, largo', D(g.dormitorio2.rects[0]), DIM.dormitorio2[0]],
      ['habitación 2, ancho', W(g.dormitorio2.rects[0]), DIM.dormitorio2[1]],
      ['habitación 2, paso', W(g.dormitorio2.rects[1]), DIM.pasoDormitorio2],
      ['habitación 3, largo', D(g.dormitorio3.rects[0]), DIM.dormitorio3[0]],
      ['habitación 3, ancho', W(g.dormitorio3.rects[0]), DIM.dormitorio3[1]],
      ['baño 1, largo', D(g.bano1.rects[0]), DIM.bano1[0]],
      ['baño 1, ancho', W(g.bano1.rects[0]), DIM.bano1[1]],
      ['baño 2, largo', W(g.bano2.rects[0]), DIM.bano2[0]],
      ['baño 2, ancho', D(g.bano2.rects[0]), DIM.bano2[1]],
      ['recibidor, largo', D(g.recibidor.rects[0]), DIM.recibidor[0]],
      ['recibidor, ancho', W(g.recibidor.rects[0]), DIM.recibidor[1]],
      ['pasillo, ancho', g.distribuidor.rects[0].x1 - g.distribuidor.rects[1].x0, DIM.pasilloAncho],
      ['armario hab. 2', CASA.fixtures.find((p) => p.id === 'armario-hab2')!.w!, DIM.armarioHab2],
      ['armario hab. 3', CASA.fixtures.find((p) => p.id === 'armario-hab3')!.w!, DIM.armarioHab3],
      ['armario pasillo', CASA.fixtures.find((p) => p.id === 'armario-pasillo')!.w!, DIM.armarioPasillo],
      ['terraza, largo', W(boundsOf(g.terraza.rects)), DIM.terrazaLargo],
    ];
    for (const [name, m, label] of pairs) expect(reads(m, label), `${name}: ${m} m frente a ${label}`).toBe(true);
  });

  it('las estancias no se solapan entre sí', () => {
    const rects = Object.entries(g).flatMap(([id, r]) => r.rects.map((q) => ({ id, q })));
    rects.forEach((a, i) => rects.slice(i + 1).forEach((b) => expect(rectsOverlap(a.q, b.q, -0.001), `${a.id} y ${b.id}`).toBe(false)));
  });

  it('ningún muro invade una estancia', () => {
    const rooms = Object.entries(g).flatMap(([id, r]) => r.rects.map((q) => ({ id, q })));
    for (const w of [...CASA.walls.map((x) => ({ id: x.id, r: x.rect })), ...CASA.pillars.map((r, i) => ({ id: `pilar ${i}`, r }))])
      for (const { id, q } of rooms) expect(rectsOverlap(w.r, q, -0.012), `${w.id} pisa ${id}`).toBe(false);
  });
});

describe('Distribución del plano', () => {
  const get = (id: string) => [...CASA.furniture, ...CASA.fixtures].find((p) => p.id === id)!;
  const rect = (id: string) => footprint(get(id));

  it('el paso del pasillo a la terraza deja ≥ 0,95 m junto a la mesa y ≥ 0,65 m junto a la mesa de centro', () => {
    for (const p of CASA.furniture.filter((q) => q.room === 'comedor' && /^(mesa|silla)-/.test(q.id))) expect(footprint(p).x0 - 3.41, p.id).toBeGreaterThanOrEqual(0.95);
    expect(rect('mesa-centro').x0 - rect('mueble-tv').x1).toBeGreaterThanOrEqual(0.65);
  });

  it('la TV, el sofá y la mesa de centro están en el mismo eje', () => {
    expect(new Set(['sofa', 'tv', 'mueble-tv', 'mesa-centro', 'panel-tv'].map((id) => get(id).y)).size).toBe(1);
  });

  it('los pies de la cama principal dejan ≥ 0,7 m hasta el armario', () => {
    expect(rect('armario-hab1-a').x0 - rect('cama-160').x1).toBeGreaterThanOrEqual(0.7);
  });

  it('en la cocina quedan ≥ 1,2 m entre las columnas y el fregadero', () => {
    const [sink, , columns] = kitchenRects(CASA);
    expect(sink.x0 - columns.x1).toBeGreaterThanOrEqual(1.2);
  });

  it('la península deja ≥ 1 m de paso y sus taburetes no tocan las sillas del comedor', () => {
    const [, , columns, bar] = kitchenRects(CASA);
    expect(bar.x0 - columns.x1).toBeGreaterThanOrEqual(1);
    const stools = CASA.furniture.filter((p) => p.type === 'barStool');
    expect(stools.length).toBe(2);
    const chairs = Math.max(...CASA.furniture.filter((p) => p.type === 'diningChair').map((p) => footprint(p).y1));
    for (const s of stools) expect(footprint(s).y0 - chairs).toBeGreaterThanOrEqual(0.25);
  });

  it('la hoja practicable del ventanal deja ≥ 0,75 m libres hasta las butacas', () => {
    for (const p of CASA.furniture.filter((q) => /^butaca-terraza/.test(q.id))) expect(footprint(p).x0 - 3.78, p.id).toBeGreaterThanOrEqual(0.75);
  });

  it('las cortinas cuelgan del techo de su estancia', () => {
    for (const c of CASA.furniture.filter((p) => p.type === 'curtains')) expect(c.h).toBe(CASA.rooms[c.room].ceiling);
  });

  it('todo lo colgado está sobre un muro', () => {
    const walls = [...CASA.walls.map((w) => w.rect), ...CASA.railings];
    for (const p of [...CASA.furniture, ...CASA.fixtures].filter((q) => q.mount === 'wall')) expect(walls.some((r) => inRect(r, p.x, p.y, 0.03)), p.id).toBe(true);
  });

  it('no hay identificadores repetidos', () => {
    const ids = [...CASA.furniture, ...CASA.fixtures].map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

function homeChecks(home: HomeData) {
  const allRoomRects = Object.values(home.rooms).flatMap((g) => g.rects);
  const solidWallRects = [...home.walls.flatMap((w) => splitWall(w).filter((p) => p.h0 < 0.05).map((p) => p.rect)), ...home.pillars];
  const everything = [...home.furniture, ...home.fixtures];

  describe(`${home.name}: datos`, () => {
    it('cada estancia con ficha tiene geometría y viceversa', () => {
      for (const r of home.roomInfo) expect(home.rooms[r.id], r.id).toBeDefined();
      for (const id of Object.keys(home.rooms)) expect(home.roomInfo.some((r) => r.id === id), id).toBe(true);
      for (const p of everything) expect(home.rooms[p.room], `${p.id} en ${p.room}`).toBeDefined();
    });

    it('los huecos están dentro de su muro y no se solapan', () => {
      for (const w of home.walls) {
        const axisX = w.rect.x1 - w.rect.x0 >= w.rect.y1 - w.rect.y0;
        const a0 = axisX ? w.rect.x0 : w.rect.y0;
        const a1 = axisX ? w.rect.x1 : w.rect.y1;
        const ops = [...(w.openings ?? [])].sort((a, b) => a.from - b.from);
        ops.forEach((o, i) => {
          expect(o.from, o.id).toBeGreaterThanOrEqual(a0);
          expect(o.to, o.id).toBeLessThanOrEqual(a1);
          expect(o.head, o.id).toBeGreaterThan(o.sill);
          if (i > 0) expect(o.from, o.id).toBeGreaterThanOrEqual(ops[i - 1].to);
        });
      }
    });
  });

  describe(`${home.name}: mobiliario`, () => {
    it('cada objeto de suelo está dentro de alguna estancia', () => {
      // Los armarios técnicos ocupan un hueco propio fuera de las estancias.
      for (const p of floorItems(everything).filter((q) => q.type !== 'storageBlock')) {
        const f = shrink(footprint(p), 0.012);
        const pts = [
          [f.x0, f.y0],
          [f.x1, f.y0],
          [f.x0, f.y1],
          [f.x1, f.y1],
          [(f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2],
        ];
        for (const [x, y] of pts) expect(allRoomRects.some((r) => inRect(r, x, y)), `${p.id} fuera de la vivienda en (${x.toFixed(2)}, ${y.toFixed(2)})`).toBe(true);
      }
    });

    it('ningún objeto sólido atraviesa muros ni pilares', () => {
      for (const p of everything.filter((q) => q.solid)) {
        const f = shrink(footprint(p), 0.012);
        for (const r of solidWallRects) expect(rectsOverlap(f, r), `${p.id} choca con un muro`).toBe(false);
      }
    });

    it('los objetos sólidos no se solapan entre sí ni con la cocina', () => {
      const solids = everything.filter((q) => q.solid && q.mount !== 'wall');
      for (let i = 0; i < solids.length; i++) {
        for (let j = i + 1; j < solids.length; j++) {
          if (tucked(solids[i], solids[j])) continue;
          expect(overlapTurned(solids[i], solids[j], 0.03), `${solids[i].id} se solapa con ${solids[j].id}`).toBe(false);
        }
        for (const k of kitchenRects(home)) expect(rectsOverlap(shrink(footprint(solids[i]), 0.015), k), `${solids[i].id} invade la cocina`).toBe(false);
      }
    });

    it('nada atraviesa los muros oblicuos (esquinas reales, con el giro)', () => {
      const lines = home.walls.flatMap((w) => (w.line ? [w.line] : []));
      const corners = (p: Placement): [number, number][] => {
        const w = p.w ?? 0.4;
        const d = p.d ?? w;
        const a = ((p.rot ?? 0) * Math.PI) / 180;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        return [
          [-w / 2, -d / 2],
          [w / 2, -d / 2],
          [w / 2, d / 2],
          [-w / 2, d / 2],
        ].map(([u, v]) => [p.x + u * c - v * s, p.y + u * s + v * c]);
      };
      const kitchen = kitchenRects(home).map((r): [number, number][] => [
        [r.x0, r.y0],
        [r.x1, r.y0],
        [r.x1, r.y1],
        [r.x0, r.y1],
      ]);
      const shapes = [...floorItems(everything).filter((p) => p.solid).map(corners), ...kitchen];
      for (const l of lines) {
        const { L } = lineFrame(l);
        for (const pts of shapes)
          for (const [x, y] of pts) {
            const { u, s } = lineLocal(l, x, y);
            if (u > 0 && u < L) expect(s, `(${x.toFixed(2)}, ${y.toFixed(2)}) cruza un muro oblicuo`).toBeGreaterThanOrEqual(-0.005);
          }
      }
    });

    it('el barrido de las puertas queda libre', () => {
      const solids = everything.filter((q) => q.solid && q.mount !== 'wall');
      for (const w of home.walls) {
        for (const o of w.openings ?? []) {
          const sw = doorSwingRect(w, o);
          if (!sw) continue;
          for (const p of solids) expect(rectsOverlap(shrink(footprint(p), 0.01), sw), `${p.id} bloquea ${o.id}`).toBe(false);
          for (const k of kitchenRects(home)) expect(rectsOverlap(k, sw), `la cocina bloquea ${o.id}`).toBe(false);
        }
      }
    });
  });

  describe(`${home.name}: recorrido a pie`, () => {
    const world = buildCollisionWorld(home, home.furniture);

    it('los puntos de inicio de cada estancia están libres', () => {
      for (const r of home.roomInfo) expect(isFree({ x: r.walk.pos[0], y: r.walk.pos[1] }, 0.2, world), r.id).toBe(true);
    });

    it('todas las estancias son accesibles desde la entrada, con los muebles puestos', () => {
      const step = 0.05;
      const b = boundsOf(allRoomRects);
      const nx = Math.ceil((b.x1 - b.x0) / step) + 1;
      const ny = Math.ceil((b.y1 - b.y0) / step) + 1;
      const free = (i: number, j: number) => isFree({ x: b.x0 + i * step, y: b.y0 + j * step }, 0.2, world);
      const start = home.roomInfo.find((r) => r.id === 'recibidor')!.walk.pos;
      const si = Math.round((start[0] - b.x0) / step);
      const sj = Math.round((start[1] - b.y0) / step);
      const seen = new Uint8Array(nx * ny);
      const queue: number[] = [si + sj * nx];
      seen[si + sj * nx] = 1;
      while (queue.length) {
        const k = queue.pop()!;
        const i = k % nx;
        const j = (k - i) / nx;
        for (const [di, dj] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const a = i + di;
          const c = j + dj;
          if (a < 0 || c < 0 || a >= nx || c >= ny) continue;
          const kk = a + c * nx;
          if (seen[kk] || !free(a, c)) continue;
          seen[kk] = 1;
          queue.push(kk);
        }
      }
      for (const r of home.roomInfo) {
        const i = Math.round((r.walk.pos[0] - b.x0) / step);
        const j = Math.round((r.walk.pos[1] - b.y0) / step);
        expect(seen[i + j * nx], `No se puede llegar a ${r.id}`).toBe(1);
      }
    });
  });
}

homeChecks(CASA);
