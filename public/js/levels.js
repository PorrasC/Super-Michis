// Super Michis v2.0 — 5 Main Worlds + Secret Star World (19 Total Nodes: 16 Platformer Levels + 3 Mario Kart Circuits)
// Includes Yoshi Eggs (Y=green, R=red, E=blue, Z=yellow), Bonus Pipes, Warp Pipes, Invisible Blocks (V), Slippery Ice (I), Keys & Locks!

export const TILE = 36;
export const ROWS = 16;

export const WORLDS = [
  { id: 1, name: 'Mundo 1: Pradera Gatuna', theme: 'meadow', music: 'meadow', color: '#22c55e' },
  { id: 2, name: 'Mundo 2: Cuevas de Estambre', theme: 'cave', music: 'cave', color: '#8b5cf6' },
  { id: 3, name: 'Mundo 3: Isla Tropical', theme: 'beach', music: 'beach', color: '#06b6d4' },
  { id: 4, name: 'Mundo 4: Montaña Nevada', theme: 'snow', music: 'snow', color: '#38bdf8' },
  { id: 5, name: 'Mundo 5: Castillo del Rasguño', theme: 'castle', music: 'castle', color: '#ef4444' },
  { id: 6, name: '⭐ Mundo Estrella (Secreto)', theme: 'star', music: 'star', color: '#facc15', isStarWorld: true }
];

// Overworld Map Nodes (960x540 virtual space; map:'main' vs map:'star')
export const WORLD_NODES = [
  // --- MUNDO 1: PRADERA GATUNA (Bottom-Left) ---
  { id: '1-1', map: 'main', world: 1, name: 'Colinas Bigotudas', x: 95, y: 420, next: ['1-2'], icon: 'level' },
  { id: '1-2', map: 'main', world: 1, name: 'Tuberías Verdes', x: 175, y: 375, next: ['1-K'], secretNext: ['S-1'], hasSecret: true, icon: 'secret' },
  { id: '1-K', map: 'main', world: 1, name: 'Copa Pradera (Kart)', x: 255, y: 415, next: ['1-3'], isKart: true, trackId: 'meadow', icon: 'kart' },
  { id: '1-3', map: 'main', world: 1, name: 'Salto en las Nubes', x: 315, y: 335, next: ['2-1'], icon: 'fortress' },

  // --- MUNDO 2: CUEVAS DE ESTAMBRE (Top-Left) ---
  { id: '2-1', map: 'main', world: 2, name: 'Gruta de Bolas de Pelo', x: 225, y: 215, next: ['2-2'], icon: 'level' },
  { id: '2-2', map: 'main', world: 2, name: 'Abismo Colgante', x: 325, y: 155, next: ['2-3'], secretNext: ['S-1'], hasSecret: true, icon: 'secret' },
  { id: '2-3', map: 'main', world: 2, name: 'Caverna Dorada', x: 430, y: 205, next: ['3-1'], icon: 'fortress' },

  // --- MUNDO 3: ISLA TROPICAL / PLAYA (Bottom-Center) ---
  { id: '3-1', map: 'main', world: 3, name: 'Bahía de los Bigotes', x: 465, y: 350, next: ['3-2'], icon: 'level' },
  { id: '3-2', map: 'main', world: 3, name: 'Arrecife del Sol', x: 545, y: 415, next: ['3-K'], secretNext: ['S-2'], hasSecret: true, icon: 'secret' },
  { id: '3-K', map: 'main', world: 3, name: 'Copa Playa (Kart)', x: 625, y: 345, next: ['4-1'], isKart: true, trackId: 'beach', icon: 'kart' },

  // --- MUNDO 4: MONTAÑA NEVADA (Top-Right) ---
  { id: '4-1', map: 'main', world: 4, name: 'Cima Helada', x: 615, y: 165, next: ['4-2'], icon: 'level' },
  { id: '4-2', map: 'main', world: 4, name: 'Glaciar Secreto', x: 735, y: 145, next: ['5-1'], secretNext: ['S-3'], hasSecret: true, icon: 'secret' },

  // --- MUNDO 5: CASTILLO DEL RASGUÑO (Right) ---
  { id: '5-1', map: 'main', world: 5, name: 'Puente de Lava', x: 765, y: 265, next: ['5-2'], icon: 'level' },
  { id: '5-2', map: 'main', world: 5, name: 'Galería de los Gatos', x: 825, y: 370, next: ['5-3'], icon: 'level' },
  { id: '5-3', map: 'main', world: 5, name: 'Trono Mega Aspiradora', x: 875, y: 245, next: [], icon: 'boss' },

  // --- ⭐ MUNDO ESTRELLA (STAR WORLD — Secret Star Constellation Map!) ---
  { id: 'S-1', map: 'star', world: 6, name: 'Estrella Roja (Yoshi Rojo)', x: 480, y: 120, next: ['S-2'], icon: 'star' },
  { id: 'S-2', map: 'star', world: 6, name: 'Estrella Azul (Yoshi Azul)', x: 710, y: 250, next: ['S-3'], icon: 'star' },
  { id: 'S-3', map: 'star', world: 6, name: 'Estrella Dorada (Atajo M5)', x: 605, y: 405, next: ['S-K', '5-1'], icon: 'star' },
  { id: 'S-K', map: 'star', world: 6, name: 'Pista Arcoíris (Kart)', x: 310, y: 315, next: [], isKart: true, trackId: 'rainbow', icon: 'kart' }
];

export const NODE_BY_ID = Object.fromEntries(WORLD_NODES.map((n) => [n.id, n]));
export const KART_NODES = WORLD_NODES.filter((n) => n.isKart);

// Graph neighbors within each map view
export const NODE_NEIGHBORS = {};
for (const n of WORLD_NODES) NODE_NEIGHBORS[n.id] = [];
for (const n of WORLD_NODES) {
  for (const nxt of n.next || []) {
    if (NODE_BY_ID[nxt] && NODE_BY_ID[nxt].map === n.map) {
      NODE_NEIGHBORS[n.id].push(nxt);
      NODE_NEIGHBORS[nxt].push(n.id);
    }
  }
}

