// Permanent Playwright QA harness for Roast Arena (v1.0.0).
// Every launch goes through launchBrowser() and always passes --mute-audio.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(HERE, '../..');
export const QA_DIR = path.join(PROJECT_ROOT, 'qa');
export const ARCHIVE_DIR = path.join(PROJECT_ROOT, 'docs', 'qa-archive');
export const BASE_URL = 'http://127.0.0.1:8765/index.html';
export const CHROME_PATH = process.env.CHROME_PATH || '/usr/bin/google-chrome';
export const LAUNCH_ARGS = [
  '--mute-audio',
  '--no-sandbox',
  '--disable-dev-shm-usage',
  '--autoplay-policy=no-user-gesture-required'
];

export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export async function launchBrowser(extraArgs = []) {
  return chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: [...LAUNCH_ARGS, ...extraArgs]
  });
}

export const AUDIT_INIT = `
(() => {
  window.__qaTimeScale = 1;
  window.__unhandled = [];
  window.addEventListener('unhandledrejection', event => {
    window.__unhandled.push('unhandledrejection: ' + String((event.reason && event.reason.stack) || event.reason));
  });
  window.addEventListener('error', event => {
    window.__unhandled.push('error: ' + String(event.message || event.error));
  });
  window.__timerAudit = {
    timeouts: new Set(), intervals: new Set(),
    createdTimeouts: 0, clearedTimeouts: 0, createdIntervals: 0, clearedIntervals: 0
  };
  const nativeSetTimeout = window.setTimeout.bind(window);
  const nativeClearTimeout = window.clearTimeout.bind(window);
  const nativeSetInterval = window.setInterval.bind(window);
  const nativeClearInterval = window.clearInterval.bind(window);
  window.setTimeout = function(fn, ms, ...args) {
    const scale = Number(window.__qaTimeScale) || 1;
    const delay = Math.max(0, (Number(ms) || 0) * scale);
    let id;
    const wrapped = typeof fn === 'function'
      ? function(...inner) {
          window.__timerAudit.timeouts.delete(id);
          return fn.apply(this, inner);
        }
      : fn;
    id = nativeSetTimeout(wrapped, delay, ...args);
    window.__timerAudit.createdTimeouts += 1;
    window.__timerAudit.timeouts.add(id);
    return id;
  };
  window.clearTimeout = function(id) {
    if (window.__timerAudit.timeouts.delete(id)) window.__timerAudit.clearedTimeouts += 1;
    return nativeClearTimeout(id);
  };
  window.setInterval = function(fn, ms, ...args) {
    const id = nativeSetInterval(fn, ms, ...args);
    window.__timerAudit.createdIntervals += 1;
    window.__timerAudit.intervals.add(id);
    return id;
  };
  window.clearInterval = function(id) {
    if (window.__timerAudit.intervals.delete(id)) window.__timerAudit.clearedIntervals += 1;
    return nativeClearInterval(id);
  };
})();
`;

export function seededInit(seed = 1337) {
  return `(() => {
    let s = ${Number(seed) >>> 0};
    Math.random = () => {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })();`;
}

export async function newPage(browser, {
  initScript = '',
  viewport = { width: 1366, height: 768 },
  url = BASE_URL,
  waitForArena = true,
  reducedMotion = false
} = {}) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    reducedMotion: reducedMotion ? 'reduce' : 'no-preference'
  });
  const init = [AUDIT_INIT, initScript].filter(Boolean).join('\n');
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  const errors = [];
  const warnings = [];
  const requests = [];
  const failed = [];
  const badResponses = [];
  page.on('console', message => {
    const text = message.text();
    if (message.type() === 'error') errors.push('console.error: ' + text);
    if (message.type() === 'warning') warnings.push('console.warn: ' + text);
  });
  page.on('pageerror', error => errors.push('pageerror: ' + (error.stack || error.message || String(error))));
  page.on('request', request => requests.push(request.url()));
  page.on('requestfailed', request => failed.push({ url: request.url(), error: request.failure()?.errorText || 'failed' }));
  page.on('response', response => {
    if (response.status() >= 400) badResponses.push({ url: response.url(), status: response.status() });
  });
  await page.goto(url, { waitUntil: 'load' });
  if (waitForArena) {
    await page.waitForFunction(() => Boolean(window.__roastArena), null, { timeout: 10000 });
  }
  return { context, page, errors, warnings, requests, failed, badResponses };
}

