import * as THREE from 'three';

/**
 * Shared procedural low-poly 3D architecture & foliage kit
 * crafted for a cohesive stylized tropical look (Coral Island / Harvest Moon feel)
 * with zero external model downloads.
 */

export function createRoundedIslandShape(halfW: number, halfD: number, radius: number): THREE.Shape {
  const r = Math.min(radius, halfW * 0.9, halfD * 0.9);
  const s = new THREE.Shape();
  s.moveTo(-halfW + r, -halfD);
  s.lineTo(halfW - r, -halfD);
  s.quadraticCurveTo(halfW, -halfD, halfW, -halfD + r);
  s.lineTo(halfW, halfD - r);
  s.quadraticCurveTo(halfW, halfD, halfW - r, halfD);
  s.lineTo(-halfW + r, halfD);
  s.quadraticCurveTo(-halfW, halfD, -halfW, halfD - r);
  s.lineTo(-halfW, -halfD + r);
  s.quadraticCurveTo(-halfW, -halfD, -halfW + r, -halfD);
  return s;
}

export function createIslandSlab(
  halfW: number,
  halfD: number,
  radius: number,
  height: number,
  mat: THREE.Material
): THREE.Mesh {
  const shape = createRoundedIslandShape(halfW, halfD, radius);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.16,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.rotateX(Math.PI / 2);
  // Shift UVs to world-scale tiling so textures don't stretch
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) * 0.11, pos.getZ(i) * 0.11);
  }
  uv.needsUpdate = true;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return mesh;
}

export function createFoamBorder(halfW: number, halfD: number, radius: number, thickness: number): THREE.Mesh {
  const outer = createRoundedIslandShape(halfW + thickness, halfD + thickness, radius + thickness * 0.8);
  const inner = createRoundedIslandShape(halfW - 0.15, halfD - 0.15, Math.max(0.5, radius - 0.15));
  outer.holes.push(inner);
  const geo = new THREE.ShapeGeometry(outer, 16);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ color: 0xe6fbff, transparent: true, opacity: 0.62, side: THREE.DoubleSide })
  );
  return mesh;
}

/**
 * True pitched gable roof with overhanging eaves, fascia beams, and ridge cap.
 */
export function createPitchedRoof(
  width: number,
  depth: number,
  height: number,
  overhang: number,
  roofMat: THREE.Material,
  trimMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const rw = width / 2 + overhang;
  const rd = depth + overhang * 2;

  // Extruded triangular gable prism running along Z (Wait: ridge runs along X so front & back have wide sloping eaves!)
  const slopeShape = new THREE.Shape();
  const halfD = rd / 2;
  slopeShape.moveTo(-halfD, 0);
  slopeShape.lineTo(0, height);
  slopeShape.lineTo(halfD, 0);
  slopeShape.lineTo(halfD - 0.22, -0.06);
  slopeShape.lineTo(0, height - 0.22);
  slopeShape.lineTo(-halfD + 0.22, -0.06);
  slopeShape.closePath();

  const totalW = rw * 2;
  const roofGeo = new THREE.ExtrudeGeometry(slopeShape, {
    depth: totalW,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 1,
  });
  // Extrude runs along Z; rotate so ridge runs along X axis
  roofGeo.translate(0, 0, -totalW / 2);
  roofGeo.rotateY(Math.PI / 2);
  // Tile-friendly UVs along roof slope
  const pos = roofGeo.attributes.position as THREE.BufferAttribute;
  const uv = roofGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) * 0.28, (pos.getY(i) + Math.abs(pos.getZ(i))) * 0.35);
  }
  uv.needsUpdate = true;

  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  g.add(roofMesh);

  // Ridge beam cap running across the top peak
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(totalW + 0.22, 0.2, 0.26), trimMat);
  ridge.position.y = height + 0.02;
  ridge.castShadow = true;
  g.add(ridge);

  // Eave fascia trim boards on both front and back bottom edges
  [-halfD, halfD].forEach((ez) => {
    const eave = new THREE.Mesh(new THREE.BoxGeometry(totalW + 0.14, 0.16, 0.12), trimMat);
    eave.position.set(0, -0.02, ez);
    g.add(eave);
  });

  // Solid triangular gable infill walls under left and right sides so roof isn't hollow
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-depth / 2, -0.05);
  gableShape.lineTo(0, height - 0.12);
  gableShape.lineTo(depth / 2, -0.05);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: width - 0.06, bevelEnabled: false });
  gableGeo.translate(0, 0, -(width - 0.06) / 2);
  gableGeo.rotateY(Math.PI / 2);
  const gableFill = new THREE.Mesh(gableGeo, trimMat);
  gableFill.castShadow = true;
  g.add(gableFill);

  return g;
}

