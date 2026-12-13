// 手绘风技能图标：SVG 插画 + 墨线抖动（#hd-rough）与水彩晕染（#hd-wash）滤镜，滤镜定义在 index.html
const INK = '#2b1d14';
const WASH = { metal: '#fbe7a0', wood: '#c8efb0', water: '#c6e6ff', fire: '#ffd0a8', earth: '#ecd2a8' };

const ink = (w = 2.4) => `stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;

/** 小剑（剑尖朝上，长约 40） */
function sword(fill = '#eef8ff', guard = '#f2c14e') {
  return `<path d="M32 6 L36 14 L35.5 40 L28.5 40 L28 14 Z" fill="${fill}" ${ink()}/>
    <path d="M32 13 L32 37" stroke="#8fc8e8" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M23 40 Q32 37 41 40 L41 44 Q32 41 23 44 Z" fill="${guard}" ${ink(2)}/>
    <rect x="29.5" y="44" width="5" height="10" rx="1.5" fill="#7a2a2a" ${ink(2)}/>
    <circle cx="32" cy="57" r="3" fill="${guard}" ${ink(1.8)}/>`;
}
const leaf = (x, y, r, s = 1, fill = '#6fcf5a') =>
  `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M0 0 C4 -6 12 -6 16 0 C12 6 4 6 0 0 Z" fill="${fill}" ${ink(2)}/>
   <path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M1 0 L14 0" stroke="#3a7a2a" stroke-width="1.2"/>`;
const sparkle = (x, y, s = 1, c = '#fff8c0') =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -5 Q1 -1 5 0 Q1 1 0 5 Q-1 1 -5 0 Q-1 -1 0 -5 Z" fill="${c}" ${ink(1.2)}/>`;

