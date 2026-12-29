/**
 * Lehra Studio UI Controller.
 * Connects taals/raags, Web Audio engine, circular avartan dial,
 * vibhag matra strip, tap tempo, keyboard shortcuts & localStorage state.
 */

import {
  SCALES,
  RAAGS,
  TAALS,
  SWARA_DISPLAY,
  buildBeatMap,
  getLehraPhrase,
  getLayaName,
} from './taals.js';
import { LehraAudioEngine } from './audio-engine.js';

const STORAGE_KEY = 'lehra-studio-prefs-v1';

const DEFAULT_PREFS = {
  taalId: 'teental',
  raagId: 'bhairavi',
  scaleId: 'C#3',
  instrument: 'harmonium',
  droneTuning: 7,
  fineCents: 0,
  bpm: 140,
  theme: 'dark',
  showSwara: true,
  showBol: true,
  lehraEnabled: true,
  droneEnabled: true,
  clickEnabled: true,
  volLehra: 78,
  volDrone: 36,
  volClick: 45,
  volReverb: 25,
  volMaster: 85,
  autoAccelEnabled: false,
  accelStep: 5,
  accelEvery: 4,
  accelTarget: 220,
  customBaseBpm: 120,
};

const prefs = loadPrefs();
let activeTaal = TAALS.find((t) => t.id === prefs.taalId) || TAALS[0];
let activeRaag = RAAGS.find((r) => r.id === prefs.raagId) || RAAGS[0];
let activeScale = SCALES.find((s) => s.id === prefs.scaleId) || SCALES[1];
let currentBeatIndex = 0;

// Session timer
let sessionStartMs = 0;
let sessionElapsedMs = 0;
let sessionInterval = null;

// Tap tempo state
let tapTimes = [];

// DOM refs
const $ = (id) => document.getElementById(id);

const els = {
  activeTaalName: $('activeTaalName'),
  activeTaalDev: $('activeTaalDev'),
  activeTaalMeta: $('activeTaalMeta'),
  activeTaalUsage: $('activeTaalUsage'),
  avartanCount: $('avartanCount'),
  sessionTimer: $('sessionTimer'),

  samGlowCircle: $('samGlowCircle'),
  progressArc: $('progressArc'),
  vibhagTicks: $('vibhagTicks'),
  beatNodes: $('beatNodes'),
  centerBadge: $('centerBadge'),
  centerMatra: $('centerMatra'),
  centerSwara: $('centerSwara'),
  centerBol: $('centerBol'),

  matraStrip: $('matraStrip'),
  showSwaraToggle: $('showSwaraToggle'),
  showBolToggle: $('showBolToggle'),

  playBtn: $('playBtn'),
  playBtnText: $('playBtnText'),
  resetBtn: $('resetBtn'),
  tapBtn: $('tapBtn'),

  bpmInput: $('bpmInput'),
  bpmSlider: $('bpmSlider'),
  layaBadge: $('layaBadge'),

  taalGrid: $('taalGrid'),
  raagSelect: $('raagSelect'),
  raagMood: $('raagMood'),
  instrumentSelect: $('instrumentSelect'),
  scaleSelect: $('scaleSelect'),
  droneTuningSelect: $('droneTuningSelect'),
  fineTuneSlider: $('fineTuneSlider'),
  fineTuneVal: $('fineTuneVal'),

  toggleLehra: $('toggleLehra'),
  toggleDrone: $('toggleDrone'),
  toggleClick: $('toggleClick'),
  volLehra: $('volLehra'),
  volDrone: $('volDrone'),
  volClick: $('volClick'),
  volReverb: $('volReverb'),
  volMaster: $('volMaster'),

  autoAccelToggle: $('autoAccelToggle'),
  accelStep: $('accelStep'),
  accelEvery: $('accelEvery'),
  accelTarget: $('accelTarget'),

  customPanel: $('customPanel'),
  customDrop: $('customDrop'),
  customFileInput: $('customFileInput'),
  browseCustomBtn: $('browseCustomBtn'),
  customFileName: $('customFileName'),
  customBaseBpm: $('customBaseBpm'),
  customRateText: $('customRateText'),

  themeToggle: $('themeToggle'),
  themeColorMeta: $('themeColorMeta'),
  shortcutsBtn: $('shortcutsBtn'),
  shortcutsModal: $('shortcutsModal'),
  closeShortcutsBtn: $('closeShortcutsBtn'),

  dockMatra: $('dockMatra'),
  dockTaal: $('dockTaal'),
  dockSwara: $('dockSwara'),
  dockBpm: $('dockBpm'),
  dockPlayBtn: $('dockPlayBtn'),
};

