// RoastBot 9000 — hand-authored SVG character + expression/impact controllers.
export const EXPRESSIONS = ['idle', 'talking', 'laughing', 'shocked', 'angry'];

const MOOD_LABELS = {
  idle: 'SMUG STANDBY',
  talking: 'HOT MIC',
  laughing: 'SHOWSTOPPER',
  shocked: 'SYSTEM JOLT',
  angry: 'OVERHEAT'
};

const HEAVY_DAMAGE = 18;
const CRIT_ANTICIPATION_MS = 130;
let impactTimers = new Set();
let critFxRun = 0;
let critChargeRun = 0;
let clearTokens = new WeakMap();

function trackTimer(callback, ms) {
  const timer = setTimeout(() => {
    impactTimers.delete(timer);
    callback();
  }, ms);
  impactTimers.add(timer);
  return timer;
}

function renderBot(prefix, state) {
  const p = prefix;
  const glow = `url(#${p}-glow)`;
  const glowStrong = `url(#${p}-glow-strong)`;

  const limb = (d) => `
    <path d="${d}" fill="none" stroke="#04060b" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${d}" fill="none" stroke="#55618d" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${d}" fill="none" stroke="#d6dfff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity=".34" transform="translate(-1.5 -3)"/>
  `;

  const joint = (cx, cy, r = 14) => `
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#252c45" stroke="#04060b" stroke-width="5"/>
    <circle cx="${cx}" cy="${cy}" r="${Math.max(4, r * 0.3)}" fill="var(--mood)"/>
  `;

  const fist = (x, y, rot = 0) => `
    <g transform="translate(${x} ${y}) rotate(${rot})">
      <rect x="-17" y="-16" width="34" height="32" rx="12" fill="#6874a0" stroke="#04060b" stroke-width="5"/>
      <rect x="-10" y="-9" width="20" height="8" rx="4" fill="#c7d1f8" opacity=".4"/>
      <path d="M-8 4 H8" stroke="#04060b" stroke-width="3" stroke-linecap="round" opacity=".42"/>
      <path d="M-12 -2 H-4 M4 -2 H12" stroke="#04060b" stroke-width="2.6" stroke-linecap="round" opacity=".38"/>
    </g>
  `;

  const openHand = (x, y, rot = 0) => `
    <g transform="translate(${x} ${y}) rotate(${rot})">
      <g fill="none" stroke-linecap="round">
        <path d="M-9 -12 L-13 -29 M0 -14 L0 -34 M9 -12 L14 -28" stroke="#04060b" stroke-width="11"/>
        <path d="M-9 -12 L-13 -29 M0 -14 L0 -34 M9 -12 L14 -28" stroke="#6874a0" stroke-width="6"/>
        <path d="M-14 0 L-23 -4" stroke="#04060b" stroke-width="11"/>
        <path d="M-14 0 L-23 -4" stroke="#6874a0" stroke-width="6"/>
      </g>
      <rect x="-15" y="-14" width="30" height="30" rx="11" fill="#6874a0" stroke="#04060b" stroke-width="5"/>
      <rect x="-8" y="-6" width="16" height="6" rx="3" fill="#c7d1f8" opacity=".36"/>
    </g>
  `;

  const mic = (x, y, rot = 0) => `
    <g transform="translate(${x} ${y}) rotate(${rot})">
      <rect x="-7" y="-8" width="14" height="58" rx="7" fill="url(#${p}-mic)" stroke="#04060b" stroke-width="5"/>
      <rect x="-10" y="20" width="20" height="7" rx="3.5" fill="var(--mood)" filter="${glow}"/>
      <rect x="-19" y="-47" width="38" height="41" rx="18" fill="url(#${p}-chrome)" stroke="#04060b" stroke-width="5"/>
      <circle cx="0" cy="-27" r="12.5" fill="#070c16" stroke="var(--mood)" stroke-width="3.5" filter="${glow}"/>
      <path d="M-9 -33 H9 M-10 -27 H10 M-8 -21 H8" stroke="var(--mood)" stroke-width="2" opacity=".7" stroke-linecap="round"/>
      <circle cx="-8" cy="-38" r="2.5" fill="#fff" opacity=".62"/>
    </g>
  `;

  const brow = (d) => `
    <path d="${d}" fill="none" stroke="#04060b" stroke-width="15" stroke-linecap="round"/>
    <path d="${d}" fill="none" stroke="var(--mood)" stroke-width="6.5" stroke-linecap="round" filter="${glow}"/>
  `;

  const face = {};
  const arms = {};

  face.idle = `
    ${brow('M108 137 Q130 133 153 138')}
    ${brow('M207 129 Q231 123 254 133')}
    <g clip-path="url(#${p}-visor-clip)">
      <g filter="${glow}">
        <rect x="110" y="184" width="38" height="17" rx="8.5" fill="var(--mood)"/>
        <rect x="211" y="178" width="40" height="21" rx="10.5" fill="var(--mood)"/>
      </g>
      <path d="M105 181 Q128 176 152 183 L152 190 Q128 189 105 192 Z" fill="#07101c"/>
      <path d="M207 174 Q231 168 256 177 L256 184 Q231 183 207 187 Z" fill="#07101c"/>
      <circle cx="122" cy="193" r="2.2" fill="#fff" opacity=".9"/>
      <circle cx="224" cy="189" r="2.4" fill="#fff" opacity=".9"/>
      <rect class="scanline" x="86" y="145" width="70" height="92" fill="#fff" opacity=".06"/>
    </g>
    <g class="mouth">
      <path d="M157 271 Q181 275 200 266 L209 259" fill="none" stroke="var(--mood)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" filter="${glow}"/>
      <circle cx="212" cy="258" r="3.2" fill="var(--mood)" filter="${glow}"/>
      <path d="M148 271 H153" fill="none" stroke="var(--mood)" stroke-width="5" stroke-linecap="round" opacity=".5"/>
    </g>
    <g class="fx fx-idle">
      <circle class="ping" cx="338" cy="56" r="14" fill="none" stroke="var(--mood)" stroke-width="2.5"/>
    </g>
  `;

  face.talking = `
    ${brow('M108 130 Q130 121 154 130')}
    ${brow('M206 123 Q232 116 254 126')}
    <g clip-path="url(#${p}-visor-clip)">
      <g filter="${glow}">
        <ellipse cx="128" cy="189" rx="17" ry="20" fill="var(--mood)"/>
        <ellipse cx="232" cy="186" rx="18" ry="21" fill="var(--mood)"/>
      </g>
      <ellipse cx="132" cy="191" rx="5.5" ry="8.5" fill="#06101a"/>
      <ellipse cx="237" cy="188" rx="5.5" ry="8.5" fill="#06101a"/>
      <circle cx="122" cy="181" r="3.2" fill="#fff"/>
      <circle cx="227" cy="178" r="3.2" fill="#fff"/>
      <rect class="scanline" x="86" y="145" width="70" height="92" fill="#fff" opacity=".06"/>
    </g>
    <g class="mouth wave">
      ${[10, 20, 29, 16, 33, 23, 12, 25, 9].map((h, i) => `
        <rect class="wave-bar" x="${149 + i * 8}" y="${270 - h / 2}" width="4.6" height="${h}" rx="2.3" fill="var(--mood)" filter="${glow}" style="animation-delay:-${(i * 0.07).toFixed(2)}s"/>
      `).join('')}
    </g>
    <g class="fx fx-talk" fill="none" stroke="var(--mood)" stroke-width="3.5" stroke-linecap="round" filter="${glow}">
      <path class="sound" d="M276 326 Q292 336 282 354"/>
      <path class="sound" d="M287 317 Q307 334 294 362" style="animation-delay:.16s"/>
    </g>
  `;

  face.laughing = `
    ${brow('M108 134 Q130 117 154 127')}
    ${brow('M206 123 Q232 111 254 129')}
    <g clip-path="url(#${p}-visor-clip)">
      <g fill="none" stroke="var(--mood)" stroke-width="8" stroke-linecap="round" filter="${glow}">
        <path d="M109 195 Q128 175 148 194"/>
        <path d="M212 194 Q232 174 252 194"/>
      </g>
      <path d="M112 204 Q128 209 145 203" fill="none" stroke="var(--mood)" stroke-width="2.5" stroke-linecap="round" opacity=".45"/>
      <path d="M215 203 Q232 209 249 203" fill="none" stroke="var(--mood)" stroke-width="2.5" stroke-linecap="round" opacity=".45"/>
      <rect class="scanline" x="86" y="145" width="70" height="92" fill="#fff" opacity=".07"/>
    </g>
    <g class="mouth">
      <path d="M142 252 Q180 326 218 252 Z" fill="#03060c" stroke="var(--mood)" stroke-width="4" stroke-linejoin="round" filter="${glow}"/>
      <path d="M149 258 Q180 270 211 258 L207 270 Q180 280 153 270 Z" fill="#f8f5ff"/>
      <path d="M165 286 Q180 297 195 286 Q180 292 165 286 Z" fill="var(--mood)" opacity=".9"/>
      <path d="M142 252 Q160 245 180 247 Q200 245 218 252" fill="none" stroke="var(--mood)" stroke-width="3" stroke-linecap="round" opacity=".8"/>
    </g>
    <g class="fx fx-laugh">
      <g fill="#9ff7ff" filter="${glow}">
        <path class="tear t1" d="M0 0 C-6 9 -7 15 0 17 C7 15 6 9 0 0 Z" transform="translate(97 169) rotate(-32)"/>
        <path class="tear t2" d="M0 0 C-6 9 -7 15 0 17 C7 15 6 9 0 0 Z" transform="translate(264 166) rotate(32)"/>
      </g>
      <g fill="none" stroke="var(--mood)" stroke-width="3" stroke-linecap="round" opacity=".7" filter="${glow}">
        <path d="M74 116 L60 106 M82 103 L70 90"/>
        <path d="M286 116 L300 106 M278 103 L290 90"/>
      </g>
    </g>
  `;

  face.shocked = `
    ${brow('M110 124 Q130 113 152 122')}
    ${brow('M208 121 Q230 112 252 122')}
    <g clip-path="url(#${p}-visor-clip)">
      <g filter="${glow}">
        <circle cx="128" cy="188" r="22" fill="var(--mood-hi)" stroke="var(--mood)" stroke-width="4"/>
        <circle cx="232" cy="188" r="22" fill="var(--mood-hi)" stroke="var(--mood)" stroke-width="4"/>
      </g>
      <circle cx="128" cy="188" r="5.5" fill="#06101a"/>
      <circle cx="232" cy="188" r="5.5" fill="#06101a"/>
      <circle cx="121" cy="181" r="2.8" fill="#fff"/>
      <circle cx="225" cy="181" r="2.8" fill="#fff"/>
      <rect class="scanline" x="86" y="145" width="70" height="92" fill="#fff" opacity=".06"/>
    </g>
    <g class="mouth">
      <ellipse cx="180" cy="270" rx="14" ry="18" fill="#03060c" stroke="var(--mood)" stroke-width="5" filter="${glow}"/>
      <ellipse cx="180" cy="274" rx="6.5" ry="8" fill="var(--mood-hi)" opacity=".55"/>
    </g>
    <g class="fx fx-shock" fill="none" stroke="var(--mood)" stroke-width="4" stroke-linecap="round" filter="${glow}">
      <g class="spark s1">
        <path d="M319 34 L327 22 M334 20 L335 6 M348 27 L359 17 M356 46 L367 43"/>
      </g>
      <g class="spark s2">
        <path d="M58 108 L48 96 M45 122 L30 117 M70 95 L64 80"/>
      </g>
      <path class="spark s1" d="M326 282 L337 288 M332 295 L344 297" stroke-width="3"/>
    </g>
  `;

  face.angry = `
    ${brow('M107 120 L153 140')}
    ${brow('M253 120 L207 140')}
    <g clip-path="url(#${p}-visor-clip)">
      <g filter="${glow}">
        <path d="M109 177 L150 191 L146 205 L107 191 Z" fill="var(--mood)"/>
        <path d="M251 177 L210 191 L214 205 L253 191 Z" fill="var(--mood)"/>
      </g>
      <path d="M117 186 L141 195" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".32"/>
      <path d="M243 186 L219 195" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".32"/>
      <rect class="scanline" x="86" y="145" width="70" height="92" fill="#fff" opacity=".05"/>
    </g>
    <g class="mouth">
      <path d="M148 270 L157 258 L166 281 L175 258 L184 281 L193 258 L202 281 L211 262" fill="none" stroke="var(--mood)" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" filter="${glow}"/>
      <path d="M150 255 H210" fill="none" stroke="var(--mood)" stroke-width="2.5" stroke-linecap="round" opacity=".4"/>
    </g>
    <g class="fx fx-anger">
      <g fill="var(--mood)" filter="${glow}">
        <circle class="steam st1" cx="27" cy="136" r="9"/>
        <circle class="steam st2" cx="13" cy="116" r="6"/>
        <circle class="steam st3" cx="334" cy="132" r="8"/>
        <circle class="steam st4" cx="348" cy="112" r="5"/>
      </g>
      <g fill="none" stroke="var(--mood)" stroke-width="3.5" stroke-linecap="round" filter="${glow}">
        <path class="spark s1" d="M156 104 L171 109 M189 109 L204 104" opacity=".85"/>
      </g>
    </g>
  `;

  arms.idle = {
    backLeft: `
      ${limb('M58 360 L33 405')}
    `,
    frontLeft: `
      ${limb('M33 405 L104 438')}
      ${joint(33, 405)}
      ${fist(104, 438, -6)}
    `,
    backRight: `
      ${limb('M302 360 L327 406')}
    `,
    frontRight: `
      ${limb('M327 406 L302 450')}
      ${joint(327, 406)}
      ${mic(302, 450, -10)}
      ${fist(302, 450, -4)}
    `
  };

  arms.talking = {
    backLeft: `
      ${limb('M58 360 L26 398')}
    `,
    frontLeft: `
      ${limb('M26 398 L28 334')}
      ${joint(26, 398)}
      ${openHand(28, 334, -8)}
    `,
    backRight: `
      ${limb('M302 360 L328 402')}
    `,
    frontRight: `
      ${limb('M328 402 L282 338')}
      ${joint(328, 402)}
      ${mic(282, 338, -20)}
      ${fist(282, 338, -8)}
    `
  };

  arms.laughing = {
    backLeft: `
      ${limb('M58 360 L32 404')}
    `,
    frontLeft: `
      ${limb('M32 404 L128 436')}
      ${joint(32, 404)}
      ${fist(128, 436, 12)}
    `,
    backRight: `
      ${limb('M302 360 L332 400')}
    `,
    frontRight: `
      ${limb('M332 400 L310 448')}
      ${joint(332, 400)}
      ${mic(310, 448, 8)}
      ${fist(310, 448, 6)}
    `
  };

  arms.shocked = {
    backLeft: `
      ${limb('M58 360 L22 396')}
    `,
    frontLeft: `
      ${limb('M22 396 L28 324')}
      ${joint(22, 396)}
      ${openHand(28, 324, 4)}
    `,
    backRight: `
      ${limb('M302 360 L332 398')}
    `,
    frontRight: `
      ${limb('M332 398 L310 334')}
      ${joint(332, 398)}
      ${mic(310, 334, 12)}
      ${fist(310, 334, 4)}
    `
  };

  arms.angry = {
    backLeft: `
      ${limb('M58 360 L28 406')}
    `,
    frontLeft: `
      ${limb('M28 406 L42 458')}
      ${joint(28, 406)}
      ${fist(44, 470, -8)}
    `,
    backRight: `
      ${limb('M302 360 L336 402')}
    `,
    frontRight: `
      ${limb('M336 402 L324 456')}
      ${joint(336, 402)}
      ${mic(322, 458, -6)}
      ${fist(324, 458, -6)}
    `
  };

  const rim = state === 'angry' ? 'var(--mood)' : '#f2f5ff';

  return `
  <svg id="roast-character" class="bot bot--${state}" viewBox="0 0 360 560" role="img" aria-label="RoastBot 9000, ${state} expression">
    <defs>
      <linearGradient id="${p}-chrome" x1="0" y1="0" x2="0.88" y2="1">
        <stop offset="0" stop-color="#f3f6ff"/>
        <stop offset="0.10" stop-color="#b5c0e8"/>
        <stop offset="0.32" stop-color="#65709a"/>
        <stop offset="0.58" stop-color="#2a314d"/>
        <stop offset="0.82" stop-color="#121627"/>
        <stop offset="1" stop-color="#4f597f"/>
      </linearGradient>
      <linearGradient id="${p}-chrome2" x1="0.15" y1="0" x2="0.85" y2="1">
        <stop offset="0" stop-color="#9daad7"/>
        <stop offset="0.42" stop-color="#404a70"/>
        <stop offset="0.78" stop-color="#151a2c"/>
        <stop offset="1" stop-color="#2b3350"/>
      </linearGradient>
      <linearGradient id="${p}-panel" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0" stop-color="#2a3352"/>
        <stop offset="0.5" stop-color="#161c30"/>
        <stop offset="1" stop-color="#0a0d17"/>
      </linearGradient>
      <linearGradient id="${p}-body" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0" stop-color="#3d476c"/>
        <stop offset="0.38" stop-color="#20273f"/>
        <stop offset="0.76" stop-color="#101423"/>
        <stop offset="1" stop-color="#2c3452"/>
      </linearGradient>
      <linearGradient id="${p}-mic" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#0d111d"/>
        <stop offset="0.45" stop-color="#56618b"/>
        <stop offset="0.7" stop-color="#242b45"/>
        <stop offset="1" stop-color="#070a12"/>
      </linearGradient>
      <radialGradient id="${p}-visor" cx="0.32" cy="0.12" r="1.05">
        <stop offset="0" stop-color="#1e3e5d"/>
        <stop offset="0.48" stop-color="#0a1727"/>
        <stop offset="1" stop-color="#02050a"/>
      </radialGradient>
      <radialGradient id="${p}-halo" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" style="stop-color:var(--mood);stop-opacity:.44"/>
        <stop offset="0.42" style="stop-color:var(--mood);stop-opacity:.16"/>
        <stop offset="1" style="stop-color:var(--mood);stop-opacity:0"/>
      </radialGradient>
      <linearGradient id="${p}-mood" x1="0" y1="0" x2="0.7" y2="1">
        <stop offset="0" style="stop-color:var(--mood-hi)"/>
        <stop offset="1" style="stop-color:var(--mood)"/>
      </linearGradient>
      <filter id="${p}-glow" x="-90%" y="-90%" width="280%" height="280%">
        <feGaussianBlur stdDeviation="3.4" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
      <filter id="${p}-glow-strong" x="-100%" y="-100%" width="300%" height="300%">
        <feGaussianBlur stdDeviation="7" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
      <clipPath id="${p}-visor-clip">
        <rect x="86" y="145" width="188" height="92" rx="36"/>
      </clipPath>
    </defs>

    <!-- stage halo + floor -->
    <ellipse cx="180" cy="238" rx="176" ry="196" fill="url(#${p}-halo)"/>
    <g fill="none" stroke="var(--mood)" opacity=".42">
      <ellipse cx="180" cy="522" rx="150" ry="30" stroke-width="1.6"/>
      <ellipse cx="180" cy="522" rx="112" ry="21" stroke-width="1.2" opacity=".65"/>
    </g>
    <ellipse cx="180" cy="522" rx="98" ry="17" fill="#000" opacity=".58"/>

    <!-- upper arms tuck behind torso + pauldrons -->
    <g class="arms arms-back">
      <g class="arm arm-left">${arms[state]?.backLeft || ''}</g>
      <g class="arm arm-right">${arms[state]?.backRight || ''}</g>
    </g>

    <!-- torso / chassis -->
    <g class="torso">
      <path d="M94 314 Q180 286 266 314 L286 386 Q286 422 252 444 L246 476 H114 L108 444 Q74 422 74 386 Z"
            fill="url(#${p}-body)" stroke="#04060b" stroke-width="7" stroke-linejoin="round"/>
      <path d="M86 326 Q180 298 274 326" fill="none" stroke="#e9eeff" stroke-width="2.5" opacity=".28"/>
      <path d="M118 438 H242" fill="none" stroke="#04060b" stroke-width="6"/>
      <path d="M128 450 H232" fill="none" stroke="var(--mood)" stroke-width="2.5" opacity=".45"/>

      <!-- collar plates -->
      <path d="M134 300 L166 315 L118 340 L96 316 Z" fill="url(#${p}-chrome2)" stroke="#04060b" stroke-width="5" stroke-linejoin="round"/>
      <path d="M226 300 L194 315 L242 340 L264 316 Z" fill="url(#${p}-chrome2)" stroke="#04060b" stroke-width="5" stroke-linejoin="round"/>
      <path d="M120 318 L145 309" fill="none" stroke="#04101a" stroke-width="3" opacity=".55"/>
      <path d="M240 318 L215 309" fill="none" stroke="#04101a" stroke-width="3" opacity=".55"/>

      <!-- chest plate -->
      <path d="M110 320 L250 320 L262 396 L236 438 H124 L98 396 Z"
            fill="url(#${p}-panel)" stroke="#04060b" stroke-width="5" stroke-linejoin="round"/>
      <path d="M116 327 L142 327 L116 389 Z" fill="#fff" opacity=".045"/>
      <path d="M262 396 L236 438" fill="none" stroke="var(--mood)" stroke-width="2.5" opacity=".38"/>
      <path d="M98 396 L124 438" fill="none" stroke="#000" stroke-width="3" opacity=".35"/>

      <!-- chest status ticks -->
      <g fill="var(--mood)" opacity=".65">
        <rect x="112" y="350" width="12" height="3" rx="1.5"/>
        <rect x="112" y="358" width="8" height="3" rx="1.5"/>
        <rect x="112" y="366" width="14" height="3" rx="1.5"/>
        <rect x="236" y="350" width="12" height="3" rx="1.5"/>
        <rect x="240" y="358" width="8" height="3" rx="1.5"/>
        <rect x="234" y="366" width="14" height="3" rx="1.5"/>
      </g>
      <g stroke="#04060b" stroke-width="2.5" opacity=".55" fill="none">
        <path d="M128 408 L142 412 M128 417 L138 420 M218 408 L232 412 M222 417 L232 420"/>
      </g>

      <!-- roaster badge -->
      <circle cx="180" cy="376" r="40" fill="#050811" stroke="#04060b" stroke-width="6"/>
      <circle cx="180" cy="376" r="34" fill="none" stroke="var(--mood)" stroke-width="3.5" filter="${glow}"/>
      <circle cx="180" cy="376" r="29" fill="none" stroke="#fff" stroke-width="1" opacity=".12"/>
      <path d="M180 347 Q190 358 186 368 Q182 375 175 373 Q168 369 173 361 Q170 356 180 347 Z" fill="var(--mood)" filter="${glow}"/>
      <path d="M180 358 Q185 364 182 369 Q179 372 176 369 Q174 366 180 358 Z" fill="var(--mood-hi)" opacity=".9"/>
      <text x="180" y="400" text-anchor="middle" font-family="DejaVu Sans, Liberation Sans, sans-serif" font-size="17" font-weight="900" letter-spacing="1.6" fill="#f8f5ff">9000</text>
      <g fill="#f8f5ff" opacity=".55">
        <circle cx="119" cy="336" r="2.2"/>
        <circle cx="241" cy="336" r="2.2"/>
        <circle cx="243" cy="428" r="2.2"/>
        <circle cx="117" cy="428" r="2.2"/>
      </g>

      <!-- waist + hover base -->
      <rect x="137" y="438" width="86" height="40" rx="15" fill="url(#${p}-panel)" stroke="#04060b" stroke-width="5"/>
      <path d="M153 447 H207 M160 460 H200" fill="none" stroke="var(--mood)" stroke-width="3" stroke-linecap="round" opacity=".7"/>
      <circle cx="146" cy="458" r="5" fill="#050811" stroke="#4b567e" stroke-width="2"/>
      <circle cx="214" cy="458" r="5" fill="#050811" stroke="#4b567e" stroke-width="2"/>

      <path d="M108 476 H252 L268 506 Q180 536 92 506 Z" fill="url(#${p}-chrome2)" stroke="#04060b" stroke-width="6" stroke-linejoin="round"/>
      <path d="M128 485 H232 L246 503 Q180 522 114 503 Z" fill="#0a0e19" stroke="#04060b" stroke-width="4"/>
      <ellipse cx="180" cy="510" rx="53" ry="11" fill="var(--mood)" opacity=".30" filter="${glowStrong}"/>
      <path d="M132 501 Q180 516 228 501" fill="none" stroke="var(--mood)" stroke-width="4.5" stroke-linecap="round" filter="${glow}"/>
      <path d="M112 481 L123 500 M248 481 L237 500" fill="none" stroke="#fff" stroke-width="2.5" opacity=".22"/>
    </g>

    <!-- neck -->
    <g class="neck">
      <rect x="147" y="284" width="66" height="38" rx="15" fill="#0b0f1c" stroke="#04060b" stroke-width="6"/>
      <path d="M151 295 H209 M151 303 H209 M151 311 H209" fill="none" stroke="#65709a" stroke-width="3" opacity=".55"/>
      <path d="M154 289 H206" fill="none" stroke="var(--mood)" stroke-width="2" opacity=".55"/>
    </g>

    <!-- head assembly -->
    <g class="head">
      <!-- headset band -->
      <path d="M52 198 C48 92 108 46 180 46 C252 46 312 92 308 198" fill="none" stroke="#04060b" stroke-width="19" stroke-linecap="round"/>
      <path d="M52 198 C48 92 108 46 180 46 C252 46 312 92 308 198" fill="none" stroke="#3d4769" stroke-width="10" stroke-linecap="round"/>
      <path d="M58 178 C58 100 112 53 180 53 C248 53 302 100 302 178" fill="none" stroke="var(--mood)" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>

      <!-- crest fins -->
      <path d="M123 93 L135 55 L158 70 L156 90 Z" fill="url(#${p}-chrome2)" stroke="#04060b" stroke-width="5" stroke-linejoin="round"/>
      <path d="M149 94 L174 31 L233 20 L211 61 L221 85 Z" fill="url(#${p}-chrome)" stroke="#04060b" stroke-width="6" stroke-linejoin="round"/>
      <path d="M177 43 L219 33 L205 60" fill="none" stroke="var(--mood)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" filter="${glow}"/>
      <path d="M183 51 L207 44" fill="none" stroke="#04060b" stroke-width="2.4" opacity=".5" stroke-linecap="round"/>

      <!-- antenna -->
      <path d="M315 164 L331 94 L338 57" fill="none" stroke="#04060b" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M315 164 L331 94 L338 57" fill="none" stroke="#7f8cb8" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="338" cy="56" r="8.5" fill="var(--mood)" stroke="#04060b" stroke-width="4" filter="${glow}"/>
      <circle cx="335" cy="53" r="2.2" fill="#fff" opacity=".8"/>

      <!-- ear cups -->
      <rect x="26" y="150" width="58" height="94" rx="25" fill="url(#${p}-chrome2)" stroke="#04060b" stroke-width="6"/>
      <circle cx="54" cy="197" r="27" fill="#0b101c" stroke="#04060b" stroke-width="5"/>
      <circle cx="54" cy="197" r="16.5" fill="none" stroke="var(--mood)" stroke-width="4" filter="${glow}"/>
      <circle cx="54" cy="197" r="6" fill="#f8f5ff"/>
      <path d="M39 162 H69 M42 168 H66" fill="none" stroke="#04060b" stroke-width="3" stroke-linecap="round" opacity=".55"/>
      <path d="M39 232 H69" fill="none" stroke="var(--mood)" stroke-width="3" stroke-linecap="round" opacity=".65"/>

      <rect x="276" y="150" width="58" height="94" rx="25" fill="url(#${p}-chrome2)" stroke="#04060b" stroke-width="6"/>
      <circle cx="306" cy="197" r="27" fill="#0b101c" stroke="#04060b" stroke-width="5"/>
      <circle cx="306" cy="197" r="16.5" fill="none" stroke="var(--mood)" stroke-width="4" filter="${glow}"/>
      <circle cx="306" cy="197" r="6" fill="#f8f5ff"/>
      <path d="M291 162 H321 M294 168 H318" fill="none" stroke="#04060b" stroke-width="3" stroke-linecap="round" opacity=".55"/>
      <path d="M291 232 H321" fill="none" stroke="var(--mood)" stroke-width="3" stroke-linecap="round" opacity=".65"/>

      <!-- helmet shell -->
      <path d="M73 101 Q85 82 118 78 L242 78 Q275 82 287 101 L299 204 Q301 270 250 287 L110 287 Q59 270 61 204 Z"
            fill="url(#${p}-chrome)" stroke="#04060b" stroke-width="7" stroke-linejoin="round"/>
      <path d="M75 113 Q96 88 132 85 L228 85 Q264 88 285 113" fill="none" stroke="#fff" stroke-width="3.5" opacity=".35" stroke-linecap="round"/>
      <path d="M78 211 Q82 248 108 270" fill="none" stroke="${rim}" stroke-width="2.6" opacity="${state === 'angry' ? '.55' : '.28'}" stroke-linecap="round"/>
      <path d="M282 211 Q278 248 252 270" fill="none" stroke="var(--mood)" stroke-width="2.6" opacity=".38" stroke-linecap="round"/>
      <path d="M105 268 Q180 286 255 268" fill="none" stroke="#04060b" stroke-width="3" opacity=".4"/>

      <!-- cheek guards -->
      <path d="M64 207 L94 219 L101 265 L86 279 Q64 260 62 229 Z" fill="url(#${p}-chrome2)" stroke="#04060b" stroke-width="5" stroke-linejoin="round"/>
      <path d="M296 207 L266 219 L259 265 L274 279 Q296 260 298 229 Z" fill="url(#${p}-chrome2)" stroke="#04060b" stroke-width="5" stroke-linejoin="round"/>
      <g fill="none" stroke="#04060b" stroke-width="3" stroke-linecap="round" opacity=".55">
        <path d="M74 233 L88 238 M75 241 L88 246 M77 249 L88 254"/>
        <path d="M286 233 L272 238 M285 241 L272 246 M283 249 L272 254"/>
      </g>

      <!-- forehead plate -->
      <path d="M112 92 Q180 78 248 92 L244 138 Q180 126 116 138 Z" fill="url(#${p}-panel)" stroke="#04060b" stroke-width="5" stroke-linejoin="round"/>
      <path d="M124 98 Q180 87 236 98" fill="none" stroke="#fff" stroke-width="2" opacity=".2"/>
      <g class="brows-only">${face[state]}</g>

      <!-- visor -->
      <rect x="84" y="143" width="192" height="96" rx="38" fill="url(#${p}-visor)" stroke="#04060b" stroke-width="8"/>
      <rect x="86" y="145" width="188" height="92" rx="36" fill="none" stroke="var(--mood)" stroke-width="2" opacity=".30"/>
      <path d="M103 153 Q140 146 180 146" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".13"/>

      <!-- visor face features overlay -->
      <g clip-path="url(#${p}-visor-clip)"><path d="M92 220 L132 150 L146 148 L104 235 Z" fill="#fff" opacity=".055"/></g>
      <g class="visor-face eyes-only">${face[state]}</g>

      <!-- mouth housing -->
      <rect x="132" y="244" width="96" height="52" rx="22" fill="#060a13" stroke="#04060b" stroke-width="6"/>
      <rect x="137" y="249" width="86" height="42" rx="17" fill="none" stroke="var(--mood)" stroke-width="2" opacity=".28"/>
      <g class="mouth-only">${face[state]}</g>
      <g class="fx-only">${face[state]}</g>
    </g>


    <!-- shoulder pauldrons -->
    <g class="pauldrons">
      <path d="M26 342 Q32 308 72 304 L110 316 L102 376 Q68 394 42 372 Q30 360 26 342 Z"
            fill="url(#${p}-chrome2)" stroke="#04060b" stroke-width="6" stroke-linejoin="round"/>
      <path d="M34 340 Q41 315 72 311 L101 321" fill="none" stroke="#fff" stroke-width="2.5" opacity=".3" stroke-linecap="round"/>
      <path d="M32 358 Q50 382 92 378" fill="none" stroke="var(--mood)" stroke-width="3" opacity=".72" stroke-linecap="round"/>
      <circle cx="63" cy="333" r="5.5" fill="#090d17" stroke="#04060b" stroke-width="3"/>
      <path d="M55 365 L72 371" fill="none" stroke="#04060b" stroke-width="3" opacity=".55" stroke-linecap="round"/>

      <path d="M334 342 Q328 308 288 304 L250 316 L258 376 Q292 394 318 372 Q330 360 334 342 Z"
            fill="url(#${p}-chrome2)" stroke="#04060b" stroke-width="6" stroke-linejoin="round"/>
      <path d="M326 340 Q319 315 288 311 L259 321" fill="none" stroke="#fff" stroke-width="2.5" opacity=".3" stroke-linecap="round"/>
      <path d="M328 358 Q310 382 268 378" fill="none" stroke="var(--mood)" stroke-width="3" opacity=".72" stroke-linecap="round"/>
      <circle cx="297" cy="333" r="5.5" fill="#090d17" stroke="#04060b" stroke-width="3"/>
      <path d="M305 365 L288 371" fill="none" stroke="#04060b" stroke-width="3" opacity=".55" stroke-linecap="round"/>
    </g>
  <!-- forearms, hands + mic render in front of pauldrons/torso -->
  <g class="arms arms-front">
    <g class="arm arm-left">${arms[state]?.frontLeft || ''}</g>
    <g class="arm arm-right">${arms[state]?.frontRight || ''}</g>
  </g>
  </svg>`;
}