const ART = {
  sword: () => `<g transform="rotate(45 32 32)">${sword()}</g>
    <path d="M7 41 l11 -2 M5 48 l12 -3 M11 55 l9 -2" ${ink(2.2)} opacity="0.75"/>`,

  swordrain: () => [[18, 6, 0.55], [33, 14, 0.6], [47, 4, 0.5]].map(([x, y, s]) =>
    `<path d="M${x + 2} ${y - 2} l0 -${8 * s}" ${ink(1.8)} opacity="0.6"/>
     <g transform="translate(${x} ${y}) scale(${s}) rotate(180 0 32) translate(-32 0)">${sword('#fff6d0', '#e8a030')}</g>`).join('') +
    `<path d="M8 58 Q32 52 56 58" ${ink(2)} fill="none" opacity="0.7"/>`,

  swordring: () => `<circle cx="32" cy="32" r="19" fill="none" stroke="#e0a020" stroke-width="2.5" stroke-dasharray="5 4"/>
    <circle cx="32" cy="32" r="5" fill="#ffe9a0" ${ink(2)}/>` +
    [0, 90, 180, 270].map((a) => `<g transform="rotate(${a} 32 32) translate(32 13) rotate(90) scale(0.42) translate(-32 -32)">${sword('#fff6d0', '#e8a030')}</g>`).join(''),

  lightning: () => `<path d="M13 25 Q10 16 20 15 Q23 7 32 9 Q41 5 46 13 Q55 13 53 22 Q57 29 48 30 L18 30 Q9 30 13 25 Z" fill="#eef2fa" ${ink()}/>
    <path d="M35 28 L24 43 L32 43 L26 58 L43 38 L35 38 L40 28 Z" fill="#fff27a" ${ink()}/>
    <path d="M18 22 Q22 19 26 21" ${ink(1.5)} fill="none" opacity="0.5"/>`,

  vine: () => `<path d="M12 56 C12 42 26 42 30 33 C34 24 24 18 33 11 C40 6 51 11 47 20 C44 26 36 23 39 17" fill="none" stroke="#3a7a2a" stroke-width="4" stroke-linecap="round"/>
    <path d="M12 56 C12 42 26 42 30 33 C34 24 24 18 33 11 C40 6 51 11 47 20 C44 26 36 23 39 17" fill="none" ${ink(1.2)} opacity="0.6"/>
    ${leaf(14, 44, -60, 1)}${leaf(30, 33, 20, 0.9)}${leaf(26, 20, 200, 0.85, '#8fe07a')}${leaf(46, 22, 60, 0.7, '#8fe07a')}
    <path d="M40 46 q4 -3 8 0 q-4 3 -8 0 Z" fill="#6fcf5a" ${ink(1.5)}/>`,

  bloom: () => `<path d="M8 54 Q32 42 56 54 Z" fill="#b08a5a" ${ink()}/>
    <path d="M32 50 C32 42 30 36 32 28" fill="none" stroke="#3a7a2a" stroke-width="3.2" stroke-linecap="round"/>
    ${leaf(32, 42, 200, 1.1)}${leaf(32, 38, -25, 1.1, '#8fe07a')}
    ${[0, 72, 144, 216, 288].map((a) => `<circle cx="${32 + Math.sin((a * Math.PI) / 180) * 5}" cy="${22 - Math.cos((a * Math.PI) / 180) * 5}" r="4.2" fill="#ffb0d0" ${ink(1.6)}/>`).join('')}
    <circle cx="32" cy="22" r="3" fill="#ffe070" ${ink(1.5)}/>
    ${sparkle(13, 20, 0.9)}${sparkle(51, 14, 0.8)}${sparkle(50, 34, 0.6)}`,

  icicle: () => `<path d="M14 51 L23 37 L53 8 L41 33 L28 46 Z" fill="#d8f2ff" ${ink()}/>
    <path d="M23 37 L41 33 M23 37 L53 8" stroke="#7ab8e0" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M30 40 L47 18" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
    <path d="M8 40 L13 36 L12 42 Z M17 57 L20 52 L23 57 Z M40 50 L44 46 L45 52 Z" fill="#d8f2ff" ${ink(1.6)}/>
    ${sparkle(12, 18, 0.8, '#ffffff')}`,

  frost: () => [0, 60, 120, 180, 240, 300].map((a) => `<g transform="rotate(${a} 32 32)">
      <path d="M32 31 L32 8 M32 15 L26 10 M32 15 L38 10 M32 23 L27 19 M32 23 L37 19" stroke="#2a5a9a" stroke-width="4.2" stroke-linecap="round" fill="none"/>
      <path d="M32 31 L32 8 M32 15 L26 10 M32 15 L38 10 M32 23 L27 19 M32 23 L37 19" stroke="#e8f6ff" stroke-width="1.8" stroke-linecap="round" fill="none"/></g>`).join('') +
    `<path d="M32 25 L38 28.5 L38 35.5 L32 39 L26 35.5 L26 28.5 Z" fill="#ffffff" ${ink(2)}/>`,

  wave: () => `<path d="M5 56 C7 37 20 22 38 20 C53 19 59 32 53 41 C48 47 38 43 40 35 C34 37 29 45 31 56 Z" fill="#5ab0f0" ${ink()}/>
    <path d="M12 50 C14 39 22 31 33 28" fill="none" stroke="#bfe6ff" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M17 54 C19 46 24 40 31 37" fill="none" stroke="#bfe6ff" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M37 20 q4 -6 9 -2 q-3 1 -2 4 M46 21 q5 -4 8 1 q-3 0 -3 3 M53 28 q4 -1 5 4" fill="#ffffff" ${ink(1.6)}/>
    <circle cx="16" cy="18" r="2" fill="#ffffff" ${ink(1.2)}/><circle cx="24" cy="12" r="1.5" fill="#ffffff" ${ink(1.2)}/>`,

  gourd: () => `<path d="M30 8 h4 v5 h-4 z" fill="#8a6a40" ${ink(1.8)}/>
    <circle cx="32" cy="45" r="14" fill="#ffb347" ${ink()}/>
    <circle cx="32" cy="23" r="9" fill="#ffb347" ${ink()}/>
    <path d="M27 31 Q32 34 37 31 L37 34 Q32 37 27 34 Z" fill="#ffb347" stroke="none"/>
    <path d="M25 32 Q32 36 39 32" fill="none" stroke="#c8452f" stroke-width="3" stroke-linecap="round"/>
    <path d="M38 34 q6 4 4 12" fill="none" stroke="#c8452f" stroke-width="2" stroke-linecap="round"/>
    <rect x="25" y="39" width="14" height="15" rx="2" fill="#f6ead0" ${ink(1.6)}/>
    <text x="32" y="51" text-anchor="middle" font-size="11" font-weight="900" fill="#7a2010" font-family="KaiTi,STKaiti,serif">酒</text>
    <path d="M23 18 q2 -4 6 -4" fill="none" stroke="#fff3d0" stroke-width="2" stroke-linecap="round"/>`,

  fireball: () => `<path d="M33 28 C40 21 45 15 57 9 C51 17 53 19 47 25 C55 23 57 21 61 21 C55 30 47 35 39 41 Z" fill="#ff7a2a" ${ink()}/>
    <circle cx="26" cy="39" r="14" fill="#ffcf4a" ${ink()}/>
    <circle cx="23" cy="41" r="7" fill="#fff4c0"/>
    <path d="M18 32 q3 -3 7 -2" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>`,

  dragon: () => `<path d="M6 58 C16 56 14 44 24 40 C34 36 30 26 40 22" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/>
    <path d="M6 58 C16 56 14 44 24 40 C34 36 30 26 40 22" fill="none" stroke="#ff6a2a" stroke-width="9" stroke-linecap="round"/>
    <path d="M7 57 C16 55 15 45 24 41 C33 37 30 27 39 23" fill="none" stroke="#ffd060" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="2 4"/>
    <path d="M12 47 C8 42 12 38 10 34 C15 37 16 42 15 46 Z M22 36 C19 30 23 27 22 22 C27 26 27 31 25 35 Z M33 29 C32 23 36 21 36 16 C40 21 39 26 36 29 Z" fill="#ffb040" ${ink(1.6)}/>
    <path d="M38 22 C40 14 50 10 56 14 C60 17 60 22 56 24 L60 28 C55 29 50 28 46 27 C42 27 39 25 38 22 Z" fill="#ff8a3a" ${ink(2.2)}/>
    <path d="M47 27 L56 24" ${ink(1.6)}/>
    <path d="M45 13 C43 7 46 3 50 2 M50 12 C50 6 54 4 57 4" fill="none" ${ink(2.2)}/>
    <circle cx="50" cy="17" r="2" fill="${INK}"/><circle cx="50.6" cy="16.4" r="0.7" fill="#ffffff"/>
    <path d="M58 20 C63 20 64 26 61 29 M54 27 C56 33 52 36 49 36" fill="none" ${ink(1.6)}/>
    <path d="M60 25 q3 2 2 5" fill="#ffd060" ${ink(1.2)}/>`,

  lotus: () => `<path d="M32 26 C27 19 34 15 32 6 C39 12 41 19 37 26 Z" fill="#ffb040" ${ink(2)}/>
    <path d="M32 25 C30 21 33 19 32 15 C35 18 36 21 34.5 25 Z" fill="#fff0a0"/>
    ${[[-62, '#ff8ab0'], [62, '#ff8ab0'], [-32, '#ff5a7a'], [32, '#ff5a7a'], [0, '#ff4a6a']].map(([a, c]) =>
      `<path transform="rotate(${a} 32 54)" d="M32 54 C24 44 26 32 32 24 C38 32 40 44 32 54 Z" fill="${c}" ${ink(2)}/>`).join('')}
    <path d="M14 56 Q32 50 50 56" fill="none" stroke="#3a7a2a" stroke-width="3" stroke-linecap="round"/>`,

  rock: () => `<path d="M22 15 l0 -9 M32 13 l0 -10 M42 15 l0 -9" ${ink(2)} opacity="0.7"/>
    <path d="M16 46 L12 34 L20 24 L34 20 L46 26 L52 38 L46 50 L28 54 Z" fill="#b08a62" ${ink()}/>
    <path d="M20 24 L34 20 L46 26 Q34 25 20 28 Z" fill="#7aa85a" ${ink(1.6)}/>
    <path d="M20 30 L28 40 L28 54 M28 40 L46 36" fill="none" stroke="#7a5a3a" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M36 44 l4 3 l-1 4" fill="none" ${ink(1.4)}/>`,

  seal: () => `<path d="M25 18 Q32 4 39 18 Z" fill="#e8b84a" ${ink(2)}/>
    <circle cx="32" cy="12" r="2" fill="${INK}"/>
    <path d="M16 18 h32 v13 h-32 z" fill="#c9963a" ${ink()}/>
    <path d="M12 31 h40 v8 h-40 z" fill="#a8741a" ${ink()}/>
    <path d="M17 44 h30 v16 h-30 z" fill="#c0392b" ${ink(2)}/>
    <text x="32" y="57" text-anchor="middle" font-size="13" font-weight="900" fill="#ffe9a0" font-family="KaiTi,STKaiti,serif">镇</text>`,

  talisman: () => `<g transform="rotate(-12 32 32)"><path d="M20 6 h24 v52 h-24 z" fill="#f6d860" ${ink(2.2)}/>
    <path d="M23 9 h18 v46 h-18 z" fill="none" stroke="#c0302a" stroke-width="1.6"/>
    <text x="32" y="26" text-anchor="middle" font-size="12" font-weight="900" fill="#c0302a" font-family="KaiTi,STKaiti,serif">敕</text>
    <text x="32" y="40" text-anchor="middle" font-size="12" font-weight="900" fill="#c0302a" font-family="KaiTi,STKaiti,serif">令</text>
    <path d="M32 44 C24 47 40 50 30 55" fill="none" stroke="#c0302a" stroke-width="1.8" stroke-linecap="round"/></g>
    ${sparkle(12, 16, 0.8, '#fff3a0')}${sparkle(52, 48, 0.7, '#fff3a0')}
    <path d="M48 12 l6 -6 M50 20 l8 -2" ${ink(1.8)} opacity="0.7"/>`,

  wall: () => `<path d="M8 56 L8 38 L18 34 L18 56 Z" fill="#a8825a" ${ink(2)}/>
    <path d="M18 56 L18 30 L32 26 L33 56 Z" fill="#b8926a" ${ink(2)}/>
    <path d="M33 56 L32 28 L46 32 L46 56 Z" fill="#9a7650" ${ink(2)}/>
    <path d="M46 56 L46 36 L57 40 L57 56 Z" fill="#b08a62" ${ink(2)}/>
    <path d="M18 42 L33 40 M33 44 L46 45 M8 47 L18 47" stroke="#6a4a2a" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M18 30 l2 -5 l2 4 l2 -6 l2 5 M33 28 l2 -5 l2 4 l2 -5 l2 5" fill="none" stroke="#4a9a3a" stroke-width="2" stroke-linecap="round"/>
    <path d="M6 57 L58 57" ${ink(2.4)}/>`,
};

/** 返回某技能的手绘图标 SVG 字符串 */
export function skillIcon(id, elem) {
  const art = ART[id] ? ART[id]() : '';
  return `<svg class="hd-icon" viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="32" r="29" fill="${WASH[elem] || '#f6ead0'}" filter="url(#hd-wash)" opacity="0.95"/>
    <g filter="url(#hd-rough)">${art}</g></svg>`;
}
