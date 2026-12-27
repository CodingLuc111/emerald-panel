import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { OAuthPanel } from "@/components/settings/oauth-panel";
import { discordMembers, type DiscordMember } from "@/lib/discord";

export const metadata = { title: "Discord OAuth" };
export const dynamic = "force-dynamic";

export default async function OAuthPage({
  searchParams,
}: {
  searchParams: Promise<{ pulled?: string; error?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  let app = await db.oAuthApp.findUnique({ where: { ownerId: user.id } });
  if (!app) {
    app = await db.oAuthApp.create({
      data: {
        ownerId: user.id,
        redirectUri: `${process.env.APP_URL || "http://localhost:3000"}/api/discord/oauth/callback`,
      },
    });
  }

  let members: DiscordMember[] = [];
  let membersError: string | null = params.error ?? null;
  if (app.connected && app.botToken && app.guildId) {
    try {
      members = await discordMembers(app.guildId, app.botToken);
    } catch (err) {
      membersError = (err as Error).message;
    }
  }

  return (
    <div className="mx-auto max-w-[1150px]">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-faint">
            Workspace settings
          </div>
          <h1 className="text-[28px] font-bold tracking-[-0.03em] sm:text-h1">Discord OAuth Pull</h1>
          <p className="mt-2 max-w-2xl text-[12.5px] text-muted">
            Use OAuth2 plus a bot token to drag captured accounts onto your server, then fill boost
            slots automatically.
          </p>
        </div>
      </div>

      {params.pulled ? (
        <div className="mb-4 rounded-card border border-emerald/25 bg-emerald/[0.06] px-3 py-2.5 text-[11px] text-emerald">
          Pulled @{params.pulled} into the guild.
        </div>
      ) : null}

      <OAuthPanel
        app={{
          connected: app.connected,
          botToken: app.botToken,
          clientSecret: app.clientSecret,
          redirectUri: app.redirectUri ?? `${process.env.APP_URL || "http://localhost:3000"}/api/discord/oauth/callback`,
          guildId: app.guildId,
          discordUsername: app.discordUsername,
          autoPull: app.autoPull,
          autoBoost: app.autoBoost,
        }}
        members={members}
        membersError={membersError}
      />
    </div>
  );
}
