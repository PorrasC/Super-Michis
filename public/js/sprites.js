// 16-Bit SNES Super Mario World & Mario Kart Pixel-Art + Real Face / Custom Selfie Renderer (v2.0)

export const COLOR_VARIANTS = [
  { id: 'red', label: 'Roja', primary: '#e52521', secondary: '#ff7675', accent: '#ffd700' },
  { id: 'teal', label: 'Turquesa', primary: '#00b894', secondary: '#55efc4', accent: '#ffeaa7' },
  { id: 'blue', label: 'Azul', primary: '#2563eb', secondary: '#60a5fa', accent: '#fde047' },
  { id: 'purple', label: 'Violeta', primary: '#9333ea', secondary: '#d8b4fe', accent: '#fbbf24' },
  { id: 'orange', label: 'Naranja', primary: '#ea580c', secondary: '#fdba74', accent: '#fef08a' },
  { id: 'pink', label: 'Rosa', primary: '#db2777', secondary: '#f9a8d4', accent: '#fef08a' }
];

const YOSHI_PALETTES = {
  green: { main: '#22c55e', light: '#86efac', dark: '#15803d', saddle: '#ef4444', boots: '#f97316' },
  red: { main: '#ef4444', light: '#fca5a5', dark: '#991b1b', saddle: '#facc15', boots: '#2563eb' },
  blue: { main: '#3b82f6', light: '#93c5fd', dark: '#1d4ed8', saddle: '#f43f5e', boots: '#ec4899' },
  yellow: { main: '#eab308', light: '#fef08a', dark: '#a16207', saddle: '#22c55e', boots: '#ef4444' }
};

export class SpriteRenderer {
  constructor() {
    this.faces = {
      salem: { img: null, photoCanvas: null, pixelCanvas: null, loaded: false },
      luna: { img: null, photoCanvas: null, pixelCanvas: null, loaded: false }
    };
    this.customFaces = new Map(); // dataUrl -> { photoCanvas, pixelCanvas, loaded }
    this.faceStyle = 'photo'; // 'photo' | 'pixel'
    this.showCap = true;

    try {
      const savedStyle = localStorage.getItem('super_michis_face_style');
      if (savedStyle === 'pixel' || savedStyle === 'photo') this.faceStyle = savedStyle;
      const savedCap = localStorage.getItem('super_michis_show_cap');
      if (savedCap === '0') this.showCap = false;
    } catch {}
  }

  setFaceStyle(style) {
    this.faceStyle = style === 'pixel' ? 'pixel' : 'photo';
    try {
      localStorage.setItem('super_michis_face_style', this.faceStyle);
    } catch {}
  }

  setShowCap(show) {
    this.showCap = !!show;
    try {
      localStorage.setItem('super_michis_show_cap', this.showCap ? '1' : '0');
    } catch {}
  }

