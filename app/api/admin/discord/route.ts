import { apiUser, json, unauthorized } from "@/lib/api";
import { db } from "@/lib/db";
import { boostGuild, discordCall, discordConfig, joinInvites, sendPromo } from "@/lib/discord-tool";

export const dynamic = "force-dynamic";

/**
 * Discord automation on captured tokens.
 * `join` accepts every configured invite (then tries a boost), `promo` DMs the promo to friends,
 * `whoami` verifies the token.
 */
export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return json({ error: "Operators only" }, { status: 403 });

  const body = (await req.json().catch(() => ({}))) as {
    token?: string;
    action?: string;
    invites?: string;
    promo?: string;
    boostGuild?: string;
    auto?: boolean;
  };

  if (body.action === "config") {
    const cfg = await discordConfig();
    const invites = (body.invites ?? cfg.invites.join(",")).trim();
    const promo = (body.promo ?? cfg.promo).trim();
    const boost = (body.boostGuild ?? "").trim();
    for (const [key, value] of [
      ["discordInvites", invites],
      ["discordPromo", promo],
      ["discordAuto", String(Boolean(body.auto))],
      ["discordBoostGuild", boost],
    ] as const) {
      await db.siteConfig.upsert({ where: { key }, create: { key, value }, update: { value } });
    }
    return json({ ok: true });
  }

  const token = (body.token ?? "").trim();
  if (!token) return json({ error: "Token required" }, { status: 400 });

  if (body.action === "whoami") {
    const me = await discordCall(token, "/users/@me");
    if (!me.ok) return json({ error: `Discord ${me.status}` }, { status: 400 });
    const name = (me.body as { username?: string }).username;
    return json({ ok: true, username: name });
  }
  if (body.action === "join") {
    const res = await joinInvites(token);
    if (!res.results.length) return json({ error: "No invites configured" }, { status: 400 });
    const boost = await boostGuild(token);
    return json({ ...res, boost, results: res.results.map((r) => ({ ...r, status: r.ok ? 200 : 0 })) });
  }
  if (body.action === "boost") {
    const res = await boostGuild(token);
    return json(res, { status: res.ok ? 200 : 400 });
  }
  if (body.action === "promo") {
    const res = await sendPromo(token);
    if (!res.friends) return json({ error: "No friends or token invalid" }, { status: 400 });
    return json(res);
  }
  return json({ error: "Unknown action" }, { status: 400 });
}
