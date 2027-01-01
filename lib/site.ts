import { db as prisma } from "@/lib/db";

export const SITE_KEYS = {
  headline: "headline",
  subline: "subline",
  eyebrow: "eyebrow",
  publicBuildId: "publicBuildId",
  signupOpen: "signupOpen",
  featureList: "featureList",
  telegramUrl: "telegramUrl",
} as const;

export const SITE_DEFAULTS: Record<string, string> = {
  [SITE_KEYS.eyebrow]: "Free · Windows 10/11 · 38 MB",
  [SITE_KEYS.headline]: "The all-in-one Windows suite that just keeps giving.",
  [SITE_KEYS.subline]:
    "Install once and get a tuned system, cleaner audio, unlocked overlays and a private archive. No account needed to download.",
  [SITE_KEYS.signupOpen]: "true",
  [SITE_KEYS.telegramUrl]: "https://t.me/mrcodingguy",
  [SITE_KEYS.featureList]: JSON.stringify([
    "One-click installer, no runtime required",
    "FPS, latency and timer-resolution tuning",
    "Unlocked overlay + audio profiles",
    "Automatic updates and rollback",
  ]),
};

export async function getSiteConfig(): Promise<Record<string, string>> {
  const rows = await prisma.siteConfig.findMany();
  const map: Record<string, string> = { ...SITE_DEFAULTS };
  for (const row of rows) map[row.key] = row.value;
  return map;
}

export async function setSiteConfig(key: string, value: string) {
  await prisma.siteConfig.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  });
}

export function siteFeatures(raw: string): string[] {
  try {
    const list = JSON.parse(raw);
    if (Array.isArray(list)) return list.map(String).filter(Boolean).slice(0, 8);
  } catch {
    // ignore malformed values
  }
  return [];
}
