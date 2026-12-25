import * as THREE from 'three';
import { FINISHES, type DetailKey, type FinishDef, type MaterialId } from '../data/materials';
import { ART_KEYS, DET, TEX } from '../lib/textures';

export interface SurfaceOptions {
  /** Identificador único del sombreador. */
  key: string;
  /** Metros que abarca una repetición del color y del relieve. */
  tile?: number;
  detail?: THREE.Texture;
  detailTile?: number;
  bump?: number;
  /** false = proyección según la posición en la vivienda; true = según cada pieza. */
  local?: boolean;
  /** El color conserva las UV de la geometría (alfombras con dibujo) y solo se proyecta el relieve. */
  ownUV?: boolean;
}

const f = (n: number) => n.toFixed(5);

/** Código GLSL del acabado. Separado de three.js para poder probarlo. */
export function surfaceChunks({ tile = 1, detailTile = tile, bump = 1, local = false, ownUV = false, detail }: SurfaceOptions) {
  const varyings = `
varying vec3 vWuvPos;
varying vec3 vWuvNrm;
varying vec3 vWuvX;
varying vec3 vWuvY;
varying vec3 vWuvZ;`;
  return {
    vertexHead: `${local ? '\nattribute float aGrain;' : ''}${varyings}`,
    vertexBody: `
mat4 wuvM = modelMatrix;
#ifdef USE_INSTANCING
  wuvM = modelMatrix * instanceMatrix;
#endif
${
  local
    ? `vec3 wuvS = vec3(length(wuvM[0].xyz), length(wuvM[1].xyz), length(wuvM[2].xyz));
vec3 wuvP = transformed * wuvS;
// Eje de la veta: el indicado por la geometría o, si no, el más largo de la pieza.
float wuvA = aGrain > 0.5 ? aGrain : (wuvS.y > wuvS.x && wuvS.y >= wuvS.z ? 2.0 : (wuvS.z > wuvS.x ? 3.0 : 1.0));
mat3 wuvF = wuvA < 1.5 ? mat3(1.0) : (wuvA < 2.5 ? mat3(0.0, 1.0, 0.0, -1.0, 0.0, 0.0, 0.0, 0.0, 1.0) : mat3(0.0, 0.0, 1.0, 0.0, 1.0, 0.0, -1.0, 0.0, 0.0));
vWuvPos = wuvP * wuvF;
vWuvNrm = objectNormal * wuvF;
// Cada pieza empieza en un punto distinto de la veta.
vWuvPos += fract(sin(vec3(dot(wuvM[3].xyz, vec3(12.99, 78.23, 37.72)), dot(wuvM[3].xyz, vec3(39.35, 11.13, 83.16)), dot(wuvM[3].xyz, vec3(73.16, 52.24, 9.15)))) * 437.58) * ${f(tile)};
mat3 wuvV = mat3(viewMatrix) * mat3(wuvM[0].xyz / wuvS.x, wuvM[1].xyz / wuvS.y, wuvM[2].xyz / wuvS.z) * wuvF;`
    : `vWuvPos = (wuvM * vec4(transformed, 1.0)).xyz;
vWuvNrm = normalize(mat3(wuvM) * objectNormal);
mat3 wuvV = mat3(viewMatrix);`
}
vWuvX = wuvV[0];
vWuvY = wuvV[1];
vWuvZ = wuvV[2];`,
    fragmentHead: `${varyings}${detail ? '\nuniform sampler2D wuvDetail;' : ''}`,
    /** Elige el plano por la normal dominante. Los gradientes se calculan antes, para no marcar la unión. */
    map: `
vec3 wuvN = abs(vWuvNrm);
vec3 wuvDx = dFdx(vWuvPos);
vec3 wuvDy = dFdy(vWuvPos);
vec2 wuv; vec2 wuvGx; vec2 wuvGy; vec3 wuvT; vec3 wuvB;
if (wuvN.y >= wuvN.x && wuvN.y >= wuvN.z) {
  wuv = vec2(vWuvPos.x, -vWuvPos.z); wuvGx = vec2(wuvDx.x, -wuvDx.z); wuvGy = vec2(wuvDy.x, -wuvDy.z); wuvT = vWuvX; wuvB = -vWuvZ;
} else if (wuvN.x >= wuvN.z) {
  wuv = vec2(-vWuvPos.z, vWuvPos.y); wuvGx = vec2(-wuvDx.z, wuvDx.y); wuvGy = vec2(-wuvDy.z, wuvDy.y); wuvT = -vWuvZ; wuvB = vWuvY;
} else {
  wuv = vWuvPos.xy; wuvGx = wuvDx.xy; wuvGy = wuvDy.xy; wuvT = vWuvX; wuvB = vWuvY;
}
${detail ? `vec4 wuvDet = textureGrad(wuvDetail, wuv * ${f(1 / detailTile)}, wuvGx * ${f(1 / detailTile)}, wuvGy * ${f(1 / detailTile)});` : ''}
#ifdef USE_MAP
  ${ownUV ? 'diffuseColor *= texture2D(map, vMapUv);' : `diffuseColor *= textureGrad(map, wuv * ${f(1 / tile)}, wuvGx * ${f(1 / tile)}, wuvGy * ${f(1 / tile)});`}
#endif`,
    roughness: detail ? '\nroughnessFactor = clamp(roughnessFactor * wuvDet.b * 2.0, 0.04, 1.0);' : '',
    normal: detail ? `\nnormal = normalize(normal + (wuvT * (wuvDet.r * 2.0 - 1.0) + wuvB * (wuvDet.g * 2.0 - 1.0)) * ${f(bump)});` : '',
  };
}

