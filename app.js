const uploadInput = document.getElementById('upload');
const viewfinder = document.getElementById('viewfinder');
const liveVideo = document.getElementById('live-video');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const placeholder = document.getElementById('placeholder');
const saveBtn = document.getElementById('save-btn');
const presetButtons = document.querySelectorAll('.preset-chip');
const screenFlashOverlay = document.getElementById('screen-flash-overlay');

// Επαναχρησιμοποιούμενοι βοηθητικοί καμβάδες για γρηγορότερο rendering χωρίς allocation overhead
const workCanvas = document.createElement('canvas');
const workCtx = workCanvas.getContext('2d', { willReadFrequently: true });
const clarityCanvas = document.createElement('canvas');
const clarityCtx = clarityCanvas.getContext('2d');
const bloomCanvas = document.createElement('canvas');
const bloomCtx = bloomCanvas.getContext('2d');
const thumbCanvas = document.createElement('canvas');
thumbCanvas.width = 96;
thumbCanvas.height = 96;
const thumbCtx = thumbCanvas.getContext('2d');

// Batch UI
const batchBar = document.getElementById('batch-bar');
const batchInfo = document.getElementById('batch-info');
const batchCounter = document.getElementById('batch-counter');
const thumbStrip = document.getElementById('thumb-strip');
const prevPhotoBtn = document.getElementById('prev-photo-btn');
const nextPhotoBtn = document.getElementById('next-photo-btn');
const clearBatchBtn = document.getElementById('clear-batch-btn');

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

// Orientation & Crop controls
const orientButtons = document.querySelectorAll('.orient-btn');
const cropZoomSlider = document.getElementById('crop-zoom');
const cropPanXSlider = document.getElementById('crop-pan-x');
const cropPanYSlider = document.getElementById('crop-pan-y');
const resetCropBtn = document.getElementById('reset-crop-btn');

const valZoom = document.getElementById('val-zoom');
const valPanX = document.getElementById('val-pan-x');
const valPanY = document.getElementById('val-pan-y');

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

let photoQueue = [];
let activeQueueIndex = -1;
let lastVideoBlob = null;

let mediaStream = null;
let facingMode = 'environment';
let captureMode = 'photo';
const FLASH_MODES = ['OFF', 'SCREEN', 'BOOST'];
let flashIndex = 0;

let mediaRecorder = null;
let recordedChunks = [];
let isRecording = false;
let recordStartTime = 0;
let timerInterval = null;

let orientationMode = 'landscape';
let cropState = {
  zoom: 1.0,
  panX: 0,
  panY: 0
};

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
  },

  summer_sun: {
    themeClass: 'theme-summer',
    brand: 'SUMMER',
    model: 'SUNLIT DIGICAM // GOLDEN HOUR',
    spec: '7.1MP SUN',
    lens: 'SUN LENS 3x 5.8-17.4mm GOLDEN',
    mode: 'SUN · WARM GOLD',
    exposure: 11,
    contrast: 116,
    clarity: 8,
    saturation: 132,
    warmth: 28,
    bloom: 34,
    noise: 12,
    shadowTint: [8, 2, -6],
    vignette: 0.24,
    jpegQuality: 0.76
  },
  kodak_gold: {
    themeClass: 'theme-kodak-gold',
    brand: 'KODAK GOLD',
    model: 'GOLD 200 // NIGHT FLASH FILM',
    spec: '35MM · ISO 200',
    lens: 'KODAK FILM LENS 38mm · WARM HALATION',
    mode: 'GOLD · NIGHT FILM',
    exposure: 4,
    contrast: 112,
    clarity: -10,
    saturation: 122,
    warmth: 30,
    bloom: 42,
    noise: 42,
    shadowTint: [16, 6, -12],
    vignette: 0.72,
    jpegQuality: 0.73
  },
  coral_glow: {
    themeClass: 'theme-coral-glow',
    brand: 'CORAL GLOW',
    model: 'STUDIO PORTRAIT // SOFT HALO',
    spec: 'GLOW · CORAL',
    lens: 'PORTRAIT LENS 50mm · SOFT DIFFUSION',
    mode: 'CORAL · GLOW 80',
    exposure: 9,
    contrast: 108,
    clarity: -8,
    saturation: 112,
    warmth: 22,
    bloom: 76,
    noise: 14,
    shadowTint: [12, 5, -4],
    vignette: 0.28,
    jpegQuality: 0.76
  },
  nyc_city: {
    themeClass: 'theme-nyc-city',
    brand: 'NYC CITY',
    model: 'MANHATTAN // STREET 35MM',
    spec: 'URBAN · CRISP',
    lens: 'CITY WIDE 28mm f/2.8 · STEEL TONE',
    mode: 'METRO · DAY/NIGHT',
    exposure: 2,
    contrast: 124,
    clarity: 32,
    saturation: 108,
    warmth: -12,
    bloom: 28,
    noise: 20,
    shadowTint: [-8, 2, 10],
    vignette: 0.36,
    jpegQuality: 0.75
  }
};

