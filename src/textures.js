import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Fast deterministic hash noise
function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function configureTexture(canvas, { repeatX = 1, repeatY = 1, isColor = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createWoodTextures() {
  const w = 512;
  const h = 512;
  const colorC = makeCanvas(w, h);
  const bumpC = makeCanvas(w, h);
  const roughC = makeCanvas(w, h);

  const cCtx = colorC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  const rCtx = roughC.getContext('2d');

  const cImg = cCtx.createImageData(w, h);
  const bImg = bCtx.createImageData(w, h);
  const rImg = rCtx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const warp =
        Math.sin(nx * Math.PI * 6 + ny * Math.PI * 2) * 0.08 +
        Math.sin(nx * Math.PI * 14 - ny * Math.PI * 4) * 0.025 +
        Math.sin(ny * Math.PI * 8) * 0.03;
      const ring = Math.sin((ny * 18 + warp * 9) * Math.PI * 2) * 0.5 + 0.5;
      const fine = Math.sin((ny * 95 + warp * 22) * Math.PI * 2) * 0.5 + 0.5;
      const pore = hash2(x * 0.7, y * 4.5);

      const t = ring * 0.62 + fine * 0.25 + pore * 0.13;
      // Rich mahogany / walnut tones
      const r = 46 + t * 54;
      const g = 20 + t * 26;
      const b = 12 + t * 14;

      const idx = (y * w + x) * 4;
      cImg.data[idx] = r;
      cImg.data[idx + 1] = g;
      cImg.data[idx + 2] = b;
      cImg.data[idx + 3] = 255;

      const bv = Math.floor(110 + (ring * 0.5 + fine * 0.35 + pore * 0.15) * 90);
      bImg.data[idx] = bv;
      bImg.data[idx + 1] = bv;
      bImg.data[idx + 2] = bv;
      bImg.data[idx + 3] = 255;

      // Lacquered wood: mostly smooth (roughness ~0.28..0.46)
      const rv = Math.floor(68 + (1 - ring) * 42 + pore * 22);
      rImg.data[idx] = rv;
      rImg.data[idx + 1] = rv;
      rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    map: configureTexture(colorC, { repeatX: 2, repeatY: 1, isColor: true }),
    bumpMap: configureTexture(bumpC, { repeatX: 2, repeatY: 1, isColor: false }),
    roughnessMap: configureTexture(roughC, { repeatX: 2, repeatY: 1, isColor: false }),
  };
}

export function createBrushedGoldTextures() {
  const w = 512;
  const h = 128;
  const bumpC = makeCanvas(w, h);
  const ctx = bumpC.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, w, h);

  for (let y = 0; y < h; y++) {
    const shade = Math.floor(115 + hash2(y, 3.1) * 32);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, w, 1);
  }
  return {
    bumpMap: configureTexture(bumpC, { repeatX: 3, repeatY: 1, isColor: false }),
  };
}

