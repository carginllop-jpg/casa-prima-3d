/**
 * Cocina generada a partir de los datos (kitchen.ts).
 * Muebles crema mate y encimera gris claro moteado (acabados obligatorios).
 */
import * as THREE from 'three';
import type { KitchenData, KitchenRun } from '../../data/types';
import { B, C } from '../parts';
import { getMats } from '../materials';
import { useStore } from '../../state/store';
import { useHome } from '../../state/home';

type Box = { u0: number; u1: number; v0: number; v1: number; h0: number; h1: number; m: THREE.Material; shadow?: boolean };

/** Coordenada v (fondo desde la pared) → coordenada de plano en el eje perpendicular. */
const perp = (run: KitchenRun, v: number) => run.back + (run.facing ?? 1) * v;

/** Convierte una caja en coordenadas del tramo (u = a lo largo, v = fondo desde la pared) a mundo. */
function RunBox({ run, b }: { run: KitchenRun; b: Box }) {
  const uc = (b.u0 + b.u1) / 2;
  const vc = perp(run, (b.v0 + b.v1) / 2);
  const hc = (b.h0 + b.h1) / 2;
  const du = b.u1 - b.u0;
  const dv = b.v1 - b.v0;
  const dh = b.h1 - b.h0;
  if (run.axis === 'x') return <B p={[uc, hc, -vc]} s={[du, dh, dv]} m={b.m} shadow={b.shadow} />;
  return <B p={[vc, hc, -uc]} s={[dv, dh, du]} m={b.m} shadow={b.shadow} />;
}

/** Punto en coordenadas del tramo → mundo. */
function at(run: KitchenRun, u: number, v: number, h: number): [number, number, number] {
  return run.axis === 'x' ? [u, h, -perp(run, v)] : [perp(run, v), h, -u];
}

/** Giro (rad, eje Y del mundo) para que el +Z local mire al frente del tramo. */
function frontYaw(run: KitchenRun): number {
  const f = run.facing ?? 1;
  const [fx, fy] = run.axis === 'x' ? [0, f] : [f, 0];
  return Math.atan2(fx, -fy);
}

