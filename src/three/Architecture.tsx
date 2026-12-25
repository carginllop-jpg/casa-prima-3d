import * as THREE from 'three';
import { useMemo, useRef, useState } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { HEIGHTS } from '../data/common';
import type { HomeData, Rect, RoomId, WallDef, WallFinish } from '../data/types';
import { clipRect, isPassable, lineFrame, openingRect, rectCenter, rectsOverlap, roomAt, roomBounds, splitWall, type Poly, type WallPiece } from '../lib/geometry';
import { useStore } from '../state/store';
import { useHome } from '../state/home';
import { getMats, type Mats } from './materials';
import { OpeningView } from './Openings';
import { B, UNIT_BOX } from './parts';

const H = HEIGHTS.ceiling;
const CUT_H = 1.0;

/** Altura visible actual de cada muro (para ocultar cuadros y cortinas de los muros recortados). */
export const wallTops = new Map<string, number>();

// ── Muros ────────────────────────────────────────────────────────────────

type FaceKey = WallFinish | 'cap';

function finishAt(home: HomeData, x: number, y: number): WallFinish {
  const id = roomAt(home, x, y);
  return id ? home.rooms[id].walls : 'facade';
}

/**
 * Acabado de una cara de muro, de (ax, ay) a (bx, by), ya separada de él. Si el centro cae dentro de
 * otro tabique (un muro que llega en T), se toma el acabado que más se repite a lo largo de la cara:
 * así no sale la textura de fachada en un muro interior.
 */
function faceFinish(home: HomeData, ax: number, ay: number, bx: number, by: number, exterior = false): WallFinish {
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  if (roomAt(home, mx, my)) return finishAt(home, mx, my);
  const count = new Map<WallFinish, number>();
  for (let k = 0.05; k < 1; k += 0.1) {
    const id = roomAt(home, ax + (bx - ax) * k, ay + (by - ay) * k);
    if (id) count.set(home.rooms[id].walls, (count.get(home.rooms[id].walls) ?? 0) + 1);
  }
  // Una cara de tabique que no da a ninguna estancia (la jamba de un hueco) va pintada.
  let best: WallFinish = exterior ? 'facade' : 'paint';
  let most = 0;
  for (const [f, n] of count) if (n > most) [best, most] = [f, n];
  return best;
}

function matFor(mats: Mats, k: FaceKey): THREE.Material {
  return k === 'cap' ? mats.cap : k === 'stone' ? mats.piedraTopo : k === 'facade' ? mats.fachada : mats.pintura;
}

/** Caja con un material por cara, agrupando las caras iguales (menos llamadas de dibujo). */
function faceBox(w: number, h: number, d: number, keys: FaceKey[], mats: Mats) {
  const g = new THREE.BoxGeometry(w, h, d);
  const idx = Array.from(g.index!.array);
  const unique = [...new Set(keys)];
  const newIdx: number[] = [];
  g.clearGroups();
  unique.forEach((k, mi) => {
    const start = newIdx.length;
    keys.forEach((fk, face) => {
      if (fk === k) newIdx.push(...idx.slice(face * 6, face * 6 + 6));
    });
    g.addGroup(start, newIdx.length - start, mi);
  });
  g.setIndex(newIdx);
  return { geometry: g, materials: unique.map((k) => matFor(mats, k)) };
}

interface BuiltPiece extends WallPiece {
  geometry: THREE.BoxGeometry;
  materials: THREE.Material[];
  /** Centro en planta y giro (muros oblicuos). */
  at: { x: number; y: number };
  rotY: number;
}

