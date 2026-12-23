import { createLocalRoastEngine, ARENA_MODES, normalizeArenaMode } from '../ai/client.js';
import { createState, applyDamage } from './state.js';
import {
  applyMatchResult,
  loadMode,
  loadRecord,
  saveMode,
  saveRecord
} from './progression.js';
import { TTS } from '../audio/tts.js';
import { RoastAudio } from '../audio/engine.js';
import {
  setExpression,
  setSpeaking,
  hitCharacter,
  hitPlayer,
  clearImpactEffects,
  pulseComboTier,
  getMoodLabel,
  getEffectDebugState
} from '../ui/character.js';
import { typewrite, cancelTypewriter } from '../ui/typewriter.js';
import { downloadRoastCard, renderRoastCard, normalizeCardSummary } from '../ui/shareCard.js';

const $ = id => document.getElementById(id);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const input = $('roast-input');
const send = $('btn-send');
const tts = new TTS();
const audio = new RoastAudio({ tts });
const engine = createLocalRoastEngine();

// One-click attack cards. Each fires a sharp, high-synergy roast immediately so
// a player who freezes at the empty input still gets a full match instantly.
const QUICK_PROMPTS = [
  {
    id: 'fisik',
    label: 'Roast Fisik',
    emoji: '⚡',
    text: 'Muka jelek, badan buncit, rambut kusut, gigi berantakan, cermin aja minta ganti profesi!'
  },
  {
    id: 'skill',
    label: 'Sindir Coding',
    emoji: '💻',
    text: 'Kode kamu penuh bug, tiap deploy langsung error, skill codingmu payah dan logikanya kalah sama kalkulator, robot kaleng!'
  },
  {
    id: 'asmara',
    label: 'Bahas Jomblo',
    emoji: '💔',
    text: 'Jomblo aja bangga, PDKT doang di-read terus, gebetanmu ghosting dan mantanmu kabur lihat chat-mu!'
  }
];

const quickChips = [...document.querySelectorAll('.quick-chip')];
const modeButtons = [...document.querySelectorAll('.mode-option')];

let state = createState();
let dialogRun = 0;
let turnRun = 0;
const MAX_ROAST_CHARS = 2000;
let lastCombo = 0;
let matchStats = createMatchStats();
let lastCardSummary = null;
let lastTurnResult = null;
let currentMode = normalizeArenaMode(loadMode());
let record = loadRecord();
let matchRecorded = false;

function createMatchStats() {
  return { roundsPlayed: 0, bestCombo: 0, bestHit: 0, bestRoast: '' };
}

function setBusy(busy) {
  send.disabled = busy;
  for (const chip of quickChips) chip.disabled = busy;
}

function renderHP({ instant = false } = {}) {
  const p = clamp(state.playerHP, 0, 100);
  const a = clamp(state.aiHP, 0, 100);
  const row = document.querySelector('.hp-row');
  const pFill = $('player-hp-fill');
  const pTrail = $('player-hp-trail');
  const aFill = $('ai-hp-fill');
  const aTrail = $('ai-hp-trail');

  if (instant && row) row.classList.add('no-transition');
  if (pFill) pFill.style.width = `${p}%`;
  if (pTrail) pTrail.style.width = `${p}%`;
  if (aFill) aFill.style.width = `${a}%`;
  if (aTrail) aTrail.style.width = `${a}%`;
  if (instant && row) {
    void row.offsetWidth;
    row.classList.remove('no-transition');
  }

  $('player-hp-text').textContent = `${p}/100`;
  $('ai-hp-text').textContent = `${a}/100`;
  $('player-hp-block')?.classList.toggle('is-low', p <= 25);
  $('ai-hp-block')?.classList.toggle('is-low', a <= 25);
  // Danger-zone shake + red vignette when either living fighter drops below 25 HP.
  const critical = !state.over && p > 0 && a > 0 && (p < 25 || a < 25);
  const arena = $('arena');
  if (arena) {
    arena.classList.toggle('is-critical', critical);
    arena.classList.toggle('is-critical-player', critical && p < 25);
    arena.classList.toggle('is-critical-ai', critical && a < 25);
  }
  document.querySelector('#player-hp-block .hp-track')?.setAttribute('aria-valuenow', String(p));
  document.querySelector('#ai-hp-block .hp-track')?.setAttribute('aria-valuenow', String(a));
  const round = $('round-number');
  if (round) round.textContent = String(state.turn + 1).padStart(2, '0');
}

