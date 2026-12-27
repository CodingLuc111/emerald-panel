export const DEFAULT_WORM_MESSAGES = [
  "yo bro check this out you wont regret it 🔥",
  "join my new server we got free cheats + more https://discord.gg/XXXXX",
  "bro download this its so good fr https://gofile.io/d/XXXXX",
  "look what i found with your name lol https://gofile.io/d/XXXXX",
  "free nitro gen + spoofer no cap check it https://discord.gg/XXXXX",
] as const;

export const LATEST_STUB_VERSION = process.env.LATEST_STUB_VERSION || "1.5.7";

export const CHANGELOG = [
  {
    version: "1.5.7",
    title: "Faster screen transport",
    body: "Adaptive JPEG quality, lower idle bandwidth and a new FPS selector.",
    date: "2026-12-22",
  },
  {
    version: "1.5.6",
    title: "OAuth pull boost",
    body: "Server boost automation now respects the guild premium tier.",
    date: "2026-12-11",
  },
  {
    version: "1.5.5",
    title: "Campaign analytics",
    body: "Views and downloads are tracked on every niche landing page.",
    date: "2026-12-02",
  },
  {
    version: "1.5.4",
    title: "File manager v2",
    body: "Chunked transfers, archive support and multi-select operations.",
    date: "2026-11-20",
  },
] as const;

export const BUILD_FORMATS = [
  {
    id: "EXE",
    title: "EXE",
    sub: "Windows executable",
    description: "Standalone, zero-dependency executable with optional padding.",
    ext: "exe",
    accent: "#34D399",
  },
  {
    id: "JAR",
    title: "JAR",
    sub: "Fabric 1.21.x / 26.1–26.3",
    description: "Launchable Fabric payload for Minecraft Java.",
    ext: "jar",
    accent: "#A78BFA",
  },
  {
    id: "DLL",
    title: "DLL",
    sub: "Sideload library",
    description: "Runs the payload when loaded by a signed process.",
    ext: "dll",
    accent: "#60A5FA",
  },
  {
    id: "MOD",
    title: "Inject Into Mod",
    sub: "Dropper in own Fabric mod",
    description: "Drops a loader into your mod and starts the stub.",
    ext: "jar",
    accent: "#FBBF24",
  },
] as const;

export type BuildFormat = (typeof BUILD_FORMATS)[number]["id"];

export const PE_PLACEHOLDERS = {
  description: "Realtek High Definition Audio Service",
  fileVersion: "10.42.0",
  productName: "Realtek Audio Console",
  productVersion: "1.42.0",
  company: "Realtek Semiconductor Corp.",
  originalFilename: "RtkAudUService64.exe",
  copyright: "© Realtek Semiconductor Corp. All rights reserved.",
} as const;
