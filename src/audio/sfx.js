// Procedural arcade SFX built with Web Audio oscillators + filtered noise.
// No sample files, no network requests. Every function schedules nodes against
// AudioContext time so short UI blips and layered impacts stay sample-accurate.

const noiseBuffers = new WeakMap();

// Combo scales both pitch and loudness of impact SFX so higher chains feel sharper.
export function comboAudioScale(combo) {
  const tier = Math.max(1, Math.min(8, Math.round(Number(combo) || 1)));
  return {
    combo: tier,
    pitch: Number((1 + (tier - 1) * 0.065).toFixed(3)),
    gain: Number((1 + (tier - 1) * 0.09).toFixed(3))
  };
}

function getNoiseBuffer(ctx) {
  let buffer = noiseBuffers.get(ctx);
  if (buffer) return buffer;
  const length = Math.max(1, Math.floor(ctx.sampleRate * 1.2));
  buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 0x9e3779b9;
  for (let i = 0; i < length; i += 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = (seed / 0x80000000) - 1;
  }
  noiseBuffers.set(ctx, buffer);
  return buffer;
}

function tone(ctx, destination, {
  type = 'sine',
  freq = 440,
  to = freq,
  start = 0,
  dur = 0.12,
  peak = 0.2,
  attack = 0.004,
  detune = 0
} = {}) {
  const t0 = ctx.currentTime + Math.max(0, start);
  const end = t0 + Math.max(0.02, dur);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, freq), t0);
  if (to !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), end);
  }
  if (detune) osc.detune.setValueAtTime(detune, t0);
  const safePeak = Math.max(0.0002, peak);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(safePeak, t0 + Math.min(Math.max(0.002, attack), dur * 0.5));
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  osc.connect(gain);
  gain.connect(destination);
  osc.start(t0);
  osc.stop(end + 0.03);
  return { osc, gain };
}

function noise(ctx, destination, {
  start = 0,
  dur = 0.12,
  peak = 0.12,
  filterType = 'bandpass',
  freq = 1200,
  to = freq,
  q = 1,
  attack = 0.002
} = {}) {
  const t0 = ctx.currentTime + Math.max(0, start);
  const end = t0 + Math.max(0.02, dur);
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(Math.max(20, freq), t0);
  if (to !== freq) filter.frequency.exponentialRampToValueAtTime(Math.max(20, to), end);
  filter.Q.value = q;
  const gain = ctx.createGain();
  const safePeak = Math.max(0.0002, peak);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(safePeak, t0 + Math.min(Math.max(0.002, attack), dur * 0.5));
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(destination);
  src.start(t0);
  src.stop(end + 0.03);
  return { src, gain };
}

