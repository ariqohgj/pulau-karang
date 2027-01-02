import * as THREE from 'three';
import type { TextureBundle } from './textures';

/**
 * Shared procedural 3D modeling & stylized cartoon PBR kit
 * crafted for a cohesive vibrant tropical diorama look (Coral Island / Animal Crossing feel)
 * using 100% procedural geometries (Extrude, Lathe, Tube, curved meshes, organic boulders)
 * and procedural PBR normal/roughness materials.
 */

// ─── Procedural Geometry Builders ─────────────────────────────────────────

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

/**
 * Chunky cartoon beveled block (ExtrudeGeometry with rounded corners & world-scale triplanar UVs)
 * so buildings, plinths, timber beams, and crates catch warm rim light instead of sharp razor edges.
 */
export function createBeveledBoxGeometry(
  w: number,
  h: number,
  d: number,
  bevel = 0.045,
  uvScale = 0.35
): THREE.BufferGeometry {
  const b = Math.min(bevel, w * 0.2, h * 0.2, d * 0.2);
  const hw = Math.max(0.01, w / 2 - b);
  const hh = Math.max(0.01, h / 2 - b);
  const innerD = Math.max(0.01, d - b * 2);

  const s = createRoundedIslandShape(hw, hh, Math.min(b * 1.4, hw * 0.8, hh * 0.8));
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: innerD,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 5,
  });
  geo.translate(0, 0, -innerD / 2);
  geo.computeVertexNormals();

  // Triplanar box UVs so plaster/wood/stone PBR textures never stretch on sides
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const nrm = geo.attributes.normal as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(nrm.getX(i));
    const ny = Math.abs(nrm.getY(i));
    const nz = Math.abs(nrm.getZ(i));
    if (ny >= nx && ny >= nz) {
      uv.setXY(i, x * uvScale, z * uvScale);
    } else if (nx >= nz) {
      uv.setXY(i, z * uvScale, y * uvScale);
    } else {
      uv.setXY(i, x * uvScale, y * uvScale);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Deterministic sculpted organic cartoon boulder with smooth vertex displacement
 * and clean spherical UVs for stone PBR normal & roughness maps.
 */
export function createOrganicRockGeometry(
  radius = 1,
  detail = 1,
  seed = 1,
  flatness = 0.82
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const s1 = seed * 1.37 + 0.5;
  const s2 = seed * 2.19 + 1.7;
  const s3 = seed * 3.11 + 2.9;

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const len = Math.hypot(vx, vy, vz) || 1;
    const nx = vx / len;
    const ny = vy / len;
    const nz = vz / len;

    // Smooth cartoon sculptural lobes (consistent across shared positions = zero cracks)
    const n1 = Math.sin(nx * 2.7 + s1) * Math.cos(ny * 2.3 + s2) * Math.sin(nz * 2.9 + s3);
    const n2 = Math.cos((nx - nz) * 4.2 + s2) * Math.sin((ny + nx) * 3.8 + s1) * 0.45;
    const disp = 1 + n1 * 0.19 + n2 * 0.09;

    let x = vx * disp;
    let y = vy * disp * flatness;
    let z = vz * disp;
    // Gently flatten underside so rocks sit solidly on ground
    if (y < -radius * 0.35 * flatness) {
      y = -radius * 0.35 * flatness + (y + radius * 0.35 * flatness) * 0.35;
    }
    pos.setXYZ(i, x, y, z);

    // Seamless spherical UVs
    const u = 0.5 + Math.atan2(nz, nx) / (Math.PI * 2);
    const v = 0.5 - Math.asin(Math.max(-1, Math.min(1, ny))) / Math.PI;
    uv.setXY(i, u * 2, v * 2);
  }
  pos.needsUpdate = true;
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Turned coastal veranda column via LatheGeometry (plinth + tapered shaft + collar rings + capital).
 */
export function createLathedColumnGeometry(rBot = 0.12, rTop = 0.095, height = 2.0): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(rBot * 1.32, 0),
    new THREE.Vector2(rBot * 1.32, height * 0.07),
    new THREE.Vector2(rBot * 1.12, height * 0.11),
    new THREE.Vector2(rBot * 0.96, height * 0.14),
    new THREE.Vector2(rBot * 1.03, height * 0.42), // gentle entasis swell
    new THREE.Vector2(rTop * 0.96, height * 0.84),
    new THREE.Vector2(rTop * 1.18, height * 0.88),
    new THREE.Vector2(rTop * 1.02, height * 0.92),
    new THREE.Vector2(rTop * 1.35, height * 0.96),
    new THREE.Vector2(rTop * 1.35, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 12);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted 3D arched tropical palm frond with V-ribbed center midrib,
 * graceful parabolic droop, and stylized serrated leaflet taper.
 */
let cachedFrondGeo: THREE.BufferGeometry | null = null;
export function createCurvedFrondGeometry(): THREE.BufferGeometry {
  if (cachedFrondGeo) return cachedFrondGeo;

  const segs = 12;
  const length = 2.85;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = t * length;
    // Graceful cartoon tropical arch: rises near stem, then sweeps downward to tip
    const archY = Math.sin(t * Math.PI * 0.84) * 0.54 - t * t * 0.78;
    // Wide lush mid-blade tapering sharply at tip & base, with subtle cartoon serration notches
    const env = Math.sin(Math.pow(t, 0.78) * Math.PI);
    const notch = i > 0 && i < segs ? (i % 2 === 0 ? 1.05 : 0.84) : 1;
    const halfW = (0.07 + env * 0.44) * notch;
    const vFold = env * 0.12; // V-ridge midrib height for lush 3D catchlight

    // 3 vertices across width: left edge, center midrib peak, right edge
    positions.push(
      x, archY - vFold * 0.65, -halfW,
      x, archY + vFold * 0.55, 0,
      x, archY - vFold * 0.65, halfW
    );
    uvs.push(
      t, 0,
      t, 0.5,
      t, 1
    );

    if (i < segs) {
      const a = i * 3;
      const b = (i + 1) * 3;
      // Left strip
      indices.push(a, a + 1, b);
      indices.push(a + 1, b + 1, b);
      // Right strip
      indices.push(a + 1, a + 2, b + 1);
      indices.push(a + 2, b + 2, b + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  cachedFrondGeo = geo;
  return geo;
}

/**
 * Curved striped shop canopy with scalloped valance skirt (replaces flat awning box!).
 */
export function createCurvedAwningGroup(
  width: number,
  depth: number,
  awningMat: THREE.Material,
  trimMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const segsU = 16;
  const segsV = 8;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segsV; iv++) {
    const v = iv / segsV; // 0 = wall top, 1 = front lip
    const z = v * depth;
    // Convex cozy cafe awning curve
    const y = Math.cos(v * Math.PI * 0.48) * 0.58 - 0.58;
    for (let iu = 0; iu <= segsU; iu++) {
      const u = iu / segsU;
      const x = (u - 0.5) * width;
      positions.push(x, y, z);
      uvs.push(u * 2.5, v);
    }
  }
  const stride = segsU + 1;
  for (let iv = 0; iv < segsV; iv++) {
    for (let iu = 0; iu < segsU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }
  const canopyGeo = new THREE.BufferGeometry();
  canopyGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  canopyGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  canopyGeo.setIndex(indices);
  canopyGeo.computeVertexNormals();

  const canopy = new THREE.Mesh(canopyGeo, awningMat);
  canopy.castShadow = true;
  canopy.receiveShadow = true;
  g.add(canopy);

  // Scalloped hanging valance along front edge
  const scallops = Math.max(5, Math.round(width * 2.2));
  const valShape = new THREE.Shape();
  valShape.moveTo(-width / 2, 0.02);
  valShape.lineTo(width / 2, 0.02);
  valShape.lineTo(width / 2, -0.14);
  const sw = width / scallops;
  for (let i = scallops - 1; i >= 0; i--) {
    const x1 = -width / 2 + (i + 1) * sw;
    const x0 = -width / 2 + i * sw;
    const xm = (x0 + x1) * 0.5;
    valShape.quadraticCurveTo(xm, -0.28, x0, -0.14);
  }
  valShape.closePath();
  const valGeo = new THREE.ShapeGeometry(valShape, 6);
  const vPos = valGeo.attributes.position as THREE.BufferAttribute;
  const vUv = valGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < vPos.count; i++) {
    vUv.setXY(i, (vPos.getX(i) / width + 0.5) * 2.5, 0.9);
  }
  vUv.needsUpdate = true;
  const valance = new THREE.Mesh(valGeo, awningMat);
  valance.position.set(0, -0.58, depth);
  valance.castShadow = true;
  g.add(valance);

  // Supporting timber bracket bars underneath
  [-width * 0.44, width * 0.44].forEach((bx) => {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, depth * 1.04, 6), trimMat);
    rod.rotation.x = Math.PI / 2 + 0.36;
    rod.position.set(bx, -0.32, depth * 0.48);
    g.add(rod);
  });

  return g;
}

