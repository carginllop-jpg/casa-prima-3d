import { Component, Suspense, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { arrange } from '../lib/arrange';
import { onWall } from '../lib/geometry';
import { wallTops } from './Architecture';
import type { ModelRef, Placement } from '../data/types';
import { HEIGHTS } from '../data/common';
import { useStore } from '../state/store';
import { useHome } from '../state/home';
import { Placed } from './parts';
import {
  Artwork,
  Bookshelf,
  CoatHooks,
  Console,
  CoffeeTable,
  Curtains,
  DiningChair,
  DiningTable,
  FloorLamp,
  FrameTv,
  HangingPlant,
  Pendant,
  Plant,
  RecordCabinet,
  RoundMirror,
  Rug,
  SideTable,
  Sofa,
  TableLamp,
  TvUnit,
} from './models/living';
import {
  AcSplit,
  AerOutdoor,
  Bathtub,
  Bed,
  Bench,
  BistroChair,
  BistroTable,
  LoungeChair,
  Nightstand,
  OliveTree,
  Planter,
  Sconce,
  Shower,
  StorageBlock,
  Toilet,
  TowelRail,
  Vanity,
  Wardrobe,
  Washer,
  WineLedge,
  BarStool,
  OpenCloset,
  Pouf,
  TowelHooks,
  BathMat,
} from './models/rooms';
import { Desk, DoubleDesk, OfficeChair, RollerBlind } from './models/office';
import { Candle, FlipClock, GalleryArt, RingLamp, ShoeCabinet, Sideboard, Speaker, TrackLight, Typewriter, WallLight, WallShelf, WallSpot, Lantern, SlatPanel, StringLights } from './models/decor';
import { WallBed } from './models/WallBed';
import { Kitchen } from './models/Kitchen';

/** Catálogo: tipo de objeto → modelo provisional. */
function Procedural({ p, ceiling }: { p: Placement; ceiling: number }) {
  const props = { w: p.w, d: p.d, h: p.h, variant: p.variant };
  switch (p.type) {
    case 'sofa': return <Sofa {...props} />;
    case 'coffeeTable': return <CoffeeTable {...props} />;
    case 'tvUnit': return <TvUnit {...props} />;
    case 'sideTable': return <SideTable />;
    case 'tableLamp': return <TableLamp />;
    case 'floorLamp': return <FloorLamp variant={p.variant} />;
    case 'bookshelf': return <Bookshelf {...props} />;
    case 'diningTable': return <DiningTable w={p.w} d={p.d} variant={p.variant} />;
    case 'diningChair': return <DiningChair />;
    case 'pendant': return <Pendant ceiling={ceiling} variant={p.variant} />;
    case 'desk': return <Desk {...props} />;
    case 'doubleDesk': return <DoubleDesk {...props} />;
    case 'wallBed': return <WallBed {...props} />;
    case 'rollerBlind': return <RollerBlind w={p.w} h={p.h} variant={p.variant} />;
    case 'officeChair': return <OfficeChair />;
    case 'washer': return <Washer {...props} />;
    case 'wineLedge': return <WineLedge {...props} />;
    case 'barStool': return <BarStool />;
    case 'openCloset': return <OpenCloset {...props} />;
    case 'pouf': return <Pouf />;
    case 'rug': return <Rug {...props} />;
    case 'curtains': return <Curtains w={p.w} h={p.h} variant={p.variant} ceiling={ceiling} />;
    case 'artwork': return <Artwork {...props} frame={p.frame} />;
    case 'frameTv': return <FrameTv w={p.w} h={p.h} />;
    case 'recordCabinet': return <RecordCabinet {...props} />;
    case 'speaker': return <Speaker {...props} />;
    case 'candle': return <Candle w={p.w} h={p.h} />;
    case 'ringLamp': return <RingLamp w={p.w} h={p.h} />;
    case 'wallShelf': return <WallShelf {...props} />;
    case 'galleryArt': return <GalleryArt w={p.w} h={p.h} variant={p.variant} beam={ceiling - 0.14 - (p.z ?? 1.5)} />;
    case 'trackLight': return <TrackLight w={p.w} right={p.variant === 'alterno' ? 'alterno' : Number(p.variant ?? 0)} ceiling={ceiling} />;
    case 'slatPanel': return <SlatPanel w={p.w} h={p.h} />;
    case 'stringLights': return <StringLights w={p.w} ceiling={ceiling} />;
    case 'lantern': return <Lantern w={p.w} h={p.h} />;
    case 'sideboard': return <Sideboard {...props} />;
    case 'flipClock': return <FlipClock w={p.w} h={p.h} />;
    case 'shoeCabinet': return <ShoeCabinet {...props} />;
    case 'typewriter': return <Typewriter />;
    case 'console': return <Console {...props} />;
    case 'roundMirror': return <RoundMirror w={p.w} variant={p.variant} />;
    case 'coatHooks': return <CoatHooks w={p.w} />;
    case 'plant': return <Plant variant={p.variant} id={p.id} />;
    case 'hangingPlant': return <HangingPlant ceiling={ceiling} id={p.id} />;
    case 'bed': return <Bed {...props} />;
    case 'nightstand': return <Nightstand {...props} />;
    case 'loungeChair': return <LoungeChair {...props} />;
    case 'wardrobe': return <Wardrobe {...props} />;
    case 'storageBlock': return <StorageBlock {...props} />;
    case 'vanity': return <Vanity {...props} />;
    case 'toilet': return <Toilet d={p.d} />;
    case 'shower': return <Shower {...props} />;
    case 'bathtub': return <Bathtub {...props} />;
    case 'towelRail': return <TowelRail w={p.w} />;
    case 'towelHooks': return <TowelHooks w={p.w} />;
    case 'bathMat': return <BathMat w={p.w} d={p.d} />;
    case 'aerOutdoor': return <AerOutdoor {...props} />;
    case 'bistroTable': return <BistroTable w={p.w} />;
    case 'bistroChair': return <BistroChair />;
    case 'bench': return <Bench {...props} />;
    case 'planter': return <Planter {...props} />;
    case 'oliveTree': return <OliveTree />;
    case 'sconce': return p.variant === 'doble' ? <WallLight z={p.z} /> : p.variant === 'foco' ? <WallSpot z={p.z} /> : <Sconce />;
    case 'acSplit': return <AcSplit w={p.w} d={p.d} />;
    default:
      return null;
  }
}

/** Carga diferida de un .glb (opcional). Si falla, se mantiene el modelo provisional. */
function GltfModel({ model }: { model: ModelRef }) {
  const { scene } = useGLTF(model.url, false, true);
  const clone = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return c;
  }, [scene]);
  return <primitive object={clone} scale={model.scale ?? 1} rotation={[0, model.rotationY ?? 0, 0]} position={model.offset ?? [0, 0, 0]} />;
}

class ModelBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    console.warn('No se pudo cargar un modelo glTF; se usa el provisional.', err);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function Item({ p }: { p: Placement }) {
  const home = useHome();
  // Altura de montaje: cuadros, apliques y también objetos apoyados en encimeras o estantes.
  const z = p.z ?? 0;
  const fallback = <Procedural p={p} ceiling={home.rooms[p.room]?.ceiling ?? HEIGHTS.ceiling} />;
  // Objetos colgados en un muro: se ocultan si el muro está recortado por debajo de ellos.
  const wallId = useMemo(() => (p.mount === 'wall' ? home.walls.find((w) => onWall(w, p.x, p.y, 0.03))?.id ?? null : null), [home, p]);
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!wallId || !group.current) return;
    const top = wallTops.get(wallId) ?? HEIGHTS.ceiling;
    const itemTop = p.type === 'curtains' ? (p.h ?? 2.3) : z + (p.h ?? 0.12) / 2;
    group.current.visible = top >= HEIGHTS.ceiling - 0.05 || itemTop <= top + 0.02;
  });
  return (
    <group ref={group}>
    <Placed x={p.x} y={p.y} z={z} rot={p.rot}>
      {p.model ? (
        <ModelBoundary fallback={fallback}>
          <Suspense fallback={fallback}>
            <GltfModel model={p.model} />
          </Suspense>
        </ModelBoundary>
      ) : (
        fallback
      )}
    </Placed>
    </group>
  );
}

export function Furniture() {
  const showFurniture = useStore((s) => s.showFurniture);
  const isolate = useStore((s) => s.isolate);
  const selected = useStore((s) => s.selectedRoom);
  const mode = useStore((s) => s.mode);
  const home = useHome();
  const only = isolate && selected && mode === 'dollhouse' ? selected : null;
  const bedOpen = useStore((s) => s.bedOpen);
  const furniture = useMemo(() => arrange(home.furniture, bedOpen), [home, bedOpen]);
  const visible = (p: Placement) => !only || p.room === only;
  return (
    <group name="mobiliario">
      {home.fixtures.filter(visible).map((p) => (
        <Item key={p.id} p={p} />
      ))}
      {(!only || only === 'cocina') && <Kitchen />}
      {showFurniture &&
        furniture.filter(visible).map((p) => (
          <Item key={p.id} p={p} />
        ))}
    </group>
  );
}
