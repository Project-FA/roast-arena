// Shareable result card drawn 100% locally onto a 1200x630 canvas.
// No external fonts or images: arcade colors, stats and a hand-drawn RoastBot.
import { ARENA_MODES, normalizeArenaMode } from '../ai/client.js';

const WIDTH = 1200;
const HEIGHT = 630;
const MODE_STYLES = {
  rookie: { hex: '#00f5d4', rgb: '0, 245, 212' },
  normal: { hex: '#a394ff', rgb: '143, 123, 255' },
  savage: { hex: '#ff5a3c', rgb: '255, 77, 46' }
};
const DISPLAY_FONT = '"DejaVu Sans Condensed", "Liberation Sans Narrow", Impact, "Arial Narrow", sans-serif';
const MONO_FONT = '"DejaVu Sans Mono", "Liberation Mono", ui-monospace, monospace';
const SANS_FONT = '"DejaVu Sans", "Liberation Sans", system-ui, sans-serif';

const THEMES = {
  win: {
    mood: '#ffd60a',
    moodHi: '#fff5a8',
    accent: '#00f5d4',
    accent2: '#ff8a3d',
    glow: 'rgba(255, 214, 10, 0.24)',
    glow2: 'rgba(0, 245, 212, 0.13)'
  },
  lose: {
    mood: '#ff5a3c',
    moodHi: '#ffd1c3',
    accent: '#ff8a3d',
    accent2: '#8f7bff',
    glow: 'rgba(255, 77, 46, 0.25)',
    glow2: 'rgba(143, 123, 255, 0.12)'
  }
};

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function fitText(ctx, text, x, y, { size = 64, weight = 900, family = DISPLAY_FONT, maxWidth = 640, minSize = 20, fill = '#fff', align = 'left', shadow = null } = {}) {
  let px = Math.max(minSize, Number(size) || 64);
  const setFont = value => {
    ctx.font = `${weight} ${value}px ${family}`;
  };
  setFont(px);
  while (px > minSize && ctx.measureText(text).width > maxWidth) {
    px -= 2;
    setFont(px);
  }
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  if (shadow) {
    ctx.save();
    ctx.shadowColor = shadow;
    ctx.shadowBlur = 26;
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
    ctx.restore();
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function drawGrid(ctx) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= WIDTH; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y <= HEIGHT; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(WIDTH, y + 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFrame(ctx, theme) {
  ctx.save();
  roundRect(ctx, 22, 22, WIDTH - 44, HEIGHT - 44, 26);
  ctx.fillStyle = 'rgba(6, 8, 14, 0.42)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.stroke();

  ctx.strokeStyle = theme.mood;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const c = 34;
  const len = 38;
  const corners = [
    [44, 44, 1, 1],
    [WIDTH - 44, 44, -1, 1],
    [44, HEIGHT - 44, 1, -1],
    [WIDTH - 44, HEIGHT - 44, -1, -1]
  ];
  for (const [x, y, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(x + dx * len, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + dy * len);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRobot(ctx, theme, win) {
  const cx = 972;
  const cy = 318;
  ctx.save();

  // Stage halo.
  const halo = ctx.createRadialGradient(cx, cy, 20, cx, cy, 260);
  halo.addColorStop(0, win ? 'rgba(255, 214, 10, 0.20)' : 'rgba(255, 77, 46, 0.22)');
  halo.addColorStop(0.55, win ? 'rgba(0, 245, 212, 0.08)' : 'rgba(143, 123, 255, 0.08)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 260, 0, Math.PI * 2);
  ctx.fill();

  // Hover ring + shadow.
  ctx.strokeStyle = theme.mood;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(cx, 528, 150, 24, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.beginPath();
  ctx.ellipse(cx, 526, 96, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Torso.
  const torso = ctx.createLinearGradient(cx - 80, 350, cx + 80, 500);
  torso.addColorStop(0, '#3b456b');
  torso.addColorStop(0.45, '#1b2239');
  torso.addColorStop(1, '#0d1120');
  roundRect(ctx, cx - 78, 352, 156, 142, 34);
  ctx.fillStyle = torso;
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#04060b';
  ctx.stroke();

  // Shoulder pauldrons.
  ctx.fillStyle = '#2b3455';
  ctx.strokeStyle = '#04060b';
  ctx.lineWidth = 6;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + side * 88, 382, 30, 24, side * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Chest emblem.
  ctx.beginPath();
  ctx.arc(cx, 420, 38, 0, Math.PI * 2);
  ctx.fillStyle = '#070b15';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#04060b';
  ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = theme.mood;
  ctx.beginPath();
  ctx.arc(cx, 420, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = theme.mood;
  ctx.beginPath();
  ctx.moveTo(cx, 400);
  ctx.quadraticCurveTo(cx + 12, 413, cx + 6, 425);
  ctx.quadraticCurveTo(cx, 433, cx - 8, 425);
  ctx.quadraticCurveTo(cx - 13, 415, cx, 400);
  ctx.fill();
  ctx.font = `900 16px ${SANS_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8f5ff';
  ctx.fillText('9000', cx, 452);

  // Neck.
  ctx.fillStyle = '#0b0f1c';
  ctx.strokeStyle = '#04060b';
  ctx.lineWidth = 6;
  roundRect(ctx, cx - 32, 318, 64, 44, 14);
  ctx.fill();
  ctx.stroke();

  // Arms: left rests on hip, right lifts the mic to the mouth.
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#04060b';
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.moveTo(cx - 98, 386);
  ctx.quadraticCurveTo(cx - 138, 420, cx - 108, 456);
  ctx.stroke();
  ctx.strokeStyle = '#3d476c';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(cx - 98, 386);
  ctx.quadraticCurveTo(cx - 138, 420, cx - 108, 456);
  ctx.stroke();
  ctx.fillStyle = '#4a557d';
  ctx.strokeStyle = '#04060b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx - 104, 462, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#04060b';
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.moveTo(cx + 98, 386);
  ctx.quadraticCurveTo(cx + 140, 412, cx + 118, 348);
  ctx.stroke();
  ctx.strokeStyle = '#3d476c';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(cx + 98, 386);
  ctx.quadraticCurveTo(cx + 140, 412, cx + 118, 348);
  ctx.stroke();

  // Microphone.
  ctx.save();
  ctx.translate(cx + 112, 318);
  ctx.rotate(0.28);
  ctx.fillStyle = '#05080f';
  ctx.strokeStyle = '#04060b';
  ctx.lineWidth = 5;
  roundRect(ctx, -15, -8, 30, 76, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#4a557d';
  roundRect(ctx, -10, 2, 20, 26, 8);
  ctx.fill();
  ctx.fillStyle = theme.mood;
  ctx.beginPath();
  ctx.arc(0, -26, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#04060b';
  ctx.stroke();
  ctx.strokeStyle = 'rgba(4, 6, 11, 0.5)';
  ctx.lineWidth = 2;
  for (let y = -42; y <= -10; y += 8) {
    ctx.beginPath();
    ctx.moveTo(-17, y);
    ctx.lineTo(17, y);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#4a557d';
  ctx.strokeStyle = '#04060b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx + 116, 346, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Headset band.
  ctx.strokeStyle = '#04060b';
  ctx.lineWidth = 20;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, 238, 112, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  ctx.strokeStyle = '#3d4769';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.arc(cx, 238, 112, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();

  // Ear cups.
  for (const side of [-1, 1]) {
    const ex = cx + side * 114;
    roundRect(ctx, ex - 19, 200, 38, 76, 17);
    ctx.fillStyle = '#2b3455';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#04060b';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ex, 238, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#0b101c';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = theme.mood;
    ctx.stroke();
  }

  // Antenna.
  ctx.strokeStyle = '#04060b';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + 92, 182);
  ctx.lineTo(cx + 128, 118);
  ctx.lineTo(cx + 138, 88);
  ctx.stroke();
  ctx.strokeStyle = '#7f8cb8';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(cx + 92, 182);
  ctx.lineTo(cx + 128, 118);
  ctx.lineTo(cx + 138, 88);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + 140, 84, 11, 0, Math.PI * 2);
  ctx.fillStyle = theme.mood;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#04060b';
  ctx.stroke();

  // Crest fin on helmet.
  ctx.beginPath();
  ctx.moveTo(cx - 16, 148);
  ctx.lineTo(cx + 28, 116);
  ctx.lineTo(cx + 70, 146);
  ctx.lineTo(cx + 42, 168);
  ctx.closePath();
  ctx.fillStyle = '#aab5dd';
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#04060b';
  ctx.stroke();

  // Helmet shell.
  const shell = ctx.createLinearGradient(cx - 95, 150, cx + 95, 320);
  shell.addColorStop(0, '#e3e8ff');
  shell.addColorStop(0.18, '#8a96c2');
  shell.addColorStop(0.55, '#2c3454');
  shell.addColorStop(1, '#121627');
  roundRect(ctx, cx - 104, 154, 208, 172, 56);
  ctx.fillStyle = shell;
  ctx.fill();
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#04060b';
  ctx.stroke();
  // Helmet highlight.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 82, 192);
  ctx.quadraticCurveTo(cx - 50, 166, cx - 4, 166);
  ctx.stroke();

  // Visor.
  roundRect(ctx, cx - 82, 200, 164, 78, 34);
  const visor = ctx.createLinearGradient(cx, 200, cx, 278);
  visor.addColorStop(0, '#122c46');
  visor.addColorStop(0.5, '#081524');
  visor.addColorStop(1, '#02060c');
  ctx.fillStyle = visor;
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#04060b';
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = theme.mood;
  ctx.globalAlpha = 0.4;
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Mouth housing under visor.
  roundRect(ctx, cx - 30, 282, 60, 30, 13);
  ctx.fillStyle = '#050912';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#04060b';
  ctx.stroke();

  // Eyes + mouth change with the result: shocked on win, cackling on lose.
  ctx.save();
  ctx.shadowColor = theme.mood;
  ctx.shadowBlur = 18;
  ctx.strokeStyle = theme.moodHi;
  ctx.fillStyle = theme.moodHi;
  if (win) {
    // Wide shocked eyes + small open mouth.
    for (const side of [-1, 1]) {
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx + side * 36, 238, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + side * 36, 238, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(cx, 298, 13, 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#050912';
    ctx.fill();
    ctx.strokeStyle = theme.mood;
    ctx.stroke();
  } else {
    // Laughing chevron eyes + open laugh.
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + side * 36, 245, 16, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, 294, 19, 0, Math.PI);
    ctx.fillStyle = theme.moodHi;
    ctx.globalAlpha = 0.95;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Small chest lights / feet glow.
  ctx.fillStyle = theme.accent;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(cx - 48, 478, 5, 0, Math.PI * 2);
  ctx.arc(cx + 48, 478, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Win sparks around robot.
  if (win) {
    ctx.strokeStyle = theme.mood;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const sparks = [
      [cx + 190, 170, cx + 225, 132],
      [cx - 180, 190, cx - 222, 152],
      [cx + 205, 360, cx + 242, 344],
      [cx - 195, 330, cx - 238, 318]
    ];
    for (const [x1, y1, x2, y2] of sparks) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  }

  // Ghost "9000" label behind robot.
  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.font = `900 156px ${DISPLAY_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.fillText('9000', cx, 566);
  ctx.restore();

  ctx.restore();
}

function drawStat(ctx, x, y, w, h, label, value, theme) {
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `700 12px ${MONO_FONT}`;
  ctx.fillStyle = '#9299b8';
  ctx.fillText(label, x + 18, y + 24);
  fitText(ctx, value, x + 18, y + 67, {
    size: 34,
    family: DISPLAY_FONT,
    weight: 900,
    maxWidth: w - 36,
    minSize: 20,
    fill: '#f8f5ff'
  });
}

// Draw the "best roast" highlight inside its own panel. Text is wrapped by
// measuring words at descending sizes so it never overflows or gets clipped.
function drawBestRoast(ctx, summary, theme, box) {
  const { x, y, w, h } = box;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.stroke();
  roundRect(ctx, x, y, 5, h, 2.5);
  ctx.fillStyle = theme.mood;
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `800 12px ${MONO_FONT}`;
  ctx.fillStyle = theme.mood;
  ctx.fillText('BEST ROAST', x + 20, y + 25);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9299b8';
  ctx.fillText(`BEST HIT ${summary.bestHit} DMG`, x + w - 18, y + 25);

  // Break a single overlong token (e.g. a 240-char spam roast) into chunks that
  // fit the panel so word wrapping can never push a line past maxWidth.
  const chunkWord = (word, maxW) => {
    const chunks = [];
    let rest = word;
    while (rest) {
      let lo = 1;
      let hi = rest.length;
      let fit = 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (ctx.measureText(rest.slice(0, mid)).width <= maxW) {
          fit = mid;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }
      chunks.push(rest.slice(0, fit));
      rest = rest.slice(fit);
    }
    return chunks;
  };
  const maxWidth = w - 40;
  const maxLines = 3;
  const minSize = 13;
  const rawWords = String(summary.bestRoast || '').split(/\s+/).filter(Boolean);
  const words = rawWords.length ? rawWords : ['-'];
  let px = 20;
  let lines = [];
  for (; px >= minSize; px -= 1) {
    ctx.font = `600 ${px}px ${SANS_FONT}`;
    const tokens = words.flatMap(word => (ctx.measureText(word).width <= maxWidth ? [word] : chunkWord(word, maxWidth)));
    const built = [];
    let current = '';
    for (const word of tokens) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) built.push(current);
        current = word;
      }
    }
    if (current) built.push(current);
    const allFit = built.every(line => ctx.measureText(line).width <= maxWidth);
    lines = built;
    if (allFit && built.length <= maxLines) break;
  }
  // Keep the floor size even when even the floor size needs >3 lines (the
  // ellipsis trim below handles the overflow instead of shrinking below 13px).
  px = Math.max(minSize, px);
  ctx.font = `600 ${px}px ${SANS_FONT}`;
  if (!lines.length) lines = ['-'];
  if (lines.length > maxLines) {
    const trimmed = lines.slice(0, maxLines);
    let last = trimmed[maxLines - 1];
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1).trimEnd();
    }
    trimmed[maxLines - 1] = `${last}…`;
    lines = trimmed;
  }
  lines = lines.map(line => {
    if (ctx.measureText(line).width <= maxWidth) return line;
    let cut = line;
    while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) {
      cut = cut.slice(0, -1).trimEnd();
    }
    return `${cut}…`;
  });
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f1eeff';
  const lineHeight = px + 5;
  const lineStart = y + 55;
  lines.forEach((line, index) => {
    ctx.fillText(line, x + 20, lineStart + index * lineHeight);
  });
  return { fontSize: px, lines, maxWidth, box }; 
}

export function normalizeCardSummary(input = {}) {
  const win = Boolean(input.win);
  const mode = normalizeArenaMode(input.mode);
  const rawRoast = typeof input.bestRoast === 'string'
    ? input.bestRoast.replace(/\s+/g, ' ').trim()
    : '';
  return {
    win,
    mode,
    modeLabel: ARENA_MODES[mode].label,
    badge: input.badge || (win ? 'VICTORY // ARENA CLEARED' : 'GAME OVER // ROASTED'),
    title: input.title || (win ? 'KAMU MENANG!' : 'KAMU KALAH!'),
    gamertag: input.gamertag || (win ? 'Sultan Roast Sejati' : 'Magang Roast'),
    rounds: Math.max(1, Math.round(Number(input.rounds) || 1)),
    bestCombo: Math.max(0, Math.round(Number(input.bestCombo) || 0)),
    bestHit: Math.max(0, Math.round(Number(input.bestHit) || 0)),
    bestRoast: (rawRoast || (win
      ? 'Roast terbaikmu berhasil membakar sirkuit RoastBot 9000.'
      : 'Roast terbaikmu belum cukup meredam tawa RoastBot 9000.')).slice(0, 240),
    playerHP: Math.max(0, Math.min(100, Math.round(Number(input.playerHP) || 0))),
    aiHP: Math.max(0, Math.min(100, Math.round(Number(input.aiHP) || 0))),
    desc: input.desc || (win
      ? 'Sirkuit RoastBot 9000 berhasil dibakar. Gelar baru sudah terkunci.'
      : 'RoastBot 9000 menang telak. Susun strategi, lalu balas dendam.'),
    date: input.date || new Date().toISOString()
  };
}

export function renderRoastCard(input = {}, canvas = null) {
  const summary = normalizeCardSummary(input);
  const theme = THEMES[summary.win ? 'win' : 'lose'];
  const target = canvas || document.createElement('canvas');
  target.width = WIDTH;
  target.height = HEIGHT;
  const ctx = target.getContext('2d');
  if (!ctx) return target;

  // Deep cyber-underground base + colored radial glows.
  const bg = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  bg.addColorStop(0, '#0b0e18');
  bg.addColorStop(0.48, '#101426');
  bg.addColorStop(1, '#07090f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const glow1 = ctx.createRadialGradient(900, 180, 20, 900, 180, 520);
  glow1.addColorStop(0, theme.glow);
  glow1.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const glow2 = ctx.createRadialGradient(120, 580, 20, 120, 580, 480);
  glow2.addColorStop(0, theme.glow2);
  glow2.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  drawGrid(ctx);
  drawFrame(ctx, theme);
  drawRobot(ctx, theme, summary.win);

  // Header badge pill.
  const badgeY = 58;
  ctx.font = `800 15px ${MONO_FONT}`;
  const badgeText = summary.badge.toUpperCase();
  const badgeWidth = Math.min(520, ctx.measureText(badgeText).width + 46);
  roundRect(ctx, 76, badgeY, badgeWidth, 40, 20);
  ctx.fillStyle = summary.win ? 'rgba(255, 214, 10, 0.11)' : 'rgba(255, 77, 46, 0.12)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = theme.mood;
  ctx.globalAlpha = 0.65;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = theme.mood;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, 98, badgeY + 21);

  // Arena mode pill next to the result badge (ROOKIE / NORMAL / SAVAGE).
  const modeStyle = MODE_STYLES[summary.mode] || MODE_STYLES.normal;
  const modeText = `MODE // ${summary.modeLabel}`;
  ctx.font = `800 15px ${MONO_FONT}`;
  const modeWidth = Math.min(220, ctx.measureText(modeText).width + 36);
  const modeX = Math.min(1124 - modeWidth, 76 + badgeWidth + 10);
  roundRect(ctx, modeX, badgeY, modeWidth, 40, 20);
  ctx.fillStyle = `rgba(${modeStyle.rgb}, 0.10)`;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = modeStyle.hex;
  ctx.globalAlpha = 0.78;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = modeStyle.hex;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(modeText, modeX + 18, badgeY + 21);

  // Title.
  fitText(ctx, summary.title, 76, 186, {
    size: 78,
    weight: 900,
    family: DISPLAY_FONT,
    maxWidth: 650,
    minSize: 42,
    fill: '#ffffff',
    shadow: theme.mood
  });

  // Gamertag.
  ctx.font = `700 14px ${MONO_FONT}`;
  ctx.fillStyle = '#8f97b7';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('TITLE', 78, 224);
  fitText(ctx, summary.gamertag.toUpperCase(), 76, 270, {
    size: 40,
    weight: 900,
    family: DISPLAY_FONT,
    maxWidth: 650,
    minSize: 22,
    fill: theme.mood,
    shadow: theme.glow
  });

  // Stats strip.
  const statY = 294;
  const statW = 152;
  const statH = 90;
  const gap = 14;
  const stats = [
    ['RONDE', String(summary.rounds)],
    ['BEST COMBO', summary.bestCombo > 0 ? `x${summary.bestCombo}` : '-'],
    ['HP KAMU', `${summary.playerHP}`],
    ['HP BOT', `${summary.aiHP}`]
  ];
  stats.forEach(([label, value], index) => {
    drawStat(ctx, 76 + index * (statW + gap), statY, statW, statH, label, value, theme);
  });

  // Best roast highlight panel (wraps + shrinks text so nothing clips).
  drawBestRoast(ctx, summary, theme, { x: 76, y: 398, w: 690, h: 134 });

  // Footer divider + signature.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(76, 548);
  ctx.lineTo(1124, 548);
  ctx.stroke();

  ctx.font = `800 14px ${MONO_FONT}`;
  ctx.fillStyle = '#8f97b7';
  ctx.textAlign = 'left';
  ctx.fillText('ROAST ARENA // CYBER-UNDERGROUND DUEL', 78, 586);
  ctx.fillStyle = theme.mood;
  ctx.textAlign = 'right';
  ctx.fillText(summary.win ? 'VICTORY CARD // 9000' : 'DEFEAT CARD // 9000', 1122, 586);

  return target;
}

function stamp() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

export function downloadRoastCard(summary = {}, canvas = null) {
  const card = renderRoastCard(summary, canvas);
  const data = normalizeCardSummary(summary);
  const filename = `roast-arena-${data.win ? 'win' : 'lose'}-${stamp()}.png`;

  return new Promise((resolve, reject) => {
    const trigger = href => {
      try {
        const link = document.createElement('a');
        link.href = href;
        link.download = filename;
        link.rel = 'noopener';
        link.style.display = 'none';
        document.body.append(link);
        link.click();
        link.remove();
        resolve({ filename, width: WIDTH, height: HEIGHT });
      } catch (error) {
        reject(error);
      }
    };

    if (
      typeof card.toBlob === 'function' &&
      typeof URL !== 'undefined' &&
      typeof URL.createObjectURL === 'function'
    ) {
      try {
        card.toBlob(blob => {
          if (!blob) {
            trigger(card.toDataURL('image/png'));
            return;
          }
          const url = URL.createObjectURL(blob);
          trigger(url);
          setTimeout(() => URL.revokeObjectURL(url), 1500);
        }, 'image/png');
      } catch (error) {
        reject(error);
      }
    } else {
      trigger(card.toDataURL('image/png'));
    }
  });
}
