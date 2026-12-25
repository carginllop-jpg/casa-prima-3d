/**
 * Objetos decorativos que van apoyados en un mueble: altavoz, vela y máquina de escribir.
 * Mismo convenio que living.tsx: base en y = 0 y frente hacia +Z.
 */
import * as THREE from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { B, C, FourLegs, Instances, RB, S, Top, Turned, UNIT_BOX, cyl, useSegments, type InstanceItem, type V3 } from '../parts';
import { curve, sideProfile, tube } from '../../lib/shapes';
import { getMats } from '../materials';
import { Artwork, BOWL, Books, CUP, Frame, Trailing, Twigs, VASE_ROUND, VASE_TALL } from './living';

/**
 * Altavoz de sobremesa de aire retro. Tiene las medidas del producto elegido, pero el dibujo es
 * genérico: sin logotipo ni detalles de marca. Para ver el real, usa `model` con un .glb.
 */
export function Speaker({ w = 0.26, d = 0.15, h = 0.17 }: { w?: number; d?: number; h?: number }) {
  const m = getMats();
  const foot = 0.008;
  const body = h - foot - 0.012;
  const y = foot + body / 2;
  return (
    <group>
      {[-1, 1].map((sx) => [-1, 1].map((sz) => <C key={`${sx}${sz}`} p={[sx * (w / 2 - 0.03), foot / 2, sz * (d / 2 - 0.028)]} d={0.022} h={foot} m={m.plinth} />))}
      <RB p={[0, y, 0]} s={[w, body, d]} m={m.vinyl} radius={0.012} />
      {/* Frente de tela, un poco salido */}
      <RB p={[0, y, d / 2 - 0.002]} s={[w - 0.026, body - 0.026, 0.01]} m={m.speakerCloth} radius={0.0045} />
      {/* Panel de mandos */}
      <B p={[0, foot + body + 0.0006, 0.012]} s={[w - 0.06, 0.003, 0.05]} m={m.metalNegro} shadow={false} />
      {[-0.06, -0.02, 0.02].map((x) => (
        <group key={x} position={[x, foot + body + 0.002, 0.012]}>
          <Top p={[0, 0.005, 0]} d={0.022} h={0.01} m={m.steel} />
          <B p={[0, 0.0102, -0.006]} s={[0.0014, 0.0006, 0.008]} m={m.plinth} shadow={false} />
        </group>
      ))}
      <S p={[0.062, foot + body + 0.003, 0.012]} d={0.005} m={m.bulb} shadow={false} />
    </group>
  );
}

// ── Vela ────────────────────────────────────────────────────────────────

const FLAME: [number, number][] = [[0, 0], [0.0038, 0.0016], [0.0062, 0.006], [0.0066, 0.0105], [0.0052, 0.017], [0.0028, 0.0245], [0.001, 0.0305], [0, 0.034]];

let flameMats: { core: THREE.MeshBasicMaterial; veil: THREE.MeshBasicMaterial; halo: THREE.SpriteMaterial } | null = null;
function getFlameMats() {
  if (flameMats) return flameMats;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,190,105,0.55)');
    g.addColorStop(0.25, 'rgba(255,160,75,0.22)');
    g.addColorStop(1, 'rgba(255,140,60,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  flameMats = {
    core: new THREE.MeshBasicMaterial({ color: '#fff1c4', toneMapped: false }),
    veil: new THREE.MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }),
    halo: new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
  };
  return flameMats;
}

const still = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function Flame({ p, seed }: { p: V3; seed: number }) {
  const f = getFlameMats();
  const ref = useRef<THREE.Group>(null);
  const calm = useMemo(still, []);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g || calm) return;
    const t = clock.elapsedTime + seed * 7.3;
    const n = Math.sin(t * 7.1) * 0.5 + Math.sin(t * 11.7 + seed) * 0.3 + Math.sin(t * 2.3) * 0.4;
    g.scale.set(1 - n * 0.05, 1 + n * 0.11, 1 - n * 0.05);
    g.rotation.set(Math.sin(t * 1.9) * 0.05, 0, Math.sin(t * 2.7 + seed) * 0.06);
  });
  return (
    <group position={p}>
      <C p={[0, 0.003, 0]} d={0.0018} h={0.012} m={getMats().plinth} shadow={false} />
      <group ref={ref} position={[0, 0.006, 0]}>
        <Turned p={[0, 0.001, 0]} profile={FLAME.map(([r, y]): [number, number] => [r * 0.62, y * 0.72])} m={f.core} shadow={false} />
        <Turned p={[0, 0, 0]} profile={FLAME} m={f.veil} shadow={false} />
      </group>
    </group>
  );
}

/** Vela ancha de cera marfil con tres mechas encendidas, sobre un plato de piedra. La luz que da está en Lighting.tsx. */
export function Candle({ w = 0.12, h = 0.09 }: { w?: number; h?: number }) {
  const m = getMats();
  const r = w / 2;
  const base = 0.012;
  const wax = useMemo<[number, number][]>(
    () => [[0, 0], [r - 0.002, 0], [r, 0.002], [r, h - 0.005], [r - 0.0015, h - 0.0015], [r - 0.005, h], [r - 0.009, h - 0.002], [r - 0.014, h - 0.009], [0, h - 0.0095]],
    [r, h],
  );
  return (
    <group>
      <Turned p={[0, 0, 0]} profile={[[0, 0], [r + 0.004, 0], [r + 0.018, 0.006], [r + 0.02, 0.014], [r + 0.0165, 0.0145], [r + 0.01, base], [0, base]]} m={m.travertine} />
      <Turned p={[0, base, 0]} profile={wax} m={m.wax} />
      {/* Cera fundida */}
      <C p={[0, base + h - 0.0088, 0]} d={w - 0.027} h={0.0012} m={m.waxPool} shadow={false} />
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        return <Flame key={i} p={[Math.sin(a) * r * 0.42, base + h - 0.008, Math.cos(a) * r * 0.42]} seed={i + 1} />;
      })}
      <sprite position={[0, base + h + 0.014, 0]} scale={[0.3, 0.3, 1]} material={getFlameMats().halo} />
    </group>
  );
}

