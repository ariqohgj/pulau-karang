import * as THREE from 'three';
import { createNpcCharacter, createShopkeeperSari, type NpcRig } from './character';
import {
  createFoamBorder,
  createIslandSlab,
  createLushFlowerBed,
  createLushPalm,
  createProduceCrate,
} from './meshKit';
import type { BoxCollider, CircleCollider } from './collision';
import type { TextureBundle } from './textures';
import type { NpcId } from './types';

export const PLAZA_POIS = {
  westGate: new THREE.Vector3(-10.8, 0, 0.8),
  stage: new THREE.Vector3(0, 0, -4.4),
  center: new THREE.Vector3(0, 0, 0.4),
};

export interface PlazaZoneRefs {
  group: THREE.Group;
  npcs: Record<NpcId, NpcRig>;
  festivalBanner: THREE.Group;
  lanternBulbs: THREE.MeshStandardMaterial[];
  lanternLights: THREE.PointLight[];
  palms: THREE.Group[];
  waterMesh: THREE.Mesh;
  foamRing: THREE.Mesh;
  grassMat: THREE.MeshStandardMaterial;
  sandMat: THREE.MeshStandardMaterial;
  leafMats: THREE.MeshStandardMaterial[];
}

export const PLAZA_BOX_COLLIDERS: BoxCollider[] = [
  // Grand Festival Stage (north)
  { minX: -4.2, maxX: 4.2, minZ: -7.8, maxZ: -4.5 },
  // Four colorful festival stalls flanking east & west
  { minX: -8.9, maxX: -5.9, minZ: -3.2, maxZ: -1.1 },
  { minX: -8.9, maxX: -5.9, minZ: 3.1, maxZ: 5.2 },
  { minX: 5.9, maxX: 8.9, minZ: -3.2, maxZ: -1.1 },
  { minX: 5.9, maxX: 8.9, minZ: 3.1, maxZ: 5.2 },
  // Picnic wooden benches
  { minX: -3.6, maxX: -1.8, minZ: 4.4, maxZ: 5.2 },
  { minX: 1.8, maxX: 3.6, minZ: 4.4, maxZ: 5.2 },
];

export const PLAZA_CIRCLE_COLLIDERS: CircleCollider[] = [
  { x: -10.2, z: -6.2, r: 0.42 },
  { x: 10.2, z: -6.2, r: 0.42 },
  { x: -10.0, z: 6.4, r: 0.42 },
  { x: 10.0, z: 6.4, r: 0.42 },
  // Lantern posts at corners of central ring
  { x: -4.6, z: -2.2, r: 0.22 },
  { x: 4.6, z: -2.2, r: 0.22 },
  { x: -4.6, z: 3.4, r: 0.22 },
  { x: 4.6, z: 3.4, r: 0.22 },
];

function createFestivalStall(
  x: number,
  z: number,
  rotY: number,
  stripeColor: number,
  produceColor: number,
  trimMat: THREE.Material
): THREE.Group {
  const stall = new THREE.Group();
  stall.position.set(x, 0, z);
  stall.rotation.y = rotY;

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.92, 1.05), trimMat);
  counter.position.set(0, 0.46, 0);
  counter.castShadow = true;
  counter.receiveShadow = true;

  const cloth = new THREE.Mesh(
    new THREE.BoxGeometry(2.7, 0.12, 1.15),
    new THREE.MeshStandardMaterial({ color: 0xfff8ea, roughness: 0.65 })
  );
  cloth.position.set(0, 0.94, 0);

  // Corner poles
  [-1.2, 1.2].forEach((px) => {
    [-0.45, 0.45].forEach((pz) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 2.35, 6), trimMat);
      pole.position.set(px, 1.18, pz);
      pole.castShadow = true;
      stall.add(pole);
    });
  });

  // Slanted striped canopy roof
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 0.14, 1.75),
    new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.55 })
  );
  canopy.position.set(0, 2.38, 0);
  canopy.rotation.x = 0.14;
  canopy.castShadow = true;

  const trimBand = new THREE.Mesh(
    new THREE.BoxGeometry(3.04, 0.18, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xfff4db, roughness: 0.6 })
  );
  trimBand.position.set(0, 2.24, 0.85);

  const crate = createProduceCrate(trimMat, produceColor);
  crate.position.set(-0.65, 0.96, 0);
  crate.scale.setScalar(0.65);

  const crate2 = createProduceCrate(trimMat, 0xffd166);
  crate2.position.set(0.65, 0.96, 0);
  crate2.scale.setScalar(0.6);

  stall.add(counter, cloth, canopy, trimBand, crate, crate2);
  stall.traverse((o) => {
    o.userData = { kind: 'festival_stage' };
  });
  return stall;
}