/**
 * Proyecta color, relieve y brillo en metros reales, eligiendo el plano según la normal dominante.
 * Así las lamas del suelo y las piezas de piedra mantienen su tamaño en cualquier pared o recorte,
 * y en los muebles la veta sigue a cada tabla, sin depender de las UV de las geometrías.
 */
function applySurface(material: THREE.MeshStandardMaterial, o: SurfaceOptions) {
  const c = surfaceChunks(o);
  material.onBeforeCompile = (shader) => {
    if (o.detail) shader.uniforms.wuvDetail = { value: o.detail };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>${c.vertexHead}`)
      .replace('#include <project_vertex>', `#include <project_vertex>${c.vertexBody}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>${c.fragmentHead}`)
      .replace('#include <map_fragment>', c.map)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>${c.roughness}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>${c.normal}`);
  };
  material.customProgramCacheKey = () => `surface-${o.key}`;
}

function fromFinish(def: FinishDef): THREE.MeshStandardMaterial {
  const params: THREE.MeshStandardMaterialParameters = {
    name: def.id,
    color: new THREE.Color(def.color),
    roughness: def.roughness,
    metalness: def.metalness ?? 0,
  };
  let m: THREE.MeshStandardMaterial;
  if (def.sheen || def.clearcoat) {
    const p = new THREE.MeshPhysicalMaterial(params);
    if (def.sheen) {
      // Vello de los tejidos: un borde claro y suave a contraluz.
      p.sheen = def.sheen;
      p.sheenRoughness = 0.55;
      p.sheenColor = new THREE.Color(def.color).lerp(new THREE.Color('#ffffff'), 0.4);
    }
    if (def.clearcoat) {
      p.clearcoat = def.clearcoat;
      p.clearcoatRoughness = 0.12;
    }
    m = p;
  } else m = new THREE.MeshStandardMaterial(params);

  const detail = DET[def.detail ?? (def.texture as DetailKey)];
  if (def.texture && TEX[def.texture]) m.map = TEX[def.texture] as THREE.Texture;
  const surface: SurfaceOptions = { key: def.id, tile: def.tile ?? 1, detail, detailTile: def.detailTile ?? def.tile ?? 1, bump: def.bump ?? 1, local: def.local };
  if (m.map || detail || def.photo) applySurface(m, surface);
  if (def.photo) {
    // Textura fotográfica opcional. Si falla, se queda la procedural.
    new THREE.TextureLoader().load(def.photo, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      m.map = t;
      m.needsUpdate = true;
    });
  }
  return m;
}

export type Mats = Record<MaterialId, THREE.MeshStandardMaterial> & {
  cap: THREE.MeshStandardMaterial;
  ceiling: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  blackGlass: THREE.MeshStandardMaterial;
  screen: THREE.MeshStandardMaterial;
  mirror: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  soil: THREE.MeshStandardMaterial;
  rugWool: THREE.MeshStandardMaterial;
  downlight: THREE.MeshStandardMaterial;
  ledStrip: THREE.MeshStandardMaterial;
  lampShade: THREE.MeshStandardMaterial;
  bulb: THREE.MeshStandardMaterial;
  plinth: THREE.MeshStandardMaterial;
  highlight: THREE.MeshBasicMaterial;
  art: THREE.MeshStandardMaterial[];
  fruitOrange: THREE.MeshStandardMaterial;
  fruitRed: THREE.MeshStandardMaterial;
  bookColors: THREE.MeshStandardMaterial;
  lavender: THREE.MeshStandardMaterial;
  grass: THREE.MeshStandardMaterial;
  leafLight: THREE.MeshStandardMaterial;
  leafDark: THREE.MeshStandardMaterial;
  monstera: THREE.MeshStandardMaterial;
  banana: THREE.MeshStandardMaterial;
  travertine: THREE.MeshStandardMaterial;
  flowerWhite: THREE.MeshStandardMaterial;
  flowerPink: THREE.MeshStandardMaterial;
  rope: THREE.MeshStandardMaterial;
  wine: THREE.MeshStandardMaterial;
  bottleGlass: THREE.MeshStandardMaterial;
  rugBerber: THREE.MeshStandardMaterial;
  vinyl: THREE.MeshStandardMaterial;
  speakerCloth: THREE.MeshStandardMaterial;
  enamel: THREE.MeshStandardMaterial;
  typeKey: THREE.MeshStandardMaterial;
  /** Rizo de algodón de las toallas (chocolate) y de la alfombrilla del baño (marrón). */
  towelChocolate: THREE.MeshStandardMaterial;
  bathMat: THREE.MeshStandardMaterial;
  wax: THREE.MeshStandardMaterial;
  waxPool: THREE.MeshStandardMaterial;
  /** Resplandor de las lámparas: se ve según su encendido (ver setLampMaterials). */
  beam: THREE.MeshBasicMaterial;
  pool: THREE.MeshBasicMaterial;
  /** Foco de galería sobre la pared: encendido también de día. */
  spot: THREE.MeshBasicMaterial;
  glowWarm: THREE.SpriteMaterial;
  glowOrange: THREE.SpriteMaterial;
  opal: THREE.MeshStandardMaterial;
  /** Tubo de vidrio opal blanco de las lámparas colgantes del baño. */
  opalTube: THREE.MeshStandardMaterial;
  /** Resplandor en la pared alrededor de un espejo con aro LED. */
  ringGlow: THREE.MeshBasicMaterial;
};

/** Mancha de luz en un lienzo: `at(x, y)` da la intensidad (0..1) con x en −1..1 e y en 0..1 desde abajo. */
function lightMap(w: number, h: number, at: (x: number, y: number) => number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(w, h);
    for (let j = 0, k = 0; j < h; j++) {
      for (let i = 0; i < w; i++, k += 4) {
        const v = Math.max(0, Math.min(1, at(((i + 0.5) / w) * 2 - 1, 1 - (j + 0.5) / h)));
        img.data[k] = img.data[k + 1] = img.data[k + 2] = 255;
        img.data[k + 3] = v * 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

let cache: Mats | null = null;

/** Materiales compartidos por toda la escena. Se crean una vez, después de generar las texturas. */
export function getMats(): Mats {
  if (cache) return cache;
  const base = Object.fromEntries(FINISHES.map((f) => [f.id, fromFinish(f)])) as Record<MaterialId, THREE.MeshStandardMaterial>;
  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
  /** Material suelto con relieve (acabados que no están en la leyenda). */
  const detailed = (key: string, d: DetailKey, tile: number, bump: number, p: THREE.MeshStandardMaterialParameters, extra: Partial<SurfaceOptions> = {}) => {
    const m = std(p);
    applySurface(m, { key, tile, detail: DET[d], detailTile: tile, bump, ...extra });
    return m;
  };
  // La obra 12 es un lienzo grande: lleva el relieve de la tela.
  const art = ART_KEYS.map((k, i) => (i >= 13 ?
    // Pasillo: el foco aclara el lienzo entero (ver setLampMaterials).
    std({ map: TEX[k] ?? null, roughness: 0.85, emissive: new THREE.Color('#fff0dc'), emissiveMap: TEX[k] ?? null, emissiveIntensity: 0.3 }) : k === 'art12' ? detailed(k, 'linen', 0.16, 0.45, { map: TEX[k] ?? null, roughness: 0.82 }, { ownUV: true }) : std({ map: TEX[k] ?? null, roughness: 0.9 })));
  const glow = (color: string, map: THREE.Texture) => ({ color, map, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const halo = lightMap(96, 96, (x, y) => Math.pow(Math.max(0, 1 - Math.hypot(x, y * 2 - 1)), 2.2));
  // Haz sobre la pared: nace en y = 0 y se abre en parábola, más tenue cuanto más lejos.
  const beam = lightMap(96, 160, (x, y) => {
    const edge = 0.1 + 0.8 * Math.sqrt(y);
    const side = Math.max(0, 1 - Math.pow(Math.abs(x) / edge, 2.4));
    return side * Math.pow(1 - y, 1.5) * Math.min(1, 0.35 + y * 6);
  });
  cache = {
    ...base,
    beam: new THREE.MeshBasicMaterial(glow('#ffb76e', beam)),
    pool: new THREE.MeshBasicMaterial(glow('#ffb76e', halo)),
    spot: new THREE.MeshBasicMaterial(glow('#ffdfb4', beam)),
    glowWarm: new THREE.SpriteMaterial(glow('#ffc17d', halo)),
    glowOrange: new THREE.SpriteMaterial(glow('#ff8a3a', halo)),
    // Aro: nada detrás del espejo (r < 0,6) y una corona que se apaga hacia fuera.
    ringGlow: new THREE.MeshBasicMaterial(glow('#ffd9b0', lightMap(128, 128, (x, y) => {
      const r = Math.hypot(x, y * 2 - 1);
      return r < 0.58 ? 0 : Math.pow(Math.max(0, 1 - (r - 0.58) / 0.42), 2.2);
    }))),
    opalTube: std({ color: '#f6efe2', roughness: 0.3, emissive: new THREE.Color('#ffd6a0'), emissiveIntensity: 0.1 }),
    cap: std({ color: '#4a4540', roughness: 0.9 }),
    ceiling: detailed('ceiling', 'plaster', 0.9, 0.25, { color: '#f3f0ea', roughness: 0.95 }),
    travertine: detailed('travertine', 'cement', 0.28, 0.8, { color: '#dccbb0', map: TEX.cement ?? null, roughness: 0.78 }, { local: true }),
    concrete: detailed('concrete', 'cement', 1.5, 1, { color: '#a29d95', roughness: 0.95 }),
    steel: std({ color: '#c8c8c6', roughness: 0.28, metalness: 1 }),
    blackGlass: std({ color: '#141414', roughness: 0.12, metalness: 0.2 }),
    screen: std({ color: '#0d0e10', roughness: 0.08, metalness: 0.3 }),
    mirror: std({ color: '#eef2f2', roughness: 0.03, metalness: 1, envMapIntensity: 1.5 }),
    glass: std({ color: '#d8e6ea', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false }),
    soil: detailed('soil', 'pile', 0.2, 1.2, { color: '#4a3b2f', roughness: 1 }),
    rugWool: detailed('rugWool', 'pile', 0.45, 0.9, { map: TEX.rugWool ?? null, roughness: 1 }, { ownUV: true }),
    rugBerber: detailed('rugBerber', 'pile', 0.6, 1.5, { map: TEX.rugBerber ?? null, roughness: 1 }, { ownUV: true }),
    vinyl: detailed('vinyl', 'leather', 0.14, 0.6, { color: '#1d1b1a', roughness: 0.62 }, { local: true }),
    speakerCloth: detailed('speakerCloth', 'linen', 0.06, 1.2, { color: '#59534c', map: TEX.linen ?? null, roughness: 0.95 }, { local: true }),
    enamel: new THREE.MeshPhysicalMaterial({ color: '#131211', roughness: 0.38, metalness: 0.1, clearcoat: 0.9, clearcoatRoughness: 0.14 }),
    typeKey: std({ color: '#ece3cd', roughness: 0.35 }),
    towelChocolate: detailed('towelChocolate', 'pile', 0.12, 0.9, { color: '#4a2f23', roughness: 1 }, { local: true }),
    bathMat: detailed('bathMat', 'pile', 0.14, 1.2, { color: '#6a4532', roughness: 1 }, { local: true }),
    wax: std({ color: '#f3e7cf', roughness: 0.6, emissive: new THREE.Color('#ff9d4d'), emissiveIntensity: 0.14 }),
    waxPool: std({ color: '#f7dfb0', roughness: 0.12, emissive: new THREE.Color('#ffa552'), emissiveIntensity: 0.55 }),
    opal: std({ color: '#f0914a', roughness: 0.2, emissive: new THREE.Color('#ff6f1f'), emissiveIntensity: 0.3 }),
    downlight: std({ color: '#f6f3ee', emissive: new THREE.Color('#ffd7a3'), emissiveIntensity: 0.2, roughness: 0.4 }),
    ledStrip: std({ color: '#fff3dd', emissive: new THREE.Color('#ffc884'), emissiveIntensity: 0.4 }),
    lampShade: std({ color: '#f3e9d6', emissive: new THREE.Color('#ffcf8f'), emissiveIntensity: 0, roughness: 0.9, side: THREE.DoubleSide }),
    bulb: std({ color: '#fff4e0', emissive: new THREE.Color('#ffd49a'), emissiveIntensity: 0.3 }),
    plinth: std({ color: '#2d2a27', roughness: 0.8 }),
    highlight: new THREE.MeshBasicMaterial({ color: '#c47b4f', transparent: true, opacity: 0.0, depthWrite: false }),
    art,
    fruitOrange: std({ color: '#d9822b', roughness: 0.6 }),
    fruitRed: std({ color: '#a8322a', roughness: 0.5 }),
    bookColors: std({ color: '#ffffff', roughness: 0.85 }),
    lavender: std({ color: '#8b7fb0', roughness: 0.9 }),
    grass: std({ color: '#8a8f5a', roughness: 0.9 }),
    leafLight: std({ color: '#6f8a4a', roughness: 0.65, side: THREE.DoubleSide }),
    leafDark: std({ color: '#3f5b36', roughness: 0.6 }),
    banana: std({ color: '#ffffff', vertexColors: true, roughness: 0.46, side: THREE.DoubleSide }),
    monstera: std({ color: '#46663f', roughness: 0.5, side: THREE.DoubleSide }),
    flowerWhite: std({ color: '#f6f2e8', roughness: 0.8 }),
    flowerPink: std({ color: '#d8846f', roughness: 0.8 }),
    rope: std({ color: '#d9cbb0', roughness: 1 }),
    wine: std({ color: '#5c0f1f', roughness: 0.15, transparent: true, opacity: 0.88 }),
    bottleGlass: std({ color: '#1e3a26', roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.92 }),
  };
  // Telas y hojas finas: se ven por las dos caras.
  for (const m of [cache.linoNatural, cache.linoCortina, cache.hojas, cache.leafDark, cache.grass, cache.olivo, cache.lavender]) m.side = THREE.DoubleSide;
  return cache;
}

/** Ajusta los materiales emisivos según el encendido de las lámparas (0 = apagadas, 1 = noche). */
export function setLampMaterials(mats: Mats, lamps: number) {
  mats.downlight.emissiveIntensity = 0.15 + lamps * 2.85;
  mats.ledStrip.emissiveIntensity = 0.5 + lamps * 3;
  mats.lampShade.emissiveIntensity = lamps * 1.6;
  mats.opal.emissiveIntensity = 0.22 + lamps * 0.85;
  mats.opalTube.emissiveIntensity = 0.1 + lamps * 2.4;
  mats.ringGlow.opacity = 0.3 + lamps * 0.55;
  mats.beam.opacity = lamps * 0.85;
  mats.pool.opacity = lamps * 0.4;
  mats.spot.opacity = 0.4 + lamps * 0.25;
  for (let i = 13; i < mats.art.length; i++) mats.art[i].emissiveIntensity = 0.28 + lamps * 0.22;
  mats.glowWarm.opacity = lamps * 0.55;
  mats.glowOrange.opacity = lamps * 0.6;
  mats.bulb.emissiveIntensity = 0.3 + lamps * 5.7;
}
