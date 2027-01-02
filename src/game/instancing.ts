import * as THREE from 'three';
import { createOrganicRockGeometry } from './meshKit';
import type { TextureBundle } from './textures';
import type { PlotState } from './types';
import { gridToWorld, TILE_SIZE } from './data';

/**
 * GPU Instancing (`THREE.InstancedMesh`) kit for Pulau Karang.
 * Batches hundreds of swaying cartoon grass tufts, tropical wildflowers,
 * coastal pebbles, farm plot borders, festival bunting flags, mine crystal clusters,
 * and coral polyps into a tiny handful of draw calls while keeping the vibrant
 * stylized cartoon PBR look.
 */

export interface ExclusionBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface ExclusionCircle {
  x: number;
  z: number;
  r: number;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isExcluded(x: number, z: number, boxes: ExclusionBox[], circles: ExclusionCircle[]): boolean {
  for (const b of boxes) {
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) return true;
  }
  for (const c of circles) {
    const dx = x - c.x;
    const dz = z - c.z;
    if (dx * dx + dz * dz <= c.r * c.r) return true;
  }
  return false;
}

// ─── Shared Procedural Instanced Geometries ───────────────────────────────

let cachedGrassTuftGeo: THREE.BufferGeometry | null = null;
/**
 * Sculpted 3-blade arching cartoon grass tuft (low-poly, smooth curved blades, zero alpha-cutout blur).
 */
