/**
 * Mobiliario provisional de salón, comedor y decoración (geometrías básicas).
 * Convención: origen en el centro de la huella, a ras de suelo. El frente mira a +Z local,
 * el ancho va en X y el fondo en Z.
 */
import * as THREE from 'three';
import { useMemo } from 'react';
import { Detailed } from '@react-three/drei';
import { B, C, FourLegs, Instances, Leg, RB, S, Top, Turned, UNIT_BOX, useSegments, type InstanceItem } from '../parts';
import { bananaPlant, bentSlab, curve, drape, leaf, monsteraLeaf, tube } from '../../lib/shapes';
import { mulberry32 as rng } from '../../lib/noise';
import { getMats } from '../materials';
import { useStore } from '../../state/store';
import { TIERS } from '../../lib/quality';

export function seedOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

// Materiales de doble cara derivados (se crean una vez)
let dbl: { negro: THREE.MeshStandardMaterial } | null = null;
function doubleSided() {
  if (!dbl) {
    const negro = new THREE.MeshStandardMaterial({ color: '#1f1e1c', roughness: 0.5, metalness: 0.5, side: THREE.DoubleSide });
    dbl = { negro };
  }
  return dbl;
}

// ── Cerámica torneada ───────────────────────────────────────────────────
// Perfiles [radio, altura] en metros, con grosor de pared: la boca se ve hueca.

export const VASE_TALL = [...curve([[0, 0], [0.042, 0], [0.058, 0.05], [0.064, 0.12], [0.046, 0.2], [0.024, 0.25], [0.029, 0.28]]), [0.025, 0.28], [0.02, 0.25], [0.03, 0.2], [0, 0.17]] as [number, number][];
export const VASE_ROUND = [...curve([[0, 0], [0.035, 0], [0.066, 0.035], [0.07, 0.075], [0.045, 0.115], [0.03, 0.13]]), [0.026, 0.13], [0.03, 0.115], [0, 0.09]] as [number, number][];
export const BOWL = [...curve([[0, 0], [0.04, 0], [0.085, 0.02], [0.118, 0.055], [0.13, 0.08]]), [0.125, 0.081], [0.11, 0.055], [0.07, 0.022], [0, 0.014]] as [number, number][];
export const CUP = [...curve([[0, 0], [0.026, 0], [0.036, 0.015], [0.04, 0.05], [0.041, 0.08]]), [0.037, 0.08], [0.035, 0.05], [0, 0.012]] as [number, number][];

// Siluetas de las macetas: [radio, altura] en proporción, hasta el arranque del labio.
export type PotShape = 'recta' | 'curva' | 'tinaja';
const POT_SHAPES: Record<PotShape, readonly (readonly [number, number])[]> = {
  /** Cilindro de base redondeada. */
  recta: [[0, 0], [0.74, 0], [0.85, 0.035], [0.89, 0.14], [0.94, 0.5], [0.985, 0.86], [1, 0.96]],
  /** Cuenco alto, de base recogida. */
  curva: [[0, 0], [0.5, 0], [0.63, 0.045], [0.83, 0.24], [0.97, 0.52], [1, 0.74], [0.965, 0.96]],
  /** Tinaja: panza ancha y boca más cerrada. */
  tinaja: [[0, 0], [0.52, 0], [0.64, 0.045], [0.87, 0.25], [1, 0.52], [0.95, 0.76], [0.8, 0.96]],
};

/** Maceta de barro liso: diámetro máximo `d`, altura `h`, labio grueso redondeado, tierra y, si se pide, plato. */
export function Pot({ d, h, m, shape = 'recta', saucer = false }: { d: number; h: number; m: THREE.Material; shape?: PotShape; saucer?: boolean }) {
  const mats = getMats();
  const R = d / 2;
  const outline = POT_SHAPES[shape];
  const mouth = outline[outline.length - 1][0] * R;
  const t = Math.max(0.006, R * 0.09);
  const lip = h * 0.96;
  const profile: [number, number][] = [
    ...curve(outline.map(([r, y]): [number, number] => [r * R, y * h]), 6),
    [mouth - t * 0.12, lip + (h - lip) * 0.7],
    [mouth - t * 0.36, h],
    [mouth - t * 0.64, h],
    [mouth - t * 0.88, lip + (h - lip) * 0.7],
    [mouth - t, lip],
    [mouth - t, h * 0.86],
  ];
  const foot = outline[1][0] * R;
  const s = foot + Math.max(0.015, R * 0.2);
  return (
    <group>
      {saucer && <Turned p={[0, 0, 0]} profile={[[0, 0], [s * 0.9, 0], [s * 0.98, 0.006], [s, 0.02], [s * 0.985, 0.024], [s * 0.96, 0.022], [s * 0.93, 0.01], [0, 0.008]]} m={m} />}
      <Turned p={[0, saucer ? 0.008 : 0, 0]} profile={profile} m={m} />
      <C p={[0, h * 0.9, 0]} d={(mouth - t) * 2 + 0.002} h={0.02} m={mats.soil} shadow={false} />
    </group>
  );
}

/** Jardinera rectangular de barro liso, hueca y con la tierra hundida. Base en y = 0. */
export function Trough({ w, h, d, m, t = 0.02 }: { w: number; h: number; d: number; m: THREE.Material; t?: number }) {
  const mats = getMats();
  return (
    <group>
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <B p={[0, h / 2, sd * (d / 2 - t / 2)]} s={[w, h, t]} m={m} bevel={0.005} />
          <B p={[sd * (w / 2 - t / 2), h / 2, 0]} s={[t, h, d - t * 2 + 0.004]} m={m} bevel={0.005} />
        </group>
      ))}
      <B p={[0, h / 2 - 0.02, 0]} s={[w - t * 2, h - 0.05, d - t * 2]} m={mats.soil} shadow={false} />
    </group>
  );
}

/** Rama seca con dos brotes, para jarrones. */
export function Twigs({ y, h = 0.34, x = 0, z = 0 }: { y: number; h?: number; x?: number; z?: number }) {
  const m = getMats();
  return (
    <group position={[x, y, z]}>
      {[
        [0.16, 0.05, 1],
        [-0.22, -0.1, 0.82],
        [0.02, 0.24, 0.9],
      ].map(([a, b, k], i) => (
        <group key={i} rotation={[b, 0, a]}>
          <C p={[0, (h * k) / 2, 0]} d={0.005} h={h * k} taper={0.5} m={m.nogal} />
          {[0.55, 0.75, 0.95].map((t, j) => (
            <S key={j} p={[(j % 2 ? 1 : -1) * 0.012, h * k * t, 0]} d={0.022} scale={[0.8, 1.2, 0.8]} m={m.rope} />
          ))}
        </group>
      ))}
    </group>
  );
}

// ── Salón ───────────────────────────────────────────────────────────────

export function Sofa({ w = 2.2, d = 0.92 }: { w?: number; d?: number }) {
  const m = getMats();
  const legH = 0.15;
  const arm = 0.15;
  const n = w > 2.15 ? 3 : 2;
  const seatW = (w - arm * 2) / n;
  const back = 0.2;
  const xs = Array.from({ length: n }, (_, i) => -w / 2 + arm + seatW * (i + 0.5));
  return (
    <group>
      <FourLegs w={w - 0.1} d={d - 0.12} h={legH} m={m.nogal} inset={0.05} />
      <B p={[0, legH + 0.02, 0]} s={[w - 0.05, 0.04, d - 0.05]} m={m.nogal} />
      {/* Cuerpo tapizado */}
      <RB p={[0, legH + 0.13, 0]} s={[w - 0.03, 0.19, d - 0.02]} m={m.linoAvena} radius={0.03} />
      <RB p={[0, legH + 0.36, -d / 2 + 0.085]} s={[w - 0.04, 0.5, 0.15]} m={m.linoAvena} radius={0.055} puff={0.008} />
      {[-1, 1].map((sd) => (
        <RB key={`a${sd}`} p={[sd * (w / 2 - arm / 2), legH + 0.25, 0.005]} s={[arm, 0.4, d - 0.01]} m={m.linoAvena} radius={0.06} puff={0.012} />
      ))}
      {/* Cojines de asiento y respaldo, rellenos de pluma */}
      {xs.map((x, i) => (
        <RB key={`s${i}`} p={[x, legH + 0.285, back / 2 + 0.005]} s={[seatW - 0.006, 0.15, d - back - 0.01]} m={m.linoAvena} radius={0.045} puff={0.028} wrinkle={0.005} seed={i + 3} />
      ))}
      {xs.map((x, i) => (
        <RB key={`b${i}`} p={[x, legH + 0.545, -d / 2 + 0.235]} s={[seatW - 0.015, 0.43, 0.15]} r={[-0.17, 0, 0]} m={m.linoAvena} radius={0.06} puff={0.035} wrinkle={0.009} seed={i + 11} />
      ))}
      <RB p={[-w / 2 + 0.4, legH + 0.56, -d / 2 + 0.4]} s={[0.46, 0.46, 0.17]} r={[-0.32, 0.3, 0.06]} m={m.salvia} radius={0.05} pinch wrinkle={0.006} seed={21} />
      <RB p={[w / 2 - 0.4, legH + 0.56, -d / 2 + 0.4]} s={[0.45, 0.45, 0.17]} r={[-0.32, -0.28, -0.05]} m={m.terracotaTextil} radius={0.05} pinch wrinkle={0.006} seed={22} />
      <RB p={[w / 2 - 0.64, legH + 0.51, -d / 2 + 0.47]} s={[0.46, 0.3, 0.14]} r={[-0.42, -0.12, 0.03]} m={m.boucle} radius={0.045} pinch seed={23} />
      {/* Manta de lana sobre el brazo */}
      <RB p={[-w / 2 + arm / 2, legH + 0.462, 0.1]} s={[arm + 0.05, 0.024, 0.46]} m={m.boucle} radius={0.011} wrinkle={0.008} seed={31} />
      <RB p={[-w / 2 - 0.016, legH + 0.3, 0.1]} s={[0.022, 0.33, 0.46]} m={m.boucle} radius={0.01} wrinkle={0.008} seed={32} />
    </group>
  );
}