// --- Clean Level Builder Helpers ---
function createGrid(cols) {
  return Array.from({ length: ROWS }, () => Array(cols).fill('.'));
}
function fillGround(grid, startCol, endCol, topRow = 14, ch = 'G') {
  for (let c = startCol; c <= endCol; c++) {
    if (c < 0 || c >= grid[0].length) continue;
    grid[topRow][c] = ch;
    for (let r = topRow + 1; r < ROWS; r++) grid[r][c] = 'D';
  }
}
function fillHazard(grid, startCol, endCol, topRow = 15, ch = 'L') {
  for (let c = startCol; c <= endCol; c++) {
    if (c < 0 || c >= grid[0].length) continue;
    for (let r = topRow; r < ROWS; r++) grid[r][c] = ch;
  }
}
function setRow(grid, row, startCol, str) {
  for (let i = 0; i < str.length; i++) {
    const c = startCol + i;
    if (row >= 0 && row < ROWS && c >= 0 && c < grid[0].length && str[i] !== ' ') {
      grid[row][c] = str[i];
    }
  }
}
function fillRect(grid, r1, c1, r2, c2, ch) {
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) {
      if (r >= 0 && r < ROWS && c >= 0 && c < grid[0].length) grid[r][c] = ch;
    }
  }
}
function coinArc(coins, startCol, baseRow, count, height = 1.6) {
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const arc = Math.sin(t * Math.PI) * height;
    coins.push({
      key: `c_${startCol + i}_${Math.round((baseRow - arc) * 10)}`,
      x: (startCol + i + 0.5) * TILE,
      y: (baseRow - arc + 0.5) * TILE
    });
  }
}
function coinLine(coins, startCol, row, count) {
  for (let i = 0; i < count; i++) {
    coins.push({
      key: `c_${startCol + i}_${row}`,
      x: (startCol + i + 0.5) * TILE,
      y: (row + 0.5) * TILE
    });
  }
}
function makePipe(col, topRow, heightTiles, hasPiranha = false, extra = {}) {
  return {
    x: col * TILE,
    y: topRow * TILE,
    w: TILE * 2,
    h: heightTiles * TILE,
    hasPiranha,
    ...extra
  };
}
function makeEnemy(id, kind, col, row, opts = {}) {
  return {
    id,
    kind,
    x: col * TILE,
    y: row * TILE,
    w: 32,
    h: 30,
    vx: opts.vx ?? (kind === 'hairball' ? -125 : kind === 'vacuum' ? -105 : -78),
    minX: opts.minX !== undefined ? opts.minX * TILE : undefined,
    maxX: opts.maxX !== undefined ? opts.maxX * TILE : undefined,
    alive: true
  };
}

/**
 * Adds a self-contained Bonus Coin + Yoshi Room at the far right of the level
 * (beyond `mainCols`), connected cleanly by a pair of pipes!
 */
function attachBonusRoom(cfg, entryPipe, returnCol, returnRow, yoshiTile = 'Y') {
  const mainCols = cfg.cols;
  const bonusStart = mainCols + 4;
  const bonusWidth = 22;
  const totalCols = bonusStart + bonusWidth;

  // Expand grid horizontally
  for (let r = 0; r < ROWS; r++) {
    while (cfg.grid[r].length < totalCols) cfg.grid[r].push('.');
  }
  // Solid separator walls + bonus room floor & ceiling
  fillRect(cfg.grid, 0, mainCols, ROWS - 1, bonusStart - 1, 'D');
  fillRect(cfg.grid, 0, bonusStart, 1, totalCols - 1, 'D');
  fillRect(cfg.grid, 0, totalCols - 2, ROWS - 1, totalCols - 1, 'D');
  fillGround(cfg.grid, bonusStart, totalCols - 1, 13);

  // Bonus goodies: tons of coins + Yoshi egg block + berries!
  coinLine(cfg.coins, bonusStart + 4, 8, 10);
  coinLine(cfg.coins, bonusStart + 4, 6, 10);
  setRow(cfg.grid, 9, bonusStart + 8, `?${yoshiTile}?`);
  cfg.berries = cfg.berries || [];
  cfg.berries.push(
    { key: `b_${cfg.id}_1`, x: (bonusStart + 6) * TILE, y: 12 * TILE },
    { key: `b_${cfg.id}_2`, x: (bonusStart + 12) * TILE, y: 12 * TILE }
  );

  // Link entry pipe -> bonus room spawn
  entryPipe.bonusTarget = {
    x: (bonusStart + 2.5) * TILE,
    y: 11 * TILE,
    minCamX: bonusStart * TILE,
    maxCamX: totalCols * TILE
  };
  entryPipe.label = entryPipe.label || '⬇ BONUS';

  // Exit pipe inside bonus room -> back to main level!
  cfg.pipes.push(
    makePipe(bonusStart + 16, 11, 2, false, {
      exitToMain: { x: returnCol * TILE, y: returnRow * TILE },
      label: '⬇ SALIR'
    })
  );

  cfg.mainWidth = mainCols * TILE;
  cfg.cols = totalCols;
}

function finalizeLevel(cfg) {
  const {
    id, world, name, theme, music, cols, grid,
    pipes = [], platforms = [], coins = [], fish = [], enemies = [], berries = [],
    keyItem = null, lockItem = null,
    goalCol = cols - 7, goalRow = 14,
    isBossLevel = false, bossConfig = null,
    spawn = { x: 2.5 * TILE, y: 12 * TILE },
    mainWidth = cols * TILE
  } = cfg;

  let nextEnemyId = enemies.length + 1;
  const allEnemies = [...enemies];
  pipes.forEach((p) => {
    if (p.hasPiranha) {
      allEnemies.push({
        id: nextEnemyId++,
        kind: 'piranha',
        x: p.x + p.w / 2 - 15,
        y: p.y + 8,
        baseY: p.y,
        w: 30,
        h: 34,
        vx: 0,
        phase: Math.random() * Math.PI * 2,
        alive: true
      });
    }
  });

  const uniqueCoins = [];
  const seen = new Set();
  for (const c of coins) {
    if (!seen.has(c.key)) {
      seen.add(c.key);
      uniqueCoins.push(c);
    }
  }

  return {
    id, world, name, theme, music, cols, rows: ROWS,
    width: cols * TILE,
    mainWidth,
    height: ROWS * TILE,
    grid, pipes, platforms,
    coins: uniqueCoins,
    berries,
    keyItem: keyItem ? { ...keyItem, collected: false } : null,
    lockItem: lockItem ? { ...lockItem, unlocked: false } : null,
    fish: fish.map((f, idx) => ({
      key: `fish_${id}_${idx}`,
      idx,
      x: f.col * TILE + TILE / 2,
      y: f.row * TILE + TILE / 2
    })),
    enemies: allEnemies,
    spawn,
    isBossLevel,
    bossConfig,
    goal: isBossLevel
      ? null
      : {
          x: goalCol * TILE,
          baseY: goalRow * TILE,
          height: 6.5 * TILE,
          tapeY: (goalRow - 3) * TILE,
          crossed: false
        }
  };
}

