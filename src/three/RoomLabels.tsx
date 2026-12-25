import { useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { rectArea, rectCenter } from '../lib/geometry';
import { useStore } from '../state/store';
import { useHome } from '../state/home';

/** Etiquetas flotantes con el nombre de cada estancia (solo en la vista casa de muñecas). */
export function RoomLabels() {
  const mode = useStore((s) => s.mode);
  const show = useStore((s) => s.showLabels);
  const selected = useStore((s) => s.selectedRoom);
  const isolate = useStore((s) => s.isolate);
  const selectRoom = useStore((s) => s.selectRoom);
  const home = useHome();
  // Desde dentro de una estancia, las etiquetas taparían la vista.
  const [inside, setInside] = useState(false);
  useFrame(({ camera }) => {
    const now = camera.position.y < 2.3;
    if (now !== inside) setInside(now);
  });
  if (mode !== 'dollhouse' || !show || inside) return null;
  return (
    <group>
      {home.roomInfo
        .filter((r) => !(isolate && selected && selected !== r.id))
        .map((room) => {
          const geom = home.rooms[room.id];
          if (!geom) return null;
          const biggest = [...geom.rects].sort((a, b) => rectArea(b) - rectArea(a))[0];
          const c = room.labelAt ? { x: room.labelAt[0], y: room.labelAt[1] } : rectCenter(biggest);
          return (
            <Html key={room.id} position={[c.x, 1.2, -c.y]} center zIndexRange={[20, 0]} className="room-label-wrap">
              <button type="button" className={`room-label${selected === room.id ? ' is-active' : ''}`} onClick={() => selectRoom(room.id)} aria-label={`Ir a ${room.name}`}>
                {room.shortName}
              </button>
            </Html>
          );
        })}
    </group>
  );
}