/** Muro oblicuo: un único prisma girado, con su cara interior sobre la línea a → b. */
function buildLineWall(home: HomeData, wall: WallDef, mats: Mats): BuiltPiece[] {
  const l = wall.line!;
  const { L, d, nIn } = lineFrame(l);
  const t = l.thickness;
  const mid = { x: (l.a[0] + l.b[0]) / 2, y: (l.a[1] + l.b[1]) / 2 };
  const inner = finishAt(home, mid.x + nIn.x * 0.1, mid.y + nIn.y * 0.1);
  const outer: FaceKey = wall.exterior ? 'facade' : finishAt(home, mid.x - nIn.x * (t + 0.1), mid.y - nIn.y * (t + 0.1));
  // Caras locales: ±x extremos, +y arriba, −y abajo, +z exterior, −z interior.
  const keys: FaceKey[] = [inner, inner, 'cap', 'paint', outer, inner];
  const { geometry, materials } = faceBox(L + 0.02, H, t, keys, mats);
  return [
    {
      key: `${wall.id}-0`,
      rect: wall.rect,
      h0: 0,
      h1: H,
      lintel: false,
      geometry,
      materials,
      at: { x: mid.x - (nIn.x * t) / 2, y: mid.y - (nIn.y * t) / 2 },
      rotY: Math.atan2(d.y, d.x),
    },
  ];
}

interface Skirting {
  key: string;
  p: [number, number, number];
  s: [number, number, number];
}

interface BuiltWall {
  wall: WallDef;
  pieces: BuiltPiece[];
  skirting: Skirting[];
  center: { x: number; y: number };
  rooms: Set<RoomId>;
}

const SKIRT_H = 0.08;
const SKIRT_T = 0.013;

/** Rodapié blanco en las caras pintadas que llegan al suelo (los baños van alicatados y no llevan). */
function buildSkirting(home: HomeData, wall: WallDef): Skirting[] {
  if (wall.line) return [];
  const out: Skirting[] = [];
  const eps = 0.04;
  splitWall(wall).forEach((p) => {
    if (p.h0 > 0.01) return;
    const r = p.rect;
    const y = SKIRT_H / 2;
    const side = (key: string, horizontal: boolean, at: number, dir: 1 | -1, from: number, to: number) => {
      // Se recorre la cara a trozos: un mismo muro puede dar a varias estancias.
      const n = Math.max(1, Math.round((to - from) / 0.1));
      const step = (to - from) / n;
      let start: number | null = null;
      for (let i = 0; i <= n; i++) {
        const c = from + step * (i + 0.5);
        const id = i < n ? (horizontal ? roomAt(home, c, at + dir * eps) : roomAt(home, at + dir * eps, c)) : null;
        const painted = !!id && home.rooms[id].walls === 'paint' && !home.rooms[id].outdoor;
        if (painted && start === null) start = from + step * i;
        if (!painted && start !== null) {
          const end = from + step * i;
          const mid = (start + end) / 2;
          const off = at + (dir * SKIRT_T) / 2;
          out.push({ key: `${p.key}-${key}-${i}`, p: horizontal ? [mid, y, -off] : [off, y, -mid], s: horizontal ? [end - start, SKIRT_H, SKIRT_T] : [SKIRT_T, SKIRT_H, end - start] });
          start = null;
        }
      }
    };
    side('s', true, r.y0, -1, r.x0, r.x1);
    side('n', true, r.y1, 1, r.x0, r.x1);
    side('w', false, r.x0, -1, r.y0, r.y1);
    side('e', false, r.x1, 1, r.y0, r.y1);
  });
  return out;
}

