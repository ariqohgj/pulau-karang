import * as THREE from 'three';
import { CROPS, DECORATIONS, FARM_COLS, FARM_ROWS, TILE_SIZE, gridToWorld } from './data';
import {
  createBeveledBoxGeometry,
  createGambrelRoof,
  createLathedColumnGeometry,
  createLushFlowerBed,
  createLushPalm,
  createOrganicRockGeometry,
  createPitchedRoof,
  createWindowWithShutters,
  makeCartoonDoorMat,
  makeCartoonPlasterMat,
  makeCartoonRoofMat,
  makeCartoonStoneMat,
} from './meshKit';
import {
  createInstancedBuntingFlags,
  createInstancedMeadow,
  createInstancedPlotBorders,
  createInstancedShorePebbles,
} from './instancing';
import type { TextureBundle } from './textures';
import type { CropId, DecorationId, PlotObstacle, PlotState } from './types';

export const POIS = {
  houseDoor: new THREE.Vector3(0, 0, -5.8),
  well: new THREE.Vector3(-6.2, 0, -4.4),
  shippingBin: new THREE.Vector3(6.2, 0, -4.4),
  eastBridge: new THREE.Vector3(13.2, 0, 1.0),
  barnDoor: new THREE.Vector3(-12.2, 0, 0.4),
  feedTrough: new THREE.Vector3(-9.5, 0, 0.6),
  dockEnd: new THREE.Vector3(0, 0, 14.8),
};

export interface WorldRefs {
  islandGroup: THREE.Group;
  waterMesh: THREE.Mesh;
  foamRing: THREE.Mesh;
  palms: THREE.Group[];
  clouds: THREE.Group[];
  boat: THREE.Group;
  seagulls: { group: THREE.Group; angle: number; radius: number; height: number; speed: number }[];
  butterflies: { group: THREE.Group; base: THREE.Vector3; phase: number; wings: THREE.Mesh[] }[];
  fireflies: THREE.Points;
  smokePuffs: { mesh: THREE.Mesh; t: number }[];
  lanternLights: THREE.PointLight[];
  lanternBulbs: THREE.MeshStandardMaterial[];
  plotMeshes: Map<string, { tile: THREE.Mesh; propGroup: THREE.Group; hitBox: THREE.Mesh }>;
  forageMeshes: Map<string, THREE.Group>;
  decorationGroup: THREE.Group;
  festivalGroup: THREE.Group;
  festivalLanterns: THREE.Group[];
  houseLv2Group: THREE.Group;
  houseLv3Group: THREE.Group;
  feedHayMesh: THREE.Mesh;
  skyDome: THREE.Mesh;
  skyUniforms: { topColor: { value: THREE.Color }; bottomColor: { value: THREE.Color } };
  grassMat: THREE.MeshStandardMaterial;
  beachMat: THREE.MeshStandardMaterial;
  leafMats: THREE.MeshStandardMaterial[];
  seasonParticles: THREE.Points;
  seasonParticleMat: THREE.PointsMaterial;
}

function createCloud(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.88 });
  const puffs = [
    [0, 0, 0, 1.4],
    [-1.2, -0.2, 0.2, 1.0],
    [1.3, -0.15, -0.1, 1.1],
    [0.4, 0.5, -0.2, 0.95],
  ];
  for (const [x, y, z, r] of puffs) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat);
    s.scale.set(1.2, 0.72, 1);
    s.position.set(x, y, z);
    g.add(s);
  }
  g.scale.setScalar(scale);
  return g;
}

export function buildObstacleMesh(obstacle: PlotObstacle, textures?: TextureBundle): THREE.Group | null {
  if (obstacle === 'none') return null;
  const g = new THREE.Group();

  if (obstacle === 'stone') {
    const rockMat = makeCartoonStoneMat(0xa0abb5, textures);
    const mossMat = new THREE.MeshStandardMaterial({
      color: 0x62b859,
      normalMap: textures?.foliageNormal ?? null,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.84,
    });
    const r1 = new THREE.Mesh(createOrganicRockGeometry(0.38, 1, 13, 0.78), rockMat);
    r1.scale.set(1.12, 1.0, 0.95);
    r1.position.set(-0.05, 0.22, 0);
    r1.castShadow = true;
    r1.receiveShadow = true;
    const r2 = new THREE.Mesh(createOrganicRockGeometry(0.24, 1, 29, 0.82), rockMat);
    r2.position.set(0.22, 0.14, 0.18);
    r2.castShadow = true;
    const moss = new THREE.Mesh(createOrganicRockGeometry(0.18, 1, 7, 0.44), mossMat);
    moss.position.set(-0.1, 0.4, 0.02);
    g.add(r1, r2, moss);
  } else if (obstacle === 'twig') {
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x9b6b3e,
      map: textures?.bark ?? null,
      normalMap: textures?.barkNormal ?? null,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: 0.88,
    });
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.088, 0.96, 8), woodMat);
    b1.rotation.z = Math.PI * 0.48;
    b1.rotation.y = 0.4;
    b1.position.y = 0.08;
    b1.castShadow = true;
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.064, 0.66, 8), woodMat);
    b2.rotation.z = Math.PI * 0.46;
    b2.rotation.y = -0.8;
    b2.position.set(0.08, 0.11, 0.15);
    b2.castShadow = true;
    g.add(b1, b2);
  } else if (obstacle === 'weed') {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x4ba140,
      map: textures?.foliage ?? null,
      normalMap: textures?.foliageNormal ?? null,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.74,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.48 + (i % 2) * 0.14, 5), mat);
      blade.position.set(Math.cos(a) * 0.16, 0.22, Math.sin(a) * 0.16);
      blade.rotation.z = -Math.cos(a) * 0.42;
      blade.rotation.x = Math.sin(a) * 0.42;
      g.add(blade);
    }
  }
  return g;
}