export function CoffeeTable({ w = 1.05, d = 0.55 }: { w?: number; d?: number }) {
  const m = getMats();
  const h = 0.38;
  const k = w / 1.05;
  return (
    <group>
      <Top p={[0, h + 0.014, 0]} d={w} dz={d} h={0.028} m={m.nogal} />
      <FourLegs w={w * 0.72} d={d * 0.62} h={h} m={m.nogal} inset={0} splay={0.12} />
      <group rotation={[0, 0.12, 0]}>
        <B p={[-0.2 * k, h + 0.044, 0.01]} s={[0.25, 0.03, 0.19]} m={m.terracotaTextil} />
        <B p={[-0.2 * k, h + 0.044, 0.012]} s={[0.244, 0.024, 0.194]} m={m.linoBlanco} />
        <B p={[-0.2 * k, h + 0.07, 0.01]} s={[0.22, 0.02, 0.165]} r={[0, 0.2, 0]} m={m.salvia} />
      </group>
      <group position={[0.2 * k, h + 0.028, 0]} scale={0.85}>
        <Turned p={[0, 0, 0]} profile={BOWL} m={m.ceramica} />
      </group>
      <Turned p={[0.01, h + 0.028, -0.07]} profile={CUP} m={m.terracota} />
    </group>
  );
}

/** `variant: 'sin-tv'` = solo el mueble, con objetos bajos (la TV va aparte, tipo cuadro). 'sin-tv-oscuro' = igual, en nogal oscuro. */
export function TvUnit({ w = 2.4, d = 0.4, variant }: { w?: number; d?: number; variant?: string | number }) {
  const bare = variant === 'sin-tv' || variant === 'sin-tv-oscuro';
  // Los libros dejan libre la esquina cuando el mueble va sin TV (ahí va la lámpara).
  const books = w / 2 - (bare ? 0.6 : 0.35);
  const m = getMats();
  const wood = variant === 'sin-tv-oscuro' ? m.nogalOscuro : m.nogal;
  const tier = useStore((s) => s.tier);
  const legH = 0.16;
  const bodyH = 0.44;
  const doors = 4;
  const t = 0.022;
  const dw = (w - t * 2) / doors;
  // Frentes de listones verticales (alistonado), instanciados.
  const slats = useMemo<InstanceItem[]>(() => {
    const per = tier === 'low' ? 9 : 17;
    const out: InstanceItem[] = [];
    for (let i = 0; i < doors; i++) {
      const x0 = -w / 2 + t + dw * i + 0.004;
      const step = (dw - 0.008) / per;
      for (let k = 0; k < per; k++) out.push({ p: [x0 + step * (k + 0.5), legH + bodyH / 2, d / 2 - 0.012], r: [0, 0, 0], s: [step * 0.72, bodyH - t * 2 - 0.006, 0.018] });
    }
    return out;
  }, [w, d, dw, tier]);
  return (
    <group>
      <FourLegs w={w - 0.2} d={d - 0.1} h={legH} m={wood} inset={0.04} splay={0.05} />
      {/* Casco a inglete y fondo oscuro detrás de los listones */}
      <B p={[0, legH + bodyH - t / 2, 0]} s={[w, t, d]} m={wood} />
      <B p={[0, legH + t / 2, 0]} s={[w, t, d]} m={wood} />
      {[-1, 1].map((sd) => (
        <B key={sd} p={[sd * (w / 2 - t / 2), legH + bodyH / 2, 0]} s={[t, bodyH - t * 2, d]} m={wood} />
      ))}
      <B p={[0, legH + bodyH / 2, -0.02]} s={[w - t * 2, bodyH - t * 2, d - 0.05]} m={m.plinth} />
      <Instances geometry={UNIT_BOX} material={wood} items={slats} tones={0.16} />
      {bare ? (
        <group position={[w / 2 - 1.0, legH + bodyH, 0]} scale={0.9}>
          <Turned p={[0, 0, 0]} profile={BOWL} m={m.ceramica} />
        </group>
      ) : (
        <>
          {/* TV de 55" colgada en la pared */}
          <group position={[0, 1.22, -d / 2 + 0.035]}>
            <B p={[0, 0, 0]} s={[1.23, 0.71, 0.028]} m={m.metalNegro} />
            <B p={[0, 0.002, 0.0145]} s={[1.216, 0.694, 0.002]} m={m.screen} shadow={false} />
          </group>
          <Turned p={[-w / 2 + 0.3, legH + bodyH, 0]} profile={VASE_TALL} m={m.ceramica} />
          <Twigs x={-w / 2 + 0.3} y={legH + bodyH + 0.24} h={0.3} />
          <Turned p={[-w / 2 + 0.47, legH + bodyH, 0.04]} profile={VASE_ROUND} m={m.terracota} />
        </>
      )}
      <B p={[books, legH + bodyH + 0.018, 0]} s={[0.3, 0.036, 0.22]} m={m.linoAvena} />
      <B p={[books, legH + bodyH + 0.05, 0]} s={[0.26, 0.026, 0.19]} r={[0, 0.14, 0]} m={m.salvia} />
    </group>
  );
}

export function SideTable() {
  const m = getMats();
  return (
    <group>
      <Top p={[0, 0.52, 0]} d={0.42} h={0.026} m={m.nogal} />
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2;
        return <Leg key={i} x={Math.sin(a) * 0.13} z={Math.cos(a) * 0.13} h={0.51} m={m.nogal} dirX={Math.sin(a)} dirZ={Math.cos(a)} splay={0.1} />;
      })}
      <Turned p={[0, 0.533, 0]} profile={VASE_ROUND} m={m.ceramica} />
      <Twigs y={0.64} h={0.3} />
    </group>
  );
}

/** Trazado del brazo de la lámpara de arco, [avance, altura]: sube vertical y cae sobre el sofá. */
const ARC_PATH: [number, number][] = Array.from({ length: 33 }, (_, i) => {
  const t = i / 32;
  const u = 1 - t;
  const f = (a: number, b: number, c: number, d: number) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
  return [f(0, 0, 0.42, 1.0), f(0.05, 1.8, 2.42, 1.95)];
});
/** Campana abovedada, con grosor: del eje al borde por dentro y vuelta por fuera. */
const ARC_SHADE: [number, number][] = [[0, 0.168], [0.05, 0.163], [0.105, 0.135], [0.145, 0.085], [0.163, 0.03], [0.166, 0], [0.172, 0], [0.17, 0.032], [0.152, 0.09], [0.11, 0.142], [0.052, 0.171], [0.02, 0.177], [0.02, 0.2], [0, 0.2]];

/** Lámpara de arco: la base queda en el origen y el brazo avanza 1 m hacia +Z. */
function ArcLamp() {
  const m = getMats();
  const [z, y] = ARC_PATH[ARC_PATH.length - 1];
  return (
    <group>
      <Top p={[0, 0.03, 0]} d={0.27} h={0.06} m={m.travertine} />
      <C p={[0, 0.075, 0]} d={0.04} h={0.04} m={m.metalNegro} />
      <mesh geometry={tube(ARC_PATH, 0.0095)} material={m.metalNegro} castShadow receiveShadow />
      <S p={[0, y, z]} d={0.024} m={m.metalNegro} />
      <C p={[0, y - 0.03, z]} d={0.009} h={0.06} m={m.metalNegro} />
      <Turned p={[0, y - 0.25, z]} profile={ARC_SHADE} m={m.metalNegro} />
      <S p={[0, y - 0.18, z]} d={0.085} m={m.bulb} shadow={false} />
    </group>
  );
}

