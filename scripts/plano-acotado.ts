/**
 * Dibuja el plano acotado (A3, escala 1:60) con los mismos datos que el 3D.
 *   npx tsx scripts/plano-acotado.ts > public/plano-acotado.svg
 * Se orienta como el plano original: la terraza a la derecha.
 */
import { CASA } from '../src/data/casa';
import { PLAN_AREAS } from '../src/data/casa/plan';
import type { Opening, Rect, WallDef } from '../src/data/types';
import { footprint, polyArea, roomPolys, splitWall, wallAxis } from '../src/lib/geometry';

const S = 1000 / 60; // mm de papel por metro
const X0 = 38; // margen izquierdo del dibujo
const Y0 = 52;
const Y_MAX = 16.93; // extremo izquierdo de la vivienda
const X_MAX = 6.36;
/** Plano (x, y) en metros → papel en mm. */
const P = (x: number, y: number): [number, number] => [X0 + (Y_MAX - y) * S, Y0 + (X_MAX - x) * S];
const n = (v: number) => v.toFixed(2);
const m = (v: number) => v.toFixed(2).replace('.', ',');
const out: string[] = [];
const add = (s: string) => out.push(s);

const box = (r: Rect, cls: string, extra = '') => {
  const [a, b] = P(r.x1, r.y1);
  add(`<rect class="${cls}" x="${n(a)}" y="${n(b)}" width="${n((r.y1 - r.y0) * S)}" height="${n((r.x1 - r.x0) * S)}" ${extra}/>`);
};
const line = (x0: number, y0: number, x1: number, y1: number, cls: string) => {
  const [a, b] = P(x0, y0);
  const [c, d] = P(x1, y1);
  add(`<line class="${cls}" x1="${n(a)}" y1="${n(b)}" x2="${n(c)}" y2="${n(d)}"/>`);
};
const text = (px: number, py: number, t: string, cls: string, rot = 0) => add(`<text class="${cls}" x="${n(px)}" y="${n(py)}"${rot ? ` transform="rotate(${rot} ${n(px)} ${n(py)})"` : ''}>${t}</text>`);

/** Cota entre dos puntos con la misma x (horizontal en el papel) o la misma y (vertical en el papel). */
function dim(x0: number, y0: number, x1: number, y1: number, opt: { cls?: string; shift?: number; label?: string } = {}) {
  const cls = opt.cls ?? 'dim';
  const [a, b] = P(x0, y0);
  const [c, d] = P(x1, y1);
  add(`<line class="${cls}" x1="${n(a)}" y1="${n(b)}" x2="${n(c)}" y2="${n(d)}"/>`);
  for (const [px, py] of [[a, b], [c, d]]) add(`<line class="${cls} tick" x1="${n(px - 0.9)}" y1="${n(py + 0.9)}" x2="${n(px + 0.9)}" y2="${n(py - 0.9)}"/>`);
  const horizontal = Math.abs(b - d) < 0.01;
  const len = Math.hypot(x1 - x0, y1 - y0);
  const label = opt.label ?? m(len);
  const mid = [(a + c) / 2, (b + d) / 2];
  const small = len * S < 6.2;
  const shift = opt.shift ?? 0;
  // Las cotas que no caben entre sus marcas van al otro lado de la línea.
  const tiny = len * S < 4.6;
  if (horizontal) text(mid[0] + shift, mid[1] + (tiny ? 2.9 : -0.8), label, `${cls}-t${small ? ' s' : ''}`);
  else text(mid[0] - 0.8, mid[1] + shift, label, `${cls}-t${small ? ' s' : ''}`, -90);
}

// ── Estancias ──
for (const [id, g] of Object.entries(CASA.rooms)) for (const r of g.rects) box(r, g.outdoor ? 'terr' : g.walls === 'stone' ? 'wet' : 'room', `data-id="${id}"`);

