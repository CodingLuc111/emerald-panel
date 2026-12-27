"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { testWebhook } from "@/lib/notify";
import { audit } from "@/lib/audit";

export type HookState = { error?: string; ok?: string; testing?: boolean };
export type TestState = { error?: string; ok?: string };

export async function saveWebhookAction(
  _: HookState,
  formData: FormData,
): Promise<HookState> {
  const user = await requireUser();
  const type = String(formData.get("type") ?? "");
  if (!["discord", "telegram"].includes(type)) return { error: "Unknown webhook type." };
  const url = String(formData.get("url") ?? "").trim();
  const secret = String(formData.get("secret") ?? "").trim();

  if (!url) return { error: "Enter a URL or token." };
  if (type === "discord" && !/^https:\/\/(discord|discordapp)\.com\/api\/webhooks\/\d+\/[\w-]+/.test(url)) {
    return { error: "Use a valid Discord webhook URL." };
  }
  if (type === "telegram") {
    if (!/^\d{6,12}:[A-Za-z0-9_-]{30,}$/.test(url)) return { error: "That bot token looks invalid." };
    if (!/^-?\d{5,20}$/.test(secret)) return { error: "Enter a numeric Telegram chat ID." };
  }
  if (secret.length > 200 || url.length > 500) return { error: "Value is too long." };

  await db.webhook.upsert({
    where: { ownerId_type: { ownerId: user.id, type } },
    create: { ownerId: user.id, type, url, secret: secret || null },
    update: { url, secret: secret || null, enabled: true },
  });
  await audit(user.id, "webhook.save", { type });
  revalidatePath("/settings/notifications");
  return { ok: type === "discord" ? "Discord webhook saved." : "Telegram configuration saved." };
}

export async function testWebhookAction(type: string): Promise<TestState> {
  const user = await requireUser();
  const hook = await db.webhook.findUnique({ where: { ownerId_type: { ownerId: user.id, type } } });
  if (!hook) return { error: "Save this configuration first." };
  try {
    await testWebhook({ type: hook.type, url: hook.url, secret: hook.secret });
    await audit(user.id, "webhook.test", { type, ok: true });
    return { ok: "Test notification delivered." };
  } catch (err) {
    await audit(user.id, "webhook.test", { type, ok: false });
    return { error: (err as Error).message.slice(0, 400) };
  }
}

export async function deleteWebhookAction(formData: FormData) {
  const user = await requireUser();
  const type = String(formData.get("type") ?? "");
  await db.webhook.deleteMany({ where: { ownerId: user.id, type } });
  revalidatePath("/settings/notifications");
}