// =========================================================
// WORLD 1: PRADERA GATUNA
// =========================================================
function buildLevel1_1() {
  const cols = 108;
  const g = createGrid(cols);
  const coins = [], pipes = [], platforms = [], enemies = [], berries = [];

  fillGround(g, 0, 32, 14);
  fillGround(g, 36, 66, 14);
  fillGround(g, 70, 107, 14);

  // Opening Yoshi Egg block right near the start so players immediately meet Yoshi!
  setRow(g, 10, 8, 'B?Y?M?B');
  coinLine(coins, 8, 8, 7);
  berries.push({ key: 'b11_1', x: 15 * TILE, y: 13 * TILE }, { key: 'b11_2', x: 26 * TILE, y: 8 * TILE });

  // Interactive Bonus Pipe! Press DOWN on pipe to enter secret Yoshi + Coin room!
  const bonusPipe = makePipe(18, 12, 2, false);
  pipes.push(bonusPipe);
  enemies.push(makeEnemy(1, 'koopa_red', 23, 13)); // Red Koopa for Yoshi Fire Breath!

  // Invisible blocks staircase leading to cloud secret!
  setRow(g, 11, 22, 'V');
  setRow(g, 9, 24, 'PPPP');
  setRow(g, 6, 27, 'PPP');
  coinArc(coins, 24, 7.5, 4, 1);

  platforms.push({ kind: 'moving', x: 33 * TILE, y: 12.5 * TILE, w: 72, h: 16, startX: 32.5 * TILE, endX: 35 * TILE, startY: 12.5 * TILE, endY: 12.5 * TILE, speed: 60 });
  coinArc(coins, 33, 10.5, 4, 1.5);

  setRow(g, 10, 41, 'BBFBB');
  enemies.push(makeEnemy(2, 'mouse', 44, 13));
  enemies.push(makeEnemy(3, 'koopa_blue', 50, 13));
  pipes.push(makePipe(47, 11, 3, true));
  pipes.push(makePipe(55, 10, 4, false));

  setRow(g, 6, 54, 'PPPP');
  coinLine(coins, 54, 4, 4);
  g[13][61] = 'S';
  setRow(g, 8, 63, 'PP?K?PP');

  enemies.push(makeEnemy(4, 'mouse', 74, 13));
  enemies.push(makeEnemy(5, 'vacuum', 81, 13));
  setRow(g, 10, 76, 'B?B?B');
  for (let s = 0; s < 5; s++) fillRect(g, 13 - s, 88 + s, 13, 88 + s, 'B');

  const cfg = {
    id: '1-1', world: 1, name: 'Colinas Bigotudas', theme: 'meadow', music: 'meadow',
    cols, grid: g, pipes, platforms, coins, enemies, berries,
    fish: [{ col: 28, row: 4 }, { col: 56, row: 4 }, { col: 84, row: 9 }],
    goalCol: 100
  };
  attachBonusRoom(cfg, bonusPipe, 20, 11, 'Y');
  return finalizeLevel(cfg);
}

function buildLevel1_2() {
  const cols = 114;
  const g = createGrid(cols);
  const coins = [], pipes = [], platforms = [], enemies = [];

  fillGround(g, 0, 26, 14);
  fillGround(g, 31, 56, 14);
  fillGround(g, 62, 86, 14);
  fillGround(g, 92, 113, 14);

  setRow(g, 10, 7, '?Y?');
  pipes.push(makePipe(12, 12, 2, true));
  pipes.push(makePipe(18, 11, 3, true));
  // Star World Warp Pipe hidden high above!
  pipes.push(makePipe(24, 10, 4, false));

  platforms.push({ kind: 'moving', x: 27 * TILE, y: 12 * TILE, w: 80, h: 16, startX: 27 * TILE, endX: 30 * TILE, startY: 12 * TILE, endY: 10 * TILE, speed: 65 });

  setRow(g, 10, 35, 'B?F?B');
  enemies.push(makeEnemy(1, 'koopa_red', 36, 13));
  enemies.push(makeEnemy(2, 'vacuum', 43, 13));
  pipes.push(makePipe(40, 12, 2, true));
  pipes.push(makePipe(48, 11, 3, true));

  // Secret high cloud trail with Golden Key & Lock -> Unlocks STAR WORLD!
  setRow(g, 7, 42, 'PPPP');
  setRow(g, 5, 49, 'PPPPPPPP');
  coinLine(coins, 42, 5, 4);

  platforms.push({ kind: 'moving', x: 57 * TILE, y: 12 * TILE, w: 72, h: 16, startX: 57 * TILE, endX: 60 * TILE, startY: 12 * TILE, endY: 12 * TILE, speed: 75 });
  setRow(g, 10, 66, 'BKB');
  enemies.push(makeEnemy(3, 'hairball', 70, 13));
  enemies.push(makeEnemy(4, 'koopa_yellow', 76, 13));
  g[13][82] = 'S';
  setRow(g, 7, 83, 'PPP');

  platforms.push({ kind: 'moving', x: 87 * TILE, y: 11 * TILE, w: 80, h: 16, startX: 87 * TILE, endX: 90 * TILE, startY: 11 * TILE, endY: 11 * TILE, speed: 70 });
  enemies.push(makeEnemy(5, 'vacuum', 96, 13));

  return finalizeLevel({
    id: '1-2', world: 1, name: 'Tuberías Verdes', theme: 'meadow', music: 'meadow',
    cols, grid: g, pipes, platforms, coins, enemies,
    keyItem: { x: 50.5 * TILE, y: 3.8 * TILE },
    lockItem: { x: 55.5 * TILE, y: 4.1 * TILE, unlocksStar: true },
    fish: [{ col: 25, row: 7 }, { col: 52, row: 3 }, { col: 84, row: 5 }],
    goalCol: 106
  });
}

