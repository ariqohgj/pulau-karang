import * as THREE from 'three';
import type { ToolId } from './types';

export interface CharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  toolGroup: THREE.Group;
  setTool: (tool: ToolId) => void;
  update: (dt: number, isMoving: boolean, elapsed: number) => void;
  triggerSwing: () => void;
}

function buildToolMesh(tool: ToolId): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xa46c3c, roughness: 0.8 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xccd6dd, metalness: 0.45, roughness: 0.35 });

  if (tool === 'hoe') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.95, 8), woodMat);
    shaft.rotation.x = Math.PI * 0.42;
    shaft.position.set(0, -0.05, 0.35);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.2), metalMat);
    blade.position.set(0, -0.18, 0.78);
    blade.rotation.x = -0.3;
    g.add(shaft, blade);
  } else if (tool === 'water') {
    const canMat = new THREE.MeshStandardMaterial({ color: 0x3dbad4, roughness: 0.4 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.28, 12), canMat);
    body.position.set(0, -0.12, 0.22);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.28, 8), canMat);
    spout.rotation.x = Math.PI * 0.35;
    spout.position.set(0, -0.04, 0.42);
    const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.04, 0.06, 10), metalMat);
    rose.rotation.x = Math.PI * 0.35;
    rose.position.set(0, 0.03, 0.54);
    g.add(body, spout, rose);
  } else if (tool === 'seed') {
    const pouchMat = new THREE.MeshStandardMaterial({ color: 0xf4e4c1, roughness: 0.85 });
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.14), pouchMat);
    pouch.position.set(0, -0.08, 0.2);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.23, 0.08, 0.15),
      new THREE.MeshStandardMaterial({ color: 0x55b85d, roughness: 0.6 })
    );
    stripe.position.set(0, -0.04, 0.2);
    g.add(pouch, stripe);
  } else if (tool === 'hammer') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.85, 8), woodMat);
    shaft.rotation.x = Math.PI * 0.42;
    shaft.position.set(0, -0.04, 0.3);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 8), metalMat);
    head.rotation.z = Math.PI / 2;
    head.position.set(0, -0.14, 0.68);
    g.add(shaft, head);
  } else if (tool === 'axe') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.88, 8), woodMat);
    shaft.rotation.x = Math.PI * 0.42;
    shaft.position.set(0, -0.04, 0.32);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.22), metalMat);
    head.position.set(0, -0.12, 0.7);
    g.add(shaft, head);
  } else if (tool === 'rod') {
    const rodMat = new THREE.MeshStandardMaterial({ color: 0xc2894a, roughness: 0.65 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.038, 1.8, 8), rodMat);
    shaft.rotation.x = Math.PI * 0.34;
    shaft.position.set(0, 0.28, 0.75);
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.9, 4), lineMat);
    line.position.set(0, 0.25, 1.5);
    const bobber = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xff5a5f, roughness: 0.35 })
    );
    bobber.position.set(0, -0.18, 1.5);
    g.add(shaft, line, bobber);
  }
  return g;
}

