const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Male, deep, slightly robotic radio-host profile. Pitch stays in the 0.55-0.85
// band so RoastBot reads as a heavy male bot even on high-pitched system voices.
const EXPRESSION_VOICE = {
  idle: { pitch: 0.64, rate: 0.95 },
  talking: { pitch: 0.72, rate: 1.0 },
  laughing: { pitch: 0.84, rate: 1.18 },
  shocked: { pitch: 0.78, rate: 1.1 },
  angry: { pitch: 0.55, rate: 1.05 }
};

const NATURAL_VOICE = /(natural|neural|premium|enhanced|wavenet|online|google|microsoft)/i;
const MALE_VOICE = /(male|pria|laki[\s-]?laki|andika|ardi|arif|budi|rizky|dimas|bayu|agus|hendra|eko|joko|google bahasa indonesia|david|mark|guy|ryan|christopher|eric|roger|steffan|george|daniel|alex|fred|james|oliver|thomas|aaron|arthur|gordon|rishi|liam|william)/i;
const FEMALE_VOICE = /(female|wanita|perempuan|gadis|damayanti|siti|dewi|sari|putri|ayu|indah|nova|zira|samantha|victoria|karen|moira|tessa|fiona|susan|hazel|salli|joanna|kendra|kimberly|ivy|aria|jenny|michelle|sonia|libby|maisie)/i;
const INDONESIAN_MALE_NAMES = /(google bahasa indonesia|andika|ardi|arif|budi|rizky|dimas|bayu|agus|hendra|eko|joko)/i;
const ENGLISH_MALE_NAMES = /(david|mark|guy|ryan|christopher|eric|roger|steffan|george|daniel|alex|fred|james|oliver|thomas|aaron|arthur|gordon|rishi|liam|william)/i;

function describeVoice(voice) {
  const name = String(voice?.name || '');
  const lang = String(voice?.lang || '').toLowerCase();
  const isMale = MALE_VOICE.test(name) || INDONESIAN_MALE_NAMES.test(name);
  const isFemale = !isMale && FEMALE_VOICE.test(name);
  const natural = NATURAL_VOICE.test(name);
  let score = 0;
  let tier = 'other';

  if (/^id([-_]|$)/.test(lang)) {
    if (isMale) {
      score = 220;
      tier = 'id-male';
    } else if (!isFemale) {
      // Unknown-gender Indonesian voices (e.g. newer Google/Microsoft id-ID
      // voices) are usually deep default male voices; keep them ahead of English.
      score = 190;
      tier = 'id-natural';
    } else {
      score = 120;
      tier = 'id-female';
    }
  } else if (/^ms([-_]|$)/.test(lang)) {
    score = isMale ? 150 : (isFemale ? 70 : 105);
    tier = isMale ? 'ms-male' : 'ms';
  } else if (/^en([-_]|$)/.test(lang)) {
    if (isMale) {
      score = natural ? 165 : 140;
      tier = natural ? 'en-male-natural' : 'en-male';
    } else {
      score = natural ? 65 : 40;
      tier = 'en-fallback';
    }
  } else {
    score = natural ? 55 : 20;
    tier = 'other-natural';
  }

  if (natural) score += 24;
  if (voice?.localService) score += 4;
  if (voice?.default) score += 2;
  // Explicitly boost the requested male id-ID names so they always win ties.
  if (INDONESIAN_MALE_NAMES.test(name)) score += 30;
  if (ENGLISH_MALE_NAMES.test(name)) score += 8;

  return {
    name,
    lang: voice?.lang || '',
    local: Boolean(voice?.localService),
    natural,
    male: isMale,
    female: isFemale,
    gender: isMale ? 'male' : (isFemale ? 'female' : 'unknown'),
    tier,
    score
  };
}