/**
 * Classic Harvest Moon gambrel barn roof (double-slope curved barn silhouette!).
 */
export function createGambrelRoof(
  width: number,
  depth: number,
  height: number,
  overhang: number,
  roofMat: THREE.Material,
  trimMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const hd = depth / 2 + overhang;
  const s = new THREE.Shape();
  s.moveTo(-hd, 0);
  s.lineTo(-hd * 0.62, height * 0.64);
  s.lineTo(0, height);
  s.lineTo(hd * 0.62, height * 0.64);
  s.lineTo(hd, 0);
  s.closePath();

  const len = width + overhang * 2;
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: len,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -len / 2);
  geo.rotateY(Math.PI / 2);
  const roof = new THREE.Mesh(geo, roofMat);
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(len + 0.18, 0.18, 0.24), trimMat);
  ridge.position.y = height + 0.02;
  g.add(ridge);

  return g;
}

export function createWindowWithShutters(
  w: number,
  h: number,
  glassMat: THREE.Material,
  trimMat: THREE.Material,
  shutterColor: number,
  withFlowerBox = false
): THREE.Group {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.12), trimMat);
  const pane = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.15), glassMat);
  const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.06, h + 0.04, 0.18), trimMat);
  const mullionH = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.06, 0.18), trimMat);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, 0.1, 0.24), trimMat);
  sill.position.set(0, -h / 2 - 0.07, 0.06);
  g.add(frame, pane, mullionV, mullionH, sill);

  const shutterMat = new THREE.MeshStandardMaterial({ color: shutterColor, roughness: 0.72 });
  [-1, 1].forEach((dir) => {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, h + 0.08, 0.08), shutterMat);
    sh.position.set(dir * (w / 2 + w * 0.22 + 0.04), 0, 0.03);
    g.add(sh);
  });

  if (withFlowerBox) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.22, 0.28), trimMat);
    box.position.set(0, -h / 2 - 0.22, 0.1);
    g.add(box);
    const cols = [0xff6b81, 0xffd166, 0xff9f43];
    for (let i = -1; i <= 1; i++) {
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 6, 6),
        new THREE.MeshStandardMaterial({ color: 0x45a34e, roughness: 0.85 })
      );
      leaf.position.set(i * (w * 0.3), -h / 2 - 0.08, 0.12);
      const bloom = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 6, 6),
        new THREE.MeshStandardMaterial({ color: cols[i + 1], roughness: 0.5 })
      );
      bloom.position.set(i * (w * 0.3), -h / 2 - 0.01, 0.15);
      g.add(leaf, bloom);
    }
  }
  return g;
}