// Mobile Screen Wake Lock handle
let wakeLock = null;

const engine = new LehraAudioEngine({
  onBeat: ({ beatIndex, swara, avartan, beatMeta, reset }) => {
    currentBeatIndex = beatIndex;
    els.avartanCount.textContent = String(avartan);
    highlightBeat(beatIndex, beatMeta, swara, !reset);
  },
  onCycle: (cycle) => {
    els.avartanCount.textContent = String(cycle);
  },
  onBpmAutoChange: (newBpm) => {
    prefs.bpm = newBpm;
    syncBpmUI(newBpm);
    savePrefs();
  },
  onCustomState: ({ loaded, name, duration }) => {
    if (loaded) {
      els.customFileName.textContent = `${name} (${formatTime(duration * 1000)})`;
      updateCustomRateDisplay();
    }
  },
});

/* ================= Persistence ================= */
function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function savePrefs() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {}
}

/* ================= Initialization ================= */
function init() {
  applyTheme(prefs.theme);
  populateSelectors();
  renderTaalButtons();
  applyInitialPrefsToControls();
  applyPrefsToEngine();
  rebuildTaalVisuals();
  bindEvents();
}

function populateSelectors() {
  els.raagSelect.innerHTML = RAAGS.map(
    (r) => `<option value="${r.id}">${r.name}</option>`
  ).join('');

  els.scaleSelect.innerHTML = SCALES.map(
    (s) => `<option value="${s.id}">${s.label}</option>`
  ).join('');
}

function renderTaalButtons() {
  els.taalGrid.innerHTML = TAALS.map(
    (t) => `
      <button type="button" class="taal-btn${t.id === activeTaal.id ? ' active' : ''}" data-taal="${t.id}">
        <span class="taal-btn-name">${t.name}</span>
        <span class="taal-btn-beats">${t.beats}</span>
      </button>
    `
  ).join('');
}

function applyInitialPrefsToControls() {
  els.raagSelect.value = activeRaag.id;
  els.raagMood.textContent = activeRaag.mood;
  els.scaleSelect.value = activeScale.id;
  els.instrumentSelect.value = prefs.instrument;
  els.droneTuningSelect.value = String(prefs.droneTuning);
  els.fineTuneSlider.value = String(prefs.fineCents);
  els.fineTuneVal.textContent = `${prefs.fineCents >= 0 ? '+' : ''}${prefs.fineCents} ¢`;

  els.showSwaraToggle.checked = prefs.showSwara;
  els.showBolToggle.checked = prefs.showBol;
  document.body.classList.toggle('hide-swara', !prefs.showSwara);
  document.body.classList.toggle('hide-bol', !prefs.showBol);

  els.toggleLehra.checked = prefs.lehraEnabled;
  els.toggleDrone.checked = prefs.droneEnabled;
  els.toggleClick.checked = prefs.clickEnabled;
  els.volLehra.value = String(prefs.volLehra);
  els.volDrone.value = String(prefs.volDrone);
  els.volClick.value = String(prefs.volClick);
  els.volReverb.value = String(prefs.volReverb);
  els.volMaster.value = String(prefs.volMaster);

  els.autoAccelToggle.checked = prefs.autoAccelEnabled;
  els.accelStep.value = String(prefs.accelStep);
  els.accelEvery.value = String(prefs.accelEvery);
  els.accelTarget.value = String(prefs.accelTarget);

  els.customBaseBpm.value = String(prefs.customBaseBpm);
  syncBpmUI(prefs.bpm);
}

