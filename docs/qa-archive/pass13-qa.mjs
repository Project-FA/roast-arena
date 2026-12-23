// Pass 13 — Game Feel & Micro-Polish Audio/Visual QA (crit anticipation, combo tiers,
// near-death pulse, combo-scaled SFX, compositor-only + reduced-motion, DOM stability).
// Run: node docs/qa-archive/pass13-qa.mjs (requires server on 127.0.0.1:8765)
import fs from 'node:fs';
import path from 'node:path';
import {
  launchBrowser,
  newPage,
  seededInit,
  waitSettled,
  sendRoast,
  getTurnSnapshot,
  pageErrors,
  createSuite,
  PROJECT_ROOT
} from './lib.mjs';
import { comboAudioScale } from '../../src/audio/sfx.js';

const suite = createSuite('pass13');
const { check, note } = suite;

// ---------- 1. Static: combo audio scale + compositor-only keyframes ----------
note('\n--- 1. Static checks ---');
const scales = [1, 2, 3, 4, 5].map(c => comboAudioScale(c));
check('comboAudioScale: pitch & gain naik monoton mengikuti combo', scales.every((s, i) => i === 0 || (s.pitch > scales[i - 1].pitch && s.gain > scales[i - 1].gain)) && scales[0].pitch === 1 && scales[0].gain === 1 && scales[4].pitch > 1.2, JSON.stringify(scales));
check('comboAudioScale: clamp combo rendah/tinggi aman', comboAudioScale(0).combo === 1 && comboAudioScale(-5).combo === 1 && comboAudioScale(99).combo === 8, JSON.stringify([comboAudioScale(0), comboAudioScale(99)]));

const css = fs.readFileSync(path.join(PROJECT_ROOT, 'style.css'), 'utf8');
const keyframes = {};
for (const match of css.matchAll(/@keyframes\s+([\w-]+)\s*\{([\s\S]*?)\n\}/g)) {
  keyframes[match[1]] = match[2];
}
const newFxKeyframes = ['comboFlareBurst', 'critAnticipate', 'critChargeWindup', 'comboNumPop', 'comboGlowPulse', 'dangerPulse', 'dangerVignette', 'criticalShake', 'hpLow'];
const nonCompositor = [];
for (const name of newFxKeyframes) {
  const body = keyframes[name];
  if (!body) { nonCompositor.push(`${name}:missing`); continue; }
  const props = [...body.matchAll(/([a-z-]+)\s*:/g)].map(m => m[1]);
  const offender = props.find(p => !['transform', 'opacity'].includes(p));
  if (offender) nonCompositor.push(`${name}:${offender}`);
}
check('Keyframes game-feel hanya menganimasikan transform/opacity (compositor-only)', nonCompositor.length === 0, nonCompositor.join(', ') || `${newFxKeyframes.length} keyframes aman`);
check('CSS punya kelas baru crit charge/flare/tier + prioritas reduced-motion', css.includes('.crit-anticipate') && css.includes('.is-crit-charge') && css.includes('.combo-flare') && css.includes('.combo-tier-2') && css.includes('.combo-tier-3') && /prefers-reduced-motion:\s*reduce[\s\S]*\.crit-anticipate/.test(css));

