/**
 * Piezas básicas reutilizables para los modelos provisionales (geometrías compartidas).
 */
import * as THREE from 'three';
import type { ReactNode } from 'react';
import { bevelBox, lathe, roundTop, softBox, type SoftOptions } from '../lib/shapes';
import { useStore } from '../state/store';
import { TIERS } from '../lib/quality';

export type V3 = [number, number, number];

export const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const cylCache = new Map<string, THREE.CylinderGeometry>();
const sphereCache = new Map<number, THREE.SphereGeometry>();

/** Cilindro unitario (diámetro 1, altura 1) con conicidad `taper` (radio superior / inferior). */
export function cyl(taper = 1, segments = 16, open = false): THREE.CylinderGeometry {
  const key = `${taper}-${segments}-${open}`;
  let g = cylCache.get(key);
  if (!g) {
    g = new THREE.CylinderGeometry(0.5 * taper, 0.5, 1, segments, 1, open);
    cylCache.set(key, g);
  }
  return g;
}

export function sphere(segments = 16): THREE.SphereGeometry {
  let g = sphereCache.get(segments);
  if (!g) {
    g = new THREE.SphereGeometry(0.5, segments, Math.max(6, Math.round(segments * 0.66)));
    sphereCache.set(segments, g);
  }
  return g;
}

export function useSegments(): number {
  return TIERS[useStore((s) => s.tier)].segments;
}

interface BoxProps {
  p: V3;
  s: V3;
  m: THREE.Material;
  r?: V3;
  shadow?: boolean;
  /** Radio del canto (m). */
  bevel?: number;
}

/** Prisma con los cantos matados (en calidad baja, una caja compartida y escalada). */
export function B({ p, s, m, r, shadow = true, bevel = 0.003 }: BoxProps) {
  const low = useStore((st) => st.tier) === 'low';
  if (low || Math.min(...s) < 0.006) return <mesh geometry={UNIT_BOX} position={p} scale={s} rotation={r} material={m} castShadow={shadow} receiveShadow />;
  return <mesh geometry={bevelBox(s[0], s[1], s[2], bevel)} position={p} rotation={r} material={m} castShadow={shadow} receiveShadow />;
}

interface CylProps {
  p: V3;
  d: number;
  h: number;
  m: THREE.Material;
  taper?: number;
  r?: V3;
  shadow?: boolean;
  open?: boolean;
  dz?: number;
}

/** Cilindro (o tronco de cono) de diámetro `d` y altura `h`, centrado en p. `dz` = diámetro en Z si difiere (elipse). */
export function C({ p, d, h, m, taper = 1, r, shadow = true, open = false, dz }: CylProps) {
  const seg = useSegments();
  return <mesh geometry={cyl(taper, seg, open)} position={p} scale={[d, h, dz ?? d]} rotation={r} material={m} castShadow={shadow} receiveShadow />;
}

export function S({ p, d, m, scale, shadow = true }: { p: V3; d: number; m: THREE.Material; scale?: V3; shadow?: boolean }) {
  const seg = useSegments();
  const sc: V3 = scale ? [d * scale[0], d * scale[1], d * scale[2]] : [d, d, d];
  return <mesh geometry={sphere(seg)} position={p} scale={sc} material={m} castShadow={shadow} receiveShadow />;
}

interface SoftProps extends Omit<SoftOptions, 'r' | 'detail'> {
  p: V3;
  s: V3;
  m: THREE.Material;
  radius?: number;
  r?: V3;
}

/** Volumen de cantos redondos. Con `puff`, `pinch` y `wrinkle` sirve para cojines, colchones y mantas. */
export function RB({ p, s, m, radius = 0.04, r, puff, pinch, wrinkle, seed }: SoftProps) {
  const tier = useStore((st) => st.tier);
  const detail = (tier === 'low' ? 6 : tier === 'medium' ? 12 : 18) * (wrinkle ? 2 : 1);
  return <mesh geometry={softBox(s[0], s[1], s[2], { r: radius, puff, pinch, wrinkle, seed, detail })} position={p} rotation={r} material={m} castShadow receiveShadow />;
}