function applyPrefsToEngine() {
  engine.setTaalAndRaag(activeTaal, activeRaag);
  engine.setScale(activeScale.freq, prefs.fineCents);
  engine.setInstrument(prefs.instrument);
  engine.setDroneTuning(prefs.droneTuning);
  engine.setBpm(prefs.bpm);
  engine.setToggle('lehra', prefs.lehraEnabled);
  engine.setToggle('drone', prefs.droneEnabled);
  engine.setToggle('click', prefs.clickEnabled);
  engine.setVolume('lehra', prefs.volLehra / 100);
  engine.setVolume('drone', prefs.volDrone / 100);
  engine.setVolume('click', prefs.volClick / 100);
  engine.setVolume('reverb', prefs.volReverb / 100);
  engine.setVolume('master', prefs.volMaster / 100);
  engine.setAutoAccel({
    enabled: prefs.autoAccelEnabled,
    stepBpm: prefs.accelStep,
    everyCycles: prefs.accelEvery,
    targetBpm: prefs.accelTarget,
  });
  engine.setCustomBaseBpm(prefs.customBaseBpm);
}

/* ================= Visualizers ================= */
function rebuildTaalVisuals() {
  const beatMap = buildBeatMap(activeTaal);
  const phrase = getLehraPhrase(activeRaag, activeTaal);

  els.activeTaalName.textContent = activeTaal.name;
  els.activeTaalDev.textContent = activeTaal.devanagari;
  els.activeTaalMeta.textContent = `${activeTaal.beats} matras · ${activeTaal.vibhags.join('|')}`;
  els.activeTaalUsage.textContent = activeTaal.usage;

  // Highlight active taal button
  els.taalGrid.querySelectorAll('.taal-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.taal === activeTaal.id);
  });

  renderDialNodes(beatMap);
  renderMatraStrip(beatMap, phrase);

  if (currentBeatIndex >= beatMap.length) currentBeatIndex = 0;
  highlightBeat(currentBeatIndex, beatMap[currentBeatIndex], phrase[currentBeatIndex], false);
}

function renderDialNodes(beatMap) {
  const cx = 180;
  const cy = 180;
  const radius = 136;
  const total = beatMap.length;

  let ticksHtml = '';
  let nodesHtml = '';

  beatMap.forEach((b, i) => {
    const angleDeg = (i / total) * 360 - 90;
    const rad = (angleDeg * Math.PI) / 180;
    const x = cx + radius * Math.cos(rad);
    const y = cy + radius * Math.sin(rad);

    // Outer subtle vibhag divider tick
    if (b.isVibhagStart) {
      const ix = cx + (radius - 18) * Math.cos(rad);
      const iy = cy + (radius - 18) * Math.sin(rad);
      const ox = cx + (radius + 18) * Math.cos(rad);
      const oy = cy + (radius + 18) * Math.sin(rad);
      ticksHtml += `<line x1="${ix.toFixed(1)}" y1="${iy.toFixed(1)}" x2="${ox.toFixed(1)}" y2="${oy.toFixed(1)}" stroke="var(--border-strong)" stroke-width="2" />`;
    }

    const rNode = b.isSam ? 16 : b.type === 'tali' || b.type === 'khali' ? 13 : 10;
    const fill =
      b.type === 'sam'
        ? 'var(--sam)'
        : b.type === 'tali'
        ? 'var(--tali)'
        : b.type === 'khali'
        ? 'var(--surface)'
        : 'var(--surface-2)';
    const stroke =
      b.type === 'khali'
        ? 'var(--khali)'
        : b.type === 'sam'
        ? 'var(--sam)'
        : b.type === 'tali'
        ? 'var(--tali)'
        : 'var(--border-strong)';
    const textColor =
      b.type === 'sam'
        ? '#ffffff'
        : b.type === 'tali'
        ? 'var(--accent-ink)'
        : b.type === 'khali'
        ? 'var(--khali)'
        : 'var(--text-muted)';

    nodesHtml += `
      <g data-node="${i}">
        <circle class="beat-node-circle" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rNode}"
          fill="${fill}" stroke="${stroke}" stroke-width="${b.type === 'khali' ? 2.5 : 1.6}" data-beat="${i}" />
        <text class="beat-node-text" x="${x.toFixed(1)}" y="${y.toFixed(1)}" fill="${textColor}">${b.matra}</text>
      </g>
    `;
  });

  els.vibhagTicks.innerHTML = ticksHtml;
  els.beatNodes.innerHTML = nodesHtml;
}

