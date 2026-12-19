// audio.js - Hệ thống âm thanh tổng hợp Web Audio API (100% không bản quyền) cho "Cao Tốc Sinh Tồn"

const AUDIO_STORAGE_KEY = "cts_audio_settings_v1";

const DEFAULT_AUDIO_SETTINGS = {
  enabled: true,        // Bật/tắt tổng
  masterVol: 0.8,       // 0.0 -> 1.0
  bgmEnabled: true,     // Bật/tắt nhạc nền
  bgmVol: 0.55,
  sfxEnabled: true,     // Bật/tắt hiệu ứng
  sfxVol: 0.8,
  weatherEnabled: true, // Bật/tắt thời tiết
  weatherVol: 0.5,
};

function clamp01(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Vòng hợp âm lo-fi road-trip chill (C major / A minor)
const CHORD_PROGRESSION = [
  { bass: 41, notes: [57, 60, 64, 67] }, // Fmaj9
  { bass: 40, notes: [55, 59, 62, 64] }, // Em7
  { bass: 38, notes: [53, 57, 60, 64] }, // Dm9
  { bass: 36, notes: [52, 55, 59, 62] }, // Cmaj9
  { bass: 41, notes: [57, 60, 64, 67] }, // Fmaj9
  { bass: 43, notes: [53, 57, 60, 64] }, // G9sus4
  { bass: 45, notes: [55, 60, 64, 71] }, // Am9
  { bass: 40, notes: [55, 59, 62, 67] }, // Em7 turnaround
];

// Giai điệu ngũ cung C trưởng (hòa hợp với cả 8 hợp âm trên)
const MELODY_POOL = [72, 74, 76, 79, 81, 84];

class AudioManager {
  constructor() {
    this.settings = this.loadSettings();
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.bgmFilter = null;
    this.sfxGain = null;
    this.weatherGain = null;
    this.noiseBuffer = null;

    this.weatherChannels = null;
    this.currentWeather = "clear";
    this.thunderTimer = null;

    // Bộ lập lịch nhạc nền lo-fi lookahead
    this.bpm = 74;
    this.bgmStep = 0;
    this.nextNoteTime = null;
    this.bgmInterval = null;
    this.isHidden = document.hidden;
    this.lastPreviewTime = 0;

    // Tùy chọn mở rộng: nếu sau này muốn dùng file MP3 riêng không bản quyền,
    // bạn có thể gán URL vào đây (ví dụ "./assets/bgm-chill.mp3")
    this.customBgmUrl = "";
    this.customBgmEl = null;

    this.bindLifecycle();
  }

  loadSettings() {
    try {
      const raw = localStorage.getItem(AUDIO_STORAGE_KEY);
      if (!raw) return { ...DEFAULT_AUDIO_SETTINGS };
      const saved = JSON.parse(raw);
      return {
        enabled: saved.enabled !== undefined ? Boolean(saved.enabled) : DEFAULT_AUDIO_SETTINGS.enabled,
        masterVol: saved.masterVol !== undefined ? clamp01(saved.masterVol) : DEFAULT_AUDIO_SETTINGS.masterVol,
        bgmEnabled: saved.bgmEnabled !== undefined ? Boolean(saved.bgmEnabled) : DEFAULT_AUDIO_SETTINGS.bgmEnabled,
        bgmVol: saved.bgmVol !== undefined ? clamp01(saved.bgmVol) : DEFAULT_AUDIO_SETTINGS.bgmVol,
        sfxEnabled: saved.sfxEnabled !== undefined ? Boolean(saved.sfxEnabled) : DEFAULT_AUDIO_SETTINGS.sfxEnabled,
        sfxVol: saved.sfxVol !== undefined ? clamp01(saved.sfxVol) : DEFAULT_AUDIO_SETTINGS.sfxVol,
        weatherEnabled: saved.weatherEnabled !== undefined ? Boolean(saved.weatherEnabled) : DEFAULT_AUDIO_SETTINGS.weatherEnabled,
        weatherVol: saved.weatherVol !== undefined ? clamp01(saved.weatherVol) : DEFAULT_AUDIO_SETTINGS.weatherVol,
      };
    } catch (e) {
      return { ...DEFAULT_AUDIO_SETTINGS };
    }
  }

  saveSettings() {
    try {
      localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(this.settings));
    } catch (e) {}
  }

  getSettings() {
    return { ...this.settings };
  }

  setSettings(partial = {}) {
    if (partial.enabled !== undefined) this.settings.enabled = Boolean(partial.enabled);
    if (partial.masterVol !== undefined) this.settings.masterVol = clamp01(partial.masterVol);
    if (partial.bgmEnabled !== undefined) this.settings.bgmEnabled = Boolean(partial.bgmEnabled);
    if (partial.bgmVol !== undefined) this.settings.bgmVol = clamp01(partial.bgmVol);
    if (partial.sfxEnabled !== undefined) this.settings.sfxEnabled = Boolean(partial.sfxEnabled);
    if (partial.sfxVol !== undefined) this.settings.sfxVol = clamp01(partial.sfxVol);
    if (partial.weatherEnabled !== undefined) this.settings.weatherEnabled = Boolean(partial.weatherEnabled);
    if (partial.weatherVol !== undefined) this.settings.weatherVol = clamp01(partial.weatherVol);
    this.saveSettings();
    this.applyGains();
    this.syncCustomBgm();
  }

  resetSettings() {
    this.settings = { ...DEFAULT_AUDIO_SETTINGS };
    this.saveSettings();
    this.applyGains();
    this.syncCustomBgm();
  }

  toggleMaster() {
    this.unlock();
    this.setSettings({ enabled: !this.settings.enabled });
    if (this.settings.enabled) {
      this.playUiClick();
    }
    return this.settings.enabled;
  }

  bindLifecycle() {
    const unlockHandler = () => {
      this.unlock();
    };
    ["pointerdown", "touchstart", "click", "keydown"].forEach((ev) => {
      window.addEventListener(ev, unlockHandler, { passive: true });
    });

    document.addEventListener("visibilitychange", () => {
      this.isHidden = document.hidden;
      if (this.isHidden) {
        this.nextNoteTime = null;
      }
      this.applyGains();
      this.syncCustomBgm();
    });
  }

  ensureContext() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;

    try {
      const ctx = new AC();
      this.ctx = ctx;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.008;
      compressor.release.value = 0.16;
      compressor.connect(ctx.destination);

      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(compressor);

      // Kênh Nhạc nền chill
      this.bgmGain = ctx.createGain();
      this.bgmGain.gain.value = 0;
      this.bgmFilter = ctx.createBiquadFilter();
      this.bgmFilter.type = "lowpass";
      this.bgmFilter.frequency.value = 2400;
      this.bgmFilter.Q.value = 0.6;
      this.bgmFilter.connect(this.bgmGain);
      this.bgmGain.connect(this.masterGain);

      // Kênh Hiệu ứng SFX
      this.sfxGain = ctx.createGain();
      this.sfxGain.gain.value = 0;
      this.sfxGain.connect(this.masterGain);

      // Kênh Thời tiết
      this.weatherGain = ctx.createGain();
      this.weatherGain.gain.value = 0;
      this.weatherGain.connect(this.masterGain);

      this.noiseBuffer = this.createPinkNoiseBuffer(ctx, 3.0);
      this.initVinylTexture();
      this.initWeatherGraph();
      this.startBgmScheduler();
      this.applyGains(true);
      this.applyWeatherCrossfade(this.currentWeather, true);

      if (this.customBgmUrl) {
        this.initCustomBgm();
      }
      return ctx;
    } catch (e) {
      return null;
    }
  }

  unlock() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      ctx.resume().then(() => {
        this.applyGains();
        this.syncCustomBgm();
      }).catch(() => {});
    } else {
      this.syncCustomBgm();
    }
  }

  applyGains(immediate = false) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const active = this.settings.enabled && !this.isHidden;

    const mTarget = active ? this.settings.masterVol : 0;
    const bTarget = !this.customBgmUrl && this.settings.bgmEnabled ? this.settings.bgmVol * 0.72 : 0;
    const sTarget = this.settings.sfxEnabled ? this.settings.sfxVol * 0.85 : 0;
    const wTarget = this.settings.weatherEnabled ? this.settings.weatherVol * 0.6 : 0;

    if (immediate) {
      this.masterGain.gain.setValueAtTime(mTarget, now);
      this.bgmGain.gain.setValueAtTime(bTarget, now);
      this.sfxGain.gain.setValueAtTime(sTarget, now);
      this.weatherGain.gain.setValueAtTime(wTarget, now);
    } else {
      this.masterGain.gain.setTargetAtTime(mTarget, now, 0.05);
      this.bgmGain.gain.setTargetAtTime(bTarget, now, 0.06);
      this.sfxGain.gain.setTargetAtTime(sTarget, now, 0.03);
      this.weatherGain.gain.setTargetAtTime(wTarget, now, 0.08);
    }
  }

  // Hỗ trợ nếu sau này gắn file MP3 ngoài
  initCustomBgm() {
    if (this.customBgmEl || !this.customBgmUrl) return;
    const audio = new Audio(this.customBgmUrl);
    audio.loop = true;
    audio.preload = "auto";
    this.customBgmEl = audio;
    this.syncCustomBgm();
  }

  syncCustomBgm() {
    if (!this.customBgmEl) return;
    const shouldPlay = this.settings.enabled && this.settings.bgmEnabled && this.settings.masterVol > 0 && this.settings.bgmVol > 0 && !this.isHidden;
    this.customBgmEl.volume = clamp01(this.settings.masterVol * this.settings.bgmVol * 0.75);
    if (shouldPlay) {
      this.customBgmEl.play().catch(() => {});
    } else {
      this.customBgmEl.pause();
    }
  }

  // Tạo buffer noise hồng mượt mà (dùng chung cho mưa, gió, sương, hi-hat, vinyl)
  createPinkNoiseBuffer(ctx, durationSec) {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  // Lớp tiếng ấm đĩa than nhẹ phía sau nhạc lo-fi
  initVinylTexture() {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1800;
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = 0.025;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);
    src.start();
  }

  // ---- ÂM THANH THỜI TIẾT (4 KÊNH CROSSFADE MƯỢT) ----
  initWeatherGraph() {
    const ctx = this.ctx;

    const makeNoiseLoop = () => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      src.start();
      return src;
    };

    // 1. Trời quang: Gió đường cao tốc cực nhẹ
    const clearGain = ctx.createGain();
    clearGain.gain.value = 0;
    const clearFilter = ctx.createBiquadFilter();
    clearFilter.type = "bandpass";
    clearFilter.frequency.value = 420;
    clearFilter.Q.value = 0.8;
    const clearSrc = makeNoiseLoop();
    clearSrc.connect(clearFilter);
    clearFilter.connect(clearGain);
    clearGain.connect(this.weatherGain);

    // 2. Mưa: Tiếng mưa rơi rào rào + hạt mưa sắc nhẹ + sấm xa
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    const rainLow = ctx.createBiquadFilter();
    rainLow.type = "lowpass";
    rainLow.frequency.value = 1400;
    const rainHigh = ctx.createBiquadFilter();
    rainHigh.type = "bandpass";
    rainHigh.frequency.value = 3200;
    rainHigh.Q.value = 0.9;
    const rainSrc1 = makeNoiseLoop();
    const rainSrc2 = makeNoiseLoop();
    const rainHighGain = ctx.createGain();
    rainHighGain.gain.value = 0.55;
    rainSrc1.connect(rainLow);
    rainLow.connect(rainGain);
    rainSrc2.connect(rainHigh);
    rainHigh.connect(rainHighGain);
    rainHighGain.connect(rainGain);
    rainGain.connect(this.weatherGain);

    // 3. Sương mù: Luồng gió trầm êm + âm nền mênh mang dịu nhẹ
    const fogGain = ctx.createGain();
    fogGain.gain.value = 0;
    const fogFilter = ctx.createBiquadFilter();
    fogFilter.type = "lowpass";
    fogFilter.frequency.value = 280;
    const fogSrc = makeNoiseLoop();
    fogSrc.connect(fogFilter);
    fogFilter.connect(fogGain);

    const fogDrone1 = ctx.createOscillator();
    fogDrone1.type = "sine";
    fogDrone1.frequency.value = midiToFreq(48); // C3
    const fogDrone2 = ctx.createOscillator();
    fogDrone2.type = "sine";
    fogDrone2.frequency.value = midiToFreq(55); // G3
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.045;
    const droneLfo = ctx.createOscillator();
    droneLfo.frequency.value = 0.14;
    const droneLfoGain = ctx.createGain();
    droneLfoGain.gain.value = 0.02;
    droneLfo.connect(droneLfoGain);
    droneLfoGain.connect(droneGain.gain);
    fogDrone1.connect(droneGain);
    fogDrone2.connect(droneGain);
    droneGain.connect(fogGain);
    fogDrone1.start();
    fogDrone2.start();
    droneLfo.start();
    fogGain.connect(this.weatherGain);

    // 4. Bão bụi: Gió sa mạc thổi từng cơn với LFO quét tần số
    const dustGain = ctx.createGain();
    dustGain.gain.value = 0;
    const dustFilter = ctx.createBiquadFilter();
    dustFilter.type = "bandpass";
    dustFilter.frequency.value = 560;
    dustFilter.Q.value = 2.1;
    const dustLfo = ctx.createOscillator();
    dustLfo.type = "sine";
    dustLfo.frequency.value = 0.19;
    const dustLfoFreq = ctx.createGain();
    dustLfoFreq.gain.value = 260;
    dustLfo.connect(dustLfoFreq);
    dustLfoFreq.connect(dustFilter.frequency);
    dustLfo.start();
    const dustSrc = makeNoiseLoop();
    dustSrc.connect(dustFilter);
    dustFilter.connect(dustGain);

    const dustHiss = ctx.createBiquadFilter();
    dustHiss.type = "highpass";
    dustHiss.frequency.value = 2400;
    const dustHissGain = ctx.createGain();
    dustHissGain.gain.value = 0.18;
    const dustSrc2 = makeNoiseLoop();
    dustSrc2.connect(dustHiss);
    dustHiss.connect(dustHissGain);
    dustHissGain.connect(dustGain);
    dustGain.connect(this.weatherGain);

    this.weatherChannels = {
      clear: clearGain,
      rain: rainGain,
      fog: fogGain,
      dust: dustGain,
    };

    // Sấm xa ngẫu nhiên nhẹ khi trời mưa
    if (!this.thunderTimer) {
      this.thunderTimer = setInterval(() => {
        if (
          this.ctx &&
          this.ctx.state === "running" &&
          this.currentWeather === "rain" &&
          this.settings.enabled &&
          this.settings.weatherEnabled &&
          this.settings.weatherVol > 0 &&
          !this.isHidden &&
          Math.random() < 0.25
        ) {
          this.playDistantThunder();
        }
      }, 5000);
    }
  }

  playDistantThunder() {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(140, now);
    filter.frequency.exponentialRampToValueAtTime(55, now + 2.8);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.45, now + 0.35);
    g.gain.exponentialRampToValueAtTime(0.001, now + 3.2);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.weatherChannels.rain);
    src.start(now);
    src.stop(now + 3.3);
  }

  setWeather(weatherId) {
    const id = weatherId || "clear";
    if (this.currentWeather === id && this.weatherChannels) return;
    this.currentWeather = id;
    if (this.weatherChannels) {
      this.applyWeatherCrossfade(id, false);
    }
  }

  applyWeatherCrossfade(weatherId, immediate = false) {
    if (!this.ctx || !this.weatherChannels) return;
    const now = this.ctx.currentTime;
    const targets = {
      clear: weatherId === "clear" ? 0.20 : 0,
      rain: weatherId === "rain" ? 0.48 : 0,
      fog: weatherId === "fog" ? 0.36 : 0,
      dust: weatherId === "dust" ? 0.42 : 0,
    };
    Object.keys(this.weatherChannels).forEach((k) => {
      const node = this.weatherChannels[k].gain;
      if (immediate) {
        node.setValueAtTime(targets[k] || 0, now);
      } else {
        node.setTargetAtTime(targets[k] || 0, now, 0.55);
      }
    });
  }

  // ---- NHẠC NỀN LO-FI CHILL (SCHEDULER CHÍNH XÁC CAO) ----
  startBgmScheduler() {
    if (this.bgmInterval) return;
    this.bgmInterval = setInterval(() => this.schedulerTick(), 100);
  }

  schedulerTick() {
    if (
      !this.ctx ||
      this.ctx.state !== "running" ||
      this.customBgmUrl ||
      !this.settings.enabled ||
      !this.settings.bgmEnabled ||
      this.settings.masterVol <= 0 ||
      this.settings.bgmVol <= 0 ||
      this.isHidden
    ) {
      this.nextNoteTime = null;
      return;
    }

    const sixteenth = 60 / this.bpm / 4;
    const lookAhead = 0.24;
    if (this.nextNoteTime === null || this.nextNoteTime < this.ctx.currentTime) {
      this.nextNoteTime = this.ctx.currentTime + 0.06;
    }

    while (this.nextNoteTime < this.ctx.currentTime + lookAhead) {
      this.scheduleBgmStep(this.bgmStep, this.nextNoteTime, sixteenth);
      this.nextNoteTime += sixteenth;
      this.bgmStep = (this.bgmStep + 1) % (CHORD_PROGRESSION.length * 16);
    }
  }

  scheduleBgmStep(step, t, sixteenth) {
    const stepInBar = step % 16;
    const barIdx = Math.floor(step / 16);
    const chord = CHORD_PROGRESSION[barIdx];

    // Hợp âm phím điện Rhodes êm dịu đầu mỗi ô nhịp
    if (stepInBar === 0) {
      const dur = sixteenth * 15.2;
      chord.notes.forEach((midi, i) => {
        // Rải nhẹ các nốt (strum) tạo cảm giác chill tự nhiên
        this.playRhodesNote(midi, t + i * 0.026, dur, 0.11);
      });
      this.playChillBass(chord.bass, t, sixteenth * 13.5, 0.22);
    }

    // Nhấn hợp âm phụ nhẹ ở phách 3 rưỡi thỉnh thoảng
    if (stepInBar === 10 && barIdx % 2 === 1) {
      chord.notes.slice(1).forEach((midi, i) => {
        this.playRhodesNote(midi, t + i * 0.02, sixteenth * 5.2, 0.06);
      });
    }

    // Giai điệu ngũ cung ngẫu nhiên thưa & thư giãn
    const melodySteps = [2, 6, 8, 11, 14];
    if (melodySteps.includes(stepInBar) && Math.random() < 0.42) {
      const midi = MELODY_POOL[Math.floor(Math.random() * MELODY_POOL.length)];
      this.playMelodyPluck(midi, t + (stepInBar % 4 === 2 ? 0.015 : 0), sixteenth * 5.5, 0.065);
    }

    // Trống lo-fi rất nhẹ (không gây mệt tai)
    if (stepInBar === 0 || stepInBar === 10 || (stepInBar === 8 && barIdx % 4 === 2)) {
      this.playSoftKick(t, 0.17);
    }
    if (stepInBar === 4 || stepInBar === 12) {
      this.playSoftRim(t, 0.045);
    }
    if (stepInBar % 4 === 2) {
      this.playSoftHat(t + 0.022, 0.025);
    }
  }

  playRhodesNote(midi, t, dur, vel) {
    const ctx = this.ctx;
    const freq = midiToFreq(midi);

    const osc1 = ctx.createOscillator();
    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(freq, t);
    osc1.detune.setValueAtTime((Math.random() - 0.5) * 6, t);

    const osc2 = ctx.createOscillator();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.055);
    g.gain.exponentialRampToValueAtTime(vel * 0.42, t + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.18, t);

    osc1.connect(g);
    osc2.connect(g2);
    g2.connect(g);
    g.connect(this.bgmFilter);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur + 0.04);
    osc2.stop(t + dur + 0.04);
  }

  playMelodyPluck(midi, t, dur, vel) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(midiToFreq(midi), t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(g);
    g.connect(this.bgmFilter);
    osc.start(t);
    osc.stop(t + dur + 0.04);
  }

  playChillBass(midi, t, dur, vel) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(midiToFreq(midi), t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.06);
    g.gain.exponentialRampToValueAtTime(vel * 0.65, t + dur * 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(g);
    g.connect(this.bgmFilter);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  playSoftKick(t, vel) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(112, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);

    osc.connect(g);
    g.connect(this.bgmGain);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  playSoftRim(t, vel) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1650;
    filter.Q.value = 1.6;

    const g = ctx.createGain();
    g.gain.setValueAtTime(vel, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.bgmGain);
    src.start(t);
    src.stop(t + 0.1);
  }

  playSoftHat(t, vel) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 6500;

    const g = ctx.createGain();
    g.gain.setValueAtTime(vel, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.bgmGain);
    src.start(t);
    src.stop(t + 0.06);
  }

  // ---- HIỆU ỨNG ÂM THANH (SFX) ----
  canPlaySfx() {
    this.unlock();
    return Boolean(this.ctx && this.sfxGain && this.settings.enabled && this.settings.sfxEnabled && this.settings.masterVol > 0 && this.settings.sfxVol > 0);
  }

  playTone(freq, startOffset, duration, type = "sine", peakGain = 0.2, freqEnd = null) {
    const ctx = this.ctx;
    const t = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration);
    }

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peakGain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  playNoiseBurst(startOffset, duration, filterType, freqStart, freqEnd, peakGain, q = 1.0) {
    const ctx = this.ctx;
    const t = ctx.currentTime + startOffset;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freqStart, t);
    if (freqEnd && freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + duration);
    }
    filter.Q.value = q;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peakGain, t + Math.min(0.025, duration * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
    src.stop(t + duration + 0.03);
  }

  playPreviewTick() {
    const now = Date.now();
    if (now - this.lastPreviewTime < 140) return;
    this.lastPreviewTime = now;
    if (!this.canPlaySfx()) return;
    this.playTone(620, 0, 0.05, "triangle", 0.14, 700);
  }

  // Click nút nhẹ / đổi sub-tab
  playUiClick() {
    if (!this.canPlaySfx()) return;
    this.playTone(520, 0, 0.045, "triangle", 0.12, 610);
  }

  // Mở các trang / bảng trượt (mỗi tab có tông hơi khác nhau cho sinh động)
  playTabOpen(tab = "") {
    if (!this.canPlaySfx()) return;
    const baseMap = {
      upgrades: 340,
      map: 380,
      quests: 420,
      gacha: 460,
      shop: 500,
      daily: 440,
      rookie: 480,
      settings: 360,
    };
    const base = baseMap[tab] || 400;
    this.playNoiseBurst(0, 0.11, "bandpass", 650, 1900, 0.16, 1.2);
    this.playTone(base, 0.01, 0.09, "triangle", 0.14, base * 1.32);
    this.playTone(base * 1.5, 0.055, 0.11, "sine", 0.09, base * 1.6);
  }

  // Đóng bảng trượt
  playTabClose() {
    if (!this.canPlaySfx()) return;
    this.playNoiseBurst(0, 0.09, "bandpass", 1500, 480, 0.12, 1.1);
    this.playTone(430, 0, 0.09, "triangle", 0.11, 260);
  }

  // Nhận thưởng / Nhập code / Mua đồ thành công
  playClaim() {
    if (!this.canPlaySfx()) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.playTone(f, idx * 0.055, 0.22, "triangle", 0.16);
    });
  }

  // Báo lỗi (ví dụ nhập sai code)
  playError() {
    if (!this.canPlaySfx()) return;
    this.playTone(230, 0, 0.11, "sawtooth", 0.08, 190);
    this.playTone(185, 0.1, 0.15, "sawtooth", 0.08, 145);
  }

  // Âm thanh nâng cấp dây chuyền xe
  playUpgrade(level = 1) {
    if (!this.canPlaySfx()) return;
    const stepLift = Math.min(180, (level % 12) * 14);
    this.playNoiseBurst(0, 0.06, "bandpass", 1800, 3200, 0.14, 1.8);
    this.playTone(392 + stepLift, 0, 0.09, "triangle", 0.18, 494 + stepLift);
    this.playTone(587.33 + stepLift, 0.065, 0.18, "triangle", 0.20, 783.99 + stepLift * 0.5);
    this.playTone(1174.66 + stepLift * 0.5, 0.09, 0.22, "sine", 0.09);
  }

  // Mở khóa sang Bản đồ mới
  playMapUnlock() {
    if (!this.canPlaySfx()) return;
    this.playNoiseBurst(0, 0.28, "lowpass", 1400, 420, 0.20, 0.9);
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((f, i) => {
      this.playTone(f, i * 0.075, 0.34, "triangle", 0.18);
    });
  }

  // Hiệu ứng âm thanh quay Gacha (nhịp tích-tắc tăng tốc trước khi mở hộp)
  playGachaSpin(durationMs = 650) {
    if (!this.canPlaySfx()) return;
    const totalSec = durationMs / 1000;
    const steps = 9;
    let acc = 0;
    for (let i = 0; i < steps; i++) {
      const ratio = i / steps;
      const freq = 420 + ratio * 520;
      this.playTone(freq, acc, 0.055, "square", 0.055, freq * 1.15);
      acc += (totalSec / steps) * (1.28 - ratio * 0.56);
    }
    this.playNoiseBurst(0, totalSec, "bandpass", 500, 2600, 0.11, 2.0);
  }

  // Hiệu ứng mở kết quả Gacha theo từng độ hiếm
  playGachaReveal(rarity = "common") {
    if (!this.canPlaySfx()) return;
    if (rarity === "mythic") {
      this.playTone(95, 0, 0.55, "sine", 0.28, 48);
      this.playNoiseBurst(0, 0.45, "highpass", 2200, 5200, 0.16, 0.7);
      const arp = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
      arp.forEach((f, i) => {
        this.playTone(f, 0.05 + i * 0.065, 0.65, "triangle", 0.19);
        this.playTone(f * 1.5, 0.08 + i * 0.065, 0.42, "sine", 0.07);
      });
    } else if (rarity === "epic") {
      this.playTone(130, 0, 0.32, "sine", 0.20, 65);
      const arp = [440, 554.37, 659.25, 880, 1108.73];
      arp.forEach((f, i) => {
        this.playTone(f, i * 0.065, 0.45, "triangle", 0.17);
      });
    } else if (rarity === "rare") {
      const arp = [523.25, 659.25, 783.99, 987.77];
      arp.forEach((f, i) => {
        this.playTone(f, i * 0.065, 0.32, "triangle", 0.16);
      });
    } else {
      this.playTone(440, 0, 0.16, "triangle", 0.15);
      this.playTone(554.37, 0.07, 0.24, "sine", 0.14);
    }
  }

  // Âm thanh Trùng sinh (Prestige) — hiệu ứng chuyển sinh hùng tráng nhưng vẫn êm
  playPrestige() {
    if (!this.canPlaySfx()) return;
    // 1. Luồng năng lượng hút vào & bùng nổ trầm
    this.playNoiseBurst(0, 0.48, "bandpass", 320, 2800, 0.22, 1.5);
    this.playTone(180, 0, 0.42, "sine", 0.24, 58);

    // 2. Hợp âm thăng hoa lấp lánh
    const chord = [261.63, 329.63, 392.0, 493.88, 523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => {
      const delay = 0.24 + i * 0.075;
      this.playTone(f, delay, 0.85, "triangle", 0.16);
      if (i >= 3) {
        this.playTone(f * 2, delay + 0.04, 0.55, "sine", 0.06);
      }
    });
    this.playNoiseBurst(0.28, 0.65, "highpass", 2800, 6200, 0.10, 0.8);
  }
}

export const audioManager = new AudioManager();