function buildLevel1_3() {
  const cols = 114;
  const g = createGrid(cols);
  const coins = [], pipes = [], platforms = [], enemies = [];

  fillGround(g, 0, 16, 14);
  fillGround(g, 48, 62, 14);
  fillGround(g, 94, 113, 14);

  setRow(g, 10, 7, '?K?Y');
  g[13][13] = 'S';

  setRow(g, 11, 18, 'PPPPP');
  coinLine(coins, 18, 9, 5);
  enemies.push(makeEnemy(1, 'koopa_blue', 20, 10, { minX: 18, maxX: 22 }));

  setRow(g, 8, 25, 'PPPPP');
  platforms.push({ kind: 'moving', x: 31 * TILE, y: 10 * TILE, w: 84, h: 16, startX: 31 * TILE, endX: 36 * TILE, startY: 10 * TILE, endY: 7 * TILE, speed: 75 });
  setRow(g, 9, 39, 'PPPPPP');
  setRow(g, 5, 41, '???');

  setRow(g, 10, 52, 'B?M?B');
  pipes.push(makePipe(58, 12, 2, true));
  enemies.push(makeEnemy(2, 'vacuum', 54, 13));
  g[13][61] = 'S';

  setRow(g, 9, 64, 'PPPP');
  platforms.push({ kind: 'falling', x: 70 * TILE, y: 9 * TILE, w: 72, h: 16 });
  platforms.push({ kind: 'falling', x: 74 * TILE, y: 10 * TILE, w: 72, h: 16 });
  setRow(g, 8, 78, 'PPPPP');
  setRow(g, 4, 80, 'PPP');
  coinLine(coins, 80, 2, 3);

  platforms.push({ kind: 'moving', x: 85 * TILE, y: 10 * TILE, w: 84, h: 16, startX: 85 * TILE, endX: 92 * TILE, startY: 10 * TILE, endY: 11 * TILE, speed: 85 });
  enemies.push(makeEnemy(3, 'mouse', 98, 13));

  return finalizeLevel({
    id: '1-3', world: 1, name: 'Salto en las Nubes', theme: 'meadow', music: 'meadow',
    cols, grid: g, pipes, platforms, coins, enemies,
    fish: [{ col: 27, row: 6 }, { col: 42, row: 3 }, { col: 81, row: 2 }],
    goalCol: 106
  });
}

// =========================================================
// WORLD 2: CUEVAS DE ESTAMBRE
// =========================================================
function buildLevel2_1() {
  const cols = 112;
  const g = createGrid(cols);
  const coins = [], pipes = [], platforms = [], enemies = [];

  fillRect(g, 0, 0, 1, cols - 1, 'D');
  fillGround(g, 0, 28, 14);
  fillGround(g, 33, 62, 14);
  fillGround(g, 68, 92, 14);
  fillGround(g, 97, 111, 14);

  setRow(g, 10, 7, 'B?Y?B');
  enemies.push(makeEnemy(1, 'hairball', 14, 13));
  enemies.push(makeEnemy(2, 'koopa_red', 22, 13));
  const bonusPipe = makePipe(18, 11, 3, false);
  pipes.push(bonusPipe);

  platforms.push({ kind: 'falling', x: 29 * TILE, y: 12 * TILE, w: 72, h: 16 });
  g[13][36] = 'S';
  setRow(g, 7, 38, 'PPPPPP');
  coinLine(coins, 38, 5, 6);

  setRow(g, 10, 44, 'B?F?B');
  enemies.push(makeEnemy(3, 'hairball', 48, 13));
  enemies.push(makeEnemy(4, 'vacuum', 55, 13));
  pipes.push(makePipe(52, 12, 2, true));

  platforms.push({ kind: 'falling', x: 63 * TILE, y: 12 * TILE, w: 68, h: 16 });
  platforms.push({ kind: 'falling', x: 65.5 * TILE, y: 11 * TILE, w: 68, h: 16 });
  g[13][73] = 'S';
  setRow(g, 7, 75, 'PP?K?PP');
  enemies.push(makeEnemy(5, 'mouse', 78, 13));

  platforms.push({ kind: 'moving', x: 93 * TILE, y: 11 * TILE, w: 76, h: 16, startX: 93 * TILE, endX: 96 * TILE, startY: 11 * TILE, endY: 11 * TILE, speed: 80 });

  const cfg = {
    id: '2-1', world: 2, name: 'Gruta de Bolas de Pelo', theme: 'cave', music: 'cave',
    cols, grid: g, pipes, platforms, coins, enemies,
    fish: [{ col: 41, row: 4 }, { col: 66, row: 8 }, { col: 82, row: 4 }],
    goalCol: 104
  };
  attachBonusRoom(cfg, bonusPipe, 20, 10, 'R');
  return finalizeLevel(cfg);
}

function buildLevel2_2() {
  const cols = 116;
  const g = createGrid(cols);
  const coins = [], pipes = [], platforms = [], enemies = [];

  fillRect(g, 0, 0, 1, cols - 1, 'D');
  fillGround(g, 0, 18, 14);
  fillGround(g, 42, 56, 14);
  fillGround(g, 78, 92, 14);
  fillGround(g, 98, 115, 14);

  setRow(g, 10, 6, '?M?K?');
  g[13][15] = 'S';

  platforms.push({ kind: 'falling', x: 20 * TILE, y: 11 * TILE, w: 72, h: 16 });
  platforms.push({ kind: 'falling', x: 24 * TILE, y: 10 * TILE, w: 72, h: 16 });
  setRow(g, 8, 28, 'PPPP');
  coinLine(coins, 28, 6, 4);
  platforms.push({ kind: 'moving', x: 33 * TILE, y: 11 * TILE, w: 76, h: 16, startX: 33 * TILE, endX: 39 * TILE, startY: 11 * TILE, endY: 9 * TILE, speed: 80 });

  enemies.push(makeEnemy(1, 'koopa_red', 46, 13));
  enemies.push(makeEnemy(2, 'vacuum', 51, 13));
  setRow(g, 10, 46, 'B?Y?B');
  g[13][54] = 'S';

  // Secret high shelf with Key & Lock for Star World!
  setRow(g, 6, 56, 'PPPPPPPP');
  platforms.push({ kind: 'falling', x: 63 * TILE, y: 10 * TILE, w: 72, h: 16 });
  platforms.push({ kind: 'falling', x: 68 * TILE, y: 11 * TILE, w: 72, h: 16 });
  setRow(g, 11, 72, 'PPPPP');

  pipes.push(makePipe(84, 11, 3, true));
  enemies.push(makeEnemy(3, 'hairball', 89, 13));
  platforms.push({ kind: 'moving', x: 93 * TILE, y: 12 * TILE, w: 80, h: 16, startX: 93 * TILE, endX: 97 * TILE, startY: 12 * TILE, endY: 10 * TILE, speed: 85 });

  return finalizeLevel({
    id: '2-2', world: 2, name: 'Abismo Colgante', theme: 'cave', music: 'cave',
    cols, grid: g, pipes, platforms, coins, enemies,
    keyItem: { x: 58 * TILE, y: 4.8 * TILE },
    lockItem: { x: 62.5 * TILE, y: 5.1 * TILE, unlocksStar: true },
    fish: [{ col: 29, row: 5 }, { col: 66, row: 7 }, { col: 86, row: 6 }],
    goalCol: 108
  });
}