export function createTownHouse(opts: {
  w: number;
  h: number;
  d: number;
  wallColor: number;
  roofColor: number;
  shutterColor: number;
  doorColor: number;
  trimMat: THREE.Material;
  winMat: THREE.Material;
  roofTex?: THREE.Texture;
  withFlowerBoxes?: boolean;
  withSideWindows?: boolean;
}): THREE.Group {
  const g = new THREE.Group();
  const { w, h, d, wallColor, roofColor, shutterColor, doorColor, trimMat, winMat, roofTex } = opts;

  // Raised stone plinth foundation
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.24, 0.36, d + 0.24),
    new THREE.MeshStandardMaterial({ color: 0xa49e93, roughness: 0.92 })
  );
  plinth.position.y = 0.18;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);

  // Main plastered walls
  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.82 })
  );
  walls.position.y = 0.34 + h / 2;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  // Corner timber framing beams + belt rail
  [-w / 2, w / 2].forEach((cx) => {
    [-d / 2, d / 2].forEach((cz) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, h + 0.08, 0.24), trimMat);
      post.position.set(cx, 0.34 + h / 2, cz);
      post.castShadow = true;
      g.add(post);
    });
  });
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, 0.16, d + 0.22), trimMat);
  topTrim.position.y = 0.34 + h;
  g.add(topTrim);

  // Pitched gable roof with overhanging eaves
  const roofMat = roofTex
    ? new THREE.MeshStandardMaterial({ map: roofTex, color: roofColor, roughness: 0.72 })
    : new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.72 });
  const roof = createPitchedRoof(w, d, 1.85, 0.45, roofMat, trimMat);
  roof.position.y = 0.34 + h + 0.04;
  g.add(roof);

  // Front Door + frame + step + handle
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.24, 1.76, 0.14), trimMat);
  doorFrame.position.set(0, 0.34 + 0.88, d / 2 + 0.04);
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.02, 1.62, 0.16),
    new THREE.MeshStandardMaterial({ color: doorColor, roughness: 0.65 })
  );
  door.position.set(0, 0.34 + 0.82, d / 2 + 0.05);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xf4c542, metalness: 0.65, roughness: 0.25 })
  );
  knob.position.set(0.32, 0.34 + 0.78, d / 2 + 0.16);
  const step = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.2, 0.56),
    new THREE.MeshStandardMaterial({ color: 0xbfb7a8, roughness: 0.9 })
  );
  step.position.set(0, 0.1, d / 2 + 0.28);
  step.receiveShadow = true;
  g.add(doorFrame, door, knob, step);

  // Windows with cross mullions & shutters
  [-w * 0.31, w * 0.31].forEach((wx) => {
    const win = createWindowWithShutters(0.76, 0.72, winMat, trimMat, shutterColor, opts.withFlowerBoxes);
    win.position.set(wx, 0.34 + h * 0.54, d / 2 + 0.05);
    g.add(win);
  });

  if (opts.withSideWindows) {
    [-1, 1].forEach((dir) => {
      const sw = createWindowWithShutters(0.72, 0.68, winMat, trimMat, shutterColor, false);
      sw.rotation.y = dir * (Math.PI / 2);
      sw.position.set(dir * (w / 2 + 0.05), 0.34 + h * 0.56, 0);
      g.add(sw);
    });
  }

  return g;
}

/**
 * Curved, lush tropical palm tree with arching drooping 3-segment fronds
 * (replaces stiff flat pinwheel triangles!).
 */
