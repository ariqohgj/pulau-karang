import * as THREE from 'three';
import { createNpcCharacter, createShopkeeperSari, type NpcRig } from './character';
import {
  createBeveledBoxGeometry,
  createFoamBorder,
  createIslandSlab,
  createLushPalm,
  createOrganicRockGeometry,
  makeCartoonStoneMat,
} from './meshKit';
import type { BoxCollider, CircleCollider } from './collision';
import { createInstancedMeadow, createInstancedShorePebbles } from './instancing';
import type { TextureBundle } from './textures';
import type { NpcId } from './types';

export const BEACH_POIS = {
  northGate: new THREE.Vector3(0, 0, -6.8),
  swimStart: new THREE.Vector3(0, 0, 2.2),
  lifeguard: new THREE.Vector3(5.6, 0, -0.4),
};

export interface BeachZoneRefs {
  group: THREE.Group;
  npcs: Record<NpcId, NpcRig>;
  surfWave: THREE.Mesh;
  buoys: THREE.Group[];
  palms: THREE.Group[];
  waterMesh: THREE.Mesh;
  foamRing: THREE.Mesh;
  sandMat: THREE.MeshStandardMaterial;
  leafMats: THREE.MeshStandardMaterial[];
  fireGlow: THREE.PointLight;
}

export const BEACH_BOX_COLLIDERS: BoxCollider[] = [
  // Lifeguard tower
  { minX: 4.9, maxX: 6.7, minZ: -1.6, maxZ: 0.2 },
  // Coconut beach bar
  { minX: 6.6, maxX: 10.6, minZ: -5.4, maxZ: -2.8 },
  // Surfboard rack
  { minX: -7.4, maxX: -4.8, minZ: -1.2, maxZ: -0.2 },
];

export const BEACH_CIRCLE_COLLIDERS: CircleCollider[] = [
  // Umbrella poles
  { x: -4.2, z: -3.2, r: 0.42 },
  { x: -1.6, z: -2.0, r: 0.42 },
  { x: 3.4, z: -3.6, r: 0.42 },
  // Campfire stone ring
  { x: -8.6, z: -3.4, r: 0.85 },
  // Tidepool boulders
  { x: -10.8, z: 0.6, r: 1.05 },
  { x: 10.8, z: 0.5, r: 1.1 },
  // Palm trunks
  { x: -10.8, z: -5.2, r: 0.42 },
  { x: -7.4, z: -5.8, r: 0.42 },
  { x: 4.4, z: -6.0, r: 0.42 },
  { x: 11.2, z: -5.2, r: 0.42 },
];

function createBeachUmbrella(
  x: number,
  z: number,
  color: number,
  towelColor: number,
  trimMat: THREE.Material,
  textures: TextureBundle
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.35, 8), trimMat);
  pole.position.y = 1.18;
  pole.castShadow = true;
  const top = new THREE.Mesh(
    new THREE.ConeGeometry(1.55, 0.62, 12),
    new THREE.MeshStandardMaterial({
      color,
      map: textures.fabric,
      normalMap: textures.awningNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.62,
      side: THREE.DoubleSide,
    })
  );
  top.position.y = 2.25;
  top.castShadow = true;
  const towel = new THREE.Mesh(
    createBeveledBoxGeometry(0.95, 0.045, 1.85, 0.015),
    new THREE.MeshStandardMaterial({
      color: towelColor,
      map: textures.fabric,
      normalMap: textures.fabricNormal,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.86,
    })
  );
  towel.position.set(0.35, 0.025, 0.72);
  towel.rotation.y = 0.14;
  g.add(pole, top, towel);
  return g;
}

