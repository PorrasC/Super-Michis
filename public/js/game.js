// Super Michis v2.0 — 60fps 16-Bit SMW Platformer Engine
// Includes: Yoshi (Eggs, Tongue, Fire/Wing/Shockwave Powers, Fleeing, 1-Revive-Per-Level),
// Interactive Bonus & Warp Pipes, Invisible Blocks, Slippery Ice, Secret Key+Lock Exits & Co-op!

import { TILE, ROWS, createLevel } from './levels.js';

const GRAVITY = 1580;
const MAX_FALL = 740;
const GLIDE_MAX_FALL = 150;
const WALK_ACCEL = 1450;
const RUN_ACCEL = 2050;
const WALK_MAX = 235;
const RUN_MAX = 335;
const GROUND_FRICTION = 1850;
const ICE_FRICTION = 310;
const AIR_FRICTION = 420;
const JUMP_VEL = -595;
const SPRING_VEL = -820;

export class PlatformerGame {
  constructor(sprites, audio) {
    this.sprites = sprites;
    this.audio = audio;

    this.level = null;
    this.time = 0;
    this.cameraX = 0;
    this.cameraY = 0;
    this.inBonusRoom = false;
    this.bonusCamBounds = null;

    this.localPlayer = null;
    this.remotePlayers = new Map();
    this.isMultiplayer = false;
    this.isHost = true;

    this.yoshi = null; // Active Yoshi companion for local player
    this.pipeTransition = null; // { phase, timer, pipe, startY }

    this.powerups = [];
    this.fireballs = [];
    this.bossProjectiles = [];
    this.particles = [];
    this.popups = [];
    this.blockBumps = new Map();
    this.boss = null;
    this.bossStarted = false;

    this.levelCoins = 0;
    this.levelScore = 0;
    this.levelFishCollected = new Set();
    this.finished = false;
    this.finishTimer = 0;
    this.secretExitTriggered = false;
    this.secretUnlocksStar = false;
    this.paused = false;

    this.syncAccum = 0;
    this.enemySyncAccum = 0;

    this.onEmitState = null;
    this.onEmitEnemies = null;
    this.onEmitEvent = null;
    this.onLevelComplete = null;
    this.onWarpToNode = null;
    this.onGameOver = null;
    this.onHudUpdate = null;
  }

  startLevel(levelId, playerConfig, opts = {}) {
    this.level = createLevel(levelId);
    this.time = 0;
    this.cameraX = 0;
    this.cameraY = 0;
    this.inBonusRoom = false;
    this.bonusCamBounds = null;
    this.finished = false;
    this.finishTimer = 0;
    this.secretExitTriggered = false;
    this.secretUnlocksStar = false;
    this.paused = false;

    this.isMultiplayer = !!opts.isMultiplayer;
    this.isHost = opts.isHost !== undefined ? opts.isHost : true;

    this.yoshi = null;
    this.pipeTransition = null;
    this.powerups = [];
    this.fireballs = [];
    this.bossProjectiles = [];
    this.particles = [];
    this.popups = [];
    this.blockBumps.clear();
    this.remotePlayers.clear();

    this.levelCoins = 0;
    this.levelScore = 0;
    this.levelFishCollected = new Set();

    this.level.platforms.forEach((p, idx) => {
      p.id = idx;
      p.origX = p.x;
      p.origY = p.y;
      p.vx = 0;
      p.vy = 0;
      p.phase = 0;
      p.shaking = false;
      p.shakeTimer = 0;
      p.falling = false;
      p.respawnTimer = 0;
    });

    const slotOffset = (playerConfig.slot || 0) * 34;
    this.localPlayer = {
      id: playerConfig.id || 'local',
      name: playerConfig.name || (playerConfig.cat === 'luna' ? 'Luna' : 'Salem'),
      cat: playerConfig.cat || 'salem',
      customAvatar: playerConfig.customAvatar || null,
      colorIdx: playerConfig.colorIdx ?? 0,
      slot: playerConfig.slot || 0,
      x: this.level.spawn.x + slotOffset,
      y: this.level.spawn.y,
      w: 28,
      h: 36,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      onIce: false,
      coyote: 0,
      jumpBuffer: 0,
      anim: 'idle',
      powerup: playerConfig.powerup || 'small',
      invuln: 1.0,
      fireCooldown: 0,
      inBubble: false,
      dead: false,
      hasKey: false,
      ridingYoshi: false,
      yoshiVisual: null,
      dismountCooldown: 0,
      wingJumps: 0,
      lives: playerConfig.lives ?? 5,
      coins: playerConfig.coins ?? 0,
      score: playerConfig.score ?? 0,
      showTag: this.isMultiplayer || playerConfig.cat === 'custom'
    };

    if (opts.roomPlayers) {
      opts.roomPlayers.forEach((rp) => {
        if (rp.id === this.localPlayer.id) return;
        if (rp.customAvatar) this.sprites.registerCustomFace(rp.customAvatar);
        this.remotePlayers.set(rp.id, {
          id: rp.id,
          name: rp.name,
          cat: rp.cat,
          customAvatar: rp.customAvatar || null,
          colorIdx: rp.colorIdx,
          x: this.level.spawn.x + (rp.slot || 1) * 34,
          y: this.level.spawn.y,
          targetX: this.level.spawn.x + (rp.slot || 1) * 34,
          targetY: this.level.spawn.y,
          w: 28,
          h: 36,
          vx: 0,
          vy: 0,
          facing: 1,
          onGround: true,
          anim: 'idle',
          powerup: 'small',
          invuln: 0,
          inBubble: false,
          dead: false,
          ridingYoshi: false,
          lives: rp.lives ?? 5,
          showTag: true
        });
      });
    }

    if (opts.levelState) this._applyInitialLevelState(opts.levelState);

    this.bossStarted = false;
    if (this.level.isBossLevel && this.level.bossConfig) {
      const bc = this.level.bossConfig;
      this.boss = {
        ...bc,
        vx: -115,
        vy: 0,
        facing: -1,
        alive: true,
        hurtTimer: 0,
        state: 'patrol',
        stateTimer: 2.5,
        shootCooldown: 2.0
      };
    } else {
      this.boss = null;
    }

    this.audio.playMusic(this.level.music);
    this._emitHud();
  }

  _applyInitialLevelState(ls) {
    if (!this.level || !ls) return;
    const coinSet = new Set(ls.collectedCoins || []);
    this.level.coins = this.level.coins.filter((c) => !coinSet.has(c.key));
    const fishSet = new Set(ls.collectedFish || []);
    this.level.fish.forEach((f) => {
      if (fishSet.has(f.key)) {
        f.collected = true;
        this.levelFishCollected.add(f.idx);
      }
    });
    (ls.hitBlocks || []).forEach((k) => {
      const [r, c] = k.split(',').map(Number);
      if (this.level.grid[r] && this.level.grid[r][c]) this.level.grid[r][c] = 'U';
    });
    (ls.brokenBricks || []).forEach((k) => {
      const [r, c] = k.split(',').map(Number);
      if (this.level.grid[r] && this.level.grid[r][c]) this.level.grid[r][c] = '.';
    });
    const deadSet = new Set(ls.defeatedEnemies || []);
    this.level.enemies.forEach((e) => {
      if (deadSet.has(e.id)) e.alive = false;
    });
  }

  // --- Network Incoming Updates ---
  onRemotePlayerState(data) {
    if (!this.level || !data || data.id === this.localPlayer?.id) return;
    let rp = this.remotePlayers.get(data.id);
    if (!rp) {
      if (data.customAvatar) this.sprites.registerCustomFace(data.customAvatar);
      rp = {
        id: data.id,
        name: data.name || 'Amigo',
        cat: data.cat || 'luna',
        customAvatar: data.customAvatar || null,
        colorIdx: data.colorIdx ?? 1,
        x: data.x,
        y: data.y,
        targetX: data.x,
        targetY: data.y,
        w: 28,
        h: 36,
        vx: 0,
        vy: 0,
        facing: 1,
        onGround: true,
        anim: 'idle',
        powerup: 'small',
        invuln: 0,
        inBubble: false,
        dead: false,
        ridingYoshi: false,
        lives: 5,
        showTag: true
      };
      this.remotePlayers.set(data.id, rp);
    }
    rp.targetX = data.x;
    rp.targetY = data.y;
    rp.vx = data.vx || 0;
    rp.vy = data.vy || 0;
    rp.facing = data.facing || 1;
    rp.anim = data.anim || 'idle';
    rp.powerup = data.powerup || 'small';
    rp.inBubble = !!data.inBubble;
    rp.dead = !!data.dead;
    rp.invuln = data.invuln || 0;
    rp.onGround = !!data.onGround;
    rp.ridingYoshi = !!data.ridingYoshi;
    if (rp.ridingYoshi) {
      rp.yoshiVisual = {
        active: true,
        mounted: true,
        color: data.yoshiColor || 'green',
        x: rp.x - 4,
        y: rp.y + 2,
        w: 36,
        h: 34,
        vx: rp.vx,
        facing: rp.facing,
        tongueLen: 0,
        revivesLeft: 1,
        mouthPower: null
      };
    } else {
      rp.yoshiVisual = null;
    }
    if (data.name) rp.name = data.name;
    if (data.cat) rp.cat = data.cat;
    if (data.colorIdx !== undefined) rp.colorIdx = data.colorIdx;
    if (data.lives !== undefined) rp.lives = data.lives;
  }

