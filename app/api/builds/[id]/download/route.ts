import { apiUser, json, unauthorized } from "@/lib/api";
import { db } from "@/lib/db";
import { ensureArtifact } from "@/lib/artifact";
import { getObjectStream } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  if (!user) return unauthorized();
  const { id } = await ctx.params;
  const isAdmin = user.role === "ADMIN";
  const build = await db.build.findFirst({ where: isAdmin ? { id } : { id, ownerId: user.id } });
  if (!build) return json({ error: "Build not found" }, { status: 404 });
  if (build.status !== "READY") return json({ error: "Build is not ready" }, { status: 409 });

  const zip = new URL(req.url).searchParams.get("zip") === "1";
  const filename = zip ? build.filename.replace(/\.(exe|dll|jar)$/i, "") + ".zip" : build.filename;

  // Binary: self-heal a missing artifact, then stream it.
  if (!zip) {
    const artifact = await ensureArtifact(build.id);
    if (!artifact) return json({ error: "File missing" }, { status: 404 });
    return new Response(artifact.buffer as unknown as BodyInit, {
      headers: {
        "content-type": "application/octet-stream",
        "content-length": String(artifact.buffer.byteLength),
        "content-disposition": `attachment; filename="${filename.replace(/"/g, "")}"`,
        "cache-control": "private, no-store",
      },
    });
  }

  const key = build.zipKey;
  if (!key) return json({ error: "File missing" }, { status: 404 });
  const { stream, size } = await getObjectStream(key);
  return new Response(stream as unknown as ReadableStream, {
    headers: {
      "content-type": "application/octet-stream",
      "content-length": String(size),
      "content-disposition": `attachment; filename="${filename.replace(/"/g, "")}"`,
      "cache-control": "private, no-store",
    },
  });
}