function buildLevel2_3() {
  const cols = 114;
  const g = createGrid(cols);
  const coins = [], pipes = [], platforms = [], enemies = [];

  fillRect(g, 0, 0, 1, cols - 1, 'D');
  fillGround(g, 0, 26, 14);
  fillGround(g, 32, 60, 14);
  fillGround(g, 66, 94, 14);
  fillGround(g, 99, 113, 14);

  setRow(g, 10, 6, '??K?Y');
  coinLine(coins, 6, 8, 5);
  // Golden Warp Pipe straight to World 3 Beach!
  pipes.push(makePipe(15, 11, 3, false, { warpToNode: '3-1', label: '⬇ WARP M3' }));
  enemies.push(makeEnemy(1, 'mouse', 21, 13));

  platforms.push({ kind: 'moving', x: 27 * TILE, y: 12 * TILE, w: 72, h: 16, startX: 27 * TILE, endX: 31 * TILE, startY: 12 * TILE, endY: 12 * TILE, speed: 75 });
  setRow(g, 9, 36, 'BBBBBBBBBB');
  setRow(g, 5, 39, '?F?M?');
  coinLine(coins, 36, 7, 10);
  enemies.push(makeEnemy(2, 'hairball', 40, 13));
  enemies.push(makeEnemy(3, 'koopa_yellow', 50, 13));
  pipes.push(makePipe(54, 11, 3, true));

  platforms.push({ kind: 'falling', x: 61 * TILE, y: 11 * TILE, w: 72, h: 16 });
  g[13][70] = 'S';
  setRow(g, 7, 72, 'PPPP');
  setRow(g, 6, 81, 'PPPPP');
  enemies.push(makeEnemy(4, 'vacuum', 86, 13));
  platforms.push({ kind: 'moving', x: 95 * TILE, y: 11 * TILE, w: 76, h: 16, startX: 95 * TILE, endX: 98 * TILE, startY: 11 * TILE, endY: 11 * TILE, speed: 85 });

  return finalizeLevel({
    id: '2-3', world: 2, name: 'Caverna Dorada', theme: 'cave', music: 'cave',
    cols, grid: g, pipes, platforms, coins, enemies,
    fish: [{ col: 41, row: 3 }, { col: 74, row: 4 }, { col: 83, row: 4 }],
    goalCol: 106
  });
}

// =========================================================
// WORLD 3: ISLA TROPICAL / PLAYA
// =========================================================
function buildLevel3_1() {
  const cols = 114;
  const g = createGrid(cols);
  const coins = [], pipes = [], platforms = [], enemies = [], berries = [];

  fillHazard(g, 0, cols - 1, 15, 'W'); // Sparkling Ocean Water!
  fillGround(g, 0, 22, 13);
  fillGround(g, 36, 56, 13);
  fillGround(g, 72, 88, 13);
  fillGround(g, 96, 113, 13);

  setRow(g, 9, 6, '?Y?M?');
  berries.push({ key: 'b31_1', x: 14 * TILE, y: 12 * TILE }, { key: 'b31_2', x: 46 * TILE, y: 12 * TILE });
  enemies.push(makeEnemy(1, 'koopa_red', 16, 12));

  // Floating rafts & wooden bridges over ocean!
  platforms.push({ kind: 'moving', x: 24 * TILE, y: 12 * TILE, w: 84, h: 16, startX: 24 * TILE, endX: 29 * TILE, startY: 12 * TILE, endY: 12 * TILE, speed: 75 });
  setRow(g, 10, 30, 'PPPPP');
  coinArc(coins, 25, 8.5, 6, 1.5);

  const bonusPipe = makePipe(41, 10, 3, false);
  pipes.push(bonusPipe);
  setRow(g, 9, 47, 'B?F?B');
  enemies.push(makeEnemy(2, 'koopa_blue', 50, 12));

  // Double floating rafts
  platforms.push({ kind: 'moving', x: 58 * TILE, y: 12 * TILE, w: 80, h: 16, startX: 58 * TILE, endX: 63 * TILE, startY: 12 * TILE, endY: 10 * TILE, speed: 80 });
  platforms.push({ kind: 'falling', x: 66 * TILE, y: 10 * TILE, w: 76, h: 16 });
  coinLine(coins, 60, 7, 8);

  enemies.push(makeEnemy(3, 'vacuum', 76, 12));
  enemies.push(makeEnemy(4, 'koopa_red', 82, 12));
  g[12][86] = 'S';
  setRow(g, 7, 88, 'PPPPPP');

  const cfg = {
    id: '3-1', world: 3, name: 'Bahía de los Bigotes', theme: 'beach', music: 'beach',
    cols, grid: g, pipes, platforms, coins, enemies, berries,
    fish: [{ col: 32, row: 7 }, { col: 66, row: 6 }, { col: 91, row: 4 }],
    goalCol: 106, goalRow: 13
  };
  attachBonusRoom(cfg, bonusPipe, 43, 9, 'E');
  return finalizeLevel(cfg);
}

