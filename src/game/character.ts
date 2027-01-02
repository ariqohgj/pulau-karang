import * as THREE from 'three';
import type { ToolId } from './types';
import type { NpcActivity } from './npcBehavior';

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

type CharacterVariant = 'sari' | 'budi' | 'maya' | 'raka' | 'dewi' | 'nando';

interface HumanProportions {
  heightScale: number;
  shoulderScale: number;
  chestScale: number;
  waistScale: number;
  hipScale: number;
  thighRadius: number;
  calfRadius: number;
  sleeveRadius: number;
  hasLongSleeves: boolean;
  isFeminine: boolean;
  hasSkirt?: boolean;
  skirtColor?: number;
  skirtLength?: number;
  skirtFlare?: number;
  pantsColor: number;
  lowerLegSkin?: boolean;
  sockColor?: number;
  shoeColor: number;
  shoeSoleColor: number;
  skinColor: number;
  blushColor?: number;
  irisColor: number;
  hairColor: number;
  topColor: number;
  secondaryColor?: number;
  mouthColor?: number;
}

function makeMat(color: number, roughness = 0.68, metalness = 0.04): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

// Sculpted stylized-human head (cranium + rounded cheeks + tapered soft chin)
function createStylizedHeadGeo(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, -0.075),
    new THREE.Vector2(0.068, -0.068),
    new THREE.Vector2(0.135, -0.036),
    new THREE.Vector2(0.195, 0.025),
    new THREE.Vector2(0.228, 0.10),
    new THREE.Vector2(0.238, 0.18),
    new THREE.Vector2(0.236, 0.265),
    new THREE.Vector2(0.205, 0.34),
    new THREE.Vector2(0.135, 0.398),
    new THREE.Vector2(0.0, 0.42),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.scale(1.0, 1.0, 0.94);
  geo.computeVertexNormals();
  return geo;
}

// Tapered humanoid torso (pelvis -> waist -> ribcage -> shoulders -> collar)
function createTorsoGeo(p: HumanProportions): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.56),
    new THREE.Vector2(0.158 * p.hipScale, 0.585),
    new THREE.Vector2(0.192 * p.hipScale, 0.665),
    new THREE.Vector2(0.154 * p.waistScale, 0.775),
    new THREE.Vector2(0.188 * p.chestScale, 0.935),
    new THREE.Vector2(0.208 * p.shoulderScale, 1.03),
    new THREE.Vector2(0.132, 1.085),
    new THREE.Vector2(0.068, 1.105),
    new THREE.Vector2(0.0, 1.105),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.scale(1.0, 1.0, 0.71);
  geo.computeVertexNormals();
  return geo;
}

// Flared pleated-style A-line skirt/dress lower half
function createSkirtGeo(waistR: number, flareR: number, topY: number, botY: number): THREE.LatheGeometry {
  const midY = (topY + botY) * 0.5;
  const pts = [
    new THREE.Vector2(waistR * 0.98, topY),
    new THREE.Vector2(waistR + (flareR - waistR) * 0.38, midY + (topY - botY) * 0.14),
    new THREE.Vector2(waistR + (flareR - waistR) * 0.82, midY - (topY - botY) * 0.18),
    new THREE.Vector2(flareR, botY),
    new THREE.Vector2(flareR * 0.84, botY - 0.01),
    new THREE.Vector2(0.0, botY - 0.01),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.scale(1.0, 1.0, 0.82);
  geo.computeVertexNormals();
  return geo;
}

// Gently arched straw sunhat brim
function createCurvedBrimGeo(innerR: number, outerR: number): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(innerR, 0.028),
    new THREE.Vector2(innerR + (outerR - innerR) * 0.45, 0.018),
    new THREE.Vector2(outerR - 0.03, -0.008),
    new THREE.Vector2(outerR, 0.004),
    new THREE.Vector2(outerR - 0.03, -0.028),
    new THREE.Vector2(innerR + (outerR - innerR) * 0.45, -0.006),
    new THREE.Vector2(innerR, 0.006),
  ];
  const geo = new THREE.LatheGeometry(pts, 22);
  geo.computeVertexNormals();
  return geo;
}

let sharedHeadGeo: THREE.LatheGeometry | null = null;
function getHeadGeo(): THREE.LatheGeometry {
  if (!sharedHeadGeo) sharedHeadGeo = createStylizedHeadGeo();
  return sharedHeadGeo;
}

function addBangLock(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number,
  radius: number,
  len: number,
  mat: THREE.Material
) {
  const lock = new THREE.Mesh(new THREE.ConeGeometry(radius, len, 8), mat);
  lock.scale.set(1.25, 1.0, 0.56);
  lock.position.set(x, y, z);
  lock.rotation.set(rx, ry, rz);
  lock.castShadow = true;
  parent.add(lock);
}

