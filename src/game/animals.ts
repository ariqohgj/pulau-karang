import * as THREE from 'three';
import type { AnimalKind } from './types';
import type { TextureBundle } from './textures';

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
  shadowTex: THREE.Texture,
  textures?: TextureBundle
): AnimalRig {
  const root = new THREE.Group();
  root.position.set(x, 0, z);

  const shadowSize = kind === 'cow' ? 1.62 : 0.84;
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(shadowSize, shadowSize),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  const body = new THREE.Group();
  root.add(body);

  let tailGroup: THREE.Group | null = null;
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: 0x201510,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  if (kind === 'chicken') {
    // Soft plump procedural cartoon hen (LatheGeometry teardrop silhouette + layered feathers + scalloped comb)
    const featherMat = new THREE.MeshStandardMaterial({
      color: 0xfff9ee,
      normalMap: textures?.fabricNormal ?? null,
      normalScale: new THREE.Vector2(0.24, 0.24),
      roughness: 0.74,
    });
    const creamFeatherMat = new THREE.MeshStandardMaterial({
      color: 0xfaebd2,
      normalMap: textures?.fabricNormal ?? null,
      normalScale: new THREE.Vector2(0.24, 0.24),
      roughness: 0.76,
    });
    const combMat = new THREE.MeshPhysicalMaterial({
      color: 0xf0446c,
      roughness: 0.36,
      clearcoat: 0.32,
      clearcoatRoughness: 0.3,
    });
    const beakMat = new THREE.MeshPhysicalMaterial({
      color: 0xffb703,
      roughness: 0.34,
      clearcoat: 0.3,
    });

    // Plump sculpted hen torso via LatheGeometry
    const henPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.18, 0.05),
      new THREE.Vector2(0.29, 0.18),
      new THREE.Vector2(0.31, 0.34),
      new THREE.Vector2(0.24, 0.48),
      new THREE.Vector2(0.11, 0.56),
      new THREE.Vector2(0.0, 0.58),
    ];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(henPts, 14), featherMat);
    torso.scale.set(0.95, 0.88, 1.18);
    torso.position.y = 0.11;
    torso.castShadow = true;
    torso.receiveShadow = true;
    body.add(torso);

    // Sculpted rounded head & gentle neck merge
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 14, 12), featherMat);
    head.scale.set(0.96, 1.04, 1.02);
    head.position.set(0, 0.61, 0.21);
    head.castShadow = true;
    body.add(head);

    // 3-lobe scalloped red comb
    [
      [0, 0.79, 0.27, 0.052],
      [0, 0.81, 0.20, 0.058],
      [0, 0.77, 0.13, 0.048],
    ].forEach(([cx, cy, cz, cr]) => {
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(cr, 8, 8), combMat);
      lobe.scale.set(0.62, 1.18, 0.95);
      lobe.position.set(cx, cy, cz);
      body.add(lobe);
    });

    // Cute beak + twin wattles
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.14, 8), beakMat);
    beak.rotation.x = Math.PI / 2 + 0.1;
    beak.position.set(0, 0.58, 0.41);
    body.add(beak);

    [-0.03, 0.03].forEach((wx) => {
      const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.032, 7, 7), combMat);
      wattle.scale.set(0.8, 1.35, 0.85);
      wattle.position.set(wx, 0.51, 0.36);
      body.add(wattle);
    });

    // Glossy cartoon eyes with white catchlights + rosy cheeks
    const cheekMat = new THREE.MeshStandardMaterial({ color: 0xffa6b8, roughness: 0.75 });
    [-0.095, 0.095].forEach((ex) => {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
      e.position.set(ex, 0.64, 0.35);
      const spec = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), catchlightMat);
      spec.position.set(ex + (ex < 0 ? 0.009 : -0.009), 0.652, 0.374);
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), cheekMat);
      cheek.scale.set(1.2, 0.7, 0.5);
      cheek.position.set(ex * 1.25, 0.59, 0.33);
      body.add(e, spec, cheek);
    });

    // Sculpted tucked curved wings
    [-0.26, 0.26].forEach((wx) => {
      const wing = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.16, 6, 10), creamFeatherMat);
      wing.scale.set(0.5, 0.9, 1.15);
      wing.rotation.x = Math.PI / 2 - 0.18;
      wing.rotation.z = wx < 0 ? 0.2 : -0.2;
      wing.position.set(wx, 0.38, -0.02);
      wing.castShadow = true;
      body.add(wing);
    });

    // Upturned layered tail feathers
    [-0.08, 0, 0.08].forEach((tx, idx) => {
      const plume = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.16, 5, 8), idx === 1 ? featherMat : creamFeatherMat);
      plume.position.set(tx, 0.49 + (idx === 1 ? 0.04 : 0), -0.32);
      plume.rotation.x = -0.68;
      plume.rotation.z = -tx * 1.6;
      plume.castShadow = true;
      body.add(plume);
    });

    // Legs & little 3-toed feet
    [-0.1, 0.1].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.17, 7), beakMat);
      leg.position.set(lx, 0.095, 0.02);
      body.add(leg);
      [-0.35, 0, 0.35].forEach((ta) => {
        const toe = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.055, 4, 6), beakMat);
        toe.rotation.x = Math.PI / 2;
        toe.rotation.z = ta;
        toe.position.set(lx + Math.sin(ta) * 0.03, 0.018, 0.06);
        body.add(toe);
      });
    });
  } else {
    // Sculpted cozy tropical cartoon cow (Capsule barrel + rounded head/snout + curved Tube horns/tail + brass cowbell!)
    const creamMat = new THREE.MeshStandardMaterial({
      color: 0xfff6e8,
      normalMap: textures?.fabricNormal ?? null,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: 0.78,
    });
    const spotMat = new THREE.MeshStandardMaterial({
      color: 0x6c4a32,
      normalMap: textures?.fabricNormal ?? null,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: 0.8,
    });
    const snoutMat = new THREE.MeshPhysicalMaterial({
      color: 0xf7a7aa,
      roughness: 0.52,
      clearcoat: 0.18,
      clearcoatRoughness: 0.45,
    });
    const hornMat = new THREE.MeshPhysicalMaterial({
      color: 0xf0e2c6,
      roughness: 0.36,
      clearcoat: 0.35,
    });
    const hoofMat = new THREE.MeshStandardMaterial({ color: 0x47352a, roughness: 0.55 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0xd94b5a, roughness: 0.68 });
    const bellMat = new THREE.MeshStandardMaterial({ color: 0xf6c945, metalness: 0.85, roughness: 0.2 });

    // Plump rounded capsule barrel body (replaces boxy cube cow!)
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.41, 0.58, 10, 16), creamMat);
    torso.rotation.x = Math.PI / 2;
    torso.scale.set(1.04, 1.0, 0.94);
    torso.position.set(0, 0.7, 0);
    torso.castShadow = true;
    torso.receiveShadow = true;
    body.add(torso);

    // Organic sculpted mocha spots hugging the curved barrel
    const spotSaddle = new THREE.Mesh(new THREE.SphereGeometry(0.425, 12, 10), spotMat);
    spotSaddle.scale.set(1.03, 0.86, 0.64);
    spotSaddle.position.set(-0.02, 0.76, -0.14);
    const spotHip = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), spotMat);
    spotHip.scale.set(0.88, 0.92, 0.85);
    spotHip.position.set(0.23, 0.66, 0.3);
    const spotRump = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), spotMat);
    spotRump.position.set(-0.22, 0.62, -0.44);
    body.add(spotSaddle, spotHip, spotRump);

    // Pink udder underneath
    const udder = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), snoutMat);
    udder.scale.set(1.0, 0.72, 1.1);
    udder.position.set(0, 0.34, -0.18);
    body.add(udder);

    // Neck collar & gleaming brass cowbell
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 8, 16), collarMat);
    collar.position.set(0, 0.83, 0.56);
    collar.rotation.x = 0.55;
    const bellPts = [
      new THREE.Vector2(0.03, 0.14),
      new THREE.Vector2(0.055, 0.11),
      new THREE.Vector2(0.085, 0.03),
      new THREE.Vector2(0.095, 0.0),
    ];
    const bell = new THREE.Mesh(new THREE.LatheGeometry(bellPts, 12), bellMat);
    bell.position.set(0, 0.55, 0.74);
    bell.castShadow = true;
    body.add(collar, bell);

    // Sculpted rounded cartoon head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), creamMat);
    head.scale.set(0.96, 0.94, 1.06);
    head.position.set(0, 1.01, 0.74);
    head.castShadow = true;
    body.add(head);

    // Cute forehead spot & tuft
    const headSpot = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), spotMat);
    headSpot.scale.set(0.95, 0.85, 0.82);
    headSpot.position.set(-0.14, 1.13, 0.78);
    body.add(headSpot);

    // Plump soft pink snout with nostrils
    const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.24, 8, 12), snoutMat);
    snout.rotation.z = Math.PI / 2;
    snout.scale.set(0.92, 1.0, 0.82);
    snout.position.set(0, 0.87, 1.01);
    snout.castShadow = true;
    body.add(snout);

    const nostrilMat = new THREE.MeshStandardMaterial({ color: 0x9e565c, roughness: 0.7 });
    [-0.085, 0.085].forEach((nx) => {
      const nos = new THREE.Mesh(new THREE.SphereGeometry(0.026, 7, 6), nostrilMat);
      nos.scale.set(0.85, 1.2, 0.6);
      nos.position.set(nx, 0.89, 1.12);
      body.add(nos);
    });

    // Big glossy expressive cartoon eyes with bright white catchlights
    [-0.175, 0.175].forEach((ex) => {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), eyeMat);
      e.position.set(ex, 1.06, 0.98);
      const spec = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), catchlightMat);
      spec.position.set(ex + (ex < 0 ? 0.016 : -0.016), 1.08, 1.018);
      body.add(e, spec);
    });

    // Curved procedural TubeGeometry horns + floppy leaf ears
    [-1, 1].forEach((side) => {
      const hornCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(side * 0.18, 1.22, 0.72),
        new THREE.Vector3(side * 0.3, 1.32, 0.72),
        new THREE.Vector3(side * 0.27, 1.44, 0.76)
      );
      const horn = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 8, 0.04, 8, false), hornMat);
      horn.castShadow = true;
      const hornTip = new THREE.Mesh(new THREE.SphereGeometry(0.036, 7, 6), hornMat);
      hornTip.position.set(side * 0.27, 1.44, 0.76);

      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.16, 6, 8), spotMat);
      ear.scale.set(0.95, 1.0, 0.5);
      ear.rotation.z = side * 1.28;
      ear.position.set(side * 0.38, 1.12, 0.68);
      body.add(horn, hornTip, ear);
    });

    // Rounded articulated legs with dark hooves
    [
      [-0.25, -0.38],
      [0.25, -0.38],
      [-0.25, 0.38],
      [0.25, 0.38],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.26, 6, 10), creamMat);
      leg.position.set(lx, 0.24, lz);
      leg.castShadow = true;
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.088, 0.09, 10), hoofMat);
      hoof.position.set(lx, 0.045, lz);
      body.add(leg, hoof);
    });

    // Curved TubeGeometry tail with fluffy tuft
    tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.78, -0.64);
    const tailCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.14, -0.16),
      new THREE.Vector3(0, -0.36, -0.12)
    );
    const tailStem = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 8, 0.024, 6, false), creamMat);
    const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), spotMat);
    tailTuft.scale.set(0.85, 1.35, 0.85);
    tailTuft.position.set(0, -0.38, -0.12);
    tailGroup.add(tailStem, tailTuft);
    body.add(tailGroup);
  }

  // Sparkling glossy marker floating above when egg/milk is ready!
  const readyMarker = new THREE.Mesh(
    new THREE.OctahedronGeometry(kind === 'cow' ? 0.15 : 0.12, 0),
    new THREE.MeshPhysicalMaterial({
      color: kind === 'cow' ? 0x99f0ff : 0xffe46b,
      emissive: kind === 'cow' ? 0x35c9e8 : 0xe5a817,
      emissiveIntensity: 0.45,
      roughness: 0.15,
      clearcoat: 0.9,
    })
  );
  readyMarker.position.y = kind === 'cow' ? 1.7 : 1.12;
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
      if (tailGroup) {
        tailGroup.rotation.z = Math.sin(elapsed * 5 + phase) * 0.34;
      }
    }

    readyMarker.visible = produceReady;
    if (produceReady) {
      readyMarker.rotation.y = elapsed * 2.8;
      readyMarker.position.y = (kind === 'cow' ? 1.7 : 1.1) + Math.sin(elapsed * 4.2 + phase) * 0.09;
    }
  };

  return { id, kind, root, body, readyMarker, baseX: x, baseZ: z, phase, update };
}
