import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { B, RB } from '../parts';
import { getMats } from '../materials';

/**
 * Cama abatible vertical (se abate por el lado corto) para colchón de 1,35 × 1,90. La trasera del mueble
 * queda siempre en z = −d/2: cerrada, d = 0,42 m; abierta (`variant` 'open'), d = 2,06 m.
 */
export function WallBed({ w = 1.5, d = 0.42, variant }: { w?: number; d?: number; variant?: string | number }) {
  const m = getMats();
  const open = variant === 'open';
  const depth = 0.42;
  const H = 2.07;
  const t = 0.022;
  const hinge = { y: 0.33, z: depth - 0.035 };
  const W = w - t * 2 - 0.012;
  const a0 = -0.25;
  const a1 = 1.675;
  const mid = (a0 + a1) / 2;
  const L = a1 - a0;
  // 0 = cerrada, 1 = abierta. Se mueve sola hacia el estado pedido.
  const k = useRef<number>(open ? 1 : 0);
  const bed = useRef<THREE.Group>(null);
  const leg = useRef<THREE.Group>(null);
  const tilt = () => (1 - k.current * k.current * (3 - 2 * k.current)) * (Math.PI / 2);
  useFrame((_, dt) => {
    const target = open ? 1 : 0;
    if (k.current === target) return;
    const step = Math.min(dt, 0.05) / 1.1;
    k.current = target > k.current ? Math.min(1, k.current + step) : Math.max(0, k.current - step);
    if (bed.current) bed.current.rotation.x = -tilt();
    if (leg.current) leg.current.rotation.x = tilt();
  });
  return (
    <group position={[0, 0, -d / 2]}>
      {/* Mueble */}
      {[-1, 1].map((sd) => (
        <B key={sd} p={[sd * (w / 2 - t / 2), H / 2, depth / 2]} s={[t, H, depth]} m={m.robleMueble} />
      ))}
      <B p={[0, H - t / 2, depth / 2]} s={[w - t * 2, t, depth]} m={m.robleMueble} />
      <B p={[0, 0.035, depth / 2 - 0.02]} s={[w - t * 2, 0.07, depth - 0.05]} m={m.plinth} />
      <B p={[0, H / 2 + 0.03, 0.008]} s={[w - t * 2, H - 0.08, 0.012]} m={m.lacado} shadow={false} />
      {/* Cabecero tapizado, al fondo del mueble */}
      <RB p={[0, 0.72, 0.03]} s={[W - 0.02, 0.46, 0.035]} m={m.linoNatural} radius={0.014} />
      {/* Somier: abierto, +Z va hacia la habitación y +Y hacia arriba */}
      <group ref={bed} position={[0, hinge.y, hinge.z]} rotation={[-tilt(), 0, 0]}>
        {/* Frente en dos paños, que es la base de la cama */}
        {[-1, 1].map((sd) => (
          <B key={sd} p={[(sd * W) / 4, -0.022, mid]} s={[W / 2 - 0.004, 0.022, L]} m={m.robleMueble} />
        ))}
        {[-1, 1].map((sd) => (
          <B key={sd} p={[sd * (W / 2 - 0.012), 0.03, mid]} s={[0.022, 0.08, L - 0.02]} m={m.robleMueble} />
        ))}
        <B p={[0, 0.03, a1 - 0.012]} s={[W - 0.05, 0.08, 0.022]} m={m.robleMueble} />
        <RB p={[0, 0.085, mid - 0.01]} s={[1.35, 0.17, 1.88]} m={m.linoBlanco} radius={0.045} />
        {/* Ropa de cama baja, para que quepa al cerrar. Cabecera en −Z, contra la pared */}
        <RB p={[0, 0.17, mid + 0.2]} s={[1.37, 0.06, 1.46]} m={m.linoBlanco} radius={0.028} wrinkle={0.01} seed={91} />
        <RB p={[0, 0.19, mid + 0.6]} s={[1.38, 0.045, 0.5]} m={m.salvia} radius={0.02} wrinkle={0.008} seed={92} />
        {[-0.33, 0.33].map((x) => (
          <RB key={x} p={[x, 0.205, a0 + 0.23]} s={[0.6, 0.11, 0.38]} m={m.linoBlanco} radius={0.045} pinch seed={x > 0 ? 93 : 94} />
        ))}
        {/* Pata en U, que plegada sobre el frente hace de tirador */}
        <group ref={leg} position={[0, -0.042, a1 - 0.12]} rotation={[tilt(), 0, 0]}>
          {[-1, 1].map((sd) => (
            <B key={sd} p={[sd * 0.45, -0.14, 0]} s={[0.024, 0.28, 0.016]} m={m.metalNegro} />
          ))}
          <B p={[0, -0.278, 0]} s={[0.924, 0.02, 0.016]} m={m.metalNegro} />
        </group>
      </group>
    </group>
  );
}
