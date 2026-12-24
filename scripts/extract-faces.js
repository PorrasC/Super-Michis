const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ASSETS_DIR = path.join(__dirname, '..', 'assets');
const OUT_DIR = path.join(__dirname, '..', 'public', 'assets');

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

/**
 * Extracts a clean transparent PNG of a cat's head using:
 * 1. Proportional crop around the head & ears
 * 2. Border-seeded BFS flood-fill removing background pixels
 * 3. Smooth elliptical chin/neck cutoff so the head mounts cleanly on pixel bodies
 * 4. Anti-aliased alpha feathering + tight square trim to 128x128
 */
async function extractCatFace(config) {
  const inputPath = path.join(ASSETS_DIR, config.inputFile);
  const outputPath = path.join(OUT_DIR, config.outputFile);

  if (!fs.existsSync(inputPath)) {
    throw new Error(`No se encontró la imagen: ${inputPath}`);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  // Auto-rotate according to EXIF and get real dimensions
  const base = sharp(inputPath).rotate();
  const meta = await base.metadata();
  const imgW = meta.width;
  const imgH = meta.height;

  const cropLeft = clamp(Math.round(imgW * config.crop.left), 0, imgW - 1);
  const cropTop = clamp(Math.round(imgH * config.crop.top), 0, imgH - 1);
  const cropW = clamp(Math.round(imgW * config.crop.width), 1, imgW - cropLeft);
  const cropH = clamp(Math.round(imgH * config.crop.height), 1, imgH - cropTop);

  // Resize cropped head to working resolution for fast, clean segmentation
  const workSize = 256;
  const { data, info } = await sharp(inputPath)
    .rotate()
    .extract({ left: cropLeft, top: cropTop, width: cropW, height: cropH })
    .resize(workSize, workSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;
  const pixels = new Uint8Array(data);
  const visited = new Uint8Array(w * h);
  const isBg = new Uint8Array(w * h);

  // Sample average background colors from top corners for reference
  function getPixel(x, y) {
    const i = (y * w + x) * 4;
    return [pixels[i], pixels[i + 1], pixels[i + 2], pixels[i + 3]];
  }

  // Build queue seeded from top, left, right borders (and bottom outer corners)
  const queue = new Int32Array(w * h);
  let qHead = 0;
  let qTail = 0;

  function enqueue(x, y) {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    const [r, g, b, a] = getPixel(x, y);
    if (a < 10 || config.isBackground(r, g, b, x / w, y / h)) {
      visited[idx] = 1;
      isBg[idx] = 1;
      queue[qTail++] = idx;
    }
  }

  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue(x, 1);
  }
  for (let y = 0; y < h; y++) {
    enqueue(0, y);
    enqueue(1, y);
    enqueue(w - 1, y);
    enqueue(w - 2, y);
  }
  // Bottom outer corners only (leave neck center intact for smooth elliptical chin cut)
  for (let x = 0; x < Math.floor(w * 0.28); x++) {
    enqueue(x, h - 1);
    enqueue(w - 1 - x, h - 1);
  }

  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1]
  ];

  while (qHead < qTail) {
    const idx = queue[qHead++];
    const x = idx % w;
    const y = (idx - x) / w;
    for (let d = 0; d < 4; d++) {
      const nx = x + dirs[d][0];
      const ny = y + dirs[d][1];
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const nIdx = ny * w + nx;
      if (visited[nIdx]) continue;
      const [r, g, b, a] = getPixel(nx, ny);
      if (a < 10 || config.isBackground(r, g, b, nx / w, ny / h)) {
        visited[nIdx] = 1;
        isBg[nIdx] = 1;
        queue[qTail++] = nIdx;
      }
    }
  }

  // Also clear small isolated background pockets between ears if any
  for (let y = 0; y < Math.floor(h * 0.35); y++) {
    for (let x = Math.floor(w * 0.25); x < Math.floor(w * 0.75); x++) {
      const idx = y * w + x;
      if (!isBg[idx]) {
        const [r, g, b] = getPixel(x, y);
        if (config.isStrongBackground && config.isStrongBackground(r, g, b, x / w, y / h)) {
          isBg[idx] = 1;
        }
      }
    }
  }

  // Build soft alpha channel from isBg + neck/chin elliptical cutoff
  const alpha = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const pAlpha = pixels[idx * 4 + 3] / 255;
      if (isBg[idx] || pAlpha < 0.05) {
        alpha[idx] = 0;
        continue;
      }

      // Smooth rounded chin/neck cutoff at the bottom so the face blends cleanly onto 16-bit bodies
      const nx = x / w;
      const ny = y / h;
      const cx = config.chinEllipse.cx;
      const cy = config.chinEllipse.cy;
      const rx = config.chinEllipse.rx;
      const ry = config.chinEllipse.ry;

      let a = 1.0;
      if (ny > cy) {
        const dx = (nx - cx) / rx;
        const dy = (ny - cy) / ry;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 1.0) {
          a = 0;
        } else if (dist > 0.88) {
          a = (1.0 - dist) / 0.12;
        }
      }
      alpha[idx] = a * pAlpha;
    }
  }

  // Remove isolated tiny noise islands by keeping only the largest connected foreground component
  const compId = new Int32Array(w * h);
  let nextComp = 1;
  let bestComp = 0;
  let bestCount = 0;

  for (let i = 0; i < w * h; i++) {
    if (alpha[i] > 0.2 && compId[i] === 0) {
      let head = 0;
      let tail = 0;
      queue[tail++] = i;
      compId[i] = nextComp;
      while (head < tail) {
        const cur = queue[head++];
        const cx = cur % w;
        const cy = (cur - cx) / w;
        for (let d = 0; d < 4; d++) {
          const nx = cx + dirs[d][0];
          const ny = cy + dirs[d][1];
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          const nIdx = ny * w + nx;
          if (alpha[nIdx] > 0.2 && compId[nIdx] === 0) {
            compId[nIdx] = nextComp;
            queue[tail++] = nIdx;
          }
        }
      }
      if (tail > bestCount) {
        bestCount = tail;
        bestComp = nextComp;
      }
      nextComp++;
    }
  }

  for (let i = 0; i < w * h; i++) {
    if (compId[i] !== bestComp) {
      alpha[i] = 0;
    }
  }

  // Gentle 1-pixel edge feathering for crisp anti-aliased silhouette
  const smoothAlpha = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (alpha[idx] === 0) {
        smoothAlpha[idx] = 0;
        continue;
      }
      let sum = 0;
      let cnt = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
            sum += alpha[ny * w + nx];
            cnt++;
          }
        }
      }
      const avg = sum / cnt;
      // Preserve interior opacity, feather edges slightly
      smoothAlpha[idx] = avg < 0.85 ? avg : alpha[idx];
    }
  }

  // Write final alpha & slight brightness/contrast boost for Salem so black cat details shine on dark stages
  let minX = w, minY = h, maxX = 0, maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const pIdx = idx * 4;
      const aByte = clamp(Math.round(smoothAlpha[idx] * 255), 0, 255);
      pixels[pIdx + 3] = aByte;

      if (aByte > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;

        if (config.enhance) {
          const [r, g, b] = config.enhance(pixels[pIdx], pixels[pIdx + 1], pixels[pIdx + 2]);
          pixels[pIdx] = clamp(Math.round(r), 0, 255);
          pixels[pIdx + 1] = clamp(Math.round(g), 0, 255);
          pixels[pIdx + 2] = clamp(Math.round(b), 0, 255);
        }
      } else {
        pixels[pIdx] = 0;
        pixels[pIdx + 1] = 0;
        pixels[pIdx + 2] = 0;
        pixels[pIdx + 3] = 0;
      }
    }
  }

  const pad = 6;
  const trimL = clamp(minX - pad, 0, w - 1);
  const trimT = clamp(minY - pad, 0, h - 1);
  const trimR = clamp(maxX + pad, trimL + 1, w);
  const trimB = clamp(maxY + pad, trimT + 1, h);

  await sharp(Buffer.from(pixels), { raw: { width: w, height: h, channels: 4 } })
    .extract({ left: trimL, top: trimT, width: trimR - trimL, height: trimB - trimT })
    .resize(128, 128, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
      kernel: sharp.kernel.lanczos3
    })
    .png({ compressionLevel: 9 })
    .toFile(outputPath);

  console.log(`✔ Cara extraída: ${config.outputFile} (${imgW}x${imgH} -> 128x128 PNG transparente)`);
}

