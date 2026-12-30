import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { RemoteWorkspace } from "@/components/remote/remote-workspace";
import { dataOwnerId } from "@/lib/operator";

export const metadata = { title: "Remote Clients" };
export const dynamic = "force-dynamic";

export default async function RemotePage() {
  await requireUser();
  const ownerId = await dataOwnerId();
  const cutoff = new Date(Date.now() - 5 * 60_000);
  const sessions = await db.session.findMany({
    where: { ownerId, OR: [{ online: true }, { lastSeen: { gte: cutoff } }] },
    orderBy: { lastSeen: "desc" },
    take: 60,
  });

  const clients = sessions.map((s) => ({
    id: s.id,
    clientId: s.clientId,
    hostname: s.hostname,
    user: s.user,
    ip: s.ip,
    geo: s.geo,
    os: s.os,
    browser: s.browser,
    version: s.version,
    ping: s.ping,
    online: s.online && s.lastSeen >= cutoff,
    connectedAt: s.connectedAt.toISOString(),
    lastSeen: s.lastSeen.toISOString(),
  }));

  return <RemoteWorkspace initialClients={clients} />;
}
