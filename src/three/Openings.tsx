import type { Opening, WallDef } from '../data/types';
import { wallAxis } from '../lib/geometry';
import { B, C, type V3 } from './parts';
import { getMats } from './materials';

const OPEN_ANGLE = (82 * Math.PI) / 180;

/** Grupo local del hueco: x a lo largo del muro, z atravesando el muro, y vertical. */
function OpeningFrame({ wall, o, children }: { wall: WallDef; o: Opening; children: React.ReactNode }) {
  const axis = wallAxis(wall);
  const mid = (o.from + o.to) / 2;
  const cx = axis === 'x' ? mid : (wall.rect.x0 + wall.rect.x1) / 2;
  const cy = axis === 'x' ? (wall.rect.y0 + wall.rect.y1) / 2 : mid;
  return (
    <group position={[cx, 0, -cy]} rotation={[0, axis === 'x' ? 0 : Math.PI / 2, 0]}>
      {children}
    </group>
  );
}

function Window({ o, t }: { o: Opening; t: number }) {
  const m = getMats();
  const L = o.to - o.from;
  const H = o.head - o.sill;
  const prof = 0.06;
  const depth = 0.07;
  const yc = o.sill + H / 2;
  const leaves = L > 0.9 ? 2 : 1;
  const parts: React.ReactNode[] = [];
  // Marco perimetral
  parts.push(<B key="top" p={[0, o.head - prof / 2, 0]} s={[L, prof, depth]} m={m.carpinteria} />);
  parts.push(<B key="bot" p={[0, o.sill + prof / 2, 0]} s={[L, prof, depth]} m={m.carpinteria} />);
  parts.push(<B key="l" p={[-L / 2 + prof / 2, yc, 0]} s={[prof, H, depth]} m={m.carpinteria} />);
  parts.push(<B key="r" p={[L / 2 - prof / 2, yc, 0]} s={[prof, H, depth]} m={m.carpinteria} />);
  for (let i = 1; i < leaves; i++) parts.push(<B key={`mul${i}`} p={[-L / 2 + (L * i) / leaves, yc, 0]} s={[prof * 1.2, H, depth]} m={m.carpinteria} />);
  parts.push(<B key="glass" p={[0, yc, 0]} s={[L - prof, H - prof, 0.012]} m={m.glass} shadow={false} />);
  // Vierteaguas interior (lado de la estancia) en piedra/encimera o pintura
  return (
    <>
      {parts}
      <B p={[0, o.sill - 0.012, 0]} s={[L + 0.06, 0.025, t + 0.04]} m={o.id === 'ventana-cocina' ? m.encimera : m.pintura} />
    </>
  );
}

function Slider({ o, t }: { o: Opening; t: number }) {
  const m = getMats();
  const L = o.to - o.from;
  const H = o.head - o.sill;
  const prof = 0.07;
  const leafW = L / 2 + 0.04;
  const leaf = (x: number, z: number, key: string) => (
    <group key={key} position={[x, 0, z]}>
      <B p={[0, H - prof / 2, 0]} s={[leafW, prof, 0.05]} m={m.carpinteria} />
      <B p={[0, prof / 2 + 0.02, 0]} s={[leafW, prof, 0.05]} m={m.carpinteria} />
      <B p={[-leafW / 2 + prof / 2, H / 2, 0]} s={[prof, H, 0.05]} m={m.carpinteria} />
      <B p={[leafW / 2 - prof / 2, H / 2, 0]} s={[prof, H, 0.05]} m={m.carpinteria} />
      <B p={[0, H / 2, 0]} s={[leafW - prof, H - prof * 2, 0.012]} m={m.glass} shadow={false} />
    </group>
  );
  return (
    <>
      <B p={[0, H + 0.02, 0]} s={[L, 0.04, 0.14]} m={m.carpinteria} />
      <B p={[0, 0.008, 0]} s={[L, 0.016, Math.min(t, 0.13)]} m={m.metalNegro} />
      {/* Hoja fija (exterior) y hoja corredera abierta solapada sobre ella */}
      {leaf(L / 4 - 0.02, 0.03, 'fija')}
      {leaf(L / 4 + 0.02 - 0.0, -0.03, 'movil')}
    </>
  );
}

