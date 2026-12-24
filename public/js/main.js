// Super Michis v2.0 — Main Controller (Universal Selfie Selector, 5 Worlds + Star World, Yoshi, Mario Kart, HTTPS/Wi-Fi QR)

import { RetroAudio } from './audio.js';
import { InputManager } from './input.js';
import { SpriteRenderer, COLOR_VARIANTS } from './sprites.js';
import { WORLD_NODES, NODE_BY_ID, KART_NODES } from './levels.js';
import { OverworldMap } from './overworld.js';
import { PlatformerGame } from './game.js';
import { KartGame } from './kart.js';
import { NetworkManager } from './net.js';
import { CharacterCreatorModal, loadSavedCustomChar } from './character-creator.js';

const SAVE_KEY = 'super_michis_save_v2';

const TROPHY_DEFS = [
  { id: 'first', icon: '🐾', title: 'Primeros Bigotes', desc: 'Completa Colinas Bigotudas (1-1)', check: (s) => s.completedNodes.includes('1-1') },
  { id: 'kart1', icon: '🏎️', title: 'Piloto Felino', desc: 'Gana un podio en cualquier Circuito Kart', check: (s) => Object.keys(s.kartMedals || {}).length >= 1 },
  { id: 'star', icon: '⭐', title: 'Descubridor Estelar', desc: 'Desbloquea el Mundo Estrella secreto', check: (s) => !!s.starWorldUnlocked },
  { id: 'snow', icon: '❄️', title: 'Gato de las Nieves', desc: 'Llega a la Montaña Nevada (Mundo 4)', check: (s) => s.unlockedNodes.includes('4-1') },
  { id: 'boss', icon: '🤖', title: 'Héroe del Castillo', desc: 'Derrota a la Mega Aspiradora Robot (5-3)', check: (s) => s.bossDefeated || s.completedNodes.includes('5-3') },
  { id: 'fish15', icon: '🐟', title: 'Cazador de Peces', desc: 'Encuentra al menos 15 Peces Dorados', check: (s) => countTotalFish(s) >= 15 }
];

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

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem('super_michis_save_v1');
    if (!raw) return createDefaultSave();
    return { ...createDefaultSave(), ...JSON.parse(raw) };
  } catch {
    return createDefaultSave();
  }
}

function persistSave(s) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch {}
}

function countTotalFish(s) {
  return Object.values(s.fishByLevel || {}).reduce((acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0), 0);
}

// --- Core Instances ---
const kartCanvas = document.getElementById('kartCanvas');
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const audio = new RetroAudio();
const input = new InputManager();
const sprites = new SpriteRenderer();
const overworld = new OverworldMap(sprites, audio);
const game = new PlatformerGame(sprites, audio);
const kart = new KartGame(sprites, audio, kartCanvas);
const net = new NetworkManager();

let save = loadSave();
let savedCustomChar = loadSavedCustomChar();
if (savedCustomChar) sprites.registerCustomFace(savedCustomChar.avatarDataUrl);

let mode = 'lobby'; // 'lobby' | 'room' | 'overworld' | 'playing' | 'kart'
let isMultiplayer = false;
let selectedCat = 'salem'; // 'salem' | 'luna' | 'custom'
let activePlayer = {
  id: 'local',
  name: 'Salem',
  cat: 'salem',
  customAvatar: null,
  colorIdx: 0,
  slot: 0,
  lives: 5,
  coins: 0,
  score: 0,
  powerup: 'small'
};

