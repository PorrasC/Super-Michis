// Super Michis v3.0 — 3D Volumetric Perspective Overworld Map (5 Worlds + Secret Star World Constellation)
// Features tilted horizon perspective, extruded 3D island cliffs, cast shadows, 3D landmarks,
// elevated 3D node pedestals with subtle hover/selection lift, and BIG cartoon face markers!

import { WORLD_NODES, NODE_BY_ID, NODE_NEIGHBORS, WORLDS } from './levels.js';
import { COLOR_VARIANTS } from './sprites.js';

export class OverworldMap {
  constructor(sprites, audio) {
    this.sprites = sprites;
    this.audio = audio;

    this.virtualW = 960;
    this.virtualH = 540;

    this.activeMap = 'main'; // 'main' | 'star'
    this.currentNodeId = '1-1';
    this.avatarX = NODE_BY_ID['1-1'].x;
    this.avatarY = NODE_BY_ID['1-1'].y;
    this.moving = null;
    this.unlockAnim = null;
    this.time = 0;

    this.remoteAvatars = new Map();
    this.onEnterLevel = null;
    this.onMoveBroadcast = null;
  }

  setMapView(mapName, save) {
    this.activeMap = mapName === 'star' ? 'star' : 'main';
    const nodesInMap = WORLD_NODES.filter((n) => n.map === this.activeMap);
    const unlockedInMap = nodesInMap.filter((n) => save.unlockedNodes.includes(n.id));
    const target = unlockedInMap[0] || nodesInMap[0];
    if (target) this.setNode(target.id);
  }

  setNode(nodeId) {
    const node = NODE_BY_ID[nodeId] || NODE_BY_ID['1-1'];
    this.activeMap = node.map || 'main';
    this.currentNodeId = node.id;
    this.avatarX = node.x;
    this.avatarY = node.y;
    this.moving = null;
  }

  triggerUnlockAnimation(fromId, toId) {
    if (!NODE_BY_ID[fromId] || !NODE_BY_ID[toId]) return;
    if (NODE_BY_ID[fromId].map !== NODE_BY_ID[toId].map) return;
    this.unlockAnim = { fromId, toId, t: 0, particles: [] };
    this.audio.playSfx('unlock');
  }

  updateRemoteAvatar(id, data) {
    const existing = this.remoteAvatars.get(id);
    if (existing) {
      existing.targetX = data.x;
      existing.targetY = data.y;
      if (data.cat) existing.cat = data.cat;
      if (data.customAvatar !== undefined) existing.customAvatar = data.customAvatar;
      if (data.colorIdx !== undefined) existing.colorIdx = data.colorIdx;
      if (data.name) existing.name = data.name;
    } else {
      this.remoteAvatars.set(id, {
        x: data.x, y: data.y, targetX: data.x, targetY: data.y,
        cat: data.cat || 'luna', customAvatar: data.customAvatar || null,
        colorIdx: data.colorIdx ?? 1, name: data.name || 'Amigo'
      });
    }
  }

  syncRemotePlayers(players, myId) {
    const activeIds = new Set();
    players.forEach((p) => {
      if (p.id === myId) return;
      activeIds.add(p.id);
      if (p.customAvatar) this.sprites.registerCustomFace(p.customAvatar);
      if (!this.remoteAvatars.has(p.id)) {
        const node = NODE_BY_ID[this.currentNodeId] || NODE_BY_ID['1-1'];
        this.remoteAvatars.set(p.id, {
          x: node.x + 24, y: node.y - 10, targetX: node.x + 24, targetY: node.y - 10,
          cat: p.cat, customAvatar: p.customAvatar || null, colorIdx: p.colorIdx, name: p.name
        });
      } else {
        const cur = this.remoteAvatars.get(p.id);
        cur.cat = p.cat; cur.customAvatar = p.customAvatar || null;
        cur.colorIdx = p.colorIdx; cur.name = p.name;
      }
    });
    for (const id of this.remoteAvatars.keys()) {
      if (!activeIds.has(id)) this.remoteAvatars.delete(id);
    }
  }