  removeRemotePlayer(id) {
    this.remotePlayers.delete(id);
  }

  onRemoteEnemiesSync(payload) {
    if (this.isHost || !this.level || !payload) return;
    if (Array.isArray(payload.enemies)) {
      payload.enemies.forEach((se) => {
        const e = this.level.enemies.find((en) => en.id === se.id);
        if (e) {
          e.x = se.x;
          e.y = se.y;
          e.vx = se.vx;
          e.alive = se.alive;
        }
      });
    }
    if (payload.boss && this.boss) {
      Object.assign(this.boss, payload.boss);
    }
  }

  onRemoteEvent(evt) {
    if (!this.level || !evt) return;
    switch (evt.type) {
      case 'coin':
        this.level.coins = this.level.coins.filter((c) => c.key !== evt.key);
        this._spawnParticles(evt.x, evt.y, '#facc15', 5);
        break;
      case 'fish': {
        const f = this.level.fish.find((item) => item.key === evt.key);
        if (f && !f.collected) {
          f.collected = true;
          this.levelFishCollected.add(f.idx);
          this.audio.playSfx('fish');
          this._spawnParticles(f.x, f.y, '#fef08a', 14);
          this._emitHud();
        }
        break;
      }
      case 'block-hit': {
        const [r, c] = evt.key.split(',').map(Number);
        if (this.level.grid[r] && this.level.grid[r][c]) {
          this.level.grid[r][c] = 'U';
          this.blockBumps.set(evt.key, { timer: 0.16 });
        }
        if (evt.spawnKind) this._spawnPowerup(c * TILE + 4, (r - 1) * TILE, evt.spawnKind);
        break;
      }
      case 'brick-break': {
        const [r, c] = evt.key.split(',').map(Number);
        if (this.level.grid[r]) this.level.grid[r][c] = '.';
        this._spawnParticles(c * TILE + TILE / 2, r * TILE + TILE / 2, '#d97706', 8);
        break;
      }
      case 'enemy-kill': {
        const e = this.level.enemies.find((en) => en.id === evt.enemyId);
        if (e && e.alive) {
          e.alive = false;
          this._spawnParticles(e.x + e.w / 2, e.y + e.h / 2, '#ffffff', 8);
        }
        break;
      }
      case 'fireball':
        this.fireballs.push({ x: evt.x, y: evt.y, vx: evt.vx, vy: -120, r: 7, life: 2.2, remote: true });
        break;
      case 'boss-hit':
        if (this.boss) {
          this.boss.hp = evt.hp;
          this.boss.hurtTimer = 1.0;
          this.audio.playSfx('bossHit');
        }
        break;
      case 'boss-defeat':
        if (this.boss && this.boss.alive) this._finishBossDefeat(false);
        break;
      case 'bubble-rescue':
        if (evt.targetId === this.localPlayer.id && this.localPlayer.inBubble) {
          this.localPlayer.inBubble = false;
          this.localPlayer.invuln = 2.0;
          this.localPlayer.vy = -260;
          this.audio.playSfx('rescue');
        }
        break;
      case 'goal-reach':
        if (!this.finished) this._triggerLevelVictory(evt.bonus || 1000, false, evt.secretExit, evt.unlocksStar);
        break;
    }
  }

  // --- Main Frame Update ---
  update(dt, input, viewW, viewH) {
    if (!this.level || this.paused) return;
    const stepDt = Math.min(dt, 0.033);
    this.time += stepDt;

    for (const [k, b] of this.blockBumps.entries()) {
      b.timer -= stepDt;
      if (b.timer <= 0) this.blockBumps.delete(k);
    }

    this._updatePlatforms(stepDt);

    for (const rp of this.remotePlayers.values()) {
      rp.x += (rp.targetX - rp.x) * Math.min(1, stepDt * 14);
      rp.y += (rp.targetY - rp.y) * Math.min(1, stepDt * 14);
      if (rp.yoshiVisual) {
        rp.yoshiVisual.x = rp.x - 4;
        rp.yoshiVisual.y = rp.y + 2;
      }
    }

    // Pipe travel animation (entering Bonus Room, exiting Bonus Room, or World Warp!)
    if (this.pipeTransition) {
      this._updatePipeTransition(stepDt);
      this._updateParticles(stepDt);
      this._updatePopups(stepDt);
      return;
    }

    if (this.finished) {
      this.finishTimer += stepDt;
      this.localPlayer.anim = 'victory';
      this._updateParticles(stepDt);
      this._updatePopups(stepDt);
      if (this.finishTimer >= 2.5 && !this._victoryNotified) {
        this._victoryNotified = true;
        if (this.onLevelComplete) {
          this.onLevelComplete({
            levelId: this.level.id,
            score: this.levelScore,
            coins: this.levelCoins,
            fishIndices: Array.from(this.levelFishCollected),
            lives: this.localPlayer.lives,
            totalCoins: this.localPlayer.coins,
            totalScore: this.localPlayer.score,
            powerup: this.localPlayer.powerup,
            bossDefeated: this.level.isBossLevel,
            secretExit: this.secretExitTriggered,
            unlocksStar: this.secretUnlocksStar
          });
        }
      }
      return;
    }

    this._updateLocalPlayer(stepDt, input);
    this._updateYoshi(stepDt, input);
    this._updateCollectibles();
    this._updatePowerups(stepDt);
    this._updateFireballs(stepDt);
    this._updateEnemies(stepDt);
    this._updateBoss(stepDt);
    this._updateGoal(stepDt);
    this._updateParticles(stepDt);
    this._updatePopups(stepDt);
    this._updateCamera(stepDt, viewW, viewH);

    if (this.isMultiplayer) {
      this.syncAccum += stepDt;
      if (this.syncAccum >= 0.033) {
        this.syncAccum = 0;
        if (this.onEmitState) {
          const p = this.localPlayer;
          this.onEmitState({
            x: Math.round(p.x * 10) / 10,
            y: Math.round(p.y * 10) / 10,
            vx: Math.round(p.vx),
            vy: Math.round(p.vy),
            facing: p.facing,
            anim: p.anim,
            powerup: p.powerup,
            inBubble: p.inBubble,
            dead: p.dead,
            invuln: p.invuln > 0 ? 1 : 0,
            onGround: p.onGround,
            ridingYoshi: p.ridingYoshi,
            yoshiColor: this.yoshi?.color || 'green',
            lives: p.lives,
            name: p.name,
            cat: p.cat,
            colorIdx: p.colorIdx
          });
        }
      }

      if (this.isHost) {
        this.enemySyncAccum += stepDt;
        if (this.enemySyncAccum >= 0.08 && this.onEmitEnemies) {
          this.enemySyncAccum = 0;
          this.onEmitEnemies({
            enemies: this.level.enemies.map((e) => ({
              id: e.id, x: Math.round(e.x), y: Math.round(e.y), vx: Math.round(e.vx), alive: e.alive
            })),
            boss: this.boss ? {
              x: Math.round(this.boss.x), y: Math.round(this.boss.y), vx: Math.round(this.boss.vx),
              facing: this.boss.facing, hp: this.boss.hp, alive: this.boss.alive,
              state: this.boss.state, hurtTimer: this.boss.hurtTimer
            } : null
          });
        }
      }
    }
  }

  // --- Pipe Travel Animation ---
  _startPipeEntry(pipe) {
    this.audio.playSfx('pipe');
    this.pipeTransition = {
      timer: 0,
      duration: 0.55,
      pipe,
      startX: this.localPlayer.x,
      startY: this.localPlayer.y
    };
    this.localPlayer.vx = 0;
    this.localPlayer.vy = 0;
  }

  _updatePipeTransition(dt) {
    const tr = this.pipeTransition;
    tr.timer += dt;
    const p = this.localPlayer;
    p.y = tr.startY + (tr.timer / tr.duration) * 38;
    if (this.yoshi && this.yoshi.mounted) {
      this.yoshi.x = p.x - 4;
      this.yoshi.y = p.y + 2;
    }

    if (tr.timer >= tr.duration) {
      const pipe = tr.pipe;
      this.pipeTransition = null;

      if (pipe.warpToNode) {
        // Inter-world Warp Pipe!
        this.audio.playSfx('unlock');
        if (this.onWarpToNode) {
          this.onWarpToNode(pipe.warpToNode, pipe.pipeStyle === 'star');
        }
        return;
      }

      if (pipe.bonusTarget) {
        this.inBonusRoom = true;
        this.bonusCamBounds = { minX: pipe.bonusTarget.minCamX, maxX: pipe.bonusTarget.maxCamX };
        p.x = pipe.bonusTarget.x;
        p.y = pipe.bonusTarget.y;
        this.cameraX = pipe.bonusTarget.minCamX;
        this._addPopup(p.x + 14, p.y - 20, '¡CUARTO SECRETO!', '#fef08a');
      } else if (pipe.exitToMain) {
        this.inBonusRoom = false;
        this.bonusCamBounds = null;
        p.x = pipe.exitToMain.x;
        p.y = pipe.exitToMain.y;
        p.vy = -260;
      }

      if (this.yoshi && this.yoshi.mounted) {
        this.yoshi.x = p.x - 4;
        this.yoshi.y = p.y + 2;
      }
    }
  }