function $(id) { return document.getElementById(id); }

function clearLater(node, classes, ms) {
  if (!node) return null;
  const token = (clearTokens.get(node) || 0) + 1;
  clearTokens.set(node, token);
  return trackTimer(() => {
    if (clearTokens.get(node) !== token) return;
    clearTokens.delete(node);
    node.classList.remove(...classes);
  }, ms);
}

function retrigger(node, classes) {
  if (!node) return;
  node.classList.remove(...classes);
  // Force style flush so the animation restarts cleanly.
  void node.offsetWidth;
  node.classList.add(...classes);
}

export function getMoodLabel(expression) {
  return MOOD_LABELS[expression] || MOOD_LABELS.idle;
}

export function setExpression(expression) {
  const chosen = EXPRESSIONS.includes(expression) ? expression : 'idle';
  const wrap = $('character-wrap');
  const arena = $('arena');
  if (!wrap) return chosen;

  wrap.dataset.expression = chosen;
  wrap.innerHTML = renderBot('rb', chosen);
  wrap.classList.toggle('is-talking', chosen === 'talking');
  if (arena) arena.dataset.expression = chosen;

  const moodLabel = $('stage-mood-label');
  if (moodLabel) moodLabel.textContent = getMoodLabel(chosen);
  return chosen;
}

