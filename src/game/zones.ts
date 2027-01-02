import * as THREE from 'three';
import { createBeveledBoxGeometry, createOrganicRockGeometry, makeCartoonStoneMat } from './meshKit';
import { createInstancedMineCrystals, createInstancedReefPolyps } from './instancing';
import type { TextureBundle } from './textures';
import type { MineNodeState, ReefNodeState } from './types';

export const MINE_POIS = {
  exitLadder: new THREE.Vector3(0, 0, 5.6),
  downLadder: new THREE.Vector3(0, 0, -5.2),
};

export const REEF_POIS = {
  surfaceBuoy: new THREE.Vector3(0, 0, 5.8),
};

export interface MineZoneRefs {
  group: THREE.Group;
  nodeMeshes: Map<string, THREE.Group>;
  torches: THREE.PointLight[];
  crystals: THREE.Mesh[];
}

export interface ReefZoneRefs {
  group: THREE.Group;
  nodeMeshes: Map<string, THREE.Group>;
  kelpBlades: THREE.Mesh[];
  fishSchools: { group: THREE.Group; angle: number; radius: number; y: number; speed: number }[];
  bubbles: THREE.Points;
  coralMats: THREE.MeshStandardMaterial[];
}

export function buildMineNodesForFloor(floor: number): MineNodeState[] {
  const nodes: MineNodeState[] = [];
  const positions: [number, number][] = [
    [-4.6, -2.6], [-2.2, -3.4], [2.4, -3.3], [4.8, -2.2],
    [-5.2, 0.4], [-2.6, 0.2], [2.2, 0.3], [5.1, 0.6],
    [-3.6, 2.8], [3.5, 2.7], [0.0, -0.8], [0.2, 2.2],
  ];
  positions.forEach(([x, z], i) => {
    const roll = Math.random();
    let kind: MineNodeState['kind'] = 'rock';
    if (floor >= 3 && roll > 0.82) kind = 'crystal';
    else if (floor >= 2 && roll > 0.62) kind = 'gold';
    else if (roll > 0.46) kind = 'iron';
    else if (i === 10) kind = 'iron';
    // Guarantee at least 4 pure stone boulders on lower levels for steady grinding
    if (i < 4 && kind !== 'rock' && roll < 0.68) kind = 'rock';

    const maxHp = kind === 'crystal' ? 3 : kind === 'gold' ? 3 : kind === 'iron' ? 2 : 1;
    nodes.push({
      id: `mn-${floor}-${i}`,
      kind,
      x: x + (Math.random() - 0.5) * 0.4,
      z: z + (Math.random() - 0.5) * 0.4,
      hp: maxHp,
      maxHp,
      broken: false,
    });
  });
  return nodes;
}

