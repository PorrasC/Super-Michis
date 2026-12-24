const express = require('express');
const http = require('http');
const os = require('os');
const path = require('path');
const QRCode = require('qrcode');
const { Server } = require('socket.io');

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.set('trust proxy', 1);

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  },
  maxHttpBufferSize: 1e6, // 1MB buffer to comfortably carry compressed 96x96 base64 selfies
  pingInterval: 10000,
  pingTimeout: 25000
});

// Serve static frontend, Three.js bundle, and original assets
app.use(express.static(path.join(__dirname, 'public')));
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules', 'three', 'build')));
app.use('/assets', express.static(path.join(__dirname, 'assets')));

// Health check endpoint for Render / cloud hosting
app.get('/health', (_req, res) => {
  res.json({ ok: true, version: '2.0.0', uptime: Math.round(process.uptime()) });
});

// --- Local Wi-Fi IP auto-detection ---
function getLocalIps() {
  const nets = os.networkInterfaces();
  const candidates = [];

  for (const [name, addrs] of Object.entries(nets)) {
    if (!addrs) continue;
    for (const addr of addrs) {
      if (addr.family !== 'IPv4' || addr.internal) continue;
      if (addr.address.startsWith('169.254.')) continue;

      const lower = name.toLowerCase();
      let score = 50;
      if (lower.includes('wi-fi') || lower.includes('wifi') || lower.includes('wlan') || lower.includes('wireless')) {
        score += 40;
      } else if (lower.includes('ethernet') || lower.includes('en0')) {
        score += 20;
      }
      if (
        lower.includes('vethernet') ||
        lower.includes('wsl') ||
        lower.includes('virtual') ||
        lower.includes('vmware') ||
        lower.includes('vbox') ||
        lower.includes('hyper-v') ||
        lower.includes('docker') ||
        lower.includes('tailscale') ||
        lower.includes('zerotier') ||
        lower.includes('loopback') ||
        lower.includes('bluetooth')
      ) {
        score -= 60;
      }
      if (addr.address.startsWith('192.168.')) score += 25;
      else if (addr.address.startsWith('10.')) score += 15;
      else if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(addr.address)) score += 10;

      candidates.push({ name, address: addr.address, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates;
}

function getBestLocalIp() {
  const list = getLocalIps();
  return list.length > 0 ? list[0].address : 'localhost';
}

function isLocalHostHeader(hostHeader) {
  if (!hostHeader) return true;
  const hostname = hostHeader.split(':')[0].toLowerCase();
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '0.0.0.0' ||
    hostname.startsWith('192.168.') ||
    hostname.startsWith('10.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname)
  );
}

app.get('/api/network-info', async (req, res) => {
  try {
    const ip = getBestLocalIp();
    const allIps = getLocalIps().map((c) => ({ name: c.name, ip: c.address }));
    const roomCode =
      typeof req.query.room === 'string'
        ? req.query.room.trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4)
        : '';

    // Auto-detect public web HTTPS deployment vs local Wi-Fi LAN
    const hostHeader = req.get('host') || '';
    const proto = (req.headers['x-forwarded-proto'] || req.protocol || 'http').toString().split(',')[0].trim();
    const isPublicWeb = !isLocalHostHeader(hostHeader);

    let baseUrl;
    if (isPublicWeb && hostHeader) {
      baseUrl = `${proto}://${hostHeader}`;
    } else {
      baseUrl = `http://${ip}:${PORT}`;
    }

    const targetUrl = roomCode ? `${baseUrl}/?room=${roomCode}` : baseUrl;

    const qrDataUrl = await QRCode.toDataURL(targetUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: '#14182e',
        light: '#ffffff'
      }
    });

    res.json({
      mode: isPublicWeb ? 'web' : 'local',
      ip,
      port: PORT,
      url: baseUrl,
      targetUrl,
      roomCode: roomCode || null,
      qrDataUrl,
      allIps
    });
  } catch (err) {
    console.error('Error generating network info:', err);
    res.status(500).json({ error: 'No se pudo obtener la información de red.' });
  }
});

