import { agentFromRequest } from "@/lib/agent-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Token feed for the browser extension. Authenticated with the operator agent token, so it can be
 * pasted into the extension once and stays usable.
 */
export async function GET(req: Request) {
  const user = await agentFromRequest(req);
  if (!user) return Response.json({ error: "Invalid token" }, { status: 401 });

  const rows = await db.logEntry.findMany({
    where: { ownerId: user.id, category: "discord" },
    orderBy: { createdAt: "desc" },
    take: 60,
    include: { session: { select: { hostname: true } } },
  });

  return Response.json({
    tokens: rows.map((row) => {
      const d = row.data as Record<string, string>;
      return {
        id: row.id,
        token: d.token ?? d.value ?? "",
        username: d.username ?? "",
        hostname: row.session.hostname,
        createdAt: row.createdAt,
      };
    }),
  });
}
