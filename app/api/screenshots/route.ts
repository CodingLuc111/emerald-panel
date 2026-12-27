import { apiUser, json, unauthorized } from "@/lib/api";
import { db } from "@/lib/db";
import { putObject } from "@/lib/storage";

export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return unauthorized();
  const body = (await req.json().catch(() => null)) as
    | { clientId?: string; dataUrl?: string }
    | null;
  if (!body?.clientId || !body.dataUrl?.startsWith("data:image/png;base64,")) {
    return json({ error: "Invalid screenshot payload" }, { status: 400 });
  }
  const session = await db.session.findFirst({
    where: { clientId: body.clientId, ownerId: user.id },
  });
  if (!session) return json({ error: "Unknown client" }, { status: 404 });
  const buffer = Buffer.from(body.dataUrl.split(",")[1], "base64");
  if (buffer.length > 12 * 1024 * 1024) return json({ error: "Screenshot too large" }, { status: 413 });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const key = `screenshots/${user.id}/${session.clientId}/${stamp}.png`;
  await putObject(key, buffer, "image/png");
  return json({ url: `/api/files/${key}`, key });
}
