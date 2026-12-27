import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { createWsTicket } from "@/lib/ws-ticket";
import { clientIdFromToken } from "@/lib/discord";

export async function GET() {
  const user = await requireUser();
  const app = await db.oAuthApp.findUnique({ where: { ownerId: user.id } });
  if (!app?.botToken) redirect("/settings/oauth?error=Validate+a+bot+token+first");
  const clientId = clientIdFromToken(app.botToken);
  if (!clientId) redirect("/settings/oauth?error=Could+not+derive+client+ID");

  const redirectUri = `${process.env.APP_URL || "http://localhost:3000"}/api/discord/oauth/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "identify guilds.join",
    state: createWsTicket(user.id, 600),
    prompt: "consent",
  });
  redirect(`https://discord.com/oauth2/authorize?${params}`);
}