function addSculptedHairBase(head: THREE.Group, hairMat: THREE.Material, style: 'farmer' | CharacterVariant) {
  // Full rounded crown + back volume so there's zero bald gap from any angle
  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.63),
    hairMat
  );
  crown.scale.set(1.01, 1.06, 0.99);
  crown.position.set(0, 0.2, -0.024);
  crown.rotation.x = -0.34;
  crown.castShadow = true;
  head.add(crown);

  // Back nape volume wrapping smoothly around lower rear skull
  const nape = new THREE.Mesh(new THREE.SphereGeometry(0.215, 14, 12), hairMat);
  nape.scale.set(0.98, 0.92, 0.72);
  nape.position.set(0, 0.085, -0.105);
  nape.castShadow = true;
  head.add(nape);

  // Sideburn / temple strands framing ears cleanly
  [-1, 1].forEach((side) => {
    const temple = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.14, 6, 8), hairMat);
    temple.scale.set(0.75, 1.0, 0.92);
    temple.position.set(side * 0.205, 0.115, 0.055);
    temple.rotation.set(0.18, 0, side * -0.12);
    temple.castShadow = true;
    head.add(temple);
  });

  if (style === 'farmer') {
    // Tousled cozy bangs peeking out cleanly under the sunhat
    addBangLock(head, -0.105, 0.235, 0.204, 2.75, -0.25, 0.42, 0.055, 0.17, hairMat);
    addBangLock(head, -0.02, 0.245, 0.222, 2.7, -0.05, 0.15, 0.06, 0.175, hairMat);
    addBangLock(head, 0.075, 0.24, 0.214, 2.72, 0.2, -0.24, 0.058, 0.17, hairMat);
    addBangLock(head, 0.148, 0.218, 0.18, 2.76, 0.42, -0.5, 0.048, 0.15, hairMat);
    // Cute short back flick
    addBangLock(head, 0, 0.03, -0.215, -2.75, 0, 0, 0.095, 0.12, hairMat);
  } else if (style === 'sari') {
    // High neat bun + soft side-parted bangs + cheek-framing locks
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.132, 14, 12), hairMat);
    bun.position.set(0, 0.355, -0.21);
    bun.castShadow = true;
    head.add(bun);

    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.022, 6, 14), makeMat(0xffd166, 0.45));
    tie.position.set(0, 0.315, -0.16);
    tie.rotation.x = Math.PI * 0.32;
    head.add(tie);

    addBangLock(head, -0.095, 0.255, 0.204, 2.72, -0.28, 0.52, 0.062, 0.175, hairMat);
    addBangLock(head, 0.02, 0.265, 0.22, 2.68, 0.12, -0.4, 0.068, 0.18, hairMat);
    addBangLock(head, 0.128, 0.232, 0.186, 2.74, 0.42, -0.48, 0.055, 0.165, hairMat);

    [-1, 1].forEach((side) => {
      const curl = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.16, 5, 8), hairMat);
      curl.position.set(side * 0.182, 0.01, 0.085);
      curl.rotation.set(0.16, 0, side * 0.14);
      head.add(curl);
    });
  } else if (style === 'budi') {
    // Short rugged spiky bangs + fuller back crop
    addBangLock(head, -0.11, 0.238, 0.198, 2.68, -0.22, 0.24, 0.05, 0.125, hairMat);
    addBangLock(head, -0.015, 0.248, 0.22, 2.64, 0.0, 0.1, 0.055, 0.135, hairMat);
    addBangLock(head, 0.09, 0.24, 0.206, 2.66, 0.25, -0.22, 0.052, 0.13, hairMat);
  } else if (style === 'maya') {
    // Sleek shoulder-length bob + airy side bangs + sporty back ponytail!
    const bobBack = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.245, 0.22, 14), hairMat);
    bobBack.scale.set(1.0, 1.0, 0.72);
    bobBack.position.set(0, 0.03, -0.095);
    head.add(bobBack);

    const pony = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.18, 6, 10), hairMat);
    pony.position.set(0, 0.12, -0.275);
    pony.rotation.x = 0.48;
    pony.castShadow = true;
    head.add(pony);

    const band = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.018, 6, 12), makeMat(0xff8c69, 0.45));
    band.position.set(0, 0.195, -0.225);
    band.rotation.x = 0.48;
    head.add(band);

    addBangLock(head, -0.095, 0.252, 0.204, 2.72, -0.25, 0.4, 0.058, 0.175, hairMat);
    addBangLock(head, 0.015, 0.26, 0.222, 2.68, 0.08, -0.2, 0.062, 0.17, hairMat);
    addBangLock(head, 0.115, 0.244, 0.194, 2.74, 0.32, -0.42, 0.054, 0.165, hairMat);
  } else if (style === 'raka') {
    // Friendly wavy side-swept barista locks
    addBangLock(head, -0.115, 0.248, 0.2, 2.7, -0.28, 0.48, 0.058, 0.165, hairMat);
    addBangLock(head, -0.01, 0.256, 0.22, 2.66, -0.08, 0.32, 0.064, 0.17, hairMat);
    addBangLock(head, 0.095, 0.246, 0.208, 2.7, 0.2, -0.3, 0.058, 0.155, hairMat);
    [-1, 1].forEach((side) => {
      const wave = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), hairMat);
      wave.position.set(side * 0.215, 0.14, -0.03);
      wave.scale.set(0.75, 1.35, 1.15);
      head.add(wave);
    });
  } else if (style === 'dewi') {
    // Neat chef low chignon bun + soft wispy bangs
    const chignon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), hairMat);
    chignon.position.set(0, 0.06, -0.235);
    chignon.castShadow = true;
    head.add(chignon);

    addBangLock(head, -0.1, 0.248, 0.204, 2.74, -0.25, 0.4, 0.052, 0.155, hairMat);
    addBangLock(head, 0.005, 0.254, 0.22, 2.7, 0.08, -0.24, 0.058, 0.16, hairMat);
    addBangLock(head, 0.105, 0.242, 0.202, 2.74, 0.3, -0.42, 0.052, 0.155, hairMat);
    [-1, 1].forEach((side) => {
      const wisp = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.12, 5, 8), hairMat);
      wisp.position.set(side * 0.185, 0.05, 0.08);
      wisp.rotation.set(0.18, 0, side * 0.14);
      head.add(wisp);
    });
  } else {
    // Kapten Nando: silver-grey swept hair + iconic sailor beard & mustache!
    addBangLock(head, -0.11, 0.242, 0.198, 2.7, -0.24, 0.36, 0.05, 0.135, hairMat);
    addBangLock(head, 0.03, 0.248, 0.216, 2.66, 0.12, -0.32, 0.052, 0.135, hairMat);

    // Tidy chin beard cup
    const beard = new THREE.Mesh(
      new THREE.SphereGeometry(0.185, 14, 10, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52),
      hairMat
    );
    beard.scale.set(0.95, 0.72, 0.85);
    beard.position.set(0, -0.005, 0.068);
    beard.rotation.x = 0.22;
    beard.castShadow = true;
    head.add(beard);

    // Iconic sailor mustache wings
    [-1, 1].forEach((side) => {
      const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.075, 5, 8), hairMat);
      stache.rotation.z = Math.PI / 2 + side * -0.28;
      stache.position.set(side * 0.048, 0.036, 0.194);
      head.add(stache);
    });
  }
}

