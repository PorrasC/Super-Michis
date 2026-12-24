// 100% Synthetic Web Audio API Chiptune Engine v2.0 (SNES / SMW + Yoshi + Mario Kart)

const NOTE_FREQ = {};
(function buildNotes() {
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  for (let oct = 1; oct <= 7; oct++) {
    for (let i = 0; i < 12; i++) {
      const midi = (oct + 1) * 12 + i;
      NOTE_FREQ[`${names[i]}${oct}`] = 440 * Math.pow(2, (midi - 69) / 12);
    }
  }
})();

function freq(note) {
  if (!note || note === '-') return 0;
  return NOTE_FREQ[note] || 0;
}

const TRACKS = {
  overworld: {
    bpm: 132,
    swing: 0.08,
    leadType: 'triangle',
    harmonyType: 'square',
    bassType: 'triangle',
    lead: [
      'C5','E5','G5','A5', 'G5','-','E5','G5', 'A5','G5','E5','C5', 'D5','-','G4','-',
      'C5','E5','G5','C6', 'B5','A5','G5','E5', 'F5','A5','G5','E5', 'D5','-','C5','-'
    ],
    harmony: [
      'E4','-','G4','-', 'C5','-','G4','-', 'F4','-','A4','-', 'G4','-','B4','-',
      'E4','-','G4','-', 'E5','-','C5','-', 'A4','-','C5','-', 'G4','-','E4','-'
    ],
    bass: [
      'C3','-','G3','-', 'C3','-','G3','-', 'F3','-','C4','-', 'G3','-','D3','-',
      'C3','-','G3','-', 'A2','-','E3','-', 'F3','-','G3','-', 'C3','-','G2','-'
    ]
  },
  meadow: {
    bpm: 152,
    swing: 0.06,
    leadType: 'square',
    harmonyType: 'triangle',
    bassType: 'triangle',
    lead: [
      'E5','G5','C6','-', 'A5','G5','E5','D5', 'C5','D5','E5','G5', 'A5','-','G5','-',
      'F5','A5','C6','A5', 'G5','E5','C5','E5', 'D5','F5','E5','D5', 'C5','-','-','-'
    ],
    harmony: [
      'C5','-','E5','-', 'F5','-','C5','-', 'G4','-','C5','-', 'F5','-','E5','-',
      'A4','-','F5','-', 'E5','-','G4','-', 'B4','-','G4','-', 'E4','-','G4','-'
    ],
    bass: [
      'C3','G3','C3','G3', 'F3','C4','C3','G3', 'C3','G3','E3','C3', 'F3','C4','G3','D3',
      'F3','C4','F3','C4', 'C3','G3','C3','G3', 'G3','D3','G3','B2', 'C3','G3','C3','-'
    ]
  },
  cave: {
    bpm: 136,
    swing: 0.0,
    leadType: 'triangle',
    harmonyType: 'square',
    bassType: 'sawtooth',
    lead: [
      'A4','-','C5','E5', 'A5','-','G5','E5', 'D5','-','F5','A5', 'G#5','-','E5','-',
      'A4','-','C5','E5', 'G5','F5','E5','D5', 'C5','B4','A4','G#4', 'A4','-','-','-'
    ],
    harmony: [
      '-','E4','-','A4', '-','C5','-','A4', '-','A4','-','D5', '-','B4','-','G#4',
      '-','E4','-','A4', '-','B4','-','G#4', '-','E4','-','E4', '-','E4','-','-'
    ],
    bass: [
      'A2','A3','A2','-', 'A2','A3','G2','-', 'D3','D4','D3','-', 'E3','E4','E3','-',
      'A2','A3','A2','-', 'G2','G3','F2','-', 'E2','E3','E2','G#2', 'A2','E3','A2','-'
    ]
  },
  beach: {
    bpm: 146,
    swing: 0.1,
    leadType: 'triangle',
    harmonyType: 'square',
    bassType: 'triangle',
    lead: [
      'G5','B5','D6','-', 'C6','B5','A5','G5', 'E5','G5','A5','B5', 'A5','-','G5','-',
      'C6','B5','A5','G5', 'F#5','A5','D6','-', 'B5','A5','G5','F#5', 'G5','-','-','-'
    ],
    harmony: [
      'D5','-','G5','-', 'E5','-','C5','-', 'C5','-','E5','-', 'D5','-','B4','-',
      'E5','-','G5','-', 'D5','-','F#5','-', 'G5','-','D5','-', 'B4','-','D5','-'
    ],
    bass: [
      'G3','-','D3','G3', 'C3','-','G3','C3', 'A2','-','E3','A2', 'D3','-','A3','D3',
      'C3','-','G3','C3', 'D3','-','A3','D3', 'G3','-','D3','B2', 'G2','-','D3','-'
    ]
  },
  snow: {
    bpm: 140,
    swing: 0.04,
    leadType: 'sine',
    harmonyType: 'triangle',
    bassType: 'triangle',
    lead: [
      'E6','D6','C6','G5', 'A5','C6','B5','-', 'D6','C6','B5','G5', 'E5','G5','C6','-',
      'F6','E6','D6','C6', 'B5','A5','G5','-', 'A5','B5','C6','D6', 'C6','-','-','-'
    ],
    harmony: [
      'G5','-','E5','-', 'F5','-','D5','-', 'G5','-','D5','-', 'C5','-','E5','-',
      'A5','-','F5','-', 'D5','-','B4','-', 'F5','-','G5','-', 'E5','-','G5','-'
    ],
    bass: [
      'C3','G3','E3','G3', 'F3','C4','G3','D3', 'G3','D3','B2','G2', 'C3','G3','E3','C3',
      'F3','C4','A3','F3', 'G3','D3','B2','G2', 'F3','G3','G2','B2', 'C3','G3','C3','-'
    ]
  },
  star: {
    bpm: 158,
    swing: 0.05,
    leadType: 'square',
    harmonyType: 'sine',
    bassType: 'triangle',
    lead: [
      'C6','G5','E5','G5', 'B5','G5','D5','G5', 'A5','E5','C5','E5', 'G5','D5','B4','D5',
      'F5','A5','C6','E6', 'D6','C6','B5','A5', 'G5','A5','B5','D6', 'C6','-','-','-'
    ],
    harmony: [
      'E5','C5','G4','C5', 'D5','B4','G4','B4', 'C5','A4','E4','A4', 'B4','G4','D4','G4',
      'A4','C5','F5','A5', 'G5','F5','E5','D5', 'B4','D5','G5','B5', 'E5','-','-','-'
    ],
    bass: [
      'C3','C4','G3','C4', 'G2','G3','D3','G3', 'A2','A3','E3','A3', 'E2','E3','B2','E3',
      'F2','F3','C3','F3', 'G2','G3','D3','G3', 'G2','B2','D3','G3', 'C3','G3','C3','-'
    ]
  },
  kart: {
    bpm: 172,
    swing: 0.0,
    leadType: 'square',
    harmonyType: 'sawtooth',
    bassType: 'square',
    lead: [
      'C5','E5','G5','C6', 'B5','G5','A5','-', 'F5','A5','C6','A5', 'G5','E5','D5','-',
      'E5','G5','C6','D6', 'E6','D6','C6','A5', 'G5','A5','B5','D6', 'C6','-','G5','-'
    ],
    harmony: [
      'G4','-','C5','-', 'D5','-','B4','-', 'A4','-','F5','-', 'E5','-','B4','-',
      'C5','-','E5','-', 'G5','-','F5','-', 'D5','-','G5','-', 'E5','-','-' ,'G4'
    ],
    bass: [
      'C3','C3','G3','C3', 'G2','G2','D3','G2', 'F2','F2','C3','F2', 'C3','C3','G2','B2',
      'C3','C3','E3','G3', 'A2','A2','F2','F2', 'G2','G2','G3','B2', 'C3','G3','C3','-'
    ]
  },
  castle: {
    bpm: 158,
    swing: 0.0,
    leadType: 'sawtooth',
    harmonyType: 'square',
    bassType: 'square',
    lead: [
      'D5','F5','E5','D5', 'C#5','E5','A4','-', 'D5','F5','A5','G5', 'F5','E5','D5','-',
      'A#4','D5','F5','A#5', 'A5','G5','F5','E5', 'D5','C#5','D5','F5', 'E5','-','A4','-'
    ],
    harmony: [
      'A4','-','A4','-', 'G4','-','E4','-', 'A4','-','D5','-', 'A4','-','F4','-',
      'F4','-','A#4','-', 'C#5','-','A4','-', 'F4','-','A4','-', 'G4','-','E4','-'
    ],
    bass: [
      'D2','D3','D2','D3', 'A2','A3','A2','A3', 'D2','D3','F2','G2', 'A2','G2','F2','E2',
      'A#2','A#3','A#2','A#3', 'A2','A3','G2','A2', 'D2','D3','F2','D2', 'A2','E3','A2','-'
    ]
  },
  boss: {
    bpm: 174,
    swing: 0.0,
    leadType: 'sawtooth',
    harmonyType: 'square',
    bassType: 'sawtooth',
    lead: [
      'E5','E5','G5','E5', 'A#5','A5','G5','E5', 'D5','D5','F5','D5', 'G5','F5','E5','D5',
      'E5','G5','B5','A#5', 'A5','G5','E5','D5', 'C5','D5','E5','G5', 'B5','-','E5','-'
    ],
    harmony: [
      'B4','-','E5','-', 'G5','-','E5','-', 'A4','-','D5','-', 'F5','-','D5','-',
      'B4','-','E5','-', 'G5','-','B4','-', 'G4','-','C5','-', 'F#4','-','B4','-'
    ],
    bass: [
      'E2','E3','E2','E3', 'E2','G2','A#2','B2', 'D2','D3','D2','D3', 'D2','F2','G2','A2',
      'E2','E3','G2','G3', 'A2','A3','G2','E2', 'C2','C3','D2','D3', 'B1','B2','B1','-'
    ]
  }
};