export async function waitSettled(page, { timeout = 18000, timers = true, extra = 40 } = {}) {
  await page.waitForFunction(() => {
    if (!window.__roastArena) return false;
    const st = window.__roastArena.getState();
    const fx = window.__roastArena.getFxState();
    const send = document.getElementById('btn-send');
    const overlay = document.getElementById('overlay');
    if (st.over) {
      return !overlay.classList.contains('hidden') && !fx.subtitleTyping && !fx.subtitleBusy;
    }
    return !send.disabled && !fx.subtitleTyping && !fx.subtitleBusy;
  }, null, { timeout });
  if (timers) {
    await page.waitForFunction(() => {
      if (!window.__roastArena) return false;
      const fx = window.__roastArena.getFxState();
      const audit = window.__timerAudit;
      return fx.pendingTimers === 0 && (!audit || audit.timeouts.size === 0);
    }, null, { timeout: 8000 }).catch(() => {});
  }
  if (extra) await page.waitForTimeout(extra);
}

export async function resetGame(page) {
  await page.evaluate(() => window.__roastArena.reset());
  await waitSettled(page);
}

export async function sendRoast(page, text) {
  await page.evaluate(value => {
    const input = document.getElementById('roast-input');
    input.focus();
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('btn-send').click();
  }, text);
  await waitSettled(page);
}

export async function clickQuick(page, id) {
  await page.click(`.quick-chip[data-quick="${id}"]`);
  await waitSettled(page);
}

export async function getTurnSnapshot(page) {
  return page.evaluate(() => {
    const state = window.__roastArena.getState();
    const last = window.__roastArena.getLastTurn();
    const fx = window.__roastArena.getFxState();
    const card = document.getElementById('overlay');
    return {
      state,
      last: last ? {
        dialog: last.dialog,
        dialog_deck: last.dialog_deck,
        crit: last.crit,
        combo: last.combo,
        lethal: last.lethal,
        power: last.power,
        theme: last.theme,
        mode: last.mode,
        quote: last.quote,
        title: last.title
      } : null,
      subtitle: document.getElementById('subtitle-text').textContent,
      live: document.getElementById('arena-live').textContent,
      overlayHidden: card.classList.contains('hidden'),
      overlayWin: card.classList.contains('overlay--win'),
      overlayLose: card.classList.contains('overlay--lose'),
      fx
    };
  });
}

export async function clickPlayAgain(page) {
  await page.click('#btn-play-again');
  await waitSettled(page);
}

export async function pageErrors(page) {
  const unhandled = await page.evaluate(() => window.__unhandled || []);
  return unhandled;
}

export async function fileExists(p) {
  try { await fs.promises.access(p); return true; } catch { return false; }
}

export function pngDimensions(fileOrBuffer) {
  const buf = Buffer.isBuffer(fileOrBuffer) ? fileOrBuffer : fs.readFileSync(fileOrBuffer);
  if (buf.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), bytes: buf.length };
}

export function createSuite(passId) {
  const report = {
    pass: false,
    passId,
    startedAt: new Date().toISOString(),
    launchArgs: LAUNCH_ARGS,
    muteAudio: LAUNCH_ARGS.includes('--mute-audio'),
    checks: 0,
    passed: 0,
    failures: [],
    log: []
  };
  const archivePassDir = path.join(ARCHIVE_DIR, 'qa', passId);
  fs.mkdirSync(archivePassDir, { recursive: true });
  fs.mkdirSync(path.join(ARCHIVE_DIR, 'reports'), { recursive: true });
  return {
    report,
    check(name, ok, detail = '') {
      report.checks += 1;
      const line = `${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`;
      report.log.push(line);
      if (ok) report.passed += 1;
      else report.failures.push(line);
      console.log(line);
      return ok;
    },
    note(message) { console.log(message); },
    async shot(page, name, options = {}) {
      const projectPath = path.join(QA_DIR, name);
      const archivePath = path.join(archivePassDir, name);
      await page.screenshot({ path: projectPath, fullPage: false, ...options });
      fs.copyFileSync(projectPath, archivePath);
      return projectPath;
    },
    saveBuffer(name, buffer) {
      const projectPath = path.join(QA_DIR, name);
      const archivePath = path.join(archivePassDir, name);
      fs.writeFileSync(projectPath, buffer);
      fs.writeFileSync(archivePath, buffer);
      return projectPath;
    },
    async finalize(extra = {}) {
      Object.assign(report, extra, {
        pass: report.failures.length === 0,
        finishedAt: new Date().toISOString()
      });
      const json = JSON.stringify(report, null, 2) + '\n';
      fs.writeFileSync(path.join(archivePassDir, 'report.json'), json);
      fs.writeFileSync(path.join(ARCHIVE_DIR, 'reports', `${passId}-report.json`), json, { flag: 'w' });
      console.log(`\n===== ${passId} SUMMARY: checks=${report.checks} passed=${report.passed} failed=${report.failures.length} pass=${report.pass} =====`);
      console.log(`report: docs/qa-archive/qa/${passId}/report.json`);
      return report.pass;
    }
  };
}