const SFX = {
  click(ctx, dest, start = 0) {
    tone(ctx, dest, { type: 'triangle', freq: 760, to: 1040, start, dur: 0.055, peak: 0.16 });
    tone(ctx, dest, { type: 'sine', freq: 1520, to: 1320, start: start + 0.004, dur: 0.035, peak: 0.055 });
  },

  hover(ctx, dest, start = 0) {
    tone(ctx, dest, { type: 'sine', freq: 1120, to: 1420, start, dur: 0.035, peak: 0.045 });
  },

  typewriter(ctx, dest, start = 0) {
    const base = 1550 + Math.random() * 520;
    tone(ctx, dest, { type: 'square', freq: base, to: base * 0.72, start, dur: 0.013, peak: 0.018 });
    noise(ctx, dest, { start, dur: 0.014, peak: 0.025, filterType: 'highpass', freq: 2800, q: 0.7 });
  },

  send_roast(ctx, dest, start = 0) {
    // Laser charge + airy whoosh.
    tone(ctx, dest, { type: 'sawtooth', freq: 180, to: 920, start, dur: 0.24, peak: 0.12 });
    tone(ctx, dest, { type: 'square', freq: 90, to: 460, start: start + 0.02, dur: 0.2, peak: 0.055 });
    noise(ctx, dest, { start: start + 0.03, dur: 0.34, peak: 0.16, filterType: 'bandpass', freq: 500, to: 3600, q: 1.5 });
    noise(ctx, dest, { start: start + 0.2, dur: 0.16, peak: 0.08, filterType: 'highpass', freq: 2200, q: 0.8 });
  },

  hit_light(ctx, dest, start = 0, opts = {}) {
    // Quick punch: body knock + short low thump; combo raises pitch + intensity.
    const { pitch, gain } = comboAudioScale(opts.combo);
    tone(ctx, dest, { type: 'sine', freq: 190 * pitch, to: 72 * pitch, start, dur: 0.14, peak: Math.min(0.9, 0.34 * gain) });
    tone(ctx, dest, { type: 'triangle', freq: 330 * pitch, to: 110 * pitch, start, dur: 0.065, peak: Math.min(0.9, 0.08 * gain) });
    noise(ctx, dest, { start, dur: 0.085, peak: Math.min(0.9, 0.15 * gain), filterType: 'lowpass', freq: 1100 * pitch, to: 260 * pitch, q: 0.8 });
  },

  hit_heavy(ctx, dest, start = 0, opts = {}) {
    // Vine-boom style bass drop; combo raises pitch + intensity.
    const { pitch, gain } = comboAudioScale(opts.combo);
    tone(ctx, dest, { type: 'sine', freq: 132 * pitch, to: 33 * pitch, start, dur: 0.62, peak: Math.min(0.95, 0.62 * gain) });
    tone(ctx, dest, { type: 'triangle', freq: 88 * pitch, to: 27 * pitch, start: start + 0.01, dur: 0.5, peak: Math.min(0.95, 0.22 * gain) });
    noise(ctx, dest, { start, dur: 0.2, peak: Math.min(0.95, 0.2 * gain), filterType: 'lowpass', freq: 760 * pitch, to: 110 * pitch, q: 0.7 });
    if (opts.crit) {
      tone(ctx, dest, { type: 'sawtooth', freq: 240 * pitch, to: 52 * pitch, start, dur: 0.26, peak: Math.min(0.95, 0.1 * gain) });
      tone(ctx, dest, { type: 'square', freq: 1120 * pitch, to: 440 * pitch, start: start + 0.02, dur: 0.14, peak: Math.min(0.95, 0.09 * gain) });
      noise(ctx, dest, { start: start + 0.02, dur: 0.18, peak: Math.min(0.95, 0.11 * gain), filterType: 'bandpass', freq: 2600 * pitch, to: 900 * pitch, q: 2.2 });
    }
  },

  laugh(ctx, dest, start = 0) {
    // Stuttering robotic cackle.
    const notes = [780, 700, 630, 555, 490, 430, 380];
    notes.forEach((freq, index) => {
      const at = start + index * 0.052;
      tone(ctx, dest, { type: 'square', freq, to: freq * 0.8, start: at, dur: 0.07, peak: 0.095 });
      tone(ctx, dest, { type: 'triangle', freq: freq * 1.5, to: freq * 1.15, start: at, dur: 0.055, peak: 0.035 });
    });
    noise(ctx, dest, { start: start + 0.01, dur: 0.3, peak: 0.035, filterType: 'bandpass', freq: 1300, to: 520, q: 2.5 });
  },

  shocked(ctx, dest, start = 0) {
    // Record scratch + power-down sweep.
    noise(ctx, dest, { start, dur: 0.085, peak: 0.15, filterType: 'bandpass', freq: 2500, to: 700, q: 4 });
    noise(ctx, dest, { start: start + 0.085, dur: 0.075, peak: 0.12, filterType: 'bandpass', freq: 900, to: 2700, q: 3 });
    tone(ctx, dest, { type: 'sawtooth', freq: 980, to: 88, start: start + 0.04, dur: 0.38, peak: 0.17 });
    tone(ctx, dest, { type: 'square', freq: 1700, to: 120, start: start + 0.04, dur: 0.13, peak: 0.09 });
    tone(ctx, dest, { type: 'sine', freq: 72, to: 34, start: start + 0.06, dur: 0.42, peak: 0.28 });
  },

  radio_open(ctx, dest, start = 0) {
    // Short sci-fi radio handshake chirp at the start of a bot transmission.
    tone(ctx, dest, { type: 'square', freq: 880, to: 1320, start, dur: 0.052, peak: 0.045 });
    tone(ctx, dest, { type: 'triangle', freq: 1320, to: 1760, start: start + 0.052, dur: 0.048, peak: 0.05 });
    noise(ctx, dest, { start, dur: 0.06, peak: 0.016, filterType: 'bandpass', freq: 3100, q: 2.4 });
  },

  radio_close(ctx, dest, start = 0) {
    // Falling squelch tail when the transmission ends.
    tone(ctx, dest, { type: 'triangle', freq: 1320, to: 980, start, dur: 0.05, peak: 0.045 });
    tone(ctx, dest, { type: 'square', freq: 880, to: 660, start: start + 0.05, dur: 0.055, peak: 0.032 });
    noise(ctx, dest, { start: start + 0.05, dur: 0.075, peak: 0.018, filterType: 'highpass', freq: 2400, q: 1.4 });
  },

  win(ctx, dest, start = 0) {
    // Short bright arcade victory arpeggio.
    const notes = [
      [523.25, 0.0, 0.12],
      [659.25, 0.085, 0.12],
      [783.99, 0.17, 0.12],
      [1046.5, 0.255, 0.18],
      [1318.5, 0.36, 0.28]
    ];
    notes.forEach(([freq, at, dur]) => {
      tone(ctx, dest, { type: 'triangle', freq, start: start + at, dur, peak: 0.13 });
      tone(ctx, dest, { type: 'square', freq: freq * 0.5, start: start + at, dur: dur * 0.8, peak: 0.035 });
    });
    tone(ctx, dest, { type: 'sine', freq: 2093, start: start + 0.38, dur: 0.25, peak: 0.04 });
    noise(ctx, dest, { start: start + 0.34, dur: 0.28, peak: 0.045, filterType: 'highpass', freq: 4200, q: 0.8 });
  },

  lose(ctx, dest, start = 0) {
    // Descending detuned arcade defeat jingle.
    const notes = [
      [392.0, 0.0, 0.16],
      [329.63, 0.13, 0.16],
      [261.63, 0.26, 0.18],
      [196.0, 0.41, 0.22],
      [146.83, 0.57, 0.38]
    ];
    notes.forEach(([freq, at, dur]) => {
      tone(ctx, dest, { type: 'sawtooth', freq, start: start + at, dur, peak: 0.065, detune: -6 });
      tone(ctx, dest, { type: 'triangle', freq: freq * 0.5, start: start + at, dur, peak: 0.11, detune: 5 });
    });
    tone(ctx, dest, { type: 'sine', freq: 73.42, to: 48, start: start + 0.58, dur: 0.45, peak: 0.24 });
    noise(ctx, dest, { start: start + 0.57, dur: 0.35, peak: 0.04, filterType: 'lowpass', freq: 700, to: 160, q: 0.8 });
  }
};