function Door({ wall, o, t }: { wall: WallDef; o: Opening; t: number }) {
  const m = getMats();
  const L = o.to - o.from;
  const H = o.head;
  const axis = wallAxis(wall);
  const swing = o.swing ?? 1;
  const sigma = axis === 'x' ? -swing : swing; // lado de apertura en z local
  const hingeStart = (o.hinge ?? 'start') === 'start';
  const psi = (hingeStart ? -sigma : sigma) * OPEN_ANGLE;
  const hingeX = hingeStart ? -L / 2 : L / 2;
  const leafLen = L - 0.02;
  const leafDir = hingeStart ? 1 : -1;
  const isEntry = o.kind === 'entry';
  const leafMat = isEntry ? m.robleMueble : m.lacado;
  const trim = 0.07;
  const jamb = (x: number): V3 => [x, H / 2, 0];
  return (
    <>
      {/* Precerco / tapajuntas a ambas caras */}
      {[-1, 1].map((side) => (
        <group key={side} position={[0, 0, side * (t / 2 + 0.006)]}>
          <B p={jamb(-L / 2 - trim / 2 + 0.01)} s={[trim, H + trim, 0.012]} m={m.lacado} />
          <B p={jamb(L / 2 + trim / 2 - 0.01)} s={[trim, H + trim, 0.012]} m={m.lacado} />
          <B p={[0, H + trim / 2 - 0.01, 0]} s={[L + trim * 2 - 0.02, trim, 0.012]} m={m.lacado} />
        </group>
      ))}
      <B p={[-L / 2 + 0.01, H / 2, 0]} s={[0.02, H, t]} m={m.lacado} />
      <B p={[L / 2 - 0.01, H / 2, 0]} s={[0.02, H, t]} m={m.lacado} />
      <B p={[0, H - 0.01, 0]} s={[L, 0.02, t]} m={m.lacado} />
      {/* Hoja abierta */}
      <group position={[hingeX, 0, sigma * (t / 2 - 0.02)]} rotation={[0, psi, 0]}>
        {o.glazed ? (
          // Hoja acristalada: marco blanco y vidrio
          <group position={[(leafDir * leafLen) / 2, H / 2 - 0.005, 0]}>
            <B p={[0, (H - 0.02) / 2 - 0.035, 0]} s={[leafLen, 0.07, 0.05]} m={m.carpinteria} />
            <B p={[0, -(H - 0.02) / 2 + 0.06, 0]} s={[leafLen, 0.12, 0.05]} m={m.carpinteria} />
            <B p={[-leafLen / 2 + 0.035, 0, 0]} s={[0.07, H - 0.02, 0.05]} m={m.carpinteria} />
            <B p={[leafLen / 2 - 0.035, 0, 0]} s={[0.07, H - 0.02, 0.05]} m={m.carpinteria} />
            <B p={[0, 0.025, 0]} s={[leafLen - 0.14, H - 0.2, 0.012]} m={m.glass} shadow={false} />
          </group>
        ) : (
          <B p={[(leafDir * leafLen) / 2, H / 2 - 0.005, 0]} s={[leafLen, H - 0.02, 0.04]} m={leafMat} />
        )}
        {/* Manilla negra en ambas caras */}
        {[-1, 1].map((side) => (
          <group key={side}>
            <C p={[leafDir * (leafLen - 0.07), 1.0, side * 0.035]} d={0.018} h={0.05} r={[Math.PI / 2, 0, 0]} m={m.metalNegro} />
            <B p={[leafDir * (leafLen - 0.12), 1.0, side * 0.06]} s={[0.12, 0.016, 0.016]} m={m.metalNegro} />
          </group>
        ))}
      </group>
    </>
  );
}

export function OpeningView({ wall, o }: { wall: WallDef; o: Opening }) {
  const t = wallAxis(wall) === 'x' ? wall.rect.y1 - wall.rect.y0 : wall.rect.x1 - wall.rect.x0;
  return (
    <OpeningFrame wall={wall} o={o}>
      {o.kind === 'window' && <Window o={o} t={t} />}
      {o.kind === 'slider' && <Slider o={o} t={t} />}
      {(o.kind === 'door' || o.kind === 'entry') && <Door wall={wall} o={o} t={t} />}
    </OpeningFrame>
  );
}

