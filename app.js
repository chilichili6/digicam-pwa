const uploadInput = document.getElementById('upload');
const liveVideo = document.getElementById('live-video');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const placeholder = document.getElementById('placeholder');
const saveBtn = document.getElementById('save-btn');
const presetButtons = document.querySelectorAll('.preset-chip');
const screenFlashOverlay = document.getElementById('screen-flash-overlay');

// Live camera & capture controls
const liveCamBtn = document.getElementById('live-cam-btn');
const livePanel = document.getElementById('live-panel');
const modePhotoBtn = document.getElementById('mode-photo-btn');
const modeVideoBtn = document.getElementById('mode-video-btn');
const flashBtn = document.getElementById('flash-btn');
const shutterBtn = document.getElementById('shutter-btn');
const flipBtn = document.getElementById('flip-btn');
const stopCamBtn = document.getElementById('stop-cam-btn');
const recDot = document.getElementById('rec-dot');
const recTimer = document.getElementById('rec-timer');

// Στοιχεία πλαισίου μηχανής
const chassis = document.getElementById('camera-chassis');
const camBrand = document.getElementById('cam-brand');
const camModel = document.getElementById('cam-model');
const camSpec = document.getElementById('cam-spec');
const lensInfo = document.getElementById('lens-info');
const modePill = document.getElementById('mode-pill');

// Sliders & Labels
const sliders = {
  exposure: document.getElementById('exposure'),
  contrast: document.getElementById('contrast'),
  clarity: document.getElementById('clarity'),
  saturation: document.getElementById('saturation'),
  warmth: document.getElementById('warmth'),
  bloom: document.getElementById('bloom'),
  noise: document.getElementById('noise')
};

const valLabels = {
  exposure: document.getElementById('val-exposure'),
  contrast: document.getElementById('val-contrast'),
  clarity: document.getElementById('val-clarity'),
  saturation: document.getElementById('val-saturation'),
  warmth: document.getElementById('val-warmth'),
  bloom: document.getElementById('val-bloom'),
  noise: document.getElementById('val-noise')
};

const dateCheckbox = document.getElementById('datestamp');

let currentBitmap = null;
let lastVideoBlob = null;
let mediaStream = null;
let facingMode = 'environment';
let captureMode = 'photo'; // 'photo' | 'video'
const FLASH_MODES = ['OFF', 'SCREEN', 'BOOST'];
let flashIndex = 0;

// Video recording state
let mediaRecorder = null;
let recordedChunks = [];
let isRecording = false;
let recordStartTime = 0;
let timerInterval = null;