// DOM References
const el = {
  hud: document.getElementById('hud'),
  hudFaceImg: document.getElementById('hudFaceImg'),
  hudPlayerName: document.getElementById('hudPlayerName'),
  hudLives: document.getElementById('hudLives'),
  hudCoins: document.getElementById('hudCoins'),
  hudPowerupIcon: document.getElementById('hudPowerupIcon'),
  hudPowerupName: document.getElementById('hudPowerupName'),
  hudYoshiPill: document.getElementById('hudYoshiPill'),
  hudYoshiText: document.getElementById('hudYoshiText'),
  hudTeammates: document.getElementById('hudTeammates'),
  hudLevelTitle: document.getElementById('hudLevelTitle'),
  hudFishRow: document.getElementById('hudFishRow'),
  hudScore: document.getElementById('hudScore'),
  btnHudStarWorld: document.getElementById('btnHudStarWorld'),
  btnHudKartQuick: document.getElementById('btnHudKartQuick'),
  btnHudRoom: document.getElementById('btnHudRoom'),
  btnHudTrophies: document.getElementById('btnHudTrophies'),
  btnHudMute: document.getElementById('btnHudMute'),
  btnHudSettings: document.getElementById('btnHudSettings'),
  btnHudBack: document.getElementById('btnHudBack'),

  lobbyOverlay: document.getElementById('lobbyOverlay'),
  lobbySalemImg: document.getElementById('lobbySalemImg'),
  lobbyLunaImg: document.getElementById('lobbyLunaImg'),
  lobbyCustomImg: document.getElementById('lobbyCustomImg'),
  lobbyCustomName: document.getElementById('lobbyCustomName'),
  lobbyCustomSub: document.getElementById('lobbyCustomSub'),
  btnOpenCreatorLobby: document.getElementById('btnOpenCreatorLobby'),
  lobbyNetTitle: document.getElementById('lobbyNetTitle'),
  lobbyQrImg: document.getElementById('lobbyQrImg'),
  lobbyWifiUrl: document.getElementById('lobbyWifiUrl'),
  btnStartSolo: document.getElementById('btnStartSolo'),
  mpRoomCodeInput: document.getElementById('mpRoomCodeInput'),
  btnCreateRoom: document.getElementById('btnCreateRoom'),
  btnJoinRoom: document.getElementById('btnJoinRoom'),
  mpError: document.getElementById('mpError'),
  btnLobbyTrophies: document.getElementById('btnLobbyTrophies'),
  btnLobbySettings: document.getElementById('btnLobbySettings'),
  btnLobbyMute: document.getElementById('btnLobbyMute'),

  roomOverlay: document.getElementById('roomOverlay'),
  roomCodeBadge: document.getElementById('roomCodeBadge'),
  roomPlayerCount: document.getElementById('roomPlayerCount'),
  roomPlayersList: document.getElementById('roomPlayersList'),
  roomQrImg: document.getElementById('roomQrImg'),
  roomWifiUrl: document.getElementById('roomWifiUrl'),
  btnLeaveRoom: document.getElementById('btnLeaveRoom'),
  btnRoomPickSalem: document.getElementById('btnRoomPickSalem'),
  btnRoomPickLuna: document.getElementById('btnRoomPickLuna'),
  btnRoomPickCustom: document.getElementById('btnRoomPickCustom'),
  roomSalemStatus: document.getElementById('roomSalemStatus'),
  roomLunaStatus: document.getElementById('roomLunaStatus'),
  roomCustomPreview: document.getElementById('roomCustomPreview'),
  roomCustomLabel: document.getElementById('roomCustomLabel'),
  roomSelectError: document.getElementById('roomSelectError'),
  btnRoomCycleColor: document.getElementById('btnRoomCycleColor'),
  btnRoomEditSelfie: document.getElementById('btnRoomEditSelfie'),
  btnRoomStartGame: document.getElementById('btnRoomStartGame'),
  roomWaitHostMsg: document.getElementById('roomWaitHostMsg'),

  kartModal: document.getElementById('kartModal'),
  btnCloseKartModal: document.getElementById('btnCloseKartModal'),
  kartTrackList: document.getElementById('kartTrackList'),

  settingsModal: document.getElementById('settingsModal'),
  btnCloseSettings: document.getElementById('btnCloseSettings'),
  btnFacePhoto: document.getElementById('btnFacePhoto'),
  btnFacePixel: document.getElementById('btnFacePixel'),
  btnToggleCap: document.getElementById('btnToggleCap'),
  btnToggleAudioSetting: document.getElementById('btnToggleAudioSetting'),
  btnResetProgress: document.getElementById('btnResetProgress'),

  trophiesModal: document.getElementById('trophiesModal'),
  btnCloseTrophies: document.getElementById('btnCloseTrophies'),
  statLevels: document.getElementById('statLevels'),
  statFish: document.getElementById('statFish'),
  statScore: document.getElementById('statScore'),
  trophiesGrid: document.getElementById('trophiesGrid'),
  levelProgressList: document.getElementById('levelProgressList'),

  resultModal: document.getElementById('resultModal'),
  resultBadge: document.getElementById('resultBadge'),
  resultTitle: document.getElementById('resultTitle'),
  resultSubtitle: document.getElementById('resultSubtitle'),
  resultStats: document.getElementById('resultStats'),
  btnResultPrimary: document.getElementById('btnResultPrimary'),
  btnResultSecondary: document.getElementById('btnResultSecondary'),

  touchControls: document.getElementById('touchControls')
};

// Initialize Selfie Character Creator Modal
const creator = new CharacterCreatorModal({
  modal: document.getElementById('creatorModal'),
  btnClose: document.getElementById('btnCloseCreator'),
  cameraStage: document.getElementById('creatorCameraStage'),
  video: document.getElementById('creatorVideo'),
  previewWrap: document.getElementById('creatorPreviewWrap'),
  previewImg: document.getElementById('creatorPreviewImg'),
  statusEl: document.getElementById('creatorStatus'),
  btnStartCam: document.getElementById('btnStartCam'),
  btnCapture: document.getElementById('btnCaptureSelfie'),
  fileInput: document.getElementById('creatorFileInput'),
  nameInput: document.getElementById('creatorNameInput'),
  colorPicker: document.getElementById('creatorColorPicker'),
  btnSave: document.getElementById('btnSaveCustomChar')
});

function buildLocalSelectionPayload() {
  if (selectedCat === 'custom' && savedCustomChar) {
    return {
      cat: 'custom',
      playerName: savedCustomChar.name,
      colorIdx: savedCustomChar.colorIdx,
      customAvatar: savedCustomChar.avatarDataUrl
    };
  }
  return {
    cat: selectedCat === 'luna' ? 'luna' : 'salem',
    playerName: selectedCat === 'luna' ? 'Luna' : 'Salem',
    colorIdx: selectedCat === 'luna' ? 1 : 0,
    customAvatar: null
  };
}

function refreshDomFaces() {
  const salemUrl = sprites.getFaceDataUrl('salem');
  const lunaUrl = sprites.getFaceDataUrl('luna');

  el.lobbySalemImg.src = salemUrl;
  el.lobbyLunaImg.src = lunaUrl;
  document.querySelectorAll('.picker-face-salem').forEach((img) => { img.src = salemUrl; });
  document.querySelectorAll('.picker-face-luna').forEach((img) => { img.src = lunaUrl; });

  if (savedCustomChar) {
    sprites.registerCustomFace(savedCustomChar.avatarDataUrl);
    const customUrl = sprites.getFaceDataUrl('custom', savedCustomChar.avatarDataUrl);
    el.lobbyCustomImg.src = customUrl;
    el.lobbyCustomImg.classList.remove('custom-placeholder');
    el.lobbyCustomName.textContent = savedCustomChar.name.toUpperCase();
    el.lobbyCustomSub.textContent = 'Listo · Clic para usar';
    el.roomCustomPreview.src = customUrl;
    el.roomCustomLabel.textContent = savedCustomChar.name;
  } else {
    el.lobbyCustomImg.src = salemUrl;
    el.lobbyCustomImg.classList.add('custom-placeholder');
    el.lobbyCustomName.textContent = 'MI SELFIE';
    el.lobbyCustomSub.textContent = 'Toca para crear tu personaje';
  }

  el.hudFaceImg.src = sprites.getFaceDataUrl(activePlayer.cat, activePlayer.customAvatar);
  if (net.room) renderRoomPlayers(net.room);
}

function selectLobbyCat(cat) {
  selectedCat = cat;
  document.querySelectorAll('[data-pick-cat]').forEach((b) => {
    b.classList.toggle('selected', b.getAttribute('data-pick-cat') === cat);
  });
}

