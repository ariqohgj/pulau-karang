import * as THREE from 'three';
import { createNpcCharacter, createShopkeeperSari, type NpcRig } from './character';
import { createAnvilOnStump, createBeveledBoxGeometry, createProduceCrate, makeCartoonPlasterMat } from './meshKit';
import type { TextureBundle } from './textures';
import type { BoxCollider } from './collision';
import type { NpcId } from './types';

export const HOME_POIS = {
  exitDoor: new THREE.Vector3(0, 0, 3.25),
  bed: new THREE.Vector3(-2.8, 0, -1.6),
  tv: new THREE.Vector3(-0.35, 0, -2.5),
  cabinet: new THREE.Vector3(1.65, 0, -2.5),
  fridge: new THREE.Vector3(3.45, 0, -2.3),
  bath: new THREE.Vector3(-2.7, 0, 1.3),
  kitchen: new THREE.Vector3(3.25, 0, 0.75),
  spouse: new THREE.Vector3(0.95, 0, -0.75),
};

export const SHOP_INTERIOR_POIS = {
  exitDoor: new THREE.Vector3(0, 0, 3.05),
  counter: new THREE.Vector3(0, 0, -0.5),
  npc: new THREE.Vector3(0, 0, -1.65),
};

export interface HomeInteriorRefs {
  group: THREE.Group;
  lv2Group: THREE.Group;
  lv3Group: THREE.Group;
  tvScreenMat: THREE.MeshStandardMaterial;
  bathWater: THREE.Mesh;
  potSteam: THREE.Mesh[];
  spouseRigs: Record<NpcId, NpcRig>;
}

export interface ShopInteriorRefs {
  group: THREE.Group;
  npc: NpcRig;
  extraLight?: THREE.PointLight;
  fish?: THREE.Mesh[];
}

export function getHomeInteriorColliders(houseLevel: number): BoxCollider[] {
  const boxes: BoxCollider[] = [
    // Bed
    { minX: -4.25, maxX: -2.05, minZ: -3.4, maxZ: -0.95 },
    // TV console
    { minX: -1.15, maxX: 0.45, minZ: -3.45, maxZ: -2.5 },
  ];
  if (houseLevel >= 2) {
    // Fridge (back-right)
    boxes.push({ minX: 2.85, maxX: 4.15, minZ: -3.45, maxZ: -2.2 });
    // Bathtub (west)
    boxes.push({ minX: -4.3, maxX: -2.35, minZ: 0.35, maxZ: 2.25 });
  }
  if (houseLevel >= 3) {
    // Treasure cabinet (back-center-right)
    boxes.push({ minX: 0.95, maxX: 2.35, minZ: -3.45, maxZ: -2.45 });
    // Kitchen counter (east)
    boxes.push({ minX: 2.95, maxX: 4.35, minZ: -0.75, maxZ: 2.2 });
  }
  return boxes;
}

export const SHOP_INTERIOR_COLLIDERS: BoxCollider[] = [
  // Central service counter separating player from shopkeeper
  { minX: -2.35, maxX: 2.35, minZ: -1.25, maxZ: -0.35 },
  // Back shelves
  { minX: -4.1, maxX: 4.1, minZ: -3.45, maxZ: -2.65 },
];