// ── Máquina de escribir ─────────────────────────────────────────────────

/** Perfil lateral [z, y]: zócalo, pendiente del teclado, frontal y cubierta. */
const BODY: [number, number][] = [
  [0.146, 0.012], [0.15, 0.016], [0.15, 0.03], [0.146, 0.036], [0.1, 0.044], [0.05, 0.056], [0.03, 0.063], [0.02, 0.074], [0.012, 0.098], [0.002, 0.111], [-0.014, 0.118],
  [-0.1, 0.12], [-0.126, 0.116], [-0.14, 0.104], [-0.146, 0.085], [-0.146, 0.016], [-0.142, 0.012],
];
const ROWS = [10, 11, 11, 10];
const LEVER: [number, number][] = [[0, 0], [0.018, 0.004], [0.036, 0.013], [0.052, 0.026], [0.06, 0.034]];

/** Máquina de escribir portátil de los años 30, de esmalte negro. Ocupa 0,36 × 0,30 m. */
export function Typewriter() {
  const m = getMats();
  const seg = useSegments();
  const { keys, rims, stems } = useMemo(() => {
    const keys: InstanceItem[] = [];
    const rims: InstanceItem[] = [];
    const stems: InstanceItem[] = [];
    ROWS.forEach((n, row) => {
      const z = 0.112 - row * 0.0215;
      const y = 0.062 + row * 0.0095;
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 0.0212 + (row % 2 ? 0.003 : -0.003);
        keys.push({ p: [x, y + 0.0012, z], r: [0.12, 0, 0], s: [0.0132, 0.003, 0.0132] });
        rims.push({ p: [x, y, z], r: [0.12, 0, 0], s: [0.0162, 0.0032, 0.0162] });
        stems.push({ p: [x, y - 0.012, z - 0.002], r: [0.12, 0, 0], s: [0.0022, 0.024, 0.0036] });
      }
    });
    return { keys, rims, stems };
  }, []);
  // Martillos en abanico dentro de la cesta.
  const bars = useMemo<InstanceItem[]>(
    () =>
      Array.from({ length: 27 }, (_, i): InstanceItem => {
        const a = ((i - 13) / 13) * 1.28;
        return { p: [Math.sin(a) * 0.034, 0.1225, -0.052 + Math.cos(a) * 0.034], r: [0.1, a, 0], s: [0.0016, 0.0022, 0.038] };
      }),
    [],
  );
  const cz = -0.082; // eje del rodillo
  const cy = 0.142;
  const along: V3 = [0, 0, Math.PI / 2];
  return (
    <group>
      {[-1, 1].map((sx) => [-0.11, 0.115].map((z) => <C key={`${sx}${z}`} p={[sx * 0.115, 0.0065, z]} d={0.024} h={0.013} m={m.plinth} />))}
      <mesh geometry={sideProfile(BODY, 0.276, 0.005)} material={m.enamel} castShadow receiveShadow />
      {/* Filetes de latón */}
      <B p={[0, 0.0255, 0.1502]} s={[0.236, 0.0012, 0.0008]} m={m.laton} shadow={false} />
      <B p={[0, 0.0215, 0.1502]} s={[0.236, 0.0006, 0.0008]} m={m.laton} shadow={false} />
      {[-1, 1].map((sx) => (
        <B key={sx} p={[sx * 0.1385, 0.07, -0.066]} s={[0.0012, 0.0012, 0.13]} m={m.laton} shadow={false} />
      ))}
      {/* Teclado */}
      <Instances geometry={UNIT_BOX} material={m.steel} items={stems} tones={0} shadow={false} />
      <Instances geometry={cyl(1, seg)} material={m.steel} items={rims} tones={0} />
      <Instances geometry={cyl(0.92, seg)} material={m.typeKey} items={keys} tones={0.08} shadow={false} />
      {[-1, 1].map((sx) => (
        <C key={sx} p={[sx * 0.1235, 0.0615, 0.112]} d={0.016} h={0.0044} r={[0.12, 0, 0]} m={m.steel} />
      ))}
      <RB p={[0, 0.0535, 0.1365]} s={[0.122, 0.007, 0.011]} m={m.typeKey} radius={0.003} />
      {[-0.045, 0.045].map((x) => (
        <B key={x} p={[x, 0.044, 0.1365]} s={[0.003, 0.014, 0.003]} m={m.steel} shadow={false} />
      ))}
      {/* Cesta de los martillos y carretes de la cinta */}
      <mesh position={[0, 0.1195, -0.05]} rotation={[-Math.PI / 2, 0, 0]} material={m.plinth}>
        <circleGeometry args={[0.057, 32, Math.PI, Math.PI]} />
      </mesh>
      <mesh position={[0, 0.1205, -0.05]} rotation={[Math.PI / 2, 0, 0]} material={m.steel}>
        <torusGeometry args={[0.057, 0.0018, 8, 32, Math.PI]} />
      </mesh>
      <Instances geometry={UNIT_BOX} material={m.steel} items={bars} tones={0.12} shadow={false} />
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * 0.098, 0.119, -0.034]}>
          <Top p={[0, 0.006, 0]} d={0.054} h={0.012} m={m.enamel} />
          <C p={[0, 0.0128, 0]} d={0.03} h={0.0012} m={m.steel} shadow={false} />
          <C p={[0, 0.0145, 0]} d={0.009} h={0.004} m={m.steel} />
        </group>
      ))}
      {/* Carro: guía, rodillo, pomos, varilla sujetapapel y palanca de retorno */}
      <B p={[0, 0.1245, cz - 0.008]} s={[0.31, 0.009, 0.034]} m={m.steel} />
      <C p={[0, cy, cz]} d={0.032} h={0.286} r={along} m={m.vinyl} />
      {[-1, 1].map((sx) => (
        <group key={sx}>
          <B p={[sx * 0.149, 0.14, cz - 0.004]} s={[0.011, 0.034, 0.05]} m={m.enamel} />
          <C p={[sx * 0.1595, cy, cz]} d={0.009} h={0.012} r={along} m={m.steel} />
          <C p={[sx * 0.171, cy, cz]} d={0.031} h={0.016} r={along} m={m.vinyl} />
          <C p={[sx * 0.148, cy + 0.02, cz + 0.013]} d={0.005} h={0.018} r={[0.5, 0, 0]} m={m.steel} shadow={false} />
          <C p={[sx * 0.055, cy + 0.0145, cz + 0.0135]} d={0.0095} h={0.013} r={along} m={m.plinth} shadow={false} />
        </group>
      ))}
      <C p={[0, cy + 0.0145, cz + 0.0135]} d={0.0034} h={0.29} r={along} m={m.steel} shadow={false} />
      <B p={[0, cy + 0.016, cz - 0.034]} s={[0.25, 0.05, 0.003]} r={[-0.42, 0, 0]} m={m.enamel} />
      <group position={[-0.152, cy + 0.004, cz + 0.018]} rotation={[0, -0.35, 0]}>
        <mesh geometry={tube(LEVER, 0.0026)} material={m.steel} castShadow />
      </group>
    </group>
  );
}