// Subtle robotic vocoder/ring-mod bed that runs under each TTS line: a low
// pulsing saw hum, hollow sub tone, filtered static crackle and random ticks.
export const ROBOT_VOICE_PROFILES = {
  idle: { base: 56, mod: 23, static: 0.010 },
  talking: { base: 64, mod: 27, static: 0.012 },
  laughing: { base: 76, mod: 32, static: 0.016 },
  shocked: { base: 84, mod: 36, static: 0.018 },
  angry: { base: 50, mod: 21, static: 0.015 }
};

export function createRobotVoiceLayer(ctx, destination, expression = 'talking', { onCrackle = null } = {}) {
  if (!ctx || !destination) return null;
  const profile = Object.prototype.hasOwnProperty.call(ROBOT_VOICE_PROFILES, expression)
    ? ROBOT_VOICE_PROFILES[expression]
    : ROBOT_VOICE_PROFILES.talking;
  const now = ctx.currentTime;
  const nodes = [];
  let stopped = false;
  let crackleTimer = null;
  let crackles = 0;

  const out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, now);
  out.gain.exponentialRampToValueAtTime(0.9, now + 0.055);
  out.connect(destination);

  // Low vocoder hum: saw carrier amplitude-modulated by a slow ring oscillator.
  const humFilter = ctx.createBiquadFilter();
  humFilter.type = 'lowpass';
  humFilter.frequency.value = 430;
  humFilter.Q.value = 1.6;
  humFilter.connect(out);

  const hum = ctx.createOscillator();
  hum.type = 'sawtooth';
  hum.frequency.value = profile.base;
  const ring = ctx.createGain();
  ring.gain.value = 0.017;
  const modulator = ctx.createOscillator();
  modulator.type = 'sine';
  modulator.frequency.value = profile.mod;
  const modDepth = ctx.createGain();
  modDepth.gain.value = 0.011;
  modulator.connect(modDepth);
  modDepth.connect(ring.gain);
  hum.connect(ring);
  ring.connect(humFilter);

  // Hollow sub-octave sine gives the voice a heavier machine body.
  const sub = ctx.createOscillator();
  sub.type = 'sine';
  sub.frequency.value = profile.base * 1.5;
  const subGain = ctx.createGain();
  subGain.gain.value = 0.011;
  sub.connect(subGain);
  subGain.connect(humFilter);

  // Digital static crackle bed with a fast square LFO gating.
  const staticSrc = ctx.createBufferSource();
  staticSrc.buffer = getNoiseBuffer(ctx);
  staticSrc.loop = true;
  const staticFilter = ctx.createBiquadFilter();
  staticFilter.type = 'bandpass';
  staticFilter.frequency.value = 2500;
  staticFilter.Q.value = 0.8;
  const staticGain = ctx.createGain();
  const staticBase = profile.static * 0.42;
  staticGain.gain.value = staticBase;
  const staticLfo = ctx.createOscillator();
  staticLfo.type = 'square';
  staticLfo.frequency.value = 17;
  const staticDepth = ctx.createGain();
  staticDepth.gain.value = staticBase * 0.72;
  staticLfo.connect(staticDepth);
  staticDepth.connect(staticGain.gain);
  staticSrc.connect(staticFilter);
  staticFilter.connect(staticGain);
  staticGain.connect(out);

  for (const source of [hum, modulator, sub, staticSrc, staticLfo]) {
    source.start(now);
    nodes.push(source);
  }

  // Sparse random static ticks layered over the bed while the bot talks.
  const scheduleCrackle = () => {
    if (stopped) return;
    crackleTimer = setTimeout(() => {
      if (stopped) return;
      try {
        noise(ctx, out, {
          start: 0,
          dur: 0.016 + Math.random() * 0.026,
          peak: 0.012 + Math.random() * 0.016,
          filterType: 'bandpass',
          freq: 1700 + Math.random() * 2300,
          q: 2.6
        });
      } catch {
        // Ignore scheduling races if context is suspended/closed.
      }
      crackles += 1;
      if (onCrackle) onCrackle(crackles);
      scheduleCrackle();
    }, 130 + Math.random() * 220);
  };
  scheduleCrackle();

  function stop({ fade = 0.075 } = {}) {
    if (stopped) return;
    stopped = true;
    if (crackleTimer !== null) {
      clearTimeout(crackleTimer);
      crackleTimer = null;
    }
    const t = ctx.currentTime;
    try {
      out.gain.cancelScheduledValues(t);
      out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), t);
      out.gain.exponentialRampToValueAtTime(0.0001, t + fade);
    } catch {
      // Context may already be suspended.
    }
    const end = t + fade + 0.03;
    for (const source of nodes) {
      try { source.stop(end); } catch {}
    }
    setTimeout(() => {
      try { out.disconnect(); } catch {}
    }, Math.ceil((fade + 0.12) * 1000));
  }

  return {
    stop,
    isActive: () => !stopped,
    getCrackles: () => crackles,
    base: profile.base,
    mod: profile.mod
  };
}

export const SFX_NAMES = Object.keys(SFX);

export function playSfx(name, ctx, destination, opts = {}) {
  const key = name === 'critical' ? 'hit_heavy' : name;
  const voice = SFX[key];
  if (!voice || !ctx || !destination) return false;
  const delay = Math.max(0, Number(opts.delay) || 0);
  const options = key === 'hit_heavy' ? { ...opts, crit: Boolean(opts.crit || name === 'critical') } : opts;
  voice(ctx, destination, delay, options);
  return true;
}
