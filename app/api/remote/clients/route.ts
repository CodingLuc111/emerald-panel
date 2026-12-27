import { apiUser, unauthorized } from "@/lib/api";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await apiUser();
  if (!user) return unauthorized();
  const cutoff = new Date(Date.now() - 5 * 60_000);
  const sessions = await db.session.findMany({
    where: { ownerId: user.id, OR: [{ online: true }, { lastSeen: { gte: cutoff } }] },
    orderBy: { lastSeen: "desc" },
    take: 60,
    select: {
      id: true,
      clientId: true,
      hostname: true,
      user: true,
      ip: true,
      geo: true,
      os: true,
      browser: true,
      version: true,
      ping: true,
      online: true,
      connectedAt: true,
      lastSeen: true,
    },
  });
  return Response.json({
    clients: sessions.map((s) => ({
      ...s,
      online: s.online && s.lastSeen >= cutoff,
    })),
  });
}
