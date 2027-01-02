import * as THREE from 'three';
import { createNpcCharacter, createShopkeeperSari, type NpcRig } from './character';
import {
  createAnvilOnStump,
  createBeveledBoxGeometry,
  createCurvedAwningGroup,
  createFoamBorder,
  createIslandSlab,
  createLushFlowerBed,
  createLushPalm,
  createProduceCrate,
  createSculptedFountain,
  createSculptedMineArch,
  createTownHouse,
  makeCartoonStoneMat,
} from './meshKit';
import {
  createInstancedBuntingFlags,
  createInstancedMeadow,
  createInstancedShorePebbles,
} from './instancing';
import type { TextureBundle } from './textures';

export const TOWN_POIS = {
  westBridge: new THREE.Vector3(-12.6, 0, 1.0),
  fountain: new THREE.Vector3(0, 0, 0.5),
  sariShop: new THREE.Vector3(-6.8, 0, -4.4),
  sariNpc: new THREE.Vector3(-6.8, 0, -2.2),
  budiShop: new THREE.Vector3(7.2, 0, -4.4),
  budiNpc: new THREE.Vector3(7.2, 0, -2.2),
  mineEntrance: new THREE.Vector3(0, 0, -8.8),
  cafe: new THREE.Vector3(5.8, 0, 4.6),
  rakaNpc: new THREE.Vector3(4.6, 0, 4.4),
  diveCenter: new THREE.Vector3(-7.0, 0, 5.4),
  mayaNpc: new THREE.Vector3(-5.0, 0, 6.2),
  diveBuoy: new THREE.Vector3(-7.0, 0, 10.6),
  eastGate: new THREE.Vector3(12.8, 0, 1.0),
  southBeach: new THREE.Vector3(0, 0, 8.8),
};

export interface TownZoneRefs {
  group: THREE.Group;
  sari: NpcRig;
  budi: NpcRig;
  maya: NpcRig;
  raka: NpcRig;
  dewi: NpcRig;
  nando: NpcRig;
  fountainDrops: THREE.Mesh[];
  diveBuoy: THREE.Group;
  lampLights: THREE.PointLight[];
  lampBulbs: THREE.MeshStandardMaterial[];
  festivalGroup: THREE.Group;
  palms: THREE.Group[];
  waterMesh: THREE.Mesh;
  foamRing: THREE.Mesh;
  grassMat: THREE.MeshStandardMaterial;
  sandMat: THREE.MeshStandardMaterial;
  leafMats: THREE.MeshStandardMaterial[];
}

function createLampPost(
  bulbMat: THREE.MeshStandardMaterial,
  x: number,
  z: number
): { group: THREE.Group; light: THREE.PointLight } {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x36434d, roughness: 0.6, metalness: 0.35 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.28, 8), poleMat);
  base.position.y = 0.14;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 2.55, 8), poleMat);
  pole.position.y = 1.48;
  pole.castShadow = true;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.12, 8), poleMat);
  collar.position.y = 2.66;
  const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.28, 8), bulbMat);
  bulb.position.y = 2.86;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.22, 6), poleMat);
  cap.position.y = 3.08;
  const light = new THREE.PointLight(0xffb85c, 0.28, 10);
  light.position.set(0, 2.85, 0);
  group.add(base, pole, collar, bulb, cap, light);
  return { group, light };
}

function createBench(trimMat: THREE.Material, x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.12, 0.54), trimMat);
  seat.position.y = 0.44;
  seat.castShadow = true;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.38, 0.1), trimMat);
  back.position.set(0, 0.72, -0.22);
  back.rotation.x = -0.14;
  back.castShadow = true;
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x3b4854, metalness: 0.4, roughness: 0.5 });
  [-0.56, 0.56].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.44, 0.48), ironMat);
    leg.position.set(lx, 0.22, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.44), ironMat);
    arm.position.set(lx, 0.56, -0.02);
    g.add(leg, arm);
  });
  g.add(seat, back);
  return g;
}

