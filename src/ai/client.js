// Smart Local Roast Engine — 100% offline, tanpa API eksternal.
// Engine membaca kekuatan, tema, panjang, variasi, dan combo dari roast pemain,
// lalu memilih balasan yang belum pernah dipakai dalam sesi yang sama.

import {
  THEME_META,
  THEME_KEYWORDS,
  HARSH_WORDS,
  DIRECT_HIT_WORDS,
  THEME_LINES,
  CONDITION_LINES,
  MODE_LINES,
  CALLBACK_OPENERS,
  FINISHER_LINES,
  VICTORY_LINES
} from './roastBank.js';

const EXPRESSIONS = ['idle', 'talking', 'laughing', 'shocked', 'angry'];
const THEME_PRIORITY = { bot: 1.3, fisik: 1.15, skill: 1.15, asmara: 1.08, uang: 1.08, malas: 1.02, kasar: 1.1 };
const SOLID_THRESHOLD = 46;
const CRIT_THRESHOLD = 78;
const COMBO_CRIT_THRESHOLD = 66;

// Arena modes tune the bot's counter damage and critical potency. NORMAL keeps
// the original balance exactly; ROOKIE softens counterattacks; SAVAGE makes
// RoastBot hit much harder and turns critical hits into heavier finishers.
export const ARENA_MODES = {
  rookie: {
    id: 'rookie',
    label: 'ROOKIE',
    hint: 'ROOKIE — damage bot lebih ringan, cocok pemanasan.',
    botDamageMul: 0.62,
    botMinDamage: 2,
    botMaxDamage: 20,
    critDamageBonus: 0
  },
  normal: {
    id: 'normal',
    label: 'NORMAL',
    hint: 'NORMAL — aturan standar arena.',
    botDamageMul: 1,
    botMinDamage: 0,
    botMaxDamage: 24,
    critDamageBonus: 0
  },
  savage: {
    id: 'savage',
    label: 'SAVAGE',
    hint: 'SAVAGE — bot jauh lebih galak, damage & crit lebih pedas!',
    botDamageMul: 1.5,
    botMinDamage: 6,
    botMaxDamage: 36,
    critDamageBonus: 4
  }
};

export function normalizeArenaMode(value) {
  const key = String(value ?? '').trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(ARENA_MODES, key) ? key : 'normal';
}