function createRoomShell(
  w: number,
  d: number,
  h: number,
  floorMat: THREE.Material,
  wallColor: number,
  trimMat: THREE.Material,
  matColor: number,
  textures?: TextureBundle
): THREE.Group {
  const g = new THREE.Group();

  // Dark floating diorama plinth under the floor
  const base = new THREE.Mesh(
    createBeveledBoxGeometry(w + 0.62, 0.5, d + 0.62, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x3f352e, roughness: 0.95 })
  );
  base.position.y = -0.32;
  g.add(base);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), floorMat);
  floor.position.y = -0.07;
  floor.receiveShadow = true;
  g.add(floor);

  const wallMat = makeCartoonPlasterMat(wallColor, textures);
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, h, 0.28), wallMat);
  backWall.position.set(0, h / 2, -d / 2 - 0.08);
  backWall.receiveShadow = true;
  backWall.castShadow = true;

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, h, d + 0.1), wallMat);
  leftWall.position.set(-w / 2 - 0.08, h / 2, 0);
  leftWall.receiveShadow = true;

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, h, d + 0.1), wallMat);
  rightWall.position.set(w / 2 + 0.08, h / 2, 0);
  rightWall.receiveShadow = true;
  g.add(backWall, leftWall, rightWall);

  // Warm wooden baseboards & wainscoting rails
  const backBase = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.85, 0.32), trimMat);
  backBase.position.set(0, 0.42, -d / 2 - 0.07);
  const leftBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.85, d), trimMat);
  leftBase.position.set(-w / 2 - 0.07, 0.42, 0);
  const rightBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.85, d), trimMat);
  rightBase.position.set(w / 2 + 0.07, 0.42, 0);
  g.add(backBase, leftBase, rightBase);

  // Soft interior ceiling fill light
  const roomLight = new THREE.PointLight(0xfff1d6, 1.35, 16);
  roomLight.position.set(0, h - 0.3, 0.6);
  g.add(roomLight);

  // Woven exit doormat south center
  const exitMat = new THREE.Mesh(
    createBeveledBoxGeometry(1.75, 0.055, 0.82, 0.015),
    new THREE.MeshStandardMaterial({
      color: matColor,
      map: textures?.fabric ?? null,
      normalMap: textures?.fabricNormal ?? null,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.9,
    })
  );
  exitMat.position.set(0, 0.025, d / 2 - 0.55);
  const exitHit = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.8, 1.3), new THREE.MeshBasicMaterial({ visible: false }));
  exitHit.position.set(0, 0.3, d / 2 - 0.55);
  exitHit.userData = { kind: 'exit_interior' };
  g.add(exitMat, exitHit);

  return g;
}

function tagInteractive(obj: THREE.Object3D, kind: string): void {
  obj.userData = { kind };
  obj.traverse((o) => {
    o.userData = { kind };
  });
}