const STONE_FOOT: [number, number][] = [[0, 0], [0.05, 0], [0.056, 0.004], [0.058, 0.012], [0.052, 0.06], [0.046, 0.112], [0.042, 0.12], [0, 0.122]];
const STONE_CAP: [number, number][] = [[0, 0.012], [0.05, 0.01], [0.084, 0], [0.092, 0.001], [0.096, 0.008], [0.093, 0.026], [0.078, 0.05], [0.05, 0.067], [0.022, 0.074], [0, 0.075]];

/** Lamparita de piedra tipo seta (23 cm): pie y sombrero de travertino, con la luz en el cuello. Base en y = 0. */
export function TableLamp() {
  const m = getMats();
  return (
    <group>
      <Turned p={[0, 0, 0]} profile={STONE_FOOT} m={m.travertine} />
      <C p={[0, 0.14, 0]} d={0.058} h={0.042} m={m.bulb} shadow={false} />
      <Turned p={[0, 0.155, 0]} profile={STONE_CAP} m={m.travertine} />
      <sprite position={[0, 0.13, 0]} scale={[0.75, 0.75, 1]} material={m.glowWarm} />
    </group>
  );
}

export function FloorLamp({ variant }: { variant?: string | number }) {
  const m = getMats();
  if (variant === 'arc') return <ArcLamp />;
  if (variant === 'brass') {
    return (
      <group>
        <Top p={[0, 0.012, 0]} d={0.26} h={0.024} m={m.metalNegro} />
        <C p={[0, 0.7, 0]} d={0.016} h={1.36} m={m.laton} />
        <S p={[0, 1.38, 0]} d={0.03} m={m.laton} />
        <group position={[0.12, 1.36, 0.06]} rotation={[0.25, 0, -0.5]}>
          <C p={[0, 0, 0]} d={0.22} h={0.2} taper={0.35} open m={doubleSided().negro} />
          <C p={[0, 0.12, 0]} d={0.05} h={0.05} m={m.laton} />
          <S p={[0, -0.05, 0]} d={0.06} m={m.bulb} shadow={false} />
        </group>
      </group>
    );
  }
  return (
    <group>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.4;
        return <Leg key={i} x={Math.sin(a) * 0.03} z={Math.cos(a) * 0.03} h={1.36} m={m.nogal} dirX={Math.sin(a)} dirZ={Math.cos(a)} splay={0.13} top={0.025} bottom={0.02} />;
      })}
      <C p={[0, 1.36, 0]} d={0.09} h={0.03} m={m.laton} />
      <C p={[0, 1.52, 0]} d={0.44} h={0.3} m={m.lampShade} open taper={0.92} shadow={false} />
      {[1.372, 1.668].map((y, i) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.linoNatural}>
          <torusGeometry args={[i ? 0.2025 : 0.2195, 0.003, 6, 48]} />
        </mesh>
      ))}
      <S p={[0, 1.46, 0]} d={0.07} m={m.bulb} shadow={false} />
    </group>
  );
}

export function Books({ count, width, y, z, seed, maxH = 0.28 }: { count: number; width: number; y: number; z: number; seed: number; maxH?: number }) {
  const m = getMats();
  const palette = ['#b5714f', '#8e9a78', '#e8e0d0', '#3a3632', '#c9a35a', '#6d7f8c', '#d8cbb3', '#8a5536'];
  return (
    <instancedMesh
      args={[UNIT_BOX, m.bookColors, count]}
      castShadow
      receiveShadow
      ref={(mesh) => {
        if (!mesh) return;
        const r = rng(seed);
        const o = new THREE.Object3D();
        const col = new THREE.Color();
        let x = -width / 2;
        for (let i = 0; i < count; i++) {
          const t = 0.025 + r() * 0.03;
          const h = maxH * (0.7 + r() * 0.3);
          const dd = 0.15 + r() * 0.06;
          o.position.set(x + t / 2, y + h / 2, z);
          o.rotation.set(0, 0, i === count - 1 ? 0.25 : 0);
          o.scale.set(t, h, dd);
          o.updateMatrix();
          mesh.setMatrixAt(i, o.matrix);
          mesh.setColorAt(i, col.set(palette[Math.floor(r() * palette.length)]));
          x += t + 0.002;
        }
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }}
    />
  );
}

export function Bookshelf({ w = 0.9, d = 0.34, h = 1.8 }: { w?: number; d?: number; h?: number }) {
  const m = getMats();
  const shelves = [0.08, 0.5, 0.92, 1.34, h - 0.02];
  return (
    <group>
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sz], i) => (
        <B key={i} p={[(sx * (w - 0.02)) / 2, h / 2, (sz * (d - 0.02)) / 2]} s={[0.02, h, 0.02]} m={m.metalNegro} />
      ))}
      {shelves.map((y, i) => (
        <B key={i} p={[0, y, 0]} s={[w, 0.025, d]} m={m.nogal} />
      ))}
      <Books count={14} width={0.5} y={0.52} z={0.02} seed={3} />
      <Books count={9} width={0.32} y={0.94} z={0.02} seed={9} maxH={0.24} />
      <Books count={11} width={0.42} y={0.1} z={0.02} seed={5} maxH={0.32} />
      <Turned p={[0.28, 0.933, 0]} profile={VASE_TALL} m={m.ceramica} />
      <Turned p={[0.32, 0.513, 0.02]} profile={VASE_ROUND} m={m.terracota} />
      <group position={[-0.22, 1.353, 0]}>
        <Pot d={0.16} h={0.14} m={m.barroArena} shape="curva" />
        <Leaves seed={77} count={16} y0={0.12} y1={0.26} spread={0.09} size={0.1} mat={m.leafLight} />
      </group>
      <B p={[0.15, 1.37, 0.03]} s={[0.22, 0.03, 0.16]} m={m.linoAvena} />
      <group position={[0.15, 1.385, 0.03]} scale={0.7}>
        <Turned p={[0, 0, 0]} profile={BOWL} m={m.ceramica} />
      </group>
    </group>
  );
}

// ── Comedor ─────────────────────────────────────────────────────────────

export function DiningTable({ w = 1.0, d = w, variant }: { w?: number; d?: number; variant?: string | number }) {
  const m = getMats();
  const h = 0.74;
  const showFurniture = useStore((s) => s.showFurniture);
  const rect = variant === 'rect';
  return (
    <group>
      {rect ? (
        <>
          <B p={[0, h - 0.018, 0]} s={[w, 0.035, d]} m={m.nogal} />
          <B p={[0, h - 0.07, 0]} s={[w - 0.2, 0.07, d - 0.16]} m={m.nogal} />
          <FourLegs w={w - 0.16} d={d - 0.14} h={h - 0.035} m={m.nogal} inset={0.04} splay={0.08} top={0.05} bottom={0.028} />
        </>
      ) : (
        <>
          <Top p={[0, h - 0.015, 0]} d={w} h={0.03} m={m.nogal} />
          <C p={[0, h - 0.055, 0]} d={w * 0.62} h={0.05} m={m.nogal} />
          {[45, 135, 225, 315].map((a) => {
            const r = (a * Math.PI) / 180;
            return <Leg key={a} x={Math.sin(r) * 0.24} z={Math.cos(r) * 0.24} h={h - 0.08} m={m.nogal} dirX={Math.sin(r)} dirZ={Math.cos(r)} splay={0.14} top={0.05} bottom={0.025} />;
          })}
        </>
      )}
      {showFurniture && (
        <group position={[0, h, 0]}>
          <Turned p={[0, 0, 0]} profile={BOWL} m={m.ceramica} />
          <S p={[-0.05, 0.06, 0.03]} d={0.075} m={m.fruitOrange} />
          <S p={[0.05, 0.06, -0.02]} d={0.07} m={m.fruitRed} />
          <S p={[0.02, 0.06, 0.05]} d={0.07} m={m.fruitOrange} />
          <S p={[0.0, 0.105, 0.01]} d={0.068} m={m.fruitRed} />
        </group>
      )}
    </group>
  );
}

export function DiningChair() {
  const m = getMats();
  const seatH = 0.45;
  return (
    <group>
      <FourLegs w={0.4} d={0.4} h={seatH - 0.02} m={m.nogal} inset={0.03} splay={0.08} top={0.035} bottom={0.022} />
      {/* Bastidor, asiento tapizado y respaldo curvado */}
      <RB p={[0, seatH - 0.022, 0.01]} s={[0.43, 0.035, 0.41]} m={m.nogal} radius={0.014} />
      <RB p={[0, seatH + 0.014, 0.012]} s={[0.42, 0.045, 0.4]} m={m.linoAvena} radius={0.02} puff={0.012} />
      {[-0.165, 0.165].map((x) => (
        <C key={x} p={[x, seatH + 0.15, -0.195]} d={0.026} h={0.36} taper={0.8} r={[-0.1, 0, 0]} m={m.nogal} />
      ))}
      <mesh geometry={bentSlab(0.34, 0.13, 0.022, 1.28)} material={m.nogal} position={[0, seatH + 0.3, 0.115]} rotation={[-0.08, 0, 0]} castShadow receiveShadow />
    </group>
  );
}

