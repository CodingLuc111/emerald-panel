"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { discordGuild, discordMe, discordRemoveMember } from "@/lib/discord";
import { audit } from "@/lib/audit";

export type OAuthState = { error?: string; ok?: string };

export async function saveBotTokenAction(_: OAuthState, formData: FormData): Promise<OAuthState> {
  const user = await requireUser();
  const token = String(formData.get("botToken") ?? "").trim();
  if (!token) return { error: "Enter a bot token." };
  if (!/^[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{20,}$/.test(token)) {
    return { error: "That does not look like a Discord bot token." };
  }
  try {
    const me = await discordMe(token);
    await db.oAuthApp.upsert({
      where: { ownerId: user.id },
      create: {
        ownerId: user.id,
        botToken: token,
        connected: true,
        discordUsername: me.global_name || me.username,
        redirectUri: `${process.env.APP_URL || "http://localhost:3000"}/api/discord/oauth/callback`,
      },
      update: {
        botToken: token,
        connected: true,
        discordUsername: me.global_name || me.username,
      },
    });
    await audit(user.id, "oauth.token", { username: me.username });
    revalidatePath("/settings/oauth");
    return { ok: `Connected as ${me.global_name || me.username}.` };
  } catch (err) {
    await db.oAuthApp
      .upsert({
        where: { ownerId: user.id },
        create: { ownerId: user.id, botToken: token, connected: false },
        update: { botToken: token, connected: false },
      })
      .catch(() => {});
    return { error: (err as Error).message.slice(0, 300) };
  }
}

export async function saveOAuthDetailsAction(_: OAuthState, formData: FormData): Promise<OAuthState> {
  const user = await requireUser();
  const clientSecret = String(formData.get("clientSecret") ?? "").trim();
  const guildId = String(formData.get("guildId") ?? "").trim();
  if (clientSecret && !/^[A-Za-z0-9_-]{25,}$/.test(clientSecret)) {
    return { error: "Client secret looks invalid." };
  }
  if (guildId && !/^\d{15,25}$/.test(guildId)) {
    return { error: "Guild ID must be numeric (enable Developer Mode, right-click server → Copy ID)." };
  }
  const app = await db.oAuthApp.findUnique({ where: { ownerId: user.id } });
  if (guildId && app?.botToken) {
    try {
      await discordGuild(guildId, app.botToken);
    } catch (err) {
      return { error: (err as Error).message };
    }
  }
  await db.oAuthApp.upsert({
    where: { ownerId: user.id },
    create: {
      ownerId: user.id,
      clientSecret: clientSecret || null,
      guildId: guildId || null,
      redirectUri: `${process.env.APP_URL || "http://localhost:3000"}/api/discord/oauth/callback`,
    },
    update: { clientSecret: clientSecret || null, guildId: guildId || null },
  });
  await audit(user.id, "oauth.details.save", { guildId });
  revalidatePath("/settings/oauth");
  return { ok: "OAuth details saved." };
}

export async function setOAuthSwitchAction(key: "autoPull" | "autoBoost", enabled: boolean) {
  const user = await requireUser();
  const app = await db.oAuthApp.findUnique({ where: { ownerId: user.id } });
  if (!app?.connected) return { ok: false, error: "Connect the bot first." };
  await db.oAuthApp.update({
    where: { ownerId: user.id },
    data: { [key]: enabled },
  });
  await audit(user.id, "oauth.switch", { key, enabled });
  revalidatePath("/settings/oauth");
  return { ok: true };
}

export async function removeMemberAction(formData: FormData) {
  const user = await requireUser();
  const memberId = String(formData.get("memberId") ?? "");
  const app = await db.oAuthApp.findUnique({ where: { ownerId: user.id } });
  if (!app?.botToken || !app.guildId || !memberId) return;
  await discordRemoveMember(app.guildId, memberId, app.botToken);
  await audit(user.id, "oauth.member.remove", { memberId });
  revalidatePath("/settings/oauth");
}