export class TTS {
  constructor() {
    let stored = false;
    try {
      stored = localStorage.getItem('roastMuted') === 'true';
    } catch {
      stored = false;
    }
    this.muted = stored;
    let synthesis = null;
    try {
      synthesis = (typeof window !== 'undefined' && window.speechSynthesis) || null;
    } catch {
      synthesis = null;
    }
    this.synthesis = synthesis;
    this.voices = [];
    this.lastVoice = null;
    this.lastPreset = null;
    this.lastLang = 'id-ID';

    if (this.synthesis) {
      this.refreshVoices();
      try {
        const handler = () => this.refreshVoices();
        if (typeof this.synthesis.addEventListener === 'function') {
          this.synthesis.addEventListener('voiceschanged', handler);
        } else {
          this.synthesis.onvoiceschanged = handler;
        }
      } catch {
        // Some embedded browsers expose speechSynthesis without events.
      }
    }
  }

  refreshVoices() {
    if (!this.synthesis) return [];
    try {
      const voices = this.synthesis.getVoices();
      if (Array.isArray(voices) && voices.length) this.voices = voices;
    } catch {
      this.voices = [];
    }
    return this.voices;
  }

  // Priority: id-ID male (Google Bahasa Indonesia / Andika / Ardi) > generic
  // id-ID natural > English natural male > Malay male > any Indonesian voice.
  pickVoice() {
    const voices = this.voices.length ? this.voices : this.refreshVoices();
    if (!voices.length) return null;
    const sorted = voices
      .map(voice => ({ voice, meta: describeVoice(voice) }))
      .sort((a, b) => b.meta.score - a.meta.score);
    return sorted[0].voice;
  }

  setMuted(value) {
    this.muted = Boolean(value);
    try {
      localStorage.setItem('roastMuted', String(this.muted));
    } catch {
      // Ignore storage failures.
    }
    if (this.muted) this.cancel();
  }

  cancel() {
    if (!this.synthesis) return;
    try {
      this.synthesis.cancel();
    } catch {
      // Browser speech synthesis can throw if it is not available yet.
    }
  }

  // Speak immediately and return the estimated duration so the typewriter stays in sync.
  speak(text, { expression = 'talking' } = {}) {
    const clean = String(text ?? '').trim();
    if (!clean) return 0;

    const preset = Object.prototype.hasOwnProperty.call(EXPRESSION_VOICE, expression)
      ? EXPRESSION_VOICE[expression]
      : EXPRESSION_VOICE.talking;
    const speechMs = clamp((clean.length * 56) / preset.rate, 1200, 9000);
    this.lastPreset = { expression, pitch: preset.pitch, rate: preset.rate };

    if (this.muted) {
      this.cancel();
      return clamp(clean.length * 20, 700, 3200);
    }
    if (!this.synthesis || typeof SpeechSynthesisUtterance === 'undefined') {
      return speechMs;
    }

    try {
      // Always flush any previous utterance before starting the new dialog.
      this.synthesis.cancel();
      if (typeof this.synthesis.resume === 'function') {
        try { this.synthesis.resume(); } catch {}
      }
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = 'id-ID';
      utterance.pitch = preset.pitch;
      utterance.rate = preset.rate;
      utterance.volume = 1;
      utterance.onerror = () => {};

      const voice = this.pickVoice();
      if (voice) {
        utterance.voice = voice;
        const meta = describeVoice(voice);
        this.lastVoice = {
          name: meta.name,
          lang: meta.lang,
          local: meta.local,
          natural: meta.natural,
          male: meta.male,
          gender: meta.gender,
          tier: meta.tier
        };
      } else {
        this.lastVoice = null;
      }
      this.lastLang = utterance.lang;
      this.synthesis.speak(utterance);
    } catch {
      // Browser speech synthesis can be unavailable in headless or restricted contexts.
    }
    return speechMs;
  }

  getDebugState() {
    let speaking = false;
    let pending = false;
    try {
      speaking = Boolean(this.synthesis?.speaking);
      pending = Boolean(this.synthesis?.pending);
    } catch {
      // Some browsers expose speechSynthesis but throw on state reads.
    }
    return {
      muted: this.muted,
      hasSynthesis: Boolean(this.synthesis),
      voiceCount: this.voices.length,
      lastVoice: this.lastVoice,
      lastPreset: this.lastPreset,
      lastLang: this.lastLang,
      speaking,
      pending
    };
  }
}

export const __voiceTestUtils = { describeVoice, EXPRESSION_VOICE };
