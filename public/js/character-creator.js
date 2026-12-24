// Universal Custom Character Creator with Live Selfie Camera + Mobile File Fallback
// Crops face into a crisp feathered oval 96x96 transparent PNG/WebP base64 and persists in localStorage

const CUSTOM_CHAR_KEY = 'super_michis_custom_char_v2';

export function loadSavedCustomChar() {
  try {
    const raw = localStorage.getItem(CUSTOM_CHAR_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.avatarDataUrl === 'string' && parsed.avatarDataUrl.startsWith('data:image/')) {
      return {
        name: (parsed.name || 'Mi Michi').slice(0, 14),
        colorIdx: typeof parsed.colorIdx === 'number' ? parsed.colorIdx : 2,
        avatarDataUrl: parsed.avatarDataUrl
      };
    }
  } catch {}
  return null;
}

export function saveCustomChar(data) {
  try {
    localStorage.setItem(CUSTOM_CHAR_KEY, JSON.stringify(data));
  } catch {}
}

/**
 * Crops any HTMLVideoElement or HTMLImageElement into a clean 96x96 oval-masked
 * transparent face image, lightly compressed for fast Socket.IO transmission.
 */
export function cropFaceToTransparentDataUrl(source, mirror = false) {
  const size = 96;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const sw = source.videoWidth || source.naturalWidth || source.width || 256;
  const sh = source.videoHeight || source.naturalHeight || source.height || 256;

  // Center square crop focused slightly above vertical center (where the face sits)
  const side = Math.min(sw, sh) * 0.78;
  const sx = (sw - side) / 2;
  const sy = Math.max(0, (sh - side) / 2 - sh * 0.03);

  ctx.save();
  // Soft oval clip matching the camera guide
  ctx.beginPath();
  ctx.ellipse(size / 2, size / 2, size * 0.44, size * 0.47, 0, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (mirror) {
    ctx.translate(size, 0);
    ctx.scale(-1, 1);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(source, sx, sy, side, side, 0, 0, size, size);
  ctx.restore();

  // Gentle feathered transparent edge around the oval silhouette
  const imgData = ctx.getImageData(0, 0, size, size);
  const d = imgData.data;
  const cx = size / 2;
  const cy = size / 2;
  const rx = size * 0.43;
  const ry = size * 0.46;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const idx = (y * size + x) * 4;
      if (dist > 1.0) {
        d[idx + 3] = 0;
      } else if (dist > 0.87) {
        const fade = (1.0 - dist) / 0.13;
        d[idx + 3] = Math.round(d[idx + 3] * fade);
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);

  // Prefer lightweight WebP with alpha (supported on modern Chrome/Safari/Android), fallback PNG
  let out = '';
  try {
    out = c.toDataURL('image/webp', 0.82);
  } catch {}
  if (!out || !out.startsWith('data:image/webp')) {
    out = c.toDataURL('image/png');
  }
  return out;
}

export class CharacterCreatorModal {
  constructor(dom) {
    this.dom = dom;
    this.stream = null;
    this.avatarDataUrl = null;
    this.colorIdx = 2;
    this.onConfirm = null;

    this._bindEvents();
  }

  _bindEvents() {
    const {
      btnClose,
      btnStartCam,
      btnCapture,
      fileInput,
      btnSave,
      colorPicker
    } = this.dom;

    btnClose.addEventListener('click', () => this.close());

    btnStartCam.addEventListener('click', () => this.startCamera());

    btnCapture.addEventListener('click', () => {
      if (!this.stream || this.dom.video.readyState < 2) return;
      this.avatarDataUrl = cropFaceToTransparentDataUrl(this.dom.video, true);
      this._showPreview(this.avatarDataUrl);
      this.stopCamera();
    });

    fileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          this.avatarDataUrl = cropFaceToTransparentDataUrl(img, false);
          this._showPreview(this.avatarDataUrl);
          this.stopCamera();
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
      fileInput.value = '';
    });

    colorPicker.querySelectorAll('[data-creator-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.colorIdx = Number(btn.getAttribute('data-creator-color')) || 0;
        this._syncColorButtons();
      });
    });

    btnSave.addEventListener('click', () => {
      const name = this.dom.nameInput.value.trim().slice(0, 14) || 'Mi Michi';
      if (!this.avatarDataUrl) {
        this.dom.statusEl.textContent = 'Primero tómate una selfie o sube una foto de tu cara.';
        return;
      }
      const result = {
        name,
        colorIdx: this.colorIdx,
        avatarDataUrl: this.avatarDataUrl
      };
      saveCustomChar(result);
      this.close();
      if (this.onConfirm) this.onConfirm(result);
    });
  }

  _syncColorButtons() {
    this.dom.colorPicker.querySelectorAll('[data-creator-color]').forEach((btn) => {
      btn.classList.toggle('selected', Number(btn.getAttribute('data-creator-color')) === this.colorIdx);
    });
  }

  _showPreview(dataUrl) {
    this.dom.previewImg.src = dataUrl;
    this.dom.previewWrap.classList.remove('hidden');
    this.dom.cameraStage.classList.add('hidden');
    this.dom.statusEl.textContent = '¡Foto lista! Puedes guardarla o tomar otra.';
  }

  open(onConfirm) {
    this.onConfirm = onConfirm;
    const saved = loadSavedCustomChar();
    if (saved) {
      this.dom.nameInput.value = saved.name;
      this.colorIdx = saved.colorIdx;
      this.avatarDataUrl = saved.avatarDataUrl;
      this._showPreview(saved.avatarDataUrl);
    } else {
      this.dom.nameInput.value = '';
      this.colorIdx = 2;
      this.avatarDataUrl = null;
      this.dom.previewWrap.classList.add('hidden');
      this.dom.cameraStage.classList.remove('hidden');
      this.dom.statusEl.textContent = 'Activa la cámara o usa "Subir / Tomar Foto" desde tu celular.';
    }
    this._syncColorButtons();
    this.dom.modal.classList.remove('hidden');
  }

  async startCamera() {
    this.stopCamera();
    this.dom.previewWrap.classList.add('hidden');
    this.dom.cameraStage.classList.remove('hidden');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.dom.statusEl.textContent =
        'Tu navegador no permite cámara embebida aquí (HTTP). Usa el botón "📸 Subir / Cámara Móvil".';
      return;
    }

    try {
      this.dom.statusEl.textContent = 'Abriendo cámara...';
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 480 } },
        audio: false
      });
      this.dom.video.srcObject = this.stream;
      await this.dom.video.play();
      this.dom.btnCapture.disabled = false;
      this.dom.statusEl.textContent = 'Encuadra tu rostro dentro del óvalo y presiona "Capturar Selfie".';
    } catch (err) {
      this.dom.btnCapture.disabled = true;
      this.dom.statusEl.textContent =
        'No se pudo abrir la cámara en vivo (permiso o HTTP). Usa el botón "📸 Subir / Cámara Móvil".';
    }
  }

  stopCamera() {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    this.dom.video.srcObject = null;
    this.dom.btnCapture.disabled = true;
  }

  close() {
    this.stopCamera();
    this.dom.modal.classList.add('hidden');
  }
}
