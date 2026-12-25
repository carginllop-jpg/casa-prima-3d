/**
 * Raíz de la experiencia 3D. Se carga de forma diferida (React.lazy) para que la interfaz
 * y la pantalla de carga aparezcan antes de descargar el motor 3D.
 */
import * as THREE from 'three';
import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor, useProgress } from '@react-three/drei';
import { generateTextures } from '../lib/textures';
import { TIERS, higherTier, lowerTier } from '../lib/quality';
import { useStore } from '../state/store';
import { getMats } from './materials';
import { Ceilings, Floors, Structure, Walls } from './Architecture';
import { Furniture } from './Furniture';
import { Lighting } from './Lighting';
import { Surroundings } from './Surroundings';
import { CameraRig } from './CameraRig';
import { RoomLabels } from './RoomLabels';
import { Effects } from './Effects';

/** Marca la carga como terminada cuando ya se han dibujado unos fotogramas. */
function ReadySignal() {
  const frames = useRef(0);
  const { active } = useProgress();
  useFrame(() => {
    frames.current++;
    const s = useStore.getState();
    if (!s.loading.done && frames.current > 3 && !active) s.setLoading(1, 'Listo', true);
  });
  return null;
}

function ContextWatcher() {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (e: Event) => {
      e.preventDefault();
      useStore.getState().setContextLost(true);
    };
    const restored = () => useStore.getState().setContextLost(false);
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restored);
    return () => {
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
    };
  }, [gl]);
  return null;
}

function Scene() {
  return (
    <>
      <Surroundings />
      <Lighting />
      <Structure />
      <Floors />
      <Walls />
      <Ceilings />
      <Furniture />
      <RoomLabels />
      <Effects />
      <CameraRig />
      <ReadySignal />
      <ContextWatcher />
    </>
  );
}

export default function Experience() {
  const tier = useStore((s) => s.tier);
  const setLoading = useStore((s) => s.setLoading);
  const setTier = useStore((s) => s.setTier);
  const [ready, setReady] = useState(false);
  const [initialTier] = useState(tier);
  const settings = TIERS[tier];

  useEffect(() => {
    let alive = true;
    setLoading(0.25, 'Generando texturas de los acabados…');
    generateTextures(TIERS[initialTier].textureSize, (p) => {
      if (alive) setLoading(0.25 + p * 0.6, 'Generando texturas de los acabados…');
    }).then(() => {
      if (!alive) return;
      getMats();
      setLoading(0.9, 'Montando la vivienda…');
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [initialTier, setLoading]);

  if (!ready) return null;

  return (
    <Canvas
      className="scene-canvas"
      shadows
      dpr={settings.dpr}
      camera={{ fov: 38, near: 0.04, far: 2000, position: [-6, 14, 9] }}
      gl={{ antialias: initialTier !== 'low', powerPreference: 'high-performance', preserveDrawingBuffer: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.toneMappingExposure = 1;
        gl.shadowMap.type = THREE.PCFSoftShadowMap;
      }}
      aria-label="Modelo 3D interactivo de la vivienda"
    >
      <PerformanceMonitor
        onDecline={() => {
          if (useStore.getState().quality === 'auto') setTier(lowerTier(useStore.getState().tier));
        }}
        onIncline={() => {
          if (useStore.getState().quality === 'auto' && initialTier !== 'low') {
            const next = higherTier(useStore.getState().tier);
            if (next !== 'high' || initialTier === 'high') setTier(next);
          }
        }}
        flipflops={3}
      />
      <Scene />
    </Canvas>
  );
}
