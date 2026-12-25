/**
 * Dormitorios, baños, armarios empotrados y terraza (modelos provisionales).
 * Misma convención que living.tsx: frente hacia +Z local, origen a ras de suelo.
 */
import { useMemo } from 'react';
import { B, C, FourLegs, Instances, Leg, RB, S, Top, Turned, type InstanceItem } from '../parts';
import { curve, leaf, roundTop } from '../../lib/shapes';
import { mulberry32 } from '../../lib/noise';
import { CUP, Pot, Trough, VASE_ROUND } from './living';
import { getMats } from '../materials';
import { HEIGHTS } from '../../data/common';

// ── Dormitorio ─────────────────────────────────────────────────────────

export function Bed({ w = 1.9, d = 2.02, variant = 'oak' }: { w?: number; d?: number; variant?: string | number }) {
  const m = getMats();
  const legH = 0.14;
  const frameTop = 0.32;
  const mattressW = w - 0.1;
  const mattressL = d - 0.12;
  const zMat = 0.06 / 2 + 0.03;
  const upholstered = variant === 'upholstered';
  // 'low': cabecero bajo (≈ 0,80 m) para colocar la cama bajo una ventana sin taparla.
  const low = variant === 'low';
  const frameMat = upholstered ? m.linoAvena : m.robleMueble;
  // Cama individual: una sola almohada y los cojines más pequeños.
  const single = w < 1.15;
  const pillows = single ? 1 : 2;
  const cushion = single ? 0.8 : 1;
  const pw = (mattressW - 0.12) / pillows;
  const hc = low ? 0.56 : 0.66;
  const hh = low ? 0.46 : 0.7;
  return (
    <group>
      <FourLegs w={w - 0.12} d={d - 0.16} h={legH} m={m.robleMueble} inset={0.03} splay={0.04} />
      <B p={[0, (legH + frameTop) / 2, zMat - 0.03]} s={[w, frameTop - legH, d - 0.06]} m={frameMat} />
      {/* Cabecero */}
      {upholstered ? (
        <group>
          {/* Cabecero tapizado en dos paños */}
          <B p={[0, 0.7, -d / 2 + 0.02]} s={[w, 0.78, 0.04]} m={m.linoAvena} />
          {[-1, 1].map((sd) => (
            <RB key={sd} p={[(sd * w) / 4, 0.7, -d / 2 + 0.055]} s={[w / 2 - 0.004, 0.78, 0.07]} m={m.linoAvena} radius={0.03} puff={0.014} />
          ))}
        </group>
      ) : (
        <group>
          <B p={[0, hc, -d / 2 + 0.03]} s={[w + 0.06, hh, 0.03]} m={m.robleMueble} />
          {Array.from({ length: 11 }).map((_, i) => (
            <B key={i} p={[-w / 2 + ((i + 0.5) * w) / 11, hc, -d / 2 + 0.05]} s={[w / 11 - 0.03, hh - 0.04, 0.02]} m={m.robleMueble} />
          ))}
          <B p={[0, hc + hh / 2 + 0.01, -d / 2 + 0.05]} s={[w + 0.08, 0.035, 0.08]} m={m.robleMueble} />
        </group>
      )}
      {/* Colchón, nórdico con caída lateral, almohadas y manta */}
      <RB p={[0, frameTop + 0.11, zMat]} s={[mattressW, 0.22, mattressL]} m={m.linoBlanco} radius={0.05} />
      <RB p={[0, frameTop + 0.175, zMat + mattressL * 0.135]} s={[mattressW + 0.1, 0.2, mattressL * 0.75]} m={m.linoBlanco} radius={0.055} puff={0.016} wrinkle={0.014} seed={5} />
      <RB p={[0, frameTop + 0.278, zMat - mattressL * 0.19]} s={[mattressW + 0.09, 0.07, 0.3]} m={m.linoBlanco} radius={0.032} puff={0.008} wrinkle={0.016} seed={6} />
      {Array.from({ length: pillows }).map((_, i) => (
        <RB key={i} p={[-mattressW / 2 + 0.06 + pw * (i + 0.5), frameTop + 0.36, -mattressL / 2 + 0.2]} s={[pw - 0.02, 0.2, 0.46]} r={[0.62, 0, 0]} m={m.linoBlanco} radius={0.06} pinch puff={0.01} wrinkle={0.01} seed={i + 41} />
      ))}
      <RB p={[w * 0.16, frameTop + 0.43, -mattressL / 2 + 0.42]} s={[0.46 * cushion, 0.46 * cushion, 0.16]} r={[-0.55, -0.14, 0.04]} m={upholstered ? m.terracotaTextil : m.salvia} radius={0.05} pinch wrinkle={0.007} seed={44} />
      <RB p={[-w * 0.15, frameTop + 0.4, -mattressL / 2 + 0.47]} s={[0.5 * cushion, 0.32 * cushion, 0.14]} r={[-0.6, 0.1, -0.03]} m={m.boucle} radius={0.045} pinch seed={45} />
      <RB p={[0, frameTop + 0.2, d / 2 - 0.42]} s={[mattressW + 0.14, 0.235, 0.56]} m={upholstered ? m.boucle : m.salvia} radius={0.055} puff={0.014} wrinkle={0.01} seed={7} />
    </group>
  );
}

