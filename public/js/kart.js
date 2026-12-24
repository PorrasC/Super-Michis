// Super Michis v3.0 — True 3D Behind-the-Kart Super Mario Kart Engine (Three.js WebGL + Crisp 2D SNES HUD)
// Huge wide 3D tracks, red/white pianos, grandstands, billboards, horizon mountains,
// BIG cartoon bobblehead faces (Salem, Luna & Selfies), Banana/Shell/Mushroom/Star items,
// Drift mini-turbo, dynamic engine/drift/crash SFX, AI bots & Realtime Socket.IO Multiplayer!

import * as THREE from '/vendor/three/three.module.js';
import { COLOR_VARIANTS } from './sprites.js';

export const KART_TRACKS = {
  meadow: {
    id: 'meadow',
    levelId: '1-K',
    name: 'Circuito Pradera',
    roadWidth: 58,
    skyTop: '#2563eb',
    skyBottom: '#bae6fd',
    fogColor: 0x93d5ff,
    groundA: '#22c55e',
    groundB: '#16a34a',
    roadColor: '#3f4756',
    curbA: 0xef4444,
    curbB: 0xffffff,
    theme: 'meadow',
    // Large sweeping GP circuit (long straights, chicane, hairpins!)
    waypoints: [
      { x: 0, z: 540 },
      { x: 420, z: 540 },
      { x: 820, z: 460 },
      { x: 960, z: 180 },
      { x: 820, z: -160 },
      { x: 540, z: -380 },
      { x: 240, z: -220 },
      { x: 20, z: -480 },
      { x: -380, z: -500 },
      { x: -740, z: -300 },
      { x: -840, z: 60 },
      { x: -640, z: 410 },
      { x: -340, z: 540 }
    ],
    boostIndices: [1, 4, 7, 10],
    itemIndices: [2, 5, 8, 11]
  },
  beach: {
    id: 'beach',
    levelId: '3-K',
    name: 'Circuito Playa',
    roadWidth: 60,
    skyTop: '#0284c7',
    skyBottom: '#fef08a',
    fogColor: 0x7dd3fc,
    groundA: '#fde047',
    groundB: '#facc15',
    roadColor: '#854d0e',
    curbA: 0x06b6d4,
    curbB: 0xffffff,
    theme: 'beach',
    waypoints: [
      { x: 0, z: 580 },
      { x: 480, z: 580 },
      { x: 880, z: 420 },
      { x: 940, z: 40 },
      { x: 700, z: -320 },
      { x: 320, z: -440 },
      { x: 40, z: -180 },
      { x: -240, z: -460 },
      { x: -660, z: -420 },
      { x: -880, z: -60 },
      { x: -740, z: 360 },
      { x: -380, z: 580 }
    ],
    boostIndices: [1, 3, 6, 9, 11],
    itemIndices: [2, 5, 8, 10]
  },
  rainbow: {
    id: 'rainbow',
    levelId: 'S-K',
    name: 'Pista Arcoíris',
    roadWidth: 56,
    skyTop: '#050318',
    skyBottom: '#2e1065',
    fogColor: 0x0f0928,
    groundA: '#090724',
    groundB: '#090724',
    roadColor: '#a855f7',
    curbA: 0xfacc15,
    curbB: 0x38bdf8,
    theme: 'rainbow',
    isRainbow: true,
    waypoints: [
      { x: 0, z: 600 },
      { x: 460, z: 600 },
      { x: 900, z: 480 },
      { x: 1020, z: 120 },
      { x: 680, z: -40 },
      { x: 920, z: -380 },
      { x: 480, z: -560 },
      { x: 80, z: -340 },
      { x: -320, z: -560 },
      { x: -800, z: -360 },
      { x: -940, z: 80 },
      { x: -580, z: 240 },
      { x: -780, z: 520 },
      { x: -360, z: 600 }
    ],
    boostIndices: [1, 3, 6, 9, 12],
    itemIndices: [2, 5, 8, 11]
  }
};

// Classic Mario Kart Power-Ups!
const ITEMS = [
  { id: 'turbo', icon: '🍄', name: 'CHAMPIÑÓN TURBO' },
  { id: 'banana', icon: '🍌', name: 'PLÁTANO' },
  { id: 'shell', icon: '🐢', name: 'CAPARAZÓN' },
  { id: 'star', icon: '⭐', name: 'ESTRELLA' }
];