async function main() {
  // Salem: black cat with bright green-yellow eyes against bright kitchen wall & wooden cabinet top
  await extractCatFace({
    inputFile: 'Salem.jpg',
    outputFile: 'salem-face.png',
    crop: {
      left: 0.21,
      top: 0.03,
      width: 0.39,
      height: 0.33
    },
    isBackground: (r, g, b, nx, ny) => {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      // Never treat green-yellow eyes as background
      const isEye = g > 95 && r > 80 && g > b + 20 && nx > 0.25 && nx < 0.78 && ny > 0.32 && ny < 0.72;
      if (isEye) return false;
      // White/light grey kitchen wall & dishes
      if (lum > 92) return true;
      // Top cabinet strip above ears (brownish/greyish medium tone) & tiny shadow seam between ears
      if (ny < 0.22 && lum > 68) return true;
      if (ny < 0.21 && nx > 0.36 && nx < 0.74 && lum > 44) return true;
      // Bright neutral reflections on left/right edges
      if ((nx < 0.16 || nx > 0.84) && lum > 70) return true;
      if (maxC - minC > 22 && lum > 68 && ny < 0.4) return true;
      return false;
    },
    isStrongBackground: (r, g, b, nx, ny) => {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      return ny < 0.25 && lum > 76;
    },
    chinEllipse: { cx: 0.48, cy: 0.56, rx: 0.42, ry: 0.38 },
    enhance: (r, g, b) => {
      // Subtle lift on shadows so Salem's cute black face and green eyes pop in-game
      return [
        Math.min(255, r * 1.15 + 6),
        Math.min(255, g * 1.16 + 6),
        Math.min(255, b * 1.14 + 6)
      ];
    }
  });

  // Luna: tabby grey cat with dark stripes and white whiskers against clean cool pale blue-grey wall
  await extractCatFace({
    inputFile: 'Luni.jpg',
    outputFile: 'luna-face.png',
    crop: {
      left: 0.36,
      top: 0.235,
      width: 0.41,
      height: 0.21
    },
    isBackground: (r, g, b, nx, ny) => {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      // Pale blue-grey wall behind Luna: cool tint (b > r + 4) and bright
      const isCoolWall = b >= r + 4 && lum > 135;
      // Very bright off-white wall areas
      const isBrightWall = lum > 182 && b >= r - 2;
      // Blue denim jacket at bottom-left corner
      const isJacket = ny > 0.72 && nx < 0.26 && b > r + 14 && lum > 95;
      return isCoolWall || isBrightWall || isJacket;
    },
    isStrongBackground: (r, g, b) => {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      return b >= r + 6 && lum > 155;
    },
    chinEllipse: { cx: 0.52, cy: 0.55, rx: 0.43, ry: 0.40 },
    enhance: (r, g, b) => [
      Math.min(255, r * 1.04 + 2),
      Math.min(255, g * 1.04 + 2),
      Math.min(255, b * 1.03 + 2)
    ]
  });

  console.log('✔ ¡Listo! Caras de Salem y Luna procesadas correctamente.');
}

main().catch((err) => {
  console.error('Error al extraer caras:', err);
  process.exit(1);
});