export function Nightstand({ w = 0.4, d = 0.38, variant }: { w?: number; d?: number; variant?: string | number }) {
  const m = getMats();
  const legH = 0.24;
  const bodyH = 0.3;
  const top = legH + bodyH;
  return (
    <group>
      <FourLegs w={w - 0.04} d={d - 0.04} h={legH} m={m.nogal} inset={0.03} splay={0.06} top={0.03} bottom={0.018} />
      <B p={[0, legH + bodyH / 2, 0]} s={[w, bodyH, d]} m={m.nogal} />
      {/* Dos cajones con tirador de latón */}
      {[0.27, 0.73].map((k) => (
        <group key={k}>
          <B p={[0, legH + bodyH * k, d / 2 - 0.004]} s={[w - 0.04, bodyH * 0.43, 0.016]} m={m.nogal} />
          <S p={[0, legH + bodyH * k, d / 2 + 0.014]} d={0.02} m={m.laton} />
        </group>
      ))}
      <B p={[0, legH + bodyH / 2, d / 2 + 0.0005]} s={[w - 0.034, bodyH - 0.03, 0.002]} m={m.plinth} shadow={false} />
      {/* Lámpara de cerámica con pantalla de papel ('sin-lampara': la luz va en la pared) */}
      {variant !== 'sin-lampara' && (
        <>
          <Turned p={[0, top, 0]} profile={VASE_ROUND} m={m.ceramica} />
          <C p={[0, top + 0.17, 0]} d={0.012} h={0.1} m={m.laton} />
          <C p={[0, top + 0.29, 0]} d={Math.min(0.26, w - 0.04)} h={0.17} taper={0.8} open m={m.lampShade} shadow={false} />
          <S p={[0, top + 0.26, 0]} d={0.05} m={m.bulb} shadow={false} />
          <sprite position={[0, top + 0.27, 0.06]} scale={[0.75, 0.75, 1]} material={m.glowWarm} />
        </>
      )}
    </group>
  );
}

/** Butaca de madera con cojines de cuero coñac; 'lino', de la tela del sofá; 'teca', para exterior. */
export function LoungeChair({ w = 0.72, d = 0.78, variant }: { w?: number; d?: number; variant?: string | number }) {
  const m = getMats();
  const fabric = variant === 'lino' ? m.linoAvena : variant === 'teca' ? m.linoBlanco : m.cueroCognac;
  const wood = variant === 'teca' ? m.teca : m.nogal;
  return (
    <group>
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * (w / 2 - 0.03), 0, 0]}>
          <Leg x={0} z={d / 2 - 0.1} h={0.55} m={wood} dirZ={1} splay={0.06} />
          <Leg x={0} z={-d / 2 + 0.14} h={0.36} m={wood} dirZ={-1} splay={0.1} />
          <RB p={[0, 0.56, 0.04]} s={[0.055, 0.028, d - 0.1]} m={wood} radius={0.013} />
        </group>
      ))}
      <B p={[0, 0.3, 0.02]} s={[w - 0.06, 0.04, d - 0.2]} r={[-0.08, 0, 0]} m={wood} />
      <RB p={[0, 0.375, 0.06]} s={[w - 0.14, 0.13, d - 0.24]} r={[-0.08, 0, 0]} m={fabric} radius={0.045} puff={0.02} wrinkle={0.005} seed={61} />
      <RB p={[0, 0.67, -d / 2 + 0.17]} s={[w - 0.14, 0.56, 0.13]} r={[-0.32, 0, 0]} m={fabric} radius={0.055} puff={0.025} wrinkle={0.005} seed={62} />
      <B p={[0, 0.62, -d / 2 + 0.1]} s={[w - 0.06, 0.6, 0.03]} r={[-0.32, 0, 0]} m={wood} />
      <RB p={[0.06, 0.54, -0.06]} s={[0.42, 0.28, 0.13]} r={[-0.42, 0.12, 0]} m={m.boucle} radius={0.045} pinch seed={63} />
    </group>
  );
}