// ── Lámpara de rosco y estantes ─────────────────────────────────────────

/** Lámpara de mesa: un rosco grueso de vidrio naranja cálido, tumbado sobre el mueble. */
export function RingLamp({ w = 0.3, h = 0.1 }: { w?: number; h?: number }) {
  const m = getMats();
  const tube = h / 2;
  return (
    <group>
      <mesh position={[0, tube, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.opal} castShadow receiveShadow>
        <torusGeometry args={[w / 2 - tube, tube, 28, 80]} />
      </mesh>
      <sprite position={[0, tube, 0]} scale={[w * 2.6, w * 2.6, 1]} material={m.glowOrange} />
    </group>
  );
}

/** Torso del busto: pie, pecho, hombros y arranque del cuello. */
const BUST = curve([[0.024, 0], [0.026, 0.012], [0.036, 0.028], [0.053, 0.046], [0.058, 0.06], [0.05, 0.073], [0.028, 0.084], [0.019, 0.096]]);

/** Busto estilizado de escayola sobre un taco de nogal (23 cm). */
function Bust() {
  const m = getMats();
  return (
    <group>
      <B p={[0, 0.0175, 0]} s={[0.075, 0.035, 0.075]} m={m.nogal} />
      <group position={[0, 0.035, 0]} scale={[1, 1, 0.64]}>
        <Turned p={[0, 0, 0]} profile={BUST} m={m.barroHueso} />
      </group>
      <C p={[0, 0.128, 0.002]} d={0.04} h={0.06} taper={0.88} r={[0.1, 0, 0]} m={m.barroHueso} />
      <group position={[0, 0.183, 0.008]} rotation={[0.06, -0.35, 0]}>
        <S p={[0, 0, 0]} d={0.074} scale={[0.86, 1.18, 1]} m={m.barroHueso} />
        <S p={[0, -0.004, 0.037]} d={0.014} scale={[0.7, 1.7, 1]} m={m.barroHueso} />
        <S p={[0, 0.014, -0.012]} d={0.078} scale={[0.96, 1.04, 0.94]} m={m.barroHueso} />
        <S p={[0, 0.012, -0.054]} d={0.034} m={m.barroHueso} />
      </group>
    </group>
  );
}

/** Figura abstracta: dos aros enlazados, en negro. */
function Knot() {
  const m = getMats();
  return (
    <group>
      <B p={[0, 0.009, 0]} s={[0.09, 0.018, 0.055]} m={m.travertine} />
      <mesh position={[-0.016, 0.066, 0]} rotation={[0, 0.5, 0.3]} material={m.metalNegro} castShadow receiveShadow>
        <torusGeometry args={[0.038, 0.0105, 12, 40]} />
      </mesh>
      <mesh position={[0.016, 0.084, 0]} rotation={[0.5, -0.9, 0]} material={m.metalNegro} castShadow receiveShadow>
        <torusGeometry args={[0.038, 0.0105, 12, 40]} />
      </mesh>
    </group>
  );
}

/** Estante con soporte oculto: blanco muy fino (14 mm) o, con variante de texto, de nogal claro. Origen en la cara de la pared; `variant` elige los objetos. */
export function WallShelf({ w = 0.8, d = 0.2, variant = 0 }: { w?: number; d?: number; variant?: string | number }) {
  const m = getMats();
  const wood = typeof variant === 'string';
  const t = wood ? 0.024 : 0.014;
  const z = d / 2;
  return (
    <group>
      <B p={[0, -t / 2, z]} s={[w, t, d]} m={wood ? m.nogal : m.carpinteria} bevel={0.002} />
      {variant === 'botijo' ? (
        // Balda baja del comedor: el reloj va aparte, a la derecha (tiene su propio enlace de compra).
        <group position={[-0.035, 0, z]} rotation={[0, 0.25, 0]}>
          <Botijo />
        </group>
      ) : variant === 'libros' ? (
        <>
          <group position={[-w / 2 + 0.19, 0, z]}>
            <Trailing seed={8806} />
          </group>
          <group position={[0.1, 0, z - 0.005]} scale={[0.9, 0.9, 0.85]}>
            <Books count={9} width={0.4} y={0} z={0} seed={1204} maxH={0.28} />
          </group>
          <B p={[w / 2 - 0.12, 0.016, z]} s={[0.18, 0.032, 0.14]} m={m.salvia} />
          <B p={[w / 2 - 0.12, 0.044, z]} s={[0.16, 0.024, 0.13]} r={[0, -0.12, 0]} m={m.linoBlanco} />
        </>
      ) : variant === 'vajilla' ? (
        <>
          {/* Pila de platos, cuencos, tazas y una jarra */}
          {[0, 1, 2, 3, 4].map((k) => (
            <C key={k} p={[-w / 2 + 0.17, 0.008 + k * 0.013, z]} d={0.2 - (k % 2) * 0.006} h={0.011} m={k === 2 ? m.barroArena : m.ceramica} />
          ))}
          <Turned p={[-w / 2 + 0.17, 0.066, z]} profile={BOWL_SMALL} m={m.terracota} />
          {[0, 1].map((k) => (
            <Turned key={`b${k}`} p={[-w / 2 + 0.4, k * 0.034, z]} profile={BOWL_SMALL} m={k ? m.barroArena : m.barroTopo} />
          ))}
          {[0, 1, 2].map((k) => (
            <Turned key={`c${k}`} p={[-0.03 + k * 0.1, 0, z + (k % 2 ? -0.02 : 0.02)]} profile={CUP} m={k === 1 ? m.terracota : m.ceramica} />
          ))}
          <Turned p={[w / 2 - 0.24, 0, z]} profile={VASE_TALL} m={m.barroHueso} />
          <group position={[w / 2 - 0.24, 0, z]}>
            <Twigs y={0.24} h={0.16} />
          </group>
          <Turned p={[w / 2 - 0.1, 0, z]} profile={VASE_ROUND} m={m.barroTopo} />
        </>
      ) : variant === 'cestas' ? (
        <>
          {[-1, 0, 1].map((k) => (
            <group key={k} position={[k * (w / 3), 0, z]}>
              <RB p={[0, 0.12, 0]} s={[w / 3 - 0.09, 0.24, d - 0.06]} m={m.yute} radius={0.03} puff={0.006} />
              <RB p={[0, 0.245, 0]} s={[w / 3 - 0.14, 0.05, d - 0.1]} m={k === 0 ? m.salvia : m.linoBlanco} radius={0.022} wrinkle={0.012} seed={70 + k} />
            </group>
          ))}
        </>
      ) : variant === 'toallas' ? (
        <>
          {[0, 1, 2, 3].map((k) => (
            <RB key={k} p={[-w / 2 + 0.24, 0.035 + k * 0.066, z]} s={[0.36, 0.062, d - 0.07]} m={[m.linoBlanco, m.linoAvena, m.linoBlanco, m.salvia][k]} radius={0.026} puff={0.004} seed={80 + k} />
          ))}
          {[0, 1, 2].map((k) => (
            <C key={`j${k}`} p={[0.02 + k * 0.13, 0.085 - k * 0.012, z]} d={0.1} h={0.17 - k * 0.024} m={k === 1 ? m.barroArena : m.ceramica} />
          ))}
          <group position={[w / 2 - 0.17, 0, z]}>
            <Trailing seed={4417} />
          </group>
        </>
      ) : variant === 0 ? (
        <>
          <group position={[-w / 2 + 0.18, 0, z - 0.005]} scale={[0.9, 0.85, 0.8]}>
            <Books count={7} width={0.32} y={0} z={0} seed={811} maxH={0.28} />
          </group>
          <B p={[0.08, 0.014, z]} s={[0.21, 0.028, 0.15]} m={m.terracotaTextil} />
          <B p={[0.085, 0.039, z]} s={[0.19, 0.022, 0.14]} r={[0, 0.1, 0]} m={m.linoBlanco} />
          <group position={[0.08, 0.05, z]}>
            <Knot />
          </group>
          <group position={[w / 2 - 0.09, 0, z]} scale={0.8}>
            <Turned p={[0, 0, 0]} profile={VASE_TALL} m={m.barroTopo} />
            <Twigs y={0.2} h={0.17} />
          </group>
        </>
      ) : (
        <>
          <group position={[-w / 2 + 0.13, 0, z]}>
            <Bust />
          </group>
          <Turned p={[-0.09, 0, z]} profile={VASE_ROUND} m={m.terracota} />
          <group position={[w / 2 - 0.2, 0, z - 0.005]} scale={[0.9, 0.85, 0.8]}>
            <Books count={8} width={0.36} y={0} z={0} seed={927} maxH={0.28} />
          </group>
        </>
      )}
    </group>
  );
}

/** Aplique cilíndrico negro con luz hacia arriba y hacia abajo. Origen en la cara de la pared, a la altura `z` sobre el suelo. */
export function WallLight({ z = 1.9 }: { z?: number }) {
  const m = getMats();
  const out = 0.085;
  const h = 0.2;
  return (
    <group>
      <B p={[0, 0, 0.008]} s={[0.07, 0.11, 0.016]} m={m.metalNegro} />
      <B p={[0, 0, 0.03]} s={[0.026, 0.026, 0.04]} m={m.metalNegro} />
      <C p={[0, 0, out]} d={0.082} h={h} m={m.metalNegro} />
      {[-1, 1].map((sd) => (
        <C key={sd} p={[0, sd * (h / 2 + 0.0008), out]} d={0.064} h={0.003} m={m.bulb} shadow={false} />
      ))}
      {/* Haces en la pared y mancha en el suelo */}
      <mesh position={[0, h / 2 + 0.2, 0.005]} material={m.beam}>
        <planeGeometry args={[0.8, 0.4]} />
      </mesh>
      <mesh position={[0, -h / 2 - 0.65, 0.005]} rotation={[0, 0, Math.PI]} material={m.beam}>
        <planeGeometry args={[0.95, 1.3]} />
      </mesh>
      <mesh position={[0, -z + 0.006, 0.42]} rotation={[-Math.PI / 2, 0, 0]} material={m.pool}>
        <planeGeometry args={[1.3, 0.84]} />
      </mesh>
      <sprite position={[0, 0, out + 0.05]} scale={[0.6, 0.6, 1]} material={m.glowWarm} />
    </group>
  );
}

/** Altura de la tapa de las mesillas (ver Nightstand). */
export const NIGHTSTAND_TOP = 0.54;
/** Inclinación del foco de lectura hacia la habitación (rad). */
export const WALL_SPOT_TILT = 0.12;

/**
 * Aplique de lectura: foco negro con brazo corto, que alumbra hacia abajo con luz cálida.
 * Origen en la pared, a la altura del brazo (`z`). Dibuja el haz en la pared y la mancha de luz en la mesilla.
 */
export function WallSpot({ z = 1.25, surface = NIGHTSTAND_TOP }: { z?: number; surface?: number }) {
  const m = getMats();
  const arm = 0.11;
  const drop = z - surface;
  return (
    <group>
      <C p={[0, 0, 0.006]} d={0.085} h={0.012} r={[Math.PI / 2, 0, 0]} m={m.metalNegro} />
      <C p={[0, 0, 0.012 + arm / 2]} d={0.014} h={arm} r={[Math.PI / 2, 0, 0]} m={m.metalNegro} />
      <group position={[0, 0, 0.012 + arm]} rotation={[-WALL_SPOT_TILT, 0, 0]}>
        <S p={[0, 0, 0]} d={0.026} m={m.metalNegro} />
        <C p={[0, -0.055, 0]} d={0.062} h={0.1} m={m.metalNegro} />
        <C p={[0, -0.1055, 0]} d={0.05} h={0.002} m={m.bulb} shadow={false} />
        <sprite position={[0, -0.12, 0]} scale={[0.24, 0.24, 1]} material={m.glowWarm} />
      </group>
      {/* Haz en la pared, que se abre hacia abajo, y mancha de luz sobre la mesilla */}
      <mesh position={[0, -0.05 - (drop - 0.05) / 2, 0.004]} rotation={[0, 0, Math.PI]} material={m.beam}>
        <planeGeometry args={[0.5, drop - 0.05]} />
      </mesh>
      <mesh position={[0, -drop + 0.003, 0.18]} rotation={[-Math.PI / 2, 0, 0]} material={m.pool}>
        <planeGeometry args={[0.34, 0.32]} />
      </mesh>
    </group>
  );
}

// ── Galería del pasillo y zapatero ──────────────────────────────────────

/** Cuadro con el haz de su foco en la pared. `beam` = altura del foco sobre el centro del cuadro. */
export function GalleryArt({ w = 0.5, h = 0.7, variant = 13, beam = 0.78 }: { w?: number; h?: number; variant?: string | number; beam?: number }) {
  const m = getMats();
  const len = beam + h / 2 + 0.35;
  return (
    <group>
      <mesh position={[0, beam - len / 2, 0.004]} rotation={[0, 0, Math.PI]} material={m.spot}>
        <planeGeometry args={[w + 0.5, len]} />
      </mesh>
      <Artwork w={w} h={h} variant={variant} frame="negro" />
    </group>
  );
}

/**
 * Carril de focos negro pegado al techo, a lo largo de X. Cada 70 cm, un foco mira a la pared de −Z y,
 * en los `right` primeros puntos, otro mira a la de +Z. Con 'alterno' hay un solo foco por punto, que
 * cambia de pared cada vez, empezando por la de +Z.
 */
export function TrackLight({ w = 2.7, right = 0, ceiling = 2.4 }: { w?: number; right?: number | 'alterno'; ceiling?: number }) {
  const m = getMats();
  const step = 0.7;
  const n = Math.floor((w - 0.3) / step) + 1;
  const heads = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * step).flatMap((x, i) => (right === 'alterno' ? [[x, i % 2 === 0 ? 1 : -1]] : i < right ? [[x - 0.06, -1], [x + 0.06, 1]] : [[x, -1]]));
  return (
    <group position={[0, ceiling, 0]}>
      {/* Con un solo foco, florón redondo en lugar de carril */}
      {n === 1 && w < 0.35 ? <C p={[0, -0.011, 0]} d={0.075} h={0.022} m={m.metalNegro} /> : <B p={[0, -0.011, 0]} s={[w, 0.022, 0.034]} m={m.metalNegro} />}
      {heads.map(([x, sd], i) => (
        <group key={i} position={[x, -0.022, 0]}>
          <C p={[0, -0.022, 0]} d={0.012} h={0.044} m={m.metalNegro} />
          <group position={[0, -0.058, 0]} rotation={[-sd * 0.62, 0, 0]}>
            <C p={[0, -0.028, 0]} d={0.056} h={0.112} m={m.metalNegro} />
            <C p={[0, -0.0848, 0]} d={0.044} h={0.002} m={m.bulb} shadow={false} />
          </group>
        </group>
      ))}
    </group>
  );
}