export function createLushPalm(
  scale = 1,
  lean = 0.32,
  sharedLeaf?: THREE.MeshStandardMaterial,
  sharedLeafLight?: THREE.MeshStandardMaterial
): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x9c6e44, roughness: 0.92 });
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x7d5533, roughness: 0.94 });
  const leafMat = sharedLeaf ?? new THREE.MeshStandardMaterial({ color: 0x3fa84e, roughness: 0.7, side: THREE.DoubleSide });
  const leafLightMat =
    sharedLeafLight ?? new THREE.MeshStandardMaterial({ color: 0x57bf58, roughness: 0.68, side: THREE.DoubleSide });
  const cocoMat = new THREE.MeshStandardMaterial({ color: 0x6b4523, roughness: 0.85 });

  // Flared root collar grounding the trunk cleanly
  const root = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.36, 9), ringMat);
  root.position.y = 0.16;
  root.receiveShadow = true;
  g.add(root);

  let cx = 0;
  let cy = 0.28;
  const segs = 7;
  for (let i = 0; i < segs; i++) {
    const t = i / segs;
    const rBot = 0.29 - t * 0.11;
    const rTop = 0.26 - t * 0.1;
    const h = 0.66;
    const tilt = lean * t * 1.15;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 8), i % 2 === 0 ? trunkMat : ringMat);
    seg.position.set(cx + Math.sin(tilt) * (h * 0.5), cy + Math.cos(tilt) * (h * 0.5), 0);
    seg.rotation.z = -tilt;
    seg.castShadow = true;
    g.add(seg);
    cx += Math.sin(tilt) * (h * 0.88);
    cy += Math.cos(tilt) * (h * 0.88);
  }

  const crown = new THREE.Group();
  crown.position.set(cx, cy, 0);
  g.add(crown);

  // Cluster of coconuts tucked right beneath the fronds
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3;
    const coco = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), cocoMat);
    coco.position.set(Math.cos(a) * 0.22, -0.14, Math.sin(a) * 0.22);
    coco.castShadow = true;
    crown.add(coco);
  }

  // 9 arching, drooping layered fronds
  const frondCount = 9;
  for (let i = 0; i < frondCount; i++) {
    const angle = (i / frondCount) * Math.PI * 2 + (i % 2) * 0.12;
    const isUpper = i % 3 === 0;
    const mat = i % 2 === 0 ? leafMat : leafLightMat;
    const pivot = new THREE.Group();
    pivot.rotation.y = angle;
    pivot.rotation.z = isUpper ? 0.28 : 0.05;

    // Curved 3-part drooping blade using flattened smooth ovals/blades
    const seg1 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 7, 5), mat);
    seg1.scale.set(1.75, 0.11, 0.72);
    seg1.position.set(0.62, 0.22, 0);
    seg1.rotation.z = 0.22;
    seg1.castShadow = true;

    const seg2 = new THREE.Mesh(new THREE.SphereGeometry(0.44, 7, 5), mat);
    seg2.scale.set(1.9, 0.1, 0.66);
    seg2.position.set(1.52, 0.16, 0);
    seg2.rotation.z = -0.34;
    seg2.castShadow = true;

    const seg3 = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.05, 5), mat);
    seg3.scale.set(1.0, 1.0, 0.16);
    seg3.position.set(2.38, -0.34, 0);
    seg3.rotation.z = -2.28;
    seg3.castShadow = true;

    pivot.add(seg1, seg2, seg3);
    crown.add(pivot);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Layered low-poly bush with vivid sculpted blossoms (never pale white spheres!).
 */
export function createLushFlowerBed(color: number, x: number, z: number, bushMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const puffs = [
    [0, 0.18, 0, 0.34],
    [-0.24, 0.14, 0.12, 0.24],
    [0.24, 0.15, -0.1, 0.25],
    [0.05, 0.14, 0.22, 0.21],
  ];
  for (const [px, py, pz, r] of puffs) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), bushMat);
    puff.scale.set(1.12, 0.72, 1.06);
    puff.position.set(px, py, pz);
    puff.castShadow = true;
    puff.receiveShadow = true;
    g.add(puff);
  }

  const petalMat = new THREE.MeshStandardMaterial({ color, roughness: 0.48 });
  const centerMat = new THREE.MeshStandardMaterial({ color: 0xffcf40, roughness: 0.4 });
  [
    [-0.14, 0.34, 0.1],
    [0.18, 0.31, -0.04],
    [0.02, 0.36, -0.18],
    [0.1, 0.28, 0.22],
  ].forEach(([fx, fy, fz]) => {
    const blossom = new THREE.Group();
    blossom.position.set(fx, fy, fz);
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      const pet = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 5), petalMat);
      pet.scale.set(1.2, 0.45, 0.85);
      pet.position.set(Math.cos(a) * 0.075, 0, Math.sin(a) * 0.075);
      pet.rotation.y = -a;
      blossom.add(pet);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), centerMat);
    core.position.y = 0.02;
    blossom.add(core);
    g.add(blossom);
  });

  g.position.set(x, 0, z);
  return g;
}

