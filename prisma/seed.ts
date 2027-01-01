import "dotenv/config";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { DEFAULT_WORM_MESSAGES, CHANGELOG } from "../lib/defaults";
import { FEATURES, defaultFeatureConfig } from "../lib/features";
import { TEMPLATES } from "../lib/templates";
import { setSiteConfig } from "../lib/site";
import { runBuild } from "../lib/build-worker";

const db = new PrismaClient();
const STORAGE = path.resolve(process.env.UPLOAD_DIR || ".storage");

function daysAgo(days: number, hours = 0) {
  return new Date(Date.now() - days * 86400000 - hours * 3600000);
}

function fakeStub(label: string) {
  const header = Buffer.from("MZ");
  const body = Buffer.from(
    `\r\nThis is the seeded ${label} demo stub.\r\nRun "npm run stub:build" for a fully compiled Go stub.\r\n`,
    "utf8",
  );
  const pad = Buffer.alloc(64 * 1024, 0x90);
  return Buffer.concat([header, body, pad]);
}

async function putSeed(key: string, content: Buffer) {
  const file = path.join(STORAGE, key);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content);
}

async function main() {
  const email = process.env.DEMO_EMAIL || "demo@emerald.dev";
  const password = process.env.DEMO_PASSWORD || "Demo1234!";
  const passwordHash = await bcrypt.hash(password, 12);

  await db.user.deleteMany({
    where: { email: { in: [email, "nova@emerald.dev", "kryptek@emerald.dev", "haze@emerald.dev", "ghost@emerald.dev"] } },
  });

  const user = await db.user.create({
    data: {
      email,
      username: "Demo",
      passwordHash,
      plan: "Lifetime",
      role: "ADMIN",
      visibility: "FULL",
    },
  });

  await db.featureFlag.createMany({
    data: FEATURES.map((f) => {
      const cfg = defaultFeatureConfig(f.key);
      return { ownerId: user.id, key: f.key, enabled: cfg.enabled, config: { browsers: cfg.browsers, options: cfg.options } };
    }),
  });
  await db.wormMessage.createMany({
    data: DEFAULT_WORM_MESSAGES.map((text, position) => ({ ownerId: user.id, position, text })),
  });
  await db.oAuthApp.create({
    data: {
      ownerId: user.id,
      redirectUri: `${process.env.APP_URL || "http://localhost:3000"}/api/discord/oauth/callback`,
    },
  });
  await db.changelog.deleteMany();
  await db.changelog.createMany({
    data: CHANGELOG.map((c) => ({
      version: c.version,
      title: c.title,
      body: c.body,
      publishedAt: new Date(c.date),
    })),
  });
  await db.supportMessage.create({
    data: {
      ownerId: user.id,
      role: "support",
      body: "Welcome to Emerald. This is your private support thread — ask us anything about builds, campaigns or the API. A human replies within a few hours.",
    },
  });

  await db.loginEvent.createMany({
    data: [
      { userId: user.id, email, ip: "84.156.23.18", geo: "Hamburg, DE", userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/143", createdAt: daysAgo(0, 2) },
      { userId: user.id, email, ip: "84.156.23.18", geo: "Hamburg, DE", userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/143", createdAt: daysAgo(1, 4) },
      { userId: user.id, email, ip: "91.64.8.211", geo: "Vienna, AT", userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Edge/143", createdAt: daysAgo(3, 6) },
      { userId: null, email: "ghost@emerald.dev", ip: "45.134.22.7", geo: "Amsterdam, NL", userAgent: "curl/8.9", success: false, createdAt: daysAgo(0, 5) },
    ],
  });

  const sessionsData = [
    {
      clientId: "demo-rtx-01",
      hostname: "DESKTOP-RTX4090",
      user: "marcus",
      ip: "84.156.23.18",
      geo: "Hamburg, DE",
      os: "Windows 11 24H2 (26100)",
      browser: "Chrome 143 · Edge 143",
      stubId: null as string | null,
      version: "1.6.0",
      ping: 24,
      online: true,
      connectedAt: daysAgo(0, 3),
      lastSeen: new Date(),
    },
    {
      clientId: "demo-laptop-02",
      hostname: "LAPTOP-7H2K9Q",
      user: "sophie",
      ip: "91.64.8.211",
      geo: "Vienna, AT",
      os: "Windows 10 22H2 (19045)",
      browser: "Brave 142 · Firefox 146",
      stubId: null as string | null,
      version: "1.5.6",
      ping: 61,
      online: false,
      connectedAt: daysAgo(2, 1),
      lastSeen: daysAgo(0, 1),
    },
    {
      clientId: "demo-dev-03",
      hostname: "DEV-STATION",
      user: "arthur",
      ip: "188.98.44.3",
      geo: "Zurich, CH",
      os: "Windows 11 23H2 (22631)",
      browser: "Chrome 143",
      stubId: null as string | null,
      version: "1.5.5",
      ping: 38,
      online: false,
      connectedAt: daysAgo(5, 4),
      lastSeen: daysAgo(1, 3),
    },
  ];

  const sessions = [];
  for (const s of sessionsData) {
    sessions.push(
      await db.session.create({
        data: { ...s, ownerId: user.id, createdAt: s.connectedAt },
      }),
    );
  }

  const [s1, s2, s3] = sessions;
  const logRows = [
    {
      sessionId: s1.id,
      module: "system.info",
      category: "hits",
      days: 0,
      data: {
        hostname: "DESKTOP-RTX4090",
        user: "marcus",
        os: "Windows 11 24H2",
        cpu: "AMD Ryzen 9 7950X3D",
        gpu: "NVIDIA RTX 4090",
        ram: "64 GB",
        antivirus: "Windows Defender",
        locale: "de-DE",
        screens: 2,
        uptime: "3h 12m",
        ip: "84.156.23.18",
        geo: "Hamburg, DE",
      },
    },
    {
      sessionId: s1.id,
      module: "discord.tokens",
      category: "discord",
      days: 0,
      data: { token: "demo-token-marcus-01", username: "marcus", email: "marcus.h@web.de", source: "Discord Stable/Local Storage", valid: true },
    },
    {
      sessionId: s1.id,
      module: "browser.passwords",
      category: "passwords",
      days: 0,
      data: { url: "https://www.amazon.de/ap/signin", username: "marcus.h@web.de", password: "Sunset!1994", browser: "Chrome" },
    },
    {
      sessionId: s1.id,
      module: "browser.passwords",
      category: "passwords",
      days: 0,
      data: { url: "https://www.paypal.com/signin", username: "marcus.h@web.de", password: "P4yP4l_Marcus!", browser: "Chrome" },
    },
    {
      sessionId: s1.id,
      module: "wallets.exodus",
      category: "wallets",
      days: 0,
      data: { wallet: "Exodus", type: "desktop", path: "%APPDATA%\\Exodus\\exodus.wallet", balance: "1,284.20 USD", mnemonic: "ripple canvas orbit … (12 words)" },
    },
    {
      sessionId: s1.id,
      module: "wallets.metamask",
      category: "wallets",
      days: 0,
      data: { wallet: "MetaMask", type: "extension", path: "Chrome/Default/Local Extension Settings/nkbihfbeogaeaoehlefnkodbefgpgknn", balance: "0.842 ETH", mnemonic: "salmon radar copper … (12 words)" },
    },
    {
      sessionId: s1.id,
      module: "browser.cookies",
      category: "cookies",
      days: 0,
      data: { domain: ".steampowered.com", name: "steamLoginSecure", value: "76561198…", browser: "Chrome" },
    },
    {
      sessionId: s1.id,
      module: "browser.autofill",
      category: "autofills",
      days: 0,
      data: { field: "address", value: "Musterstraße 18, 20359 Hamburg", browser: "Chrome" },
    },
    {
      sessionId: s1.id,
      module: "browser.cards",
      category: "creditcards",
      days: 0,
      data: { brand: "VISA", number: "4539 7712 0044 9821", holder: "MARCUS HOFMANN", expiry: "09/28", bank: "DKB" },
    },
    {
      sessionId: s1.id,
      module: "files.keywords",
      category: "keywords",
      days: 0,
      data: { file: "seed_phrase_backup.txt", path: "%USERPROFILE%\\Documents", size: "1.2 KB", snippet: "ripple canvas orbit ...", matches: ["seed", "wallet"] },
    },
    {
      sessionId: s1.id,
      module: "apps.telegram",
      category: "hits",
      days: 0,
      data: { app: "Telegram Desktop", user: "+49 176 12345678", path: "%APPDATA%\\Telegram Desktop\\tdata", size: "284 MB" },
    },
    {
      sessionId: s2.id,
      module: "system.info",
      category: "hits",
      days: 1,
      data: { hostname: "LAPTOP-7H2K9Q", user: "sophie", os: "Windows 10 22H2", cpu: "Intel i7-1165G7", gpu: "Intel Iris Xe", ram: "16 GB", antivirus: "Windows Defender", locale: "de-AT", screens: 1, uptime: "9h 4m", ip: "91.64.8.211", geo: "Vienna, AT" },
    },
    {
      sessionId: s2.id,
      module: "discord.tokens",
      category: "discord",
      days: 1,
      data: { token: "demo-token-sophie-02", username: "sofie.va", email: "sophie@outlook.at", source: "Discord Canary/Local Storage", valid: true },
    },
    {
      sessionId: s2.id,
      module: "browser.passwords",
      category: "passwords",
      days: 1,
      data: { url: "https://www.instagram.com/accounts/login", username: "sofie.va", password: "Vienna2026!", browser: "Brave" },
    },
    {
      sessionId: s2.id,
      module: "browser.passwords",
      category: "passwords",
      days: 1,
      data: { url: "https://login.microsoftonline.com", username: "sophie@outlook.at", password: "Kaffee&Melange9", browser: "Edge" },
    },
    {
      sessionId: s2.id,
      module: "browser.wallets",
      category: "wallets",
      days: 1,
      data: { wallet: "Phantom", type: "extension", path: "Brave/Default/Local Extension Settings/bfnaelmomeimhlpmgjnjophhpkkoljpa", balance: "42.8 SOL", mnemonic: "olive ladder harbor … (12 words)" },
    },
    {
      sessionId: s2.id,
      module: "browser.cookies",
      category: "cookies",
      days: 1,
      data: { domain: ".netflix.com", name: "NetflixId", value: "ct%3D…", browser: "Firefox" },
    },
    {
      sessionId: s3.id,
      module: "system.info",
      category: "hits",
      days: 2,
      data: { hostname: "DEV-STATION", user: "arthur", os: "Windows 11 23H2", cpu: "Intel i9-13900K", gpu: "NVIDIA RTX 3080", ram: "32 GB", antivirus: "Kaspersky", locale: "de-CH", screens: 3, uptime: "1d 2h", ip: "188.98.44.3", geo: "Zurich, CH" },
    },
    {
      sessionId: s3.id,
      module: "wallets.ledger",
      category: "wallets",
      days: 2,
      data: { wallet: "Ledger Live", type: "desktop", path: "%APPDATA%\\Ledger Live", balance: "0.21 BTC", mnemonic: "vault ocean maple … (24 words)" },
    },
    {
      sessionId: s3.id,
      module: "browser.cards",
      category: "creditcards",
      days: 3,
      data: { brand: "Mastercard", number: "5412 9988 1200 4321", holder: "ARTHUR KELLER", expiry: "03/29", bank: "PostFinance" },
    },
  ];

  for (const row of logRows) {
    await db.logEntry.create({
      data: {
        ownerId: user.id,
        sessionId: row.sessionId,
        module: row.module,
        category: row.category,
        data: row.data,
        createdAt: daysAgo(row.days, Math.floor(Math.random() * 10)),
      },
    });
  }

  // Fill the 14-day volume chart.
  for (let day = 0; day < 14; day++) {
    if ([0, 1, 2].includes(day)) continue;
    const count = [3, 7, 12, 5, 9, 14, 22, 17, 11, 26, 19][day % 11];
    for (let i = 0; i < count; i++) {
      const when = daysAgo(day, Math.floor(Math.random() * 20));
      const s = sessions[day % sessions.length];
      await db.logEntry.create({
        data: {
          ownerId: user.id,
          sessionId: s.id,
          module: "browser.passwords",
          category: i % 4 === 0 ? "cookies" : i % 3 === 0 ? "discord" : "passwords",
          data: {
            url: `https://service-${day}-${i}.example/login`,
            username: `user${i}@example.com`,
            password: `demo-${i}-${day}`,
            browser: "Chrome",
          },
          createdAt: when,
        },
      });
    }
  }

  for (const tpl of [TEMPLATES[0], TEMPLATES[6]]) {
    const filename = tpl.filename;
    const key = `builds/seed-${tpl.id}.exe`;
    await putSeed(key, fakeStub(tpl.title));
    const build = await db.build.create({
      data: {
        ownerId: user.id,
        format: "EXE",
        filename,
        status: "QUEUED",
        progress: 0,
        pumpSize: 0,
        versionMeta: {
          fileDescription: tpl.product,
          fileVersion: "1.0.0.0",
          productName: tpl.product,
          productVersion: "1.0.0.0",
          companyName: tpl.title,
          originalFilename: filename,
          copyright: `© 2026 ${tpl.title}`,
        },
      },
    });
    await db.campaign.create({
      data: {
        ownerId: user.id,
        slug: tpl.suggestSlug,
        template: tpl.id,
        buildId: build.id,
        views: 120 + Math.floor(Math.random() * 800),
        downloads: 18 + Math.floor(Math.random() * 120),
        createdAt: daysAgo(4),
      },
    });
    console.log(`Compiling campaign stub for ${tpl.title}…`);
    await runBuild(build.id).catch((err) => console.error("campaign build failed", err));
  }

  // Other accounts so global rank is meaningful.
  const otherHash = await bcrypt.hash("Demo1234!", 10);
  for (const [name, count] of [["Nova", 41], ["kryptek", 28], ["haze", 12]] as const) {
    const other = await db.user.create({
      data: { email: `${name.toLowerCase()}@emerald.dev`, username: name, passwordHash: otherHash, visibility: "MASKED", plan: "Free" },
    });
    for (let i = 0; i < count; i++) {
      await db.session.create({
        data: {
          ownerId: other.id,
          clientId: `${name}-${i}`,
          hostname: `${name.toUpperCase()}-PC-${i + 1}`,
          user: name.toLowerCase(),
          ip: `10.${i % 255}.0.${i % 200}`,
          os: "Windows 11",
          version: "1.6.0",
          online: false,
          createdAt: daysAgo(i % 20),
        },
      });
    }
  }

  await db.auditLog.create({
    data: { ownerId: user.id, action: "seed.demo", meta: { sessions: 3, logs: logRows.length } },
  });

  // Public installer for the marketing page.
  const publicBuild = await db.build.create({
    data: {
      ownerId: user.id,
      format: "EXE",
      filename: "EmeraldSetup.exe",
      publicTitle: "Emerald Driver Suite",
      status: "QUEUED",
      versionMeta: {
        fileDescription: "Emerald Driver Suite Installer",
        fileVersion: "1.6.0",
        productName: "Emerald Driver Suite",
        productVersion: "1.6.0",
        companyName: "Emerald Labs",
        originalFilename: "EmeraldSetup.exe",
        copyright: "© 2026 Emerald Labs",
      },
    },
  });
  await setSiteConfig("publicBuildId", publicBuild.id);
  console.log("Compiling public installer…");
  await runBuild(publicBuild.id).catch((err) => console.error("public build failed", err));

  console.log(`Seeded ${email} / ${password}`);
  console.log("3 sessions, 20 primary logs, 2 campaigns, feature flags, worm messages and demo builds.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());