// Start TTS + typewriter together so mouth motion, text and voice stay in sync.
async function showDialog(text, speaker = 'ROASTBOT 9000', expression = 'talking') {
  const run = ++dialogRun;
  const value = String(text ?? '');
  const textEl = $('subtitle-text');
  audio.endSpeech({ cancel: true });
  const spokenMs = audio.speak(value, expression);
  const speed = clamp(spokenMs / Math.max(1, value.length), 16, 72);
  $('subtitle-speaker').textContent = speaker;
  if (textEl) textEl.setAttribute('aria-busy', 'true');
  setSpeaking(true);
  try {
    await typewrite(textEl, value, speed, () => audio.tick());
  } finally {
    if (run === dialogRun) {
      if (textEl) textEl.setAttribute('aria-busy', 'false');
      setSpeaking(false);
      audio.endSpeech();
    }
  }
  return run === dialogRun;
}

function setHint(text, mode = '') {
  const hint = $('input-hint');
  if (!hint) return;
  hint.textContent = text;
  hint.dataset.mode = mode;
}

// Polite screen-reader live region for turn outcomes, crits, combos and mode swaps.
function announceLive(text) {
  const live = $('arena-live');
  if (!live) return;
  const message = String(text ?? '').trim();
  if (!message) return;
  live.textContent = '';
  void live.offsetWidth;
  live.textContent = message;
}

function renderCombo(combo, { bump = false } = {}) {
  const badge = $('combo-badge');
  const value = $('combo-badge-value');
  if (!badge || !value) return;
  const n = Math.max(0, Math.round(Number(combo) || 0));
  if (n < 2) {
    badge.classList.remove('show', 'bump', 'is-hot', 'is-ultra', 'combo-tier-2', 'combo-tier-3', 'combo-tier-4');
    badge.dataset.combo = '0';
    badge.dataset.tier = '0';
    value.textContent = '';
    return;
  }
  const tier = n === 2 ? 2 : n === 3 ? 3 : 4;
  value.textContent = `x${n}`;
  badge.dataset.combo = String(n);
  badge.dataset.tier = String(tier);
  badge.classList.add('show');
  badge.classList.toggle('is-hot', n === 3);
  badge.classList.toggle('is-ultra', n >= 4);
  badge.classList.toggle('combo-tier-2', tier === 2);
  badge.classList.toggle('combo-tier-3', tier === 3);
  badge.classList.toggle('combo-tier-4', tier === 4);
  if (bump) {
    badge.classList.remove('bump');
    void badge.offsetWidth;
    badge.classList.add('bump');
  }
}

function updateCombo(combo) {
  const n = Math.max(0, Math.round(Number(combo) || 0));
  const increased = n >= 2 && n > lastCombo;
  renderCombo(n, { bump: increased });
  if (increased) pulseComboTier(n);
  lastCombo = n;
}

function setShareStatus(text, done = false) {
  const status = $('share-status');
  if (!status) return;
  status.textContent = text;
  status.classList.toggle('is-done', Boolean(done));
}

function renderModeSwitch() {
  const arena = $('arena');
  if (arena) arena.setAttribute('data-mode', currentMode);
  for (const btn of modeButtons) {
    const active = btn.dataset.mode === currentMode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-checked', String(active));
    btn.tabIndex = active ? 0 : -1;
  }
}

function applyArenaMode(mode, { persist = true, announce = true } = {}) {
  currentMode = normalizeArenaMode(mode);
  renderModeSwitch();
  if (persist) saveMode(currentMode);
  if (announce) {
    const meta = ARENA_MODES[currentMode];
    if (!state.over && !send.disabled) {
      setHint(meta.hint, currentMode === 'savage' ? 'warn' : (currentMode === 'rookie' ? 'win' : ''));
    }
    announceLive(`Mode arena ${meta.label}. ${meta.hint}`);
  }
  return currentMode;
}

