/**
 * Entorno exterior: cielo degradado, suelo lejano y una ciudad genérica de volúmenes simples
 * (instanciados) para dar sensación de altura (planta 8) a través de las ventanas.
 * No representa los edificios reales del entorno.
 */
import * as THREE from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useHome } from '../state/home';
import { TIERS } from '../lib/quality';
import { useStore } from '../state/store';
import { UNIT_BOX } from './parts';
import { useSun } from './useSun';

const DAY = { top: new THREE.Color('#7fa9d6'), bottom: new THREE.Color('#e9e4da'), fog: new THREE.Color('#e3e3de') };
const DUSK = { top: new THREE.Color('#5b79ab'), bottom: new THREE.Color('#f0ad78'), fog: new THREE.Color('#dfb594') };
const NIGHT = { top: new THREE.Color('#070b16'), bottom: new THREE.Color('#1d2333'), fog: new THREE.Color('#151a26') };

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function Surroundings() {
  const tier = useStore((s) => s.tier);
  const count = TIERS[tier].cityCount;
  const scene = useThree((s) => s.scene);
  // Suelo de la calle bajo la vivienda (depende de la planta).
  const GROUND_Y = -useHome().aboveStreet;
  const sky = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: DAY.top.clone() },
          bottom: { value: DAY.bottom.clone() },
          sunDir: { value: new THREE.Vector3(0, 0.3, 1).normalize() },
          glow: { value: new THREE.Color('#ffb36b') },
          glowStrength: { value: 0.3 },
        },
        vertexShader: `varying vec3 vPos; void main(){ vPos = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        // Degradado vertical + halo alrededor del sol (más intenso al atardecer).
        fragmentShader: `uniform vec3 top; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 glow; uniform float glowStrength; varying vec3 vPos;
          void main(){
            vec3 d = normalize(vPos);
            float h = clamp(d.y * 1.6 + 0.08, 0.0, 1.0);
            vec3 col = mix(bottom, top, pow(h, 0.7));
            float g = max(dot(d, sunDir), 0.0);
            col += glow * (pow(g, 5.0) * 0.55 + pow(g, 300.0) * 2.5) * glowStrength;
            gl_FragColor = vec4(col, 1.0);
          }`,
      }),
    [],
  );
  const cityMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 }), []);
  const groundMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#a7a48f', roughness: 1 }), []);

  const buildings = useMemo(() => {
    const r = rng(42);
    const out: { x: number; z: number; w: number; d: number; h: number; c: string }[] = [];
    const palette = ['#e6dccb', '#d9c9b0', '#cfc4b5', '#e2d7c7', '#c7b8a2', '#d8c0a8', '#efe9df'];
    let guard = 0;
    while (out.length < count && guard++ < count * 10) {
      const a = r() * Math.PI * 2;
      const dist = 80 + Math.pow(r(), 0.8) * 320;
      const x = 3.8 + Math.cos(a) * dist;
      const z = -4 + Math.sin(a) * dist;
      // Casi todo por debajo de la planta 8 (≈ 24 m); alguna torre suelta más lejos.
      const tall = dist > 160 && r() < 0.12;
      out.push({ x, z, w: 10 + r() * 22, d: 10 + r() * 18, h: tall ? 30 + r() * 25 : 8 + r() * 16, c: palette[Math.floor(r() * palette.length)] });
    }
    return out;
  }, [count]);

  const lights = useMemo(() => {
    const r = rng(7);
    const pts: number[] = [];
    buildings.forEach((b) => {
      const n = Math.floor(b.h / 4);
      for (let i = 0; i < n; i++) {
        const side = Math.floor(r() * 4);
        const t = r() - 0.5;
        const y = GROUND_Y + 2 + r() * (b.h - 3);
        let x = b.x;
        let z = b.z;
        if (side === 0) { x += t * b.w; z += b.d / 2 + 0.1; }
        else if (side === 1) { x += t * b.w; z -= b.d / 2 + 0.1; }
        else if (side === 2) { z += t * b.d; x += b.w / 2 + 0.1; }
        else { z += t * b.d; x -= b.w / 2 + 0.1; }
        if (r() < 0.55) pts.push(x, y, z);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, [buildings]);
  const lightsMat = useMemo(() => new THREE.PointsMaterial({ color: '#ffcf8a', size: 1.1, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, fog: false }), []);

  const city = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const m = city.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    buildings.forEach((b, i) => {
      o.position.set(b.x, GROUND_Y + b.h / 2, b.z);
      o.scale.set(b.w, b.h, b.d);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.set(b.c));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [buildings]);

  useEffect(() => {
    scene.fog = new THREE.Fog(DAY.fog.clone(), 45, 380);
    return () => {
      scene.fog = null;
    };
  }, [scene]);

  const sun = useSun();
  const blend = useRef(useStore.getState().night ? 1 : 0);
  const dusk = useRef(sun.dusk);
  const tmp = useMemo(() => new THREE.Color(), []);
  useFrame((_, dt) => {
    const night = useStore.getState().night;
    const k = 1 - Math.exp(-dt * 3);
    blend.current += ((night ? 1 : 0) - blend.current) * k;
    dusk.current += (sun.dusk - dusk.current) * k;
    const b = blend.current;
    const d = dusk.current;
    (sky.uniforms.top.value as THREE.Color).copy(DAY.top).lerp(DUSK.top, d).lerp(NIGHT.top, b);
    (sky.uniforms.bottom.value as THREE.Color).copy(DAY.bottom).lerp(DUSK.bottom, d).lerp(NIGHT.bottom, b);
    (sky.uniforms.sunDir.value as THREE.Vector3).set(sun.dir[0], Math.max(sun.dir[1], 0.02), sun.dir[2]).normalize();
    sky.uniforms.glowStrength.value = (0.3 + d * 0.9) * (1 - b);
    if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(DAY.fog).lerp(DUSK.fog, d).lerp(NIGHT.fog, b);
    // Fachadas de la ciudad teñidas por la luz del atardecer
    cityMat.color.copy(tmp.set('#e6e2dc').lerp(DUSK.bottom, d * 0.12)).multiplyScalar((1 - 0.15 * d) * (1 - 0.82 * b));
    groundMat.color.set('#a7a48f').lerp(DUSK.fog, d * 0.25).multiplyScalar(1 - 0.85 * b);
    lightsMat.opacity = Math.max(b, d > 0.85 ? (d - 0.85) * 2 : 0);
  });

  return (
    <group name="entorno">
      <mesh material={sky} scale={900} frustumCulled={false}>
        <sphereGeometry args={[1, 32, 16]} />
      </mesh>
      <mesh material={groundMat} position={[3.8, GROUND_Y, -4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[800, 48]} />
      </mesh>
      <instancedMesh key={count} ref={city} args={[UNIT_BOX, cityMat, buildings.length]} />
      <points geometry={lights} material={lightsMat} />
    </group>
  );
}
