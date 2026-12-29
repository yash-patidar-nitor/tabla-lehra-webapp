/**
 * Sample-accurate Web Audio API Engine for Lehra Studio.
 * Features:
 * - Zero-drift lookahead scheduler for endless playback
 * - 4 expressive synthesized instruments: Harmonium, Sarangi, Sitar, Flute
 * - Rich Tanpura 4-string drone with Pa / Ma / Ni tuning
 * - Distinct Sam / Tali / Khali / regular Matra cue clicks
 * - Optional Riyaaz Auto-Accelerate (BPM ramp every N avartans)
 * - Custom local audio loop playback (.wav/.mp3/.ogg/.m4a)
 */

import { buildBeatMap, getLehraPhrase, swaraToFreq } from './taals.js';

export class LehraAudioEngine {
  constructor(callbacks = {}) {
    this.ctx = null;
    this.masterGain = null;
    this.lehraBus = null;
    this.clickBus = null;
    this.droneBus = null;
    this.reverbNode = null;
    this.reverbGain = null;
    this.customBus = null;

    this.callbacks = callbacks; // { onBeat, onCycle, onBpmAutoChange, onCustomState }

    // Playback state
    this.isPlaying = false;
    this.mode = 'synth'; // 'synth' | 'custom'
    this.bpm = 140;
    this.rootFreq = 138.59; // C#3 default
    this.fineCents = 0;
    this.instrument = 'harmonium';
    this.droneTuning = 7; // 7=Pa, 5=Ma, 11=Ni, 0=Sa
    this.droneEnabled = true;
    this.clickEnabled = true;
    this.lehraEnabled = true;

    // Volumes (0..1)
    this.volumes = {
      master: 0.85,
      lehra: 0.78,
      drone: 0.36,
      click: 0.45,
      reverb: 0.25,
    };

    // Taal / Raag state
    this.taal = null;
    this.raag = null;
    this.beatMap = [];
    this.phrase = [];

    // Scheduler internals
    this.currentBeat = 0;
    this.avartan = 0;
    this.nextNoteTime = 0;
    this.timerId = null;
    this.lookaheadMs = 25;
    this.scheduleAheadSec = 0.14;
    this.uiTimers = [];

    // Tanpura scheduler
    this.droneTimerId = null;
    this.droneNextTime = 0;
    this.droneStep = 0;

    // Auto-accelerate settings
    this.autoAccel = {
      enabled: false,
      stepBpm: 5,
      everyCycles: 4,
      targetBpm: 220,
    };

    // Custom audio file loop
    this.customBuffer = null;
    this.customSource = null;
    this.customName = '';
    this.customRate = 1.0;
    this.customLoopStart = 0;
    this.customLoopEnd = 0;
    this.customBaseBpm = 120;
    this.noiseBuffer = null;
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
        this.ctx.resume().catch(() => {});
      }
      this._unlockMobileAudio();
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();
    if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
      this.ctx.resume().catch(() => {});
    }

    // Master chain with gentle limiter/compressor so stacked voices never clip
    const compressor = this.ctx.createDynamicsCompressor();
    compressor.threshold.value = -10;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.15;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.volumes.master;

    this.lehraBus = this.ctx.createGain();
    this.lehraBus.gain.value = this.lehraEnabled ? this.volumes.lehra : 0;

    this.droneBus = this.ctx.createGain();
    this.droneBus.gain.value = this.droneEnabled ? this.volumes.drone : 0;

    this.clickBus = this.ctx.createGain();
    this.clickBus.gain.value = this.clickEnabled ? this.volumes.click : 0;

    this.customBus = this.ctx.createGain();
    this.customBus.gain.value = this.volumes.lehra;

    // Soft room impulse reverb (procedural, zero asset download)
    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = this._createRoomImpulse(1.9, 2.6);
    this.reverbGain = this.ctx.createGain();
    this.reverbGain.gain.value = this.volumes.reverb;

    this.lehraBus.connect(compressor);
    this.lehraBus.connect(this.reverbNode);
    this.droneBus.connect(compressor);
    this.droneBus.connect(this.reverbNode);
    this.clickBus.connect(compressor);
    this.customBus.connect(compressor);
    this.customBus.connect(this.reverbNode);

    this.reverbNode.connect(this.reverbGain);
    this.reverbGain.connect(compressor);

    compressor.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // Pre-build short noise buffer for flute breath / click textures
    this.noiseBuffer = this._createNoiseBuffer(1.0);
    this._unlockMobileAudio();
  }

  _unlockMobileAudio() {
    if (!this.ctx) return;
    try {
      const buf = this.ctx.createBuffer(1, 1, 22050);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.connect(this.ctx.destination);
      src.start(0);
    } catch {}
  }

  _createRoomImpulse(duration, decay) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = this.ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env * 0.5;
      }
    }
    return impulse;
  }

  _createNoiseBuffer(seconds) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const buffer = this.ctx.createBuffer(1, length, rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  setTaalAndRaag(taal, raag) {
    this.taal = taal;
    this.raag = raag;
    this.beatMap = buildBeatMap(taal);
    this.phrase = getLehraPhrase(raag, taal);
    if (this.currentBeat >= taal.beats) {
      this.currentBeat = 0;
    }
  }

  setBpm(bpm) {
    const clamped = Math.max(20, Math.min(360, Math.round(bpm)));
    this.bpm = clamped;
    if (this.mode === 'custom' && this.customSource) {
      this.customSource.playbackRate.setTargetAtTime(this._effectiveCustomRate(), this.ctx.currentTime, 0.03);
    }
  }

  setScale(freq, fineCents = this.fineCents) {
    this.rootFreq = freq;
    this.fineCents = fineCents;
  }

  setInstrument(name) {
    this.instrument = name;
  }

  setDroneTuning(semitones) {
    this.droneTuning = semitones;
  }

  setVolume(channel, value) {
    const v = Math.max(0, Math.min(1, value));
    this.volumes[channel] = v;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (channel === 'master') this.masterGain.gain.setTargetAtTime(v, now, 0.02);
    if (channel === 'lehra') {
      this.lehraBus.gain.setTargetAtTime(this.lehraEnabled ? v : 0, now, 0.02);
      this.customBus.gain.setTargetAtTime(v, now, 0.02);
    }
    if (channel === 'drone') {
      this.droneBus.gain.setTargetAtTime(this.droneEnabled ? v : 0, now, 0.03);
    }
    if (channel === 'click') {
      this.clickBus.gain.setTargetAtTime(this.clickEnabled ? v : 0, now, 0.02);
    }
    if (channel === 'reverb') {
      this.reverbGain.gain.setTargetAtTime(v, now, 0.03);
    }
  }

  setToggle(channel, enabled) {
    if (channel === 'lehra') this.lehraEnabled = enabled;
    if (channel === 'click') this.clickEnabled = enabled;
    if (channel === 'drone') {
      this.droneEnabled = enabled;
      if (enabled && this.isPlaying) {
        this._startDrone();
      } else if (!enabled) {
        this._stopDrone();
      }
    }
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (channel === 'lehra') this.lehraBus.gain.setTargetAtTime(enabled ? this.volumes.lehra : 0, now, 0.02);
    if (channel === 'click') this.clickBus.gain.setTargetAtTime(enabled ? this.volumes.click : 0, now, 0.02);
    if (channel === 'drone') this.droneBus.gain.setTargetAtTime(enabled ? this.volumes.drone : 0, now, 0.06);
  }

  setAutoAccel(cfg) {
    this.autoAccel = { ...this.autoAccel, ...cfg };
  }

  start() {
    this.ensureContext();
    if (this.isPlaying) return;
    this.isPlaying = true;

    if (this.mode === 'custom' && this.customBuffer) {
      this._startCustomLoop();
      if (this.droneEnabled) this._startDrone();
      return;
    }

    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.timerId = setInterval(() => this._scheduler(), this.lookaheadMs);
    if (this.droneEnabled) {
      this._startDrone();
    }
  }

  stop() {
    this.isPlaying = false;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this._stopDrone();
    this._stopCustomLoop();
    this.uiTimers.forEach((t) => clearTimeout(t));
    this.uiTimers = [];
  }

  resetToSam() {
    this.uiTimers.forEach((t) => clearTimeout(t));
    this.uiTimers = [];
    this.currentBeat = 0;
    this.avartan = 0;
    if (this.isPlaying && this.mode === 'synth' && this.ctx) {
      this.nextNoteTime = this.ctx.currentTime + 0.04;
    }
    if (this.callbacks.onBeat) {
      this.callbacks.onBeat({
        beatIndex: 0,
        swara: this.phrase[0] || 'S',
        avartan: 0,
        beatMeta: this.beatMap[0] || null,
        reset: true,
      });
    }
  }

  _scheduler() {
    if (!this.isPlaying || !this.taal || !this.ctx) return;
    while (this.nextNoteTime < this.ctx.currentTime + this.scheduleAheadSec) {
      const beatIdx = this.currentBeat;
      const beatSec = 60.0 / this.bpm;
      this._scheduleBeat(beatIdx, this.nextNoteTime, beatSec);

      // Advance cursor
      this.nextNoteTime += beatSec;
      this.currentBeat++;
      if (this.currentBeat >= this.taal.beats) {
        this.currentBeat = 0;
        this.avartan++;
        this._handleCycleComplete(this.avartan);
      }
    }
  }

  _handleCycleComplete(cycleCount) {
    if (this.autoAccel.enabled && this.autoAccel.stepBpm > 0 && this.autoAccel.everyCycles > 0) {
      if (cycleCount > 0 && cycleCount % this.autoAccel.everyCycles === 0 && this.bpm < this.autoAccel.targetBpm) {
        const nextBpm = Math.min(this.autoAccel.targetBpm, this.bpm + this.autoAccel.stepBpm);
        if (nextBpm !== this.bpm) {
          this.bpm = nextBpm;
          if (this.callbacks.onBpmAutoChange) {
            this.callbacks.onBpmAutoChange(nextBpm);
          }
        }
      }
    }
    if (this.callbacks.onCycle) {
      this.callbacks.onCycle(cycleCount);
    }
  }

  _scheduleBeat(beatIdx, time, beatSec) {
    const meta = this.beatMap[beatIdx];
    const swara = this.phrase[beatIdx];
    const cycleNum = this.avartan;

    // 1. Trigger melodic Lehra note
    if (this.lehraEnabled && swara && swara !== '-') {
      const freq = swaraToFreq(swara, this.rootFreq * 2, this.fineCents); // middle-upper octave sings cleanly above tanpura
      if (freq) {
        const emphasis = meta && meta.isSam ? 1.0 : meta && meta.isVibhagStart ? 0.85 : 0.72;
        this._playInstrument(this.instrument, freq, time, beatSec * 0.96, emphasis, beatIdx === 0);
      }
    }

    // 2. Trigger Matra / Sam / Khali cue click
    if (this.clickEnabled && meta) {
      this._playClick(meta.type, time);
    }

    // 3. Schedule UI update precisely in sync with audio
    const delayMs = Math.max(0, (time - this.ctx.currentTime) * 1000);
    const tid = setTimeout(() => {
      if (!this.isPlaying) return;
      if (this.callbacks.onBeat) {
        this.callbacks.onBeat({
          beatIndex: beatIdx,
          swara,
          avartan: cycleNum,
          beatMeta: meta,
          beatSec,
        });
      }
    }, delayMs);
    this.uiTimers.push(tid);
    if (this.uiTimers.length > 64) {
      this.uiTimers.splice(0, 32);
    }
  }

  _playClick(type, time) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (type === 'sam') {
      // Warm resonant brass bell/manjira-style accent on Sam
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1180, time);
      osc.frequency.exponentialRampToValueAtTime(880, time + 0.08);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.45, time + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);

      // Subtle harmonic overtone for clarity on small speakers
      const over = ctx.createOscillator();
      const oGain = ctx.createGain();
      over.type = 'triangle';
      over.frequency.setValueAtTime(2360, time);
      oGain.gain.setValueAtTime(0.18, time);
      oGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);
      over.connect(oGain);
      oGain.connect(this.clickBus);
      over.start(time);
      over.stop(time + 0.1);
    } else if (type === 'tali') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(760, time);
      osc.frequency.exponentialRampToValueAtTime(520, time + 0.055);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.32, time + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.075);
    } else if (type === 'khali') {
      // Soft hollow wooden wave tick
      osc.type = 'sine';
      osc.frequency.setValueAtTime(360, time);
      osc.frequency.exponentialRampToValueAtTime(260, time + 0.055);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.28, time + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.07);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(540, time);
      osc.frequency.exponentialRampToValueAtTime(390, time + 0.032);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.15, time + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.04);
    }

    osc.connect(gain);
    gain.connect(this.clickBus);
    osc.start(time);
    osc.stop(time + 0.18);
  }

  _playInstrument(kind, freq, time, dur, emphasis, isSam) {
    if (kind === 'harmonium') return this._playHarmonium(freq, time, dur, emphasis, isSam);
    if (kind === 'sarangi') return this._playSarangi(freq, time, dur, emphasis, isSam);
    if (kind === 'sitar') return this._playSitar(freq, time, dur, emphasis, isSam);
    if (kind === 'flute') return this._playFlute(freq, time, dur, emphasis, isSam);
  }

  _playHarmonium(freq, time, dur, emphasis, isSam) {
    const ctx = this.ctx;
    const noteGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isSam ? 2100 : 1750, time);
    filter.Q.value = 1.6;

    // Warm dual-reed chorus detune (hallmark of Indian harmonium)
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const osc3 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc3.type = 'triangle';

    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.0042, time); // slight double-reed shimmer
    osc3.frequency.setValueAtTime(freq * 0.5, time); // lower coupler warmth

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    const g3 = ctx.createGain();
    g1.gain.value = 0.26;
    g2.gain.value = 0.22;
    g3.gain.value = 0.16;

    osc1.connect(g1); g1.connect(filter);
    osc2.connect(g2); g2.connect(filter);
    osc3.connect(g3); g3.connect(filter);
    filter.connect(noteGain);
    noteGain.connect(this.lehraBus);

    const attack = Math.min(0.032, dur * 0.16);
    const release = Math.min(0.09, dur * 0.28);
    const peak = 0.42 * emphasis;

    noteGain.gain.setValueAtTime(0.0001, time);
    noteGain.gain.linearRampToValueAtTime(peak, time + attack);
    noteGain.gain.setValueAtTime(peak * 0.9, time + Math.max(attack, dur - release));
    noteGain.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.03);

    const stopAt = time + dur + 0.04;
    osc1.start(time); osc2.start(time); osc3.start(time);
    osc1.stop(stopAt); osc2.stop(stopAt); osc3.stop(stopAt);
  }

  _playSarangi(freq, time, dur, emphasis, isSam) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';

    // Gentle upward slide (meend) into note
    osc.frequency.setValueAtTime(freq * (isSam ? 0.96 : 0.985), time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + Math.min(0.07, dur * 0.22));

    // Subtle bowed vibrato
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 5.4;
    lfoGain.gain.value = freq * 0.0055;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    // Resonant nasal formant characteristic of sarangi
    const bp1 = ctx.createBiquadFilter();
    bp1.type = 'bandpass';
    bp1.frequency.value = 980;
    bp1.Q.value = 1.9;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2600;

    const gain = ctx.createGain();
    const attack = Math.min(0.065, dur * 0.25);
    const release = Math.min(0.11, dur * 0.3);
    const peak = 0.56 * emphasis;

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + attack);
    gain.gain.setValueAtTime(peak * 0.85, time + Math.max(attack, dur - release));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.05);

    osc.connect(bp1);
    bp1.connect(lp);
    lp.connect(gain);
    gain.connect(this.lehraBus);

    const stopAt = time + dur + 0.06;
    osc.start(time); lfo.start(time);
    osc.stop(stopAt); lfo.stop(stopAt);
  }

  _playSitar(freq, time, dur, emphasis) {
    const ctx = this.ctx;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 2, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq * 3.8, time);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.6, time + Math.max(0.12, dur));
    filter.Q.value = 2.0;

    const gain = ctx.createGain();
    const peak = 0.65 * emphasis;
    const decayTime = Math.max(0.32, dur * 1.45);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + decayTime);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.lehraBus);

    const stopAt = time + decayTime + 0.03;
    osc1.start(time); osc2.start(time);
    osc1.stop(stopAt); osc2.stop(stopAt);
  }

  _playFlute(freq, time, dur, emphasis) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.992, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + Math.min(0.045, dur * 0.18));

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 5.0;
    lfoGain.gain.value = freq * 0.004;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const gain = ctx.createGain();
    const attack = Math.min(0.055, dur * 0.22);
    const peak = 0.44 * emphasis;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + attack);
    gain.gain.setValueAtTime(peak * 0.88, time + Math.max(attack, dur * 0.72));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.06);

    osc.connect(gain);
    gain.connect(this.lehraBus);

    // Subtle breath air puff
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq * 2.2;
      bp.Q.value = 2.5;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, time);
      nGain.gain.linearRampToValueAtTime(0.045 * emphasis, time + 0.03);
      nGain.gain.exponentialRampToValueAtTime(0.0001, time + Math.min(dur, 0.24));
      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(this.lehraBus);
      noise.start(time);
      noise.stop(time + Math.min(dur, 0.26));
    }

    const stopAt = time + dur + 0.07;
    osc.start(time); lfo.start(time);
    osc.stop(stopAt); lfo.stop(stopAt);
  }

  /* ================= TANPURA DRONE ================= */
  _startDrone() {
    this._stopDrone();
    if (!this.ctx || !this.droneEnabled) return;
    this.droneNextTime = this.ctx.currentTime + 0.08;
    this.droneStep = 0;
    this.droneTimerId = setInterval(() => this._droneScheduler(), 120);
  }

  _stopDrone() {
    if (this.droneTimerId) {
      clearInterval(this.droneTimerId);
      this.droneTimerId = null;
    }
  }

  _droneScheduler() {
    if (!this.isPlaying || !this.droneEnabled || !this.ctx) return;
    const stepSec = 1.12;
    while (this.droneNextTime < this.ctx.currentTime + 0.45) {
      const step = this.droneStep % 4;
      let semis = 0;
      if (step === 0) semis = this.droneTuning; // Pa (7), Ma (5), Ni (11), or Sa (0)
      else if (step === 1 || step === 2) semis = 12; // middle Sa
      else semis = 0; // lower Sa (kharaj)

      const freq = this.rootFreq * Math.pow(2, (semis + this.fineCents / 100) / 12);
      this._pluckTanpuraString(freq, this.droneNextTime, step === 3 ? 4.4 : 3.6);
      this.droneNextTime += step === 3 ? stepSec * 1.35 : stepSec;
      this.droneStep++;
    }
  }

  _pluckTanpuraString(freq, time, duration) {
    const ctx = this.ctx;
    // Two slightly detuned oscillators recreate authentic jawari shimmer
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscB.type = 'sawtooth';
    oscA.frequency.setValueAtTime(freq, time);
    oscB.frequency.setValueAtTime(freq * 1.0028, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq * 2.2, time);
    filter.frequency.exponentialRampToValueAtTime(freq * 4.1, time + duration * 0.45);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.8, time + duration);
    filter.Q.value = 1.2;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1950;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.14, time + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(lp);
    lp.connect(gain);
    gain.connect(this.droneBus);

    const stopAt = time + duration + 0.05;
    oscA.start(time); oscB.start(time);
    oscA.stop(stopAt); oscB.stop(stopAt);
  }

  /* ================= CUSTOM AUDIO LOOP ================= */
  async loadCustomFile(file) {
    this.ensureContext();
    const arr = await file.arrayBuffer();
    const decoded = await this.ctx.decodeAudioData(arr);
    this.customBuffer = decoded;
    this.customName = file.name;
    this.customLoopStart = 0;
    this.customLoopEnd = decoded.duration;
    if (this.callbacks.onCustomState) {
      this.callbacks.onCustomState({
        loaded: true,
        name: file.name,
        duration: decoded.duration,
      });
    }
    return decoded;
  }

  setMode(mode) {
    const wasPlaying = this.isPlaying;
    if (wasPlaying) this.stop();
    this.mode = mode;
    if (wasPlaying) this.start();
  }

  setCustomBaseBpm(bpm) {
    this.customBaseBpm = Math.max(20, Math.min(360, Number(bpm) || 120));
    if (this.customSource && this.ctx) {
      this.customSource.playbackRate.setTargetAtTime(this._effectiveCustomRate(), this.ctx.currentTime, 0.03);
    }
  }

  _effectiveCustomRate() {
    const ratio = this.bpm / this.customBaseBpm;
    return Math.max(0.25, Math.min(4.0, ratio));
  }

  _startCustomLoop() {
    this._stopCustomLoop();
    if (!this.customBuffer || !this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.customBuffer;
    src.loop = true;
    src.loopStart = this.customLoopStart;
    src.loopEnd = this.customLoopEnd || this.customBuffer.duration;
    src.playbackRate.value = this._effectiveCustomRate();
    src.connect(this.customBus);
    src.start(0);
    this.customSource = src;
  }

  _stopCustomLoop() {
    if (this.customSource) {
      try {
        this.customSource.stop();
        this.customSource.disconnect();
      } catch (_) {}
      this.customSource = null;
    }
  }
}