export function createAnvilOnStump(trimMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.42, 9), trimMat);
  stump.position.y = 0.21;
  stump.castShadow = true;
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x454f59, metalness: 0.72, roughness: 0.32 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.32), ironMat);
  base.position.y = 0.46;
  const waist = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.22), ironMat);
  waist.position.y = 0.6;
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.3), ironMat);
  top.position.set(-0.04, 0.74, 0);
  top.castShadow = true;
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 6), ironMat);
  horn.rotation.z = -Math.PI / 2;
  horn.position.set(0.46, 0.73, 0);
  g.add(stump, base, waist, top, horn);
  return g;
}

export function createProduceCrate(trimMat: THREE.Material, itemColor: number): THREE.Group {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.44, 0.56), trimMat);
  box.position.y = 0.22;
  box.castShadow = true;
  const rim = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.62), trimMat);
  rim.position.y = 0.42;
  g.add(box, rim);
  const itemMat = new THREE.MeshStandardMaterial({ color: itemColor, roughness: 0.45 });
  [
    [-0.22, 0.5, -0.08], [0.02, 0.52, 0.04], [0.24, 0.5, -0.06], [-0.08, 0.5, 0.12],
  ].forEach(([ix, iy, iz]) => {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 7), itemMat);
    f.position.set(ix, iy, iz);
    f.castShadow = true;
    g.add(f);
  });
  return g;
}

export function createSculptedMineArch(
  trimMat: THREE.Material,
  bulbMat: THREE.Material,
  bushMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const rockDark = new THREE.MeshStandardMaterial({ color: 0x5c6470, roughness: 0.94 });
  const rockMid = new THREE.MeshStandardMaterial({ color: 0x727b88, roughness: 0.92 });
  const crysMat = new THREE.MeshStandardMaterial({
    color: 0x62f5e6,
    emissive: 0x1ca3a8,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });

  // Layered stepped cliff cluster (replaces single smooth blob!)
  const rocks: [number, number, number, number, number, number, number, THREE.Material][] = [
    [0, 2.2, -1.0, 2.1, 1.3, 1.1, 1.5, rockMid],
    [-2.1, 1.5, -0.7, 1.5, 1.2, 1.0, 1.2, rockDark],
    [2.1, 1.6, -0.75, 1.6, 1.3, 1.0, 1.15, rockDark],
    [-3.1, 0.9, -0.1, 1.1, 0.9, 0.9, 1.0, rockMid],
    [3.0, 0.85, -0.05, 1.1, 0.85, 0.9, 1.0, rockMid],
    [-1.4, 2.9, -1.1, 1.0, 0.85, 0.9, 1.0, rockMid],
    [1.35, 3.0, -1.15, 1.1, 0.9, 0.9, 1.0, rockDark],
  ];
  for (const [x, y, z, sx, sy, sz, r, m] of rocks) {
    const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), m);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
  }

  // Grassy moss cap crowning the cliff
  const mossCap = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 1), bushMat);
  mossCap.scale.set(1.85, 0.34, 0.95);
  mossCap.position.set(0, 3.55, -0.95);
  mossCap.receiveShadow = true;
  g.add(mossCap);

  // Dark cave tunnel mouth
  const tunnel = new THREE.Mesh(new THREE.BoxGeometry(2.05, 2.15, 1.4), new THREE.MeshStandardMaterial({ color: 0x151922 }));
  tunnel.position.set(0, 1.06, 0.55);
  g.add(tunnel);

  // Heavy timber portal posts, crossbeam & corner braces
  [-1.08, 1.08].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.35, 0.28), trimMat);
    post.position.set(px, 1.16, 1.32);
    post.castShadow = true;
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.16, 0.18), trimMat);
    brace.position.set(px * 0.72, 1.98, 1.32);
    brace.rotation.z = px < 0 ? 0.7 : -0.7;
    g.add(post, brace);
  });
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.32, 0.36), trimMat);
  topBeam.position.set(0, 2.32, 1.32);
  topBeam.castShadow = true;
  g.add(topBeam);

  // Short wooden mine sleepers & steel rails emerging slightly
  const railMat = new THREE.MeshStandardMaterial({ color: 0x7d8b99, metalness: 0.75, roughness: 0.35 });
  [-0.44, 0.44].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 1.3), railMat);
    rail.position.set(rx, 0.05, 1.6);
    g.add(rail);
  });
  [1.2, 1.6, 2.0].forEach((rz) => {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.05, 0.14), trimMat);
    tie.position.set(0, 0.025, rz);
    g.add(tie);
  });

  // Glowing lantern & flanking turquoise crystal clusters
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), bulbMat);
  lantern.position.set(-1.12, 2.34, 1.54);
  const crys1 = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.85, 5), crysMat);
  crys1.position.set(1.55, 0.45, 1.3);
  crys1.rotation.z = -0.22;
  const crys2 = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.56, 5), crysMat);
  crys2.position.set(1.88, 0.3, 1.48);
  crys2.rotation.z = 0.28;
  g.add(lantern, crys1, crys2);

  return g;
}