/**
 * Sección de un glóbulo rojo (curva de Evans y Fung, 1972, con el hueco central más marcado), con los
 * aros finos de una lámpara de papel. R = radio.
 */
function bloodCell(R: number): [number, number][] {
  const half = (q: number) => 0.58 * R * Math.sqrt(Math.max(0, 1 - q * q)) * (0.09 + 2.2 * q * q - 1.2 * q * q * q * q);
  const rings = 15;
  const n = rings * 4;
  const side = Array.from({ length: n + 1 }, (_, i) => {
    const q = Math.sin(((i / n) * Math.PI) / 2); // más puntos junto al canto
    const puff = 1 + 0.016 * Math.abs(Math.sin((i / 4) * Math.PI));
    return [q * R * (q > 0.6 ? puff : 1), half(q) * puff] as [number, number];
  });
  return [...side.map(([r, y]): [number, number] => [r, -y]), ...side.slice(0, -1).reverse()];
}

/** Colgante de papel washi: esfera aplastada y hundida en el centro. */
function PaperPendant({ ceiling }: { ceiling: number }) {
  const m = getMats();
  const y = 1.62;
  const R = 0.31;
  const profile = useMemo(() => bloodCell(R), []);
  return (
    <group>
      <C p={[0, ceiling - 0.01, 0]} d={0.09} h={0.02} m={m.lacado} />
      <C p={[0, (ceiling + y + 0.02) / 2, 0]} d={0.006} h={ceiling - y - 0.02} m={m.metalNegro} shadow={false} />
      <Turned p={[0, y, 0]} profile={profile} m={m.lampShade} />
      <C p={[0, y + 0.026, 0]} d={0.05} h={0.02} m={m.robleMueble} />
    </group>
  );
}

export function Pendant({ ceiling = 2.5, variant }: { ceiling?: number; variant?: string | number }) {
  const m = getMats();
  if (variant === 'paper') return <PaperPendant ceiling={ceiling} />;
  if (variant === 'tubo') return <TubePendant ceiling={ceiling} />;
  const shadeY = 1.55;
  return (
    <group>
      <C p={[0, ceiling - 0.01, 0]} d={0.1} h={0.02} m={m.metalNegro} />
      <C p={[0, (ceiling + shadeY) / 2 + 0.12, 0]} d={0.006} h={ceiling - shadeY - 0.24} m={m.metalNegro} shadow={false} />
      <C p={[0, shadeY + 0.13, 0]} d={0.06} h={0.08} m={m.laton} />
      <C p={[0, shadeY, 0]} d={0.38} h={0.2} taper={0.18} open m={doubleSided().negro} shadow={false} />
      <S p={[0, shadeY - 0.04, 0]} d={0.07} m={m.bulb} shadow={false} />
    </group>
  );
}

/** Colgante de baño: tubo alargado de vidrio opal (36 × Ø 4,5 cm) con remates negros, a la altura de la cara. */
export const TUBE_PENDANT = { top: 1.78, len: 0.36 };
function TubePendant({ ceiling = 2.4 }: { ceiling?: number }) {
  const m = getMats();
  const { top, len } = TUBE_PENDANT;
  return (
    <group>
      <C p={[0, ceiling - 0.008, 0]} d={0.07} h={0.016} m={m.metalNegro} />
      <C p={[0, (ceiling + top) / 2 + 0.012, 0]} d={0.004} h={ceiling - top - 0.04} m={m.metalNegro} shadow={false} />
      <C p={[0, top + 0.012, 0]} d={0.05} h={0.024} m={m.metalNegro} />
      <C p={[0, top - len / 2, 0]} d={0.045} h={len} m={m.opalTube} shadow={false} />
      <C p={[0, top - len - 0.006, 0]} d={0.05} h={0.012} m={m.metalNegro} />
      <sprite position={[0, top - len / 2, 0]} scale={[0.22, 0.55, 1]} material={m.glowWarm} />
    </group>
  );
}

// ── Textiles y decoración ───────────────────────────────────────────────

export function Rug({ w = 2, d = 1.4, variant }: { w?: number; d?: number; variant?: string | number }) {
  const m = getMats();
  const jute = variant === 'jute';
  // 'berber' = pelo largo con rombos: más gruesa.
  const berber = variant === 'berber';
  const t = berber ? 0.022 : 0.012;
  const fringe = useMemo<InstanceItem[]>(() => {
    if (jute) return [];
    const r = rng(Math.round(w * 100 + d));
    const alongX = w >= d;
    const len = alongX ? d : w;
    const n = Math.round(len / 0.022);
    const out: InstanceItem[] = [];
    for (const sd of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        const a = -len / 2 + ((i + 0.5) * len) / n;
        const e = sd * ((alongX ? w : d) / 2 + 0.022);
        out.push({ p: alongX ? [e, 0.003, a] : [a, 0.003, e], r: [0, (alongX ? 0 : Math.PI / 2) + (r() - 0.5) * 0.5, 0], s: [0.05, 0.004, 0.006] });
      }
    }
    return out;
  }, [w, d, jute]);
  return (
    <group>
      <mesh position={[0, t / 2, 0]} material={jute ? m.yute : berber ? m.rugBerber : m.rugWool} receiveShadow>
        <boxGeometry args={[w, t, d]} />
      </mesh>
      {fringe.length > 0 && <Instances geometry={UNIT_BOX} material={m.rope} items={fringe} shadow={false} />}
    </group>
  );
}

/**
 * Cortinas de lino recogidas a ambos lados del hueco (montaje en pared, z local = cara de la pared).
 * 'techo': riel blanco atornillado al techo y paños de lino blanco roto que llegan casi al suelo.
 */
export function Curtains({ w = 2, h = 2.3, variant, ceiling = 2.5 }: { w?: number; h?: number; variant?: string | number; ceiling?: number }) {
  const m = getMats();
  if (variant === 'techo') {
    const z = 0.12;
    const rail = 0.026;
    const panel = Math.min(0.58, w * 0.26);
    // Del riel hasta 1 cm del suelo.
    const drop = ceiling - rail - 0.004 - 0.01;
    return (
      <group>
        <B p={[0, ceiling - rail / 2, z]} s={[w, rail, 0.05]} m={m.lacado} />
        {[-1, 1].map((sd) => (
          <group key={sd}>
            {/* Tapa del extremo del riel */}
            <B p={[sd * (w / 2 + 0.004), ceiling - rail / 2 - 0.002, z]} s={[0.008, rail + 0.004, 0.054]} m={m.lacado} />
            <mesh geometry={drape(panel, drop, sd + 11)} material={m.linoCortina} position={[sd * (w / 2 - panel / 2 - 0.01), 0.01 + drop / 2, z]} castShadow receiveShadow />
          </group>
        ))}
      </group>
    );
  }
  const panel = Math.min(0.5, w * 0.24);
  return (
    <group>
      <C p={[0, h + 0.02, 0.1]} d={0.022} h={w + 0.1} r={[0, 0, Math.PI / 2]} m={m.metalNegro} />
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <S p={[sd * (w / 2 + 0.06), h + 0.02, 0.1]} d={0.04} m={m.metalNegro} />
          <B p={[sd * (w / 2 - 0.02), h + 0.02, 0.05]} s={[0.018, 0.018, 0.1]} m={m.metalNegro} />
          <mesh geometry={drape(panel, h - 0.02, sd + 5)} material={m.linoNatural} position={[sd * (w / 2 - panel / 2), (h + 0.01) / 2 + 0.005, 0.1]} castShadow receiveShadow />
        </group>
      ))}
    </group>
  );
}

type FrameFinish = 'nogal' | 'roble' | 'negro';

/** Marco de listón con el canto visible. Origen en la cara de la pared. */
export function Frame({ w, h, m, t = 0.02, depth = 0.03 }: { w: number; h: number; m: THREE.Material; t?: number; depth?: number }) {
  return (
    <>
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <B p={[0, sd * (h / 2 - t / 2), depth / 2]} s={[w, t, depth]} m={m} />
          <B p={[sd * (w / 2 - t / 2), 0, depth / 2]} s={[t, h - t * 2, depth]} m={m} />
        </group>
      ))}
    </>
  );
}