export function buildMineNodeMesh(node: MineNodeState, textures?: TextureBundle): THREE.Group {
  const g = new THREE.Group();
  g.position.set(node.x, 0, node.z);

  const rockColor = node.kind === 'rock' ? 0x7a8692 : node.kind === 'iron' ? 0x67727e : node.kind === 'gold' ? 0x6d707c : 0x4e6482;
  const rockMat = makeCartoonStoneMat(rockColor, textures);
  const seed = Math.abs(Math.round(node.x * 13 + node.z * 29)) + 7;
  const base = new THREE.Mesh(createOrganicRockGeometry(0.7, 1, seed, 0.82), rockMat);
  base.scale.set(1.08, 1.0, 1.0);
  base.position.y = 0.42;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  if (node.kind === 'iron') {
    const oreMat = new THREE.MeshPhysicalMaterial({
      color: 0xbac7d4,
      metalness: 0.86,
      roughness: 0.22,
      clearcoat: 0.3,
    });
    [
      [-0.25, 0.62, 0.25], [0.22, 0.56, -0.15], [0.05, 0.82, 0.1],
    ].forEach(([ox, oy, oz]) => {
      const nugget = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), oreMat);
      nugget.position.set(ox, oy, oz);
      nugget.rotation.set(ox * 2, oz * 3, 0.3);
      g.add(nugget);
    });
  } else if (node.kind === 'gold') {
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xffd54a,
      metalness: 0.9,
      roughness: 0.16,
      clearcoat: 0.4,
      emissive: 0x5a3b00,
      emissiveIntensity: 0.22,
    });
    [
      [-0.22, 0.66, 0.22], [0.24, 0.62, -0.18], [0, 0.88, 0.06],
    ].forEach(([ox, oy, oz]) => {
      const nugget = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), goldMat);
      nugget.position.set(ox, oy, oz);
      nugget.rotation.set(oz * 2, ox * 2, 0.2);
      g.add(nugget);
    });
  } else if (node.kind === 'crystal') {
    const crysMat = new THREE.MeshPhysicalMaterial({
      color: 0x62f5e6,
      emissive: 0x1ca3a8,
      emissiveIntensity: 0.72,
      roughness: 0.1,
      metalness: 0.12,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
    });
    [
      [0, 0.85, 0, 0.22, 0.95, 0.1],
      [-0.28, 0.62, 0.18, 0.15, 0.62, -0.35],
      [0.25, 0.58, -0.12, 0.16, 0.58, 0.35],
    ].forEach(([cx, cy, cz, r, h, rz]) => {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), crysMat);
      shard.position.set(cx, cy, cz);
      shard.rotation.z = rz;
      g.add(shard);
    });
  }

  const tag = { kind: 'mine_node', nodeId: node.id };
  g.userData = tag;
  g.traverse((o) => {
    o.userData = tag;
  });
  return g;
}

