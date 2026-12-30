import { apiUser, json, unauthorized } from "@/lib/api";
import { db } from "@/lib/db";
import { operatorId } from "@/lib/operator";

export const dynamic = "force-dynamic";

/** Delete a single captured row (operator only). */
export async function DELETE(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return json({ error: "Operators only" }, { status: 403 });

  const { id } = await ctx.params;
  const ownerId = await operatorId();
  const row = await db.logEntry.findFirst({ where: { id, ownerId }, select: { id: true } });
  if (!row) return json({ error: "Not found" }, { status: 404 });

  await db.logEntry.delete({ where: { id } });
  return json({ ok: true, deleted: 1 });
}
