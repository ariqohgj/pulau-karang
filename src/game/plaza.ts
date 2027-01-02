import * as THREE from 'three';
import { createNpcCharacter, createShopkeeperSari, type NpcRig } from './character';
import {
  createBeveledBoxGeometry,
  createCurvedAwningGroup,
  createFoamBorder,
  createIslandSlab,
  createLathedColumnGeometry,
  createLushFlowerBed,
  createLushPalm,
  createProduceCrate,
  makeCartoonPlasterMat,
  makeCartoonStoneMat,
} from './meshKit';
import type { BoxCollider, CircleCollider } from './collision';
import {
  createInstancedBuntingFlags,
  createInstancedMeadow,
  createInstancedShorePebbles,
} from './instancing';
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
  trimMat: THREE.Material,
  textures: TextureBundle
): THREE.Group {
  const stall = new THREE.Group();
  stall.position.set(x, 0, z);
  stall.rotation.y = rotY;

  const counter = new THREE.Mesh(createBeveledBoxGeometry(2.6, 0.92, 1.05, 0.03), trimMat);
  counter.position.set(0, 0.46, 0);
  counter.castShadow = true;
  counter.receiveShadow = true;

  const cloth = new THREE.Mesh(
    createBeveledBoxGeometry(2.72, 0.13, 1.16, 0.025),
    new THREE.MeshStandardMaterial({
      color: 0xfff8ea,
      map: textures.fabric,
      normalMap: textures.fabricNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.78,
    })
  );
  cloth.position.set(0, 0.94, 0);

  // Corner poles
  [-1.2, 1.2].forEach((px) => {
    [-0.45, 0.45].forEach((pz) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 2.42, 8), trimMat);
      pole.position.set(px, 1.21, pz);
      pole.castShadow = true;
      stall.add(pole);
    });
  });

  // Curved scalloped festival awning roof
  const awningMat = new THREE.MeshStandardMaterial({
    color: stripeColor,
    map: textures.fabric,
    normalMap: textures.awningNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.68,
    side: THREE.DoubleSide,
  });
  const canopy = createCurvedAwningGroup(3.05, 1.65, awningMat, trimMat);
  canopy.position.set(0, 2.75, -0.78);

  const crate = createProduceCrate(trimMat, produceColor);
  crate.position.set(-0.65, 0.96, 0);
  crate.scale.setScalar(0.65);

  const crate2 = createProduceCrate(trimMat, 0xffd166);
  crate2.position.set(0.65, 0.96, 0);
  crate2.scale.setScalar(0.6);

  stall.add(counter, cloth, canopy, crate, crate2);
  stall.traverse((o) => {
    o.userData = { kind: 'festival_stage' };
  });
  return stall;
}

function createWoodenBench(trimMat: THREE.Material, x: number, z: number): THREE.Group {
  const b = new THREE.Group();
  b.position.set(x, 0, z);
  const seat = new THREE.Mesh(createBeveledBoxGeometry(1.72, 0.11, 0.56, 0.02), trimMat);
  seat.position.y = 0.42;
  seat.castShadow = true;
  const back = new THREE.Mesh(createBeveledBoxGeometry(1.72, 0.42, 0.09, 0.02), trimMat);
  back.position.set(0, 0.72, 0.24);
  const legMat = new THREE.MeshStandardMaterial({ color: 0x3b444d, metalness: 0.55, roughness: 0.42 });
  [-0.7, 0.7].forEach((lx) => {
    const leg = new THREE.Mesh(createBeveledBoxGeometry(0.1, 0.42, 0.48, 0.015), legMat);
    leg.position.set(lx, 0.21, 0);
    b.add(leg);
  });
  b.add(seat, back);
  return b;
}