export function Artwork({ w = 0.5, h = 0.7, variant = 0, frame }: { w?: number; h?: number; variant?: string | number; frame?: FrameFinish }) {
  const m = getMats();
  const v = Number(variant) % m.art.length;
  const finish = { nogal: m.nogal, roble: m.robleMueble, negro: m.metalNegro }[frame ?? (v % 2 === 0 ? 'roble' : 'negro')];
  // Lienzo grande: sin paspartú, separado unos milímetros del marco (marco flotante).
  if (v === 12) {
    return (
      <group>
        <Frame w={w} h={h} m={finish} t={0.018} depth={0.048} />
        <B p={[0, 0, 0.006]} s={[w - 0.03, h - 0.03, 0.008]} m={m.plinth} shadow={false} />
        <B p={[0, 0, 0.024]} s={[w - 0.056, h - 0.056, 0.034]} m={m.linoBlanco} />
        <mesh position={[0, 0, 0.0415]} material={m.art[v]} receiveShadow>
          <planeGeometry args={[w - 0.057, h - 0.057]} />
        </mesh>
      </group>
    );
  }
  return (
    <group>
      <Frame w={w} h={h} m={finish} />
      <mesh position={[0, 0, 0.018]} material={m.papel}>
        <planeGeometry args={[w - 0.04, h - 0.04]} />
      </mesh>
      <mesh position={[0, 0, 0.019]} material={m.art[v]}>
        <planeGeometry args={[w - 0.1, h - 0.1]} />
      </mesh>
    </group>
  );
}

/** TV tipo cuadro: pegada a la pared, con el mismo marco que las láminas y una obra en la pantalla mate. */
export function FrameTv({ w = 1.27, h = 0.75 }: { w?: number; h?: number }) {
  const m = getMats();
  return (
    <group>
      <Frame w={w} h={h} m={m.nogal} />
      <B p={[0, 0, 0.01]} s={[w - 0.04, h - 0.04, 0.016]} m={m.metalNegro} shadow={false} />
      <mesh position={[0, 0, 0.019]} material={m.art[4]} receiveShadow>
        <planeGeometry args={[w - 0.04, h - 0.04]} />
      </mesh>
    </group>
  );
}

/** Fila de discos de vinilo, de canto. `x` = centro del hueco. */
function Records({ x, width, y, z, seed }: { x: number; width: number; y: number; z: number; seed: number }) {
  const m = getMats();
  const count = Math.floor(width / 0.0068);
  const palette = ['#2e2a26', '#e8e0d0', '#8f5f3e', '#3f4f46', '#b5714f', '#5c6670', '#c9a35a', '#d8cbb3', '#6d2f2a', '#1f2326', '#8e9a78'];
  return (
    <instancedMesh
      args={[UNIT_BOX, m.bookColors, count]}
      castShadow
      receiveShadow
      ref={(mesh: THREE.InstancedMesh | null) => {
        if (!mesh) return;
        const rnd = rng(seed);
        const o = new THREE.Object3D();
        const col = new THREE.Color();
        for (let i = 0; i < count; i++) {
          o.position.set(x - width / 2 + (i + 0.5) * 0.0068, y + 0.1575, z - rnd() * 0.012);
          o.rotation.set(0, 0, (rnd() - 0.5) * 0.012);
          o.scale.set(0.0035 + rnd() * 0.0025, 0.315, 0.315);
          o.updateMatrix();
          mesh.setMatrixAt(i, o.matrix);
          mesh.setColorAt(i, col.set(palette[Math.floor(rnd() * palette.length)]));
        }
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }}
    />
  );
}

/** Tocadiscos de 44 × 35 cm con un disco puesto y la tapa abierta. Base en y = 0, bisagra en −Z. */
function Turntable() {
  const m = getMats();
  const cx = -0.05;
  const top = 0.077;
  const pivot: [number, number] = [0.165, -0.1];
  const tip: [number, number] = [0.045, 0.095];
  const len = Math.hypot(tip[0] - pivot[0], tip[1] - pivot[1]);
  const yaw = Math.atan2(tip[0] - pivot[0], tip[1] - pivot[1]);
  return (
    <group>
      {[-0.17, 0.17].map((x) => [-0.12, 0.12].map((z) => <C key={`${x}${z}`} p={[x, 0.007, z]} d={0.045} h={0.014} m={m.metalNegro} />))}
      <B p={[0, 0.042, 0]} s={[0.44, 0.056, 0.35]} m={m.nogal} bevel={0.005} />
      <B p={[0, 0.0725, 0]} s={[0.428, 0.007, 0.338]} m={m.metalNegro} shadow={false} />
      {/* Plato, disco, galleta y eje */}
      <Top p={[cx, top + 0.008, 0]} d={0.306} h={0.016} m={m.steel} />
      <Top p={[cx, top + 0.0178, 0]} d={0.302} h={0.003} m={m.blackGlass} />
      {[0.27, 0.22, 0.17].map((d) => (
        <mesh key={d} position={[cx, top + 0.0194, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.plinth}>
          <torusGeometry args={[d / 2, 0.0006, 4, 48]} />
        </mesh>
      ))}
      <C p={[cx, top + 0.0198, 0]} d={0.1} h={0.001} m={m.terracota} shadow={false} />
      <C p={[cx, top + 0.026, 0]} d={0.007} h={0.013} m={m.steel} />
      {/* Brazo */}
      <C p={[pivot[0], top + 0.004, pivot[1]]} d={0.062} h={0.008} m={m.steel} />
      <C p={[pivot[0], top + 0.022, pivot[1]]} d={0.026} h={0.036} m={m.metalNegro} />
      <group position={[pivot[0], top + 0.038, pivot[1]]} rotation={[0.055, yaw, 0]}>
        <C p={[0, 0, len / 2 - 0.01]} d={0.008} h={len + 0.02} r={[Math.PI / 2, 0, 0]} m={m.steel} />
        <C p={[0, 0, -0.04]} d={0.026} h={0.034} r={[Math.PI / 2, 0, 0]} m={m.metalNegro} />
        <B p={[0, -0.005, len]} s={[0.016, 0.012, 0.036]} m={m.metalNegro} />
      </group>
      {[0.07, 0.115].map((z, i) => (
        <C key={z} p={[0.175, top + 0.005, z]} d={i ? 0.028 : 0.018} h={0.012} m={m.steel} />
      ))}
      {/* Tapa transparente abierta */}
      <group position={[0, top + 0.002, -0.17]} rotation={[-1.4, 0, 0]}>
        <B p={[0, 0.045, 0.165]} s={[0.432, 0.007, 0.33]} m={m.glass} shadow={false} />
        {[-1, 1].map((sd) => (
          <B key={sd} p={[sd * 0.2125, 0.022, 0.165]} s={[0.007, 0.044, 0.33]} m={m.glass} shadow={false} />
        ))}
        <B p={[0, 0.022, 0.3265]} s={[0.432, 0.044, 0.007]} m={m.glass} shadow={false} />
      </group>
    </group>
  );
}

/** Mueble bajo de nogal para vinilos, con tocadiscos. El frente (+Z) da al comedor; la trasera, al sofá. */
export function RecordCabinet({ w = 1.5, d = 0.36, h = 0.62 }: { w?: number; d?: number; h?: number }) {
  const m = getMats();
  const legH = 0.14;
  const body = h - legH;
  const t = 0.022;
  const yIn = legH + t;
  const hIn = body - t * 2;
  const mid = 0.04; // separación entre los huecos abiertos (izquierda) y la puerta (derecha)
  const left = -w / 2 + t;
  const bay = (mid - t / 2 - left - t) / 2;
  const doorX0 = mid + t / 2;
  const doorW = w / 2 - t - doorX0;
  const slats = useMemo<InstanceItem[]>(() => {
    const n = Math.round(doorW / 0.034);
    const step = doorW / n;
    return Array.from({ length: n }, (_, i): InstanceItem => ({ p: [doorX0 + step * (i + 0.5), legH + body / 2, d / 2 - 0.012], r: [0, 0, 0], s: [step * 0.72, hIn - 0.006, 0.018] }));
  }, [doorW, doorX0, body, d, hIn]);
  return (
    <group>
      <FourLegs w={w - 0.16} d={d - 0.06} h={legH} m={m.nogal} inset={0.03} splay={0.05} />
      <B p={[0, h - t / 2, 0]} s={[w, t, d]} m={m.nogal} />
      <B p={[0, legH + t / 2, 0]} s={[w, t, d]} m={m.nogal} />
      {[-w / 2 + t / 2, left + bay + t / 2, mid, w / 2 - t / 2].map((x) => (
        <B key={x} p={[x, legH + body / 2, 0]} s={[t, hIn, d]} m={m.nogal} />
      ))}
      <B p={[0, legH + body / 2, -d / 2 + 0.006]} s={[w - t * 2, hIn, 0.01]} m={m.nogal} shadow={false} />
      <B p={[doorX0 + doorW / 2, legH + body / 2, -0.015]} s={[doorW, hIn, d - 0.04]} m={m.plinth} shadow={false} />
      <Instances geometry={UNIT_BOX} material={m.nogal} items={slats} tones={0.16} />
      <Records x={left + bay * 0.46} width={bay * 0.88} y={yIn} z={d / 2 - 0.185} seed={404} />
      <Records x={left + bay * 1.4 + t} width={bay * 0.74} y={yIn} z={d / 2 - 0.185} seed={505} />
      <group position={[-w / 2 + 0.36, h, 0]}>
        <Turntable />
      </group>
      {/* Jarrón en el extremo. Entre él y el tocadiscos queda sitio para la máquina de escribir. */}
      <Turned p={[w / 2 - 0.095, h, -0.06]} profile={VASE_ROUND} m={m.ceramica} />
      <Twigs x={w / 2 - 0.095} y={h + 0.1} z={-0.06} h={0.26} />
    </group>
  );
}

export function Console({ w = 0.9, d = 0.22 }: { w?: number; d?: number }) {
  const m = getMats();
  return (
    <group>
      <B p={[0, 0, d / 2]} s={[w, 0.12, d]} m={m.robleMueble} />
      <B p={[0, -0.002, d - 0.001]} s={[w - 0.04, 0.004, 0.002]} m={m.plinth} shadow={false} />
      <group position={[-0.25, 0.06, d / 2]} scale={0.65}>
        <Turned p={[0, 0, 0]} profile={BOWL} m={m.terracota} />
      </group>
      <group position={[0.22, 0.06, d / 2]}>
        <Turned p={[0, 0, 0]} profile={VASE_TALL} m={m.ceramica} />
        <Twigs y={0.24} h={0.28} />
      </group>
    </group>
  );
}

/** Espejo redondo con marco negro fino. 'led': sin marco, con un aro de luz en el borde y su resplandor en la pared. */
export function RoundMirror({ w = 0.6, variant }: { w?: number; variant?: string | number }) {
  const m = getMats();
  const seg = useSegments();
  const led = variant === 'led';
  return (
    <group>
      <mesh position={[0, 0, 0.012]} rotation={[Math.PI / 2, 0, 0]} material={m.mirror} scale={[w - 0.02, 0.01, w - 0.02]}>
        <cylinderGeometry args={[0.5, 0.5, 1, Math.max(24, seg * 2)]} />
      </mesh>
      {led ? (
        <>
          {/* Banda esmerilada iluminada en el borde del cristal */}
          <mesh position={[0, 0, 0.0175]} material={m.ledStrip}>
            <ringGeometry args={[w / 2 - 0.04, w / 2 - 0.018, Math.max(48, seg * 4)]} />
          </mesh>
          <mesh position={[0, 0, 0.003]} material={m.ringGlow}>
            <planeGeometry args={[w / 0.58, w / 0.58]} />
          </mesh>
        </>
      ) : (
        <mesh position={[0, 0, 0.014]} material={m.metalNegro} castShadow>
          <torusGeometry args={[w / 2, 0.01, 8, Math.max(32, seg * 3)]} />
        </mesh>
      )}
    </group>
  );
}

export function CoatHooks({ w = 0.42 }: { w?: number }) {
  const m = getMats();
  return (
    <group>
      <B p={[0, 0, 0.01]} s={[w, 0.08, 0.02]} m={m.robleMueble} />
      {[-0.15, -0.05, 0.05, 0.15].map((x) => (
        <C key={x} p={[x * (w / 0.42), 0, 0.06]} d={0.022} h={0.08} r={[Math.PI / 2, 0, 0]} m={m.robleMueble} />
      ))}
      <RB p={[-0.1, -0.23, 0.075]} s={[0.28, 0.44, 0.05]} r={[0.04, 0, 0]} m={m.linoAvena} radius={0.02} wrinkle={0.02} seed={51} />
    </group>
  );
}

// ── Plantas (con nivel de detalle) ──────────────────────────────────────

function Leaves({ seed, count, y0, y1, spread, size, mat }: { seed: number; count: number; y0: number; y1: number; spread: number; size: number; mat: THREE.Material }) {
  const items = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: count }, (): InstanceItem => {
      const a = r() * Math.PI * 2;
      const rad = spread * (0.2 + 0.8 * r());
      const k = size * (0.7 + r() * 0.5);
      // La hoja nace del tallo, apunta hacia fuera (+Z local) y cae por la punta.
      return { p: [Math.sin(a) * rad, y0 + (y1 - y0) * (0.2 + 0.8 * r()), Math.cos(a) * rad], r: [-0.55 + r() * 0.8, a, (r() - 0.5) * 0.7], s: [k * 0.55, k, k] };
    });
  }, [seed, count, y0, y1, spread, size]);
  return <Instances geometry={leaf('oval')} material={mat} items={items} />;
}