let activePresetKey = 'canon_sd1000';
let settings = { ...CAMERA_PRESETS.canon_sd1000 };

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

function getActiveItem() {
  if (activeQueueIndex >= 0 && activeQueueIndex < photoQueue.length) {
    return photoQueue[activeQueueIndex];
  }
  return null;
}

function getEffectiveDimensions(bitmap) {
  let usePortrait = orientationMode === 'portrait';
  if (orientationMode === 'auto' && bitmap) {
    usePortrait = bitmap.height > bitmap.width;
  }
  return usePortrait
    ? { width: 1200, height: 1600, isPortrait: true }
    : { width: 1600, height: 1200, isPortrait: false };
}

function syncViewfinderFrame(bitmap) {
  const { isPortrait } = getEffectiveDimensions(bitmap);
  viewfinder.classList.toggle('portrait-frame', isPortrait);
}

function makeThumbnail(bitmap) {
  thumbCtx.clearRect(0, 0, 96, 96);
  thumbCtx.drawImage(bitmap, 0, 0, 96, 96);
  return thumbCanvas.toDataURL('image/jpeg', 0.7);
}

async function addFilesToQueue(fileList) {
  const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
  if (!files.length) return;

  stopLiveCamera(false);
  lastVideoBlob = null;

  const firstNewIndex = photoQueue.length;
  const loadedBitmaps = await Promise.all(files.map((f) => createImageBitmap(f)));

  for (let i = 0; i < files.length; i++) {
    const bitmap = loadedBitmaps[i];
    const thumbUrl = makeThumbnail(bitmap);
    photoQueue.push({
      bitmap,
      thumbUrl,
      name: files[i].name.replace(/\.[^/.]+$/, '') || 'DIGI'
    });
  }

  activeQueueIndex = firstNewIndex;
  placeholder.style.display = 'none';
  canvas.style.display = 'block';
  saveBtn.disabled = false;

  renderBatchUI();
  renderCurrentPhoto();
}

function renderBatchUI() {
  if (photoQueue.length === 0) {
    batchBar.hidden = true;
    batchCounter.hidden = true;
    thumbStrip.innerHTML = '';
    return;
  }

  batchBar.hidden = false;
  batchCounter.hidden = false;
  batchCounter.textContent = `${activeQueueIndex + 1}/${photoQueue.length}`;
  batchInfo.textContent = `Ουρά: ${photoQueue.length} ${photoQueue.length === 1 ? 'φωτό' : 'φωτό'}`;

  thumbStrip.innerHTML = '';
  photoQueue.forEach((item, idx) => {
    const img = document.createElement('img');
    img.src = item.thumbUrl;
    img.alt = item.name;
    img.className = `thumb-item ${idx === activeQueueIndex ? 'active' : ''}`;
    img.addEventListener('click', () => {
      activeQueueIndex = idx;
      renderBatchUI();
      renderCurrentPhoto();
    });
    thumbStrip.appendChild(img);
  });
}

prevPhotoBtn.addEventListener('click', () => {
  if (!photoQueue.length) return;
  activeQueueIndex = (activeQueueIndex - 1 + photoQueue.length) % photoQueue.length;
  renderBatchUI();
  renderCurrentPhoto();
});

