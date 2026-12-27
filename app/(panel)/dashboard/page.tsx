import Link from "next/link";
import {
  ArrowUpRight,
  Bell,
  ChevronRight,
  Hammer,
  MonitorSmartphone,
  ScrollText,
  Settings2,
  UserRound,
} from "lucide-react";
import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SessionBars } from "@/components/charts/session-bars";
import { formatDate, shortDate, timeAgo } from "@/lib/utils";

export const metadata = { title: "Overview" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();
  const now = new Date();
  const startToday = new Date(now);
  startToday.setHours(0, 0, 0, 0);
  const startYesterday = new Date(startToday);
  startYesterday.setDate(startYesterday.getDate() - 1);
  const since = new Date(now.getTime() - 13 * 86400000);
  since.setHours(0, 0, 0, 0);

  const [totalSessions, today, yesterday, lastSession, online, rankRows, chartLogs, changelog] =
    await Promise.all([
      db.session.count({ where: { ownerId: user.id } }),
      db.session.count({ where: { ownerId: user.id, createdAt: { gte: startToday } } }),
      db.session.count({
        where: { ownerId: user.id, createdAt: { gte: startYesterday, lt: startToday } },
      }),
      db.session.findFirst({ where: { ownerId: user.id }, orderBy: { createdAt: "desc" } }),
      db.session.count({
        where: {
          ownerId: user.id,
          OR: [{ online: true }, { lastSeen: { gte: new Date(now.getTime() - 120000) } }],
        },
      }),
      db.session.groupBy({ by: ["ownerId"], _count: { _all: true } }),
      db.logEntry.findMany({
        where: { ownerId: user.id, createdAt: { gte: since } },
        select: { createdAt: true },
      }),
      db.changelog.findMany({ orderBy: { publishedAt: "desc" }, take: 3 }).catch(() => []),
    ]);

  const ordered = [...rankRows].sort((a, b) => b._count._all - a._count._all);
  const rank = Math.max(1, ordered.findIndex((r) => r.ownerId === user.id) + 1);

  const days = Array.from({ length: 14 }).map((_, i) => {
    const d = new Date(since);
    d.setDate(d.getDate() + i);
    return d;
  });
  const labels = days.map((d) => shortDate(d));
  const values = days.map(
    (d) => chartLogs.filter((l) => new Date(l.createdAt).toDateString() === d.toDateString()).length,
  );
  const period = values.reduce((a, b) => a + b, 0);

  const kpis = [
    { label: "TOTAL SESSIONS", value: totalSessions.toLocaleString("en-US"), foot: "all captured sessions" },
    { label: "TODAY", value: today.toLocaleString("en-US"), foot: "same as yesterday" },
    { label: "LAST SESSION", value: lastSession ? timeAgo(lastSession.createdAt) : "—", foot: "latest incoming log" },
    { label: "GLOBAL RANK", value: `#${rank}`, foot: "across all accounts" },
  ];

  return (
    <div className="mx-auto max-w-[1500px]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[32px] font-bold tracking-[-0.035em] sm:text-[40px]">
          Welcome back, {user.username}
        </h1>
        <div className="flex items-center gap-2">
          <span className="flex h-9 items-center gap-2 rounded-full border border-border bg-card px-3.5 text-[11.5px] text-muted">
            <span className="size-1.5 rounded-full bg-emerald live-dot" />
            {online} {online === 1 ? "remote" : "remotes"} online
          </span>
          <Button asChild variant="primary" size="sm" className="h-9 rounded-full px-4">
            <Link href="/logs">
              <ScrollText className="size-3.5" /> Browse logs
            </Link>
          </Button>
        </div>
      </div>

      <div className="mt-7 grid gap-3 grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label} className="p-5">
            <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">
              {kpi.label}
            </div>
            <div className="mt-3 truncate text-[32px] font-bold leading-none tracking-[-0.02em]">
              {kpi.value}
            </div>
            <div className="mt-3 text-[10.5px] text-muted">{kpi.foot}</div>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-4">
          <Card className="overflow-hidden">
            <div className="flex items-start justify-between gap-4 p-5 pb-1">
              <div>
                <h2 className="text-[15px] font-semibold">Session volume</h2>
                <p className="mt-1 text-[11.5px] text-muted">Daily sessions over the last 14 days.</p>
              </div>
              <span className="rounded-md border border-border bg-[#0D1210] px-2.5 py-1 text-[10px] text-muted">
                {period} this period
              </span>
            </div>
            <div className="px-2 pb-4 pt-2">
              <SessionBars labels={labels} values={values} />
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-[15px] font-semibold">Quick actions</h2>
            <p className="mt-1 text-[11.5px] text-muted">Jump straight into the area you need.</p>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {[
                { title: "Session logs", sub: "Search, filter and inspect incoming sessions", icon: ScrollText, href: "/logs" },
                { title: "Build studio", sub: "Create and manage deliverables", icon: Hammer, href: "/build" },
                { title: "Remote clients", sub: "See and connect to live clients", icon: MonitorSmartphone, href: "/remote" },
              ].map((a) => (
                <Link key={a.href} href={a.href} className="group">
                  <div className="flex h-full items-center gap-3 rounded-xl border border-border bg-[#0C110E] p-4 transition-colors hover:border-[#2B3B33] hover:bg-hover">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-emerald/10 text-emerald">
                      <a.icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[12px] font-semibold">{a.title}</div>
                      <div className="mt-0.5 truncate text-[10.5px] text-muted">{a.sub}</div>
                    </div>
                    <ArrowUpRight className="size-4 shrink-0 text-faint transition-colors group-hover:text-emerald" />
                  </div>
                </Link>
              ))}
            </div>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card className="overflow-hidden">
            <div className="p-5 pb-3">
              <h2 className="text-[15px] font-semibold">Account</h2>
              <p className="mt-1 text-[11px] text-muted">Your workspace identity.</p>
            </div>
            <div className="flex items-center gap-3 px-5 pb-4">
              <span className="grid size-10 place-items-center rounded-[9px] bg-emerald text-[13px] font-bold text-[#04120C]">
                {user.username.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <div className="truncate text-[12.5px] font-semibold">{user.username}</div>
                <div className="truncate text-[10.5px] text-muted">
                  {user.role === "ADMIN" ? "Bot Owner" : "Preview"} · signed in
                </div>
              </div>
              <Badge variant="outline" className="ml-auto">{user.plan}</Badge>
            </div>
            <div className="border-t border-border/70">
              {[
                { label: "Account & billing", href: "/settings/account", icon: UserRound },
                { label: "Feature settings", href: "/settings/features", icon: Settings2 },
                { label: "Notifications", href: "/settings/notifications", icon: Bell },
              ].map((row) => (
                <Link
                  key={row.href}
                  href={row.href}
                  className="flex items-center gap-2.5 border-b border-border/70 px-5 py-3 text-[11.5px] text-muted transition-colors last:border-b-0 hover:bg-hover hover:text-ink"
                >
                  <row.icon className="size-3.5" /> {row.label}
                  <ChevronRight className="ml-auto size-3.5 text-faint" />
                </Link>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-[15px] font-semibold">Changelog</h2>
            <p className="mt-1 text-[11px] text-muted">What changed recently on the platform.</p>
            {changelog.length === 0 ? (
              <p className="mt-4 text-[11px] text-faint">No changelog entries yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {changelog.map((c) => (
                  <div key={c.id} className="rounded-lg border border-border bg-[#0C110E] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold">{c.title}</span>
                      <Badge variant="outline" className="normal-case">v{c.version}</Badge>
                    </div>
                    <p className="mt-1 text-[10px] leading-4 text-muted">{c.body}</p>
                    <div className="mt-1.5 text-[8.5px] text-faint">{formatDate(c.publishedAt)}</div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}