function Run({ run, K }: { run: KitchenRun; K: KitchenData }) {
  const m = getMats();
  const boxes: Box[] = [];
  const extras: JSX.Element[] = [];
  const front = K.baseDepth;
  const gap = 0.003;
  let u = run.start;
  const counterTop = K.counterTop;
  const cB = counterTop - K.counterThickness;
  let counterEnd = run.start;

  run.modules.forEach((mod, i) => {
    const u0 = u;
    const u1 = u + mod.w;
    u = u1;
    if (mod.kind === 'ovenTower') {
      // Columna del horno: cajón, horno y microondas a la altura de la vista y armario encima.
      const door = (h0: number, h1: number, mat: THREE.Material = m.mueblesCocina) => boxes.push({ u0: u0 + gap, u1: u1 - gap, v0: front - 0.02, v1: front, h0, h1, m: mat });
      boxes.push({ u0, u1, v0: 0, v1: front - 0.02, h0: K.plinth, h1: 2.5, m: m.mueblesCocina });
      boxes.push({ u0, u1, v0: 0.05, v1: front - 0.05, h0: 0, h1: K.plinth, m: m.plinth });
      door(K.plinth + 0.01, 0.72);
      door(0.73, 1.32, m.blackGlass);
      door(1.33, 1.71, m.blackGlass);
      door(1.72, 2.49);
      for (const h of [1.25, 1.65]) extras.push(<B key={`ot${i}-${h}`} p={at(run, (u0 + u1) / 2, front + 0.025, h)} s={run.axis === 'x' ? [mod.w - 0.12, 0.015, 0.015] : [0.015, 0.015, mod.w - 0.12]} m={m.steel} />);
      return;
    }
    if (mod.kind === 'fridge') {
      boxes.push({ u0, u1, v0: 0, v1: front - 0.02, h0: K.plinth, h1: K.upperTop, m: m.mueblesCocina });
      boxes.push({ u0: u0 + gap, u1: u1 - gap, v0: front - 0.02, v1: front, h0: K.plinth + 0.01, h1: 0.95, m: m.mueblesCocina });
      boxes.push({ u0: u0 + gap, u1: u1 - gap, v0: front - 0.02, v1: front, h0: 0.96, h1: K.upperTop - 0.01, m: m.mueblesCocina });
      boxes.push({ u0, u1, v0: 0.05, v1: front - 0.05, h0: 0, h1: K.plinth, m: m.plinth });
      boxes.push({ u0, u1, v0: 0, v1: front, h0: K.upperTop, h1: 2.5, m: m.mueblesCocina });
      return;
    }
    counterEnd = u1;
    boxes.push({ u0, u1, v0: 0, v1: front - 0.02, h0: K.plinth, h1: cB, m: m.mueblesCocina });
    boxes.push({ u0, u1, v0: 0.05, v1: front - 0.05, h0: 0, h1: K.plinth, m: m.plinth });
    // Gola (canal oscuro bajo la encimera)
    boxes.push({ u0, u1, v0: front - 0.04, v1: front - 0.019, h0: cB - 0.035, h1: cB, m: m.plinth, shadow: false });
    const fr = (h0: number, h1: number, mat: THREE.Material = m.mueblesCocina) =>
      boxes.push({ u0: u0 + gap, u1: u1 - gap, v0: front - 0.02, v1: front, h0, h1, m: mat });
    if (mod.kind === 'drawers') {
      fr(K.plinth + 0.005, 0.37);
      fr(0.375, 0.6);
      fr(0.605, cB - 0.04);
    } else if (mod.kind === 'hob' || mod.kind === 'hobPlain') {
      if (mod.kind === 'hobPlain') {
        fr(K.plinth + 0.005, 0.48);
        fr(0.485, cB - 0.04);
      } else {
        fr(K.plinth + 0.005, 0.2);
        fr(0.205, 0.78, m.blackGlass);
        fr(0.785, cB - 0.04);
      }
      if (mod.kind === 'hob') extras.push(<B key={`oh${i}`} p={at(run, (u0 + u1) / 2, front + 0.025, 0.74)} s={run.axis === 'x' ? [mod.w - 0.12, 0.015, 0.015] : [0.015, 0.015, mod.w - 0.12]} m={m.steel} />);
      // Placa de inducción
      const hob = at(run, (u0 + u1) / 2, 0.3, counterTop + 0.002);
      extras.push(<B key={`hb${i}`} p={hob} s={run.axis === 'x' ? [0.58, 0.004, 0.5] : [0.5, 0.004, 0.58]} m={m.blackGlass} shadow={false} />);
      [
        [-0.13, -0.11],
        [0.13, -0.11],
        [-0.13, 0.11],
        [0.13, 0.11],
      ].forEach(([a, b], k) => {
        const p = at(run, (u0 + u1) / 2 + a, 0.3 + b, counterTop + 0.005);
        extras.push(
          <mesh key={`ring${i}-${k}`} position={p} rotation={[-Math.PI / 2, 0, 0]} material={m.metalNegro}>
            <torusGeometry args={[k < 2 ? 0.09 : 0.07, 0.003, 4, 24]} />
          </mesh>,
        );
      });
    } else if (mod.kind === 'sink') {
      fr(K.plinth + 0.005, cB - 0.04);
      boxes.push({ u0: (u0 + u1) / 2 - 0.0015, u1: (u0 + u1) / 2 + 0.0015, v0: front - 0.001, v1: front + 0.001, h0: K.plinth + 0.02, h1: cB - 0.06, m: m.plinth, shadow: false });
      const c = at(run, (u0 + u1) / 2, 0.32, counterTop + 0.001);
      extras.push(<B key={`sk${i}`} p={c} s={run.axis === 'x' ? [0.54, 0.002, 0.4] : [0.4, 0.002, 0.54]} m={m.steel} shadow={false} />);
      extras.push(<B key={`sk2${i}`} p={[c[0], c[1] + 0.0005, c[2]]} s={run.axis === 'x' ? [0.5, 0.002, 0.36] : [0.36, 0.002, 0.5]} m={m.metalNegro} shadow={false} />);
      // Grifo de caño alto
      const t = at(run, (u0 + u1) / 2, 0.07, counterTop);
      extras.push(<C key={`tp${i}`} p={[t[0], t[1] + 0.17, t[2]]} d={0.03} h={0.34} m={m.steel} />);
      const spout = at(run, (u0 + u1) / 2, 0.16, counterTop + 0.33);
      extras.push(<C key={`ts${i}`} p={spout} d={0.022} h={0.2} r={run.axis === 'x' ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2]} m={m.steel} />);
    } else {
      fr(K.plinth + 0.005, cB - 0.04);
    }
  });

  // Encimera continua (excepto columna), con vuelo trasero si es una península con barra
  const over = run.overhang ?? 0;
  if (counterEnd > run.start) boxes.push({ u0: run.start, u1: counterEnd, v0: -over, v1: K.counterDepth, h0: cB, h1: counterTop, m: m.encimera });
  if (over > 0) boxes.push({ u0: run.start, u1: counterEnd, v0: -0.02, v1: 0, h0: 0, h1: cB, m: m.robleMueble });

  // Frente de encimera (bajo la ventana solo hasta el antepecho)
  for (const [s0, s1] of run.splash) {
    const w = run.window;
    const pieces: [number, number, number][] = [];
    if (w && w.to > s0 && w.from < s1) {
      if (w.from > s0) pieces.push([s0, w.from, K.upperBottom]);
      pieces.push([Math.max(s0, w.from), Math.min(s1, w.to), w.sill - 0.012]);
      if (w.to < s1) pieces.push([w.to, s1, K.upperBottom]);
    } else pieces.push([s0, s1, K.upperBottom]);
    pieces.forEach(([a, b, top]) => boxes.push({ u0: a, u1: b, v0: 0, v1: 0.012, h0: counterTop, h1: top, m: m.encimera, shadow: false }));
  }

  // Muebles altos + LED
  for (const [a, b] of run.uppers) {
    boxes.push({ u0: a, u1: b, v0: 0, v1: K.upperDepth - 0.02, h0: K.upperBottom, h1: K.upperTop, m: m.mueblesCocina });
    const n = Math.max(1, Math.round((b - a) / 0.5));
    const dw = (b - a) / n;
    for (let i = 0; i < n; i++) boxes.push({ u0: a + i * dw + gap, u1: a + (i + 1) * dw - gap, v0: K.upperDepth - 0.02, v1: K.upperDepth, h0: K.upperBottom + 0.003, h1: K.upperTop - 0.003, m: m.mueblesCocina });
    boxes.push({ u0: a + 0.02, u1: b - 0.02, v0: K.upperDepth - 0.06, v1: K.upperDepth - 0.04, h0: K.upperBottom - 0.006, h1: K.upperBottom - 0.001, m: m.ledStrip, shadow: false });
  }
  // Remate hasta el techo sobre los altos (frente liso)
  for (const [a, b] of run.uppers) boxes.push({ u0: a, u1: b, v0: 0, v1: K.upperDepth, h0: K.upperTop, h1: 2.5, m: m.mueblesCocina });

  return (
    <group>
      {boxes.map((b, i) => (
        <RunBox key={i} run={run} b={b} />
      ))}
      {extras}
    </group>
  );
}

