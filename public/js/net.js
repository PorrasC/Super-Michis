// Socket.IO Multiplayer & Local Wi-Fi / Web HTTPS Network Manager (v2.0)

export class NetworkManager {
  constructor() {
    this.socket = null;
    this.connected = false;
    this.playerId = null;
    this.room = null;
    this.handlers = {};
  }

  on(event, fn) {
    this.handlers[event] = fn;
  }

  _emitLocal(event, data) {
    if (this.handlers[event]) this.handlers[event](data);
  }

  connect() {
    if (this.socket) return;
    if (typeof window.io !== 'function') {
      console.warn('Socket.IO client no disponible.');
      return;
    }

    // Relative URL so it works seamlessly on both HTTPS internet hosts (Render) and Local Wi-Fi!
    this.socket = window.io();

    this.socket.on('connect', () => {
      this.connected = true;
      this.playerId = this.socket.id;
      this._emitLocal('connect', this.playerId);
    });

    this.socket.on('disconnect', () => {
      this.connected = false;
      this._emitLocal('disconnect');
    });

    this.socket.on('room:update', (room) => {
      this.room = room;
      this._emitLocal('room:update', room);
    });

    this.socket.on('room:overworld', (room) => {
      this.room = room;
      this._emitLocal('room:overworld', room);
    });

    this.socket.on('overworld:move', (data) => {
      this._emitLocal('overworld:move', data);
    });

    this.socket.on('level:start', (payload) => {
      this.room = payload.room;
      this._emitLocal('level:start', payload);
    });

    this.socket.on('player:state', (state) => {
      this._emitLocal('player:state', state);
    });

    this.socket.on('player:left', (data) => {
      this._emitLocal('player:left', data);
    });

    this.socket.on('enemies:sync', (payload) => {
      this._emitLocal('enemies:sync', payload);
    });

    this.socket.on('level:event', (evt) => {
      this._emitLocal('level:event', evt);
    });

    // Mario Kart realtime channels
    this.socket.on('kart:state', (state) => {
      this._emitLocal('kart:state', state);
    });

    this.socket.on('kart:event', (evt) => {
      this._emitLocal('kart:event', evt);
    });
  }

  async fetchNetworkInfo(roomCode = '') {
    const query = roomCode ? `?room=${encodeURIComponent(roomCode)}` : '';
    const res = await fetch(`/api/network-info${query}`);
    if (!res.ok) throw new Error('Error al consultar red');
    return res.json();
  }

  peekRoom(code) {
    return new Promise((resolve) => {
      this.connect();
      const send = () => {
        this.socket.emit('room:peek', { code }, (res) => resolve(res));
      };
      if (this.socket.connected) send();
      else this.socket.once('connect', send);
    });
  }

  createRoom(payload) {
    return new Promise((resolve) => {
      this.connect();
      const send = () => {
        this.socket.emit('room:create', payload, (res) => {
          if (res?.ok) {
            this.playerId = res.playerId;
            this.room = res.room;
          }
          resolve(res);
        });
      };
      if (this.socket.connected) send();
      else this.socket.once('connect', send);
    });
  }

  joinRoom(payload) {
    return new Promise((resolve) => {
      this.connect();
      const send = () => {
        this.socket.emit('room:join', payload, (res) => {
          if (res?.ok) {
            this.playerId = res.playerId;
            this.room = res.room;
          }
          resolve(res);
        });
      };
      if (this.socket.connected) send();
      else this.socket.once('connect', send);
    });
  }

  leaveRoom() {
    if (this.socket && this.room) {
      this.socket.emit('room:leave');
    }
    this.room = null;
  }

  selectCharacter(payload) {
    return new Promise((resolve) => {
      if (!this.socket || !this.room) {
        resolve({ ok: false });
        return;
      }
      this.socket.emit('room:select-character', payload, (res) => resolve(res || { ok: true }));
    });
  }

  startOverworld() {
    if (this.socket && this.room) {
      this.socket.emit('room:start-overworld');
    }
  }

  sendOverworldMove(nodeId, x, y) {
    if (this.socket && this.room) {
      this.socket.emit('overworld:move', { nodeId, x, y });
    }
  }

  enterLevel(levelId, isKart = false) {
    if (this.socket && this.room) {
      this.socket.emit('level:enter', { levelId, isKart });
    }
  }

  sendPlayerState(state) {
    if (this.socket && this.room) {
      this.socket.emit('player:state', state);
    }
  }

  sendEnemiesSync(payload) {
    if (this.socket && this.room) {
      this.socket.emit('enemies:sync', payload);
    }
  }

  sendLevelEvent(evt) {
    if (this.socket && this.room) {
      this.socket.emit('level:event', evt);
    }
  }

  sendKartState(state) {
    if (this.socket && this.room) {
      this.socket.emit('kart:state', state);
    }
  }

  sendKartEvent(evt) {
    if (this.socket && this.room) {
      this.socket.emit('kart:event', evt);
    }
  }

  isHost() {
    if (!this.room) return true;
    return this.room.hostId === this.playerId;
  }

  getMyPlayer() {
    if (!this.room) return null;
    return this.room.players.find((p) => p.id === this.playerId) || null;
  }
}
