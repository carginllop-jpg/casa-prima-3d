/**
 * Despacho (modelos provisionales): escritorio con flexo y portátil, y silla de trabajo.
 * Convención: frente hacia +Z local, origen a ras de suelo.
 */
import { B, C, FourLegs, RB, S } from '../parts';
import { getMats } from '../materials';
import { useStore } from '../../state/store';
import { Pot } from './living';

export function Desk({ w = 1.6, d = 0.7 }: { w?: number; d?: number }) {
  const m = getMats();
  const top = 0.74;
  const showFurniture = useStore((s) => s.showFurniture);
  return (
    <group>
      <FourLegs w={w - 0.08} d={d - 0.08} h={top - 0.03} m={m.nogal} inset={0.05} splay={0.06} top={0.04} bottom={0.025} />
      <B p={[0, top - 0.015, 0]} s={[w, 0.03, d]} m={m.robleMueble} />
      {/* Cajonera colgada bajo el tablero */}
      <B p={[w / 2 - 0.25, top - 0.1, 0.02]} s={[0.4, 0.12, d - 0.1]} m={m.robleMueble} />
      <B p={[w / 2 - 0.25, top - 0.1, d / 2 - 0.029]} s={[0.36, 0.004, 0.002]} m={m.plinth} shadow={false} />
      {showFurniture && (
        <group position={[0, top, 0]}>
          {/* Portátil abierto */}
          <B p={[0.05, 0.008, 0.08]} s={[0.34, 0.016, 0.24]} m={m.metalNegro} />
          <B p={[0.05, 0.12, -0.05]} s={[0.34, 0.22, 0.01]} r={[-0.25, 0, 0]} m={m.metalNegro} />
          <B p={[0.05, 0.12, -0.044]} s={[0.31, 0.19, 0.002]} r={[-0.25, 0, 0]} m={m.screen} shadow={false} />
          {/* Flexo negro */}
          <C p={[-w / 2 + 0.2, 0.01, -d / 2 + 0.15]} d={0.15} h={0.02} m={m.metalNegro} />
          <C p={[-w / 2 + 0.22, 0.2, -d / 2 + 0.14]} d={0.012} h={0.38} r={[0, 0, -0.18]} m={m.metalNegro} />
          <C p={[-w / 2 + 0.36, 0.42, -d / 2 + 0.14]} d={0.012} h={0.3} r={[0, 0, 1.0]} m={m.metalNegro} />
          <group position={[-w / 2 + 0.48, 0.4, -d / 2 + 0.14]} rotation={[0, 0, 0.5]}>
            <C p={[0, 0, 0]} d={0.13} h={0.12} taper={0.35} open m={m.metalNegro} />
            <S p={[0, -0.03, 0]} d={0.04} m={m.bulb} shadow={false} />
          </group>
          {/* Libreta, taza y planta pequeña */}
          <B p={[0.42, 0.006, 0.12]} s={[0.15, 0.012, 0.21]} r={[0, 0.2, 0]} m={m.terracotaTextil} />
          <C p={[0.55, 0.045, -0.05]} d={0.08} h={0.09} m={m.ceramica} />
          <group position={[w / 2 - 0.12, 0, -d / 2 + 0.12]}>
            <Pot d={0.12} h={0.1} m={m.barroArena} shape="curva" />
          </group>
          <S p={[w / 2 - 0.12, 0.15, -d / 2 + 0.12]} d={0.16} scale={[1, 0.8, 1]} m={m.leafLight} />
        </group>
      )}
    </group>
  );
}

/** Silla de trabajo de líneas mid-century: base de cinco radios, asiento tapizado y respaldo de cuero. */
export function OfficeChair() {
  const m = getMats();
  return (
    <group>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <B p={[0, 0.05, 0.16]} s={[0.035, 0.03, 0.32]} m={m.metalNegro} />
            <S p={[0, 0.025, 0.31]} d={0.045} m={m.metalNegro} />
          </group>
        );
      })}
      <C p={[0, 0.25, 0]} d={0.05} h={0.36} m={m.steel} />
      <RB p={[0, 0.47, 0.02]} s={[0.48, 0.08, 0.46]} m={m.boucle} radius={0.035} />
      <B p={[0, 0.66, -0.2]} s={[0.04, 0.32, 0.03]} r={[-0.15, 0, 0]} m={m.metalNegro} />
      <RB p={[0, 0.82, -0.24]} s={[0.44, 0.24, 0.06]} r={[-0.18, 0, 0]} m={m.cueroCognac} radius={0.03} />
    </group>
  );
}