export function buildPlazaZone(textures: TextureBundle): PlazaZoneRefs {
  const group = new THREE.Group();
  group.visible = false;

  const trimMat = new THREE.MeshStandardMaterial({
    map: textures.wood,
    normalMap: textures.woodNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: textures.woodRough,
    roughness: 0.82,
  });
  const sandMat = new THREE.MeshStandardMaterial({
    map: textures.sand,
    normalMap: textures.sandNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: textures.sandRough,
    roughness: 0.92,
  });
  const grassMat = new THREE.MeshStandardMaterial({
    map: textures.grass,
    normalMap: textures.grassNormal,
    normalScale: new THREE.Vector2(0.52, 0.52),
    roughnessMap: textures.grassRough,
    roughness: 0.88,
  });
  const cobbleMat = new THREE.MeshStandardMaterial({
    map: textures.cobble,
    normalMap: textures.cobbleNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: textures.cobbleRough,
    roughness: 0.82,
  });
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
  const leafMats = [palmLeafMat, palmLeafLightMat, bushLeafMat];
  const palms: THREE.Group[] = [];
  const lanternBulbs: THREE.MeshStandardMaterial[] = [];
  const lanternLights: THREE.PointLight[] = [];

  const waterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(190, 190),
    new THREE.MeshPhysicalMaterial({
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
    new THREE.CylinderGeometry(5.1, 5.2, 0.06, 34),
    makeCartoonStoneMat(0xd0c6b2, textures)
  );
  ringCurb.position.set(0, 0.01, 0.6);
  const ringCobble = new THREE.Mesh(new THREE.CylinderGeometry(4.75, 4.75, 0.08, 34), cobbleMat);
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
  const bDeck = new THREE.Mesh(createBeveledBoxGeometry(4.2, 0.24, 3.0, 0.03), trimMat);
  bDeck.receiveShadow = true;
  bDeck.castShadow = true;
  bridge.add(bDeck);
  [-1.38, 1.38].forEach((bz) => {
    const rail = new THREE.Mesh(createBeveledBoxGeometry(4.2, 0.14, 0.14, 0.02), trimMat);
    rail.position.set(0, 0.68, bz);
    bridge.add(rail);
    [-1.6, 0, 1.6].forEach((bx) => {
      const post = new THREE.Mesh(createBeveledBoxGeometry(0.18, 0.86, 0.18, 0.025), trimMat);
      post.position.set(bx, 0.36, bz);
      bridge.add(post);
    });
  });
  const bridgeHit = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.5, 3.5), new THREE.MeshBasicMaterial({ visible: false }));
  bridgeHit.position.y = 0.9;
  bridgeHit.userData = { kind: 'town_exit' };
  bridge.add(bridgeHit);
  group.add(bridge);

  // Grand Festival Stage & Podium (North side — turned Lathe columns & beveled stage deck!)
  const stage = new THREE.Group();
  stage.position.set(0, 0, -6.15);
  const deck = new THREE.Mesh(createBeveledBoxGeometry(8.2, 0.65, 3.1, 0.04), trimMat);
  deck.position.y = 0.32;
  deck.castShadow = true;
  deck.receiveShadow = true;
  const carpet = new THREE.Mesh(
    createBeveledBoxGeometry(7.2, 0.07, 2.2, 0.015),
    new THREE.MeshStandardMaterial({
      color: 0xd94848,
      map: textures.fabric,
      normalMap: textures.fabricNormal,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.82,
    })
  );
  carpet.position.set(0, 0.66, 0.15);
  // Wide front stairs
  const step = new THREE.Mesh(createBeveledBoxGeometry(2.6, 0.32, 0.55, 0.03), trimMat);
  step.position.set(0, 0.16, 1.72);
  // Four turned stage columns + festive canopy roof
  const stageColGeo = createLathedColumnGeometry(0.15, 0.125, 3.45);
  [-3.7, 3.7].forEach((px) => {
    const pFront = new THREE.Mesh(stageColGeo, trimMat);
    pFront.position.set(px, 0.62, 1.1);
    pFront.castShadow = true;
    const pBack = new THREE.Mesh(stageColGeo, trimMat);
    pBack.position.set(px, 0.62, -1.1);
    pBack.castShadow = true;
    stage.add(pFront, pBack);
  });
  const backdrop = new THREE.Mesh(
    createBeveledBoxGeometry(7.4, 2.3, 0.22, 0.03),
    makeCartoonPlasterMat(0xfff4de, textures)
  );
  backdrop.position.set(0, 1.85, -1.15);
  const roof = new THREE.Mesh(
    createBeveledBoxGeometry(8.65, 0.24, 3.25, 0.04),
    new THREE.MeshPhysicalMaterial({ color: 0xe35446, map: textures.roofNeutral, normalMap: textures.roofNormal, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.52, clearcoat: 0.35 })
  );
  roof.position.set(0, 4.08, 0);
  roof.rotation.x = 0.08;
  roof.castShadow = true;
  // Center wooden announcer podium
  const podium = new THREE.Mesh(createBeveledBoxGeometry(0.86, 1.05, 0.65, 0.03), trimMat);
  podium.position.set(0, 1.15, 0.8);
  const goldCrest = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshStandardMaterial({ color: 0xffd247, metalness: 0.86, roughness: 0.2 })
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
    createFestivalStall(-7.4, -2.15, Math.PI * 0.48, 0xe05a47, 0xef4d60, trimMat, textures),
    createFestivalStall(-7.4, 4.15, Math.PI * 0.48, 0x2fa8c9, 0x56ccf2, trimMat, textures),
    createFestivalStall(7.4, -2.15, -Math.PI * 0.48, 0x46a858, 0x73d15e, trimMat, textures),
    createFestivalStall(7.4, 4.15, -Math.PI * 0.48, 0xf0a630, 0xffd166, trimMat, textures)
  );

  // Woven picnic blankets on lawn & wooden benches
  const blanketMat1 = new THREE.MeshStandardMaterial({ color: 0xff8c69, map: textures.fabric, normalMap: textures.fabricNormal, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.88 });
  const blanketMat2 = new THREE.MeshStandardMaterial({ color: 0x67d5b5, map: textures.fabric, normalMap: textures.fabricNormal, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.88 });
  const bl1 = new THREE.Mesh(createBeveledBoxGeometry(2.2, 0.05, 1.5, 0.015), blanketMat1);
  bl1.position.set(-4.2, 0.025, 1.9);
  const bl2 = new THREE.Mesh(createBeveledBoxGeometry(2.2, 0.05, 1.5, 0.015), blanketMat2);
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
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.4, 8), trimMat);
    pole.position.set(px, 1.7, pz);
    pole.castShadow = true;
    const topGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), bulbMat);
    topGlobe.position.set(px, 3.48, pz);
    const light = new THREE.PointLight(0xffcb6b, 0.9, 12);
    light.position.set(px, 3.2, pz);
    group.add(pole, topGlobe, light);
    lanternLights.push(light);
  });

  // Festive crisscrossing bunting banner (single InstancedMesh draw call!)
  const festivalBanner = new THREE.Group();
  const flagCols = [0xff6b6b, 0xffd93d, 0x6bcb77, 0x4d96ff, 0xff9f43];
  const plazaFlags: { x: number; y: number; z: number; colorHex: number }[] = [];
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const fy = 3.35 - Math.sin(t * Math.PI) * 0.42;
    const fz = THREE.MathUtils.lerp(-2.2, 3.4, t);
    plazaFlags.push(
      { x: THREE.MathUtils.lerp(-4.6, 4.6, t), y: fy, z: fz, colorHex: flagCols[i % flagCols.length] },
      { x: THREE.MathUtils.lerp(4.6, -4.6, t), y: fy, z: fz, colorHex: flagCols[(i + 2) % flagCols.length] }
    );
  }
  festivalBanner.add(createInstancedBuntingFlags(plazaFlags));
  group.add(festivalBanner);

  // GPU Instanced swaying grass tufts, festive wildflowers & coastal pebbles
  const plazaMeadow = createInstancedMeadow({
    seed: 3033,
    grassCount: 175,
    flowerCount: 46,
    rx: 11.4,
    rz: 8.2,
    y: 0.02,
    excludeBoxes: [
      { minX: -4.8, maxX: 4.8, minZ: -8.2, maxZ: -4.1 }, // Stage
      { minX: -12.4, maxX: 0.2, minZ: -0.9, maxZ: 2.5 }, // West road
      { minX: -2.4, maxX: 2.4, minZ: -5.4, maxZ: 0.4 }, // Stage path
      { minX: -9.4, maxX: -5.5, minZ: -3.6, maxZ: -0.8 }, // Stalls
      { minX: -9.4, maxX: -5.5, minZ: 2.7, maxZ: 5.6 },
      { minX: 5.5, maxX: 9.4, minZ: -3.6, maxZ: -0.8 },
      { minX: 5.5, maxX: 9.4, minZ: 2.7, maxZ: 5.6 },
      { minX: -5.6, maxX: -2.8, minZ: 0.9, maxZ: 2.9 }, // Picnic blankets
      { minX: 2.8, maxX: 5.6, minZ: 0.9, maxZ: 2.9 },
    ],
    excludeCircles: [{ x: 0, z: 0.6, r: 5.5 }],
    textures,
  });
  group.add(plazaMeadow.group);
  leafMats.push(plazaMeadow.grassMat);

  group.add(
    createInstancedShorePebbles({
      seed: 3119,
      count: 52,
      innerRx: 12.1,
      innerRz: 8.9,
      outerRx: 13.1,
      outerRz: 9.8,
      y: -0.25,
      excludeBoxes: [{ minX: -14.5, maxX: -10.4, minZ: -1.2, maxZ: 2.8 }],
      textures,
    })
  );

  // Corner lush swaying palms with 3D curved V-ribbed fronds & colorful flowerbeds
  [
    [-10.2, -6.2, 1.05, 0.28, 0.6],
    [10.2, -6.2, 1.1, 0.3, -2.4],
    [-10.0, 6.4, 0.96, 0.26, 1.2],
    [10.0, 6.4, 0.98, 0.28, -1.6],
  ].forEach(([px, pz, sc, lean, ry]) => {
    const p = createLushPalm(sc, lean, palmLeafMat, palmLeafLightMat, textures);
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