/** Armario empotrado a techo. Variante 'sliding' (correderas) o 'hinged' (abatibles). */
export function Wardrobe({ w = 1.5, d = 0.6, variant = 'hinged' }: { w?: number; d?: number; variant?: string | number }) {
  const m = getMats();
  const h = HEIGHTS.ceiling;
  const doors = variant === 'sliding' ? 2 : Math.max(2, Math.round(w / 0.5));
  const dw = w / doors;
  return (
    <group>
      <B p={[0, h / 2, -0.01]} s={[w, h, d - 0.02]} m={m.lacado} />
      <B p={[0, 0.035, d / 2 - 0.025]} s={[w, 0.07, 0.02]} m={m.plinth} shadow={false} />
      {variant !== 'sliding' &&
        Array.from({ length: doors - 1 }).map((_, i) => (
          <B key={`j${i}`} p={[-w / 2 + dw * (i + 1), h / 2, d / 2 - 0.006]} s={[0.006, h, 0.012]} m={m.plinth} shadow={false} />
        ))}
      {Array.from({ length: doors }).map((_, i) => {
        const z = variant === 'sliding' ? d / 2 - 0.01 - (i % 2) * 0.025 : d / 2 - 0.01;
        const x = -w / 2 + dw * (i + 0.5);
        return (
          <group key={i}>
            <B p={[x, h / 2 + 0.035, z]} s={[dw - (variant === 'sliding' ? -0.03 : 0.006), h - 0.08, 0.02]} m={m.lacado} />
            <B p={[variant === 'sliding' ? x + (i === 0 ? dw / 2 - 0.06 : -dw / 2 + 0.06) : x + (i % 2 === 0 ? dw / 2 - 0.04 : -dw / 2 + 0.04), 1.1, z + 0.011]} s={[0.012, 0.5, 0.004]} m={m.metalNegro} shadow={false} />
          </group>
        );
      })}
    </group>
  );
}

/** Bloque del recibidor: armario + armario técnico de la aerotermia (AER). */
export function StorageBlock({ w = 1.64, d = 0.6, variant }: { w?: number; d?: number; variant?: string | number }) {
  const m = getMats();
  const h = HEIGHTS.ceiling;
  // 'aerLeft': armario técnico de 0,60 m en el extremo izquierdo (local −X) y armario en el resto.
  const aerLeft = variant === 'aerLeft';
  const aer = aerLeft ? 0.6 : w - 0.95;
  const wardrobe = w - aer;
  const aerC = aerLeft ? -w / 2 + aer / 2 : w / 2 - aer / 2;
  const wStart = aerLeft ? -w / 2 + aer : -w / 2;
  const leaves = Math.max(2, Math.round(wardrobe / 0.5));
  const lw = wardrobe / leaves;
  const door = (x: number, width: number, key: string) => <B key={key} p={[x, h / 2 + 0.04, d / 2 - 0.01]} s={[width - 0.008, h - 0.1, 0.02]} m={m.lacado} />;
  const seams = [...Array.from({ length: leaves - 1 }, (_, i) => wStart + lw * (i + 1)), aerLeft ? wStart : wStart + wardrobe];
  return (
    <group>
      <B p={[0, h / 2, -0.01]} s={[w, h, d - 0.02]} m={m.lacado} />
      {/* Juntas y zócalo en sombra, para que se lean las puertas */}
      {seams.map((x) => (
        <B key={x} p={[x, h / 2, d / 2 - 0.004]} s={[0.008, h, 0.012]} m={m.plinth} shadow={false} />
      ))}
      <B p={[0, 0.035, d / 2 - 0.02]} s={[w, 0.07, 0.02]} m={m.plinth} shadow={false} />
      {Array.from({ length: leaves }, (_, i) => door(wStart + lw * (i + 0.5), lw, `h${i}`))}
      {door(aerC, aer, 'aer')}
      {Array.from({ length: Math.floor(leaves / 2) }, (_, i) => {
        const x = wStart + lw * (2 * i + 1);
        return (
          <group key={`t${i}`}>
            <B p={[x - 0.03, 1.1, d / 2 + 0.002]} s={[0.012, 0.5, 0.004]} m={m.metalNegro} shadow={false} />
            <B p={[x + 0.03, 1.1, d / 2 + 0.002]} s={[0.012, 0.5, 0.004]} m={m.metalNegro} shadow={false} />
          </group>
        );
      })}
      {/* Rejillas de ventilación del armario técnico */}
      {[0.25, 2.2].map((y) =>
        [0, 1, 2, 3].map((k) => <B key={`${y}-${k}`} p={[aerC, y + k * 0.025, d / 2 + 0.002]} s={[aer - 0.16, 0.008, 0.004]} m={m.plinth} shadow={false} />),
      )}
    </group>
  );
}

