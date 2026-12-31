import * as THREE from 'three';
import { createNpcCharacter, createShopkeeperSari, type NpcRig } from './character';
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
};

export interface TownZoneRefs {
  group: THREE.Group;
  sari: NpcRig;
  budi: NpcRig;
  maya: NpcRig;
  raka: NpcRig;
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

function createPalm(scale = 1, leafMat?: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0xa2744a, roughness: 0.9 });
  const frondMat = leafMat ?? new THREE.MeshStandardMaterial({ color: 0x3ea64b, roughness: 0.72, side: THREE.DoubleSide });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 3.8, 8), trunkMat);
  trunk.position.y = 1.9;
  trunk.castShadow = true;
  g.add(trunk);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.position.y = 3.8;
    pivot.rotation.y = a;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.1, 5), frondMat);
    frond.scale.set(0.95, 1, 0.2);
    frond.rotation.z = -Math.PI * 0.4;
    frond.position.set(0.9, 0.2, 0);
    frond.castShadow = true;
    pivot.add(frond);
    g.add(pivot);
  }
  g.scale.setScalar(scale);
  return g;
}

function createTownFlowers(color: number, x: number, z: number, bushMat: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
  const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 7), bushMat);
  tuft.scale.set(1.25, 0.52, 1.05);
  tuft.position.y = 0.12;
  g.add(tuft);
  const pMat = new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
  for (let i = 0; i < 4; i++) {
    const a = i * 1.55 + x * 0.2;
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), pMat);
    fl.position.set(Math.cos(a) * 0.19, 0.28 + (i % 2) * 0.05, Math.sin(a) * 0.17);
    g.add(fl);
  }
  g.position.set(x, 0, z);
  return g;
}

function createLampPost(bulbMat: THREE.MeshStandardMaterial, x: number, z: number): { group: THREE.Group; light: THREE.PointLight } {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b4954, roughness: 0.65, metalness: 0.3 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.7, 7), poleMat);
  pole.position.y = 1.35;
  pole.castShadow = true;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), bulbMat);
  bulb.position.y = 2.82;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.22, 6), poleMat);
  cap.position.y = 3.04;
  const light = new THREE.PointLight(0xffb85c, 0.25, 10);
  light.position.set(0, 2.8, 0);
  group.add(pole, bulb, cap, light);
  return { group, light };
}

function createTownBuilding(
  w: number,
  h: number,
  d: number,
  wallColor: number,
  roofColor: number,
  trimMat: THREE.Material,
  winMat: THREE.Material,
  roofTex?: THREE.Texture
): THREE.Group {
  const g = new THREE.Group();
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.78 }));
  walls.position.y = h / 2;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  const roofMat = roofTex
    ? new THREE.MeshStandardMaterial({ map: roofTex, color: roofColor, roughness: 0.72 })
    : new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.72 });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 2.0, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(w / Math.max(w, d) * 1.15, 1, d / Math.max(w, d) * 1.15);
  roof.position.y = h + 0.95;
  roof.castShadow = true;
  g.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.65, 0.14), trimMat);
  door.position.set(0, 0.82, d / 2 + 0.04);
  g.add(door);

  [-w * 0.3, w * 0.3].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.82, 0.14), winMat);
    win.position.set(wx, h * 0.56, d / 2 + 0.04);
    g.add(win);
  });

  return g;
}