// ─── Stylized Cartoon PBR Material Helpers ────────────────────────────────

export function makeCartoonPlasterMat(color: number, textures?: TextureBundle): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    map: textures?.plaster ?? null,
    normalMap: textures?.plasterNormal ?? null,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: textures?.plasterRough ?? null,
    roughness: 0.88,
    metalness: 0.0,
  });
}

export function makeCartoonStoneMat(color: number, textures?: TextureBundle): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    map: textures?.stone ?? null,
    normalMap: textures?.stoneNormal ?? null,
    normalScale: new THREE.Vector2(0.72, 0.72),
    roughnessMap: textures?.stoneRough ?? null,
    roughness: 0.9,
    metalness: 0.02,
  });
}

export function makeCartoonRoofMat(
  color: number,
  roofTex?: THREE.Texture,
  textures?: TextureBundle
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    map: roofTex ?? textures?.roofNeutral ?? null,
    normalMap: textures?.roofNormal ?? null,
    normalScale: new THREE.Vector2(0.78, 0.78),
    roughnessMap: textures?.roofRough ?? null,
    roughness: 0.7,
    metalness: 0.02,
    clearcoat: 0.34,
    clearcoatRoughness: 0.36,
  });
}

export function makeCartoonDoorMat(color: number, textures?: TextureBundle): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    map: textures?.wood ?? null,
    normalMap: textures?.woodNormal ?? null,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughness: 0.44,
    metalness: 0.02,
    clearcoat: 0.36,
    clearcoatRoughness: 0.32,
  });
}