function openCharacterCreator(forRoom = false) {
  audio.playSfx('menu');
  creator.open(async (customData) => {
    savedCustomChar = customData;
    sprites.registerCustomFace(customData.avatarDataUrl);
    selectLobbyCat('custom');
    refreshDomFaces();
    if (forRoom && net.room) {
      await net.selectCharacter({
        cat: 'custom',
        name: customData.name,
        colorIdx: customData.colorIdx,
        customAvatar: customData.avatarDataUrl
      });
    }
  });
}

function updateMuteButtons() {
  const icon = audio.muted ? '🔇' : '🔊';
  el.btnHudMute.textContent = icon;
  el.btnLobbyMute.textContent = `${icon} Audio`;
  el.btnToggleAudioSetting.textContent = audio.muted ? '🔇 SILENCIADO' : '🔊 ACTIVO';
  el.btnToggleAudioSetting.classList.toggle('active', !audio.muted);
}

function updateSettingsUI() {
  el.btnFacePhoto.classList.toggle('active', sprites.faceStyle === 'photo');
  el.btnFacePixel.classList.toggle('active', sprites.faceStyle === 'pixel');
  el.btnToggleCap.textContent = sprites.showCap ? 'ACTIVADO' : 'OCULTO';
  el.btnToggleCap.classList.toggle('active', sprites.showCap);
  document.querySelectorAll('[data-touch-mode]').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-touch-mode') === input.touchMode);
  });
  updateMuteButtons();
}

// --- Auto-Detect Public Web (HTTPS) vs Local Wi-Fi QR ---
async function refreshNetworkQR(roomCode = '') {
  try {
    const info = await net.fetchNetworkInfo(roomCode);
    const isWeb = info.mode === 'web';
    if (!roomCode) {
      el.lobbyNetTitle.textContent = isWeb ? '🌐 INVITAR ONLINE (HTTPS)' : '📱 WI-FI LOCAL (QR)';
      el.lobbyQrImg.src = info.qrDataUrl;
      el.lobbyWifiUrl.textContent = info.url;
    } else {
      el.roomQrImg.src = info.qrDataUrl;
      el.roomWifiUrl.textContent = info.targetUrl;
    }
  } catch {
    el.lobbyWifiUrl.textContent = window.location.origin;
  }
}

function setMode(newMode) {
  if (mode === 'kart' && newMode !== 'kart') {
    kart.stopRace();
  }
  mode = newMode;
  kartCanvas.classList.toggle('hidden', mode !== 'kart');
  canvas.classList.toggle('kart-hud-mode', mode === 'kart');
  el.lobbyOverlay.classList.toggle('hidden', mode !== 'lobby');
  el.roomOverlay.classList.toggle('hidden', mode !== 'room');
  el.hud.classList.toggle('hidden', mode !== 'overworld' && mode !== 'playing' && mode !== 'kart');
  el.btnHudRoom.classList.toggle('hidden', !isMultiplayer);
  el.btnHudKartQuick.classList.toggle('hidden', mode !== 'overworld');
  el.btnHudStarWorld.classList.toggle('hidden', mode !== 'overworld' || !save.starWorldUnlocked);

  input.setControlScheme(mode === 'kart' ? 'kart' : 'platformer');
  input.updateTouchVisibility(mode === 'overworld' || mode === 'playing' || mode === 'kart');

  if (mode === 'overworld') {
    el.hudLevelTitle.textContent = overworld.activeMap === 'star' ? '⭐ MUNDO ESTRELLA' : 'MAPA DE MUNDOS 3D';
    el.hudFishRow.classList.add('hidden');
    el.hudYoshiPill.classList.add('hidden');
    updateHudForPlayer(activePlayer);
    audio.playMusic(overworld.activeMap === 'star' ? 'star' : 'overworld');
  } else if (mode === 'playing') {
    el.hudFishRow.classList.remove('hidden');
  } else if (mode === 'kart') {
    el.hudFishRow.classList.add('hidden');
    el.hudYoshiPill.classList.add('hidden');
  } else if (mode === 'lobby') {
    audio.stopMusic();
  }
}

function updateHudForPlayer(p, extra = {}) {
  el.hudFaceImg.src = sprites.getFaceDataUrl(p.cat, p.customAvatar);
  el.hudPlayerName.textContent = (p.name || p.cat).toUpperCase();
  el.hudLives.textContent = String(Math.max(0, p.lives));
  el.hudCoins.textContent = String(p.coins).padStart(2, '0');
  el.hudScore.textContent = String(p.score).padStart(6, '0');

  const pMap = {
    small: ['🐾', 'NORMAL'],
    big: ['🥛', 'LECHE'],
    fire: ['🔥', 'FUEGO'],
    cape: ['🦸', 'CAPA']
  };
  const [icon, label] = pMap[p.powerup || 'small'] || pMap.small;
  el.hudPowerupIcon.textContent = icon;
  el.hudPowerupName.textContent = label;

  if (extra.yoshi) {
    el.hudYoshiPill.classList.remove('hidden');
    const powerTag =
      extra.yoshi.mouthPower === 'fire'
        ? '🔥'
        : extra.yoshi.mouthPower === 'wings'
        ? '🪽'
        : extra.yoshi.mouthPower === 'shock'
        ? '⚡'
        : '';
    el.hudYoshiText.textContent = `${powerTag}🥚${extra.yoshi.revivesLeft} REVIVIR`;
  } else {
    el.hudYoshiPill.classList.add('hidden');
  }

  if (extra.levelName) el.hudLevelTitle.textContent = extra.levelName;
  if (extra.fishFlags) {
    el.hudFishRow.querySelectorAll('.fish-slot').forEach((slot, i) => {
      slot.classList.toggle('collected', !!extra.fishFlags[i]);
    });
  }

  if (isMultiplayer && extra.remotePlayers) {
    el.hudTeammates.innerHTML = extra.remotePlayers
      .map((rp) => {
        const col = COLOR_VARIANTS[(rp.colorIdx || 1) % COLOR_VARIANTS.length].primary;
        return `<div class="teammate-chip" style="border-color:${col}">
          <img src="${sprites.getFaceDataUrl(rp.cat, rp.customAvatar)}" alt="${rp.name}" />
          <span>${rp.inBubble ? '🫧' : '❤' + (rp.lives ?? 5)}</span>
        </div>`;
      })
      .join('');
  } else if (!isMultiplayer) {
    el.hudTeammates.innerHTML = '';
  }
}

