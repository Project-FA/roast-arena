// Central audio director: unlocks Web Audio on first gesture, owns master mute,
// routes all SFX + procedural BGM, ducks BGM under RoastBot speech, and keeps
// speech synthesis muted/unmuted together with the soundscape.

import { playSfx, createRobotVoiceLayer, comboAudioScale } from './sfx.js';
import { createBgm } from './bgm.js';

const STORAGE_KEY = 'roastMuted';
const MASTER_LEVEL = 0.82;
const DUCK_LEVEL = 0.24;
const TICK_INTERVAL_MS = 32;
const keyIsImpact = name => name === 'critical' || name === 'hit_heavy' || name === 'hit_light';

function readMuted() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function writeMuted(value) {
  try {
    localStorage.setItem(STORAGE_KEY, String(Boolean(value)));
  } catch {
    // Storage can be blocked; mute still works for the current session.
  }
}

export class RoastAudio {
  constructor({ tts = null } = {}) {
    this.tts = tts;
    this.muted = readMuted();
    this.ctx = null;
    this.master = null;
    this.compressor = null;
    this.sfxBus = null;
    this.duckGain = null;
    this.bgm = null;
    this.unlocked = false;
    this.initPromise = null;
    this.speechActive = false;
    this.lastTickAt = 0;
    this.typeTicks = 0;
    this.lastSfx = null;
    this.sfxCounts = Object.create(null);
    this.sfxHistory = [];
    this.lastSpokenPreset = null;
    this.robotLayer = null;
    this.robotStats = {
      starts: 0,
      stops: 0,
      crackles: 0,
      beeps: 0,
      lastExpression: null,
      lastBase: null
    };
    if (this.tts) this.tts.setMuted(this.muted);
  }

  isMuted() {
    return this.muted;
  }

