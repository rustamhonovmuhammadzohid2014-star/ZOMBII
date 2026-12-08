import * as THREE from 'three';

function createCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function deterministicHash(x: number, y: number, seed = 13): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

export interface ProceduralTextures {
  grassMap: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  grassRoughness: THREE.CanvasTexture;
  roadMap: THREE.CanvasTexture;
  roadBump: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  wallMap: THREE.CanvasTexture;
  wallBump: THREE.CanvasTexture;
  roofMap: THREE.CanvasTexture;
  roofBump: THREE.CanvasTexture;
  crystalMap: THREE.CanvasTexture;
  metalBump: THREE.CanvasTexture;
  shadowDisc: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  runeDecal: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  // 1. AAA Forged Obsidian Sanctuary Slate (Albedo + Bump + Roughness)
  const [gCanvas, gCtx] = createCanvas(512);
  const [gbCanvas, gbCtx] = createCanvas(512);
  const [grCanvas, grCtx] = createCanvas(512);

  gCtx.fillStyle = '#090e1a';
  gCtx.fillRect(0, 0, 512, 512);
  gbCtx.fillStyle = '#242424';
  gbCtx.fillRect(0, 0, 512, 512);
  grCtx.fillStyle = '#ededed';
  grCtx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const px = x * 64;
      const py = y * 64;
      const n = deterministicHash(x, y, 7);
      const tone = Math.round((n - 0.5) * 18);
      const r = Math.min(255, Math.max(0, 34 + tone));
      const g = Math.min(255, Math.max(0, 48 + tone));
      const b = Math.min(255, Math.max(0, 74 + tone));

      // Base slate face with top-left specular bevel gradient
      const tileGrad = gCtx.createLinearGradient(px, py, px + 64, py + 64);
      tileGrad.addColorStop(0, `rgb(${r + 10},${g + 12},${b + 16})`);
      tileGrad.addColorStop(0.55, `rgb(${r},${g},${b})`);
      tileGrad.addColorStop(1, `rgb(${Math.max(0, r - 10)},${Math.max(0, g - 10)},${Math.max(0, b - 12)})`);
      gCtx.fillStyle = tileGrad;
      gCtx.fillRect(px + 2, py + 2, 60, 60);

      // Natural stone micro-grain speckles & hairline cracks
      for (let s = 0; s < 14; s++) {
        const sx = px + 6 + deterministicHash(x * 13 + s, y, 2) * 52;
        const sy = py + 6 + deterministicHash(x, y * 17 + s, 5) * 52;
        gCtx.fillStyle = s % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(2,6,23,0.16)';
        gCtx.fillRect(sx, sy, 2 + (s % 3), 1.5);
      }

      // Inner forged bevel line
      gCtx.strokeStyle = 'rgba(186, 230, 253, 0.16)';
      gCtx.lineWidth = 1.5;
      gCtx.strokeRect(px + 4.5, py + 4.5, 55, 55);

      // Deep dark mortar seam
      gCtx.strokeStyle = 'rgba(4, 7, 16, 0.85)';
      gCtx.lineWidth = 3;
      gCtx.strokeRect(px + 1, py + 1, 62, 62);

      // Subtle Aether inlaid runes on alternating sanctuary tiles
      if ((x + y) % 4 === 0) {
        gCtx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
        gCtx.lineWidth = 1.4;
        gCtx.beginPath();
        gCtx.arc(px + 32, py + 32, 11, 0, Math.PI * 2);
        gCtx.stroke();
        gCtx.fillStyle = 'rgba(56, 189, 248, 0.2)';
        gCtx.beginPath();
        gCtx.arc(px + 32, py + 32, 3.5, 0, Math.PI * 2);
        gCtx.fill();
      } else if ((x * 3 + y) % 5 === 0) {
        gCtx.strokeStyle = 'rgba(2, 6, 23, 0.42)';
        gCtx.lineWidth = 1.3;
        gCtx.beginPath();
        gCtx.moveTo(px + 14, py + 18);
        gCtx.lineTo(px + 30, py + 34);
        gCtx.lineTo(px + 26, py + 48);
        gCtx.stroke();
      }