/** Tablero redondo u ovalado (`dz` = fondo) de canto suave. */
export function Top({ p, d, h, m, dz }: { p: V3; d: number; h: number; m: THREE.Material; dz?: number }) {
  const seg = useSegments();
  return <mesh geometry={roundTop(d, h, seg * 3)} position={p} scale={[1, 1, (dz ?? d) / d]} material={m} castShadow receiveShadow />;
}

/** Pieza torneada: perfil [radio, altura] de abajo arriba, con la base en `p`. */
export function Turned({ p, profile, m, r, shadow = true }: { p: V3; profile: readonly (readonly [number, number])[]; m: THREE.Material; r?: V3; shadow?: boolean }) {
  const seg = useSegments();
  return <mesh geometry={lathe(profile, seg * 2)} position={p} rotation={r} material={m} castShadow={shadow} receiveShadow />;
}

export interface InstanceItem {
  p: V3;
  /** Giros [inclinación, acimut, alabeo]: la pieza se inclina hacia su +Z y luego gira sobre la vertical. */
  r: V3;
  s: V3;
}

/** Muchas piezas iguales (hojas, briznas, hilos) en una sola llamada de dibujo, con ligeras diferencias de tono. */
export function Instances({ geometry, material, items, tones = 0.22, shadow = true }: { geometry: THREE.BufferGeometry; material: THREE.Material; items: InstanceItem[]; tones?: number; shadow?: boolean }) {
  return (
    <instancedMesh
      key={items.length}
      args={[geometry, material, items.length]}
      castShadow={shadow}
      receiveShadow
      ref={(mesh: THREE.InstancedMesh | null) => {
        if (!mesh) return;
        const o = new THREE.Object3D();
        o.rotation.order = 'YXZ';
        const c = new THREE.Color();
        items.forEach((it, i) => {
          o.position.set(...it.p);
          o.rotation.set(...it.r);
          o.scale.set(...it.s);
          o.updateMatrix();
          mesh.setMatrixAt(i, o.matrix);
          const t = 1 - tones / 2 + tones * ((i * 0.618034) % 1);
          mesh.setColorAt(i, c.setRGB(t, t, t * (1 - tones * 0.3)));
        });
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }}
    />
  );
}

/**
 * Pata cónica mid-century, con la base en el suelo (y=0), algo abierta hacia fuera.
 * (x, z) es la posición del arranque superior.
 */
export function Leg({ x, z, h, m, top = 0.04, bottom = 0.022, splay = 0.08, dirX = 0, dirZ = 0 }: { x: number; z: number; h: number; m: THREE.Material; top?: number; bottom?: number; splay?: number; dirX?: number; dirZ?: number }) {
  const seg = useSegments();
  const len = Math.hypot(dirX, dirZ) || 1;
  const ax = (dirX / len) * splay;
  const az = (dirZ / len) * splay;
  // Inclinación: el pie se separa del centro.
  return (
    <mesh
      geometry={cyl(top / bottom, seg)}
      position={[x + (ax * h) / 2, h / 2, z + (az * h) / 2]}
      rotation={[-az, 0, ax]}
      scale={[bottom, h, bottom]}
      material={m}
      castShadow
      receiveShadow
    />
  );
}

/** Cuatro patas cónicas en las esquinas de un rectángulo w × d (inset desde el borde). */
export function FourLegs({ w, d, h, m, inset = 0.06, splay = 0.08, top, bottom }: { w: number; d: number; h: number; m: THREE.Material; inset?: number; splay?: number; top?: number; bottom?: number }) {
  const xs = w / 2 - inset;
  const zs = d / 2 - inset;
  return (
    <>
      {[
        [-xs, -zs],
        [xs, -zs],
        [-xs, zs],
        [xs, zs],
      ].map(([x, z], i) => (
        <Leg key={i} x={x} z={z} h={h} m={m} splay={splay} dirX={Math.sign(x)} dirZ={Math.sign(z)} top={top} bottom={bottom} />
      ))}
    </>
  );
}

/** Grupo a nivel del suelo con la orientación del plano (mundo = x, h, −y). */
export function Placed({ x, y, z = 0, rot = 0, children, visible = true }: { x: number; y: number; z?: number; rot?: number; children: ReactNode; visible?: boolean }) {
  return (
    <group position={[x, z, -y]} rotation={[0, (rot * Math.PI) / 180, 0]} visible={visible}>
      {children}
    </group>
  );
}