function buildTrackSpline3D(waypoints, samplesPerSeg = 26) {
  const pts = [];
  const n = waypoints.length;
  for (let i = 0; i < n; i++) {
    const p0 = waypoints[(i - 1 + n) % n];
    const p1 = waypoints[i];
    const p2 = waypoints[(i + 1) % n];
    const p3 = waypoints[(i + 2) % n];
    for (let s = 0; s < samplesPerSeg; s++) {
      const t = s / samplesPerSeg;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const z =
        0.5 *
        (2 * p1.z +
          (-p0.z + p2.z) * t +
          (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 +
          (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3);
      pts.push({ x, z });
    }
  }
  for (let i = 0; i < pts.length; i++) {
    const nxt = pts[(i + 1) % pts.length];
    const dx = nxt.x - pts[i].x;
    const dz = nxt.z - pts[i].z;
    const len = Math.hypot(dx, dz) || 1;
    pts[i].tx = dx / len;
    pts[i].tz = dz / len;
    // Right perpendicular vector on XZ plane
    pts[i].rx = -pts[i].tz;
    pts[i].rz = pts[i].tx;
    pts[i].angle = Math.atan2(dx, dz); // Three.js Y-rotation where forward = +Z
  }
  return pts;
}

function normAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// Helper: Canvas Texture Generator for crisp 16-bit style surfaces, signs, and faces
function makeCanvasTexture(w, h, drawFn, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

export class KartGame {
  constructor(sprites, audio, webglCanvas) {
    this.sprites = sprites;
    this.audio = audio;
    this.webglCanvas = webglCanvas;

    this.renderer = null;
    this.scene = null;
    this.camera = null;

    this.track = null;
    this.spline = [];
    this.boostPads = [];
    this.itemBoxes = [];
    this.hazards = []; // Dropped 3D Bananas
    this.shells = []; // Fired 3D Shells
    this.karts = [];
    this.localKart = null;
    this.remoteKarts = new Map();

    this.isMultiplayer = false;
    this.isHost = true;
    this.time = 0;
    this.countdown = 3.5;
    this.lastBeep = 4;
    this.raceStarted = false;
    this.raceFinished = false;
    this.finishTimer = 0;
    this.totalLaps = 3;
    this.paused = false;

    // Smooth 3rd-person chase camera state
    this.camPos = new THREE.Vector3(0, 20, 600);
    this.camLook = new THREE.Vector3(0, 4, 540);
    this.syncAccum = 0;

    this.onEmitState = null;
    this.onEmitEvent = null;
    this.onRaceComplete = null;
  }

  _ensureRenderer() {
    if (this.renderer || !this.webglCanvas) return;
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.webglCanvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.webglCanvas.width || 960, this.webglCanvas.height || 540, false);
    this.renderer.shadowMap.enabled = false; // Keep ultra-fast 60fps on phones too!
  }

  stopRace() {
    this.audio.stopKartEngine();
    this.track = null;
    if (this.scene) {
      this._disposeScene(this.scene);
      this.scene = null;
    }
  }

  _disposeScene(scene) {
    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  }

  startRace(trackId, localPlayer, opts = {}) {
    this._ensureRenderer();
    if (this.scene) this._disposeScene(this.scene);

    this.track = KART_TRACKS[trackId] || KART_TRACKS.meadow;
    this.spline = buildTrackSpline3D(this.track.waypoints, 26);
    this.time = 0;
    this.countdown = 3.4;
    this.lastBeep = 4;
    this.raceStarted = false;
    this.raceFinished = false;
    this.finishTimer = 0;
    this.paused = false;
    this._completeNotified = false;

    this.isMultiplayer = !!opts.isMultiplayer;
    this.isHost = opts.isHost !== undefined ? opts.isHost : true;
    this.hazards = [];
    this.shells = [];
    this.remoteKarts.clear();

    // --- Setup Three.js 3D Scene & Behind-the-Kart Chase Camera ---
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(this.track.fogColor, 340, 1850);

    const aspect = (this.webglCanvas?.width || 960) / (this.webglCanvas?.height || 540);
    this.camera = new THREE.PerspectiveCamera(64, aspect, 1.0, 2600);

    // Bright Vibrant SNES Lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0x334155, 1.05);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.15);
    sun.position.set(220, 480, 180);
    this.scene.add(sun);

    this._buildSkyAndHorizon();
    this._buildGroundAndTrackMesh();
    this._buildTracksideScenery();
    this._buildBoostPadsAndItemBoxes();

    // --- Build 4-Racer Starting Grid ---
    const roster = [];
    if (this.isMultiplayer && Array.isArray(opts.roomPlayers) && opts.roomPlayers.length > 0) {
      opts.roomPlayers.slice(0, 4).forEach((rp) => {
        if (rp.customAvatar) this.sprites.registerCustomFace(rp.customAvatar);
        roster.push({
          id: rp.id,
          name: rp.name,
          cat: rp.cat,
          customAvatar: rp.customAvatar || null,
          colorIdx: rp.colorIdx ?? 0,
          isLocal: rp.id === localPlayer.id,
          isRemote: rp.id !== localPlayer.id,
          isBot: false
        });
      });
    } else {
      roster.push({
        id: localPlayer.id || 'local',
        name: localPlayer.name || (localPlayer.cat === 'luna' ? 'Luna' : 'Salem'),
        cat: localPlayer.cat || 'salem',
        customAvatar: localPlayer.customAvatar || null,
        colorIdx: localPlayer.colorIdx ?? 0,
        isLocal: true,
        isRemote: false,
        isBot: false
      });
    }

    const botTemplates = [
      { name: 'Luna IA', cat: 'luna', colorIdx: 1 },
      { name: 'Salem IA', cat: 'salem', colorIdx: 0 },
      { name: 'Michi Turbo', cat: 'salem', colorIdx: 2 },
      { name: 'Gata Rayo', cat: 'luna', colorIdx: 4 }
    ];
    let botNum = 0;
    while (roster.length < 4) {
      const tpl = botTemplates[botNum % botTemplates.length];
      if (botNum === 0 && roster[0].cat === tpl.cat) { botNum++; continue; }
      roster.push({
        id: `bot_${botNum}`,
        name: tpl.name,
        cat: tpl.cat,
        customAvatar: null,
        colorIdx: (tpl.colorIdx + botNum) % COLOR_VARIANTS.length,
        isLocal: false,
        isRemote: false,
        isBot: true,
        botSkill: 0.86 + roster.length * 0.045
      });
      botNum++;
    }

    const st = this.spline[0];
    this.karts = roster.map((r, idx) => {
      const row = Math.floor(idx / 2);
      const col = idx % 2 === 0 ? -1 : 1;
      const x = st.x - st.tx * (24 + row * 24) + st.rx * col * 13;
      const z = st.z - st.tz * (24 + row * 24) + st.rz * col * 13;
      const rig = this._create3DKartMesh(r);
      rig.group.position.set(x, 0, z);
      rig.group.rotation.y = st.angle;
      this.scene.add(rig.group);

      const kart = {
        ...r,
        rig,
        x,
        z,
        targetX: x,
        targetZ: z,
        angle: st.angle,
        targetAngle: st.angle,
        speed: 0,
        steer: 0,
        drifting: false,
        driftCharge: 0,
        boostTimer: 0,
        starTimer: 0,
        spinTimer: 0,
        item: null,
        itemRoulette: 0,
        lap: 1,
        splineIdx: this.spline.length - 4,
        maxReachedIdx: 0,
        progress: 0,
        place: idx + 1,
        finished: false,
        finishTime: 0,
        botTargetIdx: 6,
        botItemTimer: 2.5 + Math.random() * 3
      };
      if (r.isLocal) this.localKart = kart;
      if (r.isRemote) this.remoteKarts.set(r.id, kart);
      return kart;
    });

    // Snap chase camera directly behind local kart right away!
    const lk = this.localKart;
    this.camPos.set(lk.x - Math.sin(lk.angle) * 34, 15.5, lk.z - Math.cos(lk.angle) * 34);
    this.camLook.set(lk.x + Math.sin(lk.angle) * 48, 4.5, lk.z + Math.cos(lk.angle) * 48);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    this.audio.playMusic('kart');
    this.audio.startKartEngine();
  }

  // --- 3D Sky Dome, Distant Horizon Mountains & Clouds ---
  _buildSkyAndHorizon() {
    const skyTex = makeCanvasTexture(32, 256, (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, this.track.skyTop);
      grad.addColorStop(0.55, this.track.skyBottom);
      grad.addColorStop(1, this.track.skyBottom);
      c.fillStyle = grad;
      c.fillRect(0, 0, w, h);
    });
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(2100, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    this.scene.add(skyDome);

    if (this.track.isRainbow) {
      // Twinkling 3D Starfield all around Pista Arcoíris!
      const starGeo = new THREE.BufferGeometry();
      const pos = new Float32Array(1200 * 3);
      const cols = new Float32Array(1200 * 3);
      for (let i = 0; i < 1200; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 650 + Math.random() * 1100;
        pos[i * 3] = Math.cos(a) * r;
        pos[i * 3 + 1] = -250 + Math.random() * 1050;
        pos[i * 3 + 2] = Math.sin(a) * r;
        const c = new THREE.Color().setHSL(Math.random(), 0.9, 0.78);
        cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
      }
      starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      starGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 8, vertexColors: true, fog: false }));
      this.scene.add(stars);
      return;
    }

    // Distant Horizon Mountain Ring (massive sense of 3D scale!)
    const mtnMat = new THREE.MeshLambertMaterial({
      color: this.track.theme === 'beach' ? 0x14b8a6 : 0x3b82f6
    });
    const capMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const dist = 1380 + (i % 3) * 140;
      const h = 150 + (i % 4) * 55;
      const r = 130 + (i % 3) * 45;
      const mtn = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mtnMat);
      mtn.position.set(Math.cos(a) * dist, h / 2 - 8, Math.sin(a) * dist);
      this.scene.add(mtn);
      if (this.track.theme === 'meadow' && h > 190) {
        const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.37, h * 0.35, 6), capMat);
        cap.position.set(Math.cos(a) * dist, h * 0.84 - 7, Math.sin(a) * dist);
        this.scene.add(cap);
      }
    }

    // Fluffy 3D Horizon Clouds
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const d = 900 + (i % 3) * 260;
      const cg = new THREE.Group();
      const s1 = new THREE.Mesh(new THREE.SphereGeometry(34, 8, 8), cloudMat);
      const s2 = new THREE.Mesh(new THREE.SphereGeometry(26, 8, 8), cloudMat);
      s2.position.set(28, -4, 4);
      const s3 = new THREE.Mesh(new THREE.SphereGeometry(24, 8, 8), cloudMat);
      s3.position.set(-26, -5, -4);
      cg.add(s1, s2, s3);
      cg.position.set(Math.cos(a) * d, 210 + (i % 3) * 45, Math.sin(a) * d);
      this.scene.add(cg);
    }
  }

  // --- Huge 3D Ribbon Track + Red/White Pianos (Curbs) + Checkered Ground ---
  _buildGroundAndTrackMesh() {
    if (!this.track.isRainbow) {
      const groundTex = makeCanvasTexture(128, 128, (c, w, h) => {
        c.fillStyle = this.track.groundA;
        c.fillRect(0, 0, w, h);
        c.fillStyle = this.track.groundB;
        c.fillRect(0, 0, w / 2, h / 2);
        c.fillRect(w / 2, h / 2, w / 2, h / 2);
      }, 48, 48);
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(4200, 4200),
        new THREE.MeshLambertMaterial({ map: groundTex })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.35;
      this.scene.add(ground);

      // Beach Turquoise Ocean around outer ring
      if (this.track.theme === 'beach') {
        const ocean = new THREE.Mesh(
          new THREE.RingGeometry(1180, 2200, 48),
          new THREE.MeshBasicMaterial({ color: 0x06b6d4 })
        );
        ocean.rotation.x = -Math.PI / 2;
        ocean.position.y = -0.25;
        this.scene.add(ocean);
      }
    }

    // Build Smooth 3D Road Ribbon + Left/Right Checkered Piano Curbs!
    const n = this.spline.length;
    const halfW = this.track.roadWidth / 2;
    const curbW = 6.5;

    const roadPos = [];
    const roadUV = [];
    const curbPos = [];
    const curbCol = [];

    const colA = new THREE.Color(this.track.curbA);
    const colB = new THREE.Color(this.track.curbB);

    for (let i = 0; i < n; i++) {
      const p0 = this.spline[i];
      const p1 = this.spline[(i + 1) % n];

      // Road quad (two triangles)
      const l0x = p0.x - p0.rx * halfW, l0z = p0.z - p0.rz * halfW;
      const r0x = p0.x + p0.rx * halfW, r0z = p0.z + p0.rz * halfW;
      const l1x = p1.x - p1.rx * halfW, l1z = p1.z - p1.rz * halfW;
      const r1x = p1.x + p1.rx * halfW, r1z = p1.z + p1.rz * halfW;

      roadPos.push(
        l0x, 0.05, l0z,  r0x, 0.05, r0z,  r1x, 0.05, r1z,
        l0x, 0.05, l0z,  r1x, 0.05, r1z,  l1x, 0.05, l1z
      );
      const v0 = i * 0.25, v1 = (i + 1) * 0.25;
      roadUV.push(0, v0, 1, v0, 1, v1, 0, v0, 1, v1, 0, v1);

      // Left & Right Pianos (Red/White Curbs!)
      const cPick = Math.floor(i / 2) % 2 === 0 ? colA : colB;
      [-1, 1].forEach((side) => {
        const inner = halfW * side;
        const outer = (halfW + curbW) * side;
        const a0x = p0.x + p0.rx * inner, a0z = p0.z + p0.rz * inner;
        const b0x = p0.x + p0.rx * outer, b0z = p0.z + p0.rz * outer;
        const a1x = p1.x + p1.rx * inner, a1z = p1.z + p1.rz * inner;
        const b1x = p1.x + p1.rx * outer, b1z = p1.z + p1.rz * outer;

        if (side > 0) {
          curbPos.push(
            a0x, 0.14, a0z,  b0x, 0.14, b0z,  b1x, 0.14, b1z,
            a0x, 0.14, a0z,  b1x, 0.14, b1z,  a1x, 0.14, a1z
          );
        } else {
          curbPos.push(
            b0x, 0.14, b0z,  a0x, 0.14, a0z,  a1x, 0.14, a1z,
            b0x, 0.14, b0z,  a1x, 0.14, a1z,  b1x, 0.14, b1z
          );
        }
        for (let k = 0; k < 6; k++) curbCol.push(cPick.r, cPick.g, cPick.b);
      });
    }

    const roadTex = makeCanvasTexture(256, 256, (c, w, h) => {
      if (this.track.isRainbow) {
        const bands = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
        const bw = w / bands.length;
        bands.forEach((col, idx) => {
          c.fillStyle = col;
          c.fillRect(idx * bw, 0, bw + 1, h);
        });
        c.fillStyle = 'rgba(255,255,255,0.22)';
        c.fillRect(0, 0, w, 14);
        c.fillRect(0, h / 2, w, 14);
      } else {
        c.fillStyle = this.track.roadColor;
        c.fillRect(0, 0, w, h);
        // Subtle asphalt grain + crisp white edge lines + center racing dashes
        c.fillStyle = 'rgba(255,255,255,0.75)';
        c.fillRect(6, 0, 7, h);
        c.fillRect(w - 13, 0, 7, h);
        c.fillStyle = 'rgba(255,255,255,0.55)';
        c.fillRect(w / 2 - 4, 24, 8, 96);
      }
    }, 1, 1);
    roadTex.wrapS = THREE.RepeatWrapping;
    roadTex.wrapT = THREE.RepeatWrapping;

    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPos, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUV, 2));
    roadGeo.computeVertexNormals();
    const roadMesh = new THREE.Mesh(
      roadGeo,
      new THREE.MeshLambertMaterial({ map: roadTex, side: THREE.DoubleSide })
    );
    this.scene.add(roadMesh);

    const curbGeo = new THREE.BufferGeometry();
    curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbPos, 3));
    curbGeo.setAttribute('color', new THREE.Float32BufferAttribute(curbCol, 3));
    curbGeo.computeVertexNormals();
    const curbMesh = new THREE.Mesh(
      curbGeo,
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
    );
    this.scene.add(curbMesh);

    // Checkered Start / Finish Line Strip + Giant 3D GP Arch!
    const st = this.spline[0];
    const finishTex = makeCanvasTexture(256, 64, (c, w, h) => {
      for (let x = 0; x < 16; x++) {
        for (let y = 0; y < 4; y++) {
          c.fillStyle = (x + y) % 2 === 0 ? '#ffffff' : '#0f172a';
          c.fillRect(x * 16, y * 16, 16, 16);
        }
      }
    });
    const finishLine = new THREE.Mesh(
      new THREE.PlaneGeometry(this.track.roadWidth, 16),
      new THREE.MeshBasicMaterial({ map: finishTex })
    );
    finishLine.rotation.x = -Math.PI / 2;
    finishLine.rotation.z = -st.angle;
    finishLine.position.set(st.x, 0.22, st.z);
    this.scene.add(finishLine);

    this._buildStartFinishArch(st);
  }

  _buildStartFinishArch(st) {
    const arch = new THREE.Group();
    const half = this.track.roadWidth / 2 + 8;
    const pillarMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
    const leftP = new THREE.Mesh(new THREE.BoxGeometry(5, 36, 5), pillarMat);
    leftP.position.set(-half, 18, 0);
    const rightP = new THREE.Mesh(new THREE.BoxGeometry(5, 36, 5), pillarMat);
    rightP.position.set(half, 18, 0);

    const bannerTex = makeCanvasTexture(512, 96, (c, w, h) => {
      c.fillStyle = '#dc2626';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#facc15';
      c.lineWidth = 8;
      c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#fef08a';
      c.font = 'bold 34px "Press Start 2P", sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('SUPER MICHIS GP', w / 2, h / 2 + 2);
    });
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(half * 2 + 6, 12, 4),
      new THREE.MeshBasicMaterial({ map: bannerTex })
    );
    banner.position.set(0, 34, 0);
    arch.add(leftP, rightP, banner);
    arch.position.set(st.x, 0, st.z);
    arch.rotation.y = st.angle;
    this.scene.add(arch);
  }

  // --- Rich 3D Trackside Scenery: Trees, Palms, Spectator Grandstands (Tribunas) & Sponsor Billboards (Carteles)! ---
  _buildTracksideScenery() {
    const n = this.spline.length;
    const halfW = this.track.roadWidth / 2;

    // 1. Spectator Grandstands (Tribunas) flanking the start straight!
    const st = this.spline[12];
    [-1, 1].forEach((side) => {
      const stand = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(92, 6, 26), new THREE.MeshLambertMaterial({ color: 0x334155 }));
      base.position.y = 3;
      stand.add(base);
      const seatCols = [0xef4444, 0xfacc15, 0x38bdf8, 0x22c55e];
      for (let tier = 0; tier < 4; tier++) {
        const step = new THREE.Mesh(
          new THREE.BoxGeometry(88, 4.5, 6),
          new THREE.MeshLambertMaterial({ color: seatCols[tier % seatCols.length] })
        );
        step.position.set(0, 7.5 + tier * 4.5, -8 + tier * 5.2);
        stand.add(step);
      }
      const roof = new THREE.Mesh(new THREE.BoxGeometry(94, 2.5, 30), new THREE.MeshLambertMaterial({ color: 0xf8fafc }));
      roof.position.set(0, 32, 0);
      stand.add(roof);

      const off = halfW + 34;
      stand.position.set(st.x + st.rx * side * off, 0, st.z + st.rz * side * off);
      stand.rotation.y = st.angle + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
      this.scene.add(stand);
    });

    // 2. Roadside Sponsor Billboards (Carteles!) around key turns
    const signLabels = ['SALEM TURBO', 'LUNA CUP', 'YOSHI POWER', 'SUPER MICHIS', 'CATNIP NITRO', 'MUNDO ESTRELLA'];
    const signColors = ['#e52521', '#00b894', '#22c55e', '#2563eb', '#f97316', '#9333ea'];
    for (let s = 0; s < 10; s++) {
      const idx = Math.floor(((s + 0.5) / 10) * n) % n;
      const pt = this.spline[idx];
      const side = s % 2 === 0 ? 1 : -1;
      const off = halfW + 22;
      const tx = pt.x + pt.rx * side * off;
      const tz = pt.z + pt.rz * side * off;
      if (this._nearestSplinePoint(tx, tz).dist < halfW + 14) continue;

      const signTex = makeCanvasTexture(256, 96, (c, w, h) => {
        c.fillStyle = signColors[s % signColors.length];
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#ffffff';
        c.lineWidth = 6;
        c.strokeRect(4, 4, w - 8, h - 8);
        c.fillStyle = '#fef08a';
        c.font = 'bold 24px sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(signLabels[s % signLabels.length], w / 2, h / 2);
      });
      const signGroup = new THREE.Group();
      const postL = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 16, 6), new THREE.MeshLambertMaterial({ color: 0x64748b }));
      postL.position.set(-10, 8, 0);
      const postR = postL.clone();
      postR.position.set(10, 8, 0);
      const board = new THREE.Mesh(new THREE.BoxGeometry(26, 10, 1.5), new THREE.MeshBasicMaterial({ map: signTex }));
      board.position.set(0, 14, 0);
      signGroup.add(postL, postR, board);
      signGroup.position.set(tx, 0, tz);
      signGroup.rotation.y = pt.angle + (side > 0 ? -Math.PI * 0.35 : Math.PI * 0.35);
      this.scene.add(signGroup);
    }

    // 3. Trees, Palm Trees, or Glowing Space Star Arches along the entire circuit!
    if (this.track.isRainbow) {
      for (let i = 0; i < n; i += 28) {
        const pt = this.spline[i];
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(halfW + 8, 2.2, 8, 24, Math.PI),
          new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL((i / n), 0.95, 0.6) })
        );
        ring.position.set(pt.x, 0, pt.z);
        ring.rotation.y = pt.angle;
        this.scene.add(ring);
      }
      return;
    }

    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
    const leafMatA = new THREE.MeshLambertMaterial({ color: 0x15803d });
    const leafMatB = new THREE.MeshLambertMaterial({ color: 0x22c55e });

    for (let i = 0; i < n; i += 6) {
      const pt = this.spline[i];
      [-1, 1].forEach((side) => {
        const off = halfW + 28 + ((i * 19 + (side > 0 ? 13 : 0)) % 75);
        const tx = pt.x + pt.rx * side * off;
        const tz = pt.z + pt.rz * side * off;
        if (this._nearestSplinePoint(tx, tz).dist < halfW + 18) return;

        const tree = new THREE.Group();
        if (this.track.theme === 'beach') {
          // 3D Palm Tree!
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.8, 26, 7), trunkMat);
          trunk.position.y = 13;
          tree.add(trunk);
          for (let f = 0; f < 5; f++) {
            const frond = new THREE.Mesh(new THREE.ConeGeometry(4.5, 16, 5), leafMatB);
            frond.position.y = 25;
            frond.rotation.z = 1.15;
            frond.rotation.y = (f / 5) * Math.PI * 2;
            frond.position.x = Math.cos(frond.rotation.y) * 5;
            frond.position.z = Math.sin(frond.rotation.y) * 5;
            tree.add(frond);
          }
        } else {
          // 3D Retro Pine Tree!
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.0, 12, 6), trunkMat);
          trunk.position.y = 6;
          const c1 = new THREE.Mesh(new THREE.ConeGeometry(12, 20, 7), leafMatA);
          c1.position.y = 18;
          const c2 = new THREE.Mesh(new THREE.ConeGeometry(8.5, 16, 7), leafMatB);
          c2.position.y = 28;
          tree.add(trunk, c1, c2);
        }
        tree.position.set(tx, 0, tz);
        this.scene.add(tree);
      });
    }
  }

  _buildBoostPadsAndItemBoxes() {
    // Glowing 3D Boost Pads on track
    const padTex = makeCanvasTexture(128, 128, (c, w, h) => {
      c.fillStyle = '#f97316';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#fef08a';
      c.lineWidth = 14;
      [36, 86].forEach((y) => {
        c.beginPath();
        c.moveTo(22, y + 24);
        c.lineTo(w / 2, y - 16);
        c.lineTo(w - 22, y + 24);
        c.stroke();
      });
    });
    const padMat = new THREE.MeshBasicMaterial({ map: padTex });

    this.boostPads = this.track.boostIndices.map((wpIdx) => {
      const spIdx = (wpIdx * 26 + 10) % this.spline.length;
      const pt = this.spline[spIdx];
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(20, 26), padMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.z = -pt.angle;
      mesh.position.set(pt.x, 0.24, pt.z);
      this.scene.add(mesh);
      return { x: pt.x, z: pt.z, mesh };
    });

    // Spinning 3D Rainbow `?` Item Boxes!
    const boxTex = makeCanvasTexture(128, 128, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#f43f5e');
      g.addColorStop(0.5, '#facc15');
      g.addColorStop(1, '#38bdf8');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#ffffff';
      c.lineWidth = 10;
      c.strokeRect(5, 5, w - 10, h - 10);
      c.fillStyle = '#ffffff';
      c.font = 'bold 74px "Press Start 2P", sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('?', w / 2, h / 2 + 4);
    });
    const boxMat = new THREE.MeshBasicMaterial({ map: boxTex });

    this.itemBoxes = [];
    let boxId = 0;
    this.track.itemIndices.forEach((wpIdx) => {
      const spIdx = (wpIdx * 26 + 4) % this.spline.length;
      const pt = this.spline[spIdx];
      [-15, 0, 15].forEach((offset) => {
        const bx = pt.x + pt.rx * offset;
        const bz = pt.z + pt.rz * offset;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(6.2, 6.2, 6.2), boxMat);
        mesh.position.set(bx, 4.6, bz);
        this.scene.add(mesh);
        this.itemBoxes.push({ id: boxId++, x: bx, z: bz, respawn: 0, mesh });
      });
    });
  }

  // --- 3D SNES Kart Mesh with BIG Cartoon Bobblehead Face (Cabezón!) ---
  _create3DKartMesh(r) {
    const color = COLOR_VARIANTS[(r.colorIdx || 0) % COLOR_VARIANTS.length];
    const group = new THREE.Group();
    const bodyGroup = new THREE.Group();
    group.add(bodyGroup);

    const chassisMat = new THREE.MeshLambertMaterial({ color: color.primary });
    const whiteMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
    const metalMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });

    // Main Kart Tub & Nose
    const hull = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.6, 12.2), chassisMat);
    hull.position.set(0, 2.3, 0);
    bodyGroup.add(hull);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.75, 12.4), whiteMat);
    stripe.position.set(0, 2.35, 0);
    bodyGroup.add(stripe);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.8, 3.2), new THREE.MeshLambertMaterial({ color: color.accent }));
    nose.position.set(0, 1.9, 6.6);
    bodyGroup.add(nose);

    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.2, 2.0), chassisMat);
    spoiler.position.set(0, 4.6, -5.6);
    bodyGroup.add(spoiler);

    // Exhaust Pipes + Animated Turbo Flame Cones
    const flames = [];
    [-2.2, 2.2].forEach((ex) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 3.2, 8), metalMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(ex, 2.8, -6.5);
      bodyGroup.add(pipe);

      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(1.1, 6.5, 7),
        new THREE.MeshBasicMaterial({ color: 0xf97316 })
      );
      flame.rotation.x = -Math.PI / 2;
      flame.position.set(ex, 2.8, -10.5);
      flame.visible = false;
      bodyGroup.add(flame);
      flames.push(flame);
    });

    // 4 Chunky Wheels (front wheels steer!)
    const wheelGeo = new THREE.CylinderGeometry(1.8, 1.8, 1.6, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const frontWheels = [];
    [
      [-4.2, 1.8, 4.2, true],
      [4.2, 1.8, 4.2, true],
      [-4.4, 2.0, -4.2, false],
      [4.4, 2.0, -4.2, false]
    ].forEach(([wx, wy, wz, isFront]) => {
      const w = new THREE.Mesh(wheelGeo, darkMat);
      w.position.set(wx, wy, wz);
      bodyGroup.add(w);
      if (isFront) frontWheels.push(w);
    });

    // Driver Torso inside Cockpit
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 3.8, 10), chassisMat);
    torso.position.set(0, 5.2, -0.8);
    bodyGroup.add(torso);

    // BIG CARTOON BOBBLEHEAD FACE (Cabezón!) — clearly visible from behind & front!
    const headTex = makeCanvasTexture(160, 160, (c, w, h) => {
      // Crisp colored backing halo + real cat or player selfie face!
      c.beginPath();
      c.arc(w / 2, h / 2 + 8, 66, 0, Math.PI * 2);
      c.fillStyle = '#0f172a';
      c.fill();
      c.beginPath();
      c.arc(w / 2, h / 2 + 8, 61, 0, Math.PI * 2);
      c.fillStyle = color.primary;
      c.fill();
      c.beginPath();
      c.arc(w / 2, h / 2 + 8, 54, 0, Math.PI * 2);
      c.fillStyle = '#fff9db';
      c.fill();

      const faceCanvas = this.sprites.getFaceCanvas(r.cat, r.customAvatar);
      if (faceCanvas) {
        c.imageSmoothingEnabled = this.sprites.faceStyle === 'photo';
        c.drawImage(faceCanvas, 16, 22, 128, 128);
      }
      // Cute hero cap perched on top!
      if (this.sprites.showCap) {
        c.fillStyle = color.primary;
        c.strokeStyle = '#0f172a';
        c.lineWidth = 5;
        c.beginPath();
        c.arc(w / 2, 34, 36, Math.PI, 0);
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.arc(w / 2, 18, 11, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = color.primary;
        c.font = 'bold 16px sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        const init = r.cat === 'custom' ? (r.name?.[0] || 'M').toUpperCase() : r.cat === 'luna' ? 'L' : 'S';
        c.fillText(init, w / 2, 19);
      }
    });

    const headSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: headTex, transparent: true }));
    // Extra-large cartoon bobblehead scale so selfie & cat faces pop unmistakably!
    const headScale = r.cat === 'custom' ? 10.8 : 9.4;
    headSprite.scale.set(headScale, headScale, 1);
    headSprite.position.set(0, 10.6, -0.8);
    bodyGroup.add(headSprite);

    // Floating Name Tag above Kart
    const nameTex = makeCanvasTexture(256, 56, (c, w, h) => {
      c.fillStyle = 'rgba(15, 23, 42, 0.85)';
      c.beginPath();
      c.roundRect(10, 6, w - 20, h - 12, 12);
      c.fill();
      c.strokeStyle = r.isLocal ? '#facc15' : color.secondary;
      c.lineWidth = 4;
      c.stroke();
      c.fillStyle = r.isLocal ? '#fef08a' : '#ffffff';
      c.font = 'bold 26px sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText((r.name || 'MICHI').slice(0, 12), w / 2, h / 2 + 1);
    });
    const nameSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: nameTex, transparent: true }));
    nameSprite.scale.set(11.5, 2.5, 1);
    nameSprite.position.set(0, 17.2, -0.8);
    bodyGroup.add(nameSprite);

    return { group, bodyGroup, hull, flames, frontWheels, headSprite, chassisMat };
  }

  _createBananaMesh(x, z) {
    const g = new THREE.Group();
    const yel = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
    const tip = new THREE.MeshLambertMaterial({ color: 0x713f12 });
    const body = new THREE.Mesh(new THREE.ConeGeometry(2.6, 5.2, 6), yel);
    body.position.y = 2.6;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 1.5, 6), tip);
    stem.position.y = 5.4;
    g.add(body, stem);
    g.position.set(x, 0, z);
    this.scene.add(g);
    return g;
  }

  _createShellMesh(x, z) {
    const g = new THREE.Group();
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
      new THREE.MeshLambertMaterial({ color: 0x22c55e })
    );
    dome.position.y = 1.6;
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(3.3, 3.3, 1.2, 10),
      new THREE.MeshLambertMaterial({ color: 0xfef9c3 })
    );
    rim.position.y = 1.2;
    g.add(dome, rim);
    g.position.set(x, 0, z);
    this.scene.add(g);
    return g;
  }

  // --- Network Sync ---
  onRemoteKartState(data) {
    if (!this.track || !data) return;
    const k = this.remoteKarts.get(data.id);
    if (!k) return;
    k.targetX = data.x;
    k.targetZ = data.z;
    k.targetAngle = data.angle;
    k.speed = data.speed || 0;
    k.steer = data.steer || 0;
    k.lap = data.lap || 1;
    k.progress = data.progress || 0;
    k.boostTimer = data.boostTimer || 0;
    k.starTimer = data.starTimer || 0;
    k.spinTimer = data.spinTimer || 0;
    k.finished = !!data.finished;
  }

  onRemoteKartEvent(evt) {
    if (!this.track || !evt || !this.scene) return;
    if (evt.type === 'banana') {
      const mesh = this._createBananaMesh(evt.x, evt.z);
      this.hazards.push({ x: evt.x, z: evt.z, ownerId: evt.senderId, life: 22, mesh });
    } else if (evt.type === 'shell') {
      const mesh = this._createShellMesh(evt.x, evt.z);
      this.shells.push({ x: evt.x, z: evt.z, vx: evt.vx, vz: evt.vz, ownerId: evt.senderId, life: 5, mesh });
    }
  }

  // --- Main Frame Update ---
  update(dt, input) {
    if (!this.track || this.paused) return;
    const stepDt = Math.min(dt, 0.033);
    this.time += stepDt;

    // Spin 3D `?` item boxes
    for (const box of this.itemBoxes) {
      if (box.respawn > 0) {
        box.respawn = Math.max(0, box.respawn - stepDt);
        box.mesh.visible = box.respawn <= 0;
      } else {
        box.mesh.rotation.y += stepDt * 2.2;
        box.mesh.position.y = 4.6 + Math.sin(this.time * 4 + box.id) * 0.8;
      }
    }

    // 3-2-1-¡YA! Countdown
    if (!this.raceStarted) {
      this.countdown -= stepDt;
      const curNum = Math.ceil(this.countdown);
      if (curNum < this.lastBeep && curNum >= 1) {
        this.lastBeep = curNum;
        this.audio.playSfx('kartBeep');
      }
      this.audio.updateKartEngine(input.isDown('up') || input.isDown('jump') ? 0.32 : 0.05, false, false);
      if (this.countdown <= 0) {
        this.raceStarted = true;
        this.audio.playSfx('kartGo');
        if (input.isDown('up') || input.isDown('jump')) {
          this.localKart.boostTimer = 0.85;
          this.audio.playSfx('kartBoost');
        }
      }
      this._updateChaseCamera(stepDt);
      return;
    }

    this._updateLocalKart(stepDt, input);

    for (const k of this.karts) {
      if (k.isBot) this._updateBotKart(k, stepDt);
      else if (k.isRemote) {
        k.x += (k.targetX - k.x) * Math.min(1, stepDt * 14);
        k.z += (k.targetZ - k.z) * Math.min(1, stepDt * 14);
        k.angle += normAngle(k.targetAngle - k.angle) * Math.min(1, stepDt * 14);
      }
      this._syncKartMesh(k, stepDt);
    }

    this._updateHazardsAndShells(stepDt);
    this._updateKartCollisions();

    const ranked = [...this.karts].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
    ranked.forEach((k, idx) => { k.place = idx + 1; });

    this._updateChaseCamera(stepDt);

    // Dynamic Engine & Drift Audio!
    const lk = this.localKart;
    this.audio.updateKartEngine(Math.abs(lk.speed) / 210, lk.drifting, lk.boostTimer > 0 || lk.starTimer > 0);

    // Multiplayer sync
    if (this.isMultiplayer) {
      this.syncAccum += stepDt;
      if (this.syncAccum >= 0.033 && this.onEmitState) {
        this.syncAccum = 0;
        this.onEmitState({
          x: Math.round(lk.x * 10) / 10,
          z: Math.round(lk.z * 10) / 10,
          angle: Math.round(lk.angle * 100) / 100,
          speed: Math.round(lk.speed),
          steer: Math.round(lk.steer * 10) / 10,
          lap: lk.lap,
          progress: Math.round(lk.progress * 10) / 10,
          boostTimer: lk.boostTimer > 0 ? 1 : 0,
          starTimer: lk.starTimer > 0 ? 1 : 0,
          spinTimer: lk.spinTimer > 0 ? 1 : 0,
          finished: lk.finished
        });
      }
    }

    if (lk.finished && !this.raceFinished) {
      this.raceFinished = true;
      this.finishTimer = 0;
      this.audio.stopKartEngine();
      this.audio.playSfx('victory');
    }
    if (this.raceFinished) {
      this.finishTimer += stepDt;
      if (this.finishTimer >= 2.3 && !this._completeNotified) {
        this._completeNotified = true;
        if (this.onRaceComplete) {
          this.onRaceComplete({
            levelId: this.track.levelId,
            trackId: this.track.id,
            trackName: this.track.name,
            place: lk.place,
            standings: ranked.map((r) => ({
              name: r.name,
              cat: r.cat,
              customAvatar: r.customAvatar,
              place: r.place,
              isLocal: r.isLocal
            }))
          });
        }
      }
    }
  }

  _updateLocalKart(dt, input) {
    const k = this.localKart;
    if (k.finished) { this._updateBotKart(k, dt); return; }

    if (k.boostTimer > 0) k.boostTimer = Math.max(0, k.boostTimer - dt);
    if (k.starTimer > 0) k.starTimer = Math.max(0, k.starTimer - dt);
    if (k.spinTimer > 0) k.spinTimer = Math.max(0, k.spinTimer - dt);
    if (k.itemRoulette > 0) k.itemRoulette = Math.max(0, k.itemRoulette - dt);

    const accel = input.isDown('up') || input.isDown('jump');
    const brake = input.isDown('down') || input.isDown('action');
    const left = input.isDown('left');
    const right = input.isDown('right');
    const driftHeld = input.isDown('run');
    const useItem = input.justPressed('run') || input.justPressed('dismount');

    if (useItem && k.item && k.itemRoulette <= 0) {
      this._activateItem(k);
    }

    const onRoad = this._isOnRoad(k.x, k.z);
    const maxSpd =
      k.starTimer > 0 ? 315 : k.boostTimer > 0 ? 335 : onRoad ? 225 : 122;

    if (k.spinTimer > 0) {
      k.speed *= Math.max(0, 1 - dt * 4);
      k.drifting = false;
    } else {
      if (accel) k.speed += (onRoad ? 215 : 135) * dt;
      else if (brake) k.speed -= 255 * dt;
      else k.speed *= Math.max(0, 1 - dt * 1.9);

      if (k.speed > maxSpd) k.speed += (maxSpd - k.speed) * Math.min(1, dt * 5.5);
      if (k.speed < -75) k.speed = -75;

      // Three.js Y-rotation: Left = +angle, Right = -angle
      const steerDir = (left ? 1 : 0) - (right ? 1 : 0);
      k.steer += (steerDir - k.steer) * Math.min(1, dt * 12);

      if (Math.abs(k.speed) > 10 && steerDir !== 0) {
        const turnRate = driftHeld && k.speed > 110 ? 2.15 : 1.65;
        k.angle += steerDir * turnRate * dt * (k.speed >= 0 ? 1 : -1);
        if (driftHeld && k.speed > 115) {
          k.drifting = true;
          k.driftCharge += dt;
        }
      } else {
        if (k.drifting && k.driftCharge > 0.65) {
          k.boostTimer = Math.max(k.boostTimer, 0.8);
          this.audio.playSfx('kartBoost');
        }
        k.drifting = false;
        k.driftCharge = 0;
      }
    }

    this._moveAndCheckTrack(k, dt, true);
  }

  _updateBotKart(k, dt) {
    if (k.boostTimer > 0) k.boostTimer = Math.max(0, k.boostTimer - dt);
    if (k.starTimer > 0) k.starTimer = Math.max(0, k.starTimer - dt);
    if (k.spinTimer > 0) k.spinTimer = Math.max(0, k.spinTimer - dt);

    const target = this.spline[k.botTargetIdx % this.spline.length];
    const dx = target.x - k.x;
    const dz = target.z - k.z;
    if (Math.hypot(dx, dz) < 62) {
      k.botTargetIdx = (k.botTargetIdx + 4) % this.spline.length;
    }

    const desiredAngle = Math.atan2(dx, dz);
    const diff = normAngle(desiredAngle - k.angle);
    k.steer = Math.max(-1, Math.min(1, diff * 2.2));

    if (k.spinTimer <= 0) {
      k.angle += Math.max(-2.1 * dt, Math.min(2.1 * dt, diff * 3.8 * dt));
      const behind = this.localKart && this.localKart.progress - k.progress > 32;
      const skill = (k.botSkill || 0.91) * (behind ? 1.07 : 1.0);
      const targetSpd = k.boostTimer > 0 ? 305 : k.starTimer > 0 ? 295 : 214 * skill;
      k.speed += (targetSpd - k.speed) * Math.min(1, dt * 3);
    } else {
      k.speed *= Math.max(0, 1 - dt * 4);
    }

    if (k.item && !k.finished) {
      k.botItemTimer -= dt;
      if (k.botItemTimer <= 0) {
        this._activateItem(k);
        k.botItemTimer = 3.5 + Math.random() * 4;
      }
    }
    this._moveAndCheckTrack(k, dt, false);
  }

  _moveAndCheckTrack(k, dt, isLocal) {
    k.x += Math.sin(k.angle) * k.speed * dt;
    k.z += Math.cos(k.angle) * k.speed * dt;

    // Soft track safety rail so karts never wander infinitely off-map
    const nearest = this._nearestSplinePoint(k.x, k.z);
    const maxOffset = this.track.isRainbow ? this.track.roadWidth * 0.56 : this.track.roadWidth * 1.45;
    if (nearest.dist > maxOffset) {
      const pushA = Math.atan2(nearest.pt.x - k.x, nearest.pt.z - k.z);
      k.x = nearest.pt.x - Math.sin(pushA) * maxOffset;
      k.z = nearest.pt.z - Math.cos(pushA) * maxOffset;
      k.speed *= 0.8;
      if (isLocal && Math.abs(k.speed) > 40) this.audio.playSfx('kartCrash');
    }

    // Boost pads
    for (const pad of this.boostPads) {
      if (Math.hypot(k.x - pad.x, k.z - pad.z) < 18 && k.boostTimer < 0.8) {
        k.boostTimer = 1.15;
        if (isLocal) this.audio.playSfx('kartBoost');
      }
    }

    // `?` Item Boxes
    for (const box of this.itemBoxes) {
      if (box.respawn <= 0 && Math.hypot(k.x - box.x, k.z - box.z) < 11) {
        box.respawn = 4.5;
        box.mesh.visible = false;
        if (!k.item) {
          const picked = ITEMS[Math.floor(Math.random() * ITEMS.length)];
          k.item = picked.id;
          k.itemRoulette = isLocal ? 0.65 : 0;
          if (isLocal) this.audio.playSfx('kartItem');
        }
      }
    }

    // Lap counting
    const n = this.spline.length;
    const prevIdx = k.splineIdx;
    const curIdx = nearest.idx;
    if (prevIdx > n * 0.75 && curIdx < n * 0.25 && k.maxReachedIdx > n * 0.6) {
      k.lap++;
      k.maxReachedIdx = 0;
      if (k.lap > this.totalLaps && !k.finished) {
        k.finished = true;
        k.lap = this.totalLaps;
        k.finishTime = this.time;
      } else if (isLocal) {
        this.audio.playSfx('kartLap');
      }
    } else if (curIdx > k.maxReachedIdx && curIdx - k.maxReachedIdx < n * 0.4) {
      k.maxReachedIdx = curIdx;
    }

    k.splineIdx = curIdx;
    k.progress = (k.lap - 1) * n + curIdx;
  }

  _activateItem(k) {
    const item = k.item;
    k.item = null;
    if (item === 'turbo') {
      k.boostTimer = 1.55;
      if (k.isLocal) this.audio.playSfx('kartBoost');
    } else if (item === 'star') {
      k.starTimer = 5.2;
      if (k.isLocal) this.audio.playSfx('powerup');
    } else if (item === 'banana') {
      const bx = k.x - Math.sin(k.angle) * 16;
      const bz = k.z - Math.cos(k.angle) * 16;
      const mesh = this._createBananaMesh(bx, bz);
      this.hazards.push({ x: bx, z: bz, ownerId: k.id, life: 24, mesh });
      if (k.isLocal) {
        this.audio.playSfx('block');
        if (this.isMultiplayer && this.onEmitEvent) {
          this.onEmitEvent({ type: 'banana', x: Math.round(bx), z: Math.round(bz) });
        }
      }
    } else if (item === 'shell') {
      const sx = k.x + Math.sin(k.angle) * 16;
      const sz = k.z + Math.cos(k.angle) * 16;
      const vx = Math.sin(k.angle) * 410;
      const vz = Math.cos(k.angle) * 410;
      const mesh = this._createShellMesh(sx, sz);
      this.shells.push({ x: sx, z: sz, vx, vz, ownerId: k.id, life: 5.0, mesh });
      if (k.isLocal) {
        this.audio.playSfx('fireball');
        if (this.isMultiplayer && this.onEmitEvent) {
          this.onEmitEvent({ type: 'shell', x: Math.round(sx), z: Math.round(sz), vx: Math.round(vx), vz: Math.round(vz) });
        }
      }
    }
  }

  _syncKartMesh(k, dt) {
    const rig = k.rig;
    rig.group.position.set(k.x, 0, k.z);
    const spinExtra = k.spinTimer > 0 ? k.spinTimer * 16 : 0;
    rig.group.rotation.y = k.angle + spinExtra;

    // Expressive banking tilt & bobblehead bounce when steering/drifting!
    const bankTarget = k.steer * (k.drifting ? 0.24 : 0.1);
    rig.bodyGroup.rotation.z += (bankTarget - rig.bodyGroup.rotation.z) * Math.min(1, dt * 10);
    rig.bodyGroup.position.y = Math.abs(Math.sin(this.time * 16)) * (Math.abs(k.speed) > 25 ? 0.28 : 0.05);

    rig.frontWheels.forEach((w) => { w.rotation.y = k.steer * 0.42; });

    const showFlame = k.boostTimer > 0 || k.starTimer > 0;
    rig.flames.forEach((fl) => {
      fl.visible = showFlame;
      if (showFlame) fl.scale.set(1, 0.8 + Math.random() * 0.55, 1);
    });

    if (k.starTimer > 0) {
      rig.chassisMat.color.setHSL((this.time * 2.5) % 1, 0.95, 0.55);
    } else {
      const col = COLOR_VARIANTS[(k.colorIdx || 0) % COLOR_VARIANTS.length];
      rig.chassisMat.color.set(col.primary);
    }
  }

  _updateHazardsAndShells(dt) {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.life -= dt;
      h.mesh.rotation.y += dt * 1.8;
      if (h.life <= 0) { this.scene.remove(h.mesh); this.hazards.splice(i, 1); continue; }
      for (const k of this.karts) {
        if (Math.hypot(k.x - h.x, k.z - h.z) < 9.5) {
          if (k.starTimer <= 0) {
            k.spinTimer = 1.2;
            k.speed *= 0.35;
            if (k.isLocal) this.audio.playSfx('kartSpin');
          }
          this.scene.remove(h.mesh);
          this.hazards.splice(i, 1);
          break;
        }
      }
    }

    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.life -= dt;
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      s.mesh.position.set(s.x, 0, s.z);
      s.mesh.rotation.y += dt * 14;
      if (s.life <= 0) { this.scene.remove(s.mesh); this.shells.splice(i, 1); continue; }
      for (const k of this.karts) {
        if (k.id === s.ownerId && s.life > 4.6) continue;
        if (Math.hypot(k.x - s.x, k.z - s.z) < 10.5) {
          if (k.starTimer <= 0) {
            k.spinTimer = 1.3;
            k.speed *= 0.25;
            if (k.isLocal) this.audio.playSfx('kartCrash');
          }
          this.scene.remove(s.mesh);
          this.shells.splice(i, 1);
          break;
        }
      }
    }
  }

  _updateKartCollisions() {
    for (let i = 0; i < this.karts.length; i++) {
      for (let j = i + 1; j < this.karts.length; j++) {
        const a = this.karts[i], b = this.karts[j];
        const dx = b.x - a.x, dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0 && dist < 11.5) {
          const push = (11.5 - dist) * 0.5;
          const nx = dx / dist, nz = dz / dist;
          a.x -= nx * push; a.z -= nz * push;
          b.x += nx * push; b.z += nz * push;
          if (a.isLocal || b.isLocal) this.audio.playSfx('kartCrash');
          if (a.starTimer > 0 && b.starTimer <= 0) { b.spinTimer = 1.0; b.speed *= 0.35; }
          else if (b.starTimer > 0 && a.starTimer <= 0) { a.spinTimer = 1.0; a.speed *= 0.35; }
        }
      }
    }
  }

  _updateChaseCamera(dt) {
    const k = this.localKart;
    const isBoost = k.boostTimer > 0 || k.starTimer > 0;
    const camDist = isBoost ? 38 : 32;
    const camHeight = isBoost ? 16.5 : 15;

    // Slight sway outside on turns for thrilling SNES Mario Kart 3D feeling!
    const sideSway = -k.steer * 5.5;
    const fwdX = Math.sin(k.angle);
    const fwdZ = Math.cos(k.angle);
    const rightX = -fwdZ;
    const rightZ = fwdX;

    const desiredPos = new THREE.Vector3(
      k.x - fwdX * camDist + rightX * sideSway,
      camHeight,
      k.z - fwdZ * camDist + rightZ * sideSway
    );
    const desiredLook = new THREE.Vector3(
      k.x + fwdX * 52,
      4.5,
      k.z + fwdZ * 52
    );

    this.camPos.lerp(desiredPos, Math.min(1, dt * 8.5));
    this.camLook.lerp(desiredLook, Math.min(1, dt * 11));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    // Dynamic FOV boost kick!
    const targetFov = isBoost ? 78 : 64 + Math.max(0, k.speed / 225) * 5;
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 7);
    this.camera.updateProjectionMatrix();
  }

  _nearestSplinePoint(x, z) {
    let bestIdx = 0, bestD2 = Infinity;
    for (let i = 0; i < this.spline.length; i += 2) {
      const p = this.spline[i];
      const d2 = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d2 < bestD2) { bestD2 = d2; bestIdx = i; }
    }
    return { idx: bestIdx, pt: this.spline[bestIdx], dist: Math.sqrt(bestD2) };
  }

  _isOnRoad(x, z) {
    return this._nearestSplinePoint(x, z).dist <= this.track.roadWidth * 0.54;
  }

  // --- Render Three.js 3D World + Crisp 2D SNES HUD Overlay ---
  render(hudCtx, viewW, viewH) {
    if (!this.track || !this.renderer || !this.scene || !this.camera) return;

    // 1. Render Full 3D Scene on WebGL Canvas
    this.renderer.render(this.scene, this.camera);

    // 2. Render Transparent 2D SNES HUD Overlay on top!
    hudCtx.clearRect(0, 0, viewW, viewH);
    const k = this.localKart;
    hudCtx.save();

    // Anime/SNES Turbo Speed Lines around screen edges when boosting!
    if (k.boostTimer > 0 || k.starTimer > 0) {
      hudCtx.strokeStyle = k.starTimer > 0 ? 'rgba(250,204,21,0.55)' : 'rgba(255,255,255,0.45)';
      hudCtx.lineWidth = 3;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + this.time * 4;
        const r1 = 230 + (i % 3) * 35;
        const r2 = 520;
        hudCtx.beginPath();
        hudCtx.moveTo(viewW / 2 + Math.cos(a) * r1, viewH / 2 + Math.sin(a) * r1 * 0.6);
        hudCtx.lineTo(viewW / 2 + Math.cos(a) * r2, viewH / 2 + Math.sin(a) * r2 * 0.6);
        hudCtx.stroke();
      }
    }

    // Top-left: Big Position Badge & Lap Counter
    const placeColors = ['#facc15', '#e2e8f0', '#fb923c', '#94a3b8'];
    hudCtx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    hudCtx.strokeStyle = '#facc15';
    hudCtx.lineWidth = 3;
    hudCtx.beginPath();
    hudCtx.roundRect(14, 62, 174, 74, 12);
    hudCtx.fill();
    hudCtx.stroke();

    hudCtx.font = 'bold 28px "Press Start 2P", monospace';
    hudCtx.fillStyle = placeColors[(k.place - 1) % 4];
    hudCtx.textAlign = 'left';
    hudCtx.fillText(`${k.place}°`, 26, 108);

    hudCtx.font = 'bold 10px "Press Start 2P", monospace';
    hudCtx.fillStyle = '#ffffff';
    hudCtx.fillText(`VUELTA ${Math.min(k.lap, this.totalLaps)}/${this.totalLaps}`, 26, 128);

    // Live Standings Leaderboard
    hudCtx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    hudCtx.beginPath();
    hudCtx.roundRect(14, 144, 174, 92, 10);
    hudCtx.fill();
    const sorted = [...this.karts].sort((a, b) => a.place - b.place);
    sorted.forEach((r, i) => {
      hudCtx.font = '9px "Press Start 2P", monospace';
      hudCtx.fillStyle = r.isLocal ? '#fef08a' : '#cbd5e1';
      hudCtx.fillText(`${r.place}. ${r.name.slice(0, 10)}`, 24, 165 + i * 20);
    });

    // Top-center: Classic SNES Item Roulette Box!
    const bx = viewW / 2 - 48;
    const by = 62;
    hudCtx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    hudCtx.strokeStyle = k.item ? '#facc15' : '#64748b';
    hudCtx.lineWidth = 3;
    hudCtx.beginPath();
    hudCtx.roundRect(bx, by, 96, 74, 12);
    hudCtx.fill();
    hudCtx.stroke();

    hudCtx.textAlign = 'center';
    if (k.item) {
      const shown =
        k.itemRoulette > 0
          ? ITEMS[Math.floor(this.time * 18) % ITEMS.length]
          : ITEMS.find((it) => it.id === k.item) || ITEMS[0];
      hudCtx.font = '30px sans-serif';
      hudCtx.fillText(shown.icon, viewW / 2, by + 40);
      hudCtx.font = '6.5px "Press Start 2P", monospace';
      hudCtx.fillStyle = '#fef08a';
      hudCtx.fillText(shown.name, viewW / 2, by + 62);
    } else {
      hudCtx.font = '10px "Press Start 2P", monospace';
      hudCtx.fillStyle = '#94a3b8';
      hudCtx.fillText('ÍTEM', viewW / 2, by + 42);
    }

    // Bottom-right: Live 3D Track Minimap + Speedometer!
    const mmW = 160;
    const mmH = 112;
    const mmX = viewW - mmW - 16;
    const mmY = viewH - mmH - 16;
    hudCtx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    hudCtx.strokeStyle = '#38bdf8';
    hudCtx.lineWidth = 2.5;
    hudCtx.beginPath();
    hudCtx.roundRect(mmX, mmY, mmW, mmH, 10);
    hudCtx.fill();
    hudCtx.stroke();

    const mapPt = (wx, wz) => [
      mmX + mmW / 2 + (wx / 1180) * (mmW * 0.44),
      mmY + mmH / 2 + (wz / 720) * (mmH * 0.42)
    ];

    hudCtx.beginPath();
    this.spline.forEach((pt, idx) => {
      const [mx, my] = mapPt(pt.x, pt.z);
      if (idx === 0) hudCtx.moveTo(mx, my);
      else hudCtx.lineTo(mx, my);
    });
    hudCtx.closePath();
    hudCtx.strokeStyle = this.track.isRainbow ? '#facc15' : '#94a3b8';
    hudCtx.lineWidth = 4;
    hudCtx.stroke();

    for (const r of this.karts) {
      const [mx, my] = mapPt(r.x, r.z);
      const col = COLOR_VARIANTS[(r.colorIdx || 0) % COLOR_VARIANTS.length].primary;
      hudCtx.fillStyle = r.isLocal ? '#fef08a' : col;
      hudCtx.beginPath();
      hudCtx.arc(mx, my, r.isLocal ? 5 : 3.8, 0, Math.PI * 2);
      hudCtx.fill();
    }

    // Speedometer above Minimap
    const kmh = Math.max(0, Math.round(Math.abs(k.speed) * 0.72));
    hudCtx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    hudCtx.strokeStyle = '#facc15';
    hudCtx.lineWidth = 2;
    hudCtx.beginPath();
    hudCtx.roundRect(mmX, mmY - 36, mmW, 30, 8);
    hudCtx.fill();
    hudCtx.stroke();
    hudCtx.font = 'bold 11px "Press Start 2P", monospace';
    hudCtx.fillStyle = k.boostTimer > 0 ? '#f97316' : '#86efac';
    hudCtx.textAlign = 'center';
    hudCtx.fillText(`${kmh} KM/H`, mmX + mmW / 2, mmY - 17);

    // Controls hint bottom-left
    hudCtx.textAlign = 'left';
    hudCtx.font = '8px "Press Start 2P", monospace';
    hudCtx.fillStyle = 'rgba(255,255,255,0.85)';
    hudCtx.fillText('↑/ESPACIO: Acelerar · ←→: Girar · SHIFT/X: Ítem/Derrape', 16, viewH - 14);

    // 3-2-1-¡YA! Traffic Lights Countdown
    if (!this.raceStarted) {
      const num = Math.ceil(this.countdown);
      hudCtx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      hudCtx.beginPath();
      hudCtx.roundRect(viewW / 2 - 150, viewH / 2 - 68, 300, 136, 18);
      hudCtx.fill();
      hudCtx.strokeStyle = '#facc15';
      hudCtx.lineWidth = 4;
      hudCtx.stroke();

      hudCtx.font = 'bold 46px "Press Start 2P", monospace';
      hudCtx.textAlign = 'center';
      hudCtx.fillStyle = num === 1 ? '#4ade80' : '#facc15';
      hudCtx.fillText(num > 0 ? String(num) : '¡YA!', viewW / 2, viewH / 2 + 12);
      hudCtx.font = '10px "Press Start 2P", monospace';
      hudCtx.fillStyle = '#ffffff';
      hudCtx.fillText(`3D GP · ${this.track.name.toUpperCase()}`, viewW / 2, viewH / 2 + 46);
    } else if (this.raceFinished) {
      hudCtx.font = 'bold 34px "Press Start 2P", monospace';
      hudCtx.textAlign = 'center';
      hudCtx.fillStyle = '#14182e';
      hudCtx.fillText(`¡META! ${k.place}° LUGAR`, viewW / 2 + 3, viewH / 2 + 3);
      hudCtx.fillStyle = '#fef08a';
      hudCtx.fillText(`¡META! ${k.place}° LUGAR`, viewW / 2, viewH / 2);
    }

    hudCtx.restore();
  }
}