// ─── Island Slabs & Shoreline ─────────────────────────────────────────────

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
    bevelThickness: 0.16,
    bevelSize: 0.18,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geo.rotateX(Math.PI / 2);
  // Shift UVs to world-scale tiling so PBR albedo/normal/roughness maps don't stretch
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) * 0.11, pos.getZ(i) * 0.11);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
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
    new THREE.MeshBasicMaterial({ color: 0xe8fcff, transparent: true, opacity: 0.64, side: THREE.DoubleSide })
  );
  return mesh;
}

// ─── Procedural Roofs & Architecture ──────────────────────────────────────

/**
 * True pitched gable roof with overhanging eaves, beveled fascia beams, and ridge cap.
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
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  roofGeo.translate(0, 0, -totalW / 2);
  roofGeo.rotateY(Math.PI / 2);
  const pos = roofGeo.attributes.position as THREE.BufferAttribute;
  const uv = roofGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) * 0.28, (pos.getY(i) + Math.abs(pos.getZ(i))) * 0.35);
  }
  uv.needsUpdate = true;
  roofGeo.computeVertexNormals();

  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  g.add(roofMesh);

  // Rounded ridge cap beam running across peak
  const ridge = new THREE.Mesh(createBeveledBoxGeometry(totalW + 0.24, 0.22, 0.28, 0.045), trimMat);
  ridge.position.y = height + 0.02;
  ridge.castShadow = true;
  g.add(ridge);

  // Eave fascia trim boards on front & back bottom edges
  [-halfD, halfD].forEach((ez) => {
    const eave = new THREE.Mesh(createBeveledBoxGeometry(totalW + 0.16, 0.16, 0.13, 0.03), trimMat);
    eave.position.set(0, -0.02, ez);
    g.add(eave);
  });

  // Solid triangular gable infill walls under left & right sides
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
 * Classic Harvest Moon gambrel barn roof (double-slope curved barn silhouette with tile UVs!).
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
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -len / 2);
  geo.rotateY(Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) * 0.28, (pos.getY(i) + Math.abs(pos.getZ(i))) * 0.34);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();

  const roof = new THREE.Mesh(geo, roofMat);
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  const ridge = new THREE.Mesh(createBeveledBoxGeometry(len + 0.2, 0.2, 0.26, 0.04), trimMat);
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
  withFlowerBox = false,
  textures?: TextureBundle
): THREE.Group {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(createBeveledBoxGeometry(w + 0.16, h + 0.16, 0.13, 0.025), trimMat);
  const pane = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.15), glassMat);
  const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.06, h + 0.04, 0.18), trimMat);
  const mullionH = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.06, 0.18), trimMat);
  const sill = new THREE.Mesh(createBeveledBoxGeometry(w + 0.28, 0.11, 0.24, 0.025), trimMat);
  sill.position.set(0, -h / 2 - 0.07, 0.06);
  g.add(frame, pane, mullionV, mullionH, sill);

  const shutterMat = new THREE.MeshStandardMaterial({
    color: shutterColor,
    map: textures?.wood ?? null,
    normalMap: textures?.woodNormal ?? null,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.65,
  });
  [-1, 1].forEach((dir) => {
    const sh = new THREE.Mesh(createBeveledBoxGeometry(w * 0.34, h + 0.08, 0.08, 0.018), shutterMat);
    sh.position.set(dir * (w / 2 + w * 0.22 + 0.04), 0, 0.03);
    g.add(sh);
  });

  if (withFlowerBox) {
    const box = new THREE.Mesh(createBeveledBoxGeometry(w + 0.18, 0.22, 0.28, 0.025), trimMat);
    box.position.set(0, -h / 2 - 0.22, 0.1);
    g.add(box);
    const cols = [0xff6b81, 0xffd166, 0xff9f43];
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0x45a84e,
      normalMap: textures?.foliageNormal ?? null,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.78,
    });
    for (let i = -1; i <= 1; i++) {
      const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 1), leafMat);
      leaf.position.set(i * (w * 0.3), -h / 2 - 0.08, 0.12);
      const bloom = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 8, 6),
        new THREE.MeshPhysicalMaterial({ color: cols[i + 1], roughness: 0.38, clearcoat: 0.25 })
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
  textures?: TextureBundle;
  withFlowerBoxes?: boolean;
  withSideWindows?: boolean;
}): THREE.Group {
  const g = new THREE.Group();
  const { w, h, d, wallColor, roofColor, shutterColor, doorColor, trimMat, winMat, roofTex, textures } = opts;

  // Beveled stone plinth foundation with PBR stone normal/roughness
  const plinthMat = makeCartoonStoneMat(0xb6afa3, textures);
  const plinth = new THREE.Mesh(createBeveledBoxGeometry(w + 0.28, 0.38, d + 0.28, 0.055, 0.45), plinthMat);
  plinth.position.y = 0.19;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);

  // Sculpted beveled stucco plaster walls with subtle brushstroke normal map
  const wallMat = makeCartoonPlasterMat(wallColor, textures);
  const walls = new THREE.Mesh(createBeveledBoxGeometry(w, h, d, 0.06, 0.32), wallMat);
  walls.position.y = 0.35 + h / 2;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  // Beveled corner timber framing beams + cornice belt rail
  [-w / 2, w / 2].forEach((cx) => {
    [-d / 2, d / 2].forEach((cz) => {
      const post = new THREE.Mesh(createBeveledBoxGeometry(0.24, h + 0.08, 0.24, 0.03), trimMat);
      post.position.set(cx, 0.35 + h / 2, cz);
      post.castShadow = true;
      g.add(post);
    });
  });
  const topTrim = new THREE.Mesh(createBeveledBoxGeometry(w + 0.24, 0.17, d + 0.24, 0.03), trimMat);
  topTrim.position.y = 0.35 + h;
  g.add(topTrim);

  // Pitched gable roof with glazed cartoon ceramic PBR sheen
  const roofMat = makeCartoonRoofMat(roofColor, roofTex, textures);
  const roof = createPitchedRoof(w, d, 1.85, 0.46, roofMat, trimMat);
  roof.position.y = 0.35 + h + 0.04;
  g.add(roof);

  // Front Door + beveled frame + stone step + shiny brass handle
  const doorFrame = new THREE.Mesh(createBeveledBoxGeometry(1.26, 1.78, 0.16, 0.03), trimMat);
  doorFrame.position.set(0, 0.35 + 0.88, d / 2 + 0.04);
  const door = new THREE.Mesh(
    createBeveledBoxGeometry(1.02, 1.62, 0.16, 0.025, 0.6),
    makeCartoonDoorMat(doorColor, textures)
  );
  door.position.set(0, 0.35 + 0.82, d / 2 + 0.06);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xf6c945, metalness: 0.84, roughness: 0.2 })
  );
  knob.position.set(0.32, 0.35 + 0.78, d / 2 + 0.17);
  const step = new THREE.Mesh(
    createBeveledBoxGeometry(1.52, 0.22, 0.58, 0.04, 0.55),
    makeCartoonStoneMat(0xcac2b4, textures)
  );
  step.position.set(0, 0.11, d / 2 + 0.28);
  step.receiveShadow = true;
  g.add(doorFrame, door, knob, step);

  // Windows with cross mullions & shutters
  [-w * 0.31, w * 0.31].forEach((wx) => {
    const win = createWindowWithShutters(0.76, 0.72, winMat, trimMat, shutterColor, opts.withFlowerBoxes, textures);
    win.position.set(wx, 0.35 + h * 0.54, d / 2 + 0.06);
    g.add(win);
  });

  if (opts.withSideWindows) {
    [-1, 1].forEach((dir) => {
      const sw = createWindowWithShutters(0.72, 0.68, winMat, trimMat, shutterColor, false, textures);
      sw.rotation.y = dir * (Math.PI / 2);
      sw.position.set(dir * (w / 2 + 0.06), 0.35 + h * 0.56, 0);
      g.add(sw);
    });
  }

  return g;
}

// ─── Procedural Tropical Foliage & Props ──────────────────────────────────

/**
 * Curved tropical palm tree with procedural ringed bark trunk and
 * true 3D V-ribbed curved palm fronds (replacing stretched spheres!).
 */
