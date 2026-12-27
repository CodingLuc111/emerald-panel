import { agentFromRequest } from "@/lib/agent-auth";
import { clientIp, lookupGeo } from "@/lib/audit";
import { db } from "@/lib/db";
import { publishJson } from "@/lib/redis";
import { z } from "zod";

const schema = z.object({
  clientId: z.string().min(6).max(120),
  hostname: z.string().min(1).max(120),
  user: z.string().max(120).default("unknown"),
  os: z.string().max(200).default("Windows"),
  browser: z.string().max(200).optional(),
  version: z.string().max(30).optional(),
  buildId: z.string().max(60).optional(),
  screens: z.number().int().min(1).max(16).optional(),
  cpu: z.string().max(200).optional(),
  ram: z.string().max(50).optional(),
});

export async function POST(req: Request) {
  const user = await agentFromRequest(req);
  if (!user) return Response.json({ error: "Invalid agent token" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Bad request" }, { status: 400 });
  }
  const body = parsed.data;
  const ip = clientIp(req.headers);
  const geo = await lookupGeo(ip);

  let buildId: string | null = null;
  if (body.buildId) {
    const build = await db.build.findFirst({ where: { id: body.buildId, ownerId: user.id } });
    buildId = build?.id ?? null;
  }

  const session = await db.session.upsert({
    where: { clientId: body.clientId },
    create: {
      clientId: body.clientId,
      ownerId: user.id,
      hostname: body.hostname,
      user: body.user,
      ip,
      geo,
      os: body.os,
      browser: body.browser ?? null,
      stubId: buildId,
      version: body.version,
      online: true,
      lastSeen: new Date(),
    },
    update: {
      hostname: body.hostname,
      user: body.user,
      ip,
      geo,
      os: body.os,
      browser: body.browser ?? null,
      stubId: buildId ?? undefined,
      version: body.version,
      online: true,
      lastSeen: new Date(),
    },
  });

  const flags = await db.featureFlag.findMany({ where: { ownerId: user.id } });
  const worm = await db.wormMessage.findMany({ where: { ownerId: user.id }, orderBy: { position: "asc" } });
  const remote = flags.find((f) => f.key === "remote_control")?.enabled ?? true;

  await db.logEntry.create({
    data: {
      ownerId: user.id,
      sessionId: session.id,
      module: "session.connect",
      category: "hits",
      data: {
        hostname: body.hostname,
        user: body.user,
        os: body.os,
        browser: body.browser ?? null,
        screens: body.screens ?? 1,
        cpu: body.cpu ?? null,
        ram: body.ram ?? null,
        ip,
        geo,
        event: "connected",
      },
    },
  });

  await publishJson("emerald:session", {
    ownerId: user.id,
    clientId: body.clientId,
    hostname: body.hostname,
    online: true,
  });

  return Response.json({
    ok: true,
    sessionId: session.id,
    wsUrl: process.env.WS_PUBLIC_URL || process.env.NEXT_PUBLIC_WS_URL || `ws://localhost:${process.env.WS_PORT ?? 3001}`,
    config: {
      remote,
      modules: Object.fromEntries(
        flags.map((f) => [f.key, { enabled: f.enabled, config: f.config }]),
      ),
      worm: worm.map((w) => w.text),
    },
  });
}