export function buildMineZone(textures?: TextureBundle): MineZoneRefs {
  const group = new THREE.Group();
  group.visible = false;

  const floorMat = makeCartoonStoneMat(0x525965, textures);
  const wallMat = makeCartoonStoneMat(0x3f4756, textures);
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x996537,
    map: textures?.wood ?? null,
    normalMap: textures?.woodNormal ?? null,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.84,
  });

  // Cave stone floor
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.6, 0.6, 26), floorMat);
  floor.position.y = -0.3;
  floor.receiveShadow = true;
  group.add(floor);

  // Ring of sculpted organic rocky cave pillars (keep southern camera arc low/open like a diorama cutaway!)
  const crystals: THREE.Mesh[] = [];
  const crysGlow = new THREE.MeshPhysicalMaterial({
    color: 0x69fff2,
    emissive: 0x20c4c7,
    emissiveIntensity: 0.9,
    roughness: 0.12,
    clearcoat: 0.9,
  });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const sinA = Math.sin(a);
    const dist = 8.4 + (i % 2) * 0.6;
    const isSouthFront = sinA > 0.48;
    const rock = new THREE.Mesh(
      createOrganicRockGeometry(isSouthFront ? 0.95 : 1.85 + (i % 3) * 0.42, 1, 300 + i * 17, isSouthFront ? 0.5 : 1.35),
      wallMat
    );
    rock.position.set(Math.cos(a) * dist, isSouthFront ? 0.18 : 1.45, Math.sin(a) * dist);
    rock.scale.set(1.2, 1.0, 1.1);
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);

    if (i % 2 === 0 && !isSouthFront) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.25, 6), crysGlow);
      c.position.set(Math.cos(a) * (dist - 1.3), 0.85, Math.sin(a) * (dist - 1.3));
      c.rotation.z = (Math.random() - 0.5) * 0.45;
      group.add(c);
      crystals.push(c);
    }
  }

  // Exit Ladder (South)
  const exitGroup = new THREE.Group();
  exitGroup.position.copy(MINE_POIS.exitLadder);
  [-0.45, 0.45].forEach((lx) => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 8), woodMat);
    rail.position.set(lx, 1.5, 0);
    exitGroup.add(rail);
  });
  for (let y = 0.4; y <= 2.6; y += 0.55) {
    const rung = new THREE.Mesh(createBeveledBoxGeometry(0.95, 0.1, 0.12, 0.02), woodMat);
    rung.position.set(0, y, 0);
    exitGroup.add(rung);
  }
  const exitSign = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffe478 })
  );
  exitSign.position.set(0, 3.3, 0);
  exitGroup.add(exitSign);
  const exitHit = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.4, 2.0), new THREE.MeshBasicMaterial({ visible: false }));
  exitHit.position.y = 1.6;
  exitHit.userData = { kind: 'mine_exit' };
  exitGroup.add(exitHit);
  exitGroup.userData = { kind: 'mine_exit' };
  group.add(exitGroup);

  // Downward Stair Hatch (North)
  const downGroup = new THREE.Group();
  downGroup.position.copy(MINE_POIS.downLadder);
  const pit = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.25, 1.8),
    new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 1 })
  );
  pit.position.y = 0.04;
  const frame = new THREE.Mesh(createBeveledBoxGeometry(2.15, 0.2, 2.15, 0.03), woodMat);
  frame.position.y = -0.02;
  const downArrow = new THREE.Mesh(
    new THREE.ConeGeometry(0.26, 0.52, 4),
    new THREE.MeshBasicMaterial({ color: 0x70f3ff })
  );
  downArrow.rotation.x = Math.PI;
  downArrow.position.y = 1.05;
  downGroup.add(frame, pit, downArrow);
  const downHit = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 2.4), new THREE.MeshBasicMaterial({ visible: false }));
  downHit.position.y = 1.0;
  downHit.userData = { kind: 'mine_down' };
  downGroup.add(downHit);
  group.add(downGroup);

  // Warm flickering cave torches
  const torches: THREE.PointLight[] = [];
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });
  [
    [-5.8, 2.6, -3.5], [5.8, 2.6, -3.5], [0, 2.8, 4.4],
  ].forEach(([tx, ty, tz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.1, 8), woodMat);
    post.position.set(tx, ty - 1.2, tz);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.18, 9, 8), flameMat);
    flame.position.set(tx, ty, tz);
    const light = new THREE.PointLight(0xffad52, 2.1, 14);
    light.position.set(tx, ty + 0.2, tz);
    group.add(post, flame, light);
    torches.push(light);
  });

  // Instanced glowing crystal shards lining the cavern walls (1 draw call, triggers HDR Bloom!)
  group.add(createInstancedMineCrystals(44, 909));

  return { group, nodeMeshes: new Map(), torches, crystals };
}

export function buildReefNodes(): ReefNodeState[] {
  return [
    { id: 'rf-t1', kind: 'trash', x: -4.2, z: -1.4, cleared: false },
    { id: 'rf-t2', kind: 'trash', x: -1.6, z: -3.6, cleared: false },
    { id: 'rf-t3', kind: 'trash', x: 2.1, z: -2.8, cleared: false },
    { id: 'rf-t4', kind: 'trash', x: 4.5, z: -0.9, cleared: false },
    { id: 'rf-t5', kind: 'trash', x: -3.8, z: 2.4, cleared: false },
    { id: 'rf-t6', kind: 'trash', x: 3.4, z: 2.9, cleared: false },
    { id: 'rf-t7', kind: 'trash', x: 0.4, z: -0.5, cleared: false },
    { id: 'rf-t8', kind: 'trash', x: -0.8, z: 2.6, cleared: false },
    { id: 'rf-p1', kind: 'pearl', x: -5.4, z: -2.6, cleared: false },
    { id: 'rf-p2', kind: 'pearl', x: 4.8, z: -3.2, cleared: false },
    { id: 'rf-s1', kind: 'starfish', x: -2.2, z: 3.8, cleared: false },
    { id: 'rf-s2', kind: 'starfish', x: 2.6, z: 1.0, cleared: false },
    { id: 'rf-k1', kind: 'kelp', x: -4.8, z: 0.9, cleared: false },
    { id: 'rf-k2', kind: 'kelp', x: 5.2, z: 1.7, cleared: false },
  ];
}

