import * as THREE from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CameraControls } from '@react-three/drei';
import CameraControlsImpl from 'camera-controls';
import { HEIGHTS } from '../data/common';
import { roomInfo } from '../data/homes';
import type { HomeData, RoomId } from '../data/types';
import { boundsOf, buildCollisionWorld, resolveMove, roomAt, roomBounds, type CollisionWorld } from '../lib/geometry';
import { isMoveKey, isTypingTarget, walkInput } from '../lib/input';
import { prefersReducedMotion } from '../lib/webgl';
import { useStore, type CameraRequest } from '../state/store';
import { arrange } from '../lib/arrange';
import { useHome } from '../state/home';

const { ACTION } = CameraControlsImpl;
const EYE = HEIGHTS.eye;
const WALK_DIST = 0.05;
const RADIUS = 0.2;
const FOV_DOLLHOUSE = 38;
const FOV_WALK = 68;
/** Vistas desde dentro de una estancia: las habitaciones son estrechas y piden más ángulo. */
const FOV_INSIDE = 58;

type Look = { pos: THREE.Vector3; target: THREE.Vector3 };

const w = (x: number, y: number, h: number) => new THREE.Vector3(x, h, -y);

/**
 * Vista general isométrica. La casa es larga y estrecha: en vertical (móvil) el lado largo sube por la
 * pantalla, visto desde la terraza; en horizontal, cruza la pantalla, visto desde el lado de la entrada.
 */