export function createFarmerCharacter(shadowTex: THREE.Texture): CharacterRig {
  const root = new THREE.Group();

  // Contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.1),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  const body = new THREE.Group();
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4c29a, roughness: 0.65 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xfff8ec, roughness: 0.75 });
  const overallsMat = new THREE.MeshStandardMaterial({ color: 0x3f7cb6, roughness: 0.7 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0xf2cd7c, roughness: 0.85 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xff6b5d, roughness: 0.6 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x72482c, roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x4b2f21, roughness: 0.8 });

  // Torso (white shirt + denim overalls)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.33, 0.56, 12), shirtMat);
  torso.position.y = 0.66;
  torso.castShadow = true;
  body.add(torso);

  const bib = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.34, 0.34, 12), overallsMat);
  bib.position.y = 0.54;
  bib.castShadow = true;
  body.add(bib);

  // Legs
  const makeLeg = (x: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(x, 0.36, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.28, 10), overallsMat);
    leg.position.y = -0.1;
    leg.castShadow = true;
    const boot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), bootMat);
    boot.scale.set(1, 0.72, 1.35);
    boot.position.set(0, -0.25, 0.05);
    boot.castShadow = true;
    legGroup.add(leg, boot);
    return legGroup;
  };
  const leftLeg = makeLeg(-0.14);
  const rightLeg = makeLeg(0.14);
  body.add(leftLeg, rightLeg);

  // Arms
  const makeArm = (x: number) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(x, 0.84, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.34, 8), shirtMat);
    sleeve.position.y = -0.14;
    sleeve.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), skinMat);
    hand.position.y = -0.32;
    armGroup.add(sleeve, hand);
    return armGroup;
  };
  const leftArm = makeArm(-0.35);
  const rightArm = makeArm(0.35);
  body.add(leftArm, rightArm);

  const toolGroup = new THREE.Group();
  toolGroup.position.set(0, -0.3, 0.04);
  rightArm.add(toolGroup);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 1.18, 0);
  body.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), skinMat);
  skull.castShadow = true;
  head.add(skull);

  // Hair cap at back
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.37, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
  hair.position.set(0, 0.02, -0.05);
  hair.rotation.x = -0.3;
  head.add(hair);

  // Eyes & rosy cheeks
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x2b201b });
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xf28d8d, transparent: true, opacity: 0.65 });
  [-0.12, 0.12].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), eyeMat);
    eye.scale.set(0.9, 1.15, 0.6);
    eye.position.set(ex, 0.02, 0.32);
    head.add(eye);
    const sparkle = new THREE.Mesh(
      new THREE.SphereGeometry(0.014, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    sparkle.position.set(ex + 0.014, 0.04, 0.345);
    head.add(sparkle);
  });
  [-0.21, 0.21].forEach((cx) => {
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.05, 10), cheekMat);
    cheek.position.set(cx, -0.06, 0.3);
    cheek.rotation.y = cx < 0 ? -0.5 : 0.5;
    head.add(cheek);
  });

  // Straw sunhat with coral ribbon (Coral Island cozy vibe!)
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.07, 18), hatMat);
  brim.position.y = 0.23;
  brim.rotation.x = -0.08;
  brim.castShadow = true;
  head.add(brim);

  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.24, 16), hatMat);
  crown.position.set(0, 0.36, -0.02);
  crown.rotation.x = -0.08;
  crown.castShadow = true;
  head.add(crown);

  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.362, 0.365, 0.065, 16), ribbonMat);
  ribbon.position.set(0, 0.29, -0.02);
  ribbon.rotation.x = -0.08;
  head.add(ribbon);

  let currentTool: ToolId = 'hoe';
  let swingTimer = 0;

  const setTool = (tool: ToolId) => {
    currentTool = tool;
    while (toolGroup.children.length > 0) {
      toolGroup.remove(toolGroup.children[0]);
    }
    toolGroup.add(buildToolMesh(currentTool));
  };
  setTool('hoe');

  const triggerSwing = () => {
    swingTimer = 0.28;
  };

  const update = (dt: number, isMoving: boolean, elapsed: number) => {
    if (isMoving) {
      const freq = 11.5;
      const swing = Math.sin(elapsed * freq);
      leftLeg.rotation.x = swing * 0.55;
      rightLeg.rotation.x = -swing * 0.55;
      leftArm.rotation.x = -swing * 0.4;
      if (swingTimer <= 0) {
        rightArm.rotation.x = swing * 0.35 - 0.15;
      }
      body.position.y = Math.abs(Math.sin(elapsed * freq)) * 0.08;
    } else {
      leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0, Math.min(1, dt * 12));
      rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0, Math.min(1, dt * 12));
      leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, Math.sin(elapsed * 2.2) * 0.05, Math.min(1, dt * 10));
      if (swingTimer <= 0) {
        rightArm.rotation.x = THREE.MathUtils.lerp(
          rightArm.rotation.x,
          currentTool === 'rod' ? -0.35 : -0.1 + Math.sin(elapsed * 2.2) * 0.04,
          Math.min(1, dt * 10)
        );
      }
      body.position.y = THREE.MathUtils.lerp(body.position.y, Math.sin(elapsed * 2.5) * 0.015, Math.min(1, dt * 8));
    }

    if (swingTimer > 0) {
      swingTimer = Math.max(0, swingTimer - dt);
      const t = 1 - swingTimer / 0.28;
      // Snappy wind-up then strike arc
      const angle = t < 0.3 ? -1.4 * (t / 0.3) : -1.4 + 2.4 * ((t - 0.3) / 0.7);
      rightArm.rotation.x = angle;
      body.rotation.x = Math.sin(t * Math.PI) * 0.18;
    } else {
      body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, 0, Math.min(1, dt * 12));
    }
  };

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    toolGroup,
    setTool,
    update,
    triggerSwing,
  };
}