// ── Elementos fijos ──
const K = CASA.kitchen;
for (const run of K.runs) {
  let u = run.start;
  const f = run.facing ?? 1;
  for (const mod of run.modules) {
    const v = [run.back, run.back + f * (run.id === 'columnas' ? K.baseDepth : K.counterDepth)].sort((p, q) => p - q);
    const r = run.axis === 'x' ? { x0: u, x1: u + mod.w, y0: v[0], y1: v[1] } : { y0: u, y1: u + mod.w, x0: v[0], x1: v[1] };
    box(r, 'fix');
    const [cx, cy] = P((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2);
    if (mod.kind === 'hobPlain') for (const [i, j, q] of [[-1.7, -1.7, 1.3], [1.7, -1.7, 1], [-1.7, 1.7, 1], [1.7, 1.7, 1.3]]) add(`<circle class="fix" cx="${n(cx + i)}" cy="${n(cy + j)}" r="${q}"/>`);
    if (mod.kind === 'sink') add(`<rect class="fix" x="${n(cx - 3)}" y="${n(cy - 2.4)}" width="6" height="4.8" rx="0.8"/>`);
    const tag = { fridge: 'F', ovenTower: 'H', dishwasher: 'LV' }[mod.kind as string];
    if (tag) text(cx, cy + 0.8, tag, 'tag');
    u += mod.w;
  }
}
for (const p of CASA.fixtures) {
  if (p.mount === 'wall') continue;
  const r = footprint(p);
  box(r, 'fix');
  const [cx, cy] = P((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2);
  if (p.type === 'wardrobe') line((r.x0 + r.x1) / 2, r.y0, (r.x0 + r.x1) / 2, r.y1, 'dash');
  if (p.type === 'washer') add(`<circle class="fix" cx="${n(cx)}" cy="${n(cy)}" r="2.6"/>`), text(cx, cy + 0.8, 'L', 'tag');
  if (p.type === 'vanity') add(`<ellipse class="fix" cx="${n(cx)}" cy="${n(cy)}" rx="2.9" ry="2.2"/>`);
  if (p.type === 'toilet') add(`<ellipse class="fix" cx="${n(cx)}" cy="${n(cy)}" rx="1.9" ry="2.7"/>`);
  if (p.type === 'shower') {
    line(r.x0, r.y0, r.x1, r.y1, 'fix');
    line(r.x0, r.y1, r.x1, r.y0, 'fix');
  }
}

// ── Muros ──
for (const w of CASA.walls) for (const p of splitWall(w)) if (p.h0 < 0.05 && !(w.openings ?? []).some((o) => o.kind === 'window' && p.h1 <= o.sill + 0.01)) box(p.rect, 'wall');
for (const r of CASA.pillars) box(r, 'wall');
for (const r of CASA.railings) box(r, 'rail');

// ── Puertas y ventanas ──
const code = new Map<string, string>();
let nP = 0;
let nV = 0;
const table: { c: string; name: string; size: string }[] = [];
function opening(w: WallDef, o: Opening) {
  const ax = wallAxis(w);
  const r = w.rect;
  const L = o.to - o.from;
  if (o.kind === 'window' || o.kind === 'slider') {
    const c = `V${++nV}`;
    code.set(o.id, c);
    table.push({ c, name: o.label, size: `${m(L)} × ${m(o.head - o.sill)}` });
    const q: Rect = ax === 'x' ? { x0: o.from, x1: o.to, y0: r.y0, y1: r.y1 } : { y0: o.from, y1: o.to, x0: r.x0, x1: r.x1 };
    box(q, 'win');
    if (ax === 'x') for (const k of [0.42, 0.58]) line(o.from, r.y0 + (r.y1 - r.y0) * k, o.to, r.y0 + (r.y1 - r.y0) * k, 'glass');
    else for (const k of [0.42, 0.58]) line(r.x0 + (r.x1 - r.x0) * k, o.from, r.x0 + (r.x1 - r.x0) * k, o.to, 'glass');
    return;
  }
  if (o.kind === 'opening') {
    const x = (r.x0 + r.x1) / 2;
    line(x, o.from, x, o.to, 'dash');
    return;
  }
  const c = `P${++nP}`;
  code.set(o.id, c);
  table.push({ c, name: o.label, size: `${m(L)} × ${m(o.head)}` });
  const s = o.swing ?? 1;
  const start = (o.hinge ?? 'start') === 'start';
  const along = start ? o.from : o.to;
  const far = start ? o.to : o.from;
  const face = ax === 'x' ? (s > 0 ? r.y1 : r.y0) : s > 0 ? r.x1 : r.x0;
  const h = ax === 'x' ? P(along, face) : P(face, along);
  const op = ax === 'x' ? P(along, face + s * L) : P(face + s * L, along);
  const cl = ax === 'x' ? P(far, face) : P(face, far);
  const cross = (op[0] - h[0]) * (cl[1] - h[1]) - (op[1] - h[1]) * (cl[0] - h[0]);
  add(`<path class="door" d="M ${n(h[0])} ${n(h[1])} L ${n(op[0])} ${n(op[1])} A ${n(L * S)} ${n(L * S)} 0 0 ${cross > 0 ? 1 : 0} ${n(cl[0])} ${n(cl[1])}"/>`);
}
for (const w of CASA.walls) for (const o of w.openings ?? []) opening(w, o);
const mark = (id: string, x: number, y: number) => {
  const [a, b] = P(x, y);
  add(`<circle class="mark" cx="${n(a)}" cy="${n(b)}" r="2.1"/>`);
  text(a, b + 0.75, code.get(id)!, 'mark-t');
};
mark('ventana-dorm1', 1.31, -0.55);
mark('ventanal-salon', 5.3, -0.55);
mark('ventana-hab2', 4.2, 15.35);
mark('ventana-hab3', 5.07, 13.83);
mark('puerta-entrada', 1.88, 10.42);
mark('puerta-dorm1', 2.28, 4.1);
mark('puerta-bano1', 1.17, 4.12);
mark('puerta-bano2', 3.42, 9.3);
mark('puerta-hab3', 3.42, 10.2);
mark('puerta-hab2', 2.56, 11.18);

// ── Rótulos ──
const area = (ids: string[]) => ids.flatMap((id) => roomPolys(CASA, id)).reduce((s, p) => s + polyArea(p), 0);
const label = (x: number, y: number, name: string, ids: string[], small = false, size = small ? ' sm' : '') => {
  const [a, b] = P(x, y);
  text(a, b, name, `name${size}`);
  text(a, b + (small ? 2.7 : 3.6), `${m(area(ids))} m²`, `area${size}`);
};
label(4.75, 3.2, 'Salón comedor cocina', ['salon', 'comedor', 'cocina']);
label(1.75, 1.95, 'Habitación 1', ['dormitorio1']);
label(2.75, 15.1, 'Habitación 2', ['dormitorio2']);
label(5.25, 11.75, 'Habitación 3', ['dormitorio3']);
label(1.16, 5.0, 'Baño 1', ['bano1'], true);
label(4.42, 9.06, 'Baño 2', ['bano2'], true);
label(2.72, 6.9, 'Pasillo', ['distribuidor'], true);
label(2.86, 10.06, 'Recibidor', ['recibidor'], true);
label(1.74, 7.46, 'Lavadero', ['lavadero'], true, ' xs');
label(3.4, -1.38, 'Terraza cubierta', ['terraza']);

// ── Cotas interiores ──
const d = dim;
d(3.41, 0.32, 6.16, 0.32); // salón, ancho
d(3.77, 6.5, 5.54, 6.5); // cocina, entre columnas y encimera
d(3.77, 5.74, 4.94, 5.74); // paso junto a la península
d(0, 0.3, 2.74, 0.3); // hab. 1, ancho
d(0.45, 0, 0.45, 3.76); // hab. 1, largo
d(2.74, 0.82, 3.33, 0.82); // armario hab. 1
d(2.9, 0.53, 2.9, 4.18);
d(0.1, 5.41, 1.6, 5.41); // baño 1, ancho
d(0.69, 3.86, 0.69, 6.19); // baño 1, largo
d(3.15, 9.56, 5.46, 9.56); // baño 2, largo
d(2.15, 7.98, 3.05, 7.98); // pasillo
d(1.71, 5.9, 3.05, 5.9); // pasillo ensanchado
d(3.23, 4.46, 3.23, 5.58); // paso al salón
d(1.61, 9.44, 3.05, 9.44); // recibidor
d(2.41, 9.34, 2.41, 10.77);
d(1.28, 6.99, 2.04, 6.99); // lavadero
d(1.7, 7.88, 1.7, 9.24); // armario pasillo
d(1.89, 12.3, 2.95, 12.3); // hab. 2, paso
d(1.43, 11.07, 1.43, 13.34); // armario hab. 2
d(1.32, 13.95, 3.65, 13.95); // hab. 2, ancho
d(1.62, 13.55, 1.62, 16.8); // hab. 2, largo
d(3.64, 10.95, 6.16, 10.95); // hab. 3, ancho
d(4.12, 9.83, 4.12, 13.28); // hab. 3, largo
d(3.18, 10.93, 3.18, 12.8); // armario hab. 3

// ── Cadenas exteriores ──
const chain = (x: number, ys: number[], cls = 'ext') => ys.slice(1).forEach((y, i) => dim(x, ys[i], x, y, { cls }));
const guides = (x: number, ys: number[], from: (y: number) => number) => ys.forEach((y) => line(from(y), y, x + Math.sign(x - from(y)) * 0.12, y, 'guide'));
const top = [-2.35, -0.35, 0, 7.92, 8.1, 9.7, 9.83, 13.28, 13.63];
guides(6.95, top, () => 6.42);
chain(6.95, top);
dim(7.45, -2.35, 7.45, 13.63, { cls: 'ext' });
const bottom = [-2.74, -0.35, 0, 3.76, 3.86, 6.19, 6.32, 7.76, 7.88, 9.24, 9.34, 10.77, 10.89, 13.55, 16.8, 16.93];
guides(-1.95, bottom, (y) => (y < -0.3 ? -1.62 : y < 6.33 ? -0.24 : y < 9.3 ? 1.08 : 1.1));
chain(-1.95, bottom);
dim(-2.5, -2.74, -2.5, 16.93, { cls: 'ext' });
const side = (y: number, xs: number[]) => xs.slice(1).forEach((x, i) => dim(xs[i], y, x, y, { cls: 'ext' }));
[-1.42, 2.38, 6.24].forEach((x) => line(x, -2.86, x, -3.32, 'guide'));
side(-3.2, [-1.42, 2.38, 6.24]);
side(-3.7, [-1.42, 6.24]);
[1.32, 3.65, 6.16].forEach((x) => line(x, x > 4 ? 13.7 : 17.0, x, 17.52, 'guide'));
side(17.4, [1.32, 3.65, 6.16]);

// ── Escala, norte y cuadros ──
const [sx, sy] = [330, 262];
add(`<g transform="translate(${sx} ${sy})">${[0, 1, 2, 3].map((i) => `<rect class="${i % 2 ? 'win' : 'wall'}" x="${n(i * S)}" y="0" width="${n(S)}" height="1.6"/>`).join('')}${[0, 1, 2, 3, 4].map((i) => `<text class="ext-t" x="${n(i * S)}" y="4.8">${i}${i === 4 ? ' m' : ''}</text>`).join('')}</g>`);
// En el papel, el norte queda 30° por encima de la horizontal, hacia la derecha.
add(`<g transform="translate(363 232) rotate(60)"><circle class="fix" r="8"/><path class="wall" d="M 0 -7 L 2.2 4 L 0 2.2 L -2.2 4 Z"/></g>`);
text(363 + 11.5 * Math.cos(Math.PI / 6), 232 - 11.5 * Math.sin(Math.PI / 6) + 1.2, 'N', 'name');

text(38, 22, 'Plano acotado de la vivienda', 'title');
text(38, 28, 'Escala 1:60 en A3 · cotas en metros', 'sub');
const TOP = 214;
const STEP = 5;
let [tx, ty, tw] = [38, TOP, 84];
const row = (cells: string[], xs: number[], cls = 'td') => cells.forEach((c, i) => text(tx + xs[i], ty, c, `${cls}${i ? ' r' : ''}`));
const rule = () => add(`<line class="rule" x1="${tx}" y1="${ty + 1.7}" x2="${tx + tw}" y2="${ty + 1.7}"/>`);
row(['Superficie útil (m²)', 'Plano', 'Medida'], [0, 64, 84], 'th');
rule();
let sum = 0;
for (const a of PLAN_AREAS) {
  ty += STEP;
  if (a.label === 'Terraza cubierta') {
    row(['Total interior', '73,62', m(sum)], [0, 64, 84], 'th');
    ty += STEP;
  } else sum += area(a.rooms);
  row([a.label, a.plan.toFixed(1).replace('.', ','), m(area(a.rooms))], [0, 64, 84]);
}
[tx, ty] = [138, TOP];
row(['Huecos', 'Ancho × alto'], [0, 84], 'th');
rule();
for (const t of table.sort((a, b) => a.c.localeCompare(b.c, 'es', { numeric: true }))) {
  ty += STEP;
  row([t.c, ''], [0, 84], 'th');
  text(tx + 8, ty, t.name.replace(' a la terraza', '').replace(' (en suite)', ''), 'td');
  text(tx + 84, ty, t.size, 'td r');
}
[tx, ty, tw] = [238, TOP, 78];
row(['Notas'], [0], 'th');
rule();
ty += 0.6;
for (const line of [
  'Medidas tomadas sobre la imagen del plano',
  'comercial y ajustadas a los m² de cada estancia.',
  'Margen aproximado: ± 3 cm.',
  '',
  'Son supuestas, porque el plano no las indica: las',
  'alturas de puertas y ventanas, y la altura libre',
  '(2,50 m; 2,40 m en baños y pasillo).',
  '',
  'Antes de encargar muebles a medida, hay que',
  'medir en la vivienda.',
  '',
  'H horno · F frigorífico · LV lavavajillas · L lavadora',
]) {
  ty += line ? 4.3 : 2.2;
  text(tx, ty, line, 'note');
}

const css = `
text{font-family:Inter,"Helvetica Neue",Arial,"Liberation Sans",sans-serif;fill:#2b2621;text-anchor:middle}
text{paint-order:stroke;stroke-linejoin:round}.name,.area,.dim-t,.ext-t{stroke:#fbf8f2;stroke-width:.9px}
.room{fill:#fbf8f2}.wet{fill:#eee6da}.terr{fill:#eef0e8}
.wall{fill:#3a342e}.rail{fill:#8a8178}
.fix{fill:none;stroke:#a79c8e;stroke-width:.22}.dash{stroke:#a79c8e;stroke-width:.22;stroke-dasharray:1.2 .8}
.win{fill:#fff;stroke:#3a342e;stroke-width:.25}.glass{stroke:#3a342e;stroke-width:.2}
.door{fill:none;stroke:#3a342e;stroke-width:.25}
.dim{stroke:#b4552d;stroke-width:.18}.dim.tick{stroke-width:.38}.dim-t{font-size:2.5px;fill:#b4552d;font-weight:600}.dim-t.s{font-size:2.1px}
.ext{stroke:#4d463e;stroke-width:.18}.ext.tick{stroke-width:.38}.ext-t{font-size:2.5px;fill:#4d463e;font-weight:600}.ext-t.s{font-size:2.1px}.ext-t{stroke:#fff}
.guide{stroke:#c9c0b4;stroke-width:.15}
.name{font-size:3.3px;font-weight:700}.area{font-size:3px}.name.sm{font-size:2.5px}.area.sm{font-size:2.3px}.name.xs{font-size:2px}.area.xs{font-size:2px}
.tag{font-size:2.1px;fill:#7d7265}
.mark{fill:#fff;stroke:#4d6a57;stroke-width:.25}.mark-t{font-size:2.05px;fill:#4d6a57;font-weight:700}
.title{font-size:6px;font-weight:700;text-anchor:start}.sub{font-size:3.2px;fill:#6f655a;text-anchor:start}
.th{font-size:3px;font-weight:700;text-anchor:start}.td{font-size:3px;text-anchor:start}.r{text-anchor:end}
.note{font-size:2.8px;fill:#6f655a;text-anchor:start}.rule{stroke:#3a342e;stroke-width:.25}`;
console.log(`<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297"><title>Plano acotado de la vivienda</title><style>${css}</style><rect width="420" height="297" fill="#fff"/>${out.join('\n')}</svg>`);