  async unlock() {
    if (!this.ctx) {
      if (this.initPromise) return this.initPromise;
      this.initPromise = this.initAudio().finally(() => {
        this.initPromise = null;
      });
      return this.initPromise;
    }
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        return;
      }
    }
    this.unlocked = true;
    this.ensureBgm();
  }

  async initAudio() {
    let ctx = null;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      ctx = new Ctor({ latencyHint: 'interactive' });
      this.ctx = ctx;

      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0.0001 : MASTER_LEVEL;

      // Safety limiter so layered hits/jingles never clip harshly.
      this.compressor = ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.003;
      this.compressor.release.value = 0.22;
      this.master.connect(this.compressor);
      this.compressor.connect(ctx.destination);

      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = 1;
      this.sfxBus.connect(this.master);

      this.duckGain = ctx.createGain();
      this.duckGain.gain.value = this.speechActive ? DUCK_LEVEL : 1;
      this.duckGain.connect(this.master);

      this.bgm = createBgm(ctx, this.duckGain);
      this.unlocked = true;

      if (ctx.state === 'suspended') {
        try {
          await ctx.resume();
        } catch {
          // Browser can keep context suspended until a later user gesture.
        }
      }
      if (!this.muted && ctx.state === 'running') this.bgm.start();
    } catch {
      if (this.bgm) {
        try { this.bgm.stop(); } catch {}
      }
      if (ctx && typeof ctx.close === 'function') {
        try { ctx.close(); } catch {}
      }
      this.ctx = null;
      this.master = null;
      this.compressor = null;
      this.sfxBus = null;
      this.duckGain = null;
      this.bgm = null;
      this.unlocked = false;
    }
  }

  ensureBgm() {
    if (!this.ctx || !this.bgm || this.muted) return;
    if (this.ctx.state === 'running') {
      if (!this.bgm.isRunning()) this.bgm.start();
      return;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume()
        .then(() => {
          if (!this.muted && this.bgm && this.ctx?.state === 'running') this.bgm.start();
        })
        .catch(() => {});
    }
  }

  setMuted(value) {
    const next = Boolean(value);
    this.muted = next;
    writeMuted(next);
    if (this.tts) this.tts.setMuted(next);

    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      const param = this.master.gain;
      const current = Math.max(0.0001, param.value);
      param.cancelScheduledValues(now);
      param.setValueAtTime(current, now);
      param.linearRampToValueAtTime(next ? 0.0001 : MASTER_LEVEL, now + 0.045);
    }

    if (this.bgm) {
      if (next) this.bgm.stop();
      else if (this.ctx?.state === 'running') this.bgm.start();
    }
    if (next) {
      this.speechActive = false;
      this.stopRobotVoice({ beep: false });
      this.duckSpeech(false);
      if (this.tts) this.tts.cancel();
    } else {
      this.unlock();
    }
  }

  toggleMuted() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  play(name, opts = {}) {
    const delay = Math.max(0, Number(opts.delay) || 0);
    let played = false;
    if (this.ctx && !this.muted && this.sfxBus) {
      try {
        played = playSfx(name, this.ctx, this.sfxBus, opts);
      } catch {
        played = false;
      }
    }
    if (played) {
      this.lastSfx = name;
      this.sfxCounts[name] = (this.sfxCounts[name] || 0) + 1;
      const entry = { name, delay, at: Date.now() };
      if (keyIsImpact(name)) {
        const scale = comboAudioScale(opts.combo);
        entry.combo = scale.combo;
        entry.pitch = scale.pitch;
        entry.gain = scale.gain;
      }
      this.sfxHistory.push(entry);
      if (this.sfxHistory.length > 200) this.sfxHistory.shift();
    }
    return played;
  }

  tick() {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastTickAt < TICK_INTERVAL_MS) return false;
    this.lastTickAt = now;
    const played = this.play('typewriter');
    if (played) this.typeTicks += 1;
    return played;
  }

  startRobotVoice(expression = 'talking') {
    this.stopRobotVoice({ beep: false });
    if (!this.ctx || this.muted || !this.sfxBus) return false;
    // Short radio handshake beep at the start of every bot transmission.
    if (this.play('radio_open')) this.robotStats.beeps += 1;
    try {
      const layer = createRobotVoiceLayer(this.ctx, this.sfxBus, expression, {
        onCrackle: () => { this.robotStats.crackles += 1; }
      });
      if (!layer) return false;
      this.robotLayer = layer;
      this.robotStats.starts += 1;
      this.robotStats.lastExpression = expression;
      this.robotStats.lastBase = layer.base;
      return true;
    } catch {
      this.robotLayer = null;
      return false;
    }
  }

  stopRobotVoice({ beep = true } = {}) {
    const layer = this.robotLayer;
    if (layer) {
      try { layer.stop(); } catch {}
      this.robotLayer = null;
      this.robotStats.stops += 1;
      if (beep && this.ctx && !this.muted && this.sfxBus) {
        if (this.play('radio_close')) this.robotStats.beeps += 1;
      }
    }
    return Boolean(layer);
  }

  speak(text, expression = 'talking') {
    const clean = String(text ?? '').trim();
    if (!clean) return 0;
    this.duckSpeech(true);
    this.lastSpokenPreset = expression;
    this.startRobotVoice(expression);
    if (this.tts) return this.tts.speak(clean, { expression });
    return Math.min(9000, Math.max(1200, clean.length * 56));
  }

  duckSpeech(active) {
    this.speechActive = Boolean(active);
    if (!this.ctx || !this.duckGain) return;
    const now = this.ctx.currentTime;
    const param = this.duckGain.gain;
    const target = this.speechActive ? DUCK_LEVEL : 1;
    const current = Math.max(0.0001, param.value);
    try {
      param.cancelScheduledValues(now);
      param.setValueAtTime(current, now);
      param.linearRampToValueAtTime(target, now + (this.speechActive ? 0.14 : 0.32));
    } catch {
      // Ignore audio param automation races across browsers.
    }
  }

  endSpeech({ cancel = false } = {}) {
    if (cancel && this.tts) this.tts.cancel();
    this.stopRobotVoice({ beep: !cancel });
    this.duckSpeech(false);
  }

  getDebugState() {
    const masterGain = this.master ? Number(this.master.gain.value.toFixed(4)) : null;
    return {
      supported: Boolean(window.AudioContext || window.webkitAudioContext),
      unlocked: this.unlocked,
      contextState: this.ctx?.state || 'none',
      sampleRate: this.ctx?.sampleRate || 0,
      muted: this.muted,
      masterGain,
      speechActive: this.speechActive,
      duckTarget: this.speechActive ? DUCK_LEVEL : 1,
      duckGain: this.duckGain ? Number(this.duckGain.gain.value.toFixed(3)) : null,
      lastSpokenPreset: this.lastSpokenPreset,
      bgm: this.bgm ? this.bgm.getState() : { running: false, bpm: 0, step: 0, bar: 0, scheduled: 0 },
      sfx: {
        last: this.lastSfx,
        counts: { ...this.sfxCounts },
        history: this.sfxHistory.slice(-160)
      },
      typeTicks: this.typeTicks,
      robot: {
        active: Boolean(this.robotLayer && this.robotLayer.isActive()),
        ...this.robotStats,
        liveCrackles: this.robotLayer ? this.robotLayer.getCrackles() : 0,
        layerBase: this.robotLayer ? this.robotLayer.base : null
      },
      tts: this.tts?.getDebugState ? this.tts.getDebugState() : null
    };
  }
}
