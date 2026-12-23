// Pass 15 — Permanent QA Archive & Full Regression QA.
// (A) Audits permanent archives under docs/qa-archive (reports, screenshots, journal).
// (B) Re-runs Pass 10 a11y/reduced-motion + Pass 11 resilience/fallback/stress
//     fundamentals with Playwright (--mute-audio), including real full-match win/lose.
// (C) Re-runs the permanent Pass 12 / Pass 13 / Pass 14 suites as subprocesses and
//     verifies their saved JSON reports pass.
// Run: node docs/qa-archive/pass15-qa.mjs (requires server on 127.0.0.1:8765)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  launchBrowser,
  newPage,
  seededInit,
  waitSettled,
  sendRoast,
  clickQuick,
  clickPlayAgain,
  pageErrors,
  pngDimensions,
  createSuite,
  PROJECT_ROOT,
  ARCHIVE_DIR,
  LAUNCH_ARGS
} from './lib.mjs';

const suite = createSuite('pass15');
const { check, note } = suite;

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}

// ---------- A. Permanent archive audit ----------
note('\n--- A. Audit arsip permanen docs/qa-archive ---');
const requiredFiles = [
  'lib.mjs',
  'package.json',
  'pass12-qa.mjs',
  'pass13-qa.mjs',
  'pass14-qa.mjs',
  'reports/pass11-report.json',
  'reports/pass12-report.json',
  'reports/pass13-report.json',
  'reports/pass14-report.json',
  'qa/pass12/report.json',
  'qa/pass13/report.json',
  'qa/pass14/report.json'
];
const missingArchive = requiredFiles.filter(rel => !fs.existsSync(path.join(ARCHIVE_DIR, rel)));
check('Harness + laporan JSON + report per-pass tersimpan permanen di docs/qa-archive', missingArchive.length === 0, missingArchive.join(', ') || `${requiredFiles.length} file ada`);

const archiveShots = {
  pass10: fs.readdirSync(path.join(ARCHIVE_DIR, 'qa', 'pass10')).filter(f => f.endsWith('.png')),
  pass11: fs.readdirSync(path.join(ARCHIVE_DIR, 'qa', 'pass11')).filter(f => f.endsWith('.png')),
  pass12: fs.readdirSync(path.join(ARCHIVE_DIR, 'qa', 'pass12')).filter(f => f.endsWith('.png')),
  pass13: fs.readdirSync(path.join(ARCHIVE_DIR, 'qa', 'pass13')).filter(f => f.endsWith('.png')),
  pass14: fs.readdirSync(path.join(ARCHIVE_DIR, 'qa', 'pass14')).filter(f => f.endsWith('.png')),
  baseline: fs.readdirSync(path.join(ARCHIVE_DIR, 'qa', 'baseline')).filter(f => f.endsWith('.png'))
};
check('Screenshot penting semua pass terarsip permanen (baseline + pass10–14)', Object.values(archiveShots).every(list => list.length > 0) && archiveShots.pass12.length >= 9 && archiveShots.pass13.length >= 4 && archiveShots.pass14.length >= 6, Object.entries(archiveShots).map(([k, v]) => `${k}:${v.length}`).join(' '));

const journalDir = path.join(ARCHIVE_DIR, 'journal');
const journalFiles = fs.readdirSync(journalDir).filter(f => /^\d+\.json$/.test(f)).sort();
const lastJournal = journalFiles.length ? readJson(path.join(journalDir, journalFiles[journalFiles.length - 1])) : null;
const lastJournalIdx = lastJournal ? Number(journalFiles[journalFiles.length - 1].replace('.json', '')) : -1;
check('Journal game_loop.py tersalin permanen sampai pass 14 (keep)', journalFiles.length >= 15 && lastJournal?.action === 'keep' && lastJournalIdx >= 14, `${journalFiles.length} entri, terakhir pass ${lastJournalIdx} (${lastJournal?.action ?? '?'})`);

const oldReports = ['pass11', 'pass12', 'pass13', 'pass14'].map(id => readJson(path.join(ARCHIVE_DIR, 'reports', `${id}-report.json`)));
check('Laporan pass 11–14 sebelumnya valid & pass=true', oldReports.every(r => r && r.pass === true && Array.isArray(r.failures) && r.failures.length === 0), oldReports.map((r, i) => `${r?.passId || ['pass11', 'pass12', 'pass13', 'pass14'][i]}:${r?.passed}/${r?.checks}`).join(' '));

