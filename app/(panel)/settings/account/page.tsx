import { CreditCard, Globe2, LogOut, ShieldCheck, Sparkles } from "lucide-react";
import { auth } from "@/auth";
import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IdentityForms, DeleteAccount } from "@/components/settings/account-forms";
import { DeviceList } from "@/components/settings/device-list";
import { AgentTokenCard } from "@/components/settings/agent-token-card";
import { UpgradeButton } from "@/components/settings/upgrade-button";
import { isMasked } from "@/lib/visibility";
import { invalidateSessionsAction } from "./actions";
import { recordCurrentIpAction } from "./sessions";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Account" };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requireUser();
  const current = await auth();
  await recordCurrentIpAction();
  const [sessions, logs, builds, campaigns, lastLogin, devices] = await Promise.all([
    db.session.count({ where: { ownerId: user.id } }),
    db.logEntry.count({ where: { ownerId: user.id } }),
    db.build.count({ where: { ownerId: user.id } }),
    db.campaign.count({ where: { ownerId: user.id } }),
    db.loginEvent.findFirst({ where: { userId: user.id, success: true }, orderBy: { createdAt: "desc" } }),
    db.authSession.findMany({
      where: { userId: user.id, revokedAt: null },
      orderBy: { lastUsedAt: "desc" },
      take: 25,
    }),
  ]);

  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="mb-5">
        <h1 className="text-[30px] font-bold tracking-[-0.03em]">Account</h1>
        <p className="mt-1 text-[11.5px] text-muted">
          Username: <span className="font-medium text-ink">{user.username}</span>
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <DeviceList
            devices={devices.map((d) => ({
              id: d.id,
              ip: d.ip,
              geo: d.geo,
              userAgent: d.userAgent,
              createdAt: d.createdAt.toISOString(),
              lastUsedAt: d.lastUsedAt.toISOString(),
              current: d.jti === current?.user.jti,
            }))}
          />
          <IdentityForms username={user.username} email={user.email} />
          <AgentTokenCard token={user.agentToken} />

          <section className="rounded-card border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[12.5px] font-semibold">Session cookie</h2>
                <p className="mt-0.5 max-w-lg text-[10px] leading-4 text-muted">
                  Invalidate every browser session, including this one. JWTs are version-stamped,
                  so a bumped version rejects all existing cookies immediately.
                </p>
              </div>
              <form action={invalidateSessionsAction}>
                <Button variant="secondary" size="sm" type="submit">
                  <LogOut /> Invalidate all sessions
                </Button>
              </form>
            </div>
          </section>

          <DeleteAccount username={user.username} />
        </div>

        <aside className="space-y-4">
          <section className="overflow-hidden rounded-card border border-emerald/25 bg-card">
            <div className="flex items-center justify-between border-b border-emerald/20 bg-emerald/[0.05] px-4 py-3">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-emerald" />
                <h2 className="text-[12px] font-semibold">Plan & billing</h2>
              </div>
              <Badge variant="solid">{user.plan}</Badge>
            </div>
            <div className="p-4">
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-[26px] font-semibold tracking-tight">
                    $15<span className="text-[11px] font-normal text-muted"> / month</span>
                  </div>
                  <div className="mt-1 text-[10px] text-muted">Renews {formatDate(new Date(Date.now() + 21 * 86400000)).split(",")[0]}</div>
                </div>
                <Badge variant="emerald">ACTIVE</Badge>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {[
                  ["Sessions", sessions],
                  ["Logs", logs],
                  ["Builds", builds],
                  ["Campaigns", campaigns],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-border bg-[#0D1210] p-2.5">
                    <div className="text-[9px] uppercase tracking-wider text-faint">{label}</div>
                    <div className="mt-0.5 text-[13px] font-semibold">{value}</div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-border p-2.5 text-[10px] text-muted">
                <CreditCard className="size-3.5" /> Visa •••• 4242
                <span className="ml-auto text-[9px] text-faint">manual</span>
              </div>
              <Button variant="secondary" size="sm" className="mt-3 w-full" disabled>
                Manage billing <span className="text-[9px] text-faint">(provider)</span>
              </Button>
              <UpgradeButton masked={isMasked(user)} />
            </div>
          </section>

          <div className="rounded-card border border-border bg-[#0D1210] p-4 text-[9.5px] leading-4 text-muted">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-emerald">
              <ShieldCheck className="size-3" /> Tenant isolation
            </div>
            Every query is scoped by owner_id. Uploads use owner-prefixed storage keys, agent
            tokens are unique and WebSocket commands are checked against the panel user's clients.
          </div>

          <div className="rounded-card border border-border bg-card p-4">
            <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold text-muted">
              <Globe2 className="size-3 text-emerald" /> Last sign-in
            </div>
            {lastLogin ? (
              <div className="space-y-1 text-[10px]">
                <div className="flex justify-between"><span className="text-faint">IP</span><span className="font-mono">{lastLogin.ip}</span></div>
                <div className="flex justify-between"><span className="text-faint">Geo</span><span>{lastLogin.geo ?? "Unknown"}</span></div>
                <div className="flex justify-between"><span className="text-faint">Time</span><span>{formatDate(lastLogin.createdAt)}</span></div>
              </div>
            ) : (
              <p className="text-[10px] text-faint">No sign-in recorded yet.</p>
            )}
            {user.role === "ADMIN" ? (
              <Button asChild variant="secondary" size="sm" className="mt-3 w-full">
                <a href="/admin"><ShieldCheck className="size-3.5" /> Open admin console</a>
              </Button>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
