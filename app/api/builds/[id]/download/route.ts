import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { apiUser, json, unauthorized } from "@/lib/api";
import { db } from "@/lib/db";
import { getObjectStream } from "@/lib/storage";
import type { ReadableStream as WebReadableStream } from "node:stream/web";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  if (!user) return unauthorized();
  const { id } = await ctx.params;
  const build = await db.build.findFirst({ where: { id, ownerId: user.id } });
  if (!build) return json({ error: "Build not found" }, { status: 404 });
  if (build.status !== "READY") return json({ error: "Build is not ready" }, { status: 409 });
  const zip = new URL(req.url).searchParams.get("zip") === "1";
  const key = zip ? build.zipKey : build.fileKey;
  if (!key) return json({ error: "File missing" }, { status: 404 });

  const { stream, size } = await getObjectStream(key);
  const filename = zip ? build.filename.replace(/\.(exe|dll|jar)$/i, "") + ".zip" : build.filename;
  return new Response(stream as unknown as ReadableStream, {
    headers: {
      "content-type": "application/octet-stream",
      "content-length": String(size),
      "content-disposition": `attachment; filename="${filename.replace(/"/g, "")}"`,
      "cache-control": "private, no-store",
    },
  });
}