export function buildBeachZone(textures: TextureBundle): BeachZoneRefs {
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
    roughness: 0.9,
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
  const leafMats = [palmLeafMat, palmLeafLightMat];
  const palms: THREE.Group[] = [];
  const buoys: THREE.Group[] = [];

  // Bright tropical turquoise ocean surrounding the cove (clearcoat water PBR)
  const waterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshPhysicalMaterial({
      map: textures.water,
      normalMap: textures.waterNormal,
      normalScale: new THREE.Vector2(0.5, 0.5),
      color: 0x26cce4,
      roughness: 0.12,
      metalness: 0.06,
      clearcoat: 0.65,
      clearcoatRoughness: 0.14,
      transparent: true,
      opacity: 0.92,
    })
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = -0.58;
  group.add(waterMesh);

  // Foam collar behind north sandbar
  const foamRing = createFoamBorder(14.0, 5.8, 3.6, 1.25);
  foamRing.position.set(0, -0.52, -3.6);
  group.add(foamRing);

  // Sweeping golden sandy beach (north half) gently sloping toward shoreline
  const beachSlab = createIslandSlab(13.6, 5.6, 3.5, 0.82, sandMat);
  beachSlab.position.set(0, -0.38, -3.5);
  beachSlab.receiveShadow = true;
  group.add(beachSlab);

  const shallowShore = new THREE.Mesh(
    new THREE.BoxGeometry(24.5, 0.12, 3.6),
    new THREE.MeshStandardMaterial({
      color: 0xf4dca8,
      normalMap: textures.sandNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.68,
    })
  );
  shallowShore.position.set(0, -0.06, 0.8);
  shallowShore.receiveShadow = true;
  group.add(shallowShore);

  // Animated gentle shoreline foam wave sweeping south edge
  const surfWave = new THREE.Mesh(
    new THREE.PlaneGeometry(25.2, 1.4),
    new THREE.MeshBasicMaterial({ color: 0xf2fdff, transparent: true, opacity: 0.78 })
  );
  surfWave.rotation.x = -Math.PI / 2;
  surfWave.position.set(0, -0.02, 2.35);
  group.add(surfWave);

  // North Wooden Boardwalk back to Kota Karang ("← Kota")
  const northBridge = new THREE.Group();
  northBridge.position.set(0, 0, -8.2);
  const deck = new THREE.Mesh(createBeveledBoxGeometry(3.6, 0.22, 3.2, 0.03), trimMat);
  deck.receiveShadow = true;
  deck.castShadow = true;
  northBridge.add(deck);
  [-1.65, 1.65].forEach((bx) => {
    const rail = new THREE.Mesh(createBeveledBoxGeometry(0.14, 0.14, 3.2, 0.02), trimMat);
    rail.position.set(bx, 0.68, 0);
    const p1 = new THREE.Mesh(createBeveledBoxGeometry(0.18, 0.86, 0.18, 0.025), trimMat);
    p1.position.set(bx, 0.36, -1.3);
    const p2 = new THREE.Mesh(createBeveledBoxGeometry(0.18, 0.86, 0.18, 0.025), trimMat);
    p2.position.set(bx, 0.36, 1.3);
    northBridge.add(rail, p1, p2);
  });
  const northHit = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.5, 3.4), new THREE.MeshBasicMaterial({ visible: false }));
  northHit.position.y = 0.8;
  northHit.userData = { kind: 'town_exit' };
  northBridge.add(northHit);
  group.add(northBridge);

  // Swimming Competition Pier + 4 Racing Lanes with Floating Glossy Buoys!
  const swimPier = new THREE.Mesh(createBeveledBoxGeometry(4.4, 0.22, 3.6, 0.03), trimMat);
  swimPier.position.set(0, 0.04, 2.5);
  swimPier.receiveShadow = true;
  swimPier.castShadow = true;
  group.add(swimPier);
  [-1.95, 1.95].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.3, 9), trimMat);
    post.position.set(px, -0.35, 4.1);
    group.add(post);
  });

  // Lane ropes & floating red/yellow/blue marker buoys out in the sea
  const buoyColors = [0xff6b5d, 0xffd147, 0x3ec6e8];
  [-4.2, -1.4, 1.4, 4.2].forEach((lx, li) => {
    const rope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 7.6, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    rope.rotation.x = Math.PI / 2;
    rope.position.set(lx, -0.45, 7.6);
    group.add(rope);
    for (let bi = 0; bi < 4; bi++) {
      const bg = new THREE.Group();
      bg.position.set(lx, -0.42, 4.6 + bi * 2.0);
      const bMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 10, 8),
        new THREE.MeshPhysicalMaterial({ color: buoyColors[(li + bi) % buoyColors.length], roughness: 0.24, clearcoat: 0.65 })
      );
      bg.add(bMesh);
      group.add(bg);
      buoys.push(bg);
    }
  });
  // Swim Start Banner Buoy
  const swimBanner = new THREE.Mesh(
    createBeveledBoxGeometry(8.8, 0.38, 0.12, 0.025),
    new THREE.MeshPhysicalMaterial({ color: 0xffd44f, roughness: 0.32, clearcoat: 0.4 })
  );
  swimBanner.position.set(0, 1.4, 4.2);
  const startHit = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.8, 4.2), new THREE.MeshBasicMaterial({ visible: false }));
  startHit.position.set(0, 1.0, 3.2);
  startHit.userData = { kind: 'swim_start' };
  group.add(swimBanner, startHit);

  // Red-and-White Lifeguard Stand (right of swim pier)
  const lifeguard = new THREE.Group();
  lifeguard.position.set(5.8, 0, -0.7);
  const whitePaintMat = new THREE.MeshPhysicalMaterial({ color: 0xfefefe, normalMap: textures.woodNormal, normalScale: new THREE.Vector2(0.3, 0.3), roughness: 0.45, clearcoat: 0.25 });
  [-0.68, 0.68].forEach((lx) => {
    [-0.62, 0.62].forEach((lz) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.9, 8), whitePaintMat);
      leg.position.set(lx, 0.95, lz);
      leg.castShadow = true;
      lifeguard.add(leg);
    });
  });
  const cabin = new THREE.Mesh(createBeveledBoxGeometry(1.65, 1.25, 1.55, 0.035), whitePaintMat);
  cabin.position.y = 2.4;
  cabin.castShadow = true;
  const lgRoof = new THREE.Mesh(
    createBeveledBoxGeometry(1.98, 0.2, 1.92, 0.03),
    new THREE.MeshPhysicalMaterial({ color: 0xe64a3e, roughness: 0.38, clearcoat: 0.38 })
  );
  lgRoof.position.y = 3.12;
  const rescueBuoy = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.08, 10, 18),
    new THREE.MeshPhysicalMaterial({ color: 0xff5a4e, roughness: 0.28, clearcoat: 0.65 })
  );
  rescueBuoy.position.set(-0.88, 1.75, 0.5);
  lifeguard.add(cabin, lgRoof, rescueBuoy);
  lifeguard.traverse((o) => {
    o.userData = { kind: 'swim_start' };
  });
  group.add(lifeguard);

  // Glossy Surfboard Rack (west beach)
  const rack = new THREE.Group();
  rack.position.set(-6.1, 0, -0.7);
  const rBase = new THREE.Mesh(createBeveledBoxGeometry(2.3, 0.14, 0.8, 0.025), trimMat);
  rBase.position.y = 0.07;
  rack.add(rBase);
  [0xff6b5d, 0x3ec6e8, 0xffd166].forEach((sc, i) => {
    const sb = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.22, 1.45, 7, 10),
      new THREE.MeshPhysicalMaterial({ color: sc, roughness: 0.18, clearcoat: 0.85, clearcoatRoughness: 0.12 })
    );
    sb.scale.set(1, 1, 0.25);
    sb.position.set(-0.7 + i * 0.7, 0.95, 0);
    sb.rotation.z = -0.14 + i * 0.12;
    sb.castShadow = true;
    rack.add(sb);
  });
  group.add(rack);

  // Tiki Coconut Bar Hut (north-east sand)
  const tiki = new THREE.Group();
  tiki.position.set(8.6, 0, -4.1);
  const bar = new THREE.Mesh(createBeveledBoxGeometry(3.6, 0.98, 1.8, 0.035), trimMat);
  bar.position.y = 0.49;
  bar.castShadow = true;
  [-1.55, 1.55].forEach((px) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.55, 8), trimMat);
    p.position.set(px, 1.28, -0.55);
    tiki.add(p);
  });
  const thatch = new THREE.Mesh(
    new THREE.ConeGeometry(2.85, 1.25, 10),
    new THREE.MeshStandardMaterial({
      color: 0xdca94f,
      normalMap: textures.barkNormal,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: 0.9,
    })
  );
  thatch.scale.set(1.05, 1, 0.72);
  thatch.position.y = 2.95;
  thatch.castShadow = true;
  tiki.add(bar, thatch);
  group.add(tiki);

  // Woven striped beach umbrellas & towels
  group.add(
    createBeachUmbrella(-4.2, -3.2, 0xff6b5d, 0xfff3b0, trimMat, textures),
    createBeachUmbrella(-1.6, -2.0, 0x2ec4d9, 0xffafcc, trimMat, textures),
    createBeachUmbrella(3.4, -3.6, 0xffd147, 0x80ed99, trimMat, textures)
  );

  // Cozy Sunset Campfire Ring (organic sculpted rocks)
  const fire = new THREE.Group();
  fire.position.set(-8.6, 0, -3.4);
  const fireStoneMat = makeCartoonStoneMat(0x8e949c, textures);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const stone = new THREE.Mesh(createOrganicRockGeometry(0.23, 1, 140 + i * 7, 0.76), fireStoneMat);
    stone.position.set(Math.cos(a) * 0.65, 0.12, Math.sin(a) * 0.65);
    fire.add(stone);
  }
  const ember = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.48, 7),
    new THREE.MeshStandardMaterial({ color: 0xff9233, emissive: 0xff5a1f, emissiveIntensity: 1.4 })
  );
  ember.position.y = 0.24;
  const fireGlow = new THREE.PointLight(0xff8c42, 1.35, 9);
  fireGlow.position.set(0, 0.7, 0);
  fire.add(ember, fireGlow);
  group.add(fire);

  // Sculpted organic Tidepool Rocks framing cove edges
  const rockMat = makeCartoonStoneMat(0x838d96, textures);
  [
    [-10.8, 0.6, 1.15],
    [10.8, 0.5, 1.2],
  ].forEach(([rx, rz, sc], idx) => {
    const r = new THREE.Mesh(createOrganicRockGeometry(sc, 2, 180 + idx * 19, 0.68), rockMat);
    r.scale.set(1.2, 1.0, 1.0);
    r.position.set(rx, 0.15, rz);
    r.castShadow = true;
    r.receiveShadow = true;
    group.add(r);
  });

  // Swaying beach palms with 3D curved V-ribbed fronds
  [
    [-10.8, -5.2, 1.12, 0.34, 0.5],
    [-7.4, -5.8, 0.96, 0.3, 0.9],
    [4.4, -6.0, 1.02, 0.3, -1.3],
    [11.2, -5.2, 1.08, 0.32, -2.4],
  ].forEach(([px, pz, sc, lean, ry]) => {
    const p = createLushPalm(sc, lean, palmLeafMat, palmLeafLightMat, textures);
    p.position.set(px, -0.05, pz);
    p.rotation.y = ry;
    group.add(p);
    palms.push(p);
  });

  // GPU Instanced coastal dune grass tufts & scattered beach pebbles/shells
  const duneGrass = createInstancedMeadow({
    seed: 4041,
    grassCount: 85,
    flowerCount: 18,
    rx: 12.2,
    rz: 2.2,
    centerZ: -6.4,
    y: 0.0,
    excludeBoxes: [
      { minX: -2.4, maxX: 2.4, minZ: -9.5, maxZ: -5.2 },
      { minX: 6.2, maxX: 11.2, minZ: -6.2, maxZ: -2.5 },
    ],
    excludeCircles: [],
    textures,
  });
  group.add(duneGrass.group);
  leafMats.push(duneGrass.grassMat);

  group.add(
    createInstancedShorePebbles({
      seed: 4127,
      count: 84,
      innerRx: 2.5,
      innerRz: 0.8,
      outerRx: 12.4,
      outerRz: 4.5,
      centerZ: -2.4,
      y: -0.02,
      excludeBoxes: [
        { minX: -2.4, maxX: 2.4, minZ: -9.5, maxZ: 4.6 },
        { minX: 4.6, maxX: 7.2, minZ: -2.0, maxZ: 0.6 },
        { minX: 6.2, maxX: 11.2, minZ: -5.8, maxZ: -2.5 },
        { minX: -7.8, maxX: -4.4, minZ: -1.6, maxZ: 0.2 },
      ],
      textures,
    })
  );

  // Villagers cheering on the beach during Festival Renang & Balap Perahu!
  const sari = createShopkeeperSari(textures.shadowBlob);
  const budi = createNpcCharacter('budi', textures.shadowBlob);
  const maya = createNpcCharacter('maya', textures.shadowBlob);
  const raka = createNpcCharacter('raka', textures.shadowBlob);
  const dewi = createNpcCharacter('dewi', textures.shadowBlob);
  const nando = createNpcCharacter('nando', textures.shadowBlob);
  sari.root.position.set(-3.2, 0, -0.2);
  budi.root.position.set(3.2, 0, -0.1);
  maya.root.position.set(-1.3, 0, 1.2);
  raka.root.position.set(2.0, 0, 0.9);
  dewi.root.position.set(-2.2, 0, -2.1);
  nando.root.position.set(0.8, 0, 1.4);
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
    surfWave,
    buoys,
    palms,
    waterMesh,
    foamRing,
    sandMat,
    leafMats,
    fireGlow,
  };
}
