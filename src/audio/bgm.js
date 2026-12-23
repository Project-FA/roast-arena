// Procedural cyber-underground BGM loop: dark synth bass, soft kick, airy hats.
// Uses a lightweight lookahead scheduler (setInterval + AudioContext clock) so
// timing stays tight without pre-rendering or external audio files.

const BPM = 102;
const STEP = 60 / BPM / 4; // 16th note
const STEPS_PER_BAR = 16;
const BARS = 4;
const ROOTS = [55, 43.65, 65.41, 49]; // A1, F1, C2, G1
const BASS_PATTERN = [
  { step: 0, mult: 1, dur: 1.5 },
  { step: 2, mult: 1, dur: 1.2 },
  { step: 4, mult: 1.5, dur: 1.1 },
  { step: 6, mult: 1, dur: 1.5 },
  { step: 8, mult: 1, dur: 1.2 },
  { step: 10, mult: 2, dur: 1.0 },
  { step: 12, mult: 1.5, dur: 1.1 },
  { step: 14, mult: 1, dur: 1.4 }
];
const HAT_STEPS = new Set([2, 6, 10, 14]);

function createNoiseBuffer(ctx) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.8));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 0x1234567;
  for (let i = 0; i < length; i += 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = (seed / 0x80000000) - 1;
  }
  return buffer;
}

export function createBgm(ctx, destination) {
  let timer = null;
  let running = false;
  let stepIndex = 0;
  let nextStepTime = 0;
  let scheduled = 0;
  const noiseBuffer = createNoiseBuffer(ctx);

  // Shared dark lowpass bus for the bass line.
  const bassBus = ctx.createBiquadFilter();
  bassBus.type = 'lowpass';
  bassBus.frequency.value = 340;
  bassBus.Q.value = 3.2;
  bassBus.connect(destination);

  const bassGain = ctx.createGain();
  bassGain.gain.value = 0.62;
  bassGain.connect(bassBus);

  const drumBus = ctx.createGain();
  drumBus.gain.value = 0.72;
  drumBus.connect(destination);

  function scheduleTone(time, { type = 'sine', freq, to = freq, dur, peak, attack = 0.006, dest = drumBus, detune = 0 }) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), time);
    if (to !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), time + dur);
    if (detune) osc.detune.setValueAtTime(detune, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), time + Math.min(attack, dur * 0.45));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  function scheduleNoise(time, { dur, peak, filterType = 'highpass', freq = 7000, to = freq, q = 0.8, dest = drumBus }) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, time);
    if (to !== freq) filter.frequency.exponentialRampToValueAtTime(Math.max(20, to), time + dur);
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(time);
    src.stop(time + dur + 0.03);
  }

  function scheduleStep(globalStep, time) {
    const bar = Math.floor(globalStep / STEPS_PER_BAR) % BARS;
    const step = globalStep % STEPS_PER_BAR;
    const root = ROOTS[bar];

    // Dark synthwave bass line (8th-note pulse with fifth/octave movement).
    const bassHit = BASS_PATTERN.find(note => note.step === step);
    if (bassHit) {
      const freq = root * bassHit.mult;
      const dur = STEP * bassHit.dur;
      scheduleTone(time, { type: 'sawtooth', freq, dur, peak: 0.09, dest: bassGain, detune: -7 });
      scheduleTone(time, { type: 'sawtooth', freq, dur, peak: 0.07, dest: bassGain, detune: 7 });
      scheduleTone(time, { type: 'sine', freq: freq * 0.5, dur: dur * 0.92, peak: 0.1, dest: bassGain });
    }

    // Soft cyber kick on 1 + 3.
    if (step === 0 || step === 8) {
      scheduleTone(time, { type: 'sine', freq: 96, to: 42, dur: 0.18, peak: 0.13, attack: 0.003 });
    }

    // Subtle hi-hat on offbeat 8ths, slightly open on the last one.
    if (HAT_STEPS.has(step)) {
      const open = step === 14;
      scheduleNoise(time, {
        dur: open ? 0.085 : 0.035,
        peak: open ? 0.024 : 0.032,
        filterType: 'highpass',
        freq: 6800,
        q: 0.9
      });
    }

    // Tiny rim tick on 2 + 4 to keep the arcade pulse moving.
    if (step === 4 || step === 12) {
      scheduleNoise(time, {
        dur: 0.05,
        peak: 0.026,
        filterType: 'bandpass',
        freq: 2100,
        to: 1500,
        q: 1.6
      });
    }
  }

  function tick() {
    if (!running) return;
    if (!ctx || ctx.state === 'closed') {
      stop();
      return;
    }
    const now = ctx.currentTime;
    if (nextStepTime < now - 0.2) nextStepTime = now + 0.05;
    while (nextStepTime < now + 0.14) {
      scheduleStep(stepIndex, nextStepTime);
      scheduled += 1;
      stepIndex = (stepIndex + 1) % (STEPS_PER_BAR * BARS);
      nextStepTime += STEP;
    }
  }

  function start() {
    if (running || !ctx) return;
    running = true;
    nextStepTime = ctx.currentTime + 0.08;
    tick();
    timer = setInterval(tick, 35);
  }

  function stop() {
    running = false;
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  return {
    start,
    stop,
    isRunning: () => running,
    getState: () => ({
      running,
      bpm: BPM,
      step: stepIndex,
      bar: Math.floor(stepIndex / STEPS_PER_BAR) + 1,
      scheduled
    })
  };
}
