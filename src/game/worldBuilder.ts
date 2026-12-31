import * as THREE from 'three';
import { CROPS, DECORATIONS, FARM_COLS, FARM_ROWS, TILE_SIZE, gridToWorld } from './data';
import type { TextureBundle } from './textures';
import type { CropId, DecorationId, PlotObstacle, PlotState } from './types';
import { createNpcCharacter, createShopkeeperSari } from './character';

export const POIS = {
  houseDoor: new THREE.Vector3(0, 0, -5.8),
  well: new THREE.Vector3(-6.2, 0, -4.4),
  shippingBin: new THREE.Vector3(6.2, 0, -4.4),
  shopStall: new THREE.Vector3(9.4, 0, -0.5),
  sariNpc: new THREE.Vector3(8.5, 0, 0.5),
  budiNpc: new THREE.Vector3(-8.4, 0, 3.2),
  mayaNpc: new THREE.Vector3(4.8, 0, 10.6),
  mineEntrance: new THREE.Vector3(-9.6, 0, -7.2),
  barnDoor: new THREE.Vector3(-12.2, 0, 0.4),
  feedTrough: new THREE.Vector3(-9.5, 0, 0.6),
  dockEnd: new THREE.Vector3(0, 0, 14.8),
  diveBuoy: new THREE.Vector3(2.8, 0, 13.8),
};

export interface WorldRefs {
  islandGroup: THREE.Group;
  waterMesh: THREE.Mesh;
  foamRing: THREE.Mesh;
  palms: THREE.Group[];
  clouds: THREE.Group[];
  boat: THREE.Group;
  diveBuoy: THREE.Group;
  seagulls: { group: THREE.Group; angle: number; radius: number; height: number; speed: number }[];
  butterflies: { group: THREE.Group; base: THREE.Vector3; phase: number; wings: THREE.Mesh[] }[];
  fireflies: THREE.Points;
  smokePuffs: { mesh: THREE.Mesh; t: number }[];
  lanternLights: THREE.PointLight[];
  lanternBulbs: THREE.MeshStandardMaterial[];
  sari: { root: THREE.Group; update: (elapsed: number) => void };
  budi: { root: THREE.Group; update: (elapsed: number) => void };
  maya: { root: THREE.Group; update: (elapsed: number) => void };
  plotMeshes: Map<string, { tile: THREE.Mesh; border: THREE.Mesh; propGroup: THREE.Group; hitBox: THREE.Mesh }>;
  forageMeshes: Map<string, THREE.Group>;
  decorationGroup: THREE.Group;
  festivalGroup: THREE.Group;
  festivalLanterns: THREE.Group[];
  houseLv2Group: THREE.Group;
  houseLv3Group: THREE.Group;
  feedHayMesh: THREE.Mesh;
  skyDome: THREE.Mesh;
  skyUniforms: { topColor: { value: THREE.Color }; bottomColor: { value: THREE.Color } };
}

function createPalmTree(scale = 1, lean = 0.25): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0xa2744a, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3ea64b, roughness: 0.72, side: THREE.DoubleSide });
  const leafLightMat = new THREE.MeshStandardMaterial({ color: 0x56be54, roughness: 0.72, side: THREE.DoubleSide });
  const cocoMat = new THREE.MeshStandardMaterial({ color: 0x6f4a27, roughness: 0.85 });

  let currY = 0;
  let currX = 0;
  const segs = 6;
  for (let i = 0; i < segs; i++) {
    const rBot = 0.28 - i * 0.028;
    const rTop = 0.24 - i * 0.025;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 0.75, 8), trunkMat);
    const tilt = lean * (i / segs);
    seg.position.set(currX, currY + 0.36, 0);
    seg.rotation.z = -tilt;
    seg.castShadow = true;
    g.add(seg);
    currX += Math.sin(tilt) * 0.62;
    currY += Math.cos(tilt) * 0.68;
  }

  const crown = new THREE.Group();
  crown.position.set(currX, currY, 0);
  g.add(crown);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const coco = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), cocoMat);
    coco.position.set(Math.cos(a) * 0.2, -0.15, Math.sin(a) * 0.2);
    crown.add(coco);
  }

  const frondCount = 7;
  for (let i = 0; i < frondCount; i++) {
    const angle = (i / frondCount) * Math.PI * 2;
    const frondPivot = new THREE.Group();
    frondPivot.rotation.y = angle;
    const frond = new THREE.Mesh(
      new THREE.ConeGeometry(0.46, 2.25, 5),
      i % 2 === 0 ? leafMat : leafLightMat
    );
    frond.scale.set(0.95, 1, 0.2);
    frond.rotation.z = -Math.PI * 0.38;
    frond.position.set(0.98, 0.24, 0);
    frond.castShadow = true;
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.3, 1.0, 4),
      i % 2 === 0 ? leafLightMat : leafMat
    );
    tip.scale.set(0.9, 1, 0.16);
    tip.rotation.z = -Math.PI * 0.68;
    tip.position.set(2.05, -0.05, 0);
    frondPivot.add(frond, tip);
    crown.add(frondPivot);
  }

  g.scale.setScalar(scale);
  return g;
}

