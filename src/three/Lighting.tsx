import * as THREE from 'three';
import { useEffect, useLayoutEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { TIERS } from '../lib/quality';
import { useStore } from '../state/store';
import { useHome } from '../state/home';
import { getMats, setLampMaterials } from './materials';
import type { Placement } from '../data/types';
import { boundsOf } from '../lib/geometry';
import { useSun } from './useSun';
import { NIGHTSTAND_TOP, WALL_SPOT_TILT } from './models/decor';


/** Orden de prioridad de las luces interiores (si el dispositivo limita su número). */
const NIGHT_PRIORITY = ['salon', 'comedor', 'cocina', 'dormitorio1', 'dormitorio2', 'dormitorio3', 'distribuidor', 'recibidor', 'bano1', 'bano2', 'terraza', 'lavadero'];

const SUN_DAY = new THREE.Color('#fff3e0');
const SUN_DUSK = new THREE.Color('#ff8a3d');
const SKY_DAY = new THREE.Color('#f3efe8');
const SKY_DUSK = new THREE.Color('#a9a3c4');
const GROUND_DAY = new THREE.Color('#cdbba3');
const GROUND_DUSK = new THREE.Color('#b98a68');
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function Lighting() {
  const tier = useStore((s) => s.tier);
  const night = useStore((s) => s.night);
  const settings = TIERS[tier];
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);
  const st = useSun();

  // Sol: dorado y rasante al atardecer; se apaga bajo el horizonte.
  const sunLook = useMemo(() => {
    const color = SUN_DAY.clone().lerp(SUN_DUSK, Math.pow(st.dusk, 1.3));
    const intensity = THREE.MathUtils.lerp(3.0, 2.6, st.dusk) * smooth(-0.5, 3, st.elevation);
    return { color, intensity };
  }, [st]);

  const home = useHome();
  // La sombra del sol abarca toda la planta, terraza incluida.
  const { center, reach } = useMemo(() => {
    const b = boundsOf([...home.footprint, ...home.extraSlabs]);
    return { center: new THREE.Vector3((b.x0 + b.x1) / 2, 0, -(b.y0 + b.y1) / 2), reach: Math.hypot(b.x1 - b.x0, b.y1 - b.y0) / 2 + 0.6 };
  }, [home]);
  const nightRooms = useMemo(
    () =>
      NIGHT_PRIORITY.map((id) => home.roomInfo.find((r) => r.id === id))
        .filter((r): r is NonNullable<typeof r> => !!r)
        .slice(0, settings.nightLights),
    [home, settings.nightLights],
  );

  useEffect(() => {
    const l = sun.current;
    if (!l) return;
    l.target.position.copy(center);
    l.target.updateMatrixWorld();
    const [x, y, z] = st.dir;
    l.position.set(center.x + x * 30, center.y + y * 30, center.z + z * 30);
    l.shadow.camera.updateProjectionMatrix();
  }, [st, center]);

  useEffect(() => {
    gl.toneMappingExposure = night ? 1.15 : 1.0;
  }, [night, gl]);

  const lightRefs = useRef<(THREE.PointLight | null)[]>([]);
  const lampRefs = useRef<(THREE.Light | null)[]>([]);
  // Transiciones suaves: noche (0..1) y encendido de lámparas (0..1).
  const nightBlend = useRef(night ? 1 : 0);
  const lampBlend = useRef(st.lamps);
  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * 3);
    nightBlend.current += ((night ? 1 : 0) - nightBlend.current) * k;
    lampBlend.current += (st.lamps - lampBlend.current) * k;
    const b = nightBlend.current;
    const lamps = lampBlend.current;
    if (sun.current) {
      sun.current.intensity = sunLook.intensity * (1 - b);
      sun.current.color.copy(sunLook.color);
    }
    if (hemi.current) {
      hemi.current.color.copy(SKY_DAY).lerp(SKY_DUSK, st.dusk);
      hemi.current.groundColor.copy(GROUND_DAY).lerp(GROUND_DUSK, st.dusk);
      const day = THREE.MathUtils.lerp(1.35, 1.0, st.dusk) * (st.elevation > -2 ? 1 : 0.5);
      hemi.current.intensity = THREE.MathUtils.lerp(day, 0.14, b);
    }
    scene.environmentIntensity = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.85, 0.62, st.dusk), 0.12, b);
    setLampMaterials(getMats(), lamps);
    lightRefs.current.forEach((l, i) => {
      const id = nightRooms[i]?.id ?? '';
      if (l) l.intensity = lamps * (id === 'terraza' ? 1.5 : id.startsWith('bano') ? 2.2 : 3.2);
    });
    lampRefs.current.forEach((l) => {
      if (l) l.intensity = lamps * ((l.userData.power as number | undefined) ?? 1.4);
    });
  });

  const s = settings.shadowMapSize;
  return (
    <>
      <hemisphereLight ref={hemi} args={['#f3efe8', '#cdbba3', 1]} />
      <directionalLight
        ref={sun}
        color={sunLook.color}
        intensity={sunLook.intensity}
        castShadow={settings.shadows}
        shadow-mapSize={[s, s]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-camera-left={-reach}
        shadow-camera-right={reach}
        shadow-camera-top={reach}
        shadow-camera-bottom={-reach}
        shadow-camera-near={5}
        shadow-camera-far={60}
      />
      {/* Luz de luna tenue */}
      <directionalLight position={[-20, 25, -10]} intensity={night ? 0.12 : 0} color="#9fb3d9" />
      {nightRooms.map((room, i) => (
        <pointLight
          key={room.id}
          ref={(l) => (lightRefs.current[i] = l)}
          position={[room.nightLight[0], room.nightLight[2], -room.nightLight[1]]}
          color={room.id.startsWith('bano') ? '#ffe1bd' : '#ffc98f'}
          intensity={0}
          distance={room.id === 'salon' || room.id === 'terraza' ? 7 : 5}
          decay={2}
        />
      ))}
      <LampLights refs={lampRefs} />
      <CandleLights />
      {/*
        Mapa de entorno generado en local (sin descargas). Se regenera al cambiar de ambiente
        (día, atardecer, noche) para que los reflejos tengan el tono del cielo.
      */}
      <Environment key={st.mood} resolution={settings.envResolution} frames={1}>
        <color attach="background" args={[st.mood === 'atardecer' ? '#b8a497' : st.mood === 'noche' ? '#2a2c35' : '#b9b2a6']} />
        <Lightformer form="rect" intensity={st.mood === 'atardecer' ? 2.6 : 2.2} color={st.mood === 'atardecer' ? '#ffc58f' : '#fff6ea'} position={[0, 4, 8]} scale={[12, 4, 1]} />
        <Lightformer form="rect" intensity={1.2} color={st.mood === 'atardecer' ? '#c9c2e0' : '#dbe8f5'} position={[-8, 4, -2]} rotation-y={Math.PI / 2} scale={[10, 4, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#f3e2c8" position={[8, 3, -4]} rotation-y={-Math.PI / 2} scale={[10, 3, 1]} />
        <Lightformer form="circle" intensity={st.mood === 'atardecer' ? 0.9 : 1.5} color="#ffffff" position={[0, 10, 0]} rotation-x={Math.PI / 2} scale={6} />
      </Environment>
    </>
  );
}

/** Distancia de la lente del foco de lectura a la pared (ver WallSpot). */
const SPOT_LENS = 0.122 + 0.106 * Math.sin(WALL_SPOT_TILT);

/** Punto de luz de una lámpara, en coordenadas de la escena. */
function lampPosition(p: Placement): [number, number, number] {
  if (p.type === 'pendant') return [p.x, p.variant === 'paper' ? 1.62 : p.variant === 'tubo' ? 1.6 : 1.4, -p.y];
  // Algo por encima de la lámpara, para no quemar el mueble en el que se apoya.
  if (p.type === 'trackLight') return [p.x, 1.75, -p.y];
  if (p.type === 'stringLights') return [p.x, 2.0, -p.y];
  if (p.type === 'ringLamp') return [p.x + 0.05, (p.z ?? 0) + 0.22, -p.y];
  if (p.type === 'tableLamp') return [p.x, (p.z ?? 0) + 0.3, -p.y];
  const a = ((p.rot ?? 0) * Math.PI) / 180;
  // Espejo con aro LED: delante del cristal, a su altura.
  if (p.type === 'roundMirror') return [p.x + Math.sin(a) * 0.3, p.z ?? 1.5, -(p.y - Math.cos(a) * 0.3)];
  // Apliques: separado de la pared. Lámpara de arco: la campana queda a 1 m de la base, en la dirección del brazo.
  // Foco de lectura: en la lente.
  if (p.type === 'sconce' && p.variant === 'foco') return [p.x + Math.sin(a) * SPOT_LENS, (p.z ?? 1.25) - 0.104, -(p.y - Math.cos(a) * SPOT_LENS)];
  if (p.type === 'sconce') return [p.x + Math.sin(a) * 0.4, (p.z ?? 1.9) - 0.1, -(p.y - Math.cos(a) * 0.4)];
  if (p.variant === 'arc') return [p.x + Math.sin(a), 1.72, -(p.y - Math.cos(a))];
  return [p.x, 1.45, -p.y];
}

interface LampLight {
  id: string;
  position: [number, number, number];
  color: string;
  /** Intensidad con la lámpara encendida del todo. */
  power: number;
  distance: number;
  /** Solo los focos: punto al que apuntan (luz de cono). */
  target?: [number, number, number];
}

const LAMP_LOOK: Partial<Record<string, Pick<LampLight, 'color' | 'power' | 'distance'>>> = {
  ringLamp: { color: '#ff8f3f', power: 0.75, distance: 2.8 },
  tableLamp: { color: '#ffc583', power: 1.0, distance: 2.6 },
  sconce: { color: '#ffc07c', power: 1.3, distance: 3.6 },
  trackLight: { color: '#ffd9a8', power: 1.5, distance: 3.2 },
  stringLights: { color: '#ffb566', power: 3.2, distance: 6.5 },
  roundMirror: { color: '#ffdcb6', power: 0.9, distance: 2.2 },
};

/** Foco de lectura: luz cálida (2700 K) en cono hacia la mesilla. */
function readingSpot(p: Placement): LampLight {
  const a = ((p.rot ?? 0) * Math.PI) / 180;
  const pos = lampPosition(p);
  const reach = pos[1] - NIGHTSTAND_TOP;
  const fwd = SPOT_LENS + reach * Math.tan(WALL_SPOT_TILT);
  return { id: p.id, position: pos, color: '#ffb877', power: 2.2, distance: 3, target: [p.x + Math.sin(a) * fwd, NIGHTSTAND_TOP, -(p.y - Math.cos(a) * fwd)] };
}

function lampLight(p: Placement): LampLight {
  const look = LAMP_LOOK[p.type] ?? { color: '#ffc583', power: 1.4, distance: 3.5 };
  return { id: p.id, position: lampPosition(p), ...look };
}

/**
 * Lámparas que iluminan de verdad. En calidad alta, todas; en media, las de sobremesa, los focos del pasillo (una luz común) y una sola luz
 * para la pareja de apliques, separada de la pared para no marcar el dintel (los haces de la pared y el suelo no cuestan: ver WallLight).
 */
export function lampLights(furniture: Placement[], high: boolean): LampLight[] {
  const small = furniture.filter((p) => p.type === 'stringLights' || p.type === 'tableLamp' || p.type === 'ringLamp' || p.type === 'trackLight' || (p.type === 'roundMirror' && p.variant === 'led')).map(lampLight);
  const sconces = furniture.filter((p) => p.type === 'sconce' && p.variant === 'doble').map(lampLight);
  const spots = furniture.filter((p) => p.type === 'sconce' && p.variant === 'foco').map(readingSpot);
  if (high) return [...furniture.filter((p) => p.type === 'floorLamp' || p.type === 'pendant').map(lampLight), ...small, ...sconces, ...spots];
  const mid = (list: LampLight[], i: number) => list.reduce((s, l) => s + l.position[i], 0) / list.length;
  // En calidad media, una sola luz para la pareja de apliques de la terraza, separada de la pared y sin cono.
  const pair = sconces.length ? [{ ...sconces[0], id: 'apliques', position: [mid(sconces, 0), mid(sconces, 1) - 0.2, mid(sconces, 2) + 0.4] as [number, number, number], power: 2, distance: 5 }] : [];
  // Los focos de lectura nunca se juntan: una luz en medio de la cama no tendría sentido. Cada uno alumbra su mesilla.
  return [...small, ...pair, ...spots];
}

/** Luz de las velas: pequeña, siempre encendida y con un parpadeo suave. */
function CandleLights() {
  const tier = useStore((s) => s.tier);
  const night = useStore((s) => s.night);
  const showFurniture = useStore((s) => s.showFurniture);
  const home = useHome();
  const refs = useRef<(THREE.PointLight | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const n = Math.sin(t * 7.3) * 0.04 + Math.sin(t * 12.9) * 0.03 + Math.sin(t * 2.1) * 0.05;
    refs.current.forEach((l) => {
      if (l) l.intensity = (night ? 0.45 : 0.25) * (1 + n);
    });
  });
  if (tier === 'low' || !showFurniture) return null;
  return (
    <>
      {home.furniture
        .filter((p) => p.type === 'candle')
        .map((p, i) => (
          <pointLight key={p.id} ref={(l) => (refs.current[i] = l)} position={[p.x, (p.z ?? 0) + (p.h ?? 0.09) + 0.06, -p.y]} intensity={0.1} color="#ff9f4a" distance={2} decay={2} />
        ))}
    </>
  );
}

function LampLights({ refs }: { refs: MutableRefObject<(THREE.Light | null)[]> }) {
  const tier = useStore((s) => s.tier);
  const showFurniture = useStore((s) => s.showFurniture);
  const home = useHome();
  // Los espejos con luz son de obra (fixtures).
  const lights = useMemo(() => lampLights([...home.furniture, ...home.fixtures], tier === 'high'), [home, tier]);
  if (tier === 'low' || !showFurniture) return null;
  return (
    <>
      {lights.map((l, i) =>
        l.target ? (
          <SpotLamp key={l.id} l={l} setRef={(o) => (refs.current[i] = o)} />
        ) : (
          <pointLight key={l.id} ref={(o) => (refs.current[i] = o)} position={l.position} userData={{ power: l.power }} intensity={0} color={l.color} distance={l.distance} decay={2} />
        ),
      )}
    </>
  );
}

/** Luz de cono de un foco. El destino no está en la escena: se coloca una vez. */
function SpotLamp({ l, setRef }: { l: LampLight; setRef: (o: THREE.Light | null) => void }) {
  const ref = useRef<THREE.SpotLight | null>(null);
  useLayoutEffect(() => {
    const s = ref.current;
    if (!s || !l.target) return;
    s.target.position.set(...l.target);
    s.target.updateMatrixWorld();
  }, [l]);
  return (
    <spotLight
      ref={(o) => {
        ref.current = o;
        setRef(o);
      }}
      position={l.position}
      angle={0.62}
      penumbra={0.8}
      userData={{ power: l.power }}
      intensity={0}
      color={l.color}
      distance={l.distance}
      decay={2}
    />
  );
}