export function buildTownZone(textures: TextureBundle): TownZoneRefs {
  const group = new THREE.Group();
  group.visible = false;

  const trimMat = new THREE.MeshStandardMaterial({
    map: textures.wood,
    normalMap: textures.woodNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: textures.woodRough,
    roughness: 0.82,
  });
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffefc1, emissive: 0xffb84d, emissiveIntensity: 0.25, roughness: 0.25 });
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
  const lampLights: THREE.PointLight[] = [];
  const lampBulbs: THREE.MeshStandardMaterial[] = [bulbMat];
  const palms: THREE.Group[] = [];

  // Ocean framing the coastal town (glittering cartoon-PBR clearcoat water)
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

  // Smooth organic rounded coastal island (replaces clunky sharp rectangle!)
  const foamRing = createFoamBorder(15.8, 11.4, 4.4, 1.35);
  foamRing.position.set(0, -0.86, -0.5);
  group.add(foamRing);

  const sandMat = new THREE.MeshStandardMaterial({
    map: textures.sand,
    normalMap: textures.sandNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: textures.sandRough,
    roughness: 0.92,
  });
  const sandBase = createIslandSlab(15.6, 11.2, 4.2, 1.0, sandMat);
  sandBase.position.set(0, -0.42, -0.5);
  group.add(sandBase);

  const grassMat = new THREE.MeshStandardMaterial({
    map: textures.grass,
    normalMap: textures.grassNormal,
    normalScale: new THREE.Vector2(0.52, 0.52),
    roughnessMap: textures.grassRough,
    roughness: 0.88,
  });
  const grassGround = createIslandSlab(14.1, 9.7, 3.6, 0.36, grassMat);
  grassGround.position.set(0, -0.15, -1.0);
  group.add(grassGround);

  // Soft grounding shadow decal helper
  const addShadowPad = (x: number, z: number, sx: number, sz: number) => {
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(sx, sz),
      new THREE.MeshBasicMaterial({ map: textures.shadowBlob, transparent: true, opacity: 0.32, depthWrite: false })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(x, 0.012, z);
    group.add(pad);
  };

  // Cobblestone Central Square & Village Avenues with PBR stone normal/roughness & beveled curbs
  const cobbleMat = new THREE.MeshStandardMaterial({
    map: textures.cobble,
    normalMap: textures.cobbleNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: textures.cobbleRough,
    roughness: 0.84,
  });
  const curbMat = makeCartoonStoneMat(0xd0c7b8, textures);
  const plazaCurb = new THREE.Mesh(createBeveledBoxGeometry(11.8, 0.06, 9.5, 0.02, 0.5), curbMat);
  plazaCurb.position.set(0, 0.0, 0.6);
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(11.3, 0.075, 9.0), cobbleMat);
  plaza.position.set(0, 0.008, 0.6);
  plaza.receiveShadow = true;
  group.add(plazaCurb, plaza);

  const ewRoad = new THREE.Mesh(new THREE.BoxGeometry(27.2, 0.065, 2.75), cobbleMat);
  ewRoad.position.set(-0.2, 0.0, 1.0);
  ewRoad.receiveShadow = true;
  const nsRoad = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.065, 19.2), cobbleMat);
  nsRoad.position.set(0, 0.0, 0.4);
  nsRoad.receiveShadow = true;
  group.add(ewRoad, nsRoad);

  // West Bridge back to Farm Homestead ("← Kebun")
  const bridge = new THREE.Group();
  bridge.position.set(-14.2, -0.04, 1.0);
  const bDeck = new THREE.Mesh(createBeveledBoxGeometry(4.4, 0.24, 3.0, 0.03), trimMat);
  bDeck.receiveShadow = true;
  bDeck.castShadow = true;
  bridge.add(bDeck);
  [-1.38, 1.38].forEach((bz) => {
    const rail = new THREE.Mesh(createBeveledBoxGeometry(4.4, 0.14, 0.14, 0.02), trimMat);
    rail.position.set(0, 0.68, bz);
    bridge.add(rail);
    [-1.7, 0, 1.7].forEach((bx) => {
      const post = new THREE.Mesh(createBeveledBoxGeometry(0.18, 0.86, 0.18, 0.025), trimMat);
      post.position.set(bx, 0.36, bz);
      post.castShadow = true;
      bridge.add(post);
    });
  });
  const signPost = new THREE.Mesh(createBeveledBoxGeometry(0.16, 1.55, 0.16, 0.02), trimMat);
  signPost.position.set(1.6, 0.78, -1.85);
  const signBoard = new THREE.Mesh(
    createBeveledBoxGeometry(1.15, 0.46, 0.12, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xf6d58e, normalMap: textures.woodNormal, normalScale: new THREE.Vector2(0.3, 0.3), roughness: 0.72 })
  );
  signBoard.position.set(1.6, 1.35, -1.85);
  bridge.add(signPost, signBoard);
  const bridgeHit = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.2, 3.5), new THREE.MeshBasicMaterial({ visible: false }));
  bridgeHit.position.y = 0.8;
  bridgeHit.userData = { kind: 'town_exit' };
  bridge.add(bridgeHit);
  group.add(bridge);

  // East Festival Bridge & Arch to Lapangan Kota ("Lapangan →")
  const plazaBridge = new THREE.Group();
  plazaBridge.position.set(14.2, -0.04, 1.0);
  const pbDeck = new THREE.Mesh(createBeveledBoxGeometry(4.4, 0.24, 3.0, 0.03), trimMat);
  pbDeck.receiveShadow = true;
  pbDeck.castShadow = true;
  plazaBridge.add(pbDeck);
  [-1.38, 1.38].forEach((bz) => {
    const rail = new THREE.Mesh(createBeveledBoxGeometry(4.4, 0.14, 0.14, 0.02), trimMat);
    rail.position.set(0, 0.68, bz);
    plazaBridge.add(rail);
    const archPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.8, 9), trimMat);
    archPost.position.set(-1.1, 1.4, bz);
    plazaBridge.add(archPost);
  });
  const archBeam = new THREE.Mesh(
    createBeveledBoxGeometry(0.24, 0.34, 3.18, 0.03),
    new THREE.MeshPhysicalMaterial({ color: 0xe35a47, roughness: 0.44, clearcoat: 0.3 })
  );
  archBeam.position.set(-1.1, 2.75, 0);
  plazaBridge.add(archBeam);
  const plazaHit = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.2, 3.6), new THREE.MeshBasicMaterial({ visible: false }));
  plazaHit.position.y = 1.2;
  plazaHit.userData = { kind: 'plaza_enter' };
  plazaBridge.add(plazaHit);
  group.add(plazaBridge);

  // South Wooden Boardwalk Pier to Tepi Pantai Karang ("Pantai ↓")
  const beachPier = new THREE.Group();
  beachPier.position.set(0, -0.02, 10.1);
  const bpDeck = new THREE.Mesh(createBeveledBoxGeometry(3.2, 0.22, 3.6, 0.03), trimMat);
  bpDeck.receiveShadow = true;
  bpDeck.castShadow = true;
  beachPier.add(bpDeck);
  [-1.48, 1.48].forEach((bx) => {
    const rail = new THREE.Mesh(createBeveledBoxGeometry(0.14, 0.14, 3.6, 0.02), trimMat);
    rail.position.set(bx, 0.68, 0);
    beachPier.add(rail);
    [-1.4, 1.4].forEach((bz) => {
      const p = new THREE.Mesh(createBeveledBoxGeometry(0.18, 0.86, 0.18, 0.025), trimMat);
      p.position.set(bx, 0.36, bz);
      beachPier.add(p);
    });
  });
  const beachSign = new THREE.Mesh(
    createBeveledBoxGeometry(1.15, 0.46, 0.12, 0.02),
    new THREE.MeshPhysicalMaterial({ color: 0x3ec6e8, roughness: 0.42, clearcoat: 0.3 })
  );
  beachSign.position.set(1.85, 1.35, -1.4);
  const beachSignPost = new THREE.Mesh(createBeveledBoxGeometry(0.14, 1.5, 0.14, 0.02), trimMat);
  beachSignPost.position.set(1.85, 0.75, -1.4);
  const beachHit = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.8, 4.0), new THREE.MeshBasicMaterial({ visible: false }));
  beachHit.position.y = 0.9;
  beachHit.userData = { kind: 'beach_enter' };
  beachPier.add(beachSign, beachSignPost, beachHit);
  group.add(beachPier);

  // Sculpted Central Town Fountain ("Alun-alun Karang") with turned Lathe stone & glistening water
  const fountainBuilt = createSculptedFountain(textures);
  fountainBuilt.group.position.copy(TOWN_POIS.fountain);
  group.add(fountainBuilt.group);
  addShadowPad(TOWN_POIS.fountain.x, TOWN_POIS.fountain.z, 4.5, 4.5);

  // North-West: Toko Bibit Sari (glazed terracotta roof, curved scalloped striped awning, beveled crates)
  const sariBuilding = createTownHouse({
    w: 5.2,
    h: 2.8,
    d: 3.8,
    wallColor: 0xfff5e4,
    roofColor: 0xe06d53,
    shutterColor: 0x4ea854,
    doorColor: 0x3b8ea5,
    trimMat,
    winMat: bulbMat,
    roofTex: textures.roofNeutral,
    textures,
    withFlowerBoxes: true,
    withSideWindows: true,
  });
  sariBuilding.position.set(TOWN_POIS.sariShop.x, 0, TOWN_POIS.sariShop.z - 0.8);
  addShadowPad(TOWN_POIS.sariShop.x, TOWN_POIS.sariShop.z - 0.8, 6.6, 5.2);
  const sariAwningMat = new THREE.MeshStandardMaterial({
    map: textures.awning,
    normalMap: textures.awningNormal,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const sariAwning = createCurvedAwningGroup(3.85, 1.38, sariAwningMat, trimMat);
  sariAwning.position.set(0, 2.74, 1.9);
  const crateRed = createProduceCrate(trimMat, 0xef4d60);
  crateRed.position.set(-2.0, 0, 2.15);
  const crateGold = createProduceCrate(trimMat, 0xf4be37);
  crateGold.position.set(2.0, 0, 2.15);
  sariBuilding.add(sariAwning, crateRed, crateGold);
  sariBuilding.traverse((o) => {
    o.userData = { kind: 'shop' };
  });
  const sariHit = new THREE.Mesh(new THREE.BoxGeometry(5.6, 5.4, 5.0), new THREE.MeshBasicMaterial({ visible: false }));
  sariHit.position.set(TOWN_POIS.sariShop.x, 2.5, TOWN_POIS.sariShop.z - 0.5);
  sariHit.userData = { kind: 'shop' };
  group.add(sariBuilding, sariHit);

  const sari = createShopkeeperSari(textures.shadowBlob);
  sari.root.position.copy(TOWN_POIS.sariNpc);
  sari.root.userData = { kind: 'shop' };
  sari.root.traverse((o) => {
    o.userData = { kind: 'shop' };
  });
  group.add(sari.root);

  // North-Center: Sculpted Mine Cliff Arch ("Gua Tambang Karang")
  const mineArch = createSculptedMineArch(trimMat, bulbMat, bushLeafMat, textures);
  mineArch.position.copy(TOWN_POIS.mineEntrance);
  addShadowPad(TOWN_POIS.mineEntrance.x, TOWN_POIS.mineEntrance.z - 0.2, 8.0, 5.2);
  const mineHit = new THREE.Mesh(new THREE.BoxGeometry(4.0, 3.2, 3.4), new THREE.MeshBasicMaterial({ visible: false }));
  mineHit.position.set(0, 1.5, 1.0);
  mineHit.userData = { kind: 'mine_enter' };
  mineArch.add(mineHit);
  group.add(mineArch);

  // North-East: Bengkel & Peternakan Budi (stone forge chimney, pitched roof, sculpted anvil on stump)
  const budiShop = createTownHouse({
    w: 5.0,
    h: 2.75,
    d: 3.6,
    wallColor: 0xf4e8d2,
    roofColor: 0x4ea854,
    shutterColor: 0x8a5a32,
    doorColor: 0x6e4726,
    trimMat,
    winMat: bulbMat,
    roofTex: textures.roofNeutral,
    textures,
    withSideWindows: true,
  });
  budiShop.position.set(TOWN_POIS.budiShop.x, 0, TOWN_POIS.budiShop.z - 0.8);
  addShadowPad(TOWN_POIS.budiShop.x, TOWN_POIS.budiShop.z - 0.8, 6.4, 5.0);
  // Beveled stone forge chimney on right side
  const forgeChimney = new THREE.Mesh(
    createBeveledBoxGeometry(0.88, 4.6, 0.88, 0.05, 0.6),
    makeCartoonStoneMat(0x8d949e, textures)
  );
  forgeChimney.position.set(2.15, 2.3, -1.0);
  forgeChimney.castShadow = true;
  const anvil = createAnvilOnStump(trimMat, textures);
  anvil.position.set(-1.9, 0, 2.3);
  const hay1 = new THREE.Mesh(
    createBeveledBoxGeometry(1.12, 0.54, 0.72, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xf2c94e, normalMap: textures.fabricNormal, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.9 })
  );
  hay1.position.set(1.9, 0.27, 2.25);
  hay1.castShadow = true;
  const hayBand = new THREE.Mesh(
    new THREE.BoxGeometry(1.14, 0.08, 0.74),
    new THREE.MeshStandardMaterial({ color: 0x9c6e44, roughness: 0.88 })
  );
  hayBand.position.set(1.9, 0.27, 2.25);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.72, 12), trimMat);
  barrel.position.set(-2.9, 0.36, 1.3);
  barrel.castShadow = true;
  const hoop = new THREE.Mesh(
    new THREE.TorusGeometry(0.31, 0.03, 7, 14),
    new THREE.MeshStandardMaterial({ color: 0x434d58, metalness: 0.82, roughness: 0.26 })
  );
  hoop.rotation.x = Math.PI / 2;
  hoop.position.set(-2.9, 0.52, 1.3);
  budiShop.add(forgeChimney, anvil, hay1, hayBand, barrel, hoop);
  budiShop.traverse((o) => {
    o.userData = { kind: 'budi_shop' };
  });
  const budiHit = new THREE.Mesh(new THREE.BoxGeometry(5.4, 5.4, 5.0), new THREE.MeshBasicMaterial({ visible: false }));
  budiHit.position.set(TOWN_POIS.budiShop.x, 2.5, TOWN_POIS.budiShop.z - 0.5);
  budiHit.userData = { kind: 'budi_shop' };
  group.add(budiShop, budiHit);

  const budi = createNpcCharacter('budi', textures.shadowBlob);
  budi.root.position.copy(TOWN_POIS.budiNpc);
  group.add(budi.root);

  // South-East: Kafe Kelapa (wooden terrace, pitched orange roof, striped umbrella, stools & string lights)
  const cafe = new THREE.Group();
  cafe.position.copy(TOWN_POIS.cafe);
  addShadowPad(TOWN_POIS.cafe.x + 1.4, TOWN_POIS.cafe.z + 0.8, 5.6, 4.6);
  const cafeHut = createTownHouse({
    w: 4.4,
    h: 2.35,
    d: 3.2,
    wallColor: 0xfff8ec,
    roofColor: 0xd97736,
    shutterColor: 0x32acc6,
    doorColor: 0x8a562f,
    trimMat,
    winMat: bulbMat,
    roofTex: textures.roofNeutral,
    textures,
    withFlowerBoxes: true,
  });
  cafeHut.position.set(1.4, 0, 0.8);
  const cafeCounter = new THREE.Mesh(createBeveledBoxGeometry(2.6, 0.9, 0.92, 0.03), trimMat);
  cafeCounter.position.set(-1.2, 0.45, -0.35);
  cafeCounter.castShadow = true;
  const counterTop = new THREE.Mesh(
    createBeveledBoxGeometry(2.74, 0.11, 1.06, 0.025),
    new THREE.MeshPhysicalMaterial({ color: 0xfbf2e2, roughness: 0.34, clearcoat: 0.4 })
  );
  counterTop.position.set(-1.2, 0.92, -0.35);
  // Cups on counter
  [-1.7, -0.8].forEach((cx, i) => {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.06, 0.18, 9),
      new THREE.MeshPhysicalMaterial({ color: i === 0 ? 0xffffff : 0x85d46e, roughness: 0.25, clearcoat: 0.65 })
    );
    cup.position.set(cx, 1.05, -0.35);
    cafe.add(cup);
  });
  const cafeSign = new THREE.Mesh(
    createBeveledBoxGeometry(1.1, 0.56, 0.12, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x3b2d22, roughness: 0.78 })
  );
  cafeSign.position.set(-0.2, 0.42, -0.92);
  // Patio table + scalloped striped umbrella + 2 wooden stools
  const umbrellaPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.2, 8), trimMat);
  umbrellaPole.position.set(-2.2, 1.1, 1.45);
  const umbrella = new THREE.Mesh(
    new THREE.ConeGeometry(1.52, 0.58, 12),
    new THREE.MeshStandardMaterial({
      map: textures.awning,
      normalMap: textures.awningNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.62,
      side: THREE.DoubleSide,
    })
  );
  umbrella.position.set(-2.2, 2.15, 1.45);
  umbrella.castShadow = true;
  const table = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.54, 0.09, 16), trimMat);
  table.position.set(-2.2, 0.66, 1.45);
  const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.64, 10), trimMat);
  tableLeg.position.set(-2.2, 0.32, 1.45);
  [-0.78, 0.78].forEach((sx) => {
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.38, 10), trimMat);
    stool.position.set(-2.2 + sx, 0.19, 1.45);
    stool.castShadow = true;
    cafe.add(stool);
  });
  // Warm patio string bulbs above Kafe Kelapa counter
  for (let i = -2; i <= 2; i++) {
    const fg = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), bulbMat);
    fg.position.set(-1.2 + i * 0.56, 2.18 - Math.abs(i) * 0.04, -0.35);
    cafe.add(fg);
  }
  cafe.add(cafeHut, cafeCounter, counterTop, cafeSign, umbrellaPole, umbrella, table, tableLeg);
  cafeHut.traverse((o) => {
    o.userData = { kind: 'cafe' };
  });
  const cafeHit = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.8, 4.6), new THREE.MeshBasicMaterial({ visible: false }));
  cafeHit.position.set(0.1, 2.1, 0.4);
  cafeHit.userData = { kind: 'cafe' };
  cafe.add(cafeHit);
  group.add(cafe);

  const raka = createNpcCharacter('raka', textures.shadowBlob);
  raka.root.position.copy(TOWN_POIS.rakaNpc);
  raka.root.rotation.y = -0.8;
  group.add(raka.root);

  // South-West: Balai Selam Maya (pitched coastal roof, lifebuoy, surfboard, air tanks, clear pier!)
  const diveHut = createTownHouse({
    w: 4.2,
    h: 2.35,
    d: 3.1,
    wallColor: 0xe6faff,
    roofColor: 0x24a8c2,
    shutterColor: 0xff7b6b,
    doorColor: 0x1e6f85,
    trimMat,
    winMat: bulbMat,
    roofTex: textures.roofNeutral,
    textures,
  });
  diveHut.position.set(-10.0, 0, 6.0);
  addShadowPad(-10.0, 6.0, 5.4, 4.4);
  // Glossy painted lifebuoy
  const wallBuoy = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.09, 10, 18),
    new THREE.MeshPhysicalMaterial({ color: 0xff6b5d, roughness: 0.34, clearcoat: 0.55 })
  );
  wallBuoy.position.set(-1.3, 1.65, 1.66);
  // Glossy waxed surfboard leaning beside entrance
  const board = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.22, 1.15, 7, 10),
    new THREE.MeshPhysicalMaterial({ color: 0xffd166, roughness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.14 })
  );
  board.scale.set(1, 1, 0.28);
  board.position.set(-1.75, 0.82, 1.72);
  board.rotation.z = -0.18;
  board.castShadow = true;
  // Metallic scuba tanks
  [-0.25, 0.05].forEach((tx, idx) => {
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.64, 10),
      new THREE.MeshPhysicalMaterial({ color: idx === 0 ? 0xffcb42 : 0x52d6d0, metalness: 0.58, roughness: 0.22, clearcoat: 0.5 })
    );
    tank.position.set(1.65 + tx, 0.32, 1.66);
    diveHut.add(tank);
  });
  diveHut.add(wallBuoy, board);
  diveHut.traverse((o) => {
    o.userData = { kind: 'maya_hut' };
  });
  const mayaHutHit = new THREE.Mesh(new THREE.BoxGeometry(4.8, 4.8, 4.2), new THREE.MeshBasicMaterial({ visible: false }));
  mayaHutHit.position.set(0, 2.1, 0.2);
  mayaHutHit.userData = { kind: 'maya_hut' };
  diveHut.add(mayaHutHit);
  group.add(diveHut);

  const townPier = new THREE.Mesh(createBeveledBoxGeometry(2.3, 0.22, 4.6, 0.03), trimMat);
  townPier.position.set(-7.0, -0.02, 9.6);
  townPier.receiveShadow = true;
  townPier.castShadow = true;
  group.add(townPier);
  [-8.0, -6.0].forEach((px) => {
    [8.2, 11.4].forEach((pz) => {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 1.6, 9), trimMat);
      piling.position.set(px, -0.45, pz);
      group.add(piling);
    });
  });

  const diveBuoy = new THREE.Group();
  diveBuoy.position.set(TOWN_POIS.diveBuoy.x, -0.58, TOWN_POIS.diveBuoy.z);
  const bRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.18, 10, 20),
    new THREE.MeshPhysicalMaterial({ color: 0x2ec4d9, roughness: 0.26, clearcoat: 0.65 })
  );
  bRing.rotation.x = Math.PI / 2;
  const bPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 7), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }));
  bPole.position.y = 0.5;
  const bFlag = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.34, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xff6b5d, normalMap: textures.fabricNormal, normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.72 })
  );
  bFlag.position.set(0.28, 0.85, 0);
  diveBuoy.add(bRing, bPole, bFlag);
  const diveHit = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.2, 8), new THREE.MeshBasicMaterial({ visible: false }));
  diveHit.position.y = 0.6;
  diveHit.userData = { kind: 'reef_enter' };
  diveBuoy.add(diveHit);
  group.add(diveBuoy);

  const maya = createNpcCharacter('maya', textures.shadowBlob);
  maya.root.position.copy(TOWN_POIS.mayaNpc);
  maya.root.rotation.y = 0.7;
  group.add(maya.root);

  // Street lamps glowing warmly along the central square
  [
    [-4.2, -1.2], [4.2, -1.2], [-4.2, 3.2], [4.2, 3.2], [-10.8, 2.4],
  ].forEach(([lx, lz]) => {
    const lp = createLampPost(bulbMat, lx, lz);
    group.add(lp.group);
    lampLights.push(lp.light);
  });

  // Lush curving tropical palms with 3D curved V-ribbed fronds framing Kota Karang
  [
    [-12.2, -6.2, 1.05, 0.3, 0.5],
    [12.4, -5.8, 1.1, 0.32, -2.5],
    [12.2, 6.2, 0.96, 0.3, -1.6],
    [-12.0, 6.8, 0.92, 0.28, 1.4],
    [10.8, -0.2, 0.88, 0.26, -1.9],
    [-2.2, 7.1, 0.86, 0.28, 0.9],
  ].forEach(([px, pz, sc, lean, rotY]) => {
    const palm = createLushPalm(sc, lean, palmLeafMat, palmLeafLightMat, textures);
    palm.position.set(px, -0.05, pz);
    palm.rotation.y = rotY;
    group.add(palm);
    addShadowPad(px, pz, 1.9, 1.9);
    palms.push(palm);
  });

  // Vivid 5-petal layered flowerbeds (pink, gold, coral, hibiscus red!)
  const flowerCols = [0xff6b81, 0xffd166, 0xff8a4c, 0xf06595];
  [
    [-3.6, -4.6], [-10.0, -3.4], [3.6, -4.2], [10.4, -2.6],
    [-4.8, 4.9], [1.1, 4.9], [10.8, 3.4], [-1.8, -6.8],
  ].forEach(([fx, fz], i) => {
    group.add(createLushFlowerBed(flowerCols[i % flowerCols.length], fx, fz, bushLeafMat));
  });

  // Sculpted wooden benches with iron legs & backrests
  group.add(createBench(trimMat, -2.6, 4.1), createBench(trimMat, 2.6, 4.1));

  // Festival bunting inside Alun-alun Karang (single InstancedMesh draw call!)
  const festivalGroup = new THREE.Group();
  festivalGroup.visible = false;
  const flagColors = [0xff6b6b, 0xffd93d, 0x6bcb77, 0x4d96ff, 0xff9f43];
  const townFlags = Array.from({ length: 11 }, (_, i) => {
    const t = (i / 10) * 2 - 1;
    return {
      x: t * 5.2,
      y: 3.2 - Math.cos(t * 1.1) * 0.4,
      z: -1.2,
      colorHex: flagColors[i % flagColors.length],
    };
  });
  festivalGroup.add(createInstancedBuntingFlags(townFlags));
  group.add(festivalGroup);

  // GPU Instanced swaying grass tufts, tropical wildflowers & shoreline pebbles
  const townMeadow = createInstancedMeadow({
    seed: 2027,
    grassCount: 210,
    flowerCount: 44,
    rx: 13.0,
    rz: 8.7,
    centerZ: -1.0,
    y: 0.02,
    excludeBoxes: [
      { minX: -6.4, maxX: 6.4, minZ: -4.4, maxZ: 5.5 }, // Central cobblestone plaza
      { minX: -14.2, maxX: 14.2, minZ: -0.7, maxZ: 2.7 }, // E-W avenue
      { minX: -2.0, maxX: 2.0, minZ: -10.5, maxZ: 10.5 }, // N-S avenue
      { minX: -10.4, maxX: -3.2, minZ: -8.2, maxZ: -2.6 }, // Toko Sari
      { minX: 3.6, maxX: 10.8, minZ: -8.2, maxZ: -2.6 }, // Bengkel Budi
      { minX: -3.8, maxX: 3.8, minZ: -10.8, maxZ: -6.8 }, // Mine arch
      { minX: 2.4, maxX: 10.2, minZ: 2.8, maxZ: 8.4 }, // Kafe Kelapa
      { minX: -12.6, maxX: -5.4, minZ: 3.6, maxZ: 9.2 }, // Balai Selam & pier
    ],
    excludeCircles: [],
    textures,
  });
  group.add(townMeadow.group);
  leafMats.push(townMeadow.grassMat);

  group.add(
    createInstancedShorePebbles({
      seed: 2111,
      count: 68,
      innerRx: 13.9,
      innerRz: 9.5,
      outerRx: 15.2,
      outerRz: 10.7,
      centerZ: -0.6,
      y: -0.25,
      excludeBoxes: [
        { minX: -16.5, maxX: -11.8, minZ: -1.2, maxZ: 3.2 },
        { minX: 11.8, maxX: 16.5, minZ: -1.2, maxZ: 3.2 },
        { minX: -2.4, maxX: 2.4, minZ: 7.8, maxZ: 12.2 },
      ],
      textures,
    })
  );

  const dewi = createNpcCharacter('dewi', textures.shadowBlob);
  dewi.root.position.set(-4.4, 0, -2.1);
  group.add(dewi.root);

  const nando = createNpcCharacter('nando', textures.shadowBlob);
  nando.root.position.set(0.9, 0, 6.2);
  group.add(nando.root);

  return {
    group,
    sari,
    budi,
    maya,
    raka,
    dewi,
    nando,
    fountainDrops: fountainBuilt.drops,
    diveBuoy,
    lampLights,
    lampBulbs,
    festivalGroup,
    palms,
    waterMesh,
    foamRing,
    grassMat,
    sandMat,
    leafMats,
  };
}
