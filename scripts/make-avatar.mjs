import sharp from "sharp";

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">
  <defs>
    <radialGradient id="g" cx="50%" cy="38%" r="75%">
      <stop offset="0%" stop-color="#2b2b2b"/>
      <stop offset="55%" stop-color="#0d0d0d"/>
      <stop offset="100%" stop-color="#000000"/>
    </radialGradient>
    <linearGradient id="shine" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
      <stop offset="50%" stop-color="#d9d9d9" stop-opacity="0.75"/>
      <stop offset="100%" stop-color="#8a8a8a" stop-opacity="0.6"/>
    </linearGradient>
    <linearGradient id="glow" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stop-color="#34D399" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="#34D399" stop-opacity="0"/>
    </linearGradient>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="18"/>
    </filter>
  </defs>

  <rect width="1000" height="1000" fill="url(#g)"/>

  <!-- faint grid -->
  <g opacity="0.09" stroke="#ffffff" stroke-width="1">
    ${Array.from({ length: 9 }, (_, i) => `<line x1="${(i + 1) * 100}" y1="0" x2="${(i + 1) * 100}" y2="1000"/>`).join("")}
    ${Array.from({ length: 9 }, (_, i) => `<line x1="0" y1="${(i + 1) * 100}" x2="1000" y2="${(i + 1) * 100}"/>`).join("")}
  </g>

  <!-- emerald aura behind the gem -->
  <ellipse cx="500" cy="560" rx="250" ry="210" fill="url(#glow)" filter="url(#soft)"/>

  <!-- outer ring -->
  <circle cx="500" cy="500" r="356" fill="none" stroke="#ffffff" stroke-opacity="0.10" stroke-width="2"/>
  <circle cx="500" cy="500" r="318" fill="none" stroke="#ffffff" stroke-opacity="0.06" stroke-width="1.5" stroke-dasharray="3 14"/>

  <!-- tall gem: emerald cut -->
  <g transform="translate(500 500)">
    <!-- shadow -->
    <path d="M0 -235 L150 -95 L118 150 L0 235 L-118 150 L-150 -95 Z" fill="#000" opacity="0.55" transform="translate(0 10)" filter="url(#soft)"/>

    <!-- crown (top) -->
    <path d="M0 -235 L150 -95 L70 -95 L0 -165 L-70 -95 L-150 -95 Z" fill="url(#shine)"/>
    <!-- table (middle top) -->
    <path d="M0 -165 L70 -95 L-70 -95 Z" fill="#f4f4f4"/>
    <!-- left top facet -->
    <path d="M-150 -95 L-70 -95 L0 -165 L0 -235 Z" fill="#cfcfcf"/>
    <!-- right top facet -->
    <path d="M150 -95 L70 -95 L0 -165 L0 -235 Z" fill="#ededed"/>

    <!-- body left -->
    <path d="M-150 -95 L-70 -95 L-54 150 L-118 150 Z" fill="#b9b9b9"/>
    <!-- body right -->
    <path d="M150 -95 L70 -95 L54 150 L118 150 Z" fill="#dadada"/>
    <!-- body centre-left -->
    <path d="M-70 -95 L0 -165 L0 235 L-54 150 Z" fill="#9c9c9c"/>
    <!-- body centre-right -->
    <path d="M70 -95 L0 -165 L0 235 L54 150 Z" fill="#c4c4c4"/>

    <!-- pavilion tip -->
    <path d="M-118 150 L0 235 L-54 150 Z" fill="#7d7d7d"/>
    <path d="M118 150 L0 235 L54 150 Z" fill="#a9a9a9"/>

    <!-- emerald core reflection -->
    <path d="M0 -120 L52 -70 L40 70 L0 120 L-40 70 L-52 -70 Z" fill="#34D399" opacity="0.88"/>
    <path d="M0 -120 L52 -70 L40 70 L0 120 Z" fill="#6ee7b7" opacity="0.55"/>
    <path d="M0 -120 L-52 -70 L-40 70 L0 120 Z" fill="#10b981" opacity="0.55"/>
    <path d="M0 -86 L30 -56 L24 50 L0 86 L-24 50 L-30 -56 Z" fill="#eafff6" opacity="0.55"/>

    <!-- rim -->
    <path d="M0 -235 L150 -95 L118 150 L0 235 L-118 150 L-150 -95 Z" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="4" stroke-linejoin="round"/>
    <!-- inner facet lines -->
    <g stroke="#ffffff" stroke-opacity="0.35" stroke-width="2.5" fill="none">
      <path d="M-70 -95 L-54 150"/>
      <path d="M70 -95 L54 150"/>
      <path d="M-150 -95 L150 -95"/>
      <path d="M0 -165 L0 235"/>
    </g>

    <!-- sparkles -->
    <g fill="#ffffff">
      <path d="M-205 -160 l7 20 20 7 -20 7 -7 20 -7 -20 -20 -7 20 -7 z" opacity="0.9"/>
      <path d="M196 -118 l5 14 14 5 -14 5 -5 14 -5 -14 -14 -5 14 -5 z" opacity="0.75"/>
      <path d="M206 160 l4 11 11 4 -11 4 -4 11 -4 -11 -11 -4 11 -4 z" opacity="0.6"/>
    </g>
  </g>
</svg>`;

await sharp(Buffer.from(svg)).png().toFile("public/emerald-avatar.png");
await sharp(Buffer.from(svg)).resize(512, 512).png().toFile("public/emerald-avatar-512.png");
await sharp(Buffer.from(svg)).resize(400, 400).png().toFile("app/icon.png");
console.log("avatar done");
