// Unified Keyboard + Multi-touch SNES Gamepad & Kart Touch Input Manager (v2.0)

export class InputManager {
  constructor() {
    this.keys = {
      left: false,
      right: false,
      up: false,
      down: false,
      jump: false,
      run: false,
      action: false,
      dismount: false,
      pause: false
    };
    this.prev = { ...this.keys };
    this.touchKeys = {
      left: false,
      right: false,
      up: false,
      down: false,
      jump: false,
      run: false,
      action: false,
      dismount: false
    };
    this.keyState = new Set();
    this.isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    this.touchMode = 'auto'; // 'auto' | 'always' | 'off'
    this.controlScheme = 'platformer'; // 'platformer' | 'kart'

    this._bindKeyboard();
  }

  _bindKeyboard() {
    const mapCode = (code) => {
      switch (code) {
        case 'ArrowLeft':
        case 'KeyA':
          return 'left';
        case 'ArrowRight':
        case 'KeyD':
          return 'right';
        case 'ArrowUp':
        case 'KeyW':
          return 'up';
        case 'ArrowDown':
        case 'KeyS':
          return 'down';
        case 'Space':
        case 'KeyZ':
        case 'KeyK':
          return 'jump';
        case 'ShiftLeft':
        case 'ShiftRight':
        case 'KeyX':
        case 'KeyJ':
          return 'run';
        case 'KeyC':
        case 'KeyE':
          return 'dismount';
        case 'Enter':
          return 'action';
        case 'Escape':
        case 'KeyP':
          return 'pause';
        default:
          return null;
      }
    };

    window.addEventListener('keydown', (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const mapped = mapCode(e.code);
      if (mapped) {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
          e.preventDefault();
        }
        this.keyState.add(mapped);
      }
    }, { passive: false });

    window.addEventListener('keyup', (e) => {
      const mapped = mapCode(e.code);
      if (mapped) this.keyState.delete(mapped);
    });

    window.addEventListener('blur', () => {
      this.keyState.clear();
      this.clearTouch();
    });
  }

  bindTouchControls(containerEl) {
    if (!containerEl) return;
    this.touchContainer = containerEl;
    const buttons = containerEl.querySelectorAll('[data-btn]');
    const activePointers = new Map();

    const recomputeTouch = () => {
      Object.keys(this.touchKeys).forEach((k) => { this.touchKeys[k] = false; });
      for (const btnName of activePointers.values()) {
        this.touchKeys[btnName] = true;
      }
    };

    buttons.forEach((btn) => {
      const name = btn.getAttribute('data-btn');
      const press = (e) => {
        e.preventDefault();
        btn.classList.add('pressed');
        activePointers.set(e.pointerId, name);
        recomputeTouch();
      };
      const release = (e) => {
        e.preventDefault();
        btn.classList.remove('pressed');
        activePointers.delete(e.pointerId);
        recomputeTouch();
      };
      btn.addEventListener('pointerdown', press, { passive: false });
      btn.addEventListener('pointerup', release, { passive: false });
      btn.addEventListener('pointercancel', release, { passive: false });
      btn.addEventListener('pointerleave', (e) => {
        if (activePointers.has(e.pointerId)) release(e);
      }, { passive: false });
    });

    window.addEventListener('touchstart', () => {
      this.isTouchDevice = true;
      this.updateTouchVisibility();
    }, { once: true, passive: true });

    this.updateTouchVisibility();
  }

  setControlScheme(scheme) {
    this.controlScheme = scheme === 'kart' ? 'kart' : 'platformer';
    if (!this.touchContainer) return;
    this.touchContainer.classList.toggle('kart-scheme', this.controlScheme === 'kart');

    // Update touch button labels dynamically for Platformer vs Mario Kart!
    const btnY = this.touchContainer.querySelector('.btn-y small');
    const btnB = this.touchContainer.querySelector('.btn-b small');
    const btnA = this.touchContainer.querySelector('.btn-a small');
    const btnX = this.touchContainer.querySelector('.btn-x small');
    if (this.controlScheme === 'kart') {
      if (btnY) btnY.textContent = 'ÍTEM / DRIFT';
      if (btnB) btnB.textContent = 'ACELERAR';
      if (btnA) btnA.textContent = 'FRENO';
      if (btnX) btnX.textContent = 'ÍTEM';
    } else {
      if (btnY) btnY.textContent = 'CORRER/LENGUA';
      if (btnB) btnB.textContent = 'SALTAR';
      if (btnA) btnA.textContent = 'ENTRAR';
      if (btnX) btnX.textContent = 'BAJAR YOSHI';
    }
  }

  setTouchMode(mode) {
    this.touchMode = mode;
    this.updateTouchVisibility();
  }

  updateTouchVisibility(showForGame = true) {
    if (!this.touchContainer) return;
    const shouldShow =
      showForGame &&
      (this.touchMode === 'always' || (this.touchMode === 'auto' && this.isTouchDevice));
    this.touchContainer.classList.toggle('hidden', !shouldShow);
  }

  clearTouch() {
    Object.keys(this.touchKeys).forEach((k) => { this.touchKeys[k] = false; });
  }

  poll() {
    this.prev = { ...this.keys };
    this.keys.left = this.keyState.has('left') || this.touchKeys.left;
    this.keys.right = this.keyState.has('right') || this.touchKeys.right;
    this.keys.up = this.keyState.has('up') || this.touchKeys.up;
    this.keys.down = this.keyState.has('down') || this.touchKeys.down;
    this.keys.jump = this.keyState.has('jump') || this.touchKeys.jump;
    this.keys.run = this.keyState.has('run') || this.touchKeys.run;
    this.keys.action = this.keyState.has('action') || this.touchKeys.action;
    this.keys.dismount = this.keyState.has('dismount') || this.touchKeys.dismount;
    this.keys.pause = this.keyState.has('pause');
  }

  justPressed(key) {
    return !!this.keys[key] && !this.prev[key];
  }

  isDown(key) {
    return !!this.keys[key];
  }
}