function addExpressiveFace(head: THREE.Group, p: HumanProportions, hairMat: THREE.Material): THREE.Group[] {
  const eyeGroups: THREE.Group[] = [];
  const skinNoseMat = makeMat(new THREE.Color(p.skinColor).offsetHSL(0, 0.04, -0.05).getHex(), 0.62);
  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const irisMat = new THREE.MeshBasicMaterial({ color: p.irisColor });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x1e1714 });
  const lashMat = new THREE.MeshBasicMaterial({ color: 0x261914 });
  const sparkleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blushMat = new THREE.MeshBasicMaterial({
    color: p.blushColor ?? 0xf38b8b,
    transparent: true,
    opacity: p.isFeminine ? 0.52 : 0.34,
  });
  const mouthMat = new THREE.MeshBasicMaterial({ color: p.mouthColor ?? 0xb85e52 });

  // Sculpted ears tucked nicely at sides
  const earSkinMat = makeMat(p.skinColor, 0.66);
  const earInnerMat = makeMat(new THREE.Color(p.skinColor).offsetHSL(0, 0.08, -0.08).getHex(), 0.72);
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), earSkinMat);
    ear.scale.set(0.52, 1.05, 0.76);
    ear.position.set(side * 0.226, 0.1, -0.015);
    ear.rotation.y = side * 0.25;
    head.add(ear);
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), earInnerMat);
    inner.scale.set(0.4, 0.9, 0.65);
    inner.position.set(side * 0.236, 0.1, -0.004);
    head.add(inner);
  });

  // Layered cartoon-human eyes with sclera, iris, pupil, lash arc & dual catchlights
  [-1, 1].forEach((side) => {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * 0.086, 0.125, 0.205);
    eyePivot.rotation.y = side * 0.27;
    head.add(eyePivot);
    eyeGroups.push(eyePivot);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.047, 12, 10), scleraMat);
    sclera.scale.set(0.95, p.isFeminine ? 1.12 : 1.02, 0.3);
    eyePivot.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), irisMat);
    iris.scale.set(0.92, p.isFeminine ? 1.08 : 1.0, 0.32);
    iris.position.set(side * -0.003, -0.002, 0.01);
    eyePivot.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), pupilMat);
    pupil.scale.set(0.92, 1.04, 0.34);
    pupil.position.set(side * -0.003, -0.002, 0.016);
    eyePivot.add(pupil);

    // Big + small specular catchlights for lively cartoon sparkle
    const spark1 = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 6), sparkleMat);
    spark1.position.set(-0.011, 0.016, 0.022);
    const spark2 = new THREE.Mesh(new THREE.SphereGeometry(0.0052, 6, 6), sparkleMat);
    spark2.position.set(0.01, -0.014, 0.021);
    eyePivot.add(spark1, spark2);

    // Upper eyelid / eyelash arc
    const lash = new THREE.Mesh(
      new THREE.TorusGeometry(0.043, p.isFeminine ? 0.0095 : 0.007, 6, 12, Math.PI * 0.92),
      lashMat
    );
    lash.rotation.z = Math.PI * 0.04;
    lash.position.set(0, 0.008, 0.018);
    eyePivot.add(lash);

    // Expressive eyebrow
    const brow = new THREE.Mesh(
      new THREE.CapsuleGeometry(p.isFeminine ? 0.0085 : 0.012, 0.056, 4, 8),
      hairMat
    );
    brow.rotation.z = Math.PI / 2 + side * -0.14;
    brow.rotation.y = side * 0.24;
    brow.position.set(side * 0.088, 0.194, 0.216);
    head.add(brow);

    // Rosy cheek blush
    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.036, 12), blushMat);
    blush.scale.set(1.25, 0.72, 1);
    blush.position.set(side * 0.138, 0.056, 0.15);
    blush.rotation.y = side * 0.62;
    head.add(blush);
  });

  // Cute sculpted button nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), skinNoseMat);
  nose.scale.set(0.88, 1.12, 1.08);
  nose.position.set(0, 0.072, 0.208);
  head.add(nose);

  // Warm friendly cartoon smile
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.034, 0.0068, 6, 12, Math.PI * 0.78),
    mouthMat
  );
  smile.position.set(0, 0.024, 0.186);
  smile.rotation.z = Math.PI + Math.PI * 0.11;
  smile.rotation.x = 0.26;
  head.add(smile);

  return eyeGroups;
}

interface HumanBaseParts {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  eyeGroups: THREE.Group[];
  skinMat: THREE.MeshStandardMaterial;
  topMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
}

function buildHumanBase(p: HumanProportions, shadowTex: THREE.Texture): HumanBaseParts {
  const root = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.94, 0.94),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.018;
  root.add(shadow);

  const body = new THREE.Group();
  body.scale.setScalar(p.heightScale);
  root.add(body);

  const skinMat = makeMat(p.skinColor, 0.68);
  const topMat = makeMat(p.topColor, 0.76);
  const pantsMat = makeMat(p.pantsColor, 0.78);
  const shoeMat = new THREE.MeshPhysicalMaterial({
    color: p.shoeColor,
    roughness: 0.48,
    metalness: 0.04,
    clearcoat: 0.24,
    clearcoatRoughness: 0.35,
  });
  const soleMat = makeMat(p.shoeSoleColor, 0.86);
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: p.hairColor,
    roughness: 0.58,
    metalness: 0.02,
    clearcoat: 0.18,
    clearcoatRoughness: 0.48,
  });
  const sockMat = p.sockColor !== undefined ? makeMat(p.sockColor, 0.82) : null;

  // Sculpted humanoid torso
  const torso = new THREE.Mesh(createTorsoGeo(p), topMat);
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  // Subtle skirt / dress bottom layer
  if (p.hasSkirt && p.skirtColor !== undefined) {
    const skirtMat = makeMat(p.skirtColor, 0.72);
    const skirtTop = 0.79;
    const skirtBot = skirtTop - (p.skirtLength ?? 0.36);
    const skirt = new THREE.Mesh(
      createSkirtGeo(0.165 * p.waistScale, 0.285 * (p.skirtFlare ?? 1.0), skirtTop, skirtBot),
      skirtMat
    );
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    body.add(skirt);
  }

  // Slender neck connecting torso smoothly to head jaw
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.072, 0.16, 12), skinMat);
  neck.position.set(0, 1.155, 0.008);
  neck.castShadow = true;
  body.add(neck);

  // Articulated legs + sculpted shoes with soles grounded precisely at y = 0
  const makeLeg = (side: -1 | 1) => {
    const legGroup = new THREE.Group();
    const hipX = side * (p.isFeminine ? 0.095 : 0.105) * p.hipScale;
    legGroup.position.set(hipX, 0.62, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(p.thighRadius, 0.16, 6, 10), pantsMat);
    thigh.position.y = -0.145;
    thigh.castShadow = true;
    legGroup.add(thigh);

    const calfMat = p.lowerLegSkin ? skinMat : pantsMat;
    const knee = new THREE.Mesh(new THREE.SphereGeometry(p.calfRadius * 1.04, 10, 8), calfMat);
    knee.position.set(0, -0.295, 0.006);
    legGroup.add(knee);

    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(p.calfRadius, 0.16, 6, 10), calfMat);
    calf.position.y = -0.415;
    calf.castShadow = true;
    legGroup.add(calf);

    // Ankle sock cuff if specified (cute Mary-Janes / capri sneakers!)
    if (sockMat) {
      const sock = new THREE.Mesh(
        new THREE.CylinderGeometry(p.calfRadius * 1.06, p.calfRadius * 1.02, 0.09, 10),
        sockMat
      );
      sock.position.y = -0.485;
      legGroup.add(sock);
    }

    // Shoe upper + rounded toe + rubber sole sitting flat at y = -0.62 (world y = 0)
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.575, 0.042);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.032, 0.21), soleMat);
    sole.position.set(0, -0.029, 0.005);
    const soleToe = new THREE.Mesh(new THREE.CylinderGeometry(0.059, 0.059, 0.032, 10), soleMat);
    soleToe.position.set(0, -0.029, 0.105);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.075, 6, 10), shoeMat);
    upper.rotation.x = Math.PI / 2;
    upper.scale.set(1.0, 0.85, 0.78);
    upper.position.set(0, 0.012, 0.018);
    upper.castShadow = true;

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.06, 0.052, 10), shoeMat);
    cuff.position.set(0, 0.035, -0.038);
    cuff.castShadow = true;

    shoeGroup.add(sole, soleToe, upper, cuff);
    legGroup.add(shoeGroup);
    return legGroup;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  body.add(leftLeg, rightLeg);

  // Articulated shoulders, sleeves, bare forearms & stylized cartoon hands with thumbs
  const makeArm = (side: -1 | 1) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * (0.215 * p.shoulderScale), 1.01, 0.005);

    // Rounded shoulder cap blends seamlessly into torso
    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(p.sleeveRadius * 1.08, 12, 10), topMat);
    shoulderCap.scale.set(1.0, 0.96, 0.9);
    shoulderCap.castShadow = true;
    armGroup.add(shoulderCap);

    // Upper arm sleeve
    const upperSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(p.sleeveRadius, p.sleeveRadius * 0.92, p.hasLongSleeves ? 0.28 : 0.17, 10),
      topMat
    );
    upperSleeve.position.y = p.hasLongSleeves ? -0.14 : -0.085;
    upperSleeve.castShadow = true;
    armGroup.add(upperSleeve);

    // Rolled / tailored cuff rim
    const cuffY = p.hasLongSleeves ? -0.28 : -0.17;
    const cuffMat = p.secondaryColor !== undefined ? makeMat(p.secondaryColor, 0.72) : topMat;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(p.sleeveRadius * 0.94, 0.014, 6, 12), cuffMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = cuffY;
    armGroup.add(cuff);

    // Bare skin forearm below sleeve
    const foreLen = p.hasLongSleeves ? 0.08 : 0.16;
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, foreLen, 6, 8), skinMat);
    forearm.position.set(0, p.hasLongSleeves ? -0.32 : -0.265, 0.01);
    forearm.rotation.x = -0.1;
    forearm.castShadow = true;
    armGroup.add(forearm);

    // Rounded cartoon hand + subtle thumb
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), skinMat);
    hand.scale.set(0.84, 1.08, 0.78);
    hand.position.set(0, -0.395, 0.022);
    hand.castShadow = true;
    armGroup.add(hand);

    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), skinMat);
    thumb.scale.set(0.85, 1.25, 0.9);
    thumb.position.set(-side * 0.036, -0.375, 0.048);
    thumb.rotation.z = side * 0.35;
    armGroup.add(thumb);

    return armGroup;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  leftArm.rotation.z = -0.12;
  rightArm.rotation.z = 0.12;
  body.add(leftArm, rightArm);

  // Expressive sculpted human head
  const head = new THREE.Group();
  head.position.set(0, 1.215, 0.01);
  body.add(head);

  const skull = new THREE.Mesh(getHeadGeo(), skinMat);
  skull.castShadow = true;
  head.add(skull);

  const eyeGroups = addExpressiveFace(head, p, hairMat);

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    eyeGroups,
    skinMat,
    topMat,
    hairMat,
  };
}