export function buildCropMesh(cropId: CropId, growthDays: number, ready: boolean): THREE.Group {
  const g = new THREE.Group();
  const def = CROPS[cropId];
  const progress = ready ? 1 : Math.min(0.9, growthDays / def.growDays);

  const leafMat = new THREE.MeshStandardMaterial({ color: def.leafHex, roughness: 0.65 });
  const soilSeedMat = new THREE.MeshStandardMaterial({ color: 0xe8d5a8, roughness: 0.88 });

  if (progress <= 0.05) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const seed = new THREE.Mesh(new THREE.SphereGeometry(0.05, 7, 6), soilSeedMat);
      seed.scale.set(1, 0.6, 1.3);
      seed.position.set(Math.cos(a) * 0.2, 0.04, Math.sin(a) * 0.2);
      g.add(seed);
    }
    return g;
  }

  if (!ready && progress < 0.75) {
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.055, 0.22 + progress * 0.28, 7),
      leafMat
    );
    stem.position.y = 0.12 + progress * 0.12;
    g.add(stem);
    const leafCount = progress > 0.4 ? 4 : 2;
    for (let i = 0; i < leafCount; i++) {
      const a = (i / leafCount) * Math.PI * 2 + 0.3;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.14 + progress * 0.08, 8, 6), leafMat);
      leaf.scale.set(1.5, 0.36, 0.75);
      leaf.position.set(Math.cos(a) * 0.18, 0.2 + progress * 0.2, Math.sin(a) * 0.18);
      leaf.rotation.y = -a;
      leaf.rotation.z = 0.35;
      g.add(leaf);
    }
    return g;
  }

  if (cropId === 'turnip') {
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 12, 10),
      new THREE.MeshPhysicalMaterial({ color: 0xfbf3ed, roughness: 0.34, clearcoat: 0.42, clearcoatRoughness: 0.28 })
    );
    bulb.scale.set(1.05, 0.85, 1.05);
    bulb.position.y = 0.18;
    bulb.castShadow = true;
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.45),
      new THREE.MeshPhysicalMaterial({ color: 0xde8aa8, roughness: 0.36, clearcoat: 0.38 })
    );
    cap.position.y = 0.22;
    g.add(bulb, cap);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.5, 6), leafMat);
      frond.position.set(Math.cos(a) * 0.12, 0.52, Math.sin(a) * 0.12);
      frond.rotation.z = -Math.cos(a) * 0.38;
      frond.rotation.x = Math.sin(a) * 0.38;
      g.add(frond);
    }
  } else if (cropId === 'lettuce') {
    const outerMat = new THREE.MeshPhysicalMaterial({ color: 0x5cc464, roughness: 0.58, clearcoat: 0.18 });
    const innerMat = new THREE.MeshPhysicalMaterial({ color: 0x9ce67e, roughness: 0.52, clearcoat: 0.22 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 9, 8), outerMat);
      leaf.scale.set(1.15, 0.65, 0.8);
      leaf.position.set(Math.cos(a) * 0.18, 0.19, Math.sin(a) * 0.18);
      leaf.rotation.y = -a;
      leaf.castShadow = true;
      g.add(leaf);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), innerMat);
    core.position.y = 0.28;
    core.castShadow = true;
    g.add(core);
  } else if (cropId === 'strawberry') {
    const bush = new THREE.Mesh(createOrganicRockGeometry(0.36, 1, 5, 0.82), leafMat);
    bush.scale.set(1.2, 1.0, 1.2);
    bush.position.y = 0.26;
    bush.castShadow = true;
    g.add(bush);
    const berryMat = new THREE.MeshPhysicalMaterial({ color: 0xf43e57, roughness: 0.28, clearcoat: 0.62, clearcoatRoughness: 0.2 });
    const coords = [
      [0.24, 0.24, 0.18],
      [-0.22, 0.28, 0.15],
      [0.02, 0.34, -0.26],
      [0.14, 0.44, 0.08],
    ];
    coords.forEach(([x, y, z]) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), berryMat);
      b.scale.set(0.95, 1.18, 0.95);
      b.position.set(x, y, z);
      g.add(b);
    });
  } else if (cropId === 'pineapple') {
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 12, 10),
      new THREE.MeshPhysicalMaterial({ color: 0xf6ba2e, roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.3 })
    );
    body.scale.set(0.95, 1.32, 0.95);
    body.position.y = 0.34;
    body.castShadow = true;
    g.add(body);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.48, 5), leafMat);
      spike.position.set(Math.cos(a) * 0.08, 0.82, Math.sin(a) * 0.08);
      spike.rotation.z = -Math.cos(a) * 0.35;
      spike.rotation.x = Math.sin(a) * 0.35;
      g.add(spike);
    }
  }

  if (ready) {
    const sparkle = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      new THREE.MeshPhysicalMaterial({ color: 0xffe46b, emissive: 0xe6a817, emissiveIntensity: 0.5, roughness: 0.14, clearcoat: 0.9 })
    );
    sparkle.position.y = cropId === 'pineapple' ? 1.28 : 0.95;
    sparkle.name = 'ready-sparkle';
    g.add(sparkle);
  }

  return g;
}

export function buildForageMesh(itemId: 'shell' | 'coconut' | 'wood' | 'stone', textures?: TextureBundle): THREE.Group {
  const g = new THREE.Group();
  if (itemId === 'shell') {
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xffadc6,
      roughness: 0.24,
      clearcoat: 0.72,
      clearcoatRoughness: 0.2,
    });
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.08, 0.14, 11), mat);
    fan.rotation.x = 0.25;
    fan.position.y = 0.1;
    fan.castShadow = true;
    const pearl = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 10, 10),
      new THREE.MeshPhysicalMaterial({ color: 0xfffaf4, roughness: 0.08, metalness: 0.15, clearcoat: 1.0 })
    );
    pearl.position.set(0, 0.2, 0.06);
    g.add(fan, pearl);
  } else if (itemId === 'coconut') {
    const coco = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 10),
      new THREE.MeshPhysicalMaterial({ color: 0x8db947, roughness: 0.48, clearcoat: 0.28 })
    );
    coco.position.y = 0.2;
    coco.castShadow = true;
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.11, 0.08, 8),
      new THREE.MeshStandardMaterial({ color: 0x5c7c2c, roughness: 0.78 })
    );
    cap.position.y = 0.41;
    g.add(coco, cap);
  } else if (itemId === 'wood') {
    // Tied coconut timber driftwood bundle with procedural bark PBR
    const barkMat = new THREE.MeshStandardMaterial({
      color: 0x9c673d,
      map: textures?.bark ?? null,
      normalMap: textures?.barkNormal ?? null,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.88,
    });
    const endMat = new THREE.MeshStandardMaterial({
      color: 0xdfb073,
      map: textures?.wood ?? null,
      normalMap: textures?.woodNormal ?? null,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.76,
    });
    const ropeMat = new THREE.MeshStandardMaterial({
      color: 0xead498,
      normalMap: textures?.fabricNormal ?? null,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.88,
    });
    [
      [-0.14, 0.13, 0.02],
      [0.14, 0.13, -0.02],
      [0, 0.27, 0.0],
    ].forEach(([lx, ly, rz]) => {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.78, 9), barkMat);
      log.rotation.set(Math.PI / 2, 0, rz);
      log.position.set(lx, ly, 0);
      log.castShadow = true;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 9), endMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(lx, ly, 0.38);
      g.add(log, cap);
    });
    const rope = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 7, 14), ropeMat);
    rope.position.set(0, 0.19, 0);
    g.add(rope);
  } else {
    // Stacked organic coral limestone boulders with stone PBR
    const stoneMat = makeCartoonStoneMat(0x93a0ac, textures);
    const hiMat = makeCartoonStoneMat(0xbac6d0, textures);
    const r1 = new THREE.Mesh(createOrganicRockGeometry(0.34, 1, 17, 0.72), stoneMat);
    r1.scale.set(1.12, 1.0, 0.95);
    r1.position.set(-0.08, 0.19, 0);
    r1.castShadow = true;
    const r2 = new THREE.Mesh(createOrganicRockGeometry(0.25, 1, 31, 0.76), hiMat);
    r2.position.set(0.22, 0.15, 0.12);
    r2.castShadow = true;
    const r3 = new THREE.Mesh(createOrganicRockGeometry(0.19, 1, 47, 0.85), hiMat);
    r3.position.set(0.02, 0.36, -0.05);
    r3.castShadow = true;
    g.add(r1, r2, r3);
  }
  return g;
}