/** Vestidor abierto: módulos con barra de colgar, estante superior y zapatero (frente hacia +Z). */
export function OpenCloset({ w = 1.45, d = 0.55 }: { w?: number; d?: number }) {
  const m = getMats();
  const h = 2.25;
  const bays = Math.max(1, Math.round(w / 0.75));
  const bw = w / bays;
  const clothes = [m.linoAvena, m.salvia, m.linoBlanco, m.terracotaTextil, m.boucle, m.metalNegro, m.linoNatural];
  return (
    <group>
      <B p={[0, h / 2, -d / 2 + 0.01]} s={[w, h, 0.02]} m={m.lacado} />
      {Array.from({ length: bays + 1 }, (_, i) => (
        <B key={`s${i}`} p={[-w / 2 + i * bw, h / 2, 0]} s={[0.025, h, d]} m={m.robleMueble} />
      ))}
      <B p={[0, h - 0.01, 0]} s={[w, 0.025, d]} m={m.robleMueble} />
      <B p={[0, 1.9, 0]} s={[w, 0.025, d]} m={m.robleMueble} />
      <B p={[0, 0.25, 0]} s={[w, 0.025, d]} m={m.robleMueble} />
      {Array.from({ length: bays }, (_, b) => {
        const x0 = -w / 2 + b * bw;
        return (
          <group key={`b${b}`}>
            <C p={[x0 + bw / 2, 1.78, 0]} d={0.02} h={bw - 0.04} r={[0, 0, Math.PI / 2]} m={m.laton} />
            {Array.from({ length: 6 }, (_, k) => (
              <B key={k} p={[x0 + 0.08 + k * ((bw - 0.16) / 5), 1.3, 0]} s={[0.035, 0.9 - (k % 3) * 0.12, d - 0.12]} m={clothes[(b * 6 + k) % clothes.length]} />
            ))}
            {/* Cajas en el estante superior y zapatos abajo */}
            <B p={[x0 + bw / 2, 2.03, 0]} s={[bw - 0.12, 0.22, d - 0.12]} m={m.yute} />
            {[0, 1, 2].map((k) => (
              <B key={`z${k}`} p={[x0 + 0.15 + k * 0.2, 0.31, 0.03]} s={[0.1, 0.08, 0.26]} m={k % 2 ? m.cueroCognac : m.metalNegro} />
            ))}
          </group>
        );
      })}
    </group>
  );
}

/** Puf redondo de lana bouclé. */
export function Pouf() {
  const m = getMats();
  return <mesh geometry={roundTop(0.42, 0.42, 48, 0.07)} position={[0, 0.21, 0]} material={m.boucle} castShadow receiveShadow />;
}

/** Lavadora de carga frontal. */
export function Washer({ w = 0.6, d = 0.6 }: { w?: number; d?: number }) {
  const m = getMats();
  const h = 0.85;
  return (
    <group>
      <B p={[0, h / 2, 0]} s={[w - 0.02, h, d - 0.02]} m={m.carpinteria} />
      <C p={[0, 0.42, d / 2 - 0.005]} d={0.42} h={0.02} r={[Math.PI / 2, 0, 0]} m={m.steel} />
      <C p={[0, 0.42, d / 2 + 0.002]} d={0.34} h={0.02} r={[Math.PI / 2, 0, 0]} m={m.blackGlass} />
      <B p={[0, h - 0.07, d / 2 - 0.004]} s={[w - 0.06, 0.08, 0.01]} m={m.ceramica} />
      <C p={[w / 2 - 0.12, h - 0.07, d / 2 + 0.002]} d={0.05} h={0.02} r={[Math.PI / 2, 0, 0]} m={m.steel} />
    </group>
  );
}

/** Lavabo sobre encimera: perfil exterior, canto fino y seno. */
const BASIN: [number, number][] = [...curve([[0, 0], [0.14, 0], [0.19, 0.03], [0.212, 0.08], [0.22, 0.125]]), [0.2185, 0.13], [0.212, 0.13], [0.207, 0.12], [0.19, 0.06], [0.14, 0.03], [0, 0.026]];

// ── Baños ──────────────────────────────────────────────────────────────

export function Vanity({ w = 0.8, d = 0.46 }: { w?: number; d?: number }) {
  const m = getMats();
  const top = 0.86;
  return (
    <group>
      <B p={[0, top - 0.16, 0]} s={[w, 0.32, d]} m={m.robleMueble} />
      {/* Dos cajones sin tirador, con la junta en sombra */}
      <B p={[0, top - 0.17, d / 2]} s={[w - 0.004, 0.29, 0.004]} m={m.plinth} shadow={false} />
      {[-0.1, -0.245].map((y) => (
        <B key={y} p={[0, top + y, d / 2 + 0.008]} s={[w - 0.004, 0.138, 0.018]} m={m.robleMueble} />
      ))}
      {/* Lavabo sobre encimera, con el seno hueco */}
      <Turned p={[0.04, top, 0.02]} profile={BASIN} m={m.ceramica} />
      <C p={[0.04, top + 0.03, 0.02]} d={0.05} h={0.006} m={m.metalNegro} shadow={false} />
      {/* Grifo de pared negro */}
      <C p={[0.04, top + 0.3, -d / 2 + 0.09]} d={0.022} h={0.18} r={[Math.PI / 2, 0, 0]} m={m.metalNegro} />
      <C p={[0.04, top + 0.27, -d / 2 + 0.17]} d={0.022} h={0.06} m={m.metalNegro} />
      <C p={[-0.1, top + 0.3, -d / 2 + 0.01]} d={0.05} h={0.03} r={[Math.PI / 2, 0, 0]} m={m.metalNegro} />
      <Turned p={[-0.29, top, 0.02]} profile={CUP} m={m.terracota} />
      <C p={[0.3, top + 0.08, -0.08]} d={0.06} h={0.16} m={m.metalNegro} />
    </group>
  );
}