export function createGrassTuftGeometry(): THREE.BufferGeometry {
  if (cachedGrassTuftGeo) return cachedGrassTuftGeo;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vertOffset = 0;

  const bladeCount = 4;
  for (let b = 0; b < bladeCount; b++) {
    const angle = (b / bladeCount) * Math.PI * 2 + (b % 2) * 0.28;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const perpX = -sinA;
    const perpZ = cosA;
    const h = 0.26 + (b % 2) * 0.08;
    const lean = 0.11 + (b % 3) * 0.035;
    const baseW = 0.052;
    const midW = 0.036;
    const rOff = 0.028;

    // 5 vertices per curved blade: base L/R, mid L/R, tapered tip
    const pts: [number, number, number, number, number][] = [
      [cosA * rOff + perpX * baseW, 0, sinA * rOff + perpZ * baseW, 0, 0],
      [cosA * rOff - perpX * baseW, 0, sinA * rOff - perpZ * baseW, 1, 0],
      [cosA * (rOff + lean * 0.45) + perpX * midW, h * 0.56, sinA * (rOff + lean * 0.45) + perpZ * midW, 0.15, 0.55],
      [cosA * (rOff + lean * 0.45) - perpX * midW, h * 0.56, sinA * (rOff + lean * 0.45) - perpZ * midW, 0.85, 0.55],
      [cosA * (rOff + lean), h, sinA * (rOff + lean), 0.5, 1.0],
    ];
    for (const [x, y, z, u, v] of pts) {
      positions.push(x, y, z);
      uvs.push(u, v);
    }

    indices.push(
      vertOffset + 0, vertOffset + 1, vertOffset + 2,
      vertOffset + 1, vertOffset + 3, vertOffset + 2,
      vertOffset + 2, vertOffset + 3, vertOffset + 4
    );
    vertOffset += 5;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  cachedGrassTuftGeo = geo;
  return geo;
}

let cachedBlossomGeo: THREE.BufferGeometry | null = null;
/**
 * Cute low-poly 5-petal cartoon tropical blossom head for instanced wildflower meadows.
 */
function createBlossomGeometry(): THREE.BufferGeometry {
  if (cachedBlossomGeo) return cachedBlossomGeo;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Center raised dome vertex
  positions.push(0, 0.032, 0);
  uvs.push(0.5, 0.5);

  const petals = 5;
  const stepsPerPetal = 2;
  const ringCount = petals * stepsPerPetal;
  for (let i = 0; i < ringCount; i++) {
    const a = (i / ringCount) * Math.PI * 2;
    const isTip = i % 2 === 0;
    const rad = isTip ? 0.095 : 0.045;
    const y = isTip ? 0.012 : 0.022;
    positions.push(Math.cos(a) * rad, y, Math.sin(a) * rad);
    uvs.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
  }
  for (let i = 0; i < ringCount; i++) {
    const next = (i + 1) % ringCount;
    indices.push(0, next + 1, i + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  cachedBlossomGeo = geo;
  return geo;
}

// ─── Shared Wind Time Uniform for All Instanced Grass/Foliage ─────────────

export const sharedWindUniform = { value: 0 };

function applyWindSway(mat: THREE.MeshStandardMaterial, amplitude = 0.055): void {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = sharedWindUniform;
    shader.vertexShader = 'uniform float uWindTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       #ifdef USE_INSTANCING
         float windBend = clamp(position.y / 0.34, 0.0, 1.0);
         float windPhase = instanceMatrix[3].x * 0.45 + instanceMatrix[3].z * 0.38;
         transformed.x += sin(uWindTime * 2.15 + windPhase) * ${amplitude.toFixed(4)} * windBend * windBend;
         transformed.z += cos(uWindTime * 1.65 + windPhase * 1.25) * ${(amplitude * 0.68).toFixed(4)} * windBend * windBend;
       #endif`
    );
  };
  mat.customProgramCacheKey = () => `cartoon-wind-sway-${amplitude.toFixed(3)}`;
}

// ─── Instanced World Scatter Builders ─────────────────────────────────────

export interface InstancedMeadowResult {
  group: THREE.Group;
  grassMat: THREE.MeshStandardMaterial;
}

/**
 * Generates an instanced swaying cartoon grass field + colorful wildflower meadow
 * in just 3 draw calls total (grass tufts, flower stems, flower blossoms)!
 */
export function createInstancedMeadow(opts: {
  seed: number;
  grassCount: number;
  flowerCount: number;
  rx: number;
  rz: number;
  centerX?: number;
  centerZ?: number;
  y?: number;
  excludeBoxes: ExclusionBox[];
  excludeCircles: ExclusionCircle[];
  textures: TextureBundle;
}): InstancedMeadowResult {
  const rng = mulberry32(opts.seed);
  const cx = opts.centerX ?? 0;
  const cz = opts.centerZ ?? 0;
  const baseY = opts.y ?? 0.01;
  const group = new THREE.Group();

  // 1. Instanced Swaying Grass Tufts (1 draw call)
  const grassGeo = createGrassTuftGeometry();
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0x4db852,
    normalMap: opts.textures.foliageNormal,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  applyWindSway(grassMat, 0.058);

  const grassPositions: [number, number, number, number, number][] = [];
  let attempts = 0;
  while (grassPositions.length < opts.grassCount && attempts < opts.grassCount * 12) {
    attempts++;
    const a = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng());
    const x = cx + Math.cos(a) * rad * opts.rx;
    const z = cz + Math.sin(a) * rad * opts.rz;
    if (isExcluded(x, z, opts.excludeBoxes, opts.excludeCircles)) continue;
    const sc = 0.72 + rng() * 0.65;
    const rotY = rng() * Math.PI * 2;
    const tint = 0.88 + rng() * 0.24;
    grassPositions.push([x, z, sc, rotY, tint]);
  }

  const grassMesh = new THREE.InstancedMesh(grassGeo, grassMat, Math.max(1, grassPositions.length));
  grassMesh.receiveShadow = true;
  grassMesh.castShadow = false;
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  grassPositions.forEach(([x, z, sc, rotY, tint], i) => {
    dummy.position.set(x, baseY, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(sc, sc * (0.85 + (i % 3) * 0.14), sc);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(i, dummy.matrix);
    // Bright cheerful per-tuft variation (stays clean when multiplied by seasonal grassMat.color)
    tmpColor.setRGB(tint, Math.min(1.12, tint * 1.04), tint * 0.94);
    grassMesh.setColorAt(i, tmpColor);
  });
  grassMesh.instanceMatrix.needsUpdate = true;
  if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
  group.add(grassMesh);

  // 2. Instanced Tropical Wildflowers (2 draw calls: stems + 5-petal blossoms)
  const flowerCoords: [number, number, number, number][] = [];
  attempts = 0;
  while (flowerCoords.length < opts.flowerCount && attempts < opts.flowerCount * 14) {
    attempts++;
    const a = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng());
    const x = cx + Math.cos(a) * rad * opts.rx;
    const z = cz + Math.sin(a) * rad * opts.rz;
    if (isExcluded(x, z, opts.excludeBoxes, opts.excludeCircles)) continue;
    flowerCoords.push([x, z, 0.78 + rng() * 0.55, rng() * Math.PI * 2]);
  }

  if (flowerCoords.length > 0) {
    const stemGeo = new THREE.CylinderGeometry(0.014, 0.018, 0.2, 5);
    stemGeo.translate(0, 0.1, 0);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x3fa64b, roughness: 0.78 });
    applyWindSway(stemMat, 0.045);

    const blossomGeo = createBlossomGeometry();
    blossomGeo.translate(0, 0.2, 0);
    const blossomMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.34,
      clearcoat: 0.28,
      side: THREE.DoubleSide,
    });
    applyWindSway(blossomMat, 0.045);

    const stemInst = new THREE.InstancedMesh(stemGeo, stemMat, flowerCoords.length);
    const blossomInst = new THREE.InstancedMesh(blossomGeo, blossomMat, flowerCoords.length);
    const palette = [0xff6b88, 0xffd54f, 0xff9f43, 0xfffaf0, 0x8be9ff, 0xf78fb3];

    flowerCoords.forEach(([x, z, sc, rotY], i) => {
      dummy.position.set(x, baseY, z);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      stemInst.setMatrixAt(i, dummy.matrix);
      blossomInst.setMatrixAt(i, dummy.matrix);
      tmpColor.setHex(palette[i % palette.length]);
      blossomInst.setColorAt(i, tmpColor);
    });
    stemInst.instanceMatrix.needsUpdate = true;
    blossomInst.instanceMatrix.needsUpdate = true;
    if (blossomInst.instanceColor) blossomInst.instanceColor.needsUpdate = true;
    group.add(stemInst, blossomInst);
  }

  return { group, grassMat };
}