export function buildHomeInterior(textures: TextureBundle): HomeInteriorRefs {
  const trimMat = new THREE.MeshStandardMaterial({
    map: textures.wood,
    normalMap: textures.woodNormal,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughnessMap: textures.woodRough,
    roughness: 0.78,
  });
  const floorTex = textures.wood.clone();
  floorTex.needsUpdate = true;
  floorTex.repeat.set(4, 3);
  const floorNorm = textures.woodNormal.clone();
  floorNorm.needsUpdate = true;
  floorNorm.repeat.set(4, 3);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    normalMap: floorNorm,
    normalScale: new THREE.Vector2(0.45, 0.45),
    color: 0xffe8cc,
    roughness: 0.74,
  });

  const group = createRoomShell(9.2, 7.6, 3.6, floorMat, 0xfff3de, trimMat, 0xe06d53, textures);
  group.visible = false;

  // Cozy woven living room rug with fabric PBR normal map
  const rug = new THREE.Mesh(
    createBeveledBoxGeometry(3.8, 0.045, 2.5, 0.015),
    new THREE.MeshStandardMaterial({
      color: 0x56b9c9,
      map: textures.fabric,
      normalMap: textures.fabricNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.92,
    })
  );
  rug.position.set(0, 0.02, 0.25);
  const rugInner = new THREE.Mesh(
    createBeveledBoxGeometry(3.3, 0.05, 2.0, 0.012),
    new THREE.MeshStandardMaterial({
      color: 0xf4e3bd,
      map: textures.fabric,
      normalMap: textures.fabricNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.92,
    })
  );
  rugInner.position.set(0, 0.022, 0.25);
  group.add(rug, rugInner);

  // Sunny back wall window
  const winFrame = new THREE.Mesh(createBeveledBoxGeometry(1.75, 1.35, 0.14, 0.025), trimMat);
  winFrame.position.set(-0.35, 2.28, -3.72);
  const winGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 1.08, 0.16),
    new THREE.MeshPhysicalMaterial({ color: 0x9de8ff, emissive: 0x4cc9f0, emissiveIntensity: 0.45, roughness: 0.15, clearcoat: 0.8 })
  );
  winGlass.position.set(-0.35, 2.28, -3.72);
  group.add(winFrame, winGlass);

  // === LV.1 FURNITURE: Kasur (Bed) & Televisi (TV) ===
  const bed = new THREE.Group();
  bed.position.set(-3.15, 0, -2.25);
  const frame = new THREE.Mesh(createBeveledBoxGeometry(1.95, 0.42, 2.55, 0.03), trimMat);
  frame.position.y = 0.21;
  frame.castShadow = true;
  const headboard = new THREE.Mesh(createBeveledBoxGeometry(1.98, 1.08, 0.18, 0.03), trimMat);
  headboard.position.set(0, 0.56, -1.2);
  const mattress = new THREE.Mesh(
    createBeveledBoxGeometry(1.78, 0.26, 2.32, 0.045),
    new THREE.MeshStandardMaterial({ color: 0xfffaf0, map: textures.fabric, normalMap: textures.fabricNormal, normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.86 })
  );
  mattress.position.set(0, 0.46, 0.04);
  const blanket = new THREE.Mesh(
    createBeveledBoxGeometry(1.84, 0.29, 1.56, 0.055),
    new THREE.MeshStandardMaterial({ color: 0xff7b6b, map: textures.fabric, normalMap: textures.fabricNormal, normalScale: new THREE.Vector2(0.45, 0.45), roughness: 0.84 })
  );
  blanket.position.set(0, 0.49, 0.44);
  blanket.castShadow = true;
  const pillow = new THREE.Mesh(
    createBeveledBoxGeometry(1.22, 0.22, 0.58, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xfefefe, map: textures.fabric, normalMap: textures.fabricNormal, normalScale: new THREE.Vector2(0.3, 0.3), roughness: 0.88 })
  );
  pillow.position.set(0, 0.65, -0.78);
  bed.add(frame, headboard, mattress, blanket, pillow);
  tagInteractive(bed, 'bed');
  group.add(bed);

  // Retro Cozy TV
  const tvGroup = new THREE.Group();
  tvGroup.position.set(-0.35, 0, -3.05);
  const tvStand = new THREE.Mesh(createBeveledBoxGeometry(1.48, 0.68, 0.72, 0.03), trimMat);
  tvStand.position.y = 0.34;
  tvStand.castShadow = true;
  const tvBody = new THREE.Mesh(
    createBeveledBoxGeometry(1.18, 0.86, 0.62, 0.045),
    new THREE.MeshPhysicalMaterial({ color: 0x5d4a3a, normalMap: textures.woodNormal, normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.45, clearcoat: 0.25 })
  );
  tvBody.position.set(0, 1.08, 0);
  tvBody.castShadow = true;
  const tvScreenMat = new THREE.MeshStandardMaterial({
    color: 0x72efdd,
    emissive: 0x32acc6,
    emissiveIntensity: 0.85,
    roughness: 0.16,
  });
  const screen = new THREE.Mesh(createBeveledBoxGeometry(0.92, 0.62, 0.08, 0.02), tvScreenMat);
  screen.position.set(-0.04, 1.08, 0.3);
  [-0.22, 0.22].forEach((ax, i) => {
    const ant = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.48, 6),
      new THREE.MeshStandardMaterial({ color: 0xd0dae6, metalness: 0.88, roughness: 0.2 })
    );
    ant.position.set(ax, 1.66, 0);
    ant.rotation.z = i === 0 ? 0.45 : -0.45;
    tvGroup.add(ant);
  });
  tvGroup.add(tvStand, tvBody, screen);
  tagInteractive(tvGroup, 'tv');
  group.add(tvGroup);

  // Potted indoor monstera
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.18, 0.4, 10),
    new THREE.MeshPhysicalMaterial({ color: 0xd97742, roughness: 0.45, clearcoat: 0.3 })
  );
  pot.position.set(-4.0, 0.2, -0.4);
  const plant = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.32, 1),
    new THREE.MeshStandardMaterial({ color: 0x45ab4e, map: textures.foliage, normalMap: textures.foliageNormal, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.7 })
  );
  plant.position.set(-4.0, 0.62, -0.4);
  group.add(pot, plant);

  // === LV.2 UPGRADE: Kulkas (Fridge) & Kamar Mandi (Bathtub) ===
  const lv2Group = new THREE.Group();
  lv2Group.visible = false;

  const fridge = new THREE.Group();
  fridge.position.set(3.5, 0, -2.92);
  const fBody = new THREE.Mesh(
    createBeveledBoxGeometry(1.16, 2.02, 0.96, 0.065),
    new THREE.MeshPhysicalMaterial({ color: 0xc9f2e3, roughness: 0.2, metalness: 0.06, clearcoat: 0.72, clearcoatRoughness: 0.16 })
  );
  fBody.position.y = 1.01;
  fBody.castShadow = true;
  const fLine = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.04, 0.98), new THREE.MeshStandardMaterial({ color: 0x8bb8a7 }));
  fLine.position.y = 1.32;
  const handleMat = new THREE.MeshStandardMaterial({ color: 0xe2eaf0, metalness: 0.88, roughness: 0.16 });
  const h1 = new THREE.Mesh(createBeveledBoxGeometry(0.08, 0.34, 0.1, 0.02), handleMat);
  h1.position.set(-0.38, 1.62, 0.52);
  const h2 = new THREE.Mesh(createBeveledBoxGeometry(0.08, 0.46, 0.1, 0.02), handleMat);
  h2.position.set(-0.38, 0.92, 0.52);
  fridge.add(fBody, fLine, h1, h2);
  tagInteractive(fridge, 'fridge');
  lv2Group.add(fridge);

  // Kamar Mandi (tiled floor + privacy wooden screen + glazed porcelain bath + rubber duck!)
  const bath = new THREE.Group();
  bath.position.set(-3.3, 0, 1.3);
  const bathTile = new THREE.Mesh(
    new THREE.BoxGeometry(2.25, 0.06, 2.25),
    new THREE.MeshPhysicalMaterial({ color: 0x9be2ee, roughness: 0.26, clearcoat: 0.45 })
  );
  bathTile.position.y = 0.03;
  const screenDivider = new THREE.Mesh(createBeveledBoxGeometry(2.2, 1.45, 0.14, 0.025), trimMat);
  screenDivider.position.set(0, 0.72, -1.06);
  const tub = new THREE.Mesh(
    createBeveledBoxGeometry(1.65, 0.68, 1.15, 0.08),
    new THREE.MeshPhysicalMaterial({ color: 0xf8fbff, roughness: 0.14, clearcoat: 0.85, clearcoatRoughness: 0.12 })
  );
  tub.position.set(0, 0.36, 0.05);
  tub.castShadow = true;
  const bathWater = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 0.12, 0.88),
    new THREE.MeshPhysicalMaterial({
      color: 0x4ad8f0,
      map: textures.water,
      normalMap: textures.waterNormal,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.1,
      clearcoat: 0.75,
      transparent: true,
      opacity: 0.88,
    })
  );
  bathWater.position.set(0, 0.66, 0.05);
  const duck = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 8),
    new THREE.MeshPhysicalMaterial({ color: 0xffd44f, roughness: 0.25, clearcoat: 0.65 })
  );
  duck.position.set(0.32, 0.76, 0.12);
  const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.28, 8), handleMat);
  faucet.position.set(-0.68, 0.78, 0.05);
  bath.add(bathTile, screenDivider, tub, bathWater, duck, faucet);
  tagInteractive(bath, 'bath');
  lv2Group.add(bath);

  group.add(lv2Group);

  // === LV.3 UPGRADE: Dapur (Kitchen) & Lemari Barang Berharga (Treasure Cabinet) ===
  const lv3Group = new THREE.Group();
  lv3Group.visible = false;

  const kitchen = new THREE.Group();
  kitchen.position.set(3.65, 0, 0.75);
  const kBase = new THREE.Mesh(createBeveledBoxGeometry(1.18, 0.92, 2.75, 0.03), trimMat);
  kBase.position.y = 0.46;
  kBase.castShadow = true;
  const kTop = new THREE.Mesh(
    createBeveledBoxGeometry(1.26, 0.11, 2.85, 0.025),
    new THREE.MeshPhysicalMaterial({ color: 0xf8f2e8, roughness: 0.26, clearcoat: 0.5 })
  );
  kTop.position.y = 0.94;
  // Dual burners + simmering soup pot + chopping board
  [-0.55, 0.15].forEach((bz) => {
    const burner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.04, 14),
      new THREE.MeshStandardMaterial({ color: 0x2c333a, metalness: 0.65, roughness: 0.35 })
    );
    burner.position.set(-0.1, 1.0, bz);
    kitchen.add(burner);
  });
  const potMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.2, 0.28, 14),
    new THREE.MeshPhysicalMaterial({ color: 0xe68a3e, metalness: 0.65, roughness: 0.24, clearcoat: 0.45 })
  );
  potMesh.position.set(-0.1, 1.14, -0.55);
  const board = new THREE.Mesh(
    createBeveledBoxGeometry(0.5, 0.055, 0.72, 0.015),
    new THREE.MeshStandardMaterial({ color: 0xd9a76a, map: textures.wood, normalMap: textures.woodNormal, roughness: 0.76 })
  );
  board.position.set(0.02, 1.0, 0.85);
  kitchen.add(kBase, kTop, potMesh, board);
  // Subtle rising steam puffs above simmering pot
  const potSteam: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const sm = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 7, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })
    );
    sm.position.set(-0.1, 1.38 + i * 0.25, -0.55);
    kitchen.add(sm);
    potSteam.push(sm);
  }
  tagInteractive(kitchen, 'kitchen');
  lv3Group.add(kitchen);

  // Treasure Cabinet (Mahogany display safe with gold trim & gleaming gems!)
  const cabinet = new THREE.Group();
  cabinet.position.set(1.65, 0, -2.96);
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd247, metalness: 0.86, roughness: 0.2 });
  const cabBody = new THREE.Mesh(
    createBeveledBoxGeometry(1.32, 1.98, 0.76, 0.035),
    new THREE.MeshPhysicalMaterial({ color: 0x623b24, map: textures.wood, normalMap: textures.woodNormal, roughness: 0.46, clearcoat: 0.35 })
  );
  cabBody.position.y = 0.99;
  cabBody.castShadow = true;
  const cabTrimTop = new THREE.Mesh(createBeveledBoxGeometry(1.42, 0.14, 0.84, 0.025), goldMat);
  cabTrimTop.position.y = 2.02;
  const glassFront = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 1.15, 0.08),
    new THREE.MeshPhysicalMaterial({ color: 0x9cefff, transparent: true, opacity: 0.38, roughness: 0.06, clearcoat: 1.0 })
  );
  glassFront.position.set(0, 1.28, 0.36);
  const pearlProp = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 10, 10),
    new THREE.MeshPhysicalMaterial({ color: 0xfff8fa, roughness: 0.08, clearcoat: 1.0 })
  );
  pearlProp.position.set(-0.26, 1.38, 0.25);
  const gemProp = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    new THREE.MeshPhysicalMaterial({ color: 0x62f5e6, emissive: 0x1ca3a8, emissiveIntensity: 0.75, roughness: 0.1, clearcoat: 0.95 })
  );
  gemProp.position.set(0.24, 1.38, 0.25);
  const crownProp = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.16, 8), goldMat);
  crownProp.position.set(0, 0.96, 0.25);
  cabinet.add(cabBody, cabTrimTop, glassFront, pearlProp, gemProp, crownProp);
  tagInteractive(cabinet, 'cabinet');
  lv3Group.add(cabinet);

  group.add(lv3Group);

  const spouseRigs: Record<NpcId, NpcRig> = {
    sari: createShopkeeperSari(textures.shadowBlob),
    budi: createNpcCharacter('budi', textures.shadowBlob),
    maya: createNpcCharacter('maya', textures.shadowBlob),
    raka: createNpcCharacter('raka', textures.shadowBlob),
    dewi: createNpcCharacter('dewi', textures.shadowBlob),
    nando: createNpcCharacter('nando', textures.shadowBlob),
  };
  (['sari', 'budi', 'maya', 'raka', 'dewi', 'nando'] as NpcId[]).forEach((id) => {
    const r = spouseRigs[id].root;
    r.position.copy(HOME_POIS.spouse);
    r.visible = false;
    tagInteractive(r, 'spouse');
    group.add(r);
  });

  return { group, lv2Group, lv3Group, tvScreenMat, bathWater, potSteam, spouseRigs };
}

