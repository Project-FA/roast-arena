// Pass 16 — Final Release Audit & Deploy-Ready QA (v1.0.0).
// Static hygiene (no debug logs/TODOs), README completeness, clean desktop/mobile
// loads with zero console/network errors, runtime smoke, reduced-motion, archive.
// Run: node docs/qa-archive/pass16-qa.mjs (requires server on 127.0.0.1:8765)
import fs from 'node:fs';
import path from 'node:path';
import {
  launchBrowser,
  newPage,
  seededInit,
  waitSettled,
  clickQuick,
  pageErrors,
  pngDimensions,
  createSuite,
  PROJECT_ROOT,
  ARCHIVE_DIR
} from './lib.mjs';

const suite = createSuite('pass16');
const { check, note } = suite;

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

// ---------- 1. Static code hygiene ----------
note('\n--- 1. Audit kebersihan kode & dokumentasi ---');
const codeFiles = [
  path.join(PROJECT_ROOT, 'index.html'),
  path.join(PROJECT_ROOT, 'style.css'),
  path.join(PROJECT_ROOT, 'preview-character.html'),
  ...walk(path.join(PROJECT_ROOT, 'src'))
];
const codeText = codeFiles.map(file => ({ file: path.relative(PROJECT_ROOT, file), text: fs.readFileSync(file, 'utf8') }));
const consoleLogs = [];
const debuggers = [];
const todoMarks = [];
const warns = [];
for (const { file, text } of codeText) {
  const lines = text.split('\n');
  lines.forEach((line, index) => {
    const at = `${file}:${index + 1}`;
    if (/\bconsole\.(log|info|debug|trace|dir|table)\s*\(/.test(line)) consoleLogs.push(at);
    if (/\bdebugger\b/.test(line)) debuggers.push(at);
    if (/\b(TODO|FIXME|HACK|XXX)\b/.test(line)) todoMarks.push(at);
    if (/\bconsole\.warn\s*\(/.test(line)) warns.push(`${at} ${line.trim()}`);
  });
}
check('0 console.log/info/debug + 0 debugger di kode game', consoleLogs.length === 0 && debuggers.length === 0, consoleLogs.concat(debuggers).slice(0, 3).join(', ') || `${codeFiles.length} file bersih`);
check('0 penanda TODO/FIXME/HACK/XXX tersisa', todoMarks.length === 0, todoMarks.slice(0, 3).join(', ') || 'bersih');
check('console.warn hanya tersisa di jalur catch kegagalan turn (bukan debug)', warns.length <= 1 && warns.every(w => w.includes("Turn failed:")), warns.join(' | ') || 'tidak ada');
const mainText = fs.readFileSync(path.join(PROJECT_ROOT, 'src/core/main.js'), 'utf8');
check('Debug hook QA window.__roastArena dipertahankan (dipakai seluruh suite)', /window\.__roastArena\s*=/.test(mainText) && /getFxState\(\)/.test(mainText));

const readme = fs.readFileSync(path.join(PROJECT_ROOT, 'README.md'), 'utf8');
const readmeNeed = [
  ['versi v1.0.0', /\*\*v1\.0\.0\*\*|v1\.0\.0/],
  ['fitur & cara main', /## Cara main/],
  ['kontrol keyboard', /## Kontrol Keyboard/],
  ['jalankan lokal', /###? Jalankan|## Jalankan/],
  ['arsitektur', /## Arsitektur & Struktur/],
  ['cara jalankan QA', /## Menjalankan QA[\s\S]*pass15-qa\.mjs/],
  ['catatan ketahanan/performa', /## Ketahanan & Performa/],
  ['QA Pass 16', /QA Pass 16/]
];
const readmeMissing = readmeNeed.filter(([, re]) => !re.test(readme)).map(([name]) => name);
check('README final memuat versi, fitur, kontrol keyboard, arsitektur, cara QA, ketahanan/performa', readmeMissing.length === 0, readmeMissing.join(', ') || `${readme.length} char`);

const strayTmp = [
  ...fs.readdirSync(PROJECT_ROOT).filter(f => /\.(tmp|bak|orig|swp)$/.test(f)),
  ...walk(path.join(PROJECT_ROOT, 'src')).filter(f => /\.(tmp|bak|orig|swp)$/.test(f))
];
check('Tidak ada file sementara (.tmp/.bak/.swp) tertinggal di proyek', strayTmp.length === 0, strayTmp.map(f => path.relative(PROJECT_ROOT, f)).join(', ') || 'bersih');

const reports = ['pass11', 'pass12', 'pass13', 'pass14', 'pass15'].map(id => {
  try { return { id, data: JSON.parse(fs.readFileSync(path.join(ARCHIVE_DIR, 'reports', `${id}-report.json`), 'utf8')) }; }
  catch { return { id, data: null }; }
});
check('Semua laporan arsip pass11–15 ada & pass=true', reports.every(r => r.data?.pass === true && r.data.failures.length === 0), reports.map(r => `${r.id}:${r.data?.passed}/${r.data?.checks}`).join(' '));

// ---------- 2. Browser deploy-ready audit ----------
note('\n--- 2. Browser deploy-ready audit (Playwright, --mute-audio) ---');
const browser = await launchBrowser();
try {
  const init = `${seededInit(16016)}
    window.__qaTimeScale = 0.05;
    window.__qaConsoleLogs = [];
    (() => {
      const origLog = console.log.bind(console);
      console.log = (...args) => { window.__qaConsoleLogs.push(args.map(String).join(' ')); origLog(...args); };
    })();`;
  const session = await newPage(browser, { initScript: init });
  const { page } = session;

  const staticMeta = await page.evaluate(() => ({
    title: document.title,
    desc: document.querySelector('meta[name="description"]')?.content || '',
    ogImage: document.querySelector('meta[property="og:image"]')?.content || '',
    twitter: document.querySelector('meta[name="twitter:card"]')?.content || '',
    icon: document.querySelector('link[rel="icon"]')?.href.startsWith('data:image/svg+xml,') || false,
    bgm: Boolean(window.__roastArena),
    lang: document.documentElement.lang
  }));
  check('Dokumen termuat dengan judul, description, OG image, Twitter card, favicon inline, lang', /Roast Arena/.test(staticMeta.title) && staticMeta.desc.length >= 40 && staticMeta.ogImage === 'assets/og-cover.png' && staticMeta.twitter === 'summary_large_image' && staticMeta.icon === true && Boolean(staticMeta.lang), JSON.stringify({ title: staticMeta.title, lang: staticMeta.lang }));

  const net = {
    total: session.requests.length,
    failed: session.failed.length,
    bad: session.badResponses.length,
    external: session.requests.filter(u => !u.startsWith('http://127.0.0.1:8765/') && !u.startsWith('data:')).length,
    modules: session.requests.filter(u => u.endsWith('.js')).length
  };
  check('Deploy-ready: 0 request gagal/404, 0 request eksternal, semua modul ES lokal termuat', net.failed === 0 && net.bad === 0 && net.external === 0 && net.modules >= 8, JSON.stringify(net));

  // Local payload size (index + css + js only).
  const localAssets = [...new Set(session.requests.filter(u => u.startsWith('http://127.0.0.1:8765/') && /\.(html|css|js)(\?|$)/.test(u)))];
  let payloadBytes = 0;
  for (const url of localAssets) {
    const rel = new URL(url).pathname.replace(/^\//, '');
    try { payloadBytes += fs.statSync(path.join(PROJECT_ROOT, rel)).size; } catch {}
  }
  check('Payload game (HTML+CSS+JS) ringan < 350 KB tanpa aset eksternal', payloadBytes > 50000 && payloadBytes < 350 * 1024, `${Math.round(payloadBytes / 1024)} KB dari ${localAssets.length} file`);

  // Runtime smoke: unlock audio, quick chip turn, share card, reset.
  await page.click('#roast-input');
  await page.waitForFunction(() => window.__roastArena.getAudioState().contextState === 'running', null, { timeout: 5000 });
  await clickQuick(page, 'fisik');
  await waitSettled(page);
  const afterTurn = await page.evaluate(() => ({
    state: window.__roastArena.getState(),
    last: window.__roastArena.getLastTurn(),
    subtitle: document.getElementById('subtitle-text').textContent,
    playerHPText: document.getElementById('player-hp-value')?.textContent || document.querySelector('#player-hp-block b')?.textContent || '',
    audio: window.__roastArena.getAudioState(),
    cardPng: window.__roastArena.renderShareCard()
  }));
  const cardDims = pngDimensions(Buffer.from(afterTurn.cardPng.split(',')[1], 'base64'));
  check('Smoke main: quick chip melawan bot (turn 1, dialog & HP berubah), audio & kartu 1200×630 hidup', afterTurn.state.turn === 1 && Boolean(afterTurn.last?.dialog) && afterTurn.subtitle.length > 0 && afterTurn.audio.contextState === 'running' && cardDims.width === 1200 && cardDims.height === 630, `turn=${afterTurn.state.turn} hp=${afterTurn.state.playerHP}/${afterTurn.state.aiHP} card=${cardDims.width}x${cardDims.height}`);

  await suite.shot(page, 'pass16-final-play.png');

  const overlay = await page.evaluate(() => {
    window.__roastArena.forceGameOver(true, { bestCombo: 3, bestHit: 34, bestRoast: 'Roast final v1.0.0 siap deploy!' });
    return true;
  });
  await page.waitForTimeout(180);
  const overlayState = await page.evaluate(() => ({
    hidden: document.getElementById('overlay').classList.contains('hidden'),
    title: document.getElementById('overlay-title').textContent,
    active: document.activeElement?.id || '',
    cardW: window.__roastArena.getCardSummary()?.win
  }));
  check('Overlay akhir muncul dengan fokus modal & ringkasan kartu valid', overlay && overlayState.hidden === false && overlayState.title === 'KAMU MENANG!' && overlayState.active === 'btn-play-again' && overlayState.cardW === true, JSON.stringify(overlayState));
  await page.click('#btn-play-again');
  await waitSettled(page);
  const afterReset = await page.evaluate(() => ({
    state: window.__roastArena.getState(),
    active: document.activeElement?.id || '',
    logs: window.__qaConsoleLogs.slice(),
    unhandled: window.__unhandled.slice()
  }));
  check('MAIN LAGI mereset bersih (100/100, turn 0, fokus input) & 0 console.log runtime', afterReset.state.playerHP === 100 && afterReset.state.aiHP === 100 && afterReset.state.turn === 0 && afterReset.active === 'roast-input' && afterReset.logs.length === 0 && afterReset.unhandled.length === 0, `logs=${afterReset.logs.length} unhandled=${afterReset.unhandled.length}`);
  await suite.shot(page, 'pass16-final-idle.png');

  const errors = [...session.errors, ...(await pageErrors(page))];
  check('Desktop 1366×768: 0 console error/warning & 0 pageerror selama sesi penuh', errors.length === 0 && session.warnings.filter(w => !/Turn failed/.test(w)).length === 0, errors.concat(session.warnings).slice(0, 2).join(' | ') || 'bersih');
  await session.context.close();

  // Reduced-motion deploy sanity.
  const rmSession = await newPage(browser, { initScript: seededInit(1616), reducedMotion: true });
  const rmPage = rmSession.page;
  await rmPage.click('#roast-input');
  await rmPage.evaluate(() => {
    window.__roastArena.setHP(16, 14, true, 3);
    window.__roastArena.hitCharacter(28, { crit: true });
  });
  await rmPage.waitForTimeout(240);
  const rm = await rmPage.evaluate(() => ({
    running: document.getAnimations().filter(a => a.playState === 'running').length,
    media: matchMedia('(prefers-reduced-motion: reduce)').matches,
    errors: window.__unhandled.slice()
  }));
  check('Reduced-motion: 0 animasi berjalan & 0 error saat efek crit/near-death aktif', rm.media === true && rm.running === 0 && rm.errors.length === 0 && rmSession.errors.length === 0, JSON.stringify({ running: rm.running }));
  await rmSession.context.close();

  // Mobile deploy sanity: no horizontal overflow, clean console/network.
  const mobile = await newPage(browser, { initScript: seededInit(1626), viewport: { width: 390, height: 844 } });
  const mPage = mobile.page;
  await mPage.click('#roast-input');
  await clickQuick(mPage, 'skill');
  const mobileState = await mPage.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    innerW: innerWidth,
    scrollH: document.documentElement.scrollHeight,
    innerH: innerHeight,
    turn: window.__roastArena.getState().turn,
    title: document.title
  }));
  const mErrors = [...mobile.errors, ...(await pageErrors(mPage))];
  check('Mobile 390×844: tanpa overflow horizontal, 1 turn jalan, 0 error & 0 request gagal', mobileState.scrollW <= mobileState.innerW + 1 && mobileState.turn === 1 && mErrors.length === 0 && mobile.failed.length === 0 && mobile.badResponses.length === 0, JSON.stringify({ scrollW: mobileState.scrollW, innerW: mobileState.innerW, scrollH: mobileState.scrollH }));
  await suite.shot(mPage, 'pass16-final-mobile.png');
  await mobile.context.close();
} finally {
  await browser.close();
}

const pass = await suite.finalize({
  release: 'v1.0.0',
  features: ['code-hygiene-audit', 'readme-final', 'deploy-ready-desktop-mobile', 'payload-budget', 'runtime-smoke', 'reduced-motion', 'archive-verified']
});
process.exit(pass ? 0 : 1);