/** Zapatero estrecho de puertas abatibles, sobre patas, con un cuenco para las llaves. */
export function ShoeCabinet({ w = 1.2, d = 0.18, h = 0.95 }: { w?: number; d?: number; h?: number }) {
  const m = getMats();
  const leg = 0.13;
  const t = 0.02;
  const cols = 2;
  const rows = 2;
  const dw = (w - t * 2) / cols;
  const dh = (h - leg - t * 2) / rows;
  return (
    <group>
      <FourLegs w={w - 0.08} d={d - 0.03} h={leg} m={m.nogal} inset={0.03} splay={0.03} top={0.03} bottom={0.02} />
      <B p={[0, h - t / 2, 0]} s={[w, t, d]} m={m.nogal} />
      <B p={[0, leg + t / 2, 0]} s={[w, t, d]} m={m.nogal} />
      {[-1, 1].map((sd) => (
        <B key={sd} p={[sd * (w / 2 - t / 2), (h + leg) / 2, 0]} s={[t, h - leg - t * 2, d]} m={m.nogal} />
      ))}
      <B p={[0, (h + leg) / 2, -0.012]} s={[w - t * 2, h - leg - t * 2, d - 0.03]} m={m.plinth} shadow={false} />
      {Array.from({ length: rows * cols }, (_, i) => {
        const x = (Math.floor(i / rows) - (cols - 1) / 2) * dw;
        const y = leg + t + dh * ((i % rows) + 0.5);
        return (
          <group key={i} position={[x, y, d / 2 - 0.009]}>
            <B p={[0, -0.006, 0]} s={[dw - 0.006, dh - 0.016, 0.018]} m={m.nogal} />
            {/* Uñero */}
            <B p={[0, dh / 2 - 0.014, 0.0092]} s={[0.16, 0.006, 0.001]} m={m.plinth} shadow={false} />
          </group>
        );
      })}
      <group position={[-w / 2 + 0.22, h, 0.005]} scale={0.58}>
        <Turned p={[0, 0, 0]} profile={BOWL} m={m.terracota} />
      </group>
      <group position={[w / 2 - 0.16, h, 0]} scale={0.8}>
        <Turned p={[0, 0, 0]} profile={VASE_TALL} m={m.ceramica} />
        <Twigs y={0.24} h={0.24} />
      </group>
    </group>
  );
}