export function buildReefNodeMesh(node: ReefNodeState): THREE.Group {
  const g = new THREE.Group();
  g.position.set(node.x, 0, node.z);

  if (node.kind === 'trash') {
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x5c646b, roughness: 0.9 });
    const canMat = new THREE.MeshPhysicalMaterial({ color: 0xc97b63, metalness: 0.5, roughness: 0.35 });
    const blob = new THREE.Mesh(createOrganicRockGeometry(0.46, 1, 77, 0.56), darkMat);
    blob.scale.set(1.2, 1.0, 1.0);
    blob.position.y = 0.22;
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 9), canMat);
    can.rotation.z = 1.2;
    can.position.set(0.28, 0.18, 0.22);
    g.add(blob, can);
  } else if (node.kind === 'pearl') {
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.22, 0.18, 12),
      new THREE.MeshPhysicalMaterial({ color: 0xffa8c5, roughness: 0.24, clearcoat: 0.72 })
    );
    shell.position.y = 0.12;
    const pearl = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 14, 12),
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        emissive: 0x70e4ff,
        emissiveIntensity: 0.95,
        roughness: 0.08,
        metalness: 0.16,
        clearcoat: 1.0,
      })
    );
    pearl.position.y = 0.28;
    g.add(shell, pearl);
  } else if (node.kind === 'starfish') {
    const mat = new THREE.MeshPhysicalMaterial({ color: 0xff6e7f, roughness: 0.42, clearcoat: 0.25 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const arm = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.44, 6), mat);
      arm.rotation.z = -Math.PI / 2;
      arm.rotation.y = a;
      arm.position.set(Math.cos(a) * 0.2, 0.12, -Math.sin(a) * 0.2);
      g.add(arm);
    }
  } else {
    const kelpMat = new THREE.MeshStandardMaterial({ color: 0x2ec47b, roughness: 0.65, side: THREE.DoubleSide });
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9 + i * 0.18, 0.04), kelpMat);
      blade.position.set((i - 1) * 0.18, 0.45, (i % 2) * 0.12);
      blade.rotation.z = (i - 1) * 0.2;
      g.add(blade);
    }
  }

  const tag = { kind: 'reef_node', nodeId: node.id };
  g.userData = tag;
  g.traverse((o) => {
    o.userData = tag;
  });
  return g;
}