function createFlowerCluster(color: number, x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  const petalMat = new THREE.MeshStandardMaterial({ color, roughness: 0.55 });
  const centerMat = new THREE.MeshStandardMaterial({ color: 0xffdf6b, roughness: 0.4 });
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x45a34e, roughness: 0.85 });

  const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 7), bushMat);
  tuft.scale.set(1.2, 0.55, 1.1);
  tuft.position.y = 0.12;
  g.add(tuft);

  for (let i = 0; i < 4; i++) {
    const a = i * 1.65 + x * 0.3;
    const dist = 0.16 + (i % 2) * 0.14;
    const flower = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), petalMat);
    flower.scale.set(1, 0.55, 1);
    flower.position.set(Math.cos(a) * dist, 0.28 + (i % 2) * 0.06, Math.sin(a) * dist);
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), centerMat);
    center.position.set(flower.position.x, flower.position.y + 0.04, flower.position.z);
    g.add(flower, center);
  }
  g.position.set(x, 0, z);
  return g;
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

export function buildObstacleMesh(obstacle: PlotObstacle): THREE.Group | null {
  if (obstacle === 'none') return null;
  const g = new THREE.Group();

  if (obstacle === 'stone') {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x9aa4ad, roughness: 0.88 });
    const mossMat = new THREE.MeshStandardMaterial({ color: 0x67b35e, roughness: 0.9 });
    const r1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), rockMat);
    r1.scale.set(1.15, 0.78, 0.95);
    r1.position.set(-0.05, 0.22, 0);
    r1.castShadow = true;
    const r2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), rockMat);
    r2.position.set(0.22, 0.14, 0.18);
    r2.castShadow = true;
    const moss = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 6), mossMat);
    moss.scale.set(1.3, 0.4, 1);
    moss.position.set(-0.1, 0.42, 0.02);
    g.add(r1, r2, moss);
  } else if (obstacle === 'twig') {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8f6239, roughness: 0.9 });
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.95, 7), woodMat);
    b1.rotation.z = Math.PI * 0.48;
    b1.rotation.y = 0.4;
    b1.position.y = 0.08;
    b1.castShadow = true;
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.65, 7), woodMat);
    b2.rotation.z = Math.PI * 0.46;
    b2.rotation.y = -0.8;
    b2.position.set(0.08, 0.11, 0.15);
    b2.castShadow = true;
    g.add(b1, b2);
  } else if (obstacle === 'weed') {
    const mat = new THREE.MeshStandardMaterial({ color: 0x4b9940, roughness: 0.85, side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.48 + (i % 2) * 0.14, 4), mat);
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

  const leafMat = new THREE.MeshStandardMaterial({ color: def.leafHex, roughness: 0.72 });
  const soilSeedMat = new THREE.MeshStandardMaterial({ color: 0xe6d3a7, roughness: 0.9 });

  if (progress <= 0.05) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const seed = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), soilSeedMat);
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
      new THREE.MeshStandardMaterial({ color: 0xf9f1eb, roughness: 0.45 })
    );
    bulb.scale.set(1.05, 0.85, 1.05);
    bulb.position.y = 0.18;
    bulb.castShadow = true;
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.45),
      new THREE.MeshStandardMaterial({ color: 0xd98aa5, roughness: 0.5 })
    );
    cap.position.y = 0.22;
    g.add(bulb, cap);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.5, 5), leafMat);
      frond.position.set(Math.cos(a) * 0.12, 0.52, Math.sin(a) * 0.12);
      frond.rotation.z = -Math.cos(a) * 0.38;
      frond.rotation.x = Math.sin(a) * 0.38;
      g.add(frond);
    }
  } else if (cropId === 'lettuce') {
    const outerMat = new THREE.MeshStandardMaterial({ color: 0x5cc464, roughness: 0.72 });
    const innerMat = new THREE.MeshStandardMaterial({ color: 0x9ce67e, roughness: 0.65 });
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
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), leafMat);
    bush.scale.set(1.2, 0.85, 1.2);
    bush.position.y = 0.26;
    bush.castShadow = true;
    g.add(bush);
    const berryMat = new THREE.MeshStandardMaterial({ color: 0xef4358, roughness: 0.35 });
    const coords = [
      [0.24, 0.24, 0.18],
      [-0.22, 0.28, 0.15],
      [0.02, 0.34, -0.26],
      [0.14, 0.44, 0.08],
    ];
    coords.forEach(([x, y, z]) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), berryMat);
      b.scale.set(0.95, 1.18, 0.95);
      b.position.set(x, y, z);
      g.add(b);
    });
  } else if (cropId === 'pineapple') {
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xf4b62e, roughness: 0.5 })
    );
    body.scale.set(0.95, 1.32, 0.95);
    body.position.y = 0.34;
    body.castShadow = true;
    g.add(body);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.48, 4), leafMat);
      spike.position.set(Math.cos(a) * 0.08, 0.82, Math.sin(a) * 0.08);
      spike.rotation.z = -Math.cos(a) * 0.35;
      spike.rotation.x = Math.sin(a) * 0.35;
      g.add(spike);
    }
  }

  if (ready) {
    const sparkle = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      new THREE.MeshBasicMaterial({ color: 0xffe46b })
    );
    sparkle.position.y = cropId === 'pineapple' ? 1.28 : 0.95;
    sparkle.name = 'ready-sparkle';
    g.add(sparkle);
  }

  return g;
}