function renderMatraStrip(beatMap, phrase) {
  const groups = [];
  beatMap.forEach((b, i) => {
    if (!groups[b.vibhagIndex]) groups[b.vibhagIndex] = [];
    groups[b.vibhagIndex].push({ ...b, swara: phrase[i] });
  });

  els.matraStrip.innerHTML = groups
    .map((group) => {
      const cells = group
        .map((b) => {
          const typeClass =
            b.type === 'sam' ? 'is-sam' : b.type === 'tali' ? 'is-tali' : b.type === 'khali' ? 'is-khali' : '';
          const swaraTxt = SWARA_DISPLAY[b.swara] || b.swara || '';
          return `
            <div class="matra-cell ${typeClass}" data-cell="${b.index}" title="Matra ${b.matra} — ${b.bol}">
              <span class="m-mark">${b.vibhagLabel}</span>
              <span class="m-num">${b.matra}</span>
              <span class="m-swara">${swaraTxt}</span>
              <span class="m-bol">${b.bol}</span>
            </div>
          `;
        })
        .join('');
      return `<div class="vibhag-group">${cells}</div>`;
    })
    .join('');
}

function highlightBeat(beatIndex, meta, swara, flashGlow) {
  const total = activeTaal.beats;

  // Center readout
  const swaraText = SWARA_DISPLAY[swara] || swara || '—';
  const bolText = meta ? meta.bol : '';
  els.centerMatra.textContent = String(beatIndex + 1);
  els.centerSwara.textContent = swaraText;
  els.centerBol.textContent = bolText;

  const type = meta ? meta.type : 'beat';
  els.centerBadge.className = `center-badge ${type}`;
  if (type === 'sam') els.centerBadge.textContent = 'SAM · X';
  else if (type === 'khali') els.centerBadge.textContent = meta.isSam ? 'SAM / KHALI · 0' : 'KHALI · 0';
  else if (type === 'tali') els.centerBadge.textContent = `TALI · ${meta.vibhagLabel}`;
  else els.centerBadge.textContent = `MATRA ${beatIndex + 1} / ${total}`;

  els.centerMatra.classList.toggle('pulse-sam', type === 'sam');

  // Mobile sticky dock readout
  if (els.dockMatra) {
    els.dockMatra.textContent = String(beatIndex + 1);
    els.dockMatra.className = `dock-matra mono is-${type}`;
    els.dockTaal.textContent = activeTaal.name;
    els.dockSwara.textContent = bolText ? `${swaraText} · ${bolText}` : swaraText;
  }

  // Circular dial progress arc
  updateProgressArc(beatIndex, total);

  // Highlight active node on SVG dial
  els.beatNodes.querySelectorAll('.beat-node-circle').forEach((el) => {
    const idx = Number(el.dataset.beat);
    el.classList.toggle('active', idx === beatIndex);
  });

  // Highlight active cell in matra strip
  els.matraStrip.querySelectorAll('.matra-cell').forEach((el) => {
    el.classList.toggle('active', Number(el.dataset.cell) === beatIndex);
  });

  // Gentle Sam glow burst
  if (flashGlow && meta && meta.isSam) {
    els.samGlowCircle.style.opacity = '1';
    setTimeout(() => {
      els.samGlowCircle.style.opacity = '0';
    }, 240);
  }
}

function updateProgressArc(beatIndex, total) {
  if (beatIndex === 0) {
    els.progressArc.setAttribute('d', '');
    return;
  }
  const cx = 180;
  const cy = 180;
  const r = 136;
  const startAngle = -90;
  const endAngle = startAngle + (beatIndex / total) * 360;
  const startRad = (startAngle * Math.PI) / 180;
  const endRad = (endAngle * Math.PI) / 180;

  const x1 = cx + r * Math.cos(startRad);
  const y1 = cy + r * Math.sin(startRad);
  const x2 = cx + r * Math.cos(endRad);
  const y2 = cy + r * Math.sin(endRad);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;

  const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  els.progressArc.setAttribute('d', d);
}

/* ================= Playback & BPM ================= */
async function requestWakeLock() {
  if (!('wakeLock' in navigator) || wakeLock) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => {
      wakeLock = null;
    });
  } catch {}
}

function releaseWakeLock() {
  if (!wakeLock) return;
  try {
    wakeLock.release();
  } catch {}
  wakeLock = null;
}

