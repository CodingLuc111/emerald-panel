import { apiUser, json, unauthorized } from "@/lib/api";
import { db } from "@/lib/db";
import { dataOwnerId } from "@/lib/operator";

export const dynamic = "force-dynamic";

/**
 * Admin live feed: newest captures, logins, admin actions and online machines in one poll.
 * `?since=<iso>` returns only rows newer than the last poll so the client can append instead of
 * re-rendering the whole list. Read-only and admin-only.
 */
export async function GET(req: Request) {
  const user = await apiUser();
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return json({ error: "Operators only" }, { status: 403 });

  const ownerId = await dataOwnerId();
  const url = new URL(req.url);
  const sinceRaw = url.searchParams.get("since");
  const since = sinceRaw ? new Date(sinceRaw) : null;
  const sinceValid = since && !Number.isNaN(since.getTime()) ? since : null;

  const [logs, logins, audits, sessions, counts] = await Promise.all([
    db.logEntry.findMany({
      where: { ownerId, ...(sinceValid ? { createdAt: { gt: sinceValid } } : {}) },
      orderBy: { createdAt: "desc" },
      take: 40,
      include: { session: { select: { id: true, hostname: true, user: true, ip: true } } },
    }),
    db.loginEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
      include: { user: { select: { username: true, email: true } } },
    }),
    db.auditLog.findMany({
      where: { ownerId },
      orderBy: { createdAt: "desc" },
      take: 15,
      include: { owner: { select: { username: true } } },
    }),
    db.session.findMany({
      where: { ownerId },
      orderBy: { lastSeen: "desc" },
      take: 60,
      select: { id: true, hostname: true, user: true, ip: true, os: true, online: true, lastSeen: true },
    }),
    db.logEntry.groupBy({ by: ["category"], where: { ownerId }, _count: { _all: true } }),
  ]);

  const cutoff = Date.now() - 120_000;
  const events = [
    ...logs.map((l) => ({
      id: `log-${l.id}`,
      kind: "capture" as const,
      at: l.createdAt.toISOString(),
      title: `${l.module} · ${l.category}`,
      detail: [l.session.hostname, l.session.user, l.session.ip].join(" · "),
      sessionId: l.session.id,
    })),
    ...(sinceValid
      ? []
      : logins.slice(0, 8).map((l) => ({
          id: `login-${l.id}`,
          kind: "login" as const,
          at: l.createdAt.toISOString(),
          title: `${l.success ? "Login" : "Failed login"} · ${l.user?.username ?? l.email}`,
          detail: `${l.ip}${l.geo ? ` · ${l.geo}` : ""}`,
          sessionId: null,
        }))),
    ...(sinceValid
      ? []
      : audits.slice(0, 6).map((a) => ({
          id: `audit-${a.id}`,
          kind: "admin" as const,
          at: a.createdAt.toISOString(),
          title: a.action,
          detail: a.owner.username,
          sessionId: null,
        }))),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return json({
    now: new Date().toISOString(),
    events: events.slice(0, 50),
    online: sessions.filter((s) => s.lastSeen.getTime() > cutoff).length,
    machines: sessions.map((s) => ({
      id: s.id,
      hostname: s.hostname,
      user: s.user,
      ip: s.ip,
      os: s.os,
      online: s.lastSeen.getTime() > cutoff,
      lastSeen: s.lastSeen.toISOString(),
    })),
    counts: Object.fromEntries(counts.map((c) => [c.category, c._count._all])),
  });
}