/** Pequeños objetos sobre la encimera, colocados según los módulos de cada cocina. */
function KitchenDecor({ K }: { K: KitchenData }) {
  const m = getMats();
  const top = K.counterTop;
  const items: JSX.Element[] = [];
  K.runs.forEach((run) => {
    let u = run.start;
    const yaw = frontYaw(run);
    run.modules.forEach((mod, i) => {
      const uc = u + mod.w / 2;
      u += mod.w;
      if (mod.kind === 'corner') {
        // Cafetera negra en el rincón
        items.push(
          <group key={`cf-${run.id}-${i}`} position={at(run, uc, 0.3, top)} rotation={[0, yaw, 0]}>
            <B p={[0, 0.16, 0]} s={[0.2, 0.32, 0.26]} m={m.metalNegro} />
          </group>,
        );
      } else if (mod.kind === 'sink') {
        // Tabla de roble apoyada en el frente
        items.push(
          <group key={`tb-${run.id}-${i}`} position={at(run, uc - mod.w / 2 - 0.05, 0.04, top)} rotation={[0, yaw, 0]}>
            <B p={[0, 0.2, 0]} s={[0.36, 0.4, 0.022]} r={[-0.12, 0, 0]} m={m.robleMueble} />
          </group>,
        );
      } else if (mod.kind === 'drawers' && run.modules.some((x) => x.kind === 'hob' || x.kind === 'hobPlain') && i === 0) {
        // Botes de cerámica junto a la placa
        items.push(
          <group key={`jr-${run.id}-${i}`} position={at(run, uc, 0.18, top)} rotation={[0, yaw, 0]}>
            <C p={[-0.12, 0.08, 0]} d={0.11} h={0.16} m={m.ceramica} />
            <C p={[0.0, 0.06, 0]} d={0.09} h={0.12} m={m.terracota} />
            <C p={[0.12, 0.11, 0]} d={0.08} h={0.22} taper={0.6} m={m.ceramica} />
          </group>,
        );
      }
    });
  });
  return <group>{items}</group>;
}

export function Kitchen() {
  const showFurniture = useStore((s) => s.showFurniture);
  const K = useHome().kitchen;
  return (
    <group name="cocina">
      {K.runs.map((r) => (
        <Run key={r.id} run={r} K={K} />
      ))}
      {showFurniture && <KitchenDecor K={K} />}
    </group>
  );
}