export function Toilet({ d = 0.54 }: { d?: number }) {
  const m = getMats();
  return (
    <group>
      <RB p={[0, 0.315, -0.01]} s={[0.33, 0.21, d - 0.04]} m={m.ceramica} radius={0.1} />
      <mesh geometry={roundTop(0.36, 0.05, 48, 0.02)} position={[0, 0.405, 0.075]} scale={[1, 1, 1.02]} material={m.ceramica} castShadow receiveShadow />
      <RB p={[0, 0.405, -0.09]} s={[0.36, 0.05, 0.32]} m={m.ceramica} radius={0.02} />
      {/* Asiento y tapa */}
      <mesh geometry={roundTop(0.365, 0.022, 48, 0.01)} position={[0, 0.443, 0.075]} scale={[1, 1, 1.03]} material={m.ceramica} castShadow receiveShadow />
      <RB p={[0, 0.443, -0.06]} s={[0.365, 0.022, 0.27]} m={m.ceramica} radius={0.01} />
      <B p={[0, 1.0, -d / 2 + 0.005]} s={[0.22, 0.14, 0.01]} m={m.ceramica} />
    </group>
  );
}

/** Ducha con mampara fija a la izquierda de quien mira desde dentro; 'invertida', al otro lado. */
export function Shower({ w = 1.61, d = 0.9, variant }: { w?: number; d?: number; variant?: string | number }) {
  const m = getMats();
  const screenW = 0.8;
  return (
    <group scale={[variant === 'invertida' ? -1 : 1, 1, 1]}>
      <B p={[0, 0.017, 0]} s={[w, 0.035, d]} m={m.ceramica} />
      <B p={[0, 0.036, 0]} s={[0.5, 0.003, 0.06]} m={m.metalNegro} shadow={false} />
      <group position={[-w / 2 + screenW / 2, 0, d / 2 - 0.03]}>
        <B p={[0, 1.02, 0]} s={[screenW, 1.95, 0.008]} m={m.glass} shadow={false} />
        <B p={[-screenW / 2 + 0.01, 1.02, 0]} s={[0.02, 1.95, 0.025]} m={m.metalNegro} />
        <B p={[0, 2.0, 0]} s={[screenW, 0.02, 0.02]} m={m.metalNegro} />
      </group>
      <B p={[-w / 2 + screenW, 2.0, d / 2 - 0.03 - (d - 0.03) / 2]} s={[0.018, 0.018, d - 0.06]} m={m.metalNegro} />
      {/* Rociador de techo y grifería */}
      <C p={[0, 2.18, -d / 2 + 0.2]} d={0.018} h={0.4} r={[Math.PI / 2, 0, 0]} m={m.metalNegro} />
      <C p={[0, 2.16, 0]} d={0.25} h={0.012} m={m.metalNegro} />
      <C p={[0.35, 1.1, -d / 2 + 0.02]} d={0.06} h={0.04} r={[Math.PI / 2, 0, 0]} m={m.metalNegro} />
      <C p={[0.5, 1.2, -d / 2 + 0.02]} d={0.015} h={0.5} m={m.metalNegro} />
    </group>
  );
}

export function Bathtub({ w = 1.6, d = 0.7 }: { w?: number; d?: number }) {
  const m = getMats();
  const h = 0.55;
  const t = 0.07;
  return (
    <group>
      <B p={[0, h / 2, d / 2 - t / 2]} s={[w, h, t]} m={m.ceramica} bevel={0.015} />
      <B p={[0, h / 2, -d / 2 + t / 2]} s={[w, h, t]} m={m.ceramica} bevel={0.015} />
      <B p={[-w / 2 + t / 2, h / 2, 0]} s={[t, h, d - 2 * t]} m={m.ceramica} bevel={0.015} />
      <B p={[w / 2 - t / 2, h / 2, 0]} s={[t, h, d - 2 * t]} m={m.ceramica} bevel={0.015} />
      <B p={[0, 0.08, 0]} s={[w - 2 * t, 0.16, d - 2 * t]} m={m.ceramica} bevel={0.015} />
      <group position={[w / 2 - 0.42, h, d / 2 - 0.04]}>
        <B p={[0, 0.7, 0]} s={[0.8, 1.4, 0.008]} m={m.glass} shadow={false} />
        <B p={[0.39, 0.7, 0]} s={[0.02, 1.4, 0.025]} m={m.metalNegro} />
      </group>
      <C p={[w / 2 - 0.25, 0.75, -d / 2 + 0.02]} d={0.06} h={0.04} r={[Math.PI / 2, 0, 0]} m={m.metalNegro} />
      <C p={[w / 2 - 0.25, 1.35, -d / 2 + 0.02]} d={0.015} h={1.1} m={m.metalNegro} />
      <C p={[w / 2 - 0.25, 1.92, -d / 2 + 0.06]} d={0.12} h={0.02} r={[Math.PI / 2, 0, 0]} m={m.metalNegro} />
    </group>
  );
}