function buildWalls(home: HomeData, mats: Mats): BuiltWall[] {
  const all: WallDef[] = [...home.walls, ...home.pillars.map((rect, i) => ({ id: `pilar-${i + 1}`, rect }))];
  const eps = 0.04;
  return all.map((wall) => {
    const pieces: BuiltPiece[] = wall.line ? buildLineWall(home, wall, mats) : splitWall(wall).map((p) => {
      const r = p.rect;
      const c = rectCenter(r);
      const keys: FaceKey[] = [
        faceFinish(home, r.x1 + eps, r.y0, r.x1 + eps, r.y1, wall.exterior), // +x
        faceFinish(home, r.x0 - eps, r.y0, r.x0 - eps, r.y1, wall.exterior), // −x
        p.h1 >= H - 1e-3 ? 'cap' : 'paint', // +y (arriba)
        'paint', // −y (abajo)
        faceFinish(home, r.x0, r.y0 - eps, r.x1, r.y0 - eps, wall.exterior), // +z mundo = −y plano
        faceFinish(home, r.x0, r.y1 + eps, r.x1, r.y1 + eps, wall.exterior), // −z mundo = +y plano
      ];
      // Cara inferior de un dintel dentro de un baño: piedra.
      if (p.lintel && (keys[0] === 'stone' || keys[1] === 'stone' || keys[4] === 'stone' || keys[5] === 'stone')) keys[3] = 'stone';
      const { geometry, materials } = faceBox(r.x1 - r.x0, p.h1 - p.h0, r.y1 - r.y0, keys, mats);
      return { ...p, geometry, materials, at: c, rotY: 0 };
    });
    const rooms = new Set<RoomId>();
    for (const [id, g] of Object.entries(home.rooms)) if (g.rects.some((rr) => rectsOverlap(rr, wall.rect, 0.12))) rooms.add(id);
    return { wall, pieces, skirting: buildSkirting(home, wall), center: rectCenter(wall.rect), rooms };
  });
}

export function Walls() {
  const mats = getMats();
  const home = useHome();
  const built = useMemo(() => buildWalls(home, mats), [home, mats]);
  const groupRefs = useRef<(THREE.Group | null)[]>([]);
  const openingRefs = useRef<(THREE.Group | null)[]>([]);
  const tops = useRef<number[]>(built.map(() => H));
  const controls = useThree((s) => s.controls) as unknown as { getTarget?: (v: THREE.Vector3) => THREE.Vector3 } | null;
  const camera = useThree((s) => s.camera);
  const target = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    const s = useStore.getState();
    if (controls?.getTarget) controls.getTarget(target);
    const cam = camera.position;
    // Dirección horizontal (en el plano) desde el objetivo hacia la cámara.
    let vx = cam.x - target.x;
    let vy = -cam.z - -target.z;
    const len = Math.hypot(vx, vy) || 1;
    vx /= len;
    vy /= len;
    const insideView = cam.y < 2.3;
    // Radio de interés: la estancia enfocada o toda la vivienda.
    let radius = 99;
    if (s.selectedRoom) {
      const b = roomBounds(home, s.selectedRoom);
      radius = Math.hypot(b.x1 - b.x0, b.y1 - b.y0) / 2 + 0.8;
    }
    const tx = target.x;
    const ty = -target.z;
    const k = 1 - Math.exp(-dt * 7);
    built.forEach((bw, i) => {
      const group = groupRefs.current[i];
      if (!group) return;
      const hidden = s.isolate && s.selectedRoom && s.mode === 'dollhouse' && !bw.rooms.has(s.selectedRoom);
      group.visible = !hidden;
      if (hidden) {
        wallTops.set(bw.wall.id, -1);
        return;
      }
      let want = H;
      if (s.mode === 'dollhouse' && !insideView) {
        if (s.wallMode === 'cut') want = CUT_H;
        else if (s.wallMode === 'auto') {
          // Punto del muro más cercano al objetivo: se recorta si está del lado de la cámara
          // y cerca del eje de visión (así los muros largos de fachada también se recortan).
          const r = bw.wall.rect;
          const px = Math.max(r.x0, Math.min(tx, r.x1)) - tx;
          const py = Math.max(r.y0, Math.min(ty, r.y1)) - ty;
          const along = px * vx + py * vy;
          const lateral = Math.abs(px * vy - py * vx);
          if (along > 0.3 && lateral < radius) want = CUT_H;
        }
      }
      const top = (tops.current[i] += (want - tops.current[i]) * k);
      wallTops.set(bw.wall.id, top);
      group.children.forEach((child, pi) => {
        const p = bw.pieces[pi];
        if (!p) return;
        const visTop = Math.min(p.h1, top);
        if (visTop <= p.h0 + 0.002) {
          child.visible = false;
          return;
        }
        child.visible = true;
        const f = (visTop - p.h0) / (p.h1 - p.h0);
        child.scale.y = f;
        child.position.y = p.h0 + (visTop - p.h0) / 2;
      });
      const og = openingRefs.current[i];
      if (og) og.visible = top > H - 0.05;
    });
  });

  return (
    <group name="muros">
      {built.map((bw, i) => (
        <group key={bw.wall.id}>
          <group ref={(g) => (groupRefs.current[i] = g)}>
            {bw.pieces.map((p) => (
              <mesh
                key={p.key}
                geometry={p.geometry}
                material={p.materials}
                position={[p.at.x, (p.h0 + p.h1) / 2, -p.at.y]}
                rotation={[0, p.rotY, 0]}
                castShadow
                receiveShadow
              />
            ))}
            {/* Siempre después de las piezas: el recorte animado recorre los primeros hijos del grupo */}
            {bw.skirting.map((k) => (
              <B key={k.key} p={k.p} s={k.s} m={mats.lacado} shadow={false} />
            ))}
          </group>
          <group ref={(g) => (openingRefs.current[i] = g)}>
            {(bw.wall.openings ?? []).map((o) => (
              <OpeningView key={o.id} wall={bw.wall} o={o} />
            ))}
          </group>
        </group>
      ))}
    </group>
  );
}