nextPhotoBtn.addEventListener('click', () => {
  if (!photoQueue.length) return;
  activeQueueIndex = (activeQueueIndex + 1) % photoQueue.length;
  renderBatchUI();
  renderCurrentPhoto();
});

clearBatchBtn.addEventListener('click', () => {
  photoQueue = [];
  activeQueueIndex = -1;
  canvas.style.display = 'none';
  placeholder.style.display = 'block';
  placeholder.textContent = 'Πάτα «Live Κάμερα» ή «Φωτογραφίες» για λήψη';
  saveBtn.disabled = !lastVideoBlob;
  renderBatchUI();
});

function triggerScreenFlash() {
  screenFlashOverlay.classList.add('active');
  setTimeout(() => {
    screenFlashOverlay.classList.remove('active');
  }, 190);
}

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

async function startLiveCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    alert('Η live κάμερα απαιτεί HTTPS ή υποστηριζόμενο browser.');
    return;
  }

  stopLiveCamera(false);
  syncViewfinderFrame(null);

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

  if (restoreCanvas && getActiveItem()) {
    canvas.style.display = 'block';
  } else if (restoreCanvas && !getActiveItem()) {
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

  workCanvas.width = liveVideo.videoWidth;
  workCanvas.height = liveVideo.videoHeight;
  workCtx.save();
  if (facingMode === 'user') {
    workCtx.translate(workCanvas.width, 0);
    workCtx.scale(-1, 1);
  }
  workCtx.drawImage(liveVideo, 0, 0, workCanvas.width, workCanvas.height);
  workCtx.restore();

  const blob = await new Promise((resolve) => workCanvas.toBlob(resolve, 'image/jpeg', 0.92));
  stopLiveCamera(false);

  if (blob) {
    const bitmap = await createImageBitmap(blob);
    lastVideoBlob = null;
    photoQueue.push({
      bitmap,
      thumbUrl: makeThumbnail(bitmap),
      name: `SNAP_${photoQueue.length + 1}`
    });
    activeQueueIndex = photoQueue.length - 1;
    canvas.style.display = 'block';
    saveBtn.disabled = false;
    renderBatchUI();
    renderCurrentPhoto({ flashBoost: currentFlash === 'BOOST' });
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
    photoQueue = [];
    activeQueueIndex = -1;
    renderBatchUI();
    saveBtn.disabled = false;
    stopLiveCamera(false);
    placeholder.style.display = 'block';
    placeholder.textContent = 'Το βίντεο είναι έτοιμο! Πάτα «Save» για να το σώσεις.';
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
  } else if (!isRecording) {
    startVideoRecording();
  } else {
    stopVideoRecording();
  }
});

liveCamBtn.addEventListener('click', startLiveCamera);

flipBtn.addEventListener('click', () => {
  if (isRecording) return;
  facingMode = facingMode === 'environment' ? 'user' : 'environment';
  startLiveCamera();
});

stopCamBtn.addEventListener('click', () => stopLiveCamera(true));

orientButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    orientationMode = btn.dataset.orient;
    orientButtons.forEach((b) => b.classList.toggle('active', b === btn));
    const active = getActiveItem();
    syncViewfinderFrame(active ? active.bitmap : null);
    renderCurrentPhoto();
  });
});

function syncCropLabels() {
  valZoom.textContent = `${cropState.zoom.toFixed(1)}x`;
  valPanX.textContent = `${Math.round(cropState.panX * 100)}%`;
  valPanY.textContent = `${Math.round(cropState.panY * 100)}%`;
}

[cropZoomSlider, cropPanXSlider, cropPanYSlider].forEach((slider) => {
  slider.addEventListener('input', () => {
    cropState.zoom = Number(cropZoomSlider.value) / 100;
    cropState.panX = Number(cropPanXSlider.value) / 100;
    cropState.panY = Number(cropPanYSlider.value) / 100;
    syncCropLabels();
    renderCurrentPhoto();
  });
});

resetCropBtn.addEventListener('click', () => {
  cropState = { zoom: 1.0, panX: 0, panY: 0 };
  cropZoomSlider.value = 100;
  cropPanXSlider.value = 0;
  cropPanYSlider.value = 0;
  syncCropLabels();
  renderCurrentPhoto();
});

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
  renderCurrentPhoto();
}