export function TowelRail({ w = 0.6 }: { w?: number }) {
  const m = getMats();
  return (
    <group>
      <C p={[0, 0, 0.07]} d={0.018} h={w} r={[0, 0, Math.PI / 2]} m={m.metalNegro} />
      {[-1, 1].map((sd) => (
        <C key={sd} p={[(sd * w) / 2 - sd * 0.01, 0, 0.035]} d={0.016} h={0.07} r={[Math.PI / 2, 0, 0]} m={m.metalNegro} />
      ))}
      <RB p={[0, -0.215, 0.088]} s={[w * 0.8, 0.47, 0.024]} m={m.linoAvena} radius={0.011} wrinkle={0.01} seed={71} />
      <RB p={[0, -0.12, 0.048]} s={[w * 0.79, 0.28, 0.022]} m={m.linoAvena} radius={0.01} wrinkle={0.008} seed={72} />
      <RB p={[0, 0.013, 0.068]} s={[w * 0.8, 0.034, 0.064]} m={m.linoAvena} radius={0.016} />
    </group>
  );
}

/** Perchero de pared negro con dos ganchos y una toalla colgada en cada uno. */
export function TowelHooks({ w = 0.42 }: { w?: number }) {
  const m = getMats();
  const hooks = [-w / 4, w / 4];
  return (
    <group>
      <B p={[0, 0, 0.006]} s={[w, 0.035, 0.012]} m={m.metalNegro} />
      {hooks.map((x, i) => (
        <group key={x} position={[x, 0, 0]}>
          <C p={[0, -0.005, 0.035]} d={0.012} h={0.05} r={[Math.PI / 2, 0, 0]} m={m.metalNegro} />
          <S p={[0, 0.004, 0.062]} d={0.02} m={m.metalNegro} />
          {/* Toalla colgada del gancho: el pliegue arriba y la caída, algo girada */}
          <group position={[0, -0.02, 0.05 + i * 0.022]} rotation={[0, 0, (i ? -1 : 1) * 0.03]}>
            <RB p={[0, -0.02, 0]} s={[0.13, 0.07, 0.05]} m={m.towelChocolate} radius={0.02} pinch seed={81 + i} />
            <RB p={[0, -0.33, -0.004]} s={[0.27, 0.6, 0.03]} m={m.towelChocolate} radius={0.012} wrinkle={0.012} seed={83 + i} />
          </group>
        </group>
      ))}
    </group>
  );
}

/** Alfombrilla de baño de rizo de algodón, con el canto redondeado. */
export function BathMat({ w = 0.7, d = 0.5 }: { w?: number; d?: number }) {
  const m = getMats();
  return <RB p={[0, 0.009, 0]} s={[w, 0.018, d]} m={m.bathMat} radius={0.008} wrinkle={0.003} seed={91} />;
}

// ── Terraza ────────────────────────────────────────────────────────────

export function AerOutdoor({ w = 0.85, d = 0.32 }: { w?: number; d?: number }) {
  const m = getMats();
  const h = 0.65;
  return (
    <group>
      {[-1, 1].map((sd) => (
        <B key={sd} p={[(sd * w) / 2 - sd * 0.08, 0.04, 0]} s={[0.06, 0.08, d]} m={m.fibrocemento} />
      ))}
      <B p={[0, 0.08 + h / 2, 0]} s={[w, h, d]} m={m.carpinteria} />
      <C p={[-0.1, 0.08 + h / 2, d / 2 + 0.003]} d={0.44} h={0.006} r={[Math.PI / 2, 0, 0]} m={m.plinth} />
      <mesh position={[-0.1, 0.08 + h / 2, d / 2 + 0.008]} material={m.metalNegro}>
        <torusGeometry args={[0.2, 0.008, 6, 32]} />
      </mesh>
      {[0, 1, 2, 3, 4].map((k) => (
        <B key={k} p={[w / 2 - 0.12, 0.2 + k * 0.1, d / 2 + 0.003]} s={[0.12, 0.012, 0.004]} m={m.plinth} shadow={false} />
      ))}
    </group>
  );
}