// ── Suelos ───────────────────────────────────────────────────────────────

function Plane({ r, y, material, onClick, receive = true }: { r: Rect; y: number; material: THREE.Material; onClick?: (e: ThreeEvent<MouseEvent>) => void; receive?: boolean }) {
  const c = rectCenter(r);
  return (
    <mesh position={[c.x, y, -c.y]} rotation={[-Math.PI / 2, 0, 0]} scale={[r.x1 - r.x0, r.y1 - r.y0, 1]} material={material} receiveShadow={receive} onClick={onClick}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
}

/** Polígono horizontal (suelo o techo) recortado por un muro oblicuo. */
function PolyPlane({ poly, y, material, down = false, onClick, receive = true }: { poly: Poly; y: number; material: THREE.Material; down?: boolean; onClick?: (e: ThreeEvent<MouseEvent>) => void; receive?: boolean }) {
  const geometry = useMemo(() => new THREE.ShapeGeometry(new THREE.Shape(poly.map(([x, py]) => new THREE.Vector2(x, down ? -py : py)))), [poly, down]);
  return <mesh geometry={geometry} position={[0, y, 0]} rotation={[down ? Math.PI / 2 : -Math.PI / 2, 0, 0]} material={material} receiveShadow={receive} castShadow={down} onClick={onClick} />;
}

/** Suelo o techo de un rectángulo de estancia, recortado si lo cruza un muro oblicuo. */
function RoomPlane({ home, r, y, material, down = false, onClick, receive = true }: { home: HomeData; r: Rect; y: number; material: THREE.Material; down?: boolean; onClick?: (e: ThreeEvent<MouseEvent>) => void; receive?: boolean }) {
  const poly = useMemo(() => clipRect(home, r, 'interior'), [home, r]);
  if (poly) return <PolyPlane poly={poly} y={y} material={material} down={down} onClick={onClick} receive={receive} />;
  if (down) {
    const c = rectCenter(r);
    return (
      <mesh position={[c.x, y, -c.y]} rotation={[Math.PI / 2, 0, 0]} scale={[r.x1 - r.x0, r.y1 - r.y0, 1]} material={material} castShadow>
        <planeGeometry args={[1, 1]} />
      </mesh>
    );
  }
  return <Plane r={r} y={y} material={material} onClick={onClick} receive={receive} />;
}

export function Floors() {
  const mats = getMats();
  const selectRoom = useStore((s) => s.selectRoom);
  const isolate = useStore((s) => s.isolate);
  const selected = useStore((s) => s.selectedRoom);
  const mode = useStore((s) => s.mode);
  const home = useHome();
  const thresholds = useMemo(
    () =>
      home.walls.flatMap((w) =>
        (w.openings ?? []).filter(isPassable).map((o) => ({ id: o.id, r: openingRect(w, o), outdoor: o.kind === 'slider' || o.kind === 'entry' })),
      ),
    [home],
  );
  const click = (id: RoomId) => (e: ThreeEvent<MouseEvent>) => {
    if (mode !== 'dollhouse' || e.delta > 6) return;
    e.stopPropagation();
    selectRoom(id);
  };
  return (
    <group name="suelos">
      {Object.entries(home.rooms).map(([id, g]) => {
        const visible = !(isolate && selected && mode === 'dollhouse' && selected !== id);
        return (
          <group key={id} visible={visible}>
            {g.rects.map((r, i) => (
              <RoomPlane key={i} home={home} r={r} y={0.001} material={g.floor === 'oak' ? mats.roble : mats.sueloTerraza} onClick={click(id)} />
            ))}
          </group>
        );
      })}
      {thresholds.map((t) => (
        <Plane key={t.id} r={t.r} y={0.002} material={t.outdoor ? mats.encimera : mats.roble} />
      ))}
      <RoomHighlight />
    </group>
  );
}

function RoomHighlight() {
  const mats = getMats();
  const ref = useRef<THREE.Group>(null);
  const selected = useStore((s) => s.selectedRoom);
  const home = useHome();
  useFrame((_, dt) => {
    const s = useStore.getState();
    const want = s.mode === 'dollhouse' && s.selectedRoom && !s.isolate ? 0.16 : 0;
    mats.highlight.opacity += (want - mats.highlight.opacity) * (1 - Math.exp(-dt * 6));
    if (ref.current) ref.current.visible = mats.highlight.opacity > 0.005;
  });
  if (!selected || !home.rooms[selected]) return null;
  return (
    <group ref={ref}>
      {home.rooms[selected].rects.map((r, i) => (
        <RoomPlane key={i} home={home} r={r} y={0.006} material={mats.highlight} receive={false} />
      ))}
    </group>
  );
}

// ── Techos, forjados y edificio ──────────────────────────────────────────

function Slab({ r, y0, y1, bottom, rest }: { r: Rect; y0: number; y1: number; bottom: THREE.Material; rest: THREE.Material }) {
  const home = useHome();
  const c = rectCenter(r);
  const materials = useMemo(() => [rest, rest, rest, bottom, rest, rest], [bottom, rest]);
  // Forjado cortado por la cara exterior de un muro oblicuo: prisma extruido.
  const poly = useMemo(() => clipRect(home, r, 'exterior'), [home, r]);
  const extruded = useMemo(
    () => (poly ? new THREE.ExtrudeGeometry(new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x, y))), { depth: y1 - y0, bevelEnabled: false }) : null),
    [poly, y0, y1],
  );
  if (poly && extruded)
    return (
      <group>
        <mesh geometry={extruded} material={rest} position={[0, y0, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow />
        {bottom !== rest && <PolyPlane poly={poly} y={y0 - 0.0015} material={bottom} down />}
      </group>
    );
  return (
    <mesh geometry={UNIT_BOX} material={materials} position={[c.x, (y0 + y1) / 2, -c.y]} scale={[r.x1 - r.x0, y1 - y0, r.y1 - r.y0]} castShadow receiveShadow />
  );
}

export function Ceilings() {
  const mats = getMats();
  const wanted = useStore((s) => s.showCeiling);
  // En las vistas desde dentro de una estancia, el techo se pone solo.
  const [inside, setInside] = useState(false);
  useFrame(({ camera }) => {
    const now = camera.position.y < 2.3;
    if (now !== inside) setInside(now);
  });
  const showCeiling = wanted || inside;
  const isolate = useStore((s) => s.isolate);
  const selected = useStore((s) => s.selectedRoom);
  const mode = useStore((s) => s.mode);
  const home = useHome();
  if (!showCeiling) return null;
  const onlyRoom = isolate && selected && mode === 'dollhouse' ? selected : null;
  return (
    <group name="techos">
      {!onlyRoom && [...home.footprint, ...home.extraSlabs].map((r, i) => <Slab key={i} r={r} y0={H} y1={H + 0.28} bottom={mats.ceiling} rest={mats.concrete} />)}
      {Object.entries(home.rooms).filter(([id, g]) => g.ceiling < H - 1e-3 || id === onlyRoom).map(([id, g]) =>
        g.rects.map((r, i) => <RoomPlane key={`${id}-${i}`} home={home} r={r} y={g.ceiling} material={mats.ceiling} down />),
      )}
      <Downlights />
    </group>
  );
}

/** Downlights empotrados: un único InstancedMesh para todos. */
function Downlights() {
  const mats = getMats();
  const home = useHome();
  const points = useMemo(
    () => home.roomInfo.flatMap((room) => room.downlights.map(([x, y]) => ({ x, y, h: home.rooms[room.id]?.ceiling ?? H }))),
    [home],
  );
  const geo = useMemo(() => new THREE.CylinderGeometry(0.045, 0.045, 0.012, 20), []);
  return (
    <instancedMesh
      ref={(m) => {
        if (!m) return;
        const o = new THREE.Object3D();
        points.forEach((p, i) => {
          o.position.set(p.x, p.h - 0.006, -p.y);
          o.updateMatrix();
          m.setMatrixAt(i, o.matrix);
        });
        m.instanceMatrix.needsUpdate = true;
      }}
      args={[geo, mats.downlight, points.length]}
      frustumCulled={false}
    />
  );
}

export function Structure() {
  const mats = getMats();
  const home = useHome();
  return (
    <group name="estructura">
      {[...home.footprint, ...home.extraSlabs].map((r, i) => (
        <Slab key={i} r={r} y0={-HEIGHTS.slab} y1={0} bottom={mats.concrete} rest={mats.concrete} />
      ))}
      {home.landing && <Slab r={home.landing} y0={-HEIGHTS.slab} y1={-0.005} bottom={mats.concrete} rest={mats.concrete} />}
      {/* Volumen del edificio bajo la vivienda (solo contexto) */}
      {home.footprint.map((r, i) => (
        <Slab key={`b${i}`} r={r} y0={-home.aboveStreet} y1={-HEIGHTS.slab} bottom={mats.fachada} rest={mats.fachada} />
      ))}
      {home.railings.length > 0 && <Railing railings={home.railings} />}
    </group>
  );
}

/** Barandilla de barrotes negros (instanciados). */
function Railing({ railings }: { railings: Rect[] }) {
  const mats = getMats();
  const bars = useMemo(() => {
    const out: [number, number][] = [];
    for (const r of railings) {
      const alongX = r.x1 - r.x0 > r.y1 - r.y0;
      const len = alongX ? r.x1 - r.x0 : r.y1 - r.y0;
      const n = Math.floor(len / 0.11);
      for (let i = 0; i <= n; i++) {
        const t = (i / n) * len;
        out.push(alongX ? [r.x0 + t, (r.y0 + r.y1) / 2] : [(r.x0 + r.x1) / 2, r.y0 + t]);
      }
    }
    return out;
  }, [railings]);
  const hr = HEIGHTS.railing;
  return (
    <group name="barandilla">
      <instancedMesh
        args={[UNIT_BOX, mats.metalNegro, bars.length]}
        castShadow
        ref={(m) => {
          if (!m) return;
          const o = new THREE.Object3D();
          bars.forEach(([x, y], i) => {
            o.position.set(x, hr / 2, -y);
            o.scale.set(0.016, hr, 0.016);
            o.updateMatrix();
            m.setMatrixAt(i, o.matrix);
          });
          m.instanceMatrix.needsUpdate = true;
        }}
      />
      {railings.map((r, i) => {
        const c = rectCenter(r);
        return (
          <group key={i}>
            <mesh geometry={UNIT_BOX} material={mats.metalNegro} position={[c.x, hr, -c.y]} scale={[r.x1 - r.x0 + 0.02, 0.04, r.y1 - r.y0 + 0.02]} castShadow />
            <mesh geometry={UNIT_BOX} material={mats.metalNegro} position={[c.x, 0.06, -c.y]} scale={[r.x1 - r.x0, 0.03, r.y1 - r.y0]} castShadow />
          </group>
        );
      })}
    </group>
  );
}