export function setSpeaking(active) {
  const wrap = $('character-wrap');
  const stage = $('stage');
  const subtitle = $('subtitle-box');
  if (wrap) wrap.classList.toggle('is-speaking', Boolean(active));
  if (stage) stage.classList.toggle('is-speaking', Boolean(active));
  if (subtitle) subtitle.classList.toggle('is-speaking', Boolean(active));
}

function flashDamage(power) {
  const flash = $('damage-flash');
  if (!flash || power < HEAVY_DAMAGE) return;
  retrigger(flash, ['flash', 'flash-heavy']);
  clearLater(flash, ['flash', 'flash-heavy'], 700);
}

function shakeArena(power) {
  const arena = $('arena');
  if (!arena) return;
  const heavy = power >= HEAVY_DAMAGE;
  retrigger(arena, heavy ? ['is-shaking', 'is-heavy-shake'] : ['is-shaking']);
  clearLater(arena, ['is-shaking', 'is-heavy-shake'], heavy ? 650 : 500);
}

function spawnFloater(damage, side, crit = false) {
  const box = $('floaters');
  if (!box || damage <= 0) return;
  const floater = document.createElement('div');
  floater.className = `damage-floater ${side === 'player' ? 'to-player' : 'to-ai'}${damage >= HEAVY_DAMAGE ? ' is-heavy' : ''}${crit ? ' is-crit' : ''}`;
  floater.textContent = crit ? `-${damage} CRIT!` : `-${damage}`;
  const base = side === 'player' ? 17 + Math.random() * 10 : 55 + Math.random() * 12;
  floater.style.left = `${base}%`;
  floater.style.top = `${28 + Math.random() * 10}%`;
  box.append(floater);
  trackTimer(() => floater.remove(), 1050);
}