import type { NpcActivity } from './npcBehavior';

export interface NpcRig {
  root: THREE.Group;
  update: (
    dt: number,
    elapsed: number,
    activity: NpcActivity,
    targetX: number,
    targetZ: number,
    faceY: number,
    playerPos: THREE.Vector3
  ) => void;
}

function lerpAngleNpc(a: number, b: number, t: number): number {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * Math.min(1, t);
}

function attachNpcBehavior(
  root: THREE.Group,
  body: THREE.Group,
  head: THREE.Group,
  mainArm: THREE.Group,
  offArm: THREE.Group,
  speed: number,
  seed: number,
  variant: 'sari' | 'budi' | 'maya' | 'raka' | 'dewi' | 'nando'
): NpcRig {
  const update: NpcRig['update'] = (dt, elapsed, activity, targetX, targetZ, faceY, playerPos) => {
    const dx = targetX - root.position.x;
    const dz = targetZ - root.position.z;
    const dist = Math.hypot(dx, dz);

    const distPlayer = Math.hypot(playerPos.x - root.position.x, playerPos.z - root.position.z);
    const noticePlayer = distPlayer < 3.4;

    let moving = false;
    if (!noticePlayer && dist > 0.22) {
      const step = Math.min(dist, speed * dt);
      root.position.x += (dx / dist) * step;
      root.position.z += (dz / dist) * step;
      const moveAngle = Math.atan2(dx, dz);
      root.rotation.y = lerpAngleNpc(root.rotation.y, moveAngle, dt * 6);
      moving = true;
    } else if (noticePlayer) {
      const lookPlayer = Math.atan2(playerPos.x - root.position.x, playerPos.z - root.position.z);
      root.rotation.y = lerpAngleNpc(root.rotation.y, lookPlayer, dt * 7);
    } else {
      root.rotation.y = lerpAngleNpc(root.rotation.y, faceY, dt * 4);
    }

    if (moving) {
      const stride = Math.sin(elapsed * 9.5 + seed);
      body.position.y = Math.abs(stride) * 0.065;
      body.rotation.x = 0.04;
      mainArm.rotation.x = stride * 0.45;
      mainArm.rotation.z = variant === 'sari' ? -0.2 : 0.2;
      offArm.rotation.x = -stride * 0.45;
      head.rotation.y = Math.sin(elapsed * 2 + seed) * 0.08;
      return;
    }

    // Idle persona animation based on current activity & proximity to player!
    body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, 0, Math.min(1, dt * 8));
    body.position.y = THREE.MathUtils.lerp(body.position.y, Math.sin(elapsed * 2.3 + seed) * 0.018, Math.min(1, dt * 8));
    offArm.rotation.x = THREE.MathUtils.lerp(offArm.rotation.x, 0, Math.min(1, dt * 8));

    if (noticePlayer || activity === 'shop' || activity === 'festival') {
      // Friendly wave!
      mainArm.rotation.x = THREE.MathUtils.lerp(mainArm.rotation.x, 0, Math.min(1, dt * 8));
      const targetZRot = variant === 'sari' ? -2.2 + Math.sin(elapsed * 5.2 + seed) * 0.3 : 2.2 + Math.sin(elapsed * 5.2 + seed) * 0.3;
      mainArm.rotation.z = THREE.MathUtils.lerp(mainArm.rotation.z, targetZRot, Math.min(1, dt * 9));
      head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, 0, Math.min(1, dt * 8));
    } else if (activity === 'forge') {
      // Blacksmith rhythmic hammering!
      const hammer = Math.pow(Math.abs(Math.sin(elapsed * 3.8 + seed)), 1.5);
      mainArm.rotation.z = THREE.MathUtils.lerp(mainArm.rotation.z, 0.25, Math.min(1, dt * 8));
      mainArm.rotation.x = -0.35 - hammer * 1.15;
      body.rotation.x = hammer * 0.14;
    } else if (activity === 'flowers') {
      // Gentle tending sway
      mainArm.rotation.z = THREE.MathUtils.lerp(mainArm.rotation.z, -0.45, Math.min(1, dt * 8));
      mainArm.rotation.x = -0.5 + Math.sin(elapsed * 2.6 + seed) * 0.22;
      body.rotation.x = 0.08 + Math.sin(elapsed * 2.2 + seed) * 0.04;
    } else if (activity === 'research') {
      // Curious looking around & taking notes
      mainArm.rotation.z = THREE.MathUtils.lerp(mainArm.rotation.z, 0.35, Math.min(1, dt * 8));
      mainArm.rotation.x = -0.55 + Math.sin(elapsed * 3.1 + seed) * 0.12;
      head.rotation.y = Math.sin(elapsed * 1.3 + seed) * 0.32;
    } else if (activity === 'barista') {
      // Cheerful counter prep bounce
      body.position.y = Math.abs(Math.sin(elapsed * 3.2 + seed)) * 0.025;
      mainArm.rotation.z = THREE.MathUtils.lerp(mainArm.rotation.z, 0.4, Math.min(1, dt * 8));
      mainArm.rotation.x = -0.6 + Math.sin(elapsed * 4.5 + seed) * 0.18;
      head.rotation.y = Math.sin(elapsed * 1.8 + seed) * 0.18;
    } else {
      // Relaxed scenic breathing (fountain / cafe break / sunset / pier)
      mainArm.rotation.z = THREE.MathUtils.lerp(mainArm.rotation.z, variant === 'sari' ? -0.22 : 0.22, Math.min(1, dt * 6));
      mainArm.rotation.x = THREE.MathUtils.lerp(mainArm.rotation.x, Math.sin(elapsed * 1.8 + seed) * 0.08, Math.min(1, dt * 6));
      head.rotation.y = Math.sin(elapsed * 0.9 + seed) * 0.22;
    }
  };

  return { root, update };
}

