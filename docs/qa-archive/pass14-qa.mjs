// Pass 14 — Share Card 1200x630 & Meta/SEO Release QA.
// Verifies polished card layout (mode badge, best combo, best roast highlight,
// final HP) with canvas text-bounds instrumentation, PNG 1200x630 output,
// meta/OG/Twitter/favicon metadata, and zero 404/console errors.
// Run: node docs/qa-archive/pass14-qa.mjs (requires server on 127.0.0.1:8765)
import fs from 'node:fs';
import path from 'node:path';
import {
  launchBrowser,
  newPage,
  seededInit,
  waitSettled,
  sendRoast,
  clickPlayAgain,
  pageErrors,
  pngDimensions,
  createSuite,
  PROJECT_ROOT
} from './lib.mjs';

const suite = createSuite('pass14');
const { check, note } = suite;

const indexHtml = fs.readFileSync(path.join(PROJECT_ROOT, 'index.html'), 'utf8');
const LONG_ROAST = [
  'Kode kamu penuh bug, tiap deploy langsung error, logika kalah sama kalkulator,',
  'komentar doang yang bener, commit terakhir bikin server nangis,',
  'variable namanya a1 b2 c3, dokumentasi cuma janji palsu,',
  'code review bikin tim pusing tujuh turunan, refactor cuma ganti spasi,',
  'dan pas demo malah laptop nge-hang ditinggal penonton ketawa!'
].join(' ');
const LONG_240 = LONG_ROAST.slice(0, 240);

// Canvas text instrumentation: records every fillText with measured width,
// font size, alignment and baseline so we can compute real text bounding boxes.
const TEXT_HOOK = `
(() => {
  window.__qaText = [];
  if (window.__qaCanvasHooked) return;
  const proto = CanvasRenderingContext2D.prototype;
  const orig = proto.fillText;
  proto.fillText = function(text, x, y, maxWidth) {
    try {
      const str = String(text);
      const metrics = this.measureText(str);
      const sizeMatch = String(this.font || '').match(/(\\d+(?:\\.\\d+)?)px/);
      window.__qaText.push({
        text: str,
        x: Number(x),
        y: Number(y),
        align: this.textAlign || 'start',
        baseline: this.textBaseline || 'alphabetic',
        font: String(this.font || ''),
        fontSize: sizeMatch ? Number(sizeMatch[1]) : 16,
        width: metrics.width,
        maxWidth: typeof maxWidth === 'number' ? maxWidth : null
      });
    } catch {}
    return orig.apply(this, arguments);
  };
  window.__qaCanvasHooked = true;
})();
`;

function boxOf(draw) {
  const w = draw.width;
  const h = draw.fontSize;
  let left = draw.x;
  if (draw.align === 'right' || draw.align === 'end') left = draw.x - w;
  else if (draw.align === 'center') left = draw.x - w / 2;
  let top = draw.y - h;
  let bottom = draw.y + h * 0.28;
  if (draw.baseline === 'middle') {
    top = draw.y - h * 0.55;
    bottom = draw.y + h * 0.55;
  } else if (draw.baseline === 'top' || draw.baseline === 'hanging') {
    top = draw.y;
    bottom = draw.y + h * 1.1;
  }
  return { left, right: left + w, top, bottom, width: w, height: bottom - top };
}

function auditDraws(label, draws) {
  const outOfCard = [];
  const leftOverflow = [];
  const condensed = [];
  for (const d of draws) {
    const b = boxOf(d);
    if (b.left < 20 || b.right > 1180 || b.top < 20 || b.bottom > 610) {
      outOfCard.push(`${label}:${d.text.slice(0, 24)}[${b.left.toFixed(0)}..${b.right.toFixed(0)}]`);
    }
    if (d.x < 800 && b.right > 800) {
      leftOverflow.push(`${label}:${d.text.slice(0, 24)}[${b.right.toFixed(0)}]`);
    }
    if (d.maxWidth !== null && d.width > d.maxWidth + 0.5) {
      condensed.push(`${label}:${d.text.slice(0, 24)}`);
    }
  }
  return { outOfCard, leftOverflow, condensed };
}

function roastLines(draws) {
  return draws.filter(d => d.baseline === 'alphabetic' && d.y > 430 && d.y < 530 && d.x >= 90 && d.x <= 130 && /600/.test(d.font));
}

