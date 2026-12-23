// Pass 12 — Content Bank Variation, Shuffle-Bag Anti-Repeat, Subtitle & Share Card QA.
// Run: node docs/qa-archive/pass12-qa.mjs  (requires server on 127.0.0.1:8765)
import {
  launchBrowser,
  newPage,
  seededInit,
  waitSettled,
  clickQuick,
  clickPlayAgain,
  getTurnSnapshot,
  pageErrors,
  pngDimensions,
  createSuite
} from './lib.mjs';
import * as bank from '../../src/ai/roastBank.js';
import {
  ROAST_BANK_STATS,
  createLocalRoastEngine,
  analyzeRoast
} from '../../src/ai/client.js';

const suite = createSuite('pass12');
const { check, note } = suite;

function seededRng(seed = 20251212) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- 1. Static content bank integrity ----------
note('\n--- 1. Content bank integrity ---');
const lists = [
  ...Object.entries(bank.THEME_LINES).map(([k, v]) => [`theme:${k}`, v, 15]),
  ...Object.entries(bank.CONDITION_LINES).map(([k, v]) => [`cond:${k}`, v, 10]),
  ...Object.entries(bank.MODE_LINES).map(([k, v]) => [`mode:${k}`, v, 10]),
  ['finisher', bank.FINISHER_LINES, 10],
  ['victory', bank.VICTORY_LINES, 10],
  ['openers', bank.CALLBACK_OPENERS, 8]
];
const allSeen = new Map();
const emptyLines = [];
const dupLines = [];
const shortDeck = [];
let longestRendered = { len: 0, name: '', text: '' };
let maxTemplateLen = 0;
for (const [name, arr, minCount] of lists) {
  if (!Array.isArray(arr) || arr.length < minCount) shortDeck.push(`${name}:${arr?.length ?? 0}`);
  const local = new Set();
  for (const line of arr || []) {
    if (typeof line !== 'string' || !line.trim()) emptyLines.push(name);
    if (local.has(line)) dupLines.push(`${name} internal`);
    local.add(line);
    if (allSeen.has(line)) dupLines.push(`${name} vs ${allSeen.get(line)}`);
    allSeen.set(line, name);
    if (line.length > maxTemplateLen) maxTemplateLen = line.length;
    const rendered = line.replace(/\{quote\}/g, 'x'.repeat(44));
    if (rendered.length > longestRendered.len) {
      longestRendered = { len: rendered.length, name, text: rendered };
    }
  }
}
check('Semua deck memenuhi target minimal (tema/mode/kondisi/finisher >= 10-15)', shortDeck.length === 0, shortDeck.join(', ') || `${lists.length} deck diperiksa`);
check('Tidak ada kalimat kosong / non-string di bank', emptyLines.length === 0, `${allSeen.size} kalimat diperiksa`);
check('Tidak ada duplikat persis di dalam maupun lintas deck', dupLines.length === 0, dupLines.slice(0, 3).join(' | ') || '0 duplikat');
check('Tema quick chip fisik/skill/asmara masing-masing >= 15 kalimat', ['fisik', 'skill', 'asmara'].every(t => (bank.THEME_LINES[t] || []).length >= 15), ['fisik', 'skill', 'asmara'].map(t => `${t}:${bank.THEME_LINES[t]?.length}`).join(' '));
check('Bank mencakup kondisi normal, crit, combo, near-death, finisher, victory, mode', ['normal', 'crit', 'combo', 'nearDeath'].every(k => bank.CONDITION_LINES[k]?.length >= 10) && bank.FINISHER_LINES.length >= 10 && bank.VICTORY_LINES.length >= 10 && ['rookie', 'normal', 'savage'].every(k => bank.MODE_LINES[k]?.length >= 10));
check('Kalimat terpanjang aman untuk subtitle & share card (<= 160 char dengan quote 44 char)', longestRendered.len <= 160, `${longestRendered.len} char [${longestRendered.name}] maxTemplate=${maxTemplateLen}`);
check('ROAST_BANK_STATS melaporkan jumlah deck dengan benar', ROAST_BANK_STATS.themes === 9 && ROAST_BANK_STATS.themeLines === 144 && ROAST_BANK_STATS.openers >= 8 && Object.values(ROAST_BANK_STATS.conditionLines).every(n => n >= 10), JSON.stringify({ themes: ROAST_BANK_STATS.themes, lines: ROAST_BANK_STATS.themeLines }));
note(`longest rendered (${longestRendered.len}): ${longestRendered.text}`);
check('Kalimat terpanjang memuat {quote} yang ter-render (bukan template kosong)', longestRendered.text.length > 0 && longestRendered.text.includes('xxxx'));

