import * as THREE from 'three';
import type { AnimalKind } from './types';

export interface AnimalRig {
  id: string;
  kind: AnimalKind;
  root: THREE.Group;
  body: THREE.Group;
  readyMarker: THREE.Mesh;
  baseX: number;
  baseZ: number;
  phase: number;
  update: (elapsed: number, produceReady: boolean) => void;
}

export function createAnimalRig(
  id: string,
  kind: AnimalKind,
  x: number,
  z: number,
  shadowTex: THREE.Texture
): AnimalRig {
  const root = new THREE.Group();
  root.position.set(x, 0, z);

  const shadowSize = kind === 'cow' ? 1.55 : 0.8;
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(shadowSize, shadowSize),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  const body = new THREE.Group();
  root.add(body);

  let tail: THREE.Mesh | null = null;

  if (kind === 'chicken') {
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfff8ec, roughness: 0.8 });
    const combMat = new THREE.MeshStandardMaterial({ color: 0xef476f, roughness: 0.5 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xffb703, roughness: 0.55 });

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 10), whiteMat);
    torso.scale.set(0.95, 0.9, 1.15);
    torso.position.y = 0.34;
    torso.castShadow = true;
    body.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 10), whiteMat);
    head.position.set(0, 0.58, 0.2);
    head.castShadow = true;
    body.add(head);

    const comb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.13, 0.18), combMat);
    comb.position.set(0, 0.77, 0.21);
    body.add(comb);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 6), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.56, 0.42);
    body.add(beak);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x2a1f18 });
    [-0.08, 0.08].forEach((ex) => {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), eyeMat);
      e.position.set(ex, 0.62, 0.35);
      body.add(e);
    });

    [-0.1, 0.1].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 6), beakMat);
      leg.position.set(lx, 0.1, 0.02);
      body.add(leg);
    });

    [-0.25, 0.25].forEach((wx) => {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), whiteMat);
      wing.scale.set(0.42, 0.7, 1.1);
      wing.position.set(wx, 0.36, -0.02);
      body.add(wing);
    });
  } else {
    // Adorable tropical spotted cow
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.78 });
    const spotMat = new THREE.MeshStandardMaterial({ color: 0x6f4e37, roughness: 0.8 });
    const snoutMat = new THREE.MeshStandardMaterial({ color: 0xf4a5a5, roughness: 0.65 });
    const hornMat = new THREE.MeshStandardMaterial({ color: 0xede0c8, roughness: 0.6 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.68, 1.24), creamMat);
    torso.position.y = 0.66;
    torso.castShadow = true;
    body.add(torso);

    // Mocha spots
    const spot1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.34, 0.42), spotMat);
    spot1.position.set(0, 0.78, -0.15);
    const spot2 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.36), spotMat);
    spot2.position.set(0.24, 0.54, 0.34);
    body.add(spot1, spot2);

    // Head
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.52), creamMat);
    head.position.set(0, 0.94, 0.76);
    head.castShadow = true;
    body.add(head);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.16), snoutMat);
    snout.position.set(0, 0.82, 1.04);
    body.add(snout);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x241913 });
    [-0.17, 0.17].forEach((ex) => {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), eyeMat);
      e.position.set(ex, 1.0, 1.02);
      body.add(e);
    });

    [-0.22, 0.22].forEach((hx) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.2, 6), hornMat);
      horn.position.set(hx, 1.24, 0.68);
      horn.rotation.z = hx < 0 ? 0.35 : -0.35;
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.1), spotMat);
      ear.position.set(hx * 1.65, 1.06, 0.72);
      body.add(horn, ear);
    });

    // Legs
    [
      [-0.28, -0.4],
      [0.28, -0.4],
      [-0.28, 0.4],
      [0.28, 0.4],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.44, 8), creamMat);
      leg.position.set(lx, 0.22, lz);
      leg.castShadow = true;
      body.add(leg);
    });

    tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.42, 6), spotMat);
    tail.position.set(0, 0.68, -0.72);
    tail.rotation.x = 0.45;
    body.add(tail);
  }

  // Sparkle marker floating above when egg/milk is ready!
  const readyMarker = new THREE.Mesh(
    new THREE.OctahedronGeometry(kind === 'cow' ? 0.15 : 0.12, 0),
    new THREE.MeshBasicMaterial({ color: kind === 'cow' ? 0x99f0ff : 0xffe46b })
  );
  readyMarker.position.y = kind === 'cow' ? 1.62 : 1.1;
  readyMarker.visible = false;
  root.add(readyMarker);

  // Attach interactive userData recursively
  const tag = { kind: 'animal', animalId: id };
  root.userData = tag;
  root.traverse((obj) => {
    obj.userData = tag;
  });

  const phase = Math.random() * Math.PI * 2;

  const update = (elapsed: number, produceReady: boolean) => {
    const wanderX = Math.sin(elapsed * 0.45 + phase) * (kind === 'cow' ? 0.75 : 0.65);
    const wanderZ = Math.cos(elapsed * 0.36 + phase * 1.4) * (kind === 'cow' ? 0.55 : 0.5);
    const nextX = x + wanderX;
    const nextZ = z + wanderZ;
    const dx = nextX - root.position.x;
    const dz = nextZ - root.position.z;
    if (Math.hypot(dx, dz) > 0.002) {
      root.rotation.y = Math.atan2(dx, dz);
    }
    root.position.x = nextX;
    root.position.z = nextZ;

    if (kind === 'chicken') {
      body.position.y = Math.abs(Math.sin(elapsed * 6.5 + phase)) * 0.045;
      body.rotation.x = Math.sin(elapsed * 2.2 + phase) > 0.75 ? 0.25 : 0;
    } else {
      body.position.y = Math.sin(elapsed * 2.4 + phase) * 0.02;
      if (tail) {
        tail.rotation.z = Math.sin(elapsed * 5 + phase) * 0.35;
      }
    }

    readyMarker.visible = produceReady;
    if (produceReady) {
      readyMarker.rotation.y = elapsed * 2.8;
      readyMarker.position.y = (kind === 'cow' ? 1.62 : 1.08) + Math.sin(elapsed * 4.2 + phase) * 0.09;
    }
  };

  return { id, kind, root, body, readyMarker, baseX: x, baseZ: z, phase, update };
}