  handleCanvasClick(canvasX, canvasY, canvasW, canvasH, save, canSelectLevel) {
    if (this.moving || this.unlockAnim) return;
    const vx = (canvasX / canvasW) * this.virtualW;
    const vy = (canvasY / canvasH) * this.virtualH;

    if (save.starWorldUnlocked && vx >= 395 && vx <= 565 && vy >= 64 && vy <= 98) {
      this.audio.playSfx('unlock');
      this.setMapView(this.activeMap === 'star' ? 'main' : 'star', save);
      return;
    }

    const visibleNodes = WORLD_NODES.filter((n) => n.map === this.activeMap);
    for (const node of visibleNodes) {
      if (!save.unlockedNodes.includes(node.id)) continue;
      if (Math.hypot(vx - node.x, vy - node.y) <= 34) {
        if (node.id === this.currentNodeId) {
          if (canSelectLevel && this.onEnterLevel) {
            this.audio.playSfx('menu');
            this.onEnterLevel(node.id);
          }
        } else {
          this.moving = { fromId: this.currentNodeId, toId: node.id, t: 0 };
          this.audio.playSfx('menu');
        }
        return;
      }
    }
  }

  update(dt, input, save, canControlLevel) {
    this.time += dt;

    if (this.unlockAnim) {
      this.unlockAnim.t += dt * 0.85;
      const a = NODE_BY_ID[this.unlockAnim.fromId];
      const b = NODE_BY_ID[this.unlockAnim.toId];
      const px = a.x + (b.x - a.x) * Math.min(1, this.unlockAnim.t);
      const py = a.y + (b.y - a.y) * Math.min(1, this.unlockAnim.t);
      if (Math.random() < 0.7) {
        this.unlockAnim.particles.push({
          x: px + (Math.random() - 0.5) * 14, y: py + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 45, vy: -25 - Math.random() * 35, life: 0.6
        });
      }
      this.unlockAnim.particles.forEach((pt) => { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; });
      this.unlockAnim.particles = this.unlockAnim.particles.filter((pt) => pt.life > 0);
      if (this.unlockAnim.t >= 1.3) this.unlockAnim = null;
      return;
    }

    for (const r of this.remoteAvatars.values()) {
      r.x += (r.targetX - r.x) * Math.min(1, dt * 10);
      r.y += (r.targetY - r.y) * Math.min(1, dt * 10);
    }

    if (this.moving) {
      this.moving.t += dt * 3.0;
      const a = NODE_BY_ID[this.moving.fromId];
      const b = NODE_BY_ID[this.moving.toId];
      const t = Math.min(1, this.moving.t);
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      this.avatarX = a.x + (b.x - a.x) * ease;
      this.avatarY = a.y + (b.y - a.y) * ease;
      if (this.onMoveBroadcast) this.onMoveBroadcast(this.moving.toId, this.avatarX, this.avatarY);
      if (t >= 1) {
        this.currentNodeId = this.moving.toId;
        this.avatarX = b.x; this.avatarY = b.y;
        this.moving = null;
      }
      return;
    }

    let dx = 0, dy = 0;
    if (input.justPressed('left')) dx = -1;
    else if (input.justPressed('right')) dx = 1;
    else if (input.justPressed('up')) dy = -1;
    else if (input.justPressed('down')) dy = 1;

    if (dx !== 0 || dy !== 0) {
      const cur = NODE_BY_ID[this.currentNodeId];
      const neighbors = NODE_NEIGHBORS[this.currentNodeId] || [];
      let bestId = null, bestDot = 0.25;
      for (const nid of neighbors) {
        if (!save.unlockedNodes.includes(nid)) continue;
        const target = NODE_BY_ID[nid];
        const vx = target.x - cur.x, vy = target.y - cur.y;
        const len = Math.hypot(vx, vy) || 1;
        const dot = (vx / len) * dx + (vy / len) * dy;
        if (dot > bestDot) { bestDot = dot; bestId = nid; }
      }
      if (!bestId) {
        const list = WORLD_NODES.filter((n) => n.map === this.activeMap);
        const idx = list.findIndex((n) => n.id === this.currentNodeId);
        if ((dx > 0 || dy < 0) && idx + 1 < list.length && save.unlockedNodes.includes(list[idx + 1].id)) bestId = list[idx + 1].id;
        else if ((dx < 0 || dy > 0) && idx - 1 >= 0 && save.unlockedNodes.includes(list[idx - 1].id)) bestId = list[idx - 1].id;
      }
      if (bestId) {
        this.moving = { fromId: this.currentNodeId, toId: bestId, t: 0 };
        this.audio.playSfx('menu');
      }
    }

    if (canControlLevel && (input.justPressed('action') || input.justPressed('jump'))) {
      if (this.onEnterLevel) {
        this.audio.playSfx('menu');
        this.onEnterLevel(this.currentNodeId);
      }
    }
  }