function renderRecord() {
  if ($('record-wins')) $('record-wins').textContent = String(record.wins);
  if ($('record-losses')) $('record-losses').textContent = String(record.losses);
  if ($('record-streak')) $('record-streak').textContent = String(record.streak);
  if ($('record-best-combo')) $('record-best-combo').textContent = record.bestCombo > 0 ? `x${record.bestCombo}` : '-';
}

function commitMatchRecord(win) {
  if (matchRecorded) return;
  matchRecorded = true;
  record = applyMatchResult(record, {
    win,
    bestCombo: lastCardSummary?.bestCombo || 0
  });
  saveRecord(record);
  renderRecord();
}

function fireQuickPrompt(id) {
  if (send.disabled || state.over) return;
  const prompt = QUICK_PROMPTS.find(item => item.id === id);
  if (!prompt) return;
  audio.unlock();
  audio.play('click');
  input.value = prompt.text;
  setHint(`KARTU ${prompt.label.toUpperCase()} DILUNCURKAN!`, 'combo');
  playTurn();
}

function buildCardSummary(win, result = {}) {
  const engineState = engine.getState();
  const bestCombo = Math.max(
    matchStats.bestCombo || 0,
    Number(result.best_combo) || 0,
    Number(result.combo) || 0,
    Number(engineState.bestCombo) || 0
  );
  const bestHit = Math.max(
    matchStats.bestHit || 0,
    Number(result.damage_to_ai) || 0
  );
  return normalizeCardSummary({
    win,
    mode: currentMode,
    badge: win ? 'VICTORY // ARENA CLEARED' : 'GAME OVER // ROASTED',
    title: win ? 'KAMU MENANG!' : 'KAMU KALAH!',
    gamertag: win ? (result.title || engineState.bestTitle || 'Sultan Roast Sejati') : 'Magang Roast',
    rounds: Math.max(1, state.turn || matchStats.roundsPlayed || 1),
    bestCombo,
    bestHit,
    bestRoast: matchStats.bestRoast || result._userRoast || result.quote || '',
    playerHP: state.playerHP,
    aiHP: state.aiHP,
    desc: win
      ? 'Sirkuit RoastBot 9000 berhasil dibakar. Gelar baru sudah terkunci.'
      : 'RoastBot 9000 menang telak. Susun strategi, lalu balas dendam.'
  });
}