function spawnCritBurst() {
  const fx = $('impact-fx');
  if (!fx) return;
  critFxRun += 1;
  const run = critFxRun;
  // A fresh crit replaces any in-flight burst; stale timers become no-ops.
  fx.replaceChildren();
  const colors = ['#ffe066', '#ff8a3d', '#fff7d6', '#ff4d2e', '#00f5d4'];
  const ringA = document.createElement('span');
  ringA.className = 'crit-ring';
  const ringB = document.createElement('span');
  ringB.className = 'crit-ring crit-ring--late';
  fx.append(ringA, ringB);
  const count = 16;
  for (let i = 0; i < count; i += 1) {
    const spark = document.createElement('span');
    spark.className = `crit-spark${i % 4 === 0 ? ' is-streak' : ''}`;
    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
    const dist = 74 + Math.random() * 92;
    spark.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    spark.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
    spark.style.setProperty('--rot', `${Math.round(Math.random() * 360)}deg`);
    spark.style.setProperty('--spark', colors[i % colors.length]);
    spark.style.width = `${6 + Math.round(Math.random() * 6)}px`;
    spark.style.height = `${6 + Math.round(Math.random() * 6)}px`;
    fx.append(spark);
  }
  trackTimer(() => {
    if (critFxRun === run) fx.replaceChildren();
  }, 880);
}

