import * as THREE from 'three';

function configureColorTexture(canvas: HTMLCanvasElement, maxAnisotropy: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function configureDataTexture(canvas: HTMLCanvasElement, maxAnisotropy: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export interface WoodTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export interface ProceduralTextureBank {
  wood: WoodTextureSet;
  woodDark: WoodTextureSet;
  backdrop: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  gingham: THREE.CanvasTexture;
  saltCap: THREE.CanvasTexture;
  latteArt: THREE.CanvasTexture;
  riceBump: THREE.CanvasTexture;
  labels: Record<string, THREE.CanvasTexture>;
  dispose: () => void;
}

function drawWoodGrain(
  baseHex: string,
  grainHex: string,
  highlightHex: string,
  seedOffset: number,
  maxAnisotropy: number,
  deepTone = false
): WoodTextureSet {
  const size = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Rich subtle plank gradient for warmth and depth
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, baseHex);
  grad.addColorStop(0.5, highlightHex);
  grad.addColorStop(1, baseHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle plank seam stripes
  ctx.fillStyle = grainHex;
  ctx.globalAlpha = deepTone ? 0.25 : 0.14;
  for (let p = 1; p < 4; p++) {
    ctx.fillRect(0, (p * size) / 4 - 1, size, 3);
  }
  ctx.globalAlpha = 1;

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = deepTone ? '#c8c8c8' : '#8f8f8f';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 120; i++) {
    const t = i / 120;
    const yBase = t * size;
    const amp = 4.5 + Math.sin(i * 1.9 + seedOffset) * 4.0;
    const freq = 0.011 + (i % 7) * 0.0024;
    const phase = i * 0.85 + seedOffset;

    ctx.strokeStyle = i % 6 === 0 ? highlightHex : grainHex;
    ctx.globalAlpha = i % 6 === 0 ? 0.2 : 0.18 + (i % 4) * 0.05;
    ctx.lineWidth = 1.4 + (i % 3) * 1.3;
    ctx.beginPath();

    bCtx.strokeStyle = i % 6 === 0 ? '#a8a8a8' : '#525252';
    bCtx.globalAlpha = 0.32;
    bCtx.lineWidth = ctx.lineWidth;
    bCtx.beginPath();

    rCtx.strokeStyle = i % 6 === 0 ? '#747474' : '#bababa';
    rCtx.globalAlpha = 0.26;
    rCtx.lineWidth = ctx.lineWidth;
    rCtx.beginPath();

    for (let x = 0; x <= size; x += 12) {
      const y = yBase + Math.sin(x * freq + phase) * amp;
      if (x === 0) {
        ctx.moveTo(x, y);
        bCtx.moveTo(x, y);
        rCtx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
        bCtx.lineTo(x, y);
        rCtx.lineTo(x, y);
      }
    }
    ctx.stroke();
    bCtx.stroke();
    rCtx.stroke();
  }

  ctx.globalAlpha = 1;
  bCtx.globalAlpha = 1;
  rCtx.globalAlpha = 1;

  // Dual realistic wood knots
  for (let k = 0; k < 2; k++) {
    const knotX = (130 + seedOffset * 80 + k * 210) % (size - 90) + 45;
    const knotY = (160 + seedOffset * 53 + k * 195) % (size - 90) + 45;
    const knotGrad = ctx.createRadialGradient(knotX, knotY, 2, knotX, knotY, 28);
    knotGrad.addColorStop(0, grainHex);
    knotGrad.addColorStop(0.55, 'rgba(92, 42, 8, 0.35)');
    knotGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = knotGrad;
    ctx.beginPath();
    ctx.ellipse(knotX, knotY, 36, 15, 0.12 - k * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = configureColorTexture(albedoCanvas, maxAnisotropy);
  const bumpMap = configureDataTexture(bumpCanvas, maxAnisotropy);
  const roughnessMap = configureDataTexture(roughCanvas, maxAnisotropy);
  [map, bumpMap, roughnessMap].forEach((tex) => {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  });
  return { map, bumpMap, roughnessMap };
}

function drawBackdropTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Sunny sky-blue gradient matching Ular Tangga Ceria
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#58c0f2');
  sky.addColorStop(0.55, '#a8e6fa');
  sky.addColorStop(0.76, '#daf5d8');
  sky.addColorStop(1, '#79c246');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Soft warm cream-white sun glow high center
  const sunGlow = ctx.createRadialGradient(w * 0.5, h * 0.22, 20, w * 0.5, h * 0.22, w * 0.48);
  sunGlow.addColorStop(0, 'rgba(255, 252, 214, 0.72)');
  sunGlow.addColorStop(1, 'rgba(255, 252, 214, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, w, h);

  // Fluffy cartoon clouds in the upper sky
  const drawCloud = (cx: number, cy: number, s: number) => {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(cx, cy, 34 * s, 0, Math.PI * 2);
    ctx.arc(cx - 28 * s, cy + 8 * s, 26 * s, 0, Math.PI * 2);
    ctx.arc(cx + 30 * s, cy + 10 * s, 28 * s, 0, Math.PI * 2);
    ctx.arc(cx + 52 * s, cy + 18 * s, 18 * s, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCloud(160, 140, 1.05);
  drawCloud(830, 175, 0.95);
  drawCloud(500, 110, 0.75);
  drawCloud(280, 290, 0.7);
  drawCloud(760, 320, 0.65);

  // Back rolling bright green meadow hills
  ctx.fillStyle = '#8ad158';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.72);
  ctx.bezierCurveTo(w * 0.28, h * 0.62, w * 0.62, h * 0.76, w, h * 0.66);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Mid vivid grass hill
  ctx.fillStyle = '#62b33b';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.78);
  ctx.bezierCurveTo(w * 0.35, h * 0.86, w * 0.7, h * 0.7, w, h * 0.81);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Foreground lush darker green grass meadow base
  ctx.fillStyle = '#47942a';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.88);
  ctx.bezierCurveTo(w * 0.25, h * 0.82, w * 0.75, h * 0.93, w, h * 0.85);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Subtle decorative grass blades along bottom
  ctx.strokeStyle = '#33751b';
  ctx.lineWidth = 4;
  for (let i = 0; i < 42; i++) {
    const gx = (i / 41) * w;
    const gy = h * 0.94 + (i % 3) * 14;
    ctx.beginPath();
    ctx.moveTo(gx, gy + 26);
    ctx.quadraticCurveTo(gx + (i % 2 === 0 ? -12 : 12), gy, gx + (i % 2 === 0 ? -18 : 18), gy - 14);
    ctx.stroke();
  }

  // Cheerful daisies & colorful tulips along the bottom meadow (just like Ular Tangga Ceria!)
  const drawDaisy = (x: number, y: number, r: number) => {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.55, r * 0.34, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawTulip = (x: number, y: number, r: number, color: string) => {
    ctx.strokeStyle = '#2d6a1a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, y + r * 0.6);
    ctx.lineTo(x, y + r * 2.4);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI);
    ctx.lineTo(x - r, y - r * 0.8);
    ctx.lineTo(x - r * 0.35, y - r * 0.2);
    ctx.lineTo(x, y - r * 0.95);
    ctx.lineTo(x + r * 0.35, y - r * 0.2);
    ctx.lineTo(x + r, y - r * 0.8);
    ctx.closePath();
    ctx.fill();
  };

  drawDaisy(110, 880, 18);
  drawDaisy(260, 910, 22);
  drawDaisy(420, 895, 16);
  drawDaisy(610, 920, 20);
  drawDaisy(790, 885, 18);
  drawDaisy(915, 915, 22);

  drawTulip(175, 865, 19, '#f06292');
  drawTulip(345, 860, 17, '#f8d93b');
  drawTulip(520, 875, 18, '#fb8c00');
  drawTulip(710, 858, 20, '#ef5350');
  drawTulip(860, 865, 18, '#f8d93b');

  return configureColorTexture(canvas, maxAnisotropy);
}

function drawContactShadow(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(26, 9, 2, 0.68)');
  grad.addColorStop(0.55, 'rgba(26, 9, 2, 0.28)');
  grad.addColorStop(1, 'rgba(26, 9, 2, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return configureColorTexture(canvas, maxAnisotropy);
}

function drawGinghamTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff5f5';
  ctx.fillRect(0, 0, size, size);
  const step = 16;
  ctx.fillStyle = 'rgba(220, 38, 38, 0.65)';
  for (let x = 0; x < size; x += step * 2) ctx.fillRect(x, 0, step, size);
  for (let y = 0; y < size; y += step * 2) ctx.fillRect(0, y, size, step);
  const tex = configureColorTexture(canvas, maxAnisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function drawSaltCapTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#f1f5f9');
  grad.addColorStop(0.7, '#cbd5e1');
  grad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Realistic shaker holes in concentric rings
  ctx.fillStyle = '#1e293b';
  const rings = [0, 14, 28];
  rings.forEach((r, idx) => {
    const count = idx === 0 ? 1 : idx === 1 ? 6 : 10;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const hx = size / 2 + Math.cos(a) * r;
      const hy = size / 2 + Math.sin(a) * r;
      ctx.beginPath();
      ctx.arc(hx, hy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  return configureColorTexture(canvas, maxAnisotropy);
}

function drawLatteArtTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#7c451e');
  grad.addColorStop(0.78, '#4a2511');
  grad.addColorStop(1, '#2b1307');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Creamy white heart latte art
  ctx.fillStyle = '#fff5e6';
  ctx.beginPath();
  ctx.moveTo(64, 92);
  ctx.bezierCurveTo(28, 68, 28, 36, 52, 36);
  ctx.bezierCurveTo(60, 36, 64, 46, 64, 48);
  ctx.bezierCurveTo(64, 46, 68, 36, 76, 36);
  ctx.bezierCurveTo(100, 36, 100, 68, 64, 92);
  ctx.fill();
  return configureColorTexture(canvas, maxAnisotropy);
}

function drawRiceBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#707070';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 160; i++) {
    const x = (i * 47) % size;
    const y = (i * 73) % size;
    const ang = (i * 1.1) % Math.PI;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = i % 2 === 0 ? '#dcdcdc' : '#bcbcbc';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const tex = configureDataTexture(canvas, maxAnisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function drawRichLabel(
  opts: {
    bgTop: string;
    bgBot: string;
    borderOuter: string;
    borderInner: string;
    text: string;
    textColor: string;
    ribbonBg?: string;
    art: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  },
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 320;
  const h = 200;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, opts.bgTop);
  grad.addColorStop(1, opts.bgBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle sheen stripe across label
  const sheen = ctx.createLinearGradient(0, 0, w, h);
  sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
  sheen.addColorStop(0.45, 'rgba(255,255,255,0.0)');
  sheen.addColorStop(0.75, 'rgba(255,255,255,0.16)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.06)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  // Double decorative border
  ctx.strokeStyle = opts.borderOuter;
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, w - 14, h - 14);
  ctx.strokeStyle = opts.borderInner;
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  opts.art(ctx, w, h);

  if (opts.ribbonBg) {
    ctx.fillStyle = opts.ribbonBg;
    ctx.fillRect(28, h * 0.24, w - 56, 56);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(28, h * 0.24 + 54, w - 56, 4);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 50px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.strokeText(opts.text, w / 2, h * 0.39);
  ctx.fillStyle = opts.textColor;
  ctx.fillText(opts.text, w / 2, h * 0.39);

  return configureColorTexture(canvas, maxAnisotropy);
}

export function createTextureBank(maxAnisotropy: number): ProceduralTextureBank {
  // Rich deep varnished honey-oak planks matching the warm Ular Tangga frame!
  const wood = drawWoodGrain('#c46a1a', '#6f2e08', '#e39a42', 1.2, maxAnisotropy, false);
  const woodDark = drawWoodGrain('#692c0a', '#311304', '#8f4416', 4.7, maxAnisotropy, true);
  const backdrop = drawBackdropTexture(maxAnisotropy);
  const contactShadow = drawContactShadow(maxAnisotropy);
  const gingham = drawGinghamTexture(maxAnisotropy);
  const saltCap = drawSaltCapTexture(maxAnisotropy);
  const latteArt = drawLatteArtTexture(maxAnisotropy);
  const riceBump = drawRiceBumpTexture(maxAnisotropy);

  const labels: Record<string, THREE.CanvasTexture> = {
    ketchup: drawRichLabel(
      {
        bgTop: '#fffdf7',
        bgBot: '#ffeed9',
        borderOuter: '#dc2626',
        borderInner: '#facc15',
        text: 'SAUS',
        textColor: '#b91c1c',
        ribbonBg: '#fef2f2',
        art: (ctx, w, h) => {
          // Juicy illustrated tomato with specular highlight & basil leaves
          const tx = w / 2;
          const ty = h * 0.72;
          const tg = ctx.createRadialGradient(tx - 10, ty - 10, 4, tx, ty, 32);
          tg.addColorStop(0, '#ff6b6b');
          tg.addColorStop(0.65, '#dc2626');
          tg.addColorStop(1, '#991b1b');
          ctx.fillStyle = tg;
          ctx.beginPath();
          ctx.ellipse(tx, ty, 32, 26, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.beginPath();
          ctx.ellipse(tx - 12, ty - 9, 8, 5, -0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#16a34a';
          ctx.beginPath();
          ctx.moveTo(tx, ty - 22);
          ctx.lineTo(tx - 16, ty - 34);
          ctx.lineTo(tx - 3, ty - 28);
          ctx.lineTo(tx + 14, ty - 34);
          ctx.lineTo(tx + 4, ty - 22);
          ctx.closePath();
          ctx.fill();
        },
      },
      maxAnisotropy
    ),
    milk: drawRichLabel(
      {
        bgTop: '#ffffff',
        bgBot: '#dbeafe',
        borderOuter: '#2563eb',
        borderInner: '#60a5fa',
        text: 'SUSU',
        textColor: '#1e3a8a',
        ribbonBg: '#eff6ff',
        art: (ctx, w, h) => {
          // Splash wave & fresh milk drop
          ctx.fillStyle = '#3b82f6';
          ctx.fillRect(22, h * 0.62, w - 44, 48);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(w / 2, h * 0.56);
          ctx.bezierCurveTo(w / 2 + 24, h * 0.72, w / 2 + 22, h * 0.88, w / 2, h * 0.88);
          ctx.bezierCurveTo(w / 2 - 22, h * 0.88, w / 2 - 24, h * 0.72, w / 2, h * 0.56);
          ctx.fill();
        },
      },
      maxAnisotropy
    ),
    sugar_jar: drawRichLabel(
      {
        bgTop: '#fffcf2',
        bgBot: '#ffedd5',
        borderOuter: '#ea580c',
        borderInner: '#fb923c',
        text: 'GULA',
        textColor: '#9a3412',
        ribbonBg: '#fff7ed',
        art: (ctx, w, h) => {
          // Sparkling sugar cubes & crystals
          ctx.fillStyle = '#fb923c';
          ctx.beginPath();
          ctx.roundRect(w / 2 - 42, h * 0.6, 26, 24, 5);
          ctx.roundRect(w / 2 - 12, h * 0.64, 28, 24, 5);
          ctx.roundRect(w / 2 + 18, h * 0.58, 26, 26, 5);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(w / 2 - 36, h * 0.63, 14, 14);
          ctx.fillRect(w / 2 - 5, h * 0.67, 14, 14);
          ctx.fillRect(w / 2 + 24, h * 0.61, 14, 14);
        },
      },
      maxAnisotropy
    ),
    soy_sauce: drawRichLabel(
      {
        bgTop: '#fef9c3',
        bgBot: '#fde047',
        borderOuter: '#991b1b',
        borderInner: '#d97706',
        text: 'KECAP',
        textColor: '#451a03',
        ribbonBg: '#fffbeb',
        art: (ctx, w, h) => {
          // Bold red wave crest & soybean droplets
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(22, h * 0.6, w - 44, 50);
          ctx.fillStyle = '#facc15';
          for (let i = -1; i <= 1; i++) {
            ctx.beginPath();
            ctx.ellipse(w / 2 + i * 32, h * 0.74, 12, 8, -0.3, 0, Math.PI * 2);
            ctx.fill();
          }
        },
      },
      maxAnisotropy
    ),
    olive_oil: drawRichLabel(
      {
        bgTop: '#fefce8',
        bgBot: '#ecfccb',
        borderOuter: '#4d7c0f',
        borderInner: '#a3e635',
        text: 'MINYAK',
        textColor: '#365314',
        ribbonBg: '#f7fee7',
        art: (ctx, w, h) => {
          // Olive twig + gleaming olives
          ctx.strokeStyle = '#3f6212';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(w / 2 - 48, h * 0.78);
          ctx.quadraticCurveTo(w / 2, h * 0.62, w / 2 + 52, h * 0.74);
          ctx.stroke();
          // Green leaves
          ctx.fillStyle = '#65a30d';
          ctx.beginPath();
          ctx.ellipse(w / 2 - 34, h * 0.66, 18, 8, -0.5, 0, Math.PI * 2);
          ctx.ellipse(w / 2 + 34, h * 0.64, 18, 8, 0.5, 0, Math.PI * 2);
          ctx.fill();
          // Glossy olives
          [
            { x: w / 2 - 14, y: h * 0.76 },
            { x: w / 2 + 14, y: h * 0.77 },
          ].forEach((o) => {
            const og = ctx.createRadialGradient(o.x - 4, o.y - 4, 2, o.x, o.y, 16);
            og.addColorStop(0, '#bef264');
            og.addColorStop(0.6, '#65a30d');
            og.addColorStop(1, '#365314');
            ctx.fillStyle = og;
            ctx.beginPath();
            ctx.ellipse(o.x, o.y, 16, 12, -0.35, 0, Math.PI * 2);
            ctx.fill();
          });
        },
      },
      maxAnisotropy
    ),
    honey_jar: drawRichLabel(
      {
        bgTop: '#fffbeb',
        bgBot: '#fde68a',
        borderOuter: '#b45309',
        borderInner: '#f59e0b',
        text: 'MADU',
        textColor: '#78350f',
        ribbonBg: '#fef3c7',
        art: (ctx, w, h) => {
          // Honeycomb hex cells
          for (let i = -2; i <= 2; i++) {
            const cx = w / 2 + i * 26;
            const cy = h * (i % 2 === 0 ? 0.7 : 0.76);
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            for (let k = 0; k < 6; k++) {
              const a = (k * Math.PI) / 3;
              const px = cx + Math.cos(a) * 13;
              const py = cy + Math.sin(a) * 13;
              if (k === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#92400e';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        },
      },
      maxAnisotropy
    ),
    coffee_bag: drawRichLabel(
      {
        bgTop: '#fef3c7',
        bgBot: '#fcd34d',
        borderOuter: '#5c2d12',
        borderInner: '#92400e',
        text: 'KOPI',
        textColor: '#451a03',
        ribbonBg: '#fffbeb',
        art: (ctx, w, h) => {
          // Roasted coffee beans pair
          [
            { x: w / 2 - 22, y: h * 0.74, rot: -0.45 },
            { x: w / 2 + 22, y: h * 0.73, rot: 0.35 },
          ].forEach((b) => {
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(b.rot);
            const bg = ctx.createRadialGradient(-4, -4, 2, 0, 0, 22);
            bg.addColorStop(0, '#92400e');
            bg.addColorStop(0.65, '#451a03');
            bg.addColorStop(1, '#260d02');
            ctx.fillStyle = bg;
            ctx.beginPath();
            ctx.ellipse(0, 0, 20, 14, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#fde68a';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-14, 0);
            ctx.bezierCurveTo(-5, -6, 5, 6, 14, 0);
            ctx.stroke();
            ctx.restore();
          });
        },
      },
      maxAnisotropy
    ),
    salt_shaker: drawRichLabel(
      {
        bgTop: '#f8fafc',
        bgBot: '#e0f2fe',
        borderOuter: '#0284c7',
        borderInner: '#38bdf8',
        text: 'GARAM',
        textColor: '#0c4a6e',
        ribbonBg: '#f0f9ff',
        art: (ctx, w, h) => {
          // Sparkling diamond crystal icons
          ctx.fillStyle = '#0ea5e9';
          for (let i = -2; i <= 2; i++) {
            const cx = w / 2 + i * 24;
            const cy = h * 0.73;
            ctx.beginPath();
            ctx.moveTo(cx, cy - 11);
            ctx.lineTo(cx + 10, cy);
            ctx.lineTo(cx, cy + 11);
            ctx.lineTo(cx - 10, cy);
            ctx.closePath();
            ctx.fill();
          }
        },
      },
      maxAnisotropy
    ),
  };

  return {
    wood,
    woodDark,
    backdrop,
    contactShadow,
    gingham,
    saltCap,
    latteArt,
    riceBump,
    labels,
    dispose: () => {
      [wood, woodDark].forEach((set) => {
        set.map.dispose();
        set.bumpMap.dispose();
        set.roughnessMap.dispose();
      });
      backdrop.dispose();
      contactShadow.dispose();
      gingham.dispose();
      saltCap.dispose();
      latteArt.dispose();
      riceBump.dispose();
      Object.values(labels).forEach((t) => t.dispose());
    },
  };
}
