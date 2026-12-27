import { agentFromRequest } from "@/lib/agent-auth";
import { db } from "@/lib/db";
import { putObject } from "@/lib/storage";
import { z } from "zod";

const schema = z.object({
  clientId: z.string(),
  filename: z.string().max(180),
  contentType: z.string().max(120).default("application/octet-stream"),
  base64: z.string(),
});

export async function POST(req: Request) {
  const user = await agentFromRequest(req);
  if (!user) return Response.json({ error: "Invalid agent token" }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Bad payload" }, { status: 400 });
  const session = await db.session.findFirst({
    where: { clientId: parsed.data.clientId, ownerId: user.id },
  });
  if (!session) return Response.json({ error: "Unknown client" }, { status: 404 });
  const buffer = Buffer.from(parsed.data.base64, "base64");
  if (buffer.length > 20 * 1024 * 1024)
    return Response.json({ error: "Upload exceeds 20 MB" }, { status: 413 });
  const safe = parsed.data.filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  const key = `screenshots/${user.id}/${session.clientId}/${Date.now()}-${safe}`;
  await putObject(key, buffer, parsed.data.contentType);
  return Response.json({ ok: true, url: `/api/files/${key}`, key });
}