presetButtons.forEach((btn) => {
  btn.addEventListener('click', () => selectCamera(btn.dataset.preset));
});

Object.keys(sliders).forEach((key) => {
  sliders[key].addEventListener('input', () => {
    settings[key] = Number(sliders[key].value);
    settings.mode = 'MANUAL · CUSTOM';
    updateUI();
    renderCurrentPhoto();
  });
});

dateCheckbox.addEventListener('input', () => {
  renderCurrentPhoto();
});

uploadInput.addEventListener('change', async (e) => {
  await addFilesToQueue(e.target.files);
  e.target.value = '';
});

function renderBitmapToCanvas(bitmap, targetCanvas, options = {}) {
  if (!bitmap) return;

  const tCtx = targetCanvas.getContext('2d', { willReadFrequently: true });
  const flashBoost = Boolean(options.flashBoost);
  const effectiveExposure = settings.exposure + (flashBoost ? 14 : 0);
  const effectiveContrast = settings.contrast + (flashBoost ? 10 : 0);
  const effectiveBloom = Math.min(100, settings.bloom + (flashBoost ? 22 : 0));

  const { width: targetW, height: targetH } = getEffectiveDimensions(bitmap);
  targetCanvas.width = targetW;
  targetCanvas.height = targetH;

  const srcRatio = bitmap.width / bitmap.height;
  const dstRatio = targetW / targetH;
  let baseW = bitmap.width;
  let baseH = bitmap.height;

  if (srcRatio > dstRatio) {
    baseW = bitmap.height * dstRatio;
  } else {
    baseH = bitmap.width / dstRatio;
  }

  const sWidth = baseW / cropState.zoom;
  const sHeight = baseH / cropState.zoom;

  const maxOffsetX = Math.max(0, (bitmap.width - sWidth) / 2);
  const maxOffsetY = Math.max(0, (bitmap.height - sHeight) / 2);

  const sx = (bitmap.width - sWidth) / 2 + cropState.panX * maxOffsetX;
  const sy = (bitmap.height - sHeight) / 2 + cropState.panY * maxOffsetY;

  const brightnessPct = 100 + effectiveExposure;
  tCtx.filter = `brightness(${brightnessPct}%) contrast(${effectiveContrast}%) saturate(${settings.saturation}%)`;
  tCtx.drawImage(bitmap, sx, sy, sWidth, sHeight, 0, 0, targetW, targetH);
  tCtx.filter = 'none';

  if (settings.clarity !== 0) {
    clarityCanvas.width = targetW;
    clarityCanvas.height = targetH;
    clarityCtx.filter = 'blur(8px)';
    clarityCtx.drawImage(targetCanvas, 0, 0);

    tCtx.save();
    tCtx.globalAlpha = Math.min(Math.abs(settings.clarity) / 100, 0.45);
    tCtx.globalCompositeOperation = settings.clarity > 0 ? 'overlay' : 'soft-light';
    tCtx.drawImage(clarityCanvas, 0, 0);
    tCtx.restore();
  }

  const imgData = tCtx.getImageData(0, 0, targetW, targetH);
  const data = imgData.data;
  const warmthShift = settings.warmth * 0.55;
  const noiseStrength = settings.noise * 0.65;
  const [stR, stG, stB] = settings.shadowTint || [0, 0, 0];

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const shadowWeight = Math.pow(1 - lum, 1.8);

    let nr = r + warmthShift + stR * shadowWeight;
    let ng = g + stG * shadowWeight;
    let nb = b - warmthShift + stB * shadowWeight;

    if (noiseStrength > 0) {
      const nScale = noiseStrength * (0.35 + shadowWeight * 0.9);
      nr += (Math.random() - 0.5) * nScale;
      ng += (Math.random() - 0.5) * nScale * 0.85;
      nb += (Math.random() - 0.5) * nScale * 1.1;
    }

    data[i] = nr;
    data[i + 1] = ng;
    data[i + 2] = nb;
  }
  tCtx.putImageData(imgData, 0, 0);

  const bloomAmount = effectiveBloom / 100;
  if (bloomAmount > 0) {
    bloomCanvas.width = targetW;
    bloomCanvas.height = targetH;
    bloomCtx.filter = 'brightness(128%) contrast(165%) blur(18px)';
    bloomCtx.drawImage(targetCanvas, 0, 0);

    tCtx.save();
    tCtx.globalAlpha = bloomAmount * 0.62;
    tCtx.globalCompositeOperation = 'screen';
    tCtx.drawImage(bloomCanvas, 0, 0);
    tCtx.restore();
  }

  const maxDim = Math.max(targetW, targetH);
  const gradient = tCtx.createRadialGradient(
    targetW / 2, targetH / 2, maxDim * 0.34,
    targetW / 2, targetH / 2, maxDim * 0.76
  );
  gradient.addColorStop(0, 'rgba(0,0,0,0)');
  gradient.addColorStop(1, `rgba(0,0,0,${settings.vignette || 0.32})`);
  tCtx.fillStyle = gradient;
  tCtx.fillRect(0, 0, targetW, targetH);

  if (dateCheckbox.checked) {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const stamp = `'${yy}  ${mm}  ${dd}`;

    tCtx.save();
    tCtx.font = 'bold 42px "Courier New", monospace';
    tCtx.fillStyle = '#ff6a00';
    tCtx.shadowColor = '#ff2a00';
    tCtx.shadowBlur = 10;
    tCtx.textAlign = 'right';
    tCtx.fillText(stamp, targetW - 55, targetH - 45);
    tCtx.restore();
  }
}