function togglePlay() {
  if (engine.isPlaying) {
    engine.stop();
    els.playBtn.classList.remove('playing');
    els.dockPlayBtn?.classList.remove('playing');
    els.playBtnText.textContent = 'Start Lehra';
    stopSessionTimer();
    releaseWakeLock();
  } else {
    engine.start();
    els.playBtn.classList.add('playing');
    els.dockPlayBtn?.classList.add('playing');
    els.playBtnText.textContent = 'Stop Lehra';
    startSessionTimer();
    requestWakeLock();
  }
}

function setBpm(bpm) {
  const clamped = Math.max(20, Math.min(360, Math.round(Number(bpm) || 120)));
  prefs.bpm = clamped;
  engine.setBpm(clamped);
  syncBpmUI(clamped);
  updateCustomRateDisplay();
  savePrefs();
}

function syncBpmUI(bpm) {
  els.bpmInput.value = String(bpm);
  els.bpmSlider.value = String(bpm);
  els.layaBadge.textContent = getLayaName(bpm);
  if (els.dockBpm) els.dockBpm.textContent = String(bpm);
}

function updateCustomRateDisplay() {
  const ratio = prefs.bpm / (prefs.customBaseBpm || 120);
  els.customRateText.textContent = `${Math.max(0.25, Math.min(4.0, ratio)).toFixed(2)}×`;
}

function handleTapTempo() {
  const now = performance.now();
  if (tapTimes.length > 0 && now - tapTimes[tapTimes.length - 1] > 2200) {
    tapTimes = [];
  }
  tapTimes.push(now);
  if (tapTimes.length > 6) tapTimes.shift();
  if (tapTimes.length >= 2) {
    let sum = 0;
    for (let i = 1; i < tapTimes.length; i++) {
      sum += tapTimes[i] - tapTimes[i - 1];
    }
    const avgMs = sum / (tapTimes.length - 1);
    setBpm(60000 / avgMs);
  }
}

/* ================= Session Timer ================= */
function startSessionTimer() {
  sessionStartMs = performance.now();
  if (sessionInterval) clearInterval(sessionInterval);
  sessionInterval = setInterval(() => {
    const total = sessionElapsedMs + (performance.now() - sessionStartMs);
    els.sessionTimer.textContent = formatTime(total);
  }, 250);
}

function stopSessionTimer() {
  if (sessionInterval) {
    clearInterval(sessionInterval);
    sessionInterval = null;
  }
  if (sessionStartMs) {
    sessionElapsedMs += performance.now() - sessionStartMs;
    sessionStartMs = 0;
  }
}

function formatTime(ms) {
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/* ================= Theme ================= */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  prefs.theme = theme;
  if (els.themeColorMeta) {
    els.themeColorMeta.setAttribute('content', theme === 'dark' ? '#11100e' : '#f6f0e4');
  }
}