      // Bump map: raised stone face, chamfered edge, engraved groove
      const bVal = 152 + Math.round((n - 0.5) * 26);
      gbCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      gbCtx.fillRect(px + 3, py + 3, 58, 58);
      gbCtx.strokeStyle = '#d4d4d4';
      gbCtx.lineWidth = 2;
      gbCtx.strokeRect(px + 5, py + 5, 54, 54);
      if ((x + y) % 4 === 0) {
        gbCtx.strokeStyle = '#606060';
        gbCtx.lineWidth = 2;
        gbCtx.beginPath();
        gbCtx.arc(px + 32, py + 32, 11, 0, Math.PI * 2);
        gbCtx.stroke();
      }

      // Roughness map: smoother polished center (~0.55), matte mortar (~0.92)
      const rVal = Math.round(135 + n * 35);
      grCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      grCtx.fillRect(px + 4, py + 4, 56, 56);
    }
  }

  const grassMap = new THREE.CanvasTexture(gCanvas);
  grassMap.colorSpace = THREE.SRGBColorSpace;
  grassMap.wrapS = grassMap.wrapT = THREE.RepeatWrapping;
  grassMap.repeat.set(12, 12);
  grassMap.anisotropy = maxAnisotropy;

  const grassBump = new THREE.CanvasTexture(gbCanvas);
  grassBump.wrapS = grassBump.wrapT = THREE.RepeatWrapping;
  grassBump.repeat.set(12, 12);
  grassBump.anisotropy = maxAnisotropy;

  const grassRoughness = new THREE.CanvasTexture(grCanvas);
  grassRoughness.wrapS = grassRoughness.wrapT = THREE.RepeatWrapping;
  grassRoughness.repeat.set(12, 12);

  // 2. Ornate Forged Sanctuary Flagstone Road (Albedo + Bump)
  const [rCanvas, rCtx] = createCanvas(512);
  const [rbCanvas, rbCtx] = createCanvas(512);
  rCtx.fillStyle = '#0f172a';
  rCtx.fillRect(0, 0, 512, 512);
  rbCtx.fillStyle = '#303030';
  rbCtx.fillRect(0, 0, 512, 512);

  const stonePalette = ['#4b5a75', '#3e4c66', '#566682', '#35435c'];
  for (let row = 0; row < 4; row++) {
    const offset = (row % 2) * 64;
    for (let col = -1; col < 5; col++) {
      const rx = col * 128 + offset + 5;
      const ry = row * 128 + 5;
      const baseHex = stonePalette[(row * 3 + col + 4) % stonePalette.length];
      const grad = rCtx.createLinearGradient(rx, ry, rx + 118, ry + 118);
      grad.addColorStop(0, baseHex);
      grad.addColorStop(1, '#293549');
      rCtx.fillStyle = grad;
      rCtx.fillRect(rx, ry, 118, 118);

      // Chiseled edge highlight + recessed gold/cyan trim
      rCtx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
      rCtx.lineWidth = 3;
      rCtx.strokeRect(rx + 4, ry + 4, 110, 110);
      rCtx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
      rCtx.lineWidth = 1.5;
      rCtx.strokeRect(rx + 14, ry + 14, 90, 90);

      for (let d = 0; d < 12; d++) {
        const dx = rx + 10 + deterministicHash(col * 7 + d, row, 19) * 98;
        const dy = ry + 10 + deterministicHash(col, row * 11 + d, 23) * 98;
        rCtx.fillStyle = d % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(2,6,23,0.18)';
        rCtx.fillRect(dx, dy, 3, 2);
      }

      rbCtx.fillStyle = '#a8a8a8';
      rbCtx.fillRect(rx + 2, ry + 2, 114, 114);
      rbCtx.strokeStyle = '#dfdfdf';
      rbCtx.lineWidth = 3;
      rbCtx.strokeRect(rx + 6, ry + 6, 106, 106);
      rbCtx.strokeStyle = '#6c6c6c';
      rbCtx.lineWidth = 2;
      rbCtx.strokeRect(rx + 14, ry + 14, 90, 90);
    }
  }
  const roadMap = new THREE.CanvasTexture(rCanvas);
  roadMap.colorSpace = THREE.SRGBColorSpace;
  roadMap.wrapS = roadMap.wrapT = THREE.RepeatWrapping;
  roadMap.repeat.set(4, 4);
  roadMap.anisotropy = maxAnisotropy;

  const roadBump = new THREE.CanvasTexture(rbCanvas);
  roadBump.wrapS = roadBump.wrapT = THREE.RepeatWrapping;
  roadBump.repeat.set(4, 4);
  roadBump.anisotropy = maxAnisotropy;

  // 3. Iron-Bound Charred Timber Planks (Albedo + Bump)
  const [wCanvas, wCtx] = createCanvas(512);
  const [wbCanvas, wbCtx] = createCanvas(512);
  wCtx.fillStyle = '#2d1203';
  wCtx.fillRect(0, 0, 512, 512);
  wbCtx.fillStyle = '#303030';
  wbCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6; i++) {
    const py = i * 85 + 3;
    const pGrad = wCtx.createLinearGradient(0, py, 0, py + 79);
    pGrad.addColorStop(0, i % 2 === 0 ? '#853c12' : '#70310e');
    pGrad.addColorStop(0.5, i % 2 === 0 ? '#6e300d' : '#5c270a');
    pGrad.addColorStop(1, '#4a1d06');
    wCtx.fillStyle = pGrad;
    wCtx.fillRect(0, py, 512, 79);

    wbCtx.fillStyle = '#9c9c9c';
    wbCtx.fillRect(0, py + 2, 512, 75);

    for (let g = 0; g < 16; g++) {
      const gy = py + 6 + g * 4.5;
      wCtx.fillStyle = g % 2 === 0 ? 'rgba(251, 191, 36, 0.07)' : 'rgba(15, 6, 2, 0.16)';
      wCtx.fillRect(0, gy, 512, 1.8);
      wbCtx.fillStyle = g % 2 === 0 ? '#aeaeae' : '#7a7a7a';
      wbCtx.fillRect(0, gy, 512, 1.5);
    }

    wCtx.fillStyle = 'rgba(8, 8, 16, 0.78)';
    wCtx.fillRect(0, i * 85, 512, 5);
    for (const rx of [28, 256, 484]) {
      wCtx.fillStyle = '#cbd5e1';
      wCtx.beginPath();
      wCtx.arc(rx, py + 40, 5.5, 0, Math.PI * 2);
      wCtx.fill();
      wCtx.strokeStyle = '#0f172a';
      wCtx.lineWidth = 1.5;
      wCtx.stroke();

      wbCtx.fillStyle = '#f2f2f2';
      wbCtx.beginPath();
      wbCtx.arc(rx, py + 40, 6, 0, Math.PI * 2);
      wbCtx.fill();
    }
  }
  const woodMap = new THREE.CanvasTexture(wCanvas);
  woodMap.colorSpace = THREE.SRGBColorSpace;
  woodMap.wrapS = woodMap.wrapT = THREE.RepeatWrapping;
  woodMap.anisotropy = maxAnisotropy;

  const woodBump = new THREE.CanvasTexture(wbCanvas);
  woodBump.wrapS = woodBump.wrapT = THREE.RepeatWrapping;
  woodBump.anisotropy = maxAnisotropy;

  // 4. Gothic Stone Ashlar Masonry (for Pavilion & Cottage Walls)
  const [waCanvas, waCtx] = createCanvas(512);
  const [wabCanvas, wabCtx] = createCanvas(512);
  waCtx.fillStyle = '#111827';
  waCtx.fillRect(0, 0, 512, 512);
  wabCtx.fillStyle = '#282828';
  wabCtx.fillRect(0, 0, 512, 512);

  for (let row = 0; row < 8; row++) {
    const off = (row % 2) * 48;
    for (let col = -1; col < 6; col++) {
      const bx = col * 96 + off + 3;
      const by = row * 64 + 3;
      const n = deterministicHash(col + 4, row, 41);
      const v = Math.round(135 + n * 35);
      waCtx.fillStyle = `rgb(${v},${v + 6},${v + 16})`;
      waCtx.fillRect(bx, by, 90, 58);
      waCtx.strokeStyle = 'rgba(255,255,255,0.16)';
      waCtx.lineWidth = 2;
      waCtx.strokeRect(bx + 2, by + 2, 86, 54);

      wabCtx.fillStyle = `rgb(${155 + Math.round(n * 30)},${155 + Math.round(n * 30)},${155 + Math.round(n * 30)})`;
      wabCtx.fillRect(bx, by, 90, 58);
      wabCtx.strokeStyle = '#dcdcdc';
      wabCtx.lineWidth = 2;
      wabCtx.strokeRect(bx + 2, by + 2, 86, 54);
    }
  }
  const wallMap = new THREE.CanvasTexture(waCanvas);
  wallMap.colorSpace = THREE.SRGBColorSpace;
  wallMap.wrapS = wallMap.wrapT = THREE.RepeatWrapping;
  wallMap.repeat.set(2, 1.5);
  wallMap.anisotropy = maxAnisotropy;

  const wallBump = new THREE.CanvasTexture(wabCanvas);
  wallBump.wrapS = wallBump.wrapT = THREE.RepeatWrapping;
  wallBump.repeat.set(2, 1.5);
  wallBump.anisotropy = maxAnisotropy;

  // 5. Layered Slate Roof Shingles (for Cottages, Shop & Pagoda Roofs)
  const [rfCanvas, rfCtx] = createCanvas(512);
  const [rfbCanvas, rfbCtx] = createCanvas(512);
  rfCtx.fillStyle = '#64748b';
  rfCtx.fillRect(0, 0, 512, 512);
  rfbCtx.fillStyle = '#404040';
  rfbCtx.fillRect(0, 0, 512, 512);

  for (let row = 0; row < 10; row++) {
    const off = (row % 2) * 32;
    const ry = row * 51;
    for (let col = -1; col < 9; col++) {
      const rx = col * 64 + off;
      const n = deterministicHash(col + 3, row, 71);
      const shade = Math.round(170 + n * 48);
      rfCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
      rfCtx.fillRect(rx + 2, ry + 2, 60, 47);
      rfCtx.fillStyle = 'rgba(0,0,0,0.28)';
      rfCtx.fillRect(rx + 2, ry + 45, 60, 4);
      rfCtx.fillStyle = 'rgba(255,255,255,0.18)';
      rfCtx.fillRect(rx + 2, ry + 2, 60, 3);

      rfbCtx.fillStyle = `rgb(${150 + Math.round(n * 45)},${150 + Math.round(n * 45)},${150 + Math.round(n * 45)})`;
      rfbCtx.fillRect(rx + 2, ry + 2, 60, 47);
      rfbCtx.fillStyle = '#383838';
      rfbCtx.fillRect(rx, ry + 46, 64, 5);
    }
  }
  const roofMap = new THREE.CanvasTexture(rfCanvas);
  roofMap.colorSpace = THREE.SRGBColorSpace;
  roofMap.wrapS = roofMap.wrapT = THREE.RepeatWrapping;
  roofMap.repeat.set(3, 3);
  roofMap.anisotropy = maxAnisotropy;

  const roofBump = new THREE.CanvasTexture(rfbCanvas);
  roofBump.wrapS = roofBump.wrapT = THREE.RepeatWrapping;
  roofBump.repeat.set(3, 3);
  roofBump.anisotropy = maxAnisotropy;

  // 6. Astral Obsidian-Crystal Sanctuary Tile
  const [cCanvas, cCtx] = createCanvas(512);
  cCtx.fillStyle = '#082f49';
  cCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const cx = x * 128 + 4;
      const cy = y * 128 + 4;
      const cGrad = cCtx.createRadialGradient(cx + 60, cy + 60, 8, cx + 60, cy + 60, 86);
      cGrad.addColorStop(0, (x + y) % 2 === 0 ? '#0e7490' : '#155e75');
      cGrad.addColorStop(1, '#082f49');
      cCtx.fillStyle = cGrad;
      cCtx.fillRect(cx, cy, 120, 120);
      cCtx.strokeStyle = 'rgba(34, 211, 238, 0.42)';
      cCtx.lineWidth = 3;
      cCtx.strokeRect(cx + 6, cy + 6, 108, 108);
      cCtx.strokeStyle = 'rgba(165, 243, 252, 0.2)';
      cCtx.lineWidth = 1.5;
      cCtx.beginPath();
      cCtx.moveTo(cx + 16, cy + 60);
      cCtx.lineTo(cx + 60, cy + 16);
      cCtx.lineTo(cx + 104, cy + 60);
      cCtx.lineTo(cx + 60, cy + 104);
      cCtx.closePath();
      cCtx.stroke();
    }
  }
  const crystalMap = new THREE.CanvasTexture(cCanvas);
  crystalMap.colorSpace = THREE.SRGBColorSpace;
  crystalMap.wrapS = crystalMap.wrapT = THREE.RepeatWrapping;
  crystalMap.repeat.set(6, 6);
  crystalMap.anisotropy = maxAnisotropy;

  // 7. Brushed Forged Metal Bump Map
  const [mCanvas, mCtx] = createCanvas(256);
  mCtx.fillStyle = '#808080';
  mCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const v = 108 + ((y * 19) % 38);
    mCtx.fillStyle = `rgb(${v},${v},${v})`;
    mCtx.fillRect(0, y, 256, 1);
  }
  const metalBump = new THREE.CanvasTexture(mCanvas);
  metalBump.wrapS = metalBump.wrapT = THREE.RepeatWrapping;

  // 8. Soft Radial Contact Shadow Disc
  const [sCanvas, sCtx] = createCanvas(128);
  const sGrad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  sGrad.addColorStop(0, 'rgba(3, 6, 16, 0.72)');
  sGrad.addColorStop(0.54, 'rgba(4, 8, 20, 0.34)');
  sGrad.addColorStop(1, 'rgba(4, 8, 20, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const shadowDisc = new THREE.CanvasTexture(sCanvas);

  // 9. Soft Volumetric Additive Glow Sprite (for torches, moon aura, crystals)
  const [glCanvas, glCtx] = createCanvas(128);
  const glGrad = glCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
  glGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  glGrad.addColorStop(0.24, 'rgba(255, 255, 255, 0.65)');
  glGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.18)');
  glGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  glCtx.fillStyle = glGrad;
  glCtx.fillRect(0, 0, 128, 128);
  const glowSprite = new THREE.CanvasTexture(glCanvas);
  glowSprite.colorSpace = THREE.SRGBColorSpace;

  // 10. Ground Sanctuary Aether Rune Circle Decal
  const [rnCanvas, rnCtx] = createCanvas(512);
  rnCtx.clearRect(0, 0, 512, 512);
  const cx = 256;
  const cy = 256;
  rnCtx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  rnCtx.lineWidth = 4;
  rnCtx.beginPath();
  rnCtx.arc(cx, cy, 224, 0, Math.PI * 2);
  rnCtx.stroke();
  rnCtx.strokeStyle = 'rgba(244, 63, 94, 0.38)';
  rnCtx.lineWidth = 2.5;
  rnCtx.beginPath();
  rnCtx.arc(cx, cy, 198, 0, Math.PI * 2);
  rnCtx.stroke();
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const x1 = cx + Math.cos(ang) * 198;
    const y1 = cy + Math.sin(ang) * 198;
    const x2 = cx + Math.cos(ang) * 224;
    const y2 = cy + Math.sin(ang) * 224;
    rnCtx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
    rnCtx.lineWidth = 2.5;
    rnCtx.beginPath();
    rnCtx.moveTo(x1, y1);
    rnCtx.lineTo(x2, y2);
    rnCtx.stroke();
  }
  rnCtx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
  rnCtx.lineWidth = 2;
  rnCtx.beginPath();
  for (let i = 0; i <= 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const px = cx + Math.cos(ang) * 172;
    const py = cy + Math.sin(ang) * 172;
    if (i === 0) rnCtx.moveTo(px, py);
    else rnCtx.lineTo(px, py);
  }
  rnCtx.stroke();
  const runeDecal = new THREE.CanvasTexture(rnCanvas);
  runeDecal.colorSpace = THREE.SRGBColorSpace;
  runeDecal.anisotropy = maxAnisotropy;

  return {
    grassMap,
    grassBump,
    grassRoughness,
    roadMap,
    roadBump,
    woodMap,
    woodBump,
    wallMap,
    wallBump,
    roofMap,
    roofBump,
    crystalMap,
    metalBump,
    shadowDisc,
    glowSprite,
    runeDecal,
    dispose: () => {
      grassMap.dispose();
      grassBump.dispose();
      grassRoughness.dispose();
      roadMap.dispose();
      roadBump.dispose();
      woodMap.dispose();
      woodBump.dispose();
      wallMap.dispose();
      wallBump.dispose();
      roofMap.dispose();
      roofBump.dispose();
      crystalMap.dispose();
      metalBump.dispose();
      shadowDisc.dispose();
      glowSprite.dispose();
      runeDecal.dispose();
    },
  };
}