export function createLushPalm(
  scale = 1,
  lean = 0.32,
  sharedLeaf?: THREE.MeshStandardMaterial,
  sharedLeafLight?: THREE.MeshStandardMaterial,
  textures?: TextureBundle
): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0xb68658,
    map: textures?.bark ?? null,
    normalMap: textures?.barkNormal ?? null,
    normalScale: new THREE.Vector2(0.72, 0.72),
    roughness: 0.9,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x946840,
    map: textures?.bark ?? null,
    normalMap: textures?.barkNormal ?? null,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.92,
  });
  const leafMat =
    sharedLeaf ??
    new THREE.MeshStandardMaterial({
      color: 0x3eb24f,
      map: textures?.foliage ?? null,
      normalMap: textures?.foliageNormal ?? null,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughness: 0.64,
      side: THREE.DoubleSide,
    });
  const leafLightMat =
    sharedLeafLight ??
    new THREE.MeshStandardMaterial({
      color: 0x5cc95c,
      map: textures?.foliage ?? null,
      normalMap: textures?.foliageNormal ?? null,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughness: 0.6,
      side: THREE.DoubleSide,
    });
  const cocoMat = new THREE.MeshPhysicalMaterial({
    color: 0x734a24,
    normalMap: textures?.barkNormal ?? null,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 0.74,
    clearcoat: 0.14,
  });

  // Flared root collar grounding the trunk cleanly
  const root = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 0.38, 10), ringMat);
  root.position.y = 0.17;
  root.receiveShadow = true;
  g.add(root);

  let cx = 0;
  let cy = 0.3;
  const segs = 7;
  for (let i = 0; i < segs; i++) {
    const t = i / segs;
    const rBot = 0.29 - t * 0.11;
    const rTop = 0.26 - t * 0.1;
    const h = 0.66;
    const tilt = lean * t * 1.15;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 9), i % 2 === 0 ? trunkMat : ringMat);
    seg.position.set(cx + Math.sin(tilt) * (h * 0.5), cy + Math.cos(tilt) * (h * 0.5), 0);
    seg.rotation.z = -tilt;
    seg.castShadow = true;
    seg.receiveShadow = true;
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
    const coco = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), cocoMat);
    coco.scale.set(1, 1.12, 1);
    coco.position.set(Math.cos(a) * 0.22, -0.14, Math.sin(a) * 0.22);
    coco.castShadow = true;
    crown.add(coco);
  }

  // 10 sculpted 3D curved V-ribbed fronds (upper + lower lush crown tiers)
  const frondGeo = createCurvedFrondGeometry();
  const frondCount = 10;
  for (let i = 0; i < frondCount; i++) {
    const isUpper = i % 2 === 0;
    const angle = (i / frondCount) * Math.PI * 2 + (isUpper ? 0 : 0.18);
    const mat = isUpper ? leafLightMat : leafMat;
    const frond = new THREE.Mesh(frondGeo, mat);
    frond.rotation.order = 'YXZ';
    frond.rotation.y = angle;
    frond.rotation.z = isUpper ? 0.34 : 0.04;
    const s = isUpper ? 0.92 : 1.06;
    frond.scale.set(s, s, s);
    frond.castShadow = true;
    frond.receiveShadow = true;
    crown.add(frond);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Layered low-poly bush with sculpted cartoon petals & satin sheen.
 */
export function createLushFlowerBed(color: number, x: number, z: number, bushMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const puffs = [
    [0, 0.18, 0, 0.34, 1],
    [-0.24, 0.14, 0.12, 0.24, 2],
    [0.24, 0.15, -0.1, 0.25, 3],
    [0.05, 0.14, 0.22, 0.21, 4],
  ];
  for (const [px, py, pz, r, seed] of puffs) {
    const puff = new THREE.Mesh(createOrganicRockGeometry(r, 1, seed * 7, 0.78), bushMat);
    puff.position.set(px, py, pz);
    puff.castShadow = true;
    puff.receiveShadow = true;
    g.add(puff);
  }

  const petalMat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.38,
    clearcoat: 0.24,
    clearcoatRoughness: 0.4,
  });
  const centerMat = new THREE.MeshStandardMaterial({ color: 0xffd242, roughness: 0.35 });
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
      const pet = new THREE.Mesh(new THREE.SphereGeometry(0.068, 7, 6), petalMat);
      pet.scale.set(1.25, 0.45, 0.85);
      pet.position.set(Math.cos(a) * 0.075, 0, Math.sin(a) * 0.075);
      pet.rotation.y = -a;
      blossom.add(pet);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.048, 7, 6), centerMat);
    core.position.y = 0.022;
    blossom.add(core);
    g.add(blossom);
  });

  g.position.set(x, 0, z);
  return g;
}

