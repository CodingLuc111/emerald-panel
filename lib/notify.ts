import { db } from "@/lib/db";
import { absoluteUrl } from "@/lib/utils";

type SessionInfo = { hostname: string; user: string; ip: string; geo?: string | null };
type LogInfo = { module: string; category: string; data: unknown };

async function postDiscord(url: string, session: SessionInfo, log: LogInfo) {
  await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      username: "Emerald Logs",
      embeds: [
        {
          title: `New ${log.category} hit`,
          color: 0x34d399,
          description: `**${session.hostname}** · ${session.user}\n\`${session.ip}\`${session.geo ? ` · ${session.geo}` : ""}\nModule \`${log.module}\``,
          footer: { text: "Emerald Control Panel" },
          timestamp: new Date().toISOString(),
          url: absoluteUrl("/logs"),
        },
      ],
    }),
  });
}

async function postTelegram(token: string, chatId: string, session: SessionInfo, log: LogInfo) {
  const text = [
    `🟢 New ${log.category} hit`,
    `${session.hostname} · ${session.user}`,
    `${session.ip}${session.geo ? ` · ${session.geo}` : ""}`,
    `Module: ${log.module}`,
  ].join("\n");
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
  });
}

export async function dispatchNotifications(ownerId: string, session: SessionInfo, log: LogInfo) {
  const hooks = await db.webhook.findMany({ where: { ownerId, enabled: true } });
  await Promise.allSettled(
    hooks.map(async (hook) => {
      if (hook.type === "discord") await postDiscord(hook.url, session, log);
      if (hook.type === "telegram" && hook.secret)
        await postTelegram(hook.url, hook.secret, session, log);
    }),
  );
}

export async function testWebhook(hook: { type: string; url: string; secret: string | null }) {
  const session = { hostname: "DESKTOP-TEST", user: "demo", ip: "203.0.113.42", geo: "Berlin, DE" };
  const log = { module: "notifications.test", category: "hits", data: {} };
  if (hook.type === "discord") {
    const res = await fetch(hook.url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        username: "Emerald Logs",
        content: "✅ Emerald test notification — your webhook is working.",
        embeds: [
          {
            title: "New session hit",
            color: 0x34d399,
            description: "**DESKTOP-TEST** · demo\n`203.0.113.42` · Berlin, DE",
            footer: { text: "Emerald Control Panel" },
          },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Discord returned ${res.status}: ${(await res.text()).slice(0, 180)}`);
    return;
  }
  if (hook.type === "telegram") {
    if (!hook.secret) throw new Error("Chat ID is required");
    const res = await fetch(`https://api.telegram.org/bot${hook.url}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: hook.secret,
        text: "✅ Emerald test notification — your bot is working.",
      }),
    });
    const data = (await res.json()) as { ok: boolean; description?: string };
    if (!res.ok || !data.ok) throw new Error(data.description || `Telegram returned ${res.status}`);
    return;
  }
  throw new Error("Unknown webhook type");
}