function homeView(home: HomeData, aspect: number): Look {
  const rects = [...home.footprint, ...home.extraSlabs];
  const b = boundsOf(rects);
  const portrait = aspect < 1;
  const dir = (portrait ? new THREE.Vector3(-0.2, 1.35, 0.5) : new THREE.Vector3(-0.72, 1.4, 0.3)).normalize();
  const points = rects.flatMap((r) => [r.x0, r.x1].flatMap((x) => [r.y0, r.y1].flatMap((y) => [w(x, y, 0), w(x, y, 2.5)])));
  // Ejes de la cámara mirando a lo largo de −dir.
  const right = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
  const up = dir.clone().cross(right).normalize();
  // Margen para la barra superior y la de herramientas.
  const tanV = Math.tan((FOV_DOLLHOUSE * Math.PI) / 360) * (portrait ? 0.76 : 0.84);
  const tanH = Math.tan((FOV_DOLLHOUSE * Math.PI) / 360) * aspect * (portrait ? 0.94 : 0.9);
  const target = w((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 0.6);
  let dist = 0;
  // Dos pasadas: se centra lo que se ve y se recalcula la distancia.
  for (let pass = 0; pass < 6; pass++) {
    dist = 0;
    for (const p of points) {
      const q = p.clone().sub(target);
      const depth = q.dot(dir);
      dist = Math.max(dist, depth + Math.abs(q.dot(up)) / tanV, depth + Math.abs(q.dot(right)) / tanH);
    }
    let [u0, u1, v0, v1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const p of points) {
      const q = p.clone().sub(target);
      const k = 1 / (dist - q.dot(dir));
      u0 = Math.min(u0, q.dot(right) * k);
      u1 = Math.max(u1, q.dot(right) * k);
      v0 = Math.min(v0, q.dot(up) * k);
      v1 = Math.max(v1, q.dot(up) * k);
    }
    target.addScaledVector(right, ((u0 + u1) / 2) * dist).addScaledVector(up, ((v0 + v1) / 2) * dist);
    // El objetivo vuelve a la altura de la casa, sobre el eje de visión.
    target.addScaledVector(dir, (0.6 - target.y) / dir.y);
  }
  return { target, pos: target.clone().addScaledVector(dir, dist) };
}

/** Vista de una estancia: índice 0 = isométrica, 1 = cenital, 2+ = vistas definidas en rooms.ts. */
function roomView(home: HomeData, room: RoomId, index: number, aspect: number): Look {
  const b = roomBounds(home, room);
  const size = Math.max(b.x1 - b.x0, b.y1 - b.y0);
  const cx = (b.x0 + b.x1) / 2;
  const cy = (b.y0 + b.y1) / 2;
  const k = aspect < 1 ? 1 / Math.pow(aspect, 0.75) : 1;
  const dist = (3.4 + size * 1.1) * k;
  const info = roomInfo(home, room);
  if (!info) return homeView(home, aspect);
  if (index >= 2 && info.views[index - 2]) {
    const v = info.views[index - 2];
    return { pos: w(v.pos[0], v.pos[1], v.pos[2]), target: w(v.look[0], v.look[1], v.look[2]) };
  }
  const target = w(cx, cy, 0.5);
  if (index === 1) return { target, pos: target.clone().add(new THREE.Vector3(0, dist * 1.15, 0.01)) };
  const [fx, fy] = info.isoFrom ?? [-0.55, -0.8];
  const len = Math.hypot(fx, fy) || 1;
  // Plano (fx, fy) → mundo (fx, ·, −fy); elevación ≈ 47º.
  const dir = new THREE.Vector3((fx / len) * 0.97, 1.05, (-fy / len) * 0.97).normalize();
  return { target, pos: target.clone().addScaledVector(dir, dist) };
}

function walkSpawn(home: HomeData, room: RoomId): Look {
  const sp = (roomInfo(home, room) ?? roomInfo(home, home.startRoom)!).walk;
  const eye = w(sp.pos[0], sp.pos[1], EYE);
  const look = w(sp.look[0], sp.look[1], EYE);
  const dir = look.clone().sub(eye).setY(0).normalize();
  return { target: eye, pos: eye.clone().addScaledVector(dir, -WALK_DIST) };
}

function setDollhouseInput(c: CameraControlsImpl) {
  c.mouseButtons.left = ACTION.ROTATE;
  c.mouseButtons.right = ACTION.TRUCK;
  c.mouseButtons.middle = ACTION.DOLLY;
  c.mouseButtons.wheel = ACTION.DOLLY;
  c.touches.one = ACTION.TOUCH_ROTATE;
  c.touches.two = ACTION.TOUCH_DOLLY_TRUCK;
  c.touches.three = ACTION.TOUCH_TRUCK;
  c.azimuthRotateSpeed = 1;
  c.polarRotateSpeed = 1;
  c.dollyToCursor = true;
}

function setWalkInput(c: CameraControlsImpl) {
  c.mouseButtons.left = ACTION.ROTATE;
  c.mouseButtons.right = ACTION.ROTATE;
  c.mouseButtons.middle = ACTION.NONE;
  c.mouseButtons.wheel = ACTION.NONE;
  c.touches.one = ACTION.TOUCH_ROTATE;
  c.touches.two = ACTION.NONE;
  c.touches.three = ACTION.NONE;
  // Velocidades negativas: se "agarra" la escena, como en las visitas virtuales.
  c.azimuthRotateSpeed = -0.35;
  c.polarRotateSpeed = -0.35;
  c.dollyToCursor = false;
}

function relaxLimits(c: CameraControlsImpl) {
  c.minDistance = 0.01;
  c.maxDistance = 90;
  c.minPolarAngle = 0.01;
  c.maxPolarAngle = Math.PI - 0.01;
  c.setBoundary();
}

function dollhouseLimits(c: CameraControlsImpl, home: HomeData) {
  const b = boundsOf(home.footprint);
  c.minDistance = 1.2;
  c.maxDistance = 75;
  c.minPolarAngle = 0.02;
  c.maxPolarAngle = Math.PI / 2 - 0.04;
  c.setBoundary(new THREE.Box3(new THREE.Vector3(b.x0 - 4, -1, -b.y1 - 4), new THREE.Vector3(b.x1 + 4, 5, -b.y0 + 4)));
}

function walkLimits(c: CameraControlsImpl) {
  c.minDistance = WALK_DIST;
  c.maxDistance = WALK_DIST;
  c.minPolarAngle = Math.PI / 2 - 0.9;
  c.maxPolarAngle = Math.PI / 2 + 0.9;
}

export function CameraRig() {
  const ref = useRef<CameraControlsImpl>(null);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const mode = useStore((s) => s.mode);
  const request = useStore((s) => s.cameraRequest);
  const showFurniture = useStore((s) => s.showFurniture);
  const transitioning = useRef(false);
  const lastPose = useRef(0);
  const reduced = useMemo(() => prefersReducedMotion(), []);
  const home = useHome();
  const bedOpen = useStore((s) => s.bedOpen);
  const world = useRef<CollisionWorld>(buildCollisionWorld(home, home.furniture));

  useEffect(() => {
    world.current = buildCollisionWorld(home, showFurniture ? arrange(home.furniture, bedOpen) : []);
  }, [home, showFurniture, bedOpen]);

  // Aplica cada petición de cámara (selección de estancia, vista, reinicio, cambio de modo).
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const aspect = size.width / Math.max(1, size.height);
    const req: CameraRequest = request;
    const smooth = !reduced;
    c.smoothTime = reduced ? 0.05 : 0.55;
    let look: Look;
    if (mode === 'walk') {
      const room = req.kind === 'home' ? home.startRoom : req.room;
      look = walkSpawn(home, room);
    } else if (req.kind === 'home') look = homeView(home, aspect);
    else look = roomView(home, req.room, req.kind === 'view' ? req.index : 0, aspect);

    transitioning.current = true;
    relaxLimits(c);
    if (mode === 'walk') setWalkInput(c);
    else setDollhouseInput(c);
    let cancelled = false;
    c.setLookAt(look.pos.x, look.pos.y, look.pos.z, look.target.x, look.target.y, look.target.z, smooth).then(() => {
      if (cancelled) return;
      transitioning.current = false;
      c.smoothTime = mode === 'walk' ? 0.12 : 0.3;
      if (mode === 'walk') walkLimits(c);
      else dollhouseLimits(c, home);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request, mode]);

  // Teclado
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      const s = useStore.getState();
      const c = ref.current;
      if (s.mode === 'walk' && isMoveKey(e.code)) {
        walkInput.keys.add(e.code);
        e.preventDefault();
        return;
      }
      if (s.mode === 'dollhouse' && c) {
        const step = 0.3;
        if (e.code === 'ArrowLeft') c.rotate(step, 0, true);
        else if (e.code === 'ArrowRight') c.rotate(-step, 0, true);
        else if (e.code === 'ArrowUp') c.rotate(0, -step * 0.6, true);
        else if (e.code === 'ArrowDown') c.rotate(0, step * 0.6, true);
        else if (e.key === '+' || e.code === 'NumpadAdd' || e.code === 'Equal') c.dolly(1.5, true);
        else if (e.key === '-' || e.code === 'NumpadSubtract' || e.code === 'Minus') c.dolly(-1.5, true);
        else return;
        e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => walkInput.keys.delete(e.code);
    const blur = () => walkInput.keys.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, []);

  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dtRaw) => {
    const c = ref.current;
    if (!c) return;
    const dt = Math.min(dtRaw, 0.1);
    const s = useStore.getState();

    // Campo de visión: más abierto a pie y en las vistas interiores.
    const fovTarget = s.mode === 'walk' ? FOV_WALK : camera.position.y < 2.3 ? FOV_INSIDE : FOV_DOLLHOUSE;
    if (Math.abs(camera.fov - fovTarget) > 0.05) {
      camera.fov += (fovTarget - camera.fov) * (1 - Math.exp(-dt * 4));
      camera.updateProjectionMatrix();
    }

    if (s.mode !== 'walk') return;
    c.getTarget(tmp);

    if (!transitioning.current) {
      const k = walkInput.keys;
      const fwd = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) + walkInput.joyY;
      const strafe = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0) + walkInput.joyX;
      const turn = (k.has('ArrowLeft') || k.has('KeyQ') ? 1 : 0) - (k.has('ArrowRight') || k.has('KeyE') ? 1 : 0) + walkInput.turn;
      if (turn !== 0) c.rotate(turn * 1.6 * dt, 0, false);
      if (fwd !== 0 || strafe !== 0) {
        const run = k.has('ShiftLeft') || k.has('ShiftRight');
        const speed = (run ? 2.4 : 1.35) * dt;
        const th = c.azimuthAngle;
        const fx = -Math.sin(th);
        const fz = -Math.cos(th);
        const rx = Math.cos(th);
        const rz = -Math.sin(th);
        const mag = Math.min(1, Math.hypot(fwd, strafe));
        const norm = mag / (Math.hypot(fwd, strafe) || 1);
        const nx = tmp.x + (fx * fwd + rx * strafe) * norm * speed;
        const nz = tmp.z + (fz * fwd + rz * strafe) * norm * speed;
        const res = resolveMove({ x: tmp.x, y: -tmp.z }, { x: nx, y: -nz }, RADIUS, world.current);
        c.moveTo(res.x, EYE, -res.y, false);
        tmp.set(res.x, EYE, -res.y);
      }
    }

    // Estancia actual y posición para el minimapa (10 veces por segundo).
    const now = performance.now();
    if (now - lastPose.current > 100) {
      lastPose.current = now;
      const px = tmp.x;
      const py = -tmp.z;
      s.setCurrentRoom(roomAt(home, px, py));
      const th = c.azimuthAngle;
      s.setWalkPose({ x: px, y: py, dirX: -Math.sin(th), dirY: Math.cos(th) });
    }
  });

  return <CameraControls ref={ref} makeDefault />;
}