export function createAnvilOnStump(trimMat: THREE.Material, textures?: TextureBundle): THREE.Group {
  const g = new THREE.Group();
  const stumpMat = textures
    ? new THREE.MeshStandardMaterial({
        color: 0xa6774d,
        map: textures.bark,
        normalMap: textures.barkNormal,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughness: 0.9,
      })
    : trimMat;
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.42, 10), stumpMat);
  stump.position.y = 0.21;
  stump.castShadow = true;
  stump.receiveShadow = true;
  const ironMat = new THREE.MeshPhysicalMaterial({
    color: 0x4b5663,
    metalness: 0.82,
    roughness: 0.26,
    clearcoat: 0.25,
    normalMap: textures?.stoneNormal ?? null,
    normalScale: new THREE.Vector2(0.2, 0.2),
  });
  const base = new THREE.Mesh(createBeveledBoxGeometry(0.56, 0.13, 0.34, 0.025), ironMat);
  base.position.y = 0.46;
  const waist = new THREE.Mesh(createBeveledBoxGeometry(0.32, 0.18, 0.22, 0.025), ironMat);
  waist.position.y = 0.6;
  const top = new THREE.Mesh(createBeveledBoxGeometry(0.68, 0.16, 0.3, 0.03), ironMat);
  top.position.set(-0.04, 0.74, 0);
  top.castShadow = true;
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.4, 8), ironMat);
  horn.rotation.z = -Math.PI / 2;
  horn.position.set(0.46, 0.73, 0);
  g.add(stump, base, waist, top, horn);
  return g;
}