function clearCritAnticipation() {
  const arena = $('arena');
  const wrap = $('character-wrap');
  const fx = $('impact-fx');
  if (arena) arena.classList.remove('is-crit-charge');
  if (wrap) wrap.classList.remove('is-crit-charge');
  if (fx) fx.querySelectorAll('.crit-anticipate').forEach(node => node.remove());
}

function beginCritAnticipation() {
  critChargeRun += 1;
  const run = critChargeRun;
  clearCritAnticipation();
  const arena = $('arena');
  const wrap = $('character-wrap');
  const fx = $('impact-fx');
  if (arena) arena.classList.add('is-crit-charge');
  if (wrap) wrap.classList.add('is-crit-charge');
  if (fx) {
    const tell = document.createElement('span');
    tell.className = 'crit-anticipate';
    fx.append(tell);
  }
  return run;
}

// Short compositor-only burst ring on the combo badge when the chain grows.
export function pulseComboTier(combo) {
  const flare = $('combo-flare');
  if (!flare) return 0;
  const n = Math.max(0, Math.round(Number(combo) || 0));
  flare.classList.remove('is-active', 'combo-tier-2', 'combo-tier-3', 'combo-tier-4');
  if (n < 2) return 0;
  const tier = n === 2 ? 2 : n === 3 ? 3 : 4;
  void flare.offsetWidth;
  flare.classList.add(`combo-tier-${tier}`, 'is-active');
  clearLater(flare, ['is-active'], 560);
  return tier;
}

