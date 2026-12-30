import { apiUser, json, unauthorized } from "@/lib/api";
import { db } from "@/lib/db";
import { operatorId } from "@/lib/operator";

export const dynamic = "force-dynamic";

/**
 * Bulk delete of captured rows.
 *
 * Body: { category?: string, q?: string, time?: "today" | "week" | "all", sessionId?: string,
 *         ids?: string[] }
 * Without `category` everything matching the filter is removed. Sessions whose rows all disappear
 * are cleaned up too, so the fleet view stays tidy.
 */
export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return json({ error: "Operators only" }, { status: 403 });

  const body = (await req.json().catch(() => ({}))) as {
    category?: string;
    q?: string;
    time?: string;
    sessionId?: string;
    ids?: string[];
  };
  const ownerId = await operatorId();

  const timeFilter =
    body.time === "today"
      ? new Date(new Date().setHours(0, 0, 0, 0))
      : body.time === "week"
        ? new Date(Date.now() - 7 * 86400000)
        : undefined;

  const where = {
    ownerId,
    ...(body.ids?.length ? { id: { in: body.ids.slice(0, 5000) } } : {}),
    ...(body.category ? { category: body.category } : {}),
    ...(body.sessionId ? { sessionId: body.sessionId } : {}),
    ...(timeFilter ? { createdAt: { gte: timeFilter } } : {}),
    ...(body.q
      ? {
          OR: [
            { session: { hostname: { contains: body.q, mode: "insensitive" as const } } },
            { session: { user: { contains: body.q, mode: "insensitive" as const } } },
            { session: { ip: { contains: body.q, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };

  const { count } = await db.logEntry.deleteMany({ where });

  // Drop sessions that lost every row.
  const sessions = await db.session.findMany({
    where: { ownerId },
    select: { id: true, _count: { select: { logs: true } } },
  });
  const empty = sessions.filter((s) => s._count.logs === 0).map((s) => s.id);
  if (empty.length) await db.session.deleteMany({ where: { id: { in: empty } } });

  await db.auditLog
    .create({ data: { ownerId, action: "logs.delete", meta: { ...body, removed: count } } })
    .catch(() => {});

  return json({ ok: true, deleted: count, sessionsRemoved: empty.length });
}