export function createSculptedFountain(): { group: THREE.Group; drops: THREE.Mesh[] } {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe3dcd0, roughness: 0.78 });
  const stoneDark = new THREE.MeshStandardMaterial({ color: 0xc2b9aa, roughness: 0.85 });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x35cae3,
    roughness: 0.14,
    metalness: 0.12,
    transparent: true,
    opacity: 0.9,
  });

  // Stepped octagonal stone apron
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.96, 2.08, 0.16, 16), stoneDark);
  base.position.y = 0.08;
  base.receiveShadow = true;
  group.add(base);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.24, 10, 24), stoneMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.36;
  rim.castShadow = true;
  rim.receiveShadow = true;
  group.add(rim);

  const basinWater = new THREE.Mesh(new THREE.CircleGeometry(1.56, 24), waterMat);
  basinWater.rotation.x = -Math.PI / 2;
  basinWater.position.y = 0.38;
  group.add(basinWater);

  // Tiered carved pedestal & scalloped bowl
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 1.05, 12), stoneMat);
  pillar.position.y = 0.65;
  pillar.castShadow = true;
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.24, 0.28, 14), stoneMat);
  bowl.position.y = 1.18;
  bowl.castShadow = true;
  const bowlWater = new THREE.Mesh(new THREE.CircleGeometry(0.66, 14), waterMat);
  bowlWater.rotation.x = -Math.PI / 2;
  bowlWater.position.y = 1.33;
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.52, 8), stoneDark);
  finial.position.y = 1.56;
  group.add(pillar, bowl, bowlWater, finial);

  // Graceful translucent turquoise water arcs (TubeGeometry instead of floating grey dots!)
  const arcMat = new THREE.MeshBasicMaterial({ color: 0xcff8ff, transparent: true, opacity: 0.7 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(Math.cos(a) * 0.24, 1.48, Math.sin(a) * 0.24),
      new THREE.Vector3(Math.cos(a) * 0.85, 1.88, Math.sin(a) * 0.85),
      new THREE.Vector3(Math.cos(a) * 1.18, 0.4, Math.sin(a) * 1.18)
    );
    const arc = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.032, 5, false), arcMat);
    group.add(arc);
  }

  // Subtle shimmering splash droplets near water surface
  const drops: THREE.Mesh[] = [];
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xe6fcff, transparent: true, opacity: 0.78 });
  for (let i = 0; i < 6; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), dropMat);
    group.add(drop);
    drops.push(drop);
  }

  return { group, drops };
}