// --- Solo Start ---
function startSoloAdventure() {
  audio.unlock();
  audio.playSfx('menu');
  if (selectedCat === 'custom' && !savedCustomChar) {
    openCharacterCreator(false);
    return;
  }
  isMultiplayer = false;
  net.leaveRoom();
  const sel = buildLocalSelectionPayload();

  activePlayer = {
    id: 'local',
    name: sel.playerName,
    cat: sel.cat,
    customAvatar: sel.customAvatar,
    colorIdx: sel.colorIdx,
    slot: 0,
    lives: 5,
    coins: save.totalCoins % 100,
    score: save.totalScore || 0,
    powerup: 'small'
  };

  overworld.setNode('1-1');
  overworld.remoteAvatars.clear();
  setMode('overworld');
}

// --- Enter Platformer Level OR Mario Kart Circuit ---
function enterNode(nodeId, levelState = null) {
  const node = NODE_BY_ID[nodeId] || NODE_BY_ID['1-1'];
  el.resultModal.classList.add('hidden');
  el.kartModal.classList.add('hidden');

  if (isMultiplayer && net.room) {
    const me = net.getMyPlayer();
    if (me) {
      activePlayer.id = me.id;
      activePlayer.name = me.name;
      activePlayer.cat = me.cat;
      activePlayer.customAvatar = me.customAvatar || null;
      activePlayer.colorIdx = me.colorIdx;
      activePlayer.slot = me.slot;
    }
  }

  if (node.isKart) {
    setMode('kart');
    el.hudLevelTitle.textContent = `🏎️ ${node.name}`;
    kart.startRace(node.trackId || 'meadow', activePlayer, {
      isMultiplayer,
      isHost: !isMultiplayer || net.isHost(),
      roomPlayers: isMultiplayer && net.room ? net.room.players : null
    });
  } else {
    setMode('playing');
    game.startLevel(node.id, activePlayer, {
      isMultiplayer,
      isHost: !isMultiplayer || net.isHost(),
      roomPlayers: isMultiplayer && net.room ? net.room.players : null,
      levelState
    });
  }
}

// --- Overworld Callbacks ---
overworld.onEnterLevel = (nodeId) => {
  const node = NODE_BY_ID[nodeId];
  if (isMultiplayer) {
    if (net.isHost()) net.enterLevel(nodeId, !!node?.isKart);
  } else {
    enterNode(nodeId);
  }
};

overworld.onMoveBroadcast = (nodeId, x, y) => {
  if (isMultiplayer) net.sendOverworldMove(nodeId, x, y);
};

// --- Platformer Callbacks ---
game.onHudUpdate = (hudData) => {
  activePlayer.lives = hudData.player.lives;
  activePlayer.coins = hudData.player.coins;
  activePlayer.score = hudData.player.score;
  activePlayer.powerup = hudData.player.powerup;
  updateHudForPlayer(activePlayer, hudData);
};

game.onEmitState = (state) => { if (isMultiplayer) net.sendPlayerState(state); };
game.onEmitEnemies = (payload) => { if (isMultiplayer) net.sendEnemiesSync(payload); };
game.onEmitEvent = (evt) => { if (isMultiplayer) net.sendLevelEvent(evt); };

game.onWarpToNode = (targetNodeId, isStarWarp) => {
  if (!save.unlockedNodes.includes(targetNodeId)) save.unlockedNodes.push(targetNodeId);
  if (isStarWarp || targetNodeId.startsWith('S-')) save.starWorldUnlocked = true;
  persistSave(save);
  if (isMultiplayer && net.isHost()) net.sendLevelEvent({ type: 'save-sync', save });
  overworld.setNode(targetNodeId);
  setMode('overworld');
};

game.onLevelComplete = (summary) => {
  if (!save.completedNodes.includes(summary.levelId)) save.completedNodes.push(summary.levelId);
  const prevFish = new Set(save.fishByLevel[summary.levelId] || []);
  summary.fishIndices.forEach((idx) => prevFish.add(idx));
  save.fishByLevel[summary.levelId] = Array.from(prevFish).sort();

  const prevBest = save.bestScoreByLevel[summary.levelId] || 0;
  if (summary.score > prevBest) save.bestScoreByLevel[summary.levelId] = summary.score;

  save.totalCoins = (save.totalCoins || 0) + summary.coins;
  save.totalScore = Math.max(save.totalScore || 0, summary.totalScore);
  if (summary.bossDefeated) save.bossDefeated = true;

  const node = NODE_BY_ID[summary.levelId];
  let newlyUnlocked = null;

  // Unlock standard next nodes
  if (node && Array.isArray(node.next)) {
    for (const nextId of node.next) {
      if (!save.unlockedNodes.includes(nextId)) {
        save.unlockedNodes.push(nextId);
        newlyUnlocked = nextId;
      }
    }
  }

  // Unlock Secret Exit / Star World!
  if (summary.secretExit) {
    save.secretExits = save.secretExits || [];
    if (!save.secretExits.includes(summary.levelId)) save.secretExits.push(summary.levelId);
    if (summary.unlocksStar) save.starWorldUnlocked = true;
    for (const sn of node?.secretNext || []) {
      if (!save.unlockedNodes.includes(sn)) save.unlockedNodes.push(sn);
    }
  }
  persistSave(save);
  if (isMultiplayer && net.isHost()) net.sendLevelEvent({ type: 'save-sync', save });

  el.resultBadge.textContent = summary.secretExit ? '🔑' : summary.bossDefeated ? '👑' : '⭐';
  el.resultTitle.textContent = summary.secretExit
    ? '¡SALIDA SECRETA ENCONTRADA!'
    : summary.bossDefeated
    ? '¡VICTORIA TOTAL!'
    : '¡NIVEL COMPLETADO!';
  el.resultSubtitle.textContent = summary.secretExit
    ? '¡Desbloqueaste acceso al Mundo Estrella secreto! Pulsa ⭐ en el Mapa.'
    : summary.bossDefeated
    ? '¡Mega Aspiradora Robot derrotada! ¡El Reino Gatuno está a salvo!'
    : `${node ? node.name : summary.levelId} superado.`;

  el.resultStats.innerHTML = `
    <div class="stat-box"><div class="stat-val gold">+${summary.score}</div><div class="stat-lbl">PUNTOS</div></div>
    <div class="stat-box"><div class="stat-val">🐟 ${summary.fishIndices.length}/3</div><div class="stat-lbl">PECES</div></div>
    <div class="stat-box"><div class="stat-val">❤ ${summary.lives}</div><div class="stat-lbl">VIDAS</div></div>
  `;

  el.btnResultPrimary.textContent = '▶ CONTINUAR AL MAPA';
  el.btnResultPrimary.onclick = () => {
    audio.playSfx('menu');
    el.resultModal.classList.add('hidden');
    if (isMultiplayer && net.isHost()) net.sendLevelEvent({ type: 'return-overworld', save });
    overworld.setNode(summary.levelId);
    setMode('overworld');
    if (newlyUnlocked) overworld.triggerUnlockAnimation(summary.levelId, newlyUnlocked);
  };

  el.btnResultSecondary.textContent = '↻ REPETIR';
  el.btnResultSecondary.onclick = () => {
    audio.playSfx('menu');
    if (isMultiplayer && net.isHost()) net.enterLevel(summary.levelId, false);
    else enterNode(summary.levelId);
  };
  el.btnResultSecondary.classList.toggle('hidden', isMultiplayer && !net.isHost());
  el.resultModal.classList.remove('hidden');
};