export function buildDecorationMesh(id: DecorationId): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x9b6b43, roughness: 0.82 });
  const glowMat = new THREE.MeshStandardMaterial({ color: 0xffe48f, emissive: 0xffae42, emissiveIntensity: 0.75 });

  if (id === 'tiki_lantern') {
    [-0.55, 5.35].forEach((ox) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 1.5, 7), woodMat);
      pole.position.set(ox, 0.75, 0);
      pole.castShadow = true;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.28, 6), new THREE.MeshStandardMaterial({ color: 0xd98f4a }));
      cap.position.set(ox, 1.66, 0);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), glowMat);
      bulb.position.set(ox, 1.44, 0);
      g.add(pole, cap, bulb);
    });
  } else if (id === 'flower_arch') {
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.11, 8, 18, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x45a34e, roughness: 0.75 })
    );
    arch.position.y = 1.4;
    arch.castShadow = true;
    [-1.15, 1.15].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.45, 7), woodMat);
      p.position.set(px, 0.72, 0);
      p.castShadow = true;
      g.add(p);
    });
    const colors = [0xff6b81, 0xffd166, 0xffffff, 0xff9f43, 0x70f3ff];
    for (let i = 0; i < 7; i++) {
      const a = (i / 6) * Math.PI;
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.15, 7, 7), new THREE.MeshStandardMaterial({ color: colors[i % colors.length] }));
      fl.position.set(Math.cos(a) * 1.15, 1.4 + Math.sin(a) * 1.15, 0.1);
      g.add(fl);
    }
    g.add(arch);
  } else if (id === 'bench') {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.14, 0.65), woodMat);
    seat.position.y = 0.48;
    seat.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.48, 0.12), woodMat);
    back.position.set(0, 0.78, -0.26);
    back.castShadow = true;
    [-0.65, 0.65].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.54), woodMat);
      leg.position.set(lx, 0.24, 0);
      g.add(leg);
    });
    g.add(seat, back);
  } else if (id === 'lotus_pond') {
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.18, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0xadb5bd, roughness: 0.9 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.1;
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(1.0, 20),
      new THREE.MeshStandardMaterial({ color: 0x3ec5df, roughness: 0.2 })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.12;
    const pad = new THREE.Mesh(
      new THREE.CircleGeometry(0.28, 12),
      new THREE.MeshStandardMaterial({ color: 0x4fb85e })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(-0.28, 0.15, 0.15);
    const lotus = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xff9ec7 })
    );
    lotus.position.set(-0.28, 0.24, 0.15);
    g.add(rim, water, pad, lotus);
  } else if (id === 'turtle_statue') {
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.68, 0.45, 8),
      new THREE.MeshStandardMaterial({ color: 0xd9d2c5, roughness: 0.85 })
    );
    ped.position.y = 0.22;
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffcb42, metalness: 0.65, roughness: 0.26 });
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), goldMat);
    shell.scale.set(1.1, 0.65, 1.35);
    shell.position.y = 0.6;
    shell.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), goldMat);
    head.position.set(0, 0.62, 0.54);
    g.add(ped, shell, head);
  } else if (id === 'palm_hammock') {
    [-1.1, 1.1].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.35, 7), woodMat);
      p.position.set(px, 0.68, 0);
      p.rotation.z = px < 0 ? 0.12 : -0.12;
      p.castShadow = true;
      g.add(p);
    });
    const cloth = new THREE.Mesh(
      new THREE.BoxGeometry(2.05, 0.08, 0.92),
      new THREE.MeshStandardMaterial({ color: 0xff7b6b, roughness: 0.78 })
    );
    cloth.position.y = 0.76;
    cloth.castShadow = true;
    g.add(cloth);
  }
  return g;
}

export function syncDecorationGroup(group: THREE.Group, owned: DecorationId[]): void {
  while (group.children.length > 0) {
    group.remove(group.children[0]);
  }
  for (const id of owned) {
    const def = DECORATIONS.find((d) => d.id === id);
    if (!def) continue;
    const mesh = buildDecorationMesh(id);
    mesh.position.set(def.x, 0, def.z);
    mesh.rotation.y = def.rotY;
    group.add(mesh);
  }
}