// --- Multiplayer Room System (v2.0: Exclusive Salem/Luna + Custom Selfies + Platformer + Mario Kart) ---
const COLOR_VARIANTS = [
  { id: 'red', label: 'Roja', primary: '#e52521', secondary: '#ff7675', accent: '#ffd700' },
  { id: 'teal', label: 'Turquesa', primary: '#00b894', secondary: '#55efc4', accent: '#ffeaa7' },
  { id: 'blue', label: 'Azul', primary: '#2563eb', secondary: '#60a5fa', accent: '#fde047' },
  { id: 'purple', label: 'Violeta', primary: '#9333ea', secondary: '#d8b4fe', accent: '#fbbf24' },
  { id: 'orange', label: 'Naranja', primary: '#ea580c', secondary: '#fdba74', accent: '#fef08a' },
  { id: 'pink', label: 'Rosa', primary: '#db2777', secondary: '#f9a8d4', accent: '#fef08a' }
];

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const rooms = new Map();

function generateRoomCode() {
  for (let attempt = 0; attempt < 100; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return 'GATO';
}

function sanitizeAvatar(raw) {
  if (typeof raw !== 'string') return null;
  if (!raw.startsWith('data:image/')) return null;
  // Cap custom avatar payload to ~90KB to keep rooms ultra-snappy
  if (raw.length > 95000) return null;
  return raw;
}

function createDefaultSave() {
  return {
    unlockedNodes: ['1-1'],
    completedNodes: [],
    secretExits: [],
    fishByLevel: {},
    bestScoreByLevel: {},
    kartMedals: {},
    starWorldUnlocked: false,
    totalCoins: 0,
    totalScore: 0,
    bossDefeated: false
  };
}

function getCharacterTakenBy(room, cat, excludeSocketId = null) {
  if (cat !== 'salem' && cat !== 'luna') return null;
  for (const p of room.players.values()) {
    if (p.id !== excludeSocketId && p.cat === cat) {
      return { id: p.id, name: p.name };
    }
  }
  return null;
}

function serializeRoom(room) {
  const salemOwner = getCharacterTakenBy(room, 'salem');
  const lunaOwner = getCharacterTakenBy(room, 'luna');
  return {
    code: room.code,
    hostId: room.hostId,
    phase: room.phase, // 'lobby' | 'overworld' | 'playing' | 'kart'
    currentNodeId: room.currentNodeId,
    activeLevelId: room.activeLevelId,
    save: room.save,
    takenCharacters: {
      salem: salemOwner,
      luna: lunaOwner
    },
    players: Array.from(room.players.values()).map((p) => ({
      id: p.id,
      slot: p.slot,
      name: p.name,
      cat: p.cat, // 'salem' | 'luna' | 'custom'
      customAvatar: p.customAvatar || null,
      colorIdx: p.colorIdx,
      color: COLOR_VARIANTS[p.colorIdx % COLOR_VARIANTS.length],
      lives: p.lives,
      coins: p.coins,
      score: p.score
    }))
  };
}

function pickNextSlot(room) {
  const usedSlots = new Set(Array.from(room.players.values()).map((p) => p.slot));
  for (let s = 0; s < 4; s++) {
    if (!usedSlots.has(s)) return s;
  }
  return room.players.size;
}

function pickUnusedColor(room, preferredCat, requestedColorIdx) {
  if (typeof requestedColorIdx === 'number' && Number.isFinite(requestedColorIdx)) {
    return ((requestedColorIdx % COLOR_VARIANTS.length) + COLOR_VARIANTS.length) % COLOR_VARIANTS.length;
  }
  const usedColors = new Set(Array.from(room.players.values()).map((p) => p.colorIdx));
  const preferred = preferredCat === 'luna' ? 1 : 0;
  if (!usedColors.has(preferred)) return preferred;
  for (let i = 0; i < COLOR_VARIANTS.length; i++) {
    if (!usedColors.has(i)) return i;
  }
  return room.players.size % COLOR_VARIANTS.length;
}

function pickAvailableCat(room, requestedCat, customAvatar) {
  if (requestedCat === 'custom' && customAvatar) return 'custom';
  if ((requestedCat === 'salem' || requestedCat === 'luna') && !getCharacterTakenBy(room, requestedCat)) {
    return requestedCat;
  }
  if (!getCharacterTakenBy(room, 'salem')) return 'salem';
  if (!getCharacterTakenBy(room, 'luna')) return 'luna';
  return 'custom';
}

io.on('connection', (socket) => {
  let currentRoomCode = null;

  function leaveCurrentRoom() {
    if (!currentRoomCode) return;
    const room = rooms.get(currentRoomCode);
    socket.leave(currentRoomCode);
    currentRoomCode = null;
    if (!room) return;

    room.players.delete(socket.id);
    if (room.players.size === 0) {
      rooms.delete(room.code);
      return;
    }

    if (room.hostId === socket.id) {
      const nextHost = room.players.values().next().value;
      room.hostId = nextHost.id;
    }

    io.to(room.code).emit('player:left', { id: socket.id });
    io.to(room.code).emit('room:update', serializeRoom(room));
  }

  // Peek room availability before joining (so UI can show who already picked Salem/Luna)
  socket.on('room:peek', (payload = {}, cb) => {
    const code = typeof payload.code === 'string' ? payload.code.trim().toUpperCase() : '';
    const room = rooms.get(code);
    if (!room) {
      if (typeof cb === 'function') cb({ ok: false, error: `La sala "${code}" no existe.` });
      return;
    }
    if (typeof cb === 'function') {
      cb({ ok: true, room: serializeRoom(room) });
    }
  });

  socket.on('room:create', (payload = {}, cb) => {
    leaveCurrentRoom();
    const code = generateRoomCode();
    const customAvatar = sanitizeAvatar(payload.customAvatar);
    const cat = payload.cat === 'custom' ? 'custom' : payload.cat === 'luna' ? 'luna' : 'salem';
    const colorIdx =
      typeof payload.colorIdx === 'number'
        ? ((payload.colorIdx % COLOR_VARIANTS.length) + COLOR_VARIANTS.length) % COLOR_VARIANTS.length
        : cat === 'luna'
        ? 1
        : 0;
    const defaultName = cat === 'luna' ? 'Luna' : cat === 'salem' ? 'Salem' : 'Jugador 1';
    const playerName =
      typeof payload.playerName === 'string' && payload.playerName.trim()
        ? payload.playerName.trim().slice(0, 14)
        : defaultName;

    const save =
      payload.save && Array.isArray(payload.save.unlockedNodes)
        ? { ...createDefaultSave(), ...payload.save }
        : createDefaultSave();

    const room = {
      code,
      hostId: socket.id,
      phase: 'lobby',
      currentNodeId: '1-1',
      activeLevelId: null,
      save,
      levelState: null,
      players: new Map()
    };

    room.players.set(socket.id, {
      id: socket.id,
      slot: 0,
      name: playerName,
      cat,
      customAvatar: cat === 'custom' ? customAvatar : null,
      colorIdx,
      lives: 5,
      coins: 0,
      score: 0
    });

    rooms.set(code, room);
    currentRoomCode = code;
    socket.join(code);

    const data = serializeRoom(room);
    if (typeof cb === 'function') cb({ ok: true, playerId: socket.id, room: data });
    io.to(code).emit('room:update', data);
  });

  socket.on('room:join', (payload = {}, cb) => {
    const code = typeof payload.code === 'string' ? payload.code.trim().toUpperCase() : '';
    const room = rooms.get(code);
    if (!room) {
      if (typeof cb === 'function') cb({ ok: false, error: `La sala "${code}" no existe.` });
      return;
    }
    if (room.players.size >= 4) {
      if (typeof cb === 'function') cb({ ok: false, error: 'La sala está llena (máximo 4 jugadores).' });
      return;
    }

    leaveCurrentRoom();

    const customAvatar = sanitizeAvatar(payload.customAvatar);
    const cat = pickAvailableCat(room, payload.cat, customAvatar);
    const slot = pickNextSlot(room);
    const colorIdx = pickUnusedColor(room, cat, payload.colorIdx);
    const defaultName = cat === 'luna' ? 'Luna' : cat === 'salem' ? 'Salem' : `Michi ${slot + 1}`;
    const playerName =
      typeof payload.playerName === 'string' && payload.playerName.trim()
        ? payload.playerName.trim().slice(0, 14)
        : defaultName;

    room.players.set(socket.id, {
      id: socket.id,
      slot,
      name: playerName,
      cat,
      customAvatar: cat === 'custom' ? customAvatar : null,
      colorIdx,
      lives: 5,
      coins: 0,
      score: 0
    });

    currentRoomCode = code;
    socket.join(code);

    const data = serializeRoom(room);
    if (typeof cb === 'function') {
      cb({
        ok: true,
        playerId: socket.id,
        room: data,
        levelState: room.levelState
      });
    }
    io.to(code).emit('room:update', data);
  });

  socket.on('room:leave', () => {
    leaveCurrentRoom();
  });

  socket.on('room:select-character', (payload = {}, cb) => {
    if (!currentRoomCode) return;
    const room = rooms.get(currentRoomCode);
    if (!room) return;
    const player = room.players.get(socket.id);
    if (!player) return;

    if (payload.cat === 'salem' || payload.cat === 'luna') {
      const taken = getCharacterTakenBy(room, payload.cat, socket.id);
      if (taken) {
        if (typeof cb === 'function') {
          cb({ ok: false, error: `${payload.cat === 'salem' ? 'Salem' : 'Luna'} ya está en uso por ${taken.name}.` });
        }
        return;
      }
      player.cat = payload.cat;
      player.customAvatar = null;
      if (!payload.name && (player.name === 'Salem' || player.name === 'Luna')) {
        player.name = payload.cat === 'luna' ? 'Luna' : 'Salem';
      }
    } else if (payload.cat === 'custom') {
      player.cat = 'custom';
      const cleanAv = sanitizeAvatar(payload.customAvatar);
      if (cleanAv) player.customAvatar = cleanAv;
    }

    if (typeof payload.colorIdx === 'number' && Number.isFinite(payload.colorIdx)) {
      player.colorIdx = ((payload.colorIdx % COLOR_VARIANTS.length) + COLOR_VARIANTS.length) % COLOR_VARIANTS.length;
    }
    if (typeof payload.name === 'string' && payload.name.trim()) {
      player.name = payload.name.trim().slice(0, 14);
    }

    const data = serializeRoom(room);
    if (typeof cb === 'function') cb({ ok: true, room: data });
    io.to(room.code).emit('room:update', data);
  });

  socket.on('room:start-overworld', () => {
    if (!currentRoomCode) return;
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostId !== socket.id) return;
    room.phase = 'overworld';
    room.activeLevelId = null;
    room.levelState = null;
    io.to(room.code).emit('room:overworld', serializeRoom(room));
  });

  socket.on('overworld:move', (payload = {}) => {
    if (!currentRoomCode) return;
    const room = rooms.get(currentRoomCode);
    if (!room) return;
    if (socket.id === room.hostId && payload.nodeId) {
      room.currentNodeId = payload.nodeId;
    }
    socket.to(room.code).emit('overworld:move', {
      id: socket.id,
      nodeId: payload.nodeId,
      x: payload.x,
      y: payload.y
    });
  });

  socket.on('level:enter', (payload = {}) => {
    if (!currentRoomCode) return;
    const room = rooms.get(currentRoomCode);
    if (!room || !payload.levelId) return;
    if (socket.id !== room.hostId) return;

    const isKart = Boolean(payload.isKart) || String(payload.levelId).endsWith('-K');
    room.phase = isKart ? 'kart' : 'playing';
    room.currentNodeId = payload.levelId;
    room.activeLevelId = payload.levelId;
    room.levelState = isKart
      ? { levelId: payload.levelId, isKart: true }
      : {
          levelId: payload.levelId,
          collectedCoins: [],
          collectedFish: [],
          hitBlocks: [],
          brokenBricks: [],
          defeatedEnemies: [],
          bossHp: 3,
          goalReached: false
        };

    io.to(room.code).emit('level:start', {
      levelId: payload.levelId,
      isKart,
      room: serializeRoom(room),
      levelState: room.levelState
    });
  });

  // Platformer realtime sync
  socket.on('player:state', (state) => {
    if (!currentRoomCode || !state) return;
    socket.to(currentRoomCode).volatile.emit('player:state', {
      id: socket.id,
      ...state
    });
  });

  socket.on('enemies:sync', (payload) => {
    if (!currentRoomCode || !payload) return;
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostId !== socket.id) return;
    socket.to(currentRoomCode).volatile.emit('enemies:sync', payload);
  });

  // Mario Kart realtime sync
  socket.on('kart:state', (state) => {
    if (!currentRoomCode || !state) return;
    socket.to(currentRoomCode).volatile.emit('kart:state', {
      id: socket.id,
      ...state
    });
  });

  socket.on('kart:event', (evt = {}) => {
    if (!currentRoomCode || !evt.type) return;
    socket.to(currentRoomCode).emit('kart:event', {
      senderId: socket.id,
      ...evt
    });
  });

  socket.on('level:event', (evt = {}) => {
    if (!currentRoomCode || !evt.type) return;
    const room = rooms.get(currentRoomCode);
    if (!room) return;

    const ls = room.levelState;
    if (ls && !ls.isKart) {
      if (evt.type === 'coin' && evt.key && !ls.collectedCoins.includes(evt.key)) {
        ls.collectedCoins.push(evt.key);
      } else if (evt.type === 'fish' && evt.key && !ls.collectedFish.includes(evt.key)) {
        ls.collectedFish.push(evt.key);
      } else if (evt.type === 'block-hit' && evt.key && !ls.hitBlocks.includes(evt.key)) {
        ls.hitBlocks.push(evt.key);
      } else if (evt.type === 'brick-break' && evt.key && !ls.brokenBricks.includes(evt.key)) {
        ls.brokenBricks.push(evt.key);
      } else if (evt.type === 'enemy-kill' && evt.enemyId != null && !ls.defeatedEnemies.includes(evt.enemyId)) {
        ls.defeatedEnemies.push(evt.enemyId);
      } else if (evt.type === 'boss-hit' && typeof evt.hp === 'number') {
        ls.bossHp = evt.hp;
      } else if (evt.type === 'goal-reach') {
        ls.goalReached = true;
      }
    }

    if (evt.type === 'save-sync' && evt.save && socket.id === room.hostId) {
      room.save = { ...room.save, ...evt.save };
    }

    if (evt.type === 'return-overworld' && socket.id === room.hostId) {
      room.phase = 'overworld';
      room.activeLevelId = null;
      room.levelState = null;
      if (evt.save) {
        room.save = { ...room.save, ...evt.save };
      }
    }

    socket.to(room.code).emit('level:event', {
      senderId: socket.id,
      ...evt
    });
  });

  socket.on('disconnect', () => {
    leaveCurrentRoom();
  });
});

server.listen(PORT, '0.0.0.0', () => {
  const ip = getBestLocalIp();
  console.log('\n==========================================================');
  console.log('   🐱 SUPER MICHIS v2.0 - Salem, Luna, Yoshi & Kart 🏎️');
  console.log('==========================================================');
  console.log(`  Local:        http://localhost:${PORT}`);
  console.log(`  Red Wi-Fi:    http://${ip}:${PORT}`);
  console.log('  Listo para Wi-Fi local (0.0.0.0) e Internet HTTPS.');
  console.log('==========================================================\n');
});