export function createProduceCrate(trimMat: THREE.Material, itemColor: number): THREE.Group {
  const g = new THREE.Group();
  const box = new THREE.Mesh(createBeveledBoxGeometry(0.84, 0.44, 0.56, 0.03), trimMat);
  box.position.y = 0.22;
  box.castShadow = true;
  box.receiveShadow = true;
  const rim = new THREE.Mesh(createBeveledBoxGeometry(0.9, 0.09, 0.62, 0.02), trimMat);
  rim.position.y = 0.42;
  g.add(box, rim);
  // Glossy crisp cartoon fruits catching IBL highlights
  const itemMat = new THREE.MeshPhysicalMaterial({
    color: itemColor,
    roughness: 0.34,
    clearcoat: 0.52,
    clearcoatRoughness: 0.24,
  });
  [
    [-0.22, 0.5, -0.08], [0.02, 0.52, 0.04], [0.24, 0.5, -0.06], [-0.08, 0.5, 0.12],
  ].forEach(([ix, iy, iz]) => {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), itemMat);
    f.position.set(ix, iy, iz);
    f.castShadow = true;
    g.add(f);
  });
  return g;
}

export function createSculptedMineArch(
  trimMat: THREE.Material,
  bulbMat: THREE.Material,
  bushMat: THREE.Material,
  textures?: TextureBundle
): THREE.Group {
  const g = new THREE.Group();
  const rockDark = makeCartoonStoneMat(0x636c7a, textures);
  const rockMid = makeCartoonStoneMat(0x7c8694, textures);
  const crysMat = new THREE.MeshPhysicalMaterial({
    color: 0x62f5e6,
    emissive: 0x1ca3a8,
    emissiveIntensity: 0.85,
    roughness: 0.14,
    metalness: 0.12,
    clearcoat: 0.85,
    clearcoatRoughness: 0.1,
  });

  // Sculpted organic cliff boulders (unique seeds so every cliff face feels handcrafted!)
  const rocks: [number, number, number, number, number, number, number, THREE.Material, number][] = [
    [0, 2.2, -1.0, 2.1, 1.3, 1.1, 1.5, rockMid, 11],
    [-2.1, 1.5, -0.7, 1.5, 1.2, 1.0, 1.2, rockDark, 23],
    [2.1, 1.6, -0.75, 1.6, 1.3, 1.0, 1.15, rockDark, 37],
    [-3.1, 0.9, -0.1, 1.1, 0.9, 0.9, 1.0, rockMid, 41],
    [3.0, 0.85, -0.05, 1.1, 0.85, 0.9, 1.0, rockMid, 53],
    [-1.4, 2.9, -1.1, 1.0, 0.85, 0.9, 1.0, rockMid, 67],
    [1.35, 3.0, -1.15, 1.1, 0.9, 0.9, 1.0, rockDark, 79],
  ];
  for (const [x, y, z, sx, sy, sz, r, m, seed] of rocks) {
    const mesh = new THREE.Mesh(createOrganicRockGeometry(r, 1, seed, 0.9), m);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
  }

  // Sculpted grassy moss cap crowning the cliff
  const mossCap = new THREE.Mesh(createOrganicRockGeometry(1.75, 2, 91, 0.36), bushMat);
  mossCap.scale.set(1.85, 1.0, 0.95);
  mossCap.position.set(0, 3.55, -0.95);
  mossCap.receiveShadow = true;
  g.add(mossCap);

  // Dark cave tunnel mouth
  const tunnel = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 2.15, 1.4),
    new THREE.MeshStandardMaterial({ color: 0x151922, roughness: 0.95 })
  );
  tunnel.position.set(0, 1.06, 0.55);
  g.add(tunnel);

  // Heavy beveled timber portal posts, crossbeam & corner braces
  [-1.08, 1.08].forEach((px) => {
    const post = new THREE.Mesh(createBeveledBoxGeometry(0.28, 2.35, 0.28, 0.03), trimMat);
    post.position.set(px, 1.16, 1.32);
    post.castShadow = true;
    const brace = new THREE.Mesh(createBeveledBoxGeometry(0.65, 0.16, 0.18, 0.02), trimMat);
    brace.position.set(px * 0.72, 1.98, 1.32);
    brace.rotation.z = px < 0 ? 0.7 : -0.7;
    g.add(post, brace);
  });
  const topBeam = new THREE.Mesh(createBeveledBoxGeometry(2.88, 0.32, 0.38, 0.035), trimMat);
  topBeam.position.set(0, 2.32, 1.32);
  topBeam.castShadow = true;
  g.add(topBeam);

  // Short wooden mine sleepers & gleaming steel rails
  const railMat = new THREE.MeshStandardMaterial({ color: 0x8998a8, metalness: 0.85, roughness: 0.24 });
  [-0.44, 0.44].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 1.3), railMat);
    rail.position.set(rx, 0.05, 1.6);
    g.add(rail);
  });
  [1.2, 1.6, 2.0].forEach((rz) => {
    const tie = new THREE.Mesh(createBeveledBoxGeometry(1.18, 0.055, 0.14, 0.012), trimMat);
    tie.position.set(0, 0.028, rz);
    g.add(tie);
  });

  // Glowing lantern & flanking faceted turquoise crystal spires
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), bulbMat);
  lantern.position.set(-1.12, 2.34, 1.54);
  const crys1 = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.88, 6), crysMat);
  crys1.position.set(1.55, 0.45, 1.3);
  crys1.rotation.z = -0.22;
  const crys2 = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.58, 6), crysMat);
  crys2.position.set(1.88, 0.3, 1.48);
  crys2.rotation.z = 0.28;
  g.add(lantern, crys1, crys2);

  return g;
}

