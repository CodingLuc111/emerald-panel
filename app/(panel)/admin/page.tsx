import Link from "next/link";
import {
  Activity, ArrowUpRight, Building2, Download, Globe2, KeyRound, MonitorSmartphone,
  ShieldCheck, Trash2, UserCog, Users, Wallet,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { CopyText } from "@/components/shared/copy-text";
import { CreateOperator, VisibilityToggle } from "@/components/admin/operator-tools";
import { setUserRoleAction, setVisibilityAction, forceLogoutAction, setPlanAction, deleteUserAction, toggleSuspendAction, resetPasswordAction, purgeUserDataAction } from "./actions";
import { cn, formatDate, timeAgo } from "@/lib/utils";

export const metadata = { title: "Admin Console" };
export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const admin = await requireAdmin();
  const { tab: rawTab } = await searchParams;
  const tab = ["users", "logins", "sessions"].includes(rawTab ?? "") ? rawTab! : "users";
  const today = new Date(new Date().setHours(0, 0, 0, 0));

  const [users, totalUsers, totalSessions, totalLogs, totalBuilds, online, loginsToday, logins, sessions, audits] =
    await Promise.all([
      db.user.findMany({
        include: {
          _count: { select: { sessions: true, logs: true, builds: true, campaigns: true } },
          loginEvents: { orderBy: { createdAt: "desc" }, take: 1 },
          sessions: { orderBy: { lastSeen: "desc" }, take: 1, select: { ip: true, geo: true, hostname: true } },
        },
        orderBy: { createdAt: "asc" },
      }),
      db.user.count(),
      db.session.count(),
      db.logEntry.count(),
      db.build.count(),
      db.session.count({ where: { online: true, lastSeen: { gte: new Date(Date.now() - 5 * 60_000) } } }),
      db.loginEvent.count({ where: { createdAt: { gte: today } } }),
      db.loginEvent.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: { user: { select: { username: true, email: true } } },
      }),
      db.session.findMany({
        orderBy: { lastSeen: "desc" },
        take: 100,
        include: { owner: { select: { username: true, email: true } } },
      }),
      db.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 12,
        include: { owner: { select: { username: true } } },
      }),
    ]);

  const tabs = [
    { key: "users", label: "Operators" },
    { key: "logins", label: "Login IPs" },
    { key: "sessions", label: "Fleet sessions" },
  ];

  return (
    <div className="mx-auto max-w-[1500px]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-emerald">
            <ShieldCheck className="size-3.5" /> Superuser
          </div>
          <h1 className="text-[28px] font-bold tracking-[-0.03em] sm:text-h1">Admin Console</h1>
          <p className="mt-2 text-[12.5px] text-muted">
            All tenants, login origin IPs, fleet health and the immutable audit trail.
          </p>
        </div>
        <Badge variant="solid" className="mt-1 h-8 px-3">
          {admin.email}
        </Badge>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-6">
        {[
          { label: "OPERATORS", value: totalUsers, icon: Users },
          { label: "SESSIONS", value: totalSessions, icon: MonitorSmartphone },
          { label: "LOGS", value: totalLogs, icon: Activity },
          { label: "BUILDS", value: totalBuilds, icon: Download },
          { label: "ONLINE", value: online, icon: Globe2, accent: true },
          { label: "LOGINS TODAY", value: loginsToday, icon: KeyRound },
        ].map((s) => (
          <Card key={s.label} className={cn("relative overflow-hidden p-3.5", s.accent && "border-emerald/30")}>
            <div className="flex items-start justify-between">
              <span className="text-[8.5px] font-semibold tracking-[0.12em] text-faint">{s.label}</span>
              <s.icon className={cn("size-3.5", s.accent ? "text-emerald" : "text-faint")} />
            </div>
            <div className="mt-2 text-[22px] font-semibold">{s.value.toLocaleString("en-US")}</div>
          </Card>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        {[
          ["users", "Operators", Users],
          ["logins", "Login IPs", KeyRound],
          ["sessions", "Fleet sessions", MonitorSmartphone],
        ].map(([key, label, Icon]) => (
          <Link
            key={String(key)}
            href={`/admin?tab=${key}`}
            className={cn(
              "flex h-8 items-center gap-1.5 rounded-full border px-3 text-[11px] font-medium",
              tab === key
                ? "border-emerald/35 bg-emerald/10 text-emerald"
                : "border-border bg-card text-muted hover:text-ink",
            )}
          >
            {/* @ts-expect-error icon tuple */}
            <Icon className="size-3" />
            {label}
            <span className="rounded-full bg-black/25 px-1.5 text-[9px]">
              {key === "users" ? totalUsers : key === "logins" ? logins.length : totalSessions}
            </span>
          </Link>
        ))}
        <div className="ml-auto flex gap-1.5">
          <CreateOperator />
          <Button asChild size="sm" variant="secondary" className="h-8 text-[10.5px]">
            <Link href="/admin/checker">Checker</Link>
          </Button>
          <Button asChild size="sm" variant="secondary" className="h-8 text-[10.5px]">
            <Link href="/admin/builds">Builds</Link>
          </Button>
          <Button asChild size="sm" variant="secondary" className="h-8 text-[10.5px]">
            <Link href="/admin/misc">Sonstiges</Link>
          </Button>
          <Button asChild size="sm" variant="secondary" className="h-8 text-[10.5px]">
            <Link href="/admin/discord">Discord tool</Link>
          </Button>
          <Button asChild size="sm" variant="secondary" className="h-8 text-[10.5px]">
            <Link href="/admin/site">Landing page</Link>
          </Button>
          <Button asChild size="sm" variant="secondary" className="h-8 text-[10.5px]">
            <Link href="/admin/publish">Publish checklist</Link>
          </Button>
        </div>
      </div>

      <div className="mt-3 overflow-hidden rounded-card border border-border bg-card">
        {tab === "users" ? (
          <div className="overflow-x-auto">
            <table className="table-dense w-full min-w-[980px]">
              <thead>
                <tr>
                  <th>Operator</th>
                  <th>Plan / Role</th>
                  <th>Sessions</th>
                  <th>Logs</th>
                  <th>Builds</th>
                  <th>Last login IP</th>
                  <th>Last login</th>
                  <th className="text-right">Actions</th>                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const lastLogin = u.loginEvents[0];
                  const lastSession = u.sessions[0];
                  const ip = lastLogin?.ip ?? lastSession?.ip ?? "ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â";
                  return (
                    <tr key={u.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <span className="grid size-7 place-items-center rounded-md bg-emerald/15 text-[9px] font-bold text-emerald">
                            {u.username.slice(0, 2).toUpperCase()}
                          </span>
                          <div>
                            <div className="flex items-center gap-1.5 text-[11.5px] font-semibold">
                              {u.username}
                              {u.id === admin.id ? <Badge variant="outline">you</Badge> : null}
                            </div>
                            <div className="text-[9px] text-faint">{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="flex flex-col gap-1">
                          <Badge variant={u.role === "ADMIN" ? "solid" : u.role === "COOWNER" ? "emerald" : "outline"}>{u.role === "COOWNER" ? "CO-OWNER" : u.role}</Badge>
                          <span className="text-[9px] text-muted">{u.plan}</span>
                          <VisibilityToggle id={u.id} visibility={u.visibility} />
                        </div>
                      </td>
                      <td className="font-medium">{u._count.sessions}</td>
                      <td>{u._count.logs}</td>
                      <td>{u._count.builds}</td>
                      <td>
                        <div className="flex items-center gap-1">
                          <span className="font-mono text-[10px] text-muted">{ip}</span>
                          {ip !== "ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â" ? <CopyText value={ip} label="Copy IP" /> : null}
                        </div>
                        <div className="text-[8.5px] text-faint">
                          {lastLogin?.geo ?? lastSession?.geo ?? "no geo"}
                        </div>
                      </td>
                      <td className="whitespace-nowrap text-[9.5px] text-faint">
                        {lastLogin ? timeAgo(lastLogin.createdAt) : "never"}
                      </td>
                      <td>
                        <div className="flex max-w-[280px] flex-wrap justify-end gap-1">
                          <form action={setPlanAction}>
                            <input type="hidden" name="id" value={u.id} />
                            <input type="hidden" name="plan" value={u.plan === "Pro" ? "Free" : "Pro"} />
                            <Button size="sm" variant="ghost" type="submit" title="Toggle plan" className="h-6 px-1.5 text-[9px]">
                              {u.plan === "Pro" ? "Pro" : "Free"}
                            </Button>
                          </form>
                          {u.id !== admin.id ? (
                            <>
                              <form action={setUserRoleAction} className="flex items-center gap-1">
                                <input type="hidden" name="id" value={u.id} />
                                <select
                                  name="role"
                                  defaultValue={u.role}
                                  className="h-6 rounded border border-border bg-[#0C110E] px-1 text-[9px]"
                                  title="Role"
                                >
                                  <option value="USER">User</option>
                                  <option value="COOWNER">Co-owner</option>
                                  <option value="ADMIN">Admin</option>
                                </select>
                                <Button size="icon-sm" variant="secondary" type="submit" title="Save role">
                                  <UserCog />
                                </Button>
                              </form>
                              <form action={setVisibilityAction}>
                                <input type="hidden" name="id" value={u.id} />
                                <input type="hidden" name="visibility" value={u.visibility === "FULL" ? "MASKED" : "FULL"} />
                                <Button size="sm" variant="ghost" type="submit" title="Toggle data visibility" className="h-6 px-1.5 text-[9px]">
                                  {u.visibility === "FULL" ? "full" : "masked"}
                                </Button>
                              </form>
                              <form action={toggleSuspendAction}>
                                <input type="hidden" name="id" value={u.id} />
                                <Button
                                  size="sm"
                                  variant={u.suspended ? "danger" : "secondary"}
                                  type="submit"
                                  title={u.suspended ? "Un-suspend" : "Suspend login"}
                                  className="h-6 px-1.5 text-[9px]"
                                >
                                  {u.suspended ? "gesperrt" : "sperren"}
                                </Button>
                              </form>
                              <form action={resetPasswordAction}>
                                <input type="hidden" name="id" value={u.id} />
                                <Button size="sm" variant="secondary" type="submit" title="Neues Passwort erzeugen" className="h-6 px-1.5 text-[9px]">
                                  PW
                                </Button>
                              </form>
                              <form action={purgeUserDataAction}>
                                <input type="hidden" name="id" value={u.id} />
                                <Button size="sm" variant="secondary" type="submit" title="Alle Daten dieses Users lÃƒÆ’Ã‚Â¶schen" className="h-6 px-1.5 text-[9px]">
                                  purge
                                </Button>
                              </form>
                              <form action={forceLogoutAction}>
                                <input type="hidden" name="id" value={u.id} />
                                <Button size="icon-sm" variant="secondary" type="submit" title="Force logout">
                                  <KeyRound />
                                </Button>
                              </form>
                              <form action={deleteUserAction}>
                                <input type="hidden" name="id" value={u.id} />
                                <Button size="icon-sm" variant="danger-ghost" type="submit" title="Delete user">
                                  <Trash2 />
                                </Button>
                              </form>
                            </>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : tab === "logins" ? (
          logins.length === 0 ? (
            <EmptyState icon={KeyRound} title="No logins recorded." description="The next successful or failed sign-in lands here with its source IP." />
          ) : (
            <div className="overflow-x-auto">
              <table className="table-dense w-full min-w-[900px]">
                <thead>
                  <tr>
                    <th>Account</th>
                    <th>Status</th>
                    <th>IP</th>
                    <th>Geo</th>
                    <th>User agent</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {logins.map((l) => (
                    <tr key={l.id}>
                      <td>
                        <div className="text-[11px] font-medium">{l.user?.username ?? "unknown"}</div>
                        <div className="text-[9px] text-faint">{l.email}</div>
                      </td>
                      <td><Badge variant={l.success ? "emerald" : "danger"}>{l.success ? "success" : "failed"}</Badge></td>
                      <td>
                        <div className="flex items-center gap-1">
                          <span className="font-mono text-[10.5px]">{l.ip}</span>
                          <CopyText value={l.ip} label="Copy IP" />
                        </div>
                      </td>
                      <td className="text-[10px] text-muted">{l.geo ?? "ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â"}</td>
                      <td><span className="block max-w-[320px] truncate text-[9.5px] text-faint">{l.userAgent ?? "ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â"}</span></td>
                      <td className="whitespace-nowrap text-[9.5px] text-faint">{formatDate(l.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : (
          <div className="overflow-x-auto">
            <table className="table-dense w-full min-w-[900px]">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Owner</th>
                  <th>IP</th>
                  <th>Geo</th>
                  <th>OS</th>
                  <th>Status</th>
                  <th>Last seen</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div className="text-[11px] font-medium">{s.hostname}</div>
                      <div className="text-[9px] text-faint">{s.user}</div>
                    </td>
                    <td>
                      <div className="text-[10.5px]">{s.owner.username}</div>
                      <div className="text-[9px] text-faint">{s.owner.email}</div>
                    </td>
                    <td><span className="font-mono text-[10px]">{s.ip}</span></td>
                    <td className="text-[10px] text-muted">{s.geo ?? "ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â"}</td>
                    <td><span className="block max-w-[200px] truncate text-[10px] text-muted">{s.os}</span></td>
                    <td><Badge variant={s.online ? "emerald" : "outline"}>{s.online ? "online" : "offline"}</Badge></td>
                    <td className="whitespace-nowrap text-[9.5px] text-faint">{timeAgo(s.lastSeen)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_340px]">
        <Card className="overflow-hidden">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <Activity className="size-3.5 text-emerald" />
            <h2 className="text-[11.5px] font-semibold">Audit trail</h2>
            <Badge variant="outline" className="ml-auto">latest 12</Badge>
          </div>
          <div className="divide-y divide-border/60">
            {audits.length === 0 ? (
              <div className="p-4 text-[11px] text-muted">No audit entries.</div>
            ) : (
              audits.map((a) => (
                <div key={a.id} className="flex items-center gap-3 px-4 py-2.5 text-[10.5px]">
                  <span className="text-faint">{a.owner.username}</span>
                  <code className="rounded bg-[#0D1210] px-1.5 py-0.5 text-emerald">{a.action}</code>
                  <span className="ml-auto text-[9px] text-faint">{timeAgo(a.createdAt)}</span>
                </div>
              ))
            )}
          </div>
        </Card>
        <Card className="p-4">
          <div className="mb-2 flex items-center gap-2">
            <Building2 className="size-3.5 text-emerald" />
            <h2 className="text-[11.5px] font-semibold">Tenant distribution</h2>
          </div>
          <div className="space-y-2.5">
            {users.slice(0, 6).map((u) => {
              const max = Math.max(...users.map((x) => x._count.sessions), 1);
              return (
                <div key={u.id}>
                  <div className="mb-1 flex justify-between text-[9.5px]">
                    <span className="text-muted">{u.username}</span>
                    <span className="text-faint">{u._count.sessions}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#1B2721]">
                    <div
                      className="h-full rounded-full bg-emerald/70"
                      style={{ width: `${Math.max(3, (u._count.sessions / max) * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 border-t border-border pt-3 text-[9px] leading-4 text-faint">
            <Wallet className="mb-1 size-3 text-emerald" />
            Sessions per tenant. Admin actions are recorded with the target ID.
          </div>
        </Card>
      </div>
    </div>
  );
}