/** Pantalla de 27" con pie, teclado, ratón y alfombrilla. Quien trabaja está en +Z. */
function Workstation({ d }: { d: number }) {
  const m = getMats();
  const z = -d / 2 + 0.17;
  return (
    <group>
      <C p={[0, 0.006, z - 0.02]} d={0.22} h={0.012} m={m.metalNegro} />
      <C p={[0, 0.14, z - 0.06]} d={0.032} h={0.26} m={m.metalNegro} />
      <B p={[0, 0.27, z - 0.03]} s={[0.07, 0.07, 0.06]} m={m.metalNegro} />
      <B p={[0, 0.28, z]} s={[0.614, 0.364, 0.022]} m={m.metalNegro} />
      <B p={[0, 0.283, z + 0.0115]} s={[0.6, 0.344, 0.002]} m={m.screen} shadow={false} />
      <B p={[0, 0.0015, d / 2 - 0.2]} s={[0.72, 0.003, 0.32]} m={m.cueroCognac} shadow={false} />
      <B p={[-0.06, 0.012, d / 2 - 0.2]} s={[0.36, 0.018, 0.13]} m={m.lacado} />
      <B p={[-0.06, 0.0225, d / 2 - 0.2]} s={[0.34, 0.004, 0.11]} m={m.papel} shadow={false} />
      <RB p={[0.23, 0.018, d / 2 - 0.2]} s={[0.06, 0.03, 0.1]} m={m.lacado} radius={0.014} />
    </group>
  );
}

/** Puestos del escritorio doble (X local). La cama abatible cerrada ocupa 35 cm del lado −X. */
export const DESK_SEATS: [number, number] = [-0.435, 0.725];

/**
 * Escritorio de pared a pared para dos personas. `variant` = ancho (m) que sigue por delante del pilar,
 * en el extremo +X, donde el tablero se estrecha.
 */
export function DoubleDesk({ w = 2.33, d = 0.65, variant = 0 }: { w?: number; d?: number; variant?: string | number }) {
  const m = getMats();
  const top = 0.74;
  const t = 0.032;
  const ext = Number(variant) || 0;
  const free = d - 0.28; // fondo del tablero delante del pilar
  const mid = (DESK_SEATS[0] + DESK_SEATS[1]) / 2;
  const showFurniture = useStore((s) => s.showFurniture);
  return (
    <group>
      <B p={[0, top - t / 2, 0]} s={[w, t, d]} m={m.robleMueble} />
      {ext > 0 && <B p={[w / 2 + ext / 2, top - t / 2, d / 2 - free / 2]} s={[ext, t, free]} m={m.robleMueble} />}
      {/* Costados, pórtico central de acero y travesaño contra la pared */}
      <B p={[-w / 2 + 0.016, (top - t) / 2, 0]} s={[0.032, top - t, d - 0.04]} m={m.robleMueble} />
      <B p={[w / 2 + ext - 0.016, (top - t) / 2, d / 2 - free / 2]} s={[0.032, top - t, free - 0.02]} m={m.robleMueble} />
      <B p={[0, top - t - 0.03, -d / 2 + 0.03]} s={[w - 0.07, 0.06, 0.03]} m={m.metalNegro} />
      <group position={[mid, 0, 0]}>
        {[-d / 2 + 0.06, d / 2 - 0.12].map((z) => (
          <B key={z} p={[0, (top - t) / 2, z]} s={[0.035, top - t, 0.035]} m={m.metalNegro} />
        ))}
        <B p={[0, 0.0175, -0.03]} s={[0.035, 0.035, d - 0.16]} m={m.metalNegro} />
        {/* Dos cajones planos, uno por persona */}
        {[-1, 1].map((sd) => (
          <group key={sd} position={[sd * 0.19, top - t - 0.045, 0.02]}>
            <B p={[0, 0, 0]} s={[0.33, 0.09, d - 0.12]} m={m.robleMueble} />
            <B p={[0, 0.03, d / 2 - 0.058]} s={[0.14, 0.012, 0.004]} m={m.plinth} shadow={false} />
          </group>
        ))}
      </group>
      {showFurniture && (
        <group position={[0, top, 0]}>
          {DESK_SEATS.map((x) => (
            <group key={x} position={[x, 0, 0]}>
              <Workstation d={d} />
            </group>
          ))}
          <group position={[mid - 0.03, 0, -d / 2 + 0.14]}>
            <Pot d={0.13} h={0.12} m={m.barroHueso} shape="curva" />
            <S p={[0, 0.17, 0]} d={0.15} scale={[1, 0.8, 1]} m={m.leafLight} />
          </group>
          <B p={[mid + 0.09, 0.012, 0.06]} s={[0.15, 0.024, 0.21]} r={[0, -0.12, 0]} m={m.salvia} />
          <C p={[mid - 0.1, 0.045, 0.02]} d={0.08} h={0.09} m={m.ceramica} />
        </group>
      )}
    </group>
  );
}

/** Estor enrollable de lino a media altura. Centro de la tela en el origen, con la pared en z = 0. */
export function RollerBlind({ w = 1.6, h = 0.5, variant }: { w?: number; h?: number; variant?: string | number }) {
  const m = getMats();
  const fabric = variant === 'blanco' ? m.linoCortina : m.linoNatural;
  return (
    <group>
      <C p={[0, h / 2 + 0.03, 0.045]} d={0.055} h={w} r={[0, 0, Math.PI / 2]} m={fabric} />
      {[-1, 1].map((sd) => (
        <B key={sd} p={[(sd * (w + 0.02)) / 2, h / 2 + 0.03, 0.04]} s={[0.012, 0.07, 0.08]} m={m.lacado} />
      ))}
      <B p={[0, 0, 0.02]} s={[w - 0.03, h, 0.003]} m={fabric} />
      <B p={[0, -h / 2, 0.02]} s={[w - 0.03, 0.022, 0.014]} m={m.robleMueble} />
    </group>
  );
}
