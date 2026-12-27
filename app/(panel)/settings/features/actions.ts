"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { ALL_FEATURE_KEYS, FEATURES } from "@/lib/features";
import { BROWSERS, defaultBrowserConfig, type BrowserConfig } from "@/lib/browsers";
import { audit } from "@/lib/audit";

const BROWSER_FLAG = "browser_extraction";

export async function toggleFeature(key: string, enabled: boolean) {
  const user = await requireUser();
  if (!ALL_FEATURE_KEYS.includes(key)) return { ok: false, error: "Unknown feature" };
  await db.featureFlag.upsert({
    where: { ownerId_key: { ownerId: user.id, key } },
    create: { ownerId: user.id, key, enabled },
    update: { enabled },
  });
  await audit(user.id, "feature.toggle", { key, enabled });
  revalidatePath("/settings/features");
  return { ok: true };
}

export async function updateFeatureConfig(
  key: string,
  patch: { options?: Record<string, boolean> },
) {
  const user = await requireUser();
  const def = FEATURES.find((f) => f.key === key);
  if (!def) return { ok: false, error: "Unknown feature" };
  const flag = await db.featureFlag.findUnique({
    where: { ownerId_key: { ownerId: user.id, key } },
  });
  const current = (flag?.config ?? {}) as { options?: Record<string, boolean> };
  const next = { options: { ...(current.options ?? {}), ...(patch.options ?? {}) } };
  await db.featureFlag.upsert({
    where: { ownerId_key: { ownerId: user.id, key } },
    create: { ownerId: user.id, key, enabled: def.defaultEnabled, config: next },
    update: { config: next },
  });
  revalidatePath("/settings/features");
  return { ok: true };
}

export async function bulkFeatures(keys: string[], enabled: boolean) {
  const user = await requireUser();
  const valid = keys.filter((k) => ALL_FEATURE_KEYS.includes(k));
  await db.$transaction(
    valid.map((key) =>
      db.featureFlag.upsert({
        where: { ownerId_key: { ownerId: user.id, key } },
        create: { ownerId: user.id, key, enabled },
        update: { enabled },
      }),
    ),
  );
  await audit(user.id, "feature.bulk", { count: valid.length, enabled });
  revalidatePath("/settings/features");
  return { ok: true };
}

async function readBrowserConfig(userId: string): Promise<BrowserConfig> {
  const flag = await db.featureFlag.findUnique({
    where: { ownerId_key: { ownerId: userId, key: BROWSER_FLAG } },
  });
  const fallback = defaultBrowserConfig();
  const raw = (flag?.config ?? {}) as Partial<BrowserConfig>;
  return {
    browsers: Array.isArray(raw.browsers) ? raw.browsers : fallback.browsers,
    dataTypes: raw.dataTypes && typeof raw.dataTypes === "object" ? raw.dataTypes : fallback.dataTypes,
  };
}

async function writeBrowserConfig(userId: string, config: BrowserConfig) {
  await db.featureFlag.upsert({
    where: { ownerId_key: { ownerId: userId, key: BROWSER_FLAG } },
    create: { ownerId: userId, key: BROWSER_FLAG, enabled: true, config },
    update: { config },
  });
}

export async function toggleBrowser(browser: string, enabled: boolean) {
  const user = await requireUser();
  if (!BROWSERS.some((b) => b.key === browser)) return { ok: false };
  const config = await readBrowserConfig(user.id);
  const set = new Set(config.browsers);
  if (enabled) set.add(browser);
  else set.delete(browser);
  config.browsers = [...set];
  await writeBrowserConfig(user.id, config);
  revalidatePath("/settings/features");
  return { ok: true };
}

export async function toggleBrowserData(browser: string, type: string, enabled: boolean) {
  const user = await requireUser();
  const def = BROWSERS.find((b) => b.key === browser);
  if (!def || !def.types.some((t) => t.key === type)) return { ok: false };
  const config = await readBrowserConfig(user.id);
  const current = new Set(config.dataTypes[browser] ?? []);
  if (enabled) current.add(type);
  else current.delete(type);
  config.dataTypes = { ...config.dataTypes, [browser]: [...current] };
  await writeBrowserConfig(user.id, config);
  revalidatePath("/settings/features");
  return { ok: true };
}

export async function bulkBrowsers(enabled: boolean) {
  const user = await requireUser();
  const config = await readBrowserConfig(user.id);
  config.browsers = enabled ? BROWSERS.map((b) => b.key) : [];
  await writeBrowserConfig(user.id, config);
  revalidatePath("/settings/features");
  return { ok: true };
}

export async function saveBrowserConfig(config: BrowserConfig) {
  const parsed = z
    .object({
      browsers: z.array(z.string()),
      dataTypes: z.record(z.string(), z.array(z.string())),
    })
    .safeParse(config);
  if (!parsed.success) return { ok: false };
  const user = await requireUser();
  await writeBrowserConfig(user.id, parsed.data);
  revalidatePath("/settings/features");
  return { ok: true };
}