export function createSculptedFountain(textures?: TextureBundle): { group: THREE.Group; drops: THREE.Mesh[] } {
  const group = new THREE.Group();
  const stoneMat = makeCartoonStoneMat(0xe8e1d5, textures);
  const stoneDark = makeCartoonStoneMat(0xcac1b2, textures);
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x35d2eb,
    map: textures?.water ?? null,
    normalMap: textures?.waterNormal ?? null,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughness: 0.1,
    metalness: 0.08,
    clearcoat: 0.72,
    clearcoatRoughness: 0.12,
    transparent: true,
    opacity: 0.92,
  });

  // Stepped stone apron
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.96, 2.1, 0.16, 18), stoneDark);
  base.position.y = 0.08;
  base.receiveShadow = true;
  group.add(base);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.24, 12, 26), stoneMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.36;
  rim.castShadow = true;
  rim.receiveShadow = true;
  group.add(rim);

  const basinWater = new THREE.Mesh(new THREE.CircleGeometry(1.56, 26), waterMat);
  basinWater.rotation.x = -Math.PI / 2;
  basinWater.position.y = 0.38;
  group.add(basinWater);

  // Turned LatheGeometry pedestal + scalloped bowl + decorative spire finial
  const pedestalPts = [
    new THREE.Vector2(0.48, 0.12),
    new THREE.Vector2(0.44, 0.26),
    new THREE.Vector2(0.26, 0.44),
    new THREE.Vector2(0.32, 0.68),
    new THREE.Vector2(0.24, 0.96),
    new THREE.Vector2(0.78, 1.14),
    new THREE.Vector2(0.84, 1.28),
    new THREE.Vector2(0.68, 1.32),
    new THREE.Vector2(0.24, 1.24),
    new THREE.Vector2(0.22, 1.48),
    new THREE.Vector2(0.06, 1.78),
    new THREE.Vector2(0.0, 1.84),
  ];
  const pedestal = new THREE.Mesh(new THREE.LatheGeometry(pedestalPts, 18), stoneMat);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  group.add(pedestal);

  const bowlWater = new THREE.Mesh(new THREE.CircleGeometry(0.68, 18), waterMat);
  bowlWater.rotation.x = -Math.PI / 2;
  bowlWater.position.y = 1.31;
  group.add(bowlWater);

  // Graceful glossy translucent turquoise water arcs
  const arcMat = new THREE.MeshPhysicalMaterial({
    color: 0xd6fbff,
    roughness: 0.1,
    clearcoat: 0.8,
    transparent: true,
    opacity: 0.72,
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(Math.cos(a) * 0.22, 1.5, Math.sin(a) * 0.22),
      new THREE.Vector3(Math.cos(a) * 0.85, 1.9, Math.sin(a) * 0.85),
      new THREE.Vector3(Math.cos(a) * 1.18, 0.4, Math.sin(a) * 1.18)
    );
    const arc = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.032, 6, false), arcMat);
    group.add(arc);
  }

  // Shimmering splash droplets near water surface
  const drops: THREE.Mesh[] = [];
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xeafdff, transparent: true, opacity: 0.8 });
  for (let i = 0; i < 6; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.06, 7, 6), dropMat);
    group.add(drop);
    drops.push(drop);
  }

  return { group, drops };
}