function buildLevel3_2() {
  const cols = 114;
  const g = createGrid(cols);
  const coins = [], pipes = [], platforms = [], enemies = [];

  fillHazard(g, 0, cols - 1, 15, 'W');
  fillGround(g, 0, 18, 13);
  fillGround(g, 34, 52, 13);
  fillGround(g, 68, 86, 13);
  fillGround(g, 96, 113, 13);

  setRow(g, 9, 6, '?K?Y');
  enemies.push(makeEnemy(1, 'koopa_blue', 13, 12));

  setRow(g, 11, 20, 'PPPP');
  platforms.push({ kind: 'moving', x: 26 * TILE, y: 11 * TILE, w: 80, h: 16, startX: 26 * TILE, endX: 31 * TILE, startY: 11 * TILE, endY: 9 * TILE, speed: 85 });
  coinArc(coins, 21, 7.5, 6, 1.5);

  pipes.push(makePipe(38, 10, 3, true));
  setRow(g, 6, 42, 'PPPPPPPP'); // Secret Key + Lock -> Star World S-2!
  enemies.push(makeEnemy(2, 'hairball', 46, 12));

  platforms.push({ kind: 'falling', x: 54 * TILE, y: 11 * TILE, w: 72, h: 16 });
  platforms.push({ kind: 'falling', x: 59 * TILE, y: 10 * TILE, w: 72, h: 16 });
  platforms.push({ kind: 'falling', x: 64 * TILE, y: 11 * TILE, w: 72, h: 16 });

  setRow(g, 9, 72, 'B?F?B');
  enemies.push(makeEnemy(3, 'koopa_red', 75, 12));
  enemies.push(makeEnemy(4, 'vacuum', 82, 12));
  // Star Warp Pipe on reef!
  pipes.push(makePipe(84, 10, 3, false, { warpToNode: 'S-2', pipeStyle: 'star', label: '⭐ ESTRELLA' }));

  platforms.push({ kind: 'moving', x: 88 * TILE, y: 11 * TILE, w: 80, h: 16, startX: 88 * TILE, endX: 94 * TILE, startY: 11 * TILE, endY: 11 * TILE, speed: 85 });

  return finalizeLevel({
    id: '3-2', world: 3, name: 'Arrecife del Sol', theme: 'beach', music: 'beach',
    cols, grid: g, pipes, platforms, coins, enemies,
    keyItem: { x: 44 * TILE, y: 4.8 * TILE },
    lockItem: { x: 48.5 * TILE, y: 5.1 * TILE, unlocksStar: true },
    fish: [{ col: 28, row: 6 }, { col: 60, row: 7 }, { col: 78, row: 6 }],
    goalCol: 106, goalRow: 13
  });
}

// =========================================================
// WORLD 4: MONTAÑA NEVADA (SLIPPERY ICE `I`!)
// =========================================================
function buildLevel4_1() {
  const cols = 114;
  const g = createGrid(cols);
  const coins = [], pipes = [], platforms = [], enemies = [];

  fillGround(g, 0, 26, 14, 'I'); // Slippery Ice Ground!
  fillGround(g, 32, 62, 14, 'I');
  fillGround(g, 68, 92, 14, 'I');
  fillGround(g, 97, 113, 14, 'G');

  setRow(g, 10, 7, 'B?Y?F');
  // Hidden Invisible Blocks (`V`) bridge!
  setRow(g, 10, 27, 'VVVV');
  coinLine(coins, 27, 8, 4);

  enemies.push(makeEnemy(1, 'koopa_blue', 15, 13));
  enemies.push(makeEnemy(2, 'mouse', 22, 13));
  pipes.push(makePipe(18, 11, 3, true));

  platforms.push({ kind: 'moving', x: 27 * TILE, y: 12 * TILE, w: 76, h: 16, startX: 27 * TILE, endX: 30 * TILE, startY: 12 * TILE, endY: 12 * TILE, speed: 75 });

  setRow(g, 10, 38, 'III?M?III');
  enemies.push(makeEnemy(3, 'hairball', 42, 13));
  enemies.push(makeEnemy(4, 'koopa_red', 52, 13));
  g[13][58] = 'S';
  setRow(g, 6, 56, 'PPPPPP');
  coinLine(coins, 56, 4, 6);

  platforms.push({ kind: 'falling', x: 63 * TILE, y: 11 * TILE, w: 72, h: 16 });
  platforms.push({ kind: 'falling', x: 65.5 * TILE, y: 10 * TILE, w: 72, h: 16 });

  enemies.push(makeEnemy(5, 'vacuum', 74, 13));
  enemies.push(makeEnemy(6, 'koopa_yellow', 84, 13));
  pipes.push(makePipe(80, 11, 3, true));

  platforms.push({ kind: 'moving', x: 93 * TILE, y: 12 * TILE, w: 76, h: 16, startX: 93 * TILE, endX: 96 * TILE, startY: 12 * TILE, endY: 12 * TILE, speed: 80 });

  return finalizeLevel({
    id: '4-1', world: 4, name: 'Cima Helada', theme: 'snow', music: 'snow',
    cols, grid: g, pipes, platforms, coins, enemies,
    fish: [{ col: 29, row: 7 }, { col: 58, row: 4 }, { col: 81, row: 7 }],
    goalCol: 106
  });
}

function buildLevel4_2() {
  const cols = 114;
  const g = createGrid(cols);
  const coins = [], pipes = [], platforms = [], enemies = [];

  fillGround(g, 0, 20, 14, 'I');
  fillGround(g, 36, 56, 14, 'I');
  fillGround(g, 72, 92, 14, 'I');
  fillGround(g, 98, 113, 14, 'G');

  setRow(g, 10, 6, '?K?Y?');
  g[13][17] = 'S';

  platforms.push({ kind: 'falling', x: 22 * TILE, y: 11 * TILE, w: 72, h: 16 });
  setRow(g, 9, 26, 'IIII');
  platforms.push({ kind: 'falling', x: 32 * TILE, y: 11 * TILE, w: 72, h: 16 });
  coinLine(coins, 26, 7, 4);

  enemies.push(makeEnemy(1, 'koopa_red', 42, 13));
  enemies.push(makeEnemy(2, 'vacuum', 50, 13));
  g[13][40] = 'S';
  setRow(g, 6, 42, 'PPPPPPPP'); // Secret Key & Lock -> Star World S-3!

  platforms.push({ kind: 'moving', x: 58 * TILE, y: 11 * TILE, w: 80, h: 16, startX: 58 * TILE, endX: 69 * TILE, startY: 11 * TILE, endY: 9 * TILE, speed: 95 });
  coinArc(coins, 60, 7, 6, 1.5);

  enemies.push(makeEnemy(3, 'hairball', 76, 13));
  enemies.push(makeEnemy(4, 'koopa_blue', 84, 13));
  pipes.push(makePipe(80, 11, 3, true));
  platforms.push({ kind: 'moving', x: 93 * TILE, y: 12 * TILE, w: 76, h: 16, startX: 93 * TILE, endX: 97 * TILE, startY: 12 * TILE, endY: 12 * TILE, speed: 85 });

  return finalizeLevel({
    id: '4-2', world: 4, name: 'Glaciar Secreto', theme: 'snow', music: 'snow',
    cols, grid: g, pipes, platforms, coins, enemies,
    keyItem: { x: 44 * TILE, y: 4.8 * TILE },
    lockItem: { x: 48.5 * TILE, y: 5.1 * TILE, unlocksStar: true },
    fish: [{ col: 28, row: 6 }, { col: 63, row: 6 }, { col: 81, row: 7 }],
    goalCol: 106
  });
}