function updateBlink(eyeGroups: THREE.Group[], elapsed: number, seed: number) {
  const period = 3.8 + (seed % 1.4);
  const phase = (elapsed + seed * 1.7) % period;
  const blink =
    phase < 0.12 ? Math.max(0.08, Math.abs(Math.cos((phase / 0.12) * Math.PI))) : 1.0;
  for (let i = 0; i < eyeGroups.length; i++) {
    eyeGroups[i].scale.y = blink;
  }
}

function buildToolMesh(tool: ToolId): THREE.Group {
  const g = new THREE.Group();
  const woodMat = makeMat(0xa46c3c, 0.8);
  const metalMat = makeMat(0xccd6dd, 0.35, 0.45);

  if (tool === 'hoe') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.88, 8), woodMat);
    shaft.rotation.x = Math.PI * 0.42;
    shaft.position.set(0, -0.04, 0.34);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.048, 0.19), metalMat);
    blade.position.set(0, -0.16, 0.74);
    blade.rotation.x = -0.3;
    g.add(shaft, blade);
  } else if (tool === 'water') {
    const canMat = makeMat(0x3dbad4, 0.4);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.25, 12), canMat);
    body.position.set(0, -0.1, 0.22);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.05, 0.26, 8), canMat);
    spout.rotation.x = Math.PI * 0.35;
    spout.position.set(0, -0.03, 0.4);
    const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.038, 0.055, 10), metalMat);
    rose.rotation.x = Math.PI * 0.35;
    rose.position.set(0, 0.035, 0.51);
    g.add(body, spout, rose);
  } else if (tool === 'seed') {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.13), makeMat(0xf4e4c1, 0.85));
    pouch.position.set(0, -0.07, 0.19);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.07, 0.14), makeMat(0x55b85d, 0.6));
    stripe.position.set(0, -0.035, 0.19);
    g.add(pouch, stripe);
  } else if (tool === 'hammer') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.8, 8), woodMat);
    shaft.rotation.x = Math.PI * 0.42;
    shaft.position.set(0, -0.04, 0.28);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.31, 8), metalMat);
    head.rotation.z = Math.PI / 2;
    head.position.set(0, -0.13, 0.64);
    g.add(shaft, head);
  } else if (tool === 'axe') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.82, 8), woodMat);
    shaft.rotation.x = Math.PI * 0.42;
    shaft.position.set(0, -0.04, 0.3);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.22, 0.2), metalMat);
    head.position.set(0, -0.11, 0.66);
    g.add(shaft, head);
  } else if (tool === 'rod') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.034, 1.7, 8), makeMat(0xc2894a, 0.65));
    shaft.rotation.x = Math.PI * 0.34;
    shaft.position.set(0, 0.28, 0.72);
    const line = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.004, 0.85, 4),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    line.position.set(0, 0.24, 1.44);
    const bobber = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), makeMat(0xff5a5f, 0.35));
    bobber.position.set(0, -0.17, 1.44);
    g.add(shaft, line, bobber);
  }
  return g;
}