  render(ctx, canvasW, canvasH, save, localPlayer, isHost) {
    ctx.save();
    ctx.scale(canvasW / this.virtualW, canvasH / this.virtualH);

    if (this.activeMap === 'star') {
      this._render3DStarWorldMap(ctx);
    } else {
      this._render3DMainFiveWorldsMap(ctx);
    }

    const visibleNodes = WORLD_NODES.filter((n) => n.map === this.activeMap);

    // 3D Bridges & Elevated Paths connecting Nodes
    for (const node of visibleNodes) {
      for (const nextId of node.next || []) {
        const target = NODE_BY_ID[nextId];
        if (!target || target.map !== this.activeMap) continue;
        const unlocked = save.unlockedNodes.includes(nextId);
        const animP = this.unlockAnim && this.unlockAnim.fromId === node.id && this.unlockAnim.toId === nextId ? this.unlockAnim.t : 1;
        this._draw3DPath(ctx, node, target, unlocked, animP);
      }
    }

    if (this.unlockAnim) {
      for (const pt of this.unlockAnim.particles) {
        ctx.fillStyle = `rgba(255, 240, 80, ${Math.max(0, pt.life * 1.6)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3D Extruded Node Pedestals (depth-sorted top-to-bottom for authentic 3D overlap!)
    const sortedNodes = [...visibleNodes].sort((a, b) => a.y - b.y);
    for (const node of sortedNodes) {
      const unlocked = save.unlockedNodes.includes(node.id);
      const completed = save.completedNodes.includes(node.id);
      const fishCount = (save.fishByLevel?.[node.id] || []).length;
      const isSelected = node.id === this.currentNodeId;
      this._draw3DNodePedestal(ctx, node, unlocked, completed, fishCount, isSelected, save);
    }

    if (save.starWorldUnlocked) {
      const label = this.activeMap === 'star' ? '🌍 VOLVER AL MAPA 3D' : '⭐ ENTRAR AL MUNDO ESTRELLA';
      this._worldTag(ctx, 480, 78, label, this.activeMap === 'star' ? '#2563eb' : '#9333ea');
    }

    // Remote Players (bigger bobblehead badges!)
    let rIdx = 0;
    for (const r of this.remoteAvatars.values()) {
      const bob = Math.sin(this.time * 5 + rIdx) * 3.5;
      const col = COLOR_VARIANTS[(r.colorIdx || 1) % COLOR_VARIANTS.length];
      this.sprites.drawFaceBadge(ctx, r.cat, r.x + 22 + rIdx * 10, r.y - 30 + bob, 19, col, true, r.customAvatar);
      rIdx++;
    }

    // Local Player BIG Cartoon Face Marker floating above 3D pedestal!
    const bob = Math.sin(this.time * 6) * 4.5;
    const myColor = COLOR_VARIANTS[(localPlayer.colorIdx || 0) % COLOR_VARIANTS.length];
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(this.avatarX, this.avatarY - 4, 17, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const myRadius = localPlayer.cat === 'custom' ? 25 : 22;
    this.sprites.drawFaceBadge(ctx, localPlayer.cat, this.avatarX, this.avatarY - 34 + bob, myRadius, myColor, true, localPlayer.customAvatar);

    this._drawInfoBanner(ctx, save, isHost);
    ctx.restore();
  }

  // --- Tilted 3D Perspective Ocean + Volumetric Extruded 5-World Archipelago ---
  _render3DMainFiveWorldsMap(ctx) {
    // 1. Perspective Sky Horizon Strip (top 85px) + Deep Tilted Ocean Gradient
    const sky = ctx.createLinearGradient(0, 0, 0, 92);
    sky.addColorStop(0, '#1d4ed8');
    sky.addColorStop(1, '#7dd3fc');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.virtualW, 92);

    // Distant Horizon Clouds
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 190 + this.time * 8) % (this.virtualW + 120)) - 60;
      ctx.beginPath();
      ctx.ellipse(cx, 54 + (i % 2) * 14, 48, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Perspective Ocean (lighter near horizon, rich deep blue in foreground)
    const seaGrad = ctx.createLinearGradient(0, 88, 0, this.virtualH);
    seaGrad.addColorStop(0, '#38bdf8');
    seaGrad.addColorStop(0.35, '#0284c7');
    seaGrad.addColorStop(1, '#0c4a6e');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, 88, this.virtualW, this.virtualH - 88);

    // Subtle 3D perspective ocean grid / wave lines expanding toward viewer!
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.6;
    for (let row = 0; row < 10; row++) {
      const t = row / 10;
      const y = 96 + Math.pow(t, 1.35) * 425;
      const segW = 24 + t * 44;
      for (let col = 0; col < 11; col++) {
        const x = ((col * 105 + (row % 2) * 52 + this.time * (10 + t * 14)) % (this.virtualW + 90)) - 45;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + segW * 0.5, y - 3 - t * 3, x + segW, y);
        ctx.stroke();
      }
    }

    // 2. Render 5 Extruded 3D Islands (back-to-front depth order!)
    // Back Row: M2 Cuevas & M4 Nieve
    this._draw3DIsland(ctx, {
      cx: 325, cy: 192, rx: 148, ry: 66, depth: 24,
      cliffDark: '#2e1065', cliffMid: '#4c1d95', rim: '#a78bfa', topA: '#7c3aed', topB: '#5b21b6'
    });
    this._draw3DCaveLandmarks(ctx, 325, 192);
    this._worldTag(ctx, 325, 108, 'M2: CUEVAS 3D', '#7c3aed');

    this._draw3DIsland(ctx, {
      cx: 675, cy: 168, rx: 132, ry: 60, depth: 26,
      cliffDark: '#1e3a8a', cliffMid: '#3b82f6', rim: '#e0f2fe', topA: '#ffffff', topB: '#bae6fd'
    });
    this._draw3DSnowLandmarks(ctx, 675, 168);
    this._worldTag(ctx, 675, 96, 'M4: NIEVE 3D', '#0284c7');

    // Mid-Right: M5 Castillo Volcánico
    this._draw3DIsland(ctx, {
      cx: 825, cy: 318, rx: 116, ry: 96, depth: 30,
      cliffDark: '#450a0a', cliffMid: '#9a3412', rim: '#f97316', topA: '#52525b', topB: '#27272a'
    });
    this._draw3DCastleLandmark(ctx, 855, 224);
    this._worldTag(ctx, 825, 442, 'M5: CASTILLO', '#dc2626');

    // Front Row: M1 Pradera Gatuna & M3 Isla Tropical
    this._draw3DIsland(ctx, {
      cx: 200, cy: 392, rx: 152, ry: 74, depth: 28,
      cliffDark: '#713f12', cliffMid: '#a16207', rim: '#fde68a', topA: '#4ade80', topB: '#16a34a'
    });
    this._draw3DMeadowLandmarks(ctx, 200, 392);
    this._worldTag(ctx, 195, 306, 'M1: PRADERA', '#16a34a');

    this._draw3DIsland(ctx, {
      cx: 540, cy: 382, rx: 132, ry: 70, depth: 26,
      cliffDark: '#854d0e', cliffMid: '#ca8a04', rim: '#fef9c3', topA: '#fde047', topB: '#eab308'
    });
    this._draw3DBeachLandmarks(ctx, 540, 382);
    this._worldTag(ctx, 540, 298, 'M3: PLAYA', '#0891b2');
  }

  _draw3DIsland(ctx, cfg) {
    const { cx, cy, rx, ry, depth, cliffDark, cliffMid, rim, topA, topB } = cfg;
    ctx.save();

    // Animated coastal foam / water shadow ring
    const foamPulse = Math.sin(this.time * 2.5 + cx * 0.02) * 3;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + depth + 4, rx + 9 + foamPulse, ry + 6 + foamPulse * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dark drop shadow in ocean
    ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
    ctx.beginPath();
    ctx.ellipse(cx + 4, cy + depth + 6, rx + 2, ry + 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Extruded 3D Cliff Wall (gives real volume & relief!)
    const cliffGrad = ctx.createLinearGradient(cx - rx, cy, cx + rx, cy + depth);
    cliffGrad.addColorStop(0, cliffMid);
    cliffGrad.addColorStop(0.55, cliffDark);
    cliffGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = cliffGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy + depth, rx, ry, 0, 0, Math.PI);
    ctx.lineTo(cx - rx, cy);
    ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Bevel Rim
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sunlit Top Terrain Surface (3D radial shading)
    const topGrad = ctx.createRadialGradient(cx - rx * 0.25, cy - ry * 0.35, 10, cx, cy, rx);
    topGrad.addColorStop(0, topA);
    topGrad.addColorStop(1, topB);
    ctx.fillStyle = topGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 2, rx - 8, ry - 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _draw3DMeadowLandmarks(ctx, cx, cy) {
    // 3D Rounded Hills + Pine Trees
    [[cx - 68, cy - 26, 22], [cx + 42, cy - 34, 18]].forEach(([hx, hy, r]) => {
      const g = ctx.createLinearGradient(hx - r, hy - r, hx + r, hy);
      g.addColorStop(0, '#86efac');
      g.addColorStop(1, '#15803d');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(hx, hy, r, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  }

  _draw3DCaveLandmarks(ctx, cx, cy) {
    // Glowing 3D Crystal Spires
    [[cx - 70, cy - 16, '#f472b6'], [cx + 72, cy - 18, '#38bdf8']].forEach(([x, y, col]) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x - 10, y);
      ctx.lineTo(x, y - 34);
      ctx.lineTo(x + 10, y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.moveTo(x - 10, y);
      ctx.lineTo(x, y - 34);
      ctx.lineTo(x, y);
      ctx.closePath();
      ctx.fill();
    });
  }

  _draw3DBeachLandmarks(ctx, cx, cy) {
    // Swaying 3D Palm Trees
    [[cx - 68, cy - 14], [cx + 76, cy + 8]].forEach(([px, py]) => {
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(px - 6, py - 16, px + 4, py - 28);
      ctx.stroke();
      ctx.fillStyle = '#16a34a';
      const sw = Math.sin(this.time * 2.5 + px) * 2;
      for (let a = -2.2; a <= 0.6; a += 0.9) {
        ctx.beginPath();
        ctx.ellipse(px + 4 + Math.cos(a) * 10, py - 28 + Math.sin(a) * 5 + sw, 10, 3.5, a, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  _draw3DSnowLandmarks(ctx, cx, cy) {
    // Faceted 3D Snow Peaks
    [[cx - 56, cy - 12, 34, 48], [cx + 52, cy - 14, 28, 40]].forEach(([x, y, w, h]) => {
      ctx.fillStyle = '#60a5fa';
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y);
      ctx.lineTo(x, y - h);
      ctx.lineTo(x + w / 2, y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y);
      ctx.lineTo(x, y - h);
      ctx.lineTo(x, y);
      ctx.closePath();
      ctx.fill();
    });
  }

  _draw3DCastleLandmark(ctx, x, y) {
    // Volumetric 3D Dark Stone Castle Silhouette
    ctx.fillStyle = '#18181b';
    ctx.fillRect(x - 24, y - 42, 48, 42);
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(x - 24, y - 42, 22, 42); // Lit left facade
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(x - 28, y - 42);
    ctx.lineTo(x - 16, y - 62);
    ctx.lineTo(x - 4, y - 42);
    ctx.moveTo(x + 4, y - 42);
    ctx.lineTo(x + 16, y - 62);
    ctx.lineTo(x + 28, y - 42);
    ctx.fill();
  }

  _render3DStarWorldMap(ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, this.virtualH);
    bg.addColorStop(0, '#050318');
    bg.addColorStop(0.55, '#1e1b4b');
    bg.addColorStop(1, '#3b0764');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.virtualW, this.virtualH);

    for (let i = 0; i < 75; i++) {
      const sx = (i * 83) % this.virtualW;
      const sy = (i * 59) % this.virtualH;
      const alpha = 0.4 + 0.6 * Math.abs(Math.sin(this.time * 3 + i));
      ctx.fillStyle = `hsla(${(i * 40 + this.time * 30) % 360}, 95%, 78%, ${alpha})`;
      ctx.fillRect(sx, sy, 3.5, 3.5);
    }

    // Extruded 3D Floating Golden Star Island!
    const drawStarPoly = (cy, scaleY) => {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 === 0 ? 225 : 96;
        const px = 480 + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r * scaleY;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    const floatY = Math.sin(this.time * 2) * 4;
    // 3D Gold Side Extrusion
    drawStarPoly(305 + floatY, 0.82);
    ctx.fillStyle = '#92400e';
    ctx.fill();
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Glowing Top Star Face
    drawStarPoly(285 + floatY, 0.82);
    const sGrad = ctx.createRadialGradient(480, 265 + floatY, 15, 480, 285 + floatY, 210);
    sGrad.addColorStop(0, 'rgba(254, 240, 138, 0.48)');
    sGrad.addColorStop(1, 'rgba(168, 85, 247, 0.35)');
    ctx.fillStyle = sGrad;
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.stroke();

    this._worldTag(ctx, 480, 285 + floatY, '⭐ MUNDO ESTRELLA 3D ⭐', '#ca8a04');
  }

  _worldTag(ctx, x, y, text, bg) {
    ctx.save();
    ctx.font = 'bold 9px "Press Start 2P", monospace';
    const w = ctx.measureText(text).width + 18;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.beginPath();
    ctx.roundRect(x - w / 2 + 3, y - 7, w, 22, 6);
    ctx.fill();
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - 11, w, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  _draw3DPath(ctx, a, b, unlocked, progress) {
    // 3D Stone Bridge shadow + glowing path stepping stones
    ctx.save();
    ctx.strokeStyle = unlocked ? 'rgba(15, 23, 42, 0.45)' : 'rgba(15, 23, 42, 0.25)';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y + 4);
    ctx.lineTo(b.x, b.y + 4);
    ctx.stroke();

    const dots = 8;
    for (let i = 1; i < dots; i++) {
      const f = i / dots;
      if (f > progress) continue;
      const px = a.x + (b.x - a.x) * f;
      const py = a.y + (b.y - a.y) * f;
      // 3D stepping stone depth
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.ellipse(px, py + 3, 5.5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = unlocked ? '#fef08a' : '#64748b';
      ctx.beginPath();
      ctx.ellipse(px, py, 5.5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _draw3DNodePedestal(ctx, node, unlocked, completed, fishCount, isSelected, save) {
    ctx.save();
    const rx = node.icon === 'boss' || node.isKart ? 22 : node.icon === 'star' ? 21 : 17;
    const ry = rx * 0.72; // Perspective foreshortening!
    const lift = isSelected ? 6 + Math.sin(this.time * 7) * 3 : 0;
    const depth = 9;

    // Ground cast shadow
    ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
    ctx.beginPath();
    ctx.ellipse(node.x, node.y + depth + 2, rx + 3, ry + 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pulsing golden 3D selection ring
    if (isSelected) {
      ctx.strokeStyle = '#fff200';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(node.x, node.y + 3, rx + 8 + Math.sin(this.time * 8) * 3, ry + 6 + Math.sin(this.time * 8) * 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    let topCol = '#2563eb', sideCol = '#1e3a8a';
    if (!unlocked) { topCol = '#64748b'; sideCol = '#334155'; }
    else if (node.isKart) { topCol = '#f97316'; sideCol = '#9a3412'; }
    else if (node.hasSecret && !(save.secretExits || []).includes(node.id)) { topCol = '#ef4444'; sideCol = '#991b1b'; }
    else if (completed) { topCol = '#facc15'; sideCol = '#a16207'; }
    else if (node.icon === 'star') { topCol = '#a855f7'; sideCol = '#581c87'; }

    // 3D Pedestal Cylinder Wall
    ctx.fillStyle = sideCol;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(node.x, node.y + depth - lift, rx, ry, 0, 0, Math.PI);
    ctx.lineTo(node.x - rx, node.y - lift);
    ctx.ellipse(node.x, node.y - lift, rx, ry, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3D Pedestal Top Cap
    ctx.fillStyle = topCol;
    ctx.beginPath();
    ctx.ellipse(node.x, node.y - lift, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 8px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = !unlocked ? '#cbd5e1' : completed && !node.isKart ? '#78350f' : '#ffffff';
    ctx.fillText(node.isKart ? '🏎️' : node.icon === 'boss' ? 'JEFE' : node.id, node.x, node.y - lift + 1);

    // Golden Fish or Kart Medal indicators
    if (unlocked && !node.isKart) {
      for (let i = 0; i < 3; i++) {
        const fx = node.x + (i - 1) * 9;
        const fy = node.y + ry + depth + 5;
        ctx.beginPath();
        ctx.arc(fx, fy, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = i < fishCount ? '#facc15' : 'rgba(15, 23, 42, 0.55)';
        ctx.fill();
      }
    } else if (unlocked && node.isKart && save.kartMedals?.[node.id]) {
      const m = save.kartMedals[node.id];
      ctx.font = '13px sans-serif';
      ctx.fillText(m === 1 ? '🥇' : m === 2 ? '🥈' : '🥉', node.x, node.y + ry + depth + 9);
    }
    ctx.restore();
  }

  _drawInfoBanner(ctx, save, isHost) {
    const node = NODE_BY_ID[this.currentNodeId] || NODE_BY_ID['1-1'];
    const world = WORLDS.find((w) => w.id === node.world) || WORLDS[0];
    const fishFound = (save.fishByLevel?.[node.id] || []).length;
    const completed = save.completedNodes.includes(node.id);
    const hasSecretFound = (save.secretExits || []).includes(node.id);

    ctx.save();
    const bx = 65, by = 472, bw = 830, bh = 58;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = node.isKart ? '#f97316' : '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 12);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 12px "Press Start 2P", monospace';
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'left';
    const tag = node.isKart ? '🏎️ CARRERA 3D · ' : '';
    ctx.fillText(`${tag}${node.id} ${node.name}${completed ? ' ★' : ''}`, bx + 18, by + 23);

    ctx.font = '9px "Press Start 2P", monospace';
    ctx.fillStyle = '#cbd5e1';
    const secretHint = node.hasSecret ? (hasSecretFound ? ' · 🔑 Secreto ✔' : ' · 🔴 ¡Salida Secreta!') : '';
    ctx.fillText(`${world.name}${secretHint}`, bx + 18, by + 44);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 10px "Press Start 2P", monospace';
    if (node.isKart) {
      const m = save.kartMedals?.[node.id];
      ctx.fillText(m ? `MEDALLA: ${m === 1 ? '🥇 ORO' : m === 2 ? '🥈 PLATA' : '🥉 BRONCE'}` : 'COPA KART 3D', bx + bw - 18, by + 23);
    } else {
      ctx.fillText(`🐟 ${fishFound}/3`, bx + bw - 18, by + 23);
    }

    ctx.fillStyle = isHost ? '#86efac' : '#93c5fd';
    ctx.font = '9px "Press Start 2P", monospace';
    ctx.fillText(isHost ? '[ENTER / ESPACIO] Jugar' : 'Esperando al anfitrión...', bx + bw - 18, by + 44);
    ctx.restore();
  }
}