// ── Comedor: mueble bajo, botijo y reloj ────────────────────────────────

/** Botijo de barro: panza redonda, asa arriba, boca ancha a un lado y pitorro al otro. Mide unos 27 cm de alto. */
function Botijo() {
  const m = getMats();
  const body = useMemo(() => curve([[0.046, 0], [0.05, 0.008], [0.058, 0.02], [0.084, 0.055], [0.097, 0.1], [0.088, 0.145], [0.06, 0.178], [0.026, 0.195], [0.004, 0.2]]), []);
  return (
    <group>
      <Turned p={[0, 0, 0]} profile={[[0, 0], ...body, [0, 0.2]]} m={m.terracota} />
      {/* Cordón decorado en la panza */}
      {[0.118, 0.128].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.barroHueso}>
          <torusGeometry args={[0.0945 - (y - 0.118) * 0.25, 0.0016, 6, 48]} />
        </mesh>
      ))}
      {/* Asa */}
      <mesh position={[0, 0.188, 0]} material={m.terracota} castShadow receiveShadow>
        <torusGeometry args={[0.043, 0.0105, 12, 28, Math.PI]} />
      </mesh>
      {/* Boca para llenar */}
      <group position={[-0.062, 0.166, 0]} rotation={[0, 0, 0.62]}>
        <Turned p={[0, 0, 0]} profile={[[0.02, -0.02], [0.017, 0.012], [0.019, 0.03], [0.026, 0.042], [0.022, 0.043], [0.013, 0.026], [0, 0.02]]} m={m.terracota} />
      </group>
      {/* Pitorro */}
      <group position={[0.064, 0.164, 0]} rotation={[0, 0, -0.72]}>
        <Turned p={[0, 0, 0]} profile={[[0.019, -0.022], [0.013, 0.012], [0.0075, 0.044], [0.0065, 0.06], [0.003, 0.0605], [0, 0.05]]} m={m.terracota} />
      </group>
    </group>
  );
}