export function createFarmerCharacter(shadowTex: THREE.Texture): CharacterRig {
  const base = buildHumanBase(
    {
      heightScale: 1.01,
      shoulderScale: 1.02,
      chestScale: 1.02,
      waistScale: 0.96,
      hipScale: 0.98,
      thighRadius: 0.078,
      calfRadius: 0.064,
      sleeveRadius: 0.064,
      hasLongSleeves: false,
      isFeminine: false,
      pantsColor: 0x3b76b0,
      shoeColor: 0x6f4528,
      shoeSoleColor: 0x3f2618,
      skinColor: 0xf4c29a,
      irisColor: 0x3f6b8c,
      hairColor: 0x4b2f21,
      topColor: 0xfff8ec,
      secondaryColor: 0xe6dac5,
    },
    shadowTex
  );

  const { root, body, head, leftArm, rightArm, leftLeg, rightLeg, eyeGroups, hairMat } = base;

  const overallsMat = makeMat(0x3b76b0, 0.72);
  const brassMat = makeMat(0xf2c94c, 0.35, 0.55);
  const hatMat = makeMat(0xf2cd7c, 0.84);
  const ribbonMat = makeMat(0xff6b5d, 0.58);
  const packMat = makeMat(0x9a6439, 0.82);

  // Denim overalls overlay + chest bib + straps + brass buttons + collar
  const bib = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.06), overallsMat);
  bib.position.set(0, 0.86, 0.13);
  bib.rotation.x = -0.06;
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.025), makeMat(0x326598, 0.78));
  pocket.position.set(0, 0.865, 0.165);
  body.add(bib, pocket);

  [-1, 1].forEach((side) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.29, 0.25), overallsMat);
    strap.position.set(side * 0.105, 0.96, 0.015);
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 10), brassMat);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(side * 0.092, 0.955, 0.16);
    body.add(strap, btn);
  });

  // Denim shorts/waistband trim
  const waistBand = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.19, 0.16, 16), overallsMat);
  waistBand.scale.set(1.0, 1.0, 0.74);
  waistBand.position.y = 0.65;
  body.add(waistBand);

  // Shirt collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.024, 6, 14), makeMat(0xfffdf8, 0.75));
  collar.rotation.x = Math.PI / 2;
  collar.scale.set(1.05, 0.85, 1.0);
  collar.position.set(0, 1.08, 0.012);
  body.add(collar);

  // Cozy leather farmer backpack on back
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.14), packMat);
  pack.position.set(0, 0.88, -0.175);
  pack.castShadow = true;
  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.11, 0.155), makeMat(0x7c4e2a, 0.8));
  flap.position.set(0, 0.99, -0.178);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.025), brassMat);
  buckle.position.set(0, 0.92, -0.255);
  body.add(pack, flap, buckle);

  // Hair & tilted woven straw sunhat with coral ribbon + back tails
  addSculptedHairBase(head, hairMat, 'farmer');

  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.34, -0.045);
  hatGroup.rotation.x = -0.16;
  head.add(hatGroup);

  const brim = new THREE.Mesh(createCurvedBrimGeo(0.22, 0.44), hatMat);
  brim.castShadow = true;
  hatGroup.add(brim);

  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.235, 0.155, 18), hatMat);
  crown.position.y = 0.088;
  crown.castShadow = true;
  hatGroup.add(crown);

  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.236, 0.238, 0.045, 18), ribbonMat);
  ribbon.position.y = 0.042;
  hatGroup.add(ribbon);

  [-0.03, 0.03].forEach((tx, idx) => {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.14, 0.012), ribbonMat);
    tail.position.set(tx, -0.01, -0.245);
    tail.rotation.set(0.35, 0, idx === 0 ? -0.25 : 0.25);
    hatGroup.add(tail);
  });

  const toolGroup = new THREE.Group();
  toolGroup.position.set(0, -0.39, 0.045);
  rightArm.add(toolGroup);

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
    updateBlink(eyeGroups, elapsed, 0.5);

    if (isMoving) {
      const freq = 11.2;
      const swing = Math.sin(elapsed * freq);
      leftLeg.rotation.x = swing * 0.58;
      rightLeg.rotation.x = -swing * 0.58;
      leftArm.rotation.x = -swing * 0.44;
      leftArm.rotation.z = -0.14;
      if (swingTimer <= 0) {
        rightArm.rotation.x = swing * 0.36 - 0.15;
        rightArm.rotation.z = 0.14;
      }
      body.position.y = Math.abs(Math.sin(elapsed * freq)) * 0.068;
      head.rotation.y = Math.sin(elapsed * freq * 0.5) * 0.04;
    } else {
      leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0, Math.min(1, dt * 12));
      rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0, Math.min(1, dt * 12));
      leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, Math.sin(elapsed * 2.1) * 0.045, Math.min(1, dt * 10));
      leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.12 + Math.sin(elapsed * 2.1) * 0.02, Math.min(1, dt * 8));
      if (swingTimer <= 0) {
        rightArm.rotation.x = THREE.MathUtils.lerp(
          rightArm.rotation.x,
          currentTool === 'rod' ? -0.35 : -0.12 + Math.sin(elapsed * 2.1) * 0.035,
          Math.min(1, dt * 10)
        );
        rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.12, Math.min(1, dt * 8));
      }
      body.position.y = THREE.MathUtils.lerp(body.position.y, Math.sin(elapsed * 2.4) * 0.014, Math.min(1, dt * 8));
      head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, Math.sin(elapsed * 0.9) * 0.05, Math.min(1, dt * 6));
    }

    if (swingTimer > 0) {
      swingTimer = Math.max(0, swingTimer - dt);
      const t = 1 - swingTimer / 0.28;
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

function lerpAngleNpc(a: number, b: number, t: number): number {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * Math.min(1, t);
}

function attachNpcBehavior(
  base: HumanBaseParts,
  mainArm: THREE.Group,
  offArm: THREE.Group,
  speed: number,
  seed: number,
  variant: CharacterVariant
): NpcRig {
  const { root, body, head, leftLeg, rightLeg, eyeGroups } = base;
  const isLeftWave = variant === 'sari';

  const update: NpcRig['update'] = (dt, elapsed, activity, targetX, targetZ, faceY, playerPos) => {
    updateBlink(eyeGroups, elapsed, seed);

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
      const stride = Math.sin(elapsed * 9.8 + seed);
      body.position.y = Math.abs(stride) * 0.058;
      body.rotation.x = 0.04;
      leftLeg.rotation.x = stride * 0.52;
      rightLeg.rotation.x = -stride * 0.52;
      mainArm.rotation.x = -stride * 0.42;
      mainArm.rotation.z = isLeftWave ? -0.14 : 0.14;
      offArm.rotation.x = stride * 0.42;
      offArm.rotation.z = isLeftWave ? 0.14 : -0.14;
      head.rotation.y = Math.sin(elapsed * 2 + seed) * 0.07;
      return;
    }

    // Idle human breathing + legs planted calmly
    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0, Math.min(1, dt * 10));
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0, Math.min(1, dt * 10));
    body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, 0, Math.min(1, dt * 8));
    body.position.y = THREE.MathUtils.lerp(body.position.y, Math.sin(elapsed * 2.2 + seed) * 0.015, Math.min(1, dt * 8));
    offArm.rotation.x = THREE.MathUtils.lerp(offArm.rotation.x, Math.sin(elapsed * 1.9 + seed) * 0.04, Math.min(1, dt * 8));
    offArm.rotation.z = THREE.MathUtils.lerp(offArm.rotation.z, isLeftWave ? 0.12 : -0.12, Math.min(1, dt * 8));

    if (noticePlayer || activity === 'shop' || activity === 'festival') {
      mainArm.rotation.x = THREE.MathUtils.lerp(mainArm.rotation.x, -0.15, Math.min(1, dt * 8));
      const targetZRot = isLeftWave
        ? -2.25 + Math.sin(elapsed * 5.2 + seed) * 0.28
        : 2.25 + Math.sin(elapsed * 5.2 + seed) * 0.28;
      mainArm.rotation.z = THREE.MathUtils.lerp(mainArm.rotation.z, targetZRot, Math.min(1, dt * 9));
      head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, 0, Math.min(1, dt * 8));
    } else if (activity === 'forge') {
      const hammer = Math.pow(Math.abs(Math.sin(elapsed * 3.8 + seed)), 1.5);
      mainArm.rotation.z = THREE.MathUtils.lerp(mainArm.rotation.z, 0.2, Math.min(1, dt * 8));
      mainArm.rotation.x = -0.35 - hammer * 1.15;
      body.rotation.x = hammer * 0.14;
    } else if (activity === 'flowers') {
      mainArm.rotation.z = THREE.MathUtils.lerp(mainArm.rotation.z, -0.38, Math.min(1, dt * 8));
      mainArm.rotation.x = -0.5 + Math.sin(elapsed * 2.6 + seed) * 0.2;
      body.rotation.x = 0.07 + Math.sin(elapsed * 2.2 + seed) * 0.03;
    } else if (activity === 'research') {
      mainArm.rotation.z = THREE.MathUtils.lerp(mainArm.rotation.z, 0.28, Math.min(1, dt * 8));
      mainArm.rotation.x = -0.55 + Math.sin(elapsed * 3.1 + seed) * 0.12;
      head.rotation.y = Math.sin(elapsed * 1.3 + seed) * 0.3;
    } else if (activity === 'barista') {
      body.position.y = Math.abs(Math.sin(elapsed * 3.2 + seed)) * 0.022;
      mainArm.rotation.z = THREE.MathUtils.lerp(mainArm.rotation.z, 0.34, Math.min(1, dt * 8));
      mainArm.rotation.x = -0.58 + Math.sin(elapsed * 4.5 + seed) * 0.16;
      head.rotation.y = Math.sin(elapsed * 1.8 + seed) * 0.18;
    } else {
      mainArm.rotation.z = THREE.MathUtils.lerp(mainArm.rotation.z, isLeftWave ? -0.14 : 0.14, Math.min(1, dt * 6));
      mainArm.rotation.x = THREE.MathUtils.lerp(mainArm.rotation.x, Math.sin(elapsed * 1.8 + seed) * 0.07, Math.min(1, dt * 6));
      head.rotation.y = Math.sin(elapsed * 0.9 + seed) * 0.2;
    }
  };

  return { root, update };
}