  // --- Spawn Yoshi from Egg Block ---
  _spawnYoshiEgg(x, y, color = 'green') {
    this.audio.playSfx('yoshiHatch');
    this.yoshi = {
      active: true,
      color,
      x,
      y,
      w: 36,
      h: 34,
      vx: 0,
      vy: -160,
      facing: 1,
      hatching: 0.72,
      mounted: false,
      fleeing: false,
      inReviveBubble: false,
      revivesLeft: 1, // 1 full revive per level!
      tongueLen: 0,
      tongueState: 'idle', // 'idle' | 'out' | 'in'
      tongueCooldown: 0,
      mouthPower: null // null | 'fire' | 'wings' | 'shock'
    };
    this._spawnParticles(x + 18, y + 16, '#86efac', 14);
    this._addPopup(x + 18, y - 16, '¡HUEVO DE YOSHI!', '#86efac');
    this._emitHud();
  }

  _updateYoshi(dt, input) {
    const y = this.yoshi;
    const p = this.localPlayer;
    if (!y || !y.active) {
      p.ridingYoshi = false;
      p.yoshiVisual = null;
      return;
    }

    // 1. Egg Hatching
    if (y.hatching > 0) {
      y.hatching -= dt;
      y.vy = Math.min(y.vy + GRAVITY * 0.6 * dt, 400);
      y.y += y.vy * dt;
      const rFoot = Math.floor((y.y + y.h) / TILE);
      const cMid = Math.floor((y.x + y.w / 2) / TILE);
      if (this.level.grid[rFoot] && (this._isSolidTile(this.level.grid[rFoot][cMid]) || this.level.grid[rFoot][cMid] === 'P')) {
        y.y = rFoot * TILE - y.h;
        y.vy = 0;
      }
      if (y.hatching <= 0) {
        this._spawnParticles(y.x + 18, y.y + 18, '#ffffff', 12);
        this._addPopup(y.x + 18, y.y - 14, '¡YOSHI LISTO! (🥚1 REVIVIR)', '#4ade80');
      }
      return;
    }

    // 2. Revive Bubble floating back to player!
    if (y.inReviveBubble) {
      const tx = p.x + (p.facing > 0 ? 44 : -44);
      const ty = p.y - 16;
      y.x += (tx - y.x) * Math.min(1, dt * 3.0);
      y.y += (ty - y.y) * Math.min(1, dt * 3.0);
      if (!p.inBubble && Math.hypot(p.x - y.x, p.y - y.y) < 42) {
        y.inReviveBubble = false;
        y.fleeing = false;
        y.mounted = true;
        p.ridingYoshi = true;
        this.audio.playSfx('yoshiMount');
        this._spawnParticles(y.x + 18, y.y + 18, '#fef08a', 14);
        this._addPopup(p.x + 14, p.y - 24, '¡YOSHI RESCATADO! (0 REVIVIR)', '#fef08a');
        this._emitHud();
      }
      return;
    }

    // 3. Riding Yoshi
    if (y.mounted) {
      p.ridingYoshi = true;
      p.yoshiVisual = y;
      y.x = p.x - 4;
      y.y = p.y + 2;
      y.vx = p.vx;
      y.facing = p.facing;

      if (y.tongueCooldown > 0) y.tongueCooldown -= dt;

      // Dismount Yoshi (press E/C OR Up + Jump in mid-air for classic SMW high boost!)
      const midAirDismount = !p.onGround && input.isDown('up') && input.justPressed('jump');
      if (input.justPressed('dismount') || midAirDismount) {
        y.mounted = false;
        p.ridingYoshi = false;
        p.yoshiVisual = null;
        p.dismountCooldown = 0.45;
        p.vy = -610; // Classic Mario World dismount boost!
        y.vx = p.vx * 0.4;
        y.vy = 0;
        this.audio.playSfx('bigJump');
        this._spawnParticles(p.x + p.w / 2, p.y + p.h, '#86efac', 8);
        this._emitHud();
        return;
      }

      // Yoshi Tongue / Spit Fire action (`Shift` / `X`)
      if (input.justPressed('run') && y.tongueState === 'idle' && y.tongueCooldown <= 0) {
        if (y.mouthPower === 'fire') {
          // Spit triple spread of Mario World fireballs!
          y.mouthPower = null;
          y.tongueCooldown = 0.35;
          this.audio.playSfx('fireball');
          [-75, 0, 75].forEach((vyOff) => {
            this.fireballs.push({
              x: p.x + (p.facing > 0 ? p.w + 16 : -16),
              y: p.y + 12,
              vx: p.facing * 430,
              vy: vyOff - 30,
              r: 8,
              life: 1.8,
              remote: false
            });
          });
          this._addPopup(p.x + 14, p.y - 24, '¡FUEGO YOSHI!', '#f97316');
          this._emitHud();
        } else {
          // Shoot out stretchy red tongue!
          y.tongueState = 'out';
          y.tongueLen = 4;
          y.tongueCooldown = 0.28;
          this.audio.playSfx('yoshiTongue');
        }
      }

      // Animate tongue & check what it catches!
      if (y.tongueState === 'out') {
        y.tongueLen += 520 * dt;
        const tipX = (y.x + y.w / 2) + y.facing * (20 + y.tongueLen);
        const tipY = y.y + y.h - 28;

        // Eat enemies with Yoshi's tongue!
        for (const e of this.level.enemies) {
          if (!e.alive || e.kind === 'piranha') continue;
          if (Math.hypot(tipX - (e.x + e.w / 2), tipY - (e.y + e.h / 2)) < 26) {
            e.alive = false;
            y.tongueState = 'in';
            this.audio.playSfx('yoshiEat');
            this._addScore(300);
            this._spawnParticles(e.x + e.w / 2, e.y + e.h / 2, '#86efac', 8);

            if (e.kind === 'koopa_red' || y.color === 'red') {
              y.mouthPower = 'fire';
              this._addPopup(p.x + 14, p.y - 26, '🔥 ¡FUEGO LISTO!', '#f97316');
            } else if (e.kind === 'koopa_blue' || y.color === 'blue') {
              y.mouthPower = 'wings';
              p.wingJumps = 4;
              this._addPopup(p.x + 14, p.y - 26, '🪽 ¡ALAS YOSHI!', '#38bdf8');
            } else if (e.kind === 'koopa_yellow' || y.color === 'yellow') {
              y.mouthPower = 'shock';
              this._addPopup(p.x + 14, p.y - 26, '⚡ ¡GOLPE SÍSMICO!', '#facc15');
            } else {
              this._addPopup(e.x + 16, e.y - 12, '¡ÑAM +300!', '#86efac');
            }
            if (this.isMultiplayer && this.onEmitEvent) {
              this.onEmitEvent({ type: 'enemy-kill', enemyId: e.id });
            }
            this._emitHud();
            break;
          }
        }

        // Eat berries!
        for (let i = (this.level.berries || []).length - 1; i >= 0; i--) {
          const b = this.level.berries[i];
          if (Math.hypot(tipX - b.x, tipY - b.y) < 26) {
            this.level.berries.splice(i, 1);
            y.tongueState = 'in';
            this.audio.playSfx('yoshiEat');
            this._collectCoin(b.x, b.y);
            this._addPopup(b.x, b.y - 18, '🍓 ¡FRUTA +150!', '#fb7185');
            break;
          }
        }

        if (y.tongueLen >= 74) y.tongueState = 'in';
      } else if (y.tongueState === 'in') {
        y.tongueLen -= 560 * dt;
        if (y.tongueLen <= 0) {
          y.tongueLen = 0;
          y.tongueState = 'idle';
        }
      }
      return;
    }

    // 4. Unmounted / Fleeing Yoshi physics
    p.ridingYoshi = false;
    p.yoshiVisual = null;
    y.tongueLen = 0;
    y.tongueState = 'idle';

    if (y.fleeing) {
      if (Math.abs(y.vx) < 120) y.vx = (y.facing || 1) * 195;
      y.facing = y.vx >= 0 ? 1 : -1;
    } else {
      y.vx *= Math.max(0, 1 - dt * 8);
    }

    y.vy = Math.min(y.vy + GRAVITY * 0.85 * dt, MAX_FALL);
    y.x += y.vx * dt;

    // Reverse fleeing Yoshi at walls/pipes
    const colA = Math.floor((y.vx > 0 ? y.x + y.w : y.x) / TILE);
    const rowM = Math.floor((y.y + y.h * 0.5) / TILE);
    if (colA <= 0 || colA >= this.level.cols - 1 || (this.level.grid[rowM] && this._isSolidTile(this.level.grid[rowM][colA]))) {
      y.vx = -y.vx;
      y.facing = y.vx >= 0 ? 1 : -1;
    }

    y.y += y.vy * dt;
    const rFoot = Math.floor((y.y + y.h) / TILE);
    const cMid = Math.floor((y.x + y.w / 2) / TILE);
    const footTile = this.level.grid[rFoot]?.[cMid];
    if (footTile === 'L' || footTile === 'W' || y.y > this.level.height + 40) {
      this._handleYoshiLost();
      return;
    }
    if (footTile && (this._isSolidTile(footTile) || footTile === 'P')) {
      if (y.vy > 0) {
        y.y = rFoot * TILE - y.h;
        y.vy = y.fleeing ? -180 : 0; // Little panicking hops while fleeing!
      }
    }

    // Re-mount Yoshi when player touches or lands on Yoshi!
    if (!p.inBubble && p.dismountCooldown <= 0 && this._aabb(p.x, p.y, p.w, p.h, y.x, y.y, y.w, y.h)) {
      y.mounted = true;
      y.fleeing = false;
      p.ridingYoshi = true;
      p.yoshiVisual = y;
      this.audio.playSfx('yoshiMount');
      this._spawnParticles(y.x + 18, y.y + 18, '#86efac', 8);
      this._emitHud();
    }
  }