export function buildForageMesh(itemId: 'shell' | 'coconut'): THREE.Group {
  const g = new THREE.Group();
  if (itemId === 'shell') {
    const mat = new THREE.MeshStandardMaterial({ color: 0xffadc6, roughness: 0.35 });
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.08, 0.14, 9), mat);
    fan.rotation.x = 0.25;
    fan.position.y = 0.1;
    fan.castShadow = true;
    const pearl = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xfff8f2, roughness: 0.15, metalness: 0.25 })
    );
    pearl.position.set(0, 0.2, 0.06);
    g.add(fan, pearl);
  } else {
    const coco = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x8db647, roughness: 0.68 })
    );
    coco.position.y = 0.2;
    coco.castShadow = true;
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.11, 0.08, 7),
      new THREE.MeshStandardMaterial({ color: 0x5c7c2c, roughness: 0.8 })
    );
    cap.position.y = 0.41;
    g.add(coco, cap);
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

  // 2. Crystal turquoise ocean
  const oceanGeo = new THREE.PlaneGeometry(190, 190, 24, 24);
  const waterMat = new THREE.MeshStandardMaterial({
    map: textures.water,
    color: 0x2ec4d9,
    roughness: 0.22,
    metalness: 0.08,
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
    new THREE.MeshBasicMaterial({ color: 0xe8fcff, transparent: true, opacity: 0.52, side: THREE.DoubleSide })
  );
  foamRing.rotation.x = -Math.PI / 2;
  foamRing.position.set(0, -0.86, 0.4);
  islandGroup.add(foamRing);

  // 3. Expanded sandy beach & lush green grass plateau
  const beachMat = new THREE.MeshStandardMaterial({ map: textures.sand, roughness: 0.92 });
  const beachBase = new THREE.Mesh(new THREE.CylinderGeometry(17.4, 19.4, 1.35, 36), beachMat);
  beachBase.scale.set(1.08, 1, 0.92);
  beachBase.position.set(0, -0.78, 0.2);
  beachBase.receiveShadow = true;
  islandGroup.add(beachBase);

  const grassMat = new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.88 });
  const plateau = new THREE.Mesh(new THREE.CylinderGeometry(14.8, 15.8, 0.48, 36), grassMat);
  plateau.scale.set(1.08, 1, 0.8);
  plateau.position.set(0, -0.22, -1.2);
  plateau.receiveShadow = true;
  islandGroup.add(plateau);

  // Stepping stone path from cottage -> farm -> south pier
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xded5c5, roughness: 0.9 });
  [
    [0, -5.2], [0.15, -3.9], [-0.1, -2.5], [0, -1.7],
    [0, 7.6], [0.2, 8.8], [-0.1, 9.9],
    [-4.2, -5.2], [-6.8, -6.2],
  ].forEach(([x, z], i) => {
    const step = new THREE.Mesh(new THREE.CylinderGeometry(0.55 + (i % 2) * 0.12, 0.62, 0.1, 8), stoneMat);
    step.scale.set(1.2, 1, 0.85);
    step.position.set(x, 0.02, z);
    step.receiveShadow = true;
    islandGroup.add(step);
  });

  // Raised timber farm border frame
  const woodFrameMat = new THREE.MeshStandardMaterial({ color: 0x9b6b43, roughness: 0.85 });
  const farmW = FARM_COLS * TILE_SIZE + 0.5;
  const farmD = FARM_ROWS * TILE_SIZE + 0.5;
  const farmCenterZ = -0.6 + ((FARM_ROWS - 1) * TILE_SIZE) / 2;

  const makeBeam = (w: number, d: number, x: number, z: number) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, d), woodFrameMat);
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
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.65, 0.36), woodFrameMat);
    post.position.set(cx, 0.28, cz);
    post.castShadow = true;
    islandGroup.add(post);
  });

  // 4. Interactive Farm Plot Tiles
  const plotMeshes = new Map<string, { tile: THREE.Mesh; border: THREE.Mesh; propGroup: THREE.Group; hitBox: THREE.Mesh }>();
  const tileGeo = new THREE.BoxGeometry(TILE_SIZE - 0.1, 0.1, TILE_SIZE - 0.1);
  const borderGeo = new THREE.BoxGeometry(TILE_SIZE - 0.04, 0.05, TILE_SIZE - 0.04);
  const borderMat = new THREE.MeshStandardMaterial({ color: 0x62aa4f, roughness: 0.9 });

  for (const p of initialPlots) {
    const pos = gridToWorld(p.gx, p.gz);
    const key = `${p.gx},${p.gz}`;

    const tileMat = new THREE.MeshStandardMaterial({
      map: p.tilled ? (p.watered ? textures.soilWet : textures.soilDry) : textures.soilPlotGrass,
      roughness: p.watered ? 0.55 : 0.9,
    });
    const tile = new THREE.Mesh(tileGeo, tileMat);
    tile.position.set(pos.x, 0.03, pos.z);
    tile.receiveShadow = true;
    islandGroup.add(tile);

    const border = new THREE.Mesh(borderGeo, borderMat);
    border.position.set(pos.x, 0.015, pos.z);
    border.receiveShadow = true;
    islandGroup.add(border);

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

    plotMeshes.set(key, { tile, border, propGroup, hitBox });
  }

  // 5. Upgradeable Cozy Cottage (Lv.1 / Lv.2 / Lv.3)
  const house = new THREE.Group();
  house.position.set(0, 0, -8.1);
  islandGroup.add(house);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xfff3de, roughness: 0.8 });
  const trimMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.82 });
  const roofMat = new THREE.MeshStandardMaterial({ map: textures.roof, roughness: 0.72 });
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffefc1,
    emissive: 0xffb84d,
    emissiveIntensity: 0.2,
    roughness: 0.3,
  });
  lanternBulbs.push(winGlowMat);

  const porch = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.35, 2.2), trimMat);
  porch.position.set(0, 0.17, 1.95);
  porch.receiveShadow = true;
  porch.castShadow = true;
  house.add(porch);

  const walls = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.8, 3.8), wallMat);
  walls.position.set(0, 1.4, 0);
  walls.castShadow = true;
  walls.receiveShadow = true;
  house.add(walls);

  [
    [-2.7, 1.9], [2.7, 1.9], [-2.7, -1.9], [2.7, -1.9],
  ].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.9, 0.28), trimMat);
    col.position.set(px, 1.45, pz);
    col.castShadow = true;
    house.add(col);
  });

  [-2.5, 2.5].forEach((px) => {
    const pCol = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 2.2, 8), trimMat);
    pCol.position.set(px, 1.4, 2.8);
    pCol.castShadow = true;
    house.add(pCol);
  });

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.7, 2.35, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.22, 1, 0.96);
  roof.position.set(0, 3.9, 0.1);
  roof.castShadow = true;
  house.add(roof);

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 1.9, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x3b8ea5, roughness: 0.65 })
  );
  door.position.set(0, 1.25, 1.92);
  house.add(door);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xf4c542, metalness: 0.6, roughness: 0.3 })
  );
  knob.position.set(0.35, 1.15, 2.02);
  house.add(knob);

  [-1.65, 1.65].forEach((wx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 0.12), trimMat);
    frame.position.set(wx, 1.65, 1.92);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.78, 0.15), winGlowMat);
    pane.position.set(wx, 1.65, 1.92);
    house.add(frame, pane);
  });

  // House Lv.2 Upgrade Group (flower boxes, porch awning, fairy string lights)
  const houseLv2Group = new THREE.Group();
  houseLv2Group.visible = false;
  [-1.65, 1.65].forEach((wx) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.24, 0.34), trimMat);
    box.position.set(wx, 1.06, 2.1);
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 7), new THREE.MeshStandardMaterial({ color: 0xff6b81 }));
    bloom.position.set(wx - 0.28, 1.24, 2.1);
    const bloom2 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 7, 7), new THREE.MeshStandardMaterial({ color: 0xffd166 }));
    bloom2.position.set(wx + 0.25, 1.24, 2.1);
    houseLv2Group.add(box, bloom, bloom2);
  });
  for (let i = -2; i <= 2; i++) {
    const fairy = new THREE.Mesh(new THREE.SphereGeometry(0.1, 7, 7), winGlowMat);
    fairy.position.set(i * 1.1, 2.48 - Math.abs(i) * 0.04, 2.75);
    houseLv2Group.add(fairy);
  }
  const sideWing = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.3, 3.2), wallMat);
  sideWing.position.set(3.4, 1.15, 0);
  sideWing.castShadow = true;
  const sideRoof = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.4, 4), roofMat);
  sideRoof.rotation.y = Math.PI / 4;
  sideRoof.scale.set(0.95, 1, 1.15);
  sideRoof.position.set(3.4, 2.95, 0);
  sideRoof.castShadow = true;
  houseLv2Group.add(sideWing, sideRoof);
  house.add(houseLv2Group);

  // House Lv.3 Upgrade Group (grand coral villa tower & gold trim!)
  const houseLv3Group = new THREE.Group();
  houseLv3Group.visible = false;
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4c542, metalness: 0.65, roughness: 0.3 });
  const tower = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.9, 2.1), wallMat);
  tower.position.set(-3.2, 1.95, -0.3);
  tower.castShadow = true;
  const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(1.95, 2.0, 4), roofMat);
  towerRoof.rotation.y = Math.PI / 4;
  towerRoof.position.set(-3.2, 4.8, -0.3);
  towerRoof.castShadow = true;
  const spire = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), goldMat);
  spire.position.set(-3.2, 5.9, -0.3);
  const crest = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 8, 16), goldMat);
  crest.position.set(0, 2.65, 2.02);
  houseLv3Group.add(tower, towerRoof, spire, crest);
  house.add(houseLv3Group);

  const porchLantern = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), winGlowMat);
  porchLantern.position.set(1.05, 2.25, 2.5);
  house.add(porchLantern);
  const porchLight = new THREE.PointLight(0xffb454, 0.35, 9);
  porchLight.position.set(1.05, 2.3, 2.8);
  house.add(porchLight);
  lanternLights.push(porchLight);

  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 1.6, 0.75),
    new THREE.MeshStandardMaterial({ color: 0xc2b29f, roughness: 0.9 })
  );
  chimney.position.set(-1.6, 4.1, -0.7);
  chimney.castShadow = true;
  house.add(chimney);

  const smokePuffs: { mesh: THREE.Mesh; t: number }[] = [];
  const smokeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, roughness: 1 });
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), smokeMat.clone());
    puff.position.set(-1.6, 5.1 + i * 0.6, -0.7);
    house.add(puff);
    smokePuffs.push({ mesh: puff, t: i / 4 });
  }

  const houseHit = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.4, 5.2), new THREE.MeshBasicMaterial({ visible: false }));
  houseHit.position.set(0, 1.7, -7.4);
  houseHit.userData = { kind: 'house' };
  islandGroup.add(houseHit);

  // 6. North-West Mine Cave Entrance ("Gua Tambang Karang")
  const mineArch = new THREE.Group();
  mineArch.position.copy(POIS.mineEntrance);
  mineArch.rotation.y = 0.45;
  islandGroup.add(mineArch);

  const cliffMat = new THREE.MeshStandardMaterial({ color: 0x6f7782, roughness: 0.92 });
  const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6, 0), cliffMat);
  mound.scale.set(1.25, 0.95, 0.9);
  mound.position.set(0, 1.35, -0.6);
  mound.castShadow = true;
  mineArch.add(mound);

  const caveVoid = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 2.0, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x171b24, roughness: 1 })
  );
  caveVoid.position.set(0, 0.95, 0.9);
  mineArch.add(caveVoid);

  [-1.02, 1.02].forEach((px) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.2, 0.24), trimMat);
    beam.position.set(px, 1.1, 1.15);
    mineArch.add(beam);
  });
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.26, 0.28), trimMat);
  topBeam.position.set(0, 2.15, 1.15);
  mineArch.add(topBeam);

  const mineCrystal = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.72, 5),
    new THREE.MeshStandardMaterial({ color: 0x62f5e6, emissive: 0x1ca3a8, emissiveIntensity: 0.7 })
  );
  mineCrystal.position.set(1.3, 0.5, 1.05);
  mineArch.add(mineCrystal);

  const mineLantern = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), winGlowMat);
  mineLantern.position.set(-0.9, 1.9, 1.32);
  mineArch.add(mineLantern);
  const mineLight = new THREE.PointLight(0xffb454, 0.85, 8);
  mineLight.position.set(-0.9, 1.8, 1.6);
  mineArch.add(mineLight);
  lanternLights.push(mineLight);

  const mineHit = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.0, 3.2), new THREE.MeshBasicMaterial({ visible: false }));
  mineHit.position.set(POIS.mineEntrance.x, 1.4, POIS.mineEntrance.z + 0.8);
  mineHit.userData = { kind: 'mine_enter' };
  islandGroup.add(mineHit);

  // 7. West Livestock Barn & Fenced Pasture ("Kandang Ternak")
  const barn = new THREE.Group();
  barn.position.set(-12.4, 0, -0.4);
  barn.rotation.y = Math.PI / 2 - 0.1;
  islandGroup.add(barn);

  const barnBody = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 2.3, 2.6),
    new THREE.MeshStandardMaterial({ color: 0xd96b52, roughness: 0.8 })
  );
  barnBody.position.y = 1.15;
  barnBody.castShadow = true;
  barnBody.receiveShadow = true;
  const barnRoof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.5, 4), new THREE.MeshStandardMaterial({ color: 0xf4c873, roughness: 0.88 }));
  barnRoof.rotation.y = Math.PI / 4;
  barnRoof.scale.set(1.2, 1, 0.88);
  barnRoof.position.y = 3.0;
  barnRoof.castShadow = true;
  const barnDoor = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.45, 0.12), trimMat);
  barnDoor.position.set(0, 0.72, 1.32);
  barn.add(barnBody, barnRoof, barnDoor);

  // Fenced grazing area around (-11.5, 2.5)
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0xd9b382, roughness: 0.85 });
  const pasturePosts: [number, number][] = [
    [-14.2, 1.0], [-14.2, 4.4], [-11.5, 4.6], [-8.8, 4.4],
  ];
  pasturePosts.forEach(([fx, fz]) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.65, 0.18), fenceMat);
    p.position.set(fx, 0.3, fz);
    islandGroup.add(p);
  });
  const rail1 = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.1, 0.1), fenceMat);
  rail1.position.set(-11.5, 0.42, 4.5);
  const rail2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 3.6), fenceMat);
  rail2.position.set(-14.2, 0.42, 2.7);
  islandGroup.add(rail1, rail2);

  // Animal Feed Trough
  const trough = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.42, 0.72), trimMat);
  trough.position.set(POIS.feedTrough.x, 0.21, POIS.feedTrough.z);
  trough.castShadow = true;
  const feedHayMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.18, 0.54),
    new THREE.MeshStandardMaterial({ color: 0xf4cf58, roughness: 0.9 })
  );
  feedHayMesh.position.set(POIS.feedTrough.x, 0.4, POIS.feedTrough.z);
  islandGroup.add(trough, feedHayMesh);

  const troughHit = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 1.4), new THREE.MeshBasicMaterial({ visible: false }));
  troughHit.position.set(POIS.feedTrough.x, 0.5, POIS.feedTrough.z);
  troughHit.userData = { kind: 'feed_trough' };
  islandGroup.add(troughHit);

  // 8. Stone Wishing Well (Refill Watering Can)
  const well = new THREE.Group();
  well.position.copy(POIS.well);
  islandGroup.add(well);
  const wellRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.05, 0.85, 12),
    new THREE.MeshStandardMaterial({ color: 0xadb5bd, roughness: 0.88 })
  );
  wellRing.position.y = 0.42;
  wellRing.castShadow = true;
  wellRing.receiveShadow = true;
  const wellWater = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.75, 0.12, 12),
    new THREE.MeshStandardMaterial({ color: 0x3ec5df, roughness: 0.18 })
  );
  wellWater.position.y = 0.72;
  [-0.85, 0.85].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.65, 7), trimMat);
    post.position.set(px, 1.4, 0);
    post.castShadow = true;
    well.add(post);
  });
  const wellRoof = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.85, 4), roofMat);
  wellRoof.rotation.y = Math.PI / 4;
  wellRoof.position.y = 2.45;
  wellRoof.castShadow = true;
  well.add(wellRing, wellWater, wellRoof);

  const wellHit = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 2.8, 8), new THREE.MeshBasicMaterial({ visible: false }));
  wellHit.position.set(POIS.well.x, 1.4, POIS.well.z);
  wellHit.userData = { kind: 'well' };
  islandGroup.add(wellHit);

  // 9. Shipping Bin ("Kotak Kirim")
  const bin = new THREE.Group();
  bin.position.copy(POIS.shippingBin);
  islandGroup.add(bin);
  const binBody = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.88, 1.05), trimMat);
  binBody.position.y = 0.44;
  binBody.castShadow = true;
  binBody.receiveShadow = true;
  const binLid = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.16, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x8f5d32, roughness: 0.82 })
  );
  binLid.position.y = 0.94;
  binLid.rotation.x = -0.14;
  binLid.castShadow = true;
  const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 12), goldMat);
  emblem.rotation.x = Math.PI / 2;
  emblem.position.set(0, 0.48, 0.54);
  bin.add(binBody, binLid, emblem);

  const binHit = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.6, 1.6), new THREE.MeshBasicMaterial({ visible: false }));
  binHit.position.set(POIS.shippingBin.x, 0.8, POIS.shippingBin.z);
  binHit.userData = { kind: 'bin' };
  islandGroup.add(binHit);

  // 10. Market Stall ("Toko Bibit Sari") + 3 NPCs (Sari, Budi, Maya)
  const stall = new THREE.Group();
  stall.position.copy(POIS.shopStall);
  stall.rotation.y = -0.52;
  islandGroup.add(stall);

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.95, 1.25), trimMat);
  counter.position.y = 0.48;
  counter.castShadow = true;
  counter.receiveShadow = true;
  stall.add(counter);

  [-1.25, 1.25].forEach((px) => {
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.5, 8), trimMat);
    p1.position.set(px, 1.25, 0.5);
    const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.7, 8), trimMat);
    p2.position.set(px, 1.35, -0.5);
    stall.add(p1, p2);
  });

  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.12, 1.85),
    new THREE.MeshStandardMaterial({ map: textures.awning, roughness: 0.7 })
  );
  awning.position.set(0, 2.55, 0.08);
  awning.rotation.x = 0.24;
  awning.castShadow = true;
  stall.add(awning);

  [
    [-0.75, 0xef4358],
    [0, 0xf4b62e],
    [0.75, 0x5cc464],
  ].forEach(([cx, color]) => {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.55), trimMat);
    crate.position.set(cx, 1.05, 0.15);
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), new THREE.MeshStandardMaterial({ color, roughness: 0.45 }));
    fruit.position.set(cx, 1.2, 0.15);
    stall.add(crate, fruit);
  });

  const stallBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), winGlowMat);
  stallBulb.position.set(0, 2.2, 0.7);
  stall.add(stallBulb);
  const stallLight = new THREE.PointLight(0xffbe66, 0.3, 8);
  stallLight.position.set(0, 2.1, 0.9);
  stall.add(stallLight);
  lanternLights.push(stallLight);

  const sari = createShopkeeperSari(textures.shadowBlob);
  sari.root.position.copy(POIS.sariNpc);
  sari.root.rotation.y = -0.85;
  islandGroup.add(sari.root);

  const shopHit = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.8, 2.8), new THREE.MeshBasicMaterial({ visible: false }));
  shopHit.position.set(POIS.shopStall.x - 0.3, 1.4, POIS.shopStall.z + 0.4);
  shopHit.userData = { kind: 'shop' };
  islandGroup.add(shopHit);

  // Budi NPC near Animal Pasture
  const budi = createNpcCharacter('budi', textures.shadowBlob);
  budi.root.position.copy(POIS.budiNpc);
  budi.root.rotation.y = 0.75;
  islandGroup.add(budi.root);

  // Maya NPC near Beach / Diving Pier
  const maya = createNpcCharacter('maya', textures.shadowBlob);
  maya.root.position.copy(POIS.mayaNpc);
  maya.root.rotation.y = -0.65;
  islandGroup.add(maya.root);

  // 11. Southern Wooden Pier + Rowboat + Diving Buoy ("Selam Terumbu Karang")
  const pier = new THREE.Group();
  pier.position.set(0, -0.1, 10.6);
  islandGroup.add(pier);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.22, 6.4), trimMat);
  deck.position.set(0, 0.08, 2.8);
  deck.receiveShadow = true;
  deck.castShadow = true;
  pier.add(deck);

  [-1.08, 1.08].forEach((px) => {
    [0.5, 2.8, 5.4].forEach((pz) => {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.9, 8), trimMat);
      piling.position.set(px, -0.45, pz);
      piling.castShadow = true;
      pier.add(piling);
    });
  });

  const pierBulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), winGlowMat);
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

  // Diving Buoy next to pier!
  const diveBuoy = new THREE.Group();
  diveBuoy.position.set(POIS.diveBuoy.x, -0.58, POIS.diveBuoy.z);
  const buoyRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.18, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0x2ec4d9, roughness: 0.35 })
  );
  buoyRing.rotation.x = Math.PI / 2;
  const buoyFlag = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.34, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xff6b5d })
  );
  buoyFlag.position.set(0.28, 0.85, 0);
  const buoyPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 6), new THREE.MeshStandardMaterial({ color: 0xffffff }));
  buoyPole.position.y = 0.5;
  diveBuoy.add(buoyRing, buoyPole, buoyFlag);
  const diveHit = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 2.2, 8), new THREE.MeshBasicMaterial({ visible: false }));
  diveHit.position.y = 0.6;
  diveHit.userData = { kind: 'reef_enter' };
  diveBuoy.add(diveHit);
  islandGroup.add(diveBuoy);

  // Bobbing rowboat
  const boat = new THREE.Group();
  boat.position.set(-3.4, -0.68, 15.6);
  boat.rotation.y = -0.3;
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.42, 2.35),
    new THREE.MeshStandardMaterial({ color: 0xf4ece1, roughness: 0.7 })
  );
  const boatTrim = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.12, 2.42),
    new THREE.MeshStandardMaterial({ color: 0xff6b5d, roughness: 0.6 })
  );
  boatTrim.position.y = 0.2;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 0.45), trimMat);
  seat.position.y = 0.08;
  boat.add(hull, boatTrim, seat);
  islandGroup.add(boat);

  // 12. Decoration Container
  const decorationGroup = new THREE.Group();
  islandGroup.add(decorationGroup);

  // 13. Festival Bunting & Floating Sea Lanterns (shown on Day 7 / 14!)
  const festivalGroup = new THREE.Group();
  festivalGroup.visible = false;
  islandGroup.add(festivalGroup);
  const flagColors = [0xff6b6b, 0xffd93d, 0x6bcb77, 0x4d96ff, 0xff9f43];
  for (let i = 0; i < 11; i++) {
    const t = (i / 10) * 2 - 1;
    const flag = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.55, 3),
      new THREE.MeshStandardMaterial({ color: flagColors[i % flagColors.length], roughness: 0.5 })
    );
    flag.rotation.z = Math.PI;
    flag.position.set(t * 5.8, 3.1 - Math.cos(t * 1.1) * 0.4, -2.1);
    festivalGroup.add(flag);
  }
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

  // 14. Swaying Palm Trees framing expanded island
  [
    [-14.6, -5.8, 1.15, 0.32, 0.4],
    [-13.0, 8.2, 1.0, 0.28, 1.4],
    [13.4, -6.2, 1.2, 0.3, -2.5],
    [13.8, 6.8, 0.96, 0.34, -1.6],
    [-6.2, -10.8, 1.05, 0.26, 0.9],
    [7.2, -9.8, 1.12, 0.28, -0.8],
    [14.2, 1.0, 0.95, 0.3, -1.9],
  ].forEach(([x, z, sc, lean, rotY]) => {
    const palm = createPalmTree(sc, lean);
    palm.position.set(x, -0.1, z);
    palm.rotation.y = rotY;
    islandGroup.add(palm);
    palms.push(palm);
  });

  // Tropical flowers
  const flowerColors = [0xff6f81, 0xffd166, 0xfff3f0, 0xff9f43];
  [
    [-4.2, -6.2], [4.0, -6.4], [-7.4, -0.8], [-8.2, 6.4],
    [8.2, 3.6], [4.5, 8.2], [-4.6, 8.0], [3.6, -4.4],
  ].forEach(([fx, fz], i) => {
    islandGroup.add(createFlowerCluster(flowerColors[i % flowerColors.length], fx, fz));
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

  // Fireflies
  const ffCount = 28;
  const ffPos = new Float32Array(ffCount * 3);
  for (let i = 0; i < ffCount; i++) {
    ffPos[i * 3] = (Math.random() - 0.5) * 22;
    ffPos[i * 3 + 1] = 0.8 + Math.random() * 2.6;
    ffPos[i * 3 + 2] = -6 + Math.random() * 16;
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const fireflies = new THREE.Points(
    ffGeo,
    new THREE.PointsMaterial({ color: 0xffe97f, size: 0.22, transparent: true, opacity: 0, depthWrite: false })
  );
  islandGroup.add(fireflies);

  return {
    islandGroup,
    waterMesh,
    foamRing,
    palms,
    clouds,
    boat,
    diveBuoy,
    seagulls,
    butterflies,
    fireflies,
    smokePuffs,
    lanternLights,
    lanternBulbs,
    sari,
    budi,
    maya,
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
  };
}