export function createShopkeeperSari(shadowTex: THREE.Texture): NpcRig {
  const base = buildHumanBase(
    {
      heightScale: 0.96,
      shoulderScale: 0.92,
      chestScale: 0.94,
      waistScale: 0.88,
      hipScale: 1.0,
      thighRadius: 0.068,
      calfRadius: 0.056,
      sleeveRadius: 0.056,
      hasLongSleeves: false,
      isFeminine: true,
      hasSkirt: true,
      skirtColor: 0xff7b6b,
      skirtLength: 0.41,
      skirtFlare: 1.08,
      pantsColor: 0xeab086,
      lowerLegSkin: true,
      sockColor: 0xfff8ec,
      shoeColor: 0x7a432b,
      shoeSoleColor: 0x452617,
      skinColor: 0xeab086,
      blushColor: 0xf68a8a,
      irisColor: 0x5c3621,
      hairColor: 0x2d1d16,
      topColor: 0xff7b6b,
      secondaryColor: 0xfff5e4,
    },
    shadowTex
  );

  const { body, head, leftArm, rightArm, hairMat } = base;

  // Cream blouse trim & ruffled collar
  const creamMat = makeMat(0xfff5e4, 0.78);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.022, 6, 14), creamMat);
  collar.rotation.x = Math.PI / 2;
  collar.scale.set(1.05, 0.82, 1.0);
  collar.position.set(0, 1.07, 0.012);
  body.add(collar);

  // Cute waist apron + front pocket + back tie bow
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.05), creamMat);
  apron.position.set(0, 0.62, 0.185);
  apron.rotation.x = -0.28;
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.02), makeMat(0xffd6cc, 0.7));
  pocket.position.set(0, 0.61, 0.215);
  pocket.rotation.x = -0.28;
  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.16, 0.055, 16), creamMat);
  sash.scale.set(1.0, 1.0, 0.76);
  sash.position.set(0, 0.77, 0.005);
  body.add(apron, pocket, sash);

  [-0.055, 0.055].forEach((bx) => {
    const bowLoop = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), creamMat);
    bowLoop.scale.set(1.2, 0.75, 0.6);
    bowLoop.position.set(bx, 0.76, -0.135);
    body.add(bowLoop);
  });

  // Hair & layered golden hibiscus/frangipani flower behind ear
  addSculptedHairBase(head, hairMat, 'sari');

  const flowerGroup = new THREE.Group();
  flowerGroup.position.set(0.195, 0.245, 0.075);
  flowerGroup.rotation.set(0.15, 0.65, -0.2);
  const petalMat = makeMat(0xfffdf2, 0.45);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), petalMat);
    petal.scale.set(0.9, 1.25, 0.35);
    petal.position.set(Math.cos(a) * 0.036, Math.sin(a) * 0.036, 0);
    petal.rotation.z = a - Math.PI / 2;
    flowerGroup.add(petal);
  }
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), makeMat(0xffbe3b, 0.4));
  center.position.z = 0.012;
  flowerGroup.add(center);
  head.add(flowerGroup);

  return attachNpcBehavior(base, leftArm, rightArm, 2.35, 0.4, 'sari');
}