  _handleYoshiLost() {
    const y = this.yoshi;
    if (!y) return;
    if (y.revivesLeft > 0) {
      // Yoshi revives 1 time per level in a glowing revive bubble!
      y.revivesLeft--;
      y.inReviveBubble = true;
      y.fleeing = false;
      y.mounted = false;
      y.x = this.localPlayer.x;
      y.y = Math.max(40, this.localPlayer.y - 70);
      y.vx = 0;
      y.vy = 0;
      this.audio.playSfx('yoshiRevive');
      this._addPopup(this.localPlayer.x + 14, this.localPlayer.y - 34, '🥚 ¡YOSHI REVIVE! (0 REST.)', '#fef08a');
    } else {
      y.active = false;
      this.yoshi = null;
      this.audio.playSfx('hurt');
      this._addPopup(this.localPlayer.x + 14, this.localPlayer.y - 24, 'YOSHI SE FUE...', '#fca5a5');
    }
    this._emitHud();
  }

  _updateLocalPlayer(dt, input) {
    const p = this.localPlayer;
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    if (p.fireCooldown > 0) p.fireCooldown = Math.max(0, p.fireCooldown - dt);
    if (p.dismountCooldown > 0) p.dismountCooldown = Math.max(0, p.dismountCooldown - dt);

    if (p.inBubble) {
      const target = this._findAliveTeammate();
      if (target) {
        p.x += (target.x - p.x) * Math.min(1, dt * 2.2);
        p.y += ((target.y - 26) - p.y) * Math.min(1, dt * 2.2);
        if (Math.hypot(target.x - p.x, target.y - p.y) < 38) {
          p.inBubble = false;
          p.invuln = 2.0;
          p.vy = -260;
          this.audio.playSfx('rescue');
          this._spawnParticles(p.x + p.w / 2, p.y + p.h / 2, '#7dd3fc', 16);
        }
      } else {
        this._handleAllDeadOrRespawn();
      }
      return;
    }

    if (this.isMultiplayer) {
      for (const rp of this.remotePlayers.values()) {
        if (rp.inBubble && Math.hypot((rp.x + 14) - (p.x + 14), (rp.y + 18) - (p.y + 18)) < 42) {
          rp.inBubble = false;
          this.audio.playSfx('rescue');
          this._addScore(500);
          if (this.onEmitEvent) this.onEmitEvent({ type: 'bubble-rescue', targetId: rp.id });
        }
      }
    }

    // Check entering interactive pipe by pressing DOWN while standing on top of pipe!
    if (p.onGround && input.isDown('down')) {
      for (const pipe of this.level.pipes) {
        if (!pipe.bonusTarget && !pipe.exitToMain && !pipe.warpToNode) continue;
        const onPipeTop = Math.abs((p.y + p.h) - pipe.y) <= 6 && p.x + p.w > pipe.x + 6 && p.x < pipe.x + pipe.w - 6;
        if (onPipeTop) {
          this._startPipeEntry(pipe);
          return;
        }
      }
    }

    const movingLeft = input.isDown('left');
    const movingRight = input.isDown('right');
    const sprinting = input.isDown('run');
    const crouching = input.isDown('down') && p.onGround && !movingLeft && !movingRight;

    // Fireball shooting (when not riding Yoshi, since Shift/X is Yoshi tongue when riding)
    if (!p.ridingYoshi && p.powerup === 'fire' && input.justPressed('run') && p.fireCooldown <= 0) {
      p.fireCooldown = 0.28;
      const fb = {
        x: p.x + (p.facing > 0 ? p.w + 4 : -4),
        y: p.y + p.h * 0.45,
        vx: p.facing * 440,
        vy: -110,
        r: 7,
        life: 2.2,
        remote: false
      };
      this.fireballs.push(fb);
      this.audio.playSfx('fireball');
      if (this.isMultiplayer && this.onEmitEvent) {
        this.onEmitEvent({ type: 'fireball', x: fb.x, y: fb.y, vx: fb.vx });
      }
    }

    const maxSpeed = (sprinting ? RUN_MAX : WALK_MAX) * (p.ridingYoshi ? 1.08 : 1);
    const accel = (sprinting ? RUN_ACCEL : WALK_ACCEL) * (p.onIce ? 0.48 : 1);
    const groundFric = p.onIce ? ICE_FRICTION : GROUND_FRICTION;

    if (crouching) {
      const decel = groundFric * dt;
      if (Math.abs(p.vx) <= decel) p.vx = 0;
      else p.vx -= Math.sign(p.vx) * decel;
    } else if (movingLeft && !movingRight) {
      p.facing = -1;
      p.vx -= accel * dt;
      if (p.vx < -maxSpeed) p.vx = -maxSpeed;
    } else if (movingRight && !movingLeft) {
      p.facing = 1;
      p.vx += accel * dt;
      if (p.vx > maxSpeed) p.vx = maxSpeed;
    } else {
      const fric = (p.onGround ? groundFric : AIR_FRICTION) * dt;
      if (Math.abs(p.vx) <= fric) p.vx = 0;
      else p.vx -= Math.sign(p.vx) * fric;
    }

    if (p.onGround) {
      p.coyote = 0.1;
      if (p.ridingYoshi && (this.yoshi?.color === 'blue' || this.yoshi?.mouthPower === 'wings')) {
        p.wingJumps = 3;
      }
    } else {
      p.coyote = Math.max(0, p.coyote - dt);
    }

    if (input.justPressed('jump')) p.jumpBuffer = 0.11;
    else p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);

    // Jump (including Blue Yoshi / Winged Yoshi extra mid-air flutter jumps!)
    if (p.jumpBuffer > 0 && p.coyote > 0) {
      const speedBoost = Math.min(55, Math.abs(p.vx) * 0.14);
      p.vy = JUMP_VEL - speedBoost - (p.ridingYoshi ? 22 : 0);
      p.onGround = false;
      p.coyote = 0;
      p.jumpBuffer = 0;
      this.audio.playSfx(p.powerup === 'small' ? 'jump' : 'bigJump');
      this._spawnParticles(p.x + p.w / 2, p.y + p.h, '#ffffff', 4);
    } else if (
      p.jumpBuffer > 0 &&
      !p.onGround &&
      p.ridingYoshi &&
      !input.isDown('up') &&
      p.wingJumps > 0
    ) {
      p.wingJumps--;
      p.vy = -440;
      p.jumpBuffer = 0;
      this.audio.playSfx('jump');
      this._spawnParticles(p.x + p.w / 2, p.y + p.h, '#bae6fd', 6);
    }

    if (!input.isDown('jump') && p.vy < -210) {
      p.vy += GRAVITY * 1.45 * dt;
    }

    const isGliding = p.powerup === 'cape' && !p.onGround && p.vy > 0 && input.isDown('jump');
    if (isGliding) {
      p.vy = Math.min(p.vy + GRAVITY * 0.35 * dt, GLIDE_MAX_FALL);
      if (movingRight || movingLeft) {
        p.vx += p.facing * 260 * dt;
        p.vx = Math.max(-RUN_MAX, Math.min(RUN_MAX, p.vx));
      }
    } else {
      p.vy = Math.min(p.vy + GRAVITY * dt, MAX_FALL);
    }

    const prevY = p.y;
    const wasOnGround = p.onGround;
    p.x += p.vx * dt;
    if (p.x < 0) { p.x = 0; p.vx = 0; }
    const maxW = this.inBonusRoom ? this.level.width : this.level.mainWidth;
    if (p.x + p.w > maxW) { p.x = maxW - p.w; p.vx = 0; }

    if (this.bossStarted && this.boss && this.boss.alive) {
      if (p.x < this.boss.arenaLeft) { p.x = this.boss.arenaLeft; p.vx = 0; }
      if (p.x + p.w > this.boss.arenaRight) { p.x = this.boss.arenaRight - p.w; p.vx = 0; }
    }
    this._resolveHorizontalCollisions(p);

    p.y += p.vy * dt;
    p.onGround = false;
    p.onIce = false;
    this._resolveVerticalCollisions(p, prevY, input);