game.onGameOver = () => {
  el.resultBadge.textContent = '😿';
  el.resultTitle.textContent = 'GAME OVER';
  el.resultSubtitle.textContent = '¡Salem y Luna siempre caen de pie!';
  el.resultStats.innerHTML = `<div class="stat-box"><div class="stat-val gold">${activePlayer.score}</div><div class="stat-lbl">PUNTOS</div></div>`;
  el.btnResultPrimary.textContent = '↻ REINTENTAR (5 VIDAS)';
  el.btnResultPrimary.onclick = () => {
    audio.playSfx('menu');
    activePlayer.lives = 5;
    activePlayer.powerup = 'small';
    enterNode(game.level.id);
  };
  el.btnResultSecondary.textContent = '🗺️ VOLVER AL MAPA';
  el.btnResultSecondary.onclick = () => {
    audio.playSfx('menu');
    activePlayer.lives = 5;
    el.resultModal.classList.add('hidden');
    setMode('overworld');
  };
  el.btnResultSecondary.classList.remove('hidden');
  el.resultModal.classList.remove('hidden');
};

// --- Mario Kart Callbacks ---
kart.onEmitState = (st) => { if (isMultiplayer) net.sendKartState(st); };
kart.onEmitEvent = (evt) => { if (isMultiplayer) net.sendKartEvent(evt); };

kart.onRaceComplete = (res) => {
  const bonus = res.place === 1 ? 3000 : res.place === 2 ? 2000 : res.place === 3 ? 1000 : 500;
  activePlayer.score += bonus;
  save.totalScore = Math.max(save.totalScore || 0, activePlayer.score);
  if (!save.completedNodes.includes(res.levelId)) save.completedNodes.push(res.levelId);
  save.kartMedals = save.kartMedals || {};
  const prevMedal = save.kartMedals[res.levelId] || 99;
  if (res.place <= 3 && res.place < prevMedal) save.kartMedals[res.levelId] = res.place;

  const node = NODE_BY_ID[res.levelId];
  let newlyUnlocked = null;
  for (const nxt of node?.next || []) {
    if (!save.unlockedNodes.includes(nxt)) {
      save.unlockedNodes.push(nxt);
      newlyUnlocked = nxt;
    }
  }
  persistSave(save);
  if (isMultiplayer && net.isHost()) net.sendLevelEvent({ type: 'save-sync', save });

  const medalEmoji = res.place === 1 ? '🥇' : res.place === 2 ? '🥈' : res.place === 3 ? '🥉' : '🏁';
  el.resultBadge.textContent = medalEmoji;
  el.resultTitle.textContent = `¡${res.place}° LUGAR EN ${res.trackName.toUpperCase()}!`;
  el.resultSubtitle.textContent = 'Podio Final Super Michis GP 3D';
  const podiumHtml = res.standings
    .slice(0, 3)
    .map((s) => {
      const m = s.place === 1 ? '🥇' : s.place === 2 ? '🥈' : '🥉';
      return `<div class="podium-card ${s.place === 1 ? 'first' : ''}">
        <img src="${sprites.getFaceDataUrl(s.cat, s.customAvatar)}" alt="${s.name}" />
        <strong class="pixel-text xs">${m} ${s.place}°</strong>
        <span style="font-size:12px;">${s.name}</span>
      </div>`;
    })
    .join('');
  el.resultStats.innerHTML = `
    <div class="podium-strip">${podiumHtml}</div>
    <div class="stat-box"><div class="stat-val gold">+${bonus}</div><div class="stat-lbl">PREMIO KART</div></div>
  `;

  el.btnResultPrimary.textContent = '▶ VOLVER AL MAPA';
  el.btnResultPrimary.onclick = () => {
    audio.playSfx('menu');
    el.resultModal.classList.add('hidden');
    if (isMultiplayer && net.isHost()) net.sendLevelEvent({ type: 'return-overworld', save });
    overworld.setNode(res.levelId);
    setMode('overworld');
    if (newlyUnlocked) overworld.triggerUnlockAnimation(res.levelId, newlyUnlocked);
  };
  el.btnResultSecondary.textContent = '↻ CORRER DE NUEVO';
  el.btnResultSecondary.onclick = () => {
    audio.playSfx('menu');
    if (isMultiplayer && net.isHost()) net.enterLevel(res.levelId, true);
    else enterNode(res.levelId);
  };
  el.btnResultSecondary.classList.toggle('hidden', isMultiplayer && !net.isHost());
  el.resultModal.classList.remove('hidden');
};