export function buildIslandWorld(
  scene: THREE.Scene,
  textures: TextureBundle,
  initialPlots: PlotState[]
): WorldRefs {
  const islandGroup = new THREE.Group();
  scene.add(islandGroup);

  const palms: THREE.Group[] = [];
  const clouds: THREE.Group[] = [];
  const lanternLights: THREE.PointLight[] = [];
  const lanternBulbs: THREE.MeshStandardMaterial[] = [];
  const palmLeafMat = new THREE.MeshStandardMaterial({
    color: 0x3eb04e,
    map: textures.foliage,
    normalMap: textures.foliageNormal,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: 0.64,
    side: THREE.DoubleSide,
  });
  const palmLeafLightMat = new THREE.MeshStandardMaterial({
    color: 0x5cc95c,
    map: textures.foliage,
    normalMap: textures.foliageNormal,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: 0.6,
    side: THREE.DoubleSide,
  });
  const bushLeafMat = new THREE.MeshStandardMaterial({
    color: 0x45ab4e,
    map: textures.foliage,
    normalMap: textures.foliageNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.76,
  });
  const leafMats: THREE.MeshStandardMaterial[] = [palmLeafMat, palmLeafLightMat, bushLeafMat];

  const addShadowPad = (x: number, z: number, sx: number, sz: number) => {
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(sx, sz),
      new THREE.MeshBasicMaterial({ map: textures.shadowBlob, transparent: true, opacity: 0.34, depthWrite: false })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(x, 0.012, z);
    islandGroup.add(pad);
  };

  // 1. Stylized gradient sky dome (shared across scenes, updated per zone/time!)
  const skyUniforms = {
    topColor: { value: new THREE.Color(0x4cb8eb) },
    bottomColor: { value: new THREE.Color(0xcff6ff) },
  };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition + vec3(0.0, 12.0, 0.0)).y;
        gl_FragColor = vec4(mix(bottomColor, topColor, pow(max(h, 0.0), 0.7)), 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(95, 20, 14), skyMat);
  scene.add(skyDome);

  // 2. Crystal turquoise ocean (MeshPhysicalMaterial clearcoat + animated procedural water normal map!)
  const oceanGeo = new THREE.PlaneGeometry(190, 190, 24, 24);
  const waterMat = new THREE.MeshPhysicalMaterial({
    map: textures.water,
    normalMap: textures.waterNormal,
    normalScale: new THREE.Vector2(0.5, 0.5),
    color: 0x2ec8de,
    roughness: 0.14,
    metalness: 0.06,
    clearcoat: 0.6,
    clearcoatRoughness: 0.14,
    transparent: true,
    opacity: 0.94,
  });
  const waterMesh = new THREE.Mesh(oceanGeo, waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = -0.92;
  waterMesh.receiveShadow = true;
  islandGroup.add(waterMesh);

  // White shoreline foam ring (expanded island)
  const foamRing = new THREE.Mesh(
    new THREE.RingGeometry(17.2, 19.0, 48),
    new THREE.MeshBasicMaterial({ color: 0xe8fcff, transparent: true, opacity: 0.58, side: THREE.DoubleSide })
  );
  foamRing.rotation.x = -Math.PI / 2;
  foamRing.position.set(0, -0.86, 0.4);
  islandGroup.add(foamRing);

  // 3. Expanded sandy beach & lush green grass plateau with procedural PBR normal & roughness maps
  const beachMat = new THREE.MeshStandardMaterial({
    map: textures.sand,
    normalMap: textures.sandNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: textures.sandRough,
    roughness: 0.92,
  });
  const beachBase = new THREE.Mesh(new THREE.CylinderGeometry(17.4, 19.4, 1.35, 40), beachMat);
  beachBase.scale.set(1.08, 1, 0.92);
  beachBase.position.set(0, -0.78, 0.2);
  beachBase.receiveShadow = true;
  islandGroup.add(beachBase);

  const grassMat = new THREE.MeshStandardMaterial({
    map: textures.grass,
    normalMap: textures.grassNormal,
    normalScale: new THREE.Vector2(0.52, 0.52),
    roughnessMap: textures.grassRough,
    roughness: 0.88,
  });
  const plateau = new THREE.Mesh(new THREE.CylinderGeometry(14.8, 15.8, 0.48, 40), grassMat);
  plateau.scale.set(1.08, 1, 0.8);
  plateau.position.set(0, -0.22, -1.2);
  plateau.receiveShadow = true;
  islandGroup.add(plateau);

  // Sculpted organic stepping stones from cottage -> farm -> south pier
  const stoneMat = makeCartoonStoneMat(0xe2d9c9, textures);
  [
    [0, -5.2], [0.15, -3.9], [-0.1, -2.5], [0, -1.7],
    [0, 7.6], [0.2, 8.8], [-0.1, 9.9],
    [-4.2, -5.2], [-6.8, -6.2],
  ].forEach(([x, z], i) => {
    const step = new THREE.Mesh(createOrganicRockGeometry(0.6 + (i % 2) * 0.08, 1, i + 10, 0.16), stoneMat);
    step.scale.set(1.18, 1, 0.85);
    step.position.set(x, 0.02, z);
    step.receiveShadow = true;
    islandGroup.add(step);
  });

  // Raised beveled timber farm border frame with wood grain PBR
  const woodFrameMat = new THREE.MeshStandardMaterial({
    color: 0xa67349,
    map: textures.wood,
    normalMap: textures.woodNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: textures.woodRough,
    roughness: 0.84,
  });
  const farmW = FARM_COLS * TILE_SIZE + 0.5;
  const farmD = FARM_ROWS * TILE_SIZE + 0.5;
  const farmCenterZ = -0.6 + ((FARM_ROWS - 1) * TILE_SIZE) / 2;

  const makeBeam = (w: number, d: number, x: number, z: number) => {
    const beam = new THREE.Mesh(createBeveledBoxGeometry(w, 0.24, d, 0.03), woodFrameMat);
    beam.position.set(x, 0.06, z);
    beam.castShadow = true;
    beam.receiveShadow = true;
    islandGroup.add(beam);
  };
  makeBeam(farmW, 0.26, 0, farmCenterZ - farmD / 2);
  makeBeam(farmW, 0.26, 0, farmCenterZ + farmD / 2);
  makeBeam(0.26, farmD, -farmW / 2, farmCenterZ);
  makeBeam(0.26, farmD, farmW / 2, farmCenterZ);

  [
    [-farmW / 2, farmCenterZ - farmD / 2],
    [farmW / 2, farmCenterZ - farmD / 2],
    [-farmW / 2, farmCenterZ + farmD / 2],
    [farmW / 2, farmCenterZ + farmD / 2],
  ].forEach(([cx, cz]) => {
    const post = new THREE.Mesh(createBeveledBoxGeometry(0.36, 0.65, 0.36, 0.035), woodFrameMat);
    post.position.set(cx, 0.28, cz);
    post.castShadow = true;
    islandGroup.add(post);
  });

  // 4. Interactive Farm Plot Tiles (tactile furrowed soilNormal + glossy wet soilRoughness + single InstancedMesh for all 48 plot borders!)
  const plotMeshes = new Map<string, { tile: THREE.Mesh; propGroup: THREE.Group; hitBox: THREE.Mesh }>();
  const tileGeo = new THREE.BoxGeometry(TILE_SIZE - 0.1, 0.1, TILE_SIZE - 0.1);
  islandGroup.add(createInstancedPlotBorders(initialPlots));

  for (const p of initialPlots) {
    const pos = gridToWorld(p.gx, p.gz);
    const key = `${p.gx},${p.gz}`;

    const tileMat = new THREE.MeshStandardMaterial({
      map: p.tilled ? (p.watered ? textures.soilWet : textures.soilDry) : textures.soilPlotGrass,
      normalMap: p.tilled ? textures.soilNormal : textures.grassNormal,
      normalScale: new THREE.Vector2(p.tilled ? 0.72 : 0.35, p.tilled ? 0.72 : 0.35),
      roughnessMap: p.tilled && p.watered ? textures.soilWetRough : null,
      roughness: p.watered ? 0.38 : 0.88,
    });
    const tile = new THREE.Mesh(tileGeo, tileMat);
    tile.position.set(pos.x, 0.03, pos.z);
    tile.receiveShadow = true;
    islandGroup.add(tile);

    const propGroup = new THREE.Group();
    propGroup.position.set(pos.x, 0.08, pos.z);
    islandGroup.add(propGroup);

    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(TILE_SIZE, 0.7, TILE_SIZE),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.position.set(pos.x, 0.35, pos.z);
    hitBox.userData = { kind: 'plot', gx: p.gx, gz: p.gz };
    islandGroup.add(hitBox);

    plotMeshes.set(key, { tile, propGroup, hitBox });
  }

  // 5. Upgradeable Cozy Cottage (Lv.1 / Lv.2 / Lv.3 — stucco plaster PBR, glazed terracotta roof, turned columns!)
  const house = new THREE.Group();
  house.position.set(0, 0, -8.1);
  islandGroup.add(house);
  addShadowPad(0, -7.8, 7.2, 5.8);

  const wallMat = makeCartoonPlasterMat(0xfff4e0, textures);
  const trimMat = new THREE.MeshStandardMaterial({
    map: textures.wood,
    normalMap: textures.woodNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: textures.woodRough,
    roughness: 0.82,
  });
  const roofMat = makeCartoonRoofMat(0xffffff, textures.roof, textures);
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffefc1,
    emissive: 0xffb84d,
    emissiveIntensity: 0.2,
    roughness: 0.26,
  });
  lanternBulbs.push(winGlowMat);

  const plinth = new THREE.Mesh(
    createBeveledBoxGeometry(5.68, 0.38, 4.08, 0.05, 0.45),
    makeCartoonStoneMat(0xb4aca0, textures)
  );
  plinth.position.set(0, 0.19, 0);
  plinth.receiveShadow = true;
  house.add(plinth);

  const porch = new THREE.Mesh(createBeveledBoxGeometry(5.88, 0.34, 2.22, 0.035), trimMat);
  porch.position.set(0, 0.17, 1.95);
  porch.receiveShadow = true;
  porch.castShadow = true;
  const porchStep = new THREE.Mesh(
    createBeveledBoxGeometry(1.78, 0.18, 0.5, 0.035, 0.55),
    makeCartoonStoneMat(0xcac1b2, textures)
  );
  porchStep.position.set(0, 0.09, 3.22);
  house.add(porch, porchStep);

  const walls = new THREE.Mesh(createBeveledBoxGeometry(5.4, 2.75, 3.8, 0.06, 0.32), wallMat);
  walls.position.set(0, 0.35 + 1.375, 0);
  walls.castShadow = true;
  walls.receiveShadow = true;
  house.add(walls);

  [
    [-2.7, 1.9], [2.7, 1.9], [-2.7, -1.9], [2.7, -1.9],
  ].forEach(([px, pz]) => {
    const col = new THREE.Mesh(createBeveledBoxGeometry(0.28, 2.86, 0.28, 0.03), trimMat);
    col.position.set(px, 0.35 + 1.43, pz);
    col.castShadow = true;
    house.add(col);
  });

  // Turned LatheGeometry coastal porch columns & beveled railings flanking doorway
  const porchColGeo = createLathedColumnGeometry(0.115, 0.092, 2.45);
  [-2.5, 2.5].forEach((px) => {
    const pCol = new THREE.Mesh(porchColGeo, trimMat);
    pCol.position.set(px, 0.32, 2.82);
    pCol.castShadow = true;
    const rail = new THREE.Mesh(createBeveledBoxGeometry(1.75, 0.1, 0.1, 0.02), trimMat);
    rail.position.set(px < 0 ? -1.6 : 1.6, 0.95, 2.82);
    const railPost = new THREE.Mesh(createBeveledBoxGeometry(0.13, 0.65, 0.13, 0.02), trimMat);
    railPost.position.set(px < 0 ? -0.78 : 0.78, 0.66, 2.82);
    house.add(pCol, rail, railPost);
  });

  // True overhanging pitched gable roof with glazed terracotta tiles
  const roof = createPitchedRoof(5.4, 4.9, 2.15, 0.52, roofMat, trimMat);
  roof.position.set(0, 3.04, 0.55);
  house.add(roof);

  const doorFrame = new THREE.Mesh(createBeveledBoxGeometry(1.34, 2.02, 0.16, 0.025), trimMat);
  doorFrame.position.set(0, 1.32, 1.92);
  const door = new THREE.Mesh(
    createBeveledBoxGeometry(1.12, 1.88, 0.18, 0.025, 0.6),
    makeCartoonDoorMat(0x3b8ea5, textures)
  );
  door.position.set(0, 1.28, 1.95);
  house.add(doorFrame, door);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xf6c945, metalness: 0.85, roughness: 0.18 })
  );
  knob.position.set(0.35, 1.18, 2.07);
  house.add(knob);

  [-1.65, 1.65].forEach((wx) => {
    const win = createWindowWithShutters(0.84, 0.78, winGlowMat, trimMat, 0x3b8ea5, false, textures);
    win.position.set(wx, 1.82, 1.94);
    house.add(win);
  });

  // House Lv.2 Upgrade Group (flower boxes, porch fairy lights, pitched side wing)
  const houseLv2Group = new THREE.Group();
  houseLv2Group.visible = false;
  [-1.65, 1.65].forEach((wx) => {
    const box = new THREE.Mesh(createBeveledBoxGeometry(1.2, 0.24, 0.34, 0.025), trimMat);
    box.position.set(wx, 1.26, 2.1);
    const bloom = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 7),
      new THREE.MeshPhysicalMaterial({ color: 0xff6b81, roughness: 0.38, clearcoat: 0.25 })
    );
    bloom.position.set(wx - 0.28, 1.44, 2.1);
    const bloom2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 8, 7),
      new THREE.MeshPhysicalMaterial({ color: 0xffd166, roughness: 0.38, clearcoat: 0.25 })
    );
    bloom2.position.set(wx + 0.25, 1.44, 2.1);
    houseLv2Group.add(box, bloom, bloom2);
  });
  for (let i = -2; i <= 2; i++) {
    const fairy = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), winGlowMat);
    fairy.position.set(i * 1.1, 2.68 - Math.abs(i) * 0.04, 2.75);
    houseLv2Group.add(fairy);
  }
  const sideWing = new THREE.Mesh(createBeveledBoxGeometry(1.85, 2.25, 3.2, 0.05, 0.35), wallMat);
  sideWing.position.set(3.4, 0.35 + 1.12, 0);
  sideWing.castShadow = true;
  const sideRoof = createPitchedRoof(1.85, 3.2, 1.25, 0.32, roofMat, trimMat);
  sideRoof.position.set(3.4, 0.35 + 2.24, 0);
  houseLv2Group.add(sideWing, sideRoof);
  house.add(houseLv2Group);

  // House Lv.3 Upgrade Group (grand coral villa tower & gold trim!)
  const houseLv3Group = new THREE.Group();
  houseLv3Group.visible = false;
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf6c945, metalness: 0.84, roughness: 0.22 });
  const tower = new THREE.Mesh(createBeveledBoxGeometry(2.1, 3.9, 2.1, 0.05, 0.35), wallMat);
  tower.position.set(-3.2, 1.95, -0.3);
  tower.castShadow = true;
  const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(1.95, 2.0, 4), roofMat);
  towerRoof.rotation.y = Math.PI / 4;
  towerRoof.position.set(-3.2, 4.8, -0.3);
  towerRoof.castShadow = true;
  const spire = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), goldMat);
  spire.position.set(-3.2, 5.9, -0.3);
  const crest = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 10, 18), goldMat);
  crest.position.set(0, 2.65, 2.02);
  houseLv3Group.add(tower, towerRoof, spire, crest);
  house.add(houseLv3Group);

  const porchLantern = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), winGlowMat);
  porchLantern.position.set(1.05, 2.25, 2.5);
  house.add(porchLantern);
  const porchLight = new THREE.PointLight(0xffb454, 0.35, 9);
  porchLight.position.set(1.05, 2.3, 2.8);
  house.add(porchLight);
  lanternLights.push(porchLight);

  const chimney = new THREE.Mesh(
    createBeveledBoxGeometry(0.76, 1.75, 0.76, 0.04, 0.65),
    makeCartoonStoneMat(0xc0b2a0, textures)
  );
  chimney.position.set(-1.6, 4.65, -0.7);
  chimney.castShadow = true;
  const chimneyCap = new THREE.Mesh(
    createBeveledBoxGeometry(0.94, 0.17, 0.94, 0.03, 0.65),
    makeCartoonStoneMat(0x9b9084, textures)
  );
  chimneyCap.position.set(-1.6, 5.56, -0.7);
  house.add(chimney, chimneyCap);

  const smokePuffs: { mesh: THREE.Mesh; t: number }[] = [];
  const smokeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, roughness: 1 });
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), smokeMat.clone());
    puff.position.set(-1.6, 5.75 + i * 0.6, -0.7);
    house.add(puff);
    smokePuffs.push({ mesh: puff, t: i / 4 });
  }

  const houseHit = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.4, 5.2), new THREE.MeshBasicMaterial({ visible: false }));
  houseHit.position.set(0, 1.7, -7.4);
  houseHit.userData = { kind: 'house' };
  islandGroup.add(houseHit);

  // 6. Quiet North-West Scenic Meadow (sculpted organic boulder!)
  const nwRock = new THREE.Mesh(
    createOrganicRockGeometry(1.15, 2, 101, 0.72),
    makeCartoonStoneMat(0xa3adb6, textures)
  );
  nwRock.scale.set(1.26, 1.0, 1.0);
  nwRock.position.set(-9.6, 0.28, -7.0);
  nwRock.castShadow = true;
  nwRock.receiveShadow = true;
  islandGroup.add(nwRock);
  islandGroup.add(createLushFlowerBed(0xffd166, -8.4, -6.2, bushLeafMat));

  // 7. West Livestock Barn & Fenced Pasture ("Kandang Ternak" — Harvest Moon Gambrel Barn!)
  const barn = new THREE.Group();
  barn.position.set(-12.4, 0, -0.4);
  barn.rotation.y = Math.PI / 2 - 0.1;
  islandGroup.add(barn);
  addShadowPad(-12.4, -0.4, 3.6, 4.8);

  const barnTrimMat = makeCartoonPlasterMat(0xfbf5ea, textures);
  const barnFoundation = new THREE.Mesh(
    createBeveledBoxGeometry(4.04, 0.36, 2.84, 0.045, 0.5),
    makeCartoonStoneMat(0xa8acb0, textures)
  );
  barnFoundation.position.y = 0.18;
  const barnBody = new THREE.Mesh(
    createBeveledBoxGeometry(3.8, 2.25, 2.6, 0.055, 0.38),
    new THREE.MeshStandardMaterial({
      color: 0xd85540,
      map: textures.wood,
      normalMap: textures.woodNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: textures.woodRough,
      roughness: 0.76,
    })
  );
  barnBody.position.y = 0.35 + 1.125;
  barnBody.castShadow = true;
  barnBody.receiveShadow = true;
  [-1.88, 1.88].forEach((bx) => {
    [-1.28, 1.28].forEach((bz) => {
      const post = new THREE.Mesh(createBeveledBoxGeometry(0.18, 2.32, 0.18, 0.02), barnTrimMat);
      post.position.set(bx, 0.35 + 1.14, bz);
      barn.add(post);
    });
  });
  const barnRoof = createGambrelRoof(
    3.8,
    2.6,
    1.65,
    0.38,
    makeCartoonRoofMat(0xe2a246, textures.roofNeutral, textures),
    barnTrimMat
  );
  barnRoof.position.y = 0.35 + 2.22;
  // White X-braced double barn door
  const barnDoorBg = new THREE.Mesh(
    createBeveledBoxGeometry(1.38, 1.48, 0.12, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xa13b2c, normalMap: textures.woodNormal, normalScale: new THREE.Vector2(0.45, 0.45), roughness: 0.78 })
  );
  barnDoorBg.position.set(0, 0.35 + 0.74, 1.32);
  const doorBorderT = new THREE.Mesh(createBeveledBoxGeometry(1.48, 0.12, 0.14, 0.02), barnTrimMat);
  doorBorderT.position.set(0, 0.35 + 1.46, 1.33);
  const doorMid = new THREE.Mesh(createBeveledBoxGeometry(0.1, 1.48, 0.14, 0.015), barnTrimMat);
  doorMid.position.set(0, 0.35 + 0.74, 1.33);
  [-0.36, 0.36].forEach((dx) => {
    const brace1 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 0.14), barnTrimMat);
    brace1.position.set(dx, 0.35 + 0.74, 1.33);
    brace1.rotation.z = 0.92;
    const brace2 = brace1.clone();
    brace2.rotation.z = -0.92;
    barn.add(brace1, brace2);
  });
  barn.add(barnFoundation, barnBody, barnRoof, barnDoorBg, doorBorderT, doorMid);

  // Fenced grazing area around (-11.5, 2.5)
  const fenceMat = new THREE.MeshStandardMaterial({
    color: 0xdfb988,
    map: textures.wood,
    normalMap: textures.woodNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.84,
  });
  const pasturePosts: [number, number][] = [
    [-14.2, 1.0], [-14.2, 4.4], [-11.5, 4.6], [-8.8, 4.4],
  ];
  pasturePosts.forEach(([fx, fz]) => {
    const p = new THREE.Mesh(createBeveledBoxGeometry(0.18, 0.65, 0.18, 0.025), fenceMat);
    p.position.set(fx, 0.3, fz);
    islandGroup.add(p);
  });
  const rail1 = new THREE.Mesh(createBeveledBoxGeometry(5.5, 0.11, 0.11, 0.02), fenceMat);
  rail1.position.set(-11.5, 0.42, 4.5);
  const rail2 = new THREE.Mesh(createBeveledBoxGeometry(0.11, 0.11, 3.6, 0.02), fenceMat);
  rail2.position.set(-14.2, 0.42, 2.7);
  islandGroup.add(rail1, rail2);

  // Animal Feed Trough
  const trough = new THREE.Mesh(createBeveledBoxGeometry(1.32, 0.42, 0.72, 0.03), trimMat);
  trough.position.set(POIS.feedTrough.x, 0.21, POIS.feedTrough.z);
  trough.castShadow = true;
  const feedHayMesh = new THREE.Mesh(
    createBeveledBoxGeometry(1.1, 0.2, 0.54, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xf6d159, normalMap: textures.fabricNormal, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.88 })
  );
  feedHayMesh.position.set(POIS.feedTrough.x, 0.4, POIS.feedTrough.z);
  islandGroup.add(trough, feedHayMesh);

  const troughHit = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 1.4), new THREE.MeshBasicMaterial({ visible: false }));
  troughHit.position.set(POIS.feedTrough.x, 0.5, POIS.feedTrough.z);
  troughHit.userData = { kind: 'feed_trough' };
  islandGroup.add(troughHit);

  // 8. Stone Wishing Well (stone masonry PBR + turned Lathe columns + glistening water!)
  const well = new THREE.Group();
  well.position.copy(POIS.well);
  islandGroup.add(well);
  addShadowPad(POIS.well.x, POIS.well.z, 2.8, 2.8);
  const wellBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.22, 0.18, 16),
    makeCartoonStoneMat(0x9ca4ac, textures)
  );
  wellBase.position.y = 0.09;
  const wellRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.04, 0.78, 18),
    makeCartoonStoneMat(0xc4cbd1, textures)
  );
  wellRing.position.y = 0.48;
  wellRing.castShadow = true;
  wellRing.receiveShadow = true;
  const wellWater = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.76, 0.12, 18),
    new THREE.MeshPhysicalMaterial({
      color: 0x3ad0ea,
      map: textures.water,
      normalMap: textures.waterNormal,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.1,
      clearcoat: 0.75,
    })
  );
  wellWater.position.y = 0.8;
  const wellPostGeo = createLathedColumnGeometry(0.085, 0.072, 1.62);
  [-0.86, 0.86].forEach((px) => {
    const post = new THREE.Mesh(wellPostGeo, trimMat);
    post.position.set(px, 0.68, 0);
    post.castShadow = true;
    well.add(post);
  });
  const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.72, 10), trimMat);
  roller.rotation.z = Math.PI / 2;
  roller.position.y = 1.62;
  const wellRoof = createPitchedRoof(1.9, 1.55, 0.82, 0.25, roofMat, trimMat);
  wellRoof.position.y = 2.24;
  well.add(wellBase, wellRing, wellWater, roller, wellRoof);

  const wellHit = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 2.8, 8), new THREE.MeshBasicMaterial({ visible: false }));
  wellHit.position.set(POIS.well.x, 1.4, POIS.well.z);
  wellHit.userData = { kind: 'well' };
  islandGroup.add(wellHit);

  // 9. Shipping Bin ("Kotak Kirim")
  const bin = new THREE.Group();
  bin.position.copy(POIS.shippingBin);
  islandGroup.add(bin);
  addShadowPad(POIS.shippingBin.x, POIS.shippingBin.z, 2.2, 1.9);
  const binBody = new THREE.Mesh(createBeveledBoxGeometry(1.35, 0.88, 1.05, 0.035), trimMat);
  binBody.position.y = 0.44;
  binBody.castShadow = true;
  binBody.receiveShadow = true;
  const binLid = new THREE.Mesh(
    createBeveledBoxGeometry(1.46, 0.17, 1.16, 0.03),
    new THREE.MeshStandardMaterial({
      color: 0x996537,
      map: textures.wood,
      normalMap: textures.woodNormal,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.78,
    })
  );
  binLid.position.y = 0.94;
  binLid.rotation.x = -0.14;
  binLid.castShadow = true;
  const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 14), goldMat);
  emblem.rotation.x = Math.PI / 2;
  emblem.position.set(0, 0.48, 0.54);
  bin.add(binBody, binLid, emblem);

  const binHit = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.6, 1.6), new THREE.MeshBasicMaterial({ visible: false }));
  binHit.position.set(POIS.shippingBin.x, 0.8, POIS.shippingBin.z);
  binHit.userData = { kind: 'bin' };
  islandGroup.add(binHit);

  // 10. East Timber Bridge leading straight into Kota Karang ("→ Kota Karang")
  const eastBridge = new THREE.Group();
  eastBridge.position.set(13.6, -0.05, 1.0);
  islandGroup.add(eastBridge);

  const bDeck = new THREE.Mesh(createBeveledBoxGeometry(5.6, 0.24, 3.0, 0.03), trimMat);
  bDeck.position.set(1.2, 0.08, 0);
  bDeck.receiveShadow = true;
  bDeck.castShadow = true;
  eastBridge.add(bDeck);

  [-1.36, 1.36].forEach((bz) => {
    const rail = new THREE.Mesh(createBeveledBoxGeometry(5.6, 0.14, 0.14, 0.02), trimMat);
    rail.position.set(1.2, 0.72, bz);
    eastBridge.add(rail);
    [-1.2, 0.8, 2.8].forEach((bx) => {
      const post = new THREE.Mesh(createBeveledBoxGeometry(0.18, 0.86, 0.18, 0.025), trimMat);
      post.position.set(bx, 0.42, bz);
      eastBridge.add(post);
    });
  });

  // Welcoming stone/lantern bridge archway + directional signpost
  const signPost = new THREE.Mesh(createBeveledBoxGeometry(0.18, 1.65, 0.18, 0.02), trimMat);
  signPost.position.set(-1.4, 0.82, -1.75);
  const signBoard = new THREE.Mesh(
    createBeveledBoxGeometry(1.3, 0.52, 0.12, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xf6d58e, normalMap: textures.woodNormal, normalScale: new THREE.Vector2(0.3, 0.3), roughness: 0.72 })
  );
  signBoard.position.set(-1.25, 1.48, -1.75);
  const bridgeBulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), winGlowMat);
  bridgeBulb.position.set(-1.2, 0.96, 1.36);
  const bridgeLight = new THREE.PointLight(0xffbe66, 0.45, 9);
  bridgeLight.position.set(-1.2, 1.15, 1.36);
  eastBridge.add(signPost, signBoard, bridgeBulb, bridgeLight);
  lanternLights.push(bridgeLight);

  // Stepping stones leading from the garden right side to East Bridge
  [
    [8.2, 1.0], [9.8, 1.0], [11.4, 1.0],
  ].forEach(([sx, sz], i) => {
    const step = new THREE.Mesh(createOrganicRockGeometry(0.65, 1, 60 + i, 0.16), stoneMat);
    step.scale.set(1.18, 1, 0.85);
    step.position.set(sx, 0.02, sz);
    step.receiveShadow = true;
    islandGroup.add(step);
  });

  const bridgeHit = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.5, 3.6), new THREE.MeshBasicMaterial({ visible: false }));
  bridgeHit.position.set(14.0, 1.0, 1.0);
  bridgeHit.userData = { kind: 'town_enter' };
  islandGroup.add(bridgeHit);

  // 11. Southern Wooden Pier + Sculpted Rowboat
  const pier = new THREE.Group();
  pier.position.set(0, -0.1, 10.6);
  islandGroup.add(pier);

  const deck = new THREE.Mesh(createBeveledBoxGeometry(2.5, 0.22, 6.4, 0.03), trimMat);
  deck.position.set(0, 0.08, 2.8);
  deck.receiveShadow = true;
  deck.castShadow = true;
  pier.add(deck);

  [-1.08, 1.08].forEach((px) => {
    [0.5, 2.8, 5.4].forEach((pz) => {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.9, 9), trimMat);
      piling.position.set(px, -0.45, pz);
      piling.castShadow = true;
      pier.add(piling);
    });
  });

  const pierBulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), winGlowMat);
  pierBulb.position.set(1.08, 0.68, 5.4);
  pier.add(pierBulb);
  const pierLight = new THREE.PointLight(0xffbe66, 0.35, 9);
  pierLight.position.set(1.08, 0.8, 5.4);
  pier.add(pierLight);
  lanternLights.push(pierLight);

  const dockHit = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.4, 3.6), new THREE.MeshBasicMaterial({ visible: false }));
  dockHit.position.set(0, -0.1, 16.6);
  dockHit.userData = { kind: 'fish' };
  islandGroup.add(dockHit);

  // Sculpted bobbing cartoon rowboat (curved boat hull ExtrudeGeometry instead of box!)
  const boat = new THREE.Group();
  boat.position.set(-3.4, -0.68, 15.6);
  boat.rotation.y = -0.3;
  const boatShape = new THREE.Shape();
  boatShape.moveTo(0, -1.28);
  boatShape.quadraticCurveTo(0.68, -0.65, 0.6, 0.85);
  boatShape.quadraticCurveTo(0.55, 1.24, 0, 1.26);
  boatShape.quadraticCurveTo(-0.55, 1.24, -0.6, 0.85);
  boatShape.quadraticCurveTo(-0.68, -0.65, 0, -1.28);
  const hullGeo = new THREE.ExtrudeGeometry(boatShape, {
    depth: 0.38,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 12,
  });
  hullGeo.rotateX(Math.PI / 2);
  const hull = new THREE.Mesh(
    hullGeo,
    new THREE.MeshPhysicalMaterial({ color: 0xf7efe4, roughness: 0.42, clearcoat: 0.35 })
  );
  hull.position.y = 0.22;
  hull.castShadow = true;
  const trimGeo = new THREE.ExtrudeGeometry(boatShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.05,
    bevelSegments: 1,
    curveSegments: 12,
  });
  trimGeo.rotateX(Math.PI / 2);
  const boatTrim = new THREE.Mesh(
    trimGeo,
    new THREE.MeshPhysicalMaterial({ color: 0xff6b5d, roughness: 0.36, clearcoat: 0.45 })
  );
  boatTrim.position.y = 0.26;
  const seat = new THREE.Mesh(createBeveledBoxGeometry(1.02, 0.1, 0.4, 0.02), trimMat);
  seat.position.y = 0.12;
  boat.add(hull, boatTrim, seat);
  islandGroup.add(boat);

  // 12. Decoration Container
  const decorationGroup = new THREE.Group();
  islandGroup.add(decorationGroup);

  // 13. Festival Bunting & Floating Sea Lanterns (single InstancedMesh for flags!)
  const festivalGroup = new THREE.Group();
  festivalGroup.visible = false;
  islandGroup.add(festivalGroup);
  const flagColors = [0xff6b6b, 0xffd93d, 0x6bcb77, 0x4d96ff, 0xff9f43];
  const farmFlags = Array.from({ length: 11 }, (_, i) => {
    const t = (i / 10) * 2 - 1;
    return {
      x: t * 5.8,
      y: 3.1 - Math.cos(t * 1.1) * 0.4,
      z: -2.1,
      colorHex: flagColors[i % flagColors.length],
    };
  });
  festivalGroup.add(createInstancedBuntingFlags(farmFlags));

  // GPU Instanced swaying grass meadow, colorful wildflowers & coastal shoreline pebbles
  const farmMeadow = createInstancedMeadow({
    seed: 1019,
    grassCount: 230,
    flowerCount: 52,
    rx: 14.6,
    rz: 10.6,
    centerZ: -1.2,
    y: 0.02,
    excludeBoxes: [
      { minX: -farmW / 2 - 0.65, maxX: farmW / 2 + 0.65, minZ: farmCenterZ - farmD / 2 - 0.65, maxZ: farmCenterZ + farmD / 2 + 0.65 }, // Farm garden
      { minX: -4.8, maxX: 4.8, minZ: -11.4, maxZ: -4.4 }, // House & porch
      { minX: -14.8, maxX: -8.2, minZ: -3.2, maxZ: 5.0 }, // Barn & grazing pasture
      { minX: -1.2, maxX: 1.2, minZ: -5.8, maxZ: 10.8 }, // Central stepping path
      { minX: 7.4, maxX: 15.8, minZ: -0.6, maxZ: 2.6 }, // East bridge path
    ],
    excludeCircles: [
      { x: POIS.well.x, z: POIS.well.z, r: 1.85 },
      { x: POIS.shippingBin.x, z: POIS.shippingBin.z, r: 1.45 },
      { x: -9.6, z: -7.0, r: 1.9 },
    ],
    textures,
  });
  islandGroup.add(farmMeadow.group);
  leafMats.push(farmMeadow.grassMat);

  islandGroup.add(
    createInstancedShorePebbles({
      seed: 1123,
      count: 74,
      innerRx: 15.4,
      innerRz: 11.4,
      outerRx: 17.6,
      outerRz: 14.2,
      centerZ: 0.2,
      y: -0.16,
      excludeBoxes: [
        { minX: 11.6, maxX: 18.8, minZ: -1.2, maxZ: 3.2 }, // East bridge
        { minX: -2.2, maxX: 2.2, minZ: 9.6, maxZ: 17.5 }, // South pier
      ],
      textures,
    })
  );
  const festivalLanterns: THREE.Group[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const lg = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.12, 8), new THREE.MeshStandardMaterial({ color: 0xffe4b5 }));
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 8, 8),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffd166 : 0xff9ec7 })
    );
    glow.position.y = 0.28;
    lg.add(base, glow);
    lg.position.set(Math.cos(a) * 18.8, -0.68, Math.sin(a) * 17.5);
    festivalGroup.add(lg);
    festivalLanterns.push(lg);
  }

  // 14. Swaying Palm Trees with 3D curved V-ribbed fronds framing expanded island
  [
    [-14.6, -5.8, 1.15, 0.32, 0.4],
    [-13.0, 8.2, 1.0, 0.28, 1.4],
    [13.4, -6.2, 1.2, 0.3, -2.5],
    [13.8, 6.8, 0.96, 0.34, -1.6],
    [-6.2, -10.8, 1.05, 0.26, 0.9],
    [7.2, -9.8, 1.12, 0.28, -0.8],
    [13.6, -2.6, 0.95, 0.3, -1.9],
  ].forEach(([x, z, sc, lean, rotY]) => {
    const palm = createLushPalm(sc, lean, palmLeafMat, palmLeafLightMat, textures);
    palm.position.set(x, -0.1, z);
    palm.rotation.y = rotY;
    islandGroup.add(palm);
    addShadowPad(x, z, 1.9, 1.9);
    palms.push(palm);
  });

  // Outer sculpted organic coastal boulders for scenic depth (outside walkable ellipse)
  const coastalRockMat = makeCartoonStoneMat(0x96a2ac, textures);
  [
    [-17.0, 4.5, 1.05], [-15.8, -9.5, 1.2], [16.8, -8.0, 1.1], [15.4, 9.6, 0.95], [7.8, 12.2, 0.85],
  ].forEach(([rx, rz, sc], idx) => {
    const boulder = new THREE.Mesh(createOrganicRockGeometry(1.0 * sc, 1, 200 + idx * 13, 0.72), coastalRockMat);
    boulder.scale.set(1.22, 1.0, 1.05);
    boulder.position.set(rx, -0.35, rz);
    boulder.castShadow = true;
    boulder.receiveShadow = true;
    islandGroup.add(boulder);
  });

  // Tropical flowers
  const flowerColors = [0xff6f81, 0xffd166, 0xf06595, 0xff9f43];
  [
    [-4.2, -6.2], [4.0, -6.4], [-7.4, -0.8], [-8.2, 6.4],
    [8.2, 3.6], [4.5, 8.2], [-4.6, 8.0], [3.6, -4.4],
  ].forEach(([fx, fz], i) => {
    islandGroup.add(createLushFlowerBed(flowerColors[i % flowerColors.length], fx, fz, bushLeafMat));
  });

  // Clouds
  [
    [-18, 14, -22, 1.4],
    [16, 16, -24, 1.7],
    [2, 18, -32, 2.0],
    [-22, 13, 8, 1.2],
    [24, 15, 6, 1.3],
  ].forEach(([cx, cy, cz, sc]) => {
    const c = createCloud(sc);
    c.position.set(cx, cy, cz);
    islandGroup.add(c);
    clouds.push(c);
  });

  // Seagulls
  const seagulls: WorldRefs['seagulls'] = [];
  const gullMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let i = 0; i < 3; i++) {
    const group = new THREE.Group();
    const lw = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.06, 0.2), gullMat);
    lw.position.x = -0.32;
    const rw = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.06, 0.2), gullMat);
    rw.position.x = 0.32;
    group.add(lw, rw);
    islandGroup.add(group);
    seagulls.push({
      group,
      angle: i * 2.1,
      radius: 15 + i * 3.5,
      height: 8.8 + i * 1.4,
      speed: 0.22 + i * 0.06,
    });
  }

  // Butterflies
  const butterflies: WorldRefs['butterflies'] = [];
  const bfColors = [0xffde59, 0x7ce8ff, 0xff9ec7];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group();
    const m = new THREE.MeshBasicMaterial({ color: bfColors[i % bfColors.length], side: THREE.DoubleSide });
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), m);
    l.position.x = -0.08;
    const r = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), m);
    r.position.x = 0.08;
    g.add(l, r);
    const base = new THREE.Vector3(-4 + i * 2.6, 1.35, 1 + (i % 2) * 3.2);
    g.position.copy(base);
    islandGroup.add(g);
    butterflies.push({ group: g, base, phase: i * 1.7, wings: [l, r] });
  }

  // Fireflies (mounted on scene so evening/night glow appears in both Farm & Town!)
  const ffCount = 34;
  const ffPos = new Float32Array(ffCount * 3);
  for (let i = 0; i < ffCount; i++) {
    ffPos[i * 3] = (Math.random() - 0.5) * 24;
    ffPos[i * 3 + 1] = 0.8 + Math.random() * 2.8;
    ffPos[i * 3 + 2] = -7 + Math.random() * 16;
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const fireflies = new THREE.Points(
    ffGeo,
    new THREE.PointsMaterial({ color: 0xffe97f, size: 0.24, transparent: true, opacity: 0, depthWrite: false })
  );
  scene.add(fireflies);

  // Seasonal Ambient Particles (Semi petals / Panas sparkles / Gugur leaves / Hujan mist)
  const spCount = 64;
  const spPos = new Float32Array(spCount * 3);
  for (let i = 0; i < spCount; i++) {
    spPos[i * 3] = (Math.random() - 0.5) * 28;
    spPos[i * 3 + 1] = Math.random() * 11;
    spPos[i * 3 + 2] = (Math.random() - 0.5) * 22;
  }
  const spGeo = new THREE.BufferGeometry();
  spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  const seasonParticleMat = new THREE.PointsMaterial({
    color: 0xffb3c6,
    size: 0.22,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const seasonParticles = new THREE.Points(spGeo, seasonParticleMat);
  scene.add(seasonParticles);

  return {
    islandGroup,
    waterMesh,
    foamRing,
    palms,
    clouds,
    boat,
    seagulls,
    butterflies,
    fireflies,
    smokePuffs,
    lanternLights,
    lanternBulbs,
    plotMeshes,
    forageMeshes: new Map(),
    decorationGroup,
    festivalGroup,
    festivalLanterns,
    houseLv2Group,
    houseLv3Group,
    feedHayMesh,
    skyDome,
    skyUniforms,
    grassMat,
    beachMat,
    leafMats,
    seasonParticles,
    seasonParticleMat,
  };
}