// ---------- B. Browser regression: Pass 10 a11y + Pass 11 resilience + full match ----------
note('\n--- B. Browser regression (Playwright, --mute-audio) ---');
check('Semua launch QA memakai --mute-audio', LAUNCH_ARGS.includes('--mute-audio'), LAUNCH_ARGS.join(' '));

const browser = await launchBrowser();
try {
  const init = `${seededInit(15015)}
    window.__qaTimeScale = 0.05;`;
  const session = await newPage(browser, { initScript: init });
  const { page } = session;
  await page.click('#roast-input');
  await page.waitForFunction(() => window.__roastArena.getAudioState().contextState === 'running', null, { timeout: 5000 });

  // --- Pass 10: keyboard / focus flow / ARIA / focus trap ---
  await page.keyboard.press('Tab');
  const afterTab = await page.evaluate(() => document.activeElement?.id || '');
  check('Pass 10: Tab dari input roast menuju tombol ROAST!', afterTab === 'btn-send', `active=${afterTab}`);

  const focusables = await page.evaluate(() => [...document.querySelectorAll('button:not([disabled]), input')].filter(el => el.offsetParent !== null).map(el => el.id || el.dataset.quick || el.dataset.mode || el.className));
  const quickLabels = await page.evaluate(() => window.__roastArena.getA11yState().quickLabels);
  check('Pass 10: kontrol interaktif punya label/ID & 3 quick chip ber-aria-label', focusables.includes('roast-input') && focusables.includes('btn-send') && quickLabels.length === 3 && quickLabels.every(l => l.length > 10), focusables.join(','));

  // Mode radiogroup arrows + roving tabindex.
  await page.evaluate(() => document.querySelector('#mode-switch button[data-mode="normal"]').focus());
  await page.keyboard.press('ArrowRight');
  const modeAfter = await page.evaluate(() => ({
    mode: window.__roastArena.getMode(),
    a11y: window.__roastArena.getA11yState()
  }));
  await page.keyboard.press('Home');
  const modeHome = await page.evaluate(() => window.__roastArena.getMode());
  check('Pass 10: radiogroup mode pakai roving tabindex + panah & Home', modeAfter.mode === 'savage' && modeAfter.a11y.modeChecked.filter(v => v === 'true').length === 1 && modeAfter.a11y.modeTabindex.filter(v => v === 0).length === 1 && modeHome === 'rookie', `arrow=${modeAfter.mode} home=${modeHome} tabindex=${modeAfter.a11y.modeTabindex.join('/')}`);

  const a11yBase = await page.evaluate(() => window.__roastArena.getA11yState());
  check('Pass 10: ARIA live (subtitle, combo, arena-live) & dialog modal tersedia', a11yBase.subtitleLive === 'polite' && a11yBase.comboLive === 'polite' && a11yBase.liveRegion === 'polite' && a11yBase.overlayRole === 'dialog' && a11yBase.overlayModal === 'true', JSON.stringify({ sub: a11yBase.subtitleLive, combo: a11yBase.comboLive, live: a11yBase.liveRegion }));

  // Overlay focus trap (open with forceGameOver, Tab cycles inside).
  await page.evaluate(() => window.__roastArena.forceGameOver(true, { bestCombo: 2, bestHit: 20 }));
  await page.waitForTimeout(160);
  const trapStart = await page.evaluate(() => document.activeElement?.id || '');
  const trapSeq = [];
  for (let i = 0; i < 5; i += 1) {
    await page.keyboard.press('Tab');
    trapSeq.push(await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName || ''));
  }
  await page.keyboard.press('Shift+Tab');
  const trapBack = await page.evaluate(() => document.activeElement?.id || '');
  const insideOverlay = await page.evaluate(() => Boolean(document.activeElement?.closest('#overlay')));
  check('Pass 10: fokus awal overlay = MAIN LAGI & Tab/Shift+Tab terjebak di modal', trapStart === 'btn-play-again' && trapSeq.every(id => id === 'btn-play-again' || id === 'btn-share-card') && (trapBack === 'btn-play-again' || trapBack === 'btn-share-card') && insideOverlay === true, `start=${trapStart} seq=${trapSeq.join('>')} back=${trapBack}`);

  // Share card from overlay (real win card PNG 1200x630).
  const winPng = await page.evaluate(() => window.__roastArena.renderShareCard());
  const winDims = pngDimensions(Buffer.from(winPng.split(',')[1], 'base64'));
  check('Pass 11/14 regresi: kartu kemenangan dari overlay = PNG 1200×630', winDims.width === 1200 && winDims.height === 630 && winDims.bytes > 30000, `${winDims.width}x${winDims.height} ${Math.round(winDims.bytes / 1024)}KB`);
  await clickPlayAgain(page);
  const afterAgain = await page.evaluate(() => ({ state: window.__roastArena.getState(), active: document.activeElement?.id, hidden: document.getElementById('overlay').classList.contains('hidden') }));
  check('Pass 10/11: MAIN LAGI menutup overlay, reset 100/100, fokus balik ke input', afterAgain.hidden === true && afterAgain.state.playerHP === 100 && afterAgain.state.aiHP === 100 && afterAgain.active === 'roast-input', JSON.stringify({ hp: afterAgain.state.playerHP, active: afterAgain.active }));

  // Mute top-right toggles all audio.
  const muteBefore = await page.evaluate(() => window.__roastArena.getAudioState().muted);
  await page.click('#btn-mute');
  const mutedOn = await page.evaluate(() => ({ st: window.__roastArena.getAudioState(), pressed: document.getElementById('btn-mute').getAttribute('aria-pressed'), label: document.getElementById('btn-mute').getAttribute('aria-label') }));
  await page.click('#btn-mute');
  const mutedOff = await page.evaluate(() => window.__roastArena.getAudioState().muted);
  check('Tombol mute kanan-atas mematikan & menyalakan ulang seluruh audio (aria-pressed sinkron)', muteBefore === false && mutedOn.st.muted === true && mutedOn.pressed === 'true' && /Nyalakan/.test(mutedOn.label) && mutedOff === false, JSON.stringify({ on: mutedOn.st.muted, pressed: mutedOn.pressed }));

  // --- Pass 11: input edge, XSS, timer cleanup, stress ---
  const edge = await page.evaluate(() => {
    const before = window.__roastArena.getState().turn;
    const input = document.getElementById('roast-input');
    input.value = '   ';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('btn-send').click();
    return {
      before,
      after: window.__roastArena.getState().turn,
      hint: document.getElementById('input-hint')?.textContent || ''
    };
  });
  check('Pass 11: input kosong/spasi ditolak tanpa menaikkan turn & hint peringatan tampil', edge.before === edge.after && edge.hint.length > 0, `hint="${edge.hint}"`);

  const baseNodes = await page.evaluate(() => document.querySelectorAll('*').length);
  await sendRoast(page, '<img src=x onerror=window.__xss=1><script>window.__xss=2</scr' + 'ipt>');
  const xss = await page.evaluate(() => ({
    xss: window.__xss ?? null,
    subtitle: document.getElementById('subtitle-text').textContent,
    state: window.__roastArena.getState(),
    images: document.querySelectorAll('#subtitle-text img, #subtitle-text script').length
  }));
  check('Pass 11: payload HTML/script dirender sebagai teks (0 XSS, teks muncul di subtitle)', xss.xss === null && xss.images === 0 && xss.subtitle.length > 0 && xss.state.turn >= 1, `turn=${xss.state.turn} subtitleLen=${xss.subtitle.length}`);

  // Stress: 12 quick turns + 3 resets, nodes/timers stay clean.
  const stressTurns = ['fisik', 'skill', 'asmara'];
  let stressPlayed = 0;
  for (let i = 0; i < 12; i += 1) {
    const st = await page.evaluate(() => window.__roastArena.getState());
    if (st.over) {
      await clickPlayAgain(page);
    }
    await clickQuick(page, stressTurns[i % 3]);
    stressPlayed += 1;
  }
  for (let r = 0; r < 3; r += 1) {
    await page.evaluate(() => window.__roastArena.reset());
    await waitSettled(page);
  }
  const stress = await page.evaluate(() => ({
    nodes: document.querySelectorAll('*').length,
    fx: window.__roastArena.getFxState(),
    audit: { timeouts: window.__timerAudit.timeouts.size, created: window.__timerAudit.createdTimeouts, cleared: window.__timerAudit.clearedTimeouts, intervals: window.__timerAudit.intervals.size },
    active: document.activeElement?.id || ''
  }));
  check('Pass 11: stress 12 turn + 3 reset — 0 timer tersisa, DOM stabil, fokus bersih', stress.fx.pendingTimers === 0 && stress.audit.timeouts === 0 && Math.abs(stress.nodes - baseNodes) <= 2 && stress.active === 'roast-input', `nodes ${baseNodes}->${stress.nodes}, timers=${stress.audit.timeouts}, pending=${stress.fx.pendingTimers}`);
  check('Pass 11: tidak ada floater/impact/crit node tertinggal setelah stress reset', stress.fx.floaters === 0 && stress.fx.critNodes === 0 && stress.fx.impact === false && stress.fx.critAnticipation === false, JSON.stringify({ floaters: stress.fx.floaters, crit: stress.fx.critNodes }));

  // Real full match WIN via quick chips.
  await page.evaluate(() => window.__roastArena.reset());
  await waitSettled(page);
  let winTurns = 0;
  let winSnap = null;
  while (winTurns < 30) {
    await clickQuick(page, stressTurns[winTurns % 3]);
    winTurns += 1;
    winSnap = await page.evaluate(() => ({
      state: window.__roastArena.getState(),
      hidden: document.getElementById('overlay').classList.contains('hidden'),
      win: document.getElementById('overlay').classList.contains('overlay--win'),
      title: document.getElementById('overlay-title').textContent,
      summary: window.__roastArena.getCardSummary()
    }));
    if (winSnap.state.over) break;
  }
  check('Pass 11: full match MENANG nyata lewat quick chip sampai overlay victory', winSnap?.state.over === true && winSnap.state.aiHP <= 0 && winSnap.state.playerHP > 0 && winSnap.hidden === false && winSnap.win === true && winSnap.title === 'KAMU MENANG!' && winSnap.summary?.win === true && winTurns >= 3 && winTurns <= 30, `${winTurns} turn, HP ${winSnap?.state.playerHP}/${winSnap?.state.aiHP}`);
  const winCard = await page.evaluate(() => window.__roastArena.renderShareCard());
  const winCardDims = pngDimensions(Buffer.from(winCard.split(',')[1], 'base64'));
  check('Pass 11: kartu match menang nyata tetap PNG 1200×630', winCardDims.width === 1200 && winCardDims.height === 630, `${winCardDims.width}x${winCardDims.height}`);

  // Real full match LOSE via repeated low-effort input.
  await clickPlayAgain(page);
  let loseTurns = 0;
  let loseSnap = null;
  while (loseTurns < 45) {
    await sendRoast(page, 'ok');
    loseTurns += 1;
    loseSnap = await page.evaluate(() => ({
      state: window.__roastArena.getState(),
      hidden: document.getElementById('overlay').classList.contains('hidden'),
      lose: document.getElementById('overlay').classList.contains('overlay--lose'),
      title: document.getElementById('overlay-title').textContent,
      summary: window.__roastArena.getCardSummary()
    }));
    if (loseSnap.state.over) break;
  }
  check('Pass 11: full match KALAH nyata sampai overlay defeat (roast berulang)', loseSnap?.state.over === true && loseSnap.state.playerHP <= 0 && loseSnap.hidden === false && loseSnap.lose === true && loseSnap.title === 'KAMU KALAH!' && loseSnap.summary?.win === false, `${loseTurns} turn, HP ${loseSnap?.state.playerHP}/${loseSnap?.state.aiHP}`);
  await clickPlayAgain(page);
  await waitSettled(page);

  // Reduced-motion regression session.
  const rmSession = await newPage(browser, { initScript: `${seededInit(1515)} window.__qaTimeScale = 0.05;`, reducedMotion: true });
  const rmPage = rmSession.page;
  await rmPage.click('#roast-input');
  await rmPage.evaluate(() => {
    window.__roastArena.setHP(18, 12, true, 4);
    window.__roastArena.hitCharacter(30, { crit: true });
    window.__roastArena.forceGameOver(true, { bestCombo: 4, bestHit: 31 });
  });
  await rmPage.waitForTimeout(260);
  const rm = await rmPage.evaluate(() => {
    const running = document.getAnimations().filter(a => a.playState === 'running');
    const overlay = document.getElementById('overlay');
    return {
      media: matchMedia('(prefers-reduced-motion: reduce)').matches,
      running: running.length,
      names: running.slice(0, 4).map(a => a.animationName || a.transitionProperty || 'unknown'),
      overlayShown: !overlay.classList.contains('hidden'),
      stageAnim: getComputedStyle(document.getElementById('stage')).animationName,
      criticalAnim: getComputedStyle(document.getElementById('arena'), '::after').animationName
    };
  });
  check('Pass 10: reduced-motion — 0 animasi berjalan saat crit/near-death/overlay tampil, overlay langsung penuh', rm.media === true && rm.running === 0 && rm.overlayShown === true && rm.stageAnim === 'none' && rm.criticalAnim === 'none', JSON.stringify({ running: rm.running, names: rm.names, overlay: rm.overlayShown }));
  await suite.shot(rmPage, 'pass15-reduced-motion.png');
  const rmErrors = [...rmSession.errors, ...(await pageErrors(rmPage))];
  check('Pass 10: sesi reduced-motion 0 console/runtime error', rmErrors.length === 0, rmErrors.slice(0, 2).join(' | ') || 'bersih');
  await rmSession.context.close();

  // --- Pass 11 fallbacks: storage throw, speechSynthesis absent, AudioContext blocked ---
  const fallbackSession = await newPage(browser, {
    initScript: `${seededInit(1516)} window.__qaTimeScale = 0.05;
      try { Storage.prototype.getItem = () => { throw new Error('storage blocked'); }; Storage.prototype.setItem = () => { throw new Error('storage blocked'); }; } catch {}
      try { Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: undefined }); } catch {}
      try {
        const Blocked = function() { throw new Error('AudioContext blocked'); };
        Object.defineProperty(window, 'AudioContext', { configurable: true, value: Blocked });
        Object.defineProperty(window, 'webkitAudioContext', { configurable: true, value: Blocked });
      } catch {}`
  });
  const fbPage = fallbackSession.page;
  await fbPage.click('#roast-input');
  await sendRoast(fbPage, 'Roast fallback tanpa storage, tanpa suara, tetap jalan sampai selesai!');
  const fb = await fbPage.evaluate(() => ({
    state: window.__roastArena.getState(),
    audio: window.__roastArena.getAudioState(),
    speech: window.__roastArena.getAudioState().tts
  }));
  const fbErrors = [...fallbackSession.errors, ...(await pageErrors(fbPage))];
  check('Pass 11: fallback localStorage throw + speechSynthesis hilang + AudioContext blocked tetap bisa main tanpa error', fb.state.turn >= 1 && fbErrors.length === 0 && fb.audio.contextState === 'none' && fb.audio.unlocked === false, `turn=${fb.state.turn} ctx=${fb.audio.contextState} unlocked=${fb.audio.unlocked} errors=${fbErrors.length} ${fbErrors.slice(0, 1).join('')}`);
  await fallbackSession.context.close();

  // Corrupt storage fallback on a fresh session.
  const corruptSession = await newPage(browser, {
    initScript: `${seededInit(1517)} window.__qaTimeScale = 0.05;
      try {
        localStorage.setItem('roastArenaRecord', '{{{not-json');
        localStorage.setItem('roastMuted', 'maybe');
        localStorage.setItem('roastArenaMode', 'ultra-instinct');
      } catch {}`
  });
  const corruptPage = corruptSession.page;
  await corruptPage.click('#roast-input');
  const corrupt = await corruptPage.evaluate(() => {
    const rec = window.__roastArena.getRecord();
    return { rec, mode: window.__roastArena.getMode(), errors: window.__unhandled.slice() };
  });
  check('Pass 11: storage korup jatuh aman ke default (record 0, mode normal, 0 error)', Number.isFinite(corrupt.rec.wins) && corrupt.rec.wins === 0 && ['rookie', 'normal', 'savage'].includes(corrupt.mode) && corrupt.errors.length === 0 && corruptSession.errors.length === 0, JSON.stringify({ rec: corrupt.rec, mode: corrupt.mode }));
  await corruptSession.context.close();

  const unhandled = await pageErrors(page);
  const errors = [...session.errors, ...unhandled];
  const warnings = session.warnings.filter(w => !/Turn failed/.test(w));
  check('Sesi utama: 0 console error / pageerror / unhandled rejection', errors.length === 0, errors.slice(0, 2).join(' | ') || 'bersih');
  check('Sesi utama: 0 request gagal / response >= 400 & 0 request eksternal', session.failed.length === 0 && session.badResponses.length === 0 && session.requests.every(u => u.startsWith('http://127.0.0.1:8765/') || u.startsWith('data:')), `req=${session.requests.length} failed=${session.failed.length} bad=${session.badResponses.length}`);
  note(`console warnings (non-fatal): ${warnings.length}`);
  await session.context.close();
} finally {
  await browser.close();
}