// ---------- 2. Engine shuffle-bag distribution & condition decks (Node) ----------
note('\n--- 2. Engine shuffle-bag (Node) ---');
function collectDeck(engine, inputs, context, targetDeck, wanted, maxTurns = 240) {
  const dialogs = [];
  const deckOrder = [];
  let prev = null;
  let dupAdjacent = 0;
  let empty = 0;
  for (let i = 0; i < maxTurns && dialogs.length < wanted; i += 1) {
    const r = engine.roast(inputs(i), context);
    if (!r.dialog || !String(r.dialog).trim()) empty += 1;
    if (r.dialog === prev) dupAdjacent += 1;
    prev = r.dialog;
    if (r.dialog_deck === targetDeck) {
      dialogs.push(r.dialog);
      deckOrder.push(r.dialog);
    }
  }
  return { dialogs, dupAdjacent, empty, deckOrder };
}
const theQuick = {
  fisik: 'Muka jelek, badan buncit, rambut kusut, gigi berantakan, cermin aja minta ganti profesi!',
  skill: 'Kode kamu penuh bug, tiap deploy langsung error, skill codingmu payah dan logikanya kalah sama kalkulator, robot kaleng!',
  asmara: 'Jomblo aja bangga, PDKT doang di-read terus, gebetanmu ghosting dan mantanmu kabur lihat chat-mu!'
};
// Theme deck: spam same quick prompt across match resets (same input repeated -> normal dialog rotation).
for (const theme of ['fisik', 'skill', 'asmara']) {
  const seenCounts = new Map();
  let cycleOk = true;
  let adjacentDup = 0;
  let empty = 0;
  let totalDraws = 0;
  for (let match = 0; match < 3; match += 1) {
    const engine = createLocalRoastEngine({ rng: seededRng(100 + match) });
    const queue = [];
    let prev = null;
    for (let i = 0; i < 90; i += 1) {
      const r = engine.roast(theQuick[theme], { playerHP: 100, aiHP: 100, mode: 'normal' });
      if (!r.dialog?.trim()) empty += 1;
      if (r.dialog === prev) adjacentDup += 1;
      prev = r.dialog;
      if (r.dialog_deck === `theme:${theme}`) {
        queue.push(r.dialog);
        totalDraws += 1;
        seenCounts.set(r.dialog, (seenCounts.get(r.dialog) || 0) + 1);
        if (queue.length === 16) {
          if (new Set(queue).size !== 16) cycleOk = false;
          queue.length = 0;
        }
      }
    }
  }
  const fullCoverage = seenCounts.size === bank.THEME_LINES[theme].length;
  const freq = [...seenCounts.values()];
  const even = freq.length > 0 && Math.max(...freq) - Math.min(...freq) <= 2;
  check(`Tema ${theme}: 3 match spam chip sama -> tiap siklus 16 draw unik (0 repeat sebelum stok habis)`, cycleOk && adjacentDup === 0 && empty === 0, `draws=${totalDraws} unique=${seenCounts.size} adjDup=${adjacentDup}`);
  check(`Tema ${theme}: seluruh 16 kalimat terpakai & distribusi merata`, fullCoverage && even, `min=${Math.min(...freq)} max=${Math.max(...freq)}`);
}
// Condition decks: each condition gets its own shuffle-bag with no repeats for a full cycle.
const longInputs = ['fisik', 'skill', 'asmara'].map((t, i) => `${theQuick[t]} catatan ${i}`);
{
  const engine = createLocalRoastEngine({ rng: seededRng(7) });
  const critInputs = n => `Kode kamu penuh bug, deploy error terus, robot kaleng payah, versi unik ${n}!`;
  const res = collectDeck(engine, critInputs, { playerHP: 100, aiHP: 9999, mode: 'normal' }, 'cond:crit', 15);
  check('Deck cond:crit -> 15 draw pertama unik tanpa pengulangan', res.dialogs.length === 15 && new Set(res.dialogs).size === 15 && res.dupAdjacent === 0, `unique=${new Set(res.dialogs).size}/${res.dialogs.length}`);
}
{
  const engine = createLocalRoastEngine({ rng: seededRng(11) });
  const comboInputs = n => `Kamu pemalas rebahan terus, kasur jadi sahabat, variasi unik ${n}`;
  const first = engine.roast(comboInputs(0), { playerHP: 100, aiHP: 9999, mode: 'normal' });
  const res = collectDeck(engine, n => comboInputs(n + 1), { playerHP: 100, aiHP: 9999, mode: 'normal' }, 'cond:combo', 15);
  check('Deck cond:combo (x2+) -> 15 draw pertama unik', res.dialogs.length === 15 && new Set(res.dialogs).size === 15 && res.dupAdjacent === 0 && first.combo >= 1, `unique=${new Set(res.dialogs).size}/${res.dialogs.length}`);
}
{
  const engine = createLocalRoastEngine({ rng: seededRng(13) });
  const nearInputs = n => `Dasar bot aneh versi unik ${n}`;
  const res = collectDeck(engine, nearInputs, { playerHP: 20, aiHP: 80, mode: 'normal' }, 'cond:near-death', 15);
  check('Deck cond:near-death -> 15 draw pertama unik', res.dialogs.length === 15 && new Set(res.dialogs).size === 15 && res.dupAdjacent === 0, `unique=${new Set(res.dialogs).size}/${res.dialogs.length}`);
}
{
  const engine = createLocalRoastEngine({ rng: seededRng(17) });
  const finInputs = n => `Dasar bot aneh versi unik ${n}`;
  const res = collectDeck(engine, finInputs, { playerHP: 80, aiHP: 1, mode: 'normal' }, 'finisher', 15);
  check('Deck finisher -> 15 draw pertama unik', res.dialogs.length === 15 && new Set(res.dialogs).size === 15 && res.dupAdjacent === 0, `unique=${new Set(res.dialogs).size}/${res.dialogs.length}`);
}
{
  const engine = createLocalRoastEngine({ rng: seededRng(19) });
  const vicInputs = n => `Dasar bot aneh versi unik ${n}`;
  const res = collectDeck(engine, vicInputs, { playerHP: 1, aiHP: 9999, mode: 'normal' }, 'victory', 15);
  check('Deck victory -> 15 draw pertama unik', res.dialogs.length === 15 && new Set(res.dialogs).size === 15 && res.dupAdjacent === 0, `unique=${new Set(res.dialogs).size}/${res.dialogs.length}`);
}
{
  // Mode decks exercised via pattern: non-crit, non-combo inputs with 4-slot rotation.
  const engine = createLocalRoastEngine({ rng: seededRng(23) });
  const draws = [];
  let prev = null;
  let adj = 0;
  for (let i = 0; i < 80; i += 1) {
    const r = engine.roast(`Kata acak unik nomor ${i}`, { playerHP: 80, aiHP: 9999, mode: i % 8 < 4 ? 'rookie' : 'savage' });
    if (r.dialog === prev) adj += 1;
    prev = r.dialog;
    if (r.dialog_deck.startsWith('mode:')) draws.push(r.dialog_deck);
  }
  const perMode = {};
  for (const key of draws) perMode[key] = (perMode[key] || 0) + 1;
  check('Deck mode:rookie & mode:savage terpakai dalam rotasi normal', (perMode['mode:rookie'] || 0) >= 10 && (perMode['mode:savage'] || 0) >= 10 && adj === 0, JSON.stringify(perMode));
}
{
  // Reset contract: bags cleared, generation returns fresh state, no leakage.
  const engine = createLocalRoastEngine({ rng: seededRng(29) });
  for (let i = 0; i < 8; i += 1) engine.roast(`Dasar bot aneh unik ${i}`, { playerHP: 80, aiHP: 9999, mode: 'normal' });
  const before = engine.getState();
  engine.reset();
  const after = engine.getState();
  const fresh = engine.roast('Dasar bot aneh unik 0', { playerHP: 80, aiHP: 9999, mode: 'normal' });
  const freshState = engine.getState();
  check('engine.reset() membersihkan seluruh shuffle-bag & counter', before.usedDialogs > 0 && after.usedDialogs === 0 && after.usedTemplates === 0 && Object.keys(after.decks).length === 0 && after.turn === 0 && freshState.turn === 1 && freshState.usedDialogs === 1, JSON.stringify({ beforeDraws: before.usedDialogs, afterReset: Object.keys(after.decks).length, freshTurn: freshState.turn }));
  check('Dialog pertama setelah reset valid & non-kosong', typeof fresh.dialog === 'string' && fresh.dialog.trim().length > 0 && fresh.dialog_deck !== 'fallback', fresh.dialog_deck);
}