// 7 Camera Profiles
const CAMERA_PRESETS = {
  canon_sd1000: {
    themeClass: 'theme-canon',
    brand: 'CANON',
    model: 'DIGITAL IXUS 70 // SD1000',
    spec: '7.1MP CCD',
    lens: 'CANON ZOOM LENS 3x 5.8-17.4mm 1:2.8-4.9',
    mode: 'AUTO · WARM CCD',
    exposure: 8,
    contrast: 114,
    clarity: 15,
    saturation: 118,
    warmth: 18,
    bloom: 32,
    noise: 16,
    shadowTint: [10, 4, -8],
    vignette: 0.30,
    jpegQuality: 0.76
  },
  sony_t9: {
    themeClass: 'theme-sony',
    brand: 'SONY',
    model: 'CYBER-SHOT DSC-T9',
    spec: '6.0MP SUPER HAD',
    lens: 'CARL ZEISS VARIO-TESSAR 3x 6.33-19.0mm',
    mode: 'PARTY · FLASH+',
    exposure: 4,
    contrast: 132,
    clarity: 28,
    saturation: 128,
    warmth: -10,
    bloom: 58,
    noise: 24,
    shadowTint: [-8, 6, 12],
    vignette: 0.38,
    jpegQuality: 0.71
  },
  fuji_f30: {
    themeClass: 'theme-fuji',
    brand: 'FUJIFILM',
    model: 'FINEPIX F30 // REAL PHOTO',
    spec: '6.3MP SUPER CCD HR',
    lens: 'FUJINON ZOOM LENS 3x f=8-24mm 1:2.8-5.0',
    mode: 'CHROME · LOW-LIGHT',
    exposure: 6,
    contrast: 108,
    clarity: 5,
    saturation: 134,
    warmth: 12,
    bloom: 38,
    noise: 10,
    shadowTint: [-4, 8, 4],
    vignette: 0.28,
    jpegQuality: 0.78
  },
  nikon_s200: {
    themeClass: 'theme-nikon',
    brand: 'NIKON',
    model: 'COOLPIX S200 // VR',
    spec: '7.1MP NIKKOR',
    lens: 'ZOOM-NIKKOR 3x 6.3-18.9mm 1:3.1-5.9',
    mode: 'DAYLIGHT · CRISP',
    exposure: 0,
    contrast: 122,
    clarity: 38,
    saturation: 110,
    warmth: -16,
    bloom: 20,
    noise: 20,
    shadowTint: [-6, 2, 10],
    vignette: 0.32,
    jpegQuality: 0.74
  },
  casio_z75: {
    themeClass: 'theme-casio',
    brand: 'CASIO',
    model: 'EXILIM EX-Z75',
    spec: '7.2MP ENGINE 2.0',
    lens: 'EXILIM OPTICAL 3x f=6.3-18.9mm',
    mode: 'SNAP · BRIGHT',
    exposure: 14,
    contrast: 124,
    clarity: 22,
    saturation: 124,
    warmth: 6,
    bloom: 44,
    noise: 30,
    shadowTint: [4, -4, 6],
    vignette: 0.42,
    jpegQuality: 0.68
  },
  olympus_710: {
    themeClass: 'theme-olympus',
    brand: 'OLYMPUS',
    model: 'STYLUS 710 // μ-710',
    spec: '7.1MP ALL-WEATHER',
    lens: 'OLYMPUS LENS 3x 6.7-20.1mm 1:3.3-5.0',
    mode: 'ESP · COOL CCD',
    exposure: 5,
    contrast: 120,
    clarity: 24,
    saturation: 116,
    warmth: -18,
    bloom: 28,
    noise: 18,
    shadowTint: [-10, 4, 14],
    vignette: 0.34,
    jpegQuality: 0.74
  },
  kodak_c330: {
    themeClass: 'theme-kodak',
    brand: 'KODAK',
    model: 'EASYSHARE C330',
    spec: '5.0MP KODAK COLOR',
    lens: 'KODAK RETINAR ASPH 3x 34-102mm',
    mode: 'COLOR · FLASH',
    exposure: 10,
    contrast: 118,
    clarity: 12,
    saturation: 132,
    warmth: 24,
    bloom: 36,
    noise: 26,
    shadowTint: [12, 2, -6],
    vignette: 0.36,
    jpegQuality: 0.72
  }
};

let activePresetKey = 'canon_sd1000';
let settings = { ...CAMERA_PRESETS.canon_sd1000 };

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// --- Helper: Trigger Screen Flash ---
function triggerScreenFlash() {
  screenFlashOverlay.classList.add('active');
  setTimeout(() => {
    screenFlashOverlay.classList.remove('active');
  }, 190);
}

// --- Video Timer Helpers ---
function formatElapsed(ms) {
  const totalSec = Math.floor(ms / 1000);
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function startTimer() {
  recordStartTime = Date.now();
  recTimer.textContent = '00:00';
  recTimer.hidden = false;
  recDot.classList.add('recording');
  shutterBtn.classList.add('recording');
  shutterBtn.textContent = 'Stop REC';

  timerInterval = setInterval(() => {
    recTimer.textContent = formatElapsed(Date.now() - recordStartTime);
  }, 250);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  recTimer.hidden = true;
  recDot.classList.remove('recording');
  shutterBtn.classList.remove('recording');
  shutterBtn.textContent = captureMode === 'video' ? 'Έναρξη REC' : 'Λήψη Φωτό';
}

// --- Live Camera Functions ---
async function startLiveCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    alert('Η live κάμερα απαιτεί HTTPS ή υποστηριζόμενο browser.');
    return;
  }

  stopLiveCamera(false);

  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: 1280 },
        height: { ideal: 960 }
      },
      audio: captureMode === 'video'
    });

    liveVideo.srcObject = mediaStream;
    liveVideo.classList.toggle('mirrored', facingMode === 'user');
    liveVideo.style.display = 'block';
    canvas.style.display = 'none';
    placeholder.style.display = 'none';
    livePanel.hidden = false;
    recDot.classList.add('live-rec');
    updateShutterLabel();
  } catch (err) {
    alert('Δεν δόθηκε πρόσβαση στην κάμερα ή δεν βρέθηκε κάμερα.');
  }
}