    // Yellow Yoshi / Yellow Shell Ground-Pound Shockwave when landing from air!
    if (!wasOnGround && p.onGround && p.ridingYoshi && (this.yoshi?.color === 'yellow' || this.yoshi?.mouthPower === 'shock')) {
      this._spawnParticles(p.x + p.w / 2, p.y + p.h, '#facc15', 10);
      for (const e of this.level.enemies) {
        if (e.alive && e.kind !== 'piranha' && Math.hypot(e.x - p.x, e.y - p.y) < 115) {
          e.alive = false;
          this.audio.playSfx('stomp');
          this._addScore(250);
          this._spawnParticles(e.x + e.w / 2, e.y + e.h / 2, '#facc15', 8);
          this._addPopup(e.x + 16, e.y - 10, '⚡ +250', '#facc15');
        }
      }
    }

    for (const plat of this.level.platforms) {
      if (plat.respawnTimer > 0) continue;
      const horizOverlap = p.x + p.w > plat.x + 2 && p.x < plat.x + plat.w - 2;
      const wasAbove = prevY + p.h <= plat.y + 10;
      const nowAtTop = p.y + p.h >= plat.y && p.y + p.h <= plat.y + plat.h + 14;
      if (p.vy >= 0 && horizOverlap && wasAbove && nowAtTop) {
        p.y = plat.y - p.h;
        p.vy = 0;
        p.onGround = true;
        p.x += plat.vx * dt;
        if (plat.kind === 'falling' && !plat.shaking && !plat.falling) {
          plat.shaking = true;
          plat.shakeTimer = 0.48;
        }
      }
    }

    if (p.y > this.level.height + 50) {
      this._loseLife();
      return;
    }