export function Plant({ variant = 'medium', id = 'planta' }: { variant?: string | number; id?: string }) {
  const m = getMats();
  const tier = useStore((s) => s.tier);
  const lod = TIERS[tier].lodDistance;
  const seed = seedOf(id);
  if (variant === 'lavender') {
    return (
      <group>
        <Pot d={0.36} h={0.28} m={m.barroHueso} shape="curva" saucer />
        <Lavender seed={seed} />
      </group>
    );
  }
  if (variant === 'monstera' || variant === 'monstera-rincon') return <Monstera seed={seed} lod={lod} tight={variant === 'monstera-rincon'} />;
  if (variant === 'banana') {
    return (
      <group>
        <Pot d={0.3} h={0.34} m={m.barroHueso} shape="recta" />
        <mesh geometry={bananaPlant(0.3)} material={m.banana} castShadow receiveShadow />
      </group>
    );
  }
  if (variant === 'palm') return <Palm seed={seed} lod={lod} />;
  if (variant === 'snake') return <Snake seed={seed} />;
  if (variant === 'trailing') return <Trailing seed={seed} />;
  if (variant === 'herbs') return <Herbs seed={seed} />;
  if (variant === 'climber') return <Climber seed={seed} />;
  if (variant === 'railBox') return <RailBox seed={seed} />;
  const large = variant === 'large';
  // 'slim': alto y estrecho, para rincones junto a una pared.
  const slim = variant === 'slim';
  const tall = large || slim;
  const potD = large ? 0.4 : slim ? 0.33 : 0.3;
  const potH = large ? 0.42 : slim ? 0.38 : 0.32;
  const top = large ? 1.75 : slim ? 1.6 : 1.05;
  const spread = large ? 0.27 : slim ? 0.12 : 0.18;
  const pot = <Pot d={potD * 1.1} h={potH} m={large ? m.barroHueso : seed % 2 ? m.barroTopo : m.barroArena} shape={large ? 'tinaja' : slim ? 'recta' : 'curva'} saucer={!tall} />;
  return (
    <Detailed distances={[0, lod]}>
      <group>
        {pot}
        {[0, 1, 2].map((i) => (
          <C key={i} p={[Math.sin(i * 2.1) * 0.04, (potH + top) / 2 - 0.05, Math.cos(i * 2.1) * 0.04]} d={tall ? 0.02 : 0.013} h={top - potH} taper={0.5} r={[Math.cos(i * 2.1) * 0.08, 0, Math.sin(i * 2.1) * 0.08]} m={m.nogal} />
        ))}
        <Leaves seed={seed} count={large ? 64 : slim ? 62 : 38} y0={potH + 0.1} y1={top} spread={spread} size={large ? 0.25 : 0.18} mat={m.hojas} />
      </group>
      <group>
        {pot}
        <S p={[0, (potH + top) / 2 + 0.1, 0]} d={large ? 0.6 : slim ? 0.32 : 0.4} scale={[1, slim ? 3 : 1.4, 1]} m={m.hojas} />
      </group>
    </Detailed>
  );
}

type LeafItem = InstanceItem;

/** Hojas sueltas con posición, giro y escala [ancho, caída, largo] explícitos. */
function LeafSet({ items, mat }: { items: LeafItem[]; mat: THREE.Material }) {
  return <Instances geometry={leaf('oval')} material={mat} items={items} />;
}