function stopLiveCamera(restoreCanvas = true) {
  if (isRecording && mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop();
  }
  isRecording = false;
  stopTimer();

  if (mediaStream) {
    mediaStream.getTracks().forEach((track) => track.stop());
    mediaStream = null;
  }
  liveVideo.srcObject = null;
  liveVideo.style.display = 'none';
  livePanel.hidden = true;
  recDot.classList.remove('live-rec');

  if (restoreCanvas && currentBitmap) {
    canvas.style.display = 'block';
  } else if (restoreCanvas && !currentBitmap) {
    placeholder.style.display = 'block';
  }
}

function updateShutterLabel() {
  if (isRecording) {
    shutterBtn.textContent = 'Stop REC';
    return;
  }
  shutterBtn.textContent = captureMode === 'video' ? 'Έναρξη REC' : 'Λήψη Φωτό';
}

async function capturePhotoFrame() {
  if (!mediaStream || !liveVideo.videoWidth) return;

  const currentFlash = FLASH_MODES[flashIndex];
  if (currentFlash === 'SCREEN') {
    triggerScreenFlash();
    await new Promise((r) => setTimeout(r, 110));
  }

  const snapCanvas = document.createElement('canvas');
  snapCanvas.width = liveVideo.videoWidth;
  snapCanvas.height = liveVideo.videoHeight;
  const sCtx = snapCanvas.getContext('2d');

  if (facingMode === 'user') {
    sCtx.translate(snapCanvas.width, 0);
    sCtx.scale(-1, 1);
  }
  sCtx.drawImage(liveVideo, 0, 0, snapCanvas.width, snapCanvas.height);

  const blob = await new Promise((resolve) => snapCanvas.toBlob(resolve, 'image/jpeg', 0.92));
  stopLiveCamera(false);

  if (blob) {
    lastVideoBlob = null;
    currentBitmap = await createImageBitmap(blob);
    canvas.style.display = 'block';
    saveBtn.disabled = false;
    renderImage({ flashBoost: currentFlash === 'BOOST' });
  }
}

function startVideoRecording() {
  if (!mediaStream || typeof MediaRecorder === 'undefined') {
    alert('Η εγγραφή βίντεο δεν υποστηρίζεται σε αυτόν τον browser.');
    return;
  }

  const currentFlash = FLASH_MODES[flashIndex];
  if (currentFlash === 'SCREEN') {
    screenFlashOverlay.style.opacity = '0.25';
  }

  recordedChunks = [];
  const mimeCandidates = [
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm'
  ];
  const selectedMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';

  try {
    mediaRecorder = selectedMime
      ? new MediaRecorder(mediaStream, { mimeType: selectedMime })
      : new MediaRecorder(mediaStream);
  } catch (e) {
    mediaRecorder = new MediaRecorder(mediaStream);
  }

  mediaRecorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      recordedChunks.push(event.data);
    }
  };

  mediaRecorder.onstop = () => {
    screenFlashOverlay.style.opacity = '';
    const blobType = mediaRecorder.mimeType || 'video/mp4';
    lastVideoBlob = new Blob(recordedChunks, { type: blobType });
    currentBitmap = null;
    saveBtn.disabled = false;
    stopLiveCamera(false);
    placeholder.style.display = 'block';
    placeholder.textContent = 'Το βίντεο είναι έτοιμο! Πάτα «Αποθήκευση» για να το σώσεις.';
  };

  mediaRecorder.start(250);
  isRecording = true;
  startTimer();
}

function stopVideoRecording() {
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop();
  }
  isRecording = false;
  stopTimer();
}

// Mode & Flash buttons
modePhotoBtn.addEventListener('click', () => {
  if (isRecording) return;
  captureMode = 'photo';
  modePhotoBtn.classList.add('active');
  modeVideoBtn.classList.remove('active');
  updateShutterLabel();
});

modeVideoBtn.addEventListener('click', async () => {
  if (isRecording) return;
  captureMode = 'video';
  modeVideoBtn.classList.add('active');
  modePhotoBtn.classList.remove('active');
  updateShutterLabel();
  if (mediaStream) {
    await startLiveCamera();
  }
});