// ---------- C. Re-run permanent Pass 12 / 13 / 14 suites ----------
note('\n--- C. Regresi penuh: Pass 12, Pass 13, Pass 14 (subprocess, --mute-audio) ---');
const childResults = {};
for (const id of ['pass12', 'pass13', 'pass14']) {
  const script = path.join(ARCHIVE_DIR, `${id}-qa.mjs`);
  const started = Date.now();
  const run = spawnSync(process.execPath, [script], {
    cwd: PROJECT_ROOT,
    encoding: 'utf8',
    timeout: 600000,
    env: { ...process.env, QA_ARCHIVE_PARENT: 'pass15' }
  });
  const secs = ((Date.now() - started) / 1000).toFixed(1);
  const out = `${run.stdout || ''}\n${run.stderr || ''}`;
  const summaryLine = out.split('\n').filter(l => /SUMMARY|FAIL/.test(l)).slice(0, 6).join(' | ');
  const report = readJson(path.join(ARCHIVE_DIR, 'reports', `${id}-report.json`));
  childResults[id] = { status: run.status, secs, report, summaryLine };
  note(`${id}: exit=${run.status} ${secs}s ${summaryLine}`);
  check(`Regresi ${id}: suite lulus penuh (exit 0, report pass=true, failures kosong)`, run.status === 0 && report?.pass === true && report.failures.length === 0 && report.checks === report.passed, report ? `${report.passed}/${report.checks} checks, ${secs}s` : `exit=${run.status}`);
}

