// Maskot SVG bergerak untuk emoji "utama" di slide (gerakannya di style.css, bagian "Maskot").
// Pakai: mascot('ghost') -> <div class="mascot m-ghost">…svg…</div>
// Jangkrik (hari paling sepi) ada di app.js: CRICKET_SVG.

const MASCOTS = {
  // 🗣️ Si paling cerewet: yang kiri ngoceh terus (mulut gerak, bubble muncul bergantian),
  // yang kanan cuma bisa ngangguk "iya". Warna badan diatur lewat --p1 / --p2.
  talk: `
  <svg viewBox="0 0 220 150">
    <g class="tk-b tk-b1"><rect x="70" y="2" width="50" height="22" rx="11"/><text x="95" y="17">wkwk</text></g>
    <g class="tk-b tk-b2"><rect x="110" y="26" width="62" height="22" rx="11"/><text x="141" y="41">eh btw</text></g>
    <g class="tk-b tk-b3"><rect x="86" y="50" width="70" height="22" rx="11"/><text x="121" y="65">terus ya…</text></g>
    <g class="tk-b tk-b4"><rect x="170" y="52" width="38" height="20" rx="10"/><text x="189" y="66">iya</text></g>
    <path class="tk-body1" d="M14 150 Q14 112 56 110 Q98 112 98 150 Z"/>
    <g class="tk-head1">
      <circle class="tk-skin" cx="56" cy="82" r="26"/>
      <path class="tk-hair" d="M30 80 Q28 54 56 54 Q84 54 82 78 Q72 66 56 68 Q40 66 30 80 Z"/>
      <circle class="tk-eye" cx="50" cy="82" r="2.8"/><circle class="tk-eye" cx="66" cy="82" r="2.8"/>
      <ellipse class="tk-mouth" cx="60" cy="94" rx="7" ry="5"/>
    </g>
    <path class="tk-body2" d="M140 150 Q140 120 172 118 Q204 120 204 150 Z"/>
    <g class="tk-head2">
      <circle class="tk-skin" cx="172" cy="96" r="21"/>
      <path class="tk-hair" d="M151 94 Q151 74 172 74 Q193 74 193 92 Q184 84 172 85 Q160 84 151 94 Z"/>
      <path class="tk-lid" d="M161 97 h7 M175 97 h7"/>
      <path class="tk-lid" d="M166 106 h8"/>
    </g>
  </svg>`,

  // 👻 Hantu grup: melayang, berkedip, melambai
  ghost: `
  <svg viewBox="0 0 100 120">
    <ellipse class="g-shadow" cx="50" cy="113" rx="26" ry="5"/>
    <g class="g-body">
      <path class="g-arm g-arm-l" d="M19 62 Q8 68 10 78"/>
      <path class="g-arm g-arm-r" d="M81 60 Q92 52 94 42"/>
      <path class="g-sheet" d="M18 58 C18 30 32 14 50 14 C68 14 82 30 82 58 L82 92 Q76 100 70 92 Q63 84 57 94 Q50 102 43 94 Q37 84 30 92 Q24 100 18 92 Z"/>
      <g class="g-eyes"><ellipse cx="40" cy="50" rx="4.5" ry="6"/><ellipse cx="60" cy="50" rx="4.5" ry="6"/></g>
      <ellipse class="g-mouth" cx="50" cy="67" rx="5" ry="6"/>
      <ellipse class="g-blush" cx="32" cy="61" rx="5" ry="3"/><ellipse class="g-blush" cx="68" cy="61" rx="5" ry="3"/>
    </g>
  </svg>`,

  // 🐢 Paling lama bales: jalan pelan, kepala maju-mundur
  turtle: `
  <svg viewBox="0 0 150 90">
    <ellipse class="t-shadow" cx="72" cy="83" rx="48" ry="5"/>
    <g class="t-walk">
      <rect class="t-leg t-leg-1" x="40" y="56" width="13" height="22" rx="6"/>
      <rect class="t-leg t-leg-2" x="88" y="56" width="13" height="22" rx="6"/>
      <g class="t-head">
        <path class="t-skin" d="M106 54 Q118 34 134 42 Q144 52 134 60 Q120 66 106 62 Z"/>
        <circle class="t-eye" cx="128" cy="47" r="3.2"/>
        <path class="t-smile" d="M125 55 Q131 59 137 54"/>
      </g>
      <path class="t-skin" d="M28 58 L14 64 L28 66 Z"/>
      <path class="t-shell" d="M24 62 C24 30 48 16 70 16 C94 16 116 32 116 62 Z"/>
      <path class="t-pattern" d="M44 60 L52 38 L70 30 L88 38 L96 60 M52 38 L70 47 L88 38 M70 47 L70 60"/>
      <rect class="t-rim" x="20" y="57" width="100" height="9" rx="4.5"/>
    </g>
  </svg>`,

  // ⚡ Paling cepet bales: petir menyambar + percikan
  bolt: `
  <svg viewBox="0 0 90 120">
    <g class="z-sparks"><path d="M8 30 L22 37"/><path d="M82 22 L68 31"/><path d="M6 84 L20 77"/><path d="M84 90 L70 82"/></g>
    <path class="z-bolt" d="M54 6 L18 66 L42 66 L32 114 L74 46 L50 46 L64 6 Z"/>
  </svg>`,

  // ⏳ Rekor terlama: pasir turun, lalu jam pasir dibalik
  hourglass: `
  <svg viewBox="0 0 80 120">
    <g class="h-flip">
      <path class="h-glass" d="M18 16 C18 44 36 52 36 60 C36 68 18 76 18 104 L62 104 C62 76 44 68 44 60 C44 52 62 44 62 16 Z"/>
      <path class="h-sand h-sand-top" d="M24 22 L56 22 C56 40 42 50 40 57 C38 50 24 40 24 22 Z"/>
      <path class="h-sand h-sand-bot" d="M22 102 C24 86 34 80 40 76 C46 80 56 86 58 102 Z"/>
      <line class="h-stream" x1="40" y1="58" x2="40" y2="100"/>
      <rect class="h-cap" x="8" y="6" width="64" height="11" rx="4"/>
      <rect class="h-cap" x="8" y="103" width="64" height="11" rx="4"/>
    </g>
  </svg>`,

  // 👑 Si paling cerewet: mahkota bergoyang + kilau
  crown: `
  <svg viewBox="0 0 110 80">
    <g class="c-crown">
      <path class="c-gold" d="M14 68 L8 24 L32 44 L55 12 L78 44 L102 24 L96 68 Z"/>
      <rect class="c-band" x="13" y="58" width="84" height="13" rx="3"/>
      <circle class="c-gem" cx="55" cy="47" r="6"/>
      <circle class="c-gem c-gem-b" cx="33" cy="53" r="4"/><circle class="c-gem c-gem-b" cx="77" cy="53" r="4"/>
      <circle class="c-tip" cx="8" cy="24" r="4.5"/><circle class="c-tip" cx="55" cy="12" r="4.5"/><circle class="c-tip" cx="102" cy="24" r="4.5"/>
    </g>
    <path class="c-star c-star-1" d="M100 0 l2.6 6.4 6.4 2.6 -6.4 2.6 -2.6 6.4 -2.6 -6.4 -6.4 -2.6 6.4 -2.6z"/>
    <path class="c-star c-star-2" d="M9 0 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z"/>
  </svg>`,

  // 🌙 Tim begadang: bulan ngantuk + zzz
  moon: `
  <svg viewBox="0 0 120 110">
    <defs><mask id="moon-cut"><rect width="120" height="110" fill="#fff"/><circle cx="70" cy="40" r="32" fill="#000"/></mask></defs>
    <g class="mo-body">
      <circle class="mo" cx="50" cy="58" r="40" mask="url(#moon-cut)"/>
      <path class="mo-face" d="M26 58 Q31 63 36 58"/>
      <path class="mo-face" d="M30 74 Q36 79 43 74"/>
      <ellipse class="mo-blush" cx="24" cy="68" rx="4" ry="2.5"/>
    </g>
    <text class="z z1" x="76" y="70">z</text><text class="z z2" x="88" y="56">z</text><text class="z z3" x="100" y="40">Z</text>
  </svg>`,

  // ☀️ Pagi / siang / sore: matahari tersenyum, sinar berputar
  sun: `
  <svg viewBox="0 0 120 120">
    <g class="su-rays">${Array.from({ length: 12 }, (_, i) => `<rect x="56.5" y="2" width="7" height="18" rx="3.5" transform="rotate(${i * 30} 60 60)"/>`).join('')}</g>
    <g class="su-core">
      <circle class="su-disc" cx="60" cy="60" r="31"/>
      <circle class="su-eye" cx="50" cy="55" r="3.4"/><circle class="su-eye" cx="70" cy="55" r="3.4"/>
      <path class="su-smile" d="M47 67 Q60 79 73 67"/>
      <ellipse class="su-blush" cx="42" cy="64" rx="5" ry="3"/><ellipse class="su-blush" cx="78" cy="64" rx="5" ry="3"/>
    </g>
  </svg>`,

  // 🍜 Tim istirahat siang: mangkuk mi beruap, sumpit angkat mi
  noodle: `
  <svg viewBox="0 0 120 110">
    <g class="n-steam"><path d="M40 30 q-6 -8 0 -16 q6 -8 0 -14"/><path d="M60 26 q-6 -8 0 -16 q6 -8 0 -14"/><path d="M80 30 q-6 -8 0 -16 q6 -8 0 -14"/></g>
    <g class="n-sticks">
      <path class="n-noodle" d="M66 52 q-4 -10 2 -20 M72 52 q4 -10 -1 -20 M69 52 q0 -10 1 -20"/>
      <path class="n-stick" d="M60 34 L104 4"/><path class="n-stick" d="M64 38 L110 14"/>
    </g>
    <ellipse class="n-soup" cx="60" cy="54" rx="46" ry="9"/>
    <path class="n-noodle" d="M24 54 q6 -5 12 0 t12 0 t12 0 t12 0 t12 0 t12 0"/>
    <circle class="n-egg" cx="44" cy="52" r="7"/><circle class="n-yolk" cx="44" cy="52" r="3.4"/>
    <path class="n-bowl" d="M12 56 H108 C108 86 88 102 60 102 C32 102 12 86 12 56 Z"/>
    <path class="n-band" d="M18 72 H102"/>
    <circle class="n-eye" cx="48" cy="82" r="3"/><circle class="n-eye" cx="72" cy="82" r="3"/>
    <path class="n-smile" d="M54 89 Q60 94 66 89"/>
  </svg>`,

  // 🚌 Geng pulang kerja: bus melaju, roda berputar
  bus: `
  <svg viewBox="0 0 170 100">
    <g class="bs-speed"><path d="M4 40 H22"/><path d="M0 54 H16"/><path d="M6 68 H24"/></g>
    <path class="bs-road" d="M10 96 H170"/>
    <g class="bs-body">
      <rect class="bs-shell" x="28" y="18" width="134" height="60" rx="12"/>
      <rect class="bs-win" x="38" y="27" width="22" height="20" rx="4"/><rect class="bs-win" x="66" y="27" width="22" height="20" rx="4"/>
      <rect class="bs-win" x="94" y="27" width="22" height="20" rx="4"/><rect class="bs-win" x="122" y="27" width="30" height="26" rx="4"/>
      <rect class="bs-door" x="122" y="56" width="16" height="20" rx="2"/>
      <path class="bs-stripe" d="M28 58 H120"/>
      <circle class="bs-light" cx="157" cy="66" r="4"/>
    </g>
    <g class="bs-wheel bs-wheel-1"><circle cx="56" cy="80" r="11"/><path d="M56 71 V89 M47 80 H65"/></g>
    <g class="bs-wheel bs-wheel-2"><circle cx="134" cy="80" r="11"/><path d="M134 71 V89 M125 80 H143"/></g>
  </svg>`,

  // 🦇 Kalong sejati: kelelawar mengepak
  bat: `
  <svg viewBox="0 0 160 90">
    <g class="b-bob">
      <path class="b-wing b-wing-l" d="M70 44 C56 22 30 18 8 30 C20 34 22 42 18 50 C30 44 38 50 40 58 C50 50 60 52 70 54 Z"/>
      <path class="b-wing b-wing-r" d="M90 44 C104 22 130 18 152 30 C140 34 138 42 142 50 C130 44 122 50 120 58 C110 50 100 52 90 54 Z"/>
      <path class="b-body" d="M70 37 L71 22 L77 31 L83 31 L89 22 L90 37 C94 44 94 58 80 68 C66 58 66 44 70 37 Z"/>
      <circle class="b-eye" cx="75" cy="43" r="2.6"/><circle class="b-eye" cx="85" cy="43" r="2.6"/>
      <path class="b-fang" d="M76 53 l2 4 2 -4 M80 53 l2 4 2 -4"/>
    </g>
  </svg>`,
};

const mascot = (name, cls = '') => MASCOTS[name] ? `<div class="mascot m-${name} ${cls}" aria-hidden="true">${MASCOTS[name]}</div>` : '';