flashBtn.addEventListener('click', () => {
  flashIndex = (flashIndex + 1) % FLASH_MODES.length;
  const mode = FLASH_MODES[flashIndex];
  flashBtn.textContent = `FLASH: ${mode}`;
  flashBtn.classList.toggle('active-flash', mode !== 'OFF');
});

shutterBtn.addEventListener('click', () => {
  if (captureMode === 'photo') {
    capturePhotoFrame();
  } else {
    if (!isRecording) {
      startVideoRecording();
    } else {
      stopVideoRecording();
    }
  }
});

liveCamBtn.addEventListener('click', startLiveCamera);

flipBtn.addEventListener('click', () => {
  if (isRecording) return;
  facingMode = facingMode === 'environment' ? 'user' : 'environment';
  startLiveCamera();
});

stopCamBtn.addEventListener('click', () => stopLiveCamera(true));

// --- UI & Presets ---
function updateUI() {
  chassis.className = `camera-chassis ${settings.themeClass}`;
  camBrand.textContent = settings.brand;
  camModel.textContent = settings.model;
  camSpec.textContent = settings.spec;
  lensInfo.textContent = settings.lens;
  modePill.textContent = settings.mode;

  Object.keys(sliders).forEach((key) => {
    sliders[key].value = settings[key];
  });

  valLabels.exposure.textContent = (settings.exposure >= 0 ? '+' : '') + (settings.exposure / 20).toFixed(1);
  valLabels.contrast.textContent = settings.contrast;
  valLabels.clarity.textContent = (settings.clarity >= 0 ? '+' : '') + settings.clarity;
  valLabels.saturation.textContent = settings.saturation + '%';
  valLabels.warmth.textContent = (settings.warmth >= 0 ? '+' : '') + settings.warmth;
  valLabels.bloom.textContent = settings.bloom;
  valLabels.noise.textContent = settings.noise;

  presetButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.preset === activePresetKey);
  });
}

function selectCamera(key) {
  const preset = CAMERA_PRESETS[key];
  if (!preset) return;
  activePresetKey = key;
  settings = { ...preset };
  updateUI();
  if (currentBitmap) renderImage();
}

presetButtons.forEach((btn) => {
  btn.addEventListener('click', () => selectCamera(btn.dataset.preset));
});

Object.keys(sliders).forEach((key) => {
  sliders[key].addEventListener('input', () => {
    settings[key] = Number(sliders[key].value);
    settings.mode = 'MANUAL · CUSTOM';
    updateUI();
    if (currentBitmap) renderImage();
  });
});

dateCheckbox.addEventListener('input', () => {
  if (currentBitmap) renderImage();
});

uploadInput.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  stopLiveCamera(false);
  lastVideoBlob = null;
  currentBitmap = await createImageBitmap(file);
  placeholder.style.display = 'none';
  canvas.style.display = 'block';
  saveBtn.disabled = false;

  renderImage();
});