export function getArenaMode(value) {
  return ARENA_MODES[normalizeArenaMode(value)];
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const MAX_INPUT_CHARS = 2000;

function clampInput(value) {
  return String(value ?? '').trim().slice(0, MAX_INPUT_CHARS);
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function normalizeRoast(value) {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const WORD_SUFFIXES = ['', 'mu', 'ku', 'nya', 'kan', 'an', 'i', 'in', 'lah', 'kah', 'pun'];

function keywordHit(haystack, keyword) {
  const key = normalizeRoast(keyword);
  if (!key || !haystack) return false;
  if (key.includes(' ')) return ` ${haystack} `.includes(` ${key} `);
  const tokens = haystack.split(' ');
  // Cocokkan kata utuh + sufiks umum Indonesia ("robotmu", "gajian", "mukanya").
  // Dengan begitu "kaya" tidak menangkap "kayak" dan "bot" tidak menangkap "botak".
  return tokens.some(token => WORD_SUFFIXES.some(suffix => token === key + suffix));
}

function censorHarsh(text) {
  let out = String(text ?? '');
  for (const word of HARSH_WORDS) {
    const re = new RegExp(`\\b${escapeRegex(word)}\\w*`, 'gi');
    out = out.replace(re, '[Sensor]');
  }
  return out;
}

export function extractQuote(rawText) {
  const clean = clampInput(rawText)
    .replace(/\s+/g, ' ')
    .replace(/^["“”']+|["“”']+$/g, '');
  if (!clean) return 'roast kosong';

  const clauses = clean.split(/[.!?;,\n]+/).map(part => part.trim()).filter(Boolean);
  let chosen =
    clauses.find(part => part.length >= 14 && part.length <= 40) ||
    clauses.find(part => part.length <= 46) ||
    clauses.find(Boolean) ||
    clean;

  chosen = censorHarsh(chosen);
  if (chosen.length > 44) {
    const words = chosen.split(' ');
    let shortened = '';
    for (const word of words) {
      const next = shortened ? `${shortened} ${word}` : word;
      if (next.length > 44) break;
      shortened = next;
    }
    chosen = shortened || chosen.slice(0, 44);
    if (chosen.length < clean.length) chosen += '…';
  }

  return chosen.replace(/[.,;:!?]+$/g, '').trim() || 'roast kosong';
}

/**
 * Analisis roast pemain tanpa efek samping.
 * Return power 0-100, tema dominan, jumlah tema, direct hit, dan statistik lain.
 */
export function analyzeRoast(userRoast, { repeatCount = 0 } = {}) {
  const raw = clampInput(userRoast);
  const normalized = normalizeRoast(raw);
  const tokens = normalized ? normalized.split(' ') : [];
  const words = tokens.length;
  const chars = raw.length;
  const quote = extractQuote(raw);

  const matches = {};
  let distinctThemes = 0;
  let totalHits = 0;
  let dominant = null;
  let dominantScore = -1;
  let dominantPriority = -1;

  for (const [theme, keywords] of Object.entries(THEME_KEYWORDS)) {
    const hits = keywords.filter(keyword => keywordHit(normalized, keyword));
    if (!hits.length) continue;
    const score = hits.length;
    matches[theme] = { score, hits, keywords: hits };
    distinctThemes += 1;
    totalHits += score;
    const priority = THEME_PRIORITY[theme] || 1;
    if (score > dominantScore || (score === dominantScore && priority > dominantPriority)) {
      dominant = theme;
      dominantScore = score;
      dominantPriority = priority;
    }
  }

  const directHit = DIRECT_HIT_WORDS.some(keyword => keywordHit(normalized, keyword));
  const harshWords = HARSH_WORDS.filter(word => new RegExp(`\\b${escapeRegex(word)}\\b`).test(normalized));
  const lettersOnly = tokens.join('');
  const vowels = (lettersOnly.match(/[aiueo]/g) || []).length;
  const vowelRatio = lettersOnly.length ? vowels / lettersOnly.length : 0;
  const keyboardSmash =
    tokens.some(token => token.length >= 5 && !/[aiueo]/.test(token)) ||
    /(.)\1{3,}/.test(normalized) ||
    (tokens.length === 1 && tokens[0].length >= 8 && vowelRatio < 0.25);
  const short = words <= 2 || chars <= 8;

  let theme = dominant;
  if (!theme) theme = (short || keyboardSmash || !normalized) ? 'ngawur' : 'umum';

  const uniqueRatio = words ? new Set(tokens).size / words : 0;
  const repeat = repeatCount > 0;
  const repeatedPenalty = repeat ? Math.min(26, 10 + repeatCount * 6) : 0;

  let power = 18;
  power += clamp((chars - 10) / 4.5, 0, 20);
  power += clamp((words - 2) * 1.1, 0, 14);
  if (totalHits > 0) power += 6 + Math.min(6, totalHits * 1.5);
  if (distinctThemes >= 2) power += 5;
  if (distinctThemes >= 3) power += 4;
  if (directHit) power += 6;
  if (harshWords.length) power += 2;
  if (/[!?]/.test(raw)) power += 2;
  const alpha = raw.replace(/[^A-Za-z]/g, '');
  const upperRatio = alpha ? (alpha.match(/[A-Z]/g) || []).length / alpha.length : 0;
  if (alpha.length >= 4 && upperRatio >= 0.5) power += 1;
  if (words >= 5 && uniqueRatio >= 0.8) power += 3;
  if (words >= 4 && uniqueRatio < 0.45) power -= 4;
  if (words <= 1) power -= 10;
  else if (words <= 2) power -= 8;
  power -= repeatedPenalty;

  // Input ngawur tetap lucu, tapi tidak boleh jadi pukulan berat.
  if (theme === 'ngawur') power = Math.min(power, repeat ? 12 : 25);

  power = clamp(Math.round(power), 0, 100);

  let tier = 'weak';
  if (power >= 80) tier = 'brutal';
  else if (power >= 66) tier = 'strong';
  else if (power >= SOLID_THRESHOLD) tier = 'solid';
  else if (power >= 30) tier = 'light';

  return {
    raw,
    normalized,
    quote,
    theme,
    themeLabel: THEME_META[theme]?.label || THEME_META.umum.label,
    matches,
    matchedKeywords: totalHits,
    distinctThemes,
    dominant,
    directHit,
    harshWords,
    short,
    keyboardSmash,
    repeat,
    repeatCount,
    words,
    chars,
    uniqueRatio,
    power,
    tier
  };
}

function randomIndex(rng, length) {
  if (length <= 1) return 0;
  const value = Number(rng());
  const safe = Number.isFinite(value) ? value : 0.5;
  return Math.min(length - 1, Math.max(0, Math.floor(safe * length)));
}

function renderTemplate(template, quote) {
  return String(template).replace(/\{quote\}/g, () => quote).replace(/\s+/g, ' ').trim();
}

function chooseExpression(analysis, power, combo, crit) {
  if (analysis.theme === 'ngawur') return 'laughing';
  if (crit) return 'shocked';
  if (analysis.theme === 'kasar' && power >= 35) return 'angry';
  if (combo >= 3 && power >= 55) return 'angry';
  if (analysis.theme === 'bot' && power >= 62 && power < CRIT_THRESHOLD) return 'angry';
  if (power >= 68) return 'angry';
  if (power < 28) return 'laughing';
  if (power < 42) return 'idle';
  return 'talking';
}

function counterDamage(expression, power, rng) {
  const jitter = Math.floor(clamp(Number(rng()) || 0, 0, 0.999) * 3); // 0..2
  let base;
  switch (expression) {
    case 'shocked':
      base = 5 + power * 0.05;
      return clamp(Math.round(base) + jitter, 5, 11);
    case 'angry':
      base = 13 + power * 0.08;
      return clamp(Math.round(base) + jitter, 14, 24);
    case 'talking':
      base = 9 + power * 0.055;
      return clamp(Math.round(base) + jitter, 9, 16);
    case 'idle':
      base = 12 + power * 0.05;
      return clamp(Math.round(base) + jitter, 12, 16);
    case 'laughing':
    default:
      base = 10 + power * 0.08;
      return clamp(Math.round(base) + jitter, 10, 14);
  }
}

function chooseTitle(analysis, power, combo, crit) {
  if (crit && combo >= 2) return 'Sultan Roast Sejati';
  if (crit) return 'Penghancur Sirkuit';
  if (combo >= 3) return 'Raja Combo Arena';
  if (combo >= 2) return 'Arsitek Kata Pedas';
  if (power >= 68) return THEME_META[analysis.theme]?.title || 'Penantang Panggung';
  if (analysis.directHit && power >= 45) return 'Pengganggu Server';
  return null;
}

function noQuoteLines(theme) {
  const bank = THEME_LINES[theme] || THEME_LINES.umum;
  return bank
    .map((line, index) => ({ line, index }))
    .filter(item => !item.line.includes('{quote}'));
}

export function createLocalRoastEngine({ rng = Math.random } = {}) {
  let usedTemplates = new Set();
  let usedDialogs = new Set();
  let seenInputs = new Map();
  let bags = new Map();
  let normalCycle = 0;
  let combo = 0;
  let bestCombo = 0;
  let turn = 0;
  let bestTitle = null;
  let lastMode = 'normal';
  let lastDeck = null;

  function reset() {
    usedTemplates = new Set();
    usedDialogs = new Set();
    seenInputs = new Map();
    bags = new Map();
    normalCycle = 0;
    combo = 0;
    bestCombo = 0;
    turn = 0;
    bestTitle = null;
    lastMode = 'normal';
    lastDeck = null;
  }

  // Shuffle-bag per kategori: item diambil acak tanpa pengembalian sampai satu
  // siklus habis, lalu dikocok ulang. Item pertama siklus baru tidak boleh sama
  // dengan item terakhir siklus sebelumnya supaya tidak ada duplikat beruntun.
  function drawIndex(deckKey, length) {
    if (!length) return -1;
    let bag = bags.get(deckKey);
    if (!bag) {
      bag = { queue: [], last: -1, cycles: 0, draws: 0 };
      bags.set(deckKey, bag);
    }
    if (!bag.queue.length) {
      const queue = Array.from({ length }, (_, index) => index);
      for (let i = queue.length - 1; i > 0; i -= 1) {
        const j = randomIndex(rng, i + 1);
        [queue[i], queue[j]] = [queue[j], queue[i]];
      }
      if (queue.length > 1 && queue[0] === bag.last) {
        const swapWith = 1 + randomIndex(rng, queue.length - 1);
        [queue[0], queue[swapWith]] = [queue[swapWith], queue[0]];
      }
      bag.queue = queue;
      bag.cycles += 1;
    }
    const index = bag.queue.shift();
    bag.last = index;
    bag.draws += 1;
    return index;
  }

  function drawFromBag(deckKey, lines, quote) {
    if (!Array.isArray(lines) || !lines.length) return null;
    const maxAttempts = lines.length;
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      const index = drawIndex(deckKey, lines.length);
      if (index < 0) return null;
      const template = lines[index];
      if (typeof template !== 'string' || !template.trim()) continue;
      const dialog = renderTemplate(template, quote);
      if (!dialog || usedDialogs.has(dialog)) continue;
      usedTemplates.add(`${deckKey}#${index}`);
      usedDialogs.add(dialog);
      lastDeck = deckKey;
      return { text: dialog, deck: deckKey, index };
    }
    return null;
  }

  function buildNormalDialog(theme, mode, quote) {
    // Rotasi 4 slot: tema, mode, tema, kondisi normal. Tiap kategori punya bag
    // sendiri, jadi tema quick chip tetap dominan tanpa mode/condition menganggur.
    const slot = normalCycle % 4;
    normalCycle += 1;
    if (slot === 1) {
      const modePick = drawFromBag(`mode:${mode}`, MODE_LINES[mode] || MODE_LINES.normal, quote);
      if (modePick) return modePick;
    }
    if (slot === 3) {
      const normalPick = drawFromBag('cond:normal', CONDITION_LINES.normal, quote);
      if (normalPick) return normalPick;
    }
    const themePick = drawFromBag(
      `theme:${theme}`,
      THEME_LINES[theme] || THEME_LINES.umum,
      quote
    );
    if (themePick) return themePick;
    return drawFromBag('theme:umum', THEME_LINES.umum, quote);
  }

  function buildDialog(theme, quote) {
    const bank = THEME_LINES[theme] || THEME_LINES.umum;

    // Fase 1: kalimat utuh dari tema yang belum terpakai.
    const fresh = [];
    for (let index = 0; index < bank.length; index += 1) {
      const key = `full:${theme}:${index}`;
      if (usedTemplates.has(key)) continue;
      const dialog = renderTemplate(bank[index], quote);
      if (!usedDialogs.has(dialog)) fresh.push({ key, dialog });
    }
    if (fresh.length) {
      const picked = fresh[randomIndex(rng, fresh.length)];
      usedTemplates.add(picked.key);
      usedDialogs.add(picked.dialog);
      return picked.dialog;
    }

    // Fase 2: kombinasi opener + punchline tema (12 x 10 = 120 variasi).
    const combos = [];
    const punchlines = noQuoteLines(theme);
    for (let openerIndex = 0; openerIndex < CALLBACK_OPENERS.length; openerIndex += 1) {
      for (const punch of punchlines) {
        const key = `combo:${theme}:${openerIndex}:${punch.index}`;
        if (usedTemplates.has(key)) continue;
        const dialog = `${renderTemplate(CALLBACK_OPENERS[openerIndex], quote)} ${renderTemplate(punch.line, quote)}`;
        if (!usedDialogs.has(dialog)) combos.push({ key, dialog });
      }
    }
    if (combos.length) {
      const picked = combos[randomIndex(rng, combos.length)];
      usedTemplates.add(picked.key);
      usedDialogs.add(picked.dialog);
      return picked.dialog;
    }

    // Fase 3: kalimat utuh dari tema lain yang belum terpakai.
    const fallback = [];
    for (const [otherTheme, lines] of Object.entries(THEME_LINES)) {
      for (let index = 0; index < lines.length; index += 1) {
        const key = `full:${otherTheme}:${index}`;
        if (usedTemplates.has(key)) continue;
        const dialog = renderTemplate(lines[index], quote);
        if (!usedDialogs.has(dialog)) fallback.push({ key, dialog });
      }
    }
    if (fallback.length) {
      const picked = fallback[randomIndex(rng, fallback.length)];
      usedTemplates.add(picked.key);
      usedDialogs.add(picked.dialog);
      return picked.dialog;
    }

    // Fase 4: jaring pengaman untuk sesi ekstrem (>200 balasan). Tetap unik.
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const opener = CALLBACK_OPENERS[(turn + attempt) % CALLBACK_OPENERS.length];
      const punch = punchlines[(turn + attempt) % Math.max(1, punchlines.length)];
      const base = renderTemplate(opener, quote);
      const dialog = `${base} ${renderTemplate(punch?.line || THEME_LINES.umum[0], quote)} (catatan arena #${turn}-${attempt})`;
      if (!usedDialogs.has(dialog)) {
        usedDialogs.add(dialog);
        return dialog;
      }
    }
    return `Arena kehabisan kata, tapi kamu tetap dapat poin karena sudah bertahan sampai turn ${turn}.`;
  }

  function roast(userRoast, context = {}) {
    const raw = clampInput(userRoast);
    const norm = normalizeRoast(raw) || '(kosong)';
    const repeatCount = seenInputs.get(norm) || 0;
    seenInputs.set(norm, repeatCount + 1);
    const mode = getArenaMode(context.mode);
    lastMode = mode.id;

    const analysis = analyzeRoast(raw, { repeatCount });
    turn += 1;

    const repeat = repeatCount > 0;
    const solid = analysis.power >= SOLID_THRESHOLD && !repeat;
    if (solid) combo += 1;
    else combo = 0;
    bestCombo = Math.max(bestCombo, combo);

    const comboBonus = combo >= 2 ? Math.min(12, (combo - 1) * 3) : 0;
    const comboPower = combo >= 2 ? Math.min(10, (combo - 1) * 2) : 0;
    const power = clamp(Math.round(analysis.power + comboPower), 0, 100);
    const crit =
      !repeat &&
      (power >= CRIT_THRESHOLD ||
        (power >= COMBO_CRIT_THRESHOLD && (analysis.distinctThemes >= 2 || analysis.directHit)));

    let expression = chooseExpression(analysis, power, combo, crit);
    let damageToAi = clamp(
      Math.round(4 + power * 0.35 + comboBonus + (crit ? 5 + mode.critDamageBonus : 0)),
      5,
      46
    );
    let damageToPlayer = counterDamage(expression, power, rng);
    damageToPlayer = clamp(
      Math.round(damageToPlayer * mode.botDamageMul),
      mode.botMinDamage,
      mode.botMaxDamage
    );

    const aiHP = Number(context.aiHP);
    const playerHP = Number(context.playerHP);
    const hasAiHP = Number.isFinite(aiHP);
    const hasPlayerHP = Number.isFinite(playerHP);
    const lethalAi = hasAiHP && damageToAi >= aiHP;
    const lethalPlayer = !lethalAi && hasPlayerHP && damageToPlayer >= playerHP;

    if (lethalAi) {
      expression = 'shocked';
      // finishing blow membuat RoastBot terhuyung; pemain tidak ikut tumbang.
      if (hasPlayerHP) damageToPlayer = Math.max(0, Math.min(damageToPlayer, playerHP - 1));
    } else if (lethalPlayer) {
      expression = 'laughing';
    }

    const titleCandidate = chooseTitle(analysis, power, combo, crit);
    if (titleCandidate) bestTitle = titleCandidate;
    const title = titleCandidate || bestTitle || (lethalAi ? 'Sultan Roast Sejati' : 'Pejuang Keyboard');

    // Kategori kondisi diprioritaskan sesuai situasi duel; tiap kategori punya
    // shuffle-bag sendiri dan usedDialogs mencegah duplikat persis satu match.
    let picked = null;
    if (lethalAi) picked = drawFromBag('finisher', FINISHER_LINES, analysis.quote);
    else if (lethalPlayer) picked = drawFromBag('victory', VICTORY_LINES, analysis.quote);
    else if (crit) picked = drawFromBag('cond:crit', CONDITION_LINES.crit, analysis.quote);
    else if (combo >= 2) picked = drawFromBag('cond:combo', CONDITION_LINES.combo, analysis.quote);
    else if (
      (hasPlayerHP && playerHP <= 25) ||
      (hasAiHP && aiHP <= 25)
    ) {
      picked = drawFromBag('cond:near-death', CONDITION_LINES.nearDeath, analysis.quote);
    } else {
      picked = buildNormalDialog(analysis.theme, mode.id, analysis.quote);
    }

    let dialog = picked?.text || null;
    if (!dialog) {
      dialog = buildDialog(analysis.theme, analysis.quote);
      lastDeck = 'fallback';
    }

    const tierLabels = {
      weak: 'LEMAH',
      light: 'TIPIS',
      solid: 'SOLID',
      strong: 'PEDAS',
      brutal: 'BRUTAL'
    };

    return {
      dialog,
      expression: EXPRESSIONS.includes(expression) ? expression : 'talking',
      damage_to_player: clamp(Math.round(damageToPlayer), 0, 36),
      damage_to_ai: clamp(Math.round(damageToAi), 0, 46),
      title,
      mode: mode.id,
      mode_label: mode.label,
      theme: analysis.theme,
      theme_label: analysis.themeLabel,
      power,
      tier: tierLabels[analysis.tier] || 'SOLID',
      combo,
      best_combo: bestCombo,
      crit,
      lethal: lethalAi ? 'ai' : lethalPlayer ? 'player' : null,
      direct_hit: analysis.directHit,
      matched_keywords: analysis.matchedKeywords,
      distinct_themes: analysis.distinctThemes,
      quote: analysis.quote,
      turn,
      dialog_deck: picked?.deck || lastDeck || 'fallback'
    };
  }

  return {
    roast,
    generate: roast,
    reset,
    getState: () => ({
      turn,
      combo,
      bestCombo,
      bestTitle,
      lastMode,
      usedDialogs: usedDialogs.size,
      usedTemplates: usedTemplates.size,
      decks: Object.fromEntries(
        [...bags.entries()].map(([key, bag]) => [
          key,
          { draws: bag.draws, cycles: bag.cycles, left: bag.queue.length }
        ])
      )
    })
  };
}

// Kompatibilitas pemanggilan lama. Tidak ada fetch, tidak ada API key.
let sharedEngine = null;
export async function roastWithAI(userRoast, _history = [], context = {}) {
  if (!sharedEngine) sharedEngine = createLocalRoastEngine();
  return sharedEngine.roast(userRoast, context);
}

export const ROAST_BANK_STATS = {
  themes: Object.keys(THEME_LINES).length,
  themeLines: Object.values(THEME_LINES).reduce((total, lines) => total + lines.length, 0),
  themeLinesPerTheme: Object.fromEntries(
    Object.entries(THEME_LINES).map(([theme, lines]) => [theme, lines.length])
  ),
  conditionLines: Object.fromEntries(
    Object.entries(CONDITION_LINES).map(([key, lines]) => [key, lines.length])
  ),
  modeLines: Object.fromEntries(
    Object.entries(MODE_LINES).map(([key, lines]) => [key, lines.length])
  ),
  openers: CALLBACK_OPENERS.length,
  finishers: FINISHER_LINES.length,
  victoryLines: VICTORY_LINES.length
};