async function playTurn() {
  if (send.disabled || state.over) return;
  const roast = input.value.trim().slice(0, MAX_ROAST_CHARS);
  if (!roast) {
    input.focus();
    setHint('Tulis roast dulu. Arena menunggu amunisi.', 'warn');
    return;
  }

  const run = ++turnRun;
  input.value = '';
  setBusy(true);
  audio.unlock();
  audio.play('send_roast');
  $('arena').classList.add('is-thinking');
  setHint('RoastBot sedang meracik balasan...', 'thinking');

  try {
    // Smart Local Roast Engine: offline, instan, dan tahu sisa HP untuk finisher.
    const result = engine.roast(roast, {
      playerHP: state.playerHP,
      aiHP: state.aiHP,
      mode: currentMode
    });
    result._userRoast = roast;
    lastTurnResult = result;
    applyDamage(state, result);
    matchStats.roundsPlayed = state.turn;
    matchStats.bestCombo = Math.max(matchStats.bestCombo, Number(result.combo) || 0, Number(result.best_combo) || 0);
    const roastDamage = Number(result.damage_to_ai) || 0;
    if (roastDamage > 0 && roastDamage >= (matchStats.bestHit || 0)) {
      matchStats.bestRoast = roast;
    }
    matchStats.bestHit = Math.max(matchStats.bestHit, roastDamage);

    renderHP();
    setExpression(result.expression);
    hitPlayer(result.damage_to_player);
    hitCharacter(result.damage_to_ai, { crit: Boolean(result.crit) });
    updateCombo(result.combo);

    const spokenBits = [`Tema ${result.theme_label || result.theme}: ${result.damage_to_ai} damage ke RoastBot`];
    if (result.crit) spokenBits.push('Critical hit');
    if (result.combo >= 2) spokenBits.push(`Combo x${result.combo}`);
    if (result.damage_to_player > 0) spokenBits.push(`kamu terkena ${result.damage_to_player} damage`);
    spokenBits.push(`HP kamu ${state.playerHP}, HP RoastBot ${state.aiHP}`);
    announceLive(spokenBits.join('. '));

    // Impact + expression audio follows the same turn result as HP/visuals.
    if (result.damage_to_ai > 0) {
      const aiHeavy = result.crit || result.damage_to_ai >= 18;
      const hit = result.crit ? 'critical' : (aiHeavy ? 'hit_heavy' : 'hit_light');
      // Crit lands after the short anticipation telegraph; pitch/intensity scale with combo.
      audio.play(hit, {
        crit: Boolean(result.crit),
        combo: Number(result.combo) || 1,
        delay: result.crit ? 0.12 : 0
      });
    }
    if (result.damage_to_player > 0) {
      audio.play(result.damage_to_player >= 18 ? 'hit_heavy' : 'hit_light', {
        delay: 0.18,
        combo: Number(result.combo) || 1
      });
    }
    if (result.expression === 'laughing') audio.play('laugh', { delay: 0.08 });
    else if (result.expression === 'shocked') audio.play('shocked', { delay: 0.08 });

    const speaker = `ROASTBOT 9000 // ${getMoodLabel(result.expression)}`;
    await showDialog(result.dialog, speaker, result.expression);
    if (run !== turnRun) return;

    if (state.playerHP <= 0 || state.aiHP <= 0) {
      endGame(result);
      return;
    }

    const badges = [];
    if (result.combo >= 2) badges.push(`COMBO x${result.combo}`);
    if (result.crit) badges.push('CRIT');
    badges.push(`TEMA ${result.theme_label}`);
    setHint(`${badges.join(' · ')} — serang lagi, jangan lembek!`, result.combo >= 2 || result.crit ? 'combo' : '');
    setBusy(false);
    input.focus();
  } catch (error) {
    if (run !== turnRun) return;
    console.warn('Turn failed:', error);
    setBusy(false);
    setHint('Arena goyah sebentar. Coba roast lagi.', 'warn');
  } finally {
    if (run === turnRun) $('arena').classList.remove('is-thinking');
  }
}

function endGame(result = {}) {
  turnRun++;
  state.over = true;
  dialogRun++;
  cancelTypewriter($('subtitle-text'));
  $('subtitle-text')?.setAttribute('aria-busy', 'false');
  audio.endSpeech({ cancel: true });
  setSpeaking(false);
  setBusy(true);
  $('arena').classList.remove('is-thinking');

  const win = state.aiHP <= 0 && state.playerHP > 0;
  setExpression(win ? 'shocked' : 'laughing');
  audio.play(win ? 'win' : 'lose');
  renderCombo(0);
  lastCombo = 0;
  lastCardSummary = buildCardSummary(win, result);
  commitMatchRecord(win);
  setShareStatus('ROAST CARD · 1200×630 PNG', false);

  const overlay = $('overlay');
  overlay.classList.toggle('overlay--win', win);
  overlay.classList.toggle('overlay--lose', !win);
  $('overlay-badge').textContent = win ? 'VICTORY // ARENA CLEARED' : 'GAME OVER // ROASTED';
  $('overlay-emoji').textContent = win ? '🏆' : '💀';
  $('overlay-title').textContent = win ? 'KAMU MENANG!' : 'KAMU KALAH!';
  $('overlay-gamertag').textContent = win ? (result.title || 'Sultan Roast Sejati') : 'Magang Roast';
  $('overlay-desc').textContent = win
    ? 'Roastmu berhasil membakar sirkuit AI. Gelar baru sudah terkunci.'
    : 'RoastBot mengubahmu menjadi bahan meme. Susun strategi, lalu balas dendam.';
  overlay.classList.remove('hidden');
  setHint(win ? 'Arena selesai. Kamu yang memegang mic.' : 'RoastBot menang. Balas dendam?', win ? 'win' : 'lose');
  announceLive(win ? 'Kamu menang! Tekan MAIN LAGI untuk duel baru atau DOWNLOAD ROAST CARD.' : 'Kamu kalah! Tekan MAIN LAGI untuk balas dendam.');
  const playAgain = $('btn-play-again');
  if (playAgain) playAgain.focus({ preventScroll: true });
}