export class RetroAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.currentTrack = null;
    this.stepIndex = 0;
    this.timerId = null;
    this.noiseBuffer = null;
    this.engineOsc = null;
    this.engineGain = null;
    this.driftSrc = null;
    this.driftGain = null;

    try {
      this.muted = localStorage.getItem('super_michis_muted') === '1';
    } catch {
      this.muted = false;
    }
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.7;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.24;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.52;
      this.sfxGain.connect(this.masterGain);

      const sr = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sr * 0.5, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  unlock() {
    if (this.ensureContext() && this.currentTrack && !this.timerId) {
      this._startSequencer();
    }
  }

  setMuted(muted) {
    this.muted = !!muted;
    try {
      localStorage.setItem('super_michis_muted', this.muted ? '1' : '0');
    } catch {}
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.7, this.ctx.currentTime, 0.02);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    if (!this.muted) this.playSfx('menu');
    return this.muted;
  }

  playMusic(trackName) {
    if (!TRACKS[trackName]) {
      this.stopMusic();
      return;
    }
    if (this.currentTrack === trackName && this.timerId) return;
    this.currentTrack = trackName;
    this.stepIndex = 0;
    if (this.ensureContext()) this._startSequencer();
  }

  stopMusic() {
    this.currentTrack = null;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  _startSequencer() {
    if (this.timerId) clearTimeout(this.timerId);
    const tick = () => {
      if (!this.currentTrack || !TRACKS[this.currentTrack]) {
        this.timerId = null;
        return;
      }
      const track = TRACKS[this.currentTrack];
      const baseStepMs = (60 / track.bpm / 2) * 1000;
      const isOdd = this.stepIndex % 2 === 1;
      const swingDelta = baseStepMs * (track.swing || 0) * (isOdd ? -1 : 1);
      const stepMs = Math.max(55, baseStepMs + swingDelta);

      if (this.ctx && this.ctx.state === 'running' && !this.muted) {
        const now = this.ctx.currentTime + 0.01;
        const dur = (stepMs / 1000) * 0.86;
        const idx = this.stepIndex % track.lead.length;

        const leadF = freq(track.lead[idx]);
        const harmF = freq(track.harmony[idx % track.harmony.length]);
        const bassF = freq(track.bass[idx % track.bass.length]);

        if (leadF > 0) this._tone(leadF, dur, track.leadType, 0.22, now, this.musicGain);
        if (harmF > 0) this._tone(harmF, dur * 0.75, track.harmonyType, 0.11, now, this.musicGain);
        if (bassF > 0) this._tone(bassF, dur * 0.9, track.bassType, 0.26, now, this.musicGain);

        if (idx % 4 === 0) this._kick(now, this.musicGain, 0.22);
        else if (idx % 4 === 2) this._hat(now, this.musicGain, 0.08, 0.04);
        else if (idx % 2 === 1) this._hat(now, this.musicGain, 0.035, 0.02);
      }

      this.stepIndex++;
      this.timerId = setTimeout(tick, stepMs);
    };
    tick();
  }

  _tone(frequency, duration, type, volume, startTime, dest, endFreq = null) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, startTime);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  _kick(startTime, dest, volume) {
    this._tone(135, 0.08, 'sine', volume, startTime, dest, 38);
  }

  _hat(startTime, dest, volume, duration) {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6000;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(startTime);
    src.stop(startTime + duration + 0.01);
  }

  _noiseBurst(startTime, duration, volume, filterFreq = 900) {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(startTime);
    src.stop(startTime + duration + 0.02);
  }

  // --- Continuous Retro Kart Engine Hum & Drift Screech ---
  startKartEngine() {
    if (!this.ensureContext() || this.engineOsc) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(58, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, now);
    gain.gain.setValueAtTime(0.0001, now);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    this.engineOsc = osc;
    this.engineGain = gain;

    // Looping drift screech noise node
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400, now);
      bp.Q.setValueAtTime(4.0, now);
      const dGain = this.ctx.createGain();
      dGain.gain.setValueAtTime(0.0001, now);
      src.connect(bp);
      bp.connect(dGain);
      dGain.connect(this.sfxGain);
      src.start(now);
      this.driftSrc = src;
      this.driftGain = dGain;
    }
  }

  updateKartEngine(speedNorm = 0, drifting = false, boosting = false) {
    if (!this.ctx || !this.engineOsc || !this.engineGain) return;
    const now = this.ctx.currentTime;
    const clamped = Math.max(0, Math.min(1.5, speedNorm));
    const targetFreq = 56 + clamped * 115 + (boosting ? 42 : 0);
    const targetVol = this.muted ? 0.0001 : 0.045 + Math.min(1, clamped) * 0.075;
    this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.06);
    this.engineGain.gain.setTargetAtTime(targetVol, now, 0.06);

    if (this.driftGain) {
      const dVol = !this.muted && drifting && clamped > 0.35 ? 0.095 : 0.0001;
      this.driftGain.gain.setTargetAtTime(dVol, now, 0.05);
    }
  }

  stopKartEngine() {
    if (this.engineOsc) {
      try { this.engineOsc.stop(); this.engineOsc.disconnect(); } catch {}
      this.engineOsc = null;
      this.engineGain = null;
    }
    if (this.driftSrc) {
      try { this.driftSrc.stop(); this.driftSrc.disconnect(); } catch {}
      this.driftSrc = null;
      this.driftGain = null;
    }
  }

  playSfx(name) {
    if (this.muted || !this.ensureContext()) return;
    const t = this.ctx.currentTime + 0.005;

    switch (name) {
      case 'jump':
        this._tone(260, 0.14, 'square', 0.25, t, this.sfxGain, 660);
        break;
      case 'bigJump':
        this._tone(190, 0.17, 'square', 0.28, t, this.sfxGain, 540);
        break;
      case 'coin':
        this._tone(988, 0.07, 'square', 0.24, t, this.sfxGain);
        this._tone(1319, 0.18, 'square', 0.24, t + 0.065, this.sfxGain);
        break;
      case 'fish':
        [523, 659, 784, 1047, 1319].forEach((f, i) => this._tone(f, 0.14, 'square', 0.24, t + i * 0.065, this.sfxGain));
        break;
      case 'block':
        this._tone(210, 0.08, 'triangle', 0.35, t, this.sfxGain, 110);
        break;
      case 'brick':
        this._noiseBurst(t, 0.12, 0.32, 1200);
        this._tone(180, 0.09, 'sawtooth', 0.24, t, this.sfxGain, 70);
        break;
      case 'powerupAppear':
        [330, 392, 494, 587, 659, 784].forEach((f, i) => this._tone(f, 0.08, 'triangle', 0.25, t + i * 0.045, this.sfxGain));
        break;
      case 'powerup':
        [392, 494, 587, 784, 988, 1175].forEach((f, i) => this._tone(f, 0.11, 'square', 0.25, t + i * 0.055, this.sfxGain));
        break;
      case '1up':
        [659, 784, 1319, 1047, 1175, 1568].forEach((f, i) => this._tone(f, 0.12, 'square', 0.26, t + i * 0.075, this.sfxGain));
        break;
      case 'stomp':
        this._tone(420, 0.08, 'square', 0.28, t, this.sfxGain, 160);
        this._tone(580, 0.09, 'triangle', 0.22, t + 0.04, this.sfxGain, 840);
        break;
      case 'spring':
        this._tone(220, 0.22, 'triangle', 0.32, t, this.sfxGain, 880);
        break;
      case 'fireball':
        this._tone(860, 0.09, 'sawtooth', 0.22, t, this.sfxGain, 260);
        break;
      case 'hurt':
        this._tone(420, 0.12, 'sawtooth', 0.28, t, this.sfxGain, 180);
        this._tone(240, 0.18, 'sawtooth', 0.26, t + 0.1, this.sfxGain, 90);
        break;
      case 'bubble':
        this._tone(340, 0.14, 'sine', 0.25, t, this.sfxGain, 760);
        break;
      case 'rescue':
        this._tone(587, 0.08, 'sine', 0.26, t, this.sfxGain, 988);
        this._tone(1047, 0.16, 'triangle', 0.26, t + 0.07, this.sfxGain);
        break;
      // --- Yoshi & Pipe & Secret SFX ---
      case 'yoshiHatch':
        this._tone(440, 0.09, 'triangle', 0.28, t, this.sfxGain, 880);
        this._tone(587, 0.14, 'sine', 0.3, t + 0.09, this.sfxGain, 1175);
        break;
      case 'yoshiMount':
        this._tone(392, 0.07, 'sine', 0.28, t, this.sfxGain, 784);
        this._tone(659, 0.12, 'triangle', 0.26, t + 0.06, this.sfxGain, 988);
        break;
      case 'yoshiTongue':
        this._tone(520, 0.08, 'triangle', 0.26, t, this.sfxGain, 920);
        break;
      case 'yoshiEat':
        this._tone(320, 0.07, 'sine', 0.28, t, this.sfxGain, 540);
        this._tone(540, 0.09, 'sine', 0.26, t + 0.07, this.sfxGain, 260);
        break;
      case 'yoshiRevive':
        [523, 659, 784, 1047].forEach((f, i) => this._tone(f, 0.12, 'sine', 0.26, t + i * 0.06, this.sfxGain));
        break;
      case 'pipe':
        for (let i = 0; i < 3; i++) {
          this._tone(320 - i * 45, 0.11, 'square', 0.24, t + i * 0.11, this.sfxGain, 140 - i * 20);
        }
        break;
      case 'key':
        [784, 988, 1175, 1568].forEach((f, i) => this._tone(f, 0.11, 'triangle', 0.25, t + i * 0.055, this.sfxGain));
        break;
      case 'secretExit':
        this.stopMusic();
        [523, 659, 784, 988, 1175, 1568].forEach((f, i) => this._tone(f, 0.22, 'square', 0.26, t + i * 0.1, this.sfxGain));
        break;
      // --- Mario Kart SFX ---
      case 'kartBeep':
        this._tone(440, 0.18, 'square', 0.28, t, this.sfxGain);
        break;
      case 'kartGo':
        this._tone(880, 0.36, 'square', 0.32, t, this.sfxGain, 1047);
        break;
      case 'kartBoost':
        this._tone(320, 0.25, 'sawtooth', 0.28, t, this.sfxGain, 960);
        break;
      case 'kartItem':
        [587, 784, 988, 1319].forEach((f, i) => this._tone(f, 0.06, 'square', 0.22, t + i * 0.04, this.sfxGain));
        break;
      case 'kartSpin':
        this._tone(620, 0.25, 'sawtooth', 0.28, t, this.sfxGain, 140);
        break;
      case 'kartCrash':
        this._noiseBurst(t, 0.14, 0.38, 420);
        this._tone(160, 0.12, 'sawtooth', 0.3, t, this.sfxGain, 55);
        break;
      case 'kartLap':
        [659, 880, 1175].forEach((f, i) => this._tone(f, 0.12, 'square', 0.26, t + i * 0.08, this.sfxGain));
        break;
      case 'bossHit':
        this._noiseBurst(t, 0.18, 0.4, 700);
        this._tone(280, 0.2, 'sawtooth', 0.32, t, this.sfxGain, 80);
        break;
      case 'bossDefeat':
        for (let i = 0; i < 6; i++) this._noiseBurst(t + i * 0.11, 0.16, 0.36, 500 + i * 160);
        [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this._tone(f, 0.2, 'square', 0.26, t + 0.55 + i * 0.09, this.sfxGain));
        break;
      case 'victory': {
        this.stopMusic();
        const notes = [['C5',0],['E5',0.11],['G5',0.22],['C6',0.34],['G5',0.5],['C6',0.64],['E6',0.8],['G6',0.96]];
        notes.forEach(([n, offset]) => {
          this._tone(freq(n), 0.24, 'square', 0.26, t + offset, this.sfxGain);
          this._tone(freq(n) / 2, 0.24, 'triangle', 0.18, t + offset, this.sfxGain);
        });
        break;
      }
      case 'gameover': {
        this.stopMusic();
        const notes = [['E5',0],['D#5',0.18],['D5',0.36],['C#5',0.54],['C5',0.74]];
        notes.forEach(([n, offset]) => this._tone(freq(n), 0.26, 'sawtooth', 0.24, t + offset, this.sfxGain));
        break;
      }
      case 'unlock':
        [440, 554, 659, 880].forEach((f, i) => this._tone(f, 0.14, 'triangle', 0.24, t + i * 0.08, this.sfxGain));
        break;
      case 'menu':
        this._tone(680, 0.055, 'square', 0.18, t, this.sfxGain, 920);
        break;
    }
  }
}
