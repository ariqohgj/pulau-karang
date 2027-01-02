import * as THREE from 'three';

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

// Deterministic hash & seamless periodic value noise (0..1) for crisp tileable PBR maps
function hash2(ix: number, iy: number, seed: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function tileNoise(u: number, v: number, period: number, seed: number): number {
  const x = u * period;
  const y = v * period;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const ix0 = ((x0 % period) + period) % period;
  const iy0 = ((y0 % period) + period) % period;
  const ix1 = (ix0 + 1) % period;
  const iy1 = (iy0 + 1) % period;
  const n00 = hash2(ix0, iy0, seed);
  const n10 = hash2(ix1, iy0, seed);
  const n01 = hash2(ix0, iy1, seed);
  const n11 = hash2(ix1, iy1, seed);
  return (n00 * (1 - sx) + n10 * sx) * (1 - sy) + (n01 * (1 - sx) + n11 * sx) * sy;
}

function tileFbm(u: number, v: number, basePeriod: number, seed: number, octaves = 3): number {
  let sum = 0;
  let amp = 0.58;
  let norm = 0;
  let p = basePeriod;
  for (let o = 0; o < octaves; o++) {
    sum += tileNoise(u, v, p, seed + o * 31) * amp;
    norm += amp;
    p *= 2;
    amp *= 0.5;
  }
  return sum / norm;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finalizeColorTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function finalizeLinearTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Converts a grayscale heightfield canvas into a seamless tangent-space RGB Normal Map.
 */
function heightToNormalTexture(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext('2d')!.getImageData(0, 0, w, h).data;
  const [nc, nctx] = makeCanvas(w);
  const out = nctx.createImageData(w, h);
  const dst = out.data;

  const sample = (x: number, y: number) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // Smooth 3x3 Sobel kernel for clean stylized cartoon bevels (no harsh noisy jaggies)
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  nctx.putImageData(out, 0, 0);
  return finalizeLinearTexture(nc, repeatX, repeatY);
}

/**
 * Generates a warm stylized tropical PMREM IBL environment map so PBR materials
 * catch sunny golden highlights, sky fill, and crisp metallic glints while staying cartoonish.
 */
export function createStylizedEnvMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  // Vertical tropical sky -> warm cream horizon -> bright turquoise lagoon bounce
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0.0, '#62ccf5');
  grad.addColorStop(0.32, '#a7e8ff');
  grad.addColorStop(0.49, '#fff7e0');
  grad.addColorStop(0.54, '#7cd9c6');
  grad.addColorStop(0.75, '#4eb4a3');
  grad.addColorStop(1.0, '#6fa66a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Soft painterly sun disc for crisp cartoon specular highlights
  const sun = ctx.createRadialGradient(178, 34, 2, 178, 34, 34);
  sun.addColorStop(0, 'rgba(255, 254, 236, 1)');
  sun.addColorStop(0.35, 'rgba(255, 244, 198, 0.85)');
  sun.addColorStop(1, 'rgba(255, 244, 198, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(130, 0, 96, 80);

  // Secondary cool sky bounce opposite the sun for soft stylized rim light
  const rim = ctx.createRadialGradient(54, 42, 4, 54, 42, 44);
  rim.addColorStop(0, 'rgba(225, 252, 255, 0.72)');
  rim.addColorStop(1, 'rgba(225, 252, 255, 0)');
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, 110, 96);

  const equirect = new THREE.CanvasTexture(c);
  equirect.mapping = THREE.EquirectangularReflectionMapping;
  equirect.colorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromEquirectangular(equirect);
  equirect.dispose();
  pmrem.dispose();
  return envRT.texture;
}

export interface TextureBundle {
  // Core albedo maps
  grass: THREE.CanvasTexture;
  sand: THREE.CanvasTexture;
  soilDry: THREE.CanvasTexture;
  soilWet: THREE.CanvasTexture;
  soilPlotGrass: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  roof: THREE.CanvasTexture;
  roofNeutral: THREE.CanvasTexture;
  awning: THREE.CanvasTexture;
  cobble: THREE.CanvasTexture;
  shadowBlob: THREE.CanvasTexture;
  // Additional stylized albedo maps
  plaster: THREE.CanvasTexture;
  stone: THREE.CanvasTexture;
  bark: THREE.CanvasTexture;
  fabric: THREE.CanvasTexture;
  foliage: THREE.CanvasTexture;
  // Procedural PBR Normal Maps
  grassNormal: THREE.CanvasTexture;
  sandNormal: THREE.CanvasTexture;
  soilNormal: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  woodNormal: THREE.CanvasTexture;
  roofNormal: THREE.CanvasTexture;
  awningNormal: THREE.CanvasTexture;
  cobbleNormal: THREE.CanvasTexture;
  plasterNormal: THREE.CanvasTexture;
  stoneNormal: THREE.CanvasTexture;
  barkNormal: THREE.CanvasTexture;
  fabricNormal: THREE.CanvasTexture;
  foliageNormal: THREE.CanvasTexture;
  // Procedural PBR Roughness Maps
  grassRough: THREE.CanvasTexture;
  sandRough: THREE.CanvasTexture;
  soilWetRough: THREE.CanvasTexture;
  woodRough: THREE.CanvasTexture;
  roofRough: THREE.CanvasTexture;
  cobbleRough: THREE.CanvasTexture;
  plasterRough: THREE.CanvasTexture;
  stoneRough: THREE.CanvasTexture;
}

export function createTextures(): TextureBundle {
  // 1. Stylized Painterly Tropical Grass (Albedo + Normal + Roughness)
  const [gc, g] = makeCanvas(256);
  const [ghc, gh] = makeCanvas(256);
  const [grc, gr] = makeCanvas(256);
  {
    const rng = mulberry32(101);
    const img = g.createImageData(256, 256);
    const himg = gh.createImageData(256, 256);
    const rimg = gr.createImageData(256, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const n = tileFbm(x / 256, y / 256, 4, 11, 3);
        // Quantize slightly into soft painterly bands for a cozy cartoon grass look!
        const band = Math.round(n * 5) / 5 * 0.55 + n * 0.45;
        const r = Math.round(92 + band * 44);
        const grn = Math.round(176 + band * 42);
        const b = Math.round(76 + band * 34);
        const idx = (y * 256 + x) * 4;
        img.data[idx] = r;
        img.data[idx + 1] = grn;
        img.data[idx + 2] = b;
        img.data[idx + 3] = 255;

        const hv = Math.round(100 + n * 90);
        himg.data[idx] = himg.data[idx + 1] = himg.data[idx + 2] = hv;
        himg.data[idx + 3] = 255;

        const rv = Math.round(205 + (1 - n) * 40);
        rimg.data[idx] = rimg.data[idx + 1] = rimg.data[idx + 2] = rv;
        rimg.data[idx + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    gh.putImageData(himg, 0, 0);
    gr.putImageData(rimg, 0, 0);

    // Stylized painted grass blades & clover tufts (wrapped cleanly across edges)
    for (let i = 0; i < 140; i++) {
      const bx = rng() * 256;
      const by = rng() * 256;
      const light = i % 3 === 0;
      const len = 6 + rng() * 6;
      const lean = (rng() - 0.5) * 5;
      for (const ox of [-256, 0, 256]) {
        for (const oy of [-256, 0, 256]) {
          g.strokeStyle = light ? '#95e676' : '#57ab4b';
          g.lineWidth = 2.2;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(bx + ox, by + oy);
          g.lineTo(bx + ox + lean, by + oy - len);
          g.stroke();

          gh.strokeStyle = light ? '#e0e0e0' : '#a8a8a8';
          gh.lineWidth = 2.4;
          gh.lineCap = 'round';
          gh.beginPath();
          gh.moveTo(bx + ox, by + oy);
          gh.lineTo(bx + ox + lean, by + oy - len);
          gh.stroke();
        }
      }
    }
  }
  const grass = finalizeColorTexture(gc, 5, 5);
  const grassNormal = heightToNormalTexture(ghc, 0.9, 5, 5);
  const grassRough = finalizeLinearTexture(grc, 5, 5);

  // 2. Soft Golden Coral Sand (sculpted wind ripples + subtle mica roughness)
  const [sc, s] = makeCanvas(256);
  const [shc, sh] = makeCanvas(256);
  const [src, sr] = makeCanvas(256);
  {
    const simg = s.createImageData(256, 256);
    const himg = sh.createImageData(256, 256);
    const rimg = sr.createImageData(256, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const u = x / 256;
        const v = y / 256;
        const warp = tileFbm(u, v, 3, 21, 2) * 0.45;
        const ripple = Math.sin((v * 7 + warp) * Math.PI * 2) * 0.5 + 0.5;
        const grain = tileNoise(u, v, 32, 27);
        const h = ripple * 0.78 + grain * 0.22;
        const idx = (y * 256 + x) * 4;
        simg.data[idx] = Math.round(234 + h * 18);
        simg.data[idx + 1] = Math.round(204 + h * 22);
        simg.data[idx + 2] = Math.round(148 + h * 24);
        simg.data[idx + 3] = 255;

        const hv = Math.round(60 + h * 160);
        himg.data[idx] = himg.data[idx + 1] = himg.data[idx + 2] = hv;
        himg.data[idx + 3] = 255;

        // Subtle warm sunlit sparkle speckles on dune crests
        const rv = grain > 0.94 ? 110 : Math.round(212 + (1 - ripple) * 32);
        rimg.data[idx] = rimg.data[idx + 1] = rimg.data[idx + 2] = rv;
        rimg.data[idx + 3] = 255;
      }
    }
    s.putImageData(simg, 0, 0);
    sh.putImageData(himg, 0, 0);
    sr.putImageData(rimg, 0, 0);
  }
  const sand = finalizeColorTexture(sc, 6, 6);
  const sandNormal = heightToNormalTexture(shc, 1.05, 6, 6);
  const sandRough = finalizeLinearTexture(src, 6, 6);

  // 3. Plot grass patch (cozy framed tile)
  const [pgc, pg] = makeCanvas(128);
  {
    const rng = mulberry32(33);
    pg.fillStyle = '#6fc55f';
    pg.fillRect(0, 0, 128, 128);
    pg.fillStyle = 'rgba(146, 224, 112, 0.36)';
    pg.beginPath();
    pg.roundRect(7, 7, 114, 114, 12);
    pg.fill();
    for (let i = 0; i < 42; i++) {
      pg.fillStyle = i % 2 === 0 ? '#5cb04e' : '#96df75';
      pg.beginPath();
      pg.arc(12 + rng() * 104, 12 + rng() * 104, 2 + rng() * 3.2, 0, Math.PI * 2);
      pg.fill();
    }
  }
  const soilPlotGrass = finalizeColorTexture(pgc, 1, 1);

  // 4. Sculpted Tilled Soil (Dry + Wet + Shared Furrow Normal + Wet Gloss Roughness)
  const [soilHc, soilH] = makeCanvas(128);
  const [soilWrc, soilWr] = makeCanvas(128);
  const makeSoil = (
    cLight: [number, number, number],
    cDark: [number, number, number],
    writeHeight: boolean
  ) => {
    const [dc, d] = makeCanvas(128);
    const img = d.createImageData(128, 128);
    const himg = writeHeight ? soilH.createImageData(128, 128) : null;
    const rimg = writeHeight ? soilWr.createImageData(128, 128) : null;
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const u = x / 128;
        const v = y / 128;
        const ridge = Math.sin(v * 6 * Math.PI * 2) * 0.5 + 0.5;
        const pebble = tileFbm(u, v, 8, 41, 2);
        // Rounded cartoon furrow mound!
        const mound = Math.pow(ridge, 0.72) * 0.78 + pebble * 0.22;
        const idx = (y * 128 + x) * 4;
        img.data[idx] = Math.round(cDark[0] + (cLight[0] - cDark[0]) * mound);
        img.data[idx + 1] = Math.round(cDark[1] + (cLight[1] - cDark[1]) * mound);
        img.data[idx + 2] = Math.round(cDark[2] + (cLight[2] - cDark[2]) * mound);
        img.data[idx + 3] = 255;

        if (himg && rimg) {
          const hv = Math.round(35 + mound * 200);
          himg.data[idx] = himg.data[idx + 1] = himg.data[idx + 2] = hv;
          himg.data[idx + 3] = 255;
          // Wet soil valleys glisten nicely (lower roughness in valleys!)
          const rv = Math.round(68 + ridge * 92);
          rimg.data[idx] = rimg.data[idx + 1] = rimg.data[idx + 2] = rv;
          rimg.data[idx + 3] = 255;
        }
      }
    }
    d.putImageData(img, 0, 0);
    if (himg && rimg) {
      soilH.putImageData(himg, 0, 0);
      soilWr.putImageData(rimg, 0, 0);
    }
    return finalizeColorTexture(dc, 1, 1);
  };
  const soilDry = makeSoil([198, 140, 92], [134, 86, 50], true);
  const soilWet = makeSoil([132, 84, 54], [74, 42, 24], false);
  const soilNormal = heightToNormalTexture(soilHc, 2.2, 1, 1);
  const soilWetRough = finalizeLinearTexture(soilWrc, 1, 1);

  // 5. Shimmering Stylized Turquoise Ocean (Cartoon Caustic Web + Smooth Wave Normal)
  const [wc, w] = makeCanvas(256);
  const [whc, wh] = makeCanvas(256);
  {
    const wimg = w.createImageData(256, 256);
    const himg = wh.createImageData(256, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const u = x / 256;
        const v = y / 256;
        const n1 = tileFbm(u, v, 4, 51, 3);
        const n2 = tileFbm(u + 0.37, v + 0.19, 6, 59, 2);
        const wave = Math.sin((u * 3 + n1 * 0.8) * Math.PI * 2) * 0.5 + 0.5;
        // Bright stylized cartoon caustic ridge where wave & noise align
        const caustic = Math.max(0, 1 - Math.abs(n2 - 0.52) * 14);
        const idx = (y * 256 + x) * 4;
        wimg.data[idx] = Math.min(255, Math.round(32 + wave * 24 + caustic * 150));
        wimg.data[idx + 1] = Math.min(255, Math.round(176 + wave * 32 + caustic * 72));
        wimg.data[idx + 2] = Math.min(255, Math.round(202 + wave * 26 + caustic * 52));
        wimg.data[idx + 3] = 255;

        const hv = Math.round(55 + (n1 * 0.65 + wave * 0.35) * 165);
        himg.data[idx] = himg.data[idx + 1] = himg.data[idx + 2] = hv;
        himg.data[idx + 3] = 255;
      }
    }
    w.putImageData(wimg, 0, 0);
    wh.putImageData(himg, 0, 0);
  }
  const water = finalizeColorTexture(wc, 10, 10);
  const waterNormal = heightToNormalTexture(whc, 1.35, 10, 10);

  // 6. Carved Coastal Cedar Wood Planks (Albedo + Beveled Plank Normal + Satin Grain Roughness)
  const [woc, wo] = makeCanvas(256);
  const [wohc, woh] = makeCanvas(256);
  const [worc, wor] = makeCanvas(256);
  {
    const img = wo.createImageData(256, 256);
    const himg = woh.createImageData(256, 256);
    const rimg = wor.createImageData(256, 256);
    const plankCount = 4;
    const plankH = 256 / plankCount;
    for (let y = 0; y < 256; y++) {
      const pIdx = Math.floor(y / plankH);
      const localY = y - pIdx * plankH;
      const edgeDist = Math.min(localY, plankH - 1 - localY);
      const bevel = Math.min(1, edgeDist / 5.5);
      const toneShift = pIdx % 2 === 0 ? 8 : -7;
      for (let x = 0; x < 256; x++) {
        const u = x / 256;
        const v = y / 256;
        // Flowing cartoon wood grain rings
        const grain = Math.sin((v * 14 + tileFbm(u, v, 3, 71 + pIdx * 7, 2) * 1.4) * Math.PI * 2) * 0.5 + 0.5;
        const gSoft = grain * 0.65 + tileNoise(u, v, 8, 77) * 0.35;
        const seam = bevel < 0.35 ? 0.55 : 0.85 + bevel * 0.15;
        const idx = (y * 256 + x) * 4;
        img.data[idx] = Math.round((176 + toneShift + gSoft * 26) * seam);
        img.data[idx + 1] = Math.round((122 + toneShift * 0.7 + gSoft * 20) * seam);
        img.data[idx + 2] = Math.round((76 + toneShift * 0.5 + gSoft * 14) * seam);
        img.data[idx + 3] = 255;

        const hv = Math.round((25 + bevel * 175) + gSoft * 35);
        himg.data[idx] = himg.data[idx + 1] = himg.data[idx + 2] = Math.min(255, hv);
        himg.data[idx + 3] = 255;

        const rv = Math.round(155 + (1 - gSoft) * 55 + (1 - bevel) * 40);
        rimg.data[idx] = rimg.data[idx + 1] = rimg.data[idx + 2] = Math.min(255, rv);
        rimg.data[idx + 3] = 255;
      }
    }
    wo.putImageData(img, 0, 0);
    woh.putImageData(himg, 0, 0);
    wor.putImageData(rimg, 0, 0);

    // Subtle chunky nail heads near plank joints
    for (let p = 0; p < plankCount; p++) {
      const ny = p * plankH + plankH * 0.5;
      const nx = (p * 74 + 34) % 256;
      for (const dy of [-14, 14]) {
        wo.fillStyle = '#684427';
        wo.beginPath();
        wo.arc(nx, ny + dy, 3.2, 0, Math.PI * 2);
        wo.fill();
        woh.fillStyle = '#404040';
        woh.beginPath();
        woh.arc(nx, ny + dy, 3.2, 0, Math.PI * 2);
        woh.fill();
      }
    }
  }
  const wood = finalizeColorTexture(woc, 1, 1);
  const woodNormal = heightToNormalTexture(wohc, 1.8, 1, 1);
  const woodRough = finalizeLinearTexture(worc, 1, 1);

  // 7. Scalloped Glazed Clay Roof Shingles (Terracotta + Neutral + Convex Tile Normal + Ceramic Roughness)
  const [rc, r] = makeCanvas(256);
  const [rnc, rn] = makeCanvas(256);
  const [rhc, rh] = makeCanvas(256);
  const [rrc, rr] = makeCanvas(256);
  {
    r.fillStyle = '#b94934';
    r.fillRect(0, 0, 256, 256);
    rn.fillStyle = '#d4d4d4';
    rn.fillRect(0, 0, 256, 256);
    rh.fillStyle = '#383838';
    rh.fillRect(0, 0, 256, 256);
    rr.fillStyle = '#d8d8d8';
    rr.fillRect(0, 0, 256, 256);

    const rows = 8;
    const rowH = 256 / rows;
    const tileW = 42.667;
    for (let row = 0; row < rows + 1; row++) {
      const y = row * rowH;
      const offset = row % 2 === 0 ? 0 : tileW * 0.5;
      for (let col = -1; col < 8; col++) {
        const cx = col * tileW + offset;
        const alt = (row * 5 + col * 3) % 3;

        // Warm terracotta tile with soft top-down ceramic gradient
        const tg = r.createLinearGradient(cx, y - 6, cx, y + rowH + 4);
        tg.addColorStop(0, alt === 0 ? '#eb7c60' : alt === 1 ? '#df6b50' : '#d25e45');
        tg.addColorStop(1, '#bd4b36');
        r.fillStyle = tg;
        r.beginPath();
        r.roundRect(cx - tileW * 0.48, y - 4, tileW * 0.96, rowH + 2, [4, 4, 18, 18]);
        r.fill();
        r.strokeStyle = 'rgba(116, 40, 26, 0.55)';
        r.lineWidth = 2.2;
        r.stroke();

        // Neutral grayscale version for colored town roofs (green/teal/coral/amber)
        const ng = rn.createLinearGradient(cx, y - 6, cx, y + rowH + 4);
        ng.addColorStop(0, alt === 0 ? '#ffffff' : alt === 1 ? '#f2f2f2' : '#e6e6e6');
        ng.addColorStop(1, '#cccccc');
        rn.fillStyle = ng;
        rn.beginPath();
        rn.roundRect(cx - tileW * 0.48, y - 4, tileW * 0.96, rowH + 2, [4, 4, 18, 18]);
        rn.fill();
        rn.strokeStyle = 'rgba(120, 120, 120, 0.45)';
        rn.lineWidth = 2.2;
        rn.stroke();

        // Convex puffed tile heightfield (bright dome center -> crisp dark overlap lip!)
        const hg = rh.createRadialGradient(cx, y + rowH * 0.42, 3, cx, y + rowH * 0.42, tileW * 0.55);
        hg.addColorStop(0, '#f5f5f5');
        hg.addColorStop(0.75, '#b8b8b8');
        hg.addColorStop(1, '#323232');
        rh.fillStyle = hg;
        rh.beginPath();
        rh.roundRect(cx - tileW * 0.48, y - 4, tileW * 0.96, rowH + 2, [4, 4, 18, 18]);
        rh.fill();

        // Ceramic glaze roughness: shinier sunlit crown, matte crevices
        rr.fillStyle = alt === 0 ? '#787878' : '#8e8e8e';
        rr.beginPath();
        rr.roundRect(cx - tileW * 0.44, y - 2, tileW * 0.88, rowH - 2, [4, 4, 16, 16]);
        rr.fill();
      }
    }
  }
  const roof = finalizeColorTexture(rc, 2, 2);
  const roofNeutral = finalizeColorTexture(rnc, 2, 2);
  const roofNormal = heightToNormalTexture(rhc, 2.3, 2, 2);
  const roofRough = finalizeLinearTexture(rrc, 2, 2);

  // 8. Market Stall Striped Awning (Albedo + Soft Pleated Fabric Normal)
  const [ac, a] = makeCanvas(256);
  const [ahc, ah] = makeCanvas(256);
  {
    const stripes = 8;
    const sw = 256 / stripes;
    for (let i = 0; i < stripes; i++) {
      const x = i * sw;
      const gCol = a.createLinearGradient(x, 0, x + sw, 0);
      if (i % 2 === 0) {
        gCol.addColorStop(0, '#ef5f52');
        gCol.addColorStop(0.5, '#ff7d6e');
        gCol.addColorStop(1, '#e6584b');
      } else {
        gCol.addColorStop(0, '#f3e5cc');
        gCol.addColorStop(0.5, '#fff9ee');
        gCol.addColorStop(1, '#efe0c4');
      }
      a.fillStyle = gCol;
      a.fillRect(x, 0, sw, 256);

      // Gentle vertical pleat swell in height map
      const hg = ah.createLinearGradient(x, 0, x + sw, 0);
      hg.addColorStop(0, '#787878');
      hg.addColorStop(0.5, '#e8e8e8');
      hg.addColorStop(1, '#787878');
      ah.fillStyle = hg;
      ah.fillRect(x, 0, sw, 256);
    }
  }
  const awning = finalizeColorTexture(ac, 1, 1);
  const awningNormal = heightToNormalTexture(ahc, 1.4, 1, 1);

  // 9. Warm Coastal Cobblestone Plaza (Chunky Pillow Stones + Deep Mortar Normal + Worn Stone Roughness)
  const [cc, c] = makeCanvas(256);
  const [chc, ch] = makeCanvas(256);
  const [crc, cr] = makeCanvas(256);
  {
    c.fillStyle = '#b9ad97';
    c.fillRect(0, 0, 256, 256);
    ch.fillStyle = '#282828';
    ch.fillRect(0, 0, 256, 256);
    cr.fillStyle = '#f0f0f0';
    cr.fillRect(0, 0, 256, 256);

    const rows = 6;
    const rowH = 256 / rows;
    const colW = 256 / 5;
    for (let row = 0; row < rows; row++) {
      const y = row * rowH;
      const off = row % 2 === 0 ? 0 : colW * 0.5;
      for (let col = -1; col <= 6; col++) {
        const x = col * colW + off;
        const shade = ((row * 7 + col * 13) % 4 + 4) % 4;
        const baseCols = ['#efe6d5', '#e6dac5', '#ddd0b8', '#f3ecde'];
        c.fillStyle = baseCols[shade];
        c.beginPath();
        c.roundRect(x + 3, y + 3, colW - 6, rowH - 6, 10);
        c.fill();
        c.strokeStyle = 'rgba(130, 114, 92, 0.35)';
        c.lineWidth = 2;
        c.stroke();

        // Pillow-domed stone height for juicy cartoon cobblestone bevels!
        const hg = ch.createRadialGradient(
          x + colW * 0.5,
          y + rowH * 0.5,
          4,
          x + colW * 0.5,
          y + rowH * 0.5,
          colW * 0.56
        );
        hg.addColorStop(0, '#f5f5f5');
        hg.addColorStop(0.7, '#d0d0d0');
        hg.addColorStop(1, '#464646');
        ch.fillStyle = hg;
        ch.beginPath();
        ch.roundRect(x + 3, y + 3, colW - 6, rowH - 6, 10);
        ch.fill();

        // Slightly smoother worn stone tops, rougher mortar
        cr.fillStyle = shade % 2 === 0 ? '#a8a8a8' : '#bcbbbb';
        cr.beginPath();
        cr.roundRect(x + 4, y + 4, colW - 8, rowH - 8, 9);
        cr.fill();
      }
    }
  }
  const cobble = finalizeColorTexture(cc, 4, 4);
  const cobbleNormal = heightToNormalTexture(chc, 2.3, 4, 4);
  const cobbleRough = finalizeLinearTexture(crc, 4, 4);

  // 10. Warm Hand-Troweled Tropical Plaster Stucco (for cozy painted cottages & shops!)
  const [plc, pl] = makeCanvas(256);
  const [plhc, plh] = makeCanvas(256);
  const [plrc, plr] = makeCanvas(256);
  {
    const img = pl.createImageData(256, 256);
    const himg = plh.createImageData(256, 256);
    const rimg = plr.createImageData(256, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const n = tileFbm(x / 256, y / 256, 5, 113, 3);
        const fine = tileNoise(x / 256, y / 256, 18, 127);
        const v = n * 0.78 + fine * 0.22;
        const idx = (y * 256 + x) * 4;
        // Neutral light warm cream so material.color tints cleanly without darkening
        const cVal = Math.round(236 + v * 19);
        img.data[idx] = cVal;
        img.data[idx + 1] = Math.round(233 + v * 19);
        img.data[idx + 2] = Math.round(226 + v * 20);
        img.data[idx + 3] = 255;

        const hv = Math.round(90 + v * 110);
        himg.data[idx] = himg.data[idx + 1] = himg.data[idx + 2] = hv;
        himg.data[idx + 3] = 255;

        const rv = Math.round(196 + (1 - v) * 42);
        rimg.data[idx] = rimg.data[idx + 1] = rimg.data[idx + 2] = rv;
        rimg.data[idx + 3] = 255;
      }
    }
    pl.putImageData(img, 0, 0);
    plh.putImageData(himg, 0, 0);
    plr.putImageData(rimg, 0, 0);
  }
  const plaster = finalizeColorTexture(plc, 2, 2);
  const plasterNormal = heightToNormalTexture(plhc, 0.95, 2, 2);
  const plasterRough = finalizeLinearTexture(plrc, 2, 2);

  // 11. Stylized Chiseled Limestone / Cliff Rock (neutral light albedo so it tints for grey/warm/cave rocks)
  const [stc, st] = makeCanvas(256);
  const [sthc, sth] = makeCanvas(256);
  const [strc, str] = makeCanvas(256);
  {
    const img = st.createImageData(256, 256);
    const himg = sth.createImageData(256, 256);
    const rimg = str.createImageData(256, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const u = x / 256;
        const v = y / 256;
        const n1 = tileFbm(u, v, 4, 151, 3);
        const n2 = tileFbm(u + 0.25, v + 0.4, 8, 163, 2);
        // Stylized faceted strata look
        const strata = Math.round((n1 * 0.7 + n2 * 0.3) * 6) / 6;
        const mix = strata * 0.55 + n1 * 0.45;
        const idx = (y * 256 + x) * 4;
        const val = Math.round(186 + mix * 64);
        img.data[idx] = val;
        img.data[idx + 1] = val;
        img.data[idx + 2] = Math.min(255, val + 4);
        img.data[idx + 3] = 255;

        const hv = Math.round(55 + mix * 175);
        himg.data[idx] = himg.data[idx + 1] = himg.data[idx + 2] = hv;
        himg.data[idx + 3] = 255;

        const rv = Math.round(175 + (1 - mix) * 68);
        rimg.data[idx] = rimg.data[idx + 1] = rimg.data[idx + 2] = rv;
        rimg.data[idx + 3] = 255;
      }
    }
    st.putImageData(img, 0, 0);
    sth.putImageData(himg, 0, 0);
    str.putImageData(rimg, 0, 0);
  }
  const stone = finalizeColorTexture(stc, 2, 2);
  const stoneNormal = heightToNormalTexture(sthc, 2.0, 2, 2);
  const stoneRough = finalizeLinearTexture(strc, 2, 2);

  // 12. Tropical Palm Trunk Bark Rings
  const [bkc, bk] = makeCanvas(128);
  const [bkhc, bkh] = makeCanvas(128);
  {
    const img = bk.createImageData(128, 128);
    const himg = bkh.createImageData(128, 128);
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const u = x / 128;
        const v = y / 128;
        const wobble = tileNoise(u, v, 4, 191) * 0.25;
        const ring = Math.sin((v * 8 + wobble) * Math.PI * 2) * 0.5 + 0.5;
        const fiber = tileNoise(u, v, 16, 199);
        const h = ring * 0.78 + fiber * 0.22;
        const idx = (y * 128 + x) * 4;
        img.data[idx] = Math.round(126 + h * 54);
        img.data[idx + 1] = Math.round(86 + h * 40);
        img.data[idx + 2] = Math.round(52 + h * 26);
        img.data[idx + 3] = 255;

        const hv = Math.round(45 + h * 185);
        himg.data[idx] = himg.data[idx + 1] = himg.data[idx + 2] = hv;
        himg.data[idx + 3] = 255;
      }
    }
    bk.putImageData(img, 0, 0);
    bkh.putImageData(himg, 0, 0);
  }
  const bark = finalizeColorTexture(bkc, 1, 2);
  const barkNormal = heightToNormalTexture(bkhc, 2.1, 1, 2);

  // 13. Cozy Woven Linen/Canvas Fabric (neutral white-cream for tinting outfits, rugs, tents, towels)
  const [fbc, fb] = makeCanvas(128);
  const [fbhc, fbh] = makeCanvas(128);
  {
    const img = fb.createImageData(128, 128);
    const himg = fbh.createImageData(128, 128);
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const warp = Math.sin((x / 128) * 24 * Math.PI * 2) * 0.5 + 0.5;
        const weft = Math.sin((y / 128) * 24 * Math.PI * 2) * 0.5 + 0.5;
        const checker = ((Math.floor(x / 5) + Math.floor(y / 5)) & 1) === 0 ? warp : weft;
        const soft = tileNoise(x / 128, y / 128, 6, 211) * 0.35 + checker * 0.65;
        const idx = (y * 128 + x) * 4;
        const v = Math.round(230 + soft * 24);
        img.data[idx] = v;
        img.data[idx + 1] = v;
        img.data[idx + 2] = Math.max(220, v - 3);
        img.data[idx + 3] = 255;

        const hv = Math.round(85 + soft * 120);
        himg.data[idx] = himg.data[idx + 1] = himg.data[idx + 2] = hv;
        himg.data[idx + 3] = 255;
      }
    }
    fb.putImageData(img, 0, 0);
    fbh.putImageData(himg, 0, 0);
  }
  const fabric = finalizeColorTexture(fbc, 3, 3);
  const fabricNormal = heightToNormalTexture(fbhc, 0.85, 3, 3);

  // 14. Lush Stylized Foliage / Leaf Vein Texture (neutral bright green-white so tint stays super vivid!)
  const [flc, fl] = makeCanvas(128);
  const [flhc, flh] = makeCanvas(128);
  {
    const img = fl.createImageData(128, 128);
    const himg = flh.createImageData(128, 128);
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const u = x / 128;
        const v = y / 128;
        const distCenter = Math.abs(v - 0.5) * 2;
        const vein = Math.sin((u * 10 - distCenter * 3.5) * Math.PI * 2) * 0.5 + 0.5;
        const midrib = Math.max(0, 1 - distCenter * 10);
        const h = Math.min(1, vein * 0.55 + midrib * 0.45 + tileNoise(u, v, 6, 233) * 0.18);
        const idx = (y * 128 + x) * 4;
        const val = Math.round(208 + h * 46);
        img.data[idx] = Math.round(val * 0.95);
        img.data[idx + 1] = Math.min(255, val + 4);
        img.data[idx + 2] = Math.round(val * 0.92);
        img.data[idx + 3] = 255;

        const hv = Math.round(60 + h * 170);
        himg.data[idx] = himg.data[idx + 1] = himg.data[idx + 2] = hv;
        himg.data[idx + 3] = 255;
      }
    }
    fl.putImageData(img, 0, 0);
    flh.putImageData(himg, 0, 0);
  }
  const foliage = finalizeColorTexture(flc, 1, 1);
  const foliageNormal = heightToNormalTexture(flhc, 1.3, 1, 1);

  // 15. Soft contact shadow blob
  const [bc, b] = makeCanvas(128);
  const grad = b.createRadialGradient(64, 64, 8, 64, 64, 58);
  grad.addColorStop(0, 'rgba(20, 40, 28, 0.36)');
  grad.addColorStop(0.65, 'rgba(20, 40, 28, 0.14)');
  grad.addColorStop(1, 'rgba(20, 40, 28, 0)');
  b.fillStyle = grad;
  b.fillRect(0, 0, 128, 128);
  const shadowBlob = new THREE.CanvasTexture(bc);

  return {
    grass,
    sand,
    soilDry,
    soilWet,
    soilPlotGrass,
    water,
    wood,
    roof,
    roofNeutral,
    awning,
    cobble,
    shadowBlob,
    plaster,
    stone,
    bark,
    fabric,
    foliage,
    grassNormal,
    sandNormal,
    soilNormal,
    waterNormal,
    woodNormal,
    roofNormal,
    awningNormal,
    cobbleNormal,
    plasterNormal,
    stoneNormal,
    barkNormal,
    fabricNormal,
    foliageNormal,
    grassRough,
    sandRough,
    soilWetRough,
    woodRough,
    roofRough,
    cobbleRough,
    plasterRough,
    stoneRough,
  };
}