    if (isGliding) p.anim = 'glide';
    else if (!p.onGround) p.anim = p.vy < 0 ? 'jump' : 'fall';
    else if (crouching) p.anim = 'crouch';
    else if (Math.abs(p.vx) > 250) p.anim = 'run';
    else if (Math.abs(p.vx) > 18) p.anim = 'walk';
    else p.anim = 'idle';
  }

  _isSolidTile(ch) {
    return (
      ch === 'G' || ch === 'D' || ch === 'B' || ch === 'I' ||
      ch === '?' || ch === 'M' || ch === 'F' || ch === 'K' ||
      ch === 'Y' || ch === 'R' || ch === 'E' || ch === 'Z' || ch === 'U'
    );
  }

  _resolveHorizontalCollisions(ent) {
    const r1 = Math.max(0, Math.floor(ent.y / TILE));
    const r2 = Math.min(ROWS - 1, Math.floor((ent.y + ent.h - 2) / TILE));
    const c1 = Math.max(0, Math.floor(ent.x / TILE));
    const c2 = Math.min(this.level.cols - 1, Math.floor((ent.x + ent.w - 1) / TILE));

    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) {
        const ch = this.level.grid[r][c];
        if (this._isSolidTile(ch)) {
          if (ent.vx > 0) { ent.x = c * TILE - ent.w; ent.vx = 0; }
          else if (ent.vx < 0) { ent.x = (c + 1) * TILE; ent.vx = 0; }
        }
      }
    }

    for (const pipe of this.level.pipes) {
      if (this._aabb(ent.x, ent.y, ent.w, ent.h, pipe.x, pipe.y, pipe.w, pipe.h)) {
        if (ent.vx > 0) { ent.x = pipe.x - ent.w; ent.vx = 0; }
        else if (ent.vx < 0) { ent.x = pipe.x + pipe.w; ent.vx = 0; }
      }
    }
  }

  _resolveVerticalCollisions(p, prevY, input) {
    const r1 = Math.max(0, Math.floor(p.y / TILE));
    const r2 = Math.min(ROWS - 1, Math.floor((p.y + p.h - 1) / TILE));
    const c1 = Math.max(0, Math.floor((p.x + 3) / TILE));
    const c2 = Math.min(this.level.cols - 1, Math.floor((p.x + p.w - 4) / TILE));

    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) {
        const ch = this.level.grid[r][c];

        // Lava or Deep Ocean Water hazard
        if (ch === 'L' || ch === 'W') {
          this._spawnParticles(p.x + p.w / 2, p.y + p.h, ch === 'W' ? '#38bdf8' : '#f97316', 12);
          this._loseLife();
          return;
        }

        // Invisible Block (`V`): only activates when hit from below!
        if (ch === 'V' && p.vy < 0 && prevY >= (r + 1) * TILE - 6) {
          p.y = (r + 1) * TILE;
          p.vy = 20;
          this.level.grid[r][c] = 'U';
          this.blockBumps.set(`${r},${c}`, { timer: 0.16 });
          this._collectCoin(c * TILE + TILE / 2, r * TILE - 12);
          this._addPopup(c * TILE + TILE / 2, r * TILE - 22, '¡BLOQUE SECRETO!', '#fef08a');
          return;
        }

        if (ch === 'S' && p.vy >= 0 && prevY + p.h <= r * TILE + 20) {
          p.y = r * TILE - p.h + 6;
          p.vy = input && input.isDown('jump') ? SPRING_VEL - 110 : SPRING_VEL;
          p.onGround = false;
          this.audio.playSfx('spring');
          this._spawnParticles(c * TILE + TILE / 2, r * TILE + 8, '#facc15', 8);
          return;
        }

        if (ch === 'P') {
          const tileTop = r * TILE;
          if (p.vy >= 0 && prevY + p.h <= tileTop + 10) {
            p.y = tileTop - p.h;
            p.vy = 0;
            p.onGround = true;
          }
          continue;
        }

        if (this._isSolidTile(ch)) {
          if (p.vy > 0) {
            p.y = r * TILE - p.h;
            p.vy = 0;
            p.onGround = true;
            if (ch === 'I') p.onIce = true;
          } else if (p.vy < 0) {
            p.y = (r + 1) * TILE;
            p.vy = 20;
            this._hitBlockFromBelow(r, c, ch);
          }
        }
      }
    }

    for (const pipe of this.level.pipes) {
      if (this._aabb(p.x + 2, p.y, p.w - 4, p.h, pipe.x, pipe.y, pipe.w, pipe.h)) {
        if (p.vy >= 0 && prevY + p.h <= pipe.y + 16) {
          p.y = pipe.y - p.h;
          p.vy = 0;
          p.onGround = true;
        } else if (p.vy < 0) {
          p.y = pipe.y + pipe.h;
          p.vy = 20;
        }
      }
    }
  }

  _hitBlockFromBelow(r, c, ch) {
    const key = `${r},${c}`;
    const bx = c * TILE + TILE / 2;
    const by = r * TILE;

    if (ch === '?' || ch === 'M' || ch === 'F' || ch === 'K' || ch === 'Y' || ch === 'R' || ch === 'E' || ch === 'Z') {
      this.level.grid[r][c] = 'U';
      this.blockBumps.set(key, { timer: 0.16 });

      let spawnKind = null;
      if (ch === '?') {
        this._collectCoin(bx, by - 12);
      } else if (ch === 'Y' || ch === 'R' || ch === 'E' || ch === 'Z') {
        const yColor = ch === 'R' ? 'red' : ch === 'E' ? 'blue' : ch === 'Z' ? 'yellow' : 'green';
        this._spawnYoshiEgg(c * TILE, (r - 1) * TILE, yColor);
      } else if (ch === 'M') {
        spawnKind = 'milk';
      } else if (ch === 'F') {
        spawnKind = this.localPlayer.powerup === 'small' ? 'milk' : 'fire';
      } else if (ch === 'K') {
        spawnKind = 'cape';
      }

      if (spawnKind) {
        this._spawnPowerup(c * TILE + 4, (r - 1) * TILE, spawnKind);
        this.audio.playSfx('powerupAppear');
      }

      if (this.isMultiplayer && this.onEmitEvent) {
        this.onEmitEvent({ type: 'block-hit', key, spawnKind });
      }
    } else if (ch === 'B') {
      if (this.localPlayer.powerup !== 'small') {
        this.level.grid[r][c] = '.';
        this.audio.playSfx('brick');
        this._addScore(50);
        this._spawnParticles(bx, by + TILE / 2, '#d97706', 10);
        if (this.isMultiplayer && this.onEmitEvent) {
          this.onEmitEvent({ type: 'brick-break', key });
        }
      } else {
        this.blockBumps.set(key, { timer: 0.14 });
        this.audio.playSfx('block');
      }
    } else {
      this.audio.playSfx('block');
    }
  }

  _spawnPowerup(x, y, kind) {
    this.powerups.push({ x, y, w: 28, h: 28, vx: kind === 'milk' ? 85 : 0, vy: -160, kind });
  }

  _updatePlatforms(dt) {
    for (const plat of this.level.platforms) {
      if (plat.kind === 'moving') {
        const prevX = plat.x, prevY = plat.y;
        const dx = plat.endX - plat.startX, dy = plat.endY - plat.startY;
        const dist = Math.hypot(dx, dy) || 1;
        plat.phase += (dt * (plat.speed || 70)) / dist;
        const t = (Math.sin(plat.phase * Math.PI - Math.PI / 2) + 1) / 2;
        plat.x = plat.startX + dx * t;
        plat.y = plat.startY + dy * t;
        plat.vx = (plat.x - prevX) / dt;
        plat.vy = (plat.y - prevY) / dt;
      } else if (plat.kind === 'falling') {
        if (plat.respawnTimer > 0) {
          plat.respawnTimer -= dt;
          if (plat.respawnTimer <= 0) {
            plat.x = plat.origX; plat.y = plat.origY; plat.vy = 0; plat.shaking = false; plat.falling = false;
          }
        } else if (plat.shaking) {
          plat.shakeTimer -= dt;
          if (plat.shakeTimer <= 0) { plat.shaking = false; plat.falling = true; }
        } else if (plat.falling) {
          plat.vy += 900 * dt;
          plat.y += plat.vy * dt;
          if (plat.y > this.level.height + 80) plat.respawnTimer = 3.5;
        }
      }
    }
  }

  _updateCollectibles() {
    const p = this.localPlayer;
    if (p.inBubble) return;

    for (let i = this.level.coins.length - 1; i >= 0; i--) {
      const c = this.level.coins[i];
      if (Math.hypot(p.x + p.w / 2 - c.x, p.y + p.h / 2 - c.y) < 26) {
        this.level.coins.splice(i, 1);
        this._collectCoin(c.x, c.y);
        if (this.isMultiplayer && this.onEmitEvent) {
          this.onEmitEvent({ type: 'coin', key: c.key, x: c.x, y: c.y });
        }
      }
    }

    for (const f of this.level.fish) {
      if (f.collected) continue;
      if (Math.hypot(p.x + p.w / 2 - f.x, p.y + p.h / 2 - f.y) < 32) {
        f.collected = true;
        this.levelFishCollected.add(f.idx);
        this._addScore(1000);
        this.audio.playSfx('fish');
        this._spawnParticles(f.x, f.y, '#fef08a', 16);
        this._addPopup(f.x, f.y - 16, 'PEZ DORADO +1000!', '#facc15');
        this._emitHud();
        if (this.isMultiplayer && this.onEmitEvent) this.onEmitEvent({ type: 'fish', key: f.key });
      }
    }

    // Secret Golden Key pickup
    if (this.level.keyItem && !this.level.keyItem.collected) {
      const k = this.level.keyItem;
      if (Math.hypot(p.x + p.w / 2 - k.x, p.y + p.h / 2 - k.y) < 30) {
        k.collected = true;
        p.hasKey = true;
        this.audio.playSfx('key');
        this._spawnParticles(k.x, k.y, '#fef08a', 14);
        this._addPopup(k.x, k.y - 18, '🔑 ¡LLAVE SECRETA!', '#facc15');
      }
    }

    // Secret Keyhole Lock -> Secret Exit!
    if (this.level.lockItem && !this.level.lockItem.unlocked && p.hasKey) {
      const lk = this.level.lockItem;
      if (Math.hypot(p.x + p.w / 2 - lk.x, p.y + p.h / 2 - lk.y) < 38) {
        lk.unlocked = true;
        this.audio.playSfx('secretExit');
        this._addPopup(lk.x, lk.y - 30, '⭐ ¡SALIDA SECRETA! +3000', '#fef08a');
        this._triggerLevelVictory(3000, true, true, !!lk.unlocksStar);
      }
    }
  }

  _collectCoin(x, y) {
    this.levelCoins++;
    this.localPlayer.coins++;
    this._addScore(100);
    this.audio.playSfx('coin');
    this._spawnParticles(x, y, '#facc15', 5);
    this._addPopup(x, y - 10, '+100', '#fef08a');
    if (this.localPlayer.coins >= 100) {
      this.localPlayer.coins -= 100;
      this.localPlayer.lives++;
      this.audio.playSfx('1up');
      this._addPopup(x, y - 28, '1UP! +1 VIDA', '#4ade80');
    }
    this._emitHud();
  }

  _updatePowerups(dt) {
    const p = this.localPlayer;
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const item = this.powerups[i];
      item.vy = Math.min(item.vy + GRAVITY * 0.7 * dt, 500);
      item.x += item.vx * dt;
      const cCheck = Math.floor((item.vx > 0 ? item.x + item.w : item.x) / TILE);
      const rMid = Math.floor((item.y + item.h / 2) / TILE);
      if (this.level.grid[rMid] && this._isSolidTile(this.level.grid[rMid][cCheck])) item.vx = -item.vx;

      item.y += item.vy * dt;
      const rFoot = Math.floor((item.y + item.h) / TILE);
      const cMid = Math.floor((item.x + item.w / 2) / TILE);
      if (this.level.grid[rFoot] && (this._isSolidTile(this.level.grid[rFoot][cMid]) || this.level.grid[rFoot][cMid] === 'P')) {
        if (item.vy > 0) { item.y = rFoot * TILE - item.h; item.vy = 0; }
      }
      if (item.y > this.level.height + 60) { this.powerups.splice(i, 1); continue; }

      if (!p.inBubble && this._aabb(p.x, p.y, p.w, p.h, item.x, item.y, item.w, item.h)) {
        this.powerups.splice(i, 1);
        this.audio.playSfx('powerup');
        this._addScore(500);
        let label = '¡LECHE MÁGICA!';
        if (item.kind === 'milk') { if (p.powerup === 'small') p.powerup = 'big'; }
        else if (item.kind === 'fire') { p.powerup = 'fire'; label = '¡CATNIP DE FUEGO!'; }
        else if (item.kind === 'cape') { p.powerup = 'cape'; label = '¡CAPA SUPERGATO!'; }
        this._spawnParticles(p.x + p.w / 2, p.y + p.h / 2, '#fef08a', 14);
        this._addPopup(p.x + p.w / 2, p.y - 16, label, '#86efac');
        this._emitHud();
      }
    }
  }

  _updateFireballs(dt) {
    for (let i = this.fireballs.length - 1; i >= 0; i--) {
      const fb = this.fireballs[i];
      fb.life -= dt;
      fb.vy += GRAVITY * 0.85 * dt;
      fb.x += fb.vx * dt;
      fb.y += fb.vy * dt;
      if (fb.life <= 0 || fb.y > this.level.height + 40) { this.fireballs.splice(i, 1); continue; }

      const r = Math.floor((fb.y + fb.r) / TILE);
      const c = Math.floor(fb.x / TILE);
      if (this.level.grid[r] && (this._isSolidTile(this.level.grid[r][c]) || this.level.grid[r][c] === 'P')) {
        if (fb.vy > 0) { fb.y = r * TILE - fb.r; fb.vy = -340; }
      }
      const rMid = Math.floor(fb.y / TILE);
      const cFront = Math.floor((fb.x + Math.sign(fb.vx) * fb.r) / TILE);
      if (this.level.grid[rMid] && this._isSolidTile(this.level.grid[rMid][cFront])) {
        this._spawnParticles(fb.x, fb.y, '#f97316', 6);
        this.fireballs.splice(i, 1);
        continue;
      }

      let hit = false;
      for (const e of this.level.enemies) {
        if (!e.alive) continue;
        if (this._aabb(fb.x - fb.r, fb.y - fb.r, fb.r * 2, fb.r * 2, e.x, e.y, e.w, e.h)) {
          e.alive = false;
          hit = true;
          this.audio.playSfx('stomp');
          this._addScore(200);
          this._spawnParticles(e.x + e.w / 2, e.y + e.h / 2, '#fb923c', 10);
          if (this.isMultiplayer && this.onEmitEvent && !fb.remote) {
            this.onEmitEvent({ type: 'enemy-kill', enemyId: e.id });
          }
          break;
        }
      }
      if (!hit && this.boss && this.boss.alive) {
        if (this._aabb(fb.x - fb.r, fb.y - fb.r, fb.r * 2, fb.r * 2, this.boss.x, this.boss.y, this.boss.w, this.boss.h)) {
          hit = true;
          this._spawnParticles(fb.x, fb.y, '#facc15', 6);
          this._addPopup(this.boss.x + this.boss.w / 2, this.boss.y - 12, '¡SALTA ENCIMA!', '#fef08a');
        }
      }
      if (hit) this.fireballs.splice(i, 1);
    }
  }

  _updateEnemies(dt) {
    const p = this.localPlayer;
    for (const e of this.level.enemies) {
      if (!e.alive) continue;

      if (e.kind === 'piranha') {
        e.phase = (e.phase || 0) + dt * 1.5;
        e.y = e.baseY + 12 - Math.max(0, Math.sin(e.phase)) * 40;
      } else if (this.isHost || !this.isMultiplayer) {
        e.x += e.vx * dt;
        if (e.minX !== undefined && e.x < e.minX) { e.x = e.minX; e.vx = Math.abs(e.vx); }
        if (e.maxX !== undefined && e.x + e.w > e.maxX) { e.x = e.maxX - e.w; e.vx = -Math.abs(e.vx); }

        const aheadX = e.vx > 0 ? e.x + e.w + 2 : e.x - 2;
        const colAhead = Math.floor(aheadX / TILE);
        const rowMid = Math.floor((e.y + e.h * 0.5) / TILE);
        const rowBelow = Math.floor((e.y + e.h + 4) / TILE);

        let turn = false;
        if (colAhead < 0 || colAhead >= this.level.cols) turn = true;
        else if (this.level.grid[rowMid] && this._isSolidTile(this.level.grid[rowMid][colAhead])) turn = true;
        else if (e.kind !== 'hairball' && this.level.grid[rowBelow] && !this._isSolidTile(this.level.grid[rowBelow][colAhead]) && this.level.grid[rowBelow][colAhead] !== 'P') turn = true;
        for (const pipe of this.level.pipes) {
          if (this._aabb(e.x, e.y, e.w, e.h, pipe.x, pipe.y, pipe.w, pipe.h)) turn = true;
        }
        if (turn) { e.vx = -e.vx; e.x += e.vx * dt * 2; }
      }

      if (!p.inBubble && this._aabb(p.x + 2, p.y + 2, p.w - 4, p.h - 2, e.x + 2, e.y + 2, e.w - 4, e.h - 4)) {
        const isStomp = e.kind !== 'piranha' && p.vy > 0 && (p.y + p.h - p.vy * dt) <= e.y + 18;
        if (isStomp) {
          e.alive = false;
          p.vy = -440;
          this.audio.playSfx('stomp');
          this._addScore(200);
          this._spawnParticles(e.x + e.w / 2, e.y + e.h / 2, '#fef08a', 10);
          if (this.isMultiplayer && this.onEmitEvent) this.onEmitEvent({ type: 'enemy-kill', enemyId: e.id });
        } else if (p.invuln <= 0) {
          this._hurtPlayer();
        }
      }
    }
  }

  _updateBoss(dt) {
    if (!this.boss || !this.boss.alive) return;
    const b = this.boss;
    const p = this.localPlayer;

    if (!this.bossStarted && p.x >= b.triggerX) {
      this.bossStarted = true;
      this.audio.playMusic('boss');
      this._addPopup(b.x + b.w / 2, b.y - 45, '¡MEGA ASPIRADORA ROBOT!', '#ef4444');
    }
    if (!this.bossStarted) return;
    if (b.hurtTimer > 0) b.hurtTimer = Math.max(0, b.hurtTimer - dt);

    if (this.isHost || !this.isMultiplayer) {
      const rageMult = b.hp === 1 ? 1.55 : b.hp === 2 ? 1.25 : 1.0;
      b.stateTimer -= dt;
      b.shootCooldown -= dt;
      if (b.stateTimer <= 0) {
        const states = ['patrol', 'suck', 'charge'];
        b.state = states[(states.indexOf(b.state) + 1) % states.length];
        b.stateTimer = b.state === 'suck' ? 2.4 : b.state === 'charge' ? 2.2 : 2.6;
        b.facing = p.x < b.x ? -1 : 1;
      }
      if (b.state === 'patrol') { b.vx = b.facing * 115 * rageMult; b.x += b.vx * dt; }
      else if (b.state === 'charge') { b.vx = b.facing * 225 * rageMult; b.x += b.vx * dt; }
      else if (b.state === 'suck') {
        b.vx = 0;
        const dirToBoss = Math.sign((b.x + b.w / 2) - (p.x + p.w / 2));
        if (Math.abs((b.x + b.w / 2) - (p.x + p.w / 2)) < 260 && !p.inBubble) p.vx += dirToBoss * 460 * dt;
      }
      if (b.x < b.arenaLeft + 8) { b.x = b.arenaLeft + 8; b.facing = 1; }
      if (b.x + b.w > b.arenaRight - 8) { b.x = b.arenaRight - b.w - 8; b.facing = -1; }
      if (b.shootCooldown <= 0 && b.state !== 'suck') {
        b.shootCooldown = 2.4 / rageMult;
        this.bossProjectiles.push({
          x: b.x + (b.facing > 0 ? b.w : 0), y: b.y + b.h - 24,
          vx: b.facing * (210 * rageMult), vy: -120, r: 11, life: 3.5
        });
      }
    }

    for (let i = this.bossProjectiles.length - 1; i >= 0; i--) {
      const pr = this.bossProjectiles[i];
      pr.life -= dt;
      pr.vy += GRAVITY * 0.7 * dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      const floorY = 13 * TILE - pr.r;
      if (pr.y > floorY) { pr.y = floorY; pr.vy = -210; }
      if (pr.life <= 0) { this.bossProjectiles.splice(i, 1); continue; }
      if (!p.inBubble && p.invuln <= 0 && Math.hypot(p.x + p.w / 2 - pr.x, p.y + p.h / 2 - pr.y) < pr.r + 14) {
        this.bossProjectiles.splice(i, 1);
        this._hurtPlayer();
      }
    }

    if (!p.inBubble && this._aabb(p.x, p.y, p.w, p.h, b.x + 6, b.y - 8, b.w - 12, b.h + 8)) {
      const stompedTop = p.vy > 0 && (p.y + p.h - p.vy * dt) <= b.y + 22;
      if (stompedTop && b.hurtTimer <= 0) {
        b.hp--;
        b.hurtTimer = 1.1;
        p.vy = -520;
        p.invuln = 0.7;
        this._addScore(1000);
        this._spawnParticles(b.x + b.w / 2, b.y, '#facc15', 18);
        if (b.hp <= 0) this._finishBossDefeat(true);
        else {
          this.audio.playSfx('bossHit');
          this._addPopup(b.x + b.w / 2, b.y - 26, `¡GOLPE! QUEDAN ${b.hp}`, '#facc15');
          if (this.isMultiplayer && this.onEmitEvent) this.onEmitEvent({ type: 'boss-hit', hp: b.hp });
        }
      } else if (p.invuln <= 0 && b.hurtTimer <= 0) {
        this._hurtPlayer();
      }
    }
  }

  _finishBossDefeat(emit) {
    if (!this.boss) return;
    this.boss.alive = false;
    this.bossProjectiles = [];
    this.audio.playSfx('bossDefeat');
    this._spawnParticles(this.boss.x + this.boss.w / 2, this.boss.y + this.boss.h / 2, '#f97316', 35);
    this._addPopup(this.boss.x + this.boss.w / 2, this.boss.y - 20, '¡MEGA ASPIRADORA DERROTADA! +5000', '#fef08a');
    if (emit && this.isMultiplayer && this.onEmitEvent) this.onEmitEvent({ type: 'boss-defeat' });
    this._triggerLevelVictory(5000, false);
  }

  _updateGoal(dt) {
    const g = this.level.goal;
    if (!g || g.crossed) return;
    const minTop = g.baseY - g.height + 24;
    const maxBot = g.baseY - 26;
    g.tapeY = minTop + (maxBot - minTop) * ((Math.sin(this.time * 2.5) + 1) / 2);

    const p = this.localPlayer;
    if (!p.inBubble && p.x + p.w >= g.x - 4 && p.x <= g.x + 36 && p.y + p.h >= g.baseY - g.height) {
      const heightRatio = Math.max(0, Math.min(1, (g.baseY - (p.y + p.h / 2)) / g.height));
      let bonus = 1000;
      if (heightRatio > 0.75) {
        bonus = 5000;
        p.lives++;
        this._addPopup(g.x + 12, p.y - 36, '¡META ALTA! 1UP +5000', '#4ade80');
      } else if (heightRatio > 0.42) {
        bonus = 2000;
        this._addPopup(g.x + 12, p.y - 24, '¡META MEDIA! +2000', '#facc15');
      } else {
        this._addPopup(g.x + 12, p.y - 24, '¡META! +1000', '#ffffff');
      }
      this._triggerLevelVictory(bonus, true);
    }
  }

  _triggerLevelVictory(bonus, emit, secretExit = false, unlocksStar = false) {
    if (this.finished) return;
    this.finished = true;
    this.finishTimer = 0;
    this._victoryNotified = false;
    this.secretExitTriggered = !!secretExit;
    this.secretUnlocksStar = !!unlocksStar;
    if (this.level.goal) this.level.goal.crossed = true;

    this._addScore(bonus);
    if (!secretExit) this.audio.playSfx('victory');
    const p = this.localPlayer;
    const colors = ['#facc15', '#4ade80', '#38bdf8', '#f472b6', '#ef4444'];
    for (let i = 0; i < 36; i++) this._spawnParticles(p.x + p.w / 2, p.y, colors[i % colors.length], 1);
    this._emitHud();

    if (emit && this.isMultiplayer && this.onEmitEvent) {
      this.onEmitEvent({ type: 'goal-reach', bonus, secretExit, unlocksStar });
    }
  }

  _hurtPlayer() {
    const p = this.localPlayer;
    if (p.invuln > 0) return;

    // SMW Yoshi Knock-off! Yoshi runs away panicking instead of disappearing!
    if (p.ridingYoshi && this.yoshi) {
      this.yoshi.mounted = false;
      this.yoshi.fleeing = true;
      this.yoshi.vx = p.facing * 200;
      this.yoshi.vy = -160;
      p.ridingYoshi = false;
      p.yoshiVisual = null;
      p.dismountCooldown = 0.65;
      p.invuln = 2.0;
      p.vy = -300;
      this.audio.playSfx('hurt');
      this._addPopup(p.x + 14, p.y - 20, '¡ATRAPA A YOSHI!', '#facc15');
      this._emitHud();
      return;
    }

    if (p.powerup !== 'small') {
      p.powerup = 'small';
      p.invuln = 2.0;
      p.vy = -260;
      this.audio.playSfx('hurt');
      this._spawnParticles(p.x + p.w / 2, p.y + p.h / 2, '#ffffff', 10);
      this._emitHud();
    } else {
      this._loseLife();
    }
  }

  _loseLife() {
    const p = this.localPlayer;
    // If riding Yoshi into a pit/lava, Yoshi triggers its 1-Revive chance too!
    if (p.ridingYoshi && this.yoshi) {
      p.ridingYoshi = false;
      p.yoshiVisual = null;
      this.yoshi.mounted = false;
      this._handleYoshiLost();
    }

    p.lives--;
    p.powerup = 'small';
    this.audio.playSfx('hurt');
    this._emitHud();

    const livingTeammate = this.isMultiplayer ? this._findAliveTeammate() : null;
    if (livingTeammate && p.lives > 0) {
      p.inBubble = true;
      p.vx = 0; p.vy = 0;
      p.x = Math.max(40, livingTeammate.x - 60);
      p.y = Math.max(60, livingTeammate.y - 90);
      this.audio.playSfx('bubble');
      return;
    }

    if (p.lives <= 0) {
      this.audio.playSfx('gameover');
      this.paused = true;
      if (this.onGameOver) this.onGameOver();
    } else {
      this.inBonusRoom = false;
      this.bonusCamBounds = null;
      p.x = this.bossStarted && this.boss ? this.boss.arenaLeft + 48 : this.level.spawn.x;
      p.y = this.bossStarted ? 10 * TILE : this.level.spawn.y;
      p.vx = 0; p.vy = 0;
      p.invuln = 2.2;
      p.inBubble = false;
    }
  }

  _handleAllDeadOrRespawn() {
    const p = this.localPlayer;
    p.inBubble = false;
    if (p.lives <= 0) {
      this.audio.playSfx('gameover');
      this.paused = true;
      if (this.onGameOver) this.onGameOver();
    } else {
      p.x = this.level.spawn.x;
      p.y = this.level.spawn.y;
      p.invuln = 2.0;
    }
  }

  _findAliveTeammate() {
    for (const rp of this.remotePlayers.values()) {
      if (!rp.dead && !rp.inBubble) return rp;
    }
    return null;
  }

  _updateCamera(dt, viewW, viewH) {
    const p = this.localPlayer;
    let focusX = p.x + p.w / 2;

    if (this.inBonusRoom && this.bonusCamBounds) {
      const targetX = Math.max(
        this.bonusCamBounds.minX,
        Math.min(this.bonusCamBounds.maxX - viewW, focusX - viewW * 0.5)
      );
      this.cameraX += (targetX - this.cameraX) * Math.min(1, dt * 10);
      this.cameraY = Math.max(0, this.level.height - viewH);
      return;
    }

    if (this.isMultiplayer && this.remotePlayers.size > 0) {
      let sumX = focusX * 1.4, weight = 1.4;
      for (const rp of this.remotePlayers.values()) {
        if (!rp.dead && !rp.inBubble && Math.abs(rp.x - focusX) < viewW * 0.75) {
          sumX += rp.x;
          weight += 1;
        }
      }
      focusX = sumX / weight;
    }

    if (this.bossStarted && this.boss && this.boss.alive) {
      focusX = (this.boss.arenaLeft + this.boss.arenaRight) / 2;
    }

    const targetX = Math.max(0, Math.min(this.level.mainWidth - viewW, focusX - viewW * 0.42));
    this.cameraX += (targetX - this.cameraX) * Math.min(1, dt * 8);
    this.cameraY = Math.max(0, this.level.height - viewH);
  }

  _addScore(pts) {
    this.levelScore += pts;
    this.localPlayer.score += pts;
    this._emitHud();
  }

  _emitHud() {
    if (this.onHudUpdate && this.localPlayer && this.level) {
      this.onHudUpdate({
        player: this.localPlayer,
        levelName: `${this.level.id} ${this.level.name}`,
        fishCount: this.levelFishCollected.size,
        fishFlags: [this.levelFishCollected.has(0), this.levelFishCollected.has(1), this.levelFishCollected.has(2)],
        yoshi: this.yoshi && this.yoshi.active
          ? { color: this.yoshi.color, revivesLeft: this.yoshi.revivesLeft, mounted: this.yoshi.mounted, mouthPower: this.yoshi.mouthPower }
          : null,
        remotePlayers: Array.from(this.remotePlayers.values())
      });
    }
  }

  _spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 260,
        vy: -80 - Math.random() * 220,
        size: 3 + Math.random() * 4,
        color,
        life: 0.45 + Math.random() * 0.35
      });
    }
  }

  _addPopup(x, y, text, color = '#ffffff') {
    this.popups.push({ x, y, text, color, life: 1.15 });
  }

  _updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vy += 650 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
  }

  _updatePopups(dt) {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      pop.y -= 42 * dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }

  _aabb(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  render(ctx, viewW, viewH) {
    if (!this.level) return;

    this.sprites.drawBackground(ctx, this.inBonusRoom ? 'cave' : this.level.theme, this.cameraX, viewW, viewH, this.time);

    ctx.save();
    ctx.translate(-Math.round(this.cameraX), -Math.round(this.cameraY));

    const startCol = Math.max(0, Math.floor(this.cameraX / TILE) - 1);
    const endCol = Math.min(this.level.cols - 1, Math.ceil((this.cameraX + viewW) / TILE) + 1);
    for (let r = 0; r < ROWS; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const ch = this.level.grid[r][c];
        if (ch === '.') continue;
        const bump = this.blockBumps.get(`${r},${c}`);
        const bumpOff = bump ? -Math.sin((bump.timer / 0.16) * Math.PI) * 10 : 0;
        this.sprites.drawTile(ctx, ch, c * TILE, r * TILE, TILE, this.level.theme, this.time, bumpOff);
      }
    }

    for (const e of this.level.enemies) {
      if (e.kind === 'piranha' && e.alive) this.sprites.drawEnemy(ctx, e, this.time);
    }

    // Draw player BEFORE pipe during pipe transition so they slide smoothly INSIDE the pipe!
    if (this.pipeTransition && this.localPlayer) {
      this.sprites.drawPlayer(ctx, this.localPlayer, this.time);
    }

    for (const pipe of this.level.pipes) {
      if (pipe.x + pipe.w < this.cameraX - 40 || pipe.x > this.cameraX + viewW + 40) continue;
      this.sprites.drawPipe(ctx, pipe, this.time);
    }

    for (const plat of this.level.platforms) {
      if (plat.respawnTimer > 0) continue;
      this.sprites.drawPlatform(ctx, plat);
    }

    if (this.level.goal) this.sprites.drawGoalGate(ctx, this.level.goal, this.time);

    for (const c of this.level.coins) {
      if (c.x < this.cameraX - 30 || c.x > this.cameraX + viewW + 30) continue;
      this.sprites.drawCoin(ctx, c.x, c.y, this.time);
    }
    for (const b of this.level.berries || []) {
      this.sprites.drawBerry(ctx, b, this.time);
    }
    for (const f of this.level.fish) {
      if (!f.collected) this.sprites.drawGoldenFish(ctx, f.x, f.y, this.time);
    }
    if (this.level.keyItem && !this.level.keyItem.collected) {
      this.sprites.drawKey(ctx, this.level.keyItem.x, this.level.keyItem.y, this.time);
    }
    if (this.level.lockItem && !this.level.lockItem.unlocked) {
      this.sprites.drawLock(ctx, this.level.lockItem, this.time);
    }

    for (const item of this.powerups) this.sprites.drawPowerup(ctx, item, this.time);

    for (const e of this.level.enemies) {
      if (e.kind !== 'piranha' && e.alive) this.sprites.drawEnemy(ctx, e, this.time);
    }

    if (this.boss && this.boss.alive) this.sprites.drawBoss(ctx, this.boss, this.time);
    for (const pr of this.bossProjectiles) {
      ctx.fillStyle = '#6d4c41';
      ctx.strokeStyle = '#1f1612';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    for (const fb of this.fireballs) {
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(fb.x, fb.y, fb.r + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(fb.x, fb.y, fb.r - 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Standalone / Unmounted / Hatching / Reviving Yoshi
    if (this.yoshi && this.yoshi.active && !this.yoshi.mounted) {
      this.sprites.drawYoshi(ctx, this.yoshi, this.time);
    }

    for (const rp of this.remotePlayers.values()) {
      if (!rp.dead) this.sprites.drawPlayer(ctx, rp, this.time);
    }
    if (!this.pipeTransition && this.localPlayer && !this.localPlayer.dead) {
      this.sprites.drawPlayer(ctx, this.localPlayer, this.time);
    }

    for (const pt of this.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, pt.life * 2));
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    for (const pop of this.popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, pop.life * 1.4));
      ctx.font = 'bold 11px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#14182e';
      ctx.fillText(pop.text, pop.x + 2, pop.y + 2);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore();
  }
}