// ---------- 3. Browser QA ----------
note('\n--- 3. Browser QA (Playwright, --mute-audio) ---');
const browser = await launchBrowser();
try {
  const init = `${seededInit(4242)}
    window.__qaTimeScale = 0.05;`;
  const session = await newPage(browser, { initScript: init });
  const { page } = session;

  // Baseline.
  const a11y0 = await page.evaluate(() => window.__roastArena.getA11yState());
  check('Regresi a11y: aria-live subtitle/combo/arena & role dialog', a11y0.subtitleLive === 'polite' && a11y0.comboLive === 'polite' && a11y0.liveRegion === 'polite' && a11y0.overlayRole === 'dialog' && a11y0.overlayModal === 'true', JSON.stringify({ sub: a11y0.subtitleLive, combo: a11y0.comboLive, live: a11y0.liveRegion }));
  check('Regresi a11y: roving tabindex mode & label mute/quick chip', a11y0.modeTabindex.filter(v => v === 0).length === 1 && a11y0.quickLabels.length === 3 && a11y0.quickLabels.every(l => l.length > 10) && /audio/i.test(a11y0.muteLabel), JSON.stringify(a11y0.modeTabindex));
  await page.click('#roast-input');
  const focus0 = await page.evaluate(() => ({ id: document.activeElement?.id || '' }));
  await page.keyboard.press('Tab');
  const focus1 = await page.evaluate(() => ({ id: document.activeElement?.id || '' }));
  check('Regresi a11y: focus flow input -> Tab ke tombol ROAST', focus0.id === 'roast-input' && focus1.id === 'btn-send', `${focus0.id} -> ${focus1.id}`);

  // Audio unlock / mute contract (muted chrome --mute-audio, headless context still created).
  await page.click('#btn-mute');
  const mutedState = await page.evaluate(() => ({ audio: window.__roastArena.getAudioState(), a11y: window.__roastArena.getA11yState() }));
  check('Audio: tombol mute mengubah state & aria-pressed tanpa error AudioContext', mutedState.audio.muted === true && mutedState.a11y.mutePressed === 'true' && mutedState.audio.supported === true && mutedState.audio.contextState !== 'closed', JSON.stringify({ ctx: mutedState.audio.contextState, unlocked: mutedState.audio.unlocked }));
  await page.click('#btn-mute');
  const unmutedState = await page.evaluate(() => ({ audio: window.__roastArena.getAudioState(), a11y: window.__roastArena.getA11yState() }));
  check('Audio: unmute mengembalikan audio & AudioContext berjalan', unmutedState.audio.muted === false && unmutedState.a11y.mutePressed === 'false' && unmutedState.audio.contextState === 'running' && unmutedState.audio.unlocked === true, JSON.stringify({ ctx: unmutedState.audio.contextState, unlocked: unmutedState.audio.unlocked }));

  // 3 full matches spam same quick chip, with reset (MAIN LAGI) between matches.
  const chipOrder = ['fisik', 'skill', 'asmara'];
  const matchReports = [];
  const allDialogs = [];
  let consecutiveGlobalDup = 0;
  let prevGlobal = null;
  for (let m = 0; m < 3; m += 1) {
    const chip = chipOrder[m];
    const engineBefore = await page.evaluate(() => window.__roastArena.getEngineState());
    const dialogs = [];
    const decks = [];
    let prev = null;
    let adjacentDup = 0;
    let emptyDialog = 0;
    let subtitleMismatch = 0;
    let liveMissing = 0;
    let critical = false;
    let maxCombo = 0;
    let turns = 0;
    for (let i = 0; i < 45; i += 1) {
      const st0 = await page.evaluate(() => window.__roastArena.getState());
      if (st0.over) break;
      await clickQuick(page, chip);
      const snap = await getTurnSnapshot(page);
      turns += 1;
      const dlg = snap.last?.dialog || '';
      if (!dlg.trim()) emptyDialog += 1;
      if (dlg === prev) adjacentDup += 1;
      if (dlg === prevGlobal) consecutiveGlobalDup += 1;
      prev = dlg;
      prevGlobal = dlg;
      if (snap.subtitle !== dlg) subtitleMismatch += 1;
      if (!String(snap.live || '').trim()) liveMissing += 1;
      if (snap.last?.crit) critical = true;
      maxCombo = Math.max(maxCombo, Number(snap.last?.combo) || 0);
      dialogs.push(dlg);
      decks.push(snap.last?.dialog_deck || 'unknown');
      allDialogs.push(dlg);
    }
    const end = await getTurnSnapshot(page);
    const engineAfter = await page.evaluate(() => window.__roastArena.getEngineState());
    // Deck cycle uniqueness within match: no deck may repeat a dialog before its full stock is used.
    const deckMap = new Map();
    for (let i = 0; i < dialogs.length; i += 1) {
      const key = decks[i];
      if (!deckMap.has(key)) deckMap.set(key, []);
      deckMap.get(key).push(dialogs[i]);
    }
    let cycleViolation = 0;
    for (const [key, arr] of deckMap) {
      const stock = key.startsWith('theme:') ? 16 : key.startsWith('mode:') ? 12 : 15;
      for (let start = 0; start + stock <= arr.length; start += stock) {
        if (new Set(arr.slice(start, start + stock)).size !== stock) cycleViolation += 1;
      }
      // No duplicate dialog at all inside a single match (usedDialogs guard), unless fallback.
      if (key !== 'fallback' && new Set(arr).size !== arr.length) cycleViolation += 1;
    }
    const uniqueRatio = dialogs.length ? new Set(dialogs).size / dialogs.length : 0;
    matchReports.push({ chip, turns, dialogs, decks, unique: new Set(dialogs).size, maxCombo, critical, over: end.state.over, win: end.overlayWin, lose: end.overlayLose });
    note(`match ${m + 1} [${chip}] turns=${turns} unique=${new Set(dialogs).size}/${dialogs.length} decks=${JSON.stringify([...new Set(decks)])} over=${end.state.over} win=${end.overlayWin} lose=${end.overlayLose} maxCombo=${maxCombo}`);
    check(`Match ${m + 1} (${chip}): selesai penuh (overlay win/lose tampil) & engine belum punya bag bocor`, end.state.over === true && !end.overlayHidden && (end.overlayWin || end.overlayLose) && turns >= 3, `turns=${turns} win=${end.overlayWin} lose=${end.overlayLose}`);
    check(`Match ${m + 1} (${chip}): 0 duplikat beruntun, 0 dialog kosong, 0 mismatch subtitle/live`, adjacentDup === 0 && emptyDialog === 0 && subtitleMismatch === 0 && liveMissing === 0, `adjDup=${adjacentDup} empty=${emptyDialog} mismatch=${subtitleMismatch} liveMissing=${liveMissing}`);
    check(`Match ${m + 1} (${chip}): shuffle-bag tidak mengulang kalimat sebelum stok deck habis`, cycleViolation === 0 && uniqueRatio === 1, `cycleViolation=${cycleViolation} uniqueRatio=${uniqueRatio.toFixed(2)} decks=${[...deckMap.keys()].join(',')}`);
    check(`Match ${m + 1} (${chip}): engine mencatat draw deck & usedDialogs`, Object.keys(engineAfter.decks).length > 0 && engineAfter.usedDialogs === dialogs.length || engineAfter.usedDialogs >= dialogs.length - 1, `usedDialogs=${engineAfter.usedDialogs} turns=${turns} decks=${Object.keys(engineAfter.decks).length}`);
    if (m === 0) {
      await suite.shot(page, `pass12-match1-${chip}-over.png`);
    }
    if (m < 2) {
      await clickPlayAgain(page);
      const afterReset = await page.evaluate(() => ({
        engine: window.__roastArena.getEngineState(),
        state: window.__roastArena.getState(),
        overlayHidden: document.getElementById('overlay').classList.contains('hidden'),
        active: document.activeElement?.id || ''
      }));
      check(`MAIN LAGI setelah match ${m + 1}: bag engine di-reset bersih (usedDialogs=0, decks kosong), overlay tertutup, fokus ke input`, afterReset.engine.usedDialogs === 0 && Object.keys(afterReset.engine.decks).length === 0 && afterReset.engine.turn === 0 && afterReset.state.turn === 0 && afterReset.state.playerHP === 100 && afterReset.state.aiHP === 100 && afterReset.overlayHidden === true && afterReset.active === 'roast-input', JSON.stringify({ used: afterReset.engine.usedDialogs, decks: Object.keys(afterReset.engine.decks).length, active: afterReset.active }));
      void engineBefore;
    }
  }
  check('3 match berturut-turut + spam chip sama: 0 duplikat beruntun lintas match', consecutiveGlobalDup === 0, `totalDialogs=${allDialogs.length} adjDup=${consecutiveGlobalDup}`);
  const uniqueAll = new Set(allDialogs).size;
  check('Variasi dialog lintas 3 match tinggi (>= 80% unik)', allDialogs.length >= 12 && uniqueAll / allDialogs.length >= 0.8, `${uniqueAll}/${allDialogs.length}`);
  const quickThemesSeen = matchReports.map(r => r.decks.some(d => d === `theme:${r.chip}`));
  check('Setiap chip menyerang tema yang sesuai (theme:fisik/skill/asmara muncul di dialog_deck)', quickThemesSeen.every(Boolean), quickThemesSeen.join(','));

  // Overlay focus trap + keyboard regression on the final game-over overlay.
  const overlayFocus = await page.evaluate(() => {
    const overlay = document.getElementById('overlay');
    const active = document.activeElement;
    return {
      hidden: overlay.classList.contains('hidden'),
      activeId: active?.id || '',
      inside: overlay.contains(active),
      a11y: window.__roastArena.getA11yState()
    };
  });
  let trapOk = overlayFocus.hidden === false && overlayFocus.inside === true;
  for (let i = 0; i < 6; i += 1) {
    await page.keyboard.press('Tab');
    const inside = await page.evaluate(() => document.getElementById('overlay').contains(document.activeElement));
    if (!inside) trapOk = false;
  }
  check('Regresi a11y: focus trap overlay game over tetap mengurung Tab', trapOk, JSON.stringify({ active: overlayFocus.activeId, inside: overlayFocus.inside }));

  // Share card with longest sentence + win state + high combo.
  const beforeCard = await page.evaluate(() => {
    window.__roastArena.setHP(64, 0, true, 6);
    return window.__roastArena.getState();
  });
  void beforeCard;
  // Set longest dialog into subtitle using startDialog (real typewriter path).
  await page.evaluate(text => {
    window.__roastArena.startDialog('shocked', text);
  }, longestRendered.text);
  await waitSettled(page, { timeout: 12000 });
  const subDesktop = await page.evaluate(() => {
    const textEl = document.getElementById('subtitle-text');
    const boxEl = document.getElementById('subtitle-box');
    const inputEl = document.getElementById('input-area');
    const box = boxEl.getBoundingClientRect();
    const text = textEl.getBoundingClientRect();
    const inputArea = inputEl.getBoundingClientRect();
    return {
      text: textEl.textContent,
      busy: textEl.getAttribute('aria-busy'),
      live: textEl.getAttribute('aria-live'),
      textOverflow: textEl.scrollHeight - textEl.clientHeight,
      boxOverflow: boxEl.scrollHeight - boxEl.clientHeight,
      insideBox: text.bottom <= box.bottom + 1 && text.top >= box.top - 1 && text.right <= box.right + 1 && text.left >= box.left - 1,
      boxInView: box.bottom <= window.innerHeight + 1 && box.top >= 0,
      inputInView: inputArea.bottom <= window.innerHeight + 2,
      scrollH: document.documentElement.scrollHeight,
      innerH: window.innerHeight
    };
  });
  check('Subtitle desktop: kalimat terpanjang tampil utuh tanpa terpotong/overflow', subDesktop.text === longestRendered.text && subDesktop.textOverflow <= 1 && subDesktop.boxOverflow <= 1 && subDesktop.insideBox && subDesktop.boxInView && subDesktop.inputInView && subDesktop.scrollH <= subDesktop.innerH + 2, JSON.stringify({ len: subDesktop.text.length, textOverflow: subDesktop.textOverflow, boxOverflow: subDesktop.boxOverflow, insideBox: subDesktop.insideBox, boxInView: subDesktop.boxInView, scrollH: subDesktop.scrollH, innerH: subDesktop.innerH }));
  check('Subtitle a11y: aria-live polite, aria-busy=false setelah selesai, text utuh', subDesktop.live === 'polite' && subDesktop.busy === 'false' && subDesktop.text.length === longestRendered.text.length, `busy=${subDesktop.busy} live=${subDesktop.live}`);
  await suite.shot(page, 'pass12-longest-subtitle-desktop.png');

  // Mobile subtitle check (narrow 390x844).
  const mobileSession = await newPage(browser, { initScript: init, viewport: { width: 390, height: 844 } });
  await mobileSession.page.evaluate(text => {
    window.__roastArena.startDialog('shocked', text);
  }, longestRendered.text);
  await waitSettled(mobileSession.page, { timeout: 12000 });
  const subMobile = await mobileSession.page.evaluate(() => {
    const textEl = document.getElementById('subtitle-text');
    const boxEl = document.getElementById('subtitle-box');
    const inputEl = document.getElementById('input-area');
    const box = boxEl.getBoundingClientRect();
    const text = textEl.getBoundingClientRect();
    const inputArea = inputEl.getBoundingClientRect();
    return {
      text: textEl.textContent,
      textOverflow: textEl.scrollHeight - textEl.clientHeight,
      boxOverflow: boxEl.scrollHeight - boxEl.clientHeight,
      insideBox: text.bottom <= box.bottom + 1 && text.top >= box.top - 1,
      boxInView: box.bottom <= window.innerHeight + 1,
      inputInView: inputArea.bottom <= window.innerHeight + 2 && inputArea.top >= 0,
      scrollH: document.documentElement.scrollHeight,
      innerH: window.innerHeight
    };
  });
  check('Subtitle mobile 390x844: kalimat terpanjang tampil utuh tanpa terpotong/overflow', subMobile.text === longestRendered.text && subMobile.textOverflow <= 1 && subMobile.boxOverflow <= 1 && subMobile.insideBox && subMobile.boxInView && subMobile.inputInView && subMobile.scrollH <= subMobile.innerH + 2, JSON.stringify({ len: subMobile.text.length, textOverflow: subMobile.textOverflow, boxOverflow: subMobile.boxOverflow, insideBox: subMobile.insideBox, boxInView: subMobile.boxInView, inputInView: subMobile.inputInView }));
  await suite.shot(mobileSession.page, 'pass12-longest-subtitle-mobile.png');
  const mobileErrors = [...mobileSession.errors, ...(await pageErrors(mobileSession.page))];
  check('Mobile 390x844: 0 console/runtime error', mobileErrors.length === 0, mobileErrors.slice(0, 2).join(' | ') || 'bersih');
  await mobileSession.context.close();

  // Force win overlay + rendered share card with longest context (high combo, max stats).
  await page.evaluate(() => {
    window.__roastArena.forceGameOver(true, { bestCombo: 7, bestHit: 46 });
  });
  await waitSettled(page);
  const winInfo = await page.evaluate(() => ({
    state: window.__roastArena.getState(),
    summary: window.__roastArena.getCardSummary(),
    visual: window.__roastArena.getVisualState(),
    overlayWin: document.getElementById('overlay').classList.contains('overlay--win'),
    overlayHidden: document.getElementById('overlay').classList.contains('hidden')
  }));
  check('Full-match WIN via forceGameOver: overlay win, stats combo tertinggi tercatat', winInfo.state.over === true && winInfo.overlayWin === true && !winInfo.overlayHidden && winInfo.summary?.win === true && winInfo.summary?.bestCombo >= 7, JSON.stringify({ combo: winInfo.summary?.bestCombo, mode: winInfo.summary?.mode }));

  const cardAudit = await page.evaluate(() => {
    const proto = CanvasRenderingContext2D.prototype;
    const orig = proto.fillText;
    const calls = [];
    proto.fillText = function patchedFillText(text, x, y, maxWidth) {
      const value = String(text);
      const metrics = this.measureText(value);
      calls.push({ text: value, x, y, w: metrics.width, align: this.textAlign, font: this.font });
      return orig.call(this, text, x, y, maxWidth);
    };
    let url = '';
    try {
      url = window.__roastArena.renderShareCard();
    } finally {
      proto.fillText = orig;
    }
    const overflow = calls
      .map(c => {
        let left = c.x;
        let right = c.x + c.w;
        if (c.align === 'center') { left = c.x - c.w / 2; right = c.x + c.w / 2; }
        else if (c.align === 'right' || c.align === 'end') { left = c.x - c.w; right = c.x; }
        const px = Number((c.font.match(/(\d+(?:\.\d+)?)px/) || [])[1] || 0);
        return {
          ...c,
          left,
          right,
          outOfCanvas: left < -1 || right > 1201 || c.y - px < -1 || c.y > 631,
          leftCollision: c.x < 850 && right > 860
        };
      })
      .filter(c => c.outOfCanvas || c.leftCollision);
    return {
      url,
      callCount: calls.length,
      overflow,
      texts: calls.map(c => c.text),
      summary: window.__roastArena.getCardSummary()
    };
  });
  check('Share card: seluruh teks digambar dalam kanvas & tidak menabrak area robot', cardAudit.callCount > 8 && cardAudit.overflow.length === 0, cardAudit.overflow.slice(0, 3).map(c => `${c.text.slice(0, 24)}@${Math.round(c.right)}`).join(' | ') || `${cardAudit.callCount} fillText aman`);
  check('Share card memuat info kunci (judul, gamertag, mode, combo, ronde)', cardAudit.texts.some(t => /KAMU MENANG/i.test(t)) && cardAudit.texts.some(t => /ROUND/i.test(t)) && cardAudit.texts.some(t => /COMBO/i.test(t)) && cardAudit.texts.some(t => /x7/.test(t)), cardAudit.texts.filter(t => /KAMU|ROUND|COMBO|x7/i.test(t)).slice(0, 6).join(' / '));
  const cardBuf = Buffer.from(String(cardAudit.url).split(',')[1] || '', 'base64');
  const cardDims = pngDimensions(cardBuf);
  check('Share card PNG valid 1200x630', cardDims && cardDims.width === 1200 && cardDims.height === 630 && cardBuf.length > 20000, JSON.stringify(cardDims));
  suite.saveBuffer('pass12-sharecard-win-longest.png', cardBuf);

  // Real download button flow.
  let downloadInfo = null;
  try {
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 8000 }),
      page.click('#btn-share-card')
    ]);
    const dlPath = await download.path();
    const dlBuf = await import('node:fs').then(fs => fs.readFileSync(dlPath));
    const dims = pngDimensions(dlBuf);
    downloadInfo = { filename: download.suggestedFilename(), dims, bytes: dlBuf.length };
    suite.saveBuffer('pass12-sharecard-downloaded.png', dlBuf);
  } catch (error) {
    downloadInfo = { error: String(error?.message || error) };
  }
  check('Tombol download Roast Card menghasilkan file PNG 1200x630', Boolean(downloadInfo?.dims && downloadInfo.dims.width === 1200 && downloadInfo.dims.height === 630), JSON.stringify(downloadInfo));
  await page.waitForTimeout(80);
  await suite.shot(page, 'pass12-overlay-win.png');

  // Play again -> LOSE flow.
  await clickPlayAgain(page);
  await page.evaluate(() => window.__roastArena.forceGameOver(false));
  await waitSettled(page);
  const loseInfo = await page.evaluate(() => ({
    state: window.__roastArena.getState(),
    overlayLose: document.getElementById('overlay').classList.contains('overlay--lose'),
    overlayHidden: document.getElementById('overlay').classList.contains('hidden'),
    summary: window.__roastArena.getCardSummary()
  }));
  check('Full-match LOSE: overlay lose tampil & summary lose valid', loseInfo.state.over === true && loseInfo.overlayLose === true && !loseInfo.overlayHidden && loseInfo.summary?.win === false && loseInfo.summary?.title === 'KAMU KALAH!', JSON.stringify({ title: loseInfo.summary?.title, aiHP: loseInfo.summary?.aiHP }));
  const loseCardUrl = await page.evaluate(() => window.__roastArena.renderShareCard());
  const loseBuf = Buffer.from(String(loseCardUrl).split(',')[1] || '', 'base64');
  check('Share card LOSE valid 1200x630', pngDimensions(loseBuf)?.width === 1200 && pngDimensions(loseBuf)?.height === 630, JSON.stringify(pngDimensions(loseBuf)));
  suite.saveBuffer('pass12-sharecard-lose.png', loseBuf);
  await suite.shot(page, 'pass12-overlay-lose.png');

  // Console / network audit.
  const unhandled = await pageErrors(page);
  const errors = [...session.errors, ...unhandled];
  check('0 console error / pageerror / unhandled rejection', errors.length === 0, errors.slice(0, 3).join(' | ') || 'bersih');
  check('0 request gagal / response >= 400 / request eksternal', session.failed.length === 0 && session.badResponses.length === 0 && session.requests.every(u => u.startsWith('http://127.0.0.1:8765/') || u.startsWith('data:') || u.startsWith('blob:')), `req=${session.requests.length} failed=${session.failed.length} bad=${session.badResponses.length}`);
  const localRequests = session.requests.filter(u => u.startsWith('http://127.0.0.1:8765/'));
  check('Semua request game lokal (0 CDN/aset eksternal)', localRequests.length >= 8 && session.requests.every(u => !/^https?:\/\//.test(u) || u.startsWith('http://127.0.0.1:8765/')), `${localRequests.length} request lokal`);
  await session.context.close();

  // Reduced-motion regression: 0 running animations & no console errors.
  const rmSession = await newPage(browser, { initScript: init, reducedMotion: true });
  await rmSession.page.waitForTimeout(250);
  const rmAnim = await rmSession.page.evaluate(() => {
    const running = document.getAnimations().filter(a => a.playState === 'running');
    return {
      count: running.length,
      names: running.slice(0, 5).map(a => a.animationName || a.transitionProperty || 'unknown'),
      media: window.matchMedia('(prefers-reduced-motion: reduce)').matches
    };
  });
  check('Regresi prefers-reduced-motion: media aktif & 0 animasi berjalan', rmAnim.media === true && rmAnim.count === 0, JSON.stringify(rmAnim));
  const rmErrors = [...rmSession.errors, ...(await pageErrors(rmSession.page))];
  check('Reduced-motion page: 0 console/runtime error', rmErrors.length === 0, rmErrors.slice(0, 2).join(' | ') || 'bersih');
  await suite.shot(rmSession.page, 'pass12-reduced-motion.png');
  await rmSession.context.close();
} finally {
  await browser.close();
}

const pass = await suite.finalize({
  bank: {
    themes: ROAST_BANK_STATS.themes,
    themeLines: ROAST_BANK_STATS.themeLines,
    conditionLines: ROAST_BANK_STATS.conditionLines,
    modeLines: ROAST_BANK_STATS.modeLines,
    finishers: ROAST_BANK_STATS.finishers,
    victoryLines: ROAST_BANK_STATS.victoryLines,
    longestRendered: longestRendered.len
  }
});
process.exit(pass ? 0 : 1);