/** Mueble bajo de nogal: tres cajones arriba y dos puertas debajo, con decoración encima. */
export function Sideboard({ w = 0.95, d = 0.38, h = 0.8 }: { w?: number; d?: number; h?: number }) {
  const m = getMats();
  const leg = 0.15;
  const t = 0.022;
  const inner = h - leg - t * 2;
  const drawer = 0.15;
  const door = inner - drawer;
  const front = d / 2 - 0.009;
  const knob = (x: number, y: number) => (
    <group position={[x, y, front + 0.009]}>
      <C p={[0, 0, 0.007]} d={0.008} h={0.014} r={[Math.PI / 2, 0, 0]} m={m.metalNegro} shadow={false} />
      <C p={[0, 0, 0.018]} d={0.022} h={0.01} r={[Math.PI / 2, 0, 0]} m={m.metalNegro} />
    </group>
  );
  const dw = (w - t * 2) / 3;
  const pw = (w - t * 2) / 2;
  return (
    <group>
      <FourLegs w={w - 0.12} d={d - 0.08} h={leg} m={m.nogal} inset={0.03} splay={0.07} />
      <B p={[0, h - t / 2, 0]} s={[w, t, d]} m={m.nogal} />
      <B p={[0, leg + t / 2, 0]} s={[w, t, d]} m={m.nogal} />
      {[-1, 1].map((sd) => (
        <B key={sd} p={[sd * (w / 2 - t / 2), leg + t + inner / 2, 0]} s={[t, inner, d]} m={m.nogal} />
      ))}
      <B p={[0, leg + t + inner / 2, -0.014]} s={[w - t * 2, inner, d - 0.032]} m={m.plinth} shadow={false} />
      {[-1, 0, 1].map((i) => (
        <group key={i}>
          <B p={[i * dw, h - t - drawer / 2, front]} s={[dw - 0.006, drawer - 0.007, 0.018]} m={m.nogal} />
          {knob(i * dw, h - t - drawer / 2)}
        </group>
      ))}
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <B p={[(sd * pw) / 2, leg + t + door / 2, front]} s={[pw - 0.006, door - 0.007, 0.018]} m={m.nogal} />
          {knob(sd * 0.045, leg + t + door * 0.72)}
        </group>
      ))}
      {/* Lámina apoyada en la pared, jarrón con ramas y bandeja con tazas */}
      <group position={[0.24, h + 0.166, -d / 2 + 0.05]} rotation={[-0.13, 0, 0]}>
        <Frame w={0.26} h={0.33} m={m.metalNegro} t={0.012} depth={0.018} />
        <mesh position={[0, 0, 0.006]} material={m.art[10]}>
          <planeGeometry args={[0.24, 0.31]} />
        </mesh>
      </group>
      <Turned p={[0.02, h, -0.04]} profile={VASE_TALL} m={m.barroTopo} />
      <Twigs x={0.02} y={h + 0.23} z={-0.04} h={0.24} />
      <group position={[-0.27, h, 0.03]}>
        <Top p={[0, 0.008, 0]} d={0.27} h={0.016} m={m.travertine} />
        <Turned p={[-0.05, 0.016, 0.02]} profile={CUP} m={m.ceramica} />
        <Turned p={[0.045, 0.016, 0.045]} profile={CUP} m={m.terracota} />
        <Turned p={[0.02, 0.016, -0.05]} profile={VASE_ROUND} m={m.barroHueso} />
      </group>
    </group>
  );
}