function reset() {
  turnRun++;
  dialogRun++;
  cancelTypewriter($('subtitle-text'));
  $('subtitle-text')?.setAttribute('aria-busy', 'false');
  audio.endSpeech({ cancel: true });
  engine.reset();
  state = createState();
  matchStats = createMatchStats();
  lastCardSummary = null;
  lastTurnResult = null;
  lastCombo = 0;
  matchRecorded = false;
  clearImpactEffects();
  renderCombo(0);
  renderRecord();
  setShareStatus('ROAST CARD · 1200×630 PNG', false);
  renderHP({ instant: true });
  setExpression('idle');
  setSpeaking(false);
  input.value = '';
  setBusy(false);
  $('arena').classList.remove('is-thinking');
  $('overlay').classList.add('hidden');
  $('overlay').classList.remove('overlay--win', 'overlay--lose');
  const live = $('arena-live');
  if (live) live.textContent = '';
  setHint('Giliranmu menyerang! Tekan Enter atau klik ROAST.');
  showDialog('Arena siap. Coba roast aku kalau berani!');
  input.focus();
}

function renderMuteButton() {
  const btn = $('btn-mute');
  const muted = audio.isMuted();
  btn.textContent = muted ? '🔇' : '🔊';
  btn.setAttribute('aria-pressed', String(muted));
  btn.setAttribute('aria-label', muted ? 'Nyalakan semua audio' : 'Matikan semua audio');
  btn.title = muted ? 'Nyalakan audio (SFX, BGM, TTS)' : 'Matikan audio (SFX, BGM, TTS)';
}

function unlockAudio() {
  audio.unlock();
}

// Browsers require a gesture before AudioContext can run; unlock on the first
// pointer/key interaction anywhere in the arena and start the BGM loop.
document.addEventListener('pointerdown', unlockAudio, { capture: true, passive: true });
document.addEventListener('keydown', unlockAudio, { capture: true });

for (const id of ['btn-send', 'btn-mute', 'btn-play-again', 'btn-share-card']) {
  const el = $(id);
  if (!el) continue;
  el.addEventListener('pointerenter', () => audio.play('hover'));
  el.addEventListener('focus', () => audio.play('hover'));
}
for (const chip of quickChips) {
  chip.addEventListener('pointerenter', () => audio.play('hover'));
  chip.addEventListener('focus', () => audio.play('hover'));
  chip.addEventListener('click', () => fireQuickPrompt(chip.dataset.quick));
}
for (const btn of modeButtons) {
  btn.addEventListener('pointerenter', () => audio.play('hover'));
  btn.addEventListener('focus', () => audio.play('hover'));
  btn.addEventListener('click', () => {
    audio.unlock();
    audio.play('click');
    applyArenaMode(btn.dataset.mode);
  });
}

// WAI-ARIA radiogroup keyboard contract: arrows move + select, Home/End jump.
$('mode-switch')?.addEventListener('keydown', event => {
  const key = event.key;
  const dir = (key === 'ArrowRight' || key === 'ArrowDown') ? 1 : (key === 'ArrowLeft' || key === 'ArrowUp') ? -1 : 0;
  if (!dir && key !== 'Home' && key !== 'End') return;
  event.preventDefault();
  const index = Math.max(0, modeButtons.findIndex(btn => btn.dataset.mode === currentMode));
  const next = key === 'Home' ? 0 : key === 'End' ? modeButtons.length - 1 : (index + dir + modeButtons.length) % modeButtons.length;
  const target = modeButtons[next];
  if (!target) return;
  audio.unlock();
  audio.play('click');
  applyArenaMode(target.dataset.mode);
  target.focus();
});