/** Mata de lavanda: tallos finos en abanico con espigas. */
function Lavender({ seed }: { seed: number }) {
  const m = getMats();
  const { blades, buds } = useMemo(() => {
    const r = rng(seed);
    const blades: LeafItem[] = [];
    const buds: LeafItem[] = [];
    for (let i = 0; i < 60; i++) {
      const a = r() * Math.PI * 2;
      const lean = 0.12 + r() * 0.5;
      const h = 0.24 + r() * 0.18;
      const base = 0.02 + r() * 0.07;
      const dir: [number, number] = [Math.sin(a), Math.cos(a)];
      const at = (t: number): [number, number, number] => [dir[0] * (base + Math.sin(lean) * h * t), 0.25 + Math.cos(lean) * h * t, dir[1] * (base + Math.sin(lean) * h * t)];
      const rot: [number, number, number] = [lean, a, 0];
      blades.push({ p: at(0.5), r: rot, s: [0.008, h, 0.008] });
      if (i % 2 === 0) for (const t of [0.94, 1.04, 1.14]) buds.push({ p: at(t), r: rot, s: [0.018, 0.032, 0.018] });
    }
    return { blades, buds };
  }, [seed]);
  return (
    <>
      <Instances geometry={leaf('blade')} material={m.grass} items={blades} />
      <Buds items={buds} mat={m.lavender} />
    </>
  );
}

/** Flores y brotes pequeños (esferas). */
function Buds({ items, mat }: { items: LeafItem[]; mat: THREE.Material }) {
  const geo = useMemo(() => new THREE.SphereGeometry(0.5, 8, 6), []);
  return <Instances geometry={geo} material={mat} items={items} />;
}

/** Kentia: tallos arqueados con foliolos. */
function Palm({ seed, lod }: { seed: number; lod: number }) {
  const m = getMats();
  const fronds = useMemo(() => {
    const r = rng(seed);
    const leaves: LeafItem[] = [];
    const stems: LeafItem[] = [];
    const n = 9;
    for (let f = 0; f < n; f++) {
      const az = (f / n) * Math.PI * 2 + r() * 0.5;
      const reach = 0.28 + r() * 0.3;
      const top = 0.95 + r() * 0.5;
      const dir = [Math.sin(az), Math.cos(az)];
      // Raquis: sube desde la tierra y se arquea hacia fuera.
      const at = (t: number) => {
        const out = 0.03 + reach * t * t;
        const y = 0.34 + top * (t - 0.28 * t * t * t);
        return { out, y };
      };
      const N = 22;
      for (let k = 0; k < N; k++) {
        const a = at(k / N);
        const b = at((k + 1) / N);
        const pitch = Math.atan2(b.out - a.out, b.y - a.y);
        const len = Math.hypot(b.out - a.out, b.y - a.y);
        const mid = (a.out + b.out) / 2;
        stems.push({ p: [dir[0] * mid, (a.y + b.y) / 2, dir[1] * mid], r: [0, 0, 0], s: [pitch, len * 1.15, az] });
        const t = (k + 0.5) / N;
        if (t < 0.38) continue;
        const u = (t - 0.38) / 0.62;
        const L = 0.26 * Math.sin(Math.PI * (0.22 + u * 0.7)) + 0.03;
        for (const side of [-1, 1]) {
          const yaw = az + side * (1.15 - u * 0.75);
          const tilt = 0.2 + u * 0.5 + r() * 0.15;
          leaves.push({
            p: [dir[0] * mid + Math.sin(yaw) * L * 0.5, (a.y + b.y) / 2 - Math.sin(tilt) * L * 0.4, dir[1] * mid + Math.cos(yaw) * L * 0.5],
            r: [tilt, yaw, 0],
            s: [0.03, L * 0.5, L],
          });
        }
      }
    }
    return { leaves, stems };
  }, [seed]);
  return (
    <Detailed distances={[0, lod]}>
      <group>
        <Pot d={0.42} h={0.38} m={seed % 2 ? m.barroArena : m.barroTopo} />
        <Stems items={fronds.stems} mat={m.leafDark} />
        <LeafSet items={fronds.leaves} mat={m.leafLight} />
      </group>
      <group>
        <C p={[0, 0.19, 0]} d={0.38} h={0.38} taper={1.12} m={m.ceramica} />
        <S p={[0, 1.15, 0]} d={1.1} scale={[1, 0.7, 1]} m={m.leafLight} />
      </group>
    </Detailed>
  );
}

/**
 * Límites de las hojas en un rincón estrecho (m desde el tallo, en los ejes de la pieza): pared detrás (−Z)
 * y sofá a la derecha (+X); delante (+Z), las hojas bajas no llegan al tocadiscos.
 */
const TIGHT = { back: 0.25, right: 0.24, front: 0.4, left: 0.6 };

/** Monstera grande para un rincón: con la pared detrás y a la izquierda, las hojas de esos lados son más cortas. */
function Monstera({ seed, lod, tight = false }: { seed: number; lod: number; tight?: boolean }) {
  const m = getMats();
  const { leaves, stems } = useMemo(() => {
    const r = rng(seed);
    const leaves: LeafItem[] = [];
    const stems: LeafItem[] = [];
    const N = tight ? 13 : 15;
    const y0 = 0.37;
    for (let i = 0; i < N; i++) {
      const f = i / (N - 1); // 0 = hojas bajas y abiertas; 1 = hojas altas
      let az = i * 2.39996 + r() * 0.3;
      const top = 0.66 + f * 0.86 + (r() - 0.5) * 0.12;
      const vary = 0.92 + r() * 0.16;
      // `open`: 1 hacia el frente, 0 hacia el rincón.
      const shape = (a: number) => {
        const open = 0.5 + 0.5 * Math.cos(a);
        return { reach: (0.3 - 0.16 * f) * (0.55 + 0.6 * open) + 0.03, size: (0.47 - 0.14 * Math.abs(f - 0.45)) * (0.72 + 0.34 * open) * vary * (tight ? 0.88 : 1) };
      };
      if (tight) {
        // Gira cada hoja hacia el lado libre hasta que cabe (el grupo va girado −45°).
        const fits = (a: number) => {
          const { reach, size } = shape(a);
          const [sx, cz] = [Math.sin(a - Math.PI / 4), Math.cos(a - Math.PI / 4)];
          const R = reach + size * 0.8;
          const hw = size * 0.42;
          const [ex, ez] = [Math.abs(cz) * hw, Math.abs(sx) * hw];
          return sx * R + ex < TIGHT.right + (top > 1.05 ? 0.14 : 0) && sx * R - ex > -TIGHT.left && cz * R - ez > -TIGHT.back && cz * R + ez < TIGHT.front + (top > 1.05 ? 0.3 : 0);
        };
        az = Math.atan2(Math.sin(az), Math.cos(az));
        const free = -0.35 + (((i * 0.618034) % 1) - 0.5) * 1.5;
        for (let k = 0; k < 60 && !fits(az); k++) az += (free - az) * 0.08;
      }
      const { reach, size } = shape(az);
      const dir: [number, number] = [Math.sin(az), Math.cos(az)];
      const at = (t: number): [number, number] => [0.02 + reach * Math.pow(t, 1.7), y0 + (top - y0) * (t * 1.18 - 0.18 * t * t * t)];
      const S = 9;
      for (let k = 0; k < S; k++) {
        const a = at(k / S);
        const b = at((k + 1) / S);
        const mid = (a[0] + b[0]) / 2;
        stems.push({ p: [dir[0] * mid, (a[1] + b[1]) / 2, dir[1] * mid], r: [0, 0, 0], s: [Math.atan2(b[0] - a[0], b[1] - a[1]), Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.12, az] });
      }
      const end = at(1);
      const tilt = 0.75 - 0.45 * f + r() * 0.25;
      const yaw = az + (r() - 0.5) * 0.5;
      leaves.push({
        p: [dir[0] * end[0] + Math.sin(yaw) * Math.cos(tilt) * size * 0.4, end[1] - Math.sin(tilt) * size * 0.4, dir[1] * end[0] + Math.cos(yaw) * Math.cos(tilt) * size * 0.4],
        r: [tilt, yaw, (r() - 0.5) * 0.35],
        s: [size, size, size],
      });
    }
    return { leaves, stems };
  }, [seed]);
  const pot = <Pot d={0.46} h={0.42} m={m.barroArena} shape="tinaja" />;
  return (
    <Detailed distances={[0, lod]}>
      <group>
        {pot}
        <group rotation={[0, -Math.PI / 4, 0]}>
          <Stems items={stems} mat={m.leafDark} thick={0.013} />
          <Instances geometry={monsteraLeaf()} material={m.monstera} items={leaves} tones={0.35} />
        </group>
      </group>
      <group>
        {pot}
        <S p={[0, 1.0, 0.06]} d={0.85} m={m.leafDark} />
      </group>
    </Detailed>
  );
}

/** Tramos de tallo: s = [inclinación hacia fuera, longitud, acimut]. */
function Stems({ items, mat, thick = 0.011 }: { items: LeafItem[]; mat: THREE.Material; thick?: number }) {
  const placed = useMemo(() => items.map(({ p, s: [pitch, len, az] }): LeafItem => ({ p, r: [pitch, az, 0], s: [thick, len, thick] })), [items, thick]);
  const geo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 6), []);
  return <Instances geometry={geo} material={mat} items={placed} />;
}