// --- Multiplayer Room Rendering (Exclusive Salem & Luna Lock!) ---
function renderRoomPlayers(room) {
  if (!room) return;
  el.roomCodeBadge.textContent = room.code;
  el.roomPlayerCount.textContent = String(room.players.length);

  room.players.forEach((p) => {
    if (p.customAvatar) sprites.registerCustomFace(p.customAvatar);
  });

  el.roomPlayersList.innerHTML = room.players
    .map((p) => {
      const col = COLOR_VARIANTS[(p.colorIdx || 0) % COLOR_VARIANTS.length];
      const isMe = p.id === net.playerId;
      const isHost = p.id === room.hostId;
      const charLabel = p.cat === 'custom' ? 'Selfie' : p.cat === 'luna' ? 'Luna' : 'Salem';
      return `<div class="player-row">
        <div class="player-row-left">
          <img src="${sprites.getFaceDataUrl(p.cat, p.customAvatar)}" alt="${p.name}" />
          <div>
            <strong>${p.name} ${isMe ? '(Tú)' : ''}</strong>
            <div class="setting-sub">${charLabel} · Gorra ${col.label}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="color-dot" style="background:${col.primary}"></span>
          ${isHost ? '<span class="badge-label red">HOST</span>' : ''}
        </div>
      </div>`;
    })
    .join('');

  // Exclusive Salem / Luna status in room
  const me = net.getMyPlayer();
  const salemOwner = room.takenCharacters?.salem;
  const lunaOwner = room.takenCharacters?.luna;

  const salemTakenByOther = salemOwner && salemOwner.id !== net.playerId;
  const lunaTakenByOther = lunaOwner && lunaOwner.id !== net.playerId;

  el.btnRoomPickSalem.classList.toggle('taken', !!salemTakenByOther);
  el.btnRoomPickSalem.classList.toggle('selected', me?.cat === 'salem');
  el.btnRoomPickSalem.disabled = !!salemTakenByOther;
  el.roomSalemStatus.textContent = salemTakenByOther
    ? `En uso por ${salemOwner.name}`
    : me?.cat === 'salem'
    ? 'Tu personaje'
    : 'Disponible';

  el.btnRoomPickLuna.classList.toggle('taken', !!lunaTakenByOther);
  el.btnRoomPickLuna.classList.toggle('selected', me?.cat === 'luna');
  el.btnRoomPickLuna.disabled = !!lunaTakenByOther;
  el.roomLunaStatus.textContent = lunaTakenByOther
    ? `En uso por ${lunaOwner.name}`
    : me?.cat === 'luna'
    ? 'Tu personaje'
    : 'Disponible';

  el.btnRoomPickCustom.classList.toggle('selected', me?.cat === 'custom');

  const iAmHost = net.isHost();
  el.btnRoomStartGame.classList.toggle('hidden', !iAmHost);
  el.roomWaitHostMsg.classList.toggle('hidden', iAmHost);

  if (me) {
    activePlayer.id = me.id;
    activePlayer.name = me.name;
    activePlayer.cat = me.cat;
    activePlayer.customAvatar = me.customAvatar || null;
    activePlayer.colorIdx = me.colorIdx;
    activePlayer.slot = me.slot;
  }
}

// --- Network Listeners ---
net.on('room:update', (room) => {
  renderRoomPlayers(room);
  if (mode === 'overworld') overworld.syncRemotePlayers(room.players, net.playerId);
});

net.on('room:overworld', (room) => {
  if (room.save) save = { ...save, ...room.save };
  overworld.setNode(room.currentNodeId || '1-1');
  overworld.syncRemotePlayers(room.players, net.playerId);
  setMode('overworld');
});

net.on('overworld:move', (data) => {
  const rp = net.room?.players.find((p) => p.id === data.id);
  overworld.updateRemoteAvatar(data.id, {
    x: data.x, y: data.y, cat: rp?.cat, customAvatar: rp?.customAvatar, colorIdx: rp?.colorIdx, name: rp?.name
  });
});

net.on('level:start', (payload) => {
  if (payload.room?.save) save = { ...save, ...payload.room.save };
  enterNode(payload.levelId, payload.levelState);
});

net.on('player:state', (state) => game.onRemotePlayerState(state));
net.on('player:left', ({ id }) => {
  game.removeRemotePlayer(id);
  overworld.remoteAvatars.delete(id);
});
net.on('enemies:sync', (payload) => game.onRemoteEnemiesSync(payload));
net.on('kart:state', (st) => kart.onRemoteKartState(st));
net.on('kart:event', (evt) => kart.onRemoteKartEvent(evt));

net.on('level:event', (evt) => {
  if (evt.type === 'save-sync' && evt.save) {
    save = { ...save, ...evt.save };
    persistSave(save);
    return;
  }
  if (evt.type === 'return-overworld') {
    if (evt.save) { save = { ...save, ...evt.save }; persistSave(save); }
    el.resultModal.classList.add('hidden');
    setMode('overworld');
    return;
  }
  game.onRemoteEvent(evt);
});

// --- Kart Quick Modal ---
function openKartQuickModal() {
  audio.playSfx('menu');
  el.kartTrackList.innerHTML = KART_NODES.map((n) => {
    // Allow Circuito Pradera immediately as quick race preview, or all unlocked tracks!
    const unlocked = n.id === '1-K' || save.unlockedNodes.includes(n.id);
    const medal = save.kartMedals?.[n.id];
    const mStr = medal === 1 ? '🥇 Oro' : medal === 2 ? '🥈 Plata' : medal === 3 ? '🥉 Bronce' : 'Sin medalla';
    return `<div class="kart-track-row ${unlocked ? '' : 'locked'}">
      <div>
        <strong>🏎️ ${n.name} (${n.id})</strong>
        <div class="setting-sub">${unlocked ? mStr : '🔒 Desbloquéalo en el Mapa de Mundos'}</div>
      </div>
      <button class="snes-mini-btn ${unlocked ? 'active' : ''}" data-launch-kart="${n.id}" ${unlocked ? '' : 'disabled'}>
        ${unlocked ? '▶ CORRER' : '🔒'}
      </button>
    </div>`;
  }).join('');

  el.kartTrackList.querySelectorAll('[data-launch-kart]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-launch-kart');
      el.kartModal.classList.add('hidden');
      if (isMultiplayer) {
        if (net.isHost()) net.enterLevel(id, true);
      } else {
        enterNode(id);
      }
    });
  });

  el.kartModal.classList.remove('hidden');
}