function showImpact(crit = false) {
  const impact = $('impact-pop');
  if (!impact) return;
  retrigger(impact, crit ? ['show', 'is-crit'] : ['show']);
  clearLater(impact, ['show', 'is-crit'], 680);
}

// Called when RoastBot takes a hit from the player's roast.
export function hitCharacter(damage, { crit = false } = {}) {
  const wrap = $('character-wrap');
  const amount = Math.max(0, Number(damage) || 0);
  const heavy = amount >= HEAVY_DAMAGE || crit;
  if (amount <= 0) return;
  const applyHit = () => {
    if (wrap) {
      retrigger(wrap, heavy ? ['hit', 'hit-heavy'] : ['hit']);
      clearLater(wrap, ['hit', 'hit-heavy'], heavy ? 650 : 520);
    }
    shakeArena(crit ? Math.max(amount, HEAVY_DAMAGE + 1) : amount);
    flashDamage(crit ? Math.max(amount, HEAVY_DAMAGE + 1) : amount);
    showImpact(crit);
    if (crit) spawnCritBurst();
    spawnFloater(amount, 'ai', crit);
  };
  if (crit) {
    // Brief wind-up telegraph before the critical burst lands; token-guarded so
    // reset/endGame cancels the pending hit cleanly.
    const run = beginCritAnticipation();
    trackTimer(() => {
      if (run !== critChargeRun) return;
      clearCritAnticipation();
      applyHit();
    }, CRIT_ANTICIPATION_MS);
    return;
  }
  applyHit();
}