export function buildShopInterior(
  kind: 'sari_interior' | 'budi_interior' | 'cafe_interior' | 'maya_interior',
  textures: TextureBundle
): ShopInteriorRefs {
  const trimMat = new THREE.MeshStandardMaterial({
    map: textures.wood,
    normalMap: textures.woodNormal,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughnessMap: textures.woodRough,
    roughness: 0.8,
  });
  const floorMat =
    kind === 'budi_interior'
      ? new THREE.MeshStandardMaterial({
          map: textures.cobble,
          normalMap: textures.cobbleNormal,
          normalScale: new THREE.Vector2(0.65, 0.65),
          roughnessMap: textures.cobbleRough,
          color: 0xded8ce,
          roughness: 0.86,
        })
      : kind === 'cafe_interior'
        ? new THREE.MeshStandardMaterial({
            map: textures.cobble,
            normalMap: textures.cobbleNormal,
            normalScale: new THREE.Vector2(0.5, 0.5),
            roughnessMap: textures.cobbleRough,
            color: 0xffe4c2,
            roughness: 0.74,
          })
        : new THREE.MeshStandardMaterial({
            map: textures.wood,
            normalMap: textures.woodNormal,
            normalScale: new THREE.Vector2(0.45, 0.45),
            roughnessMap: textures.woodRough,
            color: 0xf7dfc2,
            roughness: 0.76,
          });

  const wallColor =
    kind === 'sari_interior' ? 0xfff4e3 : kind === 'budi_interior' ? 0xefe3d0 : kind === 'cafe_interior' ? 0xfff1dc : 0xe3f8fc;
  const matColor =
    kind === 'sari_interior' ? 0xe06d53 : kind === 'budi_interior' ? 0x4ea854 : kind === 'cafe_interior' ? 0xd97736 : 0x24a8c2;

  const group = createRoomShell(9.2, 7.2, 3.6, floorMat, wallColor, trimMat, matColor, textures);
  group.visible = false;

  // Beveled service counter with satin countertop
  const counter = new THREE.Mesh(createBeveledBoxGeometry(4.6, 0.72, 0.86, 0.03), trimMat);
  counter.position.set(0, 0.36, -0.8);
  counter.castShadow = true;
  counter.receiveShadow = true;
  const cTop = new THREE.Mesh(
    createBeveledBoxGeometry(4.78, 0.11, 0.98, 0.025),
    new THREE.MeshPhysicalMaterial({ color: 0xfaf0df, roughness: 0.32, clearcoat: 0.42 })
  );
  cTop.position.set(0, 0.73, -0.8);
  const counterHit = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.8, 1.4), new THREE.MeshBasicMaterial({ visible: false }));
  counterHit.position.set(0, 0.9, -0.8);
  counterHit.userData = {
    kind: kind === 'sari_interior' ? 'shop' : kind === 'cafe_interior' ? 'cafe' : 'npc',
    npcId: kind === 'sari_interior' ? 'sari' : kind === 'budi_interior' ? 'budi' : kind === 'cafe_interior' ? 'raka' : 'maya',
  };
  group.add(counter, cTop, counterHit);

  // Back shelf
  const shelf = new THREE.Mesh(createBeveledBoxGeometry(7.8, 1.85, 0.68, 0.035), trimMat);
  shelf.position.set(0, 0.92, -3.12);
  shelf.castShadow = true;
  group.add(shelf);

  let npc: NpcRig;
  let extraLight: THREE.PointLight | undefined;
  let fish: THREE.Mesh[] | undefined;

  if (kind === 'sari_interior') {
    npc = createShopkeeperSari(textures.shadowBlob);
    // Colorful seed bags & veggie crates
    const bagCols = [0x6fd96f, 0xef4d60, 0xf4be37, 0x56ccf2];
    for (let i = 0; i < 6; i++) {
      const bag = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.62, 0.35),
        new THREE.MeshStandardMaterial({ color: bagCols[i % bagCols.length] })
      );
      bag.position.set(-2.8 + i * 1.12, 2.16, -3.08);
      group.add(bag);
    }
    const cr1 = createProduceCrate(trimMat, 0xef4d60);
    cr1.position.set(-3.4, 0, 0.4);
    const cr2 = createProduceCrate(trimMat, 0xf4be37);
    cr2.position.set(3.4, 0, 0.4);
    group.add(cr1, cr2);
    tagInteractive(npc.root, 'shop');
  } else if (kind === 'budi_interior') {
    npc = createNpcCharacter('budi', textures.shadowBlob);
    // Brick forge hearth with warm amber light
    const hearth = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 2.2, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x6f757e, roughness: 0.92 })
    );
    hearth.position.set(-2.8, 1.1, -2.9);
    const ember = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.75, 0.3),
      new THREE.MeshStandardMaterial({ color: 0xff8c42, emissive: 0xff5a1f, emissiveIntensity: 1.5 })
    );
    ember.position.set(-2.8, 0.75, -2.35);
    const forgeLight = new THREE.PointLight(0xff7b36, 1.8, 9);
    forgeLight.position.set(-2.8, 1.2, -1.7);
    extraLight = forgeLight;
    const anvil = createAnvilOnStump(trimMat);
    anvil.position.set(3.2, 0, 0.2);
    const hay = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.7, 0.8),
      new THREE.MeshStandardMaterial({ color: 0xf0c74d, roughness: 0.92 })
    );
    hay.position.set(-3.3, 0.35, 1.1);
    group.add(hearth, ember, forgeLight, anvil, hay);
    npc.root.userData = { kind: 'npc', npcId: 'budi' };
    npc.root.traverse((o) => {
      o.userData = { kind: 'npc', npcId: 'budi' };
    });
  } else if (kind === 'cafe_interior') {
    npc = createNpcCharacter('raka', textures.shadowBlob);
    // Espresso machine & cups on bar
    const machine = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.62, 0.52),
      new THREE.MeshStandardMaterial({ color: 0x5c6670, metalness: 0.65, roughness: 0.3 })
    );
    machine.position.set(-1.3, 1.09, -0.8);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 1.15, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x2f251e, roughness: 0.8 })
    );
    board.position.set(0, 2.55, -3.45);
    [-3.1, 3.1].forEach((tx) => {
      const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.58, 0.1, 12), trimMat);
      tbl.position.set(tx, 0.65, 1.15);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.64, 8), trimMat);
      leg.position.set(tx, 0.32, 1.15);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.18, 8), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      cup.position.set(tx + 0.18, 0.78, 1.1);
      group.add(tbl, leg, cup);
    });
    group.add(machine, board);
    tagInteractive(npc.root, 'cafe');
  } else {
    npc = createNpcCharacter('maya', textures.shadowBlob);
    // Glowing turquoise coral aquarium tank along back wall
    const tank = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 1.35, 0.56),
      new THREE.MeshStandardMaterial({ color: 0x28b8d9, emissive: 0x167f99, emissiveIntensity: 0.55, transparent: true, opacity: 0.78 })
    );
    tank.position.set(0, 2.5, -3.12);
    fish = [];
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 7, 7),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffbe55 : 0xff758f })
      );
      f.scale.set(1.5, 0.85, 0.5);
      f.position.set(-1.3 + i * 0.9, 2.4 + (i % 2) * 0.25, -3.05);
      group.add(f);
      fish.push(f);
    }
    const tankProp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.8, 8),
      new THREE.MeshStandardMaterial({ color: 0xffcb42, metalness: 0.45 })
    );
    tankProp.position.set(3.4, 0.4, 0.8);
    group.add(tank, tankProp);
    npc.root.userData = { kind: 'npc', npcId: 'maya' };
    npc.root.traverse((o) => {
      o.userData = { kind: 'npc', npcId: 'maya' };
    });
  }

  npc.root.position.copy(SHOP_INTERIOR_POIS.npc);
  group.add(npc.root);

  return { group, npc, extraLight, fish };
}