/** Sansevieria: hojas verticales en espada. */
function Snake({ seed }: { seed: number }) {
  const m = getMats();
  const blades = useMemo<LeafItem[]>(() => {
    const r = rng(seed);
    return Array.from({ length: 13 }, () => {
      const a = r() * Math.PI * 2;
      const rad = 0.03 + r() * 0.06;
      const h = 0.45 + r() * 0.35;
      return { p: [Math.sin(a) * rad, 0.28 + h / 2, Math.cos(a) * rad], r: [0.04 + r() * 0.12, a, 0], s: [0.075, h, 0.075] };
    });
  }, [seed]);
  return (
    <group>
      <Pot d={0.29} h={0.3} m={seed % 2 ? m.barroHueso : m.barroArena} />
      <Instances geometry={leaf('blade')} material={m.leafDark} items={blades} tones={0.35} />
    </group>
  );
}

function cascade(seed: number, strands: number, drop: number, rim: number): { leaves: LeafItem[]; stems: LeafItem[] } {
  const r = rng(seed);
  const leaves: LeafItem[] = [];
  const stems: LeafItem[] = [];
  for (let s = 0; s < strands; s++) {
    const a = (s / strands) * Math.PI * 2 + r() * 0.5;
    const L = drop * (0.45 + r() * 0.55);
    const flare = 0.015 + r() * 0.03;
    // El tallo sale de la tierra, pasa por encima del labio y cuelga (y = 0 es el borde de la maceta).
    const path: [number, number][] = [[rim * 0.35, -0.02], [rim * 0.75, 0.03], [rim + 0.012, 0.015]];
    const n = Math.max(3, Math.round(L / 0.05));
    for (let k = 1; k <= n; k++) path.push([rim + 0.014 + flare * Math.sin((k / n) * 2.4), 0.015 - (L * k) / n]);
    for (let k = 0; k < path.length - 1; k++) {
      const [o0, y0] = path[k];
      const [o1, y1] = path[k + 1];
      const mid = (o0 + o1) / 2;
      stems.push({ p: [Math.sin(a) * mid, (y0 + y1) / 2, Math.cos(a) * mid], r: [0, 0, 0], s: [Math.atan2(o1 - o0, y1 - y0), Math.hypot(o1 - o0, y1 - y0) * 1.1, a] });
      if (k === 0) continue;
      // Hojas alternas, más pequeñas hacia la punta, con la punta hacia abajo.
      const yaw = a + (k % 2 ? 1 : -1) * (0.5 + r() * 0.6);
      const size = 0.085 * (1 - 0.35 * (k / path.length)) * (0.85 + r() * 0.3);
      const tilt = 0.45 + r() * 0.5;
      const out = Math.cos(tilt) * size * 0.5;
      leaves.push({
        p: [Math.sin(a) * o1 + Math.sin(yaw) * out, y1 - Math.sin(tilt) * size * 0.35 + 0.01, Math.cos(a) * o1 + Math.cos(yaw) * out],
        r: [tilt, yaw, (r() - 0.5) * 0.5],
        s: [size * 0.78, size * 0.6, size],
      });
    }
  }
  return { leaves, stems };
}

/** Potus en maceta pequeña, con las ramas cayendo (para estantes). */
export function Trailing({ seed }: { seed: number }) {
  const m = getMats();
  const vine = useMemo(() => cascade(seed, 9, 0.5, 0.092), [seed]);
  return (
    <group>
      <Pot d={0.19} h={0.14} m={m.barroHueso} shape="curva" />
      <group position={[0, 0.14, 0]}>
        <LeafSet items={vine.leaves} mat={m.leafLight} />
        <Stems items={vine.stems} mat={m.leafLight} thick={0.004} />
      </group>
    </group>
  );
}

/** Macetero colgado del techo con cuerda de algodón (macramé) y potus. */
export function HangingPlant({ ceiling = 2.5, id = 'colgante' }: { ceiling?: number; id?: string }) {
  const m = getMats();
  const potY = ceiling - 0.75;
  const vine = useMemo(() => cascade(seedOf(id), 13, 0.75, 0.121), [id]);
  // Tres cuerdas, del borde de la maceta al florón del techo.
  const rimY = potY + 0.08;
  const rimR = 0.112;
  const h = ceiling - rimY - 0.02;
  const lean = Math.atan2(rimR - 0.01, h);
  return (
    <group>
      <C p={[0, ceiling - 0.01, 0]} d={0.06} h={0.02} m={m.metalNegro} />
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2;
        const mid = (rimR + 0.01) / 2;
        return <C key={i} p={[Math.sin(a) * mid, rimY + h / 2, Math.cos(a) * mid]} d={0.005} h={h / Math.cos(lean)} r={[-Math.cos(a) * lean, 0, Math.sin(a) * lean]} m={m.rope} shadow={false} />;
      })}
      <group position={[0, potY - 0.09, 0]}>
        <Pot d={0.25} h={0.18} m={m.barroHueso} shape="curva" />
      </group>
      <group position={[0, potY + 0.09, 0]}>
        <LeafSet items={vine.leaves} mat={m.leafLight} />
        <Stems items={vine.stems} mat={m.leafLight} thick={0.004} />
      </group>
    </group>
  );
}

/** Tres macetitas de hierbas aromáticas. */
function Herbs({ seed }: { seed: number }) {
  const m = getMats();
  return (
    <group>
      {[-0.12, 0, 0.12].map((x, i) => (
        <group key={x} position={[x, 0, 0]}>
          <Pot d={0.11} h={0.1} m={[m.barroHueso, m.barroArena, m.barroTopo][i]} />
          <Leaves seed={seed + i} count={26} y0={0.09} y1={0.21} spread={0.05} size={0.055} mat={i === 1 ? m.grass : m.leafLight} />
        </group>
      ))}
    </group>
  );
}

/** Jardinera con celosía y jazmín trepador (montaje contra la pared). */
function Climber({ seed }: { seed: number }) {
  const m = getMats();
  const { leaves, flowers } = useMemo(() => {
    const r = rng(seed);
    const lv: LeafItem[] = [];
    const fl: LeafItem[] = [];
    for (let i = 0; i < 130; i++) {
      const y = 0.45 + Math.pow(r(), 0.8) * 1.8;
      const spread = 0.22 + (y / 2.2) * 0.12;
      const p: [number, number, number] = [(r() - 0.5) * 2 * spread, y, 0.06 + r() * 0.06];
      lv.push({ p, r: [r() * 1.5, r() * 6.28, r()], s: [0.05, 0.06, 0.085] });
      if (r() < 0.3) fl.push({ p: [p[0] + 0.03, p[1] + 0.02, p[2] + 0.03], r: [0, 0, 0], s: [0.025, 0.025, 0.025] });
    }
    return { leaves: lv, flowers: fl };
  }, [seed]);
  return (
    <group>
      <group position={[0, 0, 0.13]}>
        <Trough w={0.55} h={0.4} d={0.24} m={m.barroTopo} />
      </group>
      {[-0.22, -0.07, 0.08, 0.22].map((x) => (
        <B key={x} p={[x, 1.35, 0.03]} s={[0.012, 1.9, 0.012]} m={m.metalNegro} />
      ))}
      {[0.6, 1.0, 1.4, 1.8, 2.2].map((y) => (
        <B key={y} p={[0, y, 0.03]} s={[0.5, 0.012, 0.012]} m={m.metalNegro} />
      ))}
      <LeafSet items={leaves} mat={m.leafDark} />
      <Buds items={flowers} mat={m.flowerWhite} />
    </group>
  );
}

/** Jardinera colgada de la barandilla, con flores. */
function RailBox({ seed }: { seed: number }) {
  const m = getMats();
  const greens = useMemo<LeafItem[]>(() => {
    const r = rng(seed + 9);
    return Array.from({ length: 60 }, () => {
      const k = 0.07 + r() * 0.04;
      return { p: [(r() - 0.5) * 0.74, 0.17 + r() * 0.1, 0.1 + (r() - 0.5) * 0.16], r: [-0.6 + r() * 0.9, r() * 6.28, 0], s: [k * 0.6, k, k] };
    });
  }, [seed]);
  const flowers = useMemo<LeafItem[]>(() => {
    const r = rng(seed);
    return Array.from({ length: 90 }, () => ({
      p: [(r() - 0.5) * 0.7, 0.2 + r() * 0.12, 0.09 + (r() - 0.5) * 0.1],
      r: [r(), r(), r()],
      s: [0.027, 0.02, 0.027],
    }));
  }, [seed]);
  return (
    <group>
      <group position={[0, 0, 0.1]}>
        <Trough w={0.8} h={0.18} d={0.18} t={0.014} m={m.barroArena} />
      </group>
      <LeafSet items={greens} mat={m.leafLight} />
      <Buds items={flowers} mat={m.flowerPink} />
    </group>
  );
}