export function buildTownZone(textures: TextureBundle): TownZoneRefs {
  const group = new THREE.Group();
  group.visible = false;

  const trimMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.82 });
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffefc1, emissive: 0xffb84d, emissiveIntensity: 0.25 });
  const palmLeafMat = new THREE.MeshStandardMaterial({ color: 0x3ea64b, roughness: 0.72, side: THREE.DoubleSide });
  const bushLeafMat = new THREE.MeshStandardMaterial({ color: 0x45a34e, roughness: 0.84 });
  const leafMats: THREE.MeshStandardMaterial[] = [palmLeafMat, bushLeafMat];
  const lampLights: THREE.PointLight[] = [];
  const lampBulbs: THREE.MeshStandardMaterial[] = [bulbMat];
  const palms: THREE.Group[] = [];

  // Ocean framing the coastal town
  const waterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(190, 190),
    new THREE.MeshStandardMaterial({ map: textures.water, color: 0x2ec4d9, roughness: 0.16, metalness: 0.14, transparent: true, opacity: 0.94 })
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = -0.92;
  group.add(waterMesh);

  // White coastal shoreline foam framing Kota Karang
  const foamRing = new THREE.Mesh(
    new THREE.RingGeometry(16.6, 18.2, 40),
    new THREE.MeshBasicMaterial({ color: 0xe8fcff, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
  );
  foamRing.scale.set(1.06, 0.82, 1);
  foamRing.rotation.x = -Math.PI / 2;
  foamRing.position.set(0, -0.86, -0.5);
  group.add(foamRing);

  // Town sand skirt + wide lush grass terrace
  const sandMat = new THREE.MeshStandardMaterial({ map: textures.sand, roughness: 0.92 });
  const sandBase = new THREE.Mesh(new THREE.BoxGeometry(31.5, 1.2, 23.0), sandMat);
  sandBase.position.set(0, -0.78, -0.5);
  sandBase.receiveShadow = true;
  group.add(sandBase);

  const grassMat = new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.88 });
  const grassGround = new THREE.Mesh(new THREE.BoxGeometry(28.5, 0.44, 19.6), grassMat);
  grassGround.position.set(0, -0.22, -1.2);
  grassGround.receiveShadow = true;
  group.add(grassGround);

  // Helper for subtle grounding shadow pad under buildings/trees
  const addShadowPad = (x: number, z: number, sx: number, sz: number) => {
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(sx, sz),
      new THREE.MeshBasicMaterial({ map: textures.shadowBlob, transparent: true, opacity: 0.35, depthWrite: false })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(x, 0.012, z);
    group.add(pad);
  };

  // Charming Cobblestone Central Square & Village Avenues
  const cobbleMat = new THREE.MeshStandardMaterial({ map: textures.cobble, roughness: 0.86 });
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.08, 9.2), cobbleMat);
  plaza.position.set(0, 0.01, 0.6);
  plaza.receiveShadow = true;
  group.add(plaza);

  const ewRoad = new THREE.Mesh(new THREE.BoxGeometry(28.0, 0.07, 2.8), cobbleMat);
  ewRoad.position.set(-0.2, 0.0, 1.0);
  ewRoad.receiveShadow = true;
  const nsRoad = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.07, 16.5), cobbleMat);
  nsRoad.position.set(0, 0.0, -1.0);
  nsRoad.receiveShadow = true;
  group.add(ewRoad, nsRoad);

  // West Bridge back to Farm Homestead ("← Kebun")
  const bridge = new THREE.Group();
  bridge.position.set(-14.2, -0.05, 1.0);
  const bDeck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 3.0), trimMat);
  bDeck.receiveShadow = true;
  bDeck.castShadow = true;
  bridge.add(bDeck);
  [-1.38, 1.38].forEach((bz) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 0.14), trimMat);
    rail.position.set(0, 0.65, bz);
    bridge.add(rail);
    [-1.6, 0, 1.6].forEach((bx) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.8, 0.16), trimMat);
      post.position.set(bx, 0.35, bz);
      bridge.add(post);
    });
  });
  const signPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.5, 0.16), trimMat);
  signPost.position.set(1.6, 0.75, -1.85);
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 0.1), new THREE.MeshStandardMaterial({ color: 0xf6d58e }));
  signBoard.position.set(1.6, 1.32, -1.85);
  bridge.add(signPost, signBoard);
  const bridgeHit = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.2, 3.5), new THREE.MeshBasicMaterial({ visible: false }));
  bridgeHit.position.y = 0.8;
  bridgeHit.userData = { kind: 'town_exit' };
  bridge.add(bridgeHit);
  group.add(bridge);

  // Central Town Fountain ("Alun-alun Karang")
  const fountain = new THREE.Group();
  fountain.position.copy(TOWN_POIS.fountain);
  addShadowPad(TOWN_POIS.fountain.x, TOWN_POIS.fountain.z, 4.3, 4.3);
  const basinRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.65, 0.28, 10, 22),
    new THREE.MeshStandardMaterial({ color: 0xe2dbd0, roughness: 0.78 })
  );
  basinRim.rotation.x = Math.PI / 2;
  basinRim.position.y = 0.32;
  basinRim.castShadow = true;
  const basinWater = new THREE.Mesh(
    new THREE.CircleGeometry(1.55, 22),
    new THREE.MeshStandardMaterial({ color: 0x3ec5df, roughness: 0.16 })
  );
  basinWater.rotation.x = -Math.PI / 2;
  basinWater.position.y = 0.36;
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.42, 1.25, 10),
    new THREE.MeshStandardMaterial({ color: 0xd9d2c5, roughness: 0.82 })
  );
  pillar.position.y = 0.68;
  const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.24, 0.22, 12), new THREE.MeshStandardMaterial({ color: 0xe2dbd0 }));
  topBowl.position.y = 1.3;
  fountain.add(basinRim, basinWater, pillar, topBowl);

  const fountainDrops: THREE.Mesh[] = [];
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xcff7ff, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 8; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), dropMat);
    fountain.add(drop);
    fountainDrops.push(drop);
  }
  group.add(fountain);

  // North-West: Toko Bibit Sari (Village Seed & General Store)
  const sariBuilding = createTownBuilding(5.2, 3.0, 3.8, 0xfff3de, 0xe06d53, trimMat, bulbMat, textures.roof);
  sariBuilding.position.set(TOWN_POIS.sariShop.x, 0, TOWN_POIS.sariShop.z - 0.8);
  addShadowPad(TOWN_POIS.sariShop.x, TOWN_POIS.sariShop.z - 0.8, 6.4, 5.0);
  const sariAwning = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.14, 1.25),
    new THREE.MeshStandardMaterial({ map: textures.awning, roughness: 0.72 })
  );
  sariAwning.position.set(0, 2.05, 2.35);
  sariAwning.rotation.x = 0.28;
  sariBuilding.add(sariAwning);
  // Seed planter crate outside Sari's wall
  const sariCrate = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.45, 0.5), trimMat);
  sariCrate.position.set(-2.0, 0.22, 2.1);
  sariCrate.castShadow = true;
  const crateFlowers = new THREE.Mesh(new THREE.SphereGeometry(0.24, 7, 7), new THREE.MeshStandardMaterial({ color: 0xff6b81 }));
  crateFlowers.position.set(-2.0, 0.52, 2.1);
  sariBuilding.add(sariCrate, crateFlowers);
  const sariHit = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.4, 4.6), new THREE.MeshBasicMaterial({ visible: false }));
  sariHit.position.set(TOWN_POIS.sariShop.x, 1.6, TOWN_POIS.sariShop.z - 0.4);
  sariHit.userData = { kind: 'shop' };
  group.add(sariBuilding, sariHit);

  const sari = createShopkeeperSari(textures.shadowBlob);
  sari.root.position.copy(TOWN_POIS.sariNpc);
  sari.root.userData = { kind: 'shop' };
  sari.root.traverse((o) => {
    o.userData = { kind: 'shop' };
  });
  group.add(sari.root);

  // North-Center: Mine Cliff Entrance Arch ("Gua Tambang Karang")
  const mineArch = new THREE.Group();
  mineArch.position.copy(TOWN_POIS.mineEntrance);
  addShadowPad(TOWN_POIS.mineEntrance.x, TOWN_POIS.mineEntrance.z - 0.3, 7.6, 5.0);
  const cliff = new THREE.Mesh(
    new THREE.DodecahedronGeometry(2.9, 0),
    new THREE.MeshStandardMaterial({ color: 0x6f7782, roughness: 0.92 })
  );
  cliff.scale.set(1.45, 0.95, 0.92);
  cliff.position.set(0, 1.45, -0.7);
  cliff.castShadow = true;
  const voidBox = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.1, 0.6), new THREE.MeshStandardMaterial({ color: 0x171b24 }));
  voidBox.position.set(0, 1.0, 1.15);
  [-1.08, 1.08].forEach((px) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.3, 0.24), trimMat);
    b.position.set(px, 1.1, 1.42);
    mineArch.add(b);
  });
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.26, 0.28), trimMat);
  topBeam.position.set(0, 2.25, 1.42);
  const crystal = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.8, 5),
    new THREE.MeshStandardMaterial({ color: 0x62f5e6, emissive: 0x1ca3a8, emissiveIntensity: 0.8 })
  );
  crystal.position.set(1.5, 0.55, 1.4);
  const mineLantern = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), bulbMat);
  mineLantern.position.set(-1.08, 2.32, 1.56);
  mineArch.add(cliff, voidBox, topBeam, crystal, mineLantern);
  const mineHit = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.0, 3.2), new THREE.MeshBasicMaterial({ visible: false }));
  mineHit.position.set(0, 1.4, 1.0);
  mineHit.userData = { kind: 'mine_enter' };
  mineArch.add(mineHit);
  group.add(mineArch);

  // North-East: Bengkel & Peternakan Budi (Blacksmith + Ranch Shop)
  const budiShop = createTownBuilding(5.0, 2.9, 3.6, 0xf2e4cc, 0x4ea854, trimMat, bulbMat);
  budiShop.position.set(TOWN_POIS.budiShop.x, 0, TOWN_POIS.budiShop.z - 0.8);
  addShadowPad(TOWN_POIS.budiShop.x, TOWN_POIS.budiShop.z - 0.8, 6.2, 4.9);
  const anvil = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.55, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x5c6670, metalness: 0.65, roughness: 0.35 })
  );
  anvil.position.set(-1.9, 0.28, 2.3);
  anvil.castShadow = true;
  const hay = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.65, 0.7),
    new THREE.MeshStandardMaterial({ color: 0xf2cc59, roughness: 0.9 })
  );
  hay.position.set(1.9, 0.32, 2.25);
  hay.castShadow = true;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.7, 9), trimMat);
  barrel.position.set(-2.9, 0.35, 1.3);
  barrel.castShadow = true;
  budiShop.add(anvil, hay, barrel);
  const budiHit = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 4.4), new THREE.MeshBasicMaterial({ visible: false }));
  budiHit.position.set(TOWN_POIS.budiShop.x, 1.6, TOWN_POIS.budiShop.z - 0.4);
  budiHit.userData = { kind: 'npc', npcId: 'budi' };
  group.add(budiShop, budiHit);

  const budi = createNpcCharacter('budi', textures.shadowBlob);
  budi.root.position.copy(TOWN_POIS.budiNpc);
  group.add(budi.root);

  // South-East: Kafe Kelapa (Raka — stamina food & drinks!)
  const cafe = new THREE.Group();
  cafe.position.copy(TOWN_POIS.cafe);
  addShadowPad(TOWN_POIS.cafe.x + 1.4, TOWN_POIS.cafe.z + 0.8, 5.4, 4.4);
  const cafeHut = createTownBuilding(4.4, 2.5, 3.2, 0xfff8ec, 0xd97736, trimMat, bulbMat);
  cafeHut.position.set(1.4, 0, 0.8);
  const cafeCounter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.92, 0.95), trimMat);
  cafeCounter.position.set(-1.2, 0.46, -0.35);
  cafeCounter.castShadow = true;
  const cafeSign = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.12), new THREE.MeshStandardMaterial({ color: 0x3b2d22 }));
  cafeSign.position.set(-0.2, 0.42, -0.9);
  const umbrellaPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.1, 6), trimMat);
  umbrellaPole.position.set(-2.2, 1.05, 1.45);
  const umbrella = new THREE.Mesh(
    new THREE.ConeGeometry(1.45, 0.55, 8),
    new THREE.MeshStandardMaterial({ color: 0xff7b6b, roughness: 0.6 })
  );
  umbrella.position.set(-2.2, 2.1, 1.45);
  umbrella.castShadow = true;
  const table = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 12), trimMat);
  table.position.set(-2.2, 0.62, 1.45);
  // Warm patio string bulbs above Kafe Kelapa counter
  for (let i = -2; i <= 2; i++) {
    const fg = new THREE.Mesh(new THREE.SphereGeometry(0.085, 7, 7), bulbMat);
    fg.position.set(-1.2 + i * 0.56, 2.15 - Math.abs(i) * 0.04, -0.35);
    cafe.add(fg);
  }
  cafe.add(cafeHut, cafeCounter, cafeSign, umbrellaPole, umbrella, table);
  const cafeHit = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.0, 4.2), new THREE.MeshBasicMaterial({ visible: false }));
  cafeHit.position.set(-0.2, 1.4, 0.4);
  cafeHit.userData = { kind: 'cafe' };
  cafe.add(cafeHit);
  group.add(cafe);

  const raka = createNpcCharacter('raka', textures.shadowBlob);
  raka.root.position.copy(TOWN_POIS.rakaNpc);
  raka.root.rotation.y = -0.8;
  group.add(raka.root);

  // South-West: Balai Selam Maya + Town Dive Pier (shifted cleanly west so pier at x=-7.0 is unobstructed!)
  const diveHut = createTownBuilding(4.2, 2.4, 3.1, 0xdcf7fb, 0x24a8c2, trimMat, bulbMat);
  diveHut.position.set(-10.0, 0, 6.0);
  addShadowPad(-10.0, 6.0, 5.2, 4.2);
  // Dive air tanks rack beside hut entrance
  [-0.25, 0.05].forEach((tx, idx) => {
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.62, 8),
      new THREE.MeshStandardMaterial({ color: idx === 0 ? 0xffcb42 : 0x52d6d0, metalness: 0.4, roughness: 0.3 })
    );
    tank.position.set(1.65 + tx, 0.31, 1.65);
    diveHut.add(tank);
  });
  group.add(diveHut);

  const townPier = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.22, 4.6), trimMat);
  townPier.position.set(-7.0, -0.02, 9.6);
  townPier.receiveShadow = true;
  townPier.castShadow = true;
  group.add(townPier);

  const diveBuoy = new THREE.Group();
  diveBuoy.position.set(TOWN_POIS.diveBuoy.x, -0.58, TOWN_POIS.diveBuoy.z);
  const bRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.18, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0x2ec4d9, roughness: 0.35 })
  );
  bRing.rotation.x = Math.PI / 2;
  const bPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 6), new THREE.MeshStandardMaterial({ color: 0xffffff }));
  bPole.position.y = 0.5;
  const bFlag = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.34, 0.06), new THREE.MeshStandardMaterial({ color: 0xff6b5d }));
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

  // Palm trees & flowers framing Kota Karang
  [
    [-12.2, -6.2, 1.1], [12.4, -5.8, 1.15], [12.2, 6.2, 1.0], [-12.0, 6.8, 0.96],
    [10.8, -0.2, 0.92], [-2.2, 7.1, 0.88],
  ].forEach(([px, pz, sc]) => {
    const palm = createPalm(sc, palmLeafMat);
    palm.position.set(px, -0.05, pz);
    group.add(palm);
    addShadowPad(px, pz, 1.8, 1.8);
    palms.push(palm);
  });

  const flowerCols = [0xff6b81, 0xffd166, 0xfff3f0, 0xff9f43];
  [
    [-3.6, -4.6], [-10.0, -3.4], [3.6, -4.2], [10.4, -2.6],
    [-4.8, 4.9], [1.1, 4.9], [10.8, 3.4], [-1.8, -6.8],
  ].forEach(([fx, fz], i) => {
    group.add(createTownFlowers(flowerCols[i % flowerCols.length], fx, fz, bushLeafMat));
  });

  // Wooden plaza benches
  [-2.6, 2.6].forEach((bx) => {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.55), trimMat);
    seat.position.set(bx, 0.45, 4.1);
    seat.castShadow = true;
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.45), trimMat);
    leg1.position.set(bx - 0.55, 0.22, 4.1);
    const leg2 = leg1.clone();
    leg2.position.x = bx + 0.55;
    group.add(seat, leg1, leg2);
  });

  // Festival bunting inside Alun-alun Karang
  const festivalGroup = new THREE.Group();
  festivalGroup.visible = false;
  const flagColors = [0xff6b6b, 0xffd93d, 0x6bcb77, 0x4d96ff, 0xff9f43];
  for (let i = 0; i < 11; i++) {
    const t = (i / 10) * 2 - 1;
    const flag = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.55, 3),
      new THREE.MeshStandardMaterial({ color: flagColors[i % flagColors.length] })
    );
    flag.rotation.z = Math.PI;
    flag.position.set(t * 5.2, 3.2 - Math.cos(t * 1.1) * 0.4, -1.2);
    festivalGroup.add(flag);
  }
  group.add(festivalGroup);

  return {
    group,
    sari,
    budi,
    maya,
    raka,
    fountainDrops,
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
