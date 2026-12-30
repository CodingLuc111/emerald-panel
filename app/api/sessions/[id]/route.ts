import { apiUser, json, unauthorized } from "@/lib/api";
import { db } from "@/lib/db";
import { operatorId } from "@/lib/operator";

export const dynamic = "force-dynamic";

/** Remove a whole client (session) with every captured row. */
export async function DELETE(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return json({ error: "Operators only" }, { status: 403 });

  const { id } = await ctx.params;
  const ownerId = await operatorId();
  const session = await db.session.findFirst({
    where: { id, ownerId },
    select: { id: true, hostname: true },
  });
  if (!session) return json({ error: "Not found" }, { status: 404 });

  const logs = await db.logEntry.deleteMany({ where: { sessionId: id } });
  await db.session.delete({ where: { id } });

  await db.auditLog
    .create({
      data: {
        ownerId,
        action: "session.delete",
        meta: { sessionId: id, hostname: session.hostname, rows: logs.count },
      },
    })
    .catch(() => {});

  return json({ ok: true, deleted: logs.count });
}