function assertRoastFit(label, draws, { expectText = null } = {}) {
  const lines = roastLines(draws);
  const bad = [];
  if (lines.length < 1 || lines.length > 3) bad.push(`lines=${lines.length}`);
  for (const line of lines) {
    const b = boxOf(line);
    if (line.width > 650.5) bad.push(`w=${line.width.toFixed(0)}`);
    if (b.left < 94 || b.right > 748) bad.push(`x=[${b.left.toFixed(0)}..${b.right.toFixed(0)}]`);
    if (b.bottom > 524) bad.push(`bottom=${b.bottom.toFixed(0)}`);
    if (line.fontSize < 13) bad.push(`px=${line.fontSize}`);
  }
  const joined = lines.map(l => l.text).join(' ');
  if (expectText && !joined.includes(expectText.slice(0, 12))) bad.push('text-missing');
  return { lines, ok: bad.length === 0, bad };
}

async function renderCard(page, summary) {
  return page.evaluate(async input => {
    window.__qaText = [];
    const mod = window.__shareMod || (window.__shareMod = await import('/src/ui/shareCard.js'));
    const canvas = document.getElementById('roast-card-canvas');
    mod.renderRoastCard(input, canvas);
    return {
      png: canvas.toDataURL('image/png'),
      normalized: mod.normalizeCardSummary(input),
      draws: window.__qaText.slice()
    };
  }, summary);
}

function savePngFriend(suiteRef, name, dataUrl) {
  const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
  suiteRef.saveBuffer(name, buf);
  return pngDimensions(buf);
}

// ---------- 1. Static meta / SEO / asset checks ----------
note('\n--- 1. Static meta / SEO / assets ---');
const requiredMetas = [
  ['name="description"', /<meta\s+name="description"\s+content="([^"]{40,220})"/],
  ['og:type', /<meta\s+property="og:type"\s+content="website"/],
  ['og:title', /<meta\s+property="og:title"\s+content="([^"]{10,})"/],
  ['og:description', /<meta\s+property="og:description"\s+content="([^"]{40,220})"/],
  ['og:image', /<meta\s+property="og:image"\s+content="assets\/og-cover\.png"/],
  ['og:image:width', /<meta\s+property="og:image:width"\s+content="1200"/],
  ['og:image:height', /<meta\s+property="og:image:height"\s+content="630"/],
  ['twitter:card', /<meta\s+name="twitter:card"\s+content="summary_large_image"/],
  ['twitter:title', /<meta\s+name="twitter:title"\s+content="([^"]{10,})"/],
  ['twitter:description', /<meta\s+name="twitter:description"\s+content="([^"]{40,220})"/],
  ['twitter:image', /<meta\s+name="twitter:image"\s+content="assets\/og-cover\.png"/]
];
const missingMeta = requiredMetas.filter(([, re]) => !re.test(indexHtml)).map(([name]) => name);
check('index.html punya meta description + Open Graph + Twitter Card lengkap', missingMeta.length === 0, missingMeta.join(', ') || `${requiredMetas.length} tag ada`);

const descMatch = indexHtml.match(/<meta\s+name="description"\s+content="([^"]+)"/);
const desc = descMatch ? descMatch[1] : '';
const ogDesc = (indexHtml.match(/property="og:description"\s+content="([^"]+)"/) || [])[1] || '';
check('Panjang meta description & og:description pas (40–220 char) dan konsisten', desc.length >= 40 && desc.length <= 220 && desc === ogDesc, `len=${desc.length}`);

const iconMatch = indexHtml.match(/<link\s+rel="icon"[^>]*href="([^"]+)"/);
const iconHref = iconMatch ? iconMatch[1] : '';
check('Favicon inline data:image/svg+xml valid (tanpa request jaringan)', iconHref.startsWith('data:image/svg+xml,') && /%3Csvg/.test(iconHref) && /%3C\/svg%3E/.test(iconHref) && /viewBox='0 0 64 64'/.test(iconHref), `${iconHref.length} bytes`);

const externalRefs = [...indexHtml.matchAll(/(?:src|href)="(https?:\/\/[^"]+)"/g)].map(m => m[1]);
check('index.html tidak memuat Aset Eksternal HTTP(S)', externalRefs.length === 0, externalRefs.join(', ') || '0 external refs');