// =========================================================
// WORLD 5: CASTILLO DEL RASGUÑO (+ FINAL BOSS)
// =========================================================
function buildLevel5_1() {
  const cols = 116;
  const g = createGrid(cols);
  const coins = [], pipes = [], platforms = [], enemies = [];

  fillRect(g, 0, 0, 1, cols - 1, 'D');
  fillHazard(g, 0, cols - 1, 15, 'L');
  fillGround(g, 0, 18, 13);
  fillGround(g, 30, 48, 13);
  fillGround(g, 62, 78, 13);
  fillGround(g, 94, 115, 13);

  setRow(g, 9, 6, 'B?Y?M');
  enemies.push(makeEnemy(1, 'koopa_red', 13, 12));

  platforms.push({ kind: 'moving', x: 19 * TILE, y: 12 * TILE, w: 84, h: 16, startX: 19 * TILE, endX: 23 * TILE, startY: 12 * TILE, endY: 12 * TILE, speed: 80 });
  platforms.push({ kind: 'moving', x: 25 * TILE, y: 11 * TILE, w: 84, h: 16, startX: 25 * TILE, endX: 28 * TILE, startY: 11 * TILE, endY: 11 * TILE, speed: 85 });
  coinArc(coins, 20, 9, 8, 1.5);

  setRow(g, 9, 35, 'B?F?B');
  enemies.push(makeEnemy(2, 'vacuum', 36, 12));
  enemies.push(makeEnemy(3, 'hairball', 43, 12));
  pipes.push(makePipe(40, 10, 3, true));

  platforms.push({ kind: 'falling', x: 49 * TILE, y: 12 * TILE, w: 72, h: 16 });
  fillGround(g, 53, 56, 12);
  setRow(g, 8, 53, 'PPPP');
  platforms.push({ kind: 'falling', x: 58 * TILE, y: 11 * TILE, w: 72, h: 16 });

  setRow(g, 9, 66, 'B?K?B');
  enemies.push(makeEnemy(4, 'koopa_red', 70, 12));
  g[12][76] = 'S';
  setRow(g, 7, 80, 'PPPPP');
  setRow(g, 7, 87, 'PPPPP');
  platforms.push({ kind: 'moving', x: 80 * TILE, y: 12 * TILE, w: 84, h: 16, startX: 80 * TILE, endX: 91 * TILE, startY: 12 * TILE, endY: 12 * TILE, speed: 95 });
  enemies.push(makeEnemy(5, 'hairball', 99, 12));

  return finalizeLevel({
    id: '5-1', world: 5, name: 'Puente de Lava', theme: 'castle', music: 'castle',
    cols, grid: g, pipes, platforms, coins, enemies,
    fish: [{ col: 24, row: 8 }, { col: 54, row: 5 }, { col: 89, row: 4 }],
    goalCol: 108, goalRow: 13
  });
}

function buildLevel5_2() {
  const cols = 118;
  const g = createGrid(cols);
  const coins = [], pipes = [], platforms = [], enemies = [];

  fillRect(g, 0, 0, 1, cols - 1, 'D');
  fillHazard(g, 0, cols - 1, 15, 'L');
  fillGround(g, 0, 22, 13);
  fillGround(g, 28, 52, 13);
  fillGround(g, 58, 82, 13);
  fillGround(g, 90, 117, 13);

  setRow(g, 9, 7, '?M?F?Y');
  pipes.push(makePipe(14, 10, 3, true));
  enemies.push(makeEnemy(1, 'hairball', 18, 12));

  platforms.push({ kind: 'falling', x: 23 * TILE, y: 12 * TILE, w: 72, h: 16 });
  platforms.push({ kind: 'falling', x: 25.5 * TILE, y: 11 * TILE, w: 72, h: 16 });

  setRow(g, 8, 32, 'PPPPPPPPPP');
  setRow(g, 5, 35, 'B?K?B');
  coinLine(coins, 32, 6, 10);
  enemies.push(makeEnemy(2, 'vacuum', 34, 12));
  enemies.push(makeEnemy(3, 'koopa_red', 44, 12));
  g[12][30] = 'S';
  pipes.push(makePipe(48, 10, 3, true));

  platforms.push({ kind: 'moving', x: 53 * TILE, y: 11 * TILE, w: 80, h: 16, startX: 53 * TILE, endX: 56 * TILE, startY: 12 * TILE, endY: 9 * TILE, speed: 90 });

  setRow(g, 10, 62, 'BBB');
  setRow(g, 8, 67, 'BBB');
  setRow(g, 6, 72, 'B?F?B');
  enemies.push(makeEnemy(4, 'hairball', 65, 12));
  enemies.push(makeEnemy(5, 'koopa_yellow', 75, 12));
  pipes.push(makePipe(79, 9, 4, true));

  platforms.push({ kind: 'falling', x: 83 * TILE, y: 11 * TILE, w: 68, h: 16 });
  platforms.push({ kind: 'falling', x: 86 * TILE, y: 10 * TILE, w: 68, h: 16 });
  enemies.push(makeEnemy(6, 'vacuum', 96, 12));

  return finalizeLevel({
    id: '5-2', world: 5, name: 'Galería de los Gatos', theme: 'castle', music: 'castle',
    cols, grid: g, pipes, platforms, coins, enemies,
    fish: [{ col: 37, row: 3 }, { col: 74, row: 4 }, { col: 86, row: 7 }],
    goalCol: 110, goalRow: 13
  });
}