check('Regresi Pass 12: anti-repeat & variasi 282 kalimat tetap lulus (61 cek)', childResults.pass12.report?.checks >= 61 && childResults.pass12.report?.pass === true, `${childResults.pass12.report?.passed}/${childResults.pass12.report?.checks}`);
check('Regresi Pass 13: game feel crit/combo/near-death/SFX/reduced-motion tetap lulus', childResults.pass13.report?.pass === true && childResults.pass13.report?.checks >= 27, `${childResults.pass13.report?.passed}/${childResults.pass13.report?.checks}`);
check('Regresi Pass 14: share card 1200×630 + meta/OG/favicon tetap lulus', childResults.pass14.report?.pass === true && childResults.pass14.report?.checks >= 28, `${childResults.pass14.report?.passed}/${childResults.pass14.report?.checks}`);
check('Semua suite anak mencatat muteAudio=true & launchArgs berisi --mute-audio', ['pass12', 'pass13', 'pass14'].every(id => childResults[id].report?.muteAudio === true && childResults[id].report?.launchArgs?.includes('--mute-audio')), ['pass12', 'pass13', 'pass14'].map(id => `${id}:${childResults[id].report?.muteAudio}`).join(' '));

// Archive final sync: reports/qa/journal copies refreshed.
const finalReports = ['pass11', 'pass12', 'pass13', 'pass14'].map(id => ({ id, report: readJson(path.join(ARCHIVE_DIR, 'reports', `${id}-report.json`)) }));
check('Semua laporan final (pass11–14) tersimpan di reports/ dengan pass=true', finalReports.every(r => r.report?.pass === true && r.report.failures.length === 0), finalReports.map(r => `${r.id}:${r.report?.passed}/${r.report?.checks}`).join(' '));

const pass = await suite.finalize({
  features: ['permanent-archive-audit', 'pass10-a11y-reduced-motion', 'pass11-resilience-fallback-stress', 'full-match-win-lose', 'pass12-recheck', 'pass13-recheck', 'pass14-recheck'],
  childSuites: Object.fromEntries(Object.entries(childResults).map(([id, r]) => [id, { status: r.status, seconds: Number(r.secs), checks: r.report?.checks, passed: r.report?.passed, pass: r.report?.pass }]))
});
process.exit(pass ? 0 : 1);