export function createPlaqueTexture() {
  const w = 1024;
  const h = 320;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Rich brushed antique brass gradient background
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#4f3717');
  bg.addColorStop(0.22, '#6b4a1f');
  bg.addColorStop(0.5, '#3b270f');
  bg.addColorStop(0.82, '#5c3f18');
  bg.addColorStop(1, '#2b1b0a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Fine horizontal sheen lines
  for (let y = 0; y < h; y += 2) {
    const alpha = 0.03 + hash2(y * 1.3, 9.7) * 0.04;
    ctx.fillStyle = `rgba(255, 224, 150, ${alpha})`;
    ctx.fillRect(0, y, w, 1);
  }

  // Ornate double gold frame
  ctx.strokeStyle = '#e7c16c';
  ctx.lineWidth = 10;
  roundRect(ctx, 20, 20, w - 40, h - 40, 26);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(247, 220, 152, 0.72)';
  ctx.lineWidth = 3;
  roundRect(ctx, 38, 38, w - 76, h - 76, 18);
  ctx.stroke();

  // Filigree snowflakes on sides
  const drawFlake = (cx, cy, rad) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = '#f1d081';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -rad);
      ctx.moveTo(0, -rad * 0.58);
      ctx.lineTo(-rad * 0.28, -rad * 0.78);
      ctx.moveTo(0, -rad * 0.58);
      ctx.lineTo(rad * 0.28, -rad * 0.78);
      ctx.stroke();
    }
    ctx.restore();
  };
  drawFlake(145, h / 2, 42);
  drawFlake(w - 145, h / 2, 42);

  // Subtle top & bottom diamonds
  ctx.fillStyle = '#f5d996';
  for (const x of [240, w - 240]) {
    ctx.beginPath();
    ctx.moveTo(x, h / 2 - 7);
    ctx.lineTo(x + 7, h / 2);
    ctx.lineTo(x, h / 2 + 7);
    ctx.lineTo(x - 7, h / 2);
    ctx.closePath();
    ctx.fill();
  }

  // Engraved metallic text: "2027" + small subtitle
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const txtGrad = ctx.createLinearGradient(0, 75, 0, 225);
  txtGrad.addColorStop(0, '#fff2c2');
  txtGrad.addColorStop(0.45, '#e8bc62');
  txtGrad.addColorStop(1, '#c89238');

  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = txtGrad;
  ctx.font = '600 124px Georgia, "Times New Roman", serif';
  ctx.fillText('2027', w / 2, h / 2 - 22);

  ctx.font = '600 36px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#f8df9c';
  ctx.shadowBlur = 4;
  ctx.fillText('С НОВЫМ ГОДОМ', w / 2, h / 2 + 74);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function createSnowTextures() {
  const s = 512;
  const bumpC = makeCanvas(s, s);
  const bCtx = bumpC.getContext('2d');
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, s, s);

  // Soft snow pillow undulation dots
  for (let i = 0; i < 1600; i++) {
    const x = hash2(i * 1.1, 2.3) * s;
    const y = hash2(i * 2.7, 7.1) * s;
    const rad = 6 + hash2(i, 4.4) * 26;
    const g = bCtx.createRadialGradient(x, y, 0, x, y, rad);
    const bright = hash2(i, 8.8) > 0.45 ? 168 : 98;
    g.addColorStop(0, `rgba(${bright},${bright},${bright},0.16)`);
    g.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = g;
    bCtx.beginPath();
    bCtx.arc(x, y, rad, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Micro crystalline grain
  const roughC = makeCanvas(s, s);
  const rCtx = roughC.getContext('2d');
  const rImg = rCtx.createImageData(s, s);
  for (let i = 0; i < s * s; i++) {
    const n = hash2((i % s) * 1.37, Math.floor(i / s) * 1.91);
    const sparkle = n > 0.965 ? 30 : Math.floor(175 + n * 58);
    const idx = i * 4;
    rImg.data[idx] = sparkle;
    rImg.data[idx + 1] = sparkle;
    rImg.data[idx + 2] = sparkle;
    rImg.data[idx + 3] = 255;
  }
  rCtx.putImageData(rImg, 0, 0);

  return {
    bumpMap: configureTexture(bumpC, { repeatX: 3, repeatY: 3, isColor: false }),
    roughnessMap: configureTexture(roughC, { repeatX: 4, repeatY: 4, isColor: false }),
  };
}

export function createStoneWallTextures() {
  const s = 512;
  const colC = makeCanvas(s, s);
  const bmpC = makeCanvas(s, s);
  const cCtx = colC.getContext('2d');
  const bCtx = bmpC.getContext('2d');

  // Mortar
  cCtx.fillStyle = '#4e4640';
  cCtx.fillRect(0, 0, s, s);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, s, s);

  const rows = 8;
  const rh = s / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4 + (r % 2);
    const offset = (r % 2) * (s / cols) * 0.45;
    for (let c = -1; c <= cols; c++) {
      const sw = s / cols;
      const sx = c * sw + offset + 4;
      const sy = r * rh + 4;
      const w = sw - 8;
      const h = rh - 8;
      const v = hash2(c + 10, r * 3.7);
      const red = Math.floor(110 + v * 42);
      const grn = Math.floor(96 + v * 36);
      const blu = Math.floor(86 + v * 30);

      cCtx.fillStyle = `rgb(${red},${grn},${blu})`;
      roundRect(cCtx, sx, sy, w, h, 8);
      cCtx.fill();

      const bv = Math.floor(145 + v * 65);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      roundRect(bCtx, sx + 2, sy + 2, w - 4, h - 4, 8);
      bCtx.fill();
    }
  }

  return {
    map: configureTexture(colC, { repeatX: 2, repeatY: 0.7, isColor: true }),
    bumpMap: configureTexture(bmpC, { repeatX: 2, repeatY: 0.7, isColor: false }),
  };
}