function buildLevel5_3_Boss() {
  const cols = 82;
  const g = createGrid(cols);
  const coins = [], pipes = [], platforms = [], enemies = [];

  fillRect(g, 0, 0, 1, cols - 1, 'D');
  fillHazard(g, 0, 48, 15, 'L');
  fillGround(g, 0, 18, 13);
  setRow(g, 9, 6, 'M?F?K?Y');
  coinLine(coins, 6, 7, 7);
  enemies.push(makeEnemy(1, 'koopa_red', 14, 12));

  platforms.push({ kind: 'moving', x: 19 * TILE, y: 12 * TILE, w: 80, h: 16, startX: 19 * TILE, endX: 24 * TILE, startY: 12 * TILE, endY: 11 * TILE, speed: 85 });
  fillGround(g, 26, 36, 13);
  enemies.push(makeEnemy(2, 'hairball', 31, 12));
  platforms.push({ kind: 'falling', x: 38 * TILE, y: 12 * TILE, w: 72, h: 16 });
  platforms.push({ kind: 'falling', x: 42 * TILE, y: 11 * TILE, w: 72, h: 16 });

  fillGround(g, 48, 81, 13);
  fillRect(g, 2, 80, 13, 81, 'D');
  setRow(g, 9, 53, 'PPPP');
  setRow(g, 9, 71, 'PPPP');
  setRow(g, 6, 61, 'PP?M?PP');
  g[12][50] = 'S';
  g[12][78] = 'S';

  return finalizeLevel({
    id: '5-3', world: 5, name: 'Trono Mega Aspiradora', theme: 'castle', music: 'castle',
    cols, grid: g, pipes, platforms, coins, enemies,
    fish: [{ col: 22, row: 8 }, { col: 41, row: 7 }, { col: 64, row: 3 }],
    isBossLevel: true,
    bossConfig: {
      name: 'Mega Aspiradora Robot',
      arenaLeft: 49 * TILE,
      arenaRight: 79 * TILE,
      triggerX: 48 * TILE,
      x: 70 * TILE,
      y: 13 * TILE - 84,
      w: 94,
      h: 84,
      hp: 3,
      maxHp: 3
    }
  });
}

// =========================================================
// ⭐ SECRET STAR WORLD (Special Colored Yoshis + Warp to World 5!)
// =========================================================
function buildStarLevel(id, name, yoshiTile, warpToNode = null) {
  const cols = 104;
  const g = createGrid(cols);
  const coins = [], pipes = [], platforms = [], enemies = [], berries = [];

  fillGround(g, 0, 18, 14);
  fillGround(g, 38, 54, 14);
  fillGround(g, 76, 103, 14);

  // Special Colored Yoshi Egg right at start! (R=Red, E=Blue, Z=Yellow)
  setRow(g, 10, 6, `?${yoshiTile}?K?`);
  berries.push({ key: `bs_${id}_1`, x: 13 * TILE, y: 13 * TILE }, { key: `bs_${id}_2`, x: 46 * TILE, y: 13 * TILE });
  enemies.push(makeEnemy(1, 'koopa_red', 14, 13));

  setRow(g, 11, 20, 'PPPPP');
  coinLine(coins, 20, 9, 5);
  platforms.push({ kind: 'moving', x: 27 * TILE, y: 10 * TILE, w: 80, h: 16, startX: 27 * TILE, endX: 35 * TILE, startY: 10 * TILE, endY: 8 * TILE, speed: 95 });
  coinArc(coins, 28, 6.5, 6, 1.5);

  enemies.push(makeEnemy(2, 'koopa_blue', 42, 13));
  enemies.push(makeEnemy(3, 'koopa_yellow', 49, 13));
  g[13][52] = 'S';
  setRow(g, 7, 45, 'PP?F?PP');

  platforms.push({ kind: 'falling', x: 56 * TILE, y: 10 * TILE, w: 72, h: 16 });
  platforms.push({ kind: 'falling', x: 61 * TILE, y: 9 * TILE, w: 72, h: 16 });
  setRow(g, 8, 66, 'PPPPP');
  platforms.push({ kind: 'falling', x: 72 * TILE, y: 10 * TILE, w: 72, h: 16 });

  enemies.push(makeEnemy(4, 'vacuum', 80, 13));
  enemies.push(makeEnemy(5, 'koopa_red', 86, 13));

  if (warpToNode) {
    pipes.push(makePipe(89, 11, 3, false, { warpToNode, pipeStyle: 'star', label: '⭐ ATAJO M5' }));
  }

  return finalizeLevel({
    id, world: 6, name, theme: 'star', music: 'star',
    cols, grid: g, pipes, platforms, coins, enemies, berries,
    fish: [{ col: 22, row: 7 }, { col: 47, row: 4 }, { col: 68, row: 5 }],
    goalCol: 96
  });
}

const LEVEL_BUILDERS = {
  '1-1': buildLevel1_1,
  '1-2': buildLevel1_2,
  '1-3': buildLevel1_3,
  '2-1': buildLevel2_1,
  '2-2': buildLevel2_2,
  '2-3': buildLevel2_3,
  '3-1': buildLevel3_1,
  '3-2': buildLevel3_2,
  '4-1': buildLevel4_1,
  '4-2': buildLevel4_2,
  '5-1': buildLevel5_1,
  '5-2': buildLevel5_2,
  '5-3': buildLevel5_3_Boss,
  'S-1': () => buildStarLevel('S-1', 'Estrella Roja (Yoshi Rojo)', 'R'),
  'S-2': () => buildStarLevel('S-2', 'Estrella Azul (Yoshi Azul)', 'E'),
  'S-3': () => buildStarLevel('S-3', 'Estrella Dorada (Atajo M5)', 'Z', '5-1')
};

export function createLevel(levelId) {
  const builder = LEVEL_BUILDERS[levelId] || buildLevel1_1;
  return builder();
}

export function getWorldForLevel(levelId) {
  const node = NODE_BY_ID[levelId];
  return WORLDS.find((w) => w.id === (node ? node.world : 1)) || WORLDS[0];
}