/**
 * Generates instanced coastal beach pebbles & tiny coral stones along shoreline rings (1 draw call).
 */
export function createInstancedShorePebbles(opts: {
  seed: number;
  count: number;
  innerRx: number;
  innerRz: number;
  outerRx: number;
  outerRz: number;
  centerX?: number;
  centerZ?: number;
  y?: number;
  excludeBoxes?: ExclusionBox[];
  textures: TextureBundle;
}): THREE.InstancedMesh {
  const rng = mulberry32(opts.seed);
  const cx = opts.centerX ?? 0;
  const cz = opts.centerZ ?? 0;
  const baseY = opts.y ?? -0.06;
  const boxes = opts.excludeBoxes ?? [];

  const geo = createOrganicRockGeometry(0.18, 1, opts.seed + 3, 0.48);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: opts.textures.stone,
    normalMap: opts.textures.stoneNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.86,
  });

  const placements: [number, number, number, number, number, number][] = [];
  let attempts = 0;
  while (placements.length < opts.count && attempts < opts.count * 10) {
    attempts++;
    const a = rng() * Math.PI * 2;
    const t = rng();
    const rx = THREE.MathUtils.lerp(opts.innerRx, opts.outerRx, t);
    const rz = THREE.MathUtils.lerp(opts.innerRz, opts.outerRz, t);
    const x = cx + Math.cos(a) * rx;
    const z = cz + Math.sin(a) * rz;
    if (isExcluded(x, z, boxes, [])) continue;
    placements.push([x, z, 0.55 + rng() * 1.15, 0.55 + rng() * 0.6, rng() * Math.PI * 2, rng()]);
  }

  const inst = new THREE.InstancedMesh(geo, mat, Math.max(1, placements.length));
  inst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  const palette = [0xdfd5c3, 0xcac2b3, 0xeadbc5, 0xf2cfc7, 0xb8c0c7];

  placements.forEach(([x, z, sx, sy, rotY, cRoll], i) => {
    dummy.position.set(x, baseY, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(sx, sy, sx * (0.78 + (i % 3) * 0.14));
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    tmpColor.setHex(palette[Math.floor(cRoll * palette.length) % palette.length]);
    inst.setColorAt(i, tmpColor);
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  return inst;
}

/**
 * Batches all 48 farm plot borders into a SINGLE InstancedMesh (48 draw calls -> 1!).
 */
export function createInstancedPlotBorders(plots: PlotState[]): THREE.InstancedMesh {
  const geo = new THREE.BoxGeometry(TILE_SIZE - 0.04, 0.05, TILE_SIZE - 0.04);
  const mat = new THREE.MeshStandardMaterial({ color: 0x62aa4f, roughness: 0.88 });
  const inst = new THREE.InstancedMesh(geo, mat, Math.max(1, plots.length));
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  plots.forEach((p, i) => {
    const pos = gridToWorld(p.gx, p.gz);
    dummy.position.set(pos.x, 0.015, pos.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  });
  inst.instanceMatrix.needsUpdate = true;
  return inst;
}

/**
 * Batches festival triangular bunting flags into a SINGLE InstancedMesh with per-instance colors!
 */
export function createInstancedBuntingFlags(
  placements: { x: number; y: number; z: number; colorHex: number; rotY?: number }[]
): THREE.InstancedMesh {
  const geo = new THREE.ConeGeometry(0.27, 0.54, 3);
  geo.rotateZ(Math.PI);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.48 });
  const inst = new THREE.InstancedMesh(geo, mat, Math.max(1, placements.length));
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  placements.forEach((p, i) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(0, p.rotY ?? 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    tmpColor.setHex(p.colorHex);
    inst.setColorAt(i, tmpColor);
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  return inst;
}

/**
 * Instanced glowing crystal shards lining the Mine cavern (1 draw call, triggers HDR Bloom!).
 */
export function createInstancedMineCrystals(count = 42, seed = 909): THREE.InstancedMesh {
  const rng = mulberry32(seed);
  const geo = new THREE.ConeGeometry(0.16, 0.62, 6);
  geo.translate(0, 0.28, 0);
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x74fff2,
    emissive: 0x26d9de,
    emissiveIntensity: 1.55,
    roughness: 0.12,
    clearcoat: 0.9,
  });

  const coords: [number, number, number, number, number, number, number][] = [];
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    // Keep front-south camera sightline open
    if (Math.sin(a) > 0.52) continue;
    const dist = 6.4 + rng() * 1.65;
    const x = Math.cos(a) * dist;
    const z = Math.sin(a) * dist;
    const sc = 0.55 + rng() * 0.95;
    const tiltX = (rng() - 0.5) * 0.55;
    const tiltZ = (rng() - 0.5) * 0.55;
    const col = rng() > 0.72 ? 0xc28cff : 0x62fff2;
    coords.push([x, z, sc, tiltX, tiltZ, rng() * Math.PI * 2, col]);
  }

  const inst = new THREE.InstancedMesh(geo, mat, Math.max(1, coords.length));
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  coords.forEach(([x, z, sc, tx, tz, ry, col], i) => {
    dummy.position.set(x, 0.02, z);
    dummy.rotation.set(tx, ry, tz);
    dummy.scale.set(sc * 0.9, sc * 1.15, sc * 0.9);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    tmpColor.setHex(col);
    inst.setColorAt(i, tmpColor);
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  return inst;
}

/**
 * Instanced bioluminescent coral polyps & sea sprouts for Terumbu Karang (1 draw call, triggers subtle Bloom!).
 */
export function createInstancedReefPolyps(count = 56, seed = 707): THREE.InstancedMesh {
  const rng = mulberry32(seed);
  const geo = createOrganicRockGeometry(0.2, 1, 12, 1.3);
  geo.translate(0, 0.12, 0);
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    emissive: 0x3ecae8,
    emissiveIntensity: 0.75,
    roughness: 0.35,
    clearcoat: 0.45,
  });

  const coords: [number, number, number, number, number][] = [];
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const dist = 5.4 + rng() * 3.1;
    coords.push([Math.cos(a) * dist, Math.sin(a) * dist, 0.55 + rng() * 0.95, rng() * Math.PI * 2, rng()]);
  }

  const inst = new THREE.InstancedMesh(geo, mat, Math.max(1, coords.length));
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  const palette = [0xff7293, 0xffa64d, 0x52e5ff, 0xffe066, 0xd08aff, 0x5ef2a5];

  coords.forEach(([x, z, sc, ry, cRoll], i) => {
    dummy.position.set(x, -0.02, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(sc, sc * (0.75 + (i % 3) * 0.3), sc);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    tmpColor.setHex(palette[Math.floor(cRoll * palette.length) % palette.length]);
    inst.setColorAt(i, tmpColor);
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  return inst;
}