export function createNpcCharacter(
  variant: 'budi' | 'maya' | 'raka' | 'dewi' | 'nando',
  shadowTex: THREE.Texture
): NpcRig {
  const configs: Record<'budi' | 'maya' | 'raka' | 'dewi' | 'nando', HumanProportions> = {
    budi: {
      heightScale: 1.05,
      shoulderScale: 1.12,
      chestScale: 1.1,
      waistScale: 1.02,
      hipScale: 1.0,
      thighRadius: 0.084,
      calfRadius: 0.068,
      sleeveRadius: 0.07,
      hasLongSleeves: false,
      isFeminine: false,
      pantsColor: 0x5c4c3d,
      shoeColor: 0x4b3324,
      shoeSoleColor: 0x2a1c14,
      skinColor: 0xdca074,
      irisColor: 0x4a2f1d,
      hairColor: 0x3b2418,
      topColor: 0x4ca353,
      secondaryColor: 0x3b7d40,
    },
    maya: {
      heightScale: 0.97,
      shoulderScale: 0.93,
      chestScale: 0.94,
      waistScale: 0.89,
      hipScale: 0.99,
      thighRadius: 0.068,
      calfRadius: 0.056,
      sleeveRadius: 0.056,
      hasLongSleeves: false,
      isFeminine: true,
      pantsColor: 0xd4c3a1,
      lowerLegSkin: true,
      sockColor: 0xffffff,
      shoeColor: 0x22a6bd,
      shoeSoleColor: 0xf4f8fa,
      skinColor: 0xeeb68c,
      irisColor: 0x1d7d8e,
      hairColor: 0x243447,
      topColor: 0x22a6bd,
      secondaryColor: 0xff8c69,
    },
    raka: {
      heightScale: 1.01,
      shoulderScale: 1.0,
      chestScale: 1.0,
      waistScale: 0.96,
      hipScale: 0.97,
      thighRadius: 0.075,
      calfRadius: 0.062,
      sleeveRadius: 0.062,
      hasLongSleeves: true,
      isFeminine: false,
      pantsColor: 0x3e322b,
      shoeColor: 0x5c3621,
      shoeSoleColor: 0x331d12,
      skinColor: 0xe6af82,
      irisColor: 0x6b3f1d,
      hairColor: 0x4d2e1b,
      topColor: 0xd97736,
      secondaryColor: 0xfff5e4,
    },
    dewi: {
      heightScale: 0.96,
      shoulderScale: 0.94,
      chestScale: 0.95,
      waistScale: 0.9,
      hipScale: 1.0,
      thighRadius: 0.068,
      calfRadius: 0.056,
      sleeveRadius: 0.058,
      hasLongSleeves: true,
      isFeminine: true,
      hasSkirt: true,
      skirtColor: 0xe85d75,
      skirtLength: 0.34,
      skirtFlare: 1.02,
      pantsColor: 0x38363c,
      shoeColor: 0x2f282c,
      shoeSoleColor: 0x554b50,
      skinColor: 0xf2c29d,
      irisColor: 0x6b2f24,
      hairColor: 0x5c2f24,
      topColor: 0xfff8f0,
      secondaryColor: 0xe85d75,
    },
    nando: {
      heightScale: 1.06,
      shoulderScale: 1.14,
      chestScale: 1.12,
      waistScale: 1.04,
      hipScale: 1.02,
      thighRadius: 0.084,
      calfRadius: 0.068,
      sleeveRadius: 0.072,
      hasLongSleeves: true,
      isFeminine: false,
      pantsColor: 0xf2f6fa,
      shoeColor: 0x1e252c,
      shoeSoleColor: 0x47505a,
      skinColor: 0xd6966b,
      irisColor: 0x285a7d,
      hairColor: 0xcbd2d9,
      topColor: 0x264653,
      secondaryColor: 0xffd166,
    },
  };

  const p = configs[variant];
  const base = buildHumanBase(p, shadowTex);
  const { root, body, head, leftArm, rightArm, hairMat } = base;

  const goldMat = makeMat(0xffd166, 0.35, 0.55);
  const creamMat = makeMat(0xfff5e4, 0.78);

  // Add distinctive human outfit details + hair + hats
  addSculptedHairBase(head, hairMat, variant);

  if (variant === 'budi') {
    const leatherMat = makeMat(0x6e472a, 0.78);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.172, 0.055, 16), leatherMat);
    belt.scale.set(1.0, 1.0, 0.74);
    belt.position.y = 0.74;
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, 0.025), goldMat);
    buckle.position.set(0, 0.74, 0.135);
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.11, 0.065), leatherMat);
    pouch.position.set(-0.175, 0.69, 0.03);
    // Chest harness straps
    [-1, 1].forEach((side) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.32, 0.28), leatherMat);
      strap.position.set(side * 0.1, 0.91, 0.01);
      body.add(strap);
    });
    body.add(belt, buckle, pouch);

    // Wide ochre carpenter sunhat
    const hatMat = makeMat(0xf2c94c, 0.76);
    const hatGroup = new THREE.Group();
    hatGroup.position.set(0, 0.34, -0.02);
    hatGroup.rotation.x = -0.09;
    const brim = new THREE.Mesh(createCurvedBrimGeo(0.21, 0.42), hatMat);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.15, 16), hatMat);
    crown.position.y = 0.085;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.232, 0.234, 0.042, 16), leatherMat);
    band.position.y = 0.04;
    brim.castShadow = true;
    crown.castShadow = true;
    hatGroup.add(brim, crown, band);
    head.add(hatGroup);

    // Forging hammer in right hand
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.42, 6), makeMat(0x8f5d32, 0.8));
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, -0.37, 0.17);
    const mallet = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.2), makeMat(0x9aa4ad, 0.35, 0.6));
    mallet.position.set(0, -0.37, 0.35);
    rightArm.add(handle, mallet);
  } else if (variant === 'maya') {
    // Explorer vest lapels + field lanyard badge + coral waist belt
    const vestMat = makeMat(0x168094, 0.72);
    const shirtFront = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.27, 0.06), makeMat(0xffffff, 0.72));
    shirtFront.position.set(0, 0.91, 0.125);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.16, 0.048, 16), makeMat(0xff8c69, 0.6));
    belt.scale.set(1.0, 1.0, 0.76);
    belt.position.y = 0.75;
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.075, 0.018), creamMat);
    badge.position.set(0.08, 0.89, 0.155);
    const lanyard = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 5, 12), makeMat(0xff8c69, 0.5));
    lanyard.position.set(0, 1.055, 0.02);
    lanyard.rotation.x = Math.PI / 2.2;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.02, 6, 12), vestMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 1.07, 0.01);
    body.add(shirtFront, belt, badge, lanyard, collar);

    // Sporty coral sun visor with curved brim
    const visorMat = makeMat(0xff8c69, 0.55);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.028, 8, 18), visorMat);
    band.rotation.x = Math.PI / 2.25;
    band.position.set(0, 0.265, 0.008);
    const bill = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.24, 0.022, 14, 1, false, -0.8, 1.6), visorMat);
    bill.scale.set(1.05, 1, 1.1);
    bill.position.set(0, 0.255, 0.085);
    bill.rotation.x = 0.16;
    bill.castShadow = true;
    head.add(band, bill);

    // Field research clipboard
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.028, 0.27), makeMat(0xc49a6c, 0.78));
    pad.position.set(0, -0.39, 0.16);
    const paper = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.014, 0.23), makeMat(0xffffff, 0.85));
    paper.position.set(0, -0.37, 0.16);
    rightArm.add(pad, paper);
  } else if (variant === 'raka') {
    // Barista full cream bib apron + neck strap + front pocket + collar
    const bib = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.055), creamMat);
    bib.position.set(0, 0.78, 0.135);
    const lowerApron = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.05), creamMat);
    lowerApron.position.set(0, 0.56, 0.135);
    const neckLoop = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.015, 6, 14), creamMat);
    neckLoop.rotation.x = Math.PI / 2.2;
    neckLoop.position.set(0, 1.04, 0.025);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.02), makeMat(0xeadbc4, 0.8));
    pocket.position.set(0, 0.68, 0.168);
    body.add(bib, lowerApron, neckLoop, pocket);

    // Cream barista newsboy cap with small brim
    const capGroup = new THREE.Group();
    capGroup.position.set(0, 0.335, -0.02);
    capGroup.rotation.x = -0.14;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.245, 16, 10), creamMat);
    crown.scale.set(1.02, 0.56, 1.06);
    crown.position.y = 0.06;
    crown.castShadow = true;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.024, 14, 1, false, -0.75, 1.5), makeMat(0xeadbc4, 0.7));
    brim.position.set(0, 0.0, 0.11);
    brim.rotation.x = 0.18;
    capGroup.add(crown, brim);
    head.add(capGroup);

    // Ceramic coffee mug in right hand
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.13, 10), makeMat(0xfff8ec, 0.45));
    mug.position.set(0, -0.37, 0.12);
    const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.015, 10), makeMat(0x52301a, 0.3));
    coffee.position.set(0, -0.305, 0.12);
    rightArm.add(mug, coffee);
  } else if (variant === 'dewi') {
    // Double-breasted white chef coat + coral buttons + red neckerchief!
    const coralMat = makeMat(0xe85d75, 0.65);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.026, 6, 14), coralMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.scale.set(1.02, 0.86, 1.0);
    scarf.position.set(0, 1.065, 0.012);
    const scarfKnot = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.095, 0.03), coralMat);
    scarfKnot.position.set(0, 0.99, 0.135);
    scarfKnot.rotation.z = 0.2;
    body.add(scarf, scarfKnot);

    for (let row = 0; row < 3; row++) {
      [-0.052, 0.052].forEach((bx) => {
        const btn = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), coralMat);
        btn.position.set(bx, 0.96 - row * 0.08, 0.145);
        body.add(btn);
      });
    }

    const waistTie = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.16, 0.05, 16), creamMat);
    waistTie.scale.set(1.0, 1.0, 0.78);
    waistTie.position.y = 0.77;
    body.add(waistTie);

    // Tall puffy pleated chef toque hat!
    const toqueGroup = new THREE.Group();
    toqueGroup.position.set(0, 0.34, -0.02);
    toqueGroup.rotation.x = -0.1;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.225, 0.13, 16), makeMat(0xffffff, 0.72));
    band.position.y = 0.05;
    band.castShadow = true;
    toqueGroup.add(band);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), makeMat(0xffffff, 0.72));
      lobe.position.set(Math.cos(a) * 0.095, 0.18, Math.sin(a) * 0.095);
      lobe.castShadow = true;
      toqueGroup.add(lobe);
    }
    const topPuff = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), makeMat(0xffffff, 0.72));
    topPuff.scale.set(1.0, 0.7, 1.0);
    topPuff.position.y = 0.22;
    toqueGroup.add(topPuff);
    head.add(toqueGroup);

    // Wooden cooking spoon
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 6), makeMat(0xb0723b, 0.75));
    stem.position.set(0, -0.32, 0.12);
    stem.rotation.x = -0.45;
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), makeMat(0xc98a4b, 0.72));
    bowl.scale.set(0.88, 1.15, 0.42);
    bowl.position.set(0, -0.14, 0.21);
    rightArm.add(stem, bowl);
  } else if (variant === 'nando') {
    // Sea Captain coat: cream shirt V-neck, double gold buttons, shoulder epaulets & gold cuff stripes
    const shirtV = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.18, 0.055), makeMat(0xf8fbff, 0.72));
    shirtV.position.set(0, 1.0, 0.135);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.18, 0.055, 16), makeMat(0x1a2630, 0.65));
    belt.scale.set(1.0, 1.0, 0.74);
    belt.position.y = 0.73;
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.058, 0.028), goldMat);
    buckle.position.set(0, 0.73, 0.14);
    body.add(shirtV, belt, buckle);

    for (let row = 0; row < 3; row++) {
      [-0.06, 0.06].forEach((bx) => {
        const btn = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), goldMat);
        btn.position.set(bx, 0.94 - row * 0.08, 0.156);
        body.add(btn);
      });
    }

    [-1, 1].forEach((side) => {
      const epaulet = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.032, 0.082), goldMat);
      epaulet.position.set(side * 0.195, 1.068, 0.005);
      epaulet.rotation.z = side * -0.18;
      body.add(epaulet);
    });

    // Peaked white & gold Sea Captain cap with dark visor + golden anchor badge
    const capGroup = new THREE.Group();
    capGroup.position.set(0, 0.34, -0.02);
    capGroup.rotation.x = -0.1;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.228, 0.224, 0.075, 16), makeMat(0x1e2b36, 0.6));
    band.position.y = 0.02;
    const topDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.278, 0.228, 0.1, 18), makeMat(0xf8fbff, 0.62));
    topDisk.position.y = 0.098;
    topDisk.castShadow = true;
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.026, 14, 1, false, -0.82, 1.64), makeMat(0x141d24, 0.35, 0.25));
    visor.scale.set(1.05, 1, 1.16);
    visor.position.set(0, -0.018, 0.11);
    visor.rotation.x = 0.18;
    const badge = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), goldMat);
    badge.position.set(0, 0.085, 0.242);
    capGroup.add(band, topDisk, visor, badge);
    head.add(capGroup);

    // Wooden boat oar
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.72, 6), makeMat(0x8f5d32, 0.8));
    pole.position.set(0, -0.26, 0.12);
    pole.rotation.x = -0.2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.28, 0.036), makeMat(0xd9a76a, 0.74));
    blade.position.set(0, -0.58, 0.18);
    rightArm.add(pole, blade);
  }

  const tag = { kind: 'npc', npcId: variant };
  root.userData = tag;
  root.traverse((o) => {
    o.userData = tag;
  });

  const seed =
    variant === 'budi' ? 1.5 : variant === 'maya' ? 3.1 : variant === 'dewi' ? 2.2 : variant === 'nando' ? 5.4 : 4.7;
  const speed =
    variant === 'budi' ? 2.55 : variant === 'maya' ? 2.4 : variant === 'dewi' ? 2.3 : variant === 'nando' ? 2.15 : 2.25;
  return attachNpcBehavior(base, rightArm, leftArm, speed, seed, variant);
}
