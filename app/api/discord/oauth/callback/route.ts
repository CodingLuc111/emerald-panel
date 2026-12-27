import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyWsTicket } from "@/lib/ws-ticket";
import { clientIdFromToken } from "@/lib/discord";

const API = "https://discord.com/api/v10";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const appUrl = process.env.APP_URL || "http://localhost:3000";
  if (!code || !state) return NextResponse.redirect(`${appUrl}/settings/oauth?error=Missing+code+or+state`);
  const ticket = verifyWsTicket(state);
  if (!ticket) return NextResponse.redirect(`${appUrl}/settings/oauth?error=OAuth+state+expired`);

  const app = await db.oAuthApp.findUnique({ where: { ownerId: ticket.uid } });
  if (!app?.botToken || !app.clientSecret || !app.guildId) {
    return NextResponse.redirect(`${appUrl}/settings/oauth?error=Setup+is+incomplete`);
  }
  const clientId = clientIdFromToken(app.botToken);
  if (!clientId) return NextResponse.redirect(`${appUrl}/settings/oauth?error=Invalid+client`);

  const tokenRes = await fetch(`${API}/oauth2/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: app.clientSecret,
      grant_type: "authorization_code",
      code,
      redirect_uri: `${appUrl}/api/discord/oauth/callback`,
    }),
  });
  if (!tokenRes.ok) {
    const detail = await tokenRes.text();
    return NextResponse.redirect(
      `${appUrl}/settings/oauth?error=${encodeURIComponent(`Token exchange failed: ${detail.slice(0, 120)}`)}`,
    );
  }
  const tokenData = (await tokenRes.json()) as { access_token: string };
  const meRes = await fetch(`${API}/users/@me`, {
    headers: { authorization: `Bearer ${tokenData.access_token}` },
  });
  if (!meRes.ok) return NextResponse.redirect(`${appUrl}/settings/oauth?error=Could+not+read+Discord+profile`);
  const me = (await meRes.json()) as { id: string; username: string };

  const addRes = await fetch(`${API}/guilds/${app.guildId}/members/${me.id}`, {
    method: "PUT",
    headers: {
      authorization: `Bot ${app.botToken}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ access_token: tokenData.access_token }),
  });
  if (!addRes.ok && addRes.status !== 204) {
    const detail = await addRes.text();
    return NextResponse.redirect(
      `${appUrl}/settings/oauth?error=${encodeURIComponent(`Add member failed: ${detail.slice(0, 120)}`)}`,
    );
  }

  await db.auditLog.create({
    data: { ownerId: ticket.uid, action: "oauth.pull", meta: { discordId: me.id, username: me.username } },
  });
  return NextResponse.redirect(`${appUrl}/settings/oauth?pulled=${encodeURIComponent(me.username)}`);
}
