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
import { ActivityFeed } from "@/components/admin/activity-feed";
import { setUserRoleAction, setVisibilityAction, forceLogoutAction, setPlanAction, deleteUserAction, toggleSuspendAction, resetPasswordAction, purgeUserDataAction } from "./actions";
import { clearMachineAction, forgetMachineAction, forceLogoutAllAction, wipeCategoryAction } from "./quick-actions";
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
  const tab = ["users", "logins", "sessions", "live"].includes(rawTab ?? "") ? rawTab! : "live";
  const today = new Date(new Date().setHours(0, 0, 0, 0));

  const [users, totalUsers, totalSessions, totalLogs, totalBuilds, online, loginsToday, logins, sessions, audits, interests] =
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
      db.supportMessage.findMany({
        where: { role: "interest" },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);

  const tabs = [
    { key: "users", label: "Operators" },
    { key: "logins", label: "Login IPs" },
    { key: "sessions", label: "Fleet sessions" },
  ];

  // One row per physical PC in the fleet tab; every install of that machine collapses into it.
  const hosts = new Map<
    string,
    {
      host: string;
      hostname: string;
      user: string;
      ip: string;
      geo: string | null;
      os: string;
      owner: { username: string; email: string };
      sessions: typeof sessions;
      online: boolean;
      lastSeen: Date;
    }
  >();
  for (const s of sessions) {
    const key = s.hostname.trim().toLowerCase();
    const cur = hosts.get(key);
    if (cur) {
      cur.sessions.push(s);
      cur.online = cur.online || s.online;
      if (s.lastSeen > cur.lastSeen) {
        cur.lastSeen = s.lastSeen;
        cur.user = s.user;
        cur.ip = s.ip;
        cur.geo = s.geo;
        cur.os = s.os;
      }
    } else {
      hosts.set(key, {
        host: key,
        hostname: s.hostname,
        user: s.user,
        ip: s.ip,
        geo: s.geo,
        os: s.os,
        owner: s.owner,
        sessions: [s],
        online: s.online,
        lastSeen: s.lastSeen,
      });
    }
  }
  const hostList = [...hosts.values()].sort((a, b) => b.lastSeen.getTime() - a.lastSeen.getTime());

  return (
    <div className="mx-auto max-w-[1500px]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-ink">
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
          <Card key={s.label} className={cn("relative overflow-hidden p-3.5", s.accent && "border-white/10")}>
            <div className="flex items-start justify-between">
              <span className="text-[8.5px] font-semibold tracking-[0.12em] text-faint">{s.label}</span>
              <s.icon className={cn("size-3.5", s.accent ? "text-ink" : "text-faint")} />
            </div>
            <div className="mt-2 text-[22px] font-semibold">{s.value.toLocaleString("en-US")}</div>
          </Card>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        {[
          ["live", "Live", Activity],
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
                ? "border-white/10 bg-white/10 text-ink"
                : "border-border bg-card text-muted hover:text-ink",
            )}
          >
            {/* @ts-expect-error icon tuple */}
            <Icon className="size-3" />
            {label}
            <span className="rounded-full bg-black/25 px-1.5 text-[9px]">
              {key === "users" ? totalUsers : key === "logins" ? logins.length : key === "sessions" ? totalSessions : online}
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

      <div className="mt-4 flex flex-wrap items-center gap-1.5 rounded-card border border-border bg-card px-3 py-2.5">
        <span className="mr-1 font-mono text-[9.5px] uppercase tracking-[0.14em] text-faint">Fleet tools</span>
        {[
          ["cookies", "Cookies leeren"],
          ["passwords", "Passw\u00f6rter leeren"],
          ["keywords", "Keywords leeren"],
          ["autofills", "Autofills leeren"],
          ["hits", "Hits leeren"],
        ].map(([cat, label]) => (
          <form key={cat} action={wipeCategoryAction}>
            <input type="hidden" name="category" value={cat} />
            <Button variant="ghost" size="sm" type="submit" className="h-7 px-2 text-[10px] text-muted hover:text-danger">
              {label}
            </Button>
          </form>
        ))}
        <span className="mx-1 h-4 w-px bg-border" />
        <form action={forceLogoutAllAction}>
          <Button variant="ghost" size="sm" type="submit" className="h-7 px-2 text-[10px]">
            Alle abmelden
          </Button>
        </form>
        <span className="ml-auto hidden font-mono text-[9px] text-faint sm:block">wirkt sofort auf alle PCs</span>
      </div>

      <div className="mt-3 overflow-hidden rounded-card border border-border bg-card">
        {tab === "live" ? (
          <div className="p-3">
            <ActivityFeed />
          </div>
        ) : tab === "users" ? (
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
                  const ip = lastLogin?.ip ?? lastSession?.ip ?? "—";
                  return (
                    <tr key={u.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <span className="grid size-7 place-items-center rounded-md bg-white/10 text-[9px] font-bold text-ink">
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
                          {ip !== "—" ? <CopyText value={ip} label="Copy IP" /> : null}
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
                                <Button size="sm" variant="secondary" type="submit" title="Alle Daten dieses Users löschen" className="h-6 px-1.5 text-[9px]">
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
                      <td className="text-[10px] text-muted">{l.geo ?? "—"}</td>
                      <td><span className="block max-w-[320px] truncate text-[9.5px] text-faint">{l.userAgent ?? "—"}</span></td>
                      <td className="whitespace-nowrap text-[9.5px] text-faint">{formatDate(l.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : (
          <div className="divide-y divide-border/70">
            {hostList.length === 0 ? (
              <EmptyState icon={MonitorSmartphone} title="No machines yet." description="As soon as a client registers it appears here, one row per PC." />
            ) : (
              hostList.map((h) => (
                <div key={h.host} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-md bg-white/[0.07] font-mono text-[10px] font-bold text-ink">
                    {h.hostname.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-[160px] flex-1">
                    <Link href={`/clients/${h.sessions[0].id}`} className="text-[12px] font-semibold hover:text-white">
                      {h.hostname}
                    </Link>
                    <div className="text-[9.5px] text-faint">
                      {h.user} · <span className="font-mono">{h.ip}</span> · {h.sessions.length} install{h.sessions.length === 1 ? "" : "s"}
                    </div>
                  </div>
                  <div className="hidden min-w-[140px] flex-1 text-[10px] text-muted sm:block">
                    <div>{h.owner.username}</div>
                    <div className="text-[9px] text-faint">{h.owner.email}</div>
                  </div>
                  <span className="hidden max-w-[200px] truncate text-[10px] text-muted md:block">{h.os}</span>
                  <Badge variant={h.online ? "emerald" : "outline"}>{h.online ? "online" : "offline"}</Badge>
                  <span className="w-[70px] text-right text-[9.5px] text-faint">{timeAgo(h.lastSeen)}</span>
                  <div className="flex w-full items-center gap-1.5 sm:w-auto">
                    <Button asChild variant="secondary" size="sm" className="h-7 px-2 text-[10px]">
                      <a href={`/clients/${h.sessions[0].id}`}>Open</a>
                    </Button>
                    <Button asChild variant="secondary" size="sm" className="h-7 px-2 text-[10px]">
                      <a href={`/api/export/all?host=${encodeURIComponent(h.host)}`}>ZIP</a>
                    </Button>
                    <form action={clearMachineAction}>
                      <input type="hidden" name="host" value={h.host} />
                      <Button variant="ghost" size="sm" type="submit" title="All captured rows of this PC delete" className="h-7 px-2 text-[10px]">
                        Leeren
                      </Button>
                    </form>
                    <form action={forgetMachineAction}>
                      <input type="hidden" name="host" value={h.host} />
                      <Button variant="danger-ghost" size="sm" type="submit" title="Remove PC and all its data" className="h-7 px-2 text-[10px]">
                        Entfernen
                      </Button>
                    </form>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      <div className="mt-4">
        <Card className="overflow-hidden">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <Wallet className="size-3.5 text-ink" />
            <h2 className="text-[11.5px] font-semibold">Sale inquiries</h2>
            <Badge variant="outline" className="ml-auto">{interests.length}</Badge>
          </div>
          {interests.length === 0 ? (
            <div className="px-4 py-4 text-[11px] text-muted">No offers yet � the FOR SALE pill on the landing page sends them here.</div>
          ) : (
            <div className="divide-y divide-border/60">
              {interests.map((m) => (
                <div key={m.id} className="px-4 py-3 text-[10.5px]">
                  <div className="mb-1 flex items-center gap-2 text-[9px] text-faint">
                    <span className="font-mono">{timeAgo(m.createdAt)}</span>
                    <span className="ml-auto">sale inquiry</span>
                  </div>
                  <pre className="whitespace-pre-wrap font-mono text-[10px] leading-5 text-ink/90">{m.body}</pre>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_340px]">
        <Card className="overflow-hidden">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <Activity className="size-3.5 text-ink" />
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
                  <code className="rounded bg-[#0D1210] px-1.5 py-0.5 text-ink">{a.action}</code>
                  <span className="ml-auto text-[9px] text-faint">{timeAgo(a.createdAt)}</span>
                </div>
              ))
            )}
          </div>
        </Card>
        <Card className="p-4">
          <div className="mb-2 flex items-center gap-2">
            <Building2 className="size-3.5 text-ink" />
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
                      className="h-full rounded-full bg-white/10"
                      style={{ width: `${Math.max(3, (u._count.sessions / max) * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 border-t border-border pt-3 text-[9px] leading-4 text-faint">
            <Wallet className="mb-1 size-3 text-ink" />
            Sessions per tenant. Admin actions are recorded with the target ID.
          </div>
        </Card>
      </div>
    </div>
  );
}