function createWoodenBench(trimMat: THREE.Material, x: number, z: number): THREE.Group {
  const b = new THREE.Group();
  b.position.set(x, 0, z);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.1, 0.56), trimMat);
  seat.position.y = 0.42;
  seat.castShadow = true;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.42, 0.08), trimMat);
  back.position.set(0, 0.72, 0.24);
  const legMat = new THREE.MeshStandardMaterial({ color: 0x3b444d, roughness: 0.65 });
  [-0.7, 0.7].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.48), legMat);
    leg.position.set(lx, 0.21, 0);
    b.add(leg);
  });
  b.add(seat, back);
  return b;
}

export function buildPlazaZone(textures: TextureBundle): PlazaZoneRefs {
  const group = new THREE.Group();
  group.visible = false;

  const trimMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.82 });
  const sandMat = new THREE.MeshStandardMaterial({ map: textures.sand, roughness: 0.92 });
  const grassMat = new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.88 });
  const cobbleMat = new THREE.MeshStandardMaterial({ map: textures.cobble, roughness: 0.82 });
  const palmLeafMat = new THREE.MeshStandardMaterial({ color: 0x3fa84e, roughness: 0.72, side: THREE.DoubleSide });
  const palmLeafLightMat = new THREE.MeshStandardMaterial({ color: 0x57bf58, roughness: 0.7, side: THREE.DoubleSide });
  const bushLeafMat = new THREE.MeshStandardMaterial({ color: 0x45a34e, roughness: 0.84 });
  const leafMats = [palmLeafMat, palmLeafLightMat, bushLeafMat];
  const palms: THREE.Group[] = [];
  const lanternBulbs: THREE.MeshStandardMaterial[] = [];
  const lanternLights: THREE.PointLight[] = [];

  const waterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(190, 190),
    new THREE.MeshStandardMaterial({
      map: textures.water,
      color: 0x2ec4d9,
      roughness: 0.16,
      metalness: 0.14,
      transparent: true,
      opacity: 0.94,
    })
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = -0.92;
  group.add(waterMesh);

  const foamRing = createFoamBorder(13.8, 10.6, 3.8, 1.3);
  foamRing.position.set(0, -0.86, 0);
  group.add(foamRing);

  const sandBase = createIslandSlab(13.4, 10.2, 3.5, 1.0, sandMat);
  sandBase.position.set(0, -0.42, 0);
  group.add(sandBase);

  const grassGround = createIslandSlab(12.2, 9.0, 3.1, 0.36, grassMat);
  grassGround.position.set(0, -0.15, 0);
  group.add(grassGround);

  // Grand stone circular courtyard in the middle of Lapangan Kota
  const ringCurb = new THREE.Mesh(
    new THREE.CylinderGeometry(5.1, 5.2, 0.06, 32),
    new THREE.MeshStandardMaterial({ color: 0xcabfaa, roughness: 0.88 })
  );
  ringCurb.position.set(0, 0.01, 0.6);
  const ringCobble = new THREE.Mesh(new THREE.CylinderGeometry(4.75, 4.75, 0.08, 32), cobbleMat);
  ringCobble.position.set(0, 0.02, 0.6);
  ringCobble.receiveShadow = true;
  const centerPath = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.065, 2.8), cobbleMat);
  centerPath.position.set(-5.8, 0.015, 0.8);
  centerPath.receiveShadow = true;
  const stagePath = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.065, 5.0), cobbleMat);
  stagePath.position.set(0, 0.015, -2.5);
  stagePath.receiveShadow = true;
  group.add(ringCurb, ringCobble, centerPath, stagePath);

  // West Bridge back to Kota Karang ("← Kota")
  const bridge = new THREE.Group();
  bridge.position.set(-12.6, -0.04, 0.8);
  const bDeck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 3.0), trimMat);
  bDeck.receiveShadow = true;
  bDeck.castShadow = true;
  bridge.add(bDeck);
  [-1.38, 1.38].forEach((bz) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 0.14), trimMat);
    rail.position.set(0, 0.68, bz);
    bridge.add(rail);
    [-1.6, 0, 1.6].forEach((bx) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.86, 0.18), trimMat);
      post.position.set(bx, 0.36, bz);
      bridge.add(post);
    });
  });
  const bridgeHit = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.5, 3.5), new THREE.MeshBasicMaterial({ visible: false }));
  bridgeHit.position.y = 0.9;
  bridgeHit.userData = { kind: 'town_exit' };
  bridge.add(bridgeHit);
  group.add(bridge);

  // Grand Festival Stage & Podium (North side)
  const stage = new THREE.Group();
  stage.position.set(0, 0, -6.15);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.65, 3.1), trimMat);
  deck.position.y = 0.32;
  deck.castShadow = true;
  deck.receiveShadow = true;
  const carpet = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.06, 2.2),
    new THREE.MeshStandardMaterial({ color: 0xd94848, roughness: 0.78 })
  );
  carpet.position.set(0, 0.66, 0.15);
  // Wide front stairs
  const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.32, 0.55), trimMat);
  step.position.set(0, 0.16, 1.72);
  // Four tall stage pillars + festive gable canopy
  [-3.7, 3.7].forEach((px) => {
    const pFront = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.5, 8), trimMat);
    pFront.position.set(px, 2.35, 1.1);
    const pBack = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.5, 8), trimMat);
    pBack.position.set(px, 2.35, -1.1);
    stage.add(pFront, pBack);
  });
  const backdrop = new THREE.Mesh(
    new THREE.BoxGeometry(7.4, 2.3, 0.2),
    new THREE.MeshStandardMaterial({ color: 0xfff3dc, roughness: 0.85 })
  );
  backdrop.position.set(0, 1.85, -1.15);
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.22, 3.2),
    new THREE.MeshStandardMaterial({ color: 0xe05246, roughness: 0.52 })
  );
  roof.position.set(0, 4.05, 0);
  roof.rotation.x = 0.08;
  roof.castShadow = true;
  // Center wooden announcer podium
  const podium = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.05, 0.65), trimMat);
  podium.position.set(0, 1.15, 0.8);
  const goldCrest = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshStandardMaterial({ color: 0xffd147, metalness: 0.6, roughness: 0.28 })
  );
  goldCrest.position.set(0, 2.3, -1.0);
  stage.add(deck, carpet, step, backdrop, roof, podium, goldCrest);
  const stageHit = new THREE.Mesh(new THREE.BoxGeometry(8.4, 4.4, 3.8), new THREE.MeshBasicMaterial({ visible: false }));
  stageHit.position.set(0, 2.0, 0.2);
  stageHit.userData = { kind: 'festival_stage' };
  stage.add(stageHit);
  stage.traverse((o) => {
    o.userData = { kind: 'festival_stage' };
  });
  group.add(stage);

  // Four colorful festival stalls flanking east & west
  group.add(
    createFestivalStall(-7.4, -2.15, Math.PI * 0.48, 0xe05a47, 0xef4d60, trimMat),
    createFestivalStall(-7.4, 4.15, Math.PI * 0.48, 0x2fa8c9, 0x56ccf2, trimMat),
    createFestivalStall(7.4, -2.15, -Math.PI * 0.48, 0x46a858, 0x73d15e, trimMat),
    createFestivalStall(7.4, 4.15, -Math.PI * 0.48, 0xf0a630, 0xffd166, trimMat)
  );

  // Picnic blankets on lawn & wooden benches
  const blanketMat1 = new THREE.MeshStandardMaterial({ color: 0xff8c69, roughness: 0.9 });
  const blanketMat2 = new THREE.MeshStandardMaterial({ color: 0x67d5b5, roughness: 0.9 });
  const bl1 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.04, 1.5), blanketMat1);
  bl1.position.set(-4.2, 0.025, 1.9);
  const bl2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.04, 1.5), blanketMat2);
  bl2.position.set(4.2, 0.025, 1.9);
  group.add(bl1, bl2, createWoodenBench(trimMat, -2.7, 4.8), createWoodenBench(trimMat, 2.7, 4.8));

  // Four overhead lantern posts & crisscrossing warm string bulbs
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffefc1, emissive: 0xffb347, emissiveIntensity: 0.55 });
  lanternBulbs.push(bulbMat);
  const poleCoords = [
    [-4.6, -2.2],
    [4.6, -2.2],
    [-4.6, 3.4],
    [4.6, 3.4],
  ];
  poleCoords.forEach(([px, pz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.4, 7), trimMat);
    pole.position.set(px, 1.7, pz);
    pole.castShadow = true;
    const topGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), bulbMat);
    topGlobe.position.set(px, 3.48, pz);
    const light = new THREE.PointLight(0xffcb6b, 0.9, 12);
    light.position.set(px, 3.2, pz);
    group.add(pole, topGlobe, light);
    lanternLights.push(light);
  });

  // Festive crisscrossing bunting banner & glowing lanterns
  const festivalBanner = new THREE.Group();
  const flagCols = [0xff6b6b, 0xffd93d, 0x6bcb77, 0x4d96ff, 0xff9f43];
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const flagA = new THREE.Mesh(
      new THREE.ConeGeometry(0.26, 0.5, 3),
      new THREE.MeshStandardMaterial({ color: flagCols[i % flagCols.length] })
    );
    flagA.rotation.z = Math.PI;
    flagA.position.set(THREE.MathUtils.lerp(-4.6, 4.6, t), 3.35 - Math.sin(t * Math.PI) * 0.42, THREE.MathUtils.lerp(-2.2, 3.4, t));
    const flagB = new THREE.Mesh(
      new THREE.ConeGeometry(0.26, 0.5, 3),
      new THREE.MeshStandardMaterial({ color: flagCols[(i + 2) % flagCols.length] })
    );
    flagB.rotation.z = Math.PI;
    flagB.position.set(THREE.MathUtils.lerp(4.6, -4.6, t), 3.35 - Math.sin(t * Math.PI) * 0.42, THREE.MathUtils.lerp(-2.2, 3.4, t));
    festivalBanner.add(flagA, flagB);
  }
  group.add(festivalBanner);

  // Corner lush swaying palms & colorful flowerbeds
  [
    [-10.2, -6.2, 1.05, 0.28, 0.6],
    [10.2, -6.2, 1.1, 0.3, -2.4],
    [-10.0, 6.4, 0.96, 0.26, 1.2],
    [10.0, 6.4, 0.98, 0.28, -1.6],
  ].forEach(([px, pz, sc, lean, ry]) => {
    const p = createLushPalm(sc, lean, palmLeafMat, palmLeafLightMat);
    p.position.set(px, -0.05, pz);
    p.rotation.y = ry;
    group.add(p);
    palms.push(p);
  });

  const flowerCols = [0xff6b81, 0xffd166, 0xff8a4c, 0xf06595];
  [
    [-5.8, -5.8],
    [5.8, -5.8],
    [-5.6, 6.6],
    [5.6, 6.6],
  ].forEach(([fx, fz], i) => {
    group.add(createLushFlowerBed(flowerCols[i % flowerCols.length], fx, fz, bushLeafMat));
  });

  // Villagers gathered in Lapangan Kota for big competitions!
  const sari = createShopkeeperSari(textures.shadowBlob);
  const budi = createNpcCharacter('budi', textures.shadowBlob);
  const maya = createNpcCharacter('maya', textures.shadowBlob);
  const raka = createNpcCharacter('raka', textures.shadowBlob);
  const dewi = createNpcCharacter('dewi', textures.shadowBlob);
  const nando = createNpcCharacter('nando', textures.shadowBlob);
  sari.root.position.set(-2.5, 0, -2.6);
  budi.root.position.set(2.5, 0, -2.6);
  maya.root.position.set(-3.1, 0, 1.6);
  raka.root.position.set(3.1, 0, 1.6);
  dewi.root.position.set(-0.2, 0, -3.2);
  nando.root.position.set(0.4, 0, 2.7);
  const npcs: Record<NpcId, NpcRig> = { sari, budi, maya, raka, dewi, nando };
  (['sari', 'budi', 'maya', 'raka', 'dewi', 'nando'] as NpcId[]).forEach((id) => {
    npcs[id].root.traverse((o) => {
      o.userData = { kind: 'npc', npcId: id };
    });
    group.add(npcs[id].root);
  });

  return {
    group,
    npcs,
    festivalBanner,
    lanternBulbs,
    lanternLights,
    palms,
    waterMesh,
    foamRing,
    grassMat,
    sandMat,
    leafMats,
  };
}