/* ================= Event Wiring ================= */
function bindEvents() {
  // Play / Reset / Tap
  els.playBtn.addEventListener('click', togglePlay);
  els.dockPlayBtn?.addEventListener('click', togglePlay);
  document.querySelectorAll('.dock-step-btn').forEach((btn) => {
    btn.addEventListener('click', () => setBpm(prefs.bpm + Number(btn.dataset.nudge)));
  });
  els.resetBtn.addEventListener('click', () => {
    sessionElapsedMs = 0;
    if (engine.isPlaying) sessionStartMs = performance.now();
    els.sessionTimer.textContent = '00:00';
    engine.resetToSam();
  });
  // Instant pointer response for Tap Tempo on mobile
  let lastTapPointerMs = 0;
  els.tapBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    lastTapPointerMs = performance.now();
    handleTapTempo();
  });
  els.tapBtn.addEventListener('click', () => {
    if (performance.now() - lastTapPointerMs > 300) {
      handleTapTempo();
    }
  });

  // Re-acquire Wake Lock when returning to tab while playing
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && engine.isPlaying) {
      requestWakeLock();
    }
  });

  // Mode Switch (Synth vs Custom Audio Loop)
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.mode;
      document.querySelectorAll('.mode-btn').forEach((b) => {
        const active = b.dataset.mode === mode;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      els.customPanel.hidden = mode !== 'custom';
      engine.setMode(mode);
    });
  });

  // Taal Selector
  els.taalGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.taal-btn');
    if (!btn) return;
    const found = TAALS.find((t) => t.id === btn.dataset.taal);
    if (!found) return;
    selectTaal(found);
  });

  // Clicking any beat on the dial or strip jumps to that beat
  els.beatNodes.addEventListener('click', (e) => {
    const idx = e.target.dataset?.beat;
    if (idx === undefined) return;
    jumpToBeat(Number(idx));
  });
  els.matraStrip.addEventListener('click', (e) => {
    const cell = e.target.closest('.matra-cell');
    if (!cell) return;
    jumpToBeat(Number(cell.dataset.cell));
  });

  // BPM controls
  els.bpmSlider.addEventListener('input', (e) => setBpm(e.target.value));
  els.bpmInput.addEventListener('change', (e) => setBpm(e.target.value));
  document.querySelectorAll('.nudge-btn').forEach((btn) => {
    btn.addEventListener('click', () => setBpm(prefs.bpm + Number(btn.dataset.nudge)));
  });
  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => setBpm(Number(btn.dataset.bpm)));
  });

  // Melody & Pitch
  els.raagSelect.addEventListener('change', (e) => {
    const found = RAAGS.find((r) => r.id === e.target.value);
    if (!found) return;
    activeRaag = found;
    prefs.raagId = found.id;
    els.raagMood.textContent = found.mood;
    engine.setTaalAndRaag(activeTaal, activeRaag);
    rebuildTaalVisuals();
    savePrefs();
  });

  els.instrumentSelect.addEventListener('change', (e) => {
    prefs.instrument = e.target.value;
    engine.setInstrument(prefs.instrument);
    savePrefs();
  });

  els.scaleSelect.addEventListener('change', (e) => {
    const found = SCALES.find((s) => s.id === e.target.value);
    if (!found) return;
    activeScale = found;
    prefs.scaleId = found.id;
    engine.setScale(found.freq, prefs.fineCents);
    savePrefs();
  });

  els.droneTuningSelect.addEventListener('change', (e) => {
    prefs.droneTuning = Number(e.target.value);
    engine.setDroneTuning(prefs.droneTuning);
    savePrefs();
  });

  els.fineTuneSlider.addEventListener('input', (e) => {
    prefs.fineCents = Number(e.target.value);
    els.fineTuneVal.textContent = `${prefs.fineCents >= 0 ? '+' : ''}${prefs.fineCents} ¢`;
    engine.setScale(activeScale.freq, prefs.fineCents);
    savePrefs();
  });

  // Display Toggles
  els.showSwaraToggle.addEventListener('change', (e) => {
    prefs.showSwara = e.target.checked;
    document.body.classList.toggle('hide-swara', !prefs.showSwara);
    savePrefs();
  });
  els.showBolToggle.addEventListener('change', (e) => {
    prefs.showBol = e.target.checked;
    document.body.classList.toggle('hide-bol', !prefs.showBol);
    savePrefs();
  });

  // Mixer
  const bindToggle = (el, key, ch) => {
    el.addEventListener('change', () => {
      prefs[key] = el.checked;
      engine.setToggle(ch, el.checked);
      savePrefs();
    });
  };
  bindToggle(els.toggleLehra, 'lehraEnabled', 'lehra');
  bindToggle(els.toggleDrone, 'droneEnabled', 'drone');
  bindToggle(els.toggleClick, 'clickEnabled', 'click');

  const bindVol = (el, key, ch) => {
    el.addEventListener('input', () => {
      prefs[key] = Number(el.value);
      engine.setVolume(ch, prefs[key] / 100);
      savePrefs();
    });
  };
  bindVol(els.volLehra, 'volLehra', 'lehra');
  bindVol(els.volDrone, 'volDrone', 'drone');
  bindVol(els.volClick, 'volClick', 'click');
  bindVol(els.volReverb, 'volReverb', 'reverb');
  bindVol(els.volMaster, 'volMaster', 'master');

  // Auto-accelerate
  const updateAccel = () => {
    prefs.autoAccelEnabled = els.autoAccelToggle.checked;
    prefs.accelStep = Math.max(1, Number(els.accelStep.value) || 5);
    prefs.accelEvery = Math.max(1, Number(els.accelEvery.value) || 4);
    prefs.accelTarget = Math.max(30, Math.min(360, Number(els.accelTarget.value) || 220));
    engine.setAutoAccel({
      enabled: prefs.autoAccelEnabled,
      stepBpm: prefs.accelStep,
      everyCycles: prefs.accelEvery,
      targetBpm: prefs.accelTarget,
    });
    savePrefs();
  };
  els.autoAccelToggle.addEventListener('change', updateAccel);
  els.accelStep.addEventListener('change', updateAccel);
  els.accelEvery.addEventListener('change', updateAccel);
  els.accelTarget.addEventListener('change', updateAccel);

  // Custom Audio Upload
  els.browseCustomBtn.addEventListener('click', () => els.customFileInput.click());
  els.customFileInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await engine.loadCustomFile(file);
    } catch {
      els.customFileName.textContent = 'Could not decode that audio file. Please try WAV/MP3/OGG.';
    }
  });
  els.customDrop.addEventListener('dragover', (e) => {
    e.preventDefault();
    els.customDrop.classList.add('dragover');
  });
  els.customDrop.addEventListener('dragleave', () => {
    els.customDrop.classList.remove('dragover');
  });
  els.customDrop.addEventListener('drop', async (e) => {
    e.preventDefault();
    els.customDrop.classList.remove('dragover');
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    try {
      await engine.loadCustomFile(file);
    } catch {
      els.customFileName.textContent = 'Could not decode that audio file. Please try WAV/MP3/OGG.';
    }
  });
  els.customBaseBpm.addEventListener('change', (e) => {
    prefs.customBaseBpm = Math.max(20, Math.min(360, Number(e.target.value) || 120));
    engine.setCustomBaseBpm(prefs.customBaseBpm);
    updateCustomRateDisplay();
    savePrefs();
  });

  // Theme toggle
  els.themeToggle.addEventListener('click', () => {
    applyTheme(prefs.theme === 'dark' ? 'light' : 'dark');
    savePrefs();
  });

  // Shortcuts Modal
  els.shortcutsBtn.addEventListener('click', () => (els.shortcutsModal.hidden = false));
  els.closeShortcutsBtn.addEventListener('click', () => (els.shortcutsModal.hidden = true));
  els.shortcutsModal.addEventListener('click', (e) => {
    if (e.target === els.shortcutsModal) els.shortcutsModal.hidden = true;
  });

  // Global Keyboard Shortcuts
  document.addEventListener('keydown', (e) => {
    const tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

    if (e.code === 'Space') {
      e.preventDefault();
      togglePlay();
    } else if (e.key === 'r' || e.key === 'R') {
      engine.resetToSam();
    } else if (e.key === 't' || e.key === 'T') {
      handleTapTempo();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setBpm(prefs.bpm + (e.shiftKey ? 5 : 1));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setBpm(prefs.bpm - (e.shiftKey ? 5 : 1));
    } else if (e.key === 'd' || e.key === 'D') {
      els.toggleDrone.checked = !els.toggleDrone.checked;
      els.toggleDrone.dispatchEvent(new Event('change'));
    } else if (e.key === 'm' || e.key === 'M') {
      els.toggleClick.checked = !els.toggleClick.checked;
      els.toggleClick.dispatchEvent(new Event('change'));
    } else if (e.key === 'l' || e.key === 'L') {
      applyTheme(prefs.theme === 'dark' ? 'light' : 'dark');
      savePrefs();
    } else if (e.key === '?') {
      els.shortcutsModal.hidden = !els.shortcutsModal.hidden;
    } else if (e.key === 'Escape') {
      els.shortcutsModal.hidden = true;
    } else if (/^[1-6]$/.test(e.key)) {
      const t = TAALS[Number(e.key) - 1];
      if (t) selectTaal(t);
    }
  });
}

function selectTaal(taal) {
  activeTaal = taal;
  prefs.taalId = taal.id;
  currentBeatIndex = 0;
  engine.setTaalAndRaag(activeTaal, activeRaag);
  engine.resetToSam();
  rebuildTaalVisuals();
  savePrefs();
}

function jumpToBeat(idx) {
  currentBeatIndex = idx;
  engine.currentBeat = idx;
  const beatMap = buildBeatMap(activeTaal);
  const phrase = getLehraPhrase(activeRaag, activeTaal);
  highlightBeat(idx, beatMap[idx], phrase[idx], true);
}

init();