const ogCoverPath = path.join(PROJECT_ROOT, 'assets', 'og-cover.png');
const coverExists = fs.existsSync(ogCoverPath);
const coverDims = coverExists ? pngDimensions(ogCoverPath) : null;
check('assets/og-cover.png ada, PNG valid 1200×630, ukuran layak', Boolean(coverDims) && coverDims.width === 1200 && coverDims.height === 630 && coverDims.bytes > 40000, coverDims ? `${coverDims.width}x${coverDims.height} ${Math.round(coverDims.bytes / 1024)}KB` : 'missing');

// ---------- 2. Browser QA ----------
note('\n--- 2. Browser QA (Playwright, --mute-audio) ---');
const browser = await launchBrowser();
try {
  const init = `${seededInit(14014)}
    window.__qaTimeScale = 0.05;`;
  const session = await newPage(browser, { initScript: init });
  const { page } = session;
  await page.evaluate(TEXT_HOOK);
  await page.click('#roast-input');
  await page.waitForFunction(() => window.__roastArena.getAudioState().contextState === 'running', null, { timeout: 5000 });
  await page.evaluate(async () => { window.__shareMod = await import('/src/ui/shareCard.js'); });

  const netSummary = {
    failed: session.failed.length,
    bad: session.badResponses.length,
    requests: session.requests.length,
    external: session.requests.filter(url => !url.startsWith('http://127.0.0.1:8765/') && !url.startsWith('data:')).length
  };
  check('Halaman termuat tanpa 404/asset gagal (termasuk favicon) & 0 request eksternal', netSummary.failed === 0 && netSummary.bad === 0 && netSummary.external === 0, JSON.stringify(netSummary));

  // --- Direct card renders: modes, long roast, unbroken token, default ---
  const allAudits = [];
  const modeDraws = {};
  for (const mode of ['rookie', 'normal', 'savage']) {
    const res = await renderCard(page, {
      win: mode !== 'savage',
      mode,
      rounds: 7,
      bestCombo: 12,
      bestHit: 47,
      bestRoast: LONG_240,
      playerHP: mode === 'savage' ? 0 : 64,
      aiHP: mode === 'savage' ? 71 : 0
    });
    const dims = pngDimensions(Buffer.from(res.png.split(',')[1], 'base64'));
    if (mode === 'savage') {
      const saved = savePngFriend(suite, 'pass14-card-lose-savage.png', res.png);
      check('Kartu kalah mode SAVAGE: PNG 1200×630 valid & < 1.5MB', dims.width === 1200 && dims.height === 630 && saved.bytes > 30000 && saved.bytes < 1572864, `${saved.width}x${saved.height} ${Math.round(saved.bytes / 1024)}KB`);
    }
    const audit = auditDraws(`mode:${mode}`, res.draws);
    allAudits.push(audit);
    const modeDraw = res.draws.find(d => /MODE \/\/ /.test(d.text));
    const badgeDraw = res.draws.find(d => /VICTORY \/\/ ARENA CLEARED|GAME OVER \/\/ ROASTED/.test(d.text));
    modeDraws[mode] = {
      modeText: modeDraw?.text || '',
      gap: modeDraw && badgeDraw ? modeDraw.x - (badgeDraw.x + badgeDraw.width) : -1,
      badge: badgeDraw?.text || '',
      fit: assertRoastFit(`mode:${mode}`, res.draws, { expectText: 'Kode kamu' }),
      comboDraw: res.draws.find(d => d.text === 'x12')?.text || '',
      hpDraws: res.draws.filter(d => d.text === '64' || d.text === '0' || d.text === '71').map(d => d.text)
    };
  }
  check('Badge mode tampil benar untuk ROOKIE / NORMAL / SAVAGE', modeDraws.rookie.modeText === 'MODE // ROOKIE' && modeDraws.normal.modeText === 'MODE // NORMAL' && modeDraws.savage.modeText === 'MODE // SAVAGE', JSON.stringify({ r: modeDraws.rookie.modeText, n: modeDraws.normal.modeText, s: modeDraws.savage.modeText }));
  check('Pill badge hasil & pill mode tidak menumpuk (jarak >= 12px)', Object.values(modeDraws).every(m => m.gap >= 12), Object.entries(modeDraws).map(([k, v]) => `${k}:${v.gap.toFixed(0)}px`).join(' '));
  check('Best combo tinggi x12 tampil utuh di strip statistik', Object.values(modeDraws).every(m => m.comboDraw === 'x12'), Object.values(modeDraws).map(m => m.comboDraw).join(' | '));
  check('HP akhir kedua kartu tampil (kamu & bot)', modeDraws.rookie.hpDraws.includes('64') && modeDraws.rookie.hpDraws.includes('0') && modeDraws.savage.hpDraws.includes('0') && modeDraws.savage.hpDraws.includes('71'), JSON.stringify([modeDraws.rookie.hpDraws, modeDraws.savage.hpDraws]));
  check('Roast terpanjang 240 char multi-kata: highlight BEST ROAST muat (<=3 baris, tanpa overflow)', ['rookie', 'normal', 'savage'].every(m => modeDraws[m].fit.ok), modeDraws.savage.fit.lines.map(l => `${l.fontSize}px:${l.text.length}c`).join(' | '));

  // Unbroken 240-char token (worst case wrapping).
  const unbroken = await renderCard(page, {
    win: true,
    mode: 'rookie',
    rounds: 3,
    bestCombo: 4,
    bestHit: 28,
    bestRoast: 'W'.repeat(240),
    playerHP: 88,
    aiHP: 0
  });
  const unbrokenAudit = auditDraws('unbroken', unbroken.draws);
  allAudits.push(unbrokenAudit);
  const unbrokenFit = assertRoastFit('unbroken', unbroken.draws);
  const unbrokenSaved = savePngFriend(suite, 'pass14-card-unbroken-roast.png', unbroken.png);
  check('Roast 240 char tanpa spasi tetap dibungkus aman di panel BEST ROAST', unbrokenFit.ok && unbroken.normalized.bestRoast.length === 240, `${unbrokenFit.lines.length} baris, ${unbrokenFit.lines.map(l => l.fontSize + 'px').join('/')}, ${unbrokenSaved.width}x${unbrokenSaved.height}`);
  check('Normalisasi memotong roast sangat panjang ke 240 char', (await page.evaluate(async () => {
    const mod = await import('/src/ui/shareCard.js');
    return mod.normalizeCardSummary({ bestRoast: 'roast '.repeat(120) }).bestRoast.length;
  })) === 240);

  // Empty summary fallback card.
  const fallback = await renderCard(page, {});
  allAudits.push(auditDraws('fallback', fallback.draws));
  const fallbackFit = assertRoastFit('fallback', fallback.draws);
  check('Kartu fallback (input kosong) tetap tergambar rapi dengan roast default', fallbackFit.ok && fallback.normalized.bestRoast.length > 10 && fallbackFit.lines.length <= 3, fallbackFit.lines.map(l => l.text.slice(0, 24)).join(' | '));

  const anyOut = allAudits.flatMap(a => a.outOfCard);
  const anyLeft = allAudits.flatMap(a => a.leftOverflow);
  const anyCondensed = allAudits.flatMap(a => a.condensed);
  check('Semua teks kartu berada di dalam frame & kolom kiri (0 teks keluar/menabrak robot)', anyOut.length === 0 && anyLeft.length === 0, anyOut.concat(anyLeft).slice(0, 3).join(' | ') || '0 overflow');
  check('Tidak ada teks yang dipaksa squeeze (condensed) oleh canvas', anyCondensed.length === 0, anyCondensed.slice(0, 3).join(' | ') || '0 condensed');

  // --- Real game flow: win card (SAVAGE) via debug finish ---
  await page.evaluate(roast => {
    window.__roastArena.setMode('savage');
    window.__roastArena.forceGameOver(true, { bestCombo: 12, bestHit: 47, bestRoast: roast });
  }, LONG_240);
  await page.waitForTimeout(180);
  const winSummary = await page.evaluate(() => window.__roastArena.getCardSummary());
  const winOverlay = await page.evaluate(() => ({
    hidden: document.getElementById('overlay').classList.contains('hidden'),
    win: document.getElementById('overlay').classList.contains('overlay--win'),
    title: document.getElementById('overlay-title').textContent,
    badge: document.getElementById('overlay-badge').textContent,
    gamertag: document.getElementById('overlay-gamertag').textContent,
    rect: (() => { const r = document.querySelector('.overlay-card').getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), vw: innerWidth, vh: innerHeight }; })(),
    shareBtnVisible: Boolean(document.getElementById('btn-share-card').offsetParent)
  }));
  check('Menang SAVAGE: ringkasan kartu memuat mode, best combo, best roast, HP akhir', winSummary && winSummary.win === true && winSummary.mode === 'savage' && winSummary.modeLabel === 'SAVAGE' && winSummary.bestCombo === 12 && winSummary.bestHit === 47 && winSummary.bestRoast === LONG_240 && winSummary.playerHP === 64 && winSummary.aiHP === 0, JSON.stringify({ mode: winSummary?.mode, combo: winSummary?.bestCombo, hp: [winSummary?.playerHP, winSummary?.aiHP], roastLen: winSummary?.bestRoast?.length }));
  check('Overlay kemenangan tampil utuh dalam viewport 1366×768 + tombol share terlihat', winOverlay.hidden === false && winOverlay.win === true && winOverlay.title === 'KAMU MENANG!' && winOverlay.badge === 'VICTORY // ARENA CLEARED' && winOverlay.rect.top >= 0 && winOverlay.rect.bottom <= winOverlay.rect.vh && winOverlay.rect.left >= 0 && winOverlay.rect.right <= winOverlay.rect.vw && winOverlay.shareBtnVisible === true, JSON.stringify(winOverlay.rect));
  await suite.shot(page, 'pass14-overlay-win.png');

  await page.evaluate(() => { window.__qaText = []; });
  const liveWinPng = await page.evaluate(() => window.__roastArena.renderShareCard());
  const liveWinDraws = await page.evaluate(() => window.__qaText.slice());
  const liveWinDims = savePngFriend(suite, 'pass14-card-win-savage.png', liveWinPng);
  const liveWinFit = assertRoastFit('live-win', liveWinDraws, { expectText: 'Kode kamu' });
  const liveWinAudit = auditDraws('live-win', liveWinDraws);
  check('Tombol share (renderShareCard) menghasilkan PNG 1200×630 dengan mode + roast highlight', liveWinDims.width === 1200 && liveWinDims.height === 630 && liveWinDraws.some(d => d.text === 'MODE // SAVAGE') && liveWinFit.ok && liveWinAudit.outOfCard.length === 0, `${liveWinDims.width}x${liveWinDims.height}, lines=${liveWinFit.lines.length}`);

  await clickPlayAgain(page);
  const afterAgain = await page.evaluate(() => ({
    state: window.__roastArena.getState(),
    summary: window.__roastArena.getCardSummary(),
    overlayHidden: document.getElementById('overlay').classList.contains('hidden'),
    mode: window.__roastArena.getMode()
  }));
  check('MAIN LAGI: overlay tertutup, state reset 100/100, ringkasan kartu dibersihkan', afterAgain.overlayHidden === true && afterAgain.summary === null && afterAgain.state.playerHP === 100 && afterAgain.state.aiHP === 100 && afterAgain.state.turn === 0, JSON.stringify({ hp: [afterAgain.state.playerHP, afterAgain.state.aiHP] }));

  // --- Real gameplay turn then lose -> best roast from player input ---
  const playedText = 'Kamu robot kaleng, ngomong doang jago, kerjaan error terus, muka kamu kayak loading screen macet!';
  await sendRoast(page, playedText);
  const playedTurn = await page.evaluate(() => window.__roastArena.getLastTurn());
  await page.evaluate(() => window.__roastArena.forceGameOver(false));
  await page.waitForTimeout(180);
  const loseSummary = await page.evaluate(() => window.__roastArena.getCardSummary());
  const loseOverlay = await page.evaluate(() => ({
    hidden: document.getElementById('overlay').classList.contains('hidden'),
    lose: document.getElementById('overlay').classList.contains('overlay--lose'),
    title: document.getElementById('overlay-title').textContent,
    gamertag: document.getElementById('overlay-gamertag').textContent
  }));
  const expectedRoast = playedTurn?.damage_to_ai > 0 ? playedText : (playedTurn?.quote || '');
  check('Kalah nyata: kartu menandai GAME OVER, memakai roast pemain terbaik, HP bot tersisa', loseSummary && loseSummary.win === false && loseSummary.mode === 'savage' && loseSummary.bestCombo >= 1 && loseSummary.bestHit >= 1 && loseSummary.bestRoast === expectedRoast && loseSummary.playerHP === 0 && loseSummary.aiHP > 0 && loseOverlay.hidden === false && loseOverlay.lose === true && loseOverlay.title === 'KAMU KALAH!' && loseOverlay.gamertag === 'Magang Roast', JSON.stringify({ combo: loseSummary?.bestCombo, hit: loseSummary?.bestHit, hp: [loseSummary?.playerHP, loseSummary?.aiHP], roastOk: loseSummary?.bestRoast === expectedRoast }));
  await page.evaluate(() => { window.__qaText = []; });
  const losePng = await page.evaluate(() => window.__roastArena.renderShareCard());
  const loseDraws = await page.evaluate(() => window.__qaText.slice());
  const loseDims = savePngFriend(suite, 'pass14-card-lose-real.png', losePng);
  const loseFit = assertRoastFit('live-lose', loseDraws, { expectText: expectedRoast.slice(0, 10) });
  const loseAudit = auditDraws('live-lose', loseDraws);
  check('Kartu kalah nyata: PNG 1200×630, teks roast muat, mode SAVAGE, 0 overflow', loseDims.width === 1200 && loseDims.height === 630 && loseFit.ok && loseAudit.outOfCard.length === 0 && loseDraws.some(d => d.text === 'MODE // SAVAGE'), `lines=${loseFit.lines.length}, px=${loseFit.lines[0]?.fontSize}`);
  await suite.shot(page, 'pass14-overlay-lose.png');

  await clickPlayAgain(page);
  await waitSettled(page);

  // --- Regression sanity: a11y, audio context, no errors ---
  const a11y = await page.evaluate(() => window.__roastArena.getA11yState());
  const audio = await page.evaluate(() => window.__roastArena.getAudioState());
  const unhandled = await pageErrors(page);
  const errors = [...session.errors, ...unhandled];
  check('Regresi a11y & AudioContext tetap sehat setelah siklus menang/kalah', a11y.activeId === 'roast-input' && a11y.overlayHidden === true && audio.contextState === 'running' && audio.unlocked === true, `focus=${a11y.activeId} ctx=${audio.contextState}`);
  check('0 console error / pageerror / unhandled rejection', errors.length === 0, errors.slice(0, 2).join(' | ') || 'bersih');
  check('0 request gagal / response >= 400 selama seluruh sesi', session.failed.length === 0 && session.badResponses.length === 0, `failed=${session.failed.length} bad=${session.badResponses.length}`);
  await session.context.close();

  // --- Mobile check: overlay & card still fit ---
  const mobile = await newPage(browser, { initScript: seededInit(1414), viewport: { width: 390, height: 844 } });
  const mPage = mobile.page;
  await mPage.click('#roast-input');
  await mPage.evaluate(() => window.__roastArena.forceGameOver(true, { bestCombo: 8, bestHit: 41, bestRoast: 'Roast panjang sekali '.repeat(8).slice(0, 180) }));
  await mPage.waitForTimeout(160);
  const mobileState = await mPage.evaluate(() => {
    const card = document.querySelector('.overlay-card').getBoundingClientRect();
    const overlay = document.getElementById('overlay');
    return {
      inViewport: card.left >= -1 && card.right <= innerWidth + 1,
      scrollable: overlay.scrollHeight >= card.height,
      title: document.getElementById('overlay-title').textContent
    };
  });
  check('Overlay mobile 390×844: kartu hasil tidak melebar keluar layar', mobileState.inViewport === true && mobileState.title === 'KAMU MENANG!', JSON.stringify(mobileState));
  const mErrors = [...mobile.errors, ...(await pageErrors(mPage))];
  check('Mobile: 0 console/runtime error', mErrors.length === 0, mErrors.slice(0, 2).join(' | ') || 'bersih');
  await mobile.context.close();
} finally {
  await browser.close();
}

const pass = await suite.finalize({
  features: ['share-card-mode-badge', 'best-combo-stat', 'best-roast-highlight-wrap', 'final-hp', 'meta-og-twitter', 'inline-favicon', 'og-cover-1200x630']
});
process.exit(pass ? 0 : 1);