// Called when the player's HP takes damage from RoastBot's comeback.
export function hitPlayer(damage) {
  const amount = Math.max(0, Number(damage) || 0);
  if (amount <= 0) return;
  const block = $('player-hp-block');
  if (block) {
    retrigger(block, ['is-hit']);
    clearLater(block, ['is-hit'], 460);
  }
  shakeArena(amount);
  flashDamage(amount);
  spawnFloater(amount, 'player');
}

export function clearImpactEffects() {
  impactTimers.forEach(timer => clearTimeout(timer));
  impactTimers = new Set();
  critFxRun += 1;
  critChargeRun += 1;
  clearTokens = new WeakMap();
  const arena = $('arena');
  const wrap = $('character-wrap');
  const flash = $('damage-flash');
  const impact = $('impact-pop');
  const block = $('player-hp-block');
  const box = $('floaters');
  const fx = $('impact-fx');
  const flare = $('combo-flare');
  if (arena) arena.classList.remove('is-shaking', 'is-heavy-shake', 'is-crit-charge');
  if (wrap) wrap.classList.remove('hit', 'hit-heavy', 'is-crit-charge');
  if (flash) flash.classList.remove('flash', 'flash-heavy');
  if (impact) impact.classList.remove('show', 'is-crit');
  if (block) block.classList.remove('is-hit');
  if (box) box.replaceChildren();
  if (fx) fx.replaceChildren();
  if (flare) flare.classList.remove('is-active', 'combo-tier-2', 'combo-tier-3', 'combo-tier-4');
}