// ---------- 2. Browser QA ----------
note('\n--- 2. Browser QA (Playwright, --mute-audio) ---');
const browser = await launchBrowser();
try {
  const init = `${seededInit(130013)}
    window.__qaTimeScale = 0.05;`;
  const session = await newPage(browser, { initScript: init });
  const { page } = session;
  await page.click('#roast-input');
  await page.waitForFunction(() => window.__roastArena.getAudioState().contextState === 'running', null, { timeout: 5000 });
  const audioBase = await page.evaluate(() => window.__roastArena.getAudioState());
  check('AudioContext aktif tanpa error setelah gesture pertama', audioBase.unlocked === true && audioBase.contextState === 'running' && audioBase.supported === true, JSON.stringify({ state: audioBase.contextState, sr: audioBase.sampleRate }));

  // --- Crit anticipation telegraph -> delayed burst (real timers, debug hit hook) ---
  await page.evaluate(() => { window.__qaTimeScale = 2.5; });
  const chargeState = await page.evaluate(() => {
    window.__roastArena.reset();
    window.__roastArena.unlockAudio();
    window.__roastArena.hitCharacter(30, { crit: true });
    return {
      fx: window.__roastArena.getFxState(),
      visual: window.__roastArena.getVisualState(),
      wrapCharge: document.getElementById('character-wrap').classList.contains('is-crit-charge'),
      arenaCharge: document.getElementById('arena').classList.contains('is-crit-charge'),
      tellCount: document.querySelectorAll('#impact-fx .crit-anticipate').length
    };
  });
  check('Antisipasi crit: telegraph aktif sebelum burst (class charge + node crit-anticipate)', chargeState.fx.critAnticipation === true && chargeState.fx.critChargeNodes === 1 && chargeState.wrapCharge && chargeState.arenaCharge && chargeState.tellCount === 1 && chargeState.visual.critRings === 0, JSON.stringify({ anticipation: chargeState.fx.critAnticipation, tell: chargeState.tellCount, rings: chargeState.visual.critRings }));
  await suite.shot(page, 'pass13-crit-anticipation.png');
  await page.waitForTimeout(430);
  const burstState = await page.evaluate(() => ({
    fx: window.__roastArena.getFxState(),
    visual: window.__roastArena.getVisualState(),
    wrapCharge: document.getElementById('character-wrap').classList.contains('is-crit-charge'),
    tellCount: document.querySelectorAll('#impact-fx .crit-anticipate').length
  }));
  check('Antisipasi crit: burst crit (2 ring + 16 spark + impactCrit) muncul setelah telegraph & class charge dibersihkan', burstState.fx.critAnticipation === false && burstState.fx.critChargeNodes === 0 && burstState.wrapCharge === false && burstState.tellCount === 0 && burstState.visual.critRings === 2 && burstState.visual.critSparks === 16 && burstState.visual.impactCrit === true, JSON.stringify({ rings: burstState.visual.critRings, sparks: burstState.visual.critSparks, chargeNodes: burstState.fx.critChargeNodes }));
  // Reset mid-effect clears timers/nodes cleanly.
  await page.evaluate(() => { window.__qaTimeScale = 0.05; });
  await page.evaluate(() => window.__roastArena.reset());
  await waitSettled(page);
  const afterCritReset = await page.evaluate(() => ({
    fx: window.__roastArena.getFxState(),
    critRings: window.__roastArena.getVisualState().critRings,
    tell: document.querySelectorAll('#impact-fx .crit-anticipate').length
  }));
  check('Reset di tengah efek crit membersihkan timer, ring, dan telegraph', afterCritReset.fx.pendingTimers === 0 && afterCritReset.fx.critNodes === 0 && afterCritReset.critRings === 0 && afterCritReset.tell === 0 && afterCritReset.fx.critAnticipation === false, JSON.stringify({ timers: afterCritReset.fx.pendingTimers, nodes: afterCritReset.fx.critNodes }));

  // --- Real critical turn: audio delay + combo scaling metadata ---
  await sendRoast(page, 'Kode kamu penuh bug, tiap deploy langsung error, skill codingmu payah dan logikanya kalah sama kalkulator, robot kaleng!');
  const critTurn = await getTurnSnapshot(page);
  const critAudio = await page.evaluate(() => window.__roastArena.getAudioState());
  const critEntry = [...critAudio.sfx.history].reverse().find(entry => entry.name === 'critical');
  check('Turn crit nyata: hasil crit true & SFX critical dijadwalkan dengan delay antisipasi', critTurn.last?.crit === true && Boolean(critEntry) && critEntry.delay >= 0.1 && critEntry.pitch >= 1 && critEntry.combo >= 1, JSON.stringify(critEntry || null));
  await page.evaluate(() => window.__roastArena.reset());
  await waitSettled(page);

  // --- Combo tier transitions x2/x3/x4 captured with MutationObserver + audio scale ---
  await page.evaluate(() => {
    const badge = document.getElementById('combo-badge');
    const flare = document.getElementById('combo-flare');
    const value = document.getElementById('combo-badge-value');
    window.__qaComboLog = [];
    const record = () => {
      window.__qaComboLog.push({
        t: Math.round(performance.now()),
        badge: badge.className,
        tier: badge.dataset.tier || '0',
        text: value.textContent || '',
        flare: flare.className
      });
    };
    const observer = new MutationObserver(record);
    observer.observe(badge, { attributes: true, attributeFilter: ['class', 'data-tier'], childList: true, subtree: true, characterData: true });
    observer.observe(flare, { attributes: true, attributeFilter: ['class'] });
    window.__qaComboObserver = observer;
  });
  const comboBaseNodes = await page.evaluate(() => document.querySelectorAll('*').length);
  const comboStates = [];
  for (let i = 0; i < 4; i += 1) {
    await page.evaluate(() => window.__roastArena.setHP(100, 100, true, 1));
    await sendRoast(page, `Kamu pemalas rebahan terus, kasur jadi sahabat, variasi unik ${i}`);
    const snap = await getTurnSnapshot(page);
    const visual = await page.evaluate(() => window.__roastArena.getVisualState());
    comboStates.push({ combo: snap.last?.combo, crit: snap.last?.crit, visual });
  }
  const comboLog = await page.evaluate(() => window.__qaComboLog.slice());
  const comboAudio = await page.evaluate(() => window.__roastArena.getAudioState().sfx.history.filter(e => typeof e.pitch === 'number'));
  note(`combo states: ${comboStates.map(s => `x${s.combo}${s.crit ? '(crit)' : ''}:${s.visual.comboTierClass.join('+')}`).join(' | ')}`);
  check('Combo x2: badge tampil dengan tier cyan combo-tier-2 + teks x2', comboStates[1].combo === 2 && comboStates[1].visual.combo === 2 && comboStates[1].visual.comboText === 'x2' && comboStates[1].visual.comboBadgeTier === 2 && comboStates[1].visual.comboTierClass.includes('combo-tier-2'), JSON.stringify({ combo: comboStates[1].combo, classes: comboStates[1].visual.comboTierClass }));
  check('Combo x3: badge naik ke tier is-hot/combo-tier-3 + teks x3', comboStates[2].combo === 3 && comboStates[2].visual.combo === 3 && comboStates[2].visual.comboText === 'x3' && comboStates[2].visual.comboBadgeTier === 3 && comboStates[2].visual.comboTierClass.includes('combo-tier-3') && comboStates[2].visual.comboClasses.includes('is-hot'), JSON.stringify({ combo: comboStates[2].combo, classes: comboStates[2].visual.comboClasses }));
  check('Combo x4: badge tier ultra + combo-tier-4 + teks x4', comboStates[3].combo === 4 && comboStates[3].visual.combo === 4 && comboStates[3].visual.comboText === 'x4' && comboStates[3].visual.comboBadgeTier === 4 && comboStates[3].visual.comboTierClass.includes('combo-tier-4') && comboStates[3].visual.comboClasses.includes('is-ultra'), JSON.stringify({ combo: comboStates[3].combo, classes: comboStates[3].visual.comboClasses }));
  const flareTiers = new Set(comboLog.flatMap(entry => (entry.flare.match(/combo-tier-(\d)/) || []).slice(1)));
  const flareActive = comboLog.some(entry => /(^|\s)is-active(\s|$)/.test(entry.flare));
  const badgeBump = comboLog.some(entry => /(^|\s)bump(\s|$)/.test(entry.badge));
  check('Transisi combo memicu flare ring (x2/x3/x4) & bump pada badge', flareActive && flareTiers.has('2') && flareTiers.has('3') && flareTiers.has('4') && badgeBump, JSON.stringify({ flareActive, tiers: [...flareTiers], bump: badgeBump, log: comboLog.length }));
  // Audio scaling across combo chain.
  const byCombo = new Map();
  for (const entry of comboAudio) {
    if (!byCombo.has(entry.combo)) byCombo.set(entry.combo, entry);
  }
  const chain = [1, 2, 3, 4].map(c => byCombo.get(c)).filter(Boolean);
  const audioMonotonic = chain.length === 4 && chain.every((e, i) => i === 0 || (e.pitch > chain[i - 1].pitch && e.gain > chain[i - 1].gain));
  check('SFX impact pitch & intensitas naik mengikuti combo x1 -> x4 (Web Audio)', audioMonotonic, chain.map(e => `x${e.combo}:p${e.pitch}/g${e.gain}@${e.name}`).join(' '));
  check('SFX history mencatat combo, pitch, gain untuk setiap impact', comboAudio.length >= 4 && comboAudio.every(e => Number.isFinite(e.pitch) && Number.isFinite(e.gain) && e.combo >= 1), `${comboAudio.length} entri impact`);
  await suite.shot(page, 'pass13-combo-x4.png');

  // Reset clears combo visuals + flare and keeps DOM stable.
  await page.evaluate(() => window.__roastArena.reset());
  await waitSettled(page);
  const afterComboReset = await page.evaluate(() => ({
    visual: window.__roastArena.getVisualState(),
    fx: window.__roastArena.getFxState(),
    nodes: document.querySelectorAll('*').length,
    badgeText: document.getElementById('combo-badge-value').textContent,
    tier: document.getElementById('combo-badge').dataset.tier
  }));
  check('Reset membersihkan combo tier/flare/bump tanpa sisa node', afterComboReset.visual.combo === 0 && afterComboReset.badgeText === '' && afterComboReset.tier === '0' && !afterComboReset.visual.comboClasses.includes('show') && !afterComboReset.visual.comboClasses.includes('bump') && !afterComboReset.visual.comboClasses.some(c => c.startsWith('combo-tier-')) && afterComboReset.visual.comboFlare === false && afterComboReset.fx.pendingTimers === 0, JSON.stringify({ combo: afterComboReset.visual.combo, classes: afterComboReset.visual.comboClasses, flare: afterComboReset.visual.comboFlare }));
  check('DOM stabil setelah 4 turn combo + crit + reset (jumlah node sama)', afterComboReset.nodes === comboBaseNodes, `base=${comboBaseNodes} now=${afterComboReset.nodes}`);
  check('Tidak ada node efek tersisa setelah reset (floater/impact/crit = 0)', afterComboReset.fx.floaters === 0 && afterComboReset.fx.critNodes === 0 && afterComboReset.fx.critChargeNodes === 0 && afterComboReset.fx.impact === false, JSON.stringify({ floaters: afterComboReset.fx.floaters, crit: afterComboReset.fx.critNodes, impact: afterComboReset.fx.impact }));

  // --- Near-death feedback states ---
  await page.evaluate(() => window.__roastArena.setHP(20, 80, true, 3));
  const nearPlayer = await page.evaluate(() => {
    const arena = document.getElementById('arena');
    return {
      visual: window.__roastArena.getVisualState(),
      playerLow: document.getElementById('player-hp-block').classList.contains('is-low'),
      aiLow: document.getElementById('ai-hp-block').classList.contains('is-low'),
      vignetteAnimation: getComputedStyle(arena, '::after').animationName,
      vignetteDuration: getComputedStyle(arena, '::after').animationDuration,
      backdropAnimation: getComputedStyle(document.querySelector('.arena-backdrop')).animationName,
      hpAnimation: getComputedStyle(document.querySelector('#player-hp-block .hp-fill')).animationName
    };
  });
  check('Near-death pemain (HP 20): arena critical-player, HP bar low, vignette + pulse aktif', nearPlayer.visual.critical === true && nearPlayer.visual.criticalPlayer === true && nearPlayer.visual.criticalAi === false && nearPlayer.playerLow === true && nearPlayer.aiLow === false && /dangerVignette/.test(nearPlayer.vignetteAnimation) && /dangerPulse/.test(nearPlayer.backdropAnimation) && /hpLow/.test(nearPlayer.hpAnimation), JSON.stringify({ vignette: nearPlayer.vignetteAnimation, duration: nearPlayer.vignetteDuration, hp: nearPlayer.hpAnimation }));
  await suite.shot(page, 'pass13-near-death-player.png');
  await page.evaluate(() => window.__roastArena.setHP(80, 20, true, 3));
  const nearAi = await page.evaluate(() => window.__roastArena.getVisualState());
  check('Near-death RoastBot (AI HP 20): critical-ai aktif tanpa menandai pemain', nearAi.critical === true && nearAi.criticalPlayer === false && nearAi.criticalAi === true, JSON.stringify({ c: nearAi.critical, p: nearAi.criticalPlayer, a: nearAi.criticalAi }));
  await page.evaluate(() => window.__roastArena.setHP(80, 0, true, 3));
  const noCrit = await page.evaluate(() => window.__roastArena.getVisualState());
  check('Critical state mati bersih saat HP 0 / game over', noCrit.critical === false && noCrit.criticalPlayer === false && noCrit.criticalAi === false, JSON.stringify({ c: noCrit.critical }));
  await page.evaluate(() => window.__roastArena.reset());
  await waitSettled(page);

  // --- Regression: aria-live & focus + audio context remains healthy ---
  const a11y = await page.evaluate(() => window.__roastArena.getA11yState());
  check('Regresi a11y: aria-live subtitle/combo/arena + fokus input setelah reset', a11y.subtitleLive === 'polite' && a11y.comboLive === 'polite' && a11y.liveRegion === 'polite' && a11y.activeId === 'roast-input', JSON.stringify({ active: a11y.activeId }));
  const audioEnd = await page.evaluate(() => window.__roastArena.getAudioState());
  const unhandled = await pageErrors(page);
  const errors = [...session.errors, ...unhandled];
  check('0 console error / pageerror / unhandled rejection & AudioContext tidak closed', errors.length === 0 && audioEnd.contextState === 'running', errors.slice(0, 2).join(' | ') || `ctx=${audioEnd.contextState}`);
  check('0 request gagal / response >= 400', session.failed.length === 0 && session.badResponses.length === 0, `failed=${session.failed.length} bad=${session.badResponses.length}`);
  await session.context.close();

  // --- Reduced motion: all new animations off, states still readable ---
  const rmSession = await newPage(browser, { initScript: `${seededInit(77)} window.__qaTimeScale = 0.05;`, reducedMotion: true });
  const rmPage = rmSession.page;
  await rmPage.click('#roast-input');
  await rmPage.evaluate(() => {
    window.__roastArena.setHP(20, 10, true, 4);
    window.__roastArena.hitCharacter(30, { crit: true });
    window.__roastArena.setHP(20, 10, true, 4);
  });
  await rmPage.waitForTimeout(260);
  const rmState = await rmPage.evaluate(() => {
    const running = document.getAnimations().filter(a => a.playState === 'running');
    const arena = document.getElementById('arena');
    const after = getComputedStyle(arena, '::after');
    const tell = document.querySelector('.crit-anticipate');
    const flare = document.getElementById('combo-flare');
    return {
      media: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      running: running.length,
      runningNames: running.slice(0, 5).map(a => a.animationName || a.transitionProperty || 'unknown'),
      critical: arena.classList.contains('is-critical'),
      criticalPlayer: arena.classList.contains('is-critical-player'),
      afterOpacity: Number(after.opacity),
      afterAnimation: after.animationName,
      tellDisplay: tell ? getComputedStyle(tell).display : 'none',
      flareDisplay: flare ? getComputedStyle(flare).display : 'none',
      hpFillAnimation: getComputedStyle(document.querySelector('#player-hp-block .hp-fill')).animationName
    };
  });
  check('Reduced-motion: 0 animasi berjalan meski crit + combo + near-death aktif', rmState.media === true && rmState.running === 0 && rmState.afterAnimation === 'none' && rmState.hpFillAnimation === 'none', JSON.stringify({ running: rmState.running, names: rmState.runningNames, after: rmState.afterAnimation }));
  check('Reduced-motion: state tetap terbaca (vignette statis, telegraph/flare disembunyikan)', rmState.critical === true && rmState.criticalPlayer === true && rmState.afterOpacity > 0.4 && rmState.tellDisplay === 'none' && rmState.flareDisplay === 'none', JSON.stringify({ opacity: rmState.afterOpacity, tell: rmState.tellDisplay, flare: rmState.flareDisplay }));
  await suite.shot(rmPage, 'pass13-reduced-motion.png');
  const rmErrors = [...rmSession.errors, ...(await pageErrors(rmPage))];
  check('Reduced-motion: 0 console/runtime error & AudioContext sehat', rmErrors.length === 0 && (await rmPage.evaluate(() => window.__roastArena.getAudioState().contextState)) === 'running', rmErrors.slice(0, 2).join(' | ') || 'bersih');
  await rmSession.context.close();
} finally {
  await browser.close();
}

const pass = await suite.finalize({
  features: ['crit-anticipation', 'combo-tier-x2-x3-x4', 'combo-flare', 'near-death-player-vignette', 'combo-scaled-sfx', 'reduced-motion-static-fallback']
});
process.exit(pass ? 0 : 1);