export function BistroTable({ w = 0.65 }: { w?: number }) {
  const m = getMats();
  return (
    <group>
      <Top p={[0, 0.737, 0]} d={w} h={0.026} m={m.teca} />
      <C p={[0, 0.37, 0]} d={0.05} h={0.72} m={m.metalNegro} />
      <C p={[0, 0.012, 0]} d={0.42} h={0.024} m={m.metalNegro} />
      <Turned p={[0.1, 0.75, 0.05]} profile={CUP} m={m.ceramica} />
    </group>
  );
}

export function BistroChair() {
  const m = getMats();
  return (
    <group>
      <FourLegs w={0.4} d={0.42} h={0.44} m={m.teca} inset={0.02} splay={0.05} top={0.03} bottom={0.024} />
      {[0, 1, 2, 3].map((i) => (
        <B key={i} p={[0, 0.455, -0.15 + i * 0.1]} s={[0.42, 0.022, 0.085]} m={m.teca} />
      ))}
      {[-0.19, 0.19].map((x) => (
        <B key={x} p={[x, 0.66, -0.2]} s={[0.03, 0.42, 0.03]} r={[-0.15, 0, 0]} m={m.teca} />
      ))}
      {[0, 1, 2].map((i) => (
        <B key={i} p={[0, 0.62 + i * 0.1, -0.21 - i * 0.015]} s={[0.4, 0.07, 0.02]} r={[-0.15, 0, 0]} m={m.teca} />
      ))}
    </group>
  );
}

export function Bench({ w = 1.2, d = 0.38 }: { w?: number; d?: number }) {
  const m = getMats();
  return (
    <group>
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <B p={[sd * (w / 2 - 0.08), 0.21, 0]} s={[0.05, 0.42, d - 0.04]} m={m.teca} />
        </group>
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <B key={i} p={[0, 0.44, -d / 2 + 0.04 + i * ((d - 0.08) / 4)]} s={[w, 0.03, 0.06]} m={m.teca} />
      ))}
      <RB p={[-w / 4, 0.49, 0]} s={[0.45, 0.07, d - 0.04]} m={m.linoAvena} radius={0.03} puff={0.012} wrinkle={0.004} seed={81} />
    </group>
  );
}

export function Planter({ w = 1.2, d = 0.28 }: { w?: number; d?: number }) {
  const m = getMats();
  const h = 0.45;
  const blades = useMemo<InstanceItem[]>(() => {
    const r = mulberry32(Math.round(w * 1000));
    const tufts = Math.round(w / 0.13);
    const out: InstanceItem[] = [];
    for (let i = 0; i < tufts; i++) {
      const x0 = -w / 2 + 0.08 + (i * (w - 0.16)) / (tufts - 1);
      for (let k = 0; k < 34; k++) {
        const a = r() * Math.PI * 2;
        const lean = 0.08 + r() * 0.5;
        const L = 0.3 + r() * 0.26;
        const s = Math.sin(lean) * L * 0.5;
        out.push({ p: [x0 + Math.sin(a) * s, h - 0.05 + (Math.cos(lean) * L) / 2, (i % 2) * 0.05 - 0.025 + Math.cos(a) * s], r: [lean, a, 0], s: [0.011, L, 0.011] });
      }
    }
    return out;
  }, [w]);
  return (
    <group>
      <Trough w={w} h={h} d={d} t={0.025} m={m.barroTopo} />
      <Instances geometry={leaf('blade')} material={m.grass} items={blades} tones={0.4} />
    </group>
  );
}

export function OliveTree() {
  const m = getMats();
  const leaves = useMemo<InstanceItem[]>(() => {
    const r = mulberry32(912);
    const blobs: [number, number, number, number][] = [
      [0, 1.75, 0, 0.3],
      [0.22, 1.6, 0.1, 0.23],
      [-0.2, 1.62, -0.05, 0.25],
      [0.05, 1.98, -0.1, 0.22],
      [-0.1, 1.45, 0.15, 0.19],
      [0.15, 1.9, 0.16, 0.19],
    ];
    return blobs.flatMap(([x, y, z, R]) =>
      Array.from({ length: Math.round(R * 620) }, (): InstanceItem => {
        const a = r() * Math.PI * 2;
        const c = r() * 2 - 1;
        const q = R * (0.45 + 0.55 * Math.cbrt(r()));
        const e = Math.sqrt(1 - c * c);
        const k = 0.06 + r() * 0.03;
        return { p: [x + Math.sin(a) * e * q, y + c * q * 0.85, z + Math.cos(a) * e * q], r: [-0.9 + r() * 1.5, a + (r() - 0.5), r()], s: [k * 0.34, k * 0.4, k] };
      }),
    );
  }, []);
  return (
    <group>
      <Pot d={0.5} h={0.48} m={m.barroArena} shape="tinaja" />
      <C p={[0.02, 0.95, 0]} d={0.07} h={0.95} taper={0.7} r={[0, 0, 0.08]} m={m.nogal} />
      <C p={[-0.06, 1.45, 0.02]} d={0.035} h={0.5} taper={0.5} r={[0.1, 0, 0.35]} m={m.nogal} />
      <C p={[0.05, 1.5, 0.02]} d={0.035} h={0.6} taper={0.4} r={[0.1, 0, -0.35]} m={m.nogal} />
      <Instances geometry={leaf('oval')} material={m.olivo} items={leaves} tones={0.4} />
    </group>
  );
}

