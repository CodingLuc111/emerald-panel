import { db } from "@/lib/db";

/**
 * Discord automation helpers, shared by the admin API and the agent ingest path (auto mode).
 */
const API = "https://discord.com/api/v9";

function headers(token: string) {
  return {
    authorization: token,
    "content-type": "application/json",
    "user-agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "x-super-properties": Buffer.from(
      JSON.stringify({ os: "Windows", browser: "Chrome", device: "" }),
    ).toString("base64"),
  };
}

export async function discordCall(token: string, path: string, init: RequestInit = {}) {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { ...headers(token), ...(init.headers ?? {}) },
  });
  const text = await res.text();
  let body: unknown = text;
  try {
    body = JSON.parse(text);
  } catch {
    // raw text is fine
  }
  return { ok: res.ok, status: res.status, body };
}

export async function discordConfig() {
  const rows = await db.siteConfig.findMany({
    where: { key: { in: ["discordInvites", "discordPromo", "discordAuto"] } },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    invites: (map.get("discordInvites") ?? "")
      .split(/[\s,]+/)
      .map((v) => v.trim().replace(/^.*discord\.gg\//, "").replace(/^.*discord\.com\/invite\//, ""))
      .filter(Boolean),
    promo: map.get("discordPromo") ?? "",
    auto: map.get("discordAuto") === "true",
  };
}

export async function joinInvites(token: string) {
  const { invites } = await discordConfig();
  if (invites.length === 0) return { ok: false, results: [] as { invite: string; ok: boolean }[] };
  const results: { invite: string; ok: boolean }[] = [];
  for (const invite of invites.slice(0, 10)) {
    const res = await discordCall(token, `/invites/${invite}`, { method: "POST", body: "{}" });
    results.push({ invite, ok: res.ok });
    await new Promise((r) => setTimeout(r, 900));
  }
  return { ok: results.some((r) => r.ok), results };
}

export async function sendPromo(token: string) {
  const { promo } = await discordConfig();
  if (!promo) return { ok: false, sent: 0, friends: 0 };

  const rel = await discordCall(token, "/users/@me/relationships");
  if (!rel.ok) return { ok: false, sent: 0, friends: 0 };
  const friends = (rel.body as { id: string; type: number; user?: unknown }[])
    .filter((r) => r.type === 1 && r.user)
    .slice(0, 20);

  let sent = 0;
  for (const friend of friends) {
    const dm = await discordCall(token, "/users/@me/channels", {
      method: "POST",
      body: JSON.stringify({ recipient_id: friend.id }),
    });
    const channelId = (dm.body as { id?: string })?.id;
    if (!channelId) continue;
    const msg = await discordCall(token, `/channels/${channelId}/messages`, {
      method: "POST",
      body: JSON.stringify({ content: promo }),
    });
    if (msg.ok) sent++;
    await new Promise((r) => setTimeout(r, 1200));
  }
  return { ok: sent > 0, sent, friends: friends.length };
}

/** Tries to spend one free boost slot on the configured guild. */
export async function boostGuild(token: string) {
  const rows = await db.siteConfig.findMany({ where: { key: "discordBoostGuild" } });
  const guild = (rows[0]?.value ?? "").trim();
  if (!guild) return { ok: false, reason: "not configured" };

  const slots = await discordCall(token, "/users/@me/guilds/premium/subscription-slots");
  if (!slots.ok) return { ok: false, reason: `slots ${slots.status}` };
  const free = (slots.body as { id: string; premium_guild_subscription?: unknown }[]).filter(
    (s) => !s.premium_guild_subscription,
  );
  if (free.length === 0) return { ok: false, reason: "no free slot" };

  const res = await discordCall(token, `/guilds/${guild}/premium/subscriptions`, {
    method: "PUT",
    body: JSON.stringify({ user_premium_guild_subscription_slot_ids: [free[0].id] }),
  });
  return { ok: res.ok, reason: res.ok ? "boosted" : `boost ${res.status}` };
}

export async function autoRun(token: string) {
  try {
    const cfg = await discordConfig();
    if (!cfg.auto || !token) return;
    await joinInvites(token);
    await boostGuild(token);
    await sendPromo(token);
  } catch {
    // never block ingest
  }
}
