import * as THREE from 'three';

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface TextureBundle {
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
}

export function createTextures(): TextureBundle {
  // 1. Stylized painterly tropical grass
  const [gc, g] = makeCanvas(256);
  g.fillStyle = '#6ec460';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 4 + Math.random() * 14;
    g.fillStyle = i % 2 === 0 ? 'rgba(130, 214, 102, 0.28)' : 'rgba(84, 166, 75, 0.25)';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    g.strokeStyle = i % 3 === 0 ? '#89dc6b' : '#56ad4c';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (Math.random() - 0.5) * 4, y - 5 - Math.random() * 5);
    g.stroke();
  }
  const grass = finalizeTexture(gc, 5, 5);

  // 2. Soft golden coral sand
  const [sc, s] = makeCanvas(256);
  s.fillStyle = '#f4d9a6';
  s.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 22) {
    s.strokeStyle = 'rgba(222, 184, 122, 0.35)';
    s.lineWidth = 6;
    s.beginPath();
    for (let x = 0; x <= 256; x += 16) {
      const wave = Math.sin((x / 256) * Math.PI * 2 + y * 0.1) * 4;
      if (x === 0) s.moveTo(x, y + wave);
      else s.lineTo(x, y + wave);
    }
    s.stroke();
  }
  for (let i = 0; i < 450; i++) {
    s.fillStyle = i % 2 === 0 ? 'rgba(255,248,225,0.45)' : 'rgba(202,163,103,0.28)';
    s.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const sand = finalizeTexture(sc, 6, 6);

  // 3. Plot grass patch (subtle warm border tile)
  const [pgc, pg] = makeCanvas(128);
  pg.fillStyle = '#75ca64';
  pg.fillRect(0, 0, 128, 128);
  pg.fillStyle = 'rgba(138, 214, 108, 0.35)';
  pg.fillRect(8, 8, 112, 112);
  for (let i = 0; i < 45; i++) {
    pg.fillStyle = i % 2 === 0 ? '#5fb051' : '#8fd870';
    pg.beginPath();
    pg.arc(10 + Math.random() * 108, 10 + Math.random() * 108, 2 + Math.random() * 3, 0, Math.PI * 2);
    pg.fill();
  }
  const soilPlotGrass = finalizeTexture(pgc, 1, 1);

  // 4. Dry tilled soil with soft furrows
  const makeSoil = (base: string, dark: string, light: string) => {
    const [dc, d] = makeCanvas(128);
    d.fillStyle = base;
    d.fillRect(0, 0, 128, 128);
    for (let y = 10; y < 128; y += 22) {
      d.fillStyle = dark;
      d.fillRect(0, y, 128, 9);
      d.fillStyle = light;
      d.fillRect(0, y + 9, 128, 5);
    }
    for (let i = 0; i < 160; i++) {
      d.fillStyle = i % 2 === 0 ? dark : light;
      d.globalAlpha = 0.35;
      d.beginPath();
      d.arc(Math.random() * 128, Math.random() * 128, 1.5 + Math.random() * 2.5, 0, Math.PI * 2);
      d.fill();
    }
    d.globalAlpha = 1;
    return finalizeTexture(dc, 1, 1);
  };
  const soilDry = makeSoil('#ad7449', '#8a5834', '#c58d5e');
  const soilWet = makeSoil('#6d4329', '#4d2d1b', '#865739');

  // 5. Shimmering stylized turquoise water
  const [wc, w] = makeCanvas(256);
  w.fillStyle = '#29b3c9';
  w.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 55; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const rw = 18 + Math.random() * 26;
    const rh = 6 + Math.random() * 10;
    w.strokeStyle = i % 2 === 0 ? 'rgba(182, 248, 255, 0.32)' : 'rgba(19, 138, 166, 0.32)';
    w.lineWidth = 3;
    w.beginPath();
    w.ellipse(x, y, rw, rh, 0, 0, Math.PI * 2);
    w.stroke();
  }
  const water = finalizeTexture(wc, 10, 10);

  // 6. Warm coastal wood planks
  const [woc, wo] = makeCanvas(128);
  wo.fillStyle = '#b98352';
  wo.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 26) {
    wo.fillStyle = y % 52 === 0 ? '#c48d5a' : '#ad7848';
    wo.fillRect(0, y, 128, 24);
    wo.fillStyle = '#7e522e';
    wo.fillRect(0, y + 24, 128, 2);
    wo.strokeStyle = 'rgba(126,82,46,0.22)';
    wo.lineWidth = 1.5;
    wo.beginPath();
    wo.moveTo(0, y + 10);
    wo.bezierCurveTo(40, y + 6, 80, y + 15, 128, y + 9);
    wo.stroke();
  }
  const wood = finalizeTexture(woc, 1, 1);

  // 7. Terracotta tropical roof tiles
  const [rc, r] = makeCanvas(128);
  r.fillStyle = '#d9634c';
  r.fillRect(0, 0, 128, 128);
  for (let row = 0; row < 8; row++) {
    const y = row * 16;
    const offset = row % 2 === 0 ? 0 : 12;
    for (let x = -16; x < 144; x += 24) {
      r.fillStyle = (row + Math.floor(x / 24)) % 2 === 0 ? '#e16f57' : '#cc5741';
      r.beginPath();
      r.arc(x + offset, y + 8, 12, 0, Math.PI, false);
      r.fill();
      r.strokeStyle = '#9f3e2d';
      r.lineWidth = 1.5;
      r.stroke();
    }
  }
  const roof = finalizeTexture(rc, 2, 2);

  // 7b. Neutral grayscale shingle tiles for crisp colored town roofs (green/teal/orange/coral)
  const [rnc, rn] = makeCanvas(128);
  rn.fillStyle = '#ececec';
  rn.fillRect(0, 0, 128, 128);
  for (let row = 0; row < 8; row++) {
    const y = row * 16;
    const offset = row % 2 === 0 ? 0 : 12;
    for (let x = -16; x < 144; x += 24) {
      rn.fillStyle = (row + Math.floor(x / 24)) % 2 === 0 ? '#f8f8f8' : '#dedede';
      rn.beginPath();
      rn.arc(x + offset, y + 8, 12, 0, Math.PI, false);
      rn.fill();
      rn.strokeStyle = '#b6b6b6';
      rn.lineWidth = 1.5;
      rn.stroke();
    }
  }
  const roofNeutral = finalizeTexture(rnc, 2, 2);

  // 8. Market stall striped coral/cream awning
  const [ac, a] = makeCanvas(128);
  for (let i = 0; i < 8; i++) {
    a.fillStyle = i % 2 === 0 ? '#ff6f61' : '#fff5e4';
    a.fillRect(i * 16, 0, 16, 128);
  }
  const awning = finalizeTexture(ac, 1, 1);

  // 9. Warm coastal cobblestone plaza
  const [cc, c] = makeCanvas(256);
  c.fillStyle = '#d7ccb8';
  c.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const off = row % 2 === 0 ? 0 : 20;
    for (let x = -20; x < 280; x += 40) {
      const shade = (row * 7 + Math.floor(x / 40) * 13) % 3;
      c.fillStyle = shade === 0 ? '#ebe2d0' : shade === 1 ? '#e2d7c2' : '#d4c6ae';
      c.beginPath();
      c.roundRect(x + off + 2, y + 2, 36, 28, 7);
      c.fill();
      c.strokeStyle = 'rgba(130, 114, 92, 0.25)';
      c.lineWidth = 1.5;
      c.stroke();
    }
  }
  const cobble = finalizeTexture(cc, 4, 4);

  // 10. Soft contact shadow blob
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
  };
}