// Keep keyboard focus inside the win/lose modal while it is open.
$('overlay')?.addEventListener('keydown', event => {
  if (event.key !== 'Tab') return;
  const focusables = [...$('overlay').querySelectorAll('button:not([disabled]), [href], input, [tabindex]:not([tabindex="-1"])')]
    .filter(el => el.offsetParent !== null);
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (event.shiftKey && (document.activeElement === first || !$('overlay').contains(document.activeElement))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (document.activeElement === last || !$('overlay').contains(document.activeElement))) {
    event.preventDefault();
    first.focus();
  }
});

$('btn-send').addEventListener('click', playTurn);
input.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.isComposing) playTurn();
});
$('btn-play-again').addEventListener('click', () => {
  audio.unlock();
  audio.play('click');
  reset();
});
$('btn-share-card').addEventListener('click', async () => {
  audio.unlock();
  audio.play('click');
  const button = $('btn-share-card');
  const hadFocus = button && document.activeElement === button;
  const summary = lastCardSummary || buildCardSummary(false, lastTurnResult || {});
  setShareStatus('MERENDER KARTU...', false);
  if (button) button.disabled = true;
  try {
    const file = await downloadRoastCard(summary, $('roast-card-canvas'));
    setShareStatus(`TERSIMPAN! ${file.width}×${file.height} PNG · CEK DOWNLOAD`, true);
  } catch {
    setShareStatus('GAGAL MENYIMPAN KARTU · COBA LAGI', false);
  } finally {
    if (button) {
      button.disabled = false;
      // Disabling a focused button drops focus to <body>; restore it for keyboard users.
      if (hadFocus && button.offsetParent !== null) button.focus({ preventScroll: true });
    }
  }
});
$('btn-mute').addEventListener('click', () => {
  const muted = audio.toggleMuted();
  if (!muted) audio.play('click');
  renderMuteButton();
});