export function createShopkeeperSari(shadowTex: THREE.Texture): NpcRig {
  const root = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.05, 1.05),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  const body = new THREE.Group();
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xeab086, roughness: 0.65 });
  const dressMat = new THREE.MeshStandardMaterial({ color: 0xff7b6b, roughness: 0.7 });
  const apronMat = new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x2d1d16, roughness: 0.75 });
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.5 });

  const dress = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 0.72, 12), dressMat);
  dress.position.y = 0.44;
  dress.castShadow = true;
  body.add(dress);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.08), apronMat);
  apron.position.set(0, 0.4, 0.25);
  body.add(apron);

  const head = new THREE.Group();
  head.position.y = 1.1;
  body.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.33, 14, 12), skinMat);
  skull.castShadow = true;
  head.add(skull);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
  hair.position.set(0, 0.05, -0.04);
  hair.rotation.x = -0.25;
  head.add(hair);

  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), hairMat);
  bun.position.set(0, 0.28, -0.24);
  head.add(bun);

  const flower = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), flowerMat);
  flower.position.set(0.27, 0.14, 0.12);
  head.add(flower);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x2b201b });
  [-0.11, 0.11].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat);
    eye.position.set(ex, 0.01, 0.3);
    head.add(eye);
  });

  const waveArm = new THREE.Group();
  waveArm.position.set(-0.34, 0.78, 0);
  const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.065, 0.34, 8), skinMat);
  armMesh.position.y = -0.14;
  waveArm.add(armMesh);
  body.add(waveArm);

  const offArm = new THREE.Group();
  offArm.position.set(0.34, 0.78, 0);
  const otherMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.065, 0.32, 8), skinMat);
  otherMesh.position.y = -0.14;
  offArm.add(otherMesh);
  body.add(offArm);

  return attachNpcBehavior(root, body, head, waveArm, offArm, 2.35, 0.4, 'sari');
}