  async loadFaces() {
    const loadOne = (key, src) =>
      new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          this.faces[key].img = img;
          this.faces[key].photoCanvas = this._buildPhotoCanvas(img);
          this.faces[key].pixelCanvas = this._buildPixelCanvas(img);
          this.faces[key].loaded = true;
          resolve(true);
        };
        img.onerror = () => {
          console.warn(`No se pudo cargar ${src}`);
          resolve(false);
        };
        img.src = src;
      });

    await Promise.all([
      loadOne('salem', '/assets/salem-face.png'),
      loadOne('luna', '/assets/luna-face.png')
    ]);
  }

  registerCustomFace(dataUrl) {
    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) return;
    if (this.customFaces.has(dataUrl)) return;
    const entry = { photoCanvas: null, pixelCanvas: null, loaded: false };
    this.customFaces.set(dataUrl, entry);

    const img = new Image();
    img.onload = () => {
      entry.photoCanvas = this._buildPhotoCanvas(img);
      entry.pixelCanvas = this._buildPixelCanvas(img);
      entry.loaded = true;
    };
    img.src = dataUrl;
  }

  _buildPhotoCanvas(img) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = true;
    g.drawImage(img, 0, 0, 128, 128);
    return c;
  }

  _buildPixelCanvas(img) {
    const low = document.createElement('canvas');
    const size = 22;
    low.width = size;
    low.height = size;
    const lg = low.getContext('2d');
    lg.imageSmoothingEnabled = true;
    lg.drawImage(img, 0, 0, size, size);

    const imgData = lg.getImageData(0, 0, size, size);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 95) {
        d[i + 3] = 0;
        continue;
      }
      d[i + 3] = 255;
      d[i] = Math.min(255, Math.round(d[i] / 28) * 28);
      d[i + 1] = Math.min(255, Math.round(d[i + 1] / 28) * 28);
      d[i + 2] = Math.min(255, Math.round(d[i + 2] / 28) * 28);
    }
    lg.putImageData(imgData, 0, 0);

    const hi = document.createElement('canvas');
    hi.width = 128;
    hi.height = 128;
    const hg = hi.getContext('2d');
    hg.imageSmoothingEnabled = false;
    hg.drawImage(low, 0, 0, 128, 128);
    return hi;
  }

  getFaceCanvas(cat, customAvatar = null) {
    if (cat === 'custom' && customAvatar) {
      if (!this.customFaces.has(customAvatar)) {
        this.registerCustomFace(customAvatar);
      }
      const entry = this.customFaces.get(customAvatar);
      if (entry && entry.loaded) {
        return this.faceStyle === 'pixel' ? entry.pixelCanvas : entry.photoCanvas;
      }
    }
    const entry = this.faces[cat === 'luna' ? 'luna' : 'salem'];
    if (!entry || !entry.loaded) return null;
    return this.faceStyle === 'pixel' ? entry.pixelCanvas : entry.photoCanvas;
  }

  getFaceDataUrl(cat, customAvatar = null) {
    if (cat === 'custom' && customAvatar) {
      const c = this.getFaceCanvas('custom', customAvatar);
      return c ? c.toDataURL() : customAvatar;
    }
    const c = this.getFaceCanvas(cat);
    if (!c) return cat === 'luna' ? '/assets/luna-face.png' : '/assets/salem-face.png';
    return c.toDataURL();
  }

  drawFaceBadge(ctx, cat, cx, cy, radius, colorVariant = null, showCap = this.showCap, customAvatar = null) {
    ctx.save();
    if (colorVariant) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 3, 0, Math.PI * 2);
      ctx.fillStyle = '#14182e';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 1.5, 0, Math.PI * 2);
      ctx.fillStyle = colorVariant.primary;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 1.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fff9db';
      ctx.fill();
    }

    const face = this.getFaceCanvas(cat, customAvatar);
    if (face) {
      ctx.imageSmoothingEnabled = this.faceStyle === 'photo';
      const s = radius * 2.15;
      ctx.drawImage(face, cx - s / 2, cy - s / 2 - radius * 0.08, s, s);
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.85, 0, Math.PI * 2);
      ctx.fillStyle = cat === 'luna' ? '#8c867e' : '#1e1f26';
      ctx.fill();
    }

    if (showCap && colorVariant) {
      this._drawMiniCap(ctx, cx, cy - radius * 0.82, radius * 0.72, colorVariant);
    }
    ctx.restore();
  }

  _drawMiniCap(ctx, x, y, w, color) {
    ctx.save();
    ctx.fillStyle = color.primary;
    ctx.strokeStyle = '#14182e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y + 3, w * 0.75, Math.PI, 0);
    ctx.lineTo(x + w * 0.95, y + 4);
    ctx.lineTo(x - w * 0.8, y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + w * 0.08, y - w * 0.16, Math.max(2.2, w * 0.22), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // --- Draw Yoshi (Mountable / Standalone / Hatching / Revive Bubble) ---
  drawYoshi(ctx, yoshi, time) {
    if (!yoshi || !yoshi.active) return;
    const pal = YOSHI_PALETTES[yoshi.color || 'green'] || YOSHI_PALETTES.green;
    const cx = yoshi.x + yoshi.w / 2;
    const bottomY = yoshi.y + yoshi.h;

    ctx.save();

    // Hatching Egg Animation
    if (yoshi.hatching > 0) {
      const wobble = Math.sin(time * 28) * 0.16;
      ctx.translate(cx, bottomY - 16);
      ctx.rotate(wobble);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#14182e';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Yoshi egg colored spots
      ctx.fillStyle = pal.main;
      ctx.beginPath();
      ctx.arc(-5, -5, 4, 0, Math.PI * 2);
      ctx.arc(5, 3, 4.5, 0, Math.PI * 2);
      ctx.arc(-3, 9, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // Revive Bubble state (1 extra chance!)
    if (yoshi.inReviveBubble) {
      const bob = Math.sin(time * 6) * 5;
      ctx.translate(cx, bottomY - 22 + bob);
      // Mini Yoshi silhouette inside golden-green bubble
      ctx.fillStyle = pal.main;
      ctx.strokeStyle = '#14182e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(5, -4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#14182e';
      ctx.fillRect(6, -5, 2, 3);

      const grad = ctx.createRadialGradient(-6, -8, 3, 0, 0, 26);
      grad.addColorStop(0, 'rgba(255,255,255,0.7)');
      grad.addColorStop(0.6, 'rgba(134,239,172,0.3)');
      grad.addColorStop(1, 'rgba(250,204,21,0.85)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.font = 'bold 8px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef08a';
      ctx.fillText('¡YOSHI REVIVE!', 0, -32);
      ctx.restore();
      return;
    }

    ctx.translate(cx, bottomY);
    const facing = yoshi.facing || 1;
    ctx.scale(facing, 1);

    const moving = Math.abs(yoshi.vx || 0) > 15;
    const legCycle = moving ? Math.sin(time * (yoshi.fleeing ? 22 : 14)) * 6 : 0;
    const bob = moving ? Math.abs(Math.sin(time * 14)) * 2 : Math.sin(time * 4) * 1;

    // Wings when Blue Yoshi or holding Blue Shell!
    if (yoshi.color === 'blue' || yoshi.mouthPower === 'wings') {
      const flap = Math.sin(time * 22) * 9;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#14182e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, -22 - bob);
      ctx.quadraticCurveTo(-28, -40 + flap, -25, -16 + flap);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Back leg & classic orange boot
    ctx.fillStyle = pal.dark;
    ctx.strokeStyle = '#14182e';
    ctx.lineWidth = 2;
    ctx.fillRect(-10 + legCycle, -13, 8, 9);
    ctx.fillStyle = '#ffffff'; // Boot cuff
    ctx.fillRect(-11 + legCycle, -9, 10, 3);
    ctx.fillStyle = pal.boots;
    ctx.beginPath();
    ctx.roundRect(-12 + legCycle, -6, 14, 7, 3);
    ctx.fill();
    ctx.stroke();

    // Pointed Dinosaur Tail with white underside
    ctx.fillStyle = pal.main;
    ctx.beginPath();
    ctx.moveTo(-14, -17 - bob);
    ctx.lineTo(-32, -21 - bob);
    ctx.lineTo(-14, -8 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-14, -12 - bob);
    ctx.lineTo(-27, -19 - bob);
    ctx.lineTo(-14, -8 - bob);
    ctx.closePath();
    ctx.fill();

    // Main Torso + prominent White Belly
    ctx.fillStyle = pal.main;
    ctx.beginPath();
    ctx.ellipse(-3, -17 - bob, 16, 13, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(3, -14 - bob, 11, 9, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Iconic Red Shell / Saddle on Back with crisp white rim!
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-7, -25 - bob, 11.5, 6.5, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal.saddle;
    ctx.beginPath();
    ctx.ellipse(-8, -27 - bob, 9.5, 5.5, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Shell shine
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(-10, -29 - bob, 3.5, 1.8, -0.22, 0, Math.PI * 2);
    ctx.fill();

    // Front leg & boot
    ctx.fillStyle = pal.main;
    ctx.fillRect(0 - legCycle, -13, 8, 9);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-1 - legCycle, -9, 10, 3);
    ctx.fillStyle = pal.boots;
    ctx.beginPath();
    ctx.roundRect(-2 - legCycle, -6, 14, 7, 3);
    ctx.fill();
    ctx.stroke();

    // Little Yoshi Arm
    ctx.fillStyle = pal.main;
    ctx.beginPath();
    ctx.ellipse(9, -18 - bob, 5, 3.5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Iconic 3-Spike Orange/Red Crest down the back of Yoshi's head & neck!
    ctx.fillStyle = '#f97316';
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.6;
    const spikes = [
      [1, -43 - bob, -7, -45 - bob, -2, -37 - bob],
      [-1, -37 - bob, -10, -37 - bob, -4, -31 - bob],
      [-3, -31 - bob, -11, -30 - bob, -5, -26 - bob]
    ];
    spikes.forEach(([x1, y1, x2, y2, x3, y3]) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // Neck connecting head to body
    ctx.fillStyle = pal.main;
    ctx.strokeStyle = '#14182e';
    ctx.lineWidth = 2;
    ctx.fillRect(1, -35 - bob, 11, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(6, -32 - bob, 7, 13);

    // Classic Yoshi Head Base + White Rounded Lower Cheek!
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(10, -29 - bob, 9.5, 0.1 * Math.PI, 1.05 * Math.PI);
    ctx.fill();
    ctx.stroke();

    // Iconic Big Rounded Green Snout projecting forward!
    ctx.fillStyle = pal.main;
    ctx.beginPath();
    ctx.ellipse(17, -33 - bob, 12.5, 10, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Snout shine & cute nostrils
    ctx.fillStyle = pal.light;
    ctx.beginPath();
    ctx.ellipse(19, -38 - bob, 5, 2.5, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.dark;
    ctx.beginPath();
    ctx.ellipse(23, -35 - bob, 1.5, 2.2, 0.2, 0, Math.PI * 2);
    ctx.ellipse(19, -35.5 - bob, 1.3, 1.9, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Happy smile line along white cheek
    ctx.strokeStyle = '#14182e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(12, -30 - bob, 7.5, 0.25 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Fire glow inside cheeks when holding Red Shell!
    if (yoshi.mouthPower === 'fire') {
      ctx.fillStyle = `rgba(255, 90, 0, ${0.55 + Math.sin(time * 20) * 0.3})`;
      ctx.beginPath();
      ctx.arc(13, -27 - bob, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Back Eye Dome + Tall Expressive Classic Yoshi Eyes on TOP of head!
    ctx.fillStyle = pal.main;
    ctx.beginPath();
    ctx.ellipse(7, -42 - bob, 8.5, 9, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Back eye (peeking right)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(12.5, -43 - bob, 4.2, 7.2, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#14182e';
    ctx.beginPath();
    ctx.ellipse(13.8, -43 - bob, 1.8, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(13.3, -45.5 - bob, 1.4, 1.8);

    // Front eye (big & expressive!)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(7.5, -42.5 - bob, 4.8, 7.8, -0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#14182e';
    ctx.beginPath();
    ctx.ellipse(9.2, -42.5 - bob, 2.2, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(8.4, -45.2 - bob, 1.7, 2.2);

    // Stretchy Red Tongue when attacking!
    if (yoshi.tongueLen > 2) {
      const ty = -29 - bob;
      ctx.strokeStyle = '#14182e';
      ctx.lineWidth = 8.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(22, ty);
      ctx.lineTo(22 + yoshi.tongueLen, ty);
      ctx.stroke();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 4.8;
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(22 + yoshi.tongueLen, ty, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Revive badge overhead when unmounted or fleeing
    if (!yoshi.mounted) {
      ctx.save();
      ctx.font = 'bold 8px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#14182e';
      const txt = yoshi.fleeing ? '¡ATRÁPAME!' : `🥚 ${yoshi.revivesLeft} REVIVIR`;
      ctx.fillText(txt, cx + 1, yoshi.y - 11);
      ctx.fillStyle = yoshi.fleeing ? '#facc15' : '#86efac';
      ctx.fillText(txt, cx, yoshi.y - 12);
      ctx.restore();
    }
  }

  // --- Draw full animated 16-bit character (Salem, Luna, or Custom Selfie!) ---
  drawPlayer(ctx, p, time) {
    const color = COLOR_VARIANTS[(p.colorIdx || 0) % COLOR_VARIANTS.length];
    const isLuna = p.cat === 'luna';
    const isCustom = p.cat === 'custom';
    const isBig = p.powerup === 'big' || p.powerup === 'fire' || p.powerup === 'cape';
    const isFire = p.powerup === 'fire';
    const isCape = p.powerup === 'cape';

    if (p.invuln > 0 && Math.floor(time * 20) % 2 === 0 && !p.inBubble) {
      return;
    }

    const cx = p.x + p.w / 2;
    const bottomY = p.y + p.h;
    const facing = p.facing || 1;
    const anim = p.anim || 'idle';
    const crouching = anim === 'crouch';

    ctx.save();

    if (p.inBubble) {
      const bob = Math.sin(time * 5 + cx * 0.05) * 4;
      const by = p.y + p.h / 2 + bob;
      ctx.save();
      ctx.translate(cx, by);
      this.drawFaceBadge(ctx, p.cat, 0, -2, 16, null, this.showCap, p.customAvatar);
      const grad = ctx.createRadialGradient(-8, -10, 4, 0, 0, 26);
      grad.addColorStop(0, 'rgba(255,255,255,0.65)');
      grad.addColorStop(0.55, 'rgba(130,225,255,0.28)');
      grad.addColorStop(0.85, 'rgba(180,140,255,0.45)');
      grad.addColorStop(1, 'rgba(255,255,255,0.85)');
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.stroke();
      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#14182e';
      ctx.fillText('¡RESCÁTAME!', 1, -31);
      ctx.fillStyle = '#fff200';
      ctx.fillText('¡RESCÁTAME!', 0, -32);
      ctx.restore();
      ctx.restore();
      return;
    }

    // Draw Yoshi underneath player if riding!
    const ridingOffset = p.ridingYoshi ? -20 : 0;
    if (p.ridingYoshi && p.yoshiVisual) {
      this.drawYoshi(ctx, p.yoshiVisual, time);
    }

    ctx.translate(cx, bottomY + ridingOffset);

    if (p.onGround && !p.ridingYoshi) {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const bodyScale = isBig ? 1.16 : 0.96;
    const squashX = crouching ? 1.14 : anim === 'jump' ? 0.92 : 1;
    const squashY = crouching ? 0.72 : anim === 'jump' ? 1.08 : 1;
    ctx.scale(facing * bodyScale * squashX, bodyScale * squashY);

    const furDark = isLuna ? '#59534c' : isCustom ? '#334155' : '#14151c';
    const furMain = isLuna ? '#8e867c' : isCustom ? '#f1c27d' : '#242632';
    const furLight = isLuna ? '#d7cfc4' : isCustom ? '#ffdbac' : '#3a3d4f';

    const suitMain = isFire ? '#fff8e7' : color.primary;
    const suitTrim = isFire ? '#ff5722' : color.secondary;
    const scarfColor = isFire ? '#ff3d00' : color.primary;

    const runSpeed = anim === 'run' ? 18 : 12;
    const walkPhase = anim === 'walk' || anim === 'run' ? Math.sin(time * runSpeed) : 0;
    const bounceY =
      anim === 'walk' || anim === 'run'
        ? Math.abs(Math.sin(time * runSpeed)) * 2.5
        : anim === 'idle'
        ? Math.sin(time * 4) * 0.8
        : 0;

    // 1. Supergato Cape
    if (isCape) {
      const flutter = anim === 'glide' ? Math.sin(time * 24) * 4 : Math.sin(time * 12) * 3;
      const spread = anim === 'glide' ? 28 : anim === 'run' || anim === 'jump' ? 20 : 12;
      ctx.save();
      ctx.fillStyle = '#ffd700';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, -24 - bounceY);
      ctx.quadraticCurveTo(-spread - 4, -22 + flutter, -spread, -5 + flutter);
      ctx.lineTo(-4, -8 - bounceY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 2. Animated Cat Tail (for Salem & Luna; custom human/selfie can still have cute sporty scarf)
    if (!isCustom) {
      const tailWag = Math.sin(time * (anim === 'run' ? 14 : 6)) * 5;
      ctx.save();
      ctx.strokeStyle = '#10121c';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-7, -11 - bounceY);
      ctx.quadraticCurveTo(-17, -15 + tailWag, -15, -24 + tailWag * 0.8);
      ctx.stroke();
      ctx.strokeStyle = furMain;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.restore();
    }

    // 3. Legs
    const leftLegX = anim === 'jump' ? -7 : anim === 'fall' ? -5 : -5 + walkPhase * 6;
    const rightLegX = anim === 'jump' ? 6 : anim === 'fall' ? 5 : 4 - walkPhase * 6;
    const leftLegY = anim === 'jump' ? -9 : -6 - Math.max(0, walkPhase) * 3;
    const rightLegY = anim === 'jump' ? -6 : -6 - Math.max(0, -walkPhase) * 3;

    if (!p.ridingYoshi) {
      this._pxRect(ctx, leftLegX - 3, leftLegY, 7, 7, furDark, '#10121c');
      this._pxRect(ctx, leftLegX - 2, leftLegY + 4, 7, 3, furLight);
    }

    // 4. Body & Overalls
    const bodyTop = -25 - bounceY;
    this._pxRect(ctx, -9, bodyTop, 18, 19, furMain, '#10121c');
    this._pxRect(ctx, -9, bodyTop + 6, 18, 13, suitMain, '#10121c');
    this._pxRect(ctx, -7, bodyTop + 1, 4, 8, suitMain, '#10121c');
    this._pxRect(ctx, 3, bodyTop + 1, 4, 8, suitMain, '#10121c');
    this._pxRect(ctx, -6, bodyTop + 7, 2.5, 2.5, color.accent);
    this._pxRect(ctx, 3.5, bodyTop + 7, 2.5, 2.5, color.accent);
    this._pxRect(ctx, -2, bodyTop + 9, 4, 7, suitTrim);

    if (!p.ridingYoshi) {
      this._pxRect(ctx, rightLegX - 3, rightLegY, 7, 7, furMain, '#10121c');
      this._pxRect(ctx, rightLegX - 2, rightLegY + 4, 7, 3, furLight);
    }

    // 5. Arm
    ctx.save();
    let armAngle = walkPhase * 0.6;
    if (anim === 'jump' || anim === 'victory') armAngle = -1.25;
    else if (anim === 'glide') armAngle = -0.9;
    ctx.translate(4, bodyTop + 6);
    ctx.rotate(armAngle);
    this._pxRect(ctx, -2, -1, 6, 10, furMain, '#10121c');
    this._pxRect(ctx, -2, 6, 6, 3, furLight);
    if (isFire) {
      ctx.fillStyle = '#ff9800';
      ctx.beginPath();
      ctx.arc(2, 8, 3 + Math.sin(time * 24) * 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 6. Bandana / Scarf
    if (this.showCap || isFire) {
      ctx.fillStyle = scarfColor;
      ctx.strokeStyle = '#10121c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-10, bodyTop + 2);
      ctx.lineTo(10, bodyTop + 2);
      ctx.lineTo(5, bodyTop + 8);
      ctx.lineTo(-4, bodyTop + 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 7. REAL FACE (Salem, Luna, or Custom Selfie — Bigger Cartoon Bobblehead "cabezón"!)
    const faceSize = isCustom ? 44 : 36;
    const headY = bodyTop - (isCustom ? 18 : 15) + (crouching ? 3 : 0);
    const faceCanvas = this.getFaceCanvas(p.cat, p.customAvatar);
    if (faceCanvas) {
      ctx.save();
      ctx.imageSmoothingEnabled = this.faceStyle === 'photo';
      const headTilt =
        anim === 'run' ? 0.08 : anim === 'jump' ? -0.07 : anim === 'victory' ? Math.sin(time * 12) * 0.12 : 0;
      ctx.translate(1, headY);
      ctx.rotate(headTilt);
      if (this.faceStyle === 'photo') {
        ctx.shadowColor = 'rgba(0,0,0,0.48)';
        ctx.shadowBlur = 5;
      }
      ctx.drawImage(faceCanvas, -faceSize / 2, -faceSize / 2, faceSize, faceSize);
      ctx.restore();
    } else {
      this._pxRect(ctx, -12, headY - 12, 24, 24, furMain, '#10121c');
    }

    // 8. Cap (scales proportionally with bigger head)
    if (this.showCap) {
      ctx.save();
      ctx.translate(1, headY - (isCustom ? 17 : 14));
      const capScale = isCustom ? 1.2 : 1.05;
      ctx.scale(capScale, capScale);
      const capColor = isFire ? '#ffffff' : color.primary;
      const capBrim = isFire ? '#ff5722' : color.primary;
      ctx.fillStyle = capColor;
      ctx.strokeStyle = '#10121c';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 2, 9, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = capBrim;
      ctx.beginPath();
      ctx.ellipse(6, 2, 7, 2.6, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(1, -2.5, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isFire ? '#ff3d00' : color.primary;
      ctx.font = 'bold 5.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const initial = isCustom ? (p.name ? p.name[0].toUpperCase() : 'M') : isLuna ? 'L' : 'S';
      ctx.fillText(initial, 1, -2.2);
      ctx.restore();
    }

    if (isFire) {
      ctx.strokeStyle = `rgba(255, 160, 0, ${0.4 + Math.sin(time * 16) * 0.25})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -24, 24, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    // Carrying Golden Key indicator
    if (p.hasKey) {
      this.drawKey(ctx, cx + facing * 18, p.y + 8, time);
    }

    // Player name tag in multiplayer (or always for custom characters)
    if ((p.showTag || isCustom) && p.name) {
      ctx.save();
      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      const tagY = p.y + ridingOffset - (isBig ? 24 : 18);
      ctx.fillStyle = 'rgba(20,24,46,0.78)';
      const tw = ctx.measureText(p.name).width + 8;
      ctx.fillRect(cx - tw / 2, tagY - 10, tw, 13);
      ctx.fillStyle = color.secondary;
      ctx.fillText(p.name, cx, tagY);
      ctx.restore();
    }
  }

  // --- Mario Kart Go-Kart Sprite with Real Face ---
  drawKart(ctx, kart, time) {
    const color = COLOR_VARIANTS[(kart.colorIdx || 0) % COLOR_VARIANTS.length];
    ctx.save();
    ctx.translate(kart.x, kart.y);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(3, 5, 22, 16, kart.angle, 0, Math.PI * 2);
    ctx.fill();

    // Star invincibility rainbow halo
    if (kart.starTimer > 0) {
      const hue = (time * 360) % 360;
      ctx.strokeStyle = `hsl(${hue}, 100%, 60%)`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 28 + Math.sin(time * 24) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.save();
    const spinExtra = kart.spinTimer > 0 ? kart.spinTimer * 18 : 0;
    ctx.rotate(kart.angle + spinExtra);

    // Turbo flames behind exhaust
    if (kart.boostTimer > 0 || kart.starTimer > 0) {
      const fl = 14 + Math.random() * 12;
      ctx.fillStyle = kart.starTimer > 0 ? '#38bdf8' : '#f97316';
      ctx.beginPath();
      ctx.moveTo(-20, -6);
      ctx.lineTo(-20 - fl, 0);
      ctx.lineTo(-20, 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(-20, -3);
      ctx.lineTo(-20 - fl * 0.6, 0);
      ctx.lineTo(-20, 3);
      ctx.closePath();
      ctx.fill();
    }

    // 4 chunky SNES Kart wheels
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-17, -17, 11, 6);
    ctx.fillRect(-17, 11, 11, 6);
    // Front wheels tilt slightly when steering
    const steer = (kart.steer || 0) * 0.35;
    [-14, 14].forEach((wy) => {
      ctx.save();
      ctx.translate(12, wy);
      ctx.rotate(steer);
      ctx.fillRect(-5, -3, 10, 6);
      ctx.restore();
    });

    // Kart chassis
    ctx.fillStyle = kart.starTimer > 0 ? `hsl(${(time * 420) % 360}, 90%, 60%)` : color.primary;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-20, -12, 40, 24, 8);
    ctx.fill();
    ctx.stroke();

    // Racing stripe & front bumper
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-16, -3, 34, 6);
    ctx.fillStyle = color.accent;
    ctx.fillRect(14, -10, 6, 20);
    // Rear engine pipes
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-24, -8, 5, 5);
    ctx.fillRect(-24, 3, 5, 5);

    ctx.restore();

    // Real Driver Face upright inside cockpit so players are instantly recognizable!
    this.drawFaceBadge(ctx, kart.cat, 0, -4, 15, color, this.showCap, kart.customAvatar);

    // Name tag above Kart
    if (kart.name) {
      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      const tw = ctx.measureText(kart.name).width + 8;
      ctx.fillStyle = 'rgba(15,23,42,0.78)';
      ctx.fillRect(-tw / 2, -34, tw, 13);
      ctx.fillStyle = kart.isLocal ? '#fef08a' : '#e2e8f0';
      ctx.fillText(kart.name, 0, -24);
    }

    ctx.restore();
  }

  _pxRect(ctx, x, y, w, h, fill, stroke = null) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x, y, w, h);
    }
  }

  // --- Parallax Backgrounds for all 6 Themes (Meadow, Cave, Beach, Snow, Castle, Star World) ---
  drawBackground(ctx, theme, cameraX, viewW, viewH, time) {
    if (theme === 'meadow') {
      const sky = ctx.createLinearGradient(0, 0, 0, viewH);
      sky.addColorStop(0, '#36b5ff');
      sky.addColorStop(0.55, '#8ee3ff');
      sky.addColorStop(1, '#dcf9ff');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, viewW, viewH);

      ctx.save();
      ctx.fillStyle = 'rgba(255, 244, 150, 0.35)';
      ctx.beginPath();
      ctx.arc(viewW - 110, 78, 52 + Math.sin(time * 2) * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff066';
      ctx.beginPath();
      ctx.arc(viewW - 110, 78, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const cloudSpan = 340;
      const cloudOff = -(cameraX * 0.15) % cloudSpan;
      for (let x = cloudOff - cloudSpan; x < viewW + cloudSpan; x += cloudSpan) {
        this._drawSmilingCloud(ctx, x + 70, 75, 1.0, time);
        this._drawSmilingCloud(ctx, x + 230, 125, 0.78, time + 1.4);
      }

      const farSpan = 420;
      const farOff = -(cameraX * 0.25) % farSpan;
      for (let x = farOff - farSpan; x < viewW + farSpan; x += farSpan) {
        this._drawSMWHill(ctx, x + 90, viewH - 40, 140, 210, '#4bc98a', '#35a66f', true);
        this._drawSMWHill(ctx, x + 290, viewH - 40, 120, 155, '#59d696', '#3fb379', true);
      }

      const nearSpan = 360;
      const nearOff = -(cameraX * 0.45) % nearSpan;
      for (let x = nearOff - nearSpan; x < viewW + nearSpan; x += nearSpan) {
        this._drawSMWHill(ctx, x + 40, viewH - 20, 150, 125, '#2ecc71', '#239b56', true);
        this._drawSMWHill(ctx, x + 220, viewH - 20, 115, 95, '#3fe082', '#28b463', false);
      }
    } else if (theme === 'beach') {
      // World 3: Tropical Beach Island!
      const sky = ctx.createLinearGradient(0, 0, 0, viewH);
      sky.addColorStop(0, '#0ea5e9');
      sky.addColorStop(0.55, '#67e8f9');
      sky.addColorStop(1, '#fef9c3');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, viewW, viewH);

      // Warm Tropical Sun
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(viewW - 120, 82, 42, 0, Math.PI * 2);
      ctx.fill();

      // Clouds
      const cSpan = 360;
      const cOff = -(cameraX * 0.14) % cSpan;
      for (let x = cOff - cSpan; x < viewW + cSpan; x += cSpan) {
        this._drawSmilingCloud(ctx, x + 90, 88, 0.9, time);
      }

      // Distant tropical volcano & palm islands
      const iSpan = 420;
      const iOff = -(cameraX * 0.25) % iSpan;
      for (let x = iOff - iSpan; x < viewW + iSpan; x += iSpan) {
        ctx.fillStyle = '#14b8a6';
        ctx.beginPath();
        ctx.ellipse(x + 150, viewH - 95, 110, 48, 0, Math.PI, 0);
        ctx.fill();
        this._drawPalmTree(ctx, x + 135, viewH - 135, time);
        this._drawPalmTree(ctx, x + 320, viewH - 105, time + 1.1);
      }

      // Shimmering ocean horizon
      const seaGrad = ctx.createLinearGradient(0, viewH - 110, 0, viewH);
      seaGrad.addColorStop(0, '#06b6d4');
      seaGrad.addColorStop(1, '#0284c7');
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, viewH - 105, viewW, 105);

      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (let i = 0; i < 16; i++) {
        const wx = ((i * 75 - cameraX * 0.3 + time * 24) % (viewW + 60) + (viewW + 60)) % (viewW + 60) - 30;
        const wy = viewH - 85 + (i % 3) * 26;
        ctx.fillRect(wx, wy, 28, 3);
      }
    } else if (theme === 'snow') {
      // World 4: Snowy Mountain!
      const sky = ctx.createLinearGradient(0, 0, 0, viewH);
      sky.addColorStop(0, '#1e3a8a');
      sky.addColorStop(0.5, '#60a5fa');
      sky.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, viewW, viewH);

      // Snow-capped jagged peaks in parallax
      const pSpan = 380;
      const pOff = -(cameraX * 0.2) % pSpan;
      for (let x = pOff - pSpan; x < viewW + pSpan; x += pSpan) {
        this._drawSnowPeak(ctx, x + 110, viewH - 20, 220, 260, '#93c5fd');
        this._drawSnowPeak(ctx, x + 280, viewH - 20, 190, 210, '#bfdbfe');
      }

      // Pine trees layer
      const tSpan = 220;
      const tOff = -(cameraX * 0.42) % tSpan;
      for (let x = tOff - tSpan; x < viewW + tSpan; x += tSpan) {
        this._drawSnowPine(ctx, x + 70, viewH - 20);
        this._drawSnowPine(ctx, x + 170, viewH - 10);
      }

      // Gentle falling snowflakes
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      for (let i = 0; i < 42; i++) {
        const sx = ((i * 67 + time * (20 + (i % 5) * 6) - cameraX * 0.15) % viewW + viewW) % viewW;
        const sy = ((i * 53 + time * (45 + (i % 4) * 14)) % viewH + viewH) % viewH;
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 3) + 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme === 'star') {
      // Secret Star World: Magical Rainbow Starry Galaxy!
      const sky = ctx.createLinearGradient(0, 0, 0, viewH);
      sky.addColorStop(0, '#090724');
      sky.addColorStop(0.55, '#1e1b4b');
      sky.addColorStop(1, '#4c1d95');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, viewW, viewH);

      // Twinkling colorful stars
      for (let i = 0; i < 55; i++) {
        const sx = ((i * 97 - cameraX * 0.1) % viewW + viewW) % viewW;
        const sy = (i * 61) % (viewH - 40);
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 3 + i));
        ctx.fillStyle = `hsla(${(i * 45 + time * 40) % 360}, 95%, 75%, ${tw})`;
        const sz = i % 4 === 0 ? 5 : 3;
        ctx.fillRect(sx, sy, sz, sz);
      }

      // Giant glowing rainbow star hills in parallax
      const sSpan = 360;
      const sOff = -(cameraX * 0.3) % sSpan;
      for (let x = sOff - sSpan; x < viewW + sSpan; x += sSpan) {
        this._drawSMWHill(ctx, x + 120, viewH - 20, 145, 185, '#7c3aed', '#5b21b6', true);
        this._drawSMWHill(ctx, x + 280, viewH - 20, 120, 130, '#db2777', '#9d174d', true);
      }
    } else if (theme === 'cave') {
      const bg = ctx.createLinearGradient(0, 0, 0, viewH);
      bg.addColorStop(0, '#131129');
      bg.addColorStop(0.6, '#231e4d');
      bg.addColorStop(1, '#312661');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, viewW, viewH);

      const starSpan = 300;
      const starOff = -(cameraX * 0.12) % starSpan;
      for (let x = starOff - starSpan; x < viewW + starSpan; x += starSpan) {
        for (let i = 0; i < 6; i++) {
          const sx = x + ((i * 53) % starSpan);
          const sy = 55 + ((i * 71) % 240);
          const alpha = 0.45 + 0.45 * Math.sin(time * 3 + i * 1.7);
          ctx.fillStyle = i % 2 === 0 ? `rgba(120,240,255,${alpha})` : `rgba(255,150,240,${alpha})`;
          ctx.fillRect(sx, sy, 4, 4);
        }
      }

      const stalSpan = 260;
      const stalOff = -(cameraX * 0.28) % stalSpan;
      ctx.fillStyle = '#1b163b';
      for (let x = stalOff - stalSpan; x < viewW + stalSpan; x += stalSpan) {
        this._drawStalactite(ctx, x + 40, 0, 44, 95);
        this._drawStalactite(ctx, x + 150, 0, 60, 130);
        this._drawStalactite(ctx, x + 225, 0, 32, 70);
      }

      const rockSpan = 380;
      const rockOff = -(cameraX * 0.4) % rockSpan;
      for (let x = rockOff - rockSpan; x < viewW + rockSpan; x += rockSpan) {
        this._drawCavePillar(ctx, x + 110, viewH, 76, 175, '#3b2e73', '#ff79c6');
        this._drawCavePillar(ctx, x + 290, viewH, 58, 125, '#332866', '#50fa7b');
      }
    } else {
      // World 5: Castle
      const bg = ctx.createLinearGradient(0, 0, 0, viewH);
      bg.addColorStop(0, '#18111b');
      bg.addColorStop(0.55, '#2b1523');
      bg.addColorStop(1, '#5c1818');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, viewW, viewH);

      const archSpan = 260;
      const archOff = -(cameraX * 0.25) % archSpan;
      for (let x = archOff - archSpan; x < viewW + archSpan; x += archSpan) {
        ctx.fillStyle = '#231926';
        ctx.fillRect(x, 0, 44, viewH);
        ctx.fillStyle = '#332438';
        ctx.fillRect(x + 6, 0, 8, viewH);

        ctx.fillStyle = '#120a12';
        ctx.beginPath();
        ctx.arc(x + 150, 140, 38, Math.PI, 0);
        ctx.lineTo(x + 188, 250);
        ctx.lineTo(x + 112, 250);
        ctx.closePath();
        ctx.fill();

        const winGrad = ctx.createLinearGradient(0, 100, 0, 250);
        winGrad.addColorStop(0, '#7f1d1d');
        winGrad.addColorStop(1, '#f97316');
        ctx.fillStyle = winGrad;
        ctx.beginPath();
        ctx.arc(x + 150, 144, 30, Math.PI, 0);
        ctx.lineTo(x + 180, 242);
        ctx.lineTo(x + 120, 242);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#18111b';
        ctx.fillRect(x + 147, 110, 6, 134);
        ctx.fillRect(x + 118, 175, 64, 6);
      }

      for (let i = 0; i < 18; i++) {
        const ex = ((i * 89 + time * 24) % (viewW + 40)) - 20;
        const ey = viewH - ((time * 38 + i * 47) % viewH);
        ctx.fillStyle = i % 2 === 0 ? '#fbbf24' : '#fb7185';
        ctx.fillRect(ex, ey, 4, 4);
      }
    }
  }

  _drawPalmTree(ctx, x, y, time) {
    ctx.save();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(x, y + 60);
    ctx.quadraticCurveTo(x - 10, y + 25, x + 6, y);
    ctx.stroke();
    const sway = Math.sin(time * 2 + x) * 4;
    ctx.fillStyle = '#16a34a';
    for (let a = -2.4; a <= 0.6; a += 0.75) {
      ctx.save();
      ctx.translate(x + 6, y);
      ctx.rotate(a + sway * 0.02);
      ctx.beginPath();
      ctx.ellipse(22, 0, 24, 7, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  _drawSnowPeak(ctx, cx, baseY, w, h, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, baseY);
    ctx.lineTo(cx, baseY - h);
    ctx.lineTo(cx + w / 2, baseY);
    ctx.closePath();
    ctx.fill();
    // Snow cap
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.18, baseY - h * 0.64);
    ctx.lineTo(cx, baseY - h);
    ctx.lineTo(cx + w * 0.18, baseY - h * 0.64);
    ctx.lineTo(cx + w * 0.06, baseY - h * 0.56);
    ctx.lineTo(cx - w * 0.06, baseY - h * 0.62);
    ctx.closePath();
    ctx.fill();
  }

  _drawSnowPine(ctx, x, y) {
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.moveTo(x - 24, y);
    ctx.lineTo(x, y - 62);
    ctx.lineTo(x + 24, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(x - 11, y - 34);
    ctx.lineTo(x, y - 62);
    ctx.lineTo(x + 11, y - 34);
    ctx.closePath();
    ctx.fill();
  }

  _drawSmilingCloud(ctx, x, y, scale, time) {
    ctx.save();
    ctx.translate(x, y + Math.sin(time * 1.5) * 3);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#3b82c4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-22, 6, 18, 0, Math.PI * 2);
    ctx.arc(0, -4, 24, 0, Math.PI * 2);
    ctx.arc(24, 6, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-22, 6, 16, 0, Math.PI * 2);
    ctx.arc(0, -4, 22, 0, Math.PI * 2);
    ctx.arc(24, 6, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-24, 4, 48, 18);

    ctx.fillStyle = '#14182e';
    ctx.fillRect(-9, -4, 4, 9);
    ctx.fillRect(5, -4, 4, 9);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-8, -3, 2, 3);
    ctx.fillRect(6, -3, 2, 3);
    ctx.fillStyle = '#fda4af';
    ctx.fillRect(-15, 5, 5, 3);
    ctx.fillRect(10, 5, 5, 3);
    ctx.strokeStyle = '#14182e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 6, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  _drawSMWHill(ctx, cx, baseY, w, h, mainColor, darkColor, withEyes) {
    ctx.save();
    ctx.fillStyle = mainColor;
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, baseY);
    ctx.lineTo(cx - w / 2, baseY - h + w / 2);
    ctx.arc(cx, baseY - h + w / 2, w / 2, Math.PI, 0);
    ctx.lineTo(cx + w / 2, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = darkColor;
    ctx.beginPath();
    ctx.ellipse(cx - w * 0.24, baseY - h * 0.35, w * 0.1, h * 0.08, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + w * 0.26, baseY - h * 0.25, w * 0.09, h * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();

    if (withEyes) {
      const eyeY = baseY - h + w * 0.38;
      ctx.fillStyle = '#14182e';
      ctx.beginPath();
      ctx.ellipse(cx - 10, eyeY, 4.5, 9, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 10, eyeY, 4.5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 11, eyeY - 5, 3, 4);
      ctx.fillRect(cx + 9, eyeY - 5, 3, 4);
    }
    ctx.restore();
  }

  _drawStalactite(ctx, x, y, w, h) {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x + w / 2, y);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();
  }

  _drawCavePillar(ctx, cx, baseY, w, h, color, crystalColor) {
    ctx.fillStyle = color;
    ctx.fillRect(cx - w / 2, baseY - h, w, h);
    ctx.fillStyle = crystalColor;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(cx - 12, baseY - h);
    ctx.lineTo(cx, baseY - h - 22);
    ctx.lineTo(cx + 12, baseY - h);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // --- Tiles & World Blocks ---
  drawTile(ctx, type, x, y, size, theme, time, bumpOffset = 0) {
    if (type === 'V') return; // Invisible block stays invisible until bumped!
    const drawY = y + bumpOffset;

    if (type === 'G') {
      if (theme === 'meadow') {
        ctx.fillStyle = '#c97b36';
        ctx.fillRect(x, drawY, size, size);
        ctx.fillStyle = '#a86125';
        ctx.fillRect(x + 4, drawY + 14, 10, 10);
        ctx.fillRect(x + 20, drawY + 20, 10, 10);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(x, drawY, size, 11);
        ctx.fillStyle = '#86efac';
        ctx.fillRect(x, drawY, size, 4);
        ctx.fillStyle = '#15803d';
        ctx.fillRect(x, drawY + 10, size, 3);
      } else if (theme === 'beach') {
        ctx.fillStyle = '#eab308';
        ctx.fillRect(x, drawY, size, size);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(x, drawY, size, 10);
        ctx.fillStyle = '#ca8a04';
        ctx.fillRect(x + 6, drawY + 18, 6, 4);
        ctx.fillRect(x + 22, drawY + 24, 5, 4);
      } else if (theme === 'snow') {
        ctx.fillStyle = '#64748b';
        ctx.fillRect(x, drawY, size, size);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x, drawY, size, 12);
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(x, drawY + 10, size, 4);
      } else if (theme === 'star') {
        ctx.fillStyle = '#4c1d95';
        ctx.fillRect(x, drawY, size, size);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(x, drawY, size, 8);
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, drawY + 1, size - 2, size - 2);
      } else if (theme === 'cave') {
        ctx.fillStyle = '#483b82';
        ctx.fillRect(x, drawY, size, size);
        ctx.fillStyle = '#6c5ce7';
        ctx.fillRect(x, drawY, size, 8);
        ctx.fillStyle = '#a29bfe';
        ctx.fillRect(x, drawY, size, 3);
        ctx.strokeStyle = '#241b4d';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, drawY + 1, size - 2, size - 2);
      } else {
        ctx.fillStyle = '#575366';
        ctx.fillRect(x, drawY, size, size);
        ctx.fillStyle = '#7c768f';
        ctx.fillRect(x, drawY, size, 6);
        ctx.strokeStyle = '#1f1c29';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, drawY + 1, size - 2, size - 2);
      }
    } else if (type === 'I') {
      // Slippery Ice Block (World 4!)
      const iceGrad = ctx.createLinearGradient(x, drawY, x, drawY + size);
      iceGrad.addColorStop(0, '#e0f2fe');
      iceGrad.addColorStop(0.5, '#7dd3fc');
      iceGrad.addColorStop(1, '#38bdf8');
      ctx.fillStyle = iceGrad;
      ctx.fillRect(x, drawY, size, size);
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, drawY + 1, size - 2, size - 2);
      // Ice glint diagonal
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 6, drawY + 16);
      ctx.lineTo(x + 16, drawY + 6);
      ctx.moveTo(x + 14, drawY + 26);
      ctx.lineTo(x + 28, drawY + 12);
      ctx.stroke();
    } else if (type === 'W') {
      // Tropical Ocean Water Hazard
      const wave = Math.sin(time * 5 + x * 0.08) * 3;
      ctx.fillStyle = 'rgba(6, 182, 212, 0.85)';
      ctx.fillRect(x, drawY + 4 + wave * 0.5, size, size);
      ctx.fillStyle = '#cffafe';
      ctx.fillRect(x, drawY + 3 + wave * 0.5, size, 4);
    } else if (type === 'D') {
      ctx.fillStyle =
        theme === 'meadow'
          ? '#a66028'
          : theme === 'beach'
          ? '#ca8a04'
          : theme === 'snow'
          ? '#475569'
          : theme === 'star'
          ? '#3b0764'
          : theme === 'cave'
          ? '#342a63'
          : '#3d394a';
      ctx.fillRect(x, drawY, size, size);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(x + 6, drawY + 6, 10, 10);
      ctx.fillRect(x + 20, drawY + 20, 10, 10);
    } else if (type === 'B') {
      const base = theme === 'cave' ? '#5c6bc0' : theme === 'castle' ? '#7f1d1d' : theme === 'snow' ? '#0284c7' : '#c2591a';
      const light = theme === 'cave' ? '#9fa8da' : theme === 'castle' ? '#b91c1c' : theme === 'snow' ? '#7dd3fc' : '#e67e22';
      ctx.fillStyle = base;
      ctx.fillRect(x, drawY, size, size);
      ctx.fillStyle = light;
      ctx.fillRect(x + 2, drawY + 2, size - 4, 4);
      ctx.fillRect(x + 2, drawY + size / 2 + 2, size - 4, 4);
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, drawY + 1, size - 2, size - 2);
      ctx.beginPath();
      ctx.moveTo(x, drawY + size / 2);
      ctx.lineTo(x + size, drawY + size / 2);
      ctx.stroke();
    } else if (type === '?' || type === 'M' || type === 'F' || type === 'K' || type === 'Y' || type === 'R' || type === 'E' || type === 'Z') {
      // `?` Block — Yoshi Egg blocks (Y=green, R=red, E=blue, Z=yellow) have a green/egg sparkle tint!
      const isYoshiBlock = type === 'Y' || type === 'R' || type === 'E' || type === 'Z';
      const pulse = Math.sin(time * 7) * 0.5 + 0.5;
      ctx.fillStyle = isYoshiBlock
        ? pulse > 0.5 ? '#22c55e' : '#4ade80'
        : pulse > 0.5 ? '#f59e0b' : '#fbbf24';
      ctx.fillRect(x, drawY, size, size);
      ctx.fillStyle = isYoshiBlock ? '#dcfce7' : '#fef08a';
      ctx.fillRect(x + 2, drawY + 2, size - 4, 4);
      ctx.strokeStyle = isYoshiBlock ? '#14532d' : '#78350f';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + 1, drawY + 1, size - 2, size - 2);
      ctx.font = 'bold 18px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#14182e';
      ctx.fillText(isYoshiBlock ? '🥚' : '?', x + size / 2 + 1, drawY + size / 2 + 2);
      if (!isYoshiBlock) {
        ctx.fillStyle = '#ffffff';
        ctx.fillText('?', x + size / 2, drawY + size / 2 + 1);
      }
    } else if (type === 'U') {
      ctx.fillStyle = '#9ca3af';
      ctx.fillRect(x, drawY, size, size);
      ctx.strokeStyle = '#374151';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + 1, drawY + 1, size - 2, size - 2);
    } else if (type === 'P') {
      if (theme === 'meadow' || theme === 'star') {
        ctx.fillStyle = theme === 'star' ? '#f5d0fe' : '#f8fafc';
        ctx.strokeStyle = theme === 'star' ? '#c026d3' : '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(x, drawY, size, 14, 6);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = '#d97706';
        ctx.fillRect(x, drawY, size, 12);
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(x, drawY, size, 4);
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, drawY + 1, size - 2, 10);
      }
    } else if (type === 'L') {
      const wave = Math.sin(time * 6 + x * 0.08) * 3;
      const grad = ctx.createLinearGradient(0, drawY, 0, drawY + size);
      grad.addColorStop(0, '#fde047');
      grad.addColorStop(0.28, '#f97316');
      grad.addColorStop(1, '#b91c1c');
      ctx.fillStyle = grad;
      ctx.fillRect(x, drawY + 4 + wave * 0.5, size, size);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(x, drawY + 3 + wave * 0.6, size, 4);
    } else if (type === 'S') {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x + 3, drawY + 8, size - 6, 8);
      ctx.strokeStyle = '#14182e';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 3, drawY + 8, size - 6, 8);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 8, drawY + 16);
      ctx.lineTo(x + size - 8, drawY + 22);
      ctx.lineTo(x + 8, drawY + 28);
      ctx.lineTo(x + size - 8, drawY + size - 2);
      ctx.stroke();
      ctx.fillStyle = '#4b5563';
      ctx.fillRect(x + 4, drawY + size - 5, size - 8, 5);
    }
  }

  drawPipe(ctx, pipe, time = 0) {
    const { x, y, w, h } = pipe;
    const isWarp = !!pipe.warpToWorld || !!pipe.warpToNode;
    const isBonus = !!pipe.bonusTarget || !!pipe.exitToMain;
    const isStar = pipe.pipeStyle === 'star';

    let dark = '#166534', mid = '#22c55e', hi = '#86efac', edge = '#052e16';
    if (isStar) {
      dark = '#6b21a8'; mid = '#a855f7'; hi = '#f5d0fe'; edge = '#3b0764';
    } else if (isWarp) {
      dark = '#b45309'; mid = '#facc15'; hi = '#fef9c3'; edge = '#713f12';
    } else if (isBonus) {
      dark = '#0e7490'; mid = '#06b6d4'; hi = '#a5f3fc'; edge = '#164e63';
    }

    const lipH = 22;
    const lipExtra = 6;
    const bodyGrad = ctx.createLinearGradient(x, 0, x + w, 0);
    bodyGrad.addColorStop(0, dark);
    bodyGrad.addColorStop(0.25, mid);
    bodyGrad.addColorStop(0.4, hi);
    bodyGrad.addColorStop(0.65, mid);
    bodyGrad.addColorStop(1, edge);

    ctx.fillStyle = bodyGrad;
    ctx.fillRect(x + 4, y + lipH, w - 8, h - lipH);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x + 4, y + lipH, w - 8, h - lipH);

    ctx.fillRect(x - lipExtra, y, w + lipExtra * 2, lipH);
    ctx.strokeRect(x - lipExtra, y, w + lipExtra * 2, lipH);

    // Floating interactive arrow label above enterable pipes!
    if (isWarp || isBonus) {
      const bob = Math.sin(time * 5) * 3;
      ctx.save();
      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      const label = pipe.label || (isStar ? '⭐ ESTRELLA' : isWarp ? '⬇ WARP' : pipe.exitToMain ? '⬇ SALIR' : '⬇ BONUS');
      ctx.fillStyle = '#14182e';
      ctx.fillText(label, x + w / 2 + 1, y - 10 + bob);
      ctx.fillStyle = isStar ? '#f5d0fe' : isWarp ? '#fef08a' : '#67e8f9';
      ctx.fillText(label, x + w / 2, y - 11 + bob);
      ctx.restore();
    }
  }

  drawPlatform(ctx, plat) {
    ctx.save();
    const shakeX = plat.shaking ? (Math.random() - 0.5) * 4 : 0;
    const x = plat.x + shakeX;
    const y = plat.y;

    if (plat.kind === 'falling') {
      ctx.fillStyle = '#b45309';
      ctx.fillRect(x, y, plat.w, plat.h);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x, y, plat.w, 5);
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, plat.w, plat.h);
    } else {
      ctx.fillStyle = '#eab308';
      ctx.fillRect(x, y, plat.w, plat.h);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(x + 2, y + 2, plat.w - 4, 5);
      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x, y, plat.w, plat.h);
    }
    ctx.restore();
  }

  drawCoin(ctx, x, y, time) {
    const spin = Math.abs(Math.cos(time * 5 + x * 0.03));
    const rx = Math.max(3, 11 * spin);
    ctx.save();
    ctx.translate(x, y + Math.sin(time * 4 + x * 0.05) * 2.5);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (rx > 5) {
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.ellipse(-rx * 0.15, -2, rx * 0.35, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawGoldenFish(ctx, x, y, time) {
    ctx.save();
    const bob = Math.sin(time * 4 + x * 0.04) * 5;
    ctx.translate(x, y + bob);
    ctx.fillStyle = `rgba(255, 224, 60, ${0.25 + 0.15 * Math.sin(time * 8)})`;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    const scaleX = Math.cos(time * 3) * 0.2 + 0.85;
    ctx.scale(scaleX, 1);

    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-20, -10);
    ctx.lineTo(-17, 0);
    ctx.lineTo(-20, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const grad = ctx.createLinearGradient(-12, -12, 14, 12);
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(0.5, '#facc15');
    grad.addColorStop(1, '#d97706');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(2, 0, 15, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#14182e';
    ctx.beginPath();
    ctx.arc(10, -2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawKey(ctx, x, y, time) {
    ctx.save();
    ctx.translate(x, y + Math.sin(time * 5) * 4);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    // Key bow
    ctx.beginPath();
    ctx.arc(-6, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(-6, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    // Key blade
    ctx.fillStyle = '#facc15';
    ctx.fillRect(1, -3, 15, 6);
    ctx.strokeRect(1, -3, 15, 6);
    ctx.fillRect(9, 3, 3, 5);
    ctx.fillRect(13, 3, 3, 5);
    ctx.restore();
  }

  drawLock(ctx, lock, time) {
    ctx.save();
    ctx.translate(lock.x, lock.y);
    const pulse = 1 + Math.sin(time * 6) * 0.06;
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#14182e';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -8, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(8, 0);
    ctx.lineTo(13, 20);
    ctx.lineTo(-13, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.font = 'bold 8px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef08a';
    ctx.fillText('SALIDA SECRETA', 0, -28);
    ctx.restore();
  }

  drawBerry(ctx, b, time) {
    ctx.save();
    ctx.translate(b.x, b.y + Math.sin(time * 4 + b.x) * 2);
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 2, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(2, -9, 6, 3, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fecaca';
    ctx.fillRect(-4, -2, 3, 3);
    ctx.restore();
  }

  drawPowerup(ctx, item, time) {
    ctx.save();
    ctx.translate(item.x + item.w / 2, item.y + item.h / 2);
    const pulse = 1 + Math.sin(time * 8) * 0.07;
    ctx.scale(pulse, pulse);

    if (item.kind === 'milk') {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-10, -6, 20, 20, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-5, -14, 10, 9);
      ctx.strokeRect(-5, -14, 10, 9);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-6, -16, 12, 4);
      ctx.fillRect(-9, 1, 18, 6);
    } else if (item.kind === 'fire') {
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(-2, 4, 4, 10);
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -3, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(0, -3, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.kind === 'cape') {
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.quadraticCurveTo(14, -8, 12, 10);
      ctx.lineTo(0, 14);
      ctx.lineTo(-12, 10);
      ctx.quadraticCurveTo(-14, -8, 0, -14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, -1, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawEnemy(ctx, e, time) {
    if (!e.alive) return;
    ctx.save();
    const cx = e.x + e.w / 2;
    const cy = e.y + e.h / 2;
    ctx.translate(cx, cy);

    if (e.kind === 'koopa_red' || e.kind === 'koopa_blue' || e.kind === 'koopa_yellow') {
      // Special Koopa / Shell enemies (Yoshi gets special powers when eating them!)
      ctx.scale(e.vx >= 0 ? 1 : -1, 1);
      const shellCol = e.kind === 'koopa_red' ? '#ef4444' : e.kind === 'koopa_blue' ? '#3b82f6' : '#eab308';
      ctx.fillStyle = shellCol;
      ctx.strokeStyle = '#14182e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 2, 14, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Shell rim
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(-13, 7, 26, 4);
      // Cute turtle head peeking out
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(13, -3, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#14182e';
      ctx.fillRect(14, -6, 2.5, 4);
    } else if (e.kind === 'mouse') {
      ctx.scale(e.vx >= 0 ? 1 : -1, 1);
      const keyScale = Math.abs(Math.sin(time * 10));
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-3, -10);
      ctx.lineTo(-3, -18);
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.ellipse(-3, -20, 6 * keyScale + 2, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 2, 15, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(8, -1, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'hairball') {
      const rot = time * 6 * (e.vx >= 0 ? 1 : -1);
      ctx.rotate(rot);
      ctx.fillStyle = '#6d4c41';
      ctx.strokeStyle = '#2d1c15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        const r = i % 2 === 0 ? 17 : 12;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.rotate(-rot);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-7, -5, 5, 6);
      ctx.fillRect(2, -5, 5, 6);
      ctx.fillStyle = '#14182e';
      ctx.fillRect(-5, -3, 3, 3);
      ctx.fillRect(3, -3, 3, 3);
    } else if (e.kind === 'vacuum') {
      ctx.scale(e.vx >= 0 ? 1 : -1, 1);
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-15, -11, 28, 22, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-10, -7, 18, 8);
      ctx.fillStyle = '#14182e';
      ctx.fillRect(-6, -5, 4, 4);
      ctx.fillRect(2, -5, 4, 4);
    } else if (e.kind === 'piranha') {
      ctx.fillStyle = '#16a34a';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 2;
      ctx.fillRect(-4, 0, 8, 24);
      ctx.strokeRect(-4, 0, 8, 24);
      const chomp = 0.25 + Math.abs(Math.sin(time * 8)) * 0.45;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, -6, 15, -Math.PI / 2 + chomp, Math.PI * 1.5 - chomp);
      ctx.lineTo(0, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-7, -3, 3, 0, Math.PI * 2);
      ctx.arc(7, -2, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawBoss(ctx, boss, time) {
    if (!boss || !boss.alive) return;
    ctx.save();
    const cx = boss.x + boss.w / 2;
    const cy = boss.y + boss.h / 2;
    ctx.translate(cx, cy);
    if (boss.hurtTimer > 0 && Math.floor(time * 24) % 2 === 0) ctx.globalAlpha = 0.55;
    ctx.scale(boss.facing || -1, 1);

    if (boss.state === 'suck') {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.22)';
      ctx.beginPath();
      ctx.moveTo(42, 4);
      ctx.lineTo(155, -36);
      ctx.lineTo(155, 42);
      ctx.closePath();
      ctx.fill();
    }

    const btnPulse = 0.6 + 0.4 * Math.sin(time * 10);
    ctx.fillStyle = boss.hp === 1 ? '#fde047' : '#ef4444';
    ctx.strokeStyle = '#14182e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-20, -boss.h / 2 - 10, 40, 16, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = `rgba(255,255,255,${btnPulse})`;
    ctx.fillRect(-12, -boss.h / 2 - 6, 24, 5);

    const bodyGrad = ctx.createLinearGradient(0, -36, 0, 36);
    bodyGrad.addColorStop(0, '#94a3b8');
    bodyGrad.addColorStop(0.3, '#475569');
    bodyGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-44, -34, 88, 64, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = boss.hp === 1 ? '#f97316' : '#dc2626';
    ctx.fillRect(-40, -18, 80, 12);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-20, -24, 50, 16);
    ctx.fillStyle = boss.hp === 1 ? '#facc15' : '#ef4444';
    ctx.fillRect(-12, -20, 14, 8);
    ctx.fillRect(10, -20, 14, 8);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-42, 24, 84, 18, 8);
    ctx.fill();
    ctx.restore();

    ctx.save();
    const barW = 120;
    const bx = cx - barW / 2;
    const by = boss.y - 34;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(bx - 3, by - 3, barW + 6, 14);
    ctx.fillStyle = '#374151';
    ctx.fillRect(bx, by, barW, 8);
    ctx.fillStyle = boss.hp === 1 ? '#facc15' : '#ef4444';
    ctx.fillRect(bx, by, (boss.hp / boss.maxHp) * barW, 8);
    ctx.font = 'bold 9px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`MEGA ASPIRADORA (${boss.hp}/${boss.maxHp})`, cx, by - 7);
    ctx.restore();
  }

  drawGoalGate(ctx, goal, time) {
    const { x, baseY, height, tapeY } = goal;
    ctx.save();
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.5;
    ctx.fillRect(x - 16, baseY - height, 10, height);
    ctx.strokeRect(x - 16, baseY - height, 10, height);
    ctx.fillRect(x + 28, baseY - height, 10, height);
    ctx.strokeRect(x + 28, baseY - height, 10, height);

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(x - 11, baseY - height - 6, 9, 0, Math.PI * 2);
    ctx.arc(x + 33, baseY - height - 6, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!goal.crossed) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.fillRect(x - 8, tapeY - 5, 38, 10);
      ctx.strokeRect(x - 8, tapeY - 5, 38, 10);
    }

    ctx.font = 'bold 9px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = Math.sin(time * 6) > 0 ? '#fef08a' : '#ffffff';
    ctx.fillText('META', x + 11, baseY - height - 21);
    ctx.restore();
  }
}