export function buildReefZone(textures?: TextureBundle): ReefZoneRefs {
  const group = new THREE.Group();
  group.visible = false;

  // Sandy ocean seabed with subtle sand ripple normal map
  const bed = new THREE.Mesh(
    new THREE.CylinderGeometry(10.5, 11.2, 0.6, 32),
    new THREE.MeshStandardMaterial({
      color: 0x87dcd0,
      map: textures?.sand ?? null,
      normalMap: textures?.sandNormal ?? null,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.9,
    })
  );
  bed.position.y = -0.3;
  bed.receiveShadow = true;
  group.add(bed);

  // Subtle sunbeam cones shining down through crystal water
  const beamMat = new THREE.MeshBasicMaterial({ color: 0x9ef9ff, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
  [
    [-3.5, 4.5, -2], [2.8, 4.5, -1.5], [0, 5.0, 2.2],
  ].forEach(([bx, by, bz]) => {
    const beam = new THREE.Mesh(new THREE.ConeGeometry(2.6, 10, 12, 1, true), beamMat);
    beam.position.set(bx, by, bz);
    group.add(beam);
  });

  // Colorful sculpted organic Coral Reef rim (gets more vibrant as trash is cleared!)
  const coralColors = [0xff708d, 0xff9f43, 0x48dbfb, 0xffd166, 0xc77dff];
  const coralMats: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const dist = 7.4 + (i % 2) * 0.8;
    const mat = new THREE.MeshPhysicalMaterial({
      color: coralColors[i % coralColors.length],
      emissive: coralColors[i % coralColors.length],
      emissiveIntensity: 0.14,
      normalMap: textures?.stoneNormal ?? null,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.56,
      clearcoat: 0.25,
    });
    coralMats.push(mat);
    const coral =
      i % 2 === 0
        ? new THREE.Mesh(createOrganicRockGeometry(0.95 + (i % 3) * 0.22, 1, 400 + i * 11, 0.88), mat)
        : new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.52, 1.8, 9), mat);
    coral.position.set(Math.cos(a) * dist, i % 2 === 0 ? 0.55 : 0.9, Math.sin(a) * dist);
    group.add(coral);
  }

  // Instanced bioluminescent coral polyps lining the reef rim (1 draw call!)
  group.add(createInstancedReefPolyps(60, 707));

  // Swaying kelp forest
  const kelpBlades: THREE.Mesh[] = [];
  const kelpMat = new THREE.MeshStandardMaterial({
    color: 0x26b06f,
    normalMap: textures?.foliageNormal ?? null,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.68,
  });
  [
    [-6.2, -3.5], [6.4, -3.1], [-6.6, 2.2], [6.5, 2.6], [-2.5, -6.2], [2.4, -6.0],
  ].forEach(([kx, kz]) => {
    for (let j = 0; j < 2; j++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.6 + j * 0.6, 0.06), kelpMat);
      blade.position.set(kx + j * 0.35, 1.2, kz);
      group.add(blade);
      kelpBlades.push(blade);
    }
  });

  // Rising bubbles particle cloud
  const bCount = 60;
  const bPos = new Float32Array(bCount * 3);
  for (let i = 0; i < bCount; i++) {
    bPos[i * 3] = (Math.random() - 0.5) * 14;
    bPos[i * 3 + 1] = Math.random() * 8;
    bPos[i * 3 + 2] = (Math.random() - 0.5) * 14;
  }
  const bGeo = new THREE.BufferGeometry();
  bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  const bubbles = new THREE.Points(
    bGeo,
    new THREE.PointsMaterial({ color: 0xe6fcff, size: 0.22, transparent: true, opacity: 0.72, depthWrite: false })
  );
  group.add(bubbles);

  // Swimming tiny tropical fish schools
  const fishSchools: ReefZoneRefs['fishSchools'] = [];
  const fColors = [0xffcf40, 0xff6b81, 0x70f3ff];
  for (let i = 0; i < 6; i++) {
    const fg = new THREE.Group();
    const fMat = new THREE.MeshBasicMaterial({ color: fColors[i % fColors.length] });
    const fBody = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), fMat);
    fBody.scale.set(0.6, 0.85, 1.5);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.26, 4), fMat);
    tail.rotation.x = Math.PI / 2;
    tail.position.z = -0.32;
    fg.add(fBody, tail);
    group.add(fg);
    fishSchools.push({
      group: fg,
      angle: (i / 6) * Math.PI * 2,
      radius: 3.4 + (i % 3) * 1.4,
      y: 1.5 + (i % 3) * 0.7,
      speed: 0.48 + (i % 2) * 0.25,
    });
  }

  // Surface Buoy Rope (return to island!)
  const buoyGroup = new THREE.Group();
  buoyGroup.position.copy(REEF_POIS.surfaceBuoy);
  const rope = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 4.8, 6),
    new THREE.MeshStandardMaterial({ color: 0xf4e4c1, roughness: 0.9 })
  );
  rope.position.y = 2.4;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.14, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xff6b5d, roughness: 0.45 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 3.2;
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffe566 }));
  beacon.position.y = 3.6;
  buoyGroup.add(rope, ring, beacon);
  const exitHit = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 4.2, 8), new THREE.MeshBasicMaterial({ visible: false }));
  exitHit.position.y = 1.9;
  exitHit.userData = { kind: 'reef_exit' };
  buoyGroup.add(exitHit);
  group.add(buoyGroup);

  return { group, nodeMeshes: new Map(), kelpBlades, fishSchools, bubbles, coralMats };
}