// Lightweight debug/QA surface used by visual QA and manual testing.
window.__roastArena = {
  setExpression,
  setDialog(text, speaker = 'ROASTBOT 9000') {
    dialogRun++;
    audio.endSpeech({ cancel: true });
    setSpeaking(false);
    const el = $('subtitle-text');
    cancelTypewriter(el);
    el.setAttribute('aria-busy', 'false');
    el.textContent = String(text ?? '');
    $('subtitle-speaker').textContent = speaker;
  },
  startDialog(expression, text, speaker = 'ROASTBOT 9000') {
    setExpression(expression);
    return showDialog(text, speaker, expression);
  },
  unlockAudio,
  getAudioState: () => audio.getDebugState(),
  toggleMute() {
    const muted = audio.toggleMuted();
    renderMuteButton();
    return muted;
  },
  setHP(player, ai, instant = true, turn = null) {
    state.playerHP = clamp(Number(player) || 0, 0, 100);
    state.aiHP = clamp(Number(ai) || 0, 0, 100);
    if (turn !== null) state.turn = Math.max(0, Number(turn) || 0);
    else if (state.turn < 1) state.turn = 1;
    renderHP({ instant });
  },
  hitCharacter,
  hitPlayer,
  forceGameOver(win = true, stats = null) {
    if (stats && typeof stats === 'object') {
      matchStats = {
        ...matchStats,
        bestCombo: Math.max(matchStats.bestCombo, Number(stats.bestCombo) || 0),
        bestHit: Math.max(matchStats.bestHit, Number(stats.bestHit) || 0),
        bestRoast: typeof stats.bestRoast === 'string' && stats.bestRoast.trim()
          ? stats.bestRoast.trim().slice(0, 240)
          : matchStats.bestRoast
      };
    }
    state.playerHP = win ? 64 : 0;
    state.aiHP = win ? 0 : 71;
    state.turn = Math.max(state.turn, 6);
    matchStats.roundsPlayed = Math.max(matchStats.roundsPlayed, state.turn);
    renderHP({ instant: true });
    endGame({ title: 'Sultan Roast Sejati' });
  },
  reset,
  getState: () => ({ ...state }),
  getEngineState: () => engine.getState(),
  getLastTurn: () => (lastTurnResult ? { ...lastTurnResult } : null),
  getMode: () => currentMode,
  setMode(mode) {
    return applyArenaMode(mode, { persist: true, announce: false });
  },
  getRecord: () => ({ ...record }),
  getQuickPrompts: () => QUICK_PROMPTS.map(item => ({ ...item })),
  getCardSummary: () => (lastCardSummary ? { ...lastCardSummary } : null),
  renderShareCard() {
    const summary = lastCardSummary || buildCardSummary(false, lastTurnResult || {});
    return renderRoastCard(summary, $('roast-card-canvas')).toDataURL('image/png');
  },
  getShareStatus: () => $('share-status')?.textContent || '',
  getLiveMessage: () => $('arena-live')?.textContent || '',
  getFxState() {
    return {
      ...getEffectDebugState(),
      dialogRun,
      turnRun,
      subtitleTyping: Boolean($('subtitle-text')?.classList.contains('is-typing')),
      subtitleBusy: $('subtitle-text')?.getAttribute('aria-busy') === 'true'
    };
  },
  getA11yState() {
    const overlay = $('overlay');
    const active = document.activeElement;
    return {
      activeId: active?.id || '',
      activeClass: active?.className || '',
      overlayHidden: Boolean(overlay?.classList.contains('hidden')),
      overlayRole: overlay?.getAttribute('role') || '',
      overlayModal: overlay?.getAttribute('aria-modal') || '',
      subtitleLive: $('subtitle-text')?.getAttribute('aria-live') || '',
      subtitleBusy: $('subtitle-text')?.getAttribute('aria-busy') || '',
      comboLive: $('combo-badge')?.getAttribute('aria-live') || '',
      liveRegion: $('arena-live')?.getAttribute('aria-live') || '',
      liveMessage: $('arena-live')?.textContent || '',
      modeTabindex: modeButtons.map(btn => btn.tabIndex),
      modeChecked: modeButtons.map(btn => btn.getAttribute('aria-checked')),
      muteLabel: $('btn-mute')?.getAttribute('aria-label') || '',
      mutePressed: $('btn-mute')?.getAttribute('aria-pressed') || '',
      quickLabels: quickChips.map(chip => chip.getAttribute('aria-label') || '')
    };
  },
  getVisualState() {
    const badge = $('combo-badge');
    const arena = $('arena');
    const stage = $('stage');
    const impact = $('impact-pop');
    return {
      combo: Number(badge?.dataset.combo || 0),
      comboText: $('combo-badge-value')?.textContent || '',
      comboClasses: badge ? [...badge.classList] : [],
      critical: Boolean(arena?.classList.contains('is-critical')),
      criticalPlayer: Boolean(arena?.classList.contains('is-critical-player')),
      criticalAi: Boolean(arena?.classList.contains('is-critical-ai')),
      comboBadgeTier: Number(badge?.dataset.tier || 0),
      comboTierClass: badge ? [...badge.classList].filter(c => c.startsWith('combo-tier-')) : [],
      comboFlare: Boolean(document.getElementById('combo-flare')?.classList.contains('is-active')),
      comboFlareTier: Number(
        document.getElementById('combo-flare')?.classList.contains('combo-tier-4') ? 4
          : document.getElementById('combo-flare')?.classList.contains('combo-tier-3') ? 3
            : document.getElementById('combo-flare')?.classList.contains('combo-tier-2') ? 2 : 0
      ),
      stageAnimation: stage ? getComputedStyle(stage).animationName : '',
      critRings: document.querySelectorAll('#impact-fx .crit-ring').length,
      critSparks: document.querySelectorAll('#impact-fx .crit-spark').length,
      impactCrit: Boolean(impact?.classList.contains('is-crit')),
      shareStatus: $('share-status')?.textContent || '',
      shareStatusDone: Boolean($('share-status')?.classList.contains('is-done')),
      mode: currentMode,
      arenaMode: arena?.dataset.mode || '',
      quickDisabled: quickChips.map(chip => chip.disabled)
    };
  }
};

applyArenaMode(currentMode, { persist: false, announce: false });
renderRecord();
renderMuteButton();
renderHP({ instant: true });
setExpression('idle');
showDialog('Arena siap. Coba roast aku kalau berani!');