function openTrophiesModal() {
  audio.playSfx('menu');
  const totalFish = countTotalFish(save);
  const platformCount = WORLD_NODES.filter((n) => !n.isKart).length;
  el.statLevels.textContent = `${save.completedNodes.length}/${WORLD_NODES.length}`;
  el.statFish.textContent = `${totalFish}/${platformCount * 3}`;
  el.statScore.textContent = String(save.totalScore || 0);

  el.trophiesGrid.innerHTML = TROPHY_DEFS.map((t) => {
    const ok = t.check(save);
    return `<div class="trophy-item ${ok ? 'unlocked' : ''}">
      <div class="trophy-icon">${t.icon}</div>
      <div class="trophy-info"><strong>${t.title} ${ok ? '✔' : '🔒'}</strong><span>${t.desc}</span></div>
    </div>`;
  }).join('');

  el.levelProgressList.innerHTML = WORLD_NODES.map((n) => {
    const cleared = save.completedNodes.includes(n.id);
    if (n.isKart) {
      const m = save.kartMedals?.[n.id];
      return `<div class="lvl-prog-row"><span><strong>${n.id}</strong> 🏎️ ${n.name}</span><span>${m === 1 ? '🥇' : m === 2 ? '🥈' : m === 3 ? '🥉' : '▫️'}</span></div>`;
    }
    const fc = (save.fishByLevel[n.id] || []).length;
    const fishes = [0, 1, 2].map((i) => (i < fc ? '🐟' : '▫️')).join('');
    return `<div class="lvl-prog-row"><span><strong>${n.id}</strong> ${n.name} ${cleared ? '⭐' : ''}</span><span>${fishes}</span></div>`;
  }).join('');

  el.trophiesModal.classList.remove('hidden');
}

function showMpError(msg) {
  el.mpError.textContent = msg || '';
  el.mpError.classList.toggle('hidden', !msg);
}

