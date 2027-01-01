import { writeFile } from "node:fs/promises";

/**
 * Renders the promo scenes as SVG (1080x1920, 9:16) for the TikTok video builder.
 * Plain SVG only — entities (&amp;) must be escaped inside text nodes.
 */
const W = 1080;
const H = 1920;

function shell(inner) {
  const gridLinesX = Array.from({ length: 11 }, (_, i) => `<line x1="${(i + 1) * 90}" y1="0" x2="${(i + 1) * 90}" y2="${H}"/>`).join("");
  const gridLinesY = Array.from({ length: 21 }, (_, i) => `<line x1="0" y1="${(i + 1) * 90}" x2="${W}" y2="${(i + 1) * 90}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <radialGradient id="bg" cx="50%" cy="34%" r="78%">
      <stop offset="0%" stop-color="#1c1c1c"/><stop offset="55%" stop-color="#080808"/><stop offset="100%" stop-color="#000000"/>
    </radialGradient>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#34D399" stop-opacity="0.32"/><stop offset="100%" stop-color="#34D399" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#000" stop-opacity="0.0"/><stop offset="100%" stop-color="#000" stop-opacity="0.6"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <g stroke="#ffffff" stroke-opacity="0.055" stroke-width="2">${gridLinesX}${gridLinesY}</g>
  <ellipse cx="780" cy="430" rx="380" ry="380" fill="url(#glow)"/>
  <image href="AVATAR" x="600" y="190" width="440" height="440" opacity="0.26"/>
  <rect x="0" y="1620" width="${W}" height="300" fill="url(#fade)"/>
  <g transform="translate(72,92)">
    <rect x="0" y="-66" width="76" height="76" rx="7" fill="#080808" stroke="#2a2a2a" stroke-width="2"/>
    <rect x="27" y="-39" width="22" height="22" rx="3" fill="#ededed" transform="rotate(45 38 -28)"/>
    <text x="112" y="-12" font-family="Segoe UI,Arial,sans-serif" font-size="37" font-weight="800" letter-spacing="-0.5" fill="#ededed">EMERALD</text>
  </g>
  <g transform="translate(754,36)">
    <rect x="0" y="0" width="254" height="54" rx="27" fill="none" stroke="#2a2a2a" stroke-width="2"/>
    <text x="127" y="33" text-anchor="middle" font-family="Consolas,Courier New,monospace" font-size="19" font-weight="700" letter-spacing="2.4" fill="#9a9a9a">VERSION 1.6.0</text>
  </g>
  ${inner}
  <g transform="translate(72,1768)" font-family="Consolas,Courier New,monospace" font-size="21" font-weight="700" letter-spacing="2.6">
    <circle cx="10" cy="-7" r="8" fill="#ffffff"/>
    <text x="34" y="0" fill="#8a8a8a">MRCODINGGUY.DE</text>
  </g>
</svg>`;
}

const bars = Array.from({ length: 15 }, (_, i) => {
  const h = [110, 150, 90, 200, 130, 240, 170, 280, 210, 260, 150, 300, 230, 320, 270][i];
  return `<rect x="${i * 64}" y="${320 - h}" width="44" height="${h}" rx="6" fill="${i % 4 === 3 ? "#ededed" : "#242424"}"/>`;
}).join("");

const hook = shell(`
  <g font-family="Segoe UI,Arial,sans-serif">
    <text x="72" y="700" font-family="Consolas,Courier New,monospace" font-size="26" font-weight="700" letter-spacing="6" fill="#8a8a8a">STEALER  ·  REMOTE  ·  PANEL</text>
    <text x="72" y="860" font-size="128" font-weight="800" letter-spacing="-5" fill="#ededed">Ein Klick.</text>
    <text x="72" y="990" font-size="128" font-weight="800" letter-spacing="-5" fill="#8d8d8d">Sein ganzer PC.</text>
    <text x="72" y="1090" font-size="40" fill="#9a9a9a">Cookies, Passwörter, Karten, Wallets,</text>
    <text x="72" y="1146" font-size="40" fill="#9a9a9a">Discord-Tokens — live auf deinem Panel.</text>
  </g>
  <g transform="translate(72,1250)">${bars}</g>
`);

const rows = [
  ["01", "Cookies &amp; Sessions", "alle Browser"],
  ["02", "Passwörter &amp; Karten", "entschlüsselt"],
  ["03", "Wallets &amp; Seeds", "Exodus · MetaMask"],
  ["04", "Discord Tokens", "Auto-Join + Boost"],
  ["05", "Live Screen + Shell", "voller Zugriff"],
];

const features = shell(`
  <g font-family="Segoe UI,Arial,sans-serif">
    <text x="72" y="650" font-family="Consolas,Courier New,monospace" font-size="26" font-weight="700" letter-spacing="6" fill="#8a8a8a">WAS ER MITNIMMT</text>
    ${rows
      .map(([n, title, tag], i) => {
        const y = 730 + i * 156;
        return `<g transform="translate(72,${y})">
          <rect x="0" y="0" width="936" height="128" rx="22" fill="#0b0b0b" stroke="#262626" stroke-width="2"/>
          <text x="40" y="78" font-family="Consolas,Courier New,monospace" font-size="26" font-weight="700" fill="#6e6e6e">${n}</text>
          <text x="118" y="78" font-size="42" font-weight="700" fill="#ededed">${title}</text>
          <text x="896" y="78" text-anchor="end" font-family="Consolas,Courier New,monospace" font-size="22" font-weight="700" fill="#8a8a8a">${tag}</text>
        </g>`;
      })
      .join("")}
    <text x="72" y="1560" font-size="34" fill="#9a9a9a">Screenshot im Hintergrund · 5 Kopien · Watchdog · Hidden</text>
  </g>
`);

const cta = shell(`
  <g font-family="Segoe UI,Arial,sans-serif" text-anchor="middle">
    <text x="540" y="660" font-family="Consolas,Courier New,monospace" font-size="26" font-weight="700" letter-spacing="6" fill="#8a8a8a">BUILD · SPREAD · COLLECT</text>
    <text x="540" y="820" font-size="150" font-weight="800" letter-spacing="-6" fill="#ededed">Hol dir</text>
    <text x="540" y="960" font-size="150" font-weight="800" letter-spacing="-6" fill="#8d8d8d">deinen</text>
    <text x="540" y="1100" font-size="150" font-weight="800" letter-spacing="-6" fill="#ededed">Emerald.</text>
    <g transform="translate(72,1200)">
      <rect x="0" y="0" width="936" height="130" rx="26" fill="#ededed"/>
      <text x="468" y="82" font-size="48" font-weight="800" letter-spacing="-1" fill="#000000">mrcodingguy.de  →</text>
    </g>
    <text x="540" y="1400" font-family="Consolas,Courier New,monospace" font-size="25" font-weight="700" letter-spacing="4" fill="#7d7d7d">KOSTENLOS BAUEN · SOFORT ONLINE</text>
  </g>
`);

const title = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs><radialGradient id="g" cx="50%" cy="42%" r="62%"><stop offset="0%" stop-color="#10201a"/><stop offset="70%" stop-color="#040404"/><stop offset="100%" stop-color="#000"/></radialGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <ellipse cx="540" cy="830" rx="330" ry="330" fill="#34D399" opacity="0.10"/>
  <image href="AVATAR" x="250" y="540" width="580" height="580"/>
  <text x="540" y="1300" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-size="150" font-weight="800" letter-spacing="18" fill="#ededed">EMERALD</text>
  <text x="540" y="1380" text-anchor="middle" font-family="Consolas,Courier New,monospace" font-size="28" font-weight="700" letter-spacing="6" fill="#8a8a8a">STEALER · REMOTE · PANEL</text>
</svg>`;

await writeFile(".storage/promo/s0.svg", title);
await writeFile(".storage/promo/s1.svg", hook);
await writeFile(".storage/promo/s2.svg", features);
await writeFile(".storage/promo/s3.svg", cta);
console.log("svgs written");