export function createNpcCharacter(
  variant: 'budi' | 'maya' | 'raka' | 'dewi' | 'nando',
  shadowTex: THREE.Texture
): NpcRig {
  const root = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.05, 1.05),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  const body = new THREE.Group();
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({
    color:
      variant === 'budi'
        ? 0xdca074
        : variant === 'raka'
          ? 0xe6af82
          : variant === 'nando'
            ? 0xd6966b
            : variant === 'dewi'
              ? 0xf2c29d
              : 0xeeb68c,
    roughness: 0.65,
  });
  const outfitMat = new THREE.MeshStandardMaterial({
    color:
      variant === 'budi'
        ? 0x4ca353
        : variant === 'raka'
          ? 0xd97736
          : variant === 'dewi'
            ? 0xe85d75
            : variant === 'nando'
              ? 0x264653
              : 0x22a6bd,
    roughness: 0.68,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color:
      variant === 'budi'
        ? 0xf2c94c
        : variant === 'raka'
          ? 0xfff5e4
          : variant === 'dewi'
            ? 0xfff8f0
            : variant === 'nando'
              ? 0xffd166
              : 0xff8c69,
    roughness: 0.6,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color:
      variant === 'budi'
        ? 0x3b2418
        : variant === 'raka'
          ? 0x4d2e1b
          : variant === 'dewi'
            ? 0x5c2f24
            : variant === 'nando'
              ? 0xcbd2d9
              : 0x243447,
    roughness: 0.78,
  });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.34, 0.74, 12), outfitMat);
  torso.position.y = 0.45;
  torso.castShadow = true;
  body.add(torso);

  const sash = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, variant === 'raka' || variant === 'dewi' ? 0.36 : 0.12, 0.46),
    accentMat
  );
  sash.position.set(0, variant === 'raka' || variant === 'dewi' ? 0.36 : 0.44, variant === 'raka' || variant === 'dewi' ? 0.08 : 0);
  body.add(sash);

  const head = new THREE.Group();
  head.position.y = 1.1;
  body.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.33, 14, 12), skinMat);
  skull.castShadow = true;
  head.add(skull);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hair.position.set(0, 0.05, -0.04);
  hair.rotation.x = -0.25;
  head.add(hair);

  if (variant === 'budi') {
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.54, 0.08, 14), accentMat);
    hat.position.y = 0.22;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.31, 0.22, 12), accentMat);
    crown.position.y = 0.34;
    head.add(hat, crown);
  } else if (variant === 'raka') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 0.16, 12), accentMat);
    cap.position.set(0, 0.28, -0.02);
    head.add(cap);
  } else if (variant === 'dewi') {
    // Tall puffy white chef toque hat!
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.16, 14), accentMat);
    band.position.y = 0.26;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 10), accentMat);
    puff.scale.set(1.05, 0.72, 1.05);
    puff.position.y = 0.43;
    head.add(band, puff);
  } else if (variant === 'nando') {
    // White & gold sea captain cap!
    const capBase = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.3, 0.18, 14), new THREE.MeshStandardMaterial({ color: 0xf8fbff }));
    capBase.position.set(0, 0.27, -0.02);
    const goldBrim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.28), accentMat);
    goldBrim.position.set(0, 0.2, 0.24);
    const badge = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), accentMat);
    badge.position.set(0, 0.3, 0.3);
    head.add(capBase, goldBrim, badge);
  } else {
    const visor = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.055, 8, 16), accentMat);
    visor.rotation.x = Math.PI / 2.2;
    visor.position.set(0, 0.14, 0.05);
    head.add(visor);
  }

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x241913 });
  [-0.11, 0.11].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat);
    eye.position.set(ex, 0.01, 0.3);
    head.add(eye);
  });

  const waveArm = new THREE.Group();
  waveArm.position.set(0.35, 0.78, 0);
  const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.065, 0.34, 8), skinMat);
  armMesh.position.y = -0.14;
  waveArm.add(armMesh);
  body.add(waveArm);

  // Cute signature hand props!
  if (variant === 'budi') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.45, 6), new THREE.MeshStandardMaterial({ color: 0x8f5d32 }));
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, -0.26, 0.18);
    const mallet = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.22), new THREE.MeshStandardMaterial({ color: 0x9aa4ad, metalness: 0.6 }));
    mallet.position.set(0, -0.26, 0.38);
    waveArm.add(handle, mallet);
  } else if (variant === 'maya') {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.3), new THREE.MeshStandardMaterial({ color: 0xf4e4c1 }));
    pad.position.set(0, -0.28, 0.16);
    waveArm.add(pad);
  } else if (variant === 'dewi') {
    // Wooden cooking spoon!
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.46, 6), new THREE.MeshStandardMaterial({ color: 0xb0723b }));
    stem.position.set(0, -0.22, 0.12);
    stem.rotation.x = -0.4;
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), new THREE.MeshStandardMaterial({ color: 0xc98a4b }));
    bowl.scale.set(0.9, 1.15, 0.45);
    bowl.position.set(0, -0.02, 0.21);
    waveArm.add(stem, bowl);
  } else if (variant === 'nando') {
    // Wooden boat oar!
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.72, 6), new THREE.MeshStandardMaterial({ color: 0x8f5d32 }));
    pole.position.set(0, -0.18, 0.12);
    pole.rotation.x = -0.2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.3, 0.04), new THREE.MeshStandardMaterial({ color: 0xd9a76a }));
    blade.position.set(0, -0.5, 0.18);
    waveArm.add(pole, blade);
  } else {
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.14, 8), new THREE.MeshStandardMaterial({ color: 0xfff8ec }));
    mug.position.set(0, -0.28, 0.12);
    waveArm.add(mug);
  }

  const offArm = new THREE.Group();
  offArm.position.set(-0.35, 0.78, 0);
  const otherMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.065, 0.32, 8), skinMat);
  otherMesh.position.y = -0.14;
  offArm.add(otherMesh);
  body.add(offArm);

  const tag = { kind: 'npc', npcId: variant };
  root.userData = tag;
  root.traverse((o) => {
    o.userData = tag;
  });

  const seed = variant === 'budi' ? 1.5 : variant === 'maya' ? 3.1 : variant === 'dewi' ? 2.2 : variant === 'nando' ? 5.4 : 4.7;
  const speed = variant === 'budi' ? 2.55 : variant === 'maya' ? 2.4 : variant === 'dewi' ? 2.3 : variant === 'nando' ? 2.15 : 2.25;
  return attachNpcBehavior(root, body, head, waveArm, offArm, speed, seed, variant);
}