export function createPlasterWallTextures() {
  const s = 512;
  const colC = makeCanvas(s, s);
  const bmpC = makeCanvas(s, s);
  const cCtx = colC.getContext('2d');
  const bCtx = bmpC.getContext('2d');

  // Cozy warm cream plaster
  cCtx.fillStyle = '#e7d8be';
  cCtx.fillRect(0, 0, s, s);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, s, s);

  for (let i = 0; i < 900; i++) {
    const x = hash2(i, 1.9) * s;
    const y = hash2(i, 6.2) * s;
    const r = 10 + hash2(i, 3.3) * 32;
    const dark = hash2(i, 7.7) > 0.5;
    cCtx.fillStyle = dark ? 'rgba(176,148,112,0.06)' : 'rgba(255,248,232,0.08)';
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    const bv = dark ? 110 : 148;
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.08)`;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  return {
    map: configureTexture(colC, { repeatX: 1.5, repeatY: 1.5, isColor: true }),
    bumpMap: configureTexture(bmpC, { repeatX: 1.5, repeatY: 1.5, isColor: false }),
  };
}

export function createWindowGlowTexture() {
  const s = 256;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');

  const g = ctx.createRadialGradient(s * 0.5, s * 0.62, 10, s * 0.5, s * 0.5, s * 0.72);
  g.addColorStop(0, '#fff7cf');
  g.addColorStop(0.32, '#ffd377');
  g.addColorStop(0.7, '#e58e2f');
  g.addColorStop(1, '#8c3f14');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);

  // Soft curtain drapes along sides
  ctx.fillStyle = 'rgba(120, 48, 22, 0.32)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(s * 0.28, 0);
  ctx.quadraticCurveTo(s * 0.16, s * 0.55, s * 0.08, s);
  ctx.lineTo(0, s);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(s, 0);
  ctx.lineTo(s * 0.72, 0);
  ctx.quadraticCurveTo(s * 0.84, s * 0.55, s * 0.92, s);
  ctx.lineTo(s, s);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createGiftWrapTexture(style = 'crimson-stripes') {
  const s = 256;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');

  if (style === 'crimson-stripes') {
    ctx.fillStyle = '#9c1928';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(244, 200, 108, 0.52)';
    ctx.lineWidth = 10;
    for (let i = -s; i < s * 2; i += 44) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + s, s);
      ctx.stroke();
    }
  } else if (style === 'navy-dots') {
    ctx.fillStyle = '#18345e';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(242, 212, 140, 0.8)';
    for (let y = 16; y < s; y += 32) {
      const shift = (Math.floor(y / 32) % 2) * 16;
      for (let x = 16; x < s; x += 32) {
        ctx.beginPath();
        ctx.arc((x + shift) % s, y, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (style === 'emerald-plaid') {
    ctx.fillStyle = '#124a38';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(232, 188, 96, 0.25)';
    for (let i = 0; i < s; i += 48) {
      ctx.fillRect(i, 0, 8, s);
      ctx.fillRect(0, i, s, 8);
    }
    ctx.fillStyle = 'rgba(182, 34, 48, 0.35)';
    for (let i = 24; i < s; i += 48) {
      ctx.fillRect(i, 0, 3, s);
      ctx.fillRect(0, i, s, 3);
    }
  } else {
    // Ivory gold stars
    ctx.fillStyle = '#efe4cf';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#c89b44';
    for (let i = 0; i < 28; i++) {
      const cx = hash2(i * 1.9, 5.1) * s;
      const cy = hash2(i * 3.1, 2.7) * s;
      ctx.beginPath();
      for (let p = 0; p < 8; p++) {
        const rad = p % 2 === 0 ? 7 : 2.5;
        const ang = (p / 8) * Math.PI * 2;
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
        if (p === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
  }

  return configureTexture(c, { repeatX: 1, repeatY: 1, isColor: true });
}

export function createScarfTexture() {
  const s = 256;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b91c2a';
  ctx.fillRect(0, 0, s, s);

  for (let x = 0; x < s; x += 64) {
    ctx.fillStyle = '#f2e6cf';
    ctx.fillRect(x, 0, 18, s);
    ctx.fillStyle = '#e0b052';
    ctx.fillRect(x + 21, 0, 4, s);
  }
  // Knit ribs
  for (let y = 0; y < s; y += 8) {
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, y, s, 2);
  }
  return configureTexture(c, { repeatX: 4, repeatY: 1, isColor: true });
}

export function createSmokeTexture() {
  const s = 256;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, s, s);

  // Soft billowing layered puff
  const blobs = [
    [128, 128, 92, 0.34],
    [98, 118, 62, 0.25],
    [156, 134, 58, 0.24],
    [126, 98, 56, 0.22],
    [128, 152, 54, 0.18],
  ];
  for (const [bx, by, r, a] of blobs) {
    const g = ctx.createRadialGradient(bx, by, 4, bx, by, r);
    g.addColorStop(0, `rgba(232, 238, 250, ${a})`);
    g.addColorStop(0.55, `rgba(205, 218, 240, ${a * 0.45})`);
    g.addColorStop(1, 'rgba(180, 196, 225, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a studio HDR-like PMREM environment map with crisp curved softboxes
 * so the glass sphere, brass trim, and ornaments show authentic cinematic reflections.
 */
export function createStudioEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x030815);

  // Smooth glowing spherical studio diffusers — guarantees silky curved reflections with zero hard square edges!
  const addOrb = (color, intensity, pos, radius, scaleY = 1.0, scaleZ = 1.0) => {
    const geo = new THREE.SphereGeometry(radius, 20, 14);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos[0], pos[1], pos[2]);
    m.scale.set(1.0, scaleY, scaleZ);
    envScene.add(m);
  };

  // Large warm champagne key softbox dome (upper-left)
  addOrb(0xfff0d2, 2.3, [-10.0, 5.8, 5.8], 3.2, 1.5, 1.0);
  // Subtle left side accent sheen
  addOrb(0xfff6e2, 2.6, [-11.0, 2.2, 1.0], 1.6, 2.2, 1.0);
  // Cool sapphire rim diffuser (upper-right rear)
  addOrb(0x88beff, 2.4, [9.8, 5.6, -3.5], 3.6, 1.3, 1.0);
  // Delicate icy edge strip (right outer shoulder)
  addOrb(0xbbe0ff, 1.9, [10.4, 2.8, 4.4], 1.9, 1.8, 1.0);
  // Soft cool zenith dome glow
  addOrb(0x4672be, 1.05, [0, 12.0, 0], 6.0, 0.4, 1.0);
  // Warm golden lower ring bounce
  addOrb(0xffb55a, 1.2, [0, -9.5, 2.5], 5.2, 0.45, 1.0);

  const target = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return target.texture;
}