/** Las dos tarjetas del reloj (horas y minutos). Se redibujan cuando cambia el minuto, con la hora del dispositivo. */
let flip: { mats: THREE.MeshStandardMaterial[]; draw: () => void } | null = null;
function getFlip() {
  if (flip) return flip;
  const S = 256;
  const faces = [0, 1].map(() => {
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return { c, map };
  });
  let shown = '';
  const draw = () => {
    const now = new Date();
    const text = [now.getHours(), now.getMinutes()].map((n) => String(n).padStart(2, '0'));
    if (text.join() === shown) return;
    shown = text.join();
    faces.forEach(({ c, map }, i) => {
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#17171a';
      ctx.fillRect(0, 0, S, S);
      ctx.fillStyle = '#f4f1ea';
      ctx.font = `700 ${S * 0.82}px Helvetica, Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(text[i], S / 2, S * 0.795, S * 0.9);
      // Corte entre la tarjeta de arriba y la de abajo
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, S / 2 - 2, S, 4);
      map.needsUpdate = true;
    });
  };
  draw();
  flip = { mats: faces.map(({ map }) => new THREE.MeshStandardMaterial({ map, roughness: 0.55 })), draw };
  return flip;
}

/**
 * Reloj de tarjetas sin caja, que da la hora real. Medidas del producto elegido y dibujo genérico, sin marca.
 * Va sobre una balda de fondo `shelf`: el origen está en la cara de la pared.
 */
export function FlipClock({ w = 0.36, h = 0.14, shelf = 0.22 }: { w?: number; h?: number; shelf?: number }) {
  const m = getMats();
  const f = getFlip();
  useEffect(() => {
    f.draw();
    const id = setInterval(f.draw, 2000);
    return () => clearInterval(id);
  }, [f]);
  const card = 0.142;
  const ch = h - 0.014;
  const cy = h / 2 + 0.005;
  const xs = [-card / 2 - 0.006, card / 2 + 0.006];
  // Tarjetas que esperan su turno, en abanico por detrás del eje.
  const fan = useMemo<InstanceItem[]>(
    () =>
      [-card / 2 - 0.006, card / 2 + 0.006].flatMap((x) =>
        Array.from({ length: 13 }, (_, i): InstanceItem => {
          const a = Math.PI * (0.06 + (i / 12) * 0.88);
          const r = 0.038;
          return { p: [x, cy + Math.cos(a) * r, 0.014 - Math.sin(a) * r], r: [-a, 0, 0], s: [card - 0.004, 0.05, 0.0009] };
        }),
      ),
    [cy],
  );
  const along: V3 = [0, 0, Math.PI / 2];
  return (
    <group position={[0, 0, shelf / 2 + 0.01]}>
      {/* Base y soportes cromados */}
      <B p={[0, 0.004, 0]} s={[w, 0.008, 0.075]} m={m.steel} bevel={0.002} />
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <B p={[sd * (card + 0.0135), cy, 0]} s={[0.0025, ch, 0.05]} m={m.steel} />
          <C p={[sd * (card + 0.024), cy, 0.006]} d={0.05} h={0.02} r={along} m={m.metalNegro} />
        </group>
      ))}
      <C p={[0, cy, 0.006]} d={0.022} h={card * 2 + 0.03} r={along} m={m.steel} />
      <Instances geometry={UNIT_BOX} material={m.metalNegro} items={fan} tones={0.2} shadow={false} />
      {xs.map((x, i) => (
        <group key={x} position={[x, cy, 0.03]}>
          {[-1, 1].map((sd) => (
            <B key={sd} p={[0, (sd * ch) / 4, -0.001]} s={[card, ch / 2 - 0.0012, 0.0016]} m={m.metalNegro} />
          ))}
          <mesh position={[0, 0, 0.0004]} material={f.mats[i]} receiveShadow>
            <planeGeometry args={[card - 0.002, ch - 0.002]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ── Listones, guirnalda y faroles ───────────────────────────────────────

/** Cuenco pequeño de 13 cm. */
const BOWL_SMALL: [number, number][] = [[0, 0], [0.028, 0], [0.034, 0.008], [0.055, 0.03], [0.066, 0.06], [0.062, 0.061], [0.05, 0.034], [0.03, 0.016], [0, 0.014]];

/** Panel de listones de roble sobre fondo oscuro. Origen en la cara de la pared, centrado. */
export function SlatPanel({ w = 2.4, h = 2.4 }: { w?: number; h?: number }) {
  const m = getMats();
  const step = 0.042;
  const n = Math.floor(w / step);
  const slats: InstanceItem[] = Array.from({ length: n }, (_, i) => ({ p: [-w / 2 + step * (i + 0.5) + (w - n * step) / 2, 0, 0.016], r: [0, 0, 0], s: [0.027, h, 0.02] }));
  return (
    <group>
      <B p={[0, 0, 0.003]} s={[w, h, 0.006]} m={m.plinth} shadow={false} />
      <Instances geometry={UNIT_BOX} material={m.robleMueble} items={slats} tones={0.12} shadow={false} />
    </group>
  );
}

/** Guirnalda de bombillas a lo largo de X, en ondas entre ganchos. Cuelga del techo de la terraza. */
export function StringLights({ w = 6, ceiling = 2.5 }: { w?: number; ceiling?: number }) {
  const m = getMats();
  const spans = Math.max(2, Math.round(w / 1.8));
  const per = 5;
  const top = ceiling - 0.04;
  const sag = 0.2;
  const y = (u: number) => top - sag * 4 * u * (1 - u);
  const points: V3[] = [];
  for (let s = 0; s < spans; s++) for (let k = 0; k < per; k++) points.push([-w / 2 + ((s + k / per) * w) / spans, y(k / per), 0]);
  points.push([w / 2, top, 0]);
  return (
    <group>
      {points.slice(1).map((b, i) => {
        const a = points[i];
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
        return <C key={`c${i}`} p={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0]} d={0.007} h={Math.hypot(dx, dy)} r={[0, 0, Math.atan2(dy, dx) - Math.PI / 2]} m={m.metalNegro} shadow={false} />;
      })}
      {points.map((p, i) => (
        <group key={i} position={p}>
          <C p={[0, -0.025, 0]} d={0.026} h={0.045} m={m.metalNegro} shadow={false} />
          <S p={[0, -0.075, 0]} d={0.058} scale={[1, 1.2, 1]} m={m.bulb} shadow={false} />
          <sprite position={[0, -0.075, 0]} scale={[0.42, 0.42, 1]} material={m.glowWarm} />
        </group>
      ))}
    </group>
  );
}

/** Farol de suelo de acero negro con una vela dentro. */
export function Lantern({ w = 0.22, h = 0.42 }: { w?: number; h?: number }) {
  const m = getMats();
  const t = 0.012;
  const e = w / 2 - t / 2;
  return (
    <group>
      <B p={[0, 0.01, 0]} s={[w, 0.02, w]} m={m.metalNegro} />
      <B p={[0, h - 0.01, 0]} s={[w, 0.02, w]} m={m.metalNegro} />
      {[[-e, -e], [e, -e], [-e, e], [e, e]].map(([x, z], i) => (
        <B key={i} p={[x, h / 2, z]} s={[t, h, t]} m={m.metalNegro} />
      ))}
      <mesh position={[0, h, 0]} rotation={[0, Math.PI / 4, 0]} material={m.metalNegro}>
        <torusGeometry args={[w * 0.32, 0.005, 6, 28, Math.PI]} />
      </mesh>
      <C p={[0, 0.02 + h * 0.2, 0]} d={w * 0.42} h={h * 0.4} m={m.linoBlanco} />
      <S p={[0, 0.045 + h * 0.4, 0]} d={0.022} scale={[1, 1.9, 1]} m={m.bulb} shadow={false} />
      <sprite position={[0, 0.05 + h * 0.4, 0]} scale={[w * 2.6, w * 2.6, 1]} material={m.glowWarm} />
    </group>
  );
}