/** Una copa de vino tinto (pie, tallo, cáliz de vidrio y vino). */
function WineGlass({ x, z = 0, fill = true }: { x: number; z?: number; fill?: boolean }) {
  const m = getMats();
  return (
    <group position={[x, 0, z]}>
      <C p={[0, 0.003, 0]} d={0.07} h={0.006} m={m.glass} shadow={false} />
      <C p={[0, 0.06, 0]} d={0.008} h={0.11} m={m.glass} shadow={false} />
      <S p={[0, 0.16, 0]} d={0.085} scale={[1, 1.25, 1]} m={m.glass} shadow={false} />
      {fill && <S p={[0, 0.142, 0]} d={0.07} scale={[1, 0.55, 1]} m={m.wine} shadow={false} />}
    </group>
  );
}

/**
 * Reposacopas de teca apoyado en la barandilla (montaje sobre la barandilla, el +Z local entra
 * en la terraza), con dos copas de vino y una botella.
 */
export function WineLedge({ w = 1.2, d = 0.26 }: { w?: number; d?: number }) {
  const m = getMats();
  return (
    <group>
      <B p={[0, 0.0175, d / 2 - 0.03]} s={[w, 0.035, d]} m={m.teca} />
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * (w / 2 - 0.12), 0, 0]}>
          <B p={[0, -0.05, -0.03]} s={[0.03, 0.1, 0.012]} m={m.metalNegro} />
          <B p={[0, -0.05, 0.03]} s={[0.03, 0.1, 0.012]} m={m.metalNegro} />
        </group>
      ))}
      <group position={[0, 0.035, d / 2 - 0.02]}>
        <WineGlass x={-0.12} />
        <WineGlass x={-0.3} z={0.03} />
        {/* Botella de vino */}
        <C p={[-0.47, 0.12, -0.02]} d={0.075} h={0.24} m={m.bottleGlass} />
        <C p={[-0.47, 0.27, -0.02]} d={0.03} h={0.07} taper={0.85} m={m.bottleGlass} />
        <C p={[-0.47, 0.31, -0.02]} d={0.031} h={0.02} m={m.terracota} />
        <C p={[-0.47, 0.12, -0.02]} d={0.077} h={0.08} m={m.linoBlanco} shadow={false} />
        {/* Vela en farolillo */}
        <C p={[0.08, 0.05, 0.0]} d={0.08} h={0.1} m={m.glass} shadow={false} />
        <C p={[0.08, 0.03, 0.0]} d={0.05} h={0.06} m={m.bulb} shadow={false} />
      </group>
    </group>
  );
}

/** Taburete alto de teca y acero negro. */
export function BarStool() {
  const m = getMats();
  return (
    <group>
      <C p={[0, 0.755, 0]} d={0.36} h={0.035} m={m.teca} />
      {[45, 135, 225, 315].map((a) => {
        const r = (a * Math.PI) / 180;
        return <Leg key={a} x={Math.sin(r) * 0.11} z={Math.cos(r) * 0.11} h={0.74} m={m.metalNegro} dirX={Math.sin(r)} dirZ={Math.cos(r)} splay={0.06} top={0.022} bottom={0.018} />;
      })}
      <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.metalNegro} castShadow>
        <torusGeometry args={[0.15, 0.008, 6, 28]} />
      </mesh>
    </group>
  );
}

/** Unidad interior de aire acondicionado (split de pared). */
export function AcSplit({ w = 0.9, d = 0.22 }: { w?: number; d?: number }) {
  const m = getMats();
  const h = 0.29;
  return (
    <group>
      <RB p={[0, 0, d / 2]} s={[w, h, d]} m={m.lacado} radius={0.05} />
      <B p={[0, -h / 2 + 0.035, d - 0.03]} s={[w - 0.12, 0.012, 0.05]} m={m.plinth} shadow={false} />
      <B p={[w / 2 - 0.1, h / 2 - 0.08, d + 0.001]} s={[0.05, 0.012, 0.002]} m={m.bulb} shadow={false} />
    </group>
  );
}

export function Sconce() {
  const m = getMats();
  return (
    <group>
      <B p={[0, 0, 0.05]} s={[0.1, 0.18, 0.1]} m={m.metalNegro} />
      <B p={[0, -0.091, 0.05]} s={[0.08, 0.004, 0.08]} m={m.bulb} shadow={false} />
    </group>
  );
}
