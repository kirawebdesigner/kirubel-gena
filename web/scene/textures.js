import * as THREE from 'three';
import { getColorMeta } from '../data/gifts.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

/**
 * Rose-terracotta volcanic tuff stone for Bete Giyorgis (color + bump map)
 */
export function createLalibelaStoneTextures() {
  const size = 512;
  const colorCanvas = makeCanvas(size, size);
  const bumpCanvas = makeCanvas(size, size);
  const ctx = colorCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  const rand = mulberry32(1290);

  // Base warm rose-ochre volcanic tuff
  ctx.fillStyle = '#a86452';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Sedimentary carved horizontal bands
  for (let y = 0; y < size; y += 3) {
    const shade = (Math.sin(y * 0.08) * 10 + (rand() - 0.5) * 18) | 0;
    const r = Math.min(255, Math.max(0, 168 + shade));
    const g = Math.min(255, Math.max(0, 102 + Math.floor(shade * 0.7)));
    const b = Math.min(255, Math.max(0, 82 + Math.floor(shade * 0.6)));
    ctx.fillStyle = `rgba(${r},${g},${b},0.35)`;
    ctx.fillRect(0, y, size, 3 + rand() * 3);

    const bv = Math.min(255, Math.max(0, 128 + shade * 2));
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.4)`;
    bCtx.fillRect(0, y, size, 3);
  }

  // Carved chisel marks and rock pores
  for (let i = 0; i < 6000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 9;
    const h = 1 + rand() * 3.5;
    const dark = rand() > 0.45;
    ctx.fillStyle = dark
      ? `rgba(74, 34, 24, ${0.06 + rand() * 0.16})`
      : `rgba(222, 160, 130, ${0.05 + rand() * 0.12})`;
    ctx.fillRect(x, y, w, h);

    bCtx.fillStyle = dark ? 'rgba(50,50,50,0.22)' : 'rgba(220,220,220,0.2)';
    bCtx.fillRect(x, y, w, h);
  }

  // Subtle vertical weathered water streaks
  for (let i = 0; i < 60; i++) {
    const x = rand() * size;
    const w = 2 + rand() * 14;
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, `rgba(60, 30, 22, ${0.05 + rand() * 0.1})`);
    grad.addColorStop(0.5, 'rgba(60, 30, 22, 0.02)');
    grad.addColorStop(1, `rgba(52, 24, 18, ${0.08 + rand() * 0.12})`);
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, w, size);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.repeat.set(2, 2);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  return { map, bumpMap };
}

/**
 * Darker carved pit wall stone texture
 */
export function createPitStoneTexture() {
  const size = 256;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(4211);

  ctx.fillStyle = '#7e483c';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 4) {
    const d = (rand() - 0.5) * 28;
    ctx.fillStyle = `rgba(${Math.round(126 + d)},${Math.round(70 + d * 0.7)},${Math.round(58 + d * 0.55)},0.45)`;
    ctx.fillRect(0, y, size, 5);
  }
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(40,18,12,0.18)' : 'rgba(186,122,98,0.1)';
    ctx.fillRect(rand() * size, rand() * size, 2 + rand() * 8, 1 + rand() * 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(3, 1.5);
  return tex;
}

/**
 * Highland meadow grass ground texture with subtle worn stone/dirt ring around the pit
 */
export function createIslandGrassTexture() {
  const size = 512;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(7731);

  // Base moss/highland green
  const bg = ctx.createRadialGradient(size / 2, size / 2, size * 0.14, size / 2, size / 2, size * 0.52);
  bg.addColorStop(0, '#5a5036');
  bg.addColorStop(0.28, '#4e5d34');
  bg.addColorStop(0.55, '#3b522c');
  bg.addColorStop(1, '#26391f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Soft earthy patches
  for (let i = 0; i < 180; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 8 + rand() * 28;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const warm = rand() > 0.72;
    g.addColorStop(0, warm ? 'rgba(116,94,58,0.2)' : 'rgba(66,94,40,0.22)');
    g.addColorStop(1, 'rgba(50,70,34,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine blade speckles
  for (let i = 0; i < 9000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle =
      rand() > 0.5
        ? `rgba(88, 122, 52, ${0.15 + rand() * 0.2})`
        : `rgba(28, 44, 22, ${0.15 + rand() * 0.2})`;
    ctx.fillRect(x, y, 1.5 + rand() * 2.5, 1.5 + rand() * 2.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Dark volcanic basalt rock for the floating island underside
 */
export function createRockUndersideTexture() {
  const size = 256;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(9901);

  ctx.fillStyle = '#33282a';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = 35 + Math.floor(rand() * 48);
    ctx.fillStyle = `rgba(${v + 16},${v},${v - 2},0.35)`;
    ctx.fillRect(x, y, 3 + rand() * 14, 2 + rand() * 6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(3, 2);
  return tex;
}

/**
 * Soft radial glow sprite for flames, Star of Bethlehem, and lanterns
 */
export function createGlowTexture(inner = 'rgba(255,244,200,1)', mid = 'rgba(255,175,65,0.45)') {
  const size = 128;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.28, mid);
  grad.addColorStop(0.65, 'rgba(255,130,30,0.08)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Draw an Ethiopian geometric diamond / chevron / cross motif on any canvas context
 */
export function drawPatternOnCanvas(ctx, w, h, patternId, baseHex, accentHex) {
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  // Subtle fabric weave texture
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let x = 0; x < w; x += 4) ctx.fillRect(x, 0, 1, h);

  const red = '#a21f2d';
  const green = '#1f6d43';
  const gold = '#e3b23c';
  const ivory = '#f5eedc';
  const ink = '#1a1523';

  if (patternId === 'tibeb') {
    // Classic Ethiopian tibeb woven band + stepped diamonds
    const rows = Math.max(1, Math.round(h / 128));
    const cell = 32;
    for (let r = 0; r < rows; r++) {
      const cy = r * (h / rows) + h / rows / 2;
      // Top & bottom border lines
      ctx.fillStyle = red;
      ctx.fillRect(0, cy - 36, w, 5);
      ctx.fillRect(0, cy + 31, w, 5);
      ctx.fillStyle = gold;
      ctx.fillRect(0, cy - 31, w, 3);
      ctx.fillRect(0, cy + 28, w, 3);
      ctx.fillStyle = green;
      ctx.fillRect(0, cy - 28, w, 3);
      ctx.fillRect(0, cy + 25, w, 3);

      // Stepped diamond row
      for (let x = 0; x < w + cell; x += cell) {
        const cx = x + cell / 2;
        const colors = [red, green, gold];
        const col = colors[Math.floor(x / cell) % 3];
        // Outer diamond
        ctx.fillStyle = ink;
        drawDiamond(ctx, cx, cy, 13, 21);
        ctx.fillStyle = col;
        drawDiamond(ctx, cx, cy, 10, 17);
        ctx.fillStyle = ivory;
        drawDiamond(ctx, cx, cy, 5, 9);
        ctx.fillStyle = gold;
        drawDiamond(ctx, cx, cy, 2.5, 4);
      }
      // Subtle small chevron stitch in gaps
      if (rows > 1) {
        ctx.strokeStyle = 'rgba(26,21,35,0.22)';
        ctx.lineWidth = 2;
        for (let x = 0; x < w; x += 16) {
          ctx.beginPath();
          ctx.moveTo(x, cy - 52);
          ctx.lineTo(x + 8, cy - 42);
          ctx.lineTo(x + 16, cy - 52);
          ctx.stroke();
        }
      }
    }
    return;
  }

  if (patternId === 'crosses') {
    const step = 48;
    ctx.fillStyle = accentHex;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const cx = x + ((y / step) % 2) * (step / 2);
        const cy = y + step / 2;
        drawLalibelaCross(ctx, cx, cy, 13);
      }
    }
    return;
  }

  if (patternId === 'diamonds') {
    const step = 44;
    for (let y = 0; y <= h + step; y += step) {
      for (let x = 0; x <= w + step; x += step) {
        ctx.fillStyle = accentHex;
        drawDiamond(ctx, x, y, step * 0.44, step * 0.44);
        ctx.fillStyle = baseHex;
        drawDiamond(ctx, x, y, step * 0.25, step * 0.25);
        ctx.fillStyle = gold;
        drawDiamond(ctx, x, y, step * 0.1, step * 0.1);
      }
    }
    return;
  }

  if (patternId === 'adey') {
    // Yellow Adey Abeba daisy flowers
    const step = 56;
    for (let y = 20; y < h; y += step) {
      for (let x = 20; x < w; x += step) {
        const cx = x + (((y - 20) / step) % 2) * (step / 2);
        drawAdeyFlower(ctx, cx, y, 16);
      }
    }
    return;
  }

  if (patternId === 'harag') {
    // Traditional manuscript vine & interlace border motif
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3;
    const step = 48;
    for (let y = 0; y < h; y += step) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const yy = y + step / 2 + Math.sin((x / w) * Math.PI * 8) * 12;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();

      for (let x = 16; x < w; x += step) {
        ctx.fillStyle = gold;
        ctx.beginPath();
        ctx.ellipse(x, y + step / 2 - 12, 6, 3, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = red;
        ctx.beginPath();
        ctx.arc(x + 22, y + step / 2 + 12, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return;
  }

  if (patternId === 'stars') {
    const step = 52;
    for (let y = 22; y < h; y += step) {
      for (let x = 22; x < w; x += step) {
        const cx = x + (((y - 22) / step) % 2) * (step / 2);
        ctx.fillStyle = accentHex;
        drawFourPointStar(ctx, cx, y, 14, 4);
        ctx.fillStyle = '#fff9df';
        drawFourPointStar(ctx, cx, y, 6, 2);
      }
    }
    return;
  }

  if (patternId === 'basketry') {
    // Coiled Ethiopian mesob zig-zag weave
    const band = 20;
    for (let y = 0; y < h; y += band) {
      const idx = Math.floor(y / band);
      ctx.fillStyle = idx % 3 === 0 ? accentHex : idx % 3 === 1 ? green : red;
      ctx.beginPath();
      ctx.moveTo(0, y + band);
      for (let x = 0; x <= w; x += 24) {
        ctx.lineTo(x + 12, y + 3);
        ctx.lineTo(x + 24, y + band);
      }
      ctx.lineTo(w, y + band);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }

  if (patternId === 'windows') {
    // Lalibela arched & cruciform window silhouettes
    const step = 64;
    for (let y = 12; y < h; y += step) {
      for (let x = 16; x < w; x += step) {
        ctx.fillStyle = '#2a1816';
        ctx.beginPath();
        ctx.moveTo(x + 4, y + 40);
        ctx.lineTo(x + 4, y + 18);
        ctx.quadraticCurveTo(x + 16, y, x + 28, y + 18);
        ctx.lineTo(x + 28, y + 40);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = gold;
        ctx.fillRect(x + 14.5, y + 10, 3, 28);
        ctx.fillRect(x + 6, y + 23, 20, 3);
      }
    }
    return;
  }

  if (patternId === 'buna') {
    // Ethiopian coffee beans & ceremony cup steam motif
    const step = 44;
    for (let y = 20; y < h; y += step) {
      for (let x = 20; x < w; x += step) {
        const cx = x + (((y - 20) / step) % 2) * (step / 2);
        ctx.save();
        ctx.translate(cx, y);
        ctx.rotate((cx + y) % 3 === 0 ? 0.5 : -0.45);
        ctx.fillStyle = accentHex;
        ctx.beginPath();
        ctx.ellipse(0, 0, 10, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = baseHex;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-7, 0);
        ctx.bezierCurveTo(-2, -3, 2, 3, 7, 0);
        ctx.stroke();
        ctx.restore();
      }
    }
    return;
  }

  if (patternId === 'stripes') {
    const bw = 20;
    for (let i = -h; i < w + h; i += bw * 2) {
      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + bw, 0);
      ctx.lineTo(i + bw - h * 0.45, h);
      ctx.lineTo(i - h * 0.45, h);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }

  if (patternId === 'gilded') {
    // Royal hammered gold foil diamonds & dots
    const step = 48;
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2.5;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        drawDiamondStroke(ctx, x + step / 2, y + step / 2, step * 0.44, step * 0.44);
        ctx.fillStyle = '#f8e2a0';
        ctx.beginPath();
        ctx.arc(x + step / 2, y + step / 2, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return;
  }

  // plain: gentle linen sheen already applied
}

function drawDiamond(ctx, cx, cy, rx, ry) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry);
  ctx.lineTo(cx + rx, cy);
  ctx.lineTo(cx, cy + ry);
  ctx.lineTo(cx - rx, cy);
  ctx.closePath();
  ctx.fill();
}

function drawDiamondStroke(ctx, cx, cy, rx, ry) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry);
  ctx.lineTo(cx + rx, cy);
  ctx.lineTo(cx, cy + ry);
  ctx.lineTo(cx - rx, cy);
  ctx.closePath();
  ctx.stroke();
}

function drawFourPointStar(ctx, cx, cy, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const angle = (i * Math.PI) / 4;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawLalibelaCross(ctx, cx, cy, s) {
  ctx.fillRect(cx - s * 0.18, cy - s, s * 0.36, s * 2);
  ctx.fillRect(cx - s, cy - s * 0.18, s * 2, s * 0.36);
  // Flared cross terminals
  ctx.fillRect(cx - s * 0.42, cy - s, s * 0.84, s * 0.24);
  ctx.fillRect(cx - s * 0.42, cy + s * 0.76, s * 0.84, s * 0.24);
  ctx.fillRect(cx - s, cy - s * 0.42, s * 0.24, s * 0.84);
  ctx.fillRect(cx + s * 0.76, cy - s * 0.42, s * 0.24, s * 0.84);
}

function drawAdeyFlower(ctx, cx, cy, r) {
  ctx.fillStyle = '#f2c12e';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.42, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#734517';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
}

const giftTextureCache = new Map();

export function getGiftPatternTexture(patternId, colorId) {
  const key = `${patternId}:${colorId}`;
  if (giftTextureCache.has(key)) return giftTextureCache.get(key);

  const color = getColorMeta(colorId);
  const canvas = makeCanvas(256, 256);
  const ctx = canvas.getContext('2d');
  drawPatternOnCanvas(ctx, 256, 256, patternId, color.hex, color.accent);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(1.2, 1.2);
  if(giftTextureCache.size>=32)giftTextureCache.delete(giftTextureCache.keys().next().value);
  giftTextureCache.set(key, tex);
  return tex;
}

/**
 * Generates a tileable horizontal tibeb header strip data URL for modals & panels
 */
export function createTibebStripDataUrl(patternId = 'tibeb', colorId = 'ivory') {
  const color = getColorMeta(colorId);
  const canvas = makeCanvas(384, 56);
  const ctx = canvas.getContext('2d');

  // If plain or default tibeb, draw crisp iconic Ethiopian diamond-chevron strip
  if (patternId === 'tibeb' || patternId === 'plain') {
    ctx.fillStyle = '#f5ecd6';
    ctx.fillRect(0, 0, 384, 56);
    const cell = 32;
    const red = '#a21f2d';
    const green = '#246f43';
    const gold = '#e3b23c';
    for (let x = 0; x < 384; x += cell) {
      const cx = x + cell / 2;
      // Top & bottom chevron teeth
      ctx.fillStyle = (x / cell) % 2 === 0 ? red : green;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(cx, 18);
      ctx.lineTo(x + cell, 0);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x, 56);
      ctx.lineTo(cx, 38);
      ctx.lineTo(x + cell, 56);
      ctx.closePath();
      ctx.fill();

      // Center diamond
      ctx.fillStyle = gold;
      drawDiamond(ctx, cx, 28, 12, 14);
      ctx.fillStyle = (x / cell) % 2 === 0 ? green : red;
      drawDiamond(ctx, cx, 28, 7, 8);
      ctx.fillStyle = '#fff8e8';
      drawDiamond(ctx, cx, 28, 3, 3.5);
    }
    // Thin crimson accent border line
    ctx.fillStyle = '#8b1a29';
    ctx.fillRect(0, 52, 384, 4);
  } else {
    drawPatternOnCanvas(ctx, 384, 56, patternId, color.hex, color.accent);
    ctx.fillStyle = 'rgba(227,178,60,0.9)';
    ctx.fillRect(0, 52, 384, 4);
  }
  return canvas.toDataURL('image/png');
}

/**
 * Generates a small swatch background CSS data URL for pattern selection buttons
 */
export function createPatternSwatchUrl(patternId, colorId) {
  const color = getColorMeta(colorId);
  const canvas = makeCanvas(96, 64);
  const ctx = canvas.getContext('2d');
  drawPatternOnCanvas(ctx, 96, 64, patternId, color.hex, color.accent);
  return canvas.toDataURL('image/png');
}