// --- Image Processing Pipeline ---
function renderImage(options = {}) {
  if (!currentBitmap) return;

  const flashBoost = Boolean(options.flashBoost);
  const effectiveExposure = settings.exposure + (flashBoost ? 14 : 0);
  const effectiveContrast = settings.contrast + (flashBoost ? 10 : 0);
  const effectiveBloom = Math.min(100, settings.bloom + (flashBoost ? 22 : 0));

  const targetW = 1600;
  const targetH = 1200;
  canvas.width = targetW;
  canvas.height = targetH;

  // 4:3 Center Crop
  const srcRatio = currentBitmap.width / currentBitmap.height;
  const dstRatio = targetW / targetH;
  let sx = 0, sy = 0, sWidth = currentBitmap.width, sHeight = currentBitmap.height;

  if (srcRatio > dstRatio) {
    sWidth = currentBitmap.height * dstRatio;
    sx = (currentBitmap.width - sWidth) / 2;
  } else {
    sHeight = currentBitmap.width / dstRatio;
    sy = (currentBitmap.height - sHeight) / 2;
  }

  // 1. Exposure, Contrast & Saturation
  const brightnessPct = 100 + effectiveExposure;
  ctx.filter = `brightness(${brightnessPct}%) contrast(${effectiveContrast}%) saturate(${settings.saturation}%)`;
  ctx.drawImage(currentBitmap, sx, sy, sWidth, sHeight, 0, 0, targetW, targetH);
  ctx.filter = 'none';

  // 2. Clarity
  if (settings.clarity !== 0) {
    const clarityCanvas = document.createElement('canvas');
    clarityCanvas.width = targetW;
    clarityCanvas.height = targetH;
    const cCtx = clarityCanvas.getContext('2d');
    cCtx.filter = 'blur(8px)';
    cCtx.drawImage(canvas, 0, 0);

    ctx.save();
    ctx.globalAlpha = Math.min(Math.abs(settings.clarity) / 100, 0.45);
    ctx.globalCompositeOperation = settings.clarity > 0 ? 'overlay' : 'soft-light';
    ctx.drawImage(clarityCanvas, 0, 0);
    ctx.restore();
  }

  // 3. Pixel-level Pass: Warmth, Shadow Tint & CCD Noise
  const imgData = ctx.getImageData(0, 0, targetW, targetH);
  const data = imgData.data;
  const warmthShift = settings.warmth * 0.55;
  const noiseStrength = settings.noise * 0.65;
  const [stR, stG, stB] = settings.shadowTint || [0, 0, 0];

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const shadowWeight = Math.pow(1 - lum, 1.8);

    r += warmthShift + stR * shadowWeight;
    g += stG * shadowWeight;
    b -= warmthShift - stB * shadowWeight;

    if (noiseStrength > 0) {
      const nScale = noiseStrength * (0.35 + shadowWeight * 0.9);
      r += (Math.random() - 0.5) * nScale;
      g += (Math.random() - 0.5) * nScale * 0.85;
      b += (Math.random() - 0.5) * nScale * 1.1;
    }

    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
  }
  ctx.putImageData(imgData, 0, 0);

  // 4. Highlight Bloom
  const bloomAmount = effectiveBloom / 100;
  if (bloomAmount > 0) {
    const bloomCanvas = document.createElement('canvas');
    bloomCanvas.width = targetW;
    bloomCanvas.height = targetH;
    const bCtx = bloomCanvas.getContext('2d');

    bCtx.filter = 'brightness(128%) contrast(165%) blur(18px)';
    bCtx.drawImage(canvas, 0, 0);

    ctx.save();
    ctx.globalAlpha = bloomAmount * 0.62;
    ctx.globalCompositeOperation = 'screen';
    ctx.drawImage(bloomCanvas, 0, 0);
    ctx.restore();
  }

  // 5. Lens Vignette
  const gradient = ctx.createRadialGradient(
    targetW / 2, targetH / 2, targetW * 0.34,
    targetW / 2, targetH / 2, targetW * 0.76
  );
  gradient.addColorStop(0, 'rgba(0,0,0,0)');
  gradient.addColorStop(1, `rgba(0,0,0,${settings.vignette || 0.32})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, targetW, targetH);

  // 6. Retro Date Stamp
  if (dateCheckbox.checked) {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const stamp = `'${yy}  ${mm}  ${dd}`;

    ctx.save();
    ctx.font = 'bold 42px "Courier New", monospace';
    ctx.fillStyle = '#ff6a00';
    ctx.shadowColor = '#ff2a00';
    ctx.shadowBlur = 10;
    ctx.textAlign = 'right';
    ctx.fillText(stamp, targetW - 55, targetH - 45);
    ctx.restore();
  }
}

// --- Export / Save (Photo or Video) ---
async function shareOrDownloadBlob(blob, filename) {
  const file = new File([blob], filename, { type: blob.type });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (err) {
      if (err.name === 'AbortError') return;
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

saveBtn.addEventListener('click', () => {
  if (lastVideoBlob) {
    const ext = lastVideoBlob.type.includes('webm') ? 'webm' : 'mp4';
    shareOrDownloadBlob(lastVideoBlob, `${settings.brand}_${Date.now()}.${ext}`);
    return;
  }

  if (!currentBitmap) return;
  canvas.toBlob((blob) => {
    if (!blob) return;
    shareOrDownloadBlob(blob, `${settings.brand}_${Date.now()}.jpg`);
  }, 'image/jpeg', settings.jpegQuality || 0.74);
});

updateUI();