function renderCurrentPhoto(options = {}) {
  const active = getActiveItem();
  if (!active) return;
  syncViewfinderFrame(active.bitmap);
  renderBitmapToCanvas(active.bitmap, canvas, options);
}

function canvasToBlobAsync(targetCanvas, quality) {
  return new Promise((resolve) => {
    targetCanvas.toBlob((blob) => resolve(blob), 'image/jpeg', quality);
  });
}

async function exportFiles(files) {
  if (!files.length) return;

  if (navigator.canShare && navigator.canShare({ files })) {
    try {
      await navigator.share({ files });
      return;
    } catch (err) {
      if (err.name === 'AbortError') return;
    }
  }

  for (const file of files) {
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    URL.revokeObjectURL(url);
    await new Promise((r) => setTimeout(r, 120));
  }
}

saveBtn.addEventListener('click', async () => {
  if (lastVideoBlob) {
    const ext = lastVideoBlob.type.includes('webm') ? 'webm' : 'mp4';
    const videoFile = new File([lastVideoBlob], `${settings.brand}_${Date.now()}.${ext}`, {
      type: lastVideoBlob.type
    });
    await exportFiles([videoFile]);
    return;
  }

  if (!photoQueue.length) return;

  saveBtn.disabled = true;
  const originalLabel = saveBtn.textContent;

  try {
    if (photoQueue.length === 1) {
      const item = photoQueue[0];
      renderBitmapToCanvas(item.bitmap, workCanvas);
      const blob = await canvasToBlobAsync(workCanvas, settings.jpegQuality || 0.74);
      if (blob) {
        const file = new File([blob], `${settings.brand}_${item.name}.jpg`, { type: 'image/jpeg' });
        await exportFiles([file]);
      }
    } else {
      const exportedFiles = [];
      for (let i = 0; i < photoQueue.length; i++) {
        saveBtn.textContent = `Save ${i + 1}/${photoQueue.length}...`;
        const item = photoQueue[i];
        renderBitmapToCanvas(item.bitmap, workCanvas);
        const blob = await canvasToBlobAsync(workCanvas, settings.jpegQuality || 0.74);
        if (blob) {
          exportedFiles.push(
            new File([blob], `${settings.brand}_${String(i + 1).padStart(2, '0')}_${item.name}.jpg`, {
              type: 'image/jpeg'
            })
          );
        }
      }
      await exportFiles(exportedFiles);
    }
  } finally {
    saveBtn.textContent = originalLabel;
    saveBtn.disabled = false;
  }
});

syncCropLabels();
updateUI();