export function getEffectDebugState() {
  const wrap = $('character-wrap');
  const arena = $('arena');
  const fx = $('impact-fx');
  const flare = $('combo-flare');
  return {
    pendingTimers: impactTimers.size,
    floaters: $('floaters')?.childElementCount || 0,
    critNodes: fx?.childElementCount || 0,
    critChargeNodes: fx?.querySelectorAll('.crit-anticipate').length || 0,
    critAnticipation: Boolean(arena?.classList.contains('is-crit-charge') || wrap?.classList.contains('is-crit-charge')),
    comboFlare: Boolean(flare?.classList.contains('is-active')),
    comboFlareTier: flare
      ? (flare.classList.contains('combo-tier-4') ? 4 : flare.classList.contains('combo-tier-3') ? 3 : flare.classList.contains('combo-tier-2') ? 2 : 0)
      : 0,
    arenaShaking: Boolean(arena?.classList.contains('is-shaking')),
    characterHit: Boolean(wrap && (wrap.classList.contains('hit') || wrap.classList.contains('hit-heavy'))),
    flash: Boolean($('damage-flash')?.classList.contains('flash')),
    impact: Boolean($('impact-pop')?.classList.contains('show')),
    playerHit: Boolean($('player-hp-block')?.classList.contains('is-hit'))
  };
}