// --- Bind UI ---
function bindUI() {
  window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });

  // Universal Character Picker in Lobby
  document.querySelectorAll('[data-pick-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playSfx('menu');
      const cat = btn.getAttribute('data-pick-cat');
      if (cat === 'custom' && !savedCustomChar) {
        openCharacterCreator(false);
        return;
      }
      selectLobbyCat(cat);
    });
  });

  el.btnOpenCreatorLobby.addEventListener('click', () => openCharacterCreator(false));
  el.btnStartSolo.addEventListener('click', startSoloAdventure);

  // Create Multiplayer Room
  el.btnCreateRoom.addEventListener('click', async () => {
    audio.unlock();
    audio.playSfx('menu');
    showMpError('');
    const sel = buildLocalSelectionPayload();
    const res = await net.createRoom({ ...sel, save });
    if (!res?.ok) { showMpError(res?.error || 'Error al crear sala.'); return; }
    isMultiplayer = true;
    renderRoomPlayers(res.room);
    setMode('room');
    refreshNetworkQR(res.room.code);
  });

  const doJoinRoom = async (code) => {
    audio.unlock();
    audio.playSfx('menu');
    showMpError('');
    const cleanCode = code.trim().toUpperCase();
    if (cleanCode.length !== 4) { showMpError('Ingresa un código de sala de 4 letras.'); return; }
    const sel = buildLocalSelectionPayload();
    const res = await net.joinRoom({ code: cleanCode, ...sel });
    if (!res?.ok) { showMpError(res?.error || 'No se pudo unir a la sala.'); return; }
    isMultiplayer = true;
    renderRoomPlayers(res.room);
    refreshNetworkQR(res.room.code);

    if ((res.room.phase === 'playing' || res.room.phase === 'kart') && res.room.activeLevelId) {
      enterNode(res.room.activeLevelId, res.levelState);
    } else if (res.room.phase === 'overworld') {
      overworld.setNode(res.room.currentNodeId || '1-1');
      overworld.syncRemotePlayers(res.room.players, net.playerId);
      setMode('overworld');
    } else {
      setMode('room');
    }
  };

  el.btnJoinRoom.addEventListener('click', () => doJoinRoom(el.mpRoomCodeInput.value));
  el.mpRoomCodeInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') doJoinRoom(el.mpRoomCodeInput.value); });

  // Room character selection (with server-enforced exclusive Salem/Luna locking!)
  el.btnLeaveRoom.addEventListener('click', () => {
    audio.playSfx('menu');
    net.leaveRoom();
    isMultiplayer = false;
    setMode('lobby');
  });

  el.btnRoomPickSalem.addEventListener('click', async () => {
    audio.playSfx('menu');
    const res = await net.selectCharacter({ cat: 'salem', name: 'Salem', colorIdx: 0 });
    el.roomSelectError.textContent = res?.error || '';
    el.roomSelectError.classList.toggle('hidden', !res?.error);
  });

  el.btnRoomPickLuna.addEventListener('click', async () => {
    audio.playSfx('menu');
    const res = await net.selectCharacter({ cat: 'luna', name: 'Luna', colorIdx: 1 });
    el.roomSelectError.textContent = res?.error || '';
    el.roomSelectError.classList.toggle('hidden', !res?.error);
  });

  el.btnRoomPickCustom.addEventListener('click', async () => {
    audio.playSfx('menu');
    if (!savedCustomChar) {
      openCharacterCreator(true);
      return;
    }
    await net.selectCharacter({
      cat: 'custom',
      name: savedCustomChar.name,
      colorIdx: savedCustomChar.colorIdx,
      customAvatar: savedCustomChar.avatarDataUrl
    });
  });

  el.btnRoomEditSelfie.addEventListener('click', () => openCharacterCreator(true));

  el.btnRoomCycleColor.addEventListener('click', () => {
    audio.playSfx('menu');
    const me = net.getMyPlayer();
    const nextColor = ((me ? me.colorIdx : 0) + 1) % COLOR_VARIANTS.length;
    net.selectCharacter({ colorIdx: nextColor });
  });

  el.btnRoomStartGame.addEventListener('click', () => {
    audio.playSfx('menu');
    net.startOverworld();
  });

  // Overworld HUD quick tools
  el.btnHudKartQuick.addEventListener('click', openKartQuickModal);
  el.btnCloseKartModal.addEventListener('click', () => el.kartModal.classList.add('hidden'));

  el.btnHudStarWorld.addEventListener('click', () => {
    audio.playSfx('unlock');
    overworld.setMapView(overworld.activeMap === 'star' ? 'main' : 'star', save);
    setMode('overworld');
  });

  // Audio, Settings, Trophies
  const toggleMute = () => { audio.unlock(); audio.toggleMute(); updateMuteButtons(); };
  el.btnHudMute.addEventListener('click', toggleMute);
  el.btnLobbyMute.addEventListener('click', toggleMute);
  el.btnToggleAudioSetting.addEventListener('click', toggleMute);

  const openSettings = () => {
    audio.playSfx('menu');
    updateSettingsUI();
    el.settingsModal.classList.remove('hidden');
    if (mode === 'playing') game.paused = true;
    if (mode === 'kart') kart.paused = true;
  };
  const closeSettings = () => {
    audio.playSfx('menu');
    el.settingsModal.classList.add('hidden');
    if (mode === 'playing') game.paused = false;
    if (mode === 'kart') kart.paused = false;
  };
  el.btnHudSettings.addEventListener('click', openSettings);
  el.btnLobbySettings.addEventListener('click', openSettings);
  el.btnCloseSettings.addEventListener('click', closeSettings);

  el.btnFacePhoto.addEventListener('click', () => { sprites.setFaceStyle('photo'); audio.playSfx('menu'); refreshDomFaces(); updateSettingsUI(); });
  el.btnFacePixel.addEventListener('click', () => { sprites.setFaceStyle('pixel'); audio.playSfx('menu'); refreshDomFaces(); updateSettingsUI(); });
  el.btnToggleCap.addEventListener('click', () => { sprites.setShowCap(!sprites.showCap); audio.playSfx('menu'); updateSettingsUI(); });

  document.querySelectorAll('[data-touch-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playSfx('menu');
      input.setTouchMode(btn.getAttribute('data-touch-mode'));
      input.updateTouchVisibility(mode === 'overworld' || mode === 'playing' || mode === 'kart');
      updateSettingsUI();
    });
  });

  el.btnResetProgress.addEventListener('click', () => {
    if (window.confirm('¿Reiniciar todos los mundos, secretos, medallas Kart y Peces Dorados?')) {
      save = createDefaultSave();
      persistSave(save);
      overworld.setNode('1-1');
      audio.playSfx('hurt');
    }
  });

  el.btnHudTrophies.addEventListener('click', openTrophiesModal);
  el.btnLobbyTrophies.addEventListener('click', openTrophiesModal);
  el.btnCloseTrophies.addEventListener('click', () => { audio.playSfx('menu'); el.trophiesModal.classList.add('hidden'); });

  el.btnHudRoom.addEventListener('click', () => {
    if (isMultiplayer && net.room) {
      audio.playSfx('menu');
      renderRoomPlayers(net.room);
      refreshNetworkQR(net.room.code);
      el.roomOverlay.classList.remove('hidden');
    }
  });

  el.btnHudBack.addEventListener('click', () => {
    audio.playSfx('menu');
    el.resultModal.classList.add('hidden');
    if (mode === 'playing' || mode === 'kart') {
      if (isMultiplayer && net.isHost()) net.sendLevelEvent({ type: 'return-overworld', save });
      setMode('overworld');
    } else if (mode === 'overworld') {
      if (isMultiplayer) { net.leaveRoom(); isMultiplayer = false; }
      setMode('lobby');
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (mode !== 'overworld') return;
    const rect = canvas.getBoundingClientRect();
    const cx = (e.clientX - rect.left) * (canvas.width / rect.width);
    const cy = (e.clientY - rect.top) * (canvas.height / rect.height);
    overworld.handleCanvasClick(cx, cy, canvas.width, canvas.height, save, !isMultiplayer || net.isHost());
  });

  input.bindTouchControls(el.touchControls);

  // Auto-join room from QR code (?room=XXXX)
  const params = new URLSearchParams(window.location.search);
  const qrRoom = params.get('room');
  if (qrRoom && /^[A-Za-z]{4}$/.test(qrRoom.trim())) {
    el.mpRoomCodeInput.value = qrRoom.trim().toUpperCase();
    setTimeout(() => doJoinRoom(qrRoom.trim().toUpperCase()), 350);
  }
}

// --- Main 60fps Loop ---
let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  input.poll();

  if (mode === 'lobby' || mode === 'room') {
    sprites.drawBackground(ctx, 'meadow', ts * 0.045, canvas.width, canvas.height, ts / 1000);
  } else if (mode === 'overworld') {
    const canControl = !isMultiplayer || net.isHost();
    overworld.update(dt, input, save, canControl);
    overworld.render(ctx, canvas.width, canvas.height, save, activePlayer, canControl);
  } else if (mode === 'playing') {
    if (input.justPressed('pause')) {
      game.paused = !game.paused;
      el.settingsModal.classList.toggle('hidden', !game.paused);
    }
    game.update(dt, input, canvas.width, canvas.height);
    game.render(ctx, canvas.width, canvas.height);
  } else if (mode === 'kart') {
    if (input.justPressed('pause')) {
      kart.paused = !kart.paused;
      el.settingsModal.classList.toggle('hidden', !kart.paused);
    }
    kart.update(dt, input);
    kart.render(ctx, canvas.width, canvas.height);
  }

  requestAnimationFrame(loop);
}

async function init() {
  bindUI();
  updateSettingsUI();
  await sprites.loadFaces();
  refreshDomFaces();
  refreshNetworkQR();
  requestAnimationFrame(loop);
}

init